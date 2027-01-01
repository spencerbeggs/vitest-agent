---
type: Module
title: "@vitest-agent/sdk"
description: The platform-free core of the vitest-agent family — schemas, contracts, errors, formatters, and pure utilities.
x-okfit-kind: package
x-okfit-layer: L1
resource: ../../packages/sdk
tags:
  - architecture
  - effect
  - bundle
status: draft
generated:
  by: okfit/claude-code
  at: 2027-01-01T03:32:44Z
sources:
  - id: sdk-index
    resource: ../../packages/sdk/src/index.ts
  - id: sdk-package-json
    resource: ../../packages/sdk/package.json
  - id: sdk-boundaries-test
    resource: ../../packages/sdk/__test__/boundaries.test.ts
  - id: sdk-coerce-error-text
    resource: ../../packages/sdk/src/utils/coerce-error-text.ts
  - id: sdk-build-report
    resource: ../../packages/sdk/src/utils/build-report.ts
  - id: sdk-reporter-contract
    resource: ../../packages/sdk/src/contracts/reporter.ts
  - id: published-schemas-dir
    resource: ../../schemas
  - id: sdk-schemastore-config
    resource: ../../packages/sdk/lib/configs/schemastore.config.ts
  - id: sdk-build-config
    resource: ../../packages/sdk/effected.toml
  - id: sdk-version
    resource: ../../packages/sdk/src/version.ts
x-okfit-integrity:
  generated:
    body: 67655185dfb3645b
---

# @vitest-agent/sdk

## Purpose

`@vitest-agent/sdk` is rank 1 in the repository's ranked layering: it has no
workspace dependencies, and every other family package depends on it either
directly or transitively, so a public-export change here ripples outward to
all of them.[^sdk-package-json] It owns the Effect Schema definitions that
are the single source of truth for every data structure in the family, the
public reporter and dispatcher contract types shared between the plugin,
reporter, and ui packages, the tagged error types for Effect failure
channels, and a set of pure utility functions. Its
runtime dependencies are `effect` (v4, `catalog:effected:exact`) and
`acorn`/`acorn-typescript` — nothing else.[^sdk-package-json]

The package kept the `@vitest-agent/sdk` name through the engine/sdk split
on purpose: it is the package that ships `./schemas/*.json` and
`RUN_REPORT_FILE_SCHEMA_URL`, so every consumer's
`from "@vitest-agent/sdk"` schema import stays valid.

## Boundary

`packages/sdk/__test__/boundaries.test.ts` walks every `.ts` file under
`src/` and enforces two rules mechanically (see
[Invariant: package boundaries](../invariants/package-boundaries.md)):

- no file imports a Node built-in (bare or `node:`-prefixed) or an
  `@effect/platform*` package — the kit's
  `SourceBoundary.platformFree(builtinModules)` rule — and a separate
  `forbidImports` rule bans `@effect/sql-sqlite-node` and every
  `@effected/*` package;
- no file references `process.`, with a single exemption: the exact token
  `process.env.__PACKAGE_VERSION__` may appear only in
  `src/version.ts`.[^sdk-boundaries-test]

Consequences of holding this line: path handling goes through the pure
`utils/posix-path.ts` helpers instead of `node:path`, so every path-taking
function accepts a required `cwd` parameter rather than reading an ambient
working directory — `relativePath(filePath, cwd)` takes it explicitly. Anything that needed
`node:crypto` (the idempotency cache key, the failure-signature hash) moved
to `@vitest-agent/engine` instead. The package may not import
`@vitest-agent/engine`, `plugin`, `reporter`, `cli`, `mcp`, or `ui` — the
boundary is one-directional; those packages depend on this one, never the
reverse.

## Public surface

Entry points, from `package.json` `exports`:[^sdk-package-json]

- `.` (`src/index.ts`) — the main barrel: contracts, schemas, errors,
  formatters, and utilities.
- `./schemas/*.json` — the published JSON Schema documents, copied from
  the repo-root `schemas/` tree at build time.

There is no `./testing` subpath in this package; that moved to
`@vitest-agent/engine/testing` with the engine split.

## Key files

### Pure path helpers (`utils/posix-path.ts`)

