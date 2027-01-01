---
type: Module
title: "vitest-agent agent plugin (Claude Code and Copilot)"
description: The agent plugin at plugin/, one pluginfinity source built into a Claude Code plugin and a GitHub Copilot plugin, that turns the npm packages' persisted test data into agent behavior through hooks, two subagents (the TDD orchestrator and a free-form test engineer), skills, and an MCP loader.
x-okfit-kind: plugin
resource: ../../plugin
status: draft
tags:
  - architecture
  - tdd
  - dx
  - performance
sources:
  - id: pluginfinity-config
    resource: ../../plugin/pluginfinity.config.ts
  - id: package-json
    resource: ../../plugin/package.json
  - id: plugin-claude-md
    resource: ../../plugin/CLAUDE.md
  - id: claude-manifest
    resource: ../../plugin/builds/claude/.claude-plugin/plugin.json
  - id: copilot-manifest
    resource: ../../plugin/builds/copilot/plugin.json
  - id: start-mcp-sh
    resource: ../../plugin/bin/start-mcp.sh
  - id: common-sh
    resource: ../../plugin/hooks/lib/vitest-agent/common.sh
  - id: safe-mcp-ops
    resource: ../../plugin/hooks/lib/vitest-agent/safe-mcp-ops.txt
  - id: session-start-sh
    resource: ../../plugin/hooks/session/start.sh
  - id: end-record-sh
    resource: ../../plugin/hooks/session/end-record.sh
  - id: user-prompt-record-sh
    resource: ../../plugin/hooks/user-prompt-submit/record.sh
  - id: start-tdd-sh
    resource: ../../plugin/hooks/subagent/start-tdd.sh
  - id: stop-tdd-sh
    resource: ../../plugin/hooks/subagent/stop-tdd.sh
  - id: attribute-run-ts
    resource: ../../plugin/hooks/pre-tool-use/attribute-run.ts
  - id: attribute-command-ts
    resource: ../../plugin/hooks/lib/vitest-agent/attribute-command.ts
  - id: bash-tdd-sh
    resource: ../../plugin/hooks/pre-tool-use/bash-tdd.sh
  - id: mcp-hook-sh
    resource: ../../plugin/hooks/pre-tool-use/mcp.sh
  - id: test-location-sh
    resource: ../../plugin/hooks/pre-tool-use/test-location.sh
  - id: tdd-artifact-sh
    resource: ../../plugin/hooks/post-tool-use/tdd-artifact.sh
  - id: tdd-task-agent
    resource: ../../plugin/agents/tdd-task.md
  - id: test-engineer-agent
    resource: ../../plugin/agents/test-engineer.md
  - id: test-engineer-hooks-bats
    resource: ../../plugin/__test__/test-engineer-hooks.bats
  - id: tdd-skill
    resource: ../../plugin/skills/tdd/SKILL.md
  - id: tdd-cycle-skill
    resource: ../../plugin/skills/tdd-cycle/SKILL.md
  - id: writing-tests-skill
    resource: ../../plugin/skills/writing-tests/SKILL.md
  - id: eject-skill
    resource: ../../plugin/skills/eject/SKILL.md
  - id: test-run-sh
    resource: ../../plugin/hooks/post-tool-use/test-run.sh
  - id: install-drift-check-sh
    resource: ../../plugin/hooks/install-drift/check.sh
  - id: server-fingerprint-sh
    resource: ../../plugin/hooks/lib/vitest-agent/server-fingerprint.sh
  - id: hook-if-bats
    resource: ../../plugin/__test__/hook-if.bats
  - id: hook-output-bats
    resource: ../../plugin/__test__/hook-output.bats
generated:
  by: okfit/claude-code
  at: 2027-01-01T22:49:41Z
x-okfit-integrity:
  generated:
    body: de273d761066f8d1
---

# vitest-agent agent plugin (Claude Code and Copilot)

The concept id keeps its historical `claude-code-plugin` name so existing
links resolve. The module now covers both hosts.

## Purpose

`plugin/` is the primary AI integration surface for the whole vitest-agent
system. The npm packages are headless data infrastructure: the reporter
trims output, the SDK and engine persist runs and failures, and the MCP
server exposes them. None of that changes how an agent writes code on its
own. This plugin turns the persisted data into agent behavior, through
hook scripts, two subagents, skills, and an MCP loader. It
contributes nothing to the user's runtime: every script and prompt is
consumed by the host, never imported by the user's code.

## Boundary

