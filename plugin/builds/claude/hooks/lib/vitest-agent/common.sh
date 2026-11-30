#!/bin/bash
# common.sh — vitest-agent's own hook helpers, sourced AFTER the pluginfinity
# hook library (hooks/lib/pluginfinity/hook.sh, generated into each build).
#
# The pluginfinity library owns stdin, the response, logging (hook_log /
# hook_debug) and the session env. This file holds only what is specific to
# vitest-agent:
#
#   va_cli <dir>            resolve the vitest-agent CLI for a project
#   va_is_tdd_agent <type>  is this agent_type the tdd-task subagent?
#   va_mcp_op <tool-name>   strip this plugin's MCP prefix from a tool name
#   va_state_dir            per-plugin persistent state directory
#   va_lockfile_hash <dir>  fingerprint the project's lockfile (issue #461)
#   va_lockfile_state <id>  the per-session file that fingerprint is kept in
#   va_lockfile_mtime <dir> when the fingerprinted lockfile last changed
#   va_is_install_cmd <cmd> does a shell command (re)write a lockfile?
#   va_test_run_segments <cmd>  the test-run segments of a shell command
#   va_is_test_run_cmd <cmd>    does a shell command run tests (Vitest or bats)?
#   va_is_vitest_cmd <cmd>      ... through Vitest, Jest or a `test` script?
#   va_is_bats_cmd <cmd>        ... through bats?
#   va_note_marker <name> <id>  the per-session marker of a once-only note
#   va_claim_call <name>        is this the first run of <name> for this tool call?
#
# Sourcing it also anchors VITEST_AGENT_PROJECT_DIR (see below) and unsets
# every empty session-env name, so a CLI the hook spawns sees "unset" rather
# than "set to empty" — the session env exports every declared name, at worst
# as "", while the CLI and sidecar treat a present-but-empty id as a value.
#
# Usage, from hooks/<event>/<name>.sh:
#   . "$(dirname "$0")/../lib/pluginfinity/hook.sh"
#   . "$(dirname "$0")/../lib/vitest-agent/common.sh"

# The quote-aware command scanner (va_scan_command, va_command_stages).
# shellcheck source=/dev/null
. "${BASH_SOURCE[0]%/*}/shell-scan.sh"

# --- session env: empty means unset ----------------------------------------
# The declared names (pluginfinity.config.ts `env.vars`). A value nobody has
# set yet is "", which the CLI's attribution code and the sidecar's
# injectEnv read as a real (empty) id. Unset them so the old "absent until
# SessionStart registered the agent" contract holds.
for _va_name in VITEST_AGENT_CHAT_ID VITEST_AGENT_CONVERSATION_ID VITEST_AGENT_MAIN_AGENT_ID \
	VITEST_AGENT_AGENT_ID VITEST_AGENT_SIDECAR_BIN VITEST_AGENT_MCP_VERSION; do
	if [ -z "${!_va_name:-}" ]; then
		unset "$_va_name"
	fi
done
unset _va_name

# --- project anchor ----------------------------------------------------------
# Pin the project root every spawned `vitest-agent` CLI resolves data.db from
# to the SESSION's project (CLAUDE_PROJECT_DIR on Claude Code, the call's git
# root elsewhere) — the same root the MCP server loader uses — so hook-driven
# recording writes to the database the MCP server reads even when a hook fires
# from a sub-package cwd. An explicit VITEST_AGENT_PROJECT_DIR (a deliberate
# per-command override) is left untouched; it is deliberately NOT a declared
# session-env name for that reason.
if [ -z "${VITEST_AGENT_PROJECT_DIR:-}" ]; then
	VITEST_AGENT_PROJECT_DIR=$(hook_session_dir 2>/dev/null || true)
fi
if [ -n "${VITEST_AGENT_PROJECT_DIR:-}" ]; then
	export VITEST_AGENT_PROJECT_DIR
else
	unset VITEST_AGENT_PROJECT_DIR
