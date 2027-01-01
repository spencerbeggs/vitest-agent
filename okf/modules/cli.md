---
type: Module
title: "@vitest-agent/cli"
description: A utility-only bin for LLM agents, humans and CI — database management, a coverage gate that judges recorded coverage against its baseline and targets, plus the hook-driven recording subcommands that populate SQLite with session/turn, TDD evidence, and workspace-history rows.
x-okfit-kind: package
x-okfit-layer: L4
resource: ../../packages/cli
tags: [architecture, effect, dx]
status: stable
sources:
  - id: main-ts
    resource: ../../packages/cli/src/main.ts
  - id: bin-ts
    resource: ../../packages/cli/src/bin.ts
  - id: index-ts
    resource: ../../packages/cli/src/index.ts
  - id: db-ts
    resource: ../../packages/cli/src/commands/db.ts
  - id: agent-ts
    resource: ../../packages/cli/src/commands/agent.ts
  - id: failure-code
    resource: ../../packages/cli/src/lib/failure-code.ts
  - id: record-ts
    resource: ../../packages/cli/src/commands/record.ts
  - id: triage-ts
    resource: ../../packages/cli/src/commands/triage.ts
  - id: wrapup-ts
    resource: ../../packages/cli/src/commands/wrapup.ts
  - id: doctor-ts
    resource: ../../packages/cli/src/commands/doctor.ts
  - id: boundaries-test
    resource: ../../packages/cli/__test__/boundaries.test.ts
  - id: version-formatter
    resource: ../../packages/cli/src/lib/version-formatter.ts
  - id: render-failure
    resource: ../../packages/cli/src/lib/render-failure.ts
  - id: project-data-ts
    resource: ../../packages/cli/src/layers/project-data.ts
  - id: coverage-ts
    resource: ../../packages/cli/src/commands/coverage.ts
  - id: format-coverage-check
    resource: ../../packages/cli/src/lib/format-coverage-check.ts
generated:
  by: okfit/claude-code
  at: 2027-01-01T21:59:25Z
x-okfit-integrity:
  generated:
    body: 9c203265f75039dc
---

# @vitest-agent/cli

## Purpose

`@vitest-agent/cli` is a utility-only bin (`vitest-agent`) for LLM agents,
humans and CI: database management, the `coverage` gate, plus the
hook-driven recording subcommands that
populate the SQLite database with session/turn, TDD evidence, and
workspace-history rows. It does not run tests and does not call AI
providers, and it carries no read/reporting surface of its own — the
test-landscape queries (status, overview, coverage, history, trends) that a
1.x-shaped CLI would have answered now live behind the MCP server's tools
(see [the MCP module](mcp.md)). What remains is a small human-facing utility
surface (`doctor`, `db`), a CI gate over recorded coverage (`coverage`),
plus a discoverable namespace for hook-driven plumbing (`agent`).

CLI commands are directory-bound: workspace identity is resolved from the
nearest root `package.json`, the `data.db` path is derived from that
identity (XDG-rooted), and every command that reaches into
`$XDG_DATA_HOME/vitest-agent/` starts by resolving which workspace's data
directory to use.

## Boundary

Rank 4 in the workspace's ranked layering (see
[Ranked Layering](../invariants/ranked-layering.md)). Its workspace runtime
dependencies are `@vitest-agent/engine` and `@vitest-agent/sdk`; it never
imports `@vitest-agent/mcp` — the two
front ends never import each other, enforced by
`packages/cli/__test__/boundaries.test.ts`[^boundaries-test], which runs
`@effected/workspaces/testing`'s `SourceBoundary.scan`. The same test
allows `process` references only in `main.ts` and `commands/**` (`bin.ts`
reads nothing; the version token is exempt), confines the `process.env.__PACKAGE_VERSION__` token to `version.ts`
with a `forbidTokens` rule, and forbids importing `@vitest-agent/mcp`,
`@vitest-agent/plugin`, `@vitest-agent/reporter`, or `@vitest-agent/ui`
anywhere under `src/`. See
[Package Boundaries](../invariants/package-boundaries.md) for the invariant
this test enforces across every package, not only this one. `lib/` stays
process-free: commands thread `env` / `cwd` in.

The package `@vitest-agent/cli` publishes the bin `vitest-agent` — no
`-cli` suffix — and the plugin's "Next steps" output references that short
name. `@vitest-agent/plugin` declares the CLI as an exact-pinned regular
`dependency` and ships the `vitest-agent` bin itself as a shim over
`@vitest-agent/cli/main` that passes its own identity as `distribution`
(the carrier), so installing the plugin pulls the
CLI along and lands the bin in the consumer's `node_modules/.bin` under
every package manager; the agent plugin's hook scripts resolve it
`.bin`-first (see [the agent plugin module](claude-code-plugin.md)).
The CLI stays a separate package for module-boundary reasons — the
`effect/cli` surface is its own concern — and it is a thin command
layer: every hook program it wraps lives in the engine's `programs/`
directory (see [the engine module](engine.md)).

