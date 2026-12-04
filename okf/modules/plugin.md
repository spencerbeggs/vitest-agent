---
type: Module
title: "@vitest-agent/plugin"
description: "The carrier and the Vitest-API-aware half of the family: AgentPlugin, the internal AgentReporter lifecycle class, CoverageAnalyzer, ConfigValidation, and workspace discovery."
x-okfit-kind: package
x-okfit-layer: L5
resource: ../../packages/plugin
status: stable
tags:
  - architecture
  - effect
  - testing
  - dx
generated:
  by: okfit/claude-code
  at: 2026-12-04T19:24:04Z
x-okfit-integrity:
  generated:
    body: 8a7b77cb0f2fe309
---

# @vitest-agent/plugin

## Purpose

`@vitest-agent/plugin` owns everything Vitest-API-aware: the Vitest plugin
(`AgentPlugin`), the internal `AgentReporter` lifecycle class, the
istanbul-aware `CoverageAnalyzer`, the `ConfigValidation` service, workspace
discovery (`AgentPlugin.discover()`), the tag-injection Vite transform, and
the reporter-side utilities that bridge Vitest's reporter API to a
user-supplied `VitestAgentReporterFactory`. It owns persistence,
classification, baselines, and trends; rendering is delegated entirely to
the reporter factory. See [@vitest-agent/reporter](./reporter.md) for the
render half of the lifecycle this Module drives.

## Boundary

Rank 5 in the workspace's ranked layering[^layering-test] — the top of the
graph, and the family's carrier: a consumer installs only
`@vitest-agent/plugin`. See [Ranked Layering](../invariants/ranked-layering.md)
for the invariant this package sits atop and [Carrier](../glossary/carrier.md)
for what "carrier" means in this repository. Its workspace `dependencies`
are `@vitest-agent/cli`, `@vitest-agent/mcp`, `@vitest-agent/reporter`,
`@vitest-agent/engine`, and `@vitest-agent/sdk` — published exact-pinned,
never `peerDependencies` (an earlier build-script transform that
promoted `cli`/`mcp` to peers was actively harmful: pnpm's
`autoInstallPeers` resolution of those peers forced wrong Effect versions
into consuming repos). The plugin's *source* imports nothing from `cli` or
`mcp`; they are declared only so the two front ends install and the plugin
re-exposes their bins. The plugin has no direct dependency on
`@vitest-agent/ui`: it imports `DefaultVitestAgentReporter` from
`@vitest-agent/reporter` and nothing else; it carries no `react` or `ink`.
It does declare `@effected/cli-kit`, `@effected/env`, `@effected/glob`, and
`@effected/walker` as regular dependencies: the reporter and ui take those
four as peers, and `@effected/cli-kit` itself requires `env`, `walker`, and
`glob` as peers, so the carrier is the package that provides them.
`@effected/config-file` is not among them: the engine re-exports the
`ConfigCodecError` / `ConfigReadError` types so a dependent can name them
without declaring the package.
Nothing may depend on the plugin except the workspace root (a
devDependency, for the dogfood `node_modules/.bin`).

**Release gate.** `@vitest-agent/engine` must publish before the plugin: a
consumer resolves `engine` only through the plugin's dependency graph, and
the carrier pins it exactly. The retired packed-install e2e passed before
then only because it overrode every family package with a local tarball.

## Public surface

The `AgentPlugin` factory and namespace (`packages/plugin/src/plugin.ts`),
the `DiscoverStrategy` / `DefaultDiscoverStrategy` contract and the
classifier and walker helpers, `discoverProjects`, `Tag` /  `Tag.make`, the
`WalkerSyncOps` type re-exported from `@effected/walker`, and the two
carrier bin shims. `AgentReporter`
itself is never exported — it is an internal implementation detail
constructed by `AgentPlugin()`; a custom rendering path is built by
implementing `VitestAgentReporterFactory` and passing it as `reporter`.

## Key files

- `src/bin/vitest-agent.ts`, `src/bin/vitest-agent-mcp.ts` — the carrier
  shims.
- `src/plugin.ts` — `AgentPlugin(options?)` factory and namespace.
- `src/reporter.ts` — the internal `AgentReporter` class.
- `src/services/CoverageAnalyzer.ts`, `src/services/ConfigValidation.ts`.
- `src/layers/ReporterLive.ts`, `CoverageAnalyzerLive.ts`,
  `ConfigValidationLive.ts`, `ConfigValidationTest.ts`.
- `src/utils/discover-strategy.ts`, `discover-projects.ts`,
  `classify-helpers.ts`, `find-test-files.ts`, `walker-fs.ts`, `tag.ts`,
  `inject-tags.ts`, `is-test-shaped-package.ts`, `run-script-lock.ts`,
  `is-benign-vite-source-map-warning.ts`, `resolve-thresholds.ts`,
  `resolve-coverage-dir-isolation.ts`, `run-scope.ts`,
  `capture-env.ts`, `capture-settings.ts`, `process-failure.ts`,
  `build-reporter-kit.ts`, `route-rendered-output.ts`, `report-writer.ts`,
  `stray-output-capture.ts`, `build-module-info.ts`.

## The carrier bins

The plugin declares both bins itself as shims under
`packages/plugin/src/bin/`, each passing the carrier's identity to the
front end's `main` as `distribution`:

```ts
// src/bin/vitest-agent.ts (vitest-agent-mcp.ts is the same over
// @vitest-agent/mcp/main, ending `void main(...)`)
#!/usr/bin/env node
if (import.meta.url.endsWith(".ts")) {
  const tsx = ["tsx", "esm", "api"].join("/");
  const { register } = (await import(tsx)) as { readonly register: () => void };
  register();
}

const { main } = await import("@vitest-agent/cli/main");
const { CURRENT_PLUGIN_VERSION } = await import("../version.js");

main({ distribution: { name: "@vitest-agent/plugin", version: CURRENT_PLUGIN_VERSION } });
```

The `.ts` branch exists for this workspace only. Workspace links resolve
to each package's TypeScript source, and a pnpm-started process loads tsx
through `pnpm-workspace.yaml`'s `nodeOptions`, but a bin run directly (a
hook, the MCP loader) does not, so the shim registers tsx itself before
anything resolves a sibling's source; the front end and the version are
loaded dynamically for the same ordering reason. The tsx specifier is
computed so Rolldown cannot inline it into the published package, where tsx
is not a dependency, and a built `.js` bin never takes the branch. This is
one of the sanctioned dynamic-import sites in [Convention:
imports](../conventions/imports.md).

`CURRENT_PLUGIN_VERSION` lives in its own `src/version.ts` so a shim can
read it without importing the plugin graph; `plugin.ts` re-exports it.
The identity surfaces as `via @vitest-agent/plugin <version>` on
`vitest-agent --version` and as `distribution` on the MCP `ping` tool.