fi

# --- CLI resolution ----------------------------------------------------------
# House hook-resolution order (never `<pm> exec`, never `npx`): a hook fires
# far more often than a server starts, so a silent multi-second `npx`
# download — or a package-manager dispatch whose behavior depends on which PM
# happens to be installed — is not acceptable on this hot path. Contrast with
# bin/start-mcp.sh, which starts once per session and may fall back to a
# major-pinned `npx` as a last resort.
#
# Resolution order:
#   1. $VITEST_AGENT_CLI_CMD override — word-split by the caller, never quoted
#      as one token. Also the seam every bats test uses to stub the CLI.
#   2. `<dir>/node_modules/.bin/vitest-agent` — the bin the
#      `@vitest-agent/plugin` carrier links into every consumer (issue #412) —
#      printed as a RELATIVE path, because call sites expand it unquoted after
#      `cd "<dir>"`, so a space in the project path cannot word-split it.
#   3. `vitest-agent` on PATH.
#   4. Fail: return 1 and print nothing. Every call site falls back to its own
#      no-op response — the resolution failing must never block a tool call.
#
#   cli=$(va_cli "$cwd") || { hook_noop; exit 0; }
#   (cd "$cwd" && $cli agent record turn ...)   # unquoted on purpose
va_cli() {
	local dir="$1"
	if [ -n "${VITEST_AGENT_CLI_CMD:-}" ]; then
		printf '%s\n' "${VITEST_AGENT_CLI_CMD}"
		return 0
	fi
	if [ -x "$dir/node_modules/.bin/vitest-agent" ]; then
		printf '%s\n' "node_modules/.bin/vitest-agent"
		return 0
	fi
	if command -v vitest-agent >/dev/null 2>&1; then
		printf '%s\n' "vitest-agent"
		return 0
	fi
	return 1
}

# --- agent matching ----------------------------------------------------------
# Claude Code sends `agent_type` as "vitest-agent:tdd-task" in SubagentStart
# payloads and in PreToolUse/PostToolUse payloads fired inside the subagent.
# Copilot names agents `<plugin>:<agent>` too, but whether its hook payloads
# carry the agent type at all is unmeasured.
va_is_tdd_agent() {
	case "$1" in
	"vitest-agent:tdd-task") return 0 ;;
	*) return 1 ;;
	esac
}

# --- MCP tool names ----------------------------------------------------------
# Print the operation name (e.g. `run_tests`) of one of this plugin's MCP
# tools, or return 1 for any other tool. Accepts this host's run-time prefix
# (hook_tool_prefix) only when it names this plugin, plus the bare
# `mcp__vitest-agent_mcp__` prefix a user gets by wiring the server directly in
# settings.json. Copilot's prefix is a bare `mcp-` shared by every server named
# `mcp`, so trusting it would auto-allow and rewrite other servers' tools; on
# Copilot only the namespaced spellings match until its plugin MCP tool naming
# is measured.
va_mcp_op() {
	local tool="$1" prefix
	prefix=$(hook_tool_prefix mcp 2>/dev/null) || prefix=""
	case "$prefix" in *vitest-agent*) ;; *) prefix="" ;; esac
	case "$tool" in
	mcp__plugin_vitest-agent_mcp__*) printf '%s\n' "${tool#mcp__plugin_vitest-agent_mcp__}" ;;
	mcp__vitest-agent_mcp__*) printf '%s\n' "${tool#mcp__vitest-agent_mcp__}" ;;
	*)
		if [ -n "$prefix" ] && [ "${tool#"$prefix"}" != "$tool" ]; then
			printf '%s\n' "${tool#"$prefix"}"
		else
			return 1
		fi
		;;
	esac
}

# --- persistent state --------------------------------------------------------
# The plugin's data directory: the host's plugin data dir when it hands one
# over, else a vitest-agent directory under the user's XDG state home. Never
# the plugin root, which changes on every update.
va_state_dir() {
	printf '%s\n' "${CLAUDE_PLUGIN_DATA:-${COPILOT_PLUGIN_DATA:-${XDG_STATE_HOME:-$HOME/.local/state}/vitest-agent}}"
}