## Entry contract

Follows the
[front-end entry contract](../conventions/front-end-entry-contract.md):

- `src/bin.ts` is the published bin shim and nothing else: `#!/usr/bin/env
  node`, `import { main } from "./main.js"; main();`[^bin-ts].
- `src/main.ts` owns the process and is published as the `./main` subpath
  (what the carrier's `packages/plugin/src/bin/vitest-agent.ts`
  imports)[^main-ts]. `main()` reads `process.env` once, resolves
  `projectDir = resolveProjectDir({ env,
  cwd: process.cwd() })` (the engine's four-name precedence —
  `VITEST_AGENT_PROJECT_DIR` → `VITEST_AGENT_REPORTER_PROJECT_DIR` →
  `CLAUDE_PROJECT_DIR` → cwd — so a hook-driven invocation from a
  sub-package cwd resolves the SAME `data.db` the MCP server
  uses)[^main-ts], then provides a root platform that opens **no
  database** — the CLI's `ProjectDir` service (`{ dir: projectDir, env }`),
  `PathResolutionLive(projectDir)`, and `NodeServices.layer` — as the
  `platform` of `@effected/cli-kit`'s `CliRuntime.main`, around
  `CliAudience.run` over the root command (built from
  `Command.make("vitest-agent")` +
  `Command.withSharedFlags(CliAudience.flags())` +
  `Command.withSubcommands([dbCommand, doctorCommand,
  coverageCommand, agentCommand])`)[^main-ts]. Effect v4's `Command.run` takes no `name`
  (it comes from `Command.make`) and reads argv from the `Stdio` service.
  The shared flags are `--audience
  <human|agent|ci>`, `--human`, `--agent`, `--ci`; a conflict or a bad
  value is a usage error. `CliRuntime.main`'s `env` option builds the
  `@effected/env` services (`Audience`, with `VITEST_AGENT_AUDIENCE` as
  the override variable, `TerminalEnv`, `CliTheme`, `CliInteractive`, the
  gated `Terminal`) plus the kit's colour-decided help formatter. Its
  `env.helpFlags: { inheritedFlags: "summary" }` is program-wide: help for
  any subcommand, and the help a usage error prints, drops the audience
  flags for a pointer at the parent command (`Run 'vitest-agent agent
  --help' for inherited flags`), while root `--help` lists them in full and
  they still parse everywhere. Its
  `env.log` installs `CliLog` as the one logger set: plain lines and
  failure reports on stderr, plus a diagnostics sink silent unless
  `VITEST_REPORTER_LOG_LEVEL` is set (`env.log.format: "auto"`: NDJSON
  on stderr for an agent or a CI, plain lines for a person; `env.log.argv`
  is `process.argv.slice(2)` so build-time records honour `--agent` /
  `--human` / `--ci`; the engine's migration records, logged while a
  database command's `ProjectDataLive` builds inside its handler, reach
  the diagnostics sink as NDJSON for an agent or CI and as
  `HH:MM:SS.mmm DEBUG <message>` lines for a person) and an
  async NDJSON file under `VITEST_REPORTER_LOG_FILE`. `env.displayPath:
  { relativeTo: projectDir }` shows a defect's stack-frame paths relative
  to the project directory (absolute when outside it).
  That is why `ProjectDataLive` passes `logger: false` to `PlatformLive`:
  the engine's `LoggerLive` would otherwise replace the `CliLog` set
  inside the program. Because the database layer is built inside a
  command handler, still inside `CliRuntime.main`'s failure reporting, a
  failure resolving the data path, opening SQLite or running migrations
  prints one line on stderr instead of a runtime report. `renderFailure` (`lib/render-failure.ts`) keys off the kit's
  `details.isDefect`: a typed failure from the error channel prints as
  `vitest-agent: <Tag>: <message>`, the message passed through the kit's
  `Fmt.sanitize` and folded to one line; a `Cancelled` or `NotInteractive`
  (recognised through the kit's `details.isCancelled` /
  `details.isNotInteractive`, whichever channel it arrived on), a
  `SchemaError` and every defect are delegated to
  the kit's `details.lines({ status: false })` — the run's own report,
  with its colour, links and `displayPath`, minus the status glyph or
  `[FAIL]` tag — with the first line prefixed `vitest-agent:`, so the
  prefix replaces the marker rather than doubling it; a defect prints its
  message, a stack trimmed to the program's own frames (`node_modules`,
  Node and Effect frames hidden and counted), and a closing `Please report at <issues
  URL>` line. A `Cancelled` or `NotInteractive` never gets that line, even
  when it arrives as a defect (a cancel from `CliPrompt.fallback`), because
  it is not a bug[^render-failure]. `helpOnUsageError:
  "stderr"` sends help plus the parse errors to stderr on a usage error,
  leaving stdout empty; an explicit `--help` prints on stdout. Exit codes
  are the kit's: `0` success, `64` usage error, `130` a cancelled
  prompt, `1` any other reported failure; a code a command records
  through `CliExit` still wins. No handler under `packages/cli/src` calls
  `process.exit`: a command that carries its own code (`db reset` /
  `db query`, `doctor`, the two `coverage` commands, the `agent` hook
  family (`register-agent`, `end-agent`), `agent record`, `check-test-path`) writes its stderr line, records the
  code through `CliExit`, and succeeds (`CliExit.report(code, line)` does
  all three; `CliExit.set(code)` follows a line the command already wrote),
  and `CliRuntime.main` exits with the
  code after the log sinks drain[^main-ts]; a
  `Cancelled` keeps the kit's fixed `vitest-agent: cancelled; nothing
  written` line. `main(options?)` takes an optional `distribution` and
  passes it as `CliRuntime.main`'s own `distribution` option, which
  provides it as `@effected/kit`'s `CurrentDistribution` and appends
  `via <name> <version>` to whichever `formatVersion` is in effect.
  `plainVersionFormatter` (`lib/version-formatter.ts`) is the
  `env.formatter`: it replaces only `formatVersion` on the kit's coloured
  default formatter (the kit still wraps it for help-to-stderr) so the
  version prints with no `v`; `--version` therefore prints
  `vitest-agent <version>`, plus `via @vitest-agent/plugin <version>`
  when the carrier launched it[^version-formatter]. Colour is the kit's decision through
  `@effected/env`'s `TerminalEnv`: `NO_COLOR` disables it, `FORCE_COLOR`
  forces it, and a TTY with no `TERM` is uncoloured.
- `src/index.ts` is a side-effect-free barrel that never imports `main.ts`,
  so a library consumer's import graph never pulls in the process-owning
  module[^index-ts]. It exports only `CURRENT_CLI_VERSION` (from
  `src/version.ts`, inlined from `process.env.__PACKAGE_VERSION__` at build
  time). The hook platform layer (`SidecarPlatformLive`, a name kept from
  when the CLI was called the hooks' sidecar), the hook-path resolver, and the register/end-agent
  programs live in `@vitest-agent/engine` as of the rank-3/4 engine split;
  `exitCodeForTag` lives in the CLI itself, in `src/lib/failure-code.ts`[^failure-code],
  since the sdk `./dispatch` entry was retired (see [Decision
  90](../decisions/90-bash-run-attribution.md)).

The top-level command tree is exactly four children, wired in `main.ts`'s
`withSubcommands`: `doctor` (human, 5-point health diagnostic, `--format
markdown|json`), `db` (human, database management), `coverage` (CI and
humans, recorded coverage against its baseline and targets), and `agent`
(agents / hooks, namespace for hook-driven plumbing).
`__test__/bin/help-surface.e2e.test.ts` pins the four, and keeps the
pre-2.0 reporting commands off the tree; `coverage` left its
removed-commands list in 7.0 because the new command is a gate, not the
old report.

## The `db` command group

`packages/cli/src/commands/db.ts`. The `db` parent carries five
subcommands[^db-ts]:

- `path` — prints the resolved XDG `data.db` path. The path is a function of
  identity, not artifact presence — it prints even when no DB has been
  written yet, and `db path` opens no database to print it.
- `prune --keep-recent N` — turn-history retention (default `N=30`). Calls
  `DataStore.pruneSessions(n)`: finds the cutoff at the `(n+1)`-th most
  recent session by `started_at` and deletes turn rows for older sessions.
  FK CASCADE handles `tool_invocations` and `file_edits`. **The `sessions`
  rows themselves are retained** — only the turn log is pruned. Idempotent.
  The same command then applies run retention (issue 623):
  `--keep-runs N` / `--max-age-days D` (positive integers; a bad value is a
  usage error) override the `[retention]` table of
  `vitest-agent.config.toml`, loaded through `ConfigLive` over `ProjectDir`;
  with neither flag the table's `RunRetentionPolicy` applies, and a disabled
  table (`enabled = false`) prunes nothing unless a flag asks. It calls
  `DataStore.pruneRuns(policy)` — the newest-N-per-project delete whose
  cascades drop the dependent rows, then the orphan `files` GC — and ends
  with `PRAGMA wal_checkpoint(TRUNCATE)`, the one place the CLI checkpoints:
  the reporter's automatic per-run prune leaves checkpointing to SQLite's
  auto-checkpoint.
- `reset` — wipes `data.db` plus its `-shm` / `-wal` companions; human-only,
  agent-blocked.
- `query <sql>` — a single read-only SQL statement.
- `import <path...> [--origin ci|local] [--format markdown|json]` — loads
  run records written on another machine into `imported_runs` (issue 810).
  A thin shell over the engine's `importRunRecordsEffect`: it prints the
  summary, names each path that could not be imported on stderr, and sets
  exit `1` through `CliExit` when there is one, after the rest imported.

`path`, `reset`, and `query` read the project directory from the
`ProjectDir` service, so they resolve the same `data.db` as every other
command and as hook-driven recording (honouring `VITEST_AGENT_PROJECT_DIR`,
`VITEST_AGENT_REPORTER_PROJECT_DIR`, and `CLAUDE_PROJECT_DIR`), and none of
the three is given the project database layer: `reset` deletes a file the
process does not hold open, and `query` opens its own read-only
connection. Only `prune` and `import` are given `ProjectDataLive`[^db-ts].

`db reset` enforces a refusal gate, evaluated in order: (1)
`VITEST_AGENT_AGENT_ID` set in the environment → refuse, exit code 4
("agent context"); (2) not interactive and no `--yes` → refuse, exit
code 5, where interactive is `@effected/cli-kit`'s `CliInteractive` — a human
audience with a terminal on both stdin and stdout, so `--agent` / `--ci`,
`VITEST_AGENT_AUDIENCE=agent|ci`, or a detected agent shell all refuse
(inside Claude Code a human needs `--yes`, `--human`, or
`VITEST_AGENT_AUDIENCE=human` — an audience flag recomputes
`CliInteractive` from the TTY facts, so `--human` at a real terminal in an
agent-detected shell reaches the prompt); (3) interactive without `--yes` → core
`Prompt.Confirm` (`Wipe <path>?`, default no); declining exits 0 with
`aborted` on stdout, Ctrl-C exits 130 with `cancelled; nothing written`;
(4) `--yes` skips the prompt unconditionally (still subject to gate
1)[^db-ts]. Codes are recorded through the kit's `CliExit`, not
`process.exit`. On success it removes `data.db` and the
`-shm` / `-wal` sidecars via `FileSystem.FileSystem`, each wrapped in
`Effect.catch(() => Effect.void)` (the v4 rename of `Effect.catchAll`) so a
missing file is success-equivalent — the operation is idempotent.

`db query <sql>` opens the connection through `@effect/sql-sqlite-node`'s
`SqliteClient` with the `readonly` flag — SQLite enforces the no-write
invariant at the engine level, so mutations surface as the driver's
readonly error rather than parse-time SQL validation[^db-ts]. Exit codes:
`2` for empty / whitespace-only SQL, `3` for any driver error (syntax errors
and readonly violations alike are grouped here). `describeError` flattens
the `Error.cause` chain so the driver's `attempt to write a readonly
database` text surfaces regardless of which layer wrapped it. Output is
one of two forms. `--format table` (default, `lib/format-db-query.ts`) renders
column headers plus whitespace-padded rows with `(0 rows)` for an empty
result set; `--format json` prints, through `CliFormat.printJson`, a JSON array of row objects keyed by
column name (`[]` when empty). Schema introspection works out of the box via
`SELECT name FROM sqlite_master WHERE type='table'`.

## The `coverage` command group

`packages/cli/src/commands/coverage.ts`, issue 808 ([Decision
94](../decisions/94-coverage-ratchet-and-check.md)). Two subcommands, both
given `ProjectDataLive`, both thin over an engine program in
`programs/coverage-check.ts`[^coverage-ts]:

- `check` calls `coverageCheckEffect({ scope, project, tolerance,
  regression: !allowRegression, targets: !allowMissedTargets })`, prints
  the result (`CliFormat.printJson`, or `formatCoverageCheck` for
  markdown) and sets exit `1` through `CliExit.set` when `result.ok` is
  false. The command holds no judgement of its own.
- `rebaseline` first reads `VITEST_AGENT_AGENT_ID` from the `ProjectDir`
  service's `env`. When it is set and non-empty the command writes
  `coverage rebaseline is human-only; raise coverage, or ask a person to
  accept the drop` to stderr and sets exit `4`, the same code and the same
  variable as `db reset`'s first gate. Otherwise it stamps the current
  time (`DateTime.now`), calls `coverageRebaselineEffect`, prints the
  result, and sets exit `1` on `no-coverage`. It has no confirmation
  prompt and no `--yes`.

`rebaseline` is the CLI's one coverage write. It is human-only because the
agent whose change lowered coverage would otherwise make its own
regression pass.

`lib/format-coverage-check.ts` renders both results as markdown and is
unit-tested in `__test__/format-coverage-check.test.ts`[^format-coverage-check].
A check report is a `## Coverage check: passed | failed | no data`
heading, the run it read (time, short commit, scope), the four totals, the
sdk's `formatCoverageRegression` line and its `formatCoverageVerdict`
line. A failed regression adds a pointer at `coverage rebaseline`.

