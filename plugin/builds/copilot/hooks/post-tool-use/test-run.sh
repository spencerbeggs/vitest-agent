#!/bin/bash
# PostToolUse hook: detect vitest runs, associate the run with the current
# session, and suggest MCP tools for analysis the first time a run fails.

set -euo pipefail

. "$(dirname "$0")/../lib/pluginfinity/hook.sh"
. "$(dirname "$0")/../lib/vitest-agent/common.sh"
hook_require_input

command=$(hook_input tool_input.command)

# Is the command a Vitest run? va_is_vitest_cmd (common.sh) is the shared
# definition: vitest or jest as a command, bare, by path or through a package
# manager, or a package-manager `test` script. A bats run is a test run too,
# but it writes no reporter run to attribute, so it is left alone here.
if ! va_is_vitest_cmd "$command"; then
	hook_noop
	exit 0
fi

chat_id=$(hook_input session_id)
cwd=$(hook_input cwd)

# Associate the latest test run with the current session. Best-effort: errors
# are ignored so the hook never blocks on a DB failure. Both CLI calls discard
# stdout — `record test-case-turns` prints a JSON object that must not reach
# the host.
if [ -n "$chat_id" ] && [ -n "$cwd" ] && cli=$(va_cli "$cwd"); then
	(cd "$cwd" && $cli agent record run-trigger \
		--chat-id "$chat_id" \
		--invocation-method bash >/dev/null 2>&1) || true
	(cd "$cwd" && $cli agent record test-case-turns \
		--chat-id "$chat_id" >/dev/null 2>&1) || true
fi

exit_code=$(hook_input tool_response.exit_code)
[ -n "$exit_code" ] || exit_code=$(hook_input tool_response.code)
[ -n "$exit_code" ] || exit_code=0

# Silent on success: a tip on every run teaches the agent to skip the tip.
if [ "$exit_code" = "0" ]; then
	hook_noop
	exit 0
fi

# The guidance points at the MCP tools, so it is sent only where the MCP
# server can see this project, and once per session: the marker under the
# plugin's data directory records that it went out. A session id that cannot
# name a file, or a data directory that cannot be written, sends it again
# rather than never.
if ! hook_supports server-project; then
	hook_noop
	exit 0
fi
if marker=$(va_note_marker test-failure-guidance "$chat_id"); then
	if [ -e "$marker" ]; then
		hook_noop
		exit 0
	fi
	(mkdir -p "$(dirname "$marker")" && : >"$marker") 2>/dev/null || hook_debug "could not write $marker"
fi

hook_context "<test_failure_guidance>
This Vitest run failed. When the project's Vitest config loads AgentPlugin, the run is already recorded, so these tools hold its result:
- test({ action: 'get', fullName, project? }): one test's errors, history and classification
- test_errors({ project }): the errors, by type
- test_history({ project, testName }): whether the failure is flaky
- test({ action: 'for_file', filePath }): the tests related to a file
- file_coverage: coverage for the affected files
- note({ action: 'create', ... }): a place to record what you find

For the rerun, use run_tests: it returns the structured result. Use the shell only for a bats suite, or for a Vitest flag that run_tests does not have. For coverage, pass coverage: true to run_tests.

This note is sent once per session.
</test_failure_guidance>"