# --- lockfile fingerprint (issue #461) ---------------------------------------
# The MCP server is long-lived and caches resolved module paths at boot, so a
# lockfile regenerated mid-session (an install, a dependency bump, a branch
# switch) leaves it holding stale paths: run_tests then fails every file with
# "Worker forks emitted error" and total 0, and nothing says why. SessionStart
# records the lockfile's fingerprint in a per-session state file; the
# lockfile/check.sh hook re-hashes after an install-like Bash command and on
# every prompt, warns once per change, and records the new fingerprint.

# The lockfiles, in the order the first match wins.
VA_LOCKFILES="pnpm-lock.yaml package-lock.json npm-shrinkwrap.json yarn.lock bun.lock bun.lockb"

# Print the first lockfile under <dir> as "<name> <sha256>", or return 1 when
# <dir> has none (or no hash tool is usable).
va_lockfile_hash() {
	local dir="$1" name f sum
	for name in $VA_LOCKFILES; do
		f="$dir/$name"
		[ -f "$f" ] || continue
		if command -v shasum >/dev/null 2>&1; then
			sum=$(shasum -a 256 "$f" 2>/dev/null | awk '{print $1}')
		elif command -v sha256sum >/dev/null 2>&1; then
			sum=$(sha256sum "$f" 2>/dev/null | awk '{print $1}')
		else
			sum=$(cksum "$f" 2>/dev/null | awk '{print $1 "-" $2}')
		fi
		[ -n "$sum" ] || return 1
		printf '%s %s\n' "$name" "$sum"
		return 0
	done
	return 1
}

# The lockfile's last-modified time under <dir>, ISO-8601 UTC; now when the
# host's stat is neither BSD nor GNU.
va_lockfile_mtime() {
	local dir="$1" name f epoch=""
	for name in $VA_LOCKFILES; do
		f="$dir/$name"
		[ -f "$f" ] || continue
		epoch=$(stat -f %m "$f" 2>/dev/null) || epoch=$(stat -c %Y "$f" 2>/dev/null) || epoch=""
		break
	done
	if [ -n "$epoch" ]; then
		date -u -r "$epoch" +"%Y-%m-%dT%H:%M:%SZ" 2>/dev/null ||
			date -u -d "@$epoch" +"%Y-%m-%dT%H:%M:%SZ" 2>/dev/null ||
			va_now
	else
		va_now
	fi
}

