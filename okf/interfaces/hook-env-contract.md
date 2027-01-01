---
type: Interface
title: Agent plugin hook environment contract
description: The VITEST_AGENT_* environment surface a hook in the agent plugin or a dispatched subagent may rely on, covering the pluginfinity session values, the MCP server's recovery file, CLI resolution, the PreToolUse allow list, and SubagentStop state-file pairing.
x-okfit-kind: runtime
resource: ../../plugin/hooks
status: draft
tags:
  - tdd
  - dx
  - compat
sources:
  - id: pluginfinity-config
    resource: ../../plugin/pluginfinity.config.ts
  - id: session-start-sh
    resource: ../../plugin/hooks/session/start.sh
  - id: common-sh
    resource: ../../plugin/hooks/lib/vitest-agent/common.sh
  - id: allowlist
    resource: ../../plugin/hooks/lib/vitest-agent/safe-mcp-ops.txt
  - id: pre-tool-use-mcp-sh
    resource: ../../plugin/hooks/pre-tool-use/mcp.sh
  - id: attribute-run-ts
    resource: ../../plugin/hooks/pre-tool-use/attribute-run.ts
  - id: start-tdd-sh
    resource: ../../plugin/hooks/subagent/start-tdd.sh
  - id: stop-tdd-sh
    resource: ../../plugin/hooks/subagent/stop-tdd.sh
  - id: find-cli-sh
    resource: ../../plugin/hooks/lib/vitest-agent/find-cli.sh
  - id: end-record-worker-sh
    resource: ../../plugin/hooks/session/end-record-worker.sh
  - id: server-fingerprint-sh
    resource: ../../plugin/hooks/lib/vitest-agent/server-fingerprint.sh
  - id: start-mcp-sh
    resource: ../../plugin/bin/start-mcp.sh
  - id: engine-session-env
    resource: ../../packages/engine/src/programs/session-env.ts
generated:
  by: okfit/claude-code
  at: 2027-01-01T21:59:25Z
x-okfit-integrity:
  generated:
    body: 874345fa5af0c95a
---

# Agent plugin hook environment contract

## What stays stable

A hook script, the `attribute-run` module hook, or a dispatched subagent may rely on
four things. The session values below are present after `SessionStart` has
registered the agent. The CLI-resolution order holds. The allow list keeps
its line format. The SubagentStop state-file pairing keeps its shape. The
contract holds on both hosts the plugin builds for, except where a section
says Claude Code only.

## The session values

`pluginfinity.config.ts` declares five pluginfinity session-env values
under `env.vars`, each defaulting to `""`[^pluginfinity-config]:

```sh
VITEST_AGENT_CHAT_ID
VITEST_AGENT_CONVERSATION_ID
VITEST_AGENT_MAIN_AGENT_ID
VITEST_AGENT_AGENT_ID
VITEST_AGENT_MCP_VERSION
```

`session/start.sh` sets the four ids with `hook_env_set` after `agent
register-agent` resolves, and sets `VITEST_AGENT_MCP_VERSION` from the
project's `@vitest-agent/mcp` version independently of
registration[^session-start-sh]. `VITEST_AGENT_SIDECAR_BIN` was removed with
the sidecar packages ([Decision 90](../decisions/90-bash-run-attribution.md)). The pluginfinity hook library
loads the values into every later hook, so a hook reads them as plain
variables with no sourcing step. On Claude Code the library also appends
them to `CLAUDE_ENV_FILE`, so the model's Bash tool subprocesses see them.
See [Decision 82](../decisions/82-session-values-through-pluginfinity-session-env.md).

The four ids are the canonical identifiers every attribution path keys on.
A consumer never calls an MCP tool to look up "the current session",
because the ids are already in the environment.

**Unset means not available.** Sourcing `hooks/lib/vitest-agent/common.sh`
unsets every declared name whose value is still `""`[^common-sh]. Before
registration, a hook and the CLI therefore see the name unset rather
than empty. A consumer must
still treat unset and empty as the same signal. Registration needs a
`transcript_path`, which only Claude Code sends, so on Copilot the ids
stay unset for the whole session. See [Limitation: Copilot sessions carry
no agent
attribution](../limitations/copilot-sessions-carry-no-agent-attribution.md).

