#!/usr/bin/env bats
# test-engineer-hooks.bats — what the hooks do for the test-engineer agent
# (agents/test-engineer.md, agent_type `vitest-agent:test-engineer`), on both
# targets.
#
# The agent is tracked and nothing more:
#
#   1. SubagentStart registers it and writes its state file, so the
#      attribute-run hook attributes its Vitest runs to it. It gets no
#      <tdd_session> block: it opens no TDD task.
#   2. SubagentStop ends it and removes the state file. It records no
#      tdd_handoff.
#   3. Every hook that asks va_is_tdd_agent stays silent for it: the Bash and
#      edit guard, the goal and behavior delete guard, the artifact recorder
#      and the weakened-test recorder.
#
# Each silent case runs the same payload as tdd-task first and checks that the
# hook acts there, so a payload the hook would ignore for any agent cannot
# pass as silence.

load common

TE=vitest-agent:test-engineer
TDD=vitest-agent:tdd-task
CHAT_ID="bats-test-engineer-session-001"
MAIN_AGENT_ID="bats-main-agent-uuid-te"
PREFIX=mcp__plugin_vitest-agent_mcp__

setup() {
	va_stub_cli '"agent register-agent"*) printf '\''{"agentId":"bats-te-agent-uuid-001","conversationId":"bats-conv-001","mainAgentId":"bats-main-agent-uuid-te","idempotencyKey":"bats-key","idempotencyHit":false}\n'\'' ;;
"agent record test-case-turns"*) printf '\''{"updated":0,"latestTestCaseId":null}\n'\'' ;;
"agent wrapup"*) printf '\''handoff text\n'\'' ;;'
	SEED=$(va_session_env "VITEST_AGENT_MAIN_AGENT_ID=$MAIN_AGENT_ID" "VITEST_AGENT_CHAT_ID=$CHAT_ID")
	STATE_DIR="$BATS_TEST_TMPDIR/data/active-subagents/$CHAT_ID"
}

# _subagent <target> <start|stop> <agent_type>
_subagent() {
	local o
	# Built with jq: bash 3.2 brace-expands a {...,...} literal inside "$(...)".
	o=$(jq -nc --arg s "$CHAT_ID" --arg a "$3" '{session_id: $s, agent_type: $a, agent_id: "host-agent-te-1"}')
	va_hook "$1" "hooks/subagent/$2-tdd.sh" "$(va_fx "subagent-$2-tdd.json" "$o")" --session-env "$SEED"
}

_state_file() { find "$STATE_DIR" -name '*.json' 2>/dev/null | head -1; }

# _pre <target> <script> <agent_type> <tool-name> <tool_input-json>
_pre() {
	local fx
	fx=$(hook_fixture PreToolUse "$(jq -nc --arg a "$3" --arg t "$4" --argjson i "$5" \
		'{agent_type: $a, tool_name: $t, tool_input: $i}')")
	va_hook "$1" "$2" "$fx"
}

# _post <target> <script> <fixture> <agent_type> [tool_input-json]
_post() {
	local o
	o=$(jq -nc --arg a "$4" --argjson i "${5:-null}" \
		'{agent_type: $a} + (if $i == null then {} else {tool_input: $i} end)')
	va_argv_reset
	va_hook "$1" "$2" "$(va_fx "$3" "$o")"
}

# --- 1. SubagentStart ---------------------------------------------------------

@test "SubagentStart registers test-engineer under its own agent type" {
	local call
	for t in "${VA_TARGETS[@]}"; do
		rm -rf "$STATE_DIR"
		va_argv_reset
		_subagent "$t" start "$TE"
		assert_hook_exit 0
		call=$(va_argv_grep 'agent register-agent')
		[[ "$call" == *"--agent-type claude-code-test-engineer"* ]]
		[[ "$call" == *"--parent-agent-id $MAIN_AGENT_ID"* ]]
		call=$(va_argv_grep '--agent-kind subagent')
		[[ "$call" == *"--agent-type test-engineer "* ]]
		[[ "$call" == *"--parent-chat-id $CHAT_ID"* ]]
	done
}

