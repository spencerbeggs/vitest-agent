# @vitest-agent/engine

## 4.3.0

### Features

- `DataReader.getLatestTestCaseForSession` takes an optional `{ state: "failed" }`, and the new `DataReader.getLatestInvocation` returns when the latest invocation was recorded and how it ended

### Bug Fixes

- `vitest-agent agent record test-case-turns` also prints `latestFailedTestCaseId`, `latestRunAt` and `latestRunReason`, so the agent plugin can tie a failed run to the test that failed, see a failure that a pipe hid, and ignore a command that recorded no run
- The latest test case of a session is now looked up in every project of the latest invocation. Before, a failing test was missed when another project was stored after its own [#897][#897]

* `vitest-agent db import` skips a run record's report of an error that stopped the run before any test was collected, so it adds no empty `default` project [#897][#897]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 10.0.3 | 10.1.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#897]: https://github.com/spencerbeggs/vitest-agent/pull/897

## 4.2.15

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.53.0 | 0.53.1 |
| @effected/cli-kit | dependency | updated | 0.45.0 | 0.45.1 |
| @effected/config-file | dependency | updated | 0.47.0 | 0.47.1 |
| @effected/env | dependency | updated | 0.16.0 | 0.16.1 |
| @effected/files | dependency | updated | 0.18.0 | 0.18.1 |
| @effected/git | dependency | updated | 0.51.0 | 0.51.1 |
| @effected/glob | dependency | updated | 0.28.0 | 0.28.1 |
| @effected/jsonc | dependency | updated | 0.28.0 | 0.28.1 |
| @effected/kit | dependency | updated | 0.26.0 | 0.26.1 |
| @effected/memfs | dependency | updated | 0.38.0 | 0.38.1 |
| @effected/package-json | dependency | updated | 0.38.0 | 0.38.1 |
| @effected/store | dependency | updated | 0.28.0 | 0.28.1 |
| @effected/toml | dependency | updated | 0.26.0 | 0.26.1 |
| @effected/walker | dependency | updated | 0.41.0 | 0.41.1 |
| @effected/workspaces | dependency | updated | 0.54.0 | 0.54.1 |
| @effected/xdg | dependency | updated | 0.40.0 | 0.40.1 |
| @effected/yaml | dependency | updated | 0.36.0 | 0.36.1 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 4.2.14

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.52.0 | 0.53.0 |
| @effected/cli-kit | dependency | updated | 0.44.1 | 0.45.0 |
| @effected/config-file | dependency | updated | 0.46.0 | 0.47.0 |
| @effected/env | dependency | updated | 0.15.1 | 0.16.0 |
| @effected/files | dependency | updated | 0.17.0 | 0.18.0 |
| @effected/git | dependency | updated | 0.50.1 | 0.51.0 |
| @effected/glob | dependency | updated | 0.27.2 | 0.28.0 |
| @effected/jsonc | dependency | updated | 0.27.0 | 0.28.0 |
| @effected/kit | dependency | updated | 0.25.0 | 0.26.0 |
| @effected/memfs | dependency | updated | 0.37.0 | 0.38.0 |
| @effected/package-json | dependency | updated | 0.37.0 | 0.38.0 |
| @effected/store | dependency | updated | 0.27.3 | 0.28.0 |
| @effected/toml | dependency | updated | 0.25.0 | 0.26.0 |
| @effected/walker | dependency | updated | 0.40.0 | 0.41.0 |
| @effected/workspaces | dependency | updated | 0.53.9 | 0.54.0 |
| @effected/xdg | dependency | updated | 0.39.0 | 0.40.0 |
| @effected/yaml | dependency | updated | 0.35.0 | 0.36.0 |

[#885][#885]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#885]: https://github.com/spencerbeggs/vitest-agent/pull/885

## 4.2.13

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.51.1 | 0.52.0 |
| @effected/cli-kit | dependency | updated | 0.44.0 | 0.44.1 |
| @effected/config-file | dependency | updated | 0.45.0 | 0.46.0 |
| @effected/package-json | dependency | updated | 0.36.1 | 0.37.0 |
| @effected/workspaces | dependency | updated | 0.53.8 | 0.53.9 |
| @effected/xdg | dependency | updated | 0.38.0 | 0.39.0 |
| @effected/yaml | dependency | updated | 0.34.2 | 0.35.0 |

[#883][#883]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#883]: https://github.com/spencerbeggs/vitest-agent/pull/883

## 4.2.12

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.2.1 | 4.2.2 |
| @effect/sql-sqlite-node | dependency | updated | 4.2.1 | 4.2.2 |
| @effected/app | dependency | updated | 0.50.0 | 0.51.1 |
| @effected/cli-kit | dependency | updated | 0.43.0 | 0.44.0 |
| @effected/config-file | dependency | updated | 0.44.0 | 0.45.0 |
| @effected/files | dependency | updated | 0.16.0 | 0.17.0 |
| @effected/git | dependency | updated | 0.50.0 | 0.50.1 |
| @effected/package-json | dependency | updated | 0.36.0 | 0.36.1 |
| @effected/store | dependency | updated | 0.27.2 | 0.27.3 |
| @effected/walker | dependency | updated | 0.39.0 | 0.40.0 |
| @effected/workspaces | dependency | updated | 0.53.7 | 0.53.8 |
| @effected/xdg | dependency | updated | 0.37.0 | 0.38.0 |
| @vitest-agent/sdk | dependency | updated | 10.0.2 | 10.0.3 |
| effect | dependency | updated | 4.2.1 | 4.2.2 |

[#879][#879]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#879]: https://github.com/spencerbeggs/vitest-agent/pull/879

## 4.2.11

### Bug Fixes

- The search for `vitest-agent.config.toml` now stops at the repository root when `git` is not on `PATH` too. Before, it walked on to the filesystem root and could read a config file from outside the repository.

### Refactoring

- `ConfigLive` finds the repository root on disk and runs no `git`, so it no longer requires `ChildProcessSpawner`. Code that still provides one keeps working.
- The fallback project name for a recorded session comes from a size-limited read of `package.json`'s `name` field. [#874][#874]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.49.2 | 0.50.0 |
| @effected/cli-kit | dependency | updated | 0.42.3 | 0.43.0 |
| @effected/config-file | dependency | updated | 0.43.2 | 0.44.0 |
| @effected/files | dependency | updated | 0.15.1 | 0.16.0 |
| @effected/git | dependency | updated | 0.49.4 | 0.50.0 |
| @effected/glob | dependency | updated | 0.27.1 | 0.27.2 |
| @effected/memfs | dependency | updated | 0.36.0 | 0.37.0 |
| @effected/package-json | dependency | updated | 0.35.13 | 0.36.0 |
| @effected/toml | dependency | updated | 0.24.0 | 0.25.0 |
| @effected/walker | dependency | updated | 0.38.1 | 0.39.0 |
| @effected/workspaces | dependency | updated | 0.53.6 | 0.53.7 |
| @effected/xdg | dependency | updated | 0.36.2 | 0.37.0 |

[#874][#874]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#874]: https://github.com/spencerbeggs/vitest-agent/pull/874

## 4.2.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.49.1 | 0.49.2 |
| @effected/config-file | dependency | updated | 0.43.1 | 0.43.2 |
| @effected/files | dependency | updated | 0.15.0 | 0.15.1 |
| @effected/git | dependency | updated | 0.49.3 | 0.49.4 |
| @effected/package-json | dependency | updated | 0.35.12 | 0.35.13 |
| @effected/workspaces | dependency | updated | 0.53.5 | 0.53.6 |
| @effected/xdg | dependency | updated | 0.36.1 | 0.36.2 |

[#871][#871]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#871]: https://github.com/spencerbeggs/vitest-agent/pull/871

## 4.2.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.49.0 | 0.49.1 |
| @effected/cli-kit | dependency | updated | 0.42.2 | 0.42.3 |
| @effected/config-file | dependency | updated | 0.43.0 | 0.43.1 |
| @effected/files | dependency | updated | 0.14.0 | 0.15.0 |
| @effected/git | dependency | updated | 0.49.2 | 0.49.3 |
| @effected/glob | dependency | updated | 0.27.0 | 0.27.1 |
| @effected/package-json | dependency | updated | 0.35.9 | 0.35.12 |
| @effected/walker | dependency | updated | 0.38.0 | 0.38.1 |
| @effected/workspaces | dependency | updated | 0.53.2 | 0.53.5 |
| @effected/xdg | dependency | updated | 0.36.0 | 0.36.1 |

[#868][#868]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#868]: https://github.com/spencerbeggs/vitest-agent/pull/868

## 4.2.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.48.0 | 0.49.0 |
| @effected/cli-kit | dependency | updated | 0.42.0 | 0.42.2 |
| @effected/config-file | dependency | updated | 0.42.0 | 0.43.0 |
| @effected/files | dependency | updated | 0.13.0 | 0.14.0 |
| @effected/git | dependency | updated | 0.48.0 | 0.49.2 |
| @effected/kit | dependency | updated | 0.24.0 | 0.25.0 |
| @effected/memfs | dependency | updated | 0.35.0 | 0.36.0 |
| @effected/package-json | dependency | updated | 0.35.8 | 0.35.9 |
| @effected/store | dependency | updated | 0.27.1 | 0.27.2 |
| @effected/workspaces | dependency | updated | 0.52.6 | 0.53.2 |
| @effected/xdg | dependency | updated | 0.35.0 | 0.36.0 |
| @effected/yaml | dependency | updated | 0.34.1 | 0.34.2 |

[#866][#866]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#866]: https://github.com/spencerbeggs/vitest-agent/pull/866

## 4.2.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.46.0 | 0.48.0 |
| @effected/cli-kit | dependency | updated | 0.41.2 | 0.42.0 |
| @effected/config-file | dependency | updated | 0.41.0 | 0.42.0 |
| @effected/env | dependency | updated | 0.15.0 | 0.15.1 |
| @effected/git | dependency | updated | 0.46.0 | 0.48.0 |
| @effected/glob | dependency | updated | 0.26.0 | 0.27.0 |
| @effected/kit | dependency | updated | 0.22.0 | 0.24.0 |
| @effected/memfs | dependency | updated | 0.33.0 | 0.35.0 |
| @effected/package-json | dependency | updated | 0.35.5 | 0.35.8 |
| @effected/store | dependency | updated | 0.27.0 | 0.27.1 |
| @effected/walker | dependency | updated | 0.37.0 | 0.38.0 |
| @effected/workspaces | dependency | updated | 0.52.3 | 0.52.6 |
| @effected/xdg | dependency | updated | 0.34.0 | 0.35.0 |
| @effected/yaml | dependency | updated | 0.34.0 | 0.34.1 |
| @vitest-agent/sdk | dependency | updated | 10.0.1 | 10.0.2 |

[#862][#862]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#862]: https://github.com/spencerbeggs/vitest-agent/pull/862

## 4.2.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.41.1 | 0.41.2 |
| @effected/git | dependency | updated | 0.45.0 | 0.46.0 |
| @effected/package-json | dependency | updated | 0.35.4 | 0.35.5 |
| @effected/workspaces | dependency | updated | 0.52.2 | 0.52.3 |

[#856][#856]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#856]: https://github.com/spencerbeggs/vitest-agent/pull/856

## 4.2.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.45.0 | 0.46.0 |
| @effected/cli-kit | dependency | updated | 0.40.0 | 0.41.1 |
| @effected/config-file | dependency | updated | 0.40.0 | 0.41.0 |
| @effected/git | dependency | updated | 0.44.0 | 0.45.0 |
| @effected/glob | dependency | updated | 0.25.0 | 0.26.0 |
| @effected/package-json | dependency | updated | 0.35.3 | 0.35.4 |
| @effected/walker | dependency | updated | 0.36.0 | 0.37.0 |
| @effected/workspaces | dependency | updated | 0.52.0 | 0.52.2 |
| @effected/xdg | dependency | updated | 0.33.0 | 0.34.0 |

[#852][#852]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#852]: https://github.com/spencerbeggs/vitest-agent/pull/852

## 4.2.4

### Refactoring

- `ProjectIdentityLive` reads the root `package.json` through `@effected/files`'s `AtomicFile.readFileStringOption`. A missing file is still an absent source, and any other read failure is still a `ProjectIdentitySourceError` [#846][#846]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.44.0 | 0.45.0 |
| @effected/cli-kit | dependency | updated | 0.39.1 | 0.40.0 |
| @effected/config-file | dependency | updated | 0.39.0 | 0.40.0 |
| @effected/git | dependency | updated | 0.43.0 | 0.44.0 |
| @effected/kit | dependency | updated | 0.21.0 | 0.22.0 |
| @effected/memfs | dependency | updated | 0.32.0 | 0.33.0 |
| @effected/package-json | dependency | updated | 0.35.2 | 0.35.3 |
| @effected/workspaces | dependency | updated | 0.51.2 | 0.52.0 |
| @effected/xdg | dependency | updated | 0.32.0 | 0.33.0 |
| @effected/files | dependency | added | — | 0.13.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#846]: https://github.com/spencerbeggs/vitest-agent/pull/846

## 4.2.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.2.0 | 4.2.1 |
| @effect/sql-sqlite-node | dependency | updated | 4.2.0 | 4.2.1 |
| @effected/cli-kit | dependency | updated | 0.39.0 | 0.39.1 |
| @effected/kit | dependency | updated | 0.20.0 | 0.21.0 |
| @vitest-agent/sdk | dependency | updated | 10.0.0 | 10.0.1 |
| effect | dependency | updated | 4.2.0 | 4.2.1 |

[#844][#844]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#844]: https://github.com/spencerbeggs/vitest-agent/pull/844

## 4.2.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.42.0 | 0.44.0 |
| @effected/cli-kit | dependency | updated | 0.37.0 | 0.39.0 |
| @effected/config-file | dependency | updated | 0.37.0 | 0.39.0 |
| @effected/git | dependency | updated | 0.41.0 | 0.43.0 |
| @effected/kit | dependency | updated | 0.18.0 | 0.20.0 |
| @effected/package-json | dependency | updated | 0.35.0 | 0.35.2 |
| @effected/walker | dependency | updated | 0.35.0 | 0.36.0 |
| @effected/workspaces | dependency | updated | 0.51.0 | 0.51.2 |
| @effected/xdg | dependency | updated | 0.30.0 | 0.32.0 |
| @effected/yaml | dependency | updated | 0.33.0 | 0.34.0 |

[#837][#837]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#837]: https://github.com/spencerbeggs/vitest-agent/pull/837

## 4.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.41.0 | 0.42.0 |
| @effected/cli-kit | dependency | updated | 0.36.0 | 0.37.0 |
| @effected/config-file | dependency | updated | 0.36.0 | 0.37.0 |
| @effected/env | dependency | updated | 0.14.0 | 0.15.0 |
| @effected/git | dependency | updated | 0.40.0 | 0.41.0 |
| @effected/glob | dependency | updated | 0.24.0 | 0.25.0 |
| @effected/jsonc | dependency | updated | 0.26.0 | 0.27.0 |
| @effected/kit | dependency | updated | 0.17.0 | 0.18.0 |
| @effected/memfs | dependency | updated | 0.31.0 | 0.32.0 |
| @effected/package-json | dependency | updated | 0.34.0 | 0.35.0 |
| @effected/store | dependency | updated | 0.26.0 | 0.27.0 |
| @effected/toml | dependency | updated | 0.23.0 | 0.24.0 |
| @effected/walker | dependency | updated | 0.34.0 | 0.35.0 |
| @effected/workspaces | dependency | updated | 0.50.0 | 0.51.0 |
| @effected/xdg | dependency | updated | 0.29.0 | 0.30.0 |
| @effected/yaml | dependency | updated | 0.32.0 | 0.33.0 |

[#835][#835]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#835]: https://github.com/spencerbeggs/vitest-agent/pull/835

## 4.2.0

### Features

#### Coverage check and rebaseline programs

- `coverageCheckEffect` reads the newest recorded coverage of one scope and judges it against the scope's baseline and the coverage targets. Its `ok` field is what a caller turns into an exit code. `coverageRebaselineEffect` sets a scope's baseline to its newest totals, for a deliberate drop.

#### The run a coverage read came from

- `DataReader.getCoverageSource(project, scopeKey?)` returns the run `getCoverage` answers from: its id, time, scope, commit, branch and checkout. Coverage is an opt-in run, so this is often not the project's newest run. [#826][#826]

#### Coverage is stored per scope

- Migration `0010_coverage_scope` adds a `scope_key` column to `coverage_trends`, `file_coverage` and `coverage_baselines`. Existing rows are backfilled as the whole-workspace scope, `all`.

- `writeCoverage`, `writeTrends` and `writeBaselines` take an optional scope key. Each trend series is one project in one scope, with its own 50-entry window.

- `getTrends`, `getBaselines` and `getCoverage` take an optional scope key and answer for the whole workspace without one.

- `DataReader.getCoverageScopes(project)` lists the scopes a project has a trend in.

- Run retention keeps the newest coverage run of every scope, not only the newest of the project. [#823][#823]

#### Imported run records have their own tables

- Migration `0011_imported_runs` adds `imported_runs` and `imported_test_failures`. `DataStore.importRuns` writes run records from another machine into them, once per record, and keeps the newest 200 runs of each project and origin. `DataReader.getImportedHistory` answers which tests failed in them. `importRunRecordsEffect` reads the files, and `importedRunsOf` maps one record to rows.

- No reader of `test_runs` or `test_history` sees an imported run. [#829][#829]

#### `DataReader.getMainAgentForChat`

- Returns the main agent registered for a host session id, with its conversation, as an `Option`. The reporter uses it to attribute a run whose environment names the session and not the agent. [#820][#820]

```ts
const agent = yield* reader.getMainAgentForChat(chatId);
```

#### Runs record their scope

- Migration `0009_run_scope` adds five `scope_*` columns to `test_runs`. Existing full runs are backfilled as the whole-suite scope. An existing partial run keeps an empty scope key, because the filter that narrowed it was never stored.

- `TestRunInput` takes a `scope`, and `getLatestRun` and `getRunsByProject` return it.

- `DataReader.getRunScopes(project)` lists the scopes a project has runs in.

- `getHistory` takes a `scopeKey` and keeps only that scope's repeatable runs. [#822][#822]

#### `DataReader.getTestSeriesStats` reads each test's recorded statistics

- The new read returns one entry per test: durations, passes, failures, retries and the tags of its newest recorded result. `tags` is `null` when that run is no longer kept. Pass `project` to narrow it. [#828][#828]

### Bug Fixes

- `DataReader.getCoverage` now answers from a project's newest run that recorded coverage, and takes the totals and the per-file rows from that one run. Before, it read the newest run of any kind, so a run without coverage after a coverage run returned old totals with no per-file gaps.
- `DataStore.pruneRuns` never removes a project's newest coverage run, so runs without coverage cannot push it out of the retention window. [#819][#819]

#### `./testing` exports `MainAgentRef`

- The `@vitest-agent/engine/testing` entry named the `MainAgentRef` type in its `DataReader` surface without exporting it. It is exported now. [#821][#821]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.35.0 | 0.36.0 |
| @effected/env | dependency | updated | 0.13.0 | 0.14.0 |
| @vitest-agent/sdk | dependency | updated | 9.3.2 | 10.0.0 |

[#820][#820]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#819]: https://github.com/spencerbeggs/vitest-agent/pull/819

[#820]: https://github.com/spencerbeggs/vitest-agent/pull/820

[#821]: https://github.com/spencerbeggs/vitest-agent/pull/821

[#822]: https://github.com/spencerbeggs/vitest-agent/pull/822

[#823]: https://github.com/spencerbeggs/vitest-agent/pull/823

[#826]: https://github.com/spencerbeggs/vitest-agent/pull/826

[#828]: https://github.com/spencerbeggs/vitest-agent/pull/828

[#829]: https://github.com/spencerbeggs/vitest-agent/pull/829

## 4.1.0

### Features

#### `RecordError` for hook record programs

- The engine now exports `RecordError`, a tagged error (`_tag: "RecordError"`) with a `message` field. The hook record programs `recordSessionEnd`, `recordTurnEffect`, `recordTddArtifactEffect`, `recordTddArtifactByTaskIdEffect` and `dispatchRecordTddArtifactEffect` fail with it instead of a plain `Error` when their input is refused, such as an unknown or closed chat or TDD task.

- Their error channel narrows from `Error` to `DataStoreError | RecordError`, and `recordSessionStart` narrows to `DataStoreError`. Messages are unchanged and `RecordError` is still an `Error` subclass, so existing handlers keep working. You can now tell a refused input apart from a storage failure with `Effect.catchTag("RecordError", ...)`.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.7 | 4.2.0 |
| @effect/sql-sqlite-node | dependency | updated | 4.1.7 | 4.2.0 |
| @effected/app | dependency | updated | 0.40.0 | 0.41.0 |
| @effected/cli-kit | dependency | updated | 0.34.1 | 0.35.0 |
| @effected/config-file | dependency | updated | 0.35.0 | 0.36.0 |
| @effected/env | dependency | updated | 0.12.0 | 0.13.0 |
| @effected/git | dependency | updated | 0.39.0 | 0.40.0 |
| @effected/glob | dependency | updated | 0.23.2 | 0.24.0 |
| @effected/jsonc | dependency | updated | 0.25.0 | 0.26.0 |
| @effected/kit | dependency | updated | 0.16.0 | 0.17.0 |
| @effected/memfs | dependency | updated | 0.30.1 | 0.31.0 |
| @effected/package-json | dependency | updated | 0.33.3 | 0.34.0 |
| @effected/store | dependency | updated | 0.25.1 | 0.26.0 |
| @effected/toml | dependency | updated | 0.22.0 | 0.23.0 |
| @effected/walker | dependency | updated | 0.33.0 | 0.34.0 |
| @effected/workspaces | dependency | updated | 0.49.9 | 0.50.0 |
| @effected/xdg | dependency | updated | 0.28.0 | 0.29.0 |
| @effected/yaml | dependency | updated | 0.31.0 | 0.32.0 |
| @vitest-agent/sdk | dependency | updated | 9.3.1 | 9.3.2 |
| effect | dependency | updated | 4.1.7 | 4.2.0 |

## 4.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/git | dependency | updated | 0.37.0 | 0.39.0 |
| @effected/glob | dependency | updated | 0.23.1 | 0.23.2 |
| @effected/workspaces | dependency | updated | 0.49.7 | 0.49.9 |

## 4.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.39.0 | 0.40.0 |
| @effected/cli-kit | dependency | updated | 0.34.0 | 0.34.1 |
| @effected/config-file | dependency | updated | 0.34.0 | 0.35.0 |
| @effected/git | dependency | updated | 0.36.0 | 0.37.0 |
| @effected/kit | dependency | updated | 0.15.0 | 0.16.0 |
| @effected/memfs | dependency | updated | 0.30.0 | 0.30.1 |
| @effected/package-json | dependency | updated | 0.33.2 | 0.33.3 |
| @effected/toml | dependency | updated | 0.21.0 | 0.22.0 |
| @effected/workspaces | dependency | updated | 0.49.6 | 0.49.7 |
| @effected/xdg | dependency | updated | 0.27.0 | 0.28.0 |

## 4.0.0

### Breaking Changes

- Ported the engine to `@effected/git` 0.36, whose `Git.layer` resolves `FileSystem` and `Path` beside the `ChildProcessSpawner`. `RunContextLive(env)` now requires `FileSystem` and `Path` beside the spawner, `ProjectIdentityLive` requires `Path` (through `CandidateContext`), and `ConfigLive(projectDir)` and `PathResolutionLive(projectDir)` require `ChildProcessSpawner`.

- `NodePlatformLayer` (`NodeServices.layer`) supplies all three, so a program that provides it needs no change. A program that provided only `FileSystem` and `Path` to `ConfigLive` or `PathResolutionLive` must now provide a spawner too.

- `ConfigLive` no longer probes the context for an optional `Git` or spawner to cap its upward walk. It always asks `Git.repoRoot` for the ceiling. Outside a repository, or with no `git` on `PATH`, the walk still runs to the filesystem root.

### Performance

- `RunContextLive`'s `captureRunContext` now reads the branch, `HEAD`, the upstream and whether the work tree is dirty from one `Git.workTreeState` call (`git status --porcelain=v2 --branch`), where it used to make four separate git reads. `captureAgentContext`, which records no dirty flag or upstream, keeps its cheap `rev-parse` reads. The recorded values are unchanged: a detached `HEAD` still records `HEAD`, an unborn branch records no branch and no sha, and a deleted upstream still records its name.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.38.0 | 0.39.0 |
| @effected/config-file | dependency | updated | 0.33.0 | 0.34.0 |
| @effected/git | dependency | updated | 0.35.0 | 0.36.0 |
| @effected/memfs | dependency | updated | 0.29.0 | 0.30.0 |
| @effected/package-json | dependency | updated | 0.33.1 | 0.33.2 |
| @effected/toml | dependency | updated | 0.20.0 | 0.21.0 |
| @effected/workspaces | dependency | updated | 0.49.5 | 0.49.6 |
| @effected/xdg | dependency | updated | 0.26.0 | 0.27.0 |

## 3.6.0

### Features

#### Workspace keys follow the repository, not the URL spelling

- The `data.db` workspace key derived from a git remote or `package.json#repository` now comes from `@effected/git`'s `GitRemote.identity`, so every URL form of one repository resolves to one `data.db`:

- The port and the user are dropped, so a self-hosted forge's ssh and HTTPS remotes share a key.

- `www.` is dropped before github.com, gitlab.com and bitbucket.org.

- npm's repository shorthand (`owner/name`, `github:owner/name`, `gitlab:`, `bitbucket:`) keys the same repository its git remote does.

- A path is lowercased only on github.com, gitlab.com and bitbucket.org; a self-hosted forge keeps its path's case.

- A local remote (a path or a `file://` URL) falls through to the package name.

- Repositories on github.com, gitlab.com and bitbucket.org reached through ordinary HTTPS, ssh or scp URLs keep the key they had. A repository in one of the cases above resolves to a new directory, and its earlier history stays in the old `data.db`. Run `vitest-agent db path` to see the resolved location, and set `projectKey` in `vitest-agent.config.toml` to pin a key.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.36.0 | 0.38.0 |
| @effected/cli-kit | dependency | updated | 0.33.0 | 0.34.0 |
| @effected/config-file | dependency | updated | 0.31.1 | 0.33.0 |
| @effected/git | dependency | updated | 0.34.0 | 0.35.0 |
| @effected/kit | dependency | updated | 0.14.0 | 0.15.0 |
| @effected/memfs | dependency | updated | 0.28.0 | 0.29.0 |
| @effected/package-json | dependency | updated | 0.32.3 | 0.33.1 |
| @effected/walker | dependency | updated | 0.32.0 | 0.33.0 |
| @effected/workspaces | dependency | updated | 0.49.3 | 0.49.5 |
| @effected/xdg | dependency | updated | 0.24.0 | 0.26.0 |
| @vitest-agent/sdk | dependency | updated | 9.3.0 | 9.3.1 |

## 3.5.0

### Features

- `test_history` defaults to the calling agent's git worktree. Every checkout of a repository shares one database, so a worktree used to see the primary checkout's runs as its own. Pass `worktree` with an absolute worktree root for another checkout, or `"all"` for every checkout. The result echoes the `worktree` it read, and older runs that recorded no worktree are always included.
- `test_history` returns at most `maxTests` tests (default 50), with tests that failed recently first. `totalTests` and `truncated` say what was left out. A call with only `project` returned every test with all its runs, about 460 KB on a large repository.
- Each history run carries the `branch` and `worktreeDir` it came from. The SDK's `TestRun` schema gains both as optional fields, and `HistoryRecord` gains an optional `totalTests`.
- `DataReader.getHistory` accepts `worktreeDir` and `maxTests`, and `getFlaky` and `getPersistentFailures` accept `worktreeDir`.

### Bug Fixes

- The reporter now records each run's git worktree root, branch, commit, dirty state and upstream in `test_runs`. Those columns existed but were always empty outside GitHub Actions.
- The plugin's PreToolUse hook passes the caller's working directory to `test_history` as well as `run_tests`, for MCP servers from 6.4.0 on.

* The `interpret-test-failure` skill no longer teaches a `test_history` call with a `subProject` key the server rejects. It now narrows history to one test with `testName` or `modulePath`, instead of searching a whole-project dump.
* The `run-and-classify` skill no longer claims an unknown `run_tests` key is silently dropped. Unknown keys are rejected with the accepted params named.
* The SessionStart context and the `debugging` and `setup` skills no longer suggest an unscoped `run_tests({})`, which outruns the 120 s default `timeout` on a large repo. They scope to one project and name the `timeout` knob for a full suite.
* The `operating-vitest-agent` skill and the `tdd-task` agent now say that every checkout of a repo shares one database, that `run_tests` in a git worktree needs `projectRoot`, and that `test_history` should be narrowed with `testName` or `modulePath`.
* The triage brief's `test_history` line now tells agents to pass `testName` or `modulePath`.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.2.2 | 9.3.0 |

## 3.4.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.6 | 4.1.7 |
| @effect/sql-sqlite-node | dependency | updated | 4.1.6 | 4.1.7 |
| @effected/app | dependency | updated | 0.35.0 | 0.36.0 |
| @effected/cli-kit | dependency | updated | 0.31.0 | 0.33.0 |
| @effected/config-file | dependency | updated | 0.30.0 | 0.31.1 |
| @effected/memfs | dependency | updated | 0.27.0 | 0.28.0 |
| @effected/package-json | dependency | updated | 0.32.2 | 0.32.3 |
| @effected/walker | dependency | updated | 0.31.0 | 0.32.0 |
| @effected/workspaces | dependency | updated | 0.49.2 | 0.49.3 |
| @effected/xdg | dependency | updated | 0.23.0 | 0.24.0 |
| @effected/yaml | dependency | updated | 0.30.0 | 0.31.0 |
| @vitest-agent/sdk | dependency | updated | 9.2.1 | 9.2.2 |
| effect | dependency | updated | 4.1.6 | 4.1.7 |

## 3.4.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.5 | 4.1.6 |
| @effect/sql-sqlite-node | dependency | updated | 4.1.5 | 4.1.6 |
| @effected/app | dependency | updated | 0.34.0 | 0.35.0 |
| @effected/cli-kit | dependency | updated | 0.30.1 | 0.31.0 |
| @effected/config-file | dependency | updated | 0.29.0 | 0.30.0 |
| @effected/memfs | dependency | updated | 0.26.2 | 0.27.0 |
| @effected/store | dependency | updated | 0.25.0 | 0.25.1 |
| @effected/walker | dependency | updated | 0.30.0 | 0.31.0 |
| @effected/workspaces | dependency | updated | 0.49.1 | 0.49.2 |
| @effected/xdg | dependency | updated | 0.22.0 | 0.23.0 |
| @vitest-agent/sdk | dependency | updated | 9.2.0 | 9.2.1 |
| effect | dependency | updated | 4.1.5 | 4.1.6 |

## 3.4.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/glob | dependency | updated | 0.23.0 | 0.23.1 |

## 3.4.0

### Features

- Add migration `0008_module_cache`: four nullable `module_cache_*` columns on `test_runs` holding a project's module cache stat, with no backfill. `DataStore.writeRun` accepts `moduleCache`; `DataReader` returns it on `getLatestRun` and on each `getRunsByProject` summary, and adds `getModuleCacheHistory` for recent runs newest first. The triage brief shows each project's latest stat against the previous run.

* Add migration `0006_test_attempts`: a `test_attempts` child table of `test_cases` holding one row per retry and repeat attempt (retry index, repeat index, state, duration, start time), plus a nullable `test_errors.attempt_id` linking an error to the attempt that raised it. Existing rows are untouched.
* `DataStore.writeTestAttempts` persists attempts and `TestErrorInput` accepts an `attemptId`. `DataReader.getErrors` returns each error's `attempt`, and the new `DataReader.getRetriedTests` lists the latest run's tests that ran more than one attempt.

- Add migration `0007_trace_steps`: a `test_trace_steps` child table of `test_cases` (and of the `test_attempts` row when known) holding the Vitest 5.1 trace-timeline steps of a failed attempt, with cascade on delete so run retention reaps them with their cases.
- `DataStore.writeTraceSteps` persists the steps and `DataReader.getErrors` returns them as `traceSteps` on each error of the test; the list is empty when none was recorded.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | 0.49.0 | 0.49.1 |
| @vitest-agent/sdk | dependency | updated | 9.1.0 | 9.2.0 |

## 3.3.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/git | dependency | updated | 0.33.0 | 0.34.0 |
| @effected/workspaces | dependency | updated | 0.48.2 | 0.49.0 |

## 3.3.0

### Features

- `ChangeKind` is now also a Schema (`Schema.Literals` of the five change kinds) beside its type, so a front end can decode changed-file input against the same set the database's `CHECK` constraint allows.

* `FailureSignatureWriteInput` gains an optional `countOccurrence` (default `true`). With `false`, the signature row is still upserted and `last_seen_at` advances, but `occurrence_count` is not incremented; a signature first written this way starts at 0.

### Bug Fixes

- New migration `0005_scrub_ci_env_vars` deletes every stored `GITHUB_*` and `RUNNER_*` row in `settings_env_vars` except the run coordinates the plugin still records. Earlier plugin versions captured every variable under those prefixes under GitHub Actions, including any secret a workflow exported into the environment.

* `computeFailureSignature` treats Vitest 5.1's `TestTimeoutError` and `HookTimeoutError` as `Error`, so timeout signatures recorded under Vitest 5.0 keep their hash and history after the upgrade.

### Refactoring

- Timestamps the services and programs write (session, agent, discovery-registry, coverage-policy and manifest times) come from Effect's `Clock` / `DateTime` instead of the wall clock, so tests can drive them with `TestClock`. The stored formats are unchanged.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.4 | 4.1.5 |
| @effect/sql-sqlite-node | dependency | updated | 4.1.4 | 4.1.5 |
| @effected/cli-kit | dependency | updated | 0.30.0 | 0.30.1 |
| @effected/git | dependency | updated | 0.32.0 | 0.33.0 |
| @effected/workspaces | dependency | updated | 0.48.1 | 0.48.2 |
| @vitest-agent/sdk | dependency | updated | 9.0.5 | 9.1.0 |
| effect | dependency | updated | 4.1.4 | 4.1.5 |

## 3.2.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.33.0 | 0.34.0 |
| @effected/cli-kit | dependency | updated | 0.29.1 | 0.30.0 |
| @effected/config-file | dependency | updated | 0.28.0 | 0.29.0 |
| @effected/glob | dependency | updated | 0.22.0 | 0.23.0 |
| @effected/walker | dependency | updated | 0.29.0 | 0.30.0 |
| @effected/workspaces | dependency | updated | 0.48.0 | 0.48.1 |
| @effected/xdg | dependency | updated | 0.21.0 | 0.22.0 |

## 3.2.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.29.0 | 0.29.1 |
| @effected/package-json | dependency | updated | 0.32.1 | 0.32.2 |
| @effected/workspaces | dependency | updated | 0.47.1 | 0.48.0 |

## 3.2.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.32.1 | 0.33.0 |
| @effected/cli-kit | dependency | updated | 0.28.2 | 0.29.0 |
| @effected/config-file | dependency | updated | 0.27.1 | 0.28.0 |
| @effected/glob | dependency | updated | 0.21.0 | 0.22.0 |
| @effected/walker | dependency | updated | 0.28.0 | 0.29.0 |
| @effected/workspaces | dependency | updated | 0.47.0 | 0.47.1 |
| @effected/xdg | dependency | updated | 0.20.1 | 0.21.0 |

## 3.2.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/memfs | dependency | updated | 0.26.1 | 0.26.2 |

## 3.2.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.3 | 4.1.4 |
| @effect/sql-sqlite-node | dependency | updated | 4.1.3 | 4.1.4 |
| @effected/app | dependency | updated | ^0.32.1 | 0.32.1 |
| @effected/cli-kit | dependency | updated | ^0.28.1 | 0.28.2 |
| @effected/config-file | dependency | updated | ^0.27.1 | 0.27.1 |
| @effected/env | dependency | updated | ^0.12.0 | 0.12.0 |
| @effected/git | dependency | updated | ^0.32.0 | 0.32.0 |
| @effected/glob | dependency | updated | ^0.21.0 | 0.21.0 |
| @effected/jsonc | dependency | updated | ^0.25.0 | 0.25.0 |
| @effected/kit | dependency | updated | ^0.14.0 | 0.14.0 |
| @effected/memfs | dependency | updated | ^0.26.0 | 0.26.1 |
| @effected/package-json | dependency | updated | ^0.32.1 | 0.32.1 |
| @effected/store | dependency | updated | ^0.25.0 | 0.25.0 |
| @effected/toml | dependency | updated | ^0.20.0 | 0.20.0 |
| @effected/walker | dependency | updated | ^0.28.0 | 0.28.0 |
| @effected/workspaces | dependency | updated | ^0.46.0 | 0.47.0 |
| @effected/xdg | dependency | updated | ^0.20.1 | 0.20.1 |
| @effected/yaml | dependency | updated | ^0.30.0 | 0.30.0 |
| @vitest-agent/sdk | dependency | updated | 9.0.4 | 9.0.5 |
| effect | dependency | updated | 4.1.3 | 4.1.4 |

## 3.2.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | ^0.32.0 | ^0.32.1 |
| @effected/cli-kit | dependency | updated | ^0.28.0 | ^0.28.1 |
| @effected/config-file | dependency | updated | ^0.27.0 | ^0.27.1 |
| @effected/memfs | dependency | updated | ^0.25.0 | ^0.26.0 |
| @effected/package-json | dependency | updated | ^0.32.0 | ^0.32.1 |
| @effected/walker | dependency | updated | ^0.27.0 | ^0.28.0 |
| @effected/workspaces | dependency | updated | ^0.45.0 | ^0.46.0 |
| @effected/xdg | dependency | updated | ^0.20.0 | ^0.20.1 |

## 3.2.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ~4.1.2 | 4.1.3 |
| @effect/sql-sqlite-node | dependency | updated | ~4.1.2 | 4.1.3 |
| @effected/app | dependency | updated | ^0.31.2 | ^0.32.0 |
| @effected/cli-kit | dependency | updated | ^0.27.1 | ^0.28.0 |
| @effected/config-file | dependency | updated | ^0.26.0 | ^0.27.0 |
| @effected/env | dependency | updated | ^0.11.0 | ^0.12.0 |
| @effected/git | dependency | updated | ^0.30.0 | ^0.32.0 |
| @effected/glob | dependency | updated | ^0.20.0 | ^0.21.0 |
| @effected/jsonc | dependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/kit | dependency | updated | ^0.13.0 | ^0.14.0 |
| @effected/memfs | dependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/package-json | dependency | updated | ^0.31.1 | ^0.32.0 |
| @effected/store | dependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/toml | dependency | updated | ^0.19.1 | ^0.20.0 |
| @effected/walker | dependency | updated | ^0.26.0 | ^0.27.0 |
| @effected/workspaces | dependency | updated | ^0.44.1 | ^0.45.0 |
| @effected/xdg | dependency | updated | ^0.19.2 | ^0.20.0 |
| @effected/yaml | dependency | updated | ^0.29.0 | ^0.30.0 |
| @vitest-agent/sdk | dependency | updated | 9.0.3 | 9.0.4 |
| effect | dependency | updated | ~4.1.2 | 4.1.3 |

[#701][#701]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#701]: https://github.com/spencerbeggs/vitest-agent/pull/701

## 3.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/package-json | dependency | updated | ^0.31.0 | ^0.31.1 |
| @effected/workspaces | dependency | updated | ^0.44.0 | ^0.44.1 |

[#699][#699]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#699]: https://github.com/spencerbeggs/vitest-agent/pull/699

## 3.2.0

### Features

- Re-exports the `ConfigCodecError` and `ConfigReadError` types from the root entry, so dependents can name the errors `PlatformLive` can fail with without depending on `@effected/config-file` themselves. [#696][#696]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | ^0.31.0 | ^0.31.2 |
| @effected/cli-kit | dependency | updated | ^0.26.0 | ^0.27.1 |
| @effected/config-file | dependency | updated | ^0.24.0 | ^0.26.0 |
| @effected/env | dependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/glob | dependency | updated | ^0.18.0 | ^0.20.0 |
| @effected/jsonc | dependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/kit | dependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/memfs | dependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/package-json | dependency | updated | ^0.29.0 | ^0.31.0 |
| @effected/store | dependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/toml | dependency | updated | ^0.19.0 | ^0.19.1 |
| @effected/walker | dependency | updated | ^0.25.0 | ^0.26.0 |
| @effected/workspaces | dependency | updated | ^0.42.0 | ^0.44.0 |
| @effected/xdg | dependency | updated | ^0.19.0 | ^0.19.2 |
| @effected/yaml | dependency | updated | ^0.28.0 | ^0.29.0 |

[#696][#696]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#696]: https://github.com/spencerbeggs/vitest-agent/pull/696

## 3.1.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | ^0.31.0 | ^0.31.1 |
| @effected/cli-kit | dependency | updated | ^0.26.0 | ^0.27.0 |
| @effected/config-file | dependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/env | dependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/glob | dependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/jsonc | dependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/kit | dependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/memfs | dependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/package-json | dependency | updated | ^0.29.0 | ^0.30.0 |
| @effected/store | dependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/toml | dependency | updated | ^0.19.0 | ^0.19.1 |
| @effected/walker | dependency | updated | ^0.25.0 | ^0.25.1 |
| @effected/workspaces | dependency | updated | ^0.42.0 | ^0.43.0 |
| @effected/xdg | dependency | updated | ^0.19.0 | ^0.19.1 |
| @effected/yaml | dependency | updated | ^0.28.0 | ^0.29.0 |

[#690][#690]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#690]: https://github.com/spencerbeggs/vitest-agent/pull/690

## 3.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | removed | ^0.25.0 | — |
| @effected/engine | dependency | removed | ^0.11.0 | — |
| @effect/platform-node | dependency | updated | ~4.1.1 | ~4.1.2 |
| @effect/sql-sqlite-node | dependency | updated | ~4.1.1 | ~4.1.2 |
| @effected/app | dependency | updated | ^0.30.0 | ^0.31.0 |
| @effected/config-file | dependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/env | dependency | updated | ^0.9.0 | ^0.10.0 |
| @effected/git | dependency | updated | ^0.29.0 | ^0.30.0 |
| @effected/glob | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/jsonc | dependency | updated | ^0.22.0 | ^0.23.0 |
| @effected/memfs | dependency | updated | ^0.22.0 | ^0.23.0 |
| @effected/package-json | dependency | updated | ^0.28.0 | ^0.29.0 |
| @effected/store | dependency | updated | ^0.22.0 | ^0.23.0 |
| @effected/toml | dependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/walker | dependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/workspaces | dependency | updated | ^0.41.0 | ^0.42.0 |
| @effected/xdg | dependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/yaml | dependency | updated | ^0.27.0 | ^0.28.0 |
| @vitest-agent/sdk | dependency | updated | 9.0.2 | 9.0.3 |
| effect | dependency | updated | ~4.1.1 | ~4.1.2 |
| @effected/cli-kit | dependency | added | — | ^0.26.0 |
| @effected/kit | dependency | added | — | ^0.12.0 |

[#686][#686]

### Maintenance

- Moved onto the `@effected` 0.21 catalog, which renamed the kit libraries this package builds on: `@effected/cli` is now `@effected/cli-kit`, `@effected/mcp` is now `@effected/mcp-kit`, and `@effected/engine` is now `@effected/kit`. Imports changed only. The public API and runtime behavior stay the same. [#686][#686]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#686]: https://github.com/spencerbeggs/vitest-agent/pull/686

## 3.1.0

### Features

- `ProjectDiscoveryLive`, `resolveProjectKeyFromCwdEffect`, `resolveSessionForRecording`, `recordTurnEffect`, `recordTddArtifactEffect`, and `resolveDataPath` now require `Path.Path` in their environment. Provide it from `PlatformLive` or `@effect/platform-node`'s `NodePath.layer` when calling them directly; core `Path.layer` is POSIX-only and gives wrong results on Windows.
- `@effected/memfs` is now a runtime dependency.

### Bug Fixes

- Windows project-key and project-discovery path handling no longer forces the POSIX `Path.layer`. If you hit this bug on Windows, the project key and the `data.db` directory resolve differently after upgrading, and history recorded under the old key is orphaned (not deleted).
- Turn payloads are now decoded through their schema. A malformed payload fails with a typed `DataStoreError`, and a direct `writeTurn` of a `tool_result` without `success` now fails instead of silently storing `0`.
- Error detail text is rendered consistently through `ErrorText.describe`. [#683][#683]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.7 | ~4.1.1 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.7 | ~4.1.1 |
| @effected/app | dependency | updated | ^0.29.0 | ^0.30.0 |
| @effected/cli | dependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/config-file | dependency | updated | ^0.22.0 | ^0.23.0 |
| @effected/engine | dependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/env | dependency | updated | ^0.7.0 | ^0.9.0 |
| @effected/git | dependency | updated | ^0.27.0 | ^0.29.0 |
| @effected/glob | dependency | updated | ^0.16.0 | ^0.17.0 |
| @effected/jsonc | dependency | updated | ^0.21.0 | ^0.22.0 |
| @effected/package-json | dependency | updated | ^0.27.0 | ^0.28.0 |
| @effected/store | dependency | updated | ^0.21.0 | ^0.22.0 |
| @effected/toml | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/walker | dependency | updated | ^0.22.0 | ^0.24.0 |
| @effected/workspaces | dependency | updated | ^0.40.0 | ^0.41.0 |
| @effected/xdg | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/yaml | dependency | updated | ^0.26.0 | ^0.27.0 |
| @vitest-agent/sdk | dependency | updated | 9.0.1 | 9.0.2 |
| effect | dependency | updated | ^4.0.7 | ~4.1.1 |
| @effected/memfs | dependency | added | — | ^0.22.0 |

[#683][#683]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#683]: https://github.com/spencerbeggs/vitest-agent/pull/683

## 3.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.6 | ^4.0.7 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.6 | ^4.0.7 |
| @effected/app | dependency | updated | ^0.28.0 | ^0.29.0 |
| @effected/cli | dependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/config-file | dependency | updated | ^0.21.0 | ^0.22.0 |
| @effected/engine | dependency | updated | ^0.9.0 | ^0.10.0 |
| @effected/env | dependency | updated | ^0.6.0 | ^0.7.0 |
| @effected/git | dependency | updated | ^0.26.0 | ^0.27.0 |
| @effected/glob | dependency | updated | ^0.15.0 | ^0.16.0 |
| @effected/jsonc | dependency | updated | ^0.20.1 | ^0.21.0 |
| @effected/package-json | dependency | updated | ^0.26.1 | ^0.27.0 |
| @effected/store | dependency | updated | ^0.20.0 | ^0.21.0 |
| @effected/toml | dependency | updated | ^0.16.0 | ^0.17.0 |
| @effected/walker | dependency | updated | ^0.21.0 | ^0.22.0 |
| @effected/workspaces | dependency | updated | ^0.39.1 | ^0.40.0 |
| @effected/xdg | dependency | updated | ^0.16.0 | ^0.17.0 |
| @effected/yaml | dependency | updated | ^0.25.1 | ^0.26.0 |
| @vitest-agent/sdk | dependency | updated | 9.0.0 | 9.0.1 |
| effect | dependency | updated | ^4.0.6 | ^4.0.7 |

[#665][#665]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#665]: https://github.com/spencerbeggs/vitest-agent/pull/665

## 3.0.0

### Breaking Changes

- `SessionEnvFileSystem.readFile` now returns a `Uint8Array` of bytes instead of a string. Custom implementations of the port must return bytes; callers decode them as needed.
- The host metadata probe moved here from `@vitest-agent/sdk` and is exported as `probeHostMetadataFromEnv` (#548). Replace imports of the sdk's `probeHostMetadata` with it.
- Removed `parseSessionEnvExports`; session-env files are parsed as bytes through `ShellExports` from `@effected/env`.
- `formatFatalError` is now exported from the engine (removed from the sdk) and renders through `CliFailure`.

### Features

- Exports the `RegistryStore` and `SessionMapStore` keyed stores.

### Bug Fixes

- Settings environment-variable rows are now written correctly by `DataStoreLive.writeSettings`.
- Session-env files containing non-ASCII characters, as produced by macOS bash 3.2 `printf %q`, now decode correctly.
- SQLite pragmas are applied on every connection, not just the first.
- Project discovery no longer fails with `ELOOP` when a symlink points back at an ancestor directory.
- Log-level parsing rejects prototype keys such as `__proto__` instead of resolving them.

### Refactoring

- Git state, `package.json` reads and test discovery go through the `@effected` kit (`@effected/git`, `@effected/package-json`, `@effected/walker`). [#659][#659]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 8.0.0 | 9.0.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#659]: https://github.com/spencerbeggs/vitest-agent/pull/659

## 2.1.0

### Features

- Re-export the `AppDirs` and `AppDirsError` types from `@effected/xdg`. They appear in the requirements and error channel of `resolveDataPath`, so dependents can now name them in declarations without depending on `@effected/xdg` directly. TypeScript 7.1 rejects inferred types it cannot name (TS2883). [#649][#649]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | ^0.27.0 | ^0.27.1 |
| @effected/cli | dependency | updated | ^0.22.1 | ^0.22.2 |
| @effected/config-file | dependency | updated | ^0.20.0 | ^0.20.1 |
| @effected/walker | dependency | updated | ^0.20.0 | ^0.20.1 |
| @effected/workspaces | dependency | updated | ^0.38.1 | ^0.39.0 |
| @effected/xdg | dependency | updated | ^0.15.0 | ^0.15.1 |

[#649][#649]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#649]: https://github.com/spencerbeggs/vitest-agent/pull/649

## 2.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | ^0.26.0 | ^0.27.0 |
| @effected/cli | dependency | updated | ^0.22.0 | ^0.22.1 |
| @effected/config-file | dependency | updated | ^0.19.1 | ^0.20.0 |
| @effected/store | dependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/walker | dependency | updated | ^0.19.0 | ^0.20.0 |
| @effected/workspaces | dependency | updated | ^0.38.0 | ^0.38.1 |
| @effected/xdg | dependency | updated | ^0.14.1 | ^0.15.0 |
| @effected/yaml | dependency | updated | ^0.25.0 | ^0.25.1 |

[#647][#647]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#647]: https://github.com/spencerbeggs/vitest-agent/pull/647

## 2.0.0

### Breaking Changes

- Service shapes widen for the features below, which breaks any consumer that implements them by hand (the `Layer.succeed(EnvironmentDetector, ...)` or `DataReader` stub pattern `./testing` encourages): `EnvironmentDetector` gains a required `ci` member, `DataReader` a required `getStrayOutputHistory`, `ProjectRunSummary` a required `strayOutput`, and `ProjectIdentity.resolve` can now fail with `ProjectIdentitySourceError`. Add the members to your implementation or build on the shipped test layers.

### Features

#### Stray output persistence

- Each test run now records the stray output it captured. Migration `0004_stray_output` adds five nullable `stray_*` columns to `test_runs`, so existing databases upgrade in place.

- `TestRunInput.strayOutput` carries the capture into `DataStore`

- `ProjectRunSummary.strayOutput` is now a required field on run summaries

- `DataReader.getStrayOutputHistory` reads the per-run history

- The triage brief gains a stray-output line

#### CI detection

- `EnvironmentDetector` gains a `ci` member that reports whether the process is running in CI, independent of the console audience.

### Bug Fixes

- `ProjectIdentity.resolve` now fails with `ProjectIdentitySourceError` when the config file is malformed or unreadable, instead of silently falling back to the default identity [#645][#645]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 7.1.0 | 8.0.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#645]: https://github.com/spencerbeggs/vitest-agent/pull/645

## 1.2.0

### Features

- `DataReader.getCoverage`, `getLatestRun` and `getFileCoverage` resolve a project run's per-file coverage through the sibling run in the same `invocation_id` that carries the `file_coverage` rows, so a reporter that writes them once per invocation still answers every project's coverage queries
- Databases written by older reporters (one copy of the rows under every run of an invocation) read back as exactly one copy; the lookup never crosses an invocation boundary [#643][#643]

#### Run retention for `data.db`

- `DataStore.pruneRuns(policy)` applies a `RunRetentionPolicy`: every `test_runs` row beyond the newest `keepRuns` of its project, and any run older than `maxAgeDays` when set, is deleted in one statement; the schema's cascades remove the dependent modules, cases, tags, errors, frames, coverage and trend rows, and a second statement garbage-collects `files` rows nothing references any more. Returns `{ prunedRuns, prunedFiles }`. Safe to run inside `withPersistTransaction` after the run's own writes: the run just written is never pruned. Before deleting, `file_coverage` rows held by a pruned run are moved onto the lowest surviving run of the same invocation (skipped when a survivor already has coverage rows), so a sibling project's coverage read stays whole.
- Migration `0003_run_retention`: `test_history.run_id` becomes nullable with `ON DELETE SET NULL` (the table is rebuilt with every row kept), so pruning a run detaches its classification history instead of deleting it; every child foreign-key column a run prune or the file GC reaches is indexed, plus `test_runs(project, timestamp)`. [#643][#643]

### Bug Fixes

- Adds `withPersistSavepoint`, a nested transaction for use inside `withPersistTransaction` that discards the tag and file ids cached while a savepoint was open when that savepoint rolls back, so a write the caller recovers from can no longer leave a later write in the same batch referencing a `files` or `tags` row the rollback removed (a `FOREIGN KEY constraint failed` or a dangling id). Outside a batch it is a plain `sql.withTransaction`.
- `DataStore`'s multi-statement writes (`writeCoveragePolicy`, `writeTurn`, `writeTddTask`, `createBehavior`, `updateBehavior`) now open their transaction through it. [#643][#643]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 7.0.5 | 7.1.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#643]: https://github.com/spencerbeggs/vitest-agent/pull/643

## 1.1.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | ^0.25.0 | ^0.26.0 |
| @effected/cli | dependency | updated | ^0.20.0 | ^0.22.0 |
| @effected/config-file | dependency | updated | ^0.18.0 | ^0.19.1 |
| @effected/jsonc | dependency | updated | ^0.19.0 | ^0.20.0 |
| @effected/store | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/toml | dependency | updated | ^0.15.0 | ^0.16.0 |
| @effected/workspaces | dependency | updated | ^0.36.1 | ^0.38.0 |
| @effected/xdg | dependency | updated | ^0.13.0 | ^0.14.1 |
| @effected/yaml | dependency | updated | ^0.23.0 | ^0.25.0 |

[#639][#639]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#639]: https://github.com/spencerbeggs/vitest-agent/pull/639

## 1.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.5 | ^4.0.6 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.5 | ^4.0.6 |
| @effected/app | dependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/cli | dependency | updated | ^0.19.0 | ^0.20.0 |
| @effected/config-file | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/engine | dependency | updated | ^0.7.0 | ^0.8.0 |
| @effected/env | dependency | updated | ^0.4.0 | ^0.5.0 |
| @effected/glob | dependency | updated | ^0.13.0 | ^0.14.0 |
| @effected/jsonc | dependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/store | dependency | updated | ^0.16.0 | ^0.17.0 |
| @effected/toml | dependency | updated | ^0.14.0 | ^0.15.0 |
| @effected/walker | dependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/workspaces | dependency | updated | ^0.35.0 | ^0.36.1 |
| @effected/xdg | dependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/yaml | dependency | updated | ^0.22.0 | ^0.23.0 |
| @vitest-agent/sdk | dependency | updated | 7.0.4 | 7.0.5 |
| effect | dependency | updated | ^4.0.5 | ^4.0.6 |

[#634][#634]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#634]: https://github.com/spencerbeggs/vitest-agent/pull/634

## 1.1.0

### Features

#### `withPersistTransaction`

- New `@public` export that runs `DataStore` writes as a single SQLite write transaction. Everything inside the block commits together or not at all: a failure rolls the whole block back before the error propagates.

- Inside the block, `DataStoreLive` caches tag and file ids per run and defers the `test_history` keep-10 prune to one statement per run, executed before commit. The persisted rows are the same as without the block.

- The block does not yield to the scheduler, so a second connection in the same process cannot deadlock it in `node:sqlite`'s busy handler. Keep the wrapped effect free of genuinely asynchronous work.

### Performance

- `data.db` connections now open with `PRAGMA synchronous = NORMAL`, so commits under WAL no longer fsync. [#627][#627]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#627]: https://github.com/spencerbeggs/vitest-agent/pull/627

## 1.0.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.4 | ^4.0.5 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.4 | ^4.0.5 |
| @effected/app | dependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/cli | dependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/config-file | dependency | updated | ^0.16.0 | ^0.17.0 |
| @effected/engine | dependency | updated | ^0.6.0 | ^0.7.0 |
| @effected/env | dependency | updated | ^0.3.0 | ^0.4.0 |
| @effected/glob | dependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/jsonc | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/store | dependency | updated | ^0.15.0 | ^0.16.0 |
| @effected/toml | dependency | updated | ^0.13.0 | ^0.14.0 |
| @effected/walker | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/workspaces | dependency | updated | ^0.34.0 | ^0.35.0 |
| @effected/xdg | dependency | updated | ^0.11.0 | ^0.12.0 |
| @effected/yaml | dependency | updated | ^0.21.0 | ^0.22.0 |
| @vitest-agent/sdk | dependency | updated | 7.0.3 | 7.0.4 |
| effect | dependency | updated | ^4.0.4 | ^4.0.5 |

[#616][#616]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#616]: https://github.com/spencerbeggs/vitest-agent/pull/616

## 1.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.3 | ^4.0.4 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.3 | ^4.0.4 |
| @effected/app | dependency | updated | ^0.22.0 | ^0.23.0 |
| @effected/cli | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/config-file | dependency | updated | ^0.15.0 | ^0.16.0 |
| @effected/engine | dependency | updated | ^0.5.0 | ^0.6.0 |
| @effected/env | dependency | updated | ^0.2.0 | ^0.3.0 |
| @effected/glob | dependency | updated | ^0.11.0 | ^0.12.0 |
| @effected/jsonc | dependency | updated | ^0.16.0 | ^0.17.0 |
| @effected/store | dependency | updated | ^0.14.0 | ^0.15.0 |
| @effected/toml | dependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/walker | dependency | updated | ^0.16.0 | ^0.17.0 |
| @effected/workspaces | dependency | updated | ^0.33.0 | ^0.34.0 |
| @effected/xdg | dependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/yaml | dependency | updated | ^0.20.0 | ^0.21.0 |
| @vitest-agent/sdk | dependency | updated | 7.0.2 | 7.0.3 |
| effect | dependency | updated | ^4.0.3 | ^4.0.4 |

[#610][#610]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#610]: https://github.com/spencerbeggs/vitest-agent/pull/610

## 1.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.2 | ^4.0.3 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.2 | ^4.0.3 |
| @effected/app | dependency | updated | ^0.21.3 | ^0.22.0 |
| @effected/cli | dependency | updated | ^0.16.2 | ^0.17.0 |
| @effected/config-file | dependency | updated | ^0.14.3 | ^0.15.0 |
| @effected/engine | dependency | updated | ^0.4.1 | ^0.5.0 |
| @effected/env | dependency | updated | ^0.1.2 | ^0.2.0 |
| @effected/glob | dependency | updated | ^0.10.1 | ^0.11.0 |
| @effected/jsonc | dependency | updated | ^0.15.2 | ^0.16.0 |
| @effected/store | dependency | updated | ^0.13.2 | ^0.14.0 |
| @effected/toml | dependency | updated | ^0.11.2 | ^0.12.0 |
| @effected/walker | dependency | updated | ^0.15.1 | ^0.16.0 |
| @effected/workspaces | dependency | updated | ^0.32.1 | ^0.33.0 |
| @effected/xdg | dependency | updated | ^0.9.1 | ^0.10.0 |
| @effected/yaml | dependency | updated | ^0.19.2 | ^0.20.0 |
| @vitest-agent/sdk | dependency | updated | 7.0.1 | 7.0.2 |
| effect | dependency | updated | 4.0.2 | ^4.0.3 |

[#600][#600]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#600]: https://github.com/spencerbeggs/vitest-agent/pull/600

## 1.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.2 | 4.0.2 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.2 | 4.0.2 |
| @effected/app | dependency | updated | ^0.21.2 | ^0.21.3 |
| @effected/cli | dependency | updated | ^0.16.1 | ^0.16.2 |
| @effected/config-file | dependency | updated | ^0.14.2 | ^0.14.3 |
| @effected/engine | dependency | updated | ^0.4.0 | ^0.4.1 |
| @effected/env | dependency | updated | ^0.1.1 | ^0.1.2 |
| @effected/glob | dependency | updated | ^0.10.0 | ^0.10.1 |
| @effected/jsonc | dependency | updated | ^0.15.1 | ^0.15.2 |
| @effected/store | dependency | updated | ^0.13.1 | ^0.13.2 |
| @effected/toml | dependency | updated | ^0.11.1 | ^0.11.2 |
| @effected/walker | dependency | updated | ^0.15.0 | ^0.15.1 |
| @effected/workspaces | dependency | updated | ^0.32.0 | ^0.32.1 |
| @effected/xdg | dependency | updated | ^0.9.0 | ^0.9.1 |
| @effected/yaml | dependency | updated | ^0.19.1 | ^0.19.2 |
| @vitest-agent/sdk | dependency | updated | 7.0.0 | 7.0.1 |
| effect | dependency | updated | ^4.0.2 | 4.0.2 |

[#596][#596]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#596]: https://github.com/spencerbeggs/vitest-agent/pull/596

## 1.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | updated | ^0.16.0 | ^0.16.1 |
| @effected/env | dependency | updated | ^0.1.0 | ^0.1.1 |

[#591][#591]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#591]: https://github.com/spencerbeggs/vitest-agent/pull/591

## 1.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | updated | ^0.15.0 | ^0.16.0 |

[#585][#585]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#585]: https://github.com/spencerbeggs/vitest-agent/pull/585

## 1.0.0

### Breaking Changes

- Removed the unused `FormatSelector` service and its `FormatSelectorLive` layer. `PlatformServices` and `OutputPipelineLive` no longer include it, so a program that provided or required `FormatSelector` must drop it.

- `PlatformLiveError` and `SqliteStack.SqliteLayer` now include `SqlError` in their error channel, because `@effect/sql-sqlite-node` 4.0.2 types opening the database as fallible. Code that exhaustively handles those errors needs to account for it. [#575][#575]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.0 | ^4.0.2 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.0 | ^4.0.2 |
| @effected/app | dependency | updated | ^0.21.1 | ^0.21.2 |
| @effected/cli | dependency | updated | ^0.12.0 | ^0.15.0 |
| @effected/engine | dependency | updated | ^0.3.0 | ^0.4.0 |
| @effected/jsonc | dependency | updated | ^0.15.0 | ^0.15.1 |
| @effected/store | dependency | updated | ^0.13.0 | ^0.13.1 |
| @effected/toml | dependency | updated | ^0.11.0 | ^0.11.1 |
| @effected/workspaces | dependency | updated | ^0.31.0 | ^0.32.0 |
| @effected/yaml | dependency | updated | ^0.19.0 | ^0.19.1 |
| @vitest-agent/sdk | dependency | updated | 6.1.0 | 7.0.0 |
| effect | dependency | updated | ^4.0.0 | ^4.0.2 |

[#575][#575]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#575]: https://github.com/spencerbeggs/vitest-agent/pull/575

## 0.6.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 6.0.0 | 6.1.0 |

## 0.6.0

### Features

#### SQLite assembly on `@effected/store`

- All three databases (`data.db`, `sessions.db`, `registry.db`) now open through `@effected/store`, which adopts effect/sql's existing `effect_sql_migrations` ledger on first open.

- Existing 2.x databases keep their migration history and nothing is re-run.

- The ledger is not mirrored back, so an older vitest-agent opening a database this version created is not supported.

- New public type alias `PlatformLiveError` (`StoreError | StoreMigrationError`) is now the error type of `PlatformLive` and of `makeSqliteStack`'s `MigratorLayer`. It is exported from the package barrel and from `./testing`.

- `resolveHookPaths` now derives `registryDbPath` with `@effected/app`'s `AppStore.location`, and `SidecarPlatformLive` opens every path in `SidecarPaths` as given.

- `MigrationRecord` now types each migration's error as `SqlError` (previously `unknown`). A custom record passed to `makeSqliteStack` whose migrations fail with another error type no longer typechecks.

- Migration debug records now come from the store. [#563][#563]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | updated | ^0.11.0 | ^0.12.0 |
| @effected/config-file | dependency | updated | ^0.14.0 | ^0.14.2 |
| @effected/app | dependency | added | — | ^0.21.1 |
| @effected/store | dependency | added | — | ^0.13.0 |

[#563][#563]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#563]: https://github.com/spencerbeggs/vitest-agent/pull/563

## 0.5.0

### Breaking Changes

- Removed the unused `OutputRenderer` service and `OutputRendererLive` layer. `OutputPipelineLive` and `PlatformLive` no longer provide `OutputRenderer`. [#557][#557]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 5.2.0 | 6.0.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#557]: https://github.com/spencerbeggs/vitest-agent/pull/557

## 0.4.0

### Breaking Changes

- `classifyEnvironment` now takes a `RuntimeEnv` snapshot from `@effected/env` instead of an env record plus a separate agent-shell flag.

```typescript
import { RuntimeEnv } from "@effected/env";

// before
classifyEnvironment(process.env, isAgentShell);
// after
classifyEnvironment(RuntimeEnv.fromRecord(process.env));
```

- Agent detection now comes from the same snapshot, so the separate flag is gone. Callers of the packaged `EnvironmentDetectorLive` layer are unaffected.

### Features

- `PlatformOptions` gains `logger?: boolean` (default `true`). Pass `false` when the host already owns the logger set, for example under `@effected/cli`'s `CliRuntime.main`; `logLevel` and `logFile` are then ignored.
- CI detection is broader: `CI=1`, `CONTINUOUS_INTEGRATION`, and `GITHUB_ACTIONS` are recognised, and `GITHUB_ACTIONS` wins even when `CI=false`.
- Under GitHub Actions the logger is neutralized so log lines cannot inject workflow commands.

### Bug Fixes

- Agent detection is now driven by the injected environment rather than `std-env`, so tests and embedders see consistent results. `std-env` is no longer a dependency.
- Log-file lines now match the NDJSON shape written to stderr, and file writes are asynchronous. [#539][#539]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| std-env | dependency | removed | ^4.2.0 | — |
| @effect/platform-node | dependency | updated | 4.0.0-rc.118 | ^4.0.0 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.118 | ^4.0.0 |
| @effected/config-file | dependency | updated | ^0.13.1 | ^0.14.0 |
| @effected/engine | dependency | updated | ^0.2.0 | ^0.3.0 |
| @effected/glob | dependency | updated | ^0.9.0 | ^0.10.0 |
| @effected/jsonc | dependency | updated | ^0.14.0 | ^0.15.0 |
| @effected/toml | dependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/walker | dependency | updated | ^0.14.0 | ^0.15.0 |
| @effected/workspaces | dependency | updated | ^0.30.3 | ^0.31.0 |
| @effected/xdg | dependency | updated | ^0.8.2 | ^0.9.0 |
| @effected/yaml | dependency | updated | ^0.18.0 | ^0.19.0 |
| @vitest-agent/sdk | dependency | updated | 5.1.3 | 5.2.0 |
| effect | dependency | updated | 4.0.0-rc.118 | ^4.0.0 |
| @effected/cli | dependency | added | — | ^0.11.0 |
| @effected/env | dependency | added | — | ^0.1.0 |

[#539][#539]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#539]: https://github.com/spencerbeggs/vitest-agent/pull/539

## 0.3.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.30.2 | ^0.30.3 |

[#537][#537]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#537]: https://github.com/spencerbeggs/vitest-agent/pull/537

## 0.3.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/xdg | dependency | updated | ^0.8.1 | ^0.8.2 |

[#530][#530]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#530]: https://github.com/spencerbeggs/vitest-agent/pull/530

## 0.3.0

### Features

- Added `resolveProjectKeyFromCwdEffect(cwd)`, an Effect form of `resolveProjectKeyFromCwd` that reads `package.json` through the ambient `FileSystem` service. It follows the same rules and never fails.
- Added the `SessionEnvFileSystem` interface and an optional `fileSystem` option on `recoverSessionContextFromSessionEnv`, so session-env recovery can read from a source other than the real disk. The default is unchanged. [#527][#527]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#527]: https://github.com/spencerbeggs/vitest-agent/pull/527

## 0.2.11

### Bug Fixes

- With `XDG_DATA_HOME` unset, the reporter and MCP server now store `data.db` under `~/.local/share/vitest-agent/<workspaceKey>/`, the same directory the Claude Code hooks and sidecar use. Previously they fell back to `~/.vitest-agent/<workspaceKey>/`, so the two halves could write to different databases. Closes #422.
- Upgrade note: an existing `~/.vitest-agent/<workspaceKey>/data.db` is not migrated and is no longer read, so history starts fresh at the new location. Move `data.db` (plus its `-wal` and `-shm` files) by hand to keep it. Users who set `XDG_DATA_HOME` are unaffected.
- The fallback directory is now exported as `DATA_FALLBACK_DIR` alongside `APP_NAMESPACE`. [#521][#521]

### Performance

- `DataReader` now reads a test's annotation and artifact attachments with one query per call instead of one query per annotation or artifact, so a test that records many annotations no longer multiplies database round trips (#395). [#521][#521]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/config-file | dependency | updated | ^0.13.0 | ^0.13.1 |
| @effected/walker | dependency | updated | ^0.13.0 | ^0.14.0 |
| @effected/workspaces | dependency | updated | ^0.30.1 | ^0.30.2 |
| @effected/xdg | dependency | updated | ^0.8.0 | ^0.8.1 |

[#521][#521]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#521]: https://github.com/spencerbeggs/vitest-agent/pull/521

## 0.2.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.30.0 | ^0.30.1 |

[#519][#519]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#519]: https://github.com/spencerbeggs/vitest-agent/pull/519

## 0.2.9

### Bug Fixes

- Fixes runtime incompatibility with `effect` `4.0.0-rc.118` and the current `@effected` kit. Published `0.2.8` pins `effect`/`@effect/platform-node`/`@effect/sql-sqlite-node` to `4.0.0-rc.117` and older `@effected` package ranges; installed next to a consumer on `rc.118` this fails at import time. This release moves the dependency range to `4.0.0-rc.118` and the matching `@effected/*` ranges, and renames every `effect/unstable/*` import (including inside the SQLite migrations) to its `effect/*` equivalent to match. No public API or schema changes. [#514][#514]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.117 | 4.0.0-rc.118 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.117 | 4.0.0-rc.118 |
| @effected/config-file | dependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/engine | dependency | updated | ^0.1.0 | ^0.2.0 |
| @effected/glob | dependency | updated | ^0.8.0 | ^0.9.0 |
| @effected/jsonc | dependency | updated | ^0.13.0 | ^0.14.0 |
| @effected/toml | dependency | updated | ^0.9.0 | ^0.10.0 |
| @effected/walker | dependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/workspaces | dependency | updated | ^0.28.0 | ^0.30.0 |
| @effected/xdg | dependency | updated | ^0.7.0 | ^0.8.0 |
| @effected/yaml | dependency | updated | ^0.17.0 | ^0.18.0 |
| @vitest-agent/sdk | dependency | updated | 5.1.2 | 5.1.3 |
| effect | dependency | updated | 4.0.0-rc.117 | 4.0.0-rc.118 |

[#514][#514]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#514]: https://github.com/spencerbeggs/vitest-agent/pull/514

## 0.2.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.27.0 | ^0.28.0 |

[#506][#506]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#506]: https://github.com/spencerbeggs/vitest-agent/pull/506

## 0.2.7

### Bug Fixes

- `resolveProjectDir` now treats blank/whitespace-only values and unsubstituted `${...}` placeholders in `LaunchContext` as unset, instead of resolving them as a literal directory. [#502][#502]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.26.0 | ^0.27.0 |
| @effected/engine | dependency | added | — | ^0.1.0 |

[#502][#502]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#502]: https://github.com/spencerbeggs/vitest-agent/pull/502

## 0.2.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.25.0 | ^0.26.0 |

[#497][#497]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#497]: https://github.com/spencerbeggs/vitest-agent/pull/497

## 0.2.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.116 | 4.0.0-rc.117 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.116 | 4.0.0-rc.117 |
| @effected/config-file | dependency | updated | ^0.11.1 | ^0.12.0 |
| @effected/glob | dependency | updated | ^0.7.0 | ^0.8.0 |
| @effected/jsonc | dependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/toml | dependency | updated | ^0.8.0 | ^0.9.0 |
| @effected/walker | dependency | updated | ^0.11.0 | ^0.12.0 |
| @effected/workspaces | dependency | updated | ^0.24.1 | ^0.25.0 |
| @effected/xdg | dependency | updated | ^0.6.1 | ^0.7.0 |
| @effected/yaml | dependency | updated | ^0.16.0 | ^0.17.0 |
| @vitest-agent/sdk | dependency | updated | 5.1.1 | 5.1.2 |
| effect | dependency | updated | 4.0.0-rc.116 | 4.0.0-rc.117 |

[#491][#491]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#491]: https://github.com/spencerbeggs/vitest-agent/pull/491

## 0.2.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/config-file | dependency | updated | ^0.11.0 | ^0.11.1 |
| @effected/walker | dependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/workspaces | dependency | updated | ^0.24.0 | ^0.24.1 |
| @effected/xdg | dependency | updated | ^0.6.0 | ^0.6.1 |

[#482][#482]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#482]: https://github.com/spencerbeggs/vitest-agent/pull/482

## 0.2.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.23.0 | ^0.24.0 |

[#480][#480]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#480]: https://github.com/spencerbeggs/vitest-agent/pull/480

## 0.2.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.115 | 4.0.0-rc.116 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.115 | 4.0.0-rc.116 |
| @effected/config-file | dependency | updated | ^0.10.1 | ^0.11.0 |
| @effected/glob | dependency | updated | ^0.6.1 | ^0.7.0 |
| @effected/jsonc | dependency | updated | ^0.11.1 | ^0.12.0 |
| @effected/toml | dependency | updated | ^0.7.1 | ^0.8.0 |
| @effected/walker | dependency | updated | ^0.9.1 | ^0.10.0 |
| @effected/workspaces | dependency | updated | ^0.22.1 | ^0.23.0 |
| @effected/xdg | dependency | updated | ^0.5.3 | ^0.6.0 |
| @effected/yaml | dependency | updated | ^0.15.2 | ^0.16.0 |
| @vitest-agent/sdk | dependency | updated | 5.1.0 | 5.1.1 |
| effect | dependency | updated | 4.0.0-rc.115 | 4.0.0-rc.116 |

[#476][#476]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#476]: https://github.com/spencerbeggs/vitest-agent/pull/476

## 0.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/config-file | dependency | updated | ^0.10.0 | ^0.10.1 |
| @effected/glob | dependency | updated | ^0.6.0 | ^0.6.1 |
| @effected/jsonc | dependency | updated | ^0.11.0 | ^0.11.1 |
| @effected/toml | dependency | updated | ^0.7.0 | ^0.7.1 |
| @effected/walker | dependency | updated | ^0.9.0 | ^0.9.1 |
| @effected/workspaces | dependency | updated | ^0.22.0 | ^0.22.1 |
| @effected/xdg | dependency | updated | ^0.5.2 | ^0.5.3 |
| @effected/yaml | dependency | updated | ^0.15.1 | ^0.15.2 |

[#470][#470]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#470]: https://github.com/spencerbeggs/vitest-agent/pull/470

## 0.2.0

### Bug Fixes

- fixes pnpm 12 closure issues

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 5.0.1 | 5.1.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 0.1.3

### Bug Fixes

- Fixed `DataStore.recordIdempotentResponse` inserting with `ON CONFLICT DO NOTHING`, which left a corrupt cached row in place forever — a corrupt row now gets replaced by the handler's fresh result on retry instead of causing every subsequent call to re-execute the write tool [#460][#460]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 5.0.0 | 5.0.1 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#460]: https://github.com/spencerbeggs/vitest-agent/pull/460

## 0.1.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 4.0.0 | 5.0.0 |

## 0.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/config-file | dependency | updated | ^0.9.0 | ^0.10.0 |
| @effected/xdg | dependency | updated | ^0.5.1 | ^0.5.2 |

[#443][#443]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#443]: https://github.com/spencerbeggs/vitest-agent/pull/443

## 0.1.0

### Features

#### Initial release

- `@vitest-agent/engine` is the platform half of the vitest-agent family, split out of `@vitest-agent/sdk`. It owns every Effect service and Live layer, the SQLite client and migrator, the migrations, and the hook programs that the CLI, MCP server, and Vitest plugin share.

- **Services and layers** — `DataStore`, `DataReader`, `Config`, `RunContext`, `ProjectIdentity`, `ProjectDiscovery`, `HistoryTracker`, `DetailResolver`, `FormatSelector`, `OutputRenderer`, `ExecutorResolver`, `DiscoveryRegistry`, `PerClientSessionMap`, `EnvironmentDetector`, each with its `*Live` layer (and `*Test` layers where they exist).

- **`makeSqliteStack(filename, migrations?)`** — the SQLite client plus migrator, fed by the `PROJECT_MIGRATIONS` record. Migrations `0001_initial` and `0002_test_artifacts` ship here.

- **`PlatformLive({ dbPath, env, logLevel?, logFile? })`** — the single platform layer both front ends provide.

- **`resolveProjectDir({ env, cwd })`** — resolves the project directory with precedence `VITEST_AGENT_PROJECT_DIR` → `VITEST_AGENT_REPORTER_PROJECT_DIR` → `CLAUDE_PROJECT_DIR` → `cwd`.

- **Environment-driven layers** — `EnvironmentDetectorLive(env)`, `RunContextLive(env)`, `OutputPipelineLive(env)`, `SidecarPlatformLive(paths, env)`, plus `resolveLogLevel(env, option?)` and `resolveLogFile(env, option?)`. Ambient input is always a parameter; the engine never reads `process`.

- **Hook programs** — `registerAgent`, `endAgent`, `recordSession`, `recordTurn`, `recordTddArtifact`, `recordWorkspaceChanges`, `resolveSessionForRecording`, `resolveHookPaths({ env, projectKey })`, and `recoverSessionContextFromSessionEnv({ projectDir, homeDir })`.

- **`./testing` subpath** — `makeTestLayer(":memory:")`, `DataStoreTestLayer`, and the preset factories (`empty`, `singlePassingRun`, `withFailures`, `flaky`, `withTddTask`).

- **`CURRENT_ENGINE_VERSION`** — inlined at build time for version introspection.

```ts
import { PlatformLive, resolveProjectDir } from "@vitest-agent/engine";

const projectDir = resolveProjectDir({ env: process.env, cwd: process.cwd() });
const platform = PlatformLive({ dbPath: "/path/to/data.db", env: process.env });
```

- Release note: `@vitest-agent/engine` must be published before `@vitest-agent/plugin`, which depends on it. [#420][#420]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | added | — | 4.0.0-rc.115 |
| @effect/sql-sqlite-node | dependency | added | — | 4.0.0-rc.115 |
| @effected/config-file | dependency | added | — | ^0.9.0 |
| @effected/jsonc | dependency | added | — | ^0.11.0 |
| @effected/toml | dependency | added | — | ^0.7.0 |
| @effected/walker | dependency | added | — | ^0.9.0 |
| @effected/workspaces | dependency | added | — | ^0.21.1 |
| @effected/xdg | dependency | added | — | ^0.5.1 |
| @effected/yaml | dependency | added | — | ^0.15.1 |
| @vitest-agent/sdk | dependency | added | — | 4.0.0 |
| effect | dependency | added | — | 4.0.0-rc.115 |
| std-env | dependency | added | — | ^4.2.0 |

[#420][#420]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#420]: https://github.com/spencerbeggs/vitest-agent/pull/420