## The `agent` namespace

`packages/cli/src/commands/agent.ts`. The `agent` parent is a discoverable
namespace: its `Command.withDescription` carries a warning header —
*"Commands intended for agents and hook scripts — humans typically don't
invoke these directly."* — that `effect/cli`'s help formatter
renders above the subcommand list[^agent-ts]. The group composes six
subcommands: `triage` (SessionStart hook, emits the W3 orientation brief),
`wrapup` (Stop / SessionEnd / PreCompact / UserPromptSubmit hooks, emits the
W5 wrap-up prompt, `--kind` selects the lifecycle variant), `record`
(plugin hooks, session/turn capture — see below), `register-agent`
(SessionStart / SubagentStart hooks, wraps the engine's
`registerAgentEffect`), `end-agent` (SessionEnd / SubagentStop hooks, wraps
`endAgentEffect`), and `check-test-path` (PreToolUse test-location hook, classifies a test-file
path). `register-agent` composes project-key resolution, `RunContext` git
capture, `PerClientSessionMapWriter`, and `DataStore.registerAgent` end to
end, emits `agentId`, `conversationId`, `mainAgentId`, `idempotencyKey`,
`idempotencyHit` as JSON, and also backfills `sessions.conversation_id` for
the row `record session-start` inserted earlier — the one NULL-to-value
transition the immutability trigger allows. `end-agent` sets
`agents.ended_at` and, only when `--host-session-id` is passed, closes the
`session_map` row too; SubagentStop omits the flag. The CLI no longer
rewrites Bash commands: `agent inject-env` and `agent sidecar-path` were
removed in issue 815, and the agent plugin's PreToolUse Bash hook is a
pluginfinity module hook that calls no CLI (see [Decision
90](../decisions/90-bash-run-attribution.md)).

