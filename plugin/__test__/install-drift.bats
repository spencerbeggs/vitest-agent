#!/usr/bin/env bats
# install-drift.bats — warning that the running MCP server is stale (issue
# #461), on both targets.
#
#   bin/start-mcp.sh records, just before it execs the server, what that server
#   will load (<data>/mcp-server/<project key>/<pid>: the realpath, version and
#   dependency links of the carrier, mcp, engine, vitest and vite).
#   hooks/install-drift/check.sh resolves the same packages on PostToolUse for
#   an install-like Bash command and on UserPromptSubmit, and warns once when one
#   the server loaded has moved. A restart writes a fresh record.
#
# Every case starts the BUILT launcher in the background against a fake pnpm
# install (common.bash: va_fp_install, va_fp_serve). Copilot's launcher cannot
# learn the project, so a Copilot case seeds the record with a Claude Code
# launch and then checks what the Copilot hook shows.

load common

CHAT_ID="test-session-id-bats-001"

setup() {
	va_stub_cli
	P=$(va_fp_project)
}

teardown() { va_fp_stop; }

_prompt() { va_hook "$1" hooks/install-drift/check.sh "$(va_fx user-prompt-submit.json "${2:-}")"; }
_install() { va_hook "$1" hooks/install-drift/check.sh "$(va_fx post-tool-use-bash-pnpm-install.json)"; }
_bash() { # <target> <command>
	local o
	o=$(jq -nc --arg c "$2" '{tool_input: {command: $c}}')
	va_hook "$1" hooks/install-drift/check.sh "$(va_fx post-tool-use-bash-pnpm-install.json "$o")"
}
_reset() {
	va_fp_stop
	rm -rf "$BATS_TEST_TMPDIR/data" "$P/node_modules" "$P/pnpm-lock.yaml"
}

# The warning reaches whoever the host shows it to: on Claude Code both the
# user (systemMessage) and the agent (additionalContext), on Copilot the agent
# where PostToolUse context is read. <what> is the moved-package phrase.
_assert_warned() { # <target> <event> <what>
	assert_hook_exit 0
	case "$1:$2" in
	claude:*)
		[[ "$(printf '%s' "$output" | jq -r '.systemMessage')" == *"the install changed under the running vitest-agent MCP server"* ]]
		[[ "$(printf '%s' "$output" | jq -r '.systemMessage')" == *"$3"* ]]
		[[ "$(printf '%s' "$output" | jq -r '.systemMessage')" == *"/mcp"* ]]
		[ "$(printf '%s' "$output" | jq -r '.hookSpecificOutput.hookEventName')" = "$2" ]
		;;
	copilot:UserPromptSubmit)
		# Copilot drops UserPromptSubmit output.
		assert_hook_noop
		return 0
		;;
	esac
	local c
	c=$(va_context "$1")
	[[ "$c" == "<stale_mcp_server>"* ]]
	[[ "$c" == *"$3"* ]]
	[[ "$c" == *'reason "stale-install"'* ]]
	[[ "$c" == *"Worker forks emitted error"* ]]
	[[ "$c" == *"total: 0"* ]]
	[[ "$c" == *"not from the tests"* ]]
}

# --- the launcher's record -----------------------------------------------------

@test "the Claude Code launcher records what the server will load, under its own pid, before it execs" {
	_reset
	va_fp_install
	va_fp_serve claude
	local rec
	rec=$(va_fp_record "$VA_FP_PID")
	[ -n "$rec" ]
	# exec kept the pid: the recorded server is the running bin.
	kill -0 "$VA_FP_PID"
	[ "$(sed -n 1p "$rec")" = "session${TAB:=$'\t'}$CHAT_ID" ]
	[ "$(cut -f2 "$rec" | sed 1d | tr '\n' ' ')" = "@vitest-agent/plugin @vitest-agent/mcp @vitest-agent/engine vitest vite " ]
	grep -q "^pkg${TAB}vitest${TAB}5.1.2${TAB}-${TAB}$P/node_modules/.pnpm/vitest@5.1.2_peers1/node_modules/vitest\$" "$rec"
	grep -q "^pkg${TAB}vite${TAB}8.4.1${TAB}-${TAB}$P/node_modules/.pnpm/vite@8.4.1/node_modules/vite\$" "$rec"
}

