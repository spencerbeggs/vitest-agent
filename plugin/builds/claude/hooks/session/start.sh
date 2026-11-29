#!/bin/bash
# SessionStart hook: orientation triage injection + sessions row write.
#
# Per Decision D1, the orientation triage report is injected here as context.
# The sessions row is written with triage_was_non_empty so acceptance metric #3
# is queryable.
#
# Session values (the canonical chat / conversation / agent ids and the sidecar
# path) are set with hook_env_set, which records them in the plugin's session
# env: every later hook reads them as plain variables, and on Claude Code the
# model's Bash tool sees them too. The one hand-written file left is the MCP
# server's recovery surface, ~/.claude/session-env/<chat_id>/vitest-agent-hook.sh,
# which @vitest-agent/engine's recoverSessionContextFromSessionEnv reads at tool
# call time — an interface of the published MCP server, not hook plumbing.

set -euo pipefail

. "$(dirname "$0")/../lib/pluginfinity/hook.sh"
. "$(dirname "$0")/../lib/vitest-agent/common.sh"
. "$(dirname "$0")/../lib/vitest-agent/mcp-version.sh"
hook_require_input

chat_id=$(hook_input session_id)
transcript_path=$(hook_input transcript_path)
PROJECT_DIR=$(hook_session_dir)

# Never run the CLI against the plugin root: a host that reports no project
# leaves hook_session_dir at the working directory, which on Copilot is the
# plugin itself.
if [ -z "$chat_id" ] || [ -z "$PROJECT_DIR" ] || [ "$PROJECT_DIR" = "$(hook_plugin_root)" ]; then
	hook_noop
	exit 0
fi

# 0. Fingerprint the project's lockfile (issue #461). The MCP server starts
# with this session and caches module paths from this lockfile; the
# lockfile/check.sh hook compares against this record and warns once when the
# lockfile changes. Recording here also resets a warning after a restart
# (startup, resume, clear). A compact keeps the session and its MCP server, so
# an existing record is left alone: a lockfile that changed before the compact
# still has to warn on the next check. Runs before the CLI check so a project
# without the CLI still gets the warning.
_lock_source=$(hook_input source 2>/dev/null || true)
if _lock_state=$(va_lockfile_state "$chat_id"); then
	if [ "$_lock_source" = "compact" ] && [ -f "$_lock_state" ]; then
		hook_debug "lockfile fingerprint kept across compact"
	elif _lock_hash=$(va_lockfile_hash "$PROJECT_DIR"); then
		if mkdir -p "$(dirname "$_lock_state")" 2>/dev/null && printf '%s\n' "$_lock_hash" >"$_lock_state" 2>/dev/null; then
			hook_debug "lockfile fingerprint recorded: $_lock_hash"
		else
			hook_log "failed to write the lockfile fingerprint to $_lock_state"
		fi
	else
		rm -f "$_lock_state" 2>/dev/null || true
	fi
fi

cli=$(va_cli "$PROJECT_DIR") || {
	hook_noop
	exit 0
}

# 1. Generate the triage brief.
triage_md=$(cd "$PROJECT_DIR" && $cli agent triage --format markdown 2>/dev/null || echo "")

# 2. Compute the triage_was_non_empty flag.
if [ -n "$triage_md" ]; then
	triage_flag="--triage-was-non-empty"
else
	triage_flag=""
fi

# 3. Write the sessions row.
project=$(va_project_name "$PROJECT_DIR")
started_at=$(va_now)

hook_debug "session_id=$chat_id PROJECT_DIR=$PROJECT_DIR cli=$cli"

# Capture stderr separately (never 2>&1): pnpm's config notices on stderr must
# not taint the recorded output, and folding them into a jq-parsed capture
# corrupts the JSON.
_session_err=$(mktemp)
# shellcheck disable=SC2086
_session_out=$(cd "$PROJECT_DIR" && $cli agent record session-start \
	--chat-id "$chat_id" \
	--project "$project" \
	--cwd "$PROJECT_DIR" \
	--agent-kind main \
	--started-at "$started_at" \
	$triage_flag 2>"$_session_err") || {
	_rc=$?
	hook_log "record session-start rc=$_rc cc=$chat_id PROJECT_DIR=$PROJECT_DIR: $(cat "$_session_err")"
}
rm -f "$_session_err"
hook_debug "record session-start: $_session_out"

