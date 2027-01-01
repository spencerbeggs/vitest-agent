#!/usr/bin/env bats
# hook-output.bats — the response contract every hook keeps, on both targets.
#
# A host parses a hook's stdout as ONE JSON object, so any other byte written
# to it corrupts the payload (issue #373). The pluginfinity hook library writes
# the response but has no stdout fence, so the guarantee rests on every CLI call
# site capturing or redirecting its output. This suite runs every hook against
# a `vitest-agent` that prints noise to stdout on every call and asserts the
# hook still answers with nothing or exactly one JSON object.
#
# It also pins the hook registrations the build generates from
# pluginfinity.config.ts.

load common

setup() {
	va_stub_cli '*) echo "noise: stray CLI stdout $*"; echo "{\"not\":\"the response\"}" ;;'
}

# Exactly one JSON object, or nothing.
_assert_single_response() {
	assert_hook_exit 0
	[ -z "$output" ] && return 0
	[ "$(printf '%s' "$output" | jq -s 'length')" = 1 ]
	printf '%s' "$output" | jq -e 'type == "object"' >/dev/null
	[[ "$output" != *"noise:"* ]]
	[[ "$output" != *'"not":"the response"'* ]]
}

@test "every hook answers with one JSON object even when the CLI prints to stdout" {
	local t entry script fixture
	local cases=(
		"hooks/session/start.sh|session-start.json"
		"hooks/user-prompt-submit/record.sh|user-prompt-submit.json"
		"hooks/install-drift/check.sh|user-prompt-submit.json"
		"hooks/install-drift/check.sh|post-tool-use-bash-pnpm-install.json"
		"hooks/pre-tool-use/record.sh|pre-tool-use-record.json"
		"hooks/pre-tool-use/test-location.sh|post-tool-use-write-test.json"
		"hooks/post-tool-use/test-run.sh|post-tool-use-bash-vitest.json"
		"hooks/post-tool-use/git-commit.sh|post-tool-use-bash-git-commit.json"
		"hooks/post-tool-use/record.sh|post-tool-use-record-write.json"
		"hooks/post-tool-use/tdd-artifact.sh|post-tool-use-run-tests-fail.json"
		"hooks/post-tool-use/test-quality.sh|post-tool-use-write-test.json"
		"hooks/stop/record.sh|stop.json"
		"hooks/pre-compact/record.sh|pre-compact.json"
		"hooks/subagent/start-tdd.sh|subagent-start-tdd.json"
		"hooks/subagent/stop-tdd.sh|subagent-stop-tdd.json"
		"hooks/session/end-record.sh|session-end.json"
	)
	local seed
	seed=$(va_session_env VITEST_AGENT_MAIN_AGENT_ID=m VITEST_AGENT_AGENT_ID=a VITEST_AGENT_CHAT_ID=c VITEST_AGENT_CONVERSATION_ID=v)
	git -C "$(va_project)" init -q
	git -C "$(va_project)" -c user.name=bats -c user.email=bats@example.com commit -q --allow-empty -m x
	for t in "${VA_TARGETS[@]}"; do
		for entry in "${cases[@]}"; do
			script=${entry%%|*}
			fixture=${entry#*|}
			# test-location needs a PreToolUse payload; reuse the write fixture's input.
			if [ "$script" = hooks/pre-tool-use/test-location.sh ]; then
				fixture=$(va_fx "$fixture" '{"hook_event_name":"PreToolUse"}')
			else
				# A failed run, so the hooks that add guidance on failure answer too.
				fixture=$(va_fx "$fixture" '{"tool_response":{"exit_code":1}}')
			fi
			va_hook "$t" "$script" "$fixture" --session-env "$seed"
			_assert_single_response || {
				echo "$t $script: $output" >&2
				return 1
			}
		done
	done
}

@test "the generated Claude Code hooks file pins the registrations" {
	local hooks="$PLUGIN_DIR/builds/claude/hooks/hooks.json"
	# The session env runner comes first, then start.sh with its 30 s budget and no matcher.
	[ "$(jq -r '.hooks.SessionStart | length' "$hooks")" = 2 ]
	[ "$(jq -r '.hooks.SessionStart[1].matcher // "none"' "$hooks")" = none ]
	[ "$(jq -r '.hooks.SessionStart[1].hooks[0].timeout' "$hooks")" = 30 ]
	[ "$(jq -r '[.hooks.PreToolUse[] | .matcher // ""] | join(",")' "$hooks")" = 'mcp__(plugin_vitest-agent_mcp|vitest-agent_mcp)__.*,mcp__(plugin_vitest-agent_mcp|vitest-agent_mcp)__(run_tests|test_history),mcp__(plugin_vitest-agent_mcp|vitest-agent_mcp)__(tdd_goal|tdd_behavior),,Bash|Edit|Write|MultiEdit,Write,Bash' ]
	# The Bash hooks that act on few commands carry an `if` rule each, so a plain
	# Bash call spawns none of them; hook-if.bats holds the rules to the scripts.
	[ "$(jq -r '[.hooks.PreToolUse[] | (.hooks[0].if // "")] | join(",")' "$hooks")" = ',,,,,,Bash(*test*)' ]
	[ "$(jq -r '[.hooks.PostToolUse[] | (.matcher // "") + ":" + (.hooks[0].if // "")] | join(",")' "$hooks")" = 'Bash:Bash(*est*),Bash:Bash(*git *),Bash:Bash(*npm*),Bash:Bash(*yarn*),Bash:Bash(*bun*),Bash:Bash(*npx*),Bash:Bash(*corepack*),Bash:Bash(*git*),:,:,:' ]
	# No two handlers under one event share command plus args. The entries of a
	# script with several `if` rules would otherwise differ only in `if`, and a
	# host that drops identical handlers first would keep one rule.
	[ "$(jq -r '[.hooks | to_entries[] | .key as $e | .value[].hooks[] | $e + " " + .command + " " + ((.args // []) | join(" "))] | group_by(.) | map(select(length > 1)) | length' "$hooks")" = 0 ]
	[ "$(jq -r '[.hooks.PostToolUse[].hooks[0] | select(any(.args[]; endswith("install-drift/check.sh"))) | .args[-1]] | join(",")' "$hooks")" = '--if=Bash(*npm*),--if=Bash(*yarn*),--if=Bash(*bun*),--if=Bash(*npx*),--if=Bash(*corepack*),--if=Bash(*git*)' ]
	# `if` is evaluated on tool events only: on any other event the hook would never run.
	[ "$(jq -r '[.hooks | to_entries[] | select(.key != "PreToolUse" and .key != "PostToolUse") | .value[].hooks[] | select(has("if"))] | length' "$hooks")" = 0 ]
	[ "$(jq -r '.hooks | keys | join(",")' "$hooks")" = 'Elicitation,ElicitationResult,PostToolUse,PostToolUseFailure,PreCompact,PreToolUse,SessionEnd,SessionStart,Stop,SubagentStart,SubagentStop,UserPromptSubmit' ]
	# No entry fails closed: every hook here records or advises, none guards.
	# (A module entry's wrapper reads the variable; none sets it.)
	run grep -c 'PLUGINFINITY_FAIL_CLOSED=' "$hooks"
	[ "$output" = 0 ]
}

@test "the generated Copilot hooks file omits the elicitation events" {
	local hooks="$PLUGIN_DIR/builds/copilot/com.github.copilot/hooks/hooks.json"
	[ "$(jq -r '.hooks | keys | join(",")' "$hooks")" = 'PostToolUse,PostToolUseFailure,PreCompact,PreToolUse,SessionEnd,SessionStart,Stop,SubagentStop,UserPromptSubmit,subagentStart' ]
}

@test "the generated Copilot hooks file has no if rule and runs each script once per event" {
	local hooks="$PLUGIN_DIR/builds/copilot/com.github.copilot/hooks/hooks.json"
	run grep -c '"if"' "$hooks"
	[ "$output" = 0 ]
	# Copilot has no `if`, so an entry repeated per rule would run its script repeatedly.
	[ "$(jq -r '[.hooks | to_entries[] | .key as $e | .value[] | tojson | capture("(?<s>hooks/[a-z/-]+\\.sh)") | $e + " " + .s] | group_by(.) | map(select(length > 1)) | length' "$hooks")" = 0 ]
}

@test "the MCP server is declared on both hosts through the one launcher" {
	[ "$(jq -c '.mcpServers.mcp.args' "$PLUGIN_DIR/builds/claude/.claude-plugin/plugin.json")" = '["${CLAUDE_PLUGIN_ROOT}/bin/start-mcp.sh","--noop=1"]' ]
	[ "$(jq -r '.mcpServers.mcp.args[0]' "$PLUGIN_DIR/builds/copilot/mcp.json")" = '${PLUGIN_ROOT}/bin/start-mcp.sh' ]
}

@test "both manifests carry the package version" {
	local version
	version=$(jq -r .version "$PLUGIN_DIR/package.json")
	[ "$(jq -r .version "$PLUGIN_DIR/builds/claude/.claude-plugin/plugin.json")" = "$version" ]
	[ "$(jq -r .version "$PLUGIN_DIR/builds/copilot/plugin.json")" = "$version" ]
}