`triage` and `wrapup` keep their `--format markdown|json|silent` axis
(`--format json` prints a single-line `{ "triage": … }` / `{ "wrapup": … }`
through the kit's `CliFormat.printJson(value, { indent: 0 })`; the
only commands with that axis — `db query` has its own `--format table|json`
axis, `doctor` and the two `coverage` commands take `--format
markdown|json`, and everything else emits plain stdout text by
convention). Every command
writes through Effect's `Console.log` / `Console.error`, and every JSON
payload (the `record` actions, `register-agent`, `check-test-path`) through
`CliFormat.printJson(value, { indent: 0 })`; no handler writes
`process.stdout` / `process.stderr` directly, and the bytes are the same
single lines the hooks parse. JSON that carries text the CLI did not write
(`db query`, `db import`, `doctor`, the `coverage` commands, `triage`,
`wrapup`, `check-test-path`) also passes `escape: "invisible"`, so a bidi
control or a zero-width character prints as `\uXXXX` and parses back to the
same value. `triage` and
`wrapup` call `formatTriageEffect` / `formatWrapupEffect` from
`@vitest-agent/engine`, shared verbatim with the MCP tools `triage_brief`
and `wrapup_prompt`, so CLI and MCP outputs are byte-identical.

**`check-test-path` judges the recommended layout only.** The command
classifies a path with the sdk's `classifyTestPath`: `valid`, `excluded`
or `invalid` against a workspace `src/` or `__test__/` directory. It never
reads or loads the Vitest config (issue #801). Which files Vitest collects
is decided by each project's own `include` globs, so `invalid` means
"outside the recommended layout", not "never collected". Through cli 4 the
command read the config source and exited 1 with no verdict when the
config was missing or carried a `discoverStrategy` or `.addProject(`
marker; plugin 7 removed discovery, and the command now renders a verdict
in both cases. It still exits 1 with nothing on stdout when no verdict can
be rendered: no workspace root, workspace patterns that cannot be read, no
owning workspace, a nested `package.json` boundary, or a path
`classifyTestPath` has no verdict for[^agent-ts]. The path is classified
relative to the project directory the `ProjectDir` service carries
(`resolveProjectDir`'s full precedence, the same anchor every other
command uses), not a second read of `process.env` or `process.cwd()`.

The hook subcommands (`register-agent`, `end-agent`) return one line of JSON on stdout for the bash hooks to
parse, and structured error info on stderr in the shape `<exit_code>
<error_tag>: <message>`, or `<exit_code> <message>` when the failure has no
string `_tag`; the message is the error's full text with its cause chain,
sanitized to one line. Exit codes follow a fixed contract: `0` success,
`1` registration conflict, `2` timeout (`SidecarTimeoutError`), `3` database error, `4`
`ProjectIdentityNotResolvableError`, `5` unexpected defect (the engine's
`XdgEnvError` / `AppDirsError` / `PlatformError` tags map here too, via the
CLI's own `exitCodeForTag` in `lib/failure-code.ts`). `commands/agent.ts`'s `orReportCause` runs a step,
hands any cause to the kit's `CliExit.reportCause(cause, failureCode)`, and
answers `Option.none()`, so the handler returns without writing stdout.
`lib/failure-code.ts`'s `failureCode` maps the squashed error's string
`_tag` through `exitCodeForTag`, and an error with no tag gets the defect
code, written with no label. An interrupt-only cause writes nothing and
re-interrupts instead of exiting `5`. `CliExit.reportCause` succeeds on
purpose — a failure would carry its own exit code, which beats the `CliExit`
cell. `commands/record.ts`'s `reportFailure(name)` wraps `CliExit.report`
for the `record` group (`record <name>: <error>` on stderr, exit 1). Both
`register-agent` and
`end-agent` call the
engine's `resolveHookPaths({ env: process.env, projectKey })` — which
resolves all three SQLite store paths (per-project `data.db`, per-client
`sessions.db`, registry `registry.db`) from the injected env and creates
every parent dir — and provide `SidecarPlatformLive(paths, process.env)`
with `Effect.provide(sidecar, { local: true })`, so the `--project-key`
database is built fresh rather than taken from a layer memo map the
handler's fiber inherits (see [Gotcha: Effect.provide reuses the
inherited layer memo map](../gotchas/effect-provide-inherits-memo-map.md))[^agent-ts].
Path resolution does not depend on workspace discovery, so the hook commands work
in non-pnpm-workspace project shapes.