@test "the Copilot launcher cannot learn the project and records nothing; the hooks stay silent" {
	_reset
	va_fp_install
	va_fp_serve copilot
	sleep 0.3
	[ ! -d "$BATS_TEST_TMPDIR/data/mcp-server" ]
	va_fp_install vitest@5.1.2_peers2
	_install copilot
	assert_hook_noop
}

@test "a launcher with nothing resolvable records nothing and the check is a no-op" {
	_reset
	mkdir -p "$P/node_modules/.bin"
	printf '#!/bin/sh\nexec sleep 120\n' >"$P/node_modules/.bin/vitest-agent-mcp"
	chmod +x "$P/node_modules/.bin/vitest-agent-mcp"
	va_fp_serve copilot
	VA_FP_PID_C=$VA_FP_PID
	va_fp_serve claude 2>/dev/null && return 1
	[ -z "$(va_fp_record "$VA_FP_PID")" ]
	for t in "${VA_TARGETS[@]}"; do
		_prompt "$t"
		assert_hook_noop
		_install "$t"
		assert_hook_noop
	done
}

# --- nothing the server loaded moved ---------------------------------------------

@test "unchanged install: every check stays silent" {
	for t in "${VA_TARGETS[@]}"; do
		_reset
		va_fp_install
		va_fp_serve claude
		_prompt "$t"
		assert_hook_noop
		_install "$t"
		assert_hook_noop
	done
}

@test "a lockfile rewrite that moves nothing the server loaded stays silent" {
	for t in "${VA_TARGETS[@]}"; do
		_reset
		printf 'lockfileVersion: 9\npackages:\n  a\n' >"$P/pnpm-lock.yaml"
		va_fp_install
		va_fp_serve claude
		# A config-dependency bump: the lockfile changes, the install it
		# resolves for the server's packages does not.
		printf 'lockfileVersion: 9\npackages:\n  b\n' >"$P/pnpm-lock.yaml"
		va_fp_pkg "$P/node_modules/.pnpm/unrelated@2.0.0/node_modules/unrelated" unrelated 2.0.0
		va_fp_link "$P/node_modules" unrelated ".pnpm/unrelated@2.0.0/node_modules/unrelated"
		_install "$t"
		assert_hook_noop
		_prompt "$t"
		assert_hook_noop
	done
}

# --- something the server loaded moved ------------------------------------------

@test "vitest's store directory renamed by a peer bump: the prompt warns once, then is silent" {
	for t in "${VA_TARGETS[@]}"; do
		_reset
		va_fp_install
		va_fp_serve claude
		va_fp_install vitest@5.1.2_peers2
		_prompt "$t"
		_assert_warned "$t" UserPromptSubmit "vitest 5.1.2 (reinstalled at another path)"
		_prompt "$t"
		assert_hook_noop
		_install "$t"
		assert_hook_noop
	done
}

@test "vitest's store directory renamed: an install-like Bash command warns on PostToolUse, then the prompt is silent" {
	for t in "${VA_TARGETS[@]}"; do
		_reset
		va_fp_install
		va_fp_serve claude
		va_fp_install vitest@5.1.2_peers2
		_install "$t"
		_assert_warned "$t" PostToolUse "vitest 5.1.2 (reinstalled at another path)"
		_prompt "$t"
		assert_hook_noop
	done
}

@test "an upgrade in place at the same path (a hoisted layout) warns with both versions" {
	for t in "${VA_TARGETS[@]}"; do
		_reset
		va_fp_install
		va_fp_serve claude
		va_fp_pkg "$P/node_modules/.pnpm/vite@8.4.1/node_modules/vite" vite 8.4.2
		_install "$t"
		_assert_warned "$t" PostToolUse "vite 8.4.1 -> 8.4.2"
	done
}

