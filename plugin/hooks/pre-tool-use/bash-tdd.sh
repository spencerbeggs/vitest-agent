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
#   2. A Bash command may not write a `.snap` file; reading one is allowed.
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

# The reason for the first forbidden flag among a test-run segment's words, or
# nothing. Each reason is the instruction the agent reads, so it names the
# flag, why it is refused and what to do instead.
_forbidden_flag_reason() {
	local -a words=()
	local word prev=""
	local silent_reason='Do not pass `--reporter=silent` to Vitest: the failure output is what the next step reads. Rerun with run_tests, which returns the full result.'
	read -r -a words <<<"$1" || true
	for word in ${words[@]+"${words[@]}"}; do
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

# Succeed when one segment of <command> writes a `.snap` file: a command that
# changes, moves, removes or stages it, or a redirect into it. `.snap` is a
# whole extension, not a substring: `cells.snapshot.test.ts` is an ordinary
# source file (issue #247). Reading a snapshot (`cat`, `grep`, `git diff`) is
# not a write.
_writes_snapshot() {
	local cmd="$1" seg snap='\.snap([^A-Za-z0-9]|$)'
	local -a w=()
	cmd=${cmd//[&|;]/$'\n'}
	while IFS= read -r seg || [ -n "$seg" ]; do
		[[ "$seg" =~ $snap ]] || continue
		if [[ "$seg" =~ \>\>?[[:space:]]*[^[:space:]]*\.snap([^A-Za-z0-9]|$) ]]; then
			return 0
		fi
		read -r -a w <<<"$seg" || true
		case "${w[0]:-}" in
		rm | mv | cp | tee | touch | truncate | ln | dd | install | patch | unlink | rsync) return 0 ;;
		sed | perl)
			case " $seg " in *" -i"* | *" --in-place"*) return 0 ;; esac
			;;
		git)
			case "${w[1]:-}" in
			add | rm | mv | checkout | restore | apply | stash) return 0 ;;
			esac
			;;
		esac
	done <<<"$cmd"
	return 1
}

if [ "$tool_name" = "Bash" ]; then
	command=$(hook_input tool_input.command)
	segments=$(va_test_run_segments "$command")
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
		hook_deny 'Do not change a snapshot (`.snap`) file from the shell: a rewritten snapshot makes the test pass without the code being right. Fix the code or the assertion instead. Reading a snapshot is allowed.'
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
and the phase evidence is read from that result. A shell run is judged
by the exit code of the whole command, which a pipe such as `| tail`
replaces.

Use the shell only for a bats suite, or for a Vitest flag that run_tests
does not have, such as --coverage.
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
