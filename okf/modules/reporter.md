---
type: Module
title: "@vitest-agent/reporter"
description: The default VitestAgentReporterFactory, report files, the stream-mode live view's lifetime, and the reference surface for custom-reporter authors.
x-okfit-kind: package
x-okfit-layer: L3
resource: ../../packages/reporter
tags: [architecture, effect, dx, bundle]
status: stable
sources:
  - id: reporter-index
    resource: ../../packages/reporter/src/index.ts
  - id: reporter-default
    resource: ../../packages/reporter/src/defaultReporter.ts
  - id: reporter-live-view
    resource: ../../packages/reporter/src/liveView.ts
  - id: reporter-stream-view
    resource: ../../packages/reporter/src/streamView.ts
  - id: reporter-human-report
    resource: ../../packages/reporter/src/humanReport.ts
  - id: reporter-boundaries
    resource: ../../packages/reporter/__test__/boundaries.test.ts
  - id: reporter-package-json
    resource: ../../packages/reporter/package.json
  - id: reporter-github-log
    resource: ../../packages/reporter/src/githubLog.ts
generated:
  by: okfit/claude-code
  at: 2027-01-01T03:51:19Z
x-okfit-integrity:
  generated:
    body: b0fd05d5f8142e6b
---

# @vitest-agent/reporter

## Purpose