@test "a package the server loaded that is gone warns that it was removed" {
	for t in "${VA_TARGETS[@]}"; do
		_reset
		va_fp_install
		va_fp_serve claude
		rm "$P/node_modules/vitest"
		_install "$t"
		_assert_warned "$t" PostToolUse "vitest 5.1.2 (removed)"
		# vite resolves from vitest, so it is gone with it.
		[[ "$(va_context "$t")" == *"vite 8.4.1 (removed)"* ]]
	done
}

@test "a workspace-linked server whose dependency is repointed warns (the dogfood layout)" {
	for t in "${VA_TARGETS[@]}"; do
		_reset
		va_fp_install
		# mcp as workspace source: a real directory outside node_modules with
		# its own dependency links, as packages/mcp is in this repository.
		local ws="$P/packages/mcp"
		rm -rf "$ws"
		va_fp_pkg "$ws" @vitest-agent/mcp 6.4.3
		va_fp_pkg "$P/node_modules/.pnpm/@effected+env@0.12.0/node_modules/@effected/env" @effected/env 0.12.0
		va_fp_pkg "$P/node_modules/.pnpm/@effected+env@0.12.1/node_modules/@effected/env" @effected/env 0.12.1
		va_fp_link "$ws/node_modules" @effected/env "../../../node_modules/.pnpm/@effected+env@0.12.0/node_modules/@effected/env"
		va_fp_link "$P/node_modules/.pnpm/@vitest-agent+plugin@6.3.2/node_modules" @vitest-agent/mcp "$ws"
		va_fp_serve claude
		va_fp_link "$ws/node_modules" @effected/env "../../../node_modules/.pnpm/@effected+env@0.12.1/node_modules/@effected/env"
		_install "$t"
		_assert_warned "$t" PostToolUse "@vitest-agent/mcp 6.4.3 (its dependencies changed)"
	done
}

@test "a second move after a warning warns again" {
	_reset
	va_fp_install
	va_fp_serve claude
	va_fp_install vitest@5.1.2_peers2
	_prompt claude
	_assert_warned claude UserPromptSubmit "vitest 5.1.2 (reinstalled at another path)"
	va_fp_install vitest@5.1.3_peers3 5.1.3
	_prompt claude
	_assert_warned claude UserPromptSubmit "vitest 5.1.2 -> 5.1.3"
	_prompt claude
	assert_hook_noop
}

@test "a Bash command that cannot move the install is ignored and the prompt still catches the move" {
	for t in "${VA_TARGETS[@]}"; do
		_reset
		va_fp_install
		va_fp_serve claude
		va_fp_install vitest@5.1.2_peers2
		_bash "$t" "pnpm exec vitest run"
		assert_hook_noop
		_bash "$t" "ls node_modules/.bin"
		assert_hook_noop
		_prompt claude
		_assert_warned claude UserPromptSubmit "vitest 5.1.2 (reinstalled at another path)"
	done
}

@test "every package manager verb and a branch switch count as install-like" {
	local cmd
	for cmd in "pnpm install" "pnpm i" "pnpm add -D vitest" "pnpm --filter x update" "pnpm up --latest" "pnpm remove foo" \
		"npm install" "npm ci" "npm uninstall foo" "yarn add foo" "yarn install --immutable" "bun add foo" "bun install" \
		"git checkout feat/x" "git switch main" "git pull --rebase" "git rebase main" "cd pkg && pnpm install && pnpm test"; do
		_reset
		va_fp_install
		va_fp_serve claude
		va_fp_install vitest@5.1.2_peers2
		_bash claude "$cmd"
		echo "command: $cmd" >&2
		_assert_warned claude PostToolUse "vitest 5.1.2"
	done
}

@test "a non-Bash PostToolUse is a no-op" {
	for t in "${VA_TARGETS[@]}"; do
		_reset
		va_fp_install
		va_fp_serve claude
		va_fp_install vitest@5.1.2_peers2
		va_hook "$t" hooks/install-drift/check.sh "$(va_fx post-tool-use-bash-pnpm-install.json '{"tool_name":"Read","tool_input":{"file_path":"pnpm-lock.yaml"}}')"
		assert_hook_noop
	done
}

# --- restarts and several servers --------------------------------------------------

