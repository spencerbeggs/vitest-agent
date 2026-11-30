#!/usr/bin/env bats
# tdd-restricted.bats — hooks/pre-tool-use/tdd-restricted.sh, on both targets.
#
# Inside the tdd-task agent a goal or behavior delete is denied, with the
# status update to use instead. Every other call, and every other agent, gets
# no decision.

load common

HOOK=hooks/pre-tool-use/tdd-restricted.sh
PREFIX=mcp__plugin_vitest-agent_mcp__

setup() {
	va_stub_cli
}

# _run <target> <tool-name> <tool_input-json> [agent_type]
_run() {
	local fx
	fx=$(hook_fixture PreToolUse "$(jq -nc --arg t "$2" --argjson i "$3" --arg a "${4-vitest-agent:tdd-task}" \
		'{agent_type: $a, tool_name: $t, tool_input: $i}')")
	va_hook "$1" "$HOOK" "$fx"
}

@test "denies a goal delete inside tdd-task and names the status update" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" "${PREFIX}tdd_goal" '{"action":"delete","id":1}'
		assert_hook_exit 0
		[ "$(va_decision "$t")" = deny ]
		[[ "$(va_reason "$t")" == *"tdd_goal({ action: 'update', id, status: 'abandoned' })"* ]]
	done
}

@test "denies a behavior delete inside tdd-task and names the status update" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" "${PREFIX}tdd_behavior" '{"action":"delete","id":1}'
		[ "$(va_decision "$t")" = deny ]
		[[ "$(va_reason "$t")" == *"tdd_behavior({ action: 'update', id, status: 'abandoned' })"* ]]
	done
}

@test "denies a delete through the settings.json spelling of the tool" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" mcp__vitest-agent_mcp__tdd_goal '{"action":"delete","id":1}'
		[ "$(va_decision "$t")" = deny ]
	done
}

@test "leaves every other goal and behavior action alone" {
	local action
	for t in "${VA_TARGETS[@]}"; do
		for action in create update list get; do
			_run "$t" "${PREFIX}tdd_goal" "$(jq -nc --arg a "$action" '{action: $a, id: 1}')"
			assert_hook_noop
			_run "$t" "${PREFIX}tdd_behavior" "$(jq -nc --arg a "$action" '{action: $a, id: 1}')"
			assert_hook_noop
		done
	done
}

@test "leaves a delete alone outside tdd-task: the permission prompt decides there" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" "${PREFIX}tdd_goal" '{"action":"delete","id":1}' ''
		assert_hook_noop
		_run "$t" "${PREFIX}tdd_goal" '{"action":"delete","id":1}' 'general-purpose'
		assert_hook_noop
	done
}

@test "leaves other tools alone, a delete on another server's tool included" {
	for t in "${VA_TARGETS[@]}"; do
		_run "$t" "${PREFIX}note" '{"action":"delete","id":1}'
		assert_hook_noop
		_run "$t" mcp__other__tdd_goal '{"action":"delete","id":1}'
		assert_hook_noop
		_run "$t" Bash '{"command":"ls"}'
		assert_hook_noop
	done
}

@test "the built matcher names only the two tools the hook acts on" {
	local hooks="$PLUGIN_DIR/builds/claude/hooks/hooks.json"
	[ "$(jq -r '[.hooks.PreToolUse[] | select(.hooks[0] | tojson | contains("tdd-restricted.sh")) | .matcher] | join(",")' "$hooks")" = 'mcp__(plugin_vitest-agent_mcp|vitest-agent_mcp)__(tdd_goal|tdd_behavior)' ]
}
