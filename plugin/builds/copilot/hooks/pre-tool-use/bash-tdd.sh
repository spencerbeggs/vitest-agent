#!/bin/bash
# PreToolUse hook for the tdd-task subagent — restricted Bash and edits.
#
# Matches on agent_type='vitest-agent:tdd-task'. Three rules:
#   1. A Vitest run (va_test_run_segments, kind vitest) may not carry a flag
#      that weakens the test signal: --update / -u, --reporter=silent, --bail,
#      -t / --testNamePattern, --last-failed / --lastFailed,
#      --since-last-run / --sinceLastRun. The flags are checked only inside
#      the test-run segment, so `git push -u`, `sort -u`, `ls -t` and a commit
#      message naming a flag pass. A bats run is not checked: `bats -t` is TAP
#      output.
#   2. A Bash command that mentions a snapshot (a `.snap` file or a
#      `__snapshots__` directory) may only read it: every command in that
#      pipeline must be a known reader (_writes_snapshot).
#   3. An edit may not touch a `.snap` file, or add coverage.exclude /
#      setupFiles / globalSetup to a Vitest config.
#
# Matched-but-not-blocked tool calls fall through with no decision. Blocked
# calls are denied so the host surfaces the rejection to the orchestrator.

set -euo pipefail

. "$(dirname "$0")/../lib/pluginfinity/hook.sh"
. "$(dirname "$0")/../lib/vitest-agent/common.sh"
hook_require_input

agent_type=$(hook_input agent_type)
[ -n "$agent_type" ] || agent_type=$(hook_input matcher.agent_type)

# Only restrict inside the tdd-task agent.
if ! va_is_tdd_agent "$agent_type"; then
	hook_noop
	exit 0
fi

tool_name=$(hook_input tool_name)

# We only restrict Bash, Edit, Write, MultiEdit.
case "$tool_name" in
Bash | Edit | Write | MultiEdit) ;;
*)
	hook_noop
	exit 0
	;;
esac

# post-tool-use/tdd-artifact.sh compares test files against this mark to tell
# which ones the command changed.
if [ "$tool_name" = Bash ]; then
	va_mark_call_start
fi

# The reason for the first forbidden flag among a test-run segment's words, or
# nothing. Each reason is the instruction the agent reads, so it names the
# flag, why it is refused and what to do instead.
_forbidden_flag_reason() {
	local -a words=()
	local word prev=""
	local silent_reason='Do not pass `--reporter=silent` to Vitest: the failure output is what the next step reads. Rerun with run_tests, which returns the full result.'
	read -r -a words <<<"$1" || true
	for word in ${words[@]+"${words[@]}"}; do
		# `sh -c 'vitest run -u'` and `$(vitest run -u)` leave a quote or a
		# parenthesis on the flag.
		word=${word//[\'\"\`\(\)\;]/}
		case "$word" in
		-u | --update | --update=*)
			printf '%s\n' 'Do not pass `-u` or `--update` to Vitest: it rewrites snapshots so the test passes. Fix the code or the assertion, then rerun with run_tests.'
			return 0
			;;
		--reporter=silent)
			printf '%s\n' "$silent_reason"
			return 0
			;;
		silent)
			if [ "$prev" = "--reporter" ]; then
				printf '%s\n' "$silent_reason"
				return 0
			fi
			;;
		--bail | --bail=*)
			printf '%s\n' 'Do not pass `--bail` to Vitest: it stops at the first failure and hides the rest. Rerun the whole file with run_tests.'
			return 0
			;;
		--last-failed | --last-failed=* | --lastFailed | --lastFailed=* | --since-last-run | --since-last-run=* | --sinceLastRun | --sinceLastRun=*)
			printf '%s\n' 'Do not pass `--last-failed` or `--since-last-run` to Vitest: they skip tests, so a regression elsewhere goes unseen. Rerun with run_tests, scoped with `files`.'
			return 0
			;;
		-t | -t=* | --testNamePattern | --testNamePattern=*)
			printf '%s\n' 'Do not pass `-t` or `--testNamePattern` to Vitest: it runs part of a file, so a regression in the rest goes unseen. Run the whole file with run_tests, scoped with `files`.'
			return 0
			;;
		esac
		prev=$word
	done
	return 1
}