**`VITEST_AGENT_PROJECT_DIR` is not a session value.** `common.sh` anchors
it to `hook_session_dir` (the session's project root) unless it is already
set, so an explicit per-command value always wins. `VITEST_AGENT_DATA_DIR`
and `VITEST_AGENT_PLUGIN_ROOT` are no longer exported; a hook finds the
plugin data directory with `va_state_dir`.

## The MCP server's recovery file (Claude Code only)

On Claude Code, `session/start.sh` also writes
`~/.claude/session-env/<chat_id>/vitest-agent-hook.sh`, holding `export`
lines for the four ids and `VITEST_AGENT_PROJECT_DIR`, each `printf '%q'`
quoted[^session-start-sh]. The write is guarded by `hook_supports
server-project`, and the chat id is rejected when it contains a path
separator, a dot-path, or a control character. The file is an interface of
the published MCP server, not hook plumbing.
`recoverSessionContextFromSessionEnv` in `@vitest-agent/engine` reads it at
tool-call time to recover attribution after a boot race or
`/reload-plugins`[^engine-session-env]. It stays until the engine reads
pluginfinity's session values directly. No hook reads it.

## Per-command attribution in the model's Bash shell

On Claude Code the model's Bash shell already carries the session ids, so
a Vitest run the main agent starts is attributed with no rewrite. The
PreToolUse `attribute-run` module hook, shipped to Claude Code only, adds
per-command `VITEST_AGENT_CONVERSATION_ID`, `VITEST_AGENT_AGENT_ID` and
`VITEST_AGENT_PARENT_AGENT_ID` assignments in front of each Vitest command
a tracked subagent runs (matched through the state file
below)[^attribute-run-ts]. The Copilot build does not ship the hook, so no
Copilot Bash command is rewritten. A consumer may rely on an assignment the user
wrote being left alone: a command that already names a `VITEST_AGENT_*`
variable is not rewritten. A run with no `VITEST_AGENT_AGENT_ID` in its
environment is attributed by the reporter to the main agent of the host
session (`CLAUDE_CODE_SESSION_ID` / `COPILOT_AGENT_SESSION_ID`), else to
`system`. See [Decision 90](../decisions/90-bash-run-attribution.md) and
[the agent plugin module](../modules/claude-code-plugin.md).

## `VITEST_AGENT_CLI_CMD` override and CLI resolution order

Every hook that shells out to the CLI resolves it through `va_cli` in
`hooks/lib/vitest-agent/find-cli.sh`, the one definition of the lookup.
`common.sh` sources it for the hooks, and `session/end-record-worker.sh`,
which cannot source the hook library, sources it alone. The order
is[^find-cli-sh]:

1. `$VITEST_AGENT_CLI_CMD` verbatim, when non-empty. This is an operator
   or test-harness override, expanded unquoted by call sites.
2. `node_modules/.bin/vitest-agent` in `<dir>` or the nearest directory
   above it that has an executable one, no higher than the repository root
   (the directory that holds `.git`). That is the carrier's bin. `<dir>` is
   the hook's cwd, which follows the session's `cd`, so it is often a
   subdirectory of the project (issue 796). The printed path is
   **relative** to `<dir>` (`../../node_modules/.bin/vitest-agent` from two
   levels down) on purpose: call sites expand it
   unquoted, which a multi-word rung 1 requires, so an absolute path with a
   space would word-split. Every call site therefore runs behind a
   load-bearing `cd "<dir>" &&`.
3. `vitest-agent` on `PATH`.
4. Otherwise `va_cli` returns `1` and prints nothing, and the call site
   answers `hook_noop`. A missing CLI never blocks a tool call.

Hooks never dispatch through a package manager and never fall back to
`npx`. A hook fires far more often than the MCP server starts. A new hook
that needs the CLI must route through `va_cli`, never a hard-coded path.

## The PreToolUse allow list

`hooks/lib/vitest-agent/safe-mcp-ops.txt` is the contract for which of this
plugin's MCP tool calls are auto-permitted without a prompt[^allowlist].
The format is one operation name per line, with blank lines and
`#`-prefixed comments stripped before an exact-match lookup. The hook
strips the host's MCP prefix first with `va_mcp_op`. The action-keyed
consolidated tools (`tdd_task`, `tdd_goal`, `tdd_behavior`, `note`,
`hypothesis`, `inventory`, `test`) are listed alongside `register_agent`
and `tdd_artifact_list`. Listing a consolidated tool does **not** allow
every action on it. `pre-tool-use/mcp.sh` reads `tool_input.action` first
and returns no decision when it is `delete`, so a main-agent delete always
reaches the permission prompt[^pre-tool-use-mcp-sh]. Inside the `tdd-task`
subagent, `pre-tool-use/tdd-restricted.sh` denies a `tdd_goal` /
`tdd_behavior` delete outright ([Decision
D13](../decisions/d13-mcp-permits-agent-restricts.md)). The list ships in
the build, so an edit takes effect only after `pluginfinity build`.

## State-file pairing for SubagentStop

A `SubagentStop` payload carries `agent_type` but not the `agentId` minted
at `SubagentStart`. The bridge is a per-dispatch state file. Both hooks
act for the agents `va_tracked_agent` names, which are `tdd-task` and
`test-engineer`, and for no other subagent[^common-sh]:

- `subagent/start-tdd.sh` writes one file per dispatch to
  `<plugin data>/active-subagents/<chat_id>/<ts>-<pid>.json`, where the
  plugin data directory is `va_state_dir`. The file holds `agentId`,
  `agentType` (the payload's `agent_type`, such as
  `vitest-agent:test-engineer`), `syntheticKey`, and `startedAt`, plus `hostAgentId` (the
  host's own `agent_id` for the subagent) when the payload carries
  one[^start-tdd-sh]. The `attribute-run` hook matches a Bash call's
  `agent_id` against `hostAgentId` to find the subagent's `agentId`.
- `subagent/stop-tdd.sh` pairs on `agentType` with the **oldest
  unconsumed** file, calls `vitest-agent agent end-agent` with its
  `agentId`, and removes the file[^stop-tdd-sh]. Pairing is deterministic
  for sequential same-type dispatches and approximate for concurrent ones,
  though the ended-agent count stays correct. A stop for one agent type
  never consumes a file written for the other.
- `session/end-record-worker.sh` removes the closing session's
  `active-subagents/<chat_id>/` directory, so a file orphaned by a crashed
  stop hook does not accumulate[^end-record-worker-sh].

## Other per-session state in the plugin data directory

`va_state_dir` is the host's plugin data directory (`CLAUDE_PLUGIN_DATA`,
else `COPILOT_PLUGIN_DATA`), else
`${XDG_STATE_HOME:-~/.local/state}/vitest-agent`; it is never the plugin
root.[^server-fingerprint-sh] Besides `active-subagents/`, hooks keep three
kinds of per-session state there, each keyed by `chat_id`:

| Path | Written by | Meaning |
| --- | --- | --- |
| `notes/<chat_id>/<name>` | `va_note_marker` | A note that repeats was already sent this session. `post-tool-use/test-run.sh` uses the name `test-failure-guidance` |
| `calls/<chat_id>/<name>-<tool_use_id>/` | `va_claim_call` | One tool call was claimed by the script `<name>`. `install-drift/check.sh` claims as `install-drift`, because its `PostToolUse` entry is registered once per `if` rule on Claude Code |
| `calls/<chat_id>/bash-start-<tool_use_id>` | `va_mark_call_start`, from `pre-tool-use/bash-tdd.sh` | When a `tdd-task` Bash call started: the file holds the UTC time to the second, and its modification time is the same moment. `post-tool-use/tdd-artifact.sh` compares the latest stored Vitest invocation with the content (`va_call_start`) to tell whether the command ran tests, and test files with the modification time (`va_shell_edited_tests`) to find the ones it changed, then removes the file |

A claim is an atomic `mkdir`: the first run of a script for one tool call
succeeds and a second run finds the directory and stands down. Each
helper refuses a `chat_id` that cannot name a file (empty, containing `/`
or `..`, `.`, or a control character), and `va_claim_call` treats the
`tool_use_id` the same way, as does the start mark. For a note or a claim,
a refusal or an unwritable directory fails toward acting: the note is sent
again and every run proceeds. With no start mark, no shell edit is recorded
for the call, and neither the age nor the result of the latest invocation is checked.[^common-sh] `session/end-record-worker.sh` removes the
markers, the claims and any start mark left behind (a denied call has no
`PostToolUse`), plus the
`lockfile/<chat_id>` fingerprint older plugin versions wrote, for the
closing session.[^end-record-worker-sh]

## MCP server records in the plugin data directory

One more kind of state there is keyed by server process, not by session,
and the MCP loader writes it rather than a hook. Just before
`bin/start-mcp.sh` `exec`s the server for a known project, `va_server_record`
writes what that server will load[^start-mcp-sh][^server-fingerprint-sh]:

| Path | Written by | Meaning |
| --- | --- | --- |
| `mcp-server/<project key>/<pid>` | `va_server_record`, from `bin/start-mcp.sh` | A `session` line (`CLAUDE_CODE_SESSION_ID`, equal to the hooks' `session_id`), then one tab-separated `pkg <name> <version> <links> <realpath>` line each for `@vitest-agent/plugin`, `@vitest-agent/mcp`, `@vitest-agent/engine`, `vitest` and `vite`, as far as each resolves |
| `mcp-server/<project key>/<pid>.warned` | `install-drift/check.sh` | The drift it last warned about, so the same drift is not warned twice |

`<project key>` is the `cksum` of the project's physical path. `<links>`
is a checksum of the symlinks in the package's own `node_modules`, or `-`
when it has none; only a workspace-linked package has them. `exec` keeps
the pid, so `<pid>` names the running server; a record whose pid has
exited is removed, with its `.warned` file, whenever the directory is read.
A restart (`/mcp`, `/reload-plugins`, a new session) writes a fresh record
with no `.warned` beside it, which is how a warning clears itself.
`install-drift/check.sh` reads the record with `va_server_record_find`:
the one whose `session` matches, else the newest live one for the project
(after `/clear` the session id changes but the server keeps running).
`session/start.sh` writes no install or lockfile fingerprint. The Copilot
launcher cannot learn the project, so it writes no record, and the check
does nothing there.

## Operator overrides a hook does not export

These `VITEST_*` variables are read by the family's binaries but never
written by a hook; a human (or a hook author debugging) sets them:

- `VITEST_AGENT_AUDIENCE` (`human | agent | ci`) overrides the audience the
  `vitest-agent` CLI detects; the root `--audience` / `--human` / `--agent`
  / `--ci` flags take precedence over it. Inside an agent session the
  CLI detects an agent audience, so `db reset`'s confirmation prompt is
  unreachable without `--yes`, `--human`, or `VITEST_AGENT_AUDIENCE=human`
  — and `VITEST_AGENT_AGENT_ID`, one of the session values above, blocks
  `db reset` and `coverage rebaseline` outright (exit `4`). See [the CLI
  interface](cli.md).
- `VITEST_AGENT_CONSOLE` overrides the plugin's console mode for the
  detected executor, matched case-insensitively; a value that executor does
  not accept is ignored with one `[vitest-agent:plugin] ignoring
  VITEST_AGENT_CONSOLE=<value>: …` stderr line per run. See
  [AgentPluginOptions](agent-plugin-options.md).
- `VITEST_AGENT_PERSIST` (`0 | false | off` to disable, `1 | true | on`
  to enable, case-insensitive) overrides the plugin's `persist` option in
  either direction — the explicit opt-out of SQLite persistence for a
  runner where nothing reads `data.db` back (issue #625). Never implied by
  `CI`. Any other value is ignored with one `[vitest-agent:plugin] ignoring
  VITEST_AGENT_PERSIST=<value>: …` stderr line per run. See
  [AgentPluginOptions](agent-plugin-options.md#persist--the-explicit-sqlite-opt-out).
- `VITEST_REPORTER_LOG_LEVEL` / `VITEST_REPORTER_LOG_FILE` turn on stderr
  diagnostics (and an NDJSON file). The `vitest-agent` CLI's records,
  migration records included, are NDJSON on stderr for an agent or CI
  audience and plain lines for a person (`--human`). The
  plugin's own debug records (NDJSON
  on stderr with component `vitest-agent:plugin`, for a human at a TTY too)
  need `debug`, `trace`, or `all`; a higher level such as `info` leaves them
  silent.

## What a hook may rely on

- The four id session values are set by the time any post-`SessionStart`
  hook or Bash tool call runs, on a host that sends `transcript_path`.
  `VITEST_AGENT_MCP_VERSION` may be unset on any host.
- `va_cli`'s order (override, nearest `.bin` up to the repository root,
  `PATH`, fail open) never
  changes without every call site changing in the same edit.
- The allow list grants tool-name-level auto-permission for every action
  except `delete`, which `mcp.sh` always leaves to the prompt.
- A `SubagentStart` state file exists for the life of its dispatch and is
  removed by session end at the latest.
- A note marker or a tool-call claim lasts until session end, and its
  absence never blocks a hook from acting. A start mark lasts for one Bash
  call, or until session end when no post-call hook ran.

See [Decision 82](../decisions/82-session-values-through-pluginfinity-session-env.md)
and [Decision D18](../decisions/d18-per-instance-identity-from-claude-plugin-data-and-session-id.md)
for why this surface is shaped the way it is, and [the agent plugin
module](../modules/claude-code-plugin.md) for how the rest of the plugin
consumes it.

[^pluginfinity-config]: `../../plugin/pluginfinity.config.ts`
[^session-start-sh]: `../../plugin/hooks/session/start.sh`
[^common-sh]: `../../plugin/hooks/lib/vitest-agent/common.sh`
[^engine-session-env]: `../../packages/engine/src/programs/session-env.ts`
[^attribute-run-ts]: `../../plugin/hooks/pre-tool-use/attribute-run.ts`
[^allowlist]: `../../plugin/hooks/lib/vitest-agent/safe-mcp-ops.txt`
[^pre-tool-use-mcp-sh]: `../../plugin/hooks/pre-tool-use/mcp.sh`
[^start-tdd-sh]: `../../plugin/hooks/subagent/start-tdd.sh`
[^stop-tdd-sh]: `../../plugin/hooks/subagent/stop-tdd.sh`
[^find-cli-sh]: `../../plugin/hooks/lib/vitest-agent/find-cli.sh`
[^end-record-worker-sh]: `../../plugin/hooks/session/end-record-worker.sh`
[^server-fingerprint-sh]: `../../plugin/hooks/lib/vitest-agent/server-fingerprint.sh` (`va_state_dir`, `va_server_record`, `va_server_record_find`)
[^start-mcp-sh]: `../../plugin/bin/start-mcp.sh`