pnpm links only direct-dependency bins, which is why the shims live here
rather than behind a `publicHoistPattern` or a pnpm plugin: the root
`package.json` lists only `@vitest-agent/plugin` as a workspace
devDependency, and `pnpm-workspace.yaml` carries no hoist pattern. Under
npm, yarn (node-modules linker), and bun — which hoist transitive bins —
`@vitest-agent/cli`'s own `vitest-agent` bin may win the `.bin` slot and
shadow the carrier's shim. It is the same program, so only the `via
@vitest-agent/plugin` suffix on `--version` is lost. The retired
packed-install e2e asserted that suffix under pnpm only. See
[Carrier Pattern and Ranked Layering](../decisions/70-carrier-pattern-and-ranked-layering.md).

## Workspace-layering, undeclared-import and kit-closure tests

Three guardrails live in this package's test tree because the carrier is the
top of the graph and root-level tests are not discovered
(`classifyTestPath`).

`__test__/workspace-layering.test.ts` holds the live package graph to the
root `layers.json` through `@effected/workspaces/testing`'s
`WorkspaceLayering`, asserts the graph is acyclic across every dependency
field, and checks a synthetic upward edge and a synthetic `cli -> mcp` edge
as a positive control[^layering-test]. A new workspace package needs an
entry in `layers.json`. See [Ranked
Layering](../invariants/ranked-layering.md).

`__test__/undeclared-imports.test.ts` runs `@effected/workspaces/testing`'s
`ImportGraph.undeclared` over every workspace package's `src/**` and
expects every runtime import to be declared in that package's own
`dependencies`, `peerDependencies` or `optionalDependencies`. Test files
kept under `src/` are filtered out[^undeclared-imports-test]. It asserts it
read the carrier and more than 100 files, and a memfs fixture serves as
its positive control: a runtime import of a `devDependency` is flagged,
while a declared import, a `node:` built-in, a type-only import and a test
file are spared. This catches the one packaging failure the in-workspace
tests cannot see: Node resolves a `devDependency` from a package's linked
`src/` (or a built `dist/`) through `packages/<pkg>/node_modules`, so only a
consumer's install breaks. See
[Invariant: declared runtime imports](../invariants/declared-runtime-imports.md).

`__test__/kit-closure-pins.test.ts` reads every package in the ranked
layers of `layers.json` and expects each `dependencies` /
`optionalDependencies` edge on `effect`, `@effect/*` or `@effected/*` to
be written `catalog:effected:exact`, so this package installs with its own
tested Effect and kit copies beside an app on any other
release[^kit-closure-pins-test]. It asserts it found the carrier and more
than 40 such edges, and a synthetic package serves as its positive
control. See [Invariant: kit closure
pins](../invariants/kit-closure-pins.md).

The undeclared-import test replaced
`__test__/bins-packed-install.e2e.test.ts`, which packed the carrier and installed it under npm, pnpm, yarn and bun through
`PackedInstall.run` and probed the MCP bin with `McpProbe.initialize`. That
suite cost about 38 s locally and always skipped in CI, which then built
only a development tree. [Decision 85](../decisions/85-consumer-install-guard.md)
records the trade, including the computed dynamic specifiers the static
check cannot see. Dropping it also dropped the plugin's `@effected/mcp-kit`
devDependency.

## AgentPlugin

`packages/plugin/src/plugin.ts`. Hooks into Vitest's `configureVitest`,
detects the environment, parses coverage thresholds and targets, picks the
user's `VitestAgentReporterFactory` (defaulting to
`DefaultVitestAgentReporter` from `@vitest-agent/reporter`), then
pushes exactly one aggregating `AgentReporter` per Vitest run onto
`vitest.config.reporters`[^one-reporter].

**The user-facing options shape.** `AgentPluginOptions` is exactly six
fields; see [AgentPluginOptions](../interfaces/agent-plugin-options.md) for
the field-by-field contract. Everything that is a resolved fact rather than
a user choice — `mcp` (derived from `executor === "agent"`),
`githubActions` (derived from `EnvironmentDetector.ci` being
`github-actions` and `consoleMode !== "silent"` — "running in GitHub
Actions" independently of the console audience, so an agent inside
claude-code-action keeps the step summary and annotations the humans
reviewing the job read; issue #624), `consoleOutput`, `detail`, `coverageConsoleLimit`,
`omitPassingTests`, `includeBareZero`, `githubSummary`,
`githubSummaryFile` — stays off the user surface and lands on
`ResolvedReporterConfig` instead, so custom reporters can still inspect it.
The plugin no longer resolves an output `format` at all: the private
`resolveFormat` and `ResolvedReporterConfig.format` were removed with the
engine's `FormatSelector` in issue 558, since the console mode already
decides what the reporter prints (see
[Decision 77](../decisions/77-three-stage-output-pipeline-without-format-selection.md)).

**Cache directory resolution.** Resolved entirely through the XDG path
stack in `@vitest-agent/engine`'s `resolve-data-path.ts` — programmatic
`cacheDir`, then `vitest-agent.config.toml`'s `cacheDir`, then its
`projectKey`, then the workspace `package.json#name`. See
[`@vitest-agent/engine`](./engine.md) *XDG path resolution*.

**One aggregating reporter per run.** Vitest calls `configureVitest` once
per project, but the plugin pushes a reporter only on the first call for a
given Vitest instance; a module-level `WeakSet`
(`aggregatedReporterByVitest`) skips the push on every later call, which
still applies the project-scoped config (reporter stripping, native
coverage suppression)[^one-reporter]. The reporter is constructed with no
`projectFilter`, sees every project's modules, groups them by project, and
writes one `test_runs` row per project. It analyzes the global
`CoverageMap` once, then writes the same coverage rows under every
project's run; see [Limitation: coverage is one workspace-wide
map](../limitations/coverage-shared-across-projects.md).

**Console matrix → `ConsoleMode` resolution.** The plugin reads
`options.console.{human,agent,ci}`, looks up the slot matching the
detected executor, and resolves a single `ConsoleMode` value. Per-slot
defaults: `human → passthrough`, `agent → agent`, `ci → passthrough`. A
non-empty `VITEST_AGENT_CONSOLE` override wins over the configured slot,
but only when legal for the detected executor. The read is
`@effected/env`'s `EnvOverride.readResult` (the exported `readConsoleOverride`),
with the executor supplied as the `Audience` and each audience's accepted
literals taken from the SDK schemas' `.literals`, so the list cannot drift
on the next mode addition[^plugin-ts]. Matching is case-insensitive. A
value the executor does not accept is ignored with one stderr line,
`[vitest-agent:plugin] ignoring VITEST_AGENT_CONSOLE=<value>: not accepted
for the <executor> audience (accepts <a>|<b>|…)`, worded by the plugin from
`readResult`'s structured rejection (no logger involved), written to the
caller's `report` sink (never stdout) and deduped once per Vitest run
(issue 459). `readResult` is given `source: process.env`, a record source
re-read on every run of the effect, so a change to `process.env` after
module load is seen (core's default `ConfigProvider` would snapshot it once
per process).

**Executor from engine.** The plugin maps the detected `Environment` to an
`Executor` through engine's `ExecutorResolverLive` — the same layer the
reporter uses — rather than a private copy of the table.

**Diagnostics.** The plugin's own debug lines go through the engine's
`LoggerLive(level, undefined, process.env)` (`@effected/cli-kit`'s `CliLog` in diagnostics-only mode),
tagged `CliLog.component("vitest-agent:plugin")`, on stderr only and always
NDJSON — the same shape the engine writes, even for a human at a TTY.
Passing `process.env` lets `LoggerLive` neutralize workflow commands
under GitHub Actions, where the runner parses this stderr. They print only when
`VITEST_REPORTER_LOG_LEVEL` resolves to `debug`, `trace`, or `all`; at
`info`, `warning`, or `error` they stay silent. The diagnostics layer is
built only when that gate passes, so a default run never constructs it.

**Console-reporter stripping.** Whenever the resolved `consoleMode` owns
stdout (anything other than `passthrough`), the plugin strips Vitest's
built-in console reporters (`default`, `verbose`, `tree`, `dot`, `tap`,
`tap-flat`, `hanging-process`, `agent`) from the chain and zeroes
`coverage.reporter` to suppress Vitest's native coverage text table.
Custom reporters and non-console built-ins (`json`, `junit`, `html`,
`blob`, `github-actions`) are preserved.

**Stray-output capture.** Inside the same `ownsStdout` branch,
`configureVitest` calls `installStrayOutputCapture`
(`src/utils/stray-output-capture.ts`) on `vitest.logger`. It replaces
`outputStream` and `errorStream` with pass-through `Writable`s that record
what test processes write past Vitest's console capture: the forks and
vmForks pools pipe every worker's stdio (and any grandchild's inherited
stdio) into those two streams. Recording goes into the sdk's bounded
`makeStrayOutputRecorder` (line counts per stream, bytes, five samples of
up to 160 characters). Escape-only writes, which are Vitest's own cursor and
clear-screen writes, pass through unrecorded. The wrapper delegates `isTTY`,
`columns`, `rows`, `getColorDepth`, `hasColors` and `getWindowSize` to the
original, so Vitest's cursor handling still works. The install is once per
Logger; the capture is published on it under the sdk's `STRAY_OUTPUT_SOURCE`
(`Symbol.for("vitest-agent/stray-output")`) so MCP's `run_tests` reads it
with `readStrayOutput`. Each wrapper is `@effected/cli-kit/ui`'s
`CliUi.routeStream`, which owns the line buffering, UTF-8 decoding across
writes, the hold limit, and escape-only pass-through; the capture adds the
Logger patch, the publication, and the rule that only a terminal original
is routed. `capture.route(printer)` turns on line routing:
while a printer is set, and only for a stream whose original is the
process's own `process.stdout` / `process.stderr`, bytes are line-buffered
and each whole line goes to the printer; a `false` return or a throw sends
it to the original stream. `capture.flush()` hands each held partial line
(text after the last newline) to the current printer, or to its original
stream when there is none or it declines. The kit's hold limit routes an
over-long partial line as a line of its own, so a child that never writes
a newline cannot grow the buffer. `route(undefined)` also flushes any held
partial line. It is not installed in `passthrough`, where Vitest's own reporters
write the user's console output through the same streams. See [Decision 79
— Capture Stray Output at Vitest's Logger
Streams](../decisions/79-capture-stray-output-at-vitest-logger-streams.md).

**`onRunEvent` is a stream tee, not a gating switch.** `AgentReporter.emit`
publishes onto the internal run-event `PubSub` and then calls the
user-supplied `onRunEvent` tap unconditionally, for every `consoleMode`.
Throwing user callbacks are caught and logged to stderr so a buggy tap
never breaks persistence or rendering.

**Version constant.** The plugin re-exports `CURRENT_PLUGIN_VERSION`
(sourced from `process.env.__PACKAGE_VERSION__` via the bundler's `define`
substitution) with no internal drift check against the SDK or reporter
version — the earlier lockstep drift check was removed when the family
moved to independent versioning.

## AgentReporter (internal Vitest-API class)

`packages/plugin/src/reporter.ts`. Constructed by `AgentPlugin`, never
exported as a public API. Its job is the persistence pipeline plus the
live event stream; all rendering is delegated to the configured
`VitestAgentReporterFactory`.

**The run-event channel.** The constructor creates an unbounded Effect
`PubSub<RunEvent>`, threaded onto `ReporterKit.runEvents`. Live-rendering
orchestration lives in the reporter package; this class only publishes
events onto the channel and hands the channel to the factory.

**Lifecycle hooks.** `onInit` resolves `dbPath` then calls
`initReporters()`, which resolves a run-start `ReporterKit` (neutral run
health) and invokes `opts.reporter(kit)` **at run start** so a
live-painting reporter can subscribe before the first event; the resolved
reporters are stashed for reuse by `onTestRunEnd`. `onInit` also
registers `vitest.onClose(() => closeReporters())`: once, at Vitest's
close (never at `onTestRunEnd`, which fires on every watch rerun), it
awaits every reporter's optional `close()` and only then calls
`PubSub.shutdown` on the run-event channel, because a shutdown drops
whatever a subscriber has not pulled yet; a failing `close` or shutdown
is written to stderr, never thrown. Right after `initReporters()`,
`onInit` also finds the stray-output capture on `vitest.logger`
(`strayOutputCaptureOf`) and, when any resolved reporter implements the
optional `printStrayLine`, routes whole stray lines to them, first taker
wins (`routeStrayOutput`). `closeReporters` clears that routing before it
awaits any `close()`, so a held partial line reaches the terminal and later
bytes pass straight through. `onTestRunStart` resets the capture's
recorder, so watch-mode output between runs is not counted against the
next run, and `onTestRunEnd` first calls `flush()`, so a child's
unterminated last write prints above the live frame in the run it belongs
to rather than at Vitest's close, then snapshots the recorder onto `RunFinished.strayOutput`
and, through `withStrayOutput`, onto every project report the render
program hands the reporters. The snapshot is never persisted. `onCoverage` stashes
coverage data. `onTestRunEnd` is the load-bearing hook for persistence and
end-of-run rendering.

**Every Vitest reporter hook is wired** to an emitted `RunEvent`, so the
internal event surface is complete. Two emit details are load-bearing:
`onTestCaseReady` emits a standalone `TestStarted` while `onTestCaseResult`
emits only `TestFinished`, so the transient running state gets its own
render frame; and `CoverageReady` plus one `ThresholdViolation` per
violated metric are emitted from `onTestRunEnd` after `CoverageAnalyzer`
finishes, because the raw `onCoverage` istanbul map cannot fill those
payloads on its own. On a partial run `CoverageReady` also carries
`scoped: true`, `scopedFiles`, and `totalFiles`; `ThresholdViolation` is
emitted for partial runs too, because Vitest applies its native check to
every coverage run (issue #807). When the project sets
`coverageTargets`, `CoverageReady` also carries `targets` (the project-wide
target numbers, from the sdk's `coverageTargetsOf`) and `filesBelowTarget`,
so every renderer derives the same coverage verdict from the event. A
missed target never emits a `ThresholdViolation`.

`isTimeoutError` (`utils/detect-timeout.ts` in the sdk) is a pure matcher
the reporter runs on each failed test's deciding-attempt error to set the
optional `timedOut` boolean on `TestFinished` and split the timeout tally
from the failure tally. It
matches a message saying "timed out in N ms" (test and hook timeouts) or
"hook timed out after N ms" (the around-hook setup and teardown wording,
present since Vitest 5.0 and anchored on `hook` so an ordinary user error
such as "Request timed out after 500ms" is not a timeout), or an error
name containing "timeout" (`TestTimeoutError`, `HookTimeoutError`, the
names Vitest 5.1 added) — Vitest reports a timed-out test as `failed` with a
timeout-flavored error, and the distinction is render-layer only.
`onTestModuleEnd` tallies a per-tag test count as `tagCounts` on
`ModuleFinished`. `onTestRunEnd` emits `TrendComputed` after trend
computation and `RunFinished` at the top of its handler (carrying
`collectedModules: testModules.length`, the full collected count including
passing modules) so a subscribed reporter sees end-of-run before the heavy
persistence work runs. A `wantsRunEvents()` gate (true when `onRunEvent` is
set, `consoleMode === "stream"`, or a custom reporter is in use) skips
event construction when nothing will consume the stream.

**`onTestRunEnd` flow (Full mode).** The handler splits into a **persist**
program (needs SQLite) and a **render** program (does not), so a
persistence failure can never swallow the run's output:

1. Resolve `dbPath` via `ensureDbPath()`. A rejection leaves `dbPath`
   undefined and records a `persistDisabled` reason rather than returning
   — the render program is DB-free, so the run still reports its results.
2. Build fallback reports up front, outside any Effect, wrapped in a
   `try` — `buildAgentReport` walks duck-typed Vitest getters bare, so a
   throwing getter degrades to a `formatFatalError` line on stderr and an
   early return rather than an unhandled rejection with no output at all.
3. `await ensureMigrated(dbPath, logLevel, logFile, process.env)` (the
   env so its records are neutralized under GitHub Actions) to serialize
   migration across every connection in the process that shares a
   `dbPath`. A rejection records `persistDisabled` and
   skips straight to the render program.
4. **Persist program** (`DataStore | DataReader | CoverageAnalyzer |
   HistoryTracker`, provided by `ReporterLive({ dbPath, env, … })`):
   persists settings, builds the `AgentReport` per project, classifies
   outcomes, runs each error through `processFailure`, upserts
   `failure_signatures`, and persists runs, modules, suites, test cases,
   errors, coverage, history, and source-map entries. The same per-test
   walk reads `testCase.annotations()` and `testCase.artifacts()` and
   calls `DataStore.writeAnnotations` / `writeArtifacts`. Retries and
   repeats are attributed through the 5.1 per-attempt API: the
   diagnostic's `retryCount` and `repeatCount` land in `test_cases`, and
   `retryCount` in `test_history.retry_count`; the error the report,
   `test_history.error_message`, the timeout tally, and the live
   `TestFinished` event carry is the one the sdk's `finalAttemptErrors`
   returns, not `result().errors[0]`: nothing for a `passed` or `skipped`
   test (a test that passed on a retry reports no error and no timeout),
   and for a `failed` test every error of the last attempt that recorded
   any (`attempts().findLast(...)`, since with repeats the final attempt
   can pass while an earlier repeat failed), falling back to
   `result().errors` unchanged when `attempts()` yields none. Every error
   row is still written and keeps its signature hash, and each distinct
   signature is upserted once per test per run, but only a test that
   finally failed counts an occurrence: a recovered test's signatures are
   upserted with `countOccurrence: false`, so `last_seen_at` advances and
   a signature first seen only on a recovered attempt gets a row with
   `occurrence_count` 0, while a retried failure no longer inflates the
   count. Coverage is
   analyzed once, before any write; every write then runs inside the
   engine's `withPersistTransaction`, so the whole run commits as one
   SQLite transaction or rolls back on failure, and the block never
   yields to the scheduler ([Decision
   84](../decisions/84-run-persistence-transaction.md), [Invariant: the
   run-persist transaction never yields](../invariants/persist-transaction-no-yield.md)).
   A partial run
   routes coverage through `CoverageAnalyzer.processScoped`. Coverage is
   saved only when the run's scope is repeatable, under its scope key: the
   per-file rows, the trend, the updated baseline (when `autoUpdate`,
   which the plugin always resolves to `true`), and
   the resolved `coverage.thresholds` and `coverageTargets` (independent
   of `autoUpdate`). A run a file filter or other narrower filter
   narrowed renders its coverage and writes none ([Decision
   93](../decisions/93-coverage-per-scope.md)).
5. **Render program** (`OutputPipelineLive` + `NodeServices.layer`, no
   SQLite — the same DB-free wiring the UI-only branch uses): resolves
   env/executor/detail, builds a second, health-aware `ReporterKit`,
   reuses the reporters resolved at run start, calls each reporter's
   `render(input, kit)`, concatenates the `RenderedOutput[]`, then routes
   each entry via `routeRenderedOutput`.

**Render survives persistence failure.** The render program always runs.
Its input is the persist program's `PersistResult` when persistence
succeeded, and otherwise a `PersistResult` synthesized from the fallback
reports with an empty classifications map and no `trendSummary`. After
rendering, a failed or disabled persist phase writes one line to stderr:
`vitest-agent: persistence failed — results above were rendered but NOT
recorded: <reason>`. The pre-split behavior — return early, render nothing
— was the worst possible outcome for an agent, which then had no run
result at all.

**Per-project run outcome.** Vitest's `reason` argument to `onTestRunEnd`
is the whole-process outcome; writing it verbatim marked every project
`failed` when one failed. `writeRun` derives a per-project reason from
that project's own report instead: `interrupted` passes through globally,
otherwise `failed` when `summary.failed > 0 || failedFiles.length > 0`,
`passed` otherwise. The health-aware kit's `hasFailures` keys off
`report.failedFiles.length > 0 || report.unhandledErrors.length > 0`, NOT
`summary.failed` — so a module that failed to *collect / load* (zero
failing test cases) still marks the run red.

**Error-text coercion at the persistence boundary.** Every value the
reporter pulls off a Vitest error before handing it to `DataStore` goes
through the SDK's `coerceErrorField`, because the property access itself
is the hazard: a live getter can throw before the value ever reaches a
coercion helper. The raw error is no longer spread into `processFailure`
(`{ ...e }` invokes every enumerable getter) — the reporter builds an
explicit object of already-coerced `message` / `name` / `stack` plus a
`stacks` array read through a local guard.

## CoverageAnalyzer

`packages/plugin/src/services/CoverageAnalyzer.ts` plus its live and test
layers. Effect service that processes istanbul `CoverageMap` data with
optional scoping. It lives here rather than in the SDK because only this
package's lifecycle class consumes istanbul `CoverageMap` data directly —
the CLI and MCP packages read pre-processed coverage from SQLite via
`DataReader`, and the reporter factories receive coverage as part of the
pure `AgentReport` structure. The implementation is a pure computation
against duck-typed `CoverageMap` interfaces — no I/O, no native deps — but
it is the only service that knows istanbul's specific shape, so it stays
co-located with the lifecycle code that feeds it. `CoverageOptions`
carries an optional `totalFiles`, meaningful only on `processScoped`,
threaded verbatim onto `CoverageReport.totalFiles` so the scoped-coverage
note can render "N of M test files" — the analyzer cannot derive it,
only the reporter has the project-wide spec count.

**Per-file checks.** `lowCoverage` and `belowTarget` are both per-file
lists, and both resolve a file's bar with the same precedence: when the
file matches a glob entry that carries an object `perFile`, those
`perFile` numbers are the bar; otherwise the glob's (or the top level's)
metric numbers are. `coverageTargets` follows the thresholds path here
(`resolveEffectivePerFileThresholds` first, then
`resolveEffectiveThresholds`, in
`packages/plugin/src/layers/CoverageAnalyzerLive.ts`).

**Glob aggregates (`globShortfalls`).** Vitest 5 enforces a threshold glob
twice: per file against an object `perFile`, and as an aggregate over
every file the glob matches. The per-file lists cannot show the second,
so with an object `perFile` every matched file can pass while the glob
still fails the run. `CoverageAnalyzerLive` therefore computes, for each
`coverage.thresholds` glob, the aggregate the way Vitest does — summed
`covered` over summed `total` per metric across the matched files (not a
mean of per-file percentages), floored to two decimals, with an empty
metric counting as 100 — and adds a `GlobShortfall` (`pattern`, aggregate
`summary`, the glob's own metric `thresholds`) to the optional
`CoverageReport.globShortfalls` when any set metric falls below its
number. Files are counted before the bare-zero and scoped skips, so a
bare-zero file always counts toward the aggregate whatever
`includeBareZero` says. Scoped (`processScoped`) runs are evaluated too,
because Vitest checks the glob on every coverage run (issue #807). Not
evaluated: a glob with `perFile: true`, which has no aggregate; negative (max-uncovered)
numbers; and a glob whose matched summaries lack `covered` / `total`
counts. The field is absent when nothing falls short. It rides
`CoverageReady.globShortfalls` into the render state and the agent view
(see [the ui module](ui.md)) but is **not** persisted to SQLite, so the
MCP coverage tools do not see it. The analysis covers threshold globs
only, not `coverageTargets` globs.

## DiscoverStrategy + discoverProjects

`packages/plugin/src/utils/discover-strategy.ts` and
`discover-projects.ts`. The single extension point for project detection
and tag classification. See [Discovery API](../interfaces/discover-api.md)
for the consumer-facing contract and
[Unified DiscoverStrategy + DiscoverBuilder](../decisions/39-unified-discoverstrategy-discoverbuilder.md).

**Bucketing.** A test file is discoverable only at `<workspace>/src/**` or
`<workspace>/__test__/**`, anchored at the package root. A `__test__/`
directory nested anywhere else — `lib/scripts/__test__/`, for example — is
never included; the include globs are absolute and package-anchored, not
the unanchored `**/__test__/**` that shipped in 2.1.0 and caused issue 227
(Vitest globs a pattern literally with no nested-`package.json`
concept, so for the root workspace the pattern globbed the entire
repository and collected foreign test suites against the wrong toolchain).
The rule lives in one place, `classifyTestPath` in `@vitest-agent/sdk`'s
`utils/test-location.ts`, and the discovery globs are generated from the
same constants that back it. The helper-subdirectory excludes (`utils`,
`fixtures`, `snapshots`) apply only directly under `__test__/`, never at
any depth — the earlier any-depth form dropped a legitimate suite at
`__test__/unit/utils/foo.test.ts` from discovery with no warning (issue
251; a real consumer lost 5 suites / 60 cases).

**Signature-invalidated process cache.** `discoverProjects` results are
keyed by workspace root in a module-local `Map`, fired only when neither
`strategy` nor `additionalEntries` was supplied. Each entry stores
`{ result, signature }`: the signature is a cheap fingerprint of exactly
`src/` and `__test__/` per package (`directorySignature`: relative-path +
`mtimeMs` pairs from `@effected/walker`'s `descendEntriesSync`, no file
contents), pruning `node_modules`, `.git`, and `dist` *before* descending —
the walk follows symlinked directories under the walker's cycle guard, and
a pnpm `node_modules` tree is symlinks into the content-addressed store,
so an unpruned walk would traverse the whole store. A mismatch triggers a rescan rather than returning
stale include-globs (issue #100 — the long-lived MCP server otherwise
silently dropped tests after a test-file move). Every real scan records
an ISO timestamp under a `Symbol.for()` process-global slot, readable via
`getLastDiscoveryScanTimestamp()`, which `@vitest-agent/mcp` reads back
without a circular import.

**Declined test-shaped packages warn once.** A null `buildProject` return
is silent by contract, but when a *declined* package still looks
test-shaped (`isTestShapedPackage` — a `__test__/` directory exists
regardless of contents, or `src/` holds a matching file), the plugin
writes one stderr line naming the package and pointing at
`vitest-agent agent check-test-path <path>` (issue #229). The dedup is
reservation-based: the path is added to the warned-set *before* the async
probe, not after the warning is written, because two overlapping
`discoverProjects()` calls could otherwise both clear the guard while the
first was still awaiting the probe.

## Tag injection transform

`packages/plugin/src/utils/inject-tags.ts` plus the `transform` hook in
`AgentPlugin()`. For every test file id, the plugin calls
`strategy.classify({ module })`, and — when the tag list is non-empty —
prepends one guarded two-line prelude via magic-string (source maps
preserved): a namespace import of `vitest` plus a try/catch that calls
`TestRunner?.getCurrentSuite?.()`, resolves the file task, and unions the
classified tags into `task.tags`. Vitest's runner unions parent tags into
every suite and test it registers at collection time, so every
declaration form inherits the file-level tags — native `it`/`test`,
wrapper testers with a `(name, self, timeout)` signature such as
`@effect/vitest`'s `it.effect`, `test.extend` aliases, numeric-timeout
calls, and dynamically registered tests. There is no parsing at all: the
previous implementation parsed each file with acorn plus acorn-typescript
and rewrote every `test()`/`it()` call's options argument, which corrupted
wrapper testers (the injected options object became the test body, vitest
threw "Cannot use two functions as arguments" and collected zero tests —
issue #133) and could never reach dynamic or numeric-timeout declarations.
Every failure mode degrades to untagged tests, never a crash.

**`fsModuleCache` cache-key registration.** Vitest 5's `fsModuleCache`
persists transformed modules across reruns keyed on file content and
environment config alone — invisible to the filesystem scan this
transform's prelude is derived from. `configureVitest` therefore calls
`ctx.defineCacheKeyGenerator(makeTagCacheKeyGenerator(classifyForCache))`,
which runs the same per-id classification and returns
`vitest-agent:tags:<sorted,comma,joined>`. It registers once per project
config, not once per Vitest instance: Vitest keeps one generator set per
project `ResolvedConfig` (`defineCacheKeyGenerator` registers against
`ctx.project.config`), so a generator registered only on the first
project's call left every later project with no tag material in its cache
key (issue 736). A module-level `WeakSet` keyed on the project config
(`cacheKeyGeneratorByProjectConfig`, falling back to the Vitest instance
for a context with no project config) skips a repeated `configureVitest`
call for the same project, so no project gets a second copy.

## Vite source-map warning filter

Under v8 coverage, Vite core's `loadAndTransform` emits a benign `[vite]
(ssr) Failed to load source map ...` / ENOENT `.js.map` warning for
dependencies shipping a `.js` referencing an unpublished `.js.map`
sibling. This rides Vite's `environment.logger.warn`, not per-test console
output, so it never reaches the console-leak path. The plugin adds a Vite
`configResolved(resolvedConfig)` hook that wraps `resolvedConfig.logger.warn`
in place: messages matching `isBenignViteSourceMapWarning` are dropped,
everything else forwards untouched. Every per-environment logger delegates
to the single root `logger.warn` reference, so mutating that one function
intercepts all environments. The wrap lives in `configResolved` rather
than a `config`-hook `customLogger` because Vite can construct or replace
the logger between `config` and `configResolved`.

## AgentPlugin.discover()

`packages/plugin/src/plugin.ts`, a static method on the `AgentPlugin`
namespace. See [Discovery API](../interfaces/discover-api.md) for the
consumer-facing contract. Vitest pre-parses project configs before it
evaluates Vite plugin hooks, so a plugin using `configureVitest` to inject
projects arrives too late; users call `AgentPlugin.discover()` in an async
config export instead so discovery runs during config evaluation.

**Coverage on the namespace.** The namespace ships no coverage presets.
Targets go to `AgentPlugin({ coverageTargets })` as a plain object of
numbers, and any opt-in native `coverage.thresholds` are literal numbers in
the Vitest config ([Decision 91](../decisions/91-coverage-target-verdict.md)).
`AgentPlugin.COVERAGE_AUTOUPDATE` is a frozen record of three tolerance
functions (`standard` floors, `strict` ceils, `lenient` floors and subtracts
2 clamped to 0) for Vitest's native `coverage.thresholds.autoUpdate`. The
plugin does not configure or override `autoUpdate` itself. It is kept for
a project that opts in to that native ratchet; the default setup rewrites
no config file, because the plugin's own ratchet is the baseline in the
database ([Decision 94](../decisions/94-coverage-ratchet-and-check.md)).

## AgentPlugin.runScript and its advisory lock

`AgentPlugin.runScript(command)` is the `globalSetup` helper that runs a
command and stays silent unless it fails. Two `vitest` invocations in one
checkout each run the `globalSetup` build and race over the same `dist/`
output — the same class of shared-resource collision as the MCP server's
per-invocation coverage directory, but unfixable the same way because the
build's whole point is a shared output directory. Serialization is the
only option.

The lock protocol is `@effected/commands`' `RunOnce`: `runScript` calls
`RunOnce.commandSync(options, nodeRunOnceHost, run)`, which owns the
exclusive create, the nonce-observed done marker, the pid-and-host probed
stale takeover, owner-only release, output capture to temporary files
(the trailing 1 MiB of each stream kept for the failure), and the wait
timeout after which a waiter runs its command unserialized rather than
hanging. `packages/plugin/src/utils/run-script-lock.ts` only derives the
settings: `runScriptLockKey` (a truncated SHA-256 of the directory the
command runs in plus the command, so two callers share a lock only when
they would run the same command in the same place; a string command and
an argv command never share a key), `resolveRunScriptLockDir`
(`$XDG_DATA_HOME/vitest-agent/runscript-locks`, the `~/.local/share`
fallback otherwise), and the `VITEST_AGENT_RUNSCRIPT_*` timing overrides,
parsed strictly by `parseLockTimingOverride` (a whole-string run of
digits, bounds-checked) so a typo falls back to the `RunOnce` default. A
done marker is trusted only from an owner this caller watched hold the
lock, unless `VITEST_AGENT_RUNSCRIPT_BUILT_RECENTLY_MS` opts into trusting
a marker that young. A string command runs through `shellCommand`:
`/bin/sh -c <command>`, or on Windows `cmd.exe /d /s /c "<command>"` with
`windowsVerbatimArguments`, which is what Node's `shell` option spawns; an
argv array runs the executable directly.

## Test annotations and test artifacts

`packages/plugin/src/reporter.ts` ingests Vitest 5's `context.annotate`
notes and `recordArtifact` payloads — *test* annotations and *test*
artifacts, distinct from TDD artifacts. Persisted at `onTestRunEnd`
rather than from the streaming hooks: the walk reads
`testCase.annotations()` and `testCase.artifacts()` in the same loop that
feeds `writeErrors`, so a `--merge-reports` run — which replays no
streaming events — still persists everything. `internal:`-prefixed
artifact types are Vitest's own bookkeeping and are skipped everywhere.
Artifact objects are user data, so every field read goes through a guarded
accessor with the same discipline `coerceErrorField` applies to error
objects. A `Uint8Array` attachment body is base64-encoded and stamped
`bodyEncoding: "base64"`; `byteSize` is always the decoded payload size.
The 64 KiB inline-body cap lives in the SDK's `DataStoreLive`, not here.

## Report files

`AgentPlugin({ report })` controls the `.vitest/<scope>/` report files
written through Vitest 5's `vitest.createReport(scope)`. See
[Report Files](../interfaces/report-files.md) for the wire contract.
Option resolution defaults report files on for the `agent` and `ci`
executors and off for `human`; `report: false` disables them; `report:
{ scope }` renames the directory (default scope `vitest-agent`). The
writer (`packages/plugin/src/utils/report-writer.ts`) creates the
directory lazily and synchronously at first write, never calls `clean()`
(it would wipe a prior shard's output and is a no-op under
`--merge-reports` anyway), rejects `/`, `\`, `.`, and `..` in filenames
because Vitest's `Report.writeFile` performs no containment check itself,
treats a rejected write as supplemental (caught, reported on stderr, never
fails the run), and flushes before `onTestRunEnd` resolves — including on
the UI-only short-circuit path.

## ReporterLive composition layer

`packages/plugin/src/layers/ReporterLive.ts`.
`ReporterLive(options: PlatformOptions) = CoverageAnalyzerLive.pipe(Layer.provideMerge(PlatformLive(options)))`
— the engine's one platform composite plus the plugin-only
`CoverageAnalyzer`. See [`@vitest-agent/engine`](./engine.md)
*`PlatformLive`*.

## Reporter actor resolution and per-run context capture

The reporter reads `process.env.VITEST_AGENT_AGENT_ID`,
`_PARENT_AGENT_ID`, `_CONVERSATION_ID`, `_MAIN_AGENT_ID`, and
`_SESSION_ID` at `onTestRunEnd` time and stamps every `test_runs` row with
`actor_type='agent'` plus the canonical UUIDs when set, falling back to
`actor_type='system'` and NULL ids for a plain terminal or CI invocation
with no Claude window attached. Once per run, before the persist
transaction (the capture spawns git), the reporter provides engine's
`RunContextLive(process.env)` and calls
`RunContextService.captureRunContext(process.cwd())`; its result fills
`git_branch`, `git_commit_sha`, `git_dirty`, `git_upstream` and
`git_worktree_dir` on every `test_runs` row the run writes. Under GitHub
Actions the CI run's SHA and ref name win for the commit and branch,
because a CI checkout is a detached HEAD; elsewhere a detached HEAD
surfaces as the literal `'HEAD'` for the branch with the SHA as the
reliable identifier, and any git failure records `NULL`. The worktree
root is what lets `test_history` answer for one checkout, since every
worktree of a repository shares one `data.db` (issue #769). The `host_*`
columns come from the host probe, not from this capture.

## Coverage threshold extraction

The plugin extracts thresholds from Vitest's already-resolved coverage
config rather than re-parsing the user's input, because Vitest applies
its own pattern expansion and inheritance rules and the plugin must see
the same resolved values Vitest will enforce. `coverageThresholds` is no
longer a plugin option in any form — users set Vitest's native
`test.coverage.thresholds` directly; `coverageTargets` remains a plugin
option (see [AgentPluginOptions](../interfaces/agent-plugin-options.md)).
Thresholds and targets persist distinctly from the baseline: at the end of
the persist program, `onTestRunEnd` writes the resolved
`coverage.thresholds` via `DataStore.writeThresholds` and
`coverageTargets` via `DataStore.writeTargets`, each only when configured
and only on a run whose scope is repeatable, the same gate as the other
coverage writes. The rows land in `coverage_baselines` under `kind =
'threshold'` / `'target'` and the whole scope `all`, since they restate
config that is the same in every scope, never colliding with the
`'baseline'` rows the ratchet writes per scope.

## Run scope and coverage per scope

Vitest enforces `coverage.thresholds` against the whole-project
denominator regardless of how many test files ran. Its coverage
provider's `allTestsRun` flag gates only `autoUpdate`, not
`checkThresholds`, which runs unconditionally after every reporter's
`onTestRunEnd`. The reporter leaves that check alone (issue #807,
[Decision 93](../decisions/93-coverage-per-scope.md)): coverage is an
opt-in run, so a filtered coverage run is something the caller asked for,
and a project that sets native thresholds fails it when the slice falls
below them.

**Scope:** `onTestRunEnd` resolves the run's scope with the pure
`resolveRunScope(signals)` in `src/utils/run-scope.ts` (issue #802,
[Decision 92](../decisions/92-run-scope-model.md)). The scope is the sdk's
`RunScope`: the project filter and the tag expression as one `key`, plus
the narrower filters that applied and a `repeatable` flag. The signals are
Vitest's `filenamePattern`, the reporter's own `projectFilter`, the stashed
Vitest instance's `config.cliOptions` (as `CliScopeFilters`: `project`,
`tagsFilter`, `changed`, `related`, `shard`, `dir`, `lastFailed`,
`sinceLastRun`), whether this is the first run, a three-way
`testNamePattern` snapshot, and the watch rerun trigger. The project
filter and tag expression form the key. Each other signal adds a filter:
`files` (a `filenamePattern` or `--dir`), `testName`, `changed`,
`related`, `shard`, `lastFailed` and `sinceLastRun` (first run only), and
`watch`. Nothing counts specifications.

Vitest narrows only a session's initial run by `--last-failed` and
`--since-last-run` while `cliOptions` keeps them set, so `AgentReporter`
counts `onTestRunStart` calls and passes `isFirstRun`. `--since-last-run`
needs its own key because Vitest sets the resolved `changed` option for it
but never `cliOptions.changed`. For watch mode, `onWatcherRerun` stores its
trigger and `rerunsEveryFile` as a pending rerun, and `onTestRunStart`
moves them onto the run it started. `rerunsEveryFile` says whether the
rerun's file list holds every file in `vitest.state.getFilepaths()`; it is
`undefined` when the known files cannot be read. The `watch` filter is
added when the rerun leaves out a known file (`rerunsEveryFile === false`),
whatever the trigger, or when the trigger is defined and is not `rerun all
tests`, `change pattern`, `change filename pattern` or `reset filename
pattern`. A rerun with no trigger is not always the `r` key: Vitest's UI
and API (`rpc.rerun(files)`) rerun a hand-picked file list with no
trigger, which the file-list comparison catches. When the known files are
`undefined`, the trigger alone decides. This compares two stated file
lists; it still counts no specifications against a glob.

`config.cliOptions` is the raw options object
`startVitest(mode, filters, options)` captures, so it carries real CLI
flags and the programmatic filters MCP `run_tests` passes but not
settings baked into `vitest.config.ts`. That is deliberate: a permanent
config-file `tagsFilter` is the project's own suite, not a filter on it.
`testNamePattern` is not part of `CliScopeFilters`: it arrives as
`{ cli, initial, current }` and `hasTestNameFilter` decides it. `cli` is
`config.cliOptions.testNamePattern` (the raw pre-resolution string;
`undefined` when the pattern comes only from `vitest.config.ts`),
`initial` is the `configOverride.testNamePattern` value
`AgentReporter.onInit` snapshots at startup (Vitest's `_setServer` copies
the resolved pattern, config file merged with `-t`, into `configOverride`
before reporters are created), and `current` is
`configOverride.testNamePattern` at `onTestRunEnd`. When `current` differs
from `initial` (compared by RegExp source, not identity), there is a
filter iff `current` is truthy: a watch-mode `t` filter applied through
`Vitest.changeNamePattern` is a filter, a cleared one is not. Otherwise
there is a filter iff `cli` is truthy: `-t foo` is one, while `-t ""`, no
flag, or a config-file-only pattern is not. Neither source alone
suffices: bare `cliOptions` would count `-t ""` and never see a watch-mode
change, and bare `configOverride` would mark every run for a project whose
config file sets a pattern.

The reporter sets the scope on every project's `AgentReport.scope`, passes
it to `DataStore.writeRun` (the `test_runs.scope_*` columns), and
publishes it on the Vitest instance under
`Symbol.for("vitest-agent:run-scope")` through `publishRunScope` in
`src/utils/run-diagnostics.ts`, so MCP `run_tests` returns the scope the
run was recorded under. A run is partial when `!isWholeRun(scope)`. On a
partial run only, `globTestSpecifications()` supplies the total for the
"N of M" in the scoped-coverage note; a failed glob drops the total.

**Routing:** a partial run derives tested source files by
the `*.test.ts → *.ts` convention, routes coverage through
`CoverageAnalyzer.processScoped` so only the files it exercised are listed
as gaps, and writes `test_runs.scoped` from `isPartial` beside the scope
columns. **Saving:** coverage is saved only when `runScope.repeatable` is
true, under `runScope.key`: `writeCoverage`, `writeTrends` and
`writeBaselines` each take the key, and `getTrends` / `getBaselines` read
the same scope's series. A tag or project slice therefore has its own
trend and ratchet.

**The baseline is the scope's high-water mark.** `computeUpdatedBaselines`
(module-private in `reporter.ts`) keeps, per metric, the higher of the
recorded baseline and the run's total. It is not capped at
`coverageTargets` (issue 808, [Decision
94](../decisions/94-coverage-ratchet-and-check.md)): a drop from 95% to
75% is a regression even when the target is 70%, and the targets are
judged apart from the baseline. The reporter only advances the baseline.
Judging a run against it is `coverageRegression` in the sdk, called by
`vitest-agent coverage check` and the MCP `test_coverage` tool, and only
`vitest-agent coverage rebaseline` lowers it. A run narrowed by a file filter, a test-name pattern,
`changed`, `related`, `shard`, `lastFailed`, `sinceLastRun` or a watch
rerun of some files analyses and renders coverage and writes none of it.

## ConfigValidation

`packages/plugin/src/services/ConfigValidation.ts`, with live and test
layers. Effect service `vitest-agent/ConfigValidation` exposing one
method, `validate(input): Effect<ValidationResult, never, never>`.
`ConfigValidationLive` resolves an operating mode from
`vitestConfig.coverage?.enabled`: `false` is UI-only mode (provider rules
skip — there is no coverage pipeline to need a provider); anything else is
Full mode (every rule runs). The mode is also threaded onto
`ResolvedReporterConfig.coverageMode` from the same source so the
reporter's persistence short-circuit and the validation rule registry
agree on which mode is active. The rule registry covers
`TARGET_BELOW_THRESHOLD` (error, only when a project sets both a target and
a native threshold for a metric and the target is lower; a target with no
threshold is the recommended setup and raises nothing),
`THRESHOLD_WITHOUT_TARGET` (silent — the internal zero target),
`INVALID_TARGET_VALUE` (error, top-level and nested glob entries),
`UNSUPPORTED_PROVIDER` (error, Full mode only), `MISSING_PROVIDER_PACKAGE`
(error via `@effected/commands/node-sync`'s `ModuleResolution.resolve`, which
answers `Option.none()` on a miss, Full mode only, with an install
command in `remediation`), and `PERFILE_ON_TARGETS` (warn). Warnings and
info entries print to stderr through the `[vitest-agent:plugin]` prefix
and do not fail the build; errors throw via `formatFatalError`.
`ConfigValidationTest.layer(override?)` injects a pre-built
`ValidationResult` for unit tests.

The stderr line is the human copy only (issue #544). `configureVitest` also
maps every warning and info entry through the pure
`suggestedActionsFromValidation` (`utils/config-suggested-actions.ts`) onto
`SuggestedActionRecord`s — a warning becomes a `warn` action titled
`Coverage config: <CODE>` whose detail is the message plus any remediation,
an info entry an `info` action, errors are never mapped because they throw
first — and hands the list to `AgentReporter` as its `suggestedActions`
constructor option. Both render paths (Full and UI-only) spread it onto
`ReporterRenderInput.suggestedActions`, so the default reporter's agent,
human and Ink output ends with the `Actions:` trailer naming the mismatch.
The same list is published on the Vitest instance under
`Symbol.for("vitest-agent:config-suggested-actions")`; the MCP `run_tests`
tool, which runs Vitest in-process and shapes its own payload, reads that
slot off its nested instance and returns it as the optional
`suggestedActions` key of its `ok` result (the discovery last-scan slot is
the precedent for this cross-package handshake).

## Run diagnostics and the stderr failure summary

Issue #544 items 4 and 6. `onTestRunEnd` assembles a `RunDiagnostics` (sdk
schema: `performanceHints`, optional `postRun` timing, optional
`persistence` status), puts it on `ReporterRenderInput.runDiagnostics`, and
publishes the same value on the Vitest instance under
`Symbol.for("vitest-agent:run-diagnostics")` (`utils/run-diagnostics.ts`;
any defined value is published, so a clean run still carries `postRun` and
overwrites the previous run's; only `undefined` clears the slot). The MCP `run_tests` tool reads that slot, the same handshake as
the config suggested actions above.

The first project's reporter also publishes the run's `CoverageVerdict`
(the sdk's `coverageVerdict` over the analyzed coverage report) under
`Symbol.for("vitest-agent:coverage-verdict")` through
`publishCoverageVerdict` (`utils/run-diagnostics.ts`). Coverage is
run-level, so one reporter speaks for the run. Every run overwrites the
slot, a run without coverage included, so a watch-mode rerun never reports
a stale verdict. `run_tests` reads it into `verdicts.coverage`.

The reporter also publishes the run's `RunScope` under
`Symbol.for("vitest-agent:run-scope")` through `publishRunScope`
(`utils/run-diagnostics.ts`), overwritten on every run. `run_tests` reads
it into `scope.key` and `scope.repeatable` (issue #802).

- **Performance hints.** Vitest prints its environment, import, transform,
  and isolate hints from `BaseReporter`, which the plugin strips when it owns
  stdout, so the plugin runs a port of those helpers
  (`utils/vitest-diagnostics.ts`, `utils/collect-performance-hints.ts`; see
  [Convention: ported Vitest diagnostics](../conventions/ported-vitest-diagnostics.md)).
  Hints are computed in every console mode so `run.json` and `run_tests` carry
  them, and suppressed in watch mode, for blob merges, and under the
  experimental diagnostics flag. They reach the console, as suggested
  actions, only in `agent` mode (the Actions list) and in `stream` mode (the
  Actions block printed after the live view closes at Vitest's close); in
  `ci-annotations` they reach only `run.json` and `run_tests`, because the
  default reporter renders actions to the console in those two modes only and
  the GitHub log and summary carry none. In `passthrough` Vitest prints its own.
- **One publisher per run.** In multi-project mode only the primary
  (coverage-owning) reporter instance computes and publishes diagnostics;
  they are run-level, not per-project.
- **Post-run timing** (`persistMs`, `coverageScanMs`, `totalMs`, optional
  `renderMs` and `vitestDurationMs`) is always in the report. The console
  shows it only when `isPostRunSlow` (sdk): `totalMs` at or above 5 s, or at
  or above 1 s and 10% of Vitest's own duration.
- **Tag suggestions** (issue #803). After the persist transaction, when
  the Vitest config's `test.tags` defines `slow` or `flaky`, the persist
  program reads `DataReader.getTestSeriesStats` for each of the run's
  projects and puts the sdk's `tagSuggestionNotices(suggestTags(series),
  definedTags)` on `PersistResult.tagSuggestions`. `onTestRunEnd` merges
  that onto `runDiagnostics.tagSuggestions`, so the console's suggested
  actions and MCP `run_tests` both carry it, one `info` action per notice
  after the hints. A project that defines neither tag gets no notice. A
  read failure drops the notice and nothing else. Nothing edits a test
  file.
- **Suggested actions.** The pure sdk
  `suggestedActionsFromRunDiagnostics` maps a persistence failure to a `warn`
  action (a migration failure suggests `vitest-agent db reset`), slow post-run
  work to a `warn`, and each hint to an `info`, in that order. The reporter
  appends them after the ConfigValidation actions.
- **Stderr failure summary.** When a run fails or is interrupted in the
  `agent`, `stream`, or `ci-annotations` console modes (not `passthrough`,
  not `silent`), the plugin writes a plain-text, ANSI-free summary to stderr
  (`utils/failure-summary.ts`, stripping with cli-kit's `Fmt.stripAnsi`): a count header such as `vitest-agent: 3 failed
  tests in 2 files, 1 unhandled error`, then `FAIL <file> > <test>` with the
  first error line, module-level errors, and `ERROR` lines for unhandled
  errors, capped at 15 lines with a `... N more` line. It is the plugin's last
  stderr write of the run (Vitest's coverage reporting can still write after it), so `vitest doctor`, which keeps the last 15 stderr lines
  of each trial run, now shows the real cause. A `silent` config still gives
  doctor "no error output". In `stream` mode the live view is still mounted
  at `onTestRunEnd`, so each summary line goes through the reporters'
  `printStrayLine` seam (stream `stderr`) to print above the frame, falling
  back to `process.stderr` for a line no printer takes; a raw write would
  strand frames. In `agent` mode the summary repeats the stdout failure list
  on stderr, a deliberate trade so stdout-discarding callers like `vitest
  doctor` still see the cause; a shell that merges both streams sees both.

## Coverage directory isolation (plain-CLI agent runs)

`configureVitest` decides, once per Vitest run, whether to relocate
`vitest.config.coverage.reportsDirectory`. Two concurrent plain-CLI
`vitest run` invocations in one checkout share that directory, and the v8
provider's `clean: true` default `rm -rf`s it at run start, so one run can
delete the other's `.tmp` files mid-flight. The pure
`resolveCoverageDirIsolation({ executor, coverageEnabled, env, configured })`
returns `keep` when coverage is off or the executor is `human` or `ci` (or
`VITEST_AGENT_COVERAGE_DIR_ISOLATION` is off), `explicit` with a dir when
`VITEST_AGENT_COVERAGE_DIR` is set (used verbatim, no cleanup), otherwise
`isolate` (a fresh `mkdtemp`, removed via `vitest.onClose(...)`). Removal
rides `onClose`, not `onTestRunEnd`, because in a non-watch run
`Vitest.report("onTestRunEnd", …)` fires and returns *before*
`Vitest.reportCoverage()` writes lcov/html into `reportsDirectory` —
removing the directory from the reporter's `onTestRunEnd` would race that
write and recreate the ENOENT it exists to prevent. What is unaffected:
`file_coverage` persistence reads the istanbul `CoverageMap` handed to
`onCoverage`, never files under `reportsDirectory`.

## UI-only mode short-circuit in `onTestRunEnd`

`RunFinished` is still emitted at the top of the handler; `filteredModules`
is still computed. When `opts.coverageMode === "ui-only"`, the reporter
builds `AgentReport[]` from `testModules` via the pure `buildAgentReport`
helper (no DB read, no classifier), runs a tiny Effect program against
`OutputPipelineLive` + `NodeServices.layer` to resolve env/executor/
detail, builds the run-end kit, calls `render(input, kit)`, and
routes the output — then returns, with no `ensureMigrated`, no
`DataStore.write*`, no `CoverageAnalyzer.process`, no `HistoryTracker`.
The streaming hooks and the `RunFinished` event fire identically in both
modes.

## Choices absorbed here

### Reporter-Native Project Grouping

Monorepo users need per-project output. The Reporter API provides project
info natively via `TestProject`, so grouping happens in the reporter via
`testModule.project.name` — no Vite plugin and no `:ai` mirror projects.
The `project` column stores `testModule.project.name` verbatim, one row
per workspace package. Zero configuration; works identically in
monorepos and single repos with one reporter instance.

### Four-Environment Detection

`EnvironmentDetector` distinguishes `agent-shell`, `terminal`,
`ci-github`, and `ci-generic`; `ExecutorResolver` then maps these to three
executor roles (`human`, `agent`, `ci`) for output behavior. The CI split
enables GFM-specific behavior under GitHub Actions without conflating all
CI environments; the two-stage pipeline (fact-finding → behavior
decisions) keeps detection separate from policy.

### History Always-On

`DataStore.writeHistory` runs unconditionally for each test case in
`onTestRunEnd`. History rows are small; the write cost is negligible
relative to test execution, and an opt-in toggle would add API surface
without meaningful benefit — agents always have classification data with
no configuration required.

### Vitest-Native Threshold Format

`coverageThresholds` (before it moved onto Vitest's own field) accepted
the full Vitest thresholds shape — per-metric thresholds, per-glob
patterns, negative numbers for relative thresholds, the `100` shorthand,
and `perFile` mode — parsed by `resolveThresholds()` into a typed
`ResolvedThresholds` structure. Aligning with Vitest's format meant users
who already configure Vitest thresholds got the same shape for free.

### Three-Level Coverage Model

Users need both hard enforcement (fail the build) and aspirational goals
(track progress toward 100%). Three levels: thresholds (enforced
minimums), targets (aspirational goals), and baselines (auto-ratcheting
high-water marks in `coverage_baselines`). A single threshold serves one
purpose; the three-level model lets one project carry "must not regress"
and "still climbing" simultaneously. Since 7.0 the "must not regress" half
is the baseline, uncapped and checked by `vitest-agent coverage check`,
and the native threshold is an opt-in hard gate ([Decision
91](../decisions/91-coverage-target-verdict.md), [Decision
94](../decisions/94-coverage-ratchet-and-check.md)).

### One Aggregating Reporter per Run

Vitest calls `configureVitest` per project, but the plugin pushes one
`AgentReporter` per Vitest run and skips the push on later calls. The
terminal and markdown formatters render every project in one block
(a Projects header, per-project rows, one Total), so a single reporter
that sees all projects produces that output without instances having to
coordinate. `AgentReporter` still accepts a `projectFilter` option, and
`onTestRunEnd` and `resolveRunScope` still honour it (it joins the
scope's project filter), but the plugin never sets it.

### Native Coverage Table Suppression

Whenever the resolved `consoleMode` owns stdout, the plugin sets
`coverage.reporter = []` to suppress Vitest's built-in text coverage
table, which would otherwise duplicate the reporter's own compact
coverage output and waste context-window tokens for LLM agents. Setting
`coverage.reporter` to an empty array is the cleanest suppression
mechanism without affecting coverage data collection; in `passthrough`
mode suppression is skipped so Vitest's reporters render normally.

### Discovery Cache Signature Invalidation + Cross-Package Last-Scan Handshake

`discoverProjects()` originally cached its result in a module-level `Map`
keyed by workspace root with no invalidation, for the life of the Node
process — fine for a one-shot `pnpm vitest run`, but the long-lived MCP
server re-loads discovery on every `run_tests` call, so a stale cache
silently dropped ~1290 tests after a test-file move (issue #100). The
directory-signature fix and the `Symbol.for("vitest-agent:discovery:last-scan-at")`
cross-package handshake are described above under *DiscoverStrategy +
discoverProjects*. An extension of the signature to fingerprint nested
`__test__` directories at any depth (made to reach a path reported in
issue #184) was later reversed — #184 was an invalid report, and honoring
it caused issue #227.

### Filter Benign Vite Source-Map Warnings via a `configResolved` Logger Wrap

Described above under *Vite source-map warning filter*. Verified against
vite@8.1.0 that every per-environment logger delegates to the single root
`logger.warn` reference, so wrapping that one function intercepts every
environment; the backing `ResolvedConfigLike` / `ViteLoggerLike` types
stay `@internal` and the `configResolved` field uses an inline structural
type, keeping them off api-extractor's public surface.

### Discovery Walks on @effected/walker

The four discovery walks — `findTestFiles`, `isTestShapedPackage`,
`detectSetupFile`, and the cache-signature walk — run on
`@effected/walker`'s `descendSync` / `descendEntriesSync` over a
`WalkerSyncOps` the caller supplies, defaulting to `nodeWalkerSyncOps` at
every production call site. They share one rule set with the engine's
`ProjectDiscoveryLive`: `NON_DISCOVERABLE_DIRS` pruned before descending,
symlinked directories followed under the walker's ancestor-chain cycle
guard, and an unreadable directory skipped, so the plugin and the engine
discover the same tree. A lone stat outside a walk goes through
`statOrNull` (`packages/plugin/src/utils/walker-fs.ts`). Tests hand the
walks `memfsWalkerOps(handle)`, an `@effected/memfs` handle's sync port;
see [Decision 88](../decisions/88-kit-walker-discovery.md).

`build-module-info.ts`'s nearest-`package.json` lookup (the `ModuleInfo`
package name and path for a Vitest module) also runs on the kit:
`Walker.findUpwardSyncWith` over `Walker.ascendSync(dirname(file))` (the
file's directory and every ancestor to the root, nearest first), with a module-level per-directory cache so one tree is read once
per directory over the whole run. Its seam, `BuildModuleInfoFs`, is
`Pick<WalkerSyncFileSystem, "readFile">`, defaulting to
`nodeWalkerFileSystem`; an absent, unreadable or malformed manifest counts
as not found and the walk keeps climbing.

### Pattern: Range Compression

Used in coverage output (both console and JSON) for a compact
representation of uncovered lines suited to LLM consumption:
`CoverageAnalyzerLive` passes each file's uncovered lines through
`@effected/cli-kit`'s `Fmt.ranges`, which sorts and deduplicates them and
turns `[1,2,3,5,10,11,12]` into `"1-3,5,10-12"`.

### Pattern: Project-Keyed Accumulation

Used in `AgentReporter.onTestRunEnd`'s result collection: group test
results by `TestProject.name` during the run in a
`Map<string, VitestTestModule[]>`, then emit per-project outputs.

## Related limitations

See [Coverage Shared Across Projects](../limitations/coverage-shared-across-projects.md),
[Convention-Based Source Mapping](../limitations/convention-based-source-mapping.md),
[Vitest 5 Floor](../limitations/vitest-5-floor.md), and [Stray-output
capture gaps](../limitations/stray-output-capture-gaps.md).

[^layering-test]: `../../packages/plugin/__test__/workspace-layering.test.ts`
[^undeclared-imports-test]: `../../packages/plugin/__test__/undeclared-imports.test.ts`
[^kit-closure-pins-test]: `../../packages/plugin/__test__/kit-closure-pins.test.ts`
[^one-reporter]: `../../packages/plugin/src/plugin.ts:639-653`
[^plugin-ts]: `../../packages/plugin/src/plugin.ts:138` (`resolveConsoleMode`), `../../packages/plugin/src/plugin.ts:181` (`readConsoleOverride`), `../../packages/plugin/src/plugin.ts:345` (`AgentPlugin`, diagnostics)