# Print the state file holding session <chat_id>'s recorded fingerprint, or
# return 1 for an id that cannot name a file.
va_lockfile_state() {
	local chat_id="$1"
	case "$chat_id" in
	"" | */* | *..* | . | *[[:cntrl:]]*) return 1 ;;
	esac
	printf '%s/lockfile/%s\n' "$(va_state_dir)" "$chat_id"
}

# Succeed when <command> looks like it (re)writes a lockfile: a package-manager
# install/add/update/remove (flags, with one optional argument each, allowed
# before the verb, as in `pnpm --filter x add y`), or a git command that moves
# the working tree to another commit. A false positive only re-hashes.
va_is_install_cmd() {
	local cmd="$1" flags pm git
	flags='([[:space:]]+-[^[:space:]]*([[:space:]]+[^-[:space:]][^[:space:]]*)?)*'
	pm="(^|[^[:alnum:]_./-])(pnpm|npm|yarn|bun|bunx|npx|corepack)${flags}[[:space:]]+(install|i|ci|add|update|up|upgrade|remove|rm|uninstall|un|dedupe|link|unlink|import|prune|patch-commit)([[:space:]]|\$)"
	git="(^|[^[:alnum:]_./-])git${flags}[[:space:]]+(checkout|switch|pull|merge|rebase|reset|stash|cherry-pick|revert|worktree)([[:space:]]|\$)"
	[[ "$cmd" =~ $pm ]] || [[ "$cmd" =~ $git ]]
}

# --- test-run detection ------------------------------------------------------
# The one definition of "this shell command runs tests". Three hooks ask it:
# pre-tool-use/bash-tdd.sh (which flags to refuse), post-tool-use/test-run.sh
# (which run to attribute) and post-tool-use/tdd-artifact.sh (which exit code
# is phase evidence). A substring match is wrong for all three: `git add
# packages/a/vitest.config.ts` and `cd ~/vitest-agent && git status` name
# vitest without running it, and recording a passed run for them forges
# evidence.
#
# A command is split into its simple commands by va_command_stages
# (shell-scan.sh), which follows the shell's quoting, and each one is read as
# words. `git commit -m "x; vitest run"` is one command, `git`.
#
# A segment is a test run when its command word, after the assignments and
# wrappers _va_command_words drops (`CI=1`, `env`, `time`, `sudo`, `timeout`,
# `sh -c '…'` and the rest), is:
#   - `vitest` or `jest`, bare or by path (`./node_modules/.bin/vitest`);
#   - `bats` with a non-flag argument after it (so `bats --version` is not one);
#   - a package manager (npx, pnpx, pnpm, npm, yarn, bun, bunx), then optional
#     flags (_va_skip_flags knows which take a value under which manager), an
#     optional `exec` / `run` / `x` / `dlx` / `run-script`, more
#     optional flags, and then one of the above or a script named `test`,
#     `test:<anything>`, or (npm, pnpm, yarn, bun only) anything containing
#     `bats` (issue #360). `pnpm run testdata:gen` is not a test run.

# Print the words of one segment from its real command word on, on one line,
# or return 1 when nothing is left. It drops what stands in front of the
# command and changes nothing about what runs:
#   - quotes, parentheses, braces and backticks, so `(vitest run)` and the
#     words of a quoted argument read as plain words;
#   - `VAR=value` assignments and shell keywords (`if`, `then`, `do`, `!`);
#   - wrappers, with their own flags and arguments: env, time, exec, command,
#     builtin, nohup, noglob, setsid, corepack, cross-env, caffeinate, stdbuf,
#     ionice, sudo, doas, nice, timeout and xargs.
# A `sh -c '…'` string is not handled here: va_command_stages (shell-scan.sh)
# scans it into commands of its own before this is asked.
# `command -v <name>` looks a command up and runs nothing, so it returns 1.
# The snapshot guard in pre-tool-use/bash-tdd.sh reads the command word the
# same way, so a wrapper can hide neither a test run nor a writer.
_va_command_words() {
	local seg="$1" word
	local -a w=()
	local i=0 n
	# tr, not ${seg//[…]/ }: bash 3.2 takes seconds to substitute a bracket
	# pattern through a few kilobytes, and a quoted commit message is one
	# long segment.
	# A quoted assignment value is one word to the shell
	# (`NODE_OPTIONS='--a --b' vitest run`), so collapse it before the quotes
	# go: split on its spaces, the value's second half reads as the command.
	local quoted="(^|[[:space:]])([A-Za-z_][A-Za-z0-9_]*=)('[^']*'|\"[^\"]*\")" guard=0
	case "$seg" in
	*=\'* | *=\"*)
		while [ "$guard" -lt 32 ] && [[ "$seg" =~ $quoted ]]; do
			seg=${seg/"${BASH_REMATCH[0]}"/"${BASH_REMATCH[1]}${BASH_REMATCH[2]}_"}
			guard=$((guard + 1))
		done
		;;
	esac
	seg=$(printf '%s' "$seg" | tr "'\"\`(){}" '       ')
	read -r -a w <<<"$seg" || true
	n=${#w[@]}
	while [ "$i" -lt "$n" ]; do
		word=${w[$i]}
		case "$word" in
		[A-Za-z_]*=*)
			case "${word%%=*}" in
			*[!A-Za-z0-9_]*) ;;
			*)
				i=$((i + 1))
				continue
				;;
			esac
			;;
		esac
		case "${word##*/}" in
		if | then | else | elif | do | while | until | '!')
			i=$((i + 1))
			;;
		command)
			case "${w[$((i + 1))]:-}" in -v | -V) return 1 ;; esac
			i=$((i + 1))
			while [ "$i" -lt "$n" ] && [ "${w[$i]#-}" != "${w[$i]}" ]; do i=$((i + 1)); done
			;;
		time | exec | builtin | nohup | noglob | setsid | corepack | cross-env | caffeinate | stdbuf | ionice)
			i=$((i + 1))
			while [ "$i" -lt "$n" ] && [ "${w[$i]#-}" != "${w[$i]}" ]; do i=$((i + 1)); done
			;;
		env)
			i=$((i + 1))
			while [ "$i" -lt "$n" ]; do
				case "${w[$i]}" in
				-u | --unset | -C | --chdir | -S | --split-string) i=$((i + 2)) ;;
				-*) i=$((i + 1)) ;;
				*) break ;;
				esac
			done
			;;
		sudo | doas)
			i=$((i + 1))
			while [ "$i" -lt "$n" ]; do
				case "${w[$i]}" in
				-u | -g | -h | -p | -C | -D | -r | -t | -U | -T) i=$((i + 2)) ;;
				-*) i=$((i + 1)) ;;
				*) break ;;
				esac
			done
			;;
		nice)
			i=$((i + 1))
			while [ "$i" -lt "$n" ]; do
				case "${w[$i]}" in
				-n | --adjustment) i=$((i + 2)) ;;
				-*) i=$((i + 1)) ;;
				*) break ;;
				esac
			done
			;;
		timeout | gtimeout)
			i=$((i + 1))
			while [ "$i" -lt "$n" ]; do
				case "${w[$i]}" in
				-s | --signal | -k | --kill-after) i=$((i + 2)) ;;
				-*) i=$((i + 1)) ;;
				*) break ;;
				esac
			done
			# The duration.
			i=$((i + 1))
			;;
		xargs | gxargs)
			i=$((i + 1))
			while [ "$i" -lt "$n" ]; do
				case "${w[$i]}" in
				-n | -I | -P | -L | -d | -E | -s | -a | -J | -R | -S) i=$((i + 2)) ;;
				-*) i=$((i + 1)) ;;
				*) break ;;
				esac
			done
			;;
		*) break ;;
		esac
	done
	[ "$i" -lt "$n" ] || return 1
	printf '%s\n' "${w[*]:$i}"
}