# Succeed when <command> may write a snapshot.
#
# The rule is a reader allowlist: a pipeline that mentions a snapshot (a
# `.snap` file or a `__snapshots__` directory) may hold only commands known to
# read. Anything else is a write. A writer list was tried first and leaked:
# `find -name '*.snap' -delete`, `env rm a.snap`, `xargs rm`, `node -e …` each
# needed its own entry, and a missed one deletes the snapshot, which has the
# same effect as the `-u` this hook denies. A reader that is missing from the
# list costs one denied read, with a reason that says how to read instead.
#
#   - `.snap` is a whole extension, not a substring: `cells.snapshot.test.ts`
#     is an ordinary source file and is not a mention (issue #247).
#   - The command is split by va_command_stages (shell-scan.sh), which honours
#     quotes: `echo "a.snap; rm x"` is one `echo`, and `sh -c 'rm a.snap'` is
#     `rm`. A heredoc body is not part of any command.
#   - The command word is read after _va_command_words drops assignments and
#     wrappers, so `FOO=1 rm`, `env rm`, `sudo rm` and `xargs rm` are `rm`.
#   - A pipeline is checked as a whole, because the mention and the writer
#     can sit in different stages: `find . -name '*.snap' | xargs rm`. The
#     commands of a substitution belong to the pipeline that holds it.
#   - A redirect into a snapshot is a write whatever the command.
#   - A test run is allowed here; the flag rules above govern it.
#   - A command the scanner cannot parse, that mentions a snapshot, is a write.
#
# A reader is on the list only with its ways of writing a file closed. Each
# tool's own output flag, in-place mode or output operand makes the stage a
# write (_snapshot_stage_reads). Tools that run arbitrary code or write an
# operand by position are not on the list at all: awk, perl, xxd, ag, ack.

# Succeed when a word of the caller's raw word list $r is a short-flag cluster
# holding one of the letters in $1: `-i`, `-Ei`, `-ni`, `-i.bak`.
_stage_short_flag() {
	local word
	for word in ${r[@]+"${r[@]}"}; do
		case "$word" in
		--*) ;;
		-*)
			word=${word#-}
			# The leading run of letters is the cluster; a suffix follows it.
			word=${word%%[!A-Za-z]*}
			case "$word" in *[$1]*) return 0 ;; esac
			;;
		esac
	done
	return 1
}

# Succeed when a word of $r is one of the long flags given, bare or `=value`.
_stage_long_flag() {
	local word flag
	for word in ${r[@]+"${r[@]}"}; do
		for flag in "$@"; do
			case "$word" in "$flag" | "$flag"=*) return 0 ;; esac
		done
	done
	return 1
}

