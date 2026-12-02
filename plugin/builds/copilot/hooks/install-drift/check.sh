#!/bin/bash
# Install drift under the running MCP server (issue #461), registered on
# PostToolUse (Bash) and on UserPromptSubmit as the fallback.
#
# The vitest-agent MCP server is one long-lived Node process that keeps every
# module it has loaded. When an install moves a package it loaded (vitest's
# pnpm store directory renamed by a peer bump, an upgrade in place, a
# workspace dependency repointed), run_tests fails every file with "Worker
# forks emitted error" and total 0, or returns reason "stale-install", and
# nothing says why. A lockfile change alone moves nothing: what matters is the
# install the server loaded, so that is what is compared.
#
# bin/start-mcp.sh records, just before it execs the server, what that server
# will load (server-fingerprint.sh: realpath, version and dependency links of
# the carrier, mcp, engine, vitest and vite). This hook resolves the same
# packages now and, when one the server loaded has moved, tells the user
# (systemMessage) and the agent (additionalContext) once per distinct drift.
# A restart writes a fresh record, so the warning clears itself.
#
# Fails open everywhere: no record (Copilot's launcher cannot learn the
# project), no state dir, nothing resolvable is a no-op.

set -euo pipefail

. "$(dirname "$0")/../lib/pluginfinity/hook.sh"
. "$(dirname "$0")/../lib/vitest-agent/common.sh"
hook_require_input

event=$(hook_event 2>/dev/null) || event=""

# On PostToolUse only a Bash command that can move installed packages
# re-checks; everything else is left to the prompt fallback.
if [ "$event" = PostToolUse ]; then
	tool_name=$(hook_input tool_name)
	if [ "$tool_name" != "Bash" ]; then
		hook_noop
		exit 0
	fi
	command=$(hook_input tool_input.command)
	if ! va_is_install_cmd "$command"; then
		hook_noop
		exit 0
	fi
	# The entry is registered once per `if` rule on Claude Code, so one call
	# (`pnpm install && git pull`) can start this script twice at once. Both
	# would see the same drift and both would warn; only the first acts.
	va_claim_call install-drift || {
		hook_noop
		exit 0
	}
fi

chat_id=$(hook_input session_id 2>/dev/null) || chat_id=""
PROJECT_DIR=$(hook_session_dir)
if [ -z "$PROJECT_DIR" ] || [ "$PROJECT_DIR" = "$(hook_plugin_root)" ]; then
	hook_noop
	exit 0
fi

record=$(va_server_record_find "$PROJECT_DIR" "$chat_id") || {
	hook_debug "no MCP server record for $PROJECT_DIR"
	hook_noop
	exit 0
}

# Compare each package the server loaded with what resolves now. A package
# the server did not have (absent from the record) cannot be stale in it.
current=$(va_server_packages "$PROJECT_DIR")
tab=$'\t'
drift=""
moved=()
while IFS="$tab" read -r kind name version links path; do
	[ "$kind" = pkg ] || continue
	now=$(printf '%s\n' "$current" | awk -F'\t' -v n="$name" '$1 == "pkg" && $2 == n { print; exit }')
	[ "$now" = "pkg${tab}${name}${tab}${version}${tab}${links}${tab}${path}" ] && continue
	drift+="${now:-gone $name}"$'\n'
	if [ -z "$now" ]; then
		moved+=("$name $version (removed)")
		continue
	fi
	IFS="$tab" read -r _ _ now_version _ now_path <<<"$now"
	if [ "$now_version" != "$version" ]; then
		moved+=("$name $version -> $now_version")
	elif [ "$now_path" != "$path" ]; then
		moved+=("$name $version (reinstalled at another path)")
	else
		moved+=("$name $version (its dependencies changed)")
	fi
done <"$record"

if [ -z "$drift" ]; then
	hook_noop
	exit 0
fi
drift=${drift%$'\n'}

# Warn once per distinct drift: a further prompt with the same install stays
# silent, a second install that moves something else warns again.
warned="$record.warned"
if [ -f "$warned" ] && [ "$(cat "$warned" 2>/dev/null)" = "$drift" ]; then
	hook_noop
	exit 0
fi
printf '%s' "$drift" >"$warned" 2>/dev/null || hook_log "failed to write $warned"

summary=$(printf '%s; ' "${moved[@]}")
summary=${summary%; }
hook_debug "install drift under the MCP server: $summary"

message="vitest-agent: the install changed under the running vitest-agent MCP server (${summary}). Restart it with /mcp or restart the session before running tests through it."
context="<stale_mcp_server>
The project's install changed after the vitest-agent MCP server started: ${summary}. The server still holds the old modules.

Until it restarts, run_tests may return reason \"stale-install\", or fail every file with \"Worker forks emitted error\" and report total: 0. Both come from the stale server, not from the tests: do not debug them as test failures.

Ask the user to restart the MCP server (/mcp) or the session, then rerun the tests.
</stale_mcp_server>"

# Both the user and the agent get told where the host shows both; the library
# sends one response per run, so the combined shape goes through hook_raw on
# the host that honours it. Elsewhere, whichever half the host shows.
if hook_supports system_message && hook_supports context; then
	body=$(jq -nc --arg e "$event" --arg m "$message" --arg c "$context" \
		'{systemMessage: $m, hookSpecificOutput: {hookEventName: $e, additionalContext: $c}}')
	hook_raw "$(hook_host)" "$body"
elif hook_supports context; then
	hook_context "$context"
elif hook_supports system_message; then
	hook_system_message "$message"
else
	hook_noop
fi