# Print "<kind>" (vitest or bats) for one segment, or return 1.
_va_segment_kind() {
	local -a w=()
	local i=0 n words base pm target
	words=$(_va_command_words "$1") || return 1
	read -r -a w <<<"$words" || true
	n=${#w[@]}
	[ "$n" -gt 0 ] || return 1
	base=${w[0]##*/}
	case "$base" in
	vitest | jest)
		printf 'vitest\n'
		return 0
		;;
	bats)
		_va_has_operand 1 || return 1
		printf 'bats\n'
		return 0
		;;
	npx | pnpx | pnpm | npm | yarn | bun | bunx) pm=$base ;;
	*) return 1 ;;
	esac
	i=1
	_va_skip_flags
	# Yarn names a workspace with a verb, not a flag: `yarn workspace <name>
	# test`, `yarn workspaces foreach [flags] run test`.
	if [ "$pm" = yarn ]; then
		case "${w[$i]:-}" in
		workspace)
			i=$((i + 2))
			_va_skip_flags
			;;
		workspaces)
			if [ "${w[$((i + 1))]:-}" = foreach ]; then
				i=$((i + 2))
				pm=yarn-foreach
				_va_skip_flags
				pm=yarn
			fi
			;;
		esac
	fi
	case "${w[$i]:-}" in
	exec | run | x | dlx | run-script)
		i=$((i + 1))
		_va_skip_flags
		;;
	esac
	target=${w[$i]:-}
	case "${target##*/}" in
	vitest | jest) printf 'vitest\n' ;;
	bats)
		_va_has_operand "$((i + 1))" || return 1
		printf 'bats\n'
		;;
	*bats*)
		case "$pm" in npm | pnpm | yarn | bun) printf 'bats\n' ;; *) return 1 ;; esac
		;;
	test | test:*) printf 'vitest\n' ;;
	*) return 1 ;;
	esac
}