# 3b. Register the main agent in the agent-taxonomy stores (per-project agents
# table + per-client session map). Captures git context + sets the canonical
# conversation_id and main_agent_id UUIDs that env-injection attribution
# depends on. Needs a transcript path, which only Claude Code sends.
agent_id=""
conversation_id=""
main_agent_id=""
if [ -n "$transcript_path" ]; then
	# Capture stderr separately, not via 2>&1: pnpm emits config notices to
	# stderr (e.g. the dual packageManager/devEngines WARN), and folding them
	# into stdout corrupts the JSON the jq calls below parse — silently zeroing
	# agentId and skipping the whole env block (sidecar binary included).
	_register_err=$(mktemp)
	_register_out=$(cd "$PROJECT_DIR" && $cli agent register-agent \
		--host-kind claude-code \
		--agent-type claude-code-main \
		--host-session-id "$chat_id" \
		--transcript-path "$transcript_path" \
		--cwd "$PROJECT_DIR" 2>"$_register_err") || {
		_rc=$?
		hook_log "register-agent rc=$_rc cc=$chat_id: $(cat "$_register_err")"
		_register_out=""
	}
	rm -f "$_register_err"
	if [ -n "$_register_out" ]; then
		agent_id=$(printf '%s' "$_register_out" | jq -r '.agentId // ""' 2>/dev/null || echo "")
		conversation_id=$(printf '%s' "$_register_out" | jq -r '.conversationId // ""' 2>/dev/null || echo "")
		main_agent_id=$(printf '%s' "$_register_out" | jq -r '.mainAgentId // ""' 2>/dev/null || echo "")
		hook_debug "register-agent agentId=$agent_id conversationId=$conversation_id"
	fi
fi

# 3b'. Record the MCP server's version (issue #275) for the run_tests hook's
# injection gate; see lib/vitest-agent/mcp-version.sh. Independent of the
# agent registration: the gate matters whether or not attribution resolved.
_mcp_version=$(va_mcp_version "$PROJECT_DIR") || _mcp_version=""
if [ -n "$_mcp_version" ]; then
	hook_env_set VITEST_AGENT_MCP_VERSION "$_mcp_version"
	hook_debug "resolved @vitest-agent/mcp version: $_mcp_version"
fi