## The `record` subcommand

`vitest-agent agent record <action>` is the load-bearing surface for the
plugin's session/turn capture, TDD evidence binding, and workspace-history
pipeline. Hooks fire dozens of times per session and shell out to it rather
than performing SQL writes themselves — POSIX shell hooks plus a single
`vitest-agent` invocation are faster than re-running an Effect runtime per
fire, the CLI's startup cost is paid once per fire in one short-lived
process, and `record turn` validates JSON-stringified payloads against the
`TurnPayload` Effect Schema discriminated union before writing so hooks
pre-stringify the payload while the CLI is the schema gate. `record
tdd-artifact` is the **only** path by which TDD evidence artifacts are
written — the agent never writes its own evidence — which the CLI surface
makes enforceable from the hook layer[^record-ts].

Seven actions compose the group[^record-ts]: `turn` (inserts a `turns`
row, with fanout to `file_edits` or `tool_invocations` depending on payload
type), `session-start` (inserts a `sessions` row), `session-end` (updates
`sessions.ended_at`/`end_reason`), `tdd-artifact` (resolves the active TDD
phase and writes a `tdd_artifacts` row; takes `--chat-id` — session-resolved
— **or** `--tdd-task-id` — the explicit escape hatch, wins when both are
present — plus `--suite vitest|bats` to mark which runner produced a run
artifact), `run-workspace-changes` (idempotent `commits` insert plus
per-file `run_changed_files` rows; its `<files-json>` argument is decoded
at parse time by `Argument.withSchema(Schema.fromJsonString(...))` against
an array of `{ filePath, changeKind }` with the engine's `ChangeKind`
literal schema, so malformed JSON or an unknown `changeKind` is a usage
error, exit `64`, before anything reaches the database), `run-trigger` (associates the latest
test run with the current session), and `test-case-turns` (backfills
`test_cases.created_turn_id` for the current session and reports the latest
linked test-case id).

