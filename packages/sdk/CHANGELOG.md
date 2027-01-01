# @vitest-agent/sdk

## 10.1.0

### Features

- New `excerptFailureMessage` export picks the lines of a failure message worth showing in a summary: the first line, then the assertion (or the last line when none reads as one). Pass it a message free of ANSI escapes [#897][#897]

```typescript
import { excerptFailureMessage } from "@vitest-agent/sdk";

const { lines, omitted } = excerptFailureMessage(message);
// lines: the trimmed lines to show
// omitted: how many non-blank lines were left out
```

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#897]: https://github.com/spencerbeggs/vitest-agent/pull/897

## 10.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | 4.2.1 | 4.2.2 |

[#880][#880]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#880]: https://github.com/spencerbeggs/vitest-agent/pull/880

## 10.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| acorn | dependency | updated | ^8.19.0 | ^8.19.2 |

[#862][#862]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#862]: https://github.com/spencerbeggs/vitest-agent/pull/862

## 10.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | 4.2.0 | 4.2.1 |

[#844][#844]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#844]: https://github.com/spencerbeggs/vitest-agent/pull/844

## 10.0.0

### Breaking Changes

#### The `CoverageLevel` module is removed

- `CoverageLevel`, `CoverageLevelName`, `CoverageInput`, `resolveCoverageInput` and `validateCoverageConfig` are gone. They existed for the plugin's coverage level presets, which are removed: coverage targets are plain objects of numbers.

#### The `./dispatch` entry is removed

- `@vitest-agent/sdk/dispatch` existed for the sidecar binary, which is retired. `dispatch`, `injectEnv`, `exitCodeForTag` and the `DispatchIo`, `DispatchResult` and `InjectEnvInput` types are gone with it.

#### `buildEnvPrefix` and `rewriteBashCommand` are removed

- The main entry no longer exports the two command-rewriting helpers. `isVitestInvocation` and `detectVitestScripts` stay.

- To put environment assignments in front of a Vitest command, segment the command with a shell parser first: the removed helpers matched only a command that started with Vitest, so `cd pkg && vitest run` went unmatched.

### Features

#### `CoverageVerdict` judges coverage against targets

- `coverageVerdict(report)` and `coverageVerdictOfState(state.coverage)` return a `CoverageVerdict`: `met`, `missed` with each metric below its target, or `not-evaluated` with the reason (`no-coverage`, `no-targets` or `scoped`). `formatCoverageVerdict` states it in one line, and `hasNativeThreshold` says whether the project also set a native gate. A custom reporter can use them to report coverage apart from the test result.

#### The coverage event carries the targets

- The `CoverageReady` run event and `RenderState.coverage` have three new optional fields, `targets`, `filesBelowTarget` and `gated`, so a renderer can judge coverage from the render state alone. [#821][#821]

#### `isVitestInvocation` matches a local bin run by name

- `pnpm vitest`, `yarn vitest` and `bun vitest` now count as Vitest runs. `npm vitest` does not: npm has no such form. [#820][#820]

#### Coverage judged against its recorded baseline

- `coverageRegression` judges a coverage report against the baseline it carries, the highest totals its scope has recorded. It answers `held`, `regressed` with the metrics that fell, or `no-baseline`. A tolerance sets how far below the baseline a total may sit:

| Tolerance | A total passes when it reaches |
| :-- | :-- |
| `strict` | the baseline itself |
| `standard` (default) | the baseline rounded down to a whole percent |
| `lenient` | two points below that |

```ts
import { coverageRegression, formatCoverageRegression } from "@vitest-agent/sdk";

const judged = coverageRegression(report, "standard");
console.log(formatCoverageRegression(judged));
// Coverage baseline: regressed (lines 78.4% is below 80%).
```

- `judgeCoverageRegression` and `coverageBaselineFloor` do the same from bare totals, and the `CoverageRegression`, `CoverageTolerance` and `RegressedCoverageMetric` schemas describe the result. [#826][#826]

#### `run.json` says where the run executed

- The run record gains an optional `origin` object, so a record uploaded as a CI artifact describes itself once it leaves the runner.

| Field | Holds |
| :-- | :-- |
| `kind` | `ci` or `local` |
| `provider` | the CI system, for example `github-actions` |
| `runId`, `attempt`, `job` | the CI run's coordinates |
| `commit`, `ref` | the commit and the branch or tag the run tested |

- A local run writes `{ "kind": "local" }`. The published `schemas/5.0/run.json` document declares the field. `@vitest-agent/sdk` exports the `RunOrigin` schema, and `ReporterRenderInput` carries `origin` for a custom reporter.

#### Every project report names the project it is recorded under

- A report in `run.json` gains `projectKey`: the Vitest project name, or `default` for an unnamed project. A single-project run leaves `project` out, so until now its record could not say which project it belonged to. `projectKey` is always written.

- A CI job that sets `VITEST_AGENT_PERSIST=0` skips the database and still writes `.vitest/vitest-agent/run.json`, which is the file to upload. [#829][#829]

#### `RunScope` says what a run covered

- A new `RunScope` schema records what a run was asked to cover. The project filter and the tag expression are the scope, and `key` is that pair as one string: `all` for the whole suite, else `projects=<a>,<b>;tags=<expression>`. Two runs with the same projects and tag expression have the same key. Any other filter (files, a test name pattern, changed, related, a shard, last-failed, a watch rerun) is listed in `filters` and sets `repeatable` to `false`.

- `makeRunScope`, `runScopeKey`, `isWholeRun` and `formatRunScope` build, identify, test and describe a scope.

- `AgentReport` has a new optional `scope` field, and the hosted `run.json` schema has it too. [#822][#822]

#### Tag suggestions judged from a test's recorded results

- `summarizeTestSeries` folds a test's recorded results into its median and longest duration, its passes, failures and retries. `suggestTags` judges a set of them:

- A test is slow when its median duration reaches `slowThresholdMs` over at least `minRuns` timed results.

- A slow-tagged test is no longer slow only when every recorded duration is below the threshold and its file no longer runs long as a whole.

- A test is flaky when a failure follows a pass, or a pass needed a retry.

```ts
import { suggestTags } from "@vitest-agent/sdk";

const { addSlow, addFlaky, removeSlow } = suggestTags(series, { slowThresholdMs: 2000 });
```

- `RunDiagnostics` gains an optional `tagSuggestions` list, and `suggestedActionsFromRunDiagnostics` turns each entry into an `info` action. `tagSuggestionNotices` builds that list and leaves out any tag the project does not define. [#828][#828]

### Bug Fixes

#### The filtered-coverage note no longer says thresholds were skipped

- `formatScopedCoverageNote` returns `Coverage is from a filtered run (2 of 47 test files)`. The earlier text said coverage thresholds were skipped, which is no longer true: Vitest applies its native check to a filtered coverage run.

- A report for a filtered run now lists the threshold violations and glob shortfalls it has, the same as a whole run. [#823][#823]

### Documentation

- `classifyTestPath` and `TestPathVerdict` are documented as a verdict against the recommended layout, not a statement of what Vitest collects [#818][#818]

### Maintenance

- `detectNonDefaultDiscoverStrategy` is deprecated. `DiscoverStrategy` and `AgentPlugin.discover()` were removed in `@vitest-agent/plugin` 7, so no config carries the markers it looks for. It will be removed in the next major.

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#818]: https://github.com/spencerbeggs/vitest-agent/pull/818

[#820]: https://github.com/spencerbeggs/vitest-agent/pull/820

[#821]: https://github.com/spencerbeggs/vitest-agent/pull/821

[#822]: https://github.com/spencerbeggs/vitest-agent/pull/822

[#823]: https://github.com/spencerbeggs/vitest-agent/pull/823

[#826]: https://github.com/spencerbeggs/vitest-agent/pull/826

[#828]: https://github.com/spencerbeggs/vitest-agent/pull/828

[#829]: https://github.com/spencerbeggs/vitest-agent/pull/829

## 9.3.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | 4.1.7 | 4.2.0 |

## 9.3.1

### Maintenance

- Deprecated `canonicalizeGitUrl` and `gitUrlToProjectKey`. vitest-agent no longer keys a repository by them; use `@effected/git`'s `GitRemote.identity`. Both are removed at the next major.

## 9.3.0

### Features

- `test_history` defaults to the calling agent's git worktree. Every checkout of a repository shares one database, so a worktree used to see the primary checkout's runs as its own. Pass `worktree` with an absolute worktree root for another checkout, or `"all"` for every checkout. The result echoes the `worktree` it read, and older runs that recorded no worktree are always included.
- `test_history` returns at most `maxTests` tests (default 50), with tests that failed recently first. `totalTests` and `truncated` say what was left out. A call with only `project` returned every test with all its runs, about 460 KB on a large repository.
- Each history run carries the `branch` and `worktreeDir` it came from. The SDK's `TestRun` schema gains both as optional fields, and `HistoryRecord` gains an optional `totalTests`.
- `DataReader.getHistory` accepts `worktreeDir` and `maxTests`, and `getFlaky` and `getPersistentFailures` accept `worktreeDir`.

### Bug Fixes

- The reporter now records each run's git worktree root, branch, commit, dirty state and upstream in `test_runs`. Those columns existed but were always empty outside GitHub Actions.
- The plugin's PreToolUse hook passes the caller's working directory to `test_history` as well as `run_tests`, for MCP servers from 6.4.0 on.

## 9.2.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | 4.1.6 | 4.1.7 |

## 9.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | 4.1.5 | 4.1.6 |

## 9.2.0

### Features

- Add `ModuleCacheStat` and an optional `moduleCache` on `AgentReport`: how well Vitest's fs module cache served a project's run (whether `fsModuleCache` was on, the time spent transforming modules and its share of tracked time, and the cache entries written). Add `ModuleCacheEntry`, an optional `moduleCache` list on `RunFinished` and `RenderState`, and the `formatModuleCacheLine`, `formatModuleCacheLines` and `describeModuleCache` formatters. `ProjectSummary` is unchanged. The published run report schema gains the optional field.

* Add `TraceStep` and an optional `traceSteps` list on `ReportError`, plus `normalizeTraceSteps`, which turns a test's `internal:browserTrace` artifacts into the failed attempt's last ten steps (merged ranges, `vitest:` prefix removed, `onAfterRetryTask` dropped). The published run report schema gains the optional field. `buildAgentReport` attaches the steps to a failed test's first error and accepts a `root` option.

## 9.1.0

### Features

- New export `finalAttemptErrors(testCase)` returns the errors of the attempt that decided a test's outcome: none for a test that passed or was skipped, and the last failing attempt's errors for a failed test, read from Vitest 5.1's `TestCase.attempts()`.
- `VitestTestCase` gains an optional `attempts()`, and `VitestTestDiagnostic` gains optional `retryCount` and `repeatCount`.

### Bug Fixes

- `buildAgentReport` reports a failed retried or repeated test with the deciding attempt's errors instead of every error accumulated across attempts.
- `isTimeoutError` detects around-hook timeouts ("hook timed out after N ms") and matches only Vitest's `TestTimeoutError` and `HookTimeoutError` by name, so user errors such as "Request timed out after 500ms" or an `AbortSignal.timeout` `TimeoutError` are no longer counted as test timeouts.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | 4.1.4 | 4.1.5 |

## 9.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | 4.1.3 | 4.1.4 |

## 9.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | ~4.1.2 | 4.1.3 |

[#701][#701]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#701]: https://github.com/spencerbeggs/vitest-agent/pull/701

## 9.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | ~4.1.1 | ~4.1.2 |

[#686][#686]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#686]: https://github.com/spencerbeggs/vitest-agent/pull/686

## 9.0.2

### Bug Fixes

- `coerceErrorText` now renders `Error` instances, cycles, bigints, and symbols properly, so the error text stored for such values changes.
- `DataStoreError` and the project-identity errors expose `message` through a getter, so `JSON.stringify` of these errors no longer includes `message`.
- The `inject-env` prefix now only splices UUID-shaped ids. [#683][#683]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | ^4.0.7 | ~4.1.1 |

[#683][#683]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#683]: https://github.com/spencerbeggs/vitest-agent/pull/683

## 9.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | ^4.0.6 | ^4.0.7 |

[#665][#665]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#665]: https://github.com/spencerbeggs/vitest-agent/pull/665

## 9.0.0

### Breaking Changes

- The sdk no longer exports helpers that nothing consumed or that the engine and the `@effected` kit now own.

- Removed `probeHostMetadata` and its types. The host metadata probe now lives in `@vitest-agent/engine` as `probeHostMetadataFromEnv`.

- Removed `compressLines` and `normalizeWorkspaceKey`; the engine and the kit own these now and the sdk exports nothing in their place.

- Removed `formatGfm`, `safeFilename`, `detectPackageManager`, `getRunCommand`, `formatConsoleMarkdown` and the rest of the console-markdown formatter.

- Removed `formatFatalError`; it now ships from `@vitest-agent/engine`.

- To migrate, import `formatFatalError` and `probeHostMetadataFromEnv` from `@vitest-agent/engine`. For the other removed helpers, drop the import or copy the helper into your own code; `stripAnsi` is still exported.

### Features

- Added `VITEST_CONFIG_FILES`, the single list of Vitest and Vite config filenames that the cli and mcp packages now share. [#659][#659]

#### Run diagnostics in the agent report

- Adds the `RunDiagnostics` schema family so performance hints, post-run timing, and persistence status travel with a run instead of being lost when the plugin owns stdout (#544).

- `RunDiagnostics` carries `performanceHints` (kinds `environment`, `import`, `transform`, `isolate`), optional `postRun` timing (`persistMs`, `coverageScanMs`, `totalMs`), and optional `persistence` status

- `RunReportFile` (`run.json`) gains an optional `runDiagnostics` field; `schemaVersion` stays `1`, and the published `schemas/5.0/run.json` is updated

- `ReporterRenderInput` gains an optional `runDiagnostics` so custom reporters can render the same data

- New `suggestedActionsFromRunDiagnostics()` maps diagnostics to suggested actions: a persistence failure ("Results were not saved"), slow post-run work, then one info action per hint

- New `isPostRunSlow()` and the `POST_RUN_SLOW_MS`, `POST_RUN_SLOW_SHARE`, and `POST_RUN_SLOW_MIN_MS` constants define "slow" (5s total, or at least 1s and 10% of Vitest's duration) [#657][#657]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#657]: https://github.com/spencerbeggs/vitest-agent/pull/657

[#659]: https://github.com/spencerbeggs/vitest-agent/pull/659

## 8.0.0

### Breaking Changes

- File links now flow through a single optional `CellOptions.link` writer (typed by the new `FileLinkTarget`) instead of ad-hoc OSC 8 escapes inside the dispatcher.

- Removed exports and fields:

- `CellOptions.noColor` and `CellOptions.osc8`

- `ReporterKit.stdOsc8`

- the `osc8` function and the `Osc8Options` type

- Migration: renderers that emitted hyperlinks through `osc8` should supply a `link` writer on `CellOptions`; dropping `noColor` and `osc8` needs no replacement, since the link writer decides whether a link is emitted at all.

#### Published run.json schema emits plain numbers

- `schemas/5.0/run.json` no longer carries the `"Infinity"` / `"NaN"` string arms on numeric fields. Non-finite values now fail decode, so producers must send finite numbers. The new `FiniteNumber` schema backs this.

### Features

- `ProjectIdentitySourceError`, `ProjectIdentitySource` and `ProjectIdentityError` describe a project identity that could not be read from its config
- `formatConsoleLeaksNote` renders the console-leak note shared by every output surface
- `ReporterRenderInput.suggestedActions` is a new optional field, and `RunFinished` / `RenderState` gain an optional `consoleLeaks` [#645][#645]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#645]: https://github.com/spencerbeggs/vitest-agent/pull/645

## 7.1.0

### Features

#### `persist` option and `ResolvedReporterConfig.persist`

- `AgentPluginOptions` gains `persist?: boolean` (default `true`): the explicit opt-out of SQLite persistence for a runner where nothing reads `data.db` back. Its TSDoc spells out what still happens with persistence off (every render, every `RunEvent`, Vitest's own threshold enforcement), what is skipped (run rows, test cases, history, coverage rows, trends, baselines), that classifications are empty and coverage carries no baseline delta without history, that `VITEST_AGENT_PERSIST` overrides it either way, and that `coverage.enabled: false` already skips persistence (UI-only mode).
- `ResolvedReporterConfig` gains an optional `persist` field so a custom reporter can tell a recorded run from an unrecorded one. The plugin always populates it; treat an absent value as `true`. [#643][#643]

* `VitestAgentConfig` gains an optional `retention` table (`RetentionConfig`): `enabled`, `keepRuns` and `maxAgeDays`, the latter two positive integers.
* `RunRetentionPolicy` — the resolved policy a `data.db` prune applies, with `RunRetentionPolicy.fromConfig(config)` (the default of `DEFAULT_KEEP_RUNS = 200` newest runs per project when the table is absent; `Option.none()` when `enabled = false`). [#643][#643]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#643]: https://github.com/spencerbeggs/vitest-agent/pull/643

## 7.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | ^4.0.5 | ^4.0.6 |

[#634][#634]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#634]: https://github.com/spencerbeggs/vitest-agent/pull/634

## 7.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | ^4.0.4 | ^4.0.5 |

[#616][#616]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#616]: https://github.com/spencerbeggs/vitest-agent/pull/616

## 7.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | ^4.0.3 | ^4.0.4 |

[#610][#610]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#610]: https://github.com/spencerbeggs/vitest-agent/pull/610

## 7.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | 4.0.2 | ^4.0.3 |

[#600][#600]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#600]: https://github.com/spencerbeggs/vitest-agent/pull/600

## 7.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | ^4.0.2 | 4.0.2 |

[#596][#596]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#596]: https://github.com/spencerbeggs/vitest-agent/pull/596

## 7.0.0

### Breaking Changes

- Removed the unused output-format selection surface. Nothing in the family read it.

- `ResolvedReporterConfig.format` (reached through `ReporterKit.config`) is gone.

- The `OutputFormat` schema and type are removed.

- Drop any `format` reads from a custom reporter's `kit.config`, and any `OutputFormat` imports.

### Features

- Added stray-output reporting, for output that tests (or child processes they start with inherited stdio) write straight to stdout or stderr.

- New `StrayOutput` and `StrayOutputSample` schemas. `AgentReport`, `RunFinished` and `RenderState` gain an optional `strayOutput` field.

- New optional reporter-contract method `VitestAgentReporter.printStrayLine?(stream, line): boolean`, so a reporter with a live view can print a captured line above its frame.

- New utils: `makeStrayOutputRecorder`, `isEscapeOnly`, `STRAY_OUTPUT_SOURCE`, `StrayOutputSource`, `readStrayOutput` and `formatStrayOutputNote`.

- The published run JSON Schema (`schemas/5.0/run.json`) gains the optional `strayOutput` property. The change is additive. [#575][#575]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| acorn | dependency | updated | ^8.18.0 | ^8.19.0 |
| effect | dependency | updated | ^4.0.0 | ^4.0.2 |

[#575][#575]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#575]: https://github.com/spencerbeggs/vitest-agent/pull/575

## 6.1.0

### Features

- The coverage report gains an optional `globShortfalls` field listing each threshold glob whose aggregate coverage (summed covered over total across the files it matches, as Vitest evaluates it) is below its metric numbers, even when every matched file passes an object `perFile`. The agent view lists each shortfall under "Glob aggregates below threshold". The default agent console output (the dispatcher threshold cells) also lists glob aggregate shortfalls and treats them as a threshold outcome, so a run whose only problem is a glob shortfall no longer renders as all-passing. Shortfalls are not persisted to SQLite and are never reported on scoped runs. [#565][#565]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#565]: https://github.com/spencerbeggs/vitest-agent/pull/565

## 6.0.0

### Breaking Changes

- Removed the unused pure formatters `TerminalFormatter`, `GfmFormatter`, `JsonFormatter`, `MarkdownFormatter`, `SilentFormatter` and `ciAnnotationsFormatter`, along with the `Formatter` and `FormatterContext` types. Their only caller was the engine's `OutputRenderer`, which nothing in production used. Reporter output is rendered by `@vitest-agent/ui` and `@effected/cli`. `RenderedOutput` is unchanged. [#557][#557]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#557]: https://github.com/spencerbeggs/vitest-agent/pull/557

## 5.2.0

### Features

- `VitestAgentReporter` gains an optional `close?: () => Promise<void>` hook. The plugin calls it once when Vitest closes (not per run, so watch mode keeps one reporter across reruns) and before the run-event channel shuts down, so a custom reporter can drain what it was published and release anything it acquired, such as a live view waiting to commit its last frame. A rejection is logged as a warning rather than failing the run. [#539][#539]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | 4.0.0-rc.118 | ^4.0.0 |

[#539][#539]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#539]: https://github.com/spencerbeggs/vitest-agent/pull/539

## 5.1.3

### Bug Fixes

- Keeps the `generatedAt` ISO-8601 `pattern` in the published run-report JSON Schema under `effect` `4.0.0-rc.118`. That release omits a pattern from generated JSON Schema unless its RegExp carries the `u` flag, which would have silently widened the published contract to any string. The pattern now carries the flag, and the emitted `schemas/5.0/run.json` is unchanged. [#514][#514]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | 4.0.0-rc.117 | 4.0.0-rc.118 |

[#514][#514]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#514]: https://github.com/spencerbeggs/vitest-agent/pull/514

## 5.1.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | 4.0.0-rc.116 | 4.0.0-rc.117 |

[#491][#491]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#491]: https://github.com/spencerbeggs/vitest-agent/pull/491

## 5.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| effect | dependency | updated | 4.0.0-rc.115 | 4.0.0-rc.116 |

[#476][#476]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#476]: https://github.com/spencerbeggs/vitest-agent/pull/476

## 5.1.0

### Bug Fixes

- fixes pnpm 12 closure issues

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 5.0.1

### Bug Fixes

- Replaced the regex-based comment stripper in `detectNonDefaultDiscoverStrategy` with a single-pass scanner, closing the CodeQL polynomial-ReDoS finding on config sources containing many `)/**` repetitions [#460][#460]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#460]: https://github.com/spencerbeggs/vitest-agent/pull/460

## 5.0.0

### Breaking Changes

- `RUN_REPORT_FILE_SCHEMA_URL` now points at a GitHub-hosted document instead of the never-live `vitest-agent.dev` URL:

```ts
import { RUN_REPORT_FILE_SCHEMA_URL } from "@vitest-agent/sdk";

// Before
// "https://vitest-agent.dev/schemas/run-report-file-1.0.0.json"

// After
console.log(RUN_REPORT_FILE_SCHEMA_URL);
// "https://raw.githubusercontent.com/spencerbeggs/vitest-agent/main/schemas/5.0/run.json"
```

- Every `run.json` file the reporter writes now stamps this new URL as its `$schema` value. The published schema document also moved on disk, so the `./schemas/*.json` subpath export resolves a new file:

```ts
// Before
require.resolve("@vitest-agent/sdk/schemas/run-report-file-1.0.0.json");

// After
require.resolve("@vitest-agent/sdk/schemas/5.0/run.json");
```

- Anyone who imported the old subpath directly, or validated `run.json` against the old URL, needs to update to the new path and URL. [#452][#452]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#452]: https://github.com/spencerbeggs/vitest-agent/pull/452

## 4.0.0

### Breaking Changes

- `@vitest-agent/sdk` is now the platform-free core of the family: Effect Schemas, the public reporter and dispatcher contracts, tagged errors, pure formatters and utils, the pure `./dispatch` entry, and `./schemas/*.json`. It has no workspace dependencies and no `node:` imports; its only runtime dependencies are `effect`, `acorn`, and `acorn-typescript`.

#### Platform code moved to `@vitest-agent/engine`

- Everything that touched SQLite, the filesystem, or the environment now lives in the new `@vitest-agent/engine` package. Import it from there:

- `services/*` (`DataStore`, `DataReader`, `Config`, `RunContext`, `ProjectIdentity`, `HistoryTracker`, and the rest) and every `*Live` / `*Test` layer under `layers/*`

- `sql/*`, `migrations/*`, and the `./testing` subpath (`makeTestLayer`, the preset factories)

- `formatTriageEffect` and `formatWrapupEffect`

- `resolveDataPath`, `ensureMigrated`, `resolveWorkspaceKey`, `resolveProjectKeyFromCwd`, `computeFailureSignature`, `deriveIdempotencyKey`

```ts
// before
import { DataStore, makeTestLayer } from "@vitest-agent/sdk";
import { resolveDataPath } from "@vitest-agent/sdk";

// after
import { DataStore, resolveDataPath } from "@vitest-agent/engine";
import { makeTestLayer } from "@vitest-agent/engine/testing";
```

#### `dispatch` and `injectEnv` take an explicit I/O object

- The pure `./dispatch` entry no longer reads `process`. Pass the working directory, environment, and a synchronous file reader:

```ts
import { readFileSync } from "node:fs";
import { dispatch } from "@vitest-agent/sdk/dispatch";

const result = await dispatch(process.argv.slice(2), {
  cwd: process.cwd(),
  env: process.env,
  readFile: (path) => readFileSync(path, "utf-8"),
});
```

- `injectEnv` accepts the same `{ cwd, env, readFile }` shape.

#### Formatter context and path helpers

- `FormatterContext` gains a required `cwd` field — the absolute project root the run executed from.

- `relativePath(filePath, cwd)` now requires `cwd` as its second argument.

- `suggestedPath` from `test-location` returns `/`-separated paths on every platform.

- `CURRENT_SDK_VERSION` is unchanged. [#420][#420]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/sql-sqlite-node | dependency | removed | 4.0.0-rc.115 | — |
| @effected/config-file | dependency | removed | ^0.8.0 | — |
| @effected/jsonc | dependency | removed | ^0.11.0 | — |
| @effected/toml | dependency | removed | ^0.7.0 | — |
| @effected/walker | dependency | removed | ^0.8.0 | — |
| @effected/workspaces | dependency | removed | ^0.21.0 | — |
| @effected/xdg | dependency | removed | ^0.5.0 | — |
| @effected/yaml | dependency | removed | ^0.15.0 | — |
| ajv | dependency | removed | ^8.20.0 | — |
| std-env | dependency | removed | ^4.2.0 | — |

[#420][#420]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#420]: https://github.com/spencerbeggs/vitest-agent/pull/420

## 3.1.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.112 | 4.0.0-rc.115 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.112 | 4.0.0-rc.115 |
| @effected/config-file | dependency | updated | ^0.7.0 | ^0.8.0 |
| @effected/jsonc | dependency | updated | ^0.9.0 | ^0.11.0 |
| @effected/toml | dependency | updated | ^0.6.0 | ^0.7.0 |
| @effected/walker | dependency | updated | ^0.7.0 | ^0.8.0 |
| @effected/workspaces | dependency | updated | ^0.20.3 | ^0.21.0 |
| @effected/xdg | dependency | updated | ^0.4.1 | ^0.5.0 |
| @effected/yaml | dependency | updated | ^0.14.0 | ^0.15.0 |
| effect | dependency | updated | 4.0.0-rc.112 | 4.0.0-rc.115 |

[#416][#416]

### Maintenance

- Regenerated the published `run-report-file-1.0.0.json` JSON Schema with `effect@4.0.0-rc.115`, whose `Schema.toJsonSchemaDocument` now emits object schemas open by default. Every struct in the document changed from `additionalProperties: false` to `additionalProperties: true`, matching how the SDK's own Effect decoders already treated unknown keys. Documents that validated before still validate; the schema no longer rejects extra properties. [#416][#416]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#416]: https://github.com/spencerbeggs/vitest-agent/pull/416

## 3.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.20.1 | ^0.20.3 |

[#409][#409]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#409]: https://github.com/spencerbeggs/vitest-agent/pull/409

## 3.1.0

### Features

- Added `BATS_FILE_GLOB_SUFFIX` (`"*.bats"`) to `utils/test-location.ts`,
  alongside `TEST_FILE_GLOB_SUFFIX`, as the single source of truth for
  the Bats shell test file naming convention. Consumed by
  `@vitest-agent/plugin`'s `isTestShapedPackage` so a package whose
  tests are Bats-only no longer trips the declined-package warning. [#402][#402]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#402]: https://github.com/spencerbeggs/vitest-agent/pull/402

## 3.0.0

### Breaking Changes

#### `RenderedOutput` is a union

- `RenderedOutput` changed from an interface to a discriminated union so the new `report` member could be added. Consumers extending or structurally matching the old interface must switch to matching one of the union's members instead.

- Replace `interface Mine extends RenderedOutput` with a union member — `Extract<RenderedOutput, { target: "stdout" }>` reproduces the old shape.

#### Run events carry annotation and artifact detail

- The `TestAnnotated` run event gained required `annotationType` and `attachments` fields, and `TestArtifactRecorded` gained a required `attachments` field. Anyone constructing these events by hand — a test double, a replayed stream, a custom dispatcher fixture — must now supply them.

- Event attachments are descriptors only: `contentType`, `path` and `byteSize`, never `body` or `bodyEncoding`. Read the stored attachment row when the bytes are needed.

### Features

#### Test annotations and test artifacts

- New `TestAnnotation`, `TestArtifact`, `TestAttachment` and `TestArtifactLocation` schemas, plus `DataStore.writeAnnotations` / `writeArtifacts` and `DataReader.getAnnotationsForTest` / `getArtifactsForTest`. Attachments are stored by reference — path, content type and byte size — with an inline body persisted only when the stored bytes stay under 64 KiB.

- New `PROJECT_MIGRATIONS` export — the full, ordered migration set for a per-project `data.db`, from both the package root and the `./testing` entry. Pass it straight to `SqliteMigrator.fromRecord` instead of assembling the record by hand, so a database opened outside the shipped layers is never left a migration behind.

- Migration `0002_test_artifacts` recreates `test_annotations` without the `notice | warning | error` constraint (a Vitest annotation type is any string), drops its inline attachment columns in favour of the existing `attachments` table, adds `test_artifacts.data` for an artifact's custom fields, and adds `attachments.byte_size`.

#### Report files

- New `report` target on `RenderedOutput` carrying a `filename` and content destined for Vitest's report scope directory, a `RunReportFile` schema describing the `run.json` envelope (`schemaVersion`, an ISO-8601 `generatedAt`, and `reports` — one `AgentReport` per Vitest project), and a `report` option on `AgentPluginOptions`.

- The `RunReportFile` contract is also published as a standalone JSON Schema at `schemas/run-report-file-1.0.0.json`, reachable via the new `./schemas/*.json` export, with `RUN_REPORT_FILE_SCHEMA_URL` pointing at the canonical hosted copy written into `run.json`'s `$schema` field.

#### `perFile` accepts a per-metric object

- `ResolvedThresholds.perFile` is now `boolean | MetricThresholds`,
  mirroring Vitest 5's widened `coverage.thresholds.perFile`. Two schemas
  are newly exported: `PerFileThresholds` (the union) and
  `PatternMetricThresholds` (the metric values a glob-pattern entry carries,
  including its own optional `perFile`). `PatternThresholds`'s second tuple
  element is now `PatternMetricThresholds`; every previously valid value
  still decodes. The widening is source-visible to TypeScript consumers:
  `const enabled: boolean = resolved.perFile` no longer compiles, so narrow
  with a `typeof resolved.perFile === "boolean"` check first.

#### `coverageTargets` glob entries accept `perFile`

- Under Vitest 5 a glob-scoped threshold entry no longer inherits the
  top-level `perFile`, so `CoverageTargets` glob-pattern entries now accept
  their own. A top-level `perFile` is still rejected — that belongs on
  `coverage.thresholds.perFile` — and the `PERFILE_ON_TARGETS` diagnostic
  was reworded to say so and narrowed so it no longer fires on a legitimate
  per-glob setting.

### Bug Fixes

- A duplicate test title no longer aborts history persistence for the run. [#380][#380]

### Tests

- The shared test-layer presets record `vitestVersion: "5.0.0"`. [#380][#380]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/schemastore | devDependency | added | — | 0.6.0 |
| tsx | devDependency | added | — | 4.23.13 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#380]: https://github.com/spencerbeggs/vitest-agent/pull/380

## 2.5.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.109 | 4.0.0-rc.112 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.109 | 4.0.0-rc.112 |
| @effected/config-file | dependency | updated | ^0.5.2 | ^0.6.0 |
| @effected/jsonc | dependency | updated | ^0.8.1 | ^0.9.0 |
| @effected/toml | dependency | updated | ^0.5.0 | ^0.6.0 |
| @effected/walker | dependency | updated | ^0.5.0 | ^0.6.0 |
| @effected/workspaces | dependency | updated | ^0.19.0 | ^0.20.0 |
| @effected/xdg | dependency | updated | ^0.3.0 | ^0.4.0 |
| @effected/yaml | dependency | updated | ^0.12.0 | ^0.13.0 |
| effect | dependency | updated | 4.0.0-rc.109 | 4.0.0-rc.112 |

[#377][#377]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#377]: https://github.com/spencerbeggs/vitest-agent/pull/377

## 2.5.0

### Features

- `DataStore.writeThresholds` / `DataStore.writeTargets` persist the resolved, enforced `coverage.thresholds` and the aspirational `coverageTargets` for a run as distinct facets alongside the ratcheted `coverage_baselines` rows (#237).
- `CoverageReport` gains `targets` and `baselines` fields (alongside the existing enforced `thresholds`) and a `totalFiles` field for rendering "N of M test files" notes.
- New `formatScopedCoverageNote(testedFileCount, totalFileCount?)` helper renders the "Coverage thresholds skipped: partial run (N of M test files)" note; the `CoverageReady` `RunEvent` variant and `RenderState.coverage` now carry `scoped` / `scopedFiles` / `totalFiles` (#160).

* `DataReader.listTddTasksForSession` gained a `walkConversation` option: when true and the session's `conversationId` is non-null, it also returns TDD tasks opened under other sessions sharing that `conversationId` — the fallback for a named-teammate or otherwise detached session whose hooks can't reach the task through the parent-session walk alone (#144).
* New `DataStore.setSessionConversationIdIfNull` backfills `sessions.conversationId` on a row that was inserted before the canonical conversation id was known; it no-ops when the row already carries a value (#144).
* New `DataReader.countRecentArtifactsInOtherSessionsOfConversation` counts artifacts recently recorded under other sessions of the same conversation — powers a new diagnostic hint in `@vitest-agent/mcp`'s `tdd_phase_transition_request` (#144).
* `SessionInput` and `SessionDetail` gained a `conversationId` field (#144).

- `ProjectSummary` gains an optional `timeoutCount` field so a project's timed-out tests can be reported separately from its plain failures (#242). [#364][#364]

* The `trg_sessions_conv_id_immutable` trigger in the canonical `0001_initial` migration now permits one null→value transition on `sessions.conversation_id`, instead of rejecting every UPDATE unconditionally. This is a pre-2.0 schema change with no migration path — reset an existing local `data.db` with `vitest-agent db reset` (#144). [#359][#359]

- `validatePhaseTransition`'s D2 evidence-binding check now accepts a run-level artifact with `suite: "bats"` (`test_case_id` is null, since there is no `test_case` row for a bats test) under the artifact's own phase-window check, instead of denying every run-level artifact outright. A run-level `vitest`-suite artifact is still denied — only bats-suite run-level artifacts can bind evidence without a specific test (#363). [#366][#366]

* `validatePhaseTransition` now denies `red→refactor`, `red.triangulate→refactor`, and `spike→refactor` with `refactor_without_passing_run` instead of letting the transition through with no evidence the behavior's implementation ever passed. `refactor` may only be entered from `green` or `green.fake-it` (#361). [#364][#364]

- `validatePhaseTransition`'s D2 evidence-binding check now keys the phase window off the cited artifact's own `phase_id` instead of the test case's first creation turn. A test first authored during `spike` and re-run inside `red` is no longer denied with `evidence_not_in_phase_window` on `red`→`green` (#245).
- `buildConsoleLeaks` now counts only console output from non-failing tests toward `total`/`byFile`. Output logged inside a failing test is excluded from the leak signal and summarized separately in the new optional `fromFailingTests` field on `ConsoleLeaks`, so a red run no longer looks like a leaking green run (#263). [#356][#356]

* New `detectNonDefaultDiscoverStrategy(source)` utility lexically detects whether a Vitest/Vite config's source text configures a non-default `DiscoverStrategy` — a custom `discoverStrategy` option, an `AgentPlugin.discover().addProject(...)` chain, or a class extending `DefaultDiscoverStrategy` / implementing `DiscoverStrategy` (#230). [#359][#359]

- `tdd_artifacts` rows gained an explicit `suite` marker (`"vitest"` \| `"bats"`, default `"vitest"`) in the canonical `0001_initial` migration, and `WriteTddArtifactInput` / `CitedArtifact` / `TddArtifactRow` gained a matching `suite` field. This is a pre-2.0 schema change with no migration path — reset an existing local `data.db` with `vitest-agent db reset` (#363).

### Bug Fixes

- The `trg_sessions_conv_id_immutable` trigger in the canonical `0001_initial` migration now permits one null→value transition on `sessions.conversation_id`, instead of rejecting every UPDATE unconditionally. This is a pre-2.0 schema change with no migration path — reset an existing local `data.db` with `vitest-agent db reset` (#144). [#359][#359]

* `validatePhaseTransition` now denies `red→refactor`, `red.triangulate→refactor`, and `spike→refactor` with `refactor_without_passing_run` instead of letting the transition through with no evidence the behavior's implementation ever passed. `refactor` may only be entered from `green` or `green.fake-it` (#361). [#364][#364]

- `validatePhaseTransition`'s D2 evidence-binding check now keys the phase window off the cited artifact's own `phase_id` instead of the test case's first creation turn. A test first authored during `spike` and re-run inside `red` is no longer denied with `evidence_not_in_phase_window` on `red`→`green` (#245).
- `buildConsoleLeaks` now counts only console output from non-failing tests toward `total`/`byFile`. Output logged inside a failing test is excluded from the leak signal and summarized separately in the new optional `fromFailingTests` field on `ConsoleLeaks`, so a red run no longer looks like a leaking green run (#263). [#356][#356]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#356]: https://github.com/spencerbeggs/vitest-agent/pull/356

[#359]: https://github.com/spencerbeggs/vitest-agent/pull/359

[#364]: https://github.com/spencerbeggs/vitest-agent/pull/364

[#366]: https://github.com/spencerbeggs/vitest-agent/pull/366

## 2.4.13

### Refactoring

- Route `resolveDataPath` directory creation through Effect `FileSystem.makeDirectory(..., { recursive: true })` so path resolution no longer uses direct `node:fs` calls inside the Effect flow. [#341][#341]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#341]: https://github.com/spencerbeggs/vitest-agent/pull/341

## 2.4.12

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/jsonc | dependency | updated | ^0.8.0 | ^0.8.1 |

[#328][#328]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#328]: https://github.com/spencerbeggs/vitest-agent/pull/328

## 2.4.11

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.18.2 | ^0.18.3 |

[#312][#312]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#312]: https://github.com/spencerbeggs/vitest-agent/pull/312

## 2.4.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/config-file | dependency | updated | ^0.5.1 | ^0.5.2 |
| @effected/jsonc | dependency | updated | ^0.7.0 | ^0.8.0 |
| @effected/workspaces | dependency | updated | ^0.18.1 | ^0.18.2 |
| @effected/yaml | dependency | updated | ^0.11.0 | ^0.12.0 |

[#294][#294]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#294]: https://github.com/spencerbeggs/vitest-agent/pull/294

## 2.4.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.18.0 | ^0.18.1 |

[#289][#289]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#289]: https://github.com/spencerbeggs/vitest-agent/pull/289

## 2.4.8

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.17.2 | ^0.18.0 | [#284][#284] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#284]: https://github.com/spencerbeggs/vitest-agent/pull/284

## 2.4.7

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/config-file | dependency | updated | ^0.5.0 | ^0.5.1 |  |
  | @effected/workspaces | dependency | updated | ^0.17.1 | ^0.17.2 |  |
  | @effected/yaml | dependency | updated | ^0.10.0 | ^0.11.0 | [#282][#282] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#282]: https://github.com/spencerbeggs/vitest-agent/pull/282

## 2.4.6

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.17.0 | ^0.17.1 | [#280][#280] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#280]: https://github.com/spencerbeggs/vitest-agent/pull/280

## 2.4.5

### Bug Fixes

- `classifyTestPath` no longer matches a helper directory name (e.g. `utils`) at any depth under `__test__/` — only a helper directory named directly beneath the test root counts as excluded. This is what the `test-location` PreToolUse hook acts on: because an "excluded" verdict makes the hook deny creating the file, the any-depth match wrongly blocked authoring a legitimate test at a nested helper-named path such as `__test__/unit/utils/parse.test.ts`.

  The wrap-up guidance string for open hypotheses no longer instructs callers to pass `validatedAt`, matching `hypothesis({ action: "validate" })` now defaulting it server-side when omitted. [#276][#276]

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#276]: https://github.com/spencerbeggs/vitest-agent/pull/276

## 2.4.4

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.16.0 | ^0.17.0 | [#272][#272] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#272]: https://github.com/spencerbeggs/vitest-agent/pull/272

## 2.4.3

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.15.1 | ^0.16.0 | [#267][#267] Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

[#267]: https://github.com/spencerbeggs/vitest-agent/pull/267

## 2.4.2

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.14.2 | ^0.15.1 | [#264][#264] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#264]: https://github.com/spencerbeggs/vitest-agent/pull/264

## 2.4.1

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.14.0 | ^0.14.2 | [#260][#260] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#260]: https://github.com/spencerbeggs/vitest-agent/pull/260

## 2.4.0

### Maintenance

- Bumps all packages to use `effect@rc.109`

### Minor Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 2.3.1

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.12.0 | ^0.13.0 | [#253][#253] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#253]: https://github.com/spencerbeggs/vitest-agent/pull/253

## 2.3.0

### Features

- `DataReader.getHistory` accepts an optional third argument, `HistoryQueryOptions`, to narrow a project's history to one test or module and cap how many runs come back per test:
  ```ts
  import type { HistoryQueryOptions } from "@vitest-agent/sdk";

  const options: HistoryQueryOptions = { modulePath: "src/foo.test.ts", limit: 10 };
  const history = await reader.getHistory("my-project", options);
  ```
  `testName` and `modulePath` narrow via exact-match SQL predicates; `limit` caps runs kept per `(module_path, full_name)` pair, most-recent-first, defaulting to 20. `HistoryQueryOptions` is exported from both the main entry point and `@vitest-agent/sdk/testing`. No SQLite schema change. [#243][#243]

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.11.2 | ^0.12.0 | [#249][#249] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

* | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/config-file | dependency | updated | ^0.3.1 | ^0.4.1 |  |
  | @effected/xdg | dependency | updated | ^0.2.0 | ^0.2.1 | [#238][#238] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#238]: https://github.com/spencerbeggs/vitest-agent/pull/238

[#243]: https://github.com/spencerbeggs/vitest-agent/pull/243

[#249]: https://github.com/spencerbeggs/vitest-agent/pull/249

## 2.2.1

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/config-file | dependency | updated | ^0.3.0 | ^0.3.1 |  |
  | @effected/workspaces | dependency | updated | ^0.11.1 | ^0.11.2 |  |
  | @effected/yaml | dependency | updated | ^0.7.0 | ^0.8.0 | [#234][#234] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#234]: https://github.com/spencerbeggs/vitest-agent/pull/234

## 2.2.0

### Features

- New `test-location` module exports the canonical test-layout rule as a pure function:
  - `classifyTestPath(workspaces, filePath)` — classifies a file path as `valid` (discoverable under a workspace's `src/` or `__test__/` directory), `excluded` (a `__test__/` helper directory — `fixtures/`, `snapshots/`, or `utils/`), or `invalid` (anywhere else), returning a `suggestedPath` for the invalid case. Returns `null` when no supplied workspace contains the path and when the path crosses a directory discovery never walks into, so callers can fail open instead of treating "no verdict" as invalid.
  - `findOwningWorkspace(workspaces, filePath)` — the deepest-containing-workspace attribution `classifyTestPath` uses, exported so callers that need to reason about a path relative to its owning package agree with the classifier about which package owns it.
  - `isTestFileName(filePathOrName)` — the extension half of the rule as a predicate.
  - `SRC_DIR`, `TEST_DIR`, `TEST_HELPER_DIRS`, `TEST_FILE_GLOB_SUFFIX`, `NON_DISCOVERABLE_DIRS` — the constants the rule is built from, also consumed by `@vitest-agent/plugin`'s discovery globs, tag-injection gate, test-file walker, and cache signature, so the layout rule has one implementation rather than one per surface.

  The layout rule is single-sourced here; two things around it are deliberately not. A nested `package.json` marks an independent unit whose tests belong to a different discovery pass, and detecting one needs a filesystem probe, so it stays outside the pure classifier — `@vitest-agent/cli`'s `agent check-test-path` applies it in the caller. And the Claude Code plugin's PreToolUse hook keeps a lexical copy of the extension list in bash as a zero-cost prefilter before it spawns anything; it delegates every judgement about location to the CLI.

  Powers the new `vitest-agent agent check-test-path` CLI subcommand and a PreToolUse hook that flags tests written to an invalid location before they ever silently go uncollected. [#228][#228]

### Minor Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#228]: https://github.com/spencerbeggs/vitest-agent/pull/228

## 2.1.0

### Features

- Exported `coerceErrorText` — coerces any unknown error-field value (message, name, diff, stack, …) into a string that is safe to persist or render. Vitest and Effect can put non-string values (arbitrary success values from `Effect.flip`, a throwing `ConfigError.message` getter) into what is typed as a string error field; this handles every case exception-safely.
- `AgentReport.summary.modules`, `RenderState.collectedModules`, and `RunEvent`'s `RunFinished.collectedModules` — new optional fields that carry the true collected-module count through the report and event pipeline, so a fully-passing run no longer reads as "0 modules"

### Bug Fixes

- `extractSqlReason`, `formatFatalError`, and `normalizeAssertionShape` no longer throw when handed a malformed error shape (a throwing `message`/`cause` getter, a non-string message) — they degrade to a placeholder string instead of crashing report generation
- `buildAgentReport` now also marks a module as failed when one of its suites — not just its tests — is in a failed state or carries its own errors. A `beforeAll`/`afterAll` hook throw is attached to the suite entity, not any individual test, and could previously leave a module reporting as fully passed even though the suite itself failed [#223][#223]

### Minor Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#223]: https://github.com/spencerbeggs/vitest-agent/pull/223

## 2.0.16

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.11.0 | ^0.11.1 | [#221][#221] Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

[#221]: https://github.com/spencerbeggs/vitest-agent/pull/221

## 2.0.15

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effect/platform-node | dependency | updated | 4.0.0-beta.101 | 4.0.0-beta.107 |  |
  | @effect/sql-sqlite-node | dependency | updated | 4.0.0-beta.101 | 4.0.0-beta.107 |  |
  | @effected/config-file | dependency | updated | ^0.2.1 | ^0.3.0 |  |
  | @effected/jsonc | dependency | updated | ^0.5.2 | ^0.6.0 |  |
  | @effected/toml | dependency | updated | ^0.3.2 | ^0.4.0 |  |
  | @effected/walker | dependency | updated | ^0.3.4 | ^0.4.0 |  |
  | @effected/workspaces | dependency | updated | ^0.10.2 | ^0.11.0 |  |
  | @effected/xdg | dependency | updated | ^0.1.10 | ^0.2.0 |  |
  | @effected/yaml | dependency | updated | ^0.6.1 | ^0.7.0 |  |
  | effect | dependency | updated | 4.0.0-beta.101 | 4.0.0-beta.107 | [#219][#219] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#219]: https://github.com/spencerbeggs/vitest-agent/pull/219

## 2.0.14

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.9.4 | ^0.10.2 | [#215][#215] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#215]: https://github.com/spencerbeggs/vitest-agent/pull/215

## 2.0.13

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/config-file | dependency | updated | ^0.2.0 | ^0.2.1 |  |
  | @effected/jsonc | dependency | updated | ^0.5.1 | ^0.5.2 |  |
  | @effected/toml | dependency | updated | ^0.3.1 | ^0.3.2 |  |
  | @effected/walker | dependency | updated | ^0.3.3 | ^0.3.4 |  |
  | @effected/workspaces | dependency | updated | ^0.9.3 | ^0.9.4 |  |
  | @effected/xdg | dependency | updated | ^0.1.9 | ^0.1.10 |  |
  | @effected/yaml | dependency | updated | ^0.6.0 | ^0.6.1 | [#210][#210] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#210]: https://github.com/spencerbeggs/vitest-agent/pull/210

## 2.0.12

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.9.1 | ^0.9.3 | [#208][#208] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#208]: https://github.com/spencerbeggs/vitest-agent/pull/208

## 2.0.11

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | acorn | dependency | updated | ^8.17.0 | ^8.18.0 | [#205][#205] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#205]: https://github.com/spencerbeggs/vitest-agent/pull/205

## 2.0.10

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/config-file | dependency | updated | ^0.1.9 | ^0.2.0 |  |
  | @effected/walker | dependency | updated | ^0.3.2 | ^0.3.3 |  |
  | @effected/workspaces | dependency | updated | ^0.8.0 | ^0.9.1 |  |
  | @effected/xdg | dependency | updated | ^0.1.8 | ^0.1.9 | [#198][#198] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#198]: https://github.com/spencerbeggs/vitest-agent/pull/198

## 2.0.9

### Other

- Bump sdk to force rebuild sidecar packages.

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 2.0.8

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/config-file | dependency | updated | ^0.1.8 | ^0.1.9 |  |
  | @effected/workspaces | dependency | updated | ^0.6.2 | ^0.8.0 |  |
  | @effected/yaml | dependency | updated | ^0.5.1 | ^0.6.0 | [#188][#188] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#188]: https://github.com/spencerbeggs/vitest-agent/pull/188

## 2.0.7

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effect/platform-node | dependency | updated | 4.0.0-beta.99 | 4.0.0-beta.101 |  |
  | @effect/sql-sqlite-node | dependency | updated | 4.0.0-beta.99 | 4.0.0-beta.101 |  |
  | @effected/config-file | dependency | updated | ^0.1.7 | ^0.1.8 |  |
  | @effected/jsonc | dependency | updated | ^0.5.0 | ^0.5.1 |  |
  | @effected/toml | dependency | updated | ^0.3.0 | ^0.3.1 |  |
  | @effected/walker | dependency | updated | ^0.3.1 | ^0.3.2 |  |
  | @effected/workspaces | dependency | updated | ^0.6.1 | ^0.6.2 |  |
  | @effected/xdg | dependency | updated | ^0.1.7 | ^0.1.8 |  |
  | @effected/yaml | dependency | updated | ^0.5.0 | ^0.5.1 |  |
  | effect | dependency | updated | 4.0.0-beta.99 | 4.0.0-beta.101 | [#185][#185] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#185]: https://github.com/spencerbeggs/vitest-agent/pull/185

## 2.0.6

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.6.0 | ^0.6.1 | [#181][#181] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#181]: https://github.com/spencerbeggs/vitest-agent/pull/181

## 2.0.5

### Bug Fixes

- Added `DataReader.getSessionByTddTaskId`, resolving the session a TDD task was opened under. Powers the MCP `hypothesis` tool's deterministic session binding by `tddTaskId`. [#177][#177]

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#177]: https://github.com/spencerbeggs/vitest-agent/pull/177

## 2.0.4

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.5.2 | ^0.6.0 | [#173][#173] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#173]: https://github.com/spencerbeggs/vitest-agent/pull/173

## 2.0.3

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/config-file | dependency | updated | ^0.1.4 | ^0.1.7 |  |
  | @effected/jsonc | dependency | updated | ^0.4.0 | ^0.5.0 |  |
  | @effected/toml | dependency | updated | ^0.2.0 | ^0.3.0 |  |
  | @effected/walker | dependency | updated | ^0.2.2 | ^0.3.1 |  |
  | @effected/workspaces | dependency | updated | ^0.4.1 | ^0.5.2 |  |
  | @effected/xdg | dependency | updated | ^0.1.4 | ^0.1.7 |  |
  | @effected/yaml | dependency | updated | ^0.4.0 | ^0.5.0 | [#170][#170] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#170]: https://github.com/spencerbeggs/vitest-agent/pull/170

## 2.0.2

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effect/platform-node | dependency | updated | 4.0.0-beta.98 | 4.0.0-beta.99 |  |
  | @effect/sql-sqlite-node | dependency | updated | 4.0.0-beta.98 | 4.0.0-beta.99 |  |
  | effect | dependency | updated | 4.0.0-beta.98 | 4.0.0-beta.99 | Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

* | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/config-file | dependency | updated | ^0.1.3 | ^0.1.4 |  |
  | @effected/jsonc | dependency | updated | ^0.3.0 | ^0.4.0 |  |
  | @effected/toml | dependency | updated | ^0.1.0 | ^0.2.0 |  |
  | @effected/walker | dependency | updated | ^0.2.1 | ^0.2.2 |  |
  | @effected/workspaces | dependency | updated | ^0.4.0 | ^0.4.1 |  |
  | @effected/xdg | dependency | updated | ^0.1.3 | ^0.1.4 |  |
  | @effected/yaml | dependency | updated | ^0.3.1 | ^0.4.0 | [#168][#168] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#168]: https://github.com/spencerbeggs/vitest-agent/pull/168

## 2.0.1

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/config-file | dependency | updated | ^0.1.2 | ^0.1.3 |  |
  | @effected/jsonc | dependency | updated | ^0.2.0 | ^0.3.0 |  |
  | @effected/workspaces | dependency | updated | ^0.3.1 | ^0.4.0 |  |
  | @effected/xdg | dependency | updated | ^0.1.2 | ^0.1.3 |  |
  | @effected/yaml | dependency | updated | ^0.3.0 | ^0.3.1 | [#164][#164] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#164]: https://github.com/spencerbeggs/vitest-agent/pull/164

## 2.0.0

### Breaking Changes

- ### Effect v4 runtime
  `@vitest-agent/sdk` now runs on Effect v4 (`effect@4.0.0-beta.98`). Consumers embedding the SDK's schemas, services, or layers directly must upgrade to Effect v4 — the v3 API surface (`Effect.catchAll`, `Schema.annotations`, etc.) is no longer compatible.
  ### SQLite driver moved to node:sqlite
  The data layer moved from `better-sqlite3` to Node's built-in `node:sqlite`, via `effect/unstable/sql` and `@effect/sql-sqlite-node`. `better-sqlite3` is no longer a dependency anywhere in the family. This raises the effective Node requirement to `>=24.11.0`.
  ### XDG, config-file, and workspace resolution now use `@effected/*`
  `xdg-effect`, `config-file-effect`, and `workspaces-effect` are replaced by the `@effected` kit (`@effected/xdg`, `@effected/config-file`, `@effected/workspaces`, plus their `@effected/jsonc`, `@effected/toml`, `@effected/yaml`, and `@effected/walker` building blocks). `WorkspaceRootNotFoundError`'s shape changed: the free-form `reason: string` field is replaced by `markers: ReadonlyArray<string>`.

  **Workspace-root discovery no longer treats a bare `.git` directory as a workspace boundary.** A single-package repo with no `pnpm-workspace.yaml` and no `package.json#workspaces` field now fails `WorkspaceRootNotFoundError` where it previously resolved via `.git`. Whether to add a `.git` fallback is still under discussion — treat this as a known caveat rather than a settled design decision.
  ### SQL error unwrapping walks the full cause chain
  `extractSqlReason` now walks the entire `cause` chain instead of unwrapping a single level. The `node:sqlite` driver commonly nests two wrapper errors, and the previous one-level unwrap surfaced the generic "Failed to execute statement" message instead of the real SQLite reason (e.g. "UNIQUE constraint failed: ...").

### Features

- New `countSuiteFailures(report)` utility — counts suite-level (collection/load) failures that `report.summary.failed` does not capture, so downstream reporters can fold them into failure totals.

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | :-- | :-- | :-- | :-- | :-- | --- |
  | @effect/cluster | dependency | removed | 0.59.0 | — |  |
  | @effect/experimental | dependency | removed | 0.60.0 | — |  |
  | @effect/platform | dependency | removed | 0.96.3 | — |  |
  | @effect/platform-node | dependency | updated | 0.107.0 | 4.0.0-beta.98 |  |
  | @effect/rpc | dependency | removed | 0.75.1 | — |  |
  | @effect/sql | dependency | removed | 0.51.1 | — |  |
  | @effect/sql-sqlite-node | dependency | updated | 0.52.0 | 4.0.0-beta.98 |  |
  | @effect/workflow | dependency | removed | 0.18.2 | — |  |
  | @effected/config-file | dependency | added | — | 0.1.2 |  |
  | @effected/jsonc | dependency | added | — | 0.2.0 |  |
  | @effected/toml | dependency | added | — | 0.1.0 |  |
  | @effected/walker | dependency | added | — | 0.2.1 |  |
  | @effected/workspaces | dependency | added | — | 0.3.1 |  |
  | @effected/xdg | dependency | added | — | 0.1.2 |  |
  | @effected/yaml | dependency | added | — | 0.3.0 |  |
  | @types/acorn | dependency | removed | 6.0.4 | — |  |
  | config-file-effect | dependency | removed | 0.3.0 | — |  |
  | effect | dependency | updated | 3.22.0 | 4.0.0-beta.98 |  |
  | workspaces-effect | dependency | removed | 2.1.0 | — |  |
  | xdg-effect | dependency | removed | 2.1.1 | — | [#161][#161] Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

[#161]: https://github.com/spencerbeggs/vitest-agent/pull/161

## 1.3.4

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | workspaces-effect | dependency | updated | ^2.0.3 | ^2.1.0 | [#153][#153] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#153]: https://github.com/spencerbeggs/vitest-agent/pull/153

## 1.3.3

### Bug Fixes

- `writeBaselines` now skips non-finite metric values (e.g. `NaN` produced by ratchet math over an empty coverage run) instead of binding them as SQL `NULL`, which tripped the `NOT NULL` constraint on `coverage_baselines.value` (#130) [#141][#141]

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#141]: https://github.com/spencerbeggs/vitest-agent/pull/141

## 1.3.2

### Bug Fixes

- Completed the transitive Effect peer closure so no `@effect` peer resolution escapes to the consuming workspace's importer. Previously a consumer workspace that also contained an effect v4 beta project could have its package manager auto-install the v4 beta into the v3 stack, crashing at runtime with module-not-found errors.

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effect/experimental | dependency | added | — | ^0.60.0 |  |
  | @effect/workflow | dependency | added | — | ^0.18.2 |  |
  | @effect/printer | dependency | added | — | ^0.49.0 |  |
  | @effect/printer-ansi | dependency | added | — | ^0.49.0 |  |
  | @effect/typeclass | dependency | added | — | ^0.40.0 | [#128][#128] Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

[#128]: https://github.com/spencerbeggs/vitest-agent/pull/128

## 1.3.1

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | workspaces-effect | dependency | updated | ^1.3.0 | ^2.0.2 | Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

## 1.3.0

### Features

- [`45529da`](https://github.com/spencerbeggs/vitest-agent/commit/45529da0b14ea7f828dce0fec941b166cac1bdb5) `TestHistory` schema and the `FlakyTest` / `PersistentFailure` interfaces gain a `modulePath` field
- Exported `historyKey` from `HistoryTracker` — builds the composite `(modulePath, fullName)` key so consumers can key their own lookup maps consistently
- `DataStore.writeHistory` gains a required `modulePath` parameter. Custom reporters or scripts that call `writeHistory` directly need to pass the test module's path:

```ts
// before
yield * store.writeHistory(project, fullName, runId, timestamp, state);

// after
yield *
  store.writeHistory(project, fullName, modulePath, runId, timestamp, state);
```

Pre-2.0 note: this changes the `test_history` table shape. Delete your local `data.db` after upgrading (standing pre-2.0 policy — no incremental migration was written).

### Bug Fixes

- [`45529da`](https://github.com/spencerbeggs/vitest-agent/commit/45529da0b14ea7f828dce0fec941b166cac1bdb5) Test history is now keyed by file, not just by test name. Previously `test_history` rows were identified by `(project, fullName, timestamp)`, so two test files that happened to share a `describe > it` name collided on write (`UNIQUE constraint failed: test_history`) and were conflated on read — flaky/persistent/recovered detection could merge two unrelated tests into one series, potentially hiding a real persistent failure behind a same-named passing test in another file.

* Added a `modulePath` column; history identity is now `(project, modulePath, fullName, timestamp)` end to end

### Dependencies

- [`45529da`](https://github.com/spencerbeggs/vitest-agent/commit/45529da0b14ea7f828dce0fec941b166cac1bdb5) \| Dependency \| Type \| Action \| From \| To \|
  \| ------------------ \| ---------- \| ------- \| ------ \| ------ \|
  \| config-file-effect \| dependency \| updated \| ^0.2.3 \| ^0.3.0 \|
  \| workspaces-effect \| dependency \| updated \| ^1.2.0 \| ^1.3.0 \|
  \| xdg-effect \| dependency \| updated \| ^2.0.1 \| ^2.1.0 \|

## 1.2.0

### Features

- [`813cf45`](https://github.com/spencerbeggs/vitest-agent/commit/813cf45cb9a8809c1766640d5e20669f1b77a251) Adds phase-transition support for triangulation batches, where a single implementation satisfies several behaviors and only the first produces its own failing run (#115).

* `requiredArtifactForTransition` now requires a `test_failed_run` for `red.triangulate→green` (previously accepted with no evidence at all) — a triangulation batch must still point at a real failing run, just not necessarily the requested behavior's own.
* `validatePhaseTransition` relaxes the phase-window and behavior-match binding rules specifically for `red.triangulate→green`, so a batch's shared failing run can serve as evidence for a later behavior in the same batch.
* New export `transitionEnforcesBehaviorMatch(from, to)` reports whether D2 binding rule 2 (behavior-match) applies to a transition. It is `true` only for `red→green` and `green→refactor`, and `false` for `red.triangulate→green` and `refactor→red` — letting `refactor→red` cross a behavior boundary in one step without a rebind dance.

```ts
import { transitionEnforcesBehaviorMatch } from "@vitest-agent/sdk";

transitionEnforcesBehaviorMatch("red", "green"); // true
transitionEnforcesBehaviorMatch("red.triangulate", "green"); // false
```

## 1.1.0

### Features

- [`4b4f91e`](https://github.com/spencerbeggs/vitest-agent/commit/4b4f91ec09e713cec7ffbc3464c70cfac4637e94) ### Console Leak Detection API

New public types and utilities for collecting and aggregating stray console output from a Vitest run into a structured signal.

`ConsoleLeaks` and `ConsoleLeakFile` are Effect Schema types:

```ts
import { ConsoleLeaks, ConsoleLeakFile } from "@vitest-agent/sdk";
// ConsoleLeaks: { total: number; byFile: ConsoleLeakFile[]; truncated?: boolean }
// ConsoleLeakFile: { file: string; stdout: number; stderr: number; tests?: string[]; sample?: string }
```

`buildConsoleLeaks(entries)` aggregates a `ConsoleLeakEntry[]` into a `ConsoleLeaks` signal — bucketing by file, splitting stdout/stderr counts, capturing a truncated first-line sample per file, and sorting by total writes descending. The file list is capped at 25 entries with a `truncated` flag when more are present. Returns `undefined` on a clean run so a report carries no signal when no stray console calls occurred.

`collectConsoleLeakEntries(files)` walks a `ConsoleLeakTask[]` tree (the shape returned by `vitest.state.getFiles()`) into flat `ConsoleLeakEntry` values, attributing each captured write to its enclosing file and test name.

`AgentReport` gains an optional `consoleLeaks` field typed as `ConsoleLeaks | undefined`, populated by the `run_tests` MCP tool when stray writes are detected during the run.

### Bug Fixes

- [`4b4f91e`](https://github.com/spencerbeggs/vitest-agent/commit/4b4f91ec09e713cec7ffbc3464c70cfac4637e94) `@vitest-agent/sdk/testing` now exports the 79 constituent types that appear in `DataStore` and `DataReader` method signatures — errors, schemas, and identity types that API Extractor flagged as forgotten exports from the testing entry point. Both the value and type sides of each Effect Schema const+type pair are covered. The entry point is now complete with zero new suppressions.

### Dependencies

- [`3e0cfe3`](https://github.com/spencerbeggs/vitest-agent/commit/3e0cfe38157ef21bfe1d817f557914ce79a43885) \| Dependency \| Type \| Action \| From \| To \|
  \| ------------------ \| ------------- \| ------- \| ------- \| ------ \|
  \| @savvy-web/bundler \| devDependency \| updated \| ^0.11.1 \| ^1.0.1 \|

## 1.0.1

## 1.0.0

### Features

- [`e509228`](https://github.com/spencerbeggs/vitest-agent/commit/e5092289c0f64446dddc8ad0abc25856d8d08e97) Initial stable release. Shared foundation for the family: Effect Schema data definitions, the SQLite data layer and Effect services, formatters, utilities, and the public reporter and dispatcher contracts. Schemas are re-exported for consumer use. No internal dependencies.
