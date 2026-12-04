# @vitest-agent/plugin

The Vitest plugin (`AgentPlugin()`) and the `AgentReporter` Vitest-API
class. Owns the Vitest lifecycle hooks, persistence, classification,
baseline/trend computation, and delegates rendering entirely to a
`VitestAgentReporterFactory` — it injects `DefaultVitestAgentReporter` from
`@vitest-agent/reporter` when the user does not pass a custom `reporter`
option, and never touches rendering itself. The reporter owns mode branching and the Ink live-mount lifecycle.

**The carrier (rank 5, issue #412).** This is the one package a consumer installs. It declares `@vitest-agent/cli`, `@vitest-agent/mcp`, `@vitest-agent/reporter`, `@vitest-agent/engine`, and `@vitest-agent/sdk` as regular `workspace:*` dependencies (published exact-pinned; a cli/mcp release patch-bumps the plugin) AND declares both bins itself — `bin.vitest-agent` → `src/bin/vitest-agent.ts` (`main({ distribution })` from `@vitest-agent/cli/main`) and `bin.vitest-agent-mcp` → `src/bin/vitest-agent-mcp.ts` (`void main({ distribution })` from `@vitest-agent/mcp/main`), `distribution` being `{ name: "@vitest-agent/plugin", version: CURRENT_PLUGIN_VERSION }`. pnpm links only direct-dependency bins, so these shims are what put `node_modules/.bin/vitest-agent` and `.bin/vitest-agent-mcp` into a consumer under every package manager; no `publicHoistPattern`, pnpm plugin, or manual step is involved. The Vitest-side peers (`vitest`, `@vitest/coverage-v8`, `@vitest/coverage-istanbul`) stay `peerDependencies`. The plugin does not depend on `@vitest-agent/ui`, `react`, or `ink` (reporter pulls them). `ReporterLive(options: PlatformOptions)` is `CoverageAnalyzerLive` over the engine's `PlatformLive`.

## Layout

```text
src/
  index.ts            -- public re-exports
  bin/
    vitest-agent.ts     -- carrier shim over @vitest-agent/cli/main (passes distribution)
    vitest-agent-mcp.ts -- carrier shim over @vitest-agent/mcp/main (passes distribution)
  version.ts          -- CURRENT_PLUGIN_VERSION (read by the shims)
  plugin.ts           -- AgentPlugin factory + namespace
  reporter.ts         -- the AgentReporter Vitest-API class
  services/
    CoverageAnalyzer.ts        -- istanbul CoverageMap processor
    ConfigValidation.ts        -- Effect service for coverage-config validation
  layers/
    CoverageAnalyzerLive.ts
    CoverageAnalyzerTest.ts
    ConfigValidationLive.ts    -- the starter rule registry
    ConfigValidationTest.ts    -- override factory for unit tests
    ReporterLive.ts            -- per-run composition layer
  utils/
    build-reporter-kit.ts      -- ReporterKit builder
    route-rendered-output.ts   -- RenderedOutput target dispatch
    process-failure.ts         -- per-error signature pipeline
    run-scope.ts               -- resolveRunScope: the run's scope from stated filters
    capture-env.ts             -- captureEnvVars: CI / NODE_ENV / VITEST_MODE
                                  plus the fixed CAPTURED_CI_KEYS list via
                                  @effected/env RuntimeEnv.ciRun (never a
                                  GITHUB_* / RUNNER_* sweep: secrets)
    capture-settings.ts        -- Vitest config snapshot + hash
    resolve-thresholds.ts      -- coverage threshold parser
    resolve-run-attribution.ts -- resolveRunAttribution: VITEST_AGENT_AGENT_ID,
                                  else the main agent of the host session
                                  (RuntimeEnv.agentSession, looked up with
                                  getMainAgentForChat), else system
    strip-console-reporters.ts -- strips Vitest's reporters whenever the
                                   resolved consoleMode owns stdout
                                   (anything other than passthrough)
    tag-presets.ts             -- tagPresets(inCi): the unit / int / e2e
                                   definitions behind AgentPlugin.TAGS
    run-origin.ts              -- runOriginOf(env): local, or ci with the
                                   provider and run coordinates (run.json)
    resolve-persistence.ts     -- persist option + VITEST_AGENT_PERSIST
    run-diagnostics.ts         -- Symbol.for slots MCP run_tests reads
    run-script-lock.ts         -- RunOnce key / dir / timings + the
                                   shellCommand argv for AgentPlugin.runScript
                                   (issue #191)
    walker-fs.ts               -- statOrNull(ops, path), used by
                                   module-cache-stats.ts
    is-benign-vite-source-map-warning.ts -- pure predicate matching the benign
                                   Vite "Failed to load source map" / ENOENT
                                   .js.map noise (issue #110)
    stringify-failure-value.ts -- converts Vitest .expected/.actual to a
                                  single-line string for the stream renderer
    to-posix-path.ts           -- normalizes Windows backslash paths to
                                  forward-slash for pattern matching + display
```

## Key files

| File | Purpose |
| ---- | ------- |
| `plugin.ts` | `AgentPlugin(options?)` factory + `AgentPlugin` namespace. Resolves env + executor + console matrix → single `ConsoleMode` value; strips Vitest reporters and suppresses Vitest's coverage table whenever the resolved mode owns stdout (any value other than `passthrough`); forwards the user's `onRunEvent` tap unconditionally for every consoleMode (the T6 rewrite removed the previous `stream`-only gating); injects `DefaultVitestAgentReporter` from `@vitest-agent/reporter` when no `reporter` option is supplied; pushes exactly one aggregating `AgentReporter` per Vitest run from `configureVitest` (the `aggregatedReporterByVitest` WeakSet skips the push on every later project call), with no `projectFilter`. Resolves `coverageMode` from Vitest's native `coverage.enabled` and threads it onto `ResolvedReporterConfig`. Runs the `ConfigValidation` service in `configureVitest` (warnings to stderr via `[vitest-agent:plugin]`; errors throw via `@vitest-agent/engine`'s `formatFatalError`, which renders through `@effected/cli-kit`'s `CliFailure.toDoc`). Namespace exposes `COVERAGE_AUTOUPDATE`, `TAGS`, and `runScript`. There is no `transform` hook and no `discover()` (removed in plugin 7, #798). A `configResolved` hook wraps the root Vite `logger.warn` in place via `installViteSourceMapWarningFilter` to drop the benign source-map/ENOENT-`.js.map` noise (issue #110); `ResolvedConfigLike` / `ViteLoggerLike` are `@internal` and kept off the public d.ts via an inline structural type on the plugin object Inside the `ownsStdout` branch of `configureVitest` it also calls `installStrayOutputCapture` on `vitest.logger` (never in `passthrough`) |
| `reporter.ts` | The `AgentReporter` class (exported, but constructed by `AgentPlugin()`). Imports `DefaultVitestAgentReporter` from `@vitest-agent/reporter`; imports nothing from `@vitest-agent/ui`. Creates an Effect `PubSub` run-event channel and publishes one `RunEvent` per Vitest streaming callback onto it; it wires every Vitest reporter hook, so the channel carries the complete `RunEvent` surface. The channel rides `ReporterKit.runEvents` (optional field). The reporter factory is invoked at run start (`onInit`) so a live reporter can subscribe before the first event — the plugin no longer drives the Ink mount, holds a `liveInk` field, or calls `hasSubscribers()`. `onTestRunEnd` is split into two phases on a recorded run: a persist program (persistence/classification/baseline/trend, returning `PersistResult`) and a render program that ALWAYS runs — on migration or persist failure it renders `fallbackReports` (built up front, guarded, with empty classifications and no trend) and writes a `persistence failed — results above were rendered but NOT recorded` line to stderr. The render program needs no SQLite (`OutputPipelineLive` + `NodeServices.layer`), then calls `opts.reporter.render(input, kit)` and routes `RenderedOutput[]`. Each project's `test_runs.reason` is derived from that project's own report, not the whole-process Vitest `reason` (`interrupted` stays global). A run without coverage (`coverageMode === "ui-only"`, the default since #805) takes the same persisting path with no coverage report. With `persist: false`, the handler short-circuits after `RunFinished` and `filteredModules`: builds reports via `buildAgentReport`, runs a tiny `OutputPipelineLive` + `NodeServices.layer` program to resolve env/executor/detail, builds the kit, and routes the renderer output. No `ensureMigrated`, no `DataStore.write*`, no `CoverageAnalyzer.process`, no `HistoryTracker`. **Run scope and coverage (issues #802, #807):** `resolveRunScope` (`utils/run-scope.ts`) gives the run its `RunScope`; a run that is not the whole workspace routes coverage through `CoverageAnalyzer.processScoped` and persists `test_runs.scoped` (+ `scoped_files`). Coverage is saved only when the scope is `repeatable`, under the scope's key: per-file rows, the trend entry and the ratcheted baseline each carry `scope_key`, so a project or tag slice is its own series. A run a file filter narrowed renders its coverage and writes none. The reporter never touches the Vitest coverage provider's `thresholds`: the native check runs on every coverage run, and `ThresholdViolation` is emitted for filtered runs too. **Stray output (Decision 79):** `onInit` finds the capture on `vitest.logger` (`strayOutputCaptureOf`) and routes whole lines to the first reporter whose optional `printStrayLine` takes them (`routeStrayOutput`); `closeReporters` calls `route(undefined)` before awaiting any `close`; `onTestRunStart` resets the recorder; `onTestRunEnd` first calls `flush()` (so a child's unterminated last write prints in its own run, above the frame), then snapshots it onto `RunFinished.strayOutput` and every rendered report (`withStrayOutput`). Never persisted |
| `services/CoverageAnalyzer.ts` | Effect service tag for coverage processing: `process` for full runs, `processScoped(coverage, opts, testedFiles)` for partial runs (marks the report `scoped`, records `scopedFiles` / `totalFiles`, lists only the tested files as gaps). Only lives here because the reporter lifecycle class feeds it coverage data; CLI/MCP read pre-processed coverage from SQLite |
| `utils/run-scope.ts` | `resolveRunScope(signals)` returns the run's `RunScope` (sdk): the project filter plus the tag expression are the scope and give it its `key`; a file filter (`filenamePattern` or `--dir`), a per-run test-name pattern, `changed`, `related`, `shard`, `lastFailed` / `sinceLastRun` (first run only) and a watch rerun of some files each add a filter and make the run not `repeatable`. Every signal is something Vitest was told (`config.cliOptions`, which carries real CLI flags and the programmatic filters MCP `run_tests` passes, never settings baked into `vitest.config.ts`); nothing counts specifications (#802). `projectFilter` is the `AgentReporter` constructor option, not the CLI `--project` flag. `hasTestNameFilter({ cli, initial, current })` tells a CLI `-t` or a watch-mode `t` filter from a permanent config-file `testNamePattern`. The watch trigger comes from `onWatcherRerun`: any trigger other than `rerun all tests`, `change pattern`, `change filename pattern` or `reset filename pattern` is a rerun of some files. So is a rerun whose file list leaves out a file `vitest.state.getFilepaths()` knows, whatever its trigger: Vitest's UI and API rerun a hand-picked list with no trigger, the same shape as the `r` key. The reporter derives the old boolean as `!isWholeRun(scope)`, so coverage on a run that is not the whole suite goes through `processScoped`. `scope.repeatable` decides whether that coverage is saved, and `scope.key` names its series (#807). |
| `services/ConfigValidation.ts` | Effect service tag `vitest-agent/ConfigValidation` with one method `validate(input): Effect<ValidationResult, never, never>`. `ValidationError` carries optional `path` for pinpointed diagnostics and optional `remediation` for install-command-style fixes |
| `layers/ConfigValidationLive.ts` | Runs the starter rule registry: `TARGET_BELOW_THRESHOLD` (error, only when a native threshold is also set and the target is lower), `INVALID_TARGET_VALUE` (error, top + nested glob), `UNSUPPORTED_PROVIDER` (error, Full mode only), `MISSING_PROVIDER_PACKAGE` (error via `@effected/commands/node-sync`'s `ModuleResolution.resolve`, Full mode only, with install-command remediation), `PERFILE_ON_TARGETS` (warn), `GITHUB_JOB_SUMMARY_COLLISION` (warn). A target with no matching threshold, or a threshold with no target, raises nothing: `coverageTargets` stands alone (#806). Mode resolution reads `vitestConfig.coverage?.enabled` — `false` → no coverage this run (skip provider rules), anything else → a coverage run |
| `layers/ConfigValidationTest.ts` | `ConfigValidationTest.layer(override?: ValidationResult)` for unit tests that inject pre-built results |
| `utils/process-failure.ts` | Per-error signature pipeline. Called from `onTestRunEnd` for each error before `DataStore.writeErrors`. Returns `frames: StackFrameInput[]` and `signatureHash` |
| `utils/build-reporter-kit.ts` | Constructs `ReporterKit` from resolved config + detected environment + `noColor` flag. File hyperlinks are not the kit's: the reporter resolves them from `@effected/cli-kit`'s `CliLinks` in its own environment (issue #541) |
| `utils/route-rendered-output.ts` | Dispatches a single `RenderedOutput` to its target: `stdout`, `github-summary` (append), or `file` (no-op) |
| `utils/stray-output-capture.ts` | `installStrayOutputCapture(logger, terminal)` wraps the Vitest Logger's `outputStream` / `errorStream` (once per Logger; published under the sdk's `STRAY_OUTPUT_SOURCE`) with pass-through `Writable`s that record what workers write past Vitest's console capture (forks/vmForks pipe every worker's stdio, and any inherited grandchild stdio, into these streams) into the sdk's bounded recorder. Escape-only writes (Vitest's own cursor/clear writes) pass through unrecorded; `isTTY` / `columns` / `rows` / colour helpers are delegated to the original. `route(printer)` line-buffers and hands whole lines to the printer only for streams whose original is the process's own stdout/stderr (so never under MCP's null sink); `route(undefined)` flushes a held partial line, and `flush()` hands held partial lines to the printer (or the original stream) mid-routing. Line buffering, UTF-8 decoding across writes, the hold limit and escape-only pass-through are `@effected/cli-kit/ui`'s `CliUi.routeStream`; this module only patches the Logger, publishes the capture, and decides that only a terminal original is routed. `strayOutputCaptureOf(logger)` finds an installed capture. A child spawned from a threads/vmThreads worker bypasses it. See [Decision 79](../../okf/decisions/79-capture-stray-output-at-vitest-logger-streams.md) |
| `utils/tag-presets.ts` | `tagPresets(inCi)` builds the three frozen tag definitions `AgentPlugin.TAGS` holds: `unit`, `int` (60 s timeout), `e2e` (120 s timeout, 2 retries in CI). Nothing applies them: a test carries a tag only through `@module-tag` in its file's top comment or a `tags` option |
| `utils/resolve-run-attribution.ts` | `resolveRunAttribution(env, runtimeEnv, lookup)`: `VITEST_AGENT_AGENT_ID` wins, else the main agent registered for the host session (`CLAUDE_CODE_SESSION_ID` / `COPILOT_AGENT_SESSION_ID` via `RuntimeEnv.agentSession` and `DataReader.getMainAgentForChat`), else `system`. A failed lookup is `system` |
| `utils/run-origin.ts` | `runOriginOf(env)`: `{ kind: "local" }`, or `kind: "ci"` with the provider and the run id, attempt, job, commit and ref `RuntimeEnv.ciRun` reads. Written to `run.json` as `origin`, never to the database (#810) |
| `utils/run-script-lock.ts` | The settings one `AgentPlugin.runScript` call runs under; the lock protocol itself (exclusive create, nonce-observed trust, pid-and-host probed takeover, owner-only release) is `@effected/commands`' `RunOnce`. `runScriptOptions(command, cwd, env)` builds the `RunOnceOptions`: `runScriptLockKey(cwd, command)` (truncated SHA-256 over the directory the command runs in plus the command, so a package's build never waits on and skips for the root's; a string and an argv command never share a key), `resolveRunScriptLockDir(env)` (`$XDG_DATA_HOME/vitest-agent/runscript-locks/`, same `~/.local/share` fallback as `data.db`), and the `VITEST_AGENT_RUNSCRIPT_LOCK_STALE_MS` / `_LOCK_WAIT_TIMEOUT_MS` / `_LOCK_POLL_MS` / `_BUILT_RECENTLY_MS` overrides parsed through `parseLockTimingOverride` (whole-string digits, bounds-checked against `MIN_LOCK_POLL_MS` for the poll; anything else falls back to the `RunOnce` default). `shellCommand(command, platform, env)` is the argv a string command runs as: `/bin/sh -c <cmd>`, or on win32 `%ComSpec%` (`cmd.exe`) `/d /s /c "<cmd>"` with `windowsVerbatimArguments`, exactly what Node's `shell` option spawns |
| `utils/is-benign-vite-source-map-warning.ts` | Pure `isBenignViteSourceMapWarning(message)` predicate matching only the benign Vite "Failed to load source map" + ENOENT `.js.map` shape (issue #110). Consumed by `plugin.ts`'s `configResolved` logger filter |
| `utils/walker-fs.ts` | `statOrNull(ops, path)`: a link-following `stat` that answers `null` instead of throwing, over an `@effected/walker` `WalkerSyncOps`. Its one caller is `module-cache-stats.ts`. Tests pass `memfsWalkerOps(handle)` from `__test__/utils/memfs-walker.ts` |
| `layers/ReporterLive.ts` | `ReporterLive({ dbPath, env, logLevel?, logFile? })` = `CoverageAnalyzerLive` provided with the engine's `PlatformLive`. Used per-run via `Effect.runPromise` (not ManagedRuntime — the reporter is short-lived per run) |
| `bin/vitest-agent.ts`, `bin/vitest-agent-mcp.ts` | The carrier shims: import `main` from the front end and pass `{ distribution: { name: "@vitest-agent/plugin", version: CURRENT_PLUGIN_VERSION } }` (surfaced by `--version` and MCP `ping`). All process ownership lives in the front ends' `main.ts`. Never add logic here — the cli/mcp packages ship the same bins directly |
| `version.ts` | `CURRENT_PLUGIN_VERSION`, in its own module so the shims read it without importing the plugin graph; `plugin.ts` re-exports it |
| `__test__/workspace-layering.test.ts` | Holds the live package graph to the root `layers.json` through `WorkspaceLayering` (`@effected/workspaces/testing`) — the #412 rank rule (`sdk 1 → ui 2 → engine/reporter 3 → cli/mcp 4 → plugin 5`; root devDepends on plugin only) over runtime fields, no same-layer edge (so cli and mcp never depend on each other), and a DAG across every field. A synthetic upward + `cli -> mcp` edge is the positive control. A new workspace package needs an entry in `layers.json` — a layer, `tooling`, or an `unconstrained` glob, by package name |
| `__test__/undeclared-imports.test.ts` | `ImportGraph.undeclared` (`@effected/workspaces/testing`) over every workspace package's `src/**`: each runtime import must name a package in that package's own `dependencies` / `peerDependencies` / `optionalDependencies` (co-located test files are filtered out). Catches the one packaging bug no e2e test sees: a devDependency (or a root-only package) resolves through Node's upward lookup from `dist/` inside the workspace, and breaks only in a consumer install. Non-vacuous, with a memfs positive control. Replaced the packed-install e2e (#574), which CI never ran (no prod build in the test job) and which cost ~38 s per local run |

## Projects, tags and coverage options

`AgentPlugin.discover()`, `DiscoverStrategy`, `discoverProjects`, the
classifier helpers, `Tag`, the `discoverStrategy` option and the
filename-tagging Vite transform were removed in plugin 7 (#798). A config
writes `test.projects` itself and spreads `AgentPlugin.TAGS` into
`test.tags`:

```ts
export default defineConfig({
  plugins: [AgentPlugin()],
  test: { tags: [...AgentPlugin.TAGS] },
});
```

A test carries a tag only because its file says so: `@module-tag e2e` in
the comment at the top of the file, or a `tags` option on a test or suite.
The agent plugin's `/vitest-agent:eject` skill migrates an old config.

`coverageTargets` is a top-level option on `AgentPluginConstructorOptions`,
written as a plain object of numbers. It is the whole recommended coverage
setup. Coverage below a target is reported as its own verdict and never
fails the run. `coverageThresholds` is no longer a plugin option in any
form. A team that wants a hard gate sets Vitest's native
`test.coverage.thresholds` directly, as literal numbers. Coverage is an
opt-in run (`--coverage`); a run without it is still recorded (#805).

The plugin namespace exposes `AgentPlugin.COVERAGE_AUTOUPDATE`: three
`(next: number, previous: number) => number` tolerance functions
(`standard`, `strict`, `lenient`) that pass directly into Vitest's
native `coverage.thresholds.autoUpdate`. `lenient` never ratchets below
`previous`. `autoUpdate` rewrites the literal numbers in the config file,
so opt-in thresholds must be written as numbers, not as a reference. The
`COVERAGE_LEVELS` / `COVERAGE_LEVELS_PER_FILE` presets and the
`CoverageLevelPreset` type were removed in #806 for that reason.

## AgentPlugin.runScript

`AgentPlugin.runScript(command)` runs a command with output suppressed
unless it fails — built for `globalSetup` build steps. A string command
runs through the platform shell (`shellCommand`), an argv array runs the
executable directly; both go through `RunOnce.commandSync` from
`@effected/commands` over `nodeRunOnceHost`, which captures output to
temporary files (the trailing 1 MiB of each stream is kept for the
failure). Concurrent invocations of the same command from the same
workspace serialize on the `RunOnce` file lock keyed by
`runScriptLockKey` (issue #191): the first caller runs the command, a
concurrent caller that waited on it skips its own run once that owner
succeeds. A previous, sequential run is never trusted unless
`VITEST_AGENT_RUNSCRIPT_BUILT_RECENTLY_MS` opts in. Tune the timings in
tests through the `VITEST_AGENT_RUNSCRIPT_*` env overrides, never by
changing the defaults. Serialization is best-effort by contract: a waiter
still blocked after the wait timeout, or a caller that cannot create the
lock, runs the command unserialized instead of hanging the caller's test
run. On failure the captured stderr and stdout are written to their
streams before the `CommandFailedError` is thrown.

## Conventions

- **`AgentReporter` is constructed by `AgentPlugin()`.** The class is
  exported from the barrel, but a config never constructs it. Users who
  want custom rendering implement `VitestAgentReporterFactory` and pass it
  as `reporter` to `AgentPlugin()`.
- **Per-call layer construction is fine here.** The reporter runs
  `Effect.runPromise` in `onTestRunEnd` with `ReporterLive({ dbPath, env, ... })` inline.
  This is appropriate because the reporter runs briefly per test suite.
  Only the MCP server uses `ManagedRuntime`.
- **Rendering never depends on persistence (D47).** Keep `onTestRunEnd`'s
  persist and render programs separate: a DB, migration, or classification
  failure disables persistence and warns on stderr, but the render program
  still runs against `fallbackReports`. Never `return` early out of
  `onTestRunEnd` for a persistence-side failure, and never move
  DB-requiring services into the render program.
- **`ensureMigrated` (from `@vitest-agent/engine`) must be awaited before the persist Effect.** More
  than one connection in a process can open the same `data.db` (the MCP
  server runs Vitest in-process beside its own connection; a config can
  carry more than one reporter); `ensureMigrated` serializes the migration step via `@effected/store`'s
  `Store.migrateOnce`, a `globalThis` run registry (Decision 28). On rejection, record the formatted error
  and skip persistence — do not skip the render.
- **`process-failure.ts` is the only place signatures are computed.**
  Don't compute failure signatures directly in `reporter.ts`. The pipeline:
  `processFailure(error, options)` -> `{ frames, signatureHash }` ->
  `DataStore.writeFailureSignature` -> `DataStore.writeErrors` (with the
  `signatureHash` and `frames` on `TestErrorInput`).
- **`configure Vitest` is async.** Vitest awaits plugin hooks; the
  plugin calls `Effect.runPromise` for environment detection there.
  Don't make it synchronous.
- **One aggregating reporter per Vitest run.** `plugin.ts` pushes a
  single `AgentReporter` per run with no `projectFilter`
  (`aggregatedReporterByVitest`); later per-project `configureVitest`
  calls still apply project-scoped config but push nothing. That reporter
  groups modules by project and writes one `test_runs` row per project.
  It analyzes the global `CoverageMap` once (the `projectFilter` /
  `primaryProject` guard in `onTestRunEnd` only matters for a reporter
  constructed with a `projectFilter`, which the plugin no longer does),
  writes `file_coverage` rows ONCE per invocation under the first project
  group's run, and a `coverage_trends` row under every project's run.
  Readers resolve a project's rows through its `invocation_id` (issue #622;
  see `okf/limitations/coverage-shared-across-projects.md`).
- **The persist block runs inside `withPersistTransaction`.** Every
  `DataStore` write in `onTestRunEnd` commits as one SQLite transaction;
  a failure rolls the whole run back. The block never yields to the
  scheduler, so keep it free of genuinely asynchronous work, and do
  CPU-only work that needs no database (coverage analysis) before it.
  Rationale: `okf/decisions/84-run-persistence-transaction.md`; the trap
  it closes: `okf/invariants/persist-transaction-no-yield.md`.

## When working in this package

- Adding a workspace dependency: it must have a strictly lower rank
  (`workspace-layering.test.ts`); the plugin is the top of the graph, so
  nothing may depend on it except the workspace root.
- Touching `package.json#bin` or the shims: the dev workspace's
  `node_modules/.bin` is linked from this package's source (`src/bin/*.ts`,
  run under tsx) and does not prove a consumer install.
  Verify by hand: `pnpm run build`, pack the carrier and its closure, install
  the tarballs into a scratch consumer under pnpm (strict linker) and npm,
  and run both bins. No automated suite does this any more (#574).
- Adding a new reporter option: extend `AgentPluginOptions` in
  `@vitest-agent/sdk`'s `schemas/Options.ts` for data-shaped fields, or
  add it to the plugin's `AgentPluginConstructorOptions` companion
  interface for function-typed fields (the pattern `reporter` and
  `onRunEvent` already use). Thread it through `plugin.ts` ->
  `reporter.ts` -> `build-reporter-kit.ts` -> `ResolvedReporterConfig`
  as needed. After T7 `AgentReporterOptions` is intentionally tiny —
  one field (`projectFilter`) — and the reporter contract proper lives
  in `packages/sdk/src/contracts/reporter.ts`; do NOT pad
  `AgentReporterOptions` to mirror new plugin options. New
  user-controlled inputs go on `AgentPluginOptions` (or the companion
  interface); per-run resolved facts (for example, `coverageMode`,
  `mcp`, `githubActions`) belong on `ResolvedReporterConfig` and the
  plugin resolves them internally.
- Changing the tag presets: edit `utils/tag-presets.ts`. The recommended
  test layout lives in `@vitest-agent/sdk`'s `utils/test-location.ts`
  (`classifyTestPath`); it is advice, and each project's own `include`
  decides what is collected (#801).
- Adding or editing a filesystem walk: walk with `@effected/walker`'s
  `descendSync` / `descendEntriesSync` over a `WalkerSyncOps` taken as a
  trailing optional param defaulting to `nodeWalkerSyncOps` (a lone stat
  goes through `statOrNull` in `utils/walker-fs.ts`) — never import
  `node:fs` into a walker. Tests pass `memfsWalkerOps(handle)` or
  `seedMemfsWalker(root, seed)` from `__test__/utils/memfs-walker.ts`.
- Adding a new utility that only this package uses: put it in
  `utils/`. If the utility is needed by MCP or CLI too, it belongs
  in `@vitest-agent/sdk/utils/` or `@vitest-agent/sdk/lib/`.
- Changing coverage behavior: `CoverageAnalyzer` lives in this package.
  CLI and MCP read pre-processed coverage from SQLite via `DataReader`;
  they never call `CoverageAnalyzer` directly.
- Changing reporter output routing: edit `route-rendered-output.ts`.
  The three targets are: `stdout` (write to `process.stdout`),
  `github-summary` (append to the configured summary file), `file`
  (reserved no-op).
- `strip-console-reporters.ts` removes `default`, `verbose`, `tree`,
  `dot`, `tap`, `tap-flat`, `hanging-process`, `agent` reporters
  whenever the resolved `consoleMode` owns stdout (anything other
  than `passthrough`). Custom reporters (class instances, file
  paths) and non-console built-ins (`json`, `junit`, `html`,
  `blob`, `github-actions`) are preserved.

## Console matrix and the onRunEvent tap

The pre-2.0 `mode` + `strategy` options are gone. After T7 the user-
facing options shape is seven fields (`console`, `coverageTargets`,
`transport`, `report`, `persist`, `reporter`, `onRunEvent`). Console output
is controlled by a per-executor matrix at `AgentPluginOptions.console`:

```ts
AgentPlugin({
  console: {
    human?:  "passthrough" | "silent" | "stream" | "agent",
    agent?:  "passthrough" | "silent" | "agent",
    ci?:     "passthrough" | "silent" | "ci-annotations",
  },
  coverageTargets?: CoverageTargets,
  transport?: Transport,             // single-member { kind: "local" } today
  report?: false | { scope?: string },
  persist?: boolean,
  reporter?: VitestAgentReporterFactory,
  onRunEvent?: (event: RunEvent) => void,
})
```

`mcp` is auto-derived from the detected executor (`executor === "agent"`)
and `githubActions` is auto-derived from `EnvironmentDetector.ci` being
`github-actions` (running in GitHub Actions, independent of the console
audience — an agent in claude-code-action keeps it; issue #624) and
`consoleMode !== "silent"` — neither is a user option. `coverageThresholds`
moved to Vitest's native `coverage.thresholds`; `autoUpdate` to
`coverage.thresholds.autoUpdate` (function form via
`AgentPlugin.COVERAGE_AUTOUPDATE.<preset>`). `cacheDir` resolves through
the XDG path stack and `vitest-agent.config.toml`. `logLevel` /
`logFile` read from the `VITEST_REPORTER_LOG_LEVEL` /
`VITEST_REPORTER_LOG_FILE` env vars; the plugin's own debug lines
(component `vitest-agent:plugin`) go through the engine's
`LoggerLive(level, undefined, process.env)` — `CliLog`'s NDJSON
diagnostics-only mode, so NDJSON on stderr even for a human at a TTY, with
workflow commands neutralized under GitHub Actions — and print only at
`debug`, `trace`, or `all`. The reporter passes `process.env` to
`ensureMigrated` for the same reason. The plugin declares
`@effected/cli-kit`, `env`, `glob`, and `walker` as regular dependencies
because reporter and ui take them as peers (and `@effected/cli-kit`, which the plugin provides, takes `env` / `glob` / `walker` as required peers). The coverage-provider peers are optional (`peerDependenciesMeta`): a consumer installs one provider, and the plugin names them only as strings.

The plugin auto-detects the executor (`human`/`agent`/`ci`) via
`EnvironmentDetector`, looks up the matching slot, and resolves a
single `ConsoleMode` value; the executor comes from engine's
`ExecutorResolverLive`. A `VITEST_AGENT_CONSOLE` override is read through
`@effected/env`'s `EnvOverride.readResult` (`readConsoleOverride`,
`source: process.env` so each read sees the current env, case-insensitive); one not valid for the detected executor is ignored
with one stderr line the plugin words itself from the structured
rejection — `[vitest-agent:plugin] ignoring VITEST_AGENT_CONSOLE=<v>: not
accepted for the <audience> audience (accepts a|b)` — whose accepted
literals are read off the schema's `.literals`, so the message cannot
drift from the schema. Deduped once per run (issue #459).
Per-slot defaults:

- `human` → `passthrough` (Vitest's own reporters do visible work)
- `agent` → `agent` (markdown-flavored final-frame string)
- `ci` → `passthrough` (Vitest's reporters produce log-friendly output)

Two derived decisions follow from the resolved mode:

1. **Stdout ownership.** Any non-`passthrough` value strips Vitest's reporters and suppresses Vitest's native coverage text reporter. The plugin owns stdout for the run.
2. **Default reporter selection.** When no `reporter` option is supplied, the plugin injects `DefaultVitestAgentReporter` from `@vitest-agent/reporter`. That reporter branches internally on `consoleMode` and owns the Ink live-mount lifecycle itself — the plugin only feeds it the run-event stream (via `ReporterKit.runEvents`) and the resolved kit.

The T6 rewrite removed the per-consoleMode gating of the `onRunEvent` tap. The plugin now forwards the user's `onRunEvent` callback to `AgentReporter` for every consoleMode (`AgentReporter.emit` catches thrown taps and logs to stderr — persistence never breaks because a tap has a bug). Channel suppression for non-`stream` modes is the default reporter's responsibility, not the tap's. Tests for the unconditional-forwarding contract live in `__test__/reporter-streaming.test.ts`.

### `AgentReporter`'s streaming callbacks

`AgentReporter` wires every Vitest reporter hook — the streaming
surface is now complete. Alongside `onInit`/`onCoverage`/`onTestRunEnd`
it implements `onTestRunStart`, `onTestModuleQueued`,
`onTestModuleCollected`, `onTestModuleStart`, `onTestModuleEnd`,
`onTestSuiteReady`, `onTestSuiteResult`, `onTestCaseReady`,
`onTestCaseResult`, `onHookStart`, `onHookEnd`, `onUserConsoleLog`,
`onProcessTimeout`, `onTestCaseAnnotate`, `onTestCaseArtifactRecord`,
`onWatcherStart`, and `onWatcherRerun`. Each callback constructs a
`RunEvent`, publishes it on the `ReporterKit.runEvents` PubSub channel
(so a subscribed reporter sees it live), and fires `options.onRunEvent`
(when set) as a host-introspection tee. `onTestCaseReady` emits
`TestStarted`; `onTestCaseResult` emits only `TestFinished`. The eleven
`RunEvent` variants added by the streaming workstream —
`ModuleCollected`, `SuiteStarted`, `SuiteFinished`, `HookStarted`,
`HookFinished`, `ConsoleLog`, `RunTimedOut`, `TestAnnotated`,
`TestArtifactRecorded`, `WatcherReady`, `WatcherRerun` — complete the
core union. Coverage events (`CoverageReady` / `ThresholdViolation`)
are emitted from `onTestRunEnd`, which also publishes `RunFinished` at
the top of the persistence pipeline so a live reporter sees end-of-run
before the heavy persistence work runs. That `RunFinished` carries
`collectedModules` (the full collected count, passing modules included)
for parity with both `@vitest-agent/ui` synthesizers. Throwing taps are caught and
logged to stderr — persistence never breaks because a live renderer
has a bug.

The stream-mode-states workstream adds timeout and trend signals to the
callback surface. `AgentReporter` runs `isTimeoutError` from
`@vitest-agent/sdk`'s `utils/detect-timeout.ts` over each failed test: a timeout-flavored
failure sets a new optional `timedOut` boolean on `TestFinished`, and
those tests fold into a separate `timeoutCount` (split out of the fail
count) on `ModuleFinished` and `RunFinished`. Each module also tallies
per-module `tagCounts`. After the trend is computed in the end-of-run
pipeline, `onTestRunEnd` emits a new `TrendComputed` `RunEvent`
(carrying `direction` / `runCount`) alongside the existing
`CoverageReady` emit, so a live reporter can render the Trend line. The
timed-out distinction is render-only — a timed-out test still persists
to SQLite as `failed` (no schema or migration change).

## Design references

- [`../../okf/modules/plugin.md`](../../okf/modules/plugin.md)
  Load when working on `AgentPlugin`, the internal `AgentReporter`,
  `CoverageAnalyzer`, or the reporter-side utilities.
- [`../../okf/interfaces/agent-plugin-options.md`](../../okf/interfaces/agent-plugin-options.md)
  Load when tracing the test-run pipeline: `AgentReporter` lifecycle
  (the recorded-run persistence/coverage/baseline path and the
  persistence-off short-circuit) and `AgentPlugin.configureVitest` (`ConfigValidation` and
  `coverageMode` resolution).
- [`../../okf/decisions/40-agentpluginoptions-is-exactly-five-fields.md`](../../okf/decisions/40-agentpluginoptions-is-exactly-five-fields.md),
  [`../../okf/decisions/34-plugin-reporter-split.md`](../../okf/decisions/34-plugin-reporter-split.md),
  [`../../okf/decisions/47-rendering-never-depends-on-persistence.md`](../../okf/decisions/47-rendering-never-depends-on-persistence.md),
  [`../../okf/decisions/48-honest-run-reporting.md`](../../okf/decisions/48-honest-run-reporting.md),
  [`../../okf/decisions/38-coverage-policy-presets-configvalidation-full-and-ui-only-modes.md`](../../okf/decisions/38-coverage-policy-presets-configvalidation-full-and-ui-only-modes.md),
  [`../../okf/decisions/28-process-level-migration-coordination-via-globalthis-cache.md`](../../okf/decisions/28-process-level-migration-coordination-via-globalthis-cache.md),
  [`../../okf/decisions/d10-stable-failure-signatures-via-ast-function-boundary.md`](../../okf/decisions/d10-stable-failure-signatures-via-ast-function-boundary.md)
  Load when you need rationale for, respectively: the options
  surface and the `transport` forward-declaration, the plugin/reporter
  split, render-never-depends-on-persistence, honest run reporting,
  coverage policy (`coverageMode`, `COVERAGE_AUTOUPDATE`,
  `ConfigValidation`; its `COVERAGE_LEVELS` presets were removed in #806), `ensureMigrated`'s globalThis
  cache, and failure signatures.
- [`../../okf/decisions/59-detect-partial-runs-and-neutralise-the-native-threshold-check.md`](../../okf/decisions/59-detect-partial-runs-and-neutralise-the-native-threshold-check.md)
  History for `resolveRunScope` and the `cliFilters` and `testNamePattern`
  signals (issue #401). The neutralise-and-restore pair it describes was
  removed in #807; load
  [Decision 92](../../okf/decisions/92-run-scope-model.md) and
  [Decision 93](../../okf/decisions/93-coverage-per-scope.md) for the
  current model.
- [`../../okf/interfaces/discover-api.md`](../../okf/interfaces/discover-api.md)
  History only: the discovery API as it was through plugin 6.
- [`../../okf/conventions/test-layout.md`](../../okf/conventions/test-layout.md), [`../../okf/conventions/test-patterns.md`](../../okf/conventions/test-patterns.md)
  Load when writing tests for this package, including the `__test__/`
  layout and helper subdirectory exclusion conventions.

## Agent-agnostic taxonomy additions (Phase 4)

`AgentReporter` walks attribution sources at `onTestRunEnd` and writes
the result to every `test_runs` row:

1. `VITEST_AGENT_AGENT_ID` and `VITEST_AGENT_CONVERSATION_ID` from `process.env`. The SessionStart hook writes them to the session env file, the plugin's `attribute-run` Bash hook prefixes a tracked subagent's own ids on a Vitest command, and the MCP `run_tests` tool passes them to its in-process run. When set, the reporter records `actor_type='agent'` plus the canonical UUIDs.
2. Otherwise the host's own session variable (`CLAUDE_CODE_SESSION_ID`, `COPILOT_AGENT_SESSION_ID`), looked up with `DataReader.getMainAgentForChat`. This attributes a shell run whose environment names the session and not the agent.
3. Otherwise `actor_type='system'` and NULL agent / conversation ids. CI runs and a human's direct `pnpm vitest` land here.

The resolution is `resolveRunAttribution` in `utils/resolve-run-attribution.ts`.

Host metadata is captured via `@vitest-agent/engine`'s `probeHostMetadataFromEnv(process.env)` (`utils/host-metadata.ts`, over `@effected/env`'s `RuntimeEnv` snapshot: terminal session first, then the CI job; issue #548). Git context comes from the engine's `RunContextService.captureRunContext(process.cwd())`, called once per run before the persist transaction; it fills `git_branch`, `git_commit_sha`, `git_dirty`, `git_upstream` and `git_worktree_dir`. `host_metadata` serializes via `JSON.stringify`.