`@vitest-agent/reporter` ships the production default `VitestAgentReporterFactory`
— `DefaultVitestAgentReporter`, the factory `@vitest-agent/plugin` wires in
when the user's `reporter` option is unset — and doubles as the reference
package a custom-reporter author reads next to their own code[^reporter-default].
It owns the default reporter outright: mode branching on `consoleMode`,
dispatch through `@vitest-agent/ui`'s shape × outcome matrix, the two
`report`-target file bodies, and the `stream` live view's lifetime end to
end (the mount itself is the kit's `CliUi.liveDetached`).

## Boundary

Depends on `@vitest-agent/sdk` and `@vitest-agent/ui` as workspace
dependencies, and on `react` + `ink` as full `dependencies` — this package
owns the concrete React instance, where `@vitest-agent/ui` only declares
`react`/`ink` as optional `peerDependencies` because it renders *with*
React without owning the instance, and only its `@vitest-agent/ui/ink`
subpath needs them[^reporter-package-json]. Owning them as dependencies
does not put them on this package's import path: they load only through
the two lazy view modules. `@effected/cli-kit`,
`@effected/env`, `@effected/walker`, and `@effected/glob` are peer (plus dev)
dependencies, the same library pattern `@vitest-agent/ui` uses: this package
builds kit `Doc`s and renders them with `Render`, and imports `Glyphs`, so it
must resolve the same kit instance as ui; `walker` and `glob` are there
because `@effected/cli-kit` requires them as peers. The carrier
`@vitest-agent/plugin` provides all four. It imports no Vitest API: Vitest
lifecycle wiring, the `AgentReporter` class, `ReporterKit` construction, and
routing of `RenderedOutput[]` all belong to
[the plugin module](plugin.md), not here. This package's `render(input, kit)`
is a synchronous, I/O-free function — no Effect requirement crosses the
contract boundary into a custom reporter's code.

## Public surface

`packages/reporter/src/index.ts` is the entire export surface, in three
groups[^reporter-index]:

- **The default reporter** — `DefaultVitestAgentReporter`.
- **Contract type re-exports from the SDK** — `RenderedOutput`, `ReporterKit`,
  `ReporterRenderInput`, `ResolvedReporterConfig`, `VitestAgentReporter`,
  `VitestAgentReporterFactory`, plus the supporting types a custom dispatch
  caller needs (`AgentReport`, `CellOptions`, `ConsoleMode`, `DetailLevel`,
  `DispatchInputs`, `Environment`, `Executor`, `FileCoverageReport`,
  `ProjectSummary`, `RenderState`, `ResolvedThresholds`,
  `RunEvent`, `RunOutcome`, `RunShape`, `TestClassification`, `Transport`,
  `TrendSummary`) — so a custom-reporter author never needs
  `@vitest-agent/sdk` as a direct dependency. The `OutputFormat`
  re-export was removed with the sdk type in issue 558. See
  [the reporter contract interface](../interfaces/reporter-contract.md).
- **Dispatch helpers** — `buildDispatchInputs`,
  `renderAgentStringForReport`, `renderHumanStringForReport`. The live
  view (`src/liveView.ts`) is internal and not exported, as is
  `src/fileLinks.ts`, which resolves the file-link writer (`@effected/cli-kit`'s
  `CliLinks.linker` over `CliLinks`, `TerminalEnv` and `Audience`) that the
  human Ink render and the `stream` live view draw test-file and
  coverage-file paths through (issue #541); the agent path passes none.

The dispatcher, cells, and reducer that `DefaultVitestAgentReporter` drives
live in `@vitest-agent/ui` and can be imported from that package directly by
a host composing at a different layer.

## Key files

- `src/index.ts` — the public surface described above, plus
  `CURRENT_REPORTER_VERSION`.
- `src/defaultReporter.ts` — `DefaultVitestAgentReporter`.
- `src/liveView.ts` — `liveViewOptions`, `LiveViewEnv`, `printAbove` and
  `startLiveView`, the `stream` live view over the kit's
  `CliUi.liveDetached`[^reporter-live-view]. It imports no React or Ink: its
  `render` is `CliUi.lazyView(() => import("./streamView.js"))`.
- `src/streamView.ts` — the live view's drawing, `StreamApp` from
  `@vitest-agent/ui/ink` built with `createElement` at the kit's frame
  index. It is loaded only through that lazy view[^reporter-stream-view].
- `src/humanReport.ts` — `renderInkReport`, the report-time human render
  (Ink's `renderToString` inside the kit's `UiProvider`), loaded only by
  `renderHumanStringForReport`'s `await import`[^reporter-human-report].
  Both view modules build elements with `createElement`, so the package has
  no `.tsx` source and its `tsconfig.json` sets no `jsx` option.
- `src/githubLog.ts` — `renderGithubLog`, the `::group::vitest-agent` log
  block, built as a kit `Doc` (a top-level collapsible) and rendered with
  `Render.githubLog`, which neutralizes workflow commands, so a project
  name, a path or the db path can no longer inject one[^reporter-github-log].
  Its per-project line counts a timed-out test as `failed`, unlike the step
  summary's totals table — a known inconsistency kept deliberately. When
  the run carries coverage and the project sets targets, the block includes
  the `Coverage targets:` verdict line from the sdk's
  `formatCoverageVerdict`.

Both render contexts come from the kit's pure `Render.contextOf` with
`audience: "ci"` (no colour, no links, unbounded width) and `toDisplayPath`
as `displayPath`, since the reporter runs inside Vitest with no Effect CLI
runtime. The log block keeps the `ci` default that neutralizes workflow
commands; the step summary and `summary.md` are files, so their context
sets `neutralizeWorkflowCommands: false`[^reporter-default].

## The default reporter

`DefaultVitestAgentReporter` is invoked once at run start, so a
stream-mode live view can subscribe to the run-event channel before the
first event arrives[^reporter-default]. Two moments matter:

- **At factory invocation** (`packages/reporter/src/defaultReporter.ts:438`)
  — when `kit.config.consoleMode === "stream"` and `kit.runEvents` is
  defined, the factory starts the live view on the channel and returns
  its `close` as the reporter's `close`.
- **At `render(input, kit)`** (`:441`) — called once at run end with a
  second, health-aware `ReporterKit`. For a console mode that owns stdout it
  folds each of `input.reports` alone through the synthesizer and reducer
  and merges the states (`foldReports`), because each report's events open
  with `RunStarted`, which resets a fold: one fold over all of them kept
  only the last project's failures. It then builds
  `DispatchInputs`, and dispatches through the matrix for one `stdout`
  `RenderedOutput`. In `stream` mode `render` emits no stdout entry — the
  live view already painted the run; the `Actions:` block (suggested
  actions, run-diagnostic ones included) is printed once to stdout after the
  live view closes, at Vitest's close, because the Ink frame commits at the
  terminal event and never moves. When `kit.config.githubActions` is
  `true` it appends a GitHub Actions summary payload. Two `report`-target
  outputs are always appended, regardless of console mode.

The two-kit model — a neutral run-start kit for factory invocation, a
post-run health-aware kit for `render` — is the reporter contract itself; see
[the reporter contract interface](../interfaces/reporter-contract.md). The
plugin half of the lifecycle (constructing both kits, invoking the factory,
routing `RenderedOutput[]` by target) is documented in
[the plugin module](plugin.md).

## Report files

`render` always appends two `target: "report"` outputs at the end of its
result, independent of console mode — they are the machine-facing artifact,
not a reflection of what the terminal shows[^reporter-default]:

- **`run.json`** — `{ $schema, schemaVersion: 1, generatedAt, reports,
  runDiagnostics? }` (the last only when the input carries it), built `satisfies RunReportFile` so a shape change fails to typecheck
  against the published contract.
- **`summary.md`** — the same markdown built for the GitHub step summary.
  Both list unhandled errors, as does the `::group::` log
  (`src/unhandledErrors.ts`); a run that errored before collecting a test
  says so in place of the totals table.

Every section of that markdown is a kit `Doc` rendered through
`Render.markdown`[^reporter-default]:

- **Totals** — a `Doc.countsTable` with `labelHeader: "Project"` and
  `durationHeader: "Duration"`; each row carries four `Doc.counter`s
  (`Passed`, `Failed`, `Timed out`, `Skipped`, zeros shown), plus a
  `totalRow: Doc.strong("Total")` when there is more than one project.
- **Classifications** — a kit table.
- **Coverage** — the `Coverage targets:` verdict line (the sdk's
  `coverageVerdict` and `formatCoverageVerdict` over the first report that
  carries coverage, since coverage is run-level), then, when files are below
  target, a table capped at ten rows with a `(+N more not shown)` overflow
  line; each path cell is a `Doc.file`, shown through the context's
  `displayPath` and never linked. The section is omitted when there is
  neither a verdict line nor a file below target. A missed target is
  reported here and never fails the run ([Decision
  91](../decisions/91-coverage-target-verdict.md)).
- **Trend** — `Doc.heading` plus `Doc.lines`, so each line but the last
  ends in a GFM hard break (a trailing `\`) and a strict GFM reader
  cannot fold them into one paragraph.

Durations in the GFM summary's per-project table go through
`@vitest-agent/ui`'s `formatDisplayDuration` (the kit's `Fmt.duration`), so
the table and the console print a duration the same way[^reporter-default].
`__test__/summary.golden.test.ts` pins the GFM step summary, `summary.md`,
the `::group::` log block, and the agent-mode stdout byte-for-byte under
`__test__/snapshots/`, so a change to a shared primitive (duration,
percent, glyph) lands as a reviewed snapshot diff.

Writing, scope resolution, filename validation and flushing all live in the
plugin; this package only names a file and hands over a string. See
[the report-files interface](../interfaces/report-files.md).

## The `stream` live view

`stream` mode draws the agent-shaped `StreamApp` Ink component from
`@vitest-agent/ui/ink`, laid out by run shape, through the kit's `CliUi.liveDetached`
(`@effected/cli-kit/ui`). The kit owns the mount, the animation tick, the
height clamp (a frame is cut to `rows - 1`), the degrade path, and the
teardown; this package supplies the options and owns the lifetime
around them[^reporter-live-view]:

- `liveViewOptions` folds events with `reduceRenderState` from
  `initialRenderState`, draws through `CliUi.lazyView` over
  `streamView.ts`, which renders `StreamApp` with the kit's `frame` as the
  spinner index (`nowMs = frame * SPINNER_FRAME_MS`), and declares the run
  boundaries: `isStart` is `RunStarted`, `isTerminal` is `RunFinished` or
  `RunTimedOut`, and `begins` also joins a run already under way (an
  event that folds the state out of `idle`). Post-run events
  (`CoverageReady`, `TrendComputed`, …) leave the phase alone, so they
  never begin a second run. `tickMillis` is `SPINNER_FRAME_MS`.
- `mode: "owned"`, not `hosted`, plus a `final` option: when the run is
  not interactive (piped, CI) nothing is mounted and `render` is never
  called; instead each run's `final` document is written once to stdout
  (once per run in watch mode), since `stream` mode emits nothing from the
  reporter's own `render`. `final` is the plain report `renderAgent` builds
  from the same `RenderState` (header, failures, modules, coverage,
  suggested actions), split into one `Doc.line(line, { wrap: false })` per
  report line, so a `vitest run | cat` gets readable text rather than an
  Ink frame flattened to a string.
- `render` is `CliUi.lazyView(() => import("./streamView.js"))`, so React
  and Ink load when a run first mounts its frame. An agent, CI or piped
  run prints the `final` document and never loads them. This was declined
  earlier because `@vitest-agent/ui`'s single entry loaded Ink whatever the
  reporter deferred. Issue 562 moved ui's Ink half behind the
  `@vitest-agent/ui/ink` subpath, and the lazy view now pays: importing this
  package went from 1051 modules (76 of them React or Ink) to 481 with none
  ([Measurement: reporter and ui import module
  counts](../measurements/reporter-import-module-counts.md), [Decision
  78](../decisions/78-ink-half-behind-a-ui-subpath-and-lazy-reporter-views.md)).
  `__test__/boundaries.test.ts` pins it: only the two view modules may
  import `ink`, `react` or `@vitest-agent/ui/ink`, and `import(` appears
  only in `liveView.ts` and `defaultReporter.ts`[^reporter-boundaries].
- At the terminal event the kit commits the final frame to scrollback by
  unmounting; the screen is never cleared, and a watch rerun mounts afresh
  below it.
- `LiveViewEnv` is `CliEnv.layer()` over `NodeServices`, typed
  `Layer<CliTheme | TerminalEnv>`: it builds the `CliTheme` (glyphs
  `auto`, so `TERM=dumb` draws ASCII) and the `TerminalEnv` the
  report-time render reads its width from, and decides interactivity (a human audience with a TTY on stdin and stdout). Neither
  this package nor ui reads `TERM`.
- `startLiveView(channel)` hands the channel to the kit's
  `CliUi.liveDetached` (`events: channel`), which subscribes synchronously
  (before the factory returns, so the first `RunStarted` is seen) and runs
  the view outside Effect for the reporter's whole life. The view's
  `render` is `Effect.map(resolveFileLink, streamRender)`, so the
  file-link writer is resolved once under the view's own environment.
  `startLiveView` returns the kit's `DetachedLive` handle. Its `close`
  folds every message still queued in the subscription, commits the last
  run, then releases the view; it is idempotent and never rejects, and a
  view that died of anything but an interrupt is logged as a warning. It
  never relies on `PubSub.shutdown` to end the stream, because Effect's
  shutdown drops unpulled messages. The plugin calls it at Vitest's
  close, before shutting the channel down — never at `onTestRunEnd`,
  which fires on every watch rerun.
- The handle's `printAbove` is what `DefaultVitestAgentReporter` exposes
  as the reporter contract's optional `printStrayLine`, in `stream` mode
  only. It prints each stray line (bytes a test process wrote straight to
  the terminal, routed by the plugin's stray-output capture) above the
  mounted frame and returns `true` only while a run's frame is mounted. A
  line written under the frame is what strands a copy of the frame's
  first line on the next redraw ([Incident: stranded live-view
  headers](../incidents/2026-10-07-stranded-live-view-headers.md)). It
  returns `false` and writes nothing (the plugin writes the line itself)
  before the view is up, between runs, when the view is not interactive
  (it never mounts), and after `close` is called. The `final` document and
  `StreamApp`'s last frame both end with the run's stray-output note when
  `RenderState.strayOutput` is set ([Decision
  79](../decisions/79-capture-stray-output-at-vitest-logger-streams.md)).

`renderHumanStringForReport` loads `humanReport.ts` with
`await import("./humanReport.js")`, the package's second sanctioned
dynamic import. `renderInkReport` builds the element through
`dispatchInk` from `@vitest-agent/ui/ink`, not the bare
`inkDispatcherTable`, so the report gets the same notes the agent path's
`dispatch` appends (the scoped-coverage note and the stray-output note),
and renders it through Ink's `renderToString` inside
`<UiProvider value={CliUi.context}>` (resolved over `LiveViewEnv`),
because the ui components read glyphs from the kit's `useGlyphs()`, which
throws outside a provider. A cell with no Ink half falls back to the agent
string[^reporter-human-report]. The layout width is the caller's `width`
when given, else `TerminalEnv.width(80)`: stdout's columns, then the
`COLUMNS` variable, then 80, which is what a non-TTY run gets (issue 546;
it was a fixed 80 before).

See [the end-of-run-rendering limitation](../limitations/end-of-run-rendering.md)
for what the live view buys and what it does not.

## Building a custom reporter

The contract is a synchronous `render(input, kit) -> RenderedOutput[]`. No
Vitest-API awareness, no I/O, no Effect requirement — a no-op reporter is one
line: `() => ({ render: () => [] })`. A custom factory that wants live
painting subscribes to `kit.runEvents` at factory-invocation time and drives
its own renderer off the stream; a factory that only wants the final frame
ignores `runEvents` and implements `render`. `DefaultVitestAgentReporter` is
the comprehensive worked example for both — it branches on every
`consoleMode`, dispatches through the matrix, and owns the live view — a
strong "follow our system cleanly" reference rather than a minimal starting
point. See [the reporter contract interface](../interfaces/reporter-contract.md).

## Why the separation from `@vitest-agent/ui` stays

`@vitest-agent/ui` is the pure rendering-primitives layer; this package is
the default reporter and the reference package. `ui` has exactly one
consumer today, which on its own would argue for merging the two packages.
The deciding factor against merging is a planned MCP triage-dashboard app: a
React-based MCP app would consume `ui`'s rendering primitives directly, and
keeping `ui` separate avoids a merge-then-resplit churn when that app lands.
See [Decision 34](../decisions/34-plugin-reporter-split.md).

## CURRENT_REPORTER_VERSION

`packages/reporter/src/index.ts:68` exports `CURRENT_REPORTER_VERSION`,
inlined from the package's own `version` field at build time, as public API
for version introspection by downstream tooling. Nothing in this repository
imports it internally — the cross-package lockstep-version check that once
compared it against the plugin's own version constant was removed with the
move to independent per-package releases — but it stays part of the public
surface.

## Choices absorbed here

**Dual output strategy (markdown + JSON).** An LLM agent needs both
human-readable context for reasoning and machine-parseable data for
programmatic analysis. Markdown is natural for LLM reasoning; JSON enables
persistence across runs and a manifest-first read pattern. Each format
serves a distinct purpose the other cannot, which is why `render` always
emits both a console-facing dispatch string and the `run.json` / `summary.md`
report pair regardless of console mode.

**Scoped `Effect.runPromise` in the reporter lifecycle.** Vitest
instantiates the plugin's reporter class — construction is out of this
system's control — so each lifecycle hook that needs Effect services builds
a self-contained effect and runs it with `Effect.runPromise`, providing the
live layer inline rather than reaching for `ManagedRuntime`. The layer is
lightweight (SQLite plus pure services), so per-call construction is
acceptable there and avoids `ManagedRuntime` lifecycle concerns — no
resource leak, no disposal step. This differs from the MCP server, a
long-running process where per-call construction would be wasteful and which
uses `ManagedRuntime` instead. `DefaultVitestAgentReporter`'s own contract
has no Effect requirement at all — the scoped-`Effect.runPromise` pattern
lives on the plugin side of the boundary that invokes this package's
`render`, not inside it. See
[the per-call layer construction limitation](../limitations/per-call-layer-construction.md).

**One reporter per run.** Vitest calls `configureVitest` once per project,
but the plugin pushes one aggregating `AgentReporter` per Vitest run, with
no `projectFilter`, and that instance resolves this package's factory once
at run start. `render(input, kit)` therefore receives every project's
report in one call and renders them in one block: a Projects header,
per-project rows, and one Total. This is plugin-side construction; see
[`@vitest-agent/plugin`](./plugin.md).

## Limitations

- [End-of-run rendering](../limitations/end-of-run-rendering.md) — what the
  stream-mode live view does and does not paint before the run ends.
- [Per-call layer construction](../limitations/per-call-layer-construction.md)
  — the cost/benefit of the scoped-`Effect.runPromise` pattern above.
- [No standalone reporter](../limitations/no-standalone-reporter.md) — this
  package cannot be driven outside a `VitestAgentReporterFactory` invocation.
- [Stray output is not persisted or shown on CI
  surfaces](../limitations/stray-output-not-persisted-or-on-ci.md) — the
  step summary, `summary.md` and the `::group::` log omit the stray-output
  note.

[^reporter-index]: `packages/reporter/src/index.ts`
[^reporter-default]: `packages/reporter/src/defaultReporter.ts`
[^reporter-live-view]: `packages/reporter/src/liveView.ts`
[^reporter-stream-view]: `packages/reporter/src/streamView.ts`
[^reporter-human-report]: `packages/reporter/src/humanReport.ts`
[^reporter-boundaries]: `packages/reporter/__test__/boundaries.test.ts`
[^reporter-package-json]: `packages/reporter/package.json`
[^reporter-github-log]: `packages/reporter/src/githubLog.ts`
