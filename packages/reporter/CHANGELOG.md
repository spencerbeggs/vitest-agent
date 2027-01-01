# @vitest-agent/reporter

## 6.3.10

### Bug Fixes

- A run with several projects now reports the failures of every project. Before, a passing last project hid the failures of earlier ones, and the run rendered as passing
- The GitHub job summary, the Actions log group and `summary.md` now show unhandled errors. A run that fails in global setup says that no tests ran, instead of a `default` row of zeros [#897][#897]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 10.0.3 | 10.1.0 |
| @vitest-agent/ui | dependency | updated | 6.2.9 | 6.2.10 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#897]: https://github.com/spencerbeggs/vitest-agent/pull/897

## 6.3.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/ui | dependency | updated | 6.2.8 | 6.2.9 |
| @effected/cli-kit | peerDependency | updated | ^0.44.0 | ^0.45.0 |
| @effected/env | peerDependency | updated | ^0.15.0 | ^0.16.0 |
| @effected/glob | peerDependency | updated | ^0.27.0 | ^0.28.0 |
| @effected/walker | peerDependency | updated | ^0.40.0 | ^0.41.0 |

[#885][#885]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#885]: https://github.com/spencerbeggs/vitest-agent/pull/885

## 6.3.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.2.1 | 4.2.2 |
| @vitest-agent/sdk | dependency | updated | 10.0.2 | 10.0.3 |
| @vitest-agent/ui | dependency | updated | 6.2.7 | 6.2.8 |
| effect | dependency | updated | 4.2.1 | 4.2.2 |
| @effected/cli-kit | peerDependency | updated | ^0.43.0 | ^0.44.0 |
| @effected/walker | peerDependency | updated | ^0.39.0 | ^0.40.0 |

[#879][#879]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#879]: https://github.com/spencerbeggs/vitest-agent/pull/879

## 6.3.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/ui | dependency | updated | 6.2.6 | 6.2.7 |
| @effected/cli-kit | peerDependency | updated | ^0.42.0 | ^0.43.0 |
| @effected/walker | peerDependency | updated | ^0.38.0 | ^0.39.0 |

[#874][#874]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#874]: https://github.com/spencerbeggs/vitest-agent/pull/874

## 6.3.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 10.0.1 | 10.0.2 |
| @vitest-agent/ui | dependency | updated | 6.2.5 | 6.2.6 |
| @effected/cli-kit | peerDependency | updated | ^0.41.0 | ^0.42.0 |
| @effected/glob | peerDependency | updated | ^0.26.0 | ^0.27.0 |
| @effected/walker | peerDependency | updated | ^0.37.0 | ^0.38.0 |

[#864][#864]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#864]: https://github.com/spencerbeggs/vitest-agent/pull/864

## 6.3.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/ui | dependency | updated | 6.2.4 | 6.2.5 |
| @effected/cli-kit | peerDependency | updated | ^0.40.0 | ^0.41.0 |
| @effected/glob | peerDependency | updated | ^0.25.0 | ^0.26.0 |
| @effected/walker | peerDependency | updated | ^0.36.0 | ^0.37.0 |

[#852][#852]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#852]: https://github.com/spencerbeggs/vitest-agent/pull/852

## 6.3.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/ui | dependency | updated | 6.2.3 | 6.2.4 |
| @effected/cli-kit | peerDependency | updated | ^0.39.0 | ^0.40.0 |

[#846][#846]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#846]: https://github.com/spencerbeggs/vitest-agent/pull/846

## 6.3.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.2.0 | 4.2.1 |
| @vitest-agent/sdk | dependency | updated | 10.0.0 | 10.0.1 |
| @vitest-agent/ui | dependency | updated | 6.2.2 | 6.2.3 |
| effect | dependency | updated | 4.2.0 | 4.2.1 |

[#844][#844]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#844]: https://github.com/spencerbeggs/vitest-agent/pull/844

## 6.3.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/ui | dependency | updated | 6.2.1 | 6.2.2 |
| @effected/cli-kit | peerDependency | updated | ^0.37.0 | ^0.39.0 |
| @effected/walker | peerDependency | updated | ^0.35.0 | ^0.36.0 |

[#837][#837]

### Maintenance

#### Coverage paths in the GitHub log are shown through the kit's `CliPath`

- The `::group::vitest-agent` block and the step summary show a coverage file path relative to the working directory through `@effected/cli-kit`'s `CliPath.shown`, in place of a hand-written helper. A path under the working directory prints relative as before, and a path outside it prints as given. The path is now always one terminal-safe line and joined with `/` on every platform. [#841][#841]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#837]: https://github.com/spencerbeggs/vitest-agent/pull/837

[#841]: https://github.com/spencerbeggs/vitest-agent/pull/841

## 6.3.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/ui | dependency | updated | 6.2.0 | 6.2.1 |
| @effected/cli-kit | peerDependency | updated | ^0.36.0 | ^0.37.0 |
| @effected/env | peerDependency | updated | ^0.14.0 | ^0.15.0 |
| @effected/glob | peerDependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/walker | peerDependency | updated | ^0.34.0 | ^0.35.0 |

[#835][#835]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#835]: https://github.com/spencerbeggs/vitest-agent/pull/835

## 6.3.0

### Features

#### Reports state the coverage verdict

- The agent output, the stream view, the GitHub Actions log group and the step summary now print coverage against `coverageTargets` as its own line, apart from the test counts. A missed target names each metric with its total and its target.

- The line also appears under a failing run.

- `Coverage: all metrics meet thresholds` prints only when the config sets a native threshold.

- `synthesizeFromAgentReport` and `SynthesizedCoverage` carry the new `targets` and `filesBelowTarget` fields. [#821][#821]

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

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.3.2 | 10.0.0 |
| @vitest-agent/ui | dependency | updated | 6.1.5 | 6.2.0 |
| @effected/cli-kit | peerDependency | updated | ^0.35.0 | ^0.36.0 |
| @effected/env | peerDependency | updated | ^0.13.0 | ^0.14.0 |

[#820][#820]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#820]: https://github.com/spencerbeggs/vitest-agent/pull/820

[#821]: https://github.com/spencerbeggs/vitest-agent/pull/821

[#829]: https://github.com/spencerbeggs/vitest-agent/pull/829

## 6.2.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.7 | 4.2.0 |
| @vitest-agent/sdk | dependency | updated | 9.3.1 | 9.3.2 |
| @vitest-agent/ui | dependency | updated | 6.1.4 | 6.1.5 |
| effect | dependency | updated | 4.1.7 | 4.2.0 |
| @effected/cli-kit | peerDependency | updated | ^0.34.0 | ^0.35.0 |
| @effected/env | peerDependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/glob | peerDependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/walker | peerDependency | updated | ^0.33.0 | ^0.34.0 |

## 6.2.4

### Refactoring

- The GitHub Actions log block is assembled with `@effected/cli-kit`'s `Doc.concat`; its output is unchanged.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.3.0 | 9.3.1 |
| @vitest-agent/ui | dependency | updated | 6.1.3 | 6.1.4 |
| @effected/cli-kit | peerDependency | updated | ^0.33.0 | ^0.34.0 |
| @effected/walker | peerDependency | updated | ^0.32.0 | ^0.33.0 |

## 6.2.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.2.2 | 9.3.0 |
| @vitest-agent/ui | dependency | updated | 6.1.2 | 6.1.3 |

## 6.2.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.6 | 4.1.7 |
| @vitest-agent/sdk | dependency | updated | 9.2.1 | 9.2.2 |
| @vitest-agent/ui | dependency | updated | 6.1.1 | 6.1.2 |
| effect | dependency | updated | 4.1.6 | 4.1.7 |
| @effected/cli-kit | peerDependency | updated | ^0.31.0 | ^0.33.0 |
| @effected/walker | peerDependency | updated | ^0.31.0 | ^0.32.0 |

## 6.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.5 | 4.1.6 |
| @vitest-agent/sdk | dependency | updated | 9.2.0 | 9.2.1 |
| @vitest-agent/ui | dependency | updated | 6.1.0 | 6.1.1 |
| effect | dependency | updated | 4.1.5 | 4.1.6 |
| @effected/cli-kit | peerDependency | updated | ^0.30.0 | ^0.31.0 |
| @effected/walker | peerDependency | updated | ^0.30.0 | ^0.31.0 |

## 6.2.0

### Features

- Add a `Module cache` section to the GitHub step summary and `summary.md`, and list every project's module cache line in the agent console output of a multi-project run. `run.json` carries the stat on each report.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.1.0 | 9.2.0 |
| @vitest-agent/ui | dependency | updated | 6.0.8 | 6.1.0 |

## 6.1.12

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.4 | 4.1.5 |
| @vitest-agent/sdk | dependency | updated | 9.0.5 | 9.1.0 |
| @vitest-agent/ui | dependency | updated | 6.0.7 | 6.0.8 |
| effect | dependency | updated | 4.1.4 | 4.1.5 |

## 6.1.11

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/ui | dependency | updated | 6.0.6 | 6.0.7 |
| @effected/cli-kit | peerDependency | updated | ^0.29.0 | ^0.30.0 |
| @effected/glob | peerDependency | updated | ^0.22.0 | ^0.23.0 |
| @effected/walker | peerDependency | updated | ^0.29.0 | ^0.30.0 |

## 6.1.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/ui | dependency | updated | 6.0.5 | 6.0.6 |
| @effected/cli-kit | peerDependency | updated | ^0.28.0 | ^0.29.0 |
| @effected/glob | peerDependency | updated | ^0.21.0 | ^0.22.0 |
| @effected/walker | peerDependency | updated | ^0.28.0 | ^0.29.0 |

## 6.1.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.3 | 4.1.4 |
| @vitest-agent/sdk | dependency | updated | 9.0.4 | 9.0.5 |
| @vitest-agent/ui | dependency | updated | 6.0.4 | 6.0.5 |
| effect | dependency | updated | 4.1.3 | 4.1.4 |

## 6.1.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/ui | dependency | updated | 6.0.3 | 6.0.4 |
| @effected/walker | peerDependency | updated | ^0.27.0 | ^0.28.0 |

## 6.1.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ~4.1.2 | 4.1.3 |
| @vitest-agent/sdk | dependency | updated | 9.0.3 | 9.0.4 |
| @vitest-agent/ui | dependency | updated | 6.0.2 | 6.0.3 |
| effect | dependency | updated | ~4.1.2 | 4.1.3 |
| @effected/cli-kit | peerDependency | updated | ^0.27.1 | ^0.28.0 |
| @effected/env | peerDependency | updated | ^0.11.0 | ^0.12.0 |
| @effected/glob | peerDependency | updated | ^0.20.0 | ^0.21.0 |
| @effected/walker | peerDependency | updated | ^0.26.0 | ^0.27.0 |

[#701][#701]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#701]: https://github.com/spencerbeggs/vitest-agent/pull/701

## 6.1.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/ui | dependency | updated | 6.0.1 | 6.0.2 |

## 6.1.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/config-file | peerDependency | removed | ^0.24.0 | — |
| @vitest-agent/ui | dependency | updated | 5.2.3 | 6.0.1 |
| @effected/cli-kit | peerDependency | updated | ^0.26.0 | ^0.27.1 |
| @effected/env | peerDependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/glob | peerDependency | updated | ^0.18.0 | ^0.20.0 |
| @effected/walker | peerDependency | updated | ^0.25.0 | ^0.26.0 |

[#696][#696]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#696]: https://github.com/spencerbeggs/vitest-agent/pull/696

## 6.1.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/config-file | peerDependency | removed | ^0.24.0 | — |
| @vitest-agent/ui | dependency | updated | 5.2.3 | 6.0.0 |
| @effected/cli-kit | peerDependency | updated | ^0.26.0 | ^0.27.0 |
| @effected/env | peerDependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/glob | peerDependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/walker | peerDependency | updated | ^0.25.0 | ^0.25.1 |

[#690][#690]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#690]: https://github.com/spencerbeggs/vitest-agent/pull/690

## 6.1.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | peerDependency | removed | ^0.25.0 | — |
| @effect/platform-node | dependency | updated | ~4.1.1 | ~4.1.2 |
| @vitest-agent/sdk | dependency | updated | 9.0.2 | 9.0.3 |
| @vitest-agent/ui | dependency | updated | 5.2.2 | 5.2.3 |
| effect | dependency | updated | ~4.1.1 | ~4.1.2 |
| @effected/config-file | peerDependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/env | peerDependency | updated | ^0.9.0 | ^0.10.0 |
| @effected/glob | peerDependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/walker | peerDependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/cli-kit | peerDependency | added | — | ^0.26.0 |

[#686][#686]

### Maintenance

- Moved onto the `@effected` 0.21 catalog, which renamed the kit libraries this package builds on: `@effected/cli` is now `@effected/cli-kit`, `@effected/mcp` is now `@effected/mcp-kit`, and `@effected/engine` is now `@effected/kit`. Imports changed only. The public API and runtime behavior stay the same. [#686][#686]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#686]: https://github.com/spencerbeggs/vitest-agent/pull/686

## 6.1.2

### Bug Fixes

- The GitHub log display path no longer treats in-tree files whose names start with `..` (such as `..foo`) as outside the project. [#683][#683]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.7 | ~4.1.1 |
| @vitest-agent/sdk | dependency | updated | 9.0.1 | 9.0.2 |
| @vitest-agent/ui | dependency | updated | 5.2.1 | 5.2.2 |
| effect | dependency | updated | ^4.0.7 | ~4.1.1 |
| @effected/cli | peerDependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/config-file | peerDependency | updated | ^0.22.0 | ^0.23.0 |
| @effected/env | peerDependency | updated | ^0.7.0 | ^0.9.0 |
| @effected/glob | peerDependency | updated | ^0.16.0 | ^0.17.0 |
| @effected/walker | peerDependency | updated | ^0.22.0 | ^0.24.0 |

[#683][#683]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#683]: https://github.com/spencerbeggs/vitest-agent/pull/683

## 6.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.6 | ^4.0.7 |
| @vitest-agent/sdk | dependency | updated | 9.0.0 | 9.0.1 |
| @vitest-agent/ui | dependency | updated | 5.2.0 | 5.2.1 |
| effect | dependency | updated | ^4.0.6 | ^4.0.7 |
| @effected/cli | peerDependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/env | peerDependency | updated | ^0.6.0 | ^0.7.0 |
| @effected/glob | peerDependency | updated | ^0.15.0 | ^0.16.0 |
| @effected/walker | peerDependency | updated | ^0.21.0 | ^0.22.0 |
| @effected/config-file | peerDependency | added | — | ^0.22.0 |

[#665][#665]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#665]: https://github.com/spencerbeggs/vitest-agent/pull/665

## 6.1.0

### Features

- `run.json` written by `DefaultVitestAgentReporter` now includes `runDiagnostics` (performance hints, post-run timing, persistence status) (#544)
- In `stream` mode the suggested-actions block, including diagnostic actions, is printed once after the live view closes at Vitest's close, rather than inside the live frame [#657][#657]

### Bug Fixes

- Stray output lines are printed through the live handle, so they no longer strand live-view headers.
- The stream view is driven through the detached live handle.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/walker | peerDependency | removed | catalog:effected | — |
| @vitest/coverage-istanbul | peerDependency | removed | catalog:test:peers | — |
| @vitest/coverage-v8 | peerDependency | removed | catalog:test:peers | — |
| vitest | peerDependency | removed | catalog:test:peers | — |
| @vitest-agent/sdk | dependency | updated | 8.0.0 | 9.0.0 |
| @vitest-agent/ui | dependency | updated | 5.1.2 | 5.2.0 |

- Removed peer dependencies the package never imported. [#659][#659]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#657]: https://github.com/spencerbeggs/vitest-agent/pull/657

[#659]: https://github.com/spencerbeggs/vitest-agent/pull/659

## 6.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/ui | dependency | updated | 5.1.1 | 5.1.2 |
| @effected/cli | peerDependency | updated | ^0.22.1 | ^0.22.2 |
| @effected/walker | peerDependency | updated | ^0.20.0 | ^0.20.1 |

[#649][#649]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#649]: https://github.com/spencerbeggs/vitest-agent/pull/649

## 6.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/ui | dependency | updated | 5.1.0 | 5.1.1 |
| @effected/cli | peerDependency | updated | ^0.22.0 | ^0.22.1 |
| @effected/walker | peerDependency | updated | ^0.19.0 | ^0.20.0 |

[#647][#647]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#647]: https://github.com/spencerbeggs/vitest-agent/pull/647

## 6.0.0

### Breaking Changes

- The `resolveCellOptions` export is removed. Use the new `renderAgentStringForReport(report, options?)` together with `ReportRenderOptions` / `HumanReportRenderOptions` to control rendering; file links are now handled internally.

### Features

- Agent and human output render suggested actions (an Actions trailer) and console leaks
- Human TTY output gets clickable file links through the kit's `CliLinks`; agent output never does
- The stray-output note appears in the GitHub step summary, `summary.md` and the `::group::` log block

### Bug Fixes

- The GitHub log block counts timed-out tests separately instead of lumping them in with failures [#645][#645]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 7.1.0 | 8.0.0 |
| @vitest-agent/ui | dependency | updated | 5.0.9 | 5.1.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#645]: https://github.com/spencerbeggs/vitest-agent/pull/645

## 5.0.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 7.0.5 | 7.1.0 |
| @vitest-agent/ui | dependency | updated | 5.0.8 | 5.0.9 |

## 5.0.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/ui | dependency | updated | 5.0.7 | 5.0.8 |
| @effected/cli | peerDependency | updated | ^0.20.0 | ^0.22.0 |

[#639][#639]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#639]: https://github.com/spencerbeggs/vitest-agent/pull/639

## 5.0.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.5 | ^4.0.6 |
| @vitest-agent/sdk | dependency | updated | 7.0.4 | 7.0.5 |
| @vitest-agent/ui | dependency | updated | 5.0.6 | 5.0.7 |
| effect | dependency | updated | ^4.0.5 | ^4.0.6 |
| @effected/cli | peerDependency | updated | ^0.19.0 | ^0.20.0 |
| @effected/env | peerDependency | updated | ^0.4.0 | ^0.5.0 |
| @effected/glob | peerDependency | updated | ^0.13.0 | ^0.14.0 |
| @effected/walker | peerDependency | updated | ^0.18.0 | ^0.19.0 |

[#634][#634]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#634]: https://github.com/spencerbeggs/vitest-agent/pull/634

## 5.0.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.4 | ^4.0.5 |
| @vitest-agent/sdk | dependency | updated | 7.0.3 | 7.0.4 |
| @vitest-agent/ui | dependency | updated | 5.0.5 | 5.0.6 |
| effect | dependency | updated | ^4.0.4 | ^4.0.5 |
| react | dependency | updated | ^19.3.0 | ^19.3.1 |
| @effected/cli | peerDependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/env | peerDependency | updated | ^0.3.0 | ^0.4.0 |
| @effected/glob | peerDependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/walker | peerDependency | updated | ^0.17.0 | ^0.18.0 |

[#616][#616]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#616]: https://github.com/spencerbeggs/vitest-agent/pull/616

## 5.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.3 | ^4.0.4 |
| @vitest-agent/sdk | dependency | updated | 7.0.2 | 7.0.3 |
| @vitest-agent/ui | dependency | updated | 5.0.4 | 5.0.5 |
| effect | dependency | updated | ^4.0.3 | ^4.0.4 |
| @effected/cli | peerDependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/env | peerDependency | updated | ^0.2.0 | ^0.3.0 |
| @effected/glob | peerDependency | updated | ^0.11.0 | ^0.12.0 |
| @effected/walker | peerDependency | updated | ^0.16.0 | ^0.17.0 |

[#610][#610]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#610]: https://github.com/spencerbeggs/vitest-agent/pull/610

## 5.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.2 | ^4.0.3 |
| @vitest-agent/sdk | dependency | updated | 7.0.1 | 7.0.2 |
| @vitest-agent/ui | dependency | updated | 5.0.3 | 5.0.4 |
| effect | dependency | updated | 4.0.2 | ^4.0.3 |
| @effected/cli | peerDependency | updated | ^0.16.2 | ^0.17.0 |
| @effected/env | peerDependency | updated | ^0.1.2 | ^0.2.0 |
| @effected/glob | peerDependency | updated | ^0.10.1 | ^0.11.0 |
| @effected/walker | peerDependency | updated | ^0.15.1 | ^0.16.0 |

[#600][#600]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#600]: https://github.com/spencerbeggs/vitest-agent/pull/600

## 5.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.2 | 4.0.2 |
| @vitest-agent/sdk | dependency | updated | 7.0.0 | 7.0.1 |
| @vitest-agent/ui | dependency | updated | 5.0.2 | 5.0.3 |
| effect | dependency | updated | ^4.0.2 | 4.0.2 |
| @effected/cli | peerDependency | updated | ^0.16.1 | ^0.16.2 |
| @effected/env | peerDependency | updated | ^0.1.1 | ^0.1.2 |
| @effected/glob | peerDependency | updated | ^0.10.0 | ^0.10.1 |
| @effected/walker | peerDependency | updated | ^0.15.0 | ^0.15.1 |

[#596][#596]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#596]: https://github.com/spencerbeggs/vitest-agent/pull/596

## 5.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/ui | dependency | updated | 5.0.1 | 5.0.2 |
| @effected/cli | peerDependency | updated | ^0.16.0 | ^0.16.1 |
| @effected/env | peerDependency | updated | ^0.1.0 | ^0.1.1 |

[#591][#591]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#591]: https://github.com/spencerbeggs/vitest-agent/pull/591

## 5.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/ui | dependency | updated | 5.0.0 | 5.0.1 |
| @effected/cli | peerDependency | updated | ^0.15.0 | ^0.16.0 |

[#585][#585]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#585]: https://github.com/spencerbeggs/vitest-agent/pull/585

## 5.0.0

### Breaking Changes

- The `OutputFormat` type re-export is removed, following its removal from `@vitest-agent/sdk`. [#575][#575]

### Features

- Importing the reporter no longer loads React or Ink (1051 to 481 modules). The live view and the report-time Ink render now load lazily, only when they actually render.

- The human report-time render now uses the terminal width instead of a fixed 80 columns, falling back to 80 when output is not a TTY.

- In the `stream` live view, stray output from tests (writes straight to stdout or stderr) now prints above the Ink frame instead of landing under it and leaving stranded lines in the terminal. The reporter implements the new optional `printStrayLine` method through the kit's live `logConsole`.

- The report-time human render (`renderHumanStringForReport`) now shows the stray-output note. Because it now routes through `dispatchInk`, it also shows the scoped-coverage note that the agent path already showed.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.0 | ^4.0.2 |
| @vitest-agent/sdk | dependency | updated | 6.1.0 | 7.0.0 |
| @vitest-agent/ui | dependency | updated | 4.1.0 | 5.0.0 |
| effect | dependency | updated | ^4.0.0 | ^4.0.2 |
| ink | dependency | updated | ^7.1.1 | ^8.0.0 |
| @effected/cli | peerDependency | updated | ^0.12.0 | ^0.15.0 |

[#575][#575]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#575]: https://github.com/spencerbeggs/vitest-agent/pull/575

## 4.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 6.0.0 | 6.1.0 |
| @vitest-agent/ui | dependency | updated | 4.0.1 | 4.1.0 |

## 4.1.0

### Features

- The `stream` live view, when not interactive (piped output or CI), now prints the plain `renderAgent` report once per run instead of the Ink frame rendered to a string. [#563][#563]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/ui | dependency | updated | 4.0.0 | 4.0.1 |
| @effected/cli | peerDependency | updated | ^0.11.0 | ^0.12.0 |

[#563][#563]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#563]: https://github.com/spencerbeggs/vitest-agent/pull/563

## 4.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 5.2.0 | 6.0.0 |
| @vitest-agent/ui | dependency | updated | 3.0.0 | 4.0.0 |

## 4.0.0

### Breaking Changes

- `_createLiveInk` and its `CreateLiveInkOptions` and `LiveInkRenderer` types are removed. The live view is now internal to `DefaultVitestAgentReporter`. A custom reporter that mounted it should subscribe to `kit.runEvents` and mount `StreamApp` with `reduceRenderState` from `@vitest-agent/ui` through `CliUi.live` from `@effected/cli/ui`, closing the view from the reporter's optional `close()`.

- `@effected/cli`, `@effected/env`, `@effected/glob`, and `@effected/walker` are now peer dependencies.

### Features

- The stream live view runs on the `@effected/cli` live renderer. With `TERM=dumb` it falls back to ASCII and non-interactive output, and when piped the final frame is printed once.
- The step summary and `summary.md` are rendered through the kit document model. Trend lines now end in GFM hard breaks.

### Bug Fixes

- The `::group::` log block neutralizes workflow commands in project names and paths. [#539][#539]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.118 | ^4.0.0 |
| @vitest-agent/sdk | dependency | updated | 5.1.3 | 5.2.0 |
| @vitest-agent/ui | dependency | updated | 2.5.3 | 3.0.0 |
| effect | dependency | updated | 4.0.0-rc.118 | ^4.0.0 |
| @effected/cli | peerDependency | added | — | ^0.11.0 |
| @effected/env | peerDependency | added | — | ^0.1.0 |
| @effected/glob | peerDependency | added | — | ^0.10.0 |
| @effected/walker | peerDependency | added | — | ^0.15.0 |

[#539][#539]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#539]: https://github.com/spencerbeggs/vitest-agent/pull/539

## 3.1.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.117 | 4.0.0-rc.118 |
| @vitest-agent/sdk | dependency | updated | 5.1.2 | 5.1.3 |
| @vitest-agent/ui | dependency | updated | 2.5.2 | 2.5.3 |
| effect | dependency | updated | 4.0.0-rc.117 | 4.0.0-rc.118 |

[#514][#514]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#514]: https://github.com/spencerbeggs/vitest-agent/pull/514

## 3.1.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.116 | 4.0.0-rc.117 |
| @vitest-agent/sdk | dependency | updated | 5.1.1 | 5.1.2 |
| @vitest-agent/ui | dependency | updated | 2.5.1 | 2.5.2 |
| effect | dependency | updated | 4.0.0-rc.116 | 4.0.0-rc.117 |

[#491][#491]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#491]: https://github.com/spencerbeggs/vitest-agent/pull/491

## 3.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.115 | 4.0.0-rc.116 |
| @vitest-agent/sdk | dependency | updated | 5.1.0 | 5.1.1 |
| @vitest-agent/ui | dependency | updated | 2.5.0 | 2.5.1 |
| effect | dependency | updated | 4.0.0-rc.115 | 4.0.0-rc.116 |

[#476][#476]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#476]: https://github.com/spencerbeggs/vitest-agent/pull/476

## 3.1.0

### Bug Fixes

- fixes pnpm 12 closure issues

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 5.0.1 | 5.1.0 |
| @vitest-agent/ui | dependency | updated | 2.4.6 | 2.5.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 3.0.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/sql-sqlite-node | dependency | removed | 4.0.0-rc.115 | — |
| @vitest-agent/sdk | dependency | updated | 5.0.0 | 5.0.1 |
| @vitest-agent/ui | dependency | updated | 2.4.5 | 2.4.6 |

- Dropped the unused `@effect/sql-sqlite-node` runtime dependency. The reporter only renders and never touches SQLite, so it no longer declares the engine's driver.

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 3.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 4.0.0 | 5.0.0 |
| @vitest-agent/ui | dependency | updated | 2.4.4 | 2.4.5 |

## 3.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 3.1.2 | 4.0.0 |
| @vitest-agent/ui | dependency | updated | 2.4.3 | 2.4.4 |

## 3.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.112 | 4.0.0-rc.115 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.112 | 4.0.0-rc.115 |
| @vitest-agent/sdk | dependency | updated | 3.1.1 | 3.1.2 |
| @vitest-agent/ui | dependency | updated | 2.4.2 | 2.4.3 |
| effect | dependency | updated | 4.0.0-rc.112 | 4.0.0-rc.115 |
| react | dependency | updated | ^19.2.8 | ^19.3.0 |

[#416][#416]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#416]: https://github.com/spencerbeggs/vitest-agent/pull/416

## 3.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 3.1.0 | 3.1.1 |
| @vitest-agent/ui | dependency | updated | 2.4.1 | 2.4.2 |

## 3.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 3.0.0 | 3.1.0 |
| @vitest-agent/ui | dependency | updated | 2.4.0 | 2.4.1 |

## 3.0.0

### Breaking Changes

#### Requires Vitest 5

- The `vitest` peer range moves to `^5.0.0`, and the optional
  `@vitest/coverage-v8` / `@vitest/coverage-istanbul` peers move with it.
  Vitest 4 is no longer supported. Vitest 5 declares `vite` as a required
  peer dependency of `vitest` rather than a regular one, so install it
  explicitly alongside the upgrade. Vitest 5 accepts vite 6.4 or newer —
  6, 7, or 8 all work.

```bash
npm install -D vitest@^5 vite
```

- No reporter hook signature changed: `onInit`, `onTestRunStart`,
  `onTestRunEnd`, and every streaming hook the default reporter taps are
  identical in Vitest 5. [#380][#380]

### Features

- The default reporter now writes `run.json` and `summary.md` report files whenever the plugin's report option is on.

### Bug Fixes

- The summary now always starts with a Totals table (Project / Passed / Failed / Timed out / Skipped / Duration), so a green run no longer renders a blank GitHub Actions job summary — a gap left by Phase 1's job-summary change, where Vitest's own counts were relied on and stopped appearing once report files took over emitting the summary body. [#380][#380]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.5.1 | 3.0.0 |
| @vitest-agent/ui | dependency | updated | 2.3.1 | 2.4.0 |
| @vitest/coverage-istanbul | peerDependency | updated | ^4.1.0 | ^5.0.0 |
| @vitest/coverage-v8 | peerDependency | updated | ^4.1.0 | ^5.0.0 |
| vitest | peerDependency | updated | ^4.1.0 | ^5.0.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#380]: https://github.com/spencerbeggs/vitest-agent/pull/380

## 2.2.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.109 | 4.0.0-rc.112 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.109 | 4.0.0-rc.112 |
| @vitest-agent/sdk | dependency | updated | 2.5.0 | 2.5.1 |
| @vitest-agent/ui | dependency | updated | 2.3.0 | 2.3.1 |
| effect | dependency | updated | 4.0.0-rc.109 | 4.0.0-rc.112 |

[#377][#377]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#377]: https://github.com/spencerbeggs/vitest-agent/pull/377

## 2.2.3

### Bug Fixes

- `summarizeProject` now derives `timeoutCount` from per-test timeout errors and subtracts it from `failCount`, so a timed-out test is reported once as a timeout instead of being double-counted as a plain failure (#242). [#364][#364]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.13 | 2.5.0 |
| @vitest-agent/ui | dependency | updated | 2.2.13 | 2.3.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#364]: https://github.com/spencerbeggs/vitest-agent/pull/364

## 2.2.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.12 | 2.4.13 |
| @vitest-agent/ui | dependency | updated | 2.2.12 | 2.2.13 |

## 2.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.11 | 2.4.12 |
| @vitest-agent/ui | dependency | updated | 2.2.11 | 2.2.12 |

## 2.2.0

### Features

#### Guaranteed GitHub Actions reporter

- Under GitHub Actions, `AgentPlugin` now explicitly ensures Vitest's built-in `github-actions` reporter is present in the reporter chain. Vitest only auto-appends that reporter when `reporters` resolves empty, so it silently dropped out as soon as any reporter was configured — including the plugin's own. Failure annotations now reach the run summary reliably instead of depending on config shape.

#### Collapsed run summary in the Actions log

- `DefaultVitestAgentReporter` now emits a compact `::group::vitest-agent` block at the end of a run when GitHub Actions is detected. It reports per-project pass/fail/skip counts, how many files sit below their coverage target, any non-stable test classifications (`flaky`, `new-failure`, `persistent`, `recovered`), and the database path results were persisted to.

- The block is collapsed by default, and Vitest's own reporters are left alone: the `ci` console slot still defaults to `passthrough`, so the `default` reporter continues to own the job-log body. The two are complements — `github-actions` emits annotations only, and carries no counts or summary of its own. [#309][#309]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.10 | 2.4.11 |
| @vitest-agent/ui | dependency | updated | 2.2.10 | 2.2.11 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#309]: https://github.com/spencerbeggs/vitest-agent/pull/309

## 2.1.11

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.9 | 2.4.10 |
| @vitest-agent/ui | dependency | updated | 2.2.9 | 2.2.10 |

## 2.1.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.8 | 2.4.9 |
| @vitest-agent/ui | dependency | updated | 2.2.8 | 2.2.9 |

## 2.1.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.7 | 2.4.8 |
| @vitest-agent/ui | dependency | updated | 2.2.7 | 2.2.8 |

## 2.1.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.6 | 2.4.7 |
| @vitest-agent/ui | dependency | updated | 2.2.6 | 2.2.7 |

## 2.1.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.5 | 2.4.6 |
| @vitest-agent/ui | dependency | updated | 2.2.5 | 2.2.6 |

## 2.1.6

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | vitest | peerDependency | updated | 4.1.11 | ^4.1.0 | [#278][#278] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#278]: https://github.com/spencerbeggs/vitest-agent/pull/278

## 2.1.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.4 | 2.4.5 |
| @vitest-agent/ui | dependency | updated | 2.2.4 | 2.2.5 |

## 2.1.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.3 | 2.4.4 |
| @vitest-agent/ui | dependency | updated | 2.2.3 | 2.2.4 |

## 2.1.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.2 | 2.4.3 |
| @vitest-agent/ui | dependency | updated | 2.2.2 | 2.2.3 |

## 2.1.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.1 | 2.4.2 |
| @vitest-agent/ui | dependency | updated | 2.2.1 | 2.2.2 |

## 2.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.0 | 2.4.1 |
| @vitest-agent/ui | dependency | updated | 2.2.0 | 2.2.1 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @vitest/coverage-istanbul | peerDependency | updated | 4.1.10 | 4.1.11 |  |
  | @vitest/coverage-v8 | peerDependency | updated | 4.1.10 | 4.1.11 | [#260][#260] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#260]: https://github.com/spencerbeggs/vitest-agent/pull/260

## 2.1.0

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.3.1 | 2.4.0 |
| @vitest-agent/ui | dependency | updated | 2.1.4 | 2.2.0 |

### Maintenance

- Bumps all packages to use `effect@rc.109`

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 2.0.21

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.3.0 | 2.3.1 |
| @vitest-agent/ui | dependency | updated | 2.1.3 | 2.1.4 |

## 2.0.20

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.2.1 | 2.3.0 |
| @vitest-agent/ui | dependency | updated | 2.1.2 | 2.1.3 |

## 2.0.19

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.2.0 | 2.2.1 |
| @vitest-agent/ui | dependency | updated | 2.1.1 | 2.1.2 |

## 2.0.18

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.1.0 | 2.2.0 |
| @vitest-agent/ui | dependency | updated | 2.1.0 | 2.1.1 |

## 2.0.17

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.16 | 2.1.0 |
| @vitest-agent/ui | dependency | updated | 2.0.16 | 2.1.0 |

## 2.0.16

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.15 | 2.0.16 |
| @vitest-agent/ui | dependency | updated | 2.0.15 | 2.0.16 |

## 2.0.15

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.14 | 2.0.15 |
| @vitest-agent/ui | dependency | updated | 2.0.14 | 2.0.15 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effect/platform-node | dependency | updated | 4.0.0-beta.101 | 4.0.0-beta.107 |  |
  | @effect/sql-sqlite-node | dependency | updated | 4.0.0-beta.101 | 4.0.0-beta.107 |  |
  | effect | dependency | updated | 4.0.0-beta.101 | 4.0.0-beta.107 | [#219][#219] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#219]: https://github.com/spencerbeggs/vitest-agent/pull/219

## 2.0.14

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.13 | 2.0.14 |
| @vitest-agent/ui | dependency | updated | 2.0.13 | 2.0.14 |

## 2.0.13

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.12 | 2.0.13 |
| @vitest-agent/ui | dependency | updated | 2.0.12 | 2.0.13 |

## 2.0.12

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.11 | 2.0.12 |
| @vitest-agent/ui | dependency | updated | 2.0.11 | 2.0.12 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | vitest | peerDependency | updated | 4.1.10 | ^4.1.0 | [#208][#208] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#208]: https://github.com/spencerbeggs/vitest-agent/pull/208

## 2.0.11

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.10 | 2.0.11 |
| @vitest-agent/ui | dependency | updated | 2.0.10 | 2.0.11 |

## 2.0.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.9 | 2.0.10 |
| @vitest-agent/ui | dependency | updated | 2.0.9 | 2.0.10 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | react | dependency | updated | ^19.2.7 | ^19.2.8 | [#198][#198] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#198]: https://github.com/spencerbeggs/vitest-agent/pull/198

## 2.0.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.8 | 2.0.9 |
| @vitest-agent/ui | dependency | updated | 2.0.8 | 2.0.9 |

## 2.0.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.7 | 2.0.8 |
| @vitest-agent/ui | dependency | updated | 2.0.7 | 2.0.8 |

## 2.0.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.6 | 2.0.7 |
| @vitest-agent/ui | dependency | updated | 2.0.6 | 2.0.7 |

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
| @vitest-agent/ui | dependency | updated | 2.0.5 | 2.0.6 |

## 2.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.4 | 2.0.5 |
| @vitest-agent/ui | dependency | updated | 2.0.4 | 2.0.5 |

## 2.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.3 | 2.0.4 |
| @vitest-agent/ui | dependency | updated | 2.0.3 | 2.0.4 |

## 2.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.2 | 2.0.3 |
| @vitest-agent/ui | dependency | updated | 2.0.2 | 2.0.3 |

## 2.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.1 | 2.0.2 |
| @vitest-agent/ui | dependency | updated | 2.0.1 | 2.0.2 |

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
| @vitest-agent/ui | dependency | updated | 2.0.0 | 2.0.1 |

## 2.0.0

### Breaking Changes

- ### Effect v4
  `@vitest-agent/reporter` now runs on Effect v4 (`effect@4.0.0-beta.98`). `better-sqlite3` is no longer a dependency — the data layer runs on Node's built-in `node:sqlite`.

### Bug Fixes

- Project summary `failCount` now includes suite-level (collection/load) failures via the new `countSuiteFailures` helper from `@vitest-agent/sdk`, so a file that fails to import turns its project row red instead of showing a misleading all-green pass.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.4 | 2.0.0 |
| @vitest-agent/ui | dependency | updated | 1.1.2 | 2.0.0 |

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
  | effect | dependency | updated | 3.22.0 | 4.0.0-beta.98 |  |
  | ink | dependency | updated | 7.1.0 | 7.1.1 | [#161][#161] Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

[#161]: https://github.com/spencerbeggs/vitest-agent/pull/161

## 1.0.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.3 | 1.3.4 |
| @vitest-agent/ui | dependency | updated | 1.1.1 | 1.1.2 |

## 1.0.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.2 | 1.3.3 |
| @vitest-agent/ui | dependency | updated | 1.1.0 | 1.1.1 |

## 1.0.6

### Bug Fixes

- Completed the transitive Effect peer closure so no `@effect` peer resolution escapes to the consuming workspace's importer. Previously a consumer workspace that also contained an effect v4 beta project could have its package manager auto-install the v4 beta into the v3 stack, crashing at runtime with module-not-found errors.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.1 | 1.3.2 |
| @vitest-agent/ui | dependency | updated | 1.0.5 | 1.1.0 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effect/experimental | dependency | added | — | ^0.60.0 |  |
  | @effect/workflow | dependency | added | — | ^0.18.2 |  |
  | @effect/printer | dependency | added | — | ^0.49.0 |  |
  | @effect/printer-ansi | dependency | added | — | ^0.49.0 |  |
  | @effect/typeclass | dependency | added | — | ^0.40.0 | [#128][#128] Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

[#128]: https://github.com/spencerbeggs/vitest-agent/pull/128

## 1.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.0 | 1.3.1 |
| @vitest-agent/ui | dependency | updated | 1.0.4 | 1.0.5 |

## 1.0.4

### Patch Changes

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.2.0 | 1.3.0 |
| @vitest-agent/ui | dependency | updated | 1.0.3 | 1.0.4 |

## 1.0.3

### Patch Changes

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.1.0 | 1.2.0 |
| @vitest-agent/ui | dependency | updated | 1.0.2 | 1.0.3 |

## 1.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.0.1 | 1.1.0 |
| @vitest-agent/ui | dependency | updated | 1.0.1 | 1.0.2 |

- [`3e0cfe3`](https://github.com/spencerbeggs/vitest-agent/commit/3e0cfe38157ef21bfe1d817f557914ce79a43885) \| Dependency \| Type \| Action \| From \| To \|
  \| ------------------ \| ------------- \| ------- \| ------- \| ------ \|
  \| @savvy-web/bundler \| devDependency \| updated \| ^0.11.1 \| ^1.0.1 \|

## 1.0.1

### Bug Fixes

- [`3cfd166`](https://github.com/spencerbeggs/vitest-agent/commit/3cfd166de45227d28aa77d16f7b4237053509e27) Fixes `MaxPerformanceEntryBufferExceededWarning` on long test runs. React 19's development reconciler emits a `performance.measure()` per component render and nothing drained the global user-timing buffer; the live renderer now clears it after each render cycle.

  | Dependency | Type | Action | From | To |
  | --- | --- | --- | --- | --- |
  | @vitest-agent/sdk | dependency | updated | 1.0.0 | 1.0.1 |
  | @vitest-agent/ui | dependency | updated | 1.0.0 | 1.0.1 |

## 1.0.0

### Features

- [`e509228`](https://github.com/spencerbeggs/vitest-agent/commit/e5092289c0f64446dddc8ad0abc25856d8d08e97) Initial stable release. Ships `DefaultVitestAgentReporter` and owns the Ink live-mount lifecycle end to end. Doubles as the reference package for custom-reporter authors, re-exporting the `VitestAgentReporterFactory` contract and the dispatch helpers.

### Patch Changes

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 0.0.0 | 1.0.0 |
| @vitest-agent/ui | dependency | updated | 0.0.0 | 1.0.0 |