# Succeed when a word at or after index $1 of the caller's word list $w is not
# a flag: `bats --recursive __test__` names a path to run, `bats --version`
# names none.
_va_has_operand() {
	local j=$1
	while [ "$j" -lt "$n" ]; do
		case "${w[$j]}" in -*) ;; *) return 0 ;; esac
		j=$((j + 1))
	done
	return 1
}

# Advance $i (the caller's, with its word list $w, count $n and package
# manager $pm) past package-manager flags. A flag that takes a separate value
# is skipped with its value, so `pnpm --filter test build` is not read as
# `pnpm test`. Which flags take one depends on the manager: `-w` names a
# workspace under npm (`npm -w <name> test`) and is the bare
# `--workspace-root` under pnpm (`pnpm -w test`), so one shared list would
# either hide `pnpm -w vitest run -u` or read npm's workspace name as the
# script. A flag written `--name=value` is one word under every manager.
#
#   pnpm, pnpx  --filter --filter-prod -F -C --dir --prefix --package
#               --reporter --loglevel --workspace-concurrency
#   npm, npx    -w --workspace --prefix -p --package --loglevel --cache
#               --userconfig
#   yarn        --cwd
#   yarn workspaces foreach  --include --exclude --from -j --jobs
#   bun, bunx   --cwd --filter -F --env-file -c --config -p --package
_va_skip_flags() {
	local two=" "
	case "$pm" in
	pnpm | pnpx) two=" --filter --filter-prod -F -C --dir --prefix --package --reporter --loglevel --workspace-concurrency " ;;
	npm | npx) two=" -w --workspace --prefix -p --package --loglevel --cache --userconfig " ;;
	yarn) two=" --cwd " ;;
	yarn-foreach) two=" --include --exclude --from -j --jobs " ;;
	bun | bunx) two=" --cwd --filter -F --env-file -c --config -p --package " ;;
	esac
	while [ "$i" -lt "$n" ]; do
		case "${w[$i]}" in
		--)
			i=$((i + 1))
			return 0
			;;
		-*)
			case "$two" in
			*" ${w[$i]} "*) i=$((i + 2)) ;;
			*) i=$((i + 1)) ;;
			esac
			;;
		*) return 0 ;;
		esac
	done
}

# Print one line per test-run segment of <command>, as "<kind><TAB><segment>".
# Prints nothing when the command runs no tests. The command is split by
# va_command_stages (shell-scan.sh), which honours quotes: a runner named
# inside a single-quoted string or a quoted heredoc body is text, and one
# inside `$(…)` is a run.
#
# When the command cannot be parsed (a quote or a substitution never closes)
# the last line is "unparsed<TAB>". Each consumer picks its own direction:
#   - evidence (va_is_test_run_cmd, va_is_vitest_cmd, va_is_bats_cmd, used by
#     post-tool-use/tdd-artifact.sh and test-run.sh): not a run. A recorded
#     passing run for a command nobody could read would be forged evidence.
#   - the flag guard (pre-tool-use/bash-tdd.sh): also reads
#     va_test_run_segments_loose, which splits at every separator whatever
#     the quoting, so a forbidden flag cannot hide behind a broken quote.
va_test_run_segments() {
	local line text kind
	while IFS= read -r line || [ -n "$line" ]; do
		case "$line" in
		ok) continue ;;
		unparsed)
			printf 'unparsed\t\n'
			continue
			;;
		esac
		text=${line#*"	"}
		if kind=$(_va_segment_kind "$text"); then
			printf '%s\t%s\n' "$kind" "$text"
		fi
	done <<<"$(va_command_stages "$1")"
}

