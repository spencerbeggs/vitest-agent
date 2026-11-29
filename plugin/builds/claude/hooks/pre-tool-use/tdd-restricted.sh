#!/bin/bash
# PreToolUse hook for the tdd-task subagent — restricted MCP tools.
#
# Defense-in-depth for the tdd-task agent's `tools:` array. Even if the
# agent's tool registry drifts (or the agent attempts a tool not listed in its
# frontmatter), this hook explicitly denies destructive MCP calls so the
# safety property "tdd-task never deletes goals or behaviors" stays
# load-bearing.
#
# Denied (matched on operation name, any of this plugin's tool prefixes):
#   - tdd_goal { action: "delete" }      — orchestrator must use status:'abandoned'
#   - tdd_behavior { action: "delete" }  — same
#
# The server has no tool that writes an artifact (only tdd_artifact_list), so
# there is nothing to deny there: artifacts are written by the PostToolUse
# hooks through the CLI.
#
# Non-orchestrator agents (main agent, other subagents) are unaffected and fall
# through to the standard permission flow. Deletes are also never auto-allowed
# by pre-tool-use/mcp.sh, so the main agent still confirms a cascade-delete.
#
# It fails open, as it always has: on Copilot the entry has no host matcher
# (the MCP tool spelling there is unmeasured), so it runs on every tool call,
# and a fail-closed crash would deny all of them.

set -euo pipefail

. "$(dirname "$0")/../lib/pluginfinity/hook.sh"
. "$(dirname "$0")/../lib/vitest-agent/common.sh"
hook_require_input

agent_type=$(hook_input agent_type)
[ -n "$agent_type" ] || agent_type=$(hook_input matcher.agent_type)

if ! va_is_tdd_agent "$agent_type"; then
	hook_noop
	exit 0
fi

op=$(va_mcp_op "$(hook_input tool_name)") || op=""
action=$(hook_input tool_input.action)

case "$op" in
tdd_goal)
	if [ "$action" = "delete" ]; then
		hook_deny "Do not delete a goal from the tdd-task agent: the row is the record of the work. To drop the goal, call tdd_goal({ action: 'update', id, status: 'abandoned' }). Only the main agent deletes, after the user confirms."
		exit 0
	fi
	;;
tdd_behavior)
	if [ "$action" = "delete" ]; then
		hook_deny "Do not delete a behavior from the tdd-task agent: the row is the record of the work. To drop the behavior, call tdd_behavior({ action: 'update', id, status: 'abandoned' }). Only the main agent deletes, after the user confirms."
		exit 0
	fi
	;;
esac

hook_noop