_snapshot_stage_reads() {
	local stage="$1" words
	local -a w=() r=()
	local i operands
	# Nothing left after the wrappers (a bare `xargs` echoes): nothing writes.
	words=$(_va_command_words "$stage") || return 0
	read -r -a w <<<"$words" || true
	r=(${w[@]+"${w[@]:1}"})
	case "${w[0]##*/}" in
	# No output flag, no in-place mode, no output operand.
	cat | more | head | tail | wc | nl | tac | od | hexdump | strings) return 0 ;;
	grep | egrep | fgrep) return 0 ;;
	diff | cmp | comm | cut | tr | column | jq | fold) return 0 ;;
	ls | ll | stat | du | realpath | readlink | basename | dirname) return 0 ;;
	md5 | md5sum | shasum | sha1sum | sha256sum | cksum) return 0 ;;
	echo | printf | test | '[' | '[[' | true | false | cd | pwd | pushd | popd | which | type) return 0 ;;
	rg)
		# --pre runs a command on each file.
		_stage_long_flag --pre && return 1
		return 0
		;;
	bat)
		_stage_long_flag --pager && return 1
		return 0
		;;
	less)
		# -o / -O copy the input to a log file.
		_stage_short_flag oO && return 1
		_stage_long_flag --log-file --LOG-FILE && return 1
		return 0
		;;
	sort)
		_stage_short_flag o && return 1
		_stage_long_flag --output && return 1
		return 0
		;;
	uniq)
		# `uniq <in> <out>`: a second operand is the output file.
		operands=0
		for i in ${r[@]+"${r[@]}"}; do
			case "$i" in -*) ;; *) operands=$((operands + 1)) ;; esac
		done
		[ "$operands" -le 1 ] || return 1
		return 0
		;;
	file)
		# -C compiles a magic file next to its source.
		_stage_short_flag C && return 1
		_stage_long_flag --compile && return 1
		return 0
		;;
	tree)
		_stage_short_flag o && return 1
		return 0
		;;
	sed | gsed)
		# In place: `i` anywhere in a short cluster (-i, -Ei, -ni, -i.bak) or
		# --in-place. A `w <file>` command in the script writes too.
		_stage_short_flag i && return 1
		_stage_long_flag --in-place && return 1
		if [[ "$stage" =~ [wW][[:space:]]+[^[:space:]]*(\.snap([^A-Za-z0-9]|$)|__snapshots__) ]]; then
			return 1
		fi
		return 0
		;;
	find | gfind)
		# A search unless it acts on what it finds or prints to a file.
		_stage_long_flag -delete -exec -execdir -ok -okdir -fprint -fprint0 -fprintf -fls && return 1
		return 0
		;;
	fd | fdfind)
		_stage_short_flag xX && return 1
		_stage_long_flag --exec --exec-batch && return 1
		return 0
		;;
	git)
		i=1
		while [ "$i" -lt "${#w[@]}" ]; do
			case "${w[$i]}" in
			# -c sets any config for this call: a pager or an external diff
			# is a command of the caller's choosing.
			-c | --config-env | --config-env=* | --exec-path=*) return 1 ;;
			-C | --git-dir | --work-tree | --namespace) i=$((i + 2)) ;;
			-*) i=$((i + 1)) ;;
			*) break ;;
			esac
		done
		case "${w[$i]:-}" in
		# `commit` records changes made elsewhere; its message may name a snapshot.
		diff | show | log | status | blame | grep | ls-files | ls-tree | cat-file | rev-parse | shortlog | describe | commit) ;;
		*) return 1 ;;
		esac
		# --output writes the diff to a file; -O / --open-files-in-pager and
		# --ext-diff run a program.
		_stage_long_flag --output --open-files-in-pager --ext-diff && return 1
		for words in ${r[@]+"${r[@]}"}; do
			case "$words" in -O?*) return 1 ;; esac
		done
		return 0
		;;
	esac
	# A test run reads its snapshots; `-u` is refused by the flag rules.
	_va_segment_kind "$stage" >/dev/null && return 0
	return 1
}

_writes_snapshot() {
	local cmd="$1" line pipeline text current="" texts="" writes=0
	local mention='\.snap([^A-Za-z0-9]|$)|__snapshots__'
	local redirect='>[[:space:]]*[^[:space:]]*(\.snap([^A-Za-z0-9]|$)|__snapshots__)'
	[[ "$cmd" =~ $mention ]] || return 1
	while IFS= read -r line || [ -n "$line" ]; do
		case "$line" in
		ok) pipeline=end ;;
		# Unreadable, and it names a snapshot: a write.
		unparsed) return 0 ;;
		*)
			pipeline=${line%%"	"*}
			text=${line#*"	"}
			;;
		esac
		if [ "$pipeline" != "$current" ]; then
			# The pipeline just finished: it matters only if it names a snapshot.
			if [ "$writes" -eq 1 ] && [[ "$texts" =~ $mention ]]; then
				return 0
			fi
			current=$pipeline
			texts=""
			writes=0
		fi
		[ "$pipeline" != end ] || break
		texts="$texts $text"
		if [[ "$text" =~ $redirect ]] || ! _snapshot_stage_reads "$text"; then
			writes=1
		fi
	done <<<"$(va_command_stages "$cmd")"
	return 1
}