**`tdd-artifact` task resolution and the `--tdd-task-id` escape hatch.** The
engine's `programs/record-tdd-artifact.ts` exposes three effects
(`commands/record.ts` is the flag-parsing wrapper and passes
`process.cwd()` when `--cwd` is absent). `recordTddArtifactEffect` is the
normal path: resolve the session from `--chat-id` via
`resolveSessionForRecording`, then
`DataReader.listTddTasksForSession(session.id, { walkParents: true,
walkConversation: true })` and take the first open task. `walkParents`
follows `parent_session_id` (the unnamed-subagent and rotated-`chat_id`
cases); `walkConversation` is the detached-session fallback — when the
parent walk finds nothing and the session's `conversation_id` is non-null,
open tasks owned by any other session of the same conversation are
considered, main-session tasks first.
`recordTddArtifactByTaskIdEffect` bypasses session resolution entirely:
given `--tdd-task-id` it verifies the task exists and is still open (both
failures are loud — writing under a closed task's phase would corrupt the
evidence trail) and writes under its current open phase.
`dispatchRecordTddArtifactEffect` is the thin command-facing switch:
`tddTaskId` wins when supplied, else `chatId`, else an error naming both
flags. Both paths share `writeArtifactUnderOpenPhase`, which auto-opens a
`spike` phase when the task has none yet. The hook sets the flag from
`VITEST_AGENT_TDD_TASK_ID` (see
[the agent plugin module](claude-code-plugin.md)).