The plugin is one host-neutral source that
[pluginfinity](https://github.com/spencerbeggs/pluginfinity) builds into
two plugins ([Decision
80](../decisions/80-build-the-agent-plugin-from-one-pluginfinity-source.md)):

- `plugin/builds/claude/`, the Claude Code plugin, installed as
  `vitest-agent@spencerbeggs`.[^claude-manifest]
- `plugin/builds/copilot/`, the GitHub Copilot plugin.[^copilot-manifest]

`pluginfinity.config.ts` declares the plugin's metadata, the session-env
values, every hook entry (in Claude Code's event names and matchers), the
MCP server, and the Copilot overrides.[^pluginfinity-config] Both builds
are generated and committed and never edited by hand; `pluginfinity build
--check` fails when one is stale. pluginfinity's hook, server, log, and
session-env libraries exist only in `builds/`.

`plugin/` is a pnpm workspace member whose `package.json` names the
private `@vitest-agent/ai-plugins` tracking package. It never publishes to
npm. It exists so changesets can version and tag the plugin, and its
`versionFiles` bump both built manifests ([Decision
81](../decisions/81-ai-plugins-as-a-release-only-pnpm-workspace.md)).[^package-json]
The root `layers.json` lists it under `tooling`, so it is not one of the
ranked packages under `packages/`. Its only coupling to the rest of the
family is at runtime, through the bins `@vitest-agent/plugin` links into a
consumer's `node_modules` and the `vitest-agent` CLI every hook shells out
to.

## Public surface

Each build declares one MCP server, `mcp`, started as `sh
${PLUGIN_ROOT}/bin/start-mcp.sh --noop=1`, and both ship the hook set
below. The Claude Code build also ships two agents and nine skills. The
agents are `agents/tdd-task.md` (`vitest-agent:tdd-task`) and
`agents/test-engineer.md` (`vitest-agent:test-engineer`). The Copilot
build ships seven skills and no agent: both agents and the `tdd` and
`tdd-cycle` skills set `targets: { copilot: false }` (see
[Skills](#skills)). There are no slash
commands. The former `/tdd`, `/setup`, and `/configure` commands are the
skills `/vitest-agent:tdd <goal>`, `/vitest-agent:setup`, and
`/vitest-agent:configure`, and `/vitest-agent:eject` is a fourth
user-invoked skill.[^plugin-claude-md]

## Key files

- `pluginfinity.config.ts`: metadata, session env, hook entries, the MCP
  server, per-host overrides.
- `bin/start-mcp.sh`: the MCP loader (POSIX `sh`, on pluginfinity's
  server library).
- `hooks/<event>/<name>.sh`: one script per hook, grouped by event.
- `hooks/lib/vitest-agent/`: this plugin's own helpers. `common.sh` holds
  `va_is_tdd_agent`, `va_tracked_agent`, `va_mcp_op`, the test-run
  detector (`va_test_run_segments` and its wrappers), `va_note_marker`,
  and `va_claim_call`; it sources `find-cli.sh`, which holds `va_cli` and
  which `session/end-record-worker.sh` also sources on its own, and
  `server-fingerprint.sh`, a POSIX `sh`
  file the MCP loader also sources, which holds `va_state_dir` and the
  server-record helpers.
  `mcp-version.sh` holds the injection version gate, and
  `safe-mcp-ops.txt` is the MCP auto-allow list.
- `agents/tdd-task.md`: the TDD orchestrator (Claude Code only).
- `agents/test-engineer.md`: the free-form test engineer (Claude Code
  only).
- `skills/<name>/SKILL.md`: one directory per skill, each a router over
  its own `references/` pages.
- `package.json`: the scripts, among them `lint:prose` (`pluginfinity lint
  --max 88`), which runs pluginfinity's sentence rules over the skills and
  the agents and fails when the finding count rises above the recorded
  maximum. It is not part of the pre-push hook.[^package-json]
- `__test__/`: bats suites, run against both builds.
- `builds/`: generated, committed, never edited.

## Loader strategy

`bin/start-mcp.sh` sources pluginfinity's `server.sh` and has no `jq`
dependency, so it runs before the user has installed
anything.[^start-mcp-sh] It asks `server_project_dir` for the project.
That is `CLAUDE_PROJECT_DIR` on Claude Code, which the loader exports as
`VITEST_AGENT_REPORTER_PROJECT_DIR`, because Claude Code does not reliably
propagate `CLAUDE_PROJECT_DIR` to MCP children. For a known project it
then records what the server will load (`va_server_record`) at `<plugin
data>/mcp-server/<cksum of the project's physical path>/<pid>`: a
`session` line (`CLAUDE_CODE_SESSION_ID`, which equals the hooks'
`session_id`), then one `pkg` line each for `@vitest-agent/plugin`,
`@vitest-agent/mcp`, `@vitest-agent/engine`, `vitest` and `vite`, holding
the version, a checksum of the symlinks in the package's own
`node_modules` (`-` when it has none; only a workspace-linked package
does) and the realpath.[^server-fingerprint-sh] `exec` keeps the pid, so
the record names the running server, and a restart (`/mcp`,
`/reload-plugins`) writes a fresh one with no hook firing. Recording fails
open, and a record whose pid has exited is removed the next time the
directory is read. If
`<project>/node_modules/.bin/vitest-agent-mcp` is executable, the loader
`exec`s it with the positional args passed through. That bin is the
carrier's shim, present in every consumer that installed
`@vitest-agent/plugin`. The `exec` is load-bearing: the host's direct child
becomes the server itself, so a closed pipe ends it with no orphan. Only
when the bin is missing does the loader detect the package manager, to word
an install line on **stderr**. It then falls back to `exec npx --yes
@vitest-agent/mcp@6 "$@"`, pinned to the major the hooks were written for
([Decision
30](../decisions/30-plugin-mcp-loader-execs-the-consumer-s-node-modules-bin.md)).
It deliberately avoids the library's `server_exec_bin`, which would
dispatch through the package manager. The MCP server is never bundled with
the plugin, because the engine binds a platform-specific SQLite driver that
must match the consumer's Node.

A Copilot MCP server starts in the plugin root with no project, so the
loader falls back to its working directory and, in practice, to `npx`.
See [Limitation: The Copilot MCP server cannot locate the
project](../limitations/copilot-mcp-server-cannot-locate-the-project.md).

Every hook that shells out to the CLI resolves it through `va_cli` in
`find-cli.sh`.[^common-sh] The order is: (1) `$VITEST_AGENT_CLI_CMD`
verbatim; (2) the **relative** path of the nearest executable
`node_modules/.bin/vitest-agent`, walking up from the hook's cwd to the
repository root, because the cwd is often a subdirectory (issue 796); (3) `vitest-agent` on `PATH`; (4) otherwise
return `1`, and the call site answers `hook_noop`. Hooks never dispatch
through a package manager and never fall back to `npx`. Rung 2 is relative
because call sites expand the result unquoted, as rung 1 may be multi-word,
so every call sits behind a load-bearing `cd "<dir>" &&`.

## Hook architecture

Every hook sources pluginfinity's generated `hook.sh` and then
`common.sh`, reads its payload only through `hook_input`, and answers
exactly once with a library response function ([Decision
83](../decisions/83-hook-responses-through-the-pluginfinity-hook-library.md)).
The library writes the response to stdout, so each CLI call captures or
redirects its own output. `__test__/hook-output.bats` runs every hook
against a stdout-spamming CLI to catch a leak.[^hook-output-bats] Scripts
branch on `hook_supports <capability>`, never on the host. Failures go to
`hook_log`, and debug lines to `hook_debug` (on under `PLUGINFINITY_DEBUG=1`).
Both land in `${XDG_STATE_HOME:-~/.local/state}/pluginfinity/vitest-agent/`,
and `pnpm exec pluginfinity logs` reads them.

Hooks fall into seven functional groups:

- **Recording hooks** write session, prompt, tool-call, file-edit, and
  hook-fire turns through `vitest-agent agent record`, for every turn in
  every session. `session/end-record.sh` is a fast foreground shim over
  `session/end-record-worker.sh`.[^end-record-sh] The host aborts in-flight
  `SessionEnd` hooks on interactive exit ("Hook cancelled"), so on an
  exit-type reason the shim detaches the worker (`nohup`, every descriptor
  redirected) and returns at once. On `clear` / `resume` it runs the worker
  synchronously. See [Gotcha: SessionEnd hook
  cancelled](../gotchas/sessionend-hook-cancelled.md).
  `user-prompt-submit/record.sh` also detaches its write, to
  `record-worker.sh`, because the host holds the prompt until the hook
  answers and one CLI start can take about 3 s of the 5 s timeout on a
  loaded machine. The foreground takes the time and passes it as
  `--occurred-at`, so a slow worker does not shift the
  turn.[^user-prompt-record-sh]
- **Context-injection hooks** run `agent triage` / `agent wrapup` on
  `SessionStart`, `UserPromptSubmit`, and `Stop`, and surface the result as
  context or a system message where the host shows one. Copilot shows no
  `UserPromptSubmit` output and no system messages, so those scripts skip
  the work there. `UserPromptSubmit` starts the CLI in the foreground
  (`agent wrapup --kind user_prompt_nudge`) only when the prompt matches a
  bash copy of `FAILURE_PROMPT_PATTERN` from the engine's
  `format-wrapup.ts`, so most prompts wait for no CLI start.
  `plugin/__test__/fixtures/nudge-prompts.json`, read by both
  `user-prompt-submit.bats` and the engine's `format-wrapup.test.ts`, keeps
  the two patterns in agreement; change them together.[^user-prompt-record-sh]
  On Claude Code the `SessionStart` context is one
  `<important>` block holding `<vitest_agent_reporter>` (a shell `vitest`
  run and `run_tests` are both recorded and attributed to the session, and
  `run_tests` is offered for its structured result, not required, since
  issue #812, [Decision 97](../decisions/97-shell-runs-first-class.md); delegate testable work through `/vitest-agent:tdd`;
  dispatch `vitest-agent:test-engineer` for testing work that is not
  test-first when it is more than a few edits) and
  `<vitest_agent_operating_facts>`, followed by the triage brief. Where
  the MCP server cannot see the project (`hook_supports server-project`
  fails, which is Copilot), it is a short note saying the MCP tools cannot
  see the project's tests yet and tests run through the shell, with no
  triage brief and no mention of either agent.[^session-start-sh]
  `post-tool-use/test-run.sh` records the run-trigger and test-case turns
  for a Bash Vitest run (not bats). When the run fails it adds a
  `<test_failure_guidance>` block naming the MCP tools that hold the
  result and saying a shell rerun is recorded the same way (it no longer
  asks for the rerun through `run_tests`), once per session (a
  `va_note_marker` file under the plugin data
  directory, removed by the SessionEnd worker) and only where the MCP
  server can see the project.[^test-run-sh] It is registered on
  `PostToolUse` only, so on Claude Code a run that exits non-zero does not
  reach it (see [Evidence binding](#evidence-binding)).
- **Permission hooks.** `pre-tool-use/mcp.sh` auto-allows this plugin's MCP
  tools listed in `lib/vitest-agent/safe-mcp-ops.txt`, except a call whose
  `tool_input.action` is `delete`, which falls through to the permission
  prompt ([Decision D13](../decisions/d13-mcp-permits-agent-restricts.md)).[^mcp-hook-sh]
  `va_mcp_op` strips the plugin's MCP prefix on either host. Editing the
  allow list needs a rebuild before it takes effect.[^safe-mcp-ops]
- **Input injection.** `pre-tool-use/mcp-run-tests.sh` matches `run_tests`
  and `test_history`. For `run_tests` it adds `_sessionContext` (the
  session values, so the in-process reporter attributes the run) and
  `_callerCwd` (the payload `cwd`); for `test_history` it adds only
  `_callerCwd`, which the server resolves to the caller's worktree root.
  Each `_callerCwd` is gated on `VITEST_AGENT_MCP_VERSION` against its own
  floor in `lib/vitest-agent/mcp-version.sh` (`VA_MCP_CALLER_CWD_MIN`
  5.5.0, `VA_MCP_HISTORY_CALLER_CWD_MIN` 6.4.0), because an older server's
  strict input rejects the unknown key; an unknown version injects nothing.
- **TDD orchestrator gates** fire only inside the `tdd-task` subagent,
  matched by `va_is_tdd_agent` against the payload's `agent_type`
  (`vitest-agent:tdd-task`). `pre-tool-use/bash-tdd.sh` denies
  signal-weakening Vitest flags (`--update`, `-u`, `--bail` bare or with a
  value, `-t`, `--testNamePattern`, `--last-failed` / `--lastFailed`,
  `--since-last-run` / `--sinceLastRun`, `--reporter=silent`), each with
  its own reason, and only inside a Vitest run segment of the command, so
  `git push -u`, `sort -u`, and a bats run pass. It denies a Bash command
  that writes a `.snap` file (a boundary-anchored match; reading one
  passes), an edit to one, and a Vitest config edit that adds
  `coverage.exclude`, `setupFiles`, or `globalSetup`, scanning Write's
  `content`, Edit's `new_string`, and each MultiEdit
  `edits[].new_string`. A Vitest run through the shell is allowed and
  still recorded by the reporter; the hook adds a `<run_tests_nudge>`
  context block (Claude Code only) pointing the next run at
  `run_tests`, because from the shell only the last Vitest run of a command
  counts as evidence, and a run in the background counts as none (see
  [Evidence binding](#evidence-binding)). Outside
  `tdd-task` the hook does nothing, so a shell Vitest run draws no
  corrective context.[^bash-tdd-sh] `pre-tool-use/tdd-restricted.sh` denies goal
  and behavior deletes, and the PostToolUse hooks record evidence
  artifacts. The server has no tool that writes an artifact, so there is
  no artifact call to deny. This is the runtime enforcement layer of the
  TDD discipline; the agent's `tools:` list is documentation, not
  enforcement. None of these gates acts for `test-engineer`: each asks
  `va_is_tdd_agent`, which matches `tdd-task` alone (see [What the hooks
  do for each agent](#what-the-hooks-do-for-each-agent)).
- **Layout advice.** `pre-tool-use/test-location.sh` matches `Write` only
  and acts only when the call creates a new test file. It runs a lexical
  prefilter, then `vitest-agent agent check-test-path`, which judges the
  path with `classifyTestPath` against the recommended layout (a workspace
  `src/` or `__test__/` directory).[^test-location-sh] It never denies
  (issue #801, [Decision 95](../decisions/95-explicit-projects-authored-tags.md)). For a path outside that layout it adds a
  `<test_location_note>` naming the recommended location and saying to
  confirm with `vitest list` that a project collects the file. A project's
  own `include` globs decide what Vitest collects. The note needs a host
  that shows hook context, so it appears on Claude Code only. The hook
  fails open, and `VITEST_AGENT_TEST_LOCATION_HOOK=off` disables it.
- **Install drift (issue #461).** The MCP server is one long-lived Node
  process that keeps every module it has loaded, so an install that moves
  a package it loaded (a pnpm store rename from a peer bump, an upgrade in
  place, a repointed workspace link) makes `run_tests` return `reason:
  "stale-install"` or fail every file with `Worker forks emitted error`
  and `total: 0`. The signal is the server's own install, not the
  lockfile: the loader records what the server will load just before it
  `exec`s it (see [Loader strategy](#loader-strategy)).
  `install-drift/check.sh` runs on `PostToolUse` (`Bash`) after an
  install-like command (`va_is_install_cmd`: pnpm, npm, yarn or bun
  install, add, update or remove, and git checkout, switch, pull, merge or
  rebase, whose git hooks often install) and on every `UserPromptSubmit` as
  the fallback. It finds the record for this session's server
  (`va_server_record_find`: the one with the same `session` id, else the
  newest live one for the project, as after `/clear`), resolves the same
  packages now (`va_server_packages`), and warns when one the server loaded
  has a new version, a new realpath, repointed dependency links, or is
  gone: a `systemMessage` for the user and a `<stale_mcp_server>` context
  naming what moved and both symptoms, so the agent does not debug them as
  test failures. It warns once per distinct drift (the drift is kept in
  `<record>.warned`), so a further prompt with the same install is silent
  and a second install that moves something else warns again. A lockfile
  change that moves none of those packages (a config-dependency bump, an
  unrelated devDependency, a checkout before any install) is silent. A
  restart writes a fresh record, which clears the warning. No record (the
  Copilot launcher cannot learn the project, so it never writes one), no
  state dir, or nothing resolvable is a no-op. On Claude Code the
  `PostToolUse` entry is registered once per `if` rule (see below), so the
  script claims the tool call with `va_claim_call install-drift` before it
  acts.[^install-drift-check-sh][^server-fingerprint-sh]

**`if` prefilter on four Bash hooks (Claude Code only).** Four Bash hooks
act on few commands, so in the Claude Code build each entry carries an
`if` permission rule (`BASH_IF` in `pluginfinity.config.ts`). The host
checks the rule in-process, and a Bash call that matches none of a
script's rules spawns no process for it.[^pluginfinity-config] A plain
Bash call such as `ls` therefore spawns five of this plugin's hooks
instead of nine: `pre-tool-use/record.sh`, `bash-tdd.sh`,
`post-tool-use/record.sh`, `tdd-artifact.sh`, and `test-quality.sh`.

| Script | `if` | The script's own filter |
| --- | --- | --- |
| `pre-tool-use/attribute-run.ts` (module hook) | `Bash(*test*)` | A regex for `vitest` or a package manager, then `isVitestInvocation` per simple command |
| `post-tool-use/test-run.sh` | `Bash(*est*)` | `va_is_vitest_cmd`: `vitest`, `jest`, or a `test` script |
| `post-tool-use/git-commit.sh` | `Bash(*git *)` | The substring `git commit` or `git push` |
| `install-drift/check.sh` (`PostToolUse` only) | `Bash(*npm*)`, `Bash(*yarn*)`, `Bash(*bun*)`, `Bash(*npx*)`, `Bash(*corepack*)`, `Bash(*git*)` | `va_is_install_cmd`: a package manager or git |

- Each rule set is a superset of what its script accepts, and every
  script keeps its own filter. `__test__/hook-if.bats` runs commands each
  filter accepts against the built rules, and pins that a plain command
  matches none.[^hook-if-bats]
- One rule is one pattern with no alternation, so `install-drift/check.sh`
  expands to six entries and one tool call (`pnpm install && git pull`)
  can start it once per matching entry. `va_claim_call <name>` is an
  atomic `mkdir` keyed on the payload's `tool_use_id` under `<plugin
  data>/calls/<chat_id>/`: the first run succeeds and the rest answer
  `hook_noop`. With no `tool_use_id`, no session id, or an unwritable
  directory every run proceeds, since acting twice is better than
  never. The SessionEnd worker removes the claims.[^common-sh]
- `bash-tdd.sh` has no `if`, because it is a guard whose matcher also
  covers the edit tools. The record-everything hooks have none, and
  neither does the `UserPromptSubmit` entry of `install-drift/check.sh`, which
  is not a tool event.
- Not verified in a live session: that a leading-wildcard rule matches
  as a substring, that `*` spans a newline inside one subcommand (a
  multi-line `git commit -m`), and whether Claude Code deduplicates one
  script matched by two rules. The minimum Claude Code version for `if`
  is not documented, and what a version without it does is unverified;
  the scripts' own filters cover the case where the field is ignored.

**One definition of a test run.** `va_test_run_segments` in `common.sh`
splits a Bash command into segments and names each one that runs tests,
as kind `vitest` (vitest or jest as a command, or a package-manager `test`
script) or kind `bats`. `va_is_test_run_cmd`, `va_is_vitest_cmd`, and
`va_is_bats_cmd` wrap it.[^common-sh] `bash-tdd.sh`, `tdd-artifact.sh`,
and `test-run.sh` all ask it, so a command that only names vitest (`git
add vitest.config.ts`) is never treated as a run, and no hook carries its
own regex.

On Copilot the three MCP-scoped `PreToolUse` entries carry no matcher,
because how Copilot spells a plugin MCP tool in a hook payload is
unmeasured. The scripts filter with `va_mcp_op` instead. Copilot has no
`if`, so the `copilot.hooks` override rebuilds `PreToolUse` and
`PostToolUse` with one unfiltered entry per script. The two
`Elicitation` hooks are Claude Code only. The agent-scoped hooks still
ship to Copilot, but no agent ships there, so they match no `agent_type`
and stay silent.

## Session values

The plugin's session ids are pluginfinity session-env
values set with `hook_env_set` in `session/start.sh`, which every later
hook reads as plain variables ([Decision
82](../decisions/82-session-values-through-pluginfinity-session-env.md)).
On Claude Code, `start.sh` also hand-writes
`~/.claude/session-env/<chat_id>/vitest-agent-hook.sh`. The published MCP
server reads that file to recover attribution after a boot race or
`/reload-plugins`.[^session-start-sh] The full contract is in
[Interface: hook environment contract](../interfaces/hook-env-contract.md).

## Evidence binding

The TDD loop depends on `tdd_artifacts` rows being written **by hooks, not
by the orchestrator**. The agent never writes evidence about itself.
`post-tool-use/tdd-artifact.sh` fires on every tool result inside the
orchestrator and detects test runs, file edits and test files changed from
the shell.[^tdd-artifact-sh] Test runs are
Bash commands with a test-run segment per `va_test_run_segments` (bats
with `--suite bats`), or `run_tests` results. A command that only names
vitest records nothing, because a passed-run artifact for it would be
forged phase evidence. File edits produce `test_written` for `*.test.*`
and `*.spec.*` paths and `code_written` otherwise. `post-tool-use/test-quality.sh`
records `test_weakened` on `it.skip`, `.todo`, `.fails`, `.skipIf`, and
similar. Before writing a Vitest run's artifact the hook backfills
`test_cases.created_turn_id` through `agent record test-case-turns`. That
is the `test_case_authored_in_session` binding the phase-transition
validator checks. Every `record tdd-artifact` call forwards
`--tdd-task-id $VITEST_AGENT_TDD_TASK_ID` when that variable is set ([Decision
D21](../decisions/d21-conversation-tree-fallback-and-task-id-escape-hatch.md)).

**A failed shell run arrives on another event.** Claude Code sends a Bash
command that exits non-zero, as every red run does, to
`PostToolUseFailure` and not to `PostToolUse`, so `tdd-artifact.sh` is
registered on both (matcher `Bash` on the failure event, 20 s
timeout).[^pluginfinity-config] That payload has no exit-code field: the
hook reads the code from an `error` that starts `Exit code <n>`. Codes 126,
127 and 128 and up, an interrupt, and any other `error` text record no run,
because none of them is a test result. Neither does a call moved to the
background (`tool_response.backgroundTaskId`), which returns before its
command has ended.[^tdd-artifact-sh] It is the only
script on that event.

**The exit code alone does not decide a run artifact.** A mistyped file
name, or `tsc && vitest run` stopping at `tsc`, exits non-zero and runs no
test, and `vitest run | tail` exits zero on a failure. So `find_test_case`
asks `agent record test-case-turns` about the latest stored invocation (one
run per project), whichever call made it, and applies three
rules:[^tdd-artifact-sh]

- When that invocation is older than the Bash call's start mark, no
  artifact is recorded. The check is for any run in the database, so a run
  that another process stores during the call also satisfies it.
- A shell call that exits zero is recorded as failed when the stored
  invocation failed, and not at all when it was interrupted. A stored
  unhandled error counts as a failure, so under Vitest's
  `dangerouslyIgnoreUnhandledErrors` a run with such errors exits zero and
  is still recorded as failed.
- A failed run, from the shell or `run_tests`, cites only a test that
  failed, and no test when none did. A CLI too old to report failed tests
  gets no test cited for a failed shell run.

A bats run stores no run and never looks up a Vitest test case. The gate
accepts its artifact without one, so the output decides: a call that shows
bats' own failure line (`not ok` or `✗`) is a failed run whatever its exit
code, and one that exits non-zero without that line records nothing. TAP's
`not ok` counts only at the very start of a line, and the pretty formatter's
`✗` only at the start of a line or right after a color or cursor code
(that formatter writes each result over the test's name on the same line),
so a passing test's title cannot trigger either.

Three edges remain. A bats failure that a pipe both hides from the exit code
and cuts from the output is still recorded as passing. So is a hidden Vitest
failure when the CLI is too old to print `latestRunReason`. With two Vitest
runs in one command, only the last stored invocation is read.

**Test files changed from the shell.** `bash-tdd.sh` leaves a start mark for
each Bash call of `tdd-task` (`va_mark_call_start`). `tdd-artifact.sh` then
calls `va_shell_edited_tests`, which asks `git status` for uncommitted
`*.test.*` and `*.spec.*` files and keeps those modified after the
mark.[^common-sh] Each one, up to five, gets a `file_edit` turn and a
`test_written` artifact, as an edit tool's call does. This runs in the same
script and before the test-case lookup, because one command can write a test
and run it, and the host runs its `PostToolUse` hooks in parallel. What it
misses is in [Limitation: shell writes of a test
file](../limitations/bash-only-test-edits.md).

## Agent architecture

The plugin ships two agents. `agents/tdd-task.md` is the TDD
orchestrator, built around phase gates. `agents/test-engineer.md` is a
free-form agent for testing work that is not test-first. The hooks track
both and gate only the first ([Decision
99](../decisions/99-free-form-test-engineer-agent.md)).

### The TDD orchestrator

`tdd-task` decomposes its goal into goals, and each
goal into behaviors (one red-green-refactor cycle each).[^tdd-task-agent] It preloads one
skill, `tdd-cycle`, through `skills:`. That skill holds the protocol: the
three MCP gates, the test-run rule, test naming and shape, and the commit
rules.[^tdd-cycle-skill] The agent's tool list includes `Skill`, and its
body tells it to load `tdd-cycle` with that tool when the preload is
missing, which happens when it is started as a session's main agent
(`claude --agent` preloads nothing). The skill's reference pages are never
preloaded; the agent reads each when its moment arrives.

The agent is Claude Code only (`targets: { copilot: false }`). How
Copilot's hook payloads name the agent is unmeasured, so the `tdd-task`
guards cannot be relied on there, and its MCP server cannot see the
project. The agent does not declare `context: fork`, which is a skill
field, but a subagent starts with a fresh context anyway, so task prompts
must still be self-contained.

**Dispatch contract: plain unnamed background subagent, never a named
teammate.** An unnamed background subagent fires `SubagentStart`, which
registers it under a parent-prefixed session key that shares the
dispatching session's `conversation_id`. Its artifacts then funnel back to
the session that opened the task. `subagent/start-tdd.sh` answers with a
`<tdd_session>` context block carrying `chatId` (the payload's session id,
the same id the PostToolUse hooks record artifacts under) and `runId`
(the dispatch's own `<ts>-<pid>`), which the agent passes to `tdd_task`
start. The block is built from the payload alone, so it goes out even
when the CLI is missing; a payload with no session id gets no
block.[^start-tdd-sh] The main agent's launch prompt therefore carries
only the goal. A named-teammate dispatch spawns a detached session that
fires no such hook, so the dispatcher must supply `chatId` and `runId`
itself, and every phase-transition request denies with
`missing_artifact_evidence` unless a mitigation applies. See [Decision
D21](../decisions/d21-conversation-tree-fallback-and-task-id-escape-hatch.md)
for the two mitigations behind the contract. A test file whose shell write
was not recorded meets the same denial ([Limitation: shell writes of a test
file](../limitations/bash-only-test-edits.md)).

**Task tools are optional; narration is primary.** The Task-panel tools and
`TodoWrite` are host-gated and may be absent. Progress narration keyed to
`tdd_progress_push` channel events is the primary channel. Those events
ride `notifications/message` (logger `vitest-agent/channel`), and a main
agent that misses them falls back to polling `tdd_task({ action: "get" })`.

### The test engineer

`test-engineer` (issue #833) takes one piece of testing work that has no
red phase: a review of a suite or a set of tests, tests for code that
already exists, a failing or flaky test, coverage to raise, or a change to
the test configuration.[^test-engineer-agent] The session-start context
tells the main agent to dispatch it when that work is more than a few
edits, and the `tdd` skill sends such work to it.[^session-start-sh][^tdd-skill]

- **No TDD.** It has no phase gates and opens no TDD task. Its `tools:`
  list holds none of the TDD lifecycle tools (`tdd_task`, `tdd_goal`,
  `tdd_behavior`, `tdd_phase_transition_request`, `tdd_progress_push`,
  `tdd_artifact_list`). It hands a feature, a bug
  fix in production code or a behavior change back to the main agent for
  the `tdd` skill, and changes nothing for that part.
- **Tools.** The file tools, `Bash`, `Skill`, `ToolSearch`, and 18 of the
  MCP server's read and run tools, among them `run_tests`,
  `triage_brief`, `test_history`, `test_coverage`, `file_coverage`,
  `hypothesis` and `note`.
- **Preload.** `skills:` names `operating-vitest-agent` and
  `writing-tests`. Their reference pages are not preloaded. The body
  links the three `operating-vitest-agent` pages by kind of work and
  tells the agent to load `test-discovery` when it creates, moves or
  names a test file. Like `tdd-task`, it loads its skills with the
  `Skill` tool when it was started as a session's main agent.
- **Model.** `model: inherit`, so it runs on the session's model.
- **Rules in the body.** A review changes nothing. A config change that
  reaches every test is proposed in the report and made only when the
  task says the user agreed. Production code changes only when the task
  says so. It does not commit, stage or push unless the task says to.
- **Weakening a test.** The body forbids making a failing test pass by a
  skip, a looser assertion, an unread snapshot update or an exclusion
  unless the report names it under "Weakened tests". No hook enforces
  this. The rule is wording in the agent body, and the body says so.
- **Host.** Claude Code only (`targets: { copilot: false }`). Copilot's
  MCP server cannot see the project, which leaves the agent without the
  record it works from.

### What the hooks do for each agent

`va_tracked_agent` in `common.sh` names the agents `SubagentStart`
registers: it prints `tdd-task` or `test-engineer` for the matching
`agent_type` and fails for any other.[^common-sh] `va_is_tdd_agent` still
gates everything that is TDD. Being tracked grants attribution and
nothing else.

| Hook behavior | `tdd-task` | `test-engineer` |
| --- | --- | --- |
| Registered at `SubagentStart`, with a state file | yes | yes |
| Vitest runs attributed to it by `attribute-run.ts` | yes | yes |
| Ended at `SubagentStop`, state file removed | yes | yes |
| `<tdd_session>` context block at `SubagentStart` | yes | no |
| `tdd_handoff` note on the parent session at `SubagentStop` | yes | no |
| `bash-tdd.sh` flag, snapshot and config denies, and the `<run_tests_nudge>` | yes | silent |
| `tdd-restricted.sh` goal and behavior delete deny | yes | silent |
| `tdd-artifact.sh` evidence artifacts, and the shell edits it records | yes | silent |
| `test-quality.sh` `test_weakened` artifact | yes | silent |
| `test-location.sh` note, the recording hooks, the MCP auto-allow | every agent | every agent |

`__test__/test-engineer-hooks.bats` pins the `test-engineer` column on
both builds. Each silent case first runs the same payload as `tdd-task`
and checks that the hook acts there, so a payload the hook ignores for
every agent cannot pass as silence.[^test-engineer-hooks-bats] A new agent
that runs tests goes in `va_tracked_agent` only.

## Skills

Nine skills on Claude Code, seven on Copilot:[^plugin-claude-md]

| Skill | Reached by | Hosts | Holds |
| --- | --- | --- | --- |
| `tdd` | the model, and `/vitest-agent:tdd <goal>` | Claude Code | The main agent's half only: dispatch `tdd-task` under the contract above, relay its progress, clean up. One paragraph sends work that is not test-first to `test-engineer`[^tdd-skill] |
| `tdd-cycle` | preload into `tdd-task` (`user-invocable: false`) | Claude Code | The agent's half: the three MCP gates, the test-run rule, test name and shape, commits. Five reference pages: decomposition, test quality, failure interpretation, phase transitions, extended red. Points at `writing-tests` for the features below[^tdd-cycle-skill] |
| `operating-vitest-agent` | the model, and preload into `test-engineer` | both | Router for driving the MCP tools. Reference pages: running tests, debugging a failure, improving coverage |
| `test-discovery` | the model, narrowed by `paths` | both | Suggested practice: the recommended layout, when to tag a file, when to add a project, and how to find out why a test was not collected. Points at the MCP `tag_suggestions` tool (auto-allowed through `safe-mcp-ops.txt`) for which tests belong under `slow` or `flaky` |
| `ci-caching` | the model | both | Keeping Vitest 5's fs module cache warm in GitHub Actions with a rotating `actions/cache` key (a per-run key plus a restore prefix) |
| `writing-tests` | the model, a pointer from `tdd-cycle`, and preload into `test-engineer` | both | Router for the Vitest features agents skip. Six reference pages: assertion helpers, resource cleanup, conditional mocking, isolation, parallelism, environments[^writing-tests-skill] |
| `setup` | the user (`disable-model-invocation: true`) | both | Verifies Vitest 5.1+, `@vitest-agent/plugin`, and a coverage provider, then emits the canonical config shape: a plain `defineConfig` with `AgentPlugin.TAGS`, `coverageTargets` as numbers, `coverage.enabled` unset |
| `eject` | the user (`disable-model-invocation: true`) | both | Migrates a project from plugin 6 to 7. It rewrites a Vitest config off the removed `AgentPlugin.discover()` to explicit projects and authored tags. Then it makes the other plugin 7 changes: coverage level presets to numbers, opt-in coverage, the `persist` switch, and removal of the sidecar and the sdk dispatch names[^eject-skill] |
| `configure` | the user (`disable-model-invocation: true`) | both | Display-only view of the resolved configuration; `references/configuration.md` is the `AgentPlugin` option reference |

A skill needs its own moment, invocation, or audience; a topic is a
reference page of the skill that owns it ([Decision
89](../decisions/89-plugin-skill-granularity.md)). `debugging`,
`coverage-improvement`, and `configuration` are reference pages, not
skills, and the TDD protocol steps are sections or reference pages of
`tdd-cycle`.

## Agent-agnostic taxonomy hooks

| Hook | CLI invocation | Purpose |
| --- | --- | --- |
| `session/start.sh` | `agent register-agent` | Registers the main agent (only when the payload has a `transcript_path`, which only Claude Code sends) and sets the session values[^session-start-sh] |
| `subagent/start-tdd.sh` | `agent register-agent --agent-type claude-code-<agent> --parent-agent-id ...` | For `tdd-task` and `test-engineer` (`va_tracked_agent`): registers the subagent, bootstraps the parent row, and writes a per-dispatch state file under `<plugin data>/active-subagents/<chat_id>/`. For `tdd-task` only it answers with the `<tdd_session>` block[^start-tdd-sh] |
| `session/end-record.sh` → worker | `agent end-agent --host-session-id $session_id` | Ends the main agent, detached on exit-type reasons[^end-record-sh] |
| `subagent/stop-tdd.sh` | `agent end-agent` (no `--host-session-id`) | For both tracked agents: ends the subagent found by state-file pairing on its agent type. For `tdd-task` only it then records the `tdd_handoff` wrap-up on the parent session[^stop-tdd-sh] |

Both script names keep their `-tdd` suffix and act for either agent. The
subagent's session row carries `--agent-type tdd-task` or `--agent-type
test-engineer`.

On Copilot no agent is registered; see [Limitation: Copilot sessions carry
no agent
attribution](../limitations/copilot-sessions-carry-no-agent-attribution.md).

### The PreToolUse Bash hook: run attribution

`pre-tool-use/attribute-run.ts` is a pluginfinity module hook: TypeScript
bundled to `attribute-run.mjs` and run with `node`, about 50 ms per
start. It puts the active agent's ids in front of a Vitest command so the
reporter attributes the run to the agent that started it ([Decision
90](../decisions/90-bash-run-attribution.md)).[^attribute-run-ts] It ships
to Claude Code only, where its `Bash(*test*)` rule means the host starts it
only for a Bash command containing `test`. The Copilot build leaves it out:
Copilot has no `if`, so the hook would start `node` on every Bash call, and
a Copilot session registers no agent, so there would be no ids to
prefix.[^pluginfinity-config]

- **Gate.** A command with no `vitest` and no `npm` / `pnpm` / `yarn` /
  `bun` answers `noop` before any file is read. So does a session whose
  `VITEST_AGENT_CONVERSATION_ID` or `VITEST_AGENT_MAIN_AGENT_ID` is not a
  UUID.
- **Who it acts for.** A tracked subagent, which is a `tdd-task` or a
  `test-engineer` dispatch: the payload's `agent_id` matches
  the `hostAgentId` in a state file `subagent/start-tdd.sh` wrote under
  `<plugin data>/active-subagents/<chat_id>/`, and the hook prefixes that
  subagent's agent id with the main agent as its parent. The hook reads
  no agent type. The main agent,
  or an untracked subagent, gets no rewrite: its shell already carries the
  session's ids. The source also prefixes the main agent's ids on a host
  whose shell does not see the session values (Copilot), but that branch
  does not ship until Copilot registers an agent (see the Limitation linked
  above).
- **The rewrite.** `attributeCommand` segments the command with
  `@effected/shell` and puts `VITEST_AGENT_CONVERSATION_ID`,
  `VITEST_AGENT_AGENT_ID` and, for a subagent,
  `VITEST_AGENT_PARENT_AGENT_ID` in front of every simple command that runs
  Vitest, each value quoted with `@effected/env`'s `ShellExports.quote`.
  The hook leaves a command alone when it has parse diagnostics, when it
  already carries a `VITEST_AGENT_*` assignment, when it runs under `sudo`,
  or when it is longer than 256 KiB. On a rewrite it allows the call with
  the whole `tool_input` carried over and `command`
  replaced.[^attribute-command-ts]

The hook calls no CLI. A run the hook did not prefix still reaches the
reporter's fallback: the main agent of the host session `@effected/env`
reports, looked up with `DataReader.getMainAgentForChat`. The older
bash-and-sidecar pipeline, and its latency measurements, are history in
[Decision 42](../decisions/42-three-layer-sidecar-performance-fix.md).

### Artifact-binding across `chat_id` rotation

Claude Code rotates `chat_id` on compaction, resume, and some reconnects.
`DataReader.findSessionsByChatPrefix` and `listTddTasksForSession({
walkParents, walkConversation })` walk the parent chain and fall back to
open tasks sharing the same `conversation_id`. The explicit
`VITEST_AGENT_TDD_TASK_ID` escape hatch covers the residual case. See
[Decision
D21](../decisions/d21-conversation-tree-fallback-and-task-id-escape-hatch.md).

## Dogfood system

The plugin is verified by dispatching the orchestrator against the
`playground/` workspace, which holds intentional defects, and auditing the
result. `pnpm claude` runs Claude Code with `plugin/builds/claude` loaded.
A dispatch prompt carries only the task; the answer key for the defects
stays invisible to the orchestrator. See [the playground
module](playground.md).

## Choices absorbed here

**Why a file-based plugin, not a published npm package.** Plugins are how a
host learns about agent-specific MCP servers, hooks, and skills. The npm
packages work without the plugin, and distributing through the marketplace
keeps this surface off the npm release cadence.

**Why hooks are shell, not Node.** Hooks fire dozens of times per session;
a Node hook pays 100 to 200 ms of startup per invocation. Shell scripts use
`jq` and shell out to `vitest-agent` for any database write. The one
exception is `attribute-run.ts`, a module hook the host starts only for a
Bash command containing `test`.

**Why hooks call the CLI rather than an `mcp_tool` hook for hook-to-MCP
communication.** The `mcp_tool` hook's `input` only accepts substitutions
from the triggering payload, so it cannot carry hook-computed values. See
[Decision D16](../decisions/d16-sidecar-cli-over-mcp-tool-hooks.md).

**Why per-instance identity composes from the plugin data dir and
`session_id`.** See [Decision
D18](../decisions/d18-per-instance-identity-from-claude-plugin-data-and-session-id.md).

**Why an explicit `suite` marker for bats run-level artifacts.** See
[Decision
D22](../decisions/d22-explicit-suite-marker-for-bats-run-level-artifacts.md).

**Why one preloaded protocol skill rather than standalone TDD
primitives.** See [Decision
89](../decisions/89-plugin-skill-granularity.md).

**Why the `if` rules are a prefilter and the script's filter stays the
authority.** An `if` rule only saves a process spawn. Copilot has no
`if`, and a Claude Code version may ignore the field, so a script that
relied on the rule would act on commands it should skip. Each rule set
is therefore a superset of its script's filter, the two change together,
and `hook-if.bats` holds them against each other.

**Why neither agent and neither TDD skill ships to Copilot.** How
Copilot's hook payloads name the agent is unmeasured, so the hooks that
enforce the discipline and record its evidence cannot be relied on there,
and Copilot's MCP server cannot see the project. The test engineer works
from the recorded runs, so it has nothing to read there.

**Why a second agent that is tracked and not gated.** See [Decision
99](../decisions/99-free-form-test-engineer-agent.md).

[^pluginfinity-config]: `../../plugin/pluginfinity.config.ts`
[^package-json]: `../../plugin/package.json`
[^plugin-claude-md]: `../../plugin/CLAUDE.md`
[^claude-manifest]: `../../plugin/builds/claude/.claude-plugin/plugin.json`
[^copilot-manifest]: `../../plugin/builds/copilot/plugin.json`
[^start-mcp-sh]: `../../plugin/bin/start-mcp.sh`
[^common-sh]: `../../plugin/hooks/lib/vitest-agent/common.sh` (`va_tracked_agent`, `va_test_run_segments`, `va_claim_call`), `../../plugin/hooks/lib/vitest-agent/find-cli.sh` (`va_cli`)
[^install-drift-check-sh]: `../../plugin/hooks/install-drift/check.sh`
[^server-fingerprint-sh]: `../../plugin/hooks/lib/vitest-agent/server-fingerprint.sh` (`va_server_record`, `va_server_record_find`, `va_server_packages`, `va_state_dir`)
[^hook-if-bats]: `../../plugin/__test__/hook-if.bats`
[^safe-mcp-ops]: `../../plugin/hooks/lib/vitest-agent/safe-mcp-ops.txt`
[^session-start-sh]: `../../plugin/hooks/session/start.sh`
[^end-record-sh]: `../../plugin/hooks/session/end-record.sh`, `../../plugin/hooks/session/end-record-worker.sh`
[^user-prompt-record-sh]: `../../plugin/hooks/user-prompt-submit/record.sh`, `../../plugin/hooks/user-prompt-submit/record-worker.sh`
[^start-tdd-sh]: `../../plugin/hooks/subagent/start-tdd.sh`
[^stop-tdd-sh]: `../../plugin/hooks/subagent/stop-tdd.sh`
[^attribute-run-ts]: `../../plugin/hooks/pre-tool-use/attribute-run.ts`
[^attribute-command-ts]: `../../plugin/hooks/lib/vitest-agent/attribute-command.ts`
[^bash-tdd-sh]: `../../plugin/hooks/pre-tool-use/bash-tdd.sh`
[^mcp-hook-sh]: `../../plugin/hooks/pre-tool-use/mcp.sh`
[^test-location-sh]: `../../plugin/hooks/pre-tool-use/test-location.sh`
[^tdd-artifact-sh]: `../../plugin/hooks/post-tool-use/tdd-artifact.sh`
[^tdd-task-agent]: `../../plugin/agents/tdd-task.md`
[^test-engineer-agent]: `../../plugin/agents/test-engineer.md`
[^test-engineer-hooks-bats]: `../../plugin/__test__/test-engineer-hooks.bats`
[^tdd-skill]: `../../plugin/skills/tdd/SKILL.md`
[^tdd-cycle-skill]: `../../plugin/skills/tdd-cycle/SKILL.md`
[^writing-tests-skill]: `../../plugin/skills/writing-tests/SKILL.md`
[^eject-skill]: `../../plugin/skills/eject/SKILL.md`
[^test-run-sh]: `../../plugin/hooks/post-tool-use/test-run.sh`
[^hook-output-bats]: `../../plugin/__test__/hook-output.bats`