if [ "$tool_name" = "Bash" ]; then
	command=$(hook_input tool_input.command)
	segments=$(va_test_run_segments "$command")
	# A command the scanner cannot parse is read again with no regard for
	# quoting: this is a guard, so text that might be a run is treated as one.
	case "
$segments" in
	*"
unparsed	"*) segments="$segments
$(va_test_run_segments_loose "$command")" ;;
	esac
	saw_vitest=0
	while IFS=$'\t' read -r kind segment; do
		[ "$kind" = vitest ] || continue
		saw_vitest=1
		if reason=$(_forbidden_flag_reason "$segment"); then
			hook_deny "$reason"
			exit 0
		fi
	done <<<"$segments"
	if _writes_snapshot "$command"; then
		hook_deny 'Do not change, move or delete a snapshot (a `.snap` file or a `__snapshots__` directory) from the shell: Vitest then writes a new one and the test passes without the code being right. Fix the code or the assertion instead. Reading a snapshot is allowed with `cat`, `grep`, `head`, `diff`, `ls`, `find` without an action, or `git diff`, as a command of its own.'
		exit 0
	fi
	# A Vitest run through the shell is allowed, and the reporter records it,
	# but run_tests is the default surface. Tell the agent once per call, as a
	# reminder that needs no action (context, so Claude Code only).
	if [ "$saw_vitest" -eq 1 ]; then
		nudge=$(
			cat <<'EOF'
<run_tests_nudge>
This command runs Vitest through the shell. It will run as written, and
the run is recorded. No action is needed now.

For the next test run, use run_tests. It returns the structured result,
and the phase evidence is read from that result. From the shell, only
the last Vitest run of a command counts as evidence, and a run in the
background counts as none.

Use the shell only for a bats suite, or for a Vitest flag that run_tests
does not have. For coverage, pass coverage: true to run_tests.
</run_tests_nudge>
EOF
		)
		hook_context "$nudge"
		exit 0
	fi
	hook_noop
	exit 0
fi

# Edit / Write / MultiEdit: block edits to config files that weaken the test
# signal.
file_path=$(hook_input tool_input.file_path)
if [ -z "$file_path" ]; then
	hook_noop
	exit 0
fi

# Snapshot files
if [[ "$file_path" =~ \.snap$ ]]; then
	hook_deny "Do not edit the snapshot file $file_path: a rewritten snapshot makes the test pass without the code being right. Fix the code or the assertion instead."
	exit 0
fi

# Vitest config files: scan what the edit writes for coverage.exclude /
# setupFiles / globalSetup. Write sends `content`, Edit `new_string`, and
# MultiEdit a list of edits, each with its own `new_string`.
case "$file_path" in
*vitest.config.* | *vitest.workspace.* | *vite.config.*)
	new_content=$(hook_input tool_input.content)
	[ -n "$new_content" ] || new_content=$(hook_input tool_input.new_string)
	edits=$(hook_input tool_input.edits)
	if [ -n "$edits" ]; then
		new_content="$new_content
$(printf '%s' "$edits" | jq -r 'if type == "array" then .[] | (.new_string // .new_str // empty) else empty end' 2>/dev/null || true)"
	fi
	if [ -n "$new_content" ] && (printf '%s\n' "$new_content" | grep -E -q 'coverage\.exclude|setupFiles|globalSetup'); then
		hook_deny "Do not add or change coverage.exclude, setupFiles or globalSetup in $file_path: each can hide a failing test or uncovered code. Make the test pass by changing the code under test."
		exit 0
	fi
	;;
esac

hook_noop