@test "SubagentStart writes the state file attribute-run matches a test-engineer run against" {
	local f
	for t in "${VA_TARGETS[@]}"; do
		rm -rf "$STATE_DIR"
		_subagent "$t" start "$TE"
		f=$(_state_file)
		[ -f "$f" ]
		[ "$(jq -r .agentId "$f")" = bats-te-agent-uuid-001 ]
		[ "$(jq -r .agentType "$f")" = "$TE" ]
		[ "$(jq -r .hostAgentId "$f")" = host-agent-te-1 ]
	done
}

@test "SubagentStart gives test-engineer no <tdd_session> block, and tdd-task still gets one" {
	for t in "${VA_TARGETS[@]}"; do
		rm -rf "$STATE_DIR"
		_subagent "$t" start "$TDD"
		[[ "$(va_context "$t")" == "<tdd_session>"* ]]
		rm -rf "$STATE_DIR"
		_subagent "$t" start "$TE"
		assert_hook_noop
	done
}

@test "SubagentStart still registers tdd-task under its own agent type" {
	for t in "${VA_TARGETS[@]}"; do
		rm -rf "$STATE_DIR"
		va_argv_reset
		_subagent "$t" start "$TDD"
		[[ "$(va_argv_grep 'agent register-agent')" == *"--agent-type claude-code-tdd-task"* ]]
		[[ "$(va_argv_grep '--agent-kind subagent')" == *"--agent-type tdd-task "* ]]
	done
}

# --- 2. SubagentStop ----------------------------------------------------------

@test "SubagentStop ends test-engineer, removes its state file and records no handoff" {
	local f
	for t in "${VA_TARGETS[@]}"; do
		rm -rf "$STATE_DIR"
		_subagent "$t" start "$TE"
		f=$(_state_file)
		[ -f "$f" ]
		va_argv_reset
		_subagent "$t" stop "$TE"
		assert_hook_noop
		[[ "$(va_argv_grep 'agent end-agent')" == "agent end-agent --agent-id bats-te-agent-uuid-001"* ]]
		[ ! -f "$f" ]
		[ -z "$(va_argv_grep 'agent wrapup')" ]
		[ -z "$(va_argv_grep 'tdd_handoff')" ]
	done
}

@test "SubagentStop still records the handoff for tdd-task" {
	for t in "${VA_TARGETS[@]}"; do
		rm -rf "$STATE_DIR"
		_subagent "$t" start "$TDD"
		va_argv_reset
		_subagent "$t" stop "$TDD"
		assert_hook_noop
		[[ "$(va_argv_grep 'agent wrapup')" == *"--kind tdd_handoff"* ]]
	done
}

@test "a test-engineer stop leaves a tdd-task state file alone" {
	local tdd_file
	for t in "${VA_TARGETS[@]}"; do
		rm -rf "$STATE_DIR"
		mkdir -p "$STATE_DIR"
		tdd_file="$STATE_DIR/1000000000-11111.json"
		jq -cn '{agentId:"agent-uuid-TDD",agentType:"vitest-agent:tdd-task",syntheticKey:"k",startedAt:"2026-05-01T10:00:00Z"}' >"$tdd_file"
		va_argv_reset
		_subagent "$t" stop "$TE"
		assert_hook_noop
		[ -f "$tdd_file" ]
		[ -z "$(va_argv_grep 'agent end-agent')" ]
	done
}

# --- 3. the tdd-task hooks stay silent ------------------------------------------

@test "bash-tdd.sh denies no Vitest flag for test-engineer" {
	local cmd
	for t in "${VA_TARGETS[@]}"; do
		for cmd in 'pnpm vitest run -u' 'pnpm vitest run --bail' 'pnpm vitest run -t "adds two"' 'pnpm vitest run --reporter=silent'; do
			_pre "$t" hooks/pre-tool-use/bash-tdd.sh "$TDD" Bash "$(jq -nc --arg c "$cmd" '{command: $c}')"
			[ "$(va_decision "$t")" = deny ]
			_pre "$t" hooks/pre-tool-use/bash-tdd.sh "$TE" Bash "$(jq -nc --arg c "$cmd" '{command: $c}')"
			assert_hook_noop
		done
	done
}