# 3c. Propagate the canonical ids to the session env (every later hook, and
# the model's Bash tool on Claude Code).
if [ -n "$agent_id" ]; then
	hook_env_set VITEST_AGENT_CHAT_ID "$chat_id"
	hook_env_set VITEST_AGENT_CONVERSATION_ID "$conversation_id"
	hook_env_set VITEST_AGENT_MAIN_AGENT_ID "$main_agent_id"
	hook_env_set VITEST_AGENT_AGENT_ID "$main_agent_id"

	# Resolve the sidecar binary path once per session so the PreToolUse Bash
	# hook can skip the PATH lookup on every invocation.
	# `vitest-agent agent sidecar-path` resolves the absolute path via
	# require.resolve (traversing the transitive optionalDependency chain that
	# `command -v` cannot reach) and prints it on success, or prints nothing
	# and exits non-zero when no platform binary is installed.
	_sidecar_bin=$(cd "$PROJECT_DIR" && $cli agent sidecar-path 2>/dev/null) || _sidecar_bin=""
	if [ -n "$_sidecar_bin" ] && [ -x "$_sidecar_bin" ]; then
		hook_env_set VITEST_AGENT_SIDECAR_BIN "$_sidecar_bin"
		hook_debug "resolved sidecar binary: $_sidecar_bin"
	fi

	# The MCP server's call-time recovery surface (see the header). Only a host
	# whose MCP server can learn the project reads it: the engine matches the
	# file's VITEST_AGENT_PROJECT_DIR against the server's project.
	if hook_supports server-project; then
		env_dir="${HOME}/.claude/session-env/${chat_id}"
		case "$chat_id" in
		*/* | *..* | . | *[[:cntrl:]]*) env_dir="" ;;
		esac
		if [ -n "$env_dir" ] && mkdir -p "$env_dir" 2>/dev/null; then
			{
				printf 'export VITEST_AGENT_CHAT_ID=%q\n' "$chat_id"
				printf 'export VITEST_AGENT_CONVERSATION_ID=%q\n' "$conversation_id"
				printf 'export VITEST_AGENT_MAIN_AGENT_ID=%q\n' "$main_agent_id"
				printf 'export VITEST_AGENT_AGENT_ID=%q\n' "$main_agent_id"
				printf 'export VITEST_AGENT_PROJECT_DIR=%q\n' "$PROJECT_DIR"
			} >"${env_dir}/vitest-agent-hook.sh" 2>/dev/null || hook_log "failed to write ${env_dir}/vitest-agent-hook.sh"
		fi
	fi
fi

# 4. Build the context.
#
# One tier-2 block: the default (run tests with run_tests, delegate testable
# work to the TDD agent) with its exceptions named, then the operating facts.
# The triage brief (or the empty-state fallback) follows it.
#
# A host whose MCP server cannot learn the project (hook_supports
# server-project fails: Copilot starts the server in the plugin root) gets a
# short note instead. Telling the agent to prefer tools that cannot see the
# project sends it to empty results, and the triage brief is written around
# those tools, so it is left out there too.
if ! hook_supports server-project; then
	hook_context "<vitest_agent_reporter>
The vitest-agent plugin is installed. On this host its MCP server starts outside the project, so the plugin's MCP tools cannot see this project's tests yet. Run tests through the shell, for example \`pnpm vitest run\`, and read the results from the command's output.
</vitest_agent_reporter>"
	exit 0
fi

mcp_prefix=$(hook_tool_prefix mcp 2>/dev/null) || mcp_prefix="mcp__plugin_vitest-agent_mcp__"
preamble="<important>
<vitest_agent_reporter>

This project has the vitest-agent MCP server. Each Vitest run is recorded in a SQLite database: results, errors, coverage and history. The \`${mcp_prefix}*\` tools read that record.

**Run tests with \`run_tests\`.** It returns the structured result, and every query tool then reads the same run. Use the shell only for a \`bats\` suite, or for a Vitest flag that \`run_tests\` does not have, such as \`--coverage\`. \`help\` lists every tool. The triage brief below pairs the most useful tools with the situations that call for them.

**A TDD task agent is available.** It runs a red → green → refactor loop with evidence-bound phase transitions, a commit per cycle, a recorded hypothesis before each production edit, and detection of skipped tests and snapshot edits. When the user asks for a feature, a bug fix or a behavior change that this project's Vitest suite can test, delegate with the \`/vitest-agent:tdd <goal>\` skill, which dispatches the \`vitest-agent:tdd-task\` agent. Do the work yourself only for:

- a refactor with no behavior change
- a spike the user calls throwaway
- a task with no code to test: docs, configuration, a dependency bump

If you cannot tell whether a request calls for TDD, ask the user once.

This conversation's session id is \`$chat_id\`. The MCP server reads it from the environment SessionStart wrote, so session-aware tools attribute their calls without it being passed.

</vitest_agent_reporter>

<vitest_agent_operating_facts>
The MCP server exposes six framing prompts: \`triage\`, \`why-flaky\`, \`regression-since-pass\`, \`explain-failure\`, \`tdd-resume\`, \`wrapup\`. Load the \`operating-vitest-agent\` skill before your first \`run_tests\` call. Three facts cost agents the most:

1. A full suite on a large repo outruns the 120 s default \`timeout\`. Scope the run or pass a larger \`timeout\`.
2. Every checkout of the repo shares one database. In a git worktree, pass \`projectRoot\` to \`run_tests\`.
3. Narrow \`test_history\` with \`testName\` or \`modulePath\`.
</vitest_agent_operating_facts>
</important>"

# Prefer triage when non-empty; fall back to the empty-state message.
if [ -n "$triage_md" ]; then
	context="$preamble

$triage_md"
else
	context="$preamble

_No orientation signal yet (no failing tests, flaky tests, or open TDD sessions). To populate the database, run one project first (\`run_tests({ project: \"<name>\" })\`); a full suite needs a \`timeout\` that fits it (default 120 s). Or call \`help\` to see the full tool list._"
fi

hook_context "$context"