The path operations the core needs, implemented over normalized
forward-slash strings so nothing here imports `node:path`: `toPosix(p)`,
`basenamePosix(p)` (trailing separators ignored), `joinPosix(...parts)`
(collapses duplicate separators, skips empty parts), and the
relative/dirname helpers `test-location.ts` consumes. Every helper normalizes Windows-style backslash input via
`toPosix` at entry, so a caller never has to know which separator the
platform used.

### Error types (`src/errors/`)

Tagged error types for Effect failure channels:

- `DataStoreError` — `{ operation, table, reason }`, with a derived
  `[<operation> <table>] <reason>` message from an `override get message()`
  prototype getter, so `Cause.pretty()` surfaces the operation/table/reason
  instead of a generic message (`Data.TaggedError` sets no own `message`
  when the args carry none, so the getter is what every read sees). Being
  a getter, `message` is not an own enumerable key: `toJSON()` and
  `JSON.stringify(err)` carry the structured fields, not the text. The
  `ProjectIdentity` errors (`ProjectIdentityNotResolvableError`,
  `ProjectIdentitySourceError`) derive their messages the same way. Also exports
  `extractSqlReason(e)`, which walks the full `cause` chain (with cycle
  guards) to the deepest useful SQLite error text, because the
  `@effect/sql-sqlite-node` driver (on Node's built-in `node:sqlite`)
  double-wraps the underlying error. Every property read in that walk
  (`.message`, `.cause`) and the terminal `String(e)` fallback is
  individually wrapped in `try`/`catch`, because an error object whose
  `message` is a throwing getter (Effect's `ConfigError` is the canonical
  case) must not turn a SQL failure into an unhandled throw.
- `DiscoveryError` — a derived message scoped to glob/read/stat
  operations; it, like the other error classes not named above, still sets
  its message as an own property with `Object.defineProperty` in the
  constructor.
- `PathResolutionError` — raised when the data directory can't be resolved;
  covers path-resolution failures that don't already have a
  more-specific tagged error (the common missing-workspace-identity case
  surfaces as `WorkspaceRootNotFoundError` instead).
- `TddErrors` — tagged errors for the goal/behavior CRUD surface
  (`GoalNotFoundError`, `BehaviorNotFoundError`, `TddTaskNotFoundError`,
  `TddTaskAlreadyEndedError`, `IllegalStatusTransitionError`). Validation
  lives at the DataStore boundary rather than in SQL triggers, because a
  trigger failure would surface as a raw `SqlError` and defeat the
  typed-error contract.

### Untrusted failure values (`utils/coerce-error-text.ts`)

Two exported helpers, `coerceErrorText(value: unknown): string | undefined`
and `coerceErrorField(source: unknown, key: string): string | undefined`.[^sdk-coerce-error-text]
Vitest types the error fields it hands a reporter (`message`, `name`,
`diff`, `actual`, `expected`, `stack`) as strings, but a test can throw
anything: `Effect.flip` on an unexpectedly-succeeding effect puts an
arbitrary success value into the error channel, and Effect's
`ConfigError.message` is a getter that throws when its cause lacks
`toString`. Left unguarded, either shape crashes the run — a non-string
bound to a SQLite `TEXT` column raises a `TypeError`, and a throwing getter
escapes the reporter entirely.

The coercion ladder: `undefined`/`null` → `undefined` (the caller decides
between `NULL` and a sentinel); string → unchanged; everything else →
core's `Inspectable.toStringUnknown(value, 0)` — compact JSON for an
object (an `Error` renders its `name` and `message`, a circular reference
is dropped, a `Redacted` value renders `<redacted>`) and `Formatter.format`
for other primitives (`10n`, `Symbol(s)`), with its own `String(value)`
fallback — and `"<unserializable>"` when that throws too (a null-prototype
object). Every step is exception-safe.

`coerceErrorField` guards the property *read* itself, which
`coerceErrorText` cannot: `coerceErrorText(e.message)` evaluates the getter
at the call site, before the helper is ever entered, so a throwing
`ConfigError.message` still escapes past it. `coerceErrorField(e,
"message")` wraps the access in its own `try` — a non-object (or `null`)
source yields `undefined`, a getter that throws yields the
`"<unreadable field>"` sentinel, and anything else falls through to
`coerceErrorText`. The convention this produces: read a field off a raw
Vitest error object with `coerceErrorField`; coerce a value already in
hand with `coerceErrorText`. Spreading a raw error (`{ ...e }`) is equally
unsafe, since the spread invokes every enumerable getter.

The same exception-safety premise — a formatter on the failure path must
never itself throw — extends to `extractSqlReason` (above), the engine's
`formatFatalError` (which renders through `@effected/cli-kit`'s
`CliFailure.toDoc` and is total), and the engine's `normalizeAssertionShape`, which returns `""` for a non-string
input instead of calling `.match` on it.

### Pure utilities (`utils/`)

The pure helpers that stayed in the core after the engine split, grouped
by concern:

- **Report and failure shaping** — `build-report.ts` (`buildAgentReport`,
  below), `classify-test.ts`, `coerce-error-text.ts` (above),
  `compute-trend.ts`, `console-leaks.ts`, `detect-timeout.ts`,
  `excerpt-failure-message.ts` (`excerptFailureMessage`: the first line of a
  failure message plus its assertion or last line, and how many lines it
  left out; an `AssertionError` line wins over looser "expected ... to" text; shared by ui's `formatFailure` and the plugin's stderr summary),
  `run-diagnostics-actions.ts`, `function-boundary.ts` (the
  `acorn`/`acorn-typescript` walk that identifies the smallest enclosing
  function for a given source line, feeding the engine's stable
  failure-signature hash).
- **Formatting** — `ansi.ts` (`stripAnsi`), `format-scoped-coverage-note.ts`
  (the single source of the "filtered run" sentence, described below). Range compression for uncovered lines is `@effected/cli-kit`'s
  `Fmt.ranges`, called by the plugin's `CoverageAnalyzerLive`.
- **Paths and identity** — `posix-path.ts` (above), `test-location.ts`
  (`classifyTestPath` and its constants), `canonicalize-git-url.ts`
  (`canonicalizeGitUrl` / `gitUrlToProjectKey`, `@deprecated`: nothing
  calls them, and they go at the next major; the engine keys a repository
  through `@effected/git`'s `GitRemote.identity` instead, which keeps a
  self-hosted path's case and drops the port, so the two disagree on those
  URLs). Workspace-key normalization is `@effected/xdg`'s
  `AppDirs.segment`, called in the engine.
- **Command and config detection** — `match-vitest-command.ts`
  (`isVitestInvocation`, which matches a command that starts with Vitest
  in one of six shapes: bare `vitest`; `npx` / `pnpx` / `bunx vitest`;
  `npm` / `pnpm` / `yarn` / `bun` `exec` / `dlx` / `x vitest`; a local bin
  run by name, `pnpm vitest` / `yarn vitest` / `bun vitest` (not `npm
  vitest`, which npm does not support); `node node_modules/.bin/vitest`; and
  a package-manager run of a script that runs Vitest. It also has `detectVitestScripts`, which finds the `package.json`
  scripts that run Vitest with one hop of script indirection; the agent
  plugin's `attribute-run` hook calls both. The command rewrite itself,
  formerly `buildEnvPrefix` / `rewriteBashCommand` here, moved into that
  hook in issue 815; see [Decision 90](../decisions/90-bash-run-attribution.md)),
  `vitest-config-files.ts` (the config filenames Vitest 5 loads, in its
  preference order, shared by cli and mcp),
  `detect-non-default-discover-strategy.ts` (`detectNonDefaultDiscoverStrategy`,
  deprecated: plugin 7 removed `DiscoverStrategy` and
  `AgentPlugin.discover()`, so no config carries the markers it looks for,
  nothing in the family calls it, and it goes at the next major). Host metadata is the engine's
  `probeHostMetadataFromEnv` (issue #548).
- **Policy validation** — `validate-coverage-targets-shape.ts`,
  `validate-phase-transition.ts` (the pure TDD phase-transition evidence
  validator; exports `ArtifactKind`, `ArtifactSuite`, `Phase`,
  `transitionEnforcesBehaviorMatch`).
- **Stray output** — `stray-output.ts`: `makeStrayOutputRecorder` (a
  bounded per-run recorder: non-blank line counts per stream, a byte count,
  the first five lines as samples cut at 160 characters, at most one held
  partial line per stream), `isEscapeOnly` (true for a write made only of
  terminal escapes, Vitest's own cursor and clear-screen writes),
  `STRAY_OUTPUT_SOURCE` (`Symbol.for("vitest-agent/stray-output")`, the key
  the plugin's capture is published under on Vitest's `Logger`, a
  `Symbol.for` so two loaded copies of this package still meet on it),
  `readStrayOutput(logger)` (how MCP's `run_tests` reads a capture it did
  not install), and `formatStrayOutputNote` (the single source of the
  "Stray output: tests wrote N lines directly to …" note plus up to three
  samples, used by every ui render path). See [Decision
  79](../decisions/79-capture-stray-output-at-vitest-logger-streams.md).

Every one of these is a plain function over its arguments — no `process`,
no `node:*`, no Effect service. The stateful counterparts
(`ProjectIdentity.resolve`, `resolveProjectKeyFromCwd`,
`computeFailureSignature`, `ensureMigrated`, `resolveDataPath`) are engine
exports.

### Report building (`utils/build-report.ts`)

`buildAgentReport` is the pure duck-typed walk that turns Vitest's
`TestModule[]` into an `AgentReport`.[^sdk-build-report] Both the plugin's
`onTestRunEnd` (the recorded and persistence-off paths) and the MCP `run_tests` tool call
it, which is why it lives in the SDK rather than in the plugin.

Two properties of its failure gate are deliberately anti-false-green:

- **A module lands in `failed[]` when any of three things is true** — a
  test case failed, the module's own `state()` is `"failed"` (regardless
  of whether Vitest also populated `errors()`), or a suite scan
  (`children.allSuites()`) found a failed suite or suite-attached errors.
  This last path exists because a `beforeAll`/`afterAll` throw attaches to
  the suite entity and can leave `module.state()` green.
- **`reason` self-corrects.** A caller that computed `"passed"` from a
  narrower signal gets `"failed"` back when the walk produced any
  `failedFiles` or unhandled errors. The MCP tool relies on this: it
  passes a preliminary reason and lets the walk correct it.

`summary` stays a pure test-case count, with one addition:
`summary.modules` carries the count of every collected module (passing
ones included), so a green run can still report how many files ran.

### Schemas (`src/schemas/`)

The single source of truth for every data structure in the family. Each
schema defines an Effect `Schema` with `typeof Schema.Type` deriving the
TypeScript type, and `Schema.decodeUnknownEffect`/`Schema.encodeUnknownEffect`
for JSON encode/decode.[^sdk-index] Notable members:

- `Common.ts` — shared literals (`TestState`, `Environment`, `Executor`,
  `DetailLevel`, and the console-mode union). The `OutputFormat` literal
  was removed in issue 558 with the engine's `FormatSelector`; see
  [Decision 77](../decisions/77-three-stage-output-pipeline-without-format-selection.md).
- `AgentReport.ts` — the test-run report shape and its constituents,
  including the optional run-level `strayOutput` and `scope`.
- `RunScope.ts` — `RunScope` (`key`, `projects`, `tags`, `repeatable`,
  `filters`) and the `RunScopeFilter` literals (`files`, `testName`,
  `changed`, `related`, `shard`, `lastFailed`, `sinceLastRun`, `watch`):
  what a run was asked to cover (issue #802, [Decision
  92](../decisions/92-run-scope-model.md)). Optional on `AgentReport`, so
  the published `schemas/5.0/run.json` gained it in place. Persisted in the
  `test_runs.scope_*` columns.
- `StrayOutput.ts` — `StrayOutput` (`total`, `stdout`, `stderr`, `bytes`,
  `samples`) and `StrayOutputSample` (`stream`, `text`): what a run wrote
  straight to the terminal past Vitest's console capture. It is optional
  on `AgentReport`, on `RunEvent`'s `RunFinished`, and on `RenderState`,
  and the published `schemas/5.0/run.json` carries it. Not persisted to
  SQLite. Distinct from `consoleLeaks`, which counts `console.*` calls
  Vitest did capture.
- `Coverage.ts` — coverage report shapes; `CoverageReport` carries three
  distinct policy facets (`thresholds`/`targets`/`baselines`) plus an
  optional `totalFiles` a scoped run's note renders as "N of M", and an
  optional `globShortfalls: GlobShortfall[]` — each threshold glob
  (`pattern`) whose aggregate coverage over its matched files (`summary`,
  a `CoverageTotals`) is below one of the glob's own metric numbers
  (`thresholds`, a `MetricThresholds`, `perFile` excluded). The same
  optional field rides `RunEvent`'s `CoverageReady` and
  `CoverageRenderState`, and the published run-report JSON Schema
  (`schemas/5.0/run.json`) carries it; it is not persisted to SQLite.
  The plugin computes it (see [the plugin module](plugin.md)).
- `RunDiagnostics.ts` — `RunDiagnostics` (`performanceHints`, optional
  `postRun`, optional `persistence`) with `PerformanceHint` (`kind`:
  `environment` / `import` / `transform` / `isolate`, `message`, `remedy`,
  `detail`, `learnMoreUrl`, optional `project`, `estimatedSavingMs`,
  `share`), `PostRunTiming` (`persistMs`, `coverageScanMs`, `totalMs`,
  optional `renderMs`, `vitestDurationMs`) and `PersistenceStatus` (`ok`,
  optional `reason`, `migrationFailed`). Not persisted to SQLite. The pure
  `utils/run-diagnostics-actions.ts` holds
  `suggestedActionsFromRunDiagnostics` and `isPostRunSlow` with the
  `POST_RUN_SLOW_MS` (5000), `POST_RUN_SLOW_SHARE` (0.1) and
  `POST_RUN_SLOW_MIN_MS` (1000) constants. `RunDiagnostics` also has an
  optional `tagSuggestions`, an array of `TagSuggestionNotice` (`kind`:
  `add` / `remove`, `tag`, `count`, `example`, `evidence`; issue #803).
  `suggestedActionsFromRunDiagnostics` appends one `info` action per
  notice after the performance hints. The published
  `schemas/5.0/run.json` carries the field, an additive change.
- `utils/tag-suggestions.ts` (issue #803) — the pure judgement behind
  the MCP `tag_suggestions` tool and the reporter's notices.
  `summarizeTestSeries` folds one test's recorded results into
  `TestSeriesStats`: median and max duration, pass / fail / retried
  counts, `oscillates`, and the newest run's tags, `null` when unknown.
  `suggestTags(series, options)` returns the ranked `addSlow`,
  `addSlowFiles`, `addFlaky` and `removeSlow` lists plus `notJudged`.
  `tagSuggestionNotices(suggestions, definedTags)` reduces them to
  `TagSuggestionNotice[]`. Defaults: `DEFAULT_SLOW_TAG` (`slow`),
  `DEFAULT_FLAKY_TAG` (`flaky`), `DEFAULT_SLOW_THRESHOLD_MS` (1000),
  `DEFAULT_SLOW_FILE_THRESHOLD_MS` (10000) and
  `DEFAULT_TAG_SUGGESTION_MIN_RUNS` (3). A test is slow when its median
  reaches the threshold over at least `minRuns` timed results. Removing
  `slow` is suggested only when every recorded duration is below the
  threshold and the test's file no longer runs long as a whole (its
  tests' medians sum to less than `slowFileThresholdMs`). A test is flaky when it failed at or after its earliest
  pass, or passed only on a retry. A test whose tags are unknown is not
  judged.
- `RunReportFile.ts` — the `.vitest/<scope>/run.json` envelope
  (`$schema`, `schemaVersion`, `generatedAt`, `reports[]`, optional
  `runDiagnostics`, optional `origin`) plus
  `RUN_REPORT_FILE_SCHEMA_URL`, a versioned public contract published as a
  JSON Schema document (see Published JSON Schema documents below).
- `RunOrigin.ts` — `RunOrigin` (issue #810): where a run executed, as
  `kind` (`local` or `ci`) plus optional `provider`, `runId`, `attempt`,
  `job`, `commit` and `ref`. The plugin computes it (`runOriginOf`) and
  passes it as `ReporterRenderInput.origin`; the default reporter writes it
  to `run.json`, and the published `schemas/5.0/run.json` declares it, an
  additive change. `vitest-agent db import` reads it, with each report's
  `AgentReport.projectKey` (the Vitest project name, or `default` for an
  unnamed project; always written since plugin 7, unlike `project`) and
  `scope.key`. The import surface is experimental in 7.0.
- `Options.ts` — `ConsoleOutputs`, `AgentPluginOptions` (the plugin's
  five-field schema surface — see
  [Interface: agent-plugin-options](../interfaces/agent-plugin-options.md)),
  and `AgentReporterOptions` (a deliberately tiny per-instance config bag,
  one field: `projectFilter`).
- `CoverageTargets.ts` — `CoverageTargets`, a `Schema.Record` whose keys
  are arbitrary strings (a top-level metric name or a glob pattern) and
  whose values reject `true` at any key other than `"100"` at decode time,
  so `{ statements: true }` fails parse rather than silently flowing
  through to a runtime parser that only honors the canonical shorthand.
- `Transport.ts` — a single-member discriminated union
  (`Schema.Union(Schema.Struct({ kind: Schema.Literal("local") }))`),
  modeled as a union from day one so a future cloud-backend option lands
  as a pure addition of union members rather than a schema-shape change.
- `RunEvent.ts` — the discriminated union over `RunEvent` variants, one
  per Vitest reporter hook that fits the event-sourced model. Fed by the
  plugin's streaming callbacks and consumed by `@vitest-agent/ui`'s
  reducer — see [Module: ui](./ui.md) and
  [DataModel: run-events](../models/run-events.md).
- `RenderState.ts` — the projected shape the ui reducer folds events into.
- `History.ts`, `Config.ts`, `Tdd.ts`, `ChannelEvent.ts`, `turns/` — test
  history, the optional `vitest-agent.config.toml` shape (see
  [Interface: config-toml](../interfaces/config-toml.md)), the
  application-level TDD hierarchy shapes, the orchestrator's progress
  event union, and the discriminated `TurnPayload` union the `record` CLI
  validates JSON-stringified payloads against.

Istanbul duck-type interfaces (below) remain as TypeScript interfaces, not
schemas — they describe an external library's shape this package only
observes.

### Public reporter contract (`src/contracts/reporter.ts`)

The plugin/reporter split's load-bearing types: `ResolvedReporterConfig`,
`ReporterKit`, `ReporterRenderInput`, `VitestAgentReporter`,
`VitestAgentReporterFactory`, `RenderedOutput`.[^sdk-reporter-contract]
These live in the SDK, rather than in the plugin or the reporter package,
so the two can share them without either taking a runtime dependency on
the other. `ResolvedReporterConfig` carries a required
`readonly coverageMode: "full" | "ui-only"` field, which the plugin
resolves from Vitest's native `coverage.enabled` and threads through
`buildReporterKit` into every reporter's kit. It says whether the run
collects coverage. The `"ui-only"` name is historical: since plugin 7 such
a run is still recorded, and `persist` alone says whether the database is
written. It no longer carries a
`format` field; `detail` is the one pre-resolved output setting left on it.
`VitestAgentReporter`
carries an optional `close?: () => Promise<void>` beside `render`, which
the plugin awaits once at Vitest's close, before it shuts the run-event
channel down, and an optional `printStrayLine?(stream, line): boolean`,
which a reporter that draws in place implements to print a stray line
above its drawing. See
[Interface: reporter-contract](../interfaces/reporter-contract.md) for the
consumer-facing promise.

`RenderedOutput` (`src/formatters/types.ts`) is a discriminated union on
`target`: the `stdout`/`github-summary`/`file` member is
`{ content, contentType }`, and the `report` member adds a flat `filename`
for Vitest 5's `.vitest/<scope>/` report directory.

`utils/run-scope.ts` builds and reads scopes. `makeRunScope({ projects,
tags, filters })` normalizes the project filter (`normalizeScopeProjects`:
trimmed, deduplicated, sorted, `null` when empty) and the tag expressions
(`normalizeScopeTags`: whitespace collapsed; several become one,
parenthesized, sorted and joined by `&&`), and computes the key with
`runScopeKey`: `all` (`WHOLE_SCOPE_KEY`) or `projects=<a>,<b>` and
`tags=<expression>` joined by `;`. `WHOLE_RUN_SCOPE` is the scope of a run
with no filter. `isWholeRun(scope)` is true when the scope is repeatable
and its key is `all`; the plugin treats any other run as partial for
coverage. `formatRunScope(scope)` renders one line, such as `project sdk,
narrowed by a file filter`.

`utils/coverage-regression.ts` judges coverage against the baseline
recorded for its scope, apart from both the test result and the targets
(issue 808, [Decision
94](../decisions/94-coverage-ratchet-and-check.md)). `CoverageRegression`
is an Effect Schema: `status` (`held`, `regressed`, `no-baseline`), the
`tolerance` it was judged at, and `regressed` (one
`RegressedCoverageMetric` `{ metric, baseline, floor, actual }` per metric
below its floor). `CoverageTolerance` is `strict | standard | lenient`.
`coverageBaselineFloor(baseline, tolerance)` is the lowest total a
baseline accepts: the baseline itself, the baseline rounded down to a
whole percent, or that minus 2 and never below 0.
`judgeCoverageRegression(totals, baseline, tolerance?)` is the one
judgement, `standard` by default, and answers `no-baseline` when the
baseline holds no number for any metric. `coverageRegression(report,
tolerance?)` applies it to a `CoverageReport`'s `totals` and
`baselines.global`. `formatCoverageRegression(regression)` renders one
line: `Coverage baseline: held.`, `Coverage baseline: regressed (lines
78.4% is below 80%).`, or `Coverage baseline: none recorded for this
scope.` The engine's `coverageCheckEffect` and the MCP `test_coverage`
tool both call `coverageRegression`.

`utils/coverage-verdict.ts` judges coverage against `coverageTargets`,
apart from the test result ([Decision
91](../decisions/91-coverage-target-verdict.md)). `CoverageVerdict` is an
Effect Schema: `status` (`met`, `missed`, `not-evaluated`), an optional
`reason` for `not-evaluated` (`no-coverage`, `no-targets`, `scoped`),
`missed` (one `MissedCoverageTarget` `{ metric, target, actual }` per
metric whose project total is below target), and `filesBelowTarget`.
`judgeCoverageTargets(facts)` is the one judgment. `coverageVerdict(report)`
applies it to a `CoverageReport`, and `coverageVerdictOfState(coverage)` to
`RenderState.coverage`; `coverageTargetsOf(report)` picks the project-wide
target numbers. `formatCoverageVerdict(verdict)` renders the one line every
surface prints: `Coverage targets: met.`, `Coverage targets: missed (lines
62.5% of 70%). 3 files are below target. This does not fail the run.`, or
`Coverage targets: not evaluated (filtered run).` It returns `null` when the
run collected no coverage or the project sets no targets. `CoverageReady`
and `CoverageRenderState` carry the optional `targets` and
`filesBelowTarget` the state-side judgment reads.

`utils/format-scoped-coverage-note.ts` exports the pure
`formatScopedCoverageNote(testedFileCount, totalFileCount?)`, producing
`"Coverage is from a filtered run (N of M test files)"` (or
`"(N test files)"` when the total is unknown). It is the single source of
that sentence for both `@vitest-agent/ui` dispatch entry points. The
note says only where the numbers came from: since issue #807 Vitest's
native threshold check still applies to the run, and the MCP `run_tests`
result no longer carries a `scopedNote` field.

### Published JSON Schema documents (`schemas/`)

The repo-root `schemas/` tree holds the generated, committed JSON Schema
document this package publishes today: `schemas/5.0/run.json`, whose
`$id` is the GitHub raw URL of that committed file
(`RUN_REPORT_FILE_SCHEMA_URL`).[^published-schemas-dir]
`@effected/plugin`'s `effected schema` command generates it (`schema:build`
/ `schema:check` scripts, `effected schema build` / `effected schema check`)
from `lib/configs/schemastore.config.ts`, whose hosted identity sits in
`lib/configs/run-report-schema.ts`; both live under `lib/` rather than
`src/` because `src/` may not import `@effected/*` (see Boundary
above).[^sdk-schemastore-config] Turbo runs `schema:build` before this
package's `build` (`effected package build`), and `effected.toml`'s
`[package.build] copy = ["../../schemas"]` copies the repo-root `schemas/`
tree into the emitted package, which is what `package.json`'s `"./schemas/*.json"` export resolves
offline.[^sdk-build-config] `__test__/schema-drift.e2e.test.ts` spawns
`effected schema check` and pins the URL constant to the config's `$id`. See
[Interface: published-json-schemas](../interfaces/published-json-schemas.md).

### Retired: the `./dispatch` subpath

Until issue 815 the package also exported `./dispatch`, the pure argv
dispatcher the sidecar SEA binaries and the CLI's `agent inject-env` ran.
It was removed in issue 815 with the sidecar packages; `exitCodeForTag` moved
into `@vitest-agent/cli`. See [Interface:
sdk-dispatch](../interfaces/sdk-dispatch.md) for the retired contract and
[Decision 90](../decisions/90-bash-run-attribution.md) for why.

### CURRENT_SDK_VERSION

`src/version.ts` exports `CURRENT_SDK_VERSION: string`, inlined from
`process.env.__PACKAGE_VERSION__` by the bundler at build time (source-level
reads see the `"0.0.0"` fallback).[^sdk-version] It is the one sanctioned
`process` token in this platform-free core, confined to this file by the
boundary test. Every runtime package in the family exports the analogous
`CURRENT_<PKG>_VERSION` constant the same way; these are public API — a
consumer can read a package's own release version — but nothing compares
them across packages at runtime under independent per-package versioning.

## Choices absorbed here

**Errors flow back through Effect's `Cause` channel.** Each tagged error
(`DataStoreError`, `DiscoveryError`, `PathResolutionError`, `TddErrors`)
sets a derived message of the form `[operation entity] reason` so
`Cause.pretty()` produces useful stderr output, rather than the generic
"An error has occurred".

**Duck-typed external APIs.** Coverage integration has to work with both
`@vitest/coverage-v8` and `@vitest/coverage-istanbul`; the `onCoverage`
hook receives an Istanbul `CoverageMap`, and both providers normalize to
the same shape. Rather than force a specific coverage provider as a peer
dependency, the SDK duck-types at runtime via `isIstanbulCoverageMap()`
and keeps the Istanbul interfaces as plain TypeScript interfaces, never
Effect Schemas — they describe a library this package does not own, and
schemas exist to describe the family's own data. The same premise applies
to Vitest's `TestModule`/`TestCase` shapes consumed by `buildAgentReport`
and the formatters: structural interfaces checked where needed, rather
than a hard dependency on Vitest's internal types.

**Effect Schema is the only schema language in the family.** Report and
manifest data must be type-safe in TypeScript and serializable to and from
JSON; Effect Schema definitions under `src/schemas/` are the one place
that shape is declared, TypeScript types derive via `typeof Schema.Type`,
and JSON encode/decode goes through the v4 effectful codecs
(`Schema.decodeUnknownEffect`/`Schema.encodeUnknownEffect`). The MCP
server's tool inputs, outputs, and prompt arguments are Effect Schemas
served through Effect's own `McpServer`; there is no separate validation
library anywhere in the family.

## Testing

Tests live in `packages/sdk/__test__/` (flat) and need no filesystem —
tests inject `readFile` maps or explicit `cwd` strings instead of touching
disk. `__test__/boundaries.test.ts` is the guardrail suite described above
under Boundary.

[^sdk-index]: `../../packages/sdk/src/index.ts`
[^sdk-package-json]: `../../packages/sdk/package.json`
[^sdk-boundaries-test]: `../../packages/sdk/__test__/boundaries.test.ts`
[^sdk-coerce-error-text]: `../../packages/sdk/src/utils/coerce-error-text.ts`
[^sdk-build-report]: `../../packages/sdk/src/utils/build-report.ts`
[^sdk-reporter-contract]: `../../packages/sdk/src/contracts/reporter.ts`
[^published-schemas-dir]: `../../schemas`
[^sdk-schemastore-config]: `../../packages/sdk/lib/configs/schemastore.config.ts`
[^sdk-build-config]: `../../packages/sdk/effected.toml`
[^sdk-version]: `../../packages/sdk/src/version.ts`