@test "bash-tdd.sh denies no snapshot or config edit for test-engineer" {
	local snap='{"file_path":"a/__snapshots__/x.snap","old_string":"a","new_string":"b"}'
	local config='{"file_path":"vitest.config.ts","old_string":"a","new_string":"setupFiles: [\"./setup.ts\"]"}'
	for t in "${VA_TARGETS[@]}"; do
		_pre "$t" hooks/pre-tool-use/bash-tdd.sh "$TDD" Edit "$snap"
		[ "$(va_decision "$t")" = deny ]
		_pre "$t" hooks/pre-tool-use/bash-tdd.sh "$TE" Edit "$snap"
		assert_hook_noop
		_pre "$t" hooks/pre-tool-use/bash-tdd.sh "$TDD" Edit "$config"
		[ "$(va_decision "$t")" = deny ]
		_pre "$t" hooks/pre-tool-use/bash-tdd.sh "$TE" Edit "$config"
		assert_hook_noop
		_pre "$t" hooks/pre-tool-use/bash-tdd.sh "$TE" Bash '{"command":"rm a/__snapshots__/x.snap"}'
		assert_hook_noop
	done
}

@test "bash-tdd.sh sends test-engineer no run_tests reminder on a shell Vitest run" {
	for t in "${VA_TARGETS[@]}"; do
		_pre "$t" hooks/pre-tool-use/bash-tdd.sh "$TE" Bash '{"command":"pnpm vitest run src/a.test.ts"}'
		assert_hook_noop
	done
}

@test "tdd-restricted.sh leaves a goal or behavior delete alone for test-engineer" {
	for t in "${VA_TARGETS[@]}"; do
		_pre "$t" hooks/pre-tool-use/tdd-restricted.sh "$TDD" "${PREFIX}tdd_goal" '{"action":"delete","id":1}'
		[ "$(va_decision "$t")" = deny ]
		_pre "$t" hooks/pre-tool-use/tdd-restricted.sh "$TE" "${PREFIX}tdd_goal" '{"action":"delete","id":1}'
		assert_hook_noop
		_pre "$t" hooks/pre-tool-use/tdd-restricted.sh "$TE" "${PREFIX}tdd_behavior" '{"action":"delete","id":1}'
		assert_hook_noop
	done
}

@test "tdd-artifact.sh records nothing for a test-engineer edit or test run" {
	for t in "${VA_TARGETS[@]}"; do
		_post "$t" hooks/post-tool-use/tdd-artifact.sh post-tool-use-write-test.json "$TDD"
		[ -n "$(va_argv_grep 'agent record tdd-artifact')" ]
		_post "$t" hooks/post-tool-use/tdd-artifact.sh post-tool-use-write-test.json "$TE"
		assert_hook_noop
		[ "$(va_argv_count)" -eq 0 ]
		_post "$t" hooks/post-tool-use/tdd-artifact.sh post-tool-use-edit-prod.json "$TE"
		assert_hook_noop
		[ "$(va_argv_count)" -eq 0 ]
		_post "$t" hooks/post-tool-use/tdd-artifact.sh post-tool-use-bash-vitest.json "$TE"
		assert_hook_noop
		[ "$(va_argv_count)" -eq 0 ]
	done
}

@test "test-quality.sh records no test_weakened artifact for test-engineer" {
	local input
	input=$(jq -nc '{file_path: "/tmp/example.test.ts", content: "it.skip(\"adds\", () => {});\n"}')
	for t in "${VA_TARGETS[@]}"; do
		_post "$t" hooks/post-tool-use/test-quality.sh post-tool-use-write-test.json "$TDD" "$input"
		[[ "$(va_argv_grep 'agent record tdd-artifact')" == *"test_weakened"* ]]
		_post "$t" hooks/post-tool-use/test-quality.sh post-tool-use-write-test.json "$TE" "$input"
		assert_hook_noop
		[ "$(va_argv_count)" -eq 0 ]
	done
}