`test-case-turns` is the linkage that makes `tdd-artifact` correctly cite
the test case that was just authored: the hook calls it before it records
a Vitest run's artifact and passes one of the returned ids as
`--test-case-id`: `latestTestCaseId` for a passed run,
`latestFailedTestCaseId` for a failed one. This closes the gap that would otherwise leave
`tdd_artifacts.test_case_id` unset for hook-driven artifact rows. It is
also the canonical pattern for a subcommand that both mutates and reads
back: it calls `DataStore.backfillTestCaseTurns(chatId)`, then
`DataReader.getLatestTestCaseForSession(chatId)`, the same method with
`{ state: "failed" }`, and `DataReader.getLatestInvocation()`, and prints
the results as one line of JSON (shape in [Interface:
CLI](../interfaces/cli.md#stdoutstderr-contract-for-hook-consumers)).
The backfill and both lookups cover every run of the latest invocation, one
per project, so a failing project stored before a passing one counts.
`latestRunAt` and `latestRunReason` are there because that invocation need
not be the caller's, and because a shell exit code can hide its result.

## Platform layers

The CLI's one layer module is `src/layers/project-data.ts`[^project-data-ts].
It defines `ProjectDir` (the resolved project directory and the env it was
resolved from, provided once by `main.ts`) and `ProjectDataLive`, which
reads `ProjectDir`, resolves the `data.db` path, and builds the engine's
`PlatformLive({ dbPath, env, logger: false })` — SQLite + migrator + Node
platform services, with no logger of its own (the kit's `CliLog` owns
logging), plus `DataReader`, `DataStore`, `ProjectDiscovery`,
`HistoryTracker` and the output pipeline over them.

The root platform in `main.ts` carries no database. `ProjectDataLive` is
attached with `effect/cli`'s `Command.provide` to exactly the commands
that use the engine's data services: `doctor`, `db prune`, `db import`, `agent triage`,
`agent wrapup`, the `agent record` group, and `coverage check` /
`coverage rebaseline`. Every other command — `db
path` / `reset` / `query` and the hook commands (`check-test-path`,
`register-agent`, `end-agent`) — opens
and migrates no project `data.db` of its own. `register-agent` and `end-agent`
provide the engine's `SidecarPlatformLive(paths, env)` locally — three
SQLite scopes on three uniquely-tagged clients so the databases do not
contend on one connection; `register-agent` and `end-agent` take that `env`,
and `db reset` and `coverage rebaseline` their `VITEST_AGENT_AGENT_ID`
gate, from the `ProjectDir`
service rather than `process.env`. See [the engine module](engine.md). Per-call
layer construction is acceptable here because the CLI is short-lived; the
MCP server, by contrast, builds its layers once for the life of the
process (`McpStdio.launch` over `Layer.launch`).

## Working in this package

- Commands in `commands/` are thin `effect/cli` `Command.make(...)` glue.
  A command with non-trivial output delegates to a pure function in
  `lib/` (`format-doctor.ts`, `format-db-query.ts`,
  `format-coverage-check.ts`, `version-formatter.ts`, `render-failure.ts`, `failure-code.ts`); utility commands emit plain
  stdout text inline. Tests live next to the `lib/` functions, not the
  commands, which are too thin to test meaningfully. Add a
  `lib/format-<name>.ts` + `.test.ts` pair only when a command produces
  structured output worth testing as a pure function.
- A command that must exit non-zero calls `CliExit.report(code, line)`, or
  writes its own stderr line and calls `CliExit.set(code)`, then returns;
  never `process.exit`, which skips the kit's log-sink drain.
- The subprocess e2e suites spawn the built bin under
  `dist/prod/npm/pkg/` (the root `vitest.setup.ts` builds cli, mcp and
  plugin before the suite) with `TSX_ENV`, an absolute tsx `--import` in
  `NODE_OPTIONS`, because the built bin's workspace siblings resolve to
  their `src/*.ts`. They go through
  `__test__/utils/cli-test.ts`, a wrapper over `@effected/cli-kit/testing`'s
  `CliTest` with a hermetic sandbox (fresh `HOME` and XDG dirs,
  `NO_COLOR=1`, nothing inherited from the host environment, so no
  `FORCE_COLOR`, `CLAUDECODE` or `CLAUDE_PROJECT_DIR` leaks into a child):
  `runCli(args, options)` for a one-shot run, `openSession()` for a
  sandbox held open across several runs against one data directory
  (`run` / `close`, opened in `beforeEach`). A non-zero exit is a result
  unless the run passes `expectExit` to `session.run`: any other ending then
  rejects with the kit's `CliTestFailure`, whose message carries the child's
  stderr, so a CI-only failure shows it (issue #383).
- A new subcommand is wired into the relevant parent's `withSubcommands`
  (`db`, `coverage`, `agent`, or the root in `main.ts`); one that uses the engine's
  data services needs `Command.provide(ProjectDataLive)`, because the root
  platform opens no database.
- A new flag is validated by `effect/cli` at the `Command` layer, but the
  `lib/` function should still take a typed options object so it stays
  callable without `effect/cli` in a test.
- A new query belongs in `@vitest-agent/engine`'s `DataReader` service,
  consumed from the command body; the CLI never reaches into SQLite
  directly, except `db query`, which opens `data.db` read-only by design.
- The CLI is read-only by default: mutations belong to the reporter
  (during a run), the MCP server, or the `agent` namespace's hook-driven
  recording. `coverage rebaseline` is the one coverage write, and it is
  human-only.

## Hook-driven recording: `resolveSessionForRecording`

The engine's `programs/resolve-session-for-recording.ts` is the shared
session-resolution helper for hook-driven recording paths; it takes a
required `cwd` (the command passes `process.cwd()`). Claude Code can rotate
`chat_id` mid-window (compaction, resume, network blip), and the same
subagent invocation can produce `tdd_artifact` records spread across two
cc-session prefixes. The helper walks parents — given any `chat_id`, it
follows the `sessions.parent_session_id` chain until it finds the main row
for the agent, so artifact and turn writes always land under the correct
canonical `sessions.id`. Used by `record turn`, `record tdd-artifact`, and
the `test-case-turns` backfill. Note the division of labour: this helper
resolves the *session*; the *task* lookup that follows in `record
tdd-artifact` adds the conversation-tree fallback described above, and
`--tdd-task-id` skips both.

## CLI flag naming

The `record` subcommand family uses `--chat-id` (the host chat UUID) and
`--parent-chat-id` to align with the agent-taxonomy nomenclature. The
`wrapup` command's integer FK form is `--row-id`, freeing `--chat-id` for
the host UUID. The plugin hook scripts under
`plugin/hooks/**/*.sh` call the `vitest-agent agent …` and
`vitest-agent db …` paths; see
[the agent plugin module](claude-code-plugin.md) for the hook layer
and [the CLI interface](../interfaces/cli.md) for the full command/flag
contract from the consumer's side.

## Choices absorbed here

**CLI-First Overview.** The CLI once generated overview/status data
on-demand rather than the reporter producing it on every test run —
overview generation requires filesystem discovery (globbing, reading source
files) that would slow down every test run, and on-demand generation suited
discovery data that changes infrequently while keeping the reporter lean.
That surface later moved wholesale to the MCP server's test-landscape tools
(`test_status`, `inventory`, `test_overview`, `test_history`, `test_trends`,
`test_coverage`, `file_coverage`) once "MCP is the data path" superseded the
CLI-first split, leaving the CLI utility-only as described above. The
`coverage` command added in 7.0 does not bring that surface back: it
answers pass or fail for CI and prints a short report, and the per-file
coverage read stays on the MCP tools.

[^boundaries-test]: `../../packages/cli/__test__/boundaries.test.ts`
[^version-formatter]: `../../packages/cli/src/lib/version-formatter.ts`
[^render-failure]: `../../packages/cli/src/lib/render-failure.ts`
[^project-data-ts]: `../../packages/cli/src/layers/project-data.ts`
[^coverage-ts]: `../../packages/cli/src/commands/coverage.ts`
[^format-coverage-check]: `../../packages/cli/src/lib/format-coverage-check.ts`
[^main-ts]: `../../packages/cli/src/main.ts:115` (`main`), `../../packages/cli/src/main.ts:128` (`projectDir`), `../../packages/cli/src/main.ts:39` (`rootCommand`)
[^bin-ts]: `../../packages/cli/src/bin.ts:10`
[^index-ts]: `../../packages/cli/src/index.ts:21`
[^db-ts]: `../../packages/cli/src/commands/db.ts:172` (`db` parent), `../../packages/cli/src/commands/db.ts:174` (`dbCommand`), `../../packages/cli/src/commands/db.ts:49` (`reset`), `../../packages/cli/src/commands/db.ts:138` (`query`)
[^agent-ts]: `../../packages/cli/src/commands/agent.ts:281` (`agentParent`), `../../packages/cli/src/commands/agent.ts:287` (`agentCommand`), `../../packages/cli/src/commands/agent.ts:262` (`check-test-path`)
[^failure-code]: `../../packages/cli/src/lib/failure-code.ts`
[^record-ts]: `../../packages/cli/src/commands/record.ts:283`
