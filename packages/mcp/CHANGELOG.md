# @vitest-agent/mcp

## 7.1.0

### Features

- `project` is now optional on `test_errors`, `test_history` and `test_trends`. They use the only recorded project when you omit it; when several are recorded, the refusal lists their names
- `tdd_goal` and `tdd_behavior` `get` results now include `ok: true`, like every other success result
- A `run_tests` timeout result can now carry `runningFiles`, the test files that had not finished

### Bug Fixes

- `run_tests` now ends shortly after its `timeout` budget when a worker is stuck in synchronous code [#897][#897]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 4.2.15 | 4.3.0 |
| @vitest-agent/sdk | dependency | updated | 10.0.3 | 10.1.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#897]: https://github.com/spencerbeggs/vitest-agent/pull/897

## 7.0.15

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/commands | dependency | updated | 0.31.0 | 0.31.1 |
| @effected/git | dependency | updated | 0.51.0 | 0.51.1 |
| @effected/glob | dependency | updated | 0.28.0 | 0.28.1 |
| @effected/kit | dependency | updated | 0.26.0 | 0.26.1 |
| @effected/mcp-kit | dependency | updated | 0.27.0 | 0.27.1 |
| @effected/walker | dependency | updated | 0.41.0 | 0.41.1 |
| @vitest-agent/engine | dependency | updated | 4.2.14 | 4.2.15 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 7.0.14

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/commands | dependency | updated | 0.30.1 | 0.31.0 |
| @effected/git | dependency | updated | 0.50.1 | 0.51.0 |
| @effected/glob | dependency | updated | 0.27.2 | 0.28.0 |
| @effected/kit | dependency | updated | 0.25.0 | 0.26.0 |
| @effected/mcp-kit | dependency | updated | 0.26.1 | 0.27.0 |
| @effected/walker | dependency | updated | 0.40.0 | 0.41.0 |
| @vitest-agent/engine | dependency | updated | 4.2.13 | 4.2.14 |

[#885][#885]

### Maintenance

- `run_tests` resolves the project's `vitest/node` through `ModuleResolver`, the new name of `ModuleResolution` in `@effected/commands` 0.31.0. What it resolves is unchanged. [#885][#885]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#885]: https://github.com/spencerbeggs/vitest-agent/pull/885

## 7.0.13

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/commands | dependency | updated | 0.30.0 | 0.30.1 |
| @vitest-agent/engine | dependency | updated | 4.2.12 | 4.2.13 |

[#883][#883]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#883]: https://github.com/spencerbeggs/vitest-agent/pull/883

## 7.0.12

### Bug Fixes

- The server exits 1 when its client closes stdout, instead of retrying the write. Closing stdin still exits 0
- A request with an invalid `id`, such as `null`, is answered with JSON-RPC error `-32600`, and a line that is not valid UTF-8 with `-32700`. The session continues after either [#880][#880]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.2.1 | 4.2.2 |
| @effected/git | dependency | updated | 0.50.0 | 0.50.1 |
| @effected/mcp-kit | dependency | updated | 0.26.0 | 0.26.1 |
| @effected/walker | dependency | updated | 0.39.0 | 0.40.0 |
| @vitest-agent/engine | dependency | updated | 4.2.11 | 4.2.12 |
| @vitest-agent/sdk | dependency | updated | 10.0.2 | 10.0.3 |
| effect | dependency | updated | 4.2.1 | 4.2.2 |

[#879][#879]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#879]: https://github.com/spencerbeggs/vitest-agent/pull/879

[#880]: https://github.com/spencerbeggs/vitest-agent/pull/880

## 7.0.11

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/commands | dependency | updated | 0.29.0 | 0.30.0 |
| @effected/git | dependency | updated | 0.49.4 | 0.50.0 |
| @effected/glob | dependency | updated | 0.27.1 | 0.27.2 |
| @effected/walker | dependency | updated | 0.38.1 | 0.39.0 |
| @vitest-agent/engine | dependency | updated | 4.2.10 | 4.2.11 |

[#874][#874]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#874]: https://github.com/spencerbeggs/vitest-agent/pull/874

## 7.0.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/git | dependency | updated | 0.49.3 | 0.49.4 |
| @vitest-agent/engine | dependency | updated | 4.2.9 | 4.2.10 |

[#871][#871]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#871]: https://github.com/spencerbeggs/vitest-agent/pull/871

## 7.0.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/git | dependency | updated | 0.49.2 | 0.49.3 |
| @effected/glob | dependency | updated | 0.27.0 | 0.27.1 |
| @effected/walker | dependency | updated | 0.38.0 | 0.38.1 |
| @vitest-agent/engine | dependency | updated | 4.2.8 | 4.2.9 |

[#868][#868]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#868]: https://github.com/spencerbeggs/vitest-agent/pull/868

## 7.0.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/commands | dependency | updated | 0.28.0 | 0.29.0 |
| @effected/git | dependency | updated | 0.48.0 | 0.49.2 |
| @effected/kit | dependency | updated | 0.24.0 | 0.25.0 |
| @effected/mcp-kit | dependency | updated | 0.25.0 | 0.26.0 |
| @vitest-agent/engine | dependency | updated | 4.2.7 | 4.2.8 |

[#866][#866]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#866]: https://github.com/spencerbeggs/vitest-agent/pull/866

## 7.0.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/commands | dependency | updated | 0.27.0 | 0.28.0 |
| @effected/git | dependency | updated | 0.46.0 | 0.48.0 |
| @effected/glob | dependency | updated | 0.26.0 | 0.27.0 |
| @effected/kit | dependency | updated | 0.22.0 | 0.24.0 |
| @effected/mcp-kit | dependency | updated | 0.23.1 | 0.25.0 |
| @effected/walker | dependency | updated | 0.37.0 | 0.38.0 |
| @vitest-agent/engine | dependency | updated | 4.2.6 | 4.2.7 |
| @vitest-agent/sdk | dependency | updated | 10.0.1 | 10.0.2 |

[#862][#862]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#862]: https://github.com/spencerbeggs/vitest-agent/pull/862

## 7.0.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/commands | dependency | updated | 0.26.0 | 0.27.0 |
| @effected/git | dependency | updated | 0.45.0 | 0.46.0 |
| @effected/mcp-kit | dependency | updated | 0.23.0 | 0.23.1 |
| @vitest-agent/engine | dependency | updated | 4.2.5 | 4.2.6 |

[#856][#856]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#856]: https://github.com/spencerbeggs/vitest-agent/pull/856

## 7.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/git | dependency | updated | 0.44.0 | 0.45.0 |
| @effected/glob | dependency | updated | 0.25.0 | 0.26.0 |
| @effected/walker | dependency | updated | 0.36.0 | 0.37.0 |
| @vitest-agent/engine | dependency | updated | 4.2.4 | 4.2.5 |

[#852][#852]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#852]: https://github.com/spencerbeggs/vitest-agent/pull/852

## 7.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/git | dependency | updated | 0.43.0 | 0.44.0 |
| @effected/kit | dependency | updated | 0.21.0 | 0.22.0 |
| @effected/mcp-kit | dependency | updated | 0.22.0 | 0.23.0 |
| @vitest-agent/engine | dependency | updated | 4.2.3 | 4.2.4 |

[#846][#846]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#846]: https://github.com/spencerbeggs/vitest-agent/pull/846

## 7.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.2.0 | 4.2.1 |
| @effected/kit | dependency | updated | 0.20.0 | 0.21.0 |
| @effected/mcp-kit | dependency | updated | 0.21.0 | 0.22.0 |
| @vitest-agent/engine | dependency | updated | 4.2.2 | 4.2.3 |
| @vitest-agent/sdk | dependency | updated | 10.0.0 | 10.0.1 |
| effect | dependency | updated | 4.2.0 | 4.2.1 |

[#844][#844]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#844]: https://github.com/spencerbeggs/vitest-agent/pull/844

## 7.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/commands | dependency | updated | 0.24.0 | 0.26.0 |
| @effected/git | dependency | updated | 0.41.0 | 0.43.0 |
| @effected/kit | dependency | updated | 0.18.0 | 0.20.0 |
| @effected/mcp-kit | dependency | updated | 0.19.0 | 0.21.0 |
| @effected/walker | dependency | updated | 0.35.0 | 0.36.0 |
| @vitest-agent/engine | dependency | updated | 4.2.1 | 4.2.2 |

[#837][#837]

### Maintenance

#### The TDD goal and behavior envelopes declare their success shape to the current kit

- The `tdd_goal` and `tdd_behavior` result schemas now pass the kit's `successWithoutOk` option, because their `get` members answer `found` rather than `ok: true`. The current `@effected/mcp-kit` rejects such an envelope unless it says so. The served output schemas and every tool result are unchanged. [#837][#837]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#837]: https://github.com/spencerbeggs/vitest-agent/pull/837

## 7.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/commands | dependency | updated | 0.23.0 | 0.24.0 |
| @effected/git | dependency | updated | 0.40.0 | 0.41.0 |
| @effected/glob | dependency | updated | 0.24.0 | 0.25.0 |
| @effected/kit | dependency | updated | 0.17.0 | 0.18.0 |
| @effected/mcp-kit | dependency | updated | 0.18.0 | 0.19.0 |
| @effected/walker | dependency | updated | 0.34.0 | 0.35.0 |
| @vitest-agent/engine | dependency | updated | 4.2.0 | 4.2.1 |

[#835][#835]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#835]: https://github.com/spencerbeggs/vitest-agent/pull/835

## 7.0.0

### Breaking Changes

#### `run_tests` drops `scopedNote`

- The `ok` result no longer carries `scopedNote`. The reporter no longer skips native thresholds on a filtered run, so the note had nothing left to explain. Read `scope.key` and `scope.repeatable` for what the run covered, and `verdicts.coverage` for the judgment against targets.

#### `run_tests` collects coverage only when asked

- `run_tests` no longer inherits `coverage.enabled` from the project's Vitest config. A call collects coverage only with the new `coverage: true` parameter. Every other call records the tests and no coverage, which is faster to run and to save.

```json
{ "coverage": true }
```

- Pass `coverage: true` on the run whose coverage you want `test_coverage` or `file_coverage` to answer from. Leave that run unfiltered: coverage from a filtered run covers only the files that ran.
- `scopedNote` is now set only on a filtered run that collected coverage. A filtered run without coverage returns `null`. [#819][#819]

* `run_tests` no longer returns `discoveryLastScannedAt` on its `ok` result. The field reported the last scan of `AgentPlugin.discover()`, which `@vitest-agent/plugin` 7 removes. Stop reading it: the result carries no replacement, and a test count no longer depends on a discovery scan. [#814][#814]

### Features

#### Coverage tools read one scope

- `test_trends`, `test_coverage` and `file_coverage` take an optional `scope`, the key `run_tests` returns in `scope.key`. Without it each answers for the whole workspace.

```json
{ "project": "app", "scope": "tags=!e2e" }
```

- `test_trends` also returns `scope`, the key it answered for, and `scopes`, every scope the project has a trend in. [#823][#823]

#### Coverage reads say how old they are

- `test_coverage` and `file_coverage` return `source` and `freshness` with every coverage result. Coverage is collected only by a coverage run, so a result can be older than the code.

- `source` names the run the numbers came from: `runId`, `timestamp`, `ageSeconds`, `scope`, and `commit`, `branch` and `dirty` when the run recorded them.

- `freshness.status` is `stale` when source files changed after that run, `fresh` when none did, and `unknown` when the run's checkout cannot be compared. A stale result lists the changed files and says to run coverage again.

```json
{
  "source": { "runId": 3069, "timestamp": "2026-12-03T23:54:56.656Z", "ageSeconds": 5400, "scope": "all", "commit": "f39017b" },
  "freshness": { "status": "stale", "changedFiles": ["src/parser.ts"], "changedCount": 1, "note": "1 source file changed after the coverage run. ..." }
}
```

- `file_coverage` judges only the file it was asked about.

#### `test_coverage` judges the baseline

- `test_coverage` returns `baseline`: the totals judged against the highest totals the scope has recorded. `status` is `held`, `regressed` or `no-baseline`. [#826][#826]

#### The tools report and filter by run scope

- `run_tests`: `scope` in an `ok` result has two new fields. `key` names the slice the run was recorded under, and `repeatable` is `false` when `files` or `lastFailed` narrowed it.
- `test_status`: each entry carries the `scope` of the project's latest run.
- `test_history`: a new `scope` input takes a scope key and keeps only that scope's runs. The result lists the project's scopes in `scopes`. [#822][#822]

#### `run_tests` returns two verdicts

- An `ok` result has a new `verdicts` field: `tests` is `passed` or `failed`, and `coverage` is the run's coverage against the project's `coverageTargets`. A missed target never changes `tests`.

- `coverage.status` is `not-evaluated` unless the call passed `coverage: true` with no filter and the project sets targets. `coverage.reason` says which.

- `test_coverage` returns the same verdict as `verdict`, beside `coverage`. [#821][#821]

#### `tag_suggestions` ranks the tests that should be tagged slow or flaky

- A new read-only tool answers "which tests should be tagged slow?" from recorded runs. Each row carries its evidence.

| List | Holds |
| :-- | :-- |
| `addSlow` | tests whose median duration reaches the threshold and that lack the slow tag, slowest first |
| `addSlowFiles` | files whose tests together run long, with some tests untagged |
| `addFlaky` | tests that failed at or after a pass, or passed only on a retry, and that lack the flaky tag |
| `removeSlow` | tests tagged slow whose every recorded duration is below the threshold, in a file that no longer runs long as a whole |

- Inputs are all optional: `project`, `slowThresholdMs` (default 1000), `slowFileThresholdMs` (default 10000), `minRuns` (default 3), `slowTag`, `flakyTag` and `limit` (default 25 rows per list). The tool never edits a test file. [#828][#828]

#### `test_history` reports the tests that failed in CI

- The result gains a `ci` object, built from the run records `vitest-agent db import` has loaded. It is `null` until a CI record is imported for the project.

| Field | Holds |
| :-- | :-- |
| `runs`, `failedRuns` | imported CI runs of the project, and how many failed |
| `firstRun`, `lastRun`, `lastRunCommit`, `lastRunRef` | the window the records cover |
| `tests` | each test that failed, with `failedRuns`, `failedInLatestRun`, and the time, commit, ref and error message of its newest failure |

- `testName`, `modulePath`, `scope` and `maxTests` narrow `ci` as they narrow the rest of the result. The jobs and matrix legs of one CI run each upload a record, and `failedInLatestRun` counts all of them as the newest run. A run record lists failures only, so a test missing from the list did not fail in any imported run. Imported runs change no other field of any tool.

- The `ci` object is experimental in 7.0. Its fields may change in a minor release. [#829][#829]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 4.1.0 | 4.2.0 |
| @vitest-agent/sdk | dependency | updated | 9.3.2 | 10.0.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#814]: https://github.com/spencerbeggs/vitest-agent/pull/814

[#819]: https://github.com/spencerbeggs/vitest-agent/pull/819

[#821]: https://github.com/spencerbeggs/vitest-agent/pull/821

[#822]: https://github.com/spencerbeggs/vitest-agent/pull/822

[#823]: https://github.com/spencerbeggs/vitest-agent/pull/823

[#826]: https://github.com/spencerbeggs/vitest-agent/pull/826

[#828]: https://github.com/spencerbeggs/vitest-agent/pull/828

[#829]: https://github.com/spencerbeggs/vitest-agent/pull/829

## 6.4.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.7 | 4.2.0 |
| @effected/commands | dependency | updated | 0.22.0 | 0.23.0 |
| @effected/git | dependency | updated | 0.39.0 | 0.40.0 |
| @effected/glob | dependency | updated | 0.23.2 | 0.24.0 |
| @effected/kit | dependency | updated | 0.16.0 | 0.17.0 |
| @effected/mcp-kit | dependency | updated | 0.17.0 | 0.18.0 |
| @effected/walker | dependency | updated | 0.33.0 | 0.34.0 |
| @vitest-agent/engine | dependency | updated | 4.0.2 | 4.1.0 |
| @vitest-agent/sdk | dependency | updated | 9.3.1 | 9.3.2 |
| effect | dependency | updated | 4.1.7 | 4.2.0 |

## 6.4.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/git | dependency | updated | 0.37.0 | 0.39.0 |
| @effected/glob | dependency | updated | 0.23.1 | 0.23.2 |
| @vitest-agent/engine | dependency | updated | 4.0.1 | 4.0.2 |

## 6.4.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/git | dependency | updated | 0.36.0 | 0.37.0 |
| @effected/kit | dependency | updated | 0.15.0 | 0.16.0 |
| @effected/mcp-kit | dependency | updated | 0.16.0 | 0.17.0 |
| @vitest-agent/engine | dependency | updated | 4.0.0 | 4.0.1 |

## 6.4.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/git | dependency | updated | 0.35.0 | 0.36.0 |
| @vitest-agent/engine | dependency | updated | 3.6.0 | 4.0.0 |

## 6.4.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/git | dependency | updated | 0.34.0 | 0.35.0 |
| @effected/kit | dependency | updated | 0.14.0 | 0.15.0 |
| @effected/mcp-kit | dependency | updated | 0.15.2 | 0.16.0 |
| @effected/walker | dependency | updated | 0.32.0 | 0.33.0 |
| @vitest-agent/engine | dependency | updated | 3.5.0 | 3.6.0 |
| @vitest-agent/sdk | dependency | updated | 9.3.0 | 9.3.1 |

## 6.4.0

### Features

- A `run_tests` timeout now cancels the run instead of abandoning it, so Vitest ends it as `interrupted` and the tests that finished are saved for the query tools. Before, a timed-out run saved nothing.
- The `{ kind: "timeout" }` result carries a `message` that names the `timeout` parameter and says to scope the run or raise the budget. The `timeout` parameter, the tool description and the `help` text now say the 120 s default suits a scoped run and should be raised for a full suite of a large repo.
- The `help` row for `run_tests` now lists `lastFailed` and says when to pass `projectRoot`.

* `test_history` defaults to the calling agent's git worktree. Every checkout of a repository shares one database, so a worktree used to see the primary checkout's runs as its own. Pass `worktree` with an absolute worktree root for another checkout, or `"all"` for every checkout. The result echoes the `worktree` it read, and older runs that recorded no worktree are always included.
* `test_history` returns at most `maxTests` tests (default 50), with tests that failed recently first. `totalTests` and `truncated` say what was left out. A call with only `project` returned every test with all its runs, about 460 KB on a large repository.
* Each history run carries the `branch` and `worktreeDir` it came from. The SDK's `TestRun` schema gains both as optional fields, and `HistoryRecord` gains an optional `totalTests`.
* `DataReader.getHistory` accepts `worktreeDir` and `maxTests`, and `getFlaky` and `getPersistentFailures` accept `worktreeDir`.

### Bug Fixes

- The reporter now records each run's git worktree root, branch, commit, dirty state and upstream in `test_runs`. Those columns existed but were always empty outside GitHub Actions.
- The plugin's PreToolUse hook passes the caller's working directory to `test_history` as well as `run_tests`, for MCP servers from 6.4.0 on.

* `run_tests` no longer passes the MCP server's own `NODE_PATH` to the tests it runs. The package-manager shim that launched the server sets `NODE_PATH` to that install's `node_modules`, so a test asserting that a bare specifier does not resolve passed under `vitest run` but failed under `run_tests`. The variable is removed for the run and restored afterwards.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 3.4.3 | 3.5.0 |
| @vitest-agent/sdk | dependency | updated | 9.2.2 | 9.3.0 |

## 6.3.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.6 | 4.1.7 |
| @effected/mcp-kit | dependency | updated | 0.15.1 | 0.15.2 |
| @effected/walker | dependency | updated | 0.31.0 | 0.32.0 |
| @vitest-agent/engine | dependency | updated | 3.4.2 | 3.4.3 |
| @vitest-agent/sdk | dependency | updated | 9.2.1 | 9.2.2 |
| effect | dependency | updated | 4.1.6 | 4.1.7 |

## 6.3.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.5 | 4.1.6 |
| @effected/walker | dependency | updated | 0.30.0 | 0.31.0 |
| @vitest-agent/engine | dependency | updated | 3.4.1 | 3.4.2 |
| @vitest-agent/sdk | dependency | updated | 9.2.0 | 9.2.1 |
| effect | dependency | updated | 4.1.5 | 4.1.6 |

## 6.3.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/glob | dependency | updated | 0.23.0 | 0.23.1 |
| @vitest-agent/engine | dependency | updated | 3.4.0 | 3.4.1 |

## 6.3.0

### Features

- `test_status` entries carry `moduleCache` (fs module cache on or off, transform time and share, modules written) when the project's latest run recorded one, and `test_history` returns a `moduleCache` series of the project's recent runs, newest first, to compare cold and warm runs. `triage_brief` shows the latest stat against the previous run per project.

* `run_tests` accepts a `lastFailed` boolean that reruns only the tests that failed in their last run, using Vitest 5.1's last-failed results cache. It counts as a filter, so the scoped-coverage note applies, and it is echoed as `lastFailed` on the `ok` result's `scope` and the `no-match` result's `filter`. When nothing is selected, including with `cache: false`, Vitest's "no test files found" error is returned as the `no-match` result instead of an error.

- `test_errors` rows carry an `attempt` (`retryIndex` and `repeatIndex`, or `null`) naming the retry or repeat that raised the error.
- `test_history` returns `retried[]`: the latest run's tests that ran more than one attempt, with every attempt's state, duration, start time and error ids. It honors `testName` and `modulePath`.
- The `why-flaky` prompt tells the agent to read the per-attempt results to see which attempt failed and how.

* `test_errors` rows carry `traceSteps`: the Vitest 5.1 trace-timeline steps of the failed attempt (name, status, start, duration, depth, locator, location), oldest first and capped at ten. The list is empty when a test recorded no trace.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 3.3.1 | 3.4.0 |
| @vitest-agent/sdk | dependency | updated | 9.1.0 | 9.2.0 |

## 6.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/git | dependency | updated | 0.33.0 | 0.34.0 |
| @vitest-agent/engine | dependency | updated | 3.3.0 | 3.3.1 |

## 6.2.0

### Bug Fixes

- The `why-flaky` prompt notes that fake timers patch `node:timers` and `node:timers/promises` only with `vi.useFakeTimers({ fakeNodeBuiltins: true })`, names the `hypothesis` tool instead of the removed `hypothesis_record`, and explains that `occurrenceCount: 0` marks a signature seen only on attempts that later passed.
- The `failure_signature_get` `occurrenceCount` description now says it counts failed-test occurrences once per test per run and excludes sightings on tests that passed on a retry.

### Refactoring

- Tool handlers read the time from Effect's `Clock` / `DateTime` instead of the wall clock (`cache_health` staleness, TDD task, phase and hypothesis timestamps, `register_agent`, idempotent-replay records), so tests can drive them with `TestClock`. The stored and served formats are unchanged.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.4 | 4.1.5 |
| @effected/git | dependency | updated | 0.32.0 | 0.33.0 |
| @effected/mcp-kit | dependency | updated | 0.15.0 | 0.15.1 |
| @vitest-agent/engine | dependency | updated | 3.2.8 | 3.3.0 |
| @vitest-agent/sdk | dependency | updated | 9.0.5 | 9.1.0 |
| effect | dependency | updated | 4.1.4 | 4.1.5 |
| vitest | peerDependency | updated | ^5.0.0 | ^5.1.0 |

## 6.1.11

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/glob | dependency | updated | 0.22.0 | 0.23.0 |
| @effected/walker | dependency | updated | 0.29.0 | 0.30.0 |
| @vitest-agent/engine | dependency | updated | 3.2.7 | 3.2.8 |

## 6.1.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/commands | dependency | updated | 0.21.0 | 0.22.0 |
| @vitest-agent/engine | dependency | updated | 3.2.6 | 3.2.7 |

## 6.1.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/glob | dependency | updated | 0.21.0 | 0.22.0 |
| @effected/walker | dependency | updated | 0.28.0 | 0.29.0 |
| @vitest-agent/engine | dependency | updated | 3.2.5 | 3.2.6 |

## 6.1.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 3.2.4 | 3.2.5 |

## 6.1.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.3 | 4.1.4 |
| @effected/commands | dependency | updated | ^0.21.0 | 0.21.0 |
| @effected/git | dependency | updated | ^0.32.0 | 0.32.0 |
| @effected/glob | dependency | updated | ^0.21.0 | 0.21.0 |
| @effected/kit | dependency | updated | ^0.14.0 | 0.14.0 |
| @effected/mcp-kit | dependency | updated | ^0.15.0 | 0.15.0 |
| @effected/walker | dependency | updated | ^0.28.0 | 0.28.0 |
| @vitest-agent/engine | dependency | updated | 3.2.3 | 3.2.4 |
| @vitest-agent/sdk | dependency | updated | 9.0.4 | 9.0.5 |
| effect | dependency | updated | 4.1.3 | 4.1.4 |

## 6.1.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/walker | dependency | updated | ^0.27.0 | ^0.28.0 |
| @vitest-agent/engine | dependency | updated | 3.2.2 | 3.2.3 |

## 6.1.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ~4.1.2 | 4.1.3 |
| @effected/commands | dependency | updated | ^0.20.0 | ^0.21.0 |
| @effected/git | dependency | updated | ^0.30.0 | ^0.32.0 |
| @effected/glob | dependency | updated | ^0.20.0 | ^0.21.0 |
| @effected/kit | dependency | updated | ^0.13.0 | ^0.14.0 |
| @effected/mcp-kit | dependency | updated | ^0.14.0 | ^0.15.0 |
| @effected/walker | dependency | updated | ^0.26.0 | ^0.27.0 |
| @vitest-agent/engine | dependency | updated | 3.2.1 | 3.2.2 |
| @vitest-agent/sdk | dependency | updated | 9.0.3 | 9.0.4 |
| effect | dependency | updated | ~4.1.2 | 4.1.3 |

[#701][#701]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#701]: https://github.com/spencerbeggs/vitest-agent/pull/701

## 6.1.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 3.2.0 | 3.2.1 |

## 6.1.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/glob | dependency | updated | ^0.18.0 | ^0.20.0 |
| @effected/kit | dependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/mcp-kit | dependency | updated | ^0.13.0 | ^0.14.0 |
| @effected/walker | dependency | updated | ^0.25.0 | ^0.26.0 |
| @vitest-agent/engine | dependency | updated | 3.1.1 | 3.2.0 |

[#696][#696]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#696]: https://github.com/spencerbeggs/vitest-agent/pull/696

## 6.1.2

### Features

- On the stateless `2026-07-28` MCP revision, `tools/list` and `prompts/list` responses now carry a one-hour private cache hint, so clients can reuse the tool and prompt lists instead of refetching them. [#690][#690]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/glob | dependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/kit | dependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/mcp-kit | dependency | updated | ^0.13.0 | ^0.14.0 |
| @effected/walker | dependency | updated | ^0.25.0 | ^0.25.1 |
| @vitest-agent/engine | dependency | updated | 3.1.1 | 3.1.2 |

[#690][#690]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#690]: https://github.com/spencerbeggs/vitest-agent/pull/690

## 6.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/engine | dependency | removed | ^0.11.0 | — |
| @effected/mcp | dependency | removed | ^0.12.0 | — |
| @effect/platform-node | dependency | updated | ~4.1.1 | ~4.1.2 |
| @effected/commands | dependency | updated | ^0.19.0 | ^0.20.0 |
| @effected/git | dependency | updated | ^0.29.0 | ^0.30.0 |
| @effected/glob | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/walker | dependency | updated | ^0.24.0 | ^0.25.0 |
| @vitest-agent/engine | dependency | updated | 3.1.0 | 3.1.1 |
| @vitest-agent/sdk | dependency | updated | 9.0.2 | 9.0.3 |
| effect | dependency | updated | ~4.1.1 | ~4.1.2 |
| @effected/kit | dependency | added | — | ^0.12.0 |
| @effected/mcp-kit | dependency | added | — | ^0.13.0 |

[#686][#686]

### Maintenance

- Moved onto the `@effected` 0.21 catalog, which renamed the kit libraries this package builds on: `@effected/cli` is now `@effected/cli-kit`, `@effected/mcp` is now `@effected/mcp-kit`, and `@effected/engine` is now `@effected/kit`. Imports changed only. The public API and runtime behavior stay the same. [#686][#686]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#686]: https://github.com/spencerbeggs/vitest-agent/pull/686

## 6.1.0

### Features

- `toolHandlers` is now an `Effect` (the replay store mapped into the handler record) instead of a plain record, so the replay store is built and wrapped once at server build.
- The `ServerLayer` output type widened to `McpServer | McpRequest<"Requires", Scope>`, and the `PromptsLayer` type changed, following Effect 4.1's `McpServer` registrations and per-request requirements. Code that composes these layers directly may need type adjustments.

### Bug Fixes

- `run_tests` root validation now runs in the server fiber.
- A `{ kind: "error" }` result for a non-`Error` rejection now shows the message or its JSON instead of `[object Object]`. [#683][#683]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.7 | ~4.1.1 |
| @effected/commands | dependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/engine | dependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/git | dependency | updated | ^0.27.0 | ^0.29.0 |
| @effected/glob | dependency | updated | ^0.16.0 | ^0.17.0 |
| @effected/mcp | dependency | updated | ^0.11.0 | ^0.12.0 |
| @effected/walker | dependency | updated | ^0.22.0 | ^0.24.0 |
| @vitest-agent/engine | dependency | updated | 3.0.1 | 3.1.0 |
| @vitest-agent/sdk | dependency | updated | 9.0.1 | 9.0.2 |
| effect | dependency | updated | ^4.0.7 | ~4.1.1 |

[#683][#683]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#683]: https://github.com/spencerbeggs/vitest-agent/pull/683

## 6.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.6 | ^4.0.7 |
| @effected/commands | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/engine | dependency | updated | ^0.9.0 | ^0.10.0 |
| @effected/git | dependency | updated | ^0.26.0 | ^0.27.0 |
| @effected/glob | dependency | updated | ^0.15.0 | ^0.16.0 |
| @effected/mcp | dependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/walker | dependency | updated | ^0.21.0 | ^0.22.0 |
| @vitest-agent/engine | dependency | updated | 3.0.0 | 3.0.1 |
| @vitest-agent/sdk | dependency | updated | 9.0.0 | 9.0.1 |
| effect | dependency | updated | ^4.0.6 | ^4.0.7 |

[#665][#665]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#665]: https://github.com/spencerbeggs/vitest-agent/pull/665

## 6.0.0

### Breaking Changes

- Removed the `withIdempotency` export and the idempotency module. Replay of repeated tool calls is now handled by the kit's `ToolReplay`, so remove any direct use of `withIdempotency`.
- TDD error envelopes are now built through `ToolOutcome` and carry a `message` field. `tdd_goal` and `tdd_behavior` keep serving `$defs/TddErrorEnvelope` and `$defs/TddBehaviorErrorEnvelope`, but `error` is now a union of the five tagged TDD errors rather than an open record, so a client that generated types from the served schema sees a stricter shape.

### Features

- `run_tests` accepts a hook-injected `_callerCwd`, the working directory of the agent that made the call. When it sits in a different working tree of the same repository than the resolved Vitest root, the call is refused with `{ kind: "error" }` naming both trees, so a worktree-isolated agent no longer gets results for the wrong tree. Pass `projectRoot` to run in your own worktree. A missing or indeterminate `_callerCwd` never refuses (#275) [#658][#658]

* `run_tests` now returns an optional `runDiagnostics` object (performance hints, post-run timing, persistence status) alongside the existing result (#544)
* `run_tests` `suggestedActions` now merges configuration actions first, then diagnostic actions such as "Results were not saved" or slow post-run work [#657][#657]

### Bug Fixes

- `run_tests` is serialized on an exclusive lane with `ProcessScope` and `StdioCapture`, so a hung `vitest.start` no longer wedges cancellation.
- The crash-injection environment variable is parsed through `McpGuard`. [#659][#659]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 2.1.0 | 3.0.0 |
| @vitest-agent/sdk | dependency | updated | 8.0.0 | 9.0.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#657]: https://github.com/spencerbeggs/vitest-agent/pull/657

[#658]: https://github.com/spencerbeggs/vitest-agent/pull/658

[#659]: https://github.com/spencerbeggs/vitest-agent/pull/659

## 5.4.0

### Features

- Export every tool's `Tool` value and `handle<Name>` handler from the package entry, alongside the input and result schemas. `toolHandlers` already exposed the handler types, and under TypeScript 7.1 its declaration names each handler instead of inlining the signature, so the handlers are now first-class exports.
- Export the input and result schemas and types for `hypothesis`, `tdd_task`, `tdd_goal`, and `tdd_behavior`, which were missing from the entry. [#649][#649]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/git | dependency | updated | ^0.25.0 | ^0.25.1 |
| @effected/walker | dependency | updated | ^0.20.0 | ^0.20.1 |
| @vitest-agent/engine | dependency | updated | 2.0.1 | 2.1.0 |

[#649][#649]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#649]: https://github.com/spencerbeggs/vitest-agent/pull/649

## 5.3.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/walker | dependency | updated | ^0.19.0 | ^0.20.0 |
| @vitest-agent/engine | dependency | updated | 2.0.0 | 2.0.1 |

[#647][#647]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#647]: https://github.com/spencerbeggs/vitest-agent/pull/647

## 5.3.0

### Features

- `run_tests` errors can carry `reason: "stale-install"` with a remedy to restart the MCP server via `/mcp`, when the project's Vitest install changed under the running server
- `run_tests` results can include `suggestedActions`, such as coverage-config warnings
- `test_history` returns `strayOutput` with `runs`, `runsWithStrayOutput` and `latest`; `test_status` entries can carry `strayOutput`; `triage_brief` adds a stray-output line

### Bug Fixes

- The `run_tests` help text lists `projectRoot` instead of the removed `format` parameter [#645][#645]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 1.2.0 | 2.0.0 |
| @vitest-agent/sdk | dependency | updated | 7.1.0 | 8.0.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#645]: https://github.com/spencerbeggs/vitest-agent/pull/645

## 5.2.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 1.1.2 | 1.2.0 |
| @vitest-agent/sdk | dependency | updated | 7.0.5 | 7.1.0 |

## 5.2.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/git | dependency | updated | ^0.24.0 | ^0.25.0 |
| @vitest-agent/engine | dependency | updated | 1.1.1 | 1.1.2 |

[#639][#639]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#639]: https://github.com/spencerbeggs/vitest-agent/pull/639

## 5.2.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.5 | ^4.0.6 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.5 | ^4.0.6 |
| @effected/engine | dependency | updated | ^0.7.0 | ^0.8.0 |
| @effected/git | dependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/mcp | dependency | updated | ^0.8.0 | ^0.9.0 |
| @effected/walker | dependency | updated | ^0.18.0 | ^0.19.0 |
| @vitest-agent/engine | dependency | updated | 1.1.0 | 1.1.1 |
| @vitest-agent/sdk | dependency | updated | 7.0.4 | 7.0.5 |
| effect | dependency | updated | ^4.0.5 | ^4.0.6 |

[#634][#634]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#634]: https://github.com/spencerbeggs/vitest-agent/pull/634

## 5.2.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 1.0.6 | 1.1.0 |

## 5.2.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.4 | ^4.0.5 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.4 | ^4.0.5 |
| @effected/engine | dependency | updated | ^0.6.0 | ^0.7.0 |
| @effected/git | dependency | updated | ^0.22.0 | ^0.23.0 |
| @effected/mcp | dependency | updated | ^0.7.0 | ^0.8.0 |
| @effected/walker | dependency | updated | ^0.17.0 | ^0.18.0 |
| @vitest-agent/engine | dependency | updated | 1.0.5 | 1.0.6 |
| @vitest-agent/sdk | dependency | updated | 7.0.3 | 7.0.4 |
| effect | dependency | updated | ^4.0.4 | ^4.0.5 |

[#616][#616]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#616]: https://github.com/spencerbeggs/vitest-agent/pull/616

## 5.2.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.3 | ^4.0.4 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.3 | ^4.0.4 |
| @effected/engine | dependency | updated | ^0.5.0 | ^0.6.0 |
| @effected/git | dependency | updated | ^0.21.0 | ^0.22.0 |
| @effected/mcp | dependency | updated | ^0.6.0 | ^0.7.0 |
| @effected/walker | dependency | updated | ^0.16.0 | ^0.17.0 |
| @vitest-agent/engine | dependency | updated | 1.0.4 | 1.0.5 |
| @vitest-agent/sdk | dependency | updated | 7.0.2 | 7.0.3 |
| effect | dependency | updated | ^4.0.3 | ^4.0.4 |

[#610][#610]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#610]: https://github.com/spencerbeggs/vitest-agent/pull/610

## 5.2.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.2 | ^4.0.3 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.2 | ^4.0.3 |
| @effected/engine | dependency | updated | ^0.4.1 | ^0.5.0 |
| @effected/git | dependency | updated | ^0.20.1 | ^0.21.0 |
| @effected/mcp | dependency | updated | ^0.5.1 | ^0.6.0 |
| @effected/walker | dependency | updated | ^0.15.1 | ^0.16.0 |
| @vitest-agent/engine | dependency | updated | 1.0.3 | 1.0.4 |
| @vitest-agent/sdk | dependency | updated | 7.0.1 | 7.0.2 |
| effect | dependency | updated | 4.0.2 | ^4.0.3 |

[#600][#600]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#600]: https://github.com/spencerbeggs/vitest-agent/pull/600

## 5.2.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.2 | 4.0.2 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.2 | 4.0.2 |
| @effected/engine | dependency | updated | ^0.4.0 | ^0.4.1 |
| @effected/git | dependency | updated | ^0.20.0 | ^0.20.1 |
| @effected/mcp | dependency | updated | ^0.5.0 | ^0.5.1 |
| @effected/walker | dependency | updated | ^0.15.0 | ^0.15.1 |
| @vitest-agent/engine | dependency | updated | 1.0.2 | 1.0.3 |
| @vitest-agent/sdk | dependency | updated | 7.0.0 | 7.0.1 |
| effect | dependency | updated | ^4.0.2 | 4.0.2 |

[#596][#596]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#596]: https://github.com/spencerbeggs/vitest-agent/pull/596

## 5.2.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 1.0.1 | 1.0.2 |

## 5.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 1.0.0 | 1.0.1 |

## 5.2.0

### Features

- `run_tests` results now include `report.strayOutput` next to `consoleLeaks`. It reports output that tests, or child processes they start, wrote straight to stdout or stderr during the run. [#575][#575]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.0 | ^4.0.2 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.0 | ^4.0.2 |
| @effected/engine | dependency | updated | ^0.3.0 | ^0.4.0 |
| @effected/mcp | dependency | updated | ^0.4.0 | ^0.5.0 |
| @vitest-agent/engine | dependency | updated | 0.6.1 | 1.0.0 |
| @vitest-agent/sdk | dependency | updated | 6.1.0 | 7.0.0 |
| effect | dependency | updated | ^4.0.0 | ^4.0.2 |

[#575][#575]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#575]: https://github.com/spencerbeggs/vitest-agent/pull/575

## 5.1.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.6.0 | 0.6.1 |
| @vitest-agent/sdk | dependency | updated | 6.0.0 | 6.1.0 |

## 5.1.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.5.0 | 0.6.0 |

## 5.1.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.4.0 | 0.5.0 |
| @vitest-agent/sdk | dependency | updated | 5.2.0 | 6.0.0 |

## 5.1.6

### Bug Fixes

- Fixed a `Cannot find package 'redis'` crash of `vitest-agent-mcp` in packed installs by importing `@effect/platform-node` through subpaths in the `run_tests` tool. [#539][#539]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.118 | ^4.0.0 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.118 | ^4.0.0 |
| @effected/engine | dependency | updated | ^0.2.0 | ^0.3.0 |
| @effected/git | dependency | updated | ^0.19.0 | ^0.20.0 |
| @effected/mcp | dependency | updated | ^0.3.0 | ^0.4.0 |
| @effected/walker | dependency | updated | ^0.14.0 | ^0.15.0 |
| @vitest-agent/engine | dependency | updated | 0.3.2 | 0.4.0 |
| @vitest-agent/sdk | dependency | updated | 5.1.3 | 5.2.0 |
| effect | dependency | updated | 4.0.0-rc.118 | ^4.0.0 |

[#539][#539]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#539]: https://github.com/spencerbeggs/vitest-agent/pull/539

## 5.1.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.3.1 | 0.3.2 |

## 5.1.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.3.0 | 0.3.1 |

## 5.1.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.2.11 | 0.3.0 |

## 5.1.2

### Bug Fixes

- `run_tests` now runs from the validated `projectRoot` for the duration of the run and restores the previous working directory afterwards, so a `projectRoot` pointing at a git worktree collects and runs that worktree's tests instead of the MCP server's boot checkout. Previously a `vitest.config.ts` calling `AgentPlugin.discover()` with no arguments located the workspace from `process.cwd()`, which inside the long-lived server was the boot checkout (#512). [#521][#521]

* `run_tests` now returns a `kind: "error"` result naming the missing file when the `vitest/node` entry the server resolved no longer exists on disk, and tells you to restart the vitest-agent MCP server (in Claude Code: `/mcp`). This happens when the lockfile is regenerated mid-session and pnpm moves vitest's store directory. Previously every test file failed with `[vitest-pool]: Worker forks emitted error.` and a total of 0, with no hint of the cause (#461). [#521][#521]

### Refactoring

- `run_tests` finds the Vitest config for its root with `@effected/walker`, bounded at the repository root reported by `@effected/git`, instead of a hand-written directory walk. The lookup rules are unchanged: `vitest.config.*` before `vite.config.*`, the nearest directory wins, and the walk stops at the repository root, including in a linked worktree or a symlinked checkout (#384).
- The same-repository check for an explicit `projectRoot` now uses `@effected/git`'s `commonDir` instead of a hand-written `git rev-parse` call. It still accepts a sibling worktree of the server's repository and refuses a path in any other repository.
- The logic that derives a run's scope and shapes its `ok` and `no-match` results now lives in pure helpers, separate from the Vitest run lifecycle. Results are unchanged (#336).

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.2.10 | 0.2.11 |
| @effected/git | dependency | added | — | ^0.19.0 |
| @effected/walker | dependency | added | — | ^0.14.0 |

### Other

- `run_tests` now needs git 2.31 or newer when you pass `projectRoot`, because the repository check uses `git rev-parse --path-format=absolute`. [#521][#521]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#521]: https://github.com/spencerbeggs/vitest-agent/pull/521

## 5.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.2.9 | 0.2.10 |

## 5.1.0

### Features

- The `@effected/mcp` `0.3.0` upgrade changes how a tool call with an unrecognized parameter is reported. Every invalid-parameter violation across every level of the input now comes back in a single response instead of surfacing one at a time, and each violation names its path-qualified location, for example:

```text
Invalid parameters for tool 'run_tests': Expected no excess property
  at ["testFiles"]
Accepted params at the root: filter, tags, updateSnapshots
```

- A zero-parameter tool now reports `This tool accepts no params.` The key named and the accepted-params list are still present at every level; only the surrounding text format changed from the previous `Unrecognized parameter(s): X. Accepted params: …` shape. An agent parsing that literal string should update its matching to the new format. [#514][#514]

### Bug Fixes

- Fixes runtime incompatibility with `effect` `4.0.0-rc.118` and the current `@effected` kit. Published `5.0.1` pins `effect`/`@effect/platform-node`/`@effect/sql-sqlite-node` to `4.0.0-rc.117` and the `@effected/mcp` `0.2.x` range; installed next to a consumer on `rc.118` this fails at import time. This release moves the dependency range to `4.0.0-rc.118` and `@effected/mcp` `^0.3.0`, and renames every `effect/unstable/*` import to its `effect/*` equivalent.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.117 | 4.0.0-rc.118 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.117 | 4.0.0-rc.118 |
| @effected/engine | dependency | updated | ^0.1.0 | ^0.2.0 |
| @effected/mcp | dependency | updated | ^0.2.0 | ^0.3.0 |
| @vitest-agent/engine | dependency | updated | 0.2.8 | 0.2.9 |
| @vitest-agent/sdk | dependency | updated | 5.1.2 | 5.1.3 |
| effect | dependency | updated | 4.0.0-rc.117 | 4.0.0-rc.118 |

[#514][#514]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#514]: https://github.com/spencerbeggs/vitest-agent/pull/514

## 5.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.2.7 | 0.2.8 |

## 5.0.0

### Breaking Changes

#### Server rebuilt on the `@effected/mcp` front-end kit

- The MCP server now runs on `@effected/mcp`'s `McpToolkit` and `McpStdio` transport instead of hand-rolled stdio plumbing. Served tool input schemas are unchanged, so well-formed requests are unaffected, but several failure and remediation shapes changed:

- The `UnexpectedToolError` envelope is gone. An undeclared tool failure now surfaces the kit's scrubbed message, `Tool execution failed due to an internal server error.`, instead of the previous error shape.

- `tdd_goal`, `tdd_behavior`, and `tdd_phase_transition_request` remediation objects rename `humanHint` to `hint`, matching the engine's `Remediation` shape. `suggestedTool` and `suggestedArgs` are now optional on that schema.

- The `registerStrictToolkit` export is removed.

- Agents and clients that pattern-matched on the old `UnexpectedToolError` shape or on `humanHint` need to update; everything else keeps working unmodified.

### Features

- Malformed stdin lines are now answered with proper JSON-RPC `-32700` (parse error) or `-32600` (invalid request) responses.
- Every served tool now carries an object-rooted `outputSchema` (#489).
- Agent-actionable failures — unknown ids passed to `hypothesis` record/validate, `tdd_task` start with an unknown `chatId`/`sessionId`, and similar — are declared refusals that name the fix directly in the result, rather than generic errors.
- `ping` now reports a `distribution` field.
- `run_tests` responds to unsafe/invalid arguments with a `{ kind: "error" }` result instead of throwing.
- Unknown-key validation messages now end with a period.
- Server instructions now tell agents to read `structuredContent` only.
- `main(options?)` accepts an options object and threads a `distribution` value through server startup.
- Invalid params to the seven action-keyed tools answer JSON-RPC `-32602` on the 2025-06-18 protocol, exactly like every other tool, via `@effected/mcp`'s `McpToolkit.unionTool`.
- Crash guards run through `@effected/mcp/guard`: an uncaught exception before the stdio transport connects exits 1 without serving, and after connect it is logged and the server keeps serving. [#502][#502]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.2.6 | 0.2.7 |
| @effected/engine | dependency | added | — | ^0.1.0 |
| @effected/mcp | dependency | added | — | ^0.2.0 |

[#502][#502]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#502]: https://github.com/spencerbeggs/vitest-agent/pull/502

## 4.3.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.2.5 | 0.2.6 |

## 4.3.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.116 | 4.0.0-rc.117 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.116 | 4.0.0-rc.117 |
| @vitest-agent/engine | dependency | updated | 0.2.4 | 0.2.5 |
| @vitest-agent/sdk | dependency | updated | 5.1.1 | 5.1.2 |
| effect | dependency | updated | 4.0.0-rc.116 | 4.0.0-rc.117 |

[#491][#491]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#491]: https://github.com/spencerbeggs/vitest-agent/pull/491

## 4.3.0

### Features

#### Prompt titles

- The six framing prompts now serve a human-readable `title` in `prompts/list`, so clients with a prompt picker show "Triage Recent Failures", "Diagnose a Flaky Test", "Find What Broke a Test", "Explain a Failure Class", "Resume TDD Work" and "Generate a Session Wrapup" instead of the snake_case names. The `name` stays the stable key.

#### JSON text channel

- Every successful tool result now sends the same object in both places: the typed result in `structuredContent`, and that result serialized as JSON in `content[0].text`. The per-tool markdown renderings are gone. Claude Code forwards only `structuredContent` to the model, so they were never read there. Clients that read only `content` (for example Cursor or MCP Apps hosts) now see JSON, which is what the MCP spec recommends. Result fields that carry markdown as data, such as `triage_brief.markdown`, `wrapup_prompt.markdown` and `help.helpText`, are unchanged.

- `RenderText` is deprecated. It is still exported so existing `.annotate(RenderText, ...)` calls compile, but the server no longer reads it. It will be removed in the next major.

### Documentation

- The `help` text no longer advertises a `format` parameter on `test_errors`, which the tool never accepted. [#488][#488]

### Refactoring

- `registerStrictToolkit` now treats every tool as `Tool.Strict`. Tool inputs are decoded with Effect's native excess-property rejection, and the served input schemas come from Effect's own strict JSON Schema document. The rejection message is unchanged: it still names every unrecognized key and lists the accepted params.

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#488]: https://github.com/spencerbeggs/vitest-agent/pull/488

## 4.2.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.2.3 | 0.2.4 |

## 4.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.2.2 | 0.2.3 |

## 4.2.0

### Features

#### MCP protocol 2026-07-28 and server instructions

- The server now offers the stateless `2026-07-28` MCP protocol (SEP-2575) alongside the stateful `2025-11-25` and `2025-06-18` revisions. A client on `2026-07-28` skips the `initialize` handshake, discovers the server with `server/discover`, and carries the protocol version in every request's `_meta`; every result on that revision is wrapped in the stateless frame (`_meta["io.modelcontextprotocol/serverInfo"]`, `resultType: "complete"`). Clients that still open with `initialize` — Claude Code's default stdio session, Copilot, Cursor, the Inspector — keep negotiating `2025-11-25` or `2025-06-18` unchanged. Measured with Claude Code 2.1.278: the default (and `MCP_PROTOCOL_NEGOTIATION=legacy`) session opens with `initialize` on `2025-11-25`; `MCP_PROTOCOL_NEGOTIATION=auto` opens with `server/discover` on `2026-07-28`.

- `SERVER_INSTRUCTIONS` (exported) is now served as the MCP `instructions` field on both the `initialize` and the `server/discover` result: what the server is for, which tool to call first, the strict-input rule, and how to read the `structuredContent` / `content[0].text` channels and the `ok: false` domain-error envelopes versus an `isError` result.

- The `2025-03-26` protocol revision is no longer offered.

### Refactoring

- `registerStrictToolkit` is rebased line-for-line on Effect rc.116's `McpServer.registerToolkit`: it mirrors `Tool.Strict` (strict decode, `additionalProperties: false` on the served document, a defect for a strict dynamic tool), classifies failures by `Toolkit.FailureOrigin`, and reports internal failures through `ErrorReporter` before rendering the `UnexpectedToolError` envelope. Its handlers now require `McpSchema.McpRequestContext` in place of the legacy `McpServerClient`.
- A declared tool failure is no longer logged at error level before it is rendered, matching rc.116; internal failures and defects are still logged.
- `outputSchema` is served only when the result schema is object-rooted, because `@modelcontextprotocol/sdk`'s `ToolSchema` requires `outputSchema.type === "object"` while rc.116 accepts any JSON object (upstream: Effect-TS/effect#8315). [#476][#476]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.115 | 4.0.0-rc.116 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.115 | 4.0.0-rc.116 |
| @vitest-agent/engine | dependency | updated | 0.2.1 | 0.2.2 |
| @vitest-agent/sdk | dependency | updated | 5.1.0 | 5.1.1 |
| effect | dependency | updated | 4.0.0-rc.115 | 4.0.0-rc.116 |

[#476][#476]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#476]: https://github.com/spencerbeggs/vitest-agent/pull/476

## 4.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.2.0 | 0.2.1 |

## 4.1.0

### Bug Fixes

- fixes pnpm 12 closure issues

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.1.3 | 0.2.0 |
| @vitest-agent/sdk | dependency | updated | 5.0.1 | 5.1.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 4.0.3

### Bug Fixes

- Removed the unreachable legacy hypothesis idempotency key spec [#450][#450]

* Fixed the `test` tool's attachment budgeting to charge each inline body its actual utf-8 byte length on the wire instead of its decoded `byteSize` — a base64-encoded body was undercounted by about a third, letting responses overrun `maxBytes` [#460][#460]

- `ServerLayer` no longer requires the engine's `OutputRenderer` service — no tool or prompt ever used it, so embedders and test harnesses no longer have to provide an output-pipeline layer for nothing [#451][#451]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.1.2 | 0.1.3 |
| @vitest-agent/sdk | dependency | updated | 5.0.0 | 5.0.1 |

### Thanks

Thanks to [@antoleod](https://github.com/antoleod) and [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#450]: https://github.com/spencerbeggs/vitest-agent/pull/450

[#451]: https://github.com/spencerbeggs/vitest-agent/pull/451

[#460]: https://github.com/spencerbeggs/vitest-agent/pull/460

## 4.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.1.1 | 0.1.2 |
| @vitest-agent/sdk | dependency | updated | 4.0.0 | 5.0.0 |

## 4.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.1.0 | 0.1.1 |

## 4.0.0

### Breaking Changes

#### Rebuilt on Effect's native `McpServer`

- The MCP server now runs on `effect/unstable/ai`'s `McpServer` over stdio. `@modelcontextprotocol/sdk`, `@trpc/server`, and `zod` are gone from the dependency tree. All 30 tool names and every `action` / `kind` discriminator value are unchanged.

#### Exports removed

- `buildMcpServer`, `startMcpServer`, `appRouter`, `McpContext`, `createCallerFactory`, `McpLive`, `parseSessionEnvExports`, and `recoverSessionContextFromSessionEnv` are no longer exported (the last two live in `@vitest-agent/engine`).

#### Wire behavior changes

- **Unknown keys** are still rejected with a message naming the key and the accepted params, but the frame differs by protocol: on `2025-11-25` it is an `isError` tool result; on older protocols it is a JSON-RPC `-32602` error.
- **Numeric params are strict.** Strings such as `"limit": "5"` or `"timeout": "120"` are rejected — send numbers.
- **`tdd_progress_push`** emits its event as a standard `notifications/message` frame with logger `vitest-agent/channel`, replacing the custom `notifications/claude/channel` method.
- **`register_agent`** results with `ok: false` no longer set `isError`.
- Prompt titles are no longer advertised in `prompts/list`.
- All logs go to stderr; stdout carries only the protocol stream.
- A clean stdin close exits `0` (previously `130`). Startup failures exit `1` with a `startup failed:` line on stderr.
- Protocol versions are offered newest-first: `2025-11-25`, `2025-06-18`, `2025-03-26`.

### Features

#### `./main` entry point

- `main()` owns the process and is published at `@vitest-agent/mcp/main`; `bin.ts` is a shim over it so `@vitest-agent/plugin` can ship the same `vitest-agent-mcp` bin.

#### New exports

- `ServerLayer` — the full server graph; `ToolsLayer`, `Kit`, and `toolHandlers` for the toolkit; `PromptsLayer` for the six prompts
- `McpSession` and the session helpers (`createSessionContextRef`, `createCurrentSessionIdRef`, `sessionContextFromEnv`)
- `registerStrictToolkit` — registers a toolkit whose inputs are strict at every object level
- `RenderText` and `withIdempotency`
- Every tool's `Input` / `Result` schema (for example `RunTestsInput`, `RunTestsResult`, `TddProgressPushInput`, `RegisterAgentResult`) with matching `*Type` type exports [#420][#420]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @modelcontextprotocol/sdk | dependency | removed | ^1.30.0 | — |
| @trpc/server | dependency | removed | ^11.18.0 | — |
| zod | dependency | removed | ^4.6.2 | — |
| @vitest-agent/sdk | dependency | updated | 3.1.2 | 4.0.0 |
| @vitest-agent/engine | dependency | added | — | 0.1.0 |

[#420][#420]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#420]: https://github.com/spencerbeggs/vitest-agent/pull/420

## 3.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| zod | dependency | updated | ^4.5.4 | ^4.6.2 |

[#418][#418]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#418]: https://github.com/spencerbeggs/vitest-agent/pull/418

## 3.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.112 | 4.0.0-rc.115 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.112 | 4.0.0-rc.115 |
| @vitest-agent/sdk | dependency | updated | 3.1.1 | 3.1.2 |
| effect | dependency | updated | 4.0.0-rc.112 | 4.0.0-rc.115 |

[#416][#416]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#416]: https://github.com/spencerbeggs/vitest-agent/pull/416

## 3.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 3.1.0 | 3.1.1 |

## 3.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 3.0.0 | 3.1.0 |

## 3.0.0

### Breaking Changes

#### Requires Vitest 5

- The `vitest` peer range moves to `^5.0.0`. Vitest 4 is no longer
  supported, and `vite` must now be installed explicitly because Vitest 5
  declares it as a required peer rather than a regular dependency.

#### `run_tests` rejects a `projectRoot` with no reachable config

- Vitest 5 probes only the given `root` for a config file and no longer
  walks up through ancestor directories. A `run_tests` call passing an
  explicit `projectRoot` that points at a package subtree previously found
  the workspace config by that upward walk; under Vitest 5 it would find
  nothing, run on pure defaults, never load `AgentPlugin`, write no rows,
  and still report success.

- `run_tests` now resolves the config itself and passes it alongside the
  caller's verbatim `root`. When no `vitest.config.*` or `vite.config.*`
  exists at or above the supplied `projectRoot` within the repository, the
  call returns an error envelope naming the path instead of a silent
  empty pass.

### Features

- `test_errors` rows now carry an `annotations` array — the test annotations the author recorded via `context.annotate`, rendered in both the markdown and XML formats.

- The `test` tool gains `annotations` and `artifacts` actions, both scoped to one test by `fullName` (plus optional `project` / `modulePath`) and returning descriptors — content type, path, byte size — never raw bytes by default. Pass `maxBytes` (default `0`) to include inline attachment bodies up to that total byte budget; a body already too large to have been persisted inline is never returned regardless of `maxBytes`.

- Help text documents both new actions and disambiguates the `test` tool's `artifacts` action — Vitest test artifacts — from `tdd_artifact_list`'s TDD artifacts, which are unrelated red/green evidence rows. [#380][#380]

### Bug Fixes

- `run_tests` moved to the non-deprecated
  `createVitest(options, viteOverrides, vitestOptions)` overload; the
  `mode` first argument is deprecated in Vitest 5. [#380][#380]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.5.1 | 3.0.0 |
| vitest | peerDependency | updated | ^4.1.0 | ^5.0.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#380]: https://github.com/spencerbeggs/vitest-agent/pull/380

## 2.4.15

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.109 | 4.0.0-rc.112 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.109 | 4.0.0-rc.112 |
| @vitest-agent/sdk | dependency | updated | 2.5.0 | 2.5.1 |
| effect | dependency | updated | 4.0.0-rc.109 | 4.0.0-rc.112 |

[#377][#377]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#377]: https://github.com/spencerbeggs/vitest-agent/pull/377

## 2.4.14

### Refactoring

- `createCurrentSessionIdRef` is now backed by Effect's `MutableRef` instead of a hand-rolled closure cell (issue #331). The `CurrentSessionIdRef` interface and its `get`/`set` semantics are unchanged. [#375][#375]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#375]: https://github.com/spencerbeggs/vitest-agent/pull/375

## 2.4.13

### Bug Fixes

- `test_coverage` now renders the enforced `coverage.thresholds` and the aspirational `coverageTargets` as separate columns/sections, and splits files below the enforced threshold (build-blocking) from files below the aspirational target (informational) instead of reporting the target as the enforced threshold (#237).
- `run_tests` no longer fails coverage thresholds on a single-file or otherwise scoped call. The result gains a `scopedNote` field (also folded into the markdown summary) explaining that thresholds were skipped because the run only covered a subset of the project's test files (#160). [#358][#358]

* `run_tests` now models its run timeout as a typed Effect error instead of racing a `Promise` against a `setTimeout` that rejected with the string sentinel `"VITEST_TIMEOUT"`. An ordinary error whose message happened to be exactly `"VITEST_TIMEOUT"` was previously misreported as a timeout; it now correctly surfaces through the `{ kind: "error" }` envelope, while a real timeout still reports `{ kind: "timeout" }` (#320). [#366][#366]

- The served MCP schema for the `test` tool now accepts the `for_tag` action, and for the `inventory` tool now accepts the `tag` kind — both were already handled by the tRPC router but were rejected at the transport boundary before ever reaching it (#335).
- Each consolidated tool's served enum (the `test` tool's `action`, the `inventory` tool's `kind`, and their siblings) is now built from a discriminant tuple exported by the tool's own module, with a compile-time and runtime drift guard, so the MCP-SDK-side registration can no longer silently diverge from the tRPC input union (#335). [#359][#359]

* The served schema for `tdd_artifact_list` now carries a `suite` field on each returned artifact row, matching the `@vitest-agent/sdk` `TddArtifactRow` shape (#363). [#366][#366]

- `tdd_phase_transition_request` threads `current_phase_id` through to the D2 evidence-binding check, so a test first authored in an earlier phase and re-run inside the current phase is no longer wrongly denied (#245).
- `run_tests` summary now warns only on the actionable console-leak total and prints a separate informational note for console output captured from failing tests, instead of flagging every red run as a leak (#263). [#356][#356]

* `tdd_phase_transition_request`'s `missing_artifact_evidence` denial now diagnoses the detached-session case: when other sessions of the same conversation recorded artifacts recently, the hint names the count and the `VITEST_AGENT_TDD_TASK_ID` escape hatch instead of just reporting "no artifact found" (#144). [#359][#359]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.13 | 2.5.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#356]: https://github.com/spencerbeggs/vitest-agent/pull/356

[#358]: https://github.com/spencerbeggs/vitest-agent/pull/358

[#359]: https://github.com/spencerbeggs/vitest-agent/pull/359

[#366]: https://github.com/spencerbeggs/vitest-agent/pull/366

## 2.4.12

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| zod | dependency | updated | ^4.4.3 | ^4.5.4 |

[#346][#346]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#346]: https://github.com/spencerbeggs/vitest-agent/pull/346

## 2.4.11

### Refactoring

- Extract shared per-project target resolution and non-empty group accumulation into a private helper used by `inventory` and `test`, reducing duplicated query/aggregation paths while preserving each tool's response shape and counts. [#340][#340]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.12 | 2.4.13 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#340]: https://github.com/spencerbeggs/vitest-agent/pull/340

## 2.4.10

### Refactoring

- Replace the `run_tests` in-process Promise-chain lock with an Effect semaphore to keep concurrent test invocations serialized with native v4 synchronization primitives. [#334][#334]

* Make `test_overview` and `test_history` DataReader bundles pass an explicit `Effect.all(..., { concurrency: "unbounded" })` option so those independent reads keep intentional concurrent-start scheduling.

### Tests

- Add `packages/mcp/__test__/effect-concurrency.test.ts` to pin concurrent start behavior for the `test_overview` and `test_history` query bundles. [#332][#332]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#332]: https://github.com/spencerbeggs/vitest-agent/pull/332

[#334]: https://github.com/spencerbeggs/vitest-agent/pull/334

## 2.4.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.11 | 2.4.12 |

## 2.4.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.10 | 2.4.11 |

## 2.4.7

### Bug Fixes

- Fixed `run_tests` collecting zero tests when the MCP server boots inside a monorepo package subtree. Vitest finds the config file by walking up from `root`, but resolves that config's relative `globalSetup` / `setupFiles` entries back down from `root` -- so a package-subtree boot dir loaded the repo-root config while resolving its relative `globalSetup` against the subtree, producing a nonexistent path and failing to load. `run_tests` now auto-anchors an unsupplied `projectRoot` at the directory of the vitest (or vite, as a fallback) config Vitest would load anyway, bounded at the git root, so `root` and the config's directory can no longer disagree. An explicitly supplied, validated `projectRoot` is unaffected and still used verbatim.

- The served `run_tests` tool description and its `projectRoot` parameter description are updated to match -- they previously said the server's Vitest root was "frozen at boot"; they now describe the config-anchored default and confirm a supplied `projectRoot` is used verbatim. [#305][#305]

* Fixed `run_tests` resolving `vitest/node` from `@vitest-agent/mcp`'s own install location instead of the project under test's root. Because `vitest` is a peerDependency, pnpm can materialize more than one physical instance of the same vitest version, and driving the wrong copy corrupted the module-level `SnapshotClient` singleton -- every `toMatchSnapshot()` assertion failed with "The snapshot state for '\<file>' is not found" while every non-snapshot assertion passed. `vitest/node` is now resolved anchored at the run's validated project root via `createRequire`, falling back to the bare `"vitest/node"` specifier when no local vitest is resolvable from that root. [#305][#305]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#305]: https://github.com/spencerbeggs/vitest-agent/pull/305

## 2.4.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.9 | 2.4.10 |

## 2.4.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.8 | 2.4.9 |

## 2.4.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.7 | 2.4.8 |

## 2.4.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.6 | 2.4.7 |

## 2.4.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.5 | 2.4.6 |

## 2.4.1

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | vitest | peerDependency | updated | 4.1.11 | ^4.1.0 | [#278][#278] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#278]: https://github.com/spencerbeggs/vitest-agent/pull/278

## 2.4.0

### Features

- `run_tests` accepts an optional `projectRoot` input parameter and now always echoes the Vitest root it actually used, on both the `ok` and `no-match` result shapes and in the rendered markdown ("Project root: ...").

  Previously the tool's root was frozen at MCP-server boot, so a caller working inside a git worktree of the same repository could silently get results scoped to the *other* tree — a false green with no indication anything was off. A supplied `projectRoot` is validated to belong to the same repository as the server's boot-time root (via `git rev-parse --git-common-dir`, resolved through realpath on both sides); a path in a different repository or that does not exist is rejected with the tool's error envelope naming both paths, never silently falling back.
  ```ts
  run_tests({ projectRoot: "/path/to/other-worktree" });
  // -> { kind: "ok", projectRoot: "/path/to/other-worktree", ... }
  ```
  The `projectRoot` field is echoed unconditionally, even when the caller supplies nothing — so a surprising root is always visible in the response. [#276][#276]

### Bug Fixes

- `hypothesis({ action: "validate" })` no longer requires an explicit `validatedAt`. The served schema already declared it optional, but the handler required it internally, so a bare `{ id, outcome }` call failed with an unhelpful error. `validatedAt` now defaults server-side to the current time when omitted, and is honored verbatim when supplied. [#276][#276]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.4 | 2.4.5 |

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#276]: https://github.com/spencerbeggs/vitest-agent/pull/276

## 2.3.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.3 | 2.4.4 |

## 2.3.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.2 | 2.4.3 |

## 2.3.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.1 | 2.4.2 |

## 2.3.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.0 | 2.4.1 |

## 2.3.0

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.3.1 | 2.4.0 |

### Maintenance

- Bumps all packages to use `effect@rc.109`

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 2.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.3.0 | 2.3.1 |

## 2.2.0

### Features

- Every served tool's input schema is now strict — an unknown key is rejected with an error naming the offending key(s) and the full list of accepted params, instead of being silently stripped. A mistyped `run_tests` param used to run the entire workspace and time out at the 120s default instead of surfacing the typo.

- `run_tests` gained working `tags` and `passWithNoTests` params — both were declared on the tool's internal implementation but never reached the served schema, so a real client's tag filter was dropped and the run went wide (#200). The `ok` result also gained a `scope` field echoing the resolved run:

  ```ts
  const result = await run_tests({ project: "sdk", tags: { any: ["int"] } });
  // result.scope -> { project: "sdk", files: [], tags: { any: ["int"] } }
  ```

- `test_history` accepts optional `testName`, `modulePath`, and `limit` params, pushed down as SQL predicates with a per-test run cap (default 20). Narrowing to one test or module avoids the multi-hundred-KB whole-project payload the tool used to return for every call.

### Bug Fixes

- `test({ action: "get" })` now scopes its history lookup to the matched test's own module. Previously, two same-named tests in different modules could return each other's history (#241).
- The server survives a stray `unhandledRejection` / `uncaughtException` raised after the transport connects — it logs to stderr and the stdio transport stays alive instead of dying mid-session. A tool resolver that throws unexpectedly now returns a structured error result instead of crashing the call. [#243][#243]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.2.1 | 2.3.0 |

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#243]: https://github.com/spencerbeggs/vitest-agent/pull/243

## 2.1.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.2.0 | 2.2.1 |

## 2.1.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.1.0 | 2.2.0 |

## 2.1.2

### Bug Fixes

- `run_tests` now gives each MCP-driven invocation its own coverage `reportsDirectory` (via `mkdtemp`), fixing collisions where two concurrent runs deleted each other's in-flight coverage report files
- Scope: this fix covers runs launched through the MCP server's `run_tests` tool. Concurrent direct `vitest` process invocations outside the MCP tool still share the default coverage directory and can still collide [#223][#223]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.16 | 2.1.0 |

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#223]: https://github.com/spencerbeggs/vitest-agent/pull/223

## 2.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.15 | 2.0.16 |

## 2.1.0

### Bug Fixes

- Restores the field descriptions that MCP tools advertise on numeric values in their `outputSchema`.

  Effect 4.0.0-beta.107 lowers `Schema.Number` to `anyOf: [number, "NaN", "Infinity", "-Infinity"]` and drops any `title` / `description` / `examples` annotation on the way, so every annotated numeric field across the tool surface silently lost its documentation. Numeric result fields now use `Schema.Finite`, which keeps the annotation and lowers to a plain `number` — a closer match for JSON output, where the non-finite values were never representable anyway.
  - 29 numeric result fields across 11 tools now carry their descriptions again
  - Numeric fields lower to `type: number` instead of a four-branch `anyOf`
  - The values these fields carry — row counts, primary keys, durations, and the four `acceptance_metrics` ratios — were already finite, so no tool changes what it emits

  ### Annotation lifting in the Effect-to-zod bridge
  `effectToZodSchema` now hoists JSON Schema annotation keywords out of the `allOf` wrapper that Effect emits for a checked schema, so they reach the served tool schema instead of being buried a level down. Only the annotation vocabulary moves; constraint keywords stay exactly where the lowering put them. [#219][#219]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.14 | 2.0.15 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effect/platform-node | dependency | updated | 4.0.0-beta.101 | 4.0.0-beta.107 |  |
  | @effect/sql-sqlite-node | dependency | updated | 4.0.0-beta.101 | 4.0.0-beta.107 |  |
  | effect | dependency | updated | 4.0.0-beta.101 | 4.0.0-beta.107 | [#219][#219] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#219]: https://github.com/spencerbeggs/vitest-agent/pull/219

## 2.0.14

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.13 | 2.0.14 |

## 2.0.13

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.12 | 2.0.13 |

## 2.0.12

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.11 | 2.0.12 |

## 2.0.11

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.10 | 2.0.11 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @modelcontextprotocol/sdk | dependency | updated | ^1.29.0 | ^1.30.0 | [#205][#205] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#205]: https://github.com/spencerbeggs/vitest-agent/pull/205

## 2.0.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.9 | 2.0.10 |

## 2.0.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.8 | 2.0.9 |

## 2.0.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.7 | 2.0.8 |

## 2.0.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.6 | 2.0.7 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effect/platform-node | dependency | updated | 4.0.0-beta.99 | 4.0.0-beta.101 |  |
  | @effect/sql-sqlite-node | dependency | updated | 4.0.0-beta.99 | 4.0.0-beta.101 |  |
  | effect | dependency | updated | 4.0.0-beta.99 | 4.0.0-beta.101 | [#185][#185] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#185]: https://github.com/spencerbeggs/vitest-agent/pull/185

## 2.0.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.5 | 2.0.6 |

## 2.0.5

### Bug Fixes

- The `hypothesis` tool's `record` action now accepts a `tddTaskId` (number or numeric string) to bind the hypothesis deterministically to the session the TDD task was opened under; an unknown `tddTaskId` now fails with a typed error instead of silently misattributing the hypothesis. `sessionId` remains only as a dev/test fallback and is no longer the primary binding path.
- Synced the MCP-SDK-side `hypothesis` tool registration to declare and forward `tddTaskId` — previously it was wired only on the tRPC side, making the deterministic binding unreachable from real MCP clients.
- The server's recovered session context now heals lazily at the first tool call from the Claude Code plugin's per-session env files when boot-time recovery found nothing, surviving both a fresh-launch boot race and a `/reload-plugins` restart.
- Exposed `buildMcpServer` (transport-free server construction for testing served tool schemas), `parseSessionEnvExports`, and `recoverSessionContextFromSessionEnv` as public exports. [#177][#177]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.4 | 2.0.5 |

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#177]: https://github.com/spencerbeggs/vitest-agent/pull/177

## 2.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.3 | 2.0.4 |

## 2.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.2 | 2.0.3 |

## 2.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.1 | 2.0.2 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effect/platform-node | dependency | updated | 4.0.0-beta.98 | 4.0.0-beta.99 |  |
  | @effect/sql-sqlite-node | dependency | updated | 4.0.0-beta.98 | 4.0.0-beta.99 |  |
  | effect | dependency | updated | 4.0.0-beta.98 | 4.0.0-beta.99 | Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

## 2.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.0 | 2.0.1 |

## 2.0.0

### Breaking Changes

- ### Effect v4
  `@vitest-agent/mcp` now runs on Effect v4 (`effect@4.0.0-beta.98`). The SQL/data layer moves to `effect/unstable/sql` on Node's built-in `node:sqlite` (via `@vitest-agent/sdk`), which raises the effective Node requirement to `>=24.11.0`.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.4 | 2.0.0 |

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
  | effect | dependency | updated | 3.22.0 | 4.0.0-beta.98 | [#161][#161] Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

[#161]: https://github.com/spencerbeggs/vitest-agent/pull/161

## 1.3.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.3 | 1.3.4 |

## 1.3.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.2 | 1.3.3 |

## 1.3.4

### Bug Fixes

- Completed the transitive Effect peer closure so no `@effect` peer resolution escapes to the consuming workspace's importer. Previously a consumer workspace that also contained an effect v4 beta project could have its package manager auto-install the v4 beta into the v3 stack, crashing at runtime with module-not-found errors.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.1 | 1.3.2 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effect/experimental | dependency | added | — | ^0.60.0 |  |
  | @effect/workflow | dependency | added | — | ^0.18.2 |  |
  | @effect/printer | dependency | added | — | ^0.49.0 |  |
  | @effect/printer-ansi | dependency | added | — | ^0.49.0 |  |
  | @effect/typeclass | dependency | added | — | ^0.40.0 | [#128][#128] Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

[#128]: https://github.com/spencerbeggs/vitest-agent/pull/128

## 1.3.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.0 | 1.3.1 |

## 1.3.2

### Features

- [`45529da`](https://github.com/spencerbeggs/vitest-agent/commit/45529da0b14ea7f828dce0fec941b166cac1bdb5) `test_history` tool output rows (`FlakyTestRow`, `PersistentFailureRow`, `RecoveredTestRow`) and the generated markdown now include `modulePath`, so same-named tests in different files are distinguishable in the results

  | Dependency | Type | Action | From | To |
  | --- | --- | --- | --- | --- |
  | @vitest-agent/sdk | dependency | updated | 1.2.0 | 1.3.0 |

### Bug Fixes

- [`45529da`](https://github.com/spencerbeggs/vitest-agent/commit/45529da0b14ea7f828dce0fec941b166cac1bdb5) `test_history`'s "Recovered" detection previously compared the last two entries in `runs` as if the array were oldest-first; `runs` is actually ordered most-recent-first, so the comparison had it backwards. Fixed the ordering so recovered tests (previously failing, now passing) are detected correctly.

## 1.3.1

### Bug Fixes

- [`813cf45`](https://github.com/spencerbeggs/vitest-agent/commit/813cf45cb9a8809c1766640d5e20669f1b77a251) Fixes `tdd_phase_transition_request` artifact auto-resolution picking the newest matching artifact for the whole task, ignoring which behavior it belonged to (#115).

* The lookup is now scoped by `behaviorId` only on transitions where behavior-match binding actually applies (`red→green` and `green→refactor`), using the sdk's `transitionEnforcesBehaviorMatch` predicate.
* `red.triangulate→green` and `refactor→red` remain unscoped, since their evidence legitimately belongs to a different behavior than the one being requested.

  | Dependency | Type | Action | From | To |
  | --- | --- | --- | --- | --- |
  | @vitest-agent/sdk | dependency | updated | 1.1.0 | 1.2.0 |

## 1.3.0

### Features

- [`3cf7502`](https://github.com/spencerbeggs/vitest-agent/commit/3cf7502360086e80ed5ea96ab1154bf1e9537ef5) Added `discoveryLastScannedAt` to the `run_tests` tool result (`RunTestsOk`) — an ISO timestamp of the most recent real disk scan performed by discovery, or `null` if discovery hasn't scanned disk yet in this process. Lets an agent confirm whether a suspicious test count reflects a fresh scan rather than a stale cache. Additive and backward-compatible.

## 1.2.0

### Refactoring

- [`edad2ac`](https://github.com/spencerbeggs/vitest-agent/commit/edad2acebe07258be116f9e7633ca8f66024d8d5) ### Removed the MCP resource subsystem

The four MCP resources served under the `vitest://docs/` and `vitest-agent://patterns/` URI schemes have been removed, along with the vendored Vitest documentation corpus, the curated patterns library, and the snapshot-maintenance build pipeline that generated them.

Removing the resource corpus also fixes a boot failure ("cannot locate the served corpus") that occurred when the server was built with `@savvy-web/bundler` 1.0.0 or later.

All 29 tRPC-backed tools and the six framing prompts are unaffected. Agents that fetched documentation or pattern content via resource URIs should instead read the equivalent content from the public docs site at vitest-agent.dev; there is no direct resource-URI replacement.

## 1.1.0

### Features

- [`4b4f91e`](https://github.com/spencerbeggs/vitest-agent/commit/4b4f91ec09e713cec7ffbc3464c70cfac4637e94) ### Console Leak Signal in run_tests

The `run_tests` tool now collects stray console output during the test run and folds it into the `AgentReport` as an optional `consoleLeaks` field. The structured signal includes:

- Total write count across the run
- Per-file stdout/stderr split with up to 10 attributable test names per file
- A truncated first-line sample of the first write seen per file
- A `truncated` flag when more than 25 files produced stray output

The tool's markdown output includes a one-line warning when leaks are present:

```text
⚠ N stray console writes across M+ files (see consoleLeaks)
```

No configuration is required. The signal is omitted entirely on runs with no stray output.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.0.1 | 1.1.0 |

- [`3e0cfe3`](https://github.com/spencerbeggs/vitest-agent/commit/3e0cfe38157ef21bfe1d817f557914ce79a43885) \| Dependency \| Type \| Action \| From \| To \|
  \| ------------------ \| ------------- \| ------- \| ------- \| ------ \|
  \| @savvy-web/bundler \| devDependency \| updated \| ^0.11.1 \| ^1.0.1 \|

### Maintenance

- [`4b4f91e`](https://github.com/spencerbeggs/vitest-agent/commit/4b4f91ec09e713cec7ffbc3464c70cfac4637e94) Removed the cross-package version drift check from the MCP server startup path. `vitest-agent-mcp` no longer compares its version against `@vitest-agent/sdk` at init and no longer writes a version drift warning to stderr. The `CURRENT_MCP_VERSION` constant remains exported for version introspection.

## 1.0.1

### Bug Fixes

- [`cd32395`](https://github.com/spencerbeggs/vitest-agent/commit/cd32395ce1a6950811f75b83a6d60a15140ac673) Fixes `ENOENT` errors when MCP clients read from `vitest://docs/` or `vitest-agent://patterns/` resources. The vendored Vitest documentation and curated testing pattern corpora were missing from the published package; both resource URI schemes now serve their content correctly.

  | Dependency | Type | Action | From | To |
  | --- | --- | --- | --- | --- |
  | @vitest-agent/sdk | dependency | updated | 1.0.0 | 1.0.1 |

### Documentation

- [`b51e7f6`](https://github.com/spencerbeggs/vitest-agent/commit/b51e7f6a5177915a0818c6d95c71a888443d6594) Adds four agent-facing patterns to the `vitest-agent://patterns/` corpus: an operating-as-an-agent orientation index, a run_tests operability reference, a silencing-leaking-output cookbook, and a known-issues-and-caveats troubleshooting page. Closes the dogfooding documentation gaps reported in #101, #102, and #103.

## 1.0.0

### Features

- [`e509228`](https://github.com/spencerbeggs/vitest-agent/commit/e5092289c0f64446dddc8ad0abc25856d8d08e97) Initial stable release. The `vitest-agent-mcp` server exposes the test landscape and TDD workflow to agents through an action-keyed tRPC tool surface, plus MCP resources and framing prompts.

### Patch Changes

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 0.0.0 | 1.0.0 |