# The same, split at every `$(`, backtick, `&`, `|`, `;` and newline with no
# regard for quoting. It reads text as commands, so it is for a guard that
# must fail closed on a command the scanner could not parse, never for
# evidence.
va_test_run_segments_loose() {
	local cmd="$1" seg kind
	cmd=${cmd//\$\(/$'\n'}
	cmd=${cmd//\`/$'\n'}
	cmd=${cmd//[&|;]/$'\n'}
	while IFS= read -r seg || [ -n "$seg" ]; do
		if kind=$(_va_segment_kind "$seg"); then
			printf '%s\t%s\n' "$kind" "$seg"
		fi
	done <<<"$cmd"
}

# No pipe into grep here: under `set -o pipefail` a reader that exits early can
# fail the pipeline and turn a match into a miss.
_va_has_segment_kind() {
	local segments
	segments=$(va_test_run_segments "$2")
	case "
$segments" in
	*"
unparsed	"*) return 1 ;;
	esac
	case "
$segments" in
	*"
$1	"*) return 0 ;;
	esac
	return 1
}

va_is_vitest_cmd() { _va_has_segment_kind vitest "$1"; }
va_is_bats_cmd() { _va_has_segment_kind bats "$1"; }
va_is_test_run_cmd() { va_is_vitest_cmd "$1" || va_is_bats_cmd "$1"; }

# --- once-per-session notes --------------------------------------------------
# Print the marker file recording that note <name> was sent in session
# <chat_id>, or return 1 for an id that cannot name a file. A hook that
# repeats one note sends it once and then stays silent: an agent discounts a
# line it has seen five times. session/end-record-worker.sh removes the
# markers.
va_note_marker() {
	local name="$1" chat_id="$2"
	case "$chat_id" in
	"" | */* | *..* | . | *[[:cntrl:]]*) return 1 ;;
	esac
	printf '%s/notes/%s/%s\n' "$(va_state_dir)" "$chat_id" "$name"
}

# --- one run per tool call ---------------------------------------------------
# A script registered under several `if` rules (pluginfinity.config.ts) may be
# started once per matching rule for ONE tool call, in parallel. A script that
# records or warns must act once, so it claims the call first:
#
#   va_claim_call lockfile-check || { hook_noop; exit 0; }
#
# The claim is an atomic mkdir keyed on the payload's tool_use_id, under the
# plugin's data directory. It succeeds for the first run and fails for the
# rest. With no tool_use_id, no session id or no writable directory there is
# nothing to claim, and every run proceeds: acting twice is better than never.
# session/end-record-worker.sh removes the session's claims.
va_claim_call() {
	local name="$1" chat_id call_id dir
	call_id=$(hook_input tool_use_id)
	chat_id=$(hook_input session_id)
	case "$chat_id" in "" | */* | *..* | . | *[[:cntrl:]]*) return 0 ;; esac
	case "$call_id" in "" | */* | *..* | . | *[[:cntrl:]]*) return 0 ;; esac
	dir="$(va_state_dir)/calls/$chat_id"
	mkdir -p "$dir" 2>/dev/null || return 0
	if mkdir "$dir/$name-$call_id" 2>/dev/null; then
		return 0
	fi
	[ -d "$dir/$name-$call_id" ] && return 1
	return 0
}

# --- small helpers -----------------------------------------------------------
va_now() { date -u +"%Y-%m-%dT%H:%M:%SZ"; }

# The `name` of <dir>/package.json, or "unknown".
va_project_name() {
	jq -r '.name // "unknown"' <"$1/package.json" 2>/dev/null || printf 'unknown\n'
}