@test "a restart (/mcp, /reload-plugins) writes a fresh record and the warning clears with no SessionStart" {
	for t in "${VA_TARGETS[@]}"; do
		_reset
		va_fp_install
		va_fp_serve claude
		local old=$VA_FP_PID
		va_fp_install vitest@5.1.2_peers2
		_install "$t"
		_assert_warned "$t" PostToolUse "vitest 5.1.2"
		va_fp_stop "$old"
		va_fp_serve claude
		_prompt "$t"
		assert_hook_noop
		_install "$t"
		assert_hook_noop
		# The exited server's record is pruned.
		[ -z "$(va_fp_record "$old")" ]
	done
}

@test "a record whose server has exited is ignored and removed" {
	_reset
	va_fp_install
	va_fp_serve claude
	local rec
	rec=$(va_fp_record "$VA_FP_PID")
	va_fp_stop "$VA_FP_PID"
	va_fp_install vitest@5.1.2_peers2
	_prompt claude
	assert_hook_noop
	[ ! -e "$rec" ]
}

@test "two sessions in one project: each hook reads its own session's server" {
	_reset
	va_fp_install
	va_fp_serve claude other-session
	va_fp_install vitest@5.1.2_peers2
	# This session's server started after the move, so it holds the new path.
	va_fp_serve claude "$CHAT_ID"
	_prompt claude
	assert_hook_noop
	_prompt claude '{"session_id":"other-session"}'
	_assert_warned claude UserPromptSubmit "vitest 5.1.2 (reinstalled at another path)"
}

@test "after /clear the session id matches no record, so the newest live server for the project is read" {
	_reset
	va_fp_install
	va_fp_serve claude
	va_fp_install vitest@5.1.2_peers2
	_prompt claude '{"session_id":"cleared-session"}'
	_assert_warned claude UserPromptSubmit "vitest 5.1.2 (reinstalled at another path)"
}

@test "SessionStart no longer records a fingerprint of its own" {
	_reset
	va_fp_install
	va_hook claude hooks/session/start.sh "$(va_fx session-start.json)"
	assert_hook_exit 0
	[ ! -e "$BATS_TEST_TMPDIR/data/mcp-server" ]
	[ ! -e "$BATS_TEST_TMPDIR/data/lockfile" ]
}

@test "the check stays well inside its 5 s timeout" {
	_reset
	va_fp_install
	va_fp_serve claude
	va_fp_install vitest@5.1.2_peers2
	local start end
	start=$(date +%s)
	_prompt claude
	end=$(date +%s)
	[ $((end - start)) -lt 3 ]
}

@test "the generated hooks files register the check on PostToolUse Bash and UserPromptSubmit on both hosts" {
	local claude="$PLUGIN_DIR/builds/claude/hooks/hooks.json"
	local copilot="$PLUGIN_DIR/builds/copilot/com.github.copilot/hooks/hooks.json"
	[ "$(jq -r '[.hooks.PostToolUse[] | select(.hooks[0] | tostring | contains("install-drift/check.sh")) | .matcher] | unique | join(",")' "$claude")" = Bash ]
	# One Claude Code entry per `if` rule (hook-if.bats holds the rules to the script).
	[ "$(jq -r '[.hooks.PostToolUse[] | select(.hooks[0] | tostring | contains("install-drift/check.sh")) | .hooks[0].if] | length' "$claude")" = 6 ]
	[ "$(jq -r '[.hooks.UserPromptSubmit[] | .hooks[0] | select(has("if"))] | length' "$claude")" = 0 ]
	[ "$(jq -r '[.hooks.UserPromptSubmit[] | select(.hooks[0] | tostring | contains("install-drift/check.sh"))] | length' "$claude")" = 1 ]
	[ "$(jq -r '[.hooks.PostToolUse[] | select(.bash | contains("install-drift/check.sh")) | .matcher] | join(",")' "$copilot")" = Bash ]
	[ "$(jq -r '[.hooks.UserPromptSubmit[] | select(.bash | contains("install-drift/check.sh"))] | length' "$copilot")" = 1 ]
}
