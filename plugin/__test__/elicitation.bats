#!/usr/bin/env bats
# elicitation.bats — hooks/elicitation/session-id.sh and result-record.sh.
#
# Claude Code only: Copilot has no elicitation events, and its build omits
# both entries (hook-output.bats pins that), so there is no built entry to run
# there.

load common

SESSION_ID=hooks/elicitation/session-id.sh
RESULT=hooks/elicitation/result-record.sh

# _elicit <overrides-json>: an Elicitation event for the session-id hook.
_elicit() {
	run_hook claude "$SESSION_ID" "$(hook_fixture Elicitation "$1")"
}

@test "answers this plugin's server with the session id" {
	local server
	for server in plugin:vitest-agent:mcp mcp plugin:vitest-agent:vitest-agent vitest-agent; do
		_elicit "$(jq -nc --arg s "$server" '{mcp_server_name: $s, session_id: "sess-123"}')"
		assert_hook_exit 0
		assert_hook_json .hookSpecificOutput.hookEventName Elicitation
		assert_hook_json .hookSpecificOutput.action accept
		assert_hook_json .hookSpecificOutput.content.sessionId sess-123
	done
}

@test "stays out of another server's elicitation" {
	_elicit '{"mcp_server_name":"plugin:other:server","session_id":"sess-123"}'
	assert_hook_noop
	_elicit '{"session_id":"sess-123"}'
	assert_hook_noop
}

@test "does nothing without a session id" {
	_elicit '{"mcp_server_name":"plugin:vitest-agent:mcp","session_id":""}'
	assert_hook_noop
}

@test "the result hook answers with a no-op" {
	run_hook claude "$RESULT" "$(hook_fixture ElicitationResult '{"mcp_server_name":"plugin:vitest-agent:mcp","action":"accept"}')"
	assert_hook_noop
}

@test "the Copilot build has neither script's entry" {
	run grep -c elicitation "$PLUGIN_DIR/builds/copilot/com.github.copilot/hooks/hooks.json"
	[ "$output" = 0 ]
}
