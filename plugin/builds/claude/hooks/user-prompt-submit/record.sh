#!/bin/bash
# UserPromptSubmit hook: record the prompt + add a light nudge when the prompt
# looks failure-related.
#
# The host holds the prompt until this hook answers, and on a loaded machine
# one CLI start can take three seconds of the 5 s timeout. So the foreground
# starts the CLI only for a prompt that gets a nudge, and the prompt itself is
# recorded by a detached worker (record-worker.sh), as at SessionEnd.
#
# Per spec W5: nudge to use test_history / failure_signature_get before
# fixing. The nudge text lives in format-wrapup.ts under
# kind=user_prompt_nudge, shared with the MCP tool.
# Copilot drops UserPromptSubmit output, so there the prompt is only recorded.

set -euo pipefail

. "$(dirname "$0")/../lib/pluginfinity/hook.sh"
. "$(dirname "$0")/../lib/vitest-agent/common.sh"
hook_require_input

# Does the prompt look failure-related? FAILURE_PROMPT_PATTERN of
# packages/engine/src/lib/format-wrapup.ts as a POSIX ERE, which has no \b:
# change both together. __test__/fixtures/nudge-prompts.json pins them to the
# same answers. LC_ALL=C keeps "word character" ASCII, as in JavaScript.
looks_failure_related() {
	local LC_ALL=C rc=0
	local gap='[^A-Za-z0-9_.]([^.]*[^A-Za-z0-9_.])?'
	local re="(^|[^A-Za-z0-9_])(test fail|fix${gap}test|why${gap}fail(ing)?|broken test)([^A-Za-z0-9_]|\$)"
	shopt -s nocasematch
	[[ "$1" =~ $re ]] || rc=1
	shopt -u nocasematch
	return "$rc"
}

chat_id=$(hook_input session_id)
cwd=$(hook_input cwd)
prompt=$(hook_input prompt)

hook_debug "session_id=$chat_id cwd=$cwd prompt_len=${#prompt}"

if [ -z "$chat_id" ] || [ -z "$cwd" ] || [ -z "$prompt" ]; then
	hook_noop
	exit 0
fi

cli=$(va_cli "$cwd") || {
	hook_noop
	exit 0
}

# 1. Record the prompt as a user_prompt turn, detached: every worker fd points
# away from this hook's pipes, so the host does not wait for it. The time is
# taken here because the worker's CLI may start seconds later.
# cc_message_id is intentionally omitted: the host envelope does not expose a
# per-message id, and stuffing the session id there breaks downstream "find
# the message that started this thread" queries against the UserPromptPayload
# schema's contract.
payload=$(jq -nc --arg p "$prompt" '{type: "user_prompt", prompt: $p}')
occurred_at=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
nohup bash "$(dirname "$0")/record-worker.sh" "$chat_id" "$cwd" "$cli" "$occurred_at" "$payload" \
	</dev/null >/dev/null 2>&1 &
disown 2>/dev/null || true

# 2. Compute the nudge, only for a prompt that gets one and only where the
# host reads UserPromptSubmit context.
if ! hook_supports context || ! looks_failure_related "$prompt"; then
	hook_noop
	exit 0
fi
nudge=$(cd "$cwd" && $cli agent wrapup \
	--chat-id "$chat_id" \
	--kind user_prompt_nudge \
	--user-prompt-hint "$prompt" \
	--format markdown 2>/dev/null || echo "")

# 3. Add it if non-empty.
if [ -n "$nudge" ]; then
	hook_context "$nudge"
else
	hook_noop
fi
