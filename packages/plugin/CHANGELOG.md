# @vitest-agent/plugin

## 7.0.16

### Bug Fixes

- The error thrown by a failing `AgentPlugin.runScript` now ends its message with a bounded tail of the script's stderr and stdout, so `run_tests` reports why global setup failed and not only the exit code
- The stderr failure summary keeps the assertion line (or, without one, the last line) of a multi-line failure message, not only its first line
- A `vitest run` whose global setup fails now shows the error on stdout and stderr. Before, it printed `0/0 passed` and dropped the error [#897][#897]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 5.0.15 | 5.0.16 |
| @vitest-agent/engine | dependency | updated | 4.2.15 | 4.3.0 |
| @vitest-agent/mcp | dependency | updated | 7.0.15 | 7.1.0 |
| @vitest-agent/reporter | dependency | updated | 6.3.9 | 6.3.10 |
| @vitest-agent/sdk | dependency | updated | 10.0.3 | 10.1.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#897]: https://github.com/spencerbeggs/vitest-agent/pull/897

## 7.0.15

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.45.0 | 0.45.1 |
| @effected/commands | dependency | updated | 0.31.0 | 0.31.1 |
| @effected/env | dependency | updated | 0.16.0 | 0.16.1 |
| @effected/glob | dependency | updated | 0.28.0 | 0.28.1 |
| @effected/walker | dependency | updated | 0.41.0 | 0.41.1 |
| @vitest-agent/cli | dependency | updated | 5.0.14 | 5.0.15 |
| @vitest-agent/engine | dependency | updated | 4.2.14 | 4.2.15 |
| @vitest-agent/mcp | dependency | updated | 7.0.14 | 7.0.15 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 7.0.14

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.44.1 | 0.45.0 |
| @effected/commands | dependency | updated | 0.30.1 | 0.31.0 |
| @effected/env | dependency | updated | 0.15.1 | 0.16.0 |
| @effected/glob | dependency | updated | 0.27.2 | 0.28.0 |
| @effected/walker | dependency | updated | 0.40.0 | 0.41.0 |
| @vitest-agent/cli | dependency | updated | 5.0.13 | 5.0.14 |
| @vitest-agent/engine | dependency | updated | 4.2.13 | 4.2.14 |
| @vitest-agent/mcp | dependency | updated | 7.0.13 | 7.0.14 |
| @vitest-agent/reporter | dependency | updated | 6.3.8 | 6.3.9 |

[#885][#885]

### Maintenance

- The missing coverage provider check resolves packages through `ModuleResolver`, the new name of `ModuleResolution` in `@effected/commands` 0.31.0. The diagnostics it reports are unchanged. [#885][#885]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#885]: https://github.com/spencerbeggs/vitest-agent/pull/885

## 7.0.13

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.44.0 | 0.44.1 |
| @effected/commands | dependency | updated | 0.30.0 | 0.30.1 |
| @vitest-agent/cli | dependency | updated | 5.0.12 | 5.0.13 |
| @vitest-agent/engine | dependency | updated | 4.2.12 | 4.2.13 |
| @vitest-agent/mcp | dependency | updated | 7.0.12 | 7.0.13 |

[#883][#883]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#883]: https://github.com/spencerbeggs/vitest-agent/pull/883

## 7.0.12

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.2.1 | 4.2.2 |
| @effected/cli-kit | dependency | updated | 0.43.0 | 0.44.0 |
| @effected/walker | dependency | updated | 0.39.0 | 0.40.0 |
| @vitest-agent/cli | dependency | updated | 5.0.11 | 5.0.12 |
| @vitest-agent/engine | dependency | updated | 4.2.11 | 4.2.12 |
| @vitest-agent/mcp | dependency | updated | 7.0.11 | 7.0.12 |
| @vitest-agent/reporter | dependency | updated | 6.3.7 | 6.3.8 |
| @vitest-agent/sdk | dependency | updated | 10.0.2 | 10.0.3 |
| effect | dependency | updated | 4.2.1 | 4.2.2 |

[#879][#879]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#879]: https://github.com/spencerbeggs/vitest-agent/pull/879

## 7.0.11

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.42.3 | 0.43.0 |
| @effected/commands | dependency | updated | 0.29.0 | 0.30.0 |
| @effected/glob | dependency | updated | 0.27.1 | 0.27.2 |
| @effected/walker | dependency | updated | 0.38.1 | 0.39.0 |
| @vitest-agent/cli | dependency | updated | 5.0.10 | 5.0.11 |
| @vitest-agent/engine | dependency | updated | 4.2.10 | 4.2.11 |
| @vitest-agent/mcp | dependency | updated | 7.0.10 | 7.0.11 |
| @vitest-agent/reporter | dependency | updated | 6.3.6 | 6.3.7 |

[#874][#874]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#874]: https://github.com/spencerbeggs/vitest-agent/pull/874

## 7.0.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 5.0.9 | 5.0.10 |
| @vitest-agent/engine | dependency | updated | 4.2.9 | 4.2.10 |
| @vitest-agent/mcp | dependency | updated | 7.0.9 | 7.0.10 |

## 7.0.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.42.2 | 0.42.3 |
| @effected/glob | dependency | updated | 0.27.0 | 0.27.1 |
| @effected/walker | dependency | updated | 0.38.0 | 0.38.1 |
| @vitest-agent/cli | dependency | updated | 5.0.8 | 5.0.9 |
| @vitest-agent/engine | dependency | updated | 4.2.8 | 4.2.9 |
| @vitest-agent/mcp | dependency | updated | 7.0.8 | 7.0.9 |

[#868][#868]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#868]: https://github.com/spencerbeggs/vitest-agent/pull/868

## 7.0.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.42.0 | 0.42.2 |
| @effected/commands | dependency | updated | 0.28.0 | 0.29.0 |
| @vitest-agent/cli | dependency | updated | 5.0.7 | 5.0.8 |
| @vitest-agent/engine | dependency | updated | 4.2.7 | 4.2.8 |
| @vitest-agent/mcp | dependency | updated | 7.0.7 | 7.0.8 |

[#866][#866]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#866]: https://github.com/spencerbeggs/vitest-agent/pull/866

## 7.0.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.41.2 | 0.42.0 |
| @effected/commands | dependency | updated | 0.27.0 | 0.28.0 |
| @effected/env | dependency | updated | 0.15.0 | 0.15.1 |
| @effected/glob | dependency | updated | 0.26.0 | 0.27.0 |
| @effected/walker | dependency | updated | 0.37.0 | 0.38.0 |
| @vitest-agent/cli | dependency | updated | 5.0.6 | 5.0.7 |
| @vitest-agent/engine | dependency | updated | 4.2.6 | 4.2.7 |
| @vitest-agent/mcp | dependency | updated | 7.0.6 | 7.0.7 |
| @vitest-agent/reporter | dependency | updated | 6.3.5 | 6.3.6 |
| @vitest-agent/sdk | dependency | updated | 10.0.1 | 10.0.2 |

[#862][#862]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#862]: https://github.com/spencerbeggs/vitest-agent/pull/862

## 7.0.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.41.1 | 0.41.2 |
| @effected/commands | dependency | updated | 0.26.0 | 0.27.0 |
| @vitest-agent/cli | dependency | updated | 5.0.5 | 5.0.6 |
| @vitest-agent/engine | dependency | updated | 4.2.5 | 4.2.6 |
| @vitest-agent/mcp | dependency | updated | 7.0.5 | 7.0.6 |

[#856][#856]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#856]: https://github.com/spencerbeggs/vitest-agent/pull/856

## 7.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.40.0 | 0.41.1 |
| @effected/glob | dependency | updated | 0.25.0 | 0.26.0 |
| @effected/walker | dependency | updated | 0.36.0 | 0.37.0 |
| @vitest-agent/cli | dependency | updated | 5.0.4 | 5.0.5 |
| @vitest-agent/engine | dependency | updated | 4.2.4 | 4.2.5 |
| @vitest-agent/mcp | dependency | updated | 7.0.4 | 7.0.5 |
| @vitest-agent/reporter | dependency | updated | 6.3.4 | 6.3.5 |

[#852][#852]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#852]: https://github.com/spencerbeggs/vitest-agent/pull/852

## 7.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.39.1 | 0.40.0 |
| @vitest-agent/cli | dependency | updated | 5.0.3 | 5.0.4 |
| @vitest-agent/engine | dependency | updated | 4.2.3 | 4.2.4 |
| @vitest-agent/mcp | dependency | updated | 7.0.3 | 7.0.4 |
| @vitest-agent/reporter | dependency | updated | 6.3.3 | 6.3.4 |

[#846][#846]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#846]: https://github.com/spencerbeggs/vitest-agent/pull/846

## 7.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.2.0 | 4.2.1 |
| @effected/cli-kit | dependency | updated | 0.39.0 | 0.39.1 |
| @vitest-agent/cli | dependency | updated | 5.0.2 | 5.0.3 |
| @vitest-agent/engine | dependency | updated | 4.2.2 | 4.2.3 |
| @vitest-agent/mcp | dependency | updated | 7.0.2 | 7.0.3 |
| @vitest-agent/reporter | dependency | updated | 6.3.2 | 6.3.3 |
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
| @effected/cli-kit | dependency | updated | 0.37.0 | 0.39.0 |
| @effected/commands | dependency | updated | 0.24.0 | 0.26.0 |
| @effected/walker | dependency | updated | 0.35.0 | 0.36.0 |
| @vitest-agent/cli | dependency | updated | 5.0.1 | 5.0.2 |
| @vitest-agent/engine | dependency | updated | 4.2.1 | 4.2.2 |
| @vitest-agent/mcp | dependency | updated | 7.0.1 | 7.0.2 |
| @vitest-agent/reporter | dependency | updated | 6.3.1 | 6.3.2 |

[#837][#837]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#837]: https://github.com/spencerbeggs/vitest-agent/pull/837

## 7.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.36.0 | 0.37.0 |
| @effected/commands | dependency | updated | 0.23.0 | 0.24.0 |
| @effected/env | dependency | updated | 0.14.0 | 0.15.0 |
| @effected/glob | dependency | updated | 0.24.0 | 0.25.0 |
| @effected/walker | dependency | updated | 0.34.0 | 0.35.0 |
| @vitest-agent/cli | dependency | updated | 5.0.0 | 5.0.1 |
| @vitest-agent/engine | dependency | updated | 4.2.0 | 4.2.1 |
| @vitest-agent/mcp | dependency | updated | 7.0.0 | 7.0.1 |
| @vitest-agent/reporter | dependency | updated | 6.3.0 | 6.3.1 |

[#835][#835]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#835]: https://github.com/spencerbeggs/vitest-agent/pull/835

## 7.0.0

### Breaking Changes

#### The coverage level presets are removed

- `AgentPlugin.COVERAGE_LEVELS`, `AgentPlugin.COVERAGE_LEVELS_PER_FILE`, their standalone exports and the `CoverageLevelPreset` type are gone. So are the `CoverageLevel`, `CoverageLevelName`, `CoverageInput`, `resolveCoverageInput` and `validateCoverageConfig` re-exports. Write the numbers:

```ts
export default defineConfig({
  plugins: [AgentPlugin({ coverageTargets: { lines: 80, functions: 80, branches: 75, statements: 80 } })],
  test: { coverage: { provider: "v8" } },
});
```

- Replace `COVERAGE_LEVELS.<level>.coverageTargets` with the numbers you want as targets. The old levels were `basic` 50 for every metric, `standard` 70 with branches 65, `strict` 80 with branches 75, and `full` 90 with branches 85. A level's `coverageTargets` half held the numbers of the next level up.
- Remove `coverage.thresholds: COVERAGE_LEVELS.<level>.thresholds` unless you want a run to fail on coverage. If you do, write the numbers there too. Vitest's `autoUpdate` can then raise them in your config file, which it could not do through a preset.
- `AgentPlugin.COVERAGE_AUTOUPDATE` stays.

#### A target with no threshold raises no warning

- The `TARGET_WITHOUT_THRESHOLD` warning is removed. `coverageTargets` with no `coverage.thresholds` is the recommended setup. A target set below a threshold you did configure is still an error.

#### Automatic configuration is removed

- `AgentPlugin.discover()` and everything behind it are gone, along with the Vite transform that tagged each test file by its filename suffix. A Vitest config that still calls them no longer loads. Write `test.projects` and `test.tags` yourself.

- Removed from the public API:

- `AgentPlugin.discover()`, `DiscoverBuilder`, `DiscoverResult`, `AddProjectInput`

- `discoverProjects`, `applyProjectOverrides`, `DiscoverProjectsOptions`, `DiscoverProjectsResult`, `ProjectConfigureMap`, `ProjectTestOverrides`

- `DiscoverStrategy`, `DefaultDiscoverStrategy` and their option and input types

- `classifyByDirectory`, `classifyByFilename`, `combineClassifiers`, `findTestFiles`

- `Tag`, `TagOptions`, `InjectTagsResult`

- the `WalkerSyncOps` type re-export

- the `discoverStrategy` option of `AgentPlugin()`

#### Tests are no longer tagged by filename

- A test carries a tag only because its file says so: `@module-tag e2e` in a comment at the top of the file, or a `tags` option on a test or suite. An untagged `*.e2e.test.ts` now gets Vitest's default 5 s timeout and no retries.

- **Migration:** write the projects and tags into your config, then tag each file that relied on its suffix. The agent plugin's `/vitest-agent:eject` skill does the rewrite for you.

```ts
import { AgentPlugin } from "@vitest-agent/plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [AgentPlugin()],
	test: {
		tags: [...AgentPlugin.TAGS],
	},
});
```

#### The reporter no longer switches off native thresholds on a filtered run

- A filtered coverage run used to have Vitest's `coverage.thresholds` check turned off for it, and turned back on for the next run. That code is removed. Vitest now applies its own check to every coverage run, so a filtered coverage run in a project that sets `coverage.thresholds` fails it.

- Coverage is an opt-in run, so this reaches only a run started with `--coverage` and a filter. Collect coverage on an unfiltered run, or leave `coverage.thresholds` unset and rely on `coverageTargets`, which never fail a run.

#### A run without coverage is recorded

- A run with coverage off used to skip the database: no results, no history and no classifications were saved. It is now recorded like any other run, with no coverage rows. Coverage becomes an opt-in run:

```ts
export default defineConfig({
  plugins: [AgentPlugin({ coverageTargets: { lines: 70, functions: 70, branches: 65, statements: 70 } })],
  test: {
    // No `enabled: true`. `vitest run --coverage` turns coverage on for one run.
    coverage: { provider: "v8" },
  },
});
```

- Remove `coverage.enabled: true` from your config and add `--coverage` to the scripts that need coverage, such as `test:coverage` and `ci:coverage`. A config that keeps `enabled: true` still works and collects coverage on every shell run.
- If you set `coverage.enabled: false` to keep a run out of the database, set `AgentPlugin({ persist: false })` or `VITEST_AGENT_PERSIST=0` instead. They are now the only switches.
- The stored settings of a run name a coverage provider only when that run collected coverage, so the `configure` MCP tool's `coverageEnabled` is now true for coverage runs alone. [#819][#819]

### Features

#### Coverage against targets is its own verdict

- A run now reports two results: the tests, and coverage against `coverageTargets`. Coverage below a target never fails the run, so a run with passing tests exits 0 and says which targets it missed:

```text
Coverage targets: missed (lines 62.5% of 70%). 3 files are below target. This does not fail the run.
```

- A filtered run reports `Coverage targets: not evaluated (filtered run).`, because its totals cover only the files that ran.
- `Coverage: all metrics meet thresholds` now prints only when the config sets a native threshold. [#821][#821]

#### `AgentPlugin.TAGS`

- `AgentPlugin.TAGS` (also the named export `TAGS`) holds the definitions for the three usual kinds of test: `unit`, `int` (60 s timeout) and `e2e` (120 s timeout, 2 retries in CI). Spread it into `test.tags` beside your own tags. [#814][#814]

#### Coverage is recorded per scope

- A coverage run with a project or tag filter builds its own trend and baseline, apart from the whole workspace's. A run narrowed by a file filter, a test-name pattern or a watch rerun of some files prints its coverage and saves none of it. [#823][#823]

#### The coverage baseline is no longer capped at the target

- Each coverage run advances the baseline of its scope in the project database. The baseline is now the highest totals the scope has recorded. Before, it stopped at `coverageTargets`, so a drop from 95% to 75% under a 70% target left no trace. `vitest-agent coverage check` and the `test_coverage` tool judge a run against it.

- No config file is rewritten. `AgentPlugin.COVERAGE_AUTOUPDATE` stays for projects that opt in to Vitest's native `coverage.thresholds.autoUpdate`. [#826][#826]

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

#### A run is attributed by its host session when no agent is named

- A Vitest run started from an agent's shell is now attributed to that session's main agent even when the shell carries no `VITEST_AGENT_AGENT_ID`. The reporter reads the host's own session variable, `CLAUDE_CODE_SESSION_ID` on Claude Code or `COPILOT_AGENT_SESSION_ID` on GitHub Copilot CLI, and looks up the agent registered for it.

- `VITEST_AGENT_AGENT_ID` still wins when it is set.

- A session with no registered agent, and a run outside an agent host, are recorded as `system`, as before.

#### No platform binary is installed

- `@vitest-agent/plugin` no longer brings `@vitest-agent/sidecar` and its per-platform binary into an install. [#820][#820]

#### A run's scope is recorded, not inferred

- Each run is recorded with its scope: the project filter and the tag expression, plus the filters a later run cannot repeat. A run with `--tags-filter "!slow"` is a named slice, and every such run has the same scope key in the database. A run with a file filter, a test name pattern, `--changed`, `--related`, `--shard` or `--last-failed`, and a watch rerun of some files, is marked not repeatable.

- The reporter no longer compares how many test files started with how many exist. A run is narrowed only when a filter says so.

- Coverage on a run that is not the whole suite is unchanged: native thresholds are skipped and the targets verdict is `not-evaluated`. [#822][#822]

#### A run suggests the slow and flaky tags it has evidence for

- After a run is recorded, the reporter checks the history of the run's projects. When a test looks slow or flaky and lacks the tag, or carries `slow` and no longer needs it, the run's suggested actions say so, with one example and its evidence. `run_tests` returns the same actions.

- The suggestion appears only for a tag the project defines in `test.tags`. A project with no `slow` or `flaky` tag sees nothing new. No test file is edited. [#828][#828]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | removed | catalog:effected:exact | — |
| magic-string | dependency | removed | ^1.4.5 | — |
| @effected/cli-kit | dependency | updated | 0.35.0 | 0.36.0 |
| @effected/env | dependency | updated | 0.13.0 | 0.14.0 |
| @vitest-agent/cli | dependency | updated | 4.1.29 | 5.0.0 |
| @vitest-agent/engine | dependency | updated | 4.1.0 | 4.2.0 |
| @vitest-agent/mcp | dependency | updated | 6.4.5 | 7.0.0 |
| @vitest-agent/reporter | dependency | updated | 6.2.5 | 6.3.0 |
| @vitest-agent/sdk | dependency | updated | 9.3.2 | 10.0.0 |
| @effected/workspaces | devDependency | added | — | catalog:effected |

[#820][#820]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#814]: https://github.com/spencerbeggs/vitest-agent/pull/814

[#819]: https://github.com/spencerbeggs/vitest-agent/pull/819

[#820]: https://github.com/spencerbeggs/vitest-agent/pull/820

[#821]: https://github.com/spencerbeggs/vitest-agent/pull/821

[#822]: https://github.com/spencerbeggs/vitest-agent/pull/822

[#823]: https://github.com/spencerbeggs/vitest-agent/pull/823

[#826]: https://github.com/spencerbeggs/vitest-agent/pull/826

[#828]: https://github.com/spencerbeggs/vitest-agent/pull/828

[#829]: https://github.com/spencerbeggs/vitest-agent/pull/829

## 6.3.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.7 | 4.2.0 |
| @effected/cli-kit | dependency | updated | 0.34.1 | 0.35.0 |
| @effected/commands | dependency | updated | 0.22.0 | 0.23.0 |
| @effected/env | dependency | updated | 0.12.0 | 0.13.0 |
| @effected/glob | dependency | updated | 0.23.2 | 0.24.0 |
| @effected/walker | dependency | updated | 0.33.0 | 0.34.0 |
| @effected/workspaces | dependency | updated | 0.49.9 | 0.50.0 |
| @vitest-agent/cli | dependency | updated | 4.1.28 | 4.1.29 |
| @vitest-agent/engine | dependency | updated | 4.0.2 | 4.1.0 |
| @vitest-agent/mcp | dependency | updated | 6.4.4 | 6.4.5 |
| @vitest-agent/reporter | dependency | updated | 6.2.4 | 6.2.5 |
| @vitest-agent/sdk | dependency | updated | 9.3.1 | 9.3.2 |
| effect | dependency | updated | 4.1.7 | 4.2.0 |

## 6.3.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/glob | dependency | updated | 0.23.1 | 0.23.2 |
| @effected/workspaces | dependency | updated | 0.49.7 | 0.49.9 |
| @vitest-agent/cli | dependency | updated | 4.1.27 | 4.1.28 |
| @vitest-agent/engine | dependency | updated | 4.0.1 | 4.0.2 |
| @vitest-agent/mcp | dependency | updated | 6.4.3 | 6.4.4 |

## 6.3.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.34.0 | 0.34.1 |
| @effected/workspaces | dependency | updated | 0.49.6 | 0.49.7 |
| @vitest-agent/cli | dependency | updated | 4.1.26 | 4.1.27 |
| @vitest-agent/engine | dependency | updated | 4.0.0 | 4.0.1 |
| @vitest-agent/mcp | dependency | updated | 6.4.2 | 6.4.3 |

## 6.3.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | 0.49.5 | 0.49.6 |
| @vitest-agent/cli | dependency | updated | 4.1.25 | 4.1.26 |
| @vitest-agent/engine | dependency | updated | 3.6.0 | 4.0.0 |
| @vitest-agent/mcp | dependency | updated | 6.4.1 | 6.4.2 |

## 6.3.0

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
| @effected/cli-kit | dependency | updated | 0.33.0 | 0.34.0 |
| @effected/walker | dependency | updated | 0.32.0 | 0.33.0 |
| @effected/workspaces | dependency | updated | 0.49.3 | 0.49.5 |
| @vitest-agent/cli | dependency | updated | 4.1.24 | 4.1.25 |
| @vitest-agent/engine | dependency | updated | 3.5.0 | 3.6.0 |
| @vitest-agent/mcp | dependency | updated | 6.4.0 | 6.4.1 |
| @vitest-agent/reporter | dependency | updated | 6.2.3 | 6.2.4 |
| @vitest-agent/sdk | dependency | updated | 9.3.0 | 9.3.1 |

## 6.2.4

### Features

- `test_history` defaults to the calling agent's git worktree. Every checkout of a repository shares one database, so a worktree used to see the primary checkout's runs as its own. Pass `worktree` with an absolute worktree root for another checkout, or `"all"` for every checkout. The result echoes the `worktree` it read, and older runs that recorded no worktree are always included.
- `test_history` returns at most `maxTests` tests (default 50), with tests that failed recently first. `totalTests` and `truncated` say what was left out. A call with only `project` returned every test with all its runs, about 460 KB on a large repository.
- Each history run carries the `branch` and `worktreeDir` it came from. The SDK's `TestRun` schema gains both as optional fields, and `HistoryRecord` gains an optional `totalTests`.
- `DataReader.getHistory` accepts `worktreeDir` and `maxTests`, and `getFlaky` and `getPersistentFailures` accept `worktreeDir`.

### Bug Fixes

- The reporter now records each run's git worktree root, branch, commit, dirty state and upstream in `test_runs`. Those columns existed but were always empty outside GitHub Actions.
- The plugin's PreToolUse hook passes the caller's working directory to `test_history` as well as `run_tests`, for MCP servers from 6.4.0 on.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 4.1.23 | 4.1.24 |
| @vitest-agent/engine | dependency | updated | 3.4.3 | 3.5.0 |
| @vitest-agent/mcp | dependency | updated | 6.3.3 | 6.4.0 |
| @vitest-agent/reporter | dependency | updated | 6.2.2 | 6.2.3 |
| @vitest-agent/sdk | dependency | updated | 9.2.2 | 9.3.0 |

## 6.2.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.6 | 4.1.7 |
| @effected/cli-kit | dependency | updated | 0.31.0 | 0.33.0 |
| @effected/walker | dependency | updated | 0.31.0 | 0.32.0 |
| @effected/workspaces | dependency | updated | 0.49.2 | 0.49.3 |
| @vitest-agent/cli | dependency | updated | 4.1.22 | 4.1.23 |
| @vitest-agent/engine | dependency | updated | 3.4.2 | 3.4.3 |
| @vitest-agent/mcp | dependency | updated | 6.3.2 | 6.3.3 |
| @vitest-agent/reporter | dependency | updated | 6.2.1 | 6.2.2 |
| @vitest-agent/sdk | dependency | updated | 9.2.1 | 9.2.2 |
| effect | dependency | updated | 4.1.6 | 4.1.7 |

## 6.2.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.5 | 4.1.6 |
| @effected/cli-kit | dependency | updated | 0.30.1 | 0.31.0 |
| @effected/walker | dependency | updated | 0.30.0 | 0.31.0 |
| @effected/workspaces | dependency | updated | 0.49.1 | 0.49.2 |
| @vitest-agent/cli | dependency | updated | 4.1.21 | 4.1.22 |
| @vitest-agent/engine | dependency | updated | 3.4.1 | 3.4.2 |
| @vitest-agent/mcp | dependency | updated | 6.3.1 | 6.3.2 |
| @vitest-agent/reporter | dependency | updated | 6.2.0 | 6.2.1 |
| @vitest-agent/sdk | dependency | updated | 9.2.0 | 9.2.1 |
| effect | dependency | updated | 4.1.5 | 4.1.6 |

## 6.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/glob | dependency | updated | 0.23.0 | 0.23.1 |
| @vitest-agent/cli | dependency | updated | 4.1.20 | 4.1.21 |
| @vitest-agent/engine | dependency | updated | 3.4.0 | 3.4.1 |
| @vitest-agent/mcp | dependency | updated | 6.3.0 | 6.3.1 |

## 6.2.0

### Features

- Report Vitest's fs module cache effectiveness per project. The reporter sums each file's `setupFetchDuration + collectFetchDuration` over tracked time (as Vitest's own transform diagnostic does), counts the cache entries each project wrote during the run by reading the resolved cache directory and the project's own `_manifest-*.json` (matched by its `name` and `root`) through an injected `@effected/walker` `WalkerSyncOps` (a project with no manifest wrote nothing; projects sharing a module key both count it, so the per-project counts can sum to more than the directory holds), attaches the stat to each project's report and `RunFinished`, and persists it on the project's `test_runs` row. Exact hit counts are unavailable and never estimated.

* The reporter persists Vitest 5.1's `TestCase.attempts()` as per-attempt rows and links each error to the attempt that raised it, so which retry or repeat failed survives the run. Older Vitest versions without `attempts()` write nothing extra.

- The reporter reads the one `internal:browserTrace` artifact (Vitest 5.1 `experimental.traceTimeline`) of a failed test's deciding attempt, normalises its steps defensively, persists them to `test_trace_steps`, and attaches them to the failure it renders. The artifact stays out of `test_artifacts`, and a malformed artifact never breaks persistence or rendering.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | 0.49.0 | 0.49.1 |
| @vitest-agent/cli | dependency | updated | 4.1.19 | 4.1.20 |
| @vitest-agent/engine | dependency | updated | 3.3.1 | 3.4.0 |
| @vitest-agent/mcp | dependency | updated | 6.2.1 | 6.3.0 |
| @vitest-agent/reporter | dependency | updated | 6.1.12 | 6.2.0 |
| @vitest-agent/sdk | dependency | updated | 9.1.0 | 9.2.0 |

## 6.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | 0.48.2 | 0.49.0 |
| @vitest-agent/cli | dependency | updated | 4.1.18 | 4.1.19 |
| @vitest-agent/engine | dependency | updated | 3.3.0 | 3.3.1 |
| @vitest-agent/mcp | dependency | updated | 6.2.0 | 6.2.1 |

## 6.1.0

### Bug Fixes

- Runs started with `--last-failed` or `--since-last-run` are treated as partial runs, so coverage thresholds are not scored against the subset and no baseline or trend is written. In watch mode only the first run counts, matching how Vitest narrows it.
- `test_cases.retry_count` and `repeat_count`, and `test_history.retry_count`, now record Vitest's real counts instead of 0.
- Live events, history and timeout tallies use the error of the attempt that decided the outcome; a test that passed on a retry no longer reports an earlier attempt's error.
- `failure_signatures.occurrence_count` counts once per distinct signature per failed test per run, so retries no longer inflate it. Tests that pass on a retry keep the signature hash on their error rows without adding to the count.

* The fs module cache tag cache-key generator is registered for every project, not once per Vitest run. Vitest keeps one generator set per project config, so in a multi-project run every project after the first had no tag material in its cache key. A test file whose tags changed could then be served from Vitest's module cache with its old tag prelude. Every project now folds its files' resolved tags into the key.

- Under GitHub Actions, the reporter no longer stores every `GITHUB_*` and `RUNNER_*` environment variable with a run's settings. A workflow that exported a secret under either prefix, such as `GITHUB_TOKEN`, had it written to `data.db` and served back by the MCP `configure` tool. `captureEnvVars` now records only the run's coordinates (`GITHUB_ACTIONS`, `GITHUB_RUN_ID`, `GITHUB_RUN_ATTEMPT`, `GITHUB_JOB`, `GITHUB_SHA`, `GITHUB_REF_NAME`, `RUNNER_OS`, `RUNNER_ARCH`), read through `@effected/env`'s `RuntimeEnv.ciRun`, under the same key names as before. Rows already stored are removed by `@vitest-agent/engine`'s `0005_scrub_ci_env_vars` migration.

### Refactoring

- The stderr failure summary strips every complete terminal escape sequence from a failure message's first line, not only color codes, so cursor and hyperlink sequences no longer leak into the summary.
- Module-to-package lookup and the coverage-provider install check run on the kit's directory ascent and module resolution instead of hand-written equivalents; results are unchanged.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.4 | 4.1.5 |
| @effected/cli-kit | dependency | updated | 0.30.0 | 0.30.1 |
| @effected/workspaces | dependency | updated | 0.48.1 | 0.48.2 |
| @vitest-agent/cli | dependency | updated | 4.1.17 | 4.1.18 |
| @vitest-agent/engine | dependency | updated | 3.2.8 | 3.3.0 |
| @vitest-agent/mcp | dependency | updated | 6.1.11 | 6.2.0 |
| @vitest-agent/reporter | dependency | updated | 6.1.11 | 6.1.12 |
| @vitest-agent/sdk | dependency | updated | 9.0.5 | 9.1.0 |
| effect | dependency | updated | 4.1.4 | 4.1.5 |
| @vitest/coverage-istanbul | peerDependency | updated | ^5.0.0 | ^5.1.0 |
| @vitest/coverage-v8 | peerDependency | updated | ^5.0.0 | ^5.1.0 |
| vitest | peerDependency | updated | ^5.0.0 | ^5.1.0 |

## 6.0.15

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.29.1 | 0.30.0 |
| @effected/glob | dependency | updated | 0.22.0 | 0.23.0 |
| @effected/walker | dependency | updated | 0.29.0 | 0.30.0 |
| @effected/workspaces | dependency | updated | 0.48.0 | 0.48.1 |
| @vitest-agent/cli | dependency | updated | 4.1.16 | 4.1.17 |
| @vitest-agent/engine | dependency | updated | 3.2.7 | 3.2.8 |
| @vitest-agent/mcp | dependency | updated | 6.1.10 | 6.1.11 |
| @vitest-agent/reporter | dependency | updated | 6.1.10 | 6.1.11 |

## 6.0.14

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.29.0 | 0.29.1 |
| @effected/commands | dependency | updated | 0.21.0 | 0.22.0 |
| @effected/workspaces | dependency | updated | 0.47.1 | 0.48.0 |
| @vitest-agent/cli | dependency | updated | 4.1.15 | 4.1.16 |
| @vitest-agent/engine | dependency | updated | 3.2.6 | 3.2.7 |
| @vitest-agent/mcp | dependency | updated | 6.1.9 | 6.1.10 |

## 6.0.13

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.28.2 | 0.29.0 |
| @effected/glob | dependency | updated | 0.21.0 | 0.22.0 |
| @effected/walker | dependency | updated | 0.28.0 | 0.29.0 |
| @effected/workspaces | dependency | updated | 0.47.0 | 0.47.1 |
| @vitest-agent/cli | dependency | updated | 4.1.14 | 4.1.15 |
| @vitest-agent/engine | dependency | updated | 3.2.5 | 3.2.6 |
| @vitest-agent/mcp | dependency | updated | 6.1.8 | 6.1.9 |
| @vitest-agent/reporter | dependency | updated | 6.1.9 | 6.1.10 |

## 6.0.12

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 4.1.13 | 4.1.14 |
| @vitest-agent/engine | dependency | updated | 3.2.4 | 3.2.5 |
| @vitest-agent/mcp | dependency | updated | 6.1.7 | 6.1.8 |

## 6.0.11

### Build System

- Every `@vitest-agent/*` package now publishes exact versions of `effect`, `@effect/*` and `@effected/*`, so an installed `@vitest-agent/plugin` runs exactly the Effect and kit releases it was tested with
- A project that uses a different Effect or `@effected` kit release can install the plugin alongside it; the plugin keeps its own copies instead of picking up newer kit patches with no plugin release

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.3 | 4.1.4 |
| @effected/cli-kit | dependency | updated | ^0.28.1 | 0.28.2 |
| @effected/commands | dependency | updated | ^0.21.0 | 0.21.0 |
| @effected/env | dependency | updated | ^0.12.0 | 0.12.0 |
| @effected/glob | dependency | updated | ^0.21.0 | 0.21.0 |
| @effected/walker | dependency | updated | ^0.28.0 | 0.28.0 |
| @effected/workspaces | dependency | updated | ^0.46.0 | 0.47.0 |
| @vitest-agent/cli | dependency | updated | 4.1.12 | 4.1.13 |
| @vitest-agent/engine | dependency | updated | 3.2.3 | 3.2.4 |
| @vitest-agent/mcp | dependency | updated | 6.1.6 | 6.1.7 |
| @vitest-agent/reporter | dependency | updated | 6.1.8 | 6.1.9 |
| @vitest-agent/sdk | dependency | updated | 9.0.4 | 9.0.5 |
| effect | dependency | updated | 4.1.3 | 4.1.4 |

## 6.0.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | ^0.28.0 | ^0.28.1 |
| @effected/walker | dependency | updated | ^0.27.0 | ^0.28.0 |
| @effected/workspaces | dependency | updated | ^0.45.0 | ^0.46.0 |
| @vitest-agent/cli | dependency | updated | 4.1.11 | 4.1.12 |
| @vitest-agent/engine | dependency | updated | 3.2.2 | 3.2.3 |
| @vitest-agent/mcp | dependency | updated | 6.1.5 | 6.1.6 |
| @vitest-agent/reporter | dependency | updated | 6.1.7 | 6.1.8 |

## 6.0.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ~4.1.2 | 4.1.3 |
| @effected/cli-kit | dependency | updated | ^0.27.1 | ^0.28.0 |
| @effected/commands | dependency | updated | ^0.20.0 | ^0.21.0 |
| @effected/env | dependency | updated | ^0.11.0 | ^0.12.0 |
| @effected/glob | dependency | updated | ^0.20.0 | ^0.21.0 |
| @effected/walker | dependency | updated | ^0.26.0 | ^0.27.0 |
| @effected/workspaces | dependency | updated | ^0.44.1 | ^0.45.0 |
| @vitest-agent/cli | dependency | updated | 4.1.10 | 4.1.11 |
| @vitest-agent/engine | dependency | updated | 3.2.1 | 3.2.2 |
| @vitest-agent/mcp | dependency | updated | 6.1.4 | 6.1.5 |
| @vitest-agent/reporter | dependency | updated | 6.1.6 | 6.1.7 |
| @vitest-agent/sdk | dependency | updated | 9.0.3 | 9.0.4 |
| effect | dependency | updated | ~4.1.2 | 4.1.3 |

[#701][#701]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#701]: https://github.com/spencerbeggs/vitest-agent/pull/701

## 6.0.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.44.0 | ^0.44.1 |
| @vitest-agent/cli | dependency | updated | 4.1.9 | 4.1.10 |
| @vitest-agent/engine | dependency | updated | 3.2.0 | 3.2.1 |
| @vitest-agent/mcp | dependency | updated | 6.1.3 | 6.1.4 |
| @vitest-agent/reporter | dependency | updated | 6.1.5 | 6.1.6 |

[#699][#699]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#699]: https://github.com/spencerbeggs/vitest-agent/pull/699

## 6.0.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/config-file | dependency | removed | ^0.24.0 | — |
| @effected/cli-kit | dependency | updated | ^0.26.0 | ^0.27.1 |
| @effected/env | dependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/glob | dependency | updated | ^0.18.0 | ^0.20.0 |
| @effected/walker | dependency | updated | ^0.25.0 | ^0.26.0 |
| @effected/workspaces | dependency | updated | ^0.42.0 | ^0.44.0 |
| @vitest-agent/cli | dependency | updated | 4.1.7 | 4.1.9 |
| @vitest-agent/engine | dependency | updated | 3.1.1 | 3.2.0 |
| @vitest-agent/mcp | dependency | updated | 6.1.1 | 6.1.3 |
| @vitest-agent/reporter | dependency | updated | 6.1.3 | 6.1.5 |

[#696][#696]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#696]: https://github.com/spencerbeggs/vitest-agent/pull/696

## 6.0.6

### Bug Fixes

- Coverage-threshold keys and `test.include` patterns that start with `!(` now match the way Vitest's picomatch does. A leading `!(` is read as an extglob, so `!(src)/**` selects files outside `src` instead of being treated as a negation of the whole pattern. A threshold key of that shape now selects different files than before, so check any `coverage.thresholds` key that begins with `!(`. [#690][#690]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/config-file | dependency | removed | ^0.24.0 | — |
| @effected/cli-kit | dependency | updated | ^0.26.0 | ^0.27.0 |
| @effected/env | dependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/glob | dependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/walker | dependency | updated | ^0.25.0 | ^0.25.1 |
| @effected/workspaces | dependency | updated | ^0.42.0 | ^0.43.0 |
| @vitest-agent/cli | dependency | updated | 4.1.7 | 4.1.8 |
| @vitest-agent/engine | dependency | updated | 3.1.1 | 3.1.2 |
| @vitest-agent/mcp | dependency | updated | 6.1.1 | 6.1.2 |
| @vitest-agent/reporter | dependency | updated | 6.1.3 | 6.1.4 |

[#690][#690]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#690]: https://github.com/spencerbeggs/vitest-agent/pull/690

## 6.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | removed | ^0.25.0 | — |
| @effect/platform-node | dependency | updated | ~4.1.1 | ~4.1.2 |
| @effected/commands | dependency | updated | ^0.19.0 | ^0.20.0 |
| @effected/config-file | dependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/env | dependency | updated | ^0.9.0 | ^0.10.0 |
| @effected/glob | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/walker | dependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/workspaces | dependency | updated | ^0.41.0 | ^0.42.0 |
| @vitest-agent/cli | dependency | updated | 4.1.6 | 4.1.7 |
| @vitest-agent/engine | dependency | updated | 3.1.0 | 3.1.1 |
| @vitest-agent/mcp | dependency | updated | 6.1.0 | 6.1.1 |
| @vitest-agent/reporter | dependency | updated | 6.1.2 | 6.1.3 |
| @vitest-agent/sdk | dependency | updated | 9.0.2 | 9.0.3 |
| effect | dependency | updated | ~4.1.1 | ~4.1.2 |
| @effected/cli-kit | dependency | added | — | ^0.26.0 |

[#686][#686]

### Maintenance

- Moved onto the `@effected` 0.21 catalog, which renamed the kit libraries this package builds on: `@effected/cli` is now `@effected/cli-kit`, `@effected/mcp` is now `@effected/mcp-kit`, and `@effected/engine` is now `@effected/kit`. Imports changed only. The public API and runtime behavior stay the same. [#686][#686]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#686]: https://github.com/spencerbeggs/vitest-agent/pull/686

## 6.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.7 | ~4.1.1 |
| @effected/cli | dependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/commands | dependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/config-file | dependency | updated | ^0.22.0 | ^0.23.0 |
| @effected/env | dependency | updated | ^0.7.0 | ^0.9.0 |
| @effected/glob | dependency | updated | ^0.16.0 | ^0.17.0 |
| @effected/walker | dependency | updated | ^0.22.0 | ^0.24.0 |
| @effected/workspaces | dependency | updated | ^0.40.0 | ^0.41.0 |
| @vitest-agent/cli | dependency | updated | 4.1.5 | 4.1.6 |
| @vitest-agent/engine | dependency | updated | 3.0.1 | 3.1.0 |
| @vitest-agent/mcp | dependency | updated | 6.0.1 | 6.1.0 |
| @vitest-agent/reporter | dependency | updated | 6.1.1 | 6.1.2 |
| @vitest-agent/sdk | dependency | updated | 9.0.1 | 9.0.2 |
| effect | dependency | updated | ^4.0.7 | ~4.1.1 |

[#683][#683]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#683]: https://github.com/spencerbeggs/vitest-agent/pull/683

## 6.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| magic-string | dependency | updated | ^1.4.4 | ^1.4.5 |

[#667][#667]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#667]: https://github.com/spencerbeggs/vitest-agent/pull/667

## 6.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.6 | ^4.0.7 |
| @effected/cli | dependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/commands | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/env | dependency | updated | ^0.6.0 | ^0.7.0 |
| @effected/glob | dependency | updated | ^0.15.0 | ^0.16.0 |
| @effected/walker | dependency | updated | ^0.21.0 | ^0.22.0 |
| @effected/workspaces | dependency | updated | ^0.39.1 | ^0.40.0 |
| @vitest-agent/cli | dependency | updated | 4.1.4 | 4.1.5 |
| @vitest-agent/engine | dependency | updated | 3.0.0 | 3.0.1 |
| @vitest-agent/mcp | dependency | updated | 6.0.0 | 6.0.1 |
| @vitest-agent/reporter | dependency | updated | 6.1.0 | 6.1.1 |
| @vitest-agent/sdk | dependency | updated | 9.0.0 | 9.0.1 |
| effect | dependency | updated | ^4.0.6 | ^4.0.7 |
| @effected/config-file | dependency | added | — | ^0.22.0 |

[#665][#665]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#665]: https://github.com/spencerbeggs/vitest-agent/pull/665

## 6.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| magic-string | dependency | updated | ^1.4.3 | ^1.4.4 |

[#661][#661]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#661]: https://github.com/spencerbeggs/vitest-agent/pull/661

## 6.0.0

### Breaking Changes

- Removed the `WalkerFileSystem`, `WalkerEntry`, `WalkerEntryStat` and `nodeWalkerFs` exports. The filesystem port for discovery is now `WalkerSyncOps` from `@effected/walker`, exported as a type from this package. Custom discovery strategies and tests that injected a `WalkerFileSystem` must supply `WalkerSyncOps` instead.
- Discovery now follows symlinked directories and files, which the former walker skipped, so a linked test directory is collected. A link back to an ancestor directory is skipped by the walker's cycle guard.
- `runScript` no longer skips a command because an earlier process finished it within the last 30 seconds. Set `VITEST_AGENT_RUNSCRIPT_BUILT_RECENTLY_MS` to opt back into that window.
- The `@vitest/coverage-v8` and `@vitest/coverage-istanbul` peers are now optional, so installing only the provider you use no longer warns.

### Features

#### Run diagnostics survive the agent reporter

- `AgentPlugin` strips Vitest's own reporter when it owns stdout, which silently dropped Vitest's performance hints. The plugin now ports those hints and reports them itself (#544).

- Performance hints (environment, import, transform, isolate) are computed in every console mode and flow into `run.json` and `run_tests`; they are suppressed in watch mode, blob merges, and when Vitest's diagnostics flag turns them off

- Hints are printed to the console as suggested actions only in agent mode and in stream mode (after the live view closes); in ci-annotations mode they reach only run.json and run_tests, and in passthrough mode Vitest prints its own

- In multi-project runs, only the primary (coverage-owning) reporter publishes run-level diagnostics

- Post-run timing (persist, coverage scan, total) is always recorded in the report and shown on the console only when the run was slow

- A failed persistence is recorded in the report so it can be surfaced as an action instead of failing silently

#### Failure summary on stderr

- When a run fails or is interrupted in `agent`, `stream`, or `ci-annotations` mode, the plugin writes a short plain-text failure summary to stderr (at most 15 lines, with a "... N more" tail). Because it is the plugin's last stderr write, Vitest's own `vitest doctor` now reports the real cause of a failing trial run instead of "no error output". In stream mode the summary prints above the live view. In agent mode it repeats the stdout failure list on stderr, a deliberate trade so callers that discard stdout still see the cause. A `silent` console config still produces no output. [#657][#657]

### Bug Fixes

- Test globs are matched with `GlobPattern`, so brace patterns such as `{a,b}` now match correctly.
- `runScript` runs through `RunOnce.commandSync` and, on Windows, spawns `cmd.exe /d /s /c "<cmd>"` verbatim so quoting is preserved. [#659][#659]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 4.1.3 | 4.1.4 |
| @vitest-agent/engine | dependency | updated | 2.1.0 | 3.0.0 |
| @vitest-agent/mcp | dependency | updated | 5.4.0 | 6.0.0 |
| @vitest-agent/reporter | dependency | updated | 6.0.2 | 6.1.0 |
| @vitest-agent/sdk | dependency | updated | 8.0.0 | 9.0.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#657]: https://github.com/spencerbeggs/vitest-agent/pull/657

[#659]: https://github.com/spencerbeggs/vitest-agent/pull/659

## 5.6.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | updated | ^0.22.1 | ^0.22.2 |
| @effected/walker | dependency | updated | ^0.20.0 | ^0.20.1 |
| @effected/workspaces | dependency | updated | ^0.38.1 | ^0.39.0 |
| @vitest-agent/cli | dependency | updated | 4.1.2 | 4.1.3 |
| @vitest-agent/engine | dependency | updated | 2.0.1 | 2.1.0 |
| @vitest-agent/mcp | dependency | updated | 5.3.1 | 5.4.0 |
| @vitest-agent/reporter | dependency | updated | 6.0.1 | 6.0.2 |

[#649][#649]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#649]: https://github.com/spencerbeggs/vitest-agent/pull/649

## 5.6.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | updated | ^0.22.0 | ^0.22.1 |
| @effected/walker | dependency | updated | ^0.19.0 | ^0.20.0 |
| @effected/workspaces | dependency | updated | ^0.38.0 | ^0.38.1 |
| @vitest-agent/cli | dependency | updated | 4.1.1 | 4.1.2 |
| @vitest-agent/engine | dependency | updated | 2.0.0 | 2.0.1 |
| @vitest-agent/mcp | dependency | updated | 5.3.0 | 5.3.1 |
| @vitest-agent/reporter | dependency | updated | 6.0.0 | 6.0.1 |

[#647][#647]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#647]: https://github.com/spencerbeggs/vitest-agent/pull/647

## 5.6.0

### Features

- Coverage-config validation warnings now appear as suggested actions in the rendered report
- Stray output captured during a run is persisted for triage, history and status

### Bug Fixes

- The GitHub step summary, `::group::` log block and annotations are now decided by whether the run is in GitHub Actions, not by the console audience, so an agent running inside Actions keeps them [#645][#645]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 4.1.0 | 4.1.1 |
| @vitest-agent/engine | dependency | updated | 1.2.0 | 2.0.0 |
| @vitest-agent/mcp | dependency | updated | 5.2.10 | 5.3.0 |
| @vitest-agent/reporter | dependency | updated | 5.0.9 | 6.0.0 |
| @vitest-agent/sdk | dependency | updated | 7.1.0 | 8.0.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#645]: https://github.com/spencerbeggs/vitest-agent/pull/645

## 5.5.0

### Features

#### Per-project `test` overrides on `AgentPlugin.discover()`

- `AgentPlugin.discover({ configure })` and `discoverProjects({ configure })` take a map from project name to Vitest `test` fields (`isolate`, `pool`, `environment`, ...) that is shallow-merged over the generated project after the strategy builds it. The discovered `name` is never replaced, a key naming no discovered project throws at config-load time listing the discovered names, and supplying the map bypasses the process-level discovery cache.

```ts
const { projects, tags } = await AgentPlugin.discover({
  configure: { "@acme/pure-lib": { isolate: false } },
});
```

- The merge is exported as the pure `applyProjectOverrides(configs, overrides)` with the `ProjectTestOverrides` and `ProjectConfigureMap` types.

#### Explicit opt-out of SQLite persistence

- Two spellings, for CI runners where nothing reads `data.db` back:

- `AgentPlugin({ persist: false })` in `vitest.config.ts`.

- `VITEST_AGENT_PERSIST=0` (also `false` / `off`; `1` / `true` / `on` turn it back on) for an operator who cannot edit the config. The env var wins over the option in either direction; an unrecognized value is ignored with one `[vitest-agent:plugin] ignoring VITEST_AGENT_PERSIST=…` stderr line.

- The opt-out is never automatic — `CI=true` does not imply it, because some CI setups cache and query `data.db`. With persistence off the run still renders every console and report-file output, still emits every `RunEvent`, still analyzes and renders coverage, and Vitest still enforces `coverage.thresholds` itself; only the database writes are skipped (run rows, test cases, failure history, coverage rows, trends, baselines), and `data.db` is never resolved, created, or opened. Classifications are empty without history (no `stable` / `new-failure` / `persistent` / `flaky` / `recovered` labels), and coverage renders without a baseline delta or trend line. The resolved decision reaches custom reporters as `ResolvedReporterConfig.persist`.

- `coverage.enabled: false` (UI-only mode) already skipped persistence and is unchanged; the UI-only run now shares the same DB-free path. [#643][#643]

* Write `file_coverage` rows once per run invocation instead of once per project: a 40-project workspace with 88 flagged files now stores 88 rows per run instead of 3,520. Each project keeps its own `coverage_trends` row, so per-project trend series are unchanged

- The reporter applies the run-retention policy at the end of its persist transaction, after the run's own rows are written: by default the newest 200 runs per project are kept and older ones are pruned from `data.db`, so the database no longer grows without bound. Configure it in `vitest-agent.config.toml` under `[retention]` (`keepRuns`, `maxAgeDays`, `enabled = false` to turn it off). A prune failure is logged and never fails the run's persistence. [#643][#643]

### Bug Fixes

- `CoverageAnalyzer` drops any coverage-map path under a `node_modules` segment, and honours Vitest's resolved `coverage.include` / `coverage.exclude` globs when available, so a dependency swept in by the untested-files glob never reaches a persisted coverage row [#643][#643]

* Watch-mode reruns now render, persist and emit `RunFinished` again: the `onTestRunEnd` once-per-run guard is re-armed at every `onTestRunStart` instead of latching for the life of the reporter instance, while a repeated `onTestRunEnd` within one run still no-ops
* The previous run's coverage stash is dropped at `onTestRunStart`, so a rerun never reports stale coverage [#643][#643]

### Performance

- The repo's own suite runs the pure-tier projects (`sdk`, `engine`, `ui`, `reporter`) with `isolate: false`, cutting their wall time by up to about half; `mcp`, `cli`, `plugin`, `sidecar` and `playground` keep forks plus per-file isolation. [#643][#643]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 4.0.13 | 4.1.0 |
| @vitest-agent/engine | dependency | updated | 1.1.2 | 1.2.0 |
| @vitest-agent/mcp | dependency | updated | 5.2.9 | 5.2.10 |
| @vitest-agent/reporter | dependency | updated | 5.0.8 | 5.0.9 |
| @vitest-agent/sdk | dependency | updated | 7.0.5 | 7.1.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#643]: https://github.com/spencerbeggs/vitest-agent/pull/643

## 5.4.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | updated | ^0.20.0 | ^0.22.0 |
| @effected/workspaces | dependency | updated | ^0.36.1 | ^0.38.0 |
| @vitest-agent/cli | dependency | updated | 4.0.12 | 4.0.13 |
| @vitest-agent/engine | dependency | updated | 1.1.1 | 1.1.2 |
| @vitest-agent/mcp | dependency | updated | 5.2.8 | 5.2.9 |
| @vitest-agent/reporter | dependency | updated | 5.0.7 | 5.0.8 |

[#639][#639]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#639]: https://github.com/spencerbeggs/vitest-agent/pull/639

## 5.4.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.5 | ^4.0.6 |
| @effected/cli | dependency | updated | ^0.19.0 | ^0.20.0 |
| @effected/env | dependency | updated | ^0.4.0 | ^0.5.0 |
| @effected/glob | dependency | updated | ^0.13.0 | ^0.14.0 |
| @effected/walker | dependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/workspaces | dependency | updated | ^0.35.0 | ^0.36.1 |
| @vitest-agent/cli | dependency | updated | 4.0.11 | 4.0.12 |
| @vitest-agent/engine | dependency | updated | 1.1.0 | 1.1.1 |
| @vitest-agent/mcp | dependency | updated | 5.2.7 | 5.2.8 |
| @vitest-agent/reporter | dependency | updated | 5.0.6 | 5.0.7 |
| @vitest-agent/sdk | dependency | updated | 7.0.4 | 7.0.5 |
| effect | dependency | updated | ^4.0.5 | ^4.0.6 |

[#634][#634]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#634]: https://github.com/spencerbeggs/vitest-agent/pull/634

## 5.4.7

### Bug Fixes

- Run-end persistence is atomic: a run that fails midway is rolled back instead of leaving partial data. Fixes #568. [#627][#627]

### Performance

- The reporter now persists each run's results in one SQLite transaction. On a 17k-test suite the post-run window dropped from about 6.8 s to 1.5 s locally (about 24 s on CI before).

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 4.0.10 | 4.0.11 |
| @vitest-agent/engine | dependency | updated | 1.0.6 | 1.1.0 |
| @vitest-agent/mcp | dependency | updated | 5.2.6 | 5.2.7 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#627]: https://github.com/spencerbeggs/vitest-agent/pull/627

## 5.4.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.4 | ^4.0.5 |
| @effected/cli | dependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/env | dependency | updated | ^0.3.0 | ^0.4.0 |
| @effected/glob | dependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/walker | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/workspaces | dependency | updated | ^0.34.0 | ^0.35.0 |
| @vitest-agent/cli | dependency | updated | 4.0.9 | 4.0.10 |
| @vitest-agent/engine | dependency | updated | 1.0.5 | 1.0.6 |
| @vitest-agent/mcp | dependency | updated | 5.2.5 | 5.2.6 |
| @vitest-agent/reporter | dependency | updated | 5.0.5 | 5.0.6 |
| @vitest-agent/sdk | dependency | updated | 7.0.3 | 7.0.4 |
| effect | dependency | updated | ^4.0.4 | ^4.0.5 |

[#616][#616]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#616]: https://github.com/spencerbeggs/vitest-agent/pull/616

## 5.4.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.3 | ^4.0.4 |
| @effected/cli | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/env | dependency | updated | ^0.2.0 | ^0.3.0 |
| @effected/glob | dependency | updated | ^0.11.0 | ^0.12.0 |
| @effected/walker | dependency | updated | ^0.16.0 | ^0.17.0 |
| @effected/workspaces | dependency | updated | ^0.33.0 | ^0.34.0 |
| @vitest-agent/cli | dependency | updated | 4.0.8 | 4.0.9 |
| @vitest-agent/engine | dependency | updated | 1.0.4 | 1.0.5 |
| @vitest-agent/mcp | dependency | updated | 5.2.4 | 5.2.5 |
| @vitest-agent/reporter | dependency | updated | 5.0.4 | 5.0.5 |
| @vitest-agent/sdk | dependency | updated | 7.0.2 | 7.0.3 |
| effect | dependency | updated | ^4.0.3 | ^4.0.4 |

[#610][#610]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#610]: https://github.com/spencerbeggs/vitest-agent/pull/610

## 5.4.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.2 | ^4.0.3 |
| @effected/cli | dependency | updated | ^0.16.2 | ^0.17.0 |
| @effected/env | dependency | updated | ^0.1.2 | ^0.2.0 |
| @effected/glob | dependency | updated | ^0.10.1 | ^0.11.0 |
| @effected/walker | dependency | updated | ^0.15.1 | ^0.16.0 |
| @effected/workspaces | dependency | updated | ^0.32.1 | ^0.33.0 |
| @vitest-agent/cli | dependency | updated | 4.0.7 | 4.0.8 |
| @vitest-agent/engine | dependency | updated | 1.0.3 | 1.0.4 |
| @vitest-agent/mcp | dependency | updated | 5.2.3 | 5.2.4 |
| @vitest-agent/reporter | dependency | updated | 5.0.3 | 5.0.4 |
| @vitest-agent/sdk | dependency | updated | 7.0.1 | 7.0.2 |
| effect | dependency | updated | 4.0.2 | ^4.0.3 |

[#600][#600]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#600]: https://github.com/spencerbeggs/vitest-agent/pull/600

## 5.4.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.2 | 4.0.2 |
| @effected/cli | dependency | updated | ^0.16.1 | ^0.16.2 |
| @effected/env | dependency | updated | ^0.1.1 | ^0.1.2 |
| @effected/glob | dependency | updated | ^0.10.0 | ^0.10.1 |
| @effected/walker | dependency | updated | ^0.15.0 | ^0.15.1 |
| @effected/workspaces | dependency | updated | ^0.32.0 | ^0.32.1 |
| @vitest-agent/cli | dependency | updated | 4.0.6 | 4.0.7 |
| @vitest-agent/engine | dependency | updated | 1.0.2 | 1.0.3 |
| @vitest-agent/mcp | dependency | updated | 5.2.2 | 5.2.3 |
| @vitest-agent/reporter | dependency | updated | 5.0.2 | 5.0.3 |
| @vitest-agent/sdk | dependency | updated | 7.0.0 | 7.0.1 |
| effect | dependency | updated | ^4.0.2 | 4.0.2 |

[#596][#596]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#596]: https://github.com/spencerbeggs/vitest-agent/pull/596

## 5.4.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | updated | ^0.16.0 | ^0.16.1 |
| @effected/env | dependency | updated | ^0.1.0 | ^0.1.1 |
| @vitest-agent/cli | dependency | updated | 4.0.5 | 4.0.6 |
| @vitest-agent/engine | dependency | updated | 1.0.1 | 1.0.2 |
| @vitest-agent/mcp | dependency | updated | 5.2.1 | 5.2.2 |
| @vitest-agent/reporter | dependency | updated | 5.0.1 | 5.0.2 |

[#591][#591]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#591]: https://github.com/spencerbeggs/vitest-agent/pull/591

## 5.4.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | updated | ^0.15.0 | ^0.16.0 |
| @vitest-agent/cli | dependency | updated | 4.0.4 | 4.0.5 |
| @vitest-agent/engine | dependency | updated | 1.0.0 | 1.0.1 |
| @vitest-agent/mcp | dependency | updated | 5.2.0 | 5.2.1 |
| @vitest-agent/reporter | dependency | updated | 5.0.0 | 5.0.1 |

[#585][#585]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#585]: https://github.com/spencerbeggs/vitest-agent/pull/585

## 5.4.0

### Breaking Changes

- `AgentReporterConstructorOptions` no longer has the optional `format` field. It was never read.

### Features

- The plugin now captures stray worker output (tests, or child processes they start with inherited stdio, writing directly to stdout or stderr). It wraps Vitest's logger output and error streams in owned console modes, routes whole lines to the reporter while a live view is up so they print above the frame, and puts the run's `strayOutput` on every report.

- Known limits: the `threads` and `vmThreads` pools cannot see output from a child process a worker thread starts, and the passthrough console mode is not captured. [#575][#575]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.0 | ^4.0.2 |
| @effected/cli | dependency | updated | ^0.12.0 | ^0.15.0 |
| @effected/workspaces | dependency | updated | ^0.31.0 | ^0.32.0 |
| @vitest-agent/cli | dependency | updated | 4.0.3 | 4.0.4 |
| @vitest-agent/engine | dependency | updated | 0.6.1 | 1.0.0 |
| @vitest-agent/mcp | dependency | updated | 5.1.9 | 5.2.0 |
| @vitest-agent/reporter | dependency | updated | 4.1.1 | 5.0.0 |
| @vitest-agent/sdk | dependency | updated | 6.1.0 | 7.0.0 |
| effect | dependency | updated | ^4.0.0 | ^4.0.2 |
| magic-string | dependency | updated | ^1.4.2 | ^1.4.3 |

[#575][#575]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#575]: https://github.com/spencerbeggs/vitest-agent/pull/575

## 5.3.0

### Features

- The coverage report gains an optional `globShortfalls` field listing each threshold glob whose aggregate coverage (summed covered over total across the files it matches, as Vitest evaluates it) is below its metric numbers, even when every matched file passes an object `perFile`. The agent view lists each shortfall under "Glob aggregates below threshold". The default agent console output (the dispatcher threshold cells) also lists glob aggregate shortfalls and treats them as a threshold outcome, so a run whose only problem is a glob shortfall no longer renders as all-passing. Shortfalls are not persisted to SQLite and are never reported on scoped runs. [#565][#565]

### Bug Fixes

- A file matched by a `coverageTargets` glob entry with an object `perFile` is now checked against the `perFile` numbers when deciding `belowTarget`, the same precedence the threshold check already used. Previously the glob's aggregate metric numbers were applied to every matched file and `perFile` was ignored. [#565][#565]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 4.0.2 | 4.0.3 |
| @vitest-agent/engine | dependency | updated | 0.6.0 | 0.6.1 |
| @vitest-agent/mcp | dependency | updated | 5.1.8 | 5.1.9 |
| @vitest-agent/reporter | dependency | updated | 4.1.0 | 4.1.1 |
| @vitest-agent/sdk | dependency | updated | 6.0.0 | 6.1.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#565]: https://github.com/spencerbeggs/vitest-agent/pull/565

## 5.2.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | updated | ^0.11.0 | ^0.12.0 |
| @vitest-agent/cli | dependency | updated | 4.0.1 | 4.0.2 |
| @vitest-agent/engine | dependency | updated | 0.5.0 | 0.6.0 |
| @vitest-agent/mcp | dependency | updated | 5.1.7 | 5.1.8 |
| @vitest-agent/reporter | dependency | updated | 4.0.1 | 4.1.0 |

[#563][#563]

### Maintenance

- `ReporterLive`'s error type is now the engine's `PlatformLiveError`, following the engine's move to `@effected/store`. Runtime behavior is unchanged. [#563][#563]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#563]: https://github.com/spencerbeggs/vitest-agent/pull/563

## 5.2.1

### Bug Fixes

- The reporter now decides colour from `@effected/env`'s terminal rule instead of `NO_COLOR` alone, so `FORCE_COLOR`, `NODE_DISABLE_COLORS`, `TERM=dumb` and a non-TTY stdout are honoured the same way the CLI honours them. [#557][#557]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 4.0.0 | 4.0.1 |
| @vitest-agent/engine | dependency | updated | 0.4.0 | 0.5.0 |
| @vitest-agent/mcp | dependency | updated | 5.1.6 | 5.1.7 |
| @vitest-agent/reporter | dependency | updated | 4.0.0 | 4.0.1 |
| @vitest-agent/sdk | dependency | updated | 5.2.0 | 6.0.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#557]: https://github.com/spencerbeggs/vitest-agent/pull/557

## 5.2.0

### Features

- Reporters are closed when Vitest closes, so a custom reporter's `close()` hook runs after the last run.
- `VITEST_AGENT_CONSOLE` values match case-insensitively, and invalid values get clearer diagnostics.

### Bug Fixes

- `CI=false` no longer enables the CI retry rule.
- Debug log lines are emitted only at the `debug`, `trace`, or `all` log level.
- `vitest-agent-mcp` no longer crashes with `Cannot find package 'redis'` in packed installs; `@effect/platform-node` is now imported through subpaths. [#539][#539]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.118 | ^4.0.0 |
| @effected/glob | dependency | updated | ^0.9.0 | ^0.10.0 |
| @effected/workspaces | dependency | updated | ^0.30.3 | ^0.31.0 |
| @vitest-agent/cli | dependency | updated | 3.2.7 | 4.0.0 |
| @vitest-agent/engine | dependency | updated | 0.3.2 | 0.4.0 |
| @vitest-agent/mcp | dependency | updated | 5.1.5 | 5.1.6 |
| @vitest-agent/reporter | dependency | updated | 3.1.3 | 4.0.0 |
| @vitest-agent/sdk | dependency | updated | 5.1.3 | 5.2.0 |
| effect | dependency | updated | 4.0.0-rc.118 | ^4.0.0 |
| @effected/cli | dependency | added | — | ^0.11.0 |
| @effected/env | dependency | added | — | ^0.1.0 |
| @effected/walker | dependency | added | — | ^0.15.0 |

[#539][#539]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#539]: https://github.com/spencerbeggs/vitest-agent/pull/539

## 5.1.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.30.2 | ^0.30.3 |
| @vitest-agent/cli | dependency | updated | 3.2.6 | 3.2.7 |
| @vitest-agent/engine | dependency | updated | 0.3.1 | 0.3.2 |
| @vitest-agent/mcp | dependency | updated | 5.1.4 | 5.1.5 |

[#537][#537]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#537]: https://github.com/spencerbeggs/vitest-agent/pull/537

## 5.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 3.2.5 | 3.2.6 |
| @vitest-agent/engine | dependency | updated | 0.3.0 | 0.3.1 |
| @vitest-agent/mcp | dependency | updated | 5.1.3 | 5.1.4 |

## 5.1.0

### Features

- `processFailure` accepts an optional second argument, `{ readSource }`, to supply the function that reads the top frame's source file. It defaults to reading from disk, and a throw is treated as an unreadable file. [#527][#527]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 3.2.4 | 3.2.5 |
| @vitest-agent/engine | dependency | updated | 0.2.11 | 0.3.0 |
| @vitest-agent/mcp | dependency | updated | 5.1.2 | 5.1.3 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#527]: https://github.com/spencerbeggs/vitest-agent/pull/527

## 5.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.30.1 | ^0.30.2 |
| @vitest-agent/cli | dependency | updated | 3.2.3 | 3.2.4 |
| @vitest-agent/engine | dependency | updated | 0.2.10 | 0.2.11 |
| @vitest-agent/mcp | dependency | updated | 5.1.1 | 5.1.2 |

[#521][#521]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#521]: https://github.com/spencerbeggs/vitest-agent/pull/521

## 5.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.30.0 | ^0.30.1 |
| @vitest-agent/cli | dependency | updated | 3.2.2 | 3.2.3 |
| @vitest-agent/engine | dependency | updated | 0.2.9 | 0.2.10 |
| @vitest-agent/mcp | dependency | updated | 5.1.0 | 5.1.1 |

[#519][#519]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#519]: https://github.com/spencerbeggs/vitest-agent/pull/519

## 5.0.2

### Bug Fixes

- Fixes runtime incompatibility with `effect` `4.0.0-rc.118` and the current `@effected` kit. Published `5.0.1` pins `effect`/`@effect/platform-node` to `4.0.0-rc.117` and older `@effected` package ranges; installed next to a consumer on `rc.118` this fails at import time. This release moves the dependency range to `4.0.0-rc.118` and the matching `@effected/*` ranges, and renames the `effect/unstable/sql/*` imports used for the reporter layer's return type to their `effect/sql/*` equivalents. No public API changes. [#514][#514]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.117 | 4.0.0-rc.118 |
| @effected/glob | dependency | updated | ^0.8.0 | ^0.9.0 |
| @effected/workspaces | dependency | updated | ^0.28.0 | ^0.30.0 |
| @vitest-agent/cli | dependency | updated | 3.2.1 | 3.2.2 |
| @vitest-agent/engine | dependency | updated | 0.2.8 | 0.2.9 |
| @vitest-agent/mcp | dependency | updated | 5.0.1 | 5.1.0 |
| @vitest-agent/reporter | dependency | updated | 3.1.2 | 3.1.3 |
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
| @effected/workspaces | dependency | updated | ^0.27.0 | ^0.28.0 |
| @vitest-agent/cli | dependency | updated | 3.2.0 | 3.2.1 |
| @vitest-agent/engine | dependency | updated | 0.2.7 | 0.2.8 |
| @vitest-agent/mcp | dependency | updated | 5.0.0 | 5.0.1 |

[#506][#506]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#506]: https://github.com/spencerbeggs/vitest-agent/pull/506

## 5.0.0

### Breaking Changes

- As the carrier that ships the `vitest-agent-mcp` bin, `@vitest-agent/plugin` carries the `@vitest-agent/mcp` wire break through to consumers: the `UnexpectedToolError` envelope is gone (undeclared tool failures now surface a scrubbed internal-error message), and the `tdd_goal`/`tdd_behavior`/`tdd_phase_transition_request` remediation field is renamed `humanHint` → `hint`. See the `@vitest-agent/mcp` changelog for the full list.

### Features

- Added a `CURRENT_PLUGIN_VERSION` module, and threaded the carrier's own identity through both the `vitest-agent` and `vitest-agent-mcp` bin shims so each front end can report it was launched via the carrier. [#502][#502]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.26.0 | ^0.27.0 |
| @vitest-agent/cli | dependency | updated | 3.1.6 | 3.2.0 |
| @vitest-agent/engine | dependency | updated | 0.2.6 | 0.2.7 |
| @vitest-agent/mcp | dependency | updated | 4.3.2 | 5.0.0 |

[#503][#503]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#502]: https://github.com/spencerbeggs/vitest-agent/pull/502

[#503]: https://github.com/spencerbeggs/vitest-agent/pull/503

## 4.1.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.25.0 | ^0.26.0 |
| @vitest-agent/cli | dependency | updated | 3.1.5 | 3.1.6 |
| @vitest-agent/engine | dependency | updated | 0.2.5 | 0.2.6 |
| @vitest-agent/mcp | dependency | updated | 4.3.1 | 4.3.2 |
| magic-string | dependency | updated | ^1.4.1 | ^1.4.2 |

[#497][#497]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#497]: https://github.com/spencerbeggs/vitest-agent/pull/497

## 4.1.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.116 | 4.0.0-rc.117 |
| @effected/glob | dependency | updated | ^0.7.0 | ^0.8.0 |
| @effected/workspaces | dependency | updated | ^0.24.1 | ^0.25.0 |
| @vitest-agent/cli | dependency | updated | 3.1.4 | 3.1.5 |
| @vitest-agent/engine | dependency | updated | 0.2.4 | 0.2.5 |
| @vitest-agent/mcp | dependency | updated | 4.3.0 | 4.3.1 |
| @vitest-agent/reporter | dependency | updated | 3.1.1 | 3.1.2 |
| @vitest-agent/sdk | dependency | updated | 5.1.1 | 5.1.2 |
| effect | dependency | updated | 4.0.0-rc.116 | 4.0.0-rc.117 |

[#491][#491]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#491]: https://github.com/spencerbeggs/vitest-agent/pull/491

## 4.1.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/mcp | dependency | updated | 4.2.2 | 4.3.0 |

## 4.1.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.24.0 | ^0.24.1 |
| @vitest-agent/cli | dependency | updated | 3.1.3 | 3.1.4 |
| @vitest-agent/engine | dependency | updated | 0.2.3 | 0.2.4 |
| @vitest-agent/mcp | dependency | updated | 4.2.1 | 4.2.2 |

[#482][#482]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#482]: https://github.com/spencerbeggs/vitest-agent/pull/482

## 4.1.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.23.0 | ^0.24.0 |
| @vitest-agent/cli | dependency | updated | 3.1.2 | 3.1.3 |
| @vitest-agent/engine | dependency | updated | 0.2.2 | 0.2.3 |
| @vitest-agent/mcp | dependency | updated | 4.2.0 | 4.2.1 |

[#480][#480]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#480]: https://github.com/spencerbeggs/vitest-agent/pull/480

## 4.1.2

### Bug Fixes

- `ReporterLive` declares its return type explicitly, so the published declaration names `MigrationError` through `effect/unstable/sql/Migrator` instead of `@effect/sql-sqlite-node/SqliteMigrator`, a package `@vitest-agent/plugin` does not depend on and a consumer's typecheck could not resolve. [#476][#476]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.115 | 4.0.0-rc.116 |
| @effected/glob | dependency | updated | ^0.6.1 | ^0.7.0 |
| @effected/workspaces | dependency | updated | ^0.22.1 | ^0.23.0 |
| @vitest-agent/cli | dependency | updated | 3.1.1 | 3.1.2 |
| @vitest-agent/engine | dependency | updated | 0.2.1 | 0.2.2 |
| @vitest-agent/mcp | dependency | updated | 4.1.1 | 4.2.0 |
| @vitest-agent/reporter | dependency | updated | 3.1.0 | 3.1.1 |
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
| @effected/glob | dependency | updated | ^0.6.0 | ^0.6.1 |
| @effected/workspaces | dependency | updated | ^0.22.0 | ^0.22.1 |
| @vitest-agent/cli | dependency | updated | 3.1.0 | 3.1.1 |
| @vitest-agent/engine | dependency | updated | 0.2.0 | 0.2.1 |
| @vitest-agent/mcp | dependency | updated | 4.1.0 | 4.1.1 |

[#470][#470]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#470]: https://github.com/spencerbeggs/vitest-agent/pull/470

## 4.1.0

### Bug Fixes

- fixes pnpm 12 closure issues

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 3.0.3 | 3.1.0 |
| @vitest-agent/engine | dependency | updated | 0.1.3 | 0.2.0 |
| @vitest-agent/mcp | dependency | updated | 4.0.3 | 4.1.0 |
| @vitest-agent/reporter | dependency | updated | 3.0.6 | 3.1.0 |
| @vitest-agent/sdk | dependency | updated | 5.0.1 | 5.1.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 4.0.4

### Bug Fixes

- Fixed `coverageTargets` glob matching to agree with Vitest's own picomatch-based threshold matcher — a `**` segment now matches zero directories (`src/**/*.ts` matches `src/index.ts`), and brace groups, character classes, and extglobs are honoured, so a glob-scoped coverage target no longer silently skips top-level files or, for a pattern like `src/**/*.{ts,tsx}`, every file under it
- Fixed the coverage analyzer to match glob patterns against paths relative to the Vitest config root, and a partial run's scoped file set to be built from each test module's absolute path — coverage providers key files by absolute path, so a relative glob key never matched in a real run and the scoped threshold check (issue #160) never flagged anything [#460][#460]

* Fixes `ConfigValidation` printing identical diagnostics once per project in a multi-project Vitest run (issue #400).

* `configureVitest` fires once per project against root-level `ConfigValidation` config that is identical across every project, so an N-project run previously printed N copies of every warning/info line

* Each distinct diagnostic line (code + message + remediation) is now written to stderr at most once per Vitest instance, tracked via a module-scoped `WeakMap` keyed on the Vitest instance, matching the existing per-instance guard pattern used for the aggregating reporter and cache-key generator

* A different Vitest run in the same process still reports its own diagnostics from a fresh state; errors still throw exactly as before [#458][#458]

- Fixes `isPartialRun` missing CLI run-scoping filters, which caused Vitest's native coverage thresholds to be enforced against the whole-workspace denominator on a scoped run (spurious exit 1).

- `isPartialRun` now treats any recognized CLI/programmatic scope filter as a partial run: --project, --tags-filter, --changed, --related, --shard, and -t/--testNamePattern

- The reporter now reads --project, --tags-filter, --changed, --related, and --shard from the stashed Vitest instance's config.cliOptions, so a plain `vitest run --project name` run is correctly detected as partial

- A per-run test-name filter (CLI -t or a watch-mode t change) is partial, while a testNamePattern set in vitest.config.ts is the project's own scope and stays a full run [#457][#457]

* Fixed the invalid `VITEST_AGENT_CONSOLE` warning printing once per project instead of once per Vitest run — `resolveConsoleMode` now writes through the same per-instance dedupe sink already used for `ConfigValidation` diagnostics, so an N-project run prints the line once [#460][#460]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/sql-sqlite-node | dependency | removed | 4.0.0-rc.115 | — |
| @vitest-agent/cli | dependency | updated | 3.0.2 | 3.0.3 |
| @vitest-agent/engine | dependency | updated | 0.1.2 | 0.1.3 |
| @vitest-agent/mcp | dependency | updated | 4.0.2 | 4.0.3 |
| @vitest-agent/reporter | dependency | updated | 3.0.5 | 3.0.6 |
| @vitest-agent/sdk | dependency | updated | 5.0.0 | 5.0.1 |
| @effected/glob | dependency | added | — | ^0.6.0 |

[#460][#460]

- Dropped the unused `@effect/sql-sqlite-node` runtime dependency. The SQLite stack lives in `@vitest-agent/engine` since the carrier split and nothing in the plugin imports it.

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#457]: https://github.com/spencerbeggs/vitest-agent/pull/457

[#458]: https://github.com/spencerbeggs/vitest-agent/pull/458

[#460]: https://github.com/spencerbeggs/vitest-agent/pull/460

## 4.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| magic-string | dependency | updated | ^1.3.1 | ^1.4.1 |

[#454][#454]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#454]: https://github.com/spencerbeggs/vitest-agent/pull/454

## 4.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 3.0.1 | 3.0.2 |
| @vitest-agent/engine | dependency | updated | 0.1.1 | 0.1.2 |
| @vitest-agent/mcp | dependency | updated | 4.0.1 | 4.0.2 |
| @vitest-agent/reporter | dependency | updated | 3.0.4 | 3.0.5 |
| @vitest-agent/sdk | dependency | updated | 4.0.0 | 5.0.0 |

## 4.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 3.0.0 | 3.0.1 |
| @vitest-agent/engine | dependency | updated | 0.1.0 | 0.1.1 |
| @vitest-agent/mcp | dependency | updated | 4.0.0 | 4.0.1 |

## 4.0.0

### Breaking Changes

#### `ReporterLive` takes a single options object

- The public `ReporterLive` layer factory now forwards one `PlatformOptions` object to the engine's `PlatformLive` instead of positional arguments. `env` is required (the reporter passes `process.env`), so the platform layer no longer reads the process environment on its own.

```ts
// before
ReporterLive(dbPath, logLevel, logFile);

// after
ReporterLive({ dbPath, env: process.env, logLevel, logFile });
```

- `dbPath` is the absolute path to the per-project `data.db` (or `":memory:"`); `logLevel` and `logFile` stay optional.

#### The plugin carries the new CLI and MCP majors

- `@vitest-agent/plugin` now exact-pins `@vitest-agent/cli` 3.x and `@vitest-agent/mcp` 4.x, both of which are major releases (the utility-only three-command CLI and the Effect-native action-keyed MCP server). Upgrading the plugin upgrades both bins at once; read those packages' release notes for the renamed commands and tools.

### Features

#### The plugin ships both bins

- `@vitest-agent/plugin` now declares the `vitest-agent` and `vitest-agent-mcp` bins itself, as thin shims over `@vitest-agent/cli/main` and `@vitest-agent/mcp/main`. Installing the plugin alone puts both commands in `node_modules/.bin` under npm, pnpm, yarn, and bun — no hoisting configuration, package-manager plugin, or extra devDependency is required.

```jsonc
// package.json — this is all a consumer needs
{ "devDependencies": { "@vitest-agent/plugin": "^4.0.0" } }
```

```sh
npx vitest-agent doctor
npx vitest-agent-mcp
```

- `@vitest-agent/cli` and `@vitest-agent/mcp` are regular exact-pinned dependencies of the plugin, and the plugin now depends on `@vitest-agent/engine` for its platform layer. [#420][#420]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.21.0 | ^0.21.1 |
| @vitest-agent/cli | dependency | updated | 2.2.19 | 3.0.0 |
| @vitest-agent/mcp | dependency | updated | 3.0.4 | 4.0.0 |
| @vitest-agent/reporter | dependency | updated | 3.0.3 | 3.0.4 |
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
| @vitest-agent/mcp | dependency | updated | 3.0.3 | 3.0.4 |
| magic-string | dependency | updated | ^1.2.3 | ^1.3.1 |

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
| @effected/workspaces | dependency | updated | ^0.20.3 | ^0.21.0 |
| @vitest-agent/cli | dependency | updated | 2.2.18 | 2.2.19 |
| @vitest-agent/mcp | dependency | updated | 3.0.2 | 3.0.3 |
| @vitest-agent/reporter | dependency | updated | 3.0.2 | 3.0.3 |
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
| @effected/workspaces | dependency | updated | ^0.20.1 | ^0.20.3 |
| @vitest-agent/cli | dependency | updated | 2.2.17 | 2.2.18 |
| @vitest-agent/mcp | dependency | updated | 3.0.1 | 3.0.2 |
| @vitest-agent/reporter | dependency | updated | 3.0.1 | 3.0.2 |
| @vitest-agent/sdk | dependency | updated | 3.1.0 | 3.1.1 |

[#409][#409]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#409]: https://github.com/spencerbeggs/vitest-agent/pull/409

## 3.0.1

### Bug Fixes

- `AgentPlugin`'s declined-package warning no longer fires for a package
  whose `__test__/` directory holds only Bats shell tests (`.bats`
  files, run by `bats`, not Vitest) — for example
  `@effected/claude-code-plugin`'s `plugins/claude-code/__test__/`. The
  `isTestShapedPackage` predicate now warns only when neither a
  discoverable Vitest test file nor a `.bats` file (searched recursively
  under the package) is found anywhere; a `__test__/` directory whose
  contents match neither convention — including an empty one — still
  warns exactly as before. [#402][#402]

* `AgentPlugin`'s `configureVitest` now fails fast with a single clean
  `vitest-agent: ...` stderr line when the host project's `vitest` peer
  resolves to a pre-5 release, instead of letting the raw
  `TypeError: ctx.defineCacheKeyGenerator is not a function` surface
  with a stack trace and an issue-report URL. The diagnostic reports the
  detected Vitest version when it can be read off the Vitest instance,
  and points the user at `@vitest-agent/plugin` 2.x for Vitest 4. Every
  other `configureVitest` error keeps its existing stack-plus-issue-URL
  treatment. [#402][#402]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.2.16 | 2.2.17 |
| @vitest-agent/mcp | dependency | updated | 3.0.0 | 3.0.1 |
| @vitest-agent/reporter | dependency | updated | 3.0.0 | 3.0.1 |
| @vitest-agent/sdk | dependency | updated | 3.0.0 | 3.1.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#402]: https://github.com/spencerbeggs/vitest-agent/pull/402

## 3.0.0

### Breaking Changes

#### Requires Vitest 5

- The `vitest`, `@vitest/coverage-v8`, and `@vitest/coverage-istanbul` peer
  ranges move to `^5.0.0`. Vitest 4 is no longer supported. Vitest 5 also
  declares `vite` as a required peer dependency rather than a regular one,
  so a project that never installed `vite` explicitly now must. Vitest 5
  accepts vite 6.4 or newer — 6, 7, or 8 all work.

```bash
npm install -D vitest@^5 vite @vitest/coverage-v8@^5
```

#### `TagOptions` no longer accepts `sequential`

- `TagOptions` is `Omit<TestTagDefinition, "name">`, and Vitest 5 removed
  the `sequential` test option, so `Tag.make("slow", { sequential: true })`
  is now a type error. `timeout` and `retry` are unaffected, and the
  built-in tag definitions never used `sequential`.

#### `COVERAGE_AUTOUPDATE` functions take two arguments

- Vitest 5 calls `coverage.thresholds.autoUpdate` with
  `(newThreshold, previousThreshold)`. All three tolerance functions now
  declare both parameters. `standard` and `strict` behave exactly as
  before. `lenient` now uses the second argument as a floor: it still
  floors the new value and subtracts a two-point buffer, but never returns
  a value below the previous threshold, so a temporary coverage dip cannot
  ratchet the configured floor downward.

#### Test history resets for parameterised titles

- Vitest 5 renders interpolated `test.each` / `test.for` titles through
  `pretty-format` instead of `loupe` and drops the quotes around
  interpolated strings, and it truncates each interpolated value at 40
  characters. Test history, failure classification, and trends are keyed on
  a test's full name, so every parameterised test whose title interpolates
  a value gets a new history key on the first Vitest 5 run. There is no
  deterministic mapping between the old and new titles and therefore no
  migration: affected tests start a fresh history window, and one that
  fails on that first run classifies as `new-failure` rather than
  `persistent` or `flaky`. Tests with static titles are unaffected.

#### Glob-scoped `perFile` no longer inherits the top-level setting

- Vitest 5 widened `coverage.thresholds.perFile` to accept a per-metric
  object, and stopped letting a glob-pattern threshold entry inherit the
  top-level `perFile` flag. The plugin now resolves an object-valued
  `perFile` instead of normalizing it to `false`, and applies a `perFile`
  declared inside a glob-pattern entry only to that pattern rather than to
  every glob. If you relied on a top-level `perFile: true` reaching your
  per-glob thresholds, add `perFile` explicitly to each glob entry that
  needs it.

#### `coverage.include` and `coverage.exclude` are root-relative

- Vitest 5 matches both lists against each file's path relative to the
  project root that owns it, not the workspace root, so a workspace-anchored
  entry such as `packages/cli/src/bin.ts` never matches from inside that
  package. Re-anchor those patterns as `**/cli/src/bin.ts` and set
  `coverage.excludeAfterRemap: true` so a file reached only through another
  file's source map is still excluded. The Vitest 5 upgrade guide walks
  through it.

### Features

#### Tag-set changes invalidate the cached tag prelude

- The plugin now registers a `fsModuleCache` cache-key generator via Vitest
  5's `defineCacheKeyGenerator`. Changing the set of classification tags
  declared in config now busts the cached tag prelude automatically instead
  of requiring a manual cache clear.

#### `github-actions` job summary no longer duplicates

- Vitest 5's `github-actions` reporter writes a markdown job summary by
  default, and Vitest seeds the reporter into its own defaults whenever
  `GITHUB_ACTIONS=true`. Under the `ci-github` environment the plugin now
  normalizes whatever entry it finds to
  `["github-actions", { jobSummary: { enabled: false } }]` — preserving the
  entry's other options and its position in the array, and appending one
  when none exists — so the inline `::error::` annotations stay while the
  summary is left to the plugin. An entry that sets
  `jobSummary: { enabled: true }` reads as a deliberate opt-in: the plugin
  leaves it alone and raises the new `GITHUB_JOB_SUMMARY_COLLISION`
  configuration warning instead.

#### Test annotations and test artifacts

- The plugin now ingests test annotations and test artifacts at run end, reading `testCase.annotations()` and `testCase.artifacts()` during the persistence walk so merge-report runs are covered as well as single-shard ones. Artifacts whose type carries the reserved `internal:` prefix are skipped. Attachments referenced by path are never copied — only their path, content type and byte size are recorded, alongside an inline body when it is small enough to persist. Every attachment and artifact field is read defensively, so a user-authored object exposing a getter that throws degrades to the descriptor that could be read instead of aborting the run's persistence.

- The streaming `TestAnnotated` and `TestArtifactRecorded` run events now also carry the annotation type, source location, and attachment descriptors. Event attachments are descriptors only — content type, path and byte size — so a large inline body never rides the live event stream.

- An attachment whose declared `bodyEncoding` is anything other than `base64` is recorded as `utf-8`.

- `TestArtifactRecorded` is no longer emitted at all for an artifact whose type is empty or carries the reserved `internal:` prefix. This is a change to the event stream itself, separate from the persistence skip above: a subscriber that counted those events will see fewer of them.

* A bad `report.scope` is now reported as a single `vitest-agent: …` stderr line — no stack trace and no "please report an issue" banner — instead of being surfaced as an internal plugin bug. The new `ConfigurationError` export marks these user configuration mistakes. [#380][#380]

#### Report files

- New `report` option on `AgentPlugin`, on by default for the `agent` and `ci` executors and off for `human`. Pass `report: false` to disable report files outright, or `{ scope }` to rename the directory they land in — otherwise files are written under `.vitest/vitest-agent/`. The plugin creates the underlying Vitest 5 `Report` handle lazily on first write and never calls `clean()` on it, so a prior shard's output survives. Requires a Vitest version whose reporter context exposes `createReport`; older versions fail loudly with an upgrade message instead of silently dropping report files.

- Report filenames and the configured scope name are validated up front — no path separators, and no empty, `.` or `..` scope names that could nest or escape `.vitest/`. An invalid scope throws during plugin configuration and names the offending value.

- Because report files are on by default for `ci` and `agent`, an upgraded project will start finding a `.vitest/vitest-agent/` directory in its checkout — including on CI runners. Add `**/.vitest` to `.gitignore` before upgrading, or set `report: false`, or a dirty-tree check will start failing on the new directory.

### Bug Fixes

- `stripConsoleReporters` now removes Vitest's `minimal` reporter, which
  is the default whenever `std-env`'s `isAgent` is true under Vitest 5.
  Without this the runner's own console output double-printed in the
  `agent`, `stream`, and `ci-annotations` console modes. [#380][#380]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest/runner | devDependency | removed | ^4.1.10 | — |
| @vitest-agent/cli | dependency | updated | 2.2.15 | 2.2.16 |
| @vitest-agent/mcp | dependency | updated | 2.4.15 | 3.0.0 |
| @vitest-agent/reporter | dependency | updated | 2.2.4 | 3.0.0 |
| @vitest-agent/sdk | dependency | updated | 2.5.1 | 3.0.0 |
| @vitest/coverage-istanbul | peerDependency | updated | ^4.1.0 | ^5.0.0 |
| @vitest/coverage-v8 | peerDependency | updated | ^4.1.0 | ^5.0.0 |
| vitest | peerDependency | updated | ^4.1.0 | ^5.0.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#380]: https://github.com/spencerbeggs/vitest-agent/pull/380

## 2.5.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.109 | 4.0.0-rc.112 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.109 | 4.0.0-rc.112 |
| @effected/workspaces | dependency | updated | ^0.19.0 | ^0.20.0 |
| @vitest-agent/cli | dependency | updated | 2.2.14 | 2.2.15 |
| @vitest-agent/mcp | dependency | updated | 2.4.14 | 2.4.15 |
| @vitest-agent/reporter | dependency | updated | 2.2.3 | 2.2.4 |
| @vitest-agent/sdk | dependency | updated | 2.5.0 | 2.5.1 |
| effect | dependency | updated | 4.0.0-rc.109 | 4.0.0-rc.112 |

[#377][#377]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#377]: https://github.com/spencerbeggs/vitest-agent/pull/377

## 2.5.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/mcp | dependency | updated | 2.4.13 | 2.4.14 |

## 2.5.5

### Bug Fixes

- The Claude Code plugin's `tdd-artifact.sh` PostToolUse hook now distinguishes a bats invocation from a vitest/jest one and passes `--suite bats` to `agent record tdd-artifact` on a bats match, so a bats-only behavior can now pass `red→green` and `green→refactor` through the phase-transition gate (#363). [#366][#366]

* The live `RunFinished` event now populates `unhandledErrors`, so a process-level unhandled error captured during a run is no longer dropped before it reaches the reporter (#240). [#356][#356]

- The Claude Code plugin's `test-location.sh` PreToolUse hook gained a `VITEST_AGENT_TEST_LOCATION_HOOK=off` opt-out, checked before anything else, so a project hitting a false-positive deny (a custom `DiscoverStrategy` the CLI's lexical detector doesn't understand) can disable the check entirely without editing `hooks.json` (#230).
- The hook's deny and additional-context messages now say "Under the default discovery layout" and name the opt-out, instead of stating the discoverable-test-layout rule as an unconditional fact (#230). [#359][#359]

* For the `agent` executor with coverage enabled, `configureVitest` now rewrites `coverage.reportsDirectory` to a per-process temp directory (removed on close), so two concurrent plain-CLI `vitest run` invocations in one checkout no longer clobber each other's `coverage/.tmp` files. `VITEST_AGENT_COVERAGE_DIR_ISOLATION=off` opts out and `VITEST_AGENT_COVERAGE_DIR=<path>` pins an explicit directory instead; human and CI executors are untouched (#194). [#366][#366]

- The Claude Code plugin's `tdd-artifact.sh` PostToolUse hook now forwards `VITEST_AGENT_TDD_TASK_ID` (when set in the subagent's environment) to `agent record tdd-artifact` as `--tdd-task-id`, so a TDD subagent whose hooks attribute to a detached session no longer gets every phase transition denied for missing evidence (#144). [#359][#359]

* The reporter now persists the resolved `coverage.thresholds` and `coverageTargets` on every run that configures them, so `test_coverage` can render the enforced threshold and the aspirational target as distinct facets instead of reporting the target as if it were the enforced threshold (#237).
* A scoped or partial run (`files` / `project` / `tags` filter, or fewer test files started than exist in the project) is now detected and routed through a separate coverage-processing path that suppresses `ThresholdViolation` events and neutralizes Vitest's native `coverage.thresholds` check for that run, instead of letting Vitest fail thresholds against the whole-project denominator on a subset of files. `test_runs.scoped` is persisted for every run (#160). [#358][#358]

- The Claude Code plugin's `tdd-artifact.sh` PostToolUse hook now recognizes `bats` invocations and records run-level `test_failed_run` / `test_passed_run` artifacts from the exit code, so a bats-driven test run is no longer invisible to TDD phase-transition evidence (#360). [#364][#364]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.18.3 | ^0.19.0 |
| @vitest-agent/cli | dependency | updated | 2.2.13 | 2.2.14 |
| @vitest-agent/mcp | dependency | updated | 2.4.12 | 2.4.13 |
| @vitest-agent/reporter | dependency | updated | 2.2.2 | 2.2.3 |
| @vitest-agent/sdk | dependency | updated | 2.4.13 | 2.5.0 |

[#367][#367]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#356]: https://github.com/spencerbeggs/vitest-agent/pull/356

[#358]: https://github.com/spencerbeggs/vitest-agent/pull/358

[#359]: https://github.com/spencerbeggs/vitest-agent/pull/359

[#364]: https://github.com/spencerbeggs/vitest-agent/pull/364

[#366]: https://github.com/spencerbeggs/vitest-agent/pull/366

[#367]: https://github.com/spencerbeggs/vitest-agent/pull/367

## 2.5.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/mcp | dependency | updated | 2.4.11 | 2.4.12 |

## 2.5.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.2.12 | 2.2.13 |
| @vitest-agent/mcp | dependency | updated | 2.4.10 | 2.4.11 |
| @vitest-agent/reporter | dependency | updated | 2.2.1 | 2.2.2 |
| @vitest-agent/sdk | dependency | updated | 2.4.12 | 2.4.13 |

## 2.5.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/mcp | dependency | updated | 2.4.9 | 2.4.10 |

## 2.5.1

### Bug Fixes

- `discoverProjects` now accepts `maxDepth` and forwards it to workspace package
  enumeration so deeply nested workspace packages can be discovered when callers
  opt in. `AgentPlugin.discover({ maxDepth })` now forwards the same override
  through its options-object form.

- Default behavior is unchanged when `maxDepth` is omitted (the
  `@effected/workspaces` default depth still applies).

- Existing output shape and caller compatibility remain unchanged. [#326][#326]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.2.11 | 2.2.12 |
| @vitest-agent/mcp | dependency | updated | 2.4.8 | 2.4.9 |
| @vitest-agent/reporter | dependency | updated | 2.2.0 | 2.2.1 |
| @vitest-agent/sdk | dependency | updated | 2.4.11 | 2.4.12 |
| magic-string | dependency | updated | ^1.2.2 | ^1.2.3 |

[#328][#328]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#326]: https://github.com/spencerbeggs/vitest-agent/pull/326

[#328]: https://github.com/spencerbeggs/vitest-agent/pull/328

## 2.5.0

### Features

#### Guaranteed GitHub Actions reporter

- Under GitHub Actions, `AgentPlugin` now explicitly ensures Vitest's built-in `github-actions` reporter is present in the reporter chain. Vitest only auto-appends that reporter when `reporters` resolves empty, so it silently dropped out as soon as any reporter was configured — including the plugin's own. Failure annotations now reach the run summary reliably instead of depending on config shape.

#### Collapsed run summary in the Actions log

- `DefaultVitestAgentReporter` now emits a compact `::group::vitest-agent` block at the end of a run when GitHub Actions is detected. It reports per-project pass/fail/skip counts, how many files sit below their coverage target, any non-stable test classifications (`flaky`, `new-failure`, `persistent`, `recovered`), and the database path results were persisted to.

- The block is collapsed by default, and Vitest's own reporters are left alone: the `ci` console slot still defaults to `passthrough`, so the `default` reporter continues to own the job-log body. The two are complements — `github-actions` emits annotations only, and carries no counts or summary of its own. [#309][#309]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.18.2 | ^0.18.3 |
| @vitest-agent/cli | dependency | updated | 2.2.10 | 2.2.11 |
| @vitest-agent/mcp | dependency | updated | 2.4.7 | 2.4.8 |
| @vitest-agent/reporter | dependency | updated | 2.1.11 | 2.2.0 |
| @vitest-agent/sdk | dependency | updated | 2.4.10 | 2.4.11 |

[#312][#312]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#309]: https://github.com/spencerbeggs/vitest-agent/pull/309

[#312]: https://github.com/spencerbeggs/vitest-agent/pull/312

## 2.4.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/mcp | dependency | updated | 2.4.6 | 2.4.7 |

## 2.4.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.18.1 | ^0.18.2 |
| @vitest-agent/cli | dependency | updated | 2.2.9 | 2.2.10 |
| @vitest-agent/mcp | dependency | updated | 2.4.5 | 2.4.6 |
| @vitest-agent/reporter | dependency | updated | 2.1.10 | 2.1.11 |
| @vitest-agent/sdk | dependency | updated | 2.4.9 | 2.4.10 |

[#294][#294]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#294]: https://github.com/spencerbeggs/vitest-agent/pull/294

## 2.4.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.18.0 | ^0.18.1 |
| @vitest-agent/cli | dependency | updated | 2.2.8 | 2.2.9 |
| @vitest-agent/mcp | dependency | updated | 2.4.4 | 2.4.5 |
| @vitest-agent/reporter | dependency | updated | 2.1.9 | 2.1.10 |
| @vitest-agent/sdk | dependency | updated | 2.4.8 | 2.4.9 |

[#289][#289]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#289]: https://github.com/spencerbeggs/vitest-agent/pull/289

## 2.4.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.2.7 | 2.2.8 |
| @vitest-agent/mcp | dependency | updated | 2.4.3 | 2.4.4 |
| @vitest-agent/reporter | dependency | updated | 2.1.8 | 2.1.9 |
| @vitest-agent/sdk | dependency | updated | 2.4.7 | 2.4.8 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.17.2 | ^0.18.0 | [#284][#284] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#284]: https://github.com/spencerbeggs/vitest-agent/pull/284

## 2.4.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.2.6 | 2.2.7 |
| @vitest-agent/mcp | dependency | updated | 2.4.2 | 2.4.3 |
| @vitest-agent/reporter | dependency | updated | 2.1.7 | 2.1.8 |
| @vitest-agent/sdk | dependency | updated | 2.4.6 | 2.4.7 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.17.1 | ^0.17.2 | [#282][#282] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#282]: https://github.com/spencerbeggs/vitest-agent/pull/282

## 2.4.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.2.5 | 2.2.6 |
| @vitest-agent/mcp | dependency | updated | 2.4.1 | 2.4.2 |
| @vitest-agent/reporter | dependency | updated | 2.1.6 | 2.1.7 |
| @vitest-agent/sdk | dependency | updated | 2.4.5 | 2.4.6 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.17.0 | ^0.17.1 | [#280][#280] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#280]: https://github.com/spencerbeggs/vitest-agent/pull/280

## 2.4.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/mcp | dependency | updated | 2.4.0 | 2.4.1 |
| @vitest-agent/reporter | dependency | updated | 2.1.5 | 2.1.6 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | vitest | peerDependency | updated | 4.1.11 | ^4.1.0 | [#278][#278] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#278]: https://github.com/spencerbeggs/vitest-agent/pull/278

## 2.4.3

### Bug Fixes

- Discovery's helper-directory exclusion (`__test__/utils/`, etc.) no longer matches at any depth under `__test__/`. It now anchors directly beneath the test root, matching how the include glob is anchored, so a nested suite such as `__test__/unit/utils/parse.test.ts` is no longer silently dropped from discovery — only a helper directory named directly under `__test__/` (e.g. `__test__/utils/`) is excluded. [#276][#276]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.2.4 | 2.2.5 |
| @vitest-agent/mcp | dependency | updated | 2.3.4 | 2.4.0 |
| @vitest-agent/reporter | dependency | updated | 2.1.4 | 2.1.5 |
| @vitest-agent/sdk | dependency | updated | 2.4.4 | 2.4.5 |

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#276]: https://github.com/spencerbeggs/vitest-agent/pull/276

## 2.4.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.2.3 | 2.2.4 |
| @vitest-agent/mcp | dependency | updated | 2.3.3 | 2.3.4 |
| @vitest-agent/reporter | dependency | updated | 2.1.3 | 2.1.4 |
| @vitest-agent/sdk | dependency | updated | 2.4.3 | 2.4.4 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.16.0 | ^0.17.0 | [#272][#272] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#272]: https://github.com/spencerbeggs/vitest-agent/pull/272

## 2.4.1

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | magic-string | dependency | updated | ^1.2.1 | ^1.2.2 | [#269][#269] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#269]: https://github.com/spencerbeggs/vitest-agent/pull/269

## 2.4.0

### Features

- ### Injectable filesystem port for discovery
  The four discovery walkers (`findTestFiles`, `isTestShapedPackage`, `discoverProjects`, and `DiscoverStrategy.buildProject`) now read through a small filesystem port instead of calling `node:fs` directly. Every call site still defaults to the real filesystem, so production behavior is unchanged — this only opens the door to testing discovery against a virtual volume instead of a real temporary directory.
  ```ts
  import type { WalkerFileSystem } from "@vitest-agent/plugin";
  import { findTestFiles } from "@vitest-agent/plugin";

  const fs: WalkerFileSystem = {
    readDirectory: async (dir) => [],
    statEntry: async (path) => null,
  };

  await findTestFiles("/repo/packages/foo", ["**/*.test.ts"], fs);
  ```
  New exports from the package index: the `WalkerFileSystem`, `WalkerEntry`, and `WalkerEntryStat` types, plus the `nodeWalkerFs` binding (the default used everywhere).

  Three existing shapes gained optional opt-in points, each defaulting to previous behavior:
  - `findTestFiles(dir, patterns, fs?)` — new trailing `fs` parameter
  - `DiscoverProjectsOptions` — new `fs?` and `syncOps?` fields
  - `DiscoverInput` (passed to `DiscoverStrategy.buildProject`) — new `fs?` field

  Anyone implementing a custom `DiscoverStrategy`, or testing project discovery, can now hand in a virtual filesystem instead of building and tearing down a real temp directory. [#267][#267]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.2.2 | 2.2.3 |
| @vitest-agent/mcp | dependency | updated | 2.3.2 | 2.3.3 |
| @vitest-agent/reporter | dependency | updated | 2.1.2 | 2.1.3 |
| @vitest-agent/sdk | dependency | updated | 2.4.2 | 2.4.3 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.15.1 | ^0.16.0 | [#267][#267] Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#267]: https://github.com/spencerbeggs/vitest-agent/pull/267

## 2.3.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.2.1 | 2.2.2 |
| @vitest-agent/mcp | dependency | updated | 2.3.1 | 2.3.2 |
| @vitest-agent/reporter | dependency | updated | 2.1.1 | 2.1.2 |
| @vitest-agent/sdk | dependency | updated | 2.4.1 | 2.4.2 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.14.2 | ^0.15.1 |  |
  | magic-string | dependency | updated | ^1.2.0 | ^1.2.1 | [#264][#264] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#264]: https://github.com/spencerbeggs/vitest-agent/pull/264

## 2.3.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.2.0 | 2.2.1 |
| @vitest-agent/mcp | dependency | updated | 2.3.0 | 2.3.1 |
| @vitest-agent/reporter | dependency | updated | 2.1.0 | 2.1.1 |
| @vitest-agent/sdk | dependency | updated | 2.4.0 | 2.4.1 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.14.0 | ^0.14.2 |  |
  | @vitest/coverage-istanbul | peerDependency | updated | 4.1.10 | 4.1.11 |  |
  | @vitest/coverage-v8 | peerDependency | updated | 4.1.10 | 4.1.11 | [#260][#260] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#260]: https://github.com/spencerbeggs/vitest-agent/pull/260

## 2.3.0

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.1.3 | 2.2.0 |
| @vitest-agent/mcp | dependency | updated | 2.2.1 | 2.3.0 |
| @vitest-agent/reporter | dependency | updated | 2.0.21 | 2.1.0 |
| @vitest-agent/sdk | dependency | updated | 2.3.1 | 2.4.0 |

### Maintenance

- Bumps all packages to use `effect@rc.109`

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 2.2.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.1.2 | 2.1.3 |
| @vitest-agent/mcp | dependency | updated | 2.2.0 | 2.2.1 |
| @vitest-agent/reporter | dependency | updated | 2.0.20 | 2.0.21 |
| @vitest-agent/sdk | dependency | updated | 2.3.0 | 2.3.1 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.12.0 | ^0.13.0 | [#253][#253] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#253]: https://github.com/spencerbeggs/vitest-agent/pull/253

## 2.2.2

### Bug Fixes

- An invalid `VITEST_AGENT_CONSOLE` override now lists the console modes actually accepted for the detected executor (`human` / `agent` / `ci`) in its stderr warning, instead of a generic message.
- Discovery warns once per package (stderr) when a package that looks test-shaped — a `__test__/` directory, or `src/` files matching the test-file naming convention — is declined by the discover strategy, and points at the `check-test-path` probe. Previously this was a silent skip (#229).

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.1.1 | 2.1.2 |
| @vitest-agent/mcp | dependency | updated | 2.1.4 | 2.2.0 |
| @vitest-agent/reporter | dependency | updated | 2.0.19 | 2.0.20 |
| @vitest-agent/sdk | dependency | updated | 2.2.1 | 2.3.0 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | magic-string | dependency | updated | ^1.1.0 | ^1.2.0 | [#238][#238] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

* | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.11.2 | ^0.12.0 | [#249][#249] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

### Other

- `AgentPlugin.runScript` now takes a file-based advisory lock (under `$XDG_DATA_HOME/vitest-agent/runscript-locks/`, with stale-lock takeover and a recently-built short-circuit) so concurrent `vitest` invocations in the same checkout run a `globalSetup` build exactly once instead of racing (#191). Lock timings are tunable via `VITEST_AGENT_RUNSCRIPT_LOCK_*` env vars. [#243][#243]

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#238]: https://github.com/spencerbeggs/vitest-agent/pull/238

[#243]: https://github.com/spencerbeggs/vitest-agent/pull/243

[#249]: https://github.com/spencerbeggs/vitest-agent/pull/249

## 2.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.1.0 | 2.1.1 |
| @vitest-agent/mcp | dependency | updated | 2.1.3 | 2.1.4 |
| @vitest-agent/reporter | dependency | updated | 2.0.18 | 2.0.19 |
| @vitest-agent/sdk | dependency | updated | 2.2.0 | 2.2.1 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.11.1 | ^0.11.2 | [#234][#234] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#234]: https://github.com/spencerbeggs/vitest-agent/pull/234

## 2.2.0

### Bug Fixes

- ### Behavior change
  `@vitest-agent/plugin@2.1.0` widened test discovery to collect `__test__/` directories nested anywhere in a package tree, not only at the project root next to `src/`. That include glob (`**/__test__/**`) is unanchored, and Vitest matches it literally with no concept of a nested `package.json` boundary. For a workspace at the repository root — which `@effected/workspaces` reports as a workspace of its own — the pattern globbed the entire repository and collected unrelated test suites against the wrong toolchain.

  Discovery now collects tests only from `<package>/src/**` and `<package>/__test__/**`, anchored at the package root. A `__test__/` directory nested anywhere else — `lib/scripts/__test__/`, for example — is no longer discovered. If you moved tests into a nested `__test__/` directory on the strength of the 2.1.0 change, Vitest will silently stop collecting them; move them back under the package's own `src/` or `__test__/` directory. If you use the Claude Code plugin, a new PreToolUse hook now flags an attempt to write a new test file to an invalid location before the mistake happens again. Everyone else can check a suspect path on demand with `npx vitest-agent agent check-test-path <path>`, which prints the same verdict the hook acts on.

  The unanchored `**/dist/**` exclude the widened glob required is gone, replaced by bounded exclusions: `node_modules/`, `.git/` and `dist/` are each excluded under both `src/**` and `__test__/**`. An anchored include already cannot reach a package's own top-level `dist/`; the bounded form additionally covers build output nested deeper, so the emitted config prunes exactly what the walk behind it prunes. Both read the shared `NON_DISCOVERABLE_DIRS` constant in `@vitest-agent/sdk`.
  - Discovery's process-level cache signature (used to detect test files added, removed, moved, or renamed between calls) now fingerprints only each package's `src/` and `__test__/` directories, instead of walking every nested `__test__/` directory and tracking `package.json` boundary markers. [#228][#228]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.17 | 2.1.0 |
| @vitest-agent/mcp | dependency | updated | 2.1.2 | 2.1.3 |
| @vitest-agent/reporter | dependency | updated | 2.0.17 | 2.0.18 |
| @vitest-agent/sdk | dependency | updated | 2.1.0 | 2.2.0 |

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#228]: https://github.com/spencerbeggs/vitest-agent/pull/228

## 2.1.0

### Features

- ### Render survives a persistence failure
  When database persistence (or its startup migration) fails, `AgentReporter` now still renders test results to the console instead of aborting the run with no output at all. A follow-up stderr line makes clear the results shown were **not** recorded to history — `vitest-agent: persistence failed — results above were rendered but NOT recorded: <reason>` — so it's never ambiguous whether a shown result also landed in the database.
  ### Nested `__test__/` directory discovery
  Test discovery now recognizes `__test__/` directories anywhere in a package tree, not only at the project root next to `src/` — for example `lib/scripts/__test__/`. A package-boundary walker keeps the broader scan from re-entering a nested package's own tests or a fixture's `node_modules`.

### Bug Fixes

- Per-project test run reason: one failing project's tests no longer mark every other project's row as "failed" in a multi-project run — each project's persisted run reason is now derived from that project's own results
- `stringifyFailureValue` no longer throws when a value's own `String()` conversion throws [#223][#223]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.16 | 2.0.17 |
| @vitest-agent/mcp | dependency | updated | 2.1.1 | 2.1.2 |
| @vitest-agent/reporter | dependency | updated | 2.0.16 | 2.0.17 |
| @vitest-agent/sdk | dependency | updated | 2.0.16 | 2.1.0 |

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#223]: https://github.com/spencerbeggs/vitest-agent/pull/223

## 2.0.16

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.15 | 2.0.16 |
| @vitest-agent/mcp | dependency | updated | 2.1.0 | 2.1.1 |
| @vitest-agent/reporter | dependency | updated | 2.0.15 | 2.0.16 |
| @vitest-agent/sdk | dependency | updated | 2.0.15 | 2.0.16 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.11.0 | ^0.11.1 | [#221][#221] Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

[#221]: https://github.com/spencerbeggs/vitest-agent/pull/221

## 2.0.15

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.14 | 2.0.15 |
| @vitest-agent/mcp | dependency | updated | 2.0.14 | 2.1.0 |
| @vitest-agent/reporter | dependency | updated | 2.0.14 | 2.0.15 |
| @vitest-agent/sdk | dependency | updated | 2.0.14 | 2.0.15 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effect/platform-node | dependency | updated | 4.0.0-beta.101 | 4.0.0-beta.107 |  |
  | @effect/sql-sqlite-node | dependency | updated | 4.0.0-beta.101 | 4.0.0-beta.107 |  |
  | @effected/workspaces | dependency | updated | ^0.10.2 | ^0.11.0 |  |
  | effect | dependency | updated | 4.0.0-beta.101 | 4.0.0-beta.107 | [#219][#219] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#219]: https://github.com/spencerbeggs/vitest-agent/pull/219

## 2.0.14

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.13 | 2.0.14 |
| @vitest-agent/mcp | dependency | updated | 2.0.13 | 2.0.14 |
| @vitest-agent/reporter | dependency | updated | 2.0.13 | 2.0.14 |
| @vitest-agent/sdk | dependency | updated | 2.0.13 | 2.0.14 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.9.4 | ^0.10.2 | [#215][#215] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#215]: https://github.com/spencerbeggs/vitest-agent/pull/215

## 2.0.13

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.12 | 2.0.13 |
| @vitest-agent/mcp | dependency | updated | 2.0.12 | 2.0.13 |
| @vitest-agent/reporter | dependency | updated | 2.0.12 | 2.0.13 |
| @vitest-agent/sdk | dependency | updated | 2.0.12 | 2.0.13 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.9.3 | ^0.9.4 | [#210][#210] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#210]: https://github.com/spencerbeggs/vitest-agent/pull/210

## 2.0.12

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.11 | 2.0.12 |
| @vitest-agent/mcp | dependency | updated | 2.0.11 | 2.0.12 |
| @vitest-agent/reporter | dependency | updated | 2.0.11 | 2.0.12 |
| @vitest-agent/sdk | dependency | updated | 2.0.11 | 2.0.12 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.9.1 | ^0.9.3 |  |
  | vitest | peerDependency | updated | 4.1.10 | ^4.1.0 | [#208][#208] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#208]: https://github.com/spencerbeggs/vitest-agent/pull/208

## 2.0.11

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.10 | 2.0.11 |
| @vitest-agent/mcp | dependency | updated | 2.0.10 | 2.0.11 |
| @vitest-agent/reporter | dependency | updated | 2.0.10 | 2.0.11 |
| @vitest-agent/sdk | dependency | updated | 2.0.10 | 2.0.11 |

## 2.0.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.9 | 2.0.10 |
| @vitest-agent/mcp | dependency | updated | 2.0.9 | 2.0.10 |
| @vitest-agent/reporter | dependency | updated | 2.0.9 | 2.0.10 |
| @vitest-agent/sdk | dependency | updated | 2.0.9 | 2.0.10 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.8.0 | ^0.9.1 | [#198][#198] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#198]: https://github.com/spencerbeggs/vitest-agent/pull/198

## 2.0.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.8 | 2.0.9 |
| @vitest-agent/mcp | dependency | updated | 2.0.8 | 2.0.9 |
| @vitest-agent/reporter | dependency | updated | 2.0.8 | 2.0.9 |
| @vitest-agent/sdk | dependency | updated | 2.0.8 | 2.0.9 |

## 2.0.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.7 | 2.0.8 |
| @vitest-agent/mcp | dependency | updated | 2.0.7 | 2.0.8 |
| @vitest-agent/reporter | dependency | updated | 2.0.7 | 2.0.8 |
| @vitest-agent/sdk | dependency | updated | 2.0.7 | 2.0.8 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.6.2 | ^0.8.0 | [#188][#188] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#188]: https://github.com/spencerbeggs/vitest-agent/pull/188

## 2.0.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.6 | 2.0.7 |
| @vitest-agent/mcp | dependency | updated | 2.0.6 | 2.0.7 |
| @vitest-agent/reporter | dependency | updated | 2.0.6 | 2.0.7 |
| @vitest-agent/sdk | dependency | updated | 2.0.6 | 2.0.7 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effect/platform-node | dependency | updated | 4.0.0-beta.99 | 4.0.0-beta.101 |  |
  | @effect/sql-sqlite-node | dependency | updated | 4.0.0-beta.99 | 4.0.0-beta.101 |  |
  | @effected/workspaces | dependency | updated | ^0.6.1 | ^0.6.2 |  |
  | effect | dependency | updated | 4.0.0-beta.99 | 4.0.0-beta.101 |  |
  | magic-string | dependency | updated | ^1.0.0 | ^1.1.0 | [#185][#185] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#185]: https://github.com/spencerbeggs/vitest-agent/pull/185

## 2.0.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.5 | 2.0.6 |
| @vitest-agent/mcp | dependency | updated | 2.0.5 | 2.0.6 |
| @vitest-agent/reporter | dependency | updated | 2.0.5 | 2.0.6 |
| @vitest-agent/sdk | dependency | updated | 2.0.5 | 2.0.6 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.6.0 | ^0.6.1 | [#181][#181] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#181]: https://github.com/spencerbeggs/vitest-agent/pull/181

## 2.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.4 | 2.0.5 |
| @vitest-agent/mcp | dependency | updated | 2.0.4 | 2.0.5 |
| @vitest-agent/reporter | dependency | updated | 2.0.4 | 2.0.5 |
| @vitest-agent/sdk | dependency | updated | 2.0.4 | 2.0.5 |

## 2.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.3 | 2.0.4 |
| @vitest-agent/mcp | dependency | updated | 2.0.3 | 2.0.4 |
| @vitest-agent/reporter | dependency | updated | 2.0.3 | 2.0.4 |
| @vitest-agent/sdk | dependency | updated | 2.0.3 | 2.0.4 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.5.2 | ^0.6.0 | [#173][#173] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#173]: https://github.com/spencerbeggs/vitest-agent/pull/173

## 2.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.2 | 2.0.3 |
| @vitest-agent/mcp | dependency | updated | 2.0.2 | 2.0.3 |
| @vitest-agent/reporter | dependency | updated | 2.0.2 | 2.0.3 |
| @vitest-agent/sdk | dependency | updated | 2.0.2 | 2.0.3 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.4.1 | ^0.5.2 | [#170][#170] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#170]: https://github.com/spencerbeggs/vitest-agent/pull/170

## 2.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.1 | 2.0.2 |
| @vitest-agent/mcp | dependency | updated | 2.0.1 | 2.0.2 |
| @vitest-agent/reporter | dependency | updated | 2.0.1 | 2.0.2 |
| @vitest-agent/sdk | dependency | updated | 2.0.1 | 2.0.2 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effect/platform-node | dependency | updated | 4.0.0-beta.98 | 4.0.0-beta.99 |  |
  | @effect/sql-sqlite-node | dependency | updated | 4.0.0-beta.98 | 4.0.0-beta.99 |  |
  | @effected/workspaces | dependency | updated | ^0.4.0 | ^0.4.1 |  |
  | effect | dependency | updated | 4.0.0-beta.98 | 4.0.0-beta.99 | Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

## 2.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 2.0.0 | 2.0.1 |
| @vitest-agent/mcp | dependency | updated | 2.0.0 | 2.0.1 |
| @vitest-agent/reporter | dependency | updated | 2.0.0 | 2.0.1 |
| @vitest-agent/sdk | dependency | updated | 2.0.0 | 2.0.1 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.3.1 | ^0.4.0 | [#164][#164] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#164]: https://github.com/spencerbeggs/vitest-agent/pull/164

## 2.0.0

### Breaking Changes

- ### Effect v4
  `@vitest-agent/plugin` now runs on Effect v4 (`effect@4.0.0-beta.98`). `@effect/platform-node`'s `NodeContext` is renamed to `NodeServices`. `better-sqlite3` is no longer a dependency — the data layer runs on Node's built-in `node:sqlite`, which raises the effective Node requirement to `>=24.11.0`.
  ### Workspace discovery via `@effected/workspaces`
  `AgentPlugin.discover()`'s project auto-detection now resolves workspace packages through `@effected/workspaces` instead of `workspaces-effect`.
  ### A suite load failure now fails the run
  The reporter's failure detection (`hasFailures`, and therefore the process exit code) now checks `failedFiles.length` instead of `summary.failed`. Previously, a test file that failed to import could render the run as all green while the process still exited non-zero. If your CI treated that gap as a pass before, it will now correctly fail — the underlying import error was always there.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 1.0.8 | 2.0.0 |
| @vitest-agent/mcp | dependency | updated | 1.3.6 | 2.0.0 |
| @vitest-agent/reporter | dependency | updated | 1.0.8 | 2.0.0 |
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
  | @effected/workspaces | dependency | added | — | 0.3.1 |  |
  | effect | dependency | updated | 3.22.0 | 4.0.0-beta.98 |  |
  | magic-string | dependency | updated | 0.30.21 | 1.0.0 |  |
  | workspaces-effect | dependency | removed | 2.1.0 | — | [#161][#161] Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

[#161]: https://github.com/spencerbeggs/vitest-agent/pull/161

## 1.1.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 1.0.7 | 1.0.8 |
| @vitest-agent/mcp | dependency | updated | 1.3.5 | 1.3.6 |
| @vitest-agent/reporter | dependency | updated | 1.0.7 | 1.0.8 |
| @vitest-agent/sdk | dependency | updated | 1.3.3 | 1.3.4 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | workspaces-effect | dependency | updated | ^2.0.3 | ^2.1.0 | [#153][#153] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#153]: https://github.com/spencerbeggs/vitest-agent/pull/153

## 1.1.8

### Bug Fixes

- The `tdd-task` agent can now deliver its final report and answer a `shutdown_request` when dispatched as a named teammate — added `SendMessage` to its tool allowlist, since without an explicit reply the orchestrator never saw the agent's result (#137)
- The `tdd-task` agent's tool allowlist also gains `LSP` (post-edit type errors and code navigation during the red-green-refactor loop) and `ReportFindings` (structured finding reports when its test-quality review passes call for them) [#141][#141]

* Fixed `DataStoreError: NOT NULL constraint failed: coverage_baselines.value` on runs with no coverage data (e.g. `vitest run --passWithNoTests` in a workspace with no test files) — an empty coverage map now short-circuits to "no coverage report" instead of producing a report with non-numeric ("Unknown") totals that fed `NaN` into the baseline ratchet math (#130) [#141][#141]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 1.0.6 | 1.0.7 |
| @vitest-agent/mcp | dependency | updated | 1.3.4 | 1.3.5 |
| @vitest-agent/reporter | dependency | updated | 1.0.6 | 1.0.7 |
| @vitest-agent/sdk | dependency | updated | 1.3.2 | 1.3.3 |

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#141]: https://github.com/spencerbeggs/vitest-agent/pull/141

## 1.1.7

### Bug Fixes

- Fixed a Vite transform bug (#133) where wrapper testers with a `(name, self, timeout)` signature — `@effect/vitest`'s `it.effect`, `it.live`, and `layer()` — were corrupted by argument rewriting, throwing "Cannot use two functions as arguments" and collecting 0 tests. Classification tags are now applied via a guarded file-level prelude at test-collection time, so every declaration form inherits them correctly: native `it`/`test`, `@effect/vitest` testers, `test.extend` aliases, numeric-timeout third-argument calls, and dynamically registered tests. Tests that already declare their own tags now merge with classification tags instead of being skipped, and files degrade to untagged (rather than failing to load) if the required Vitest runner API is unavailable.
- `@vitest-agent/cli` and `@vitest-agent/mcp` now publish as exact-pinned regular dependencies of the plugin instead of `peerDependencies`. The prior peer form could trigger pnpm's auto-install-peers resolution to pull mismatched `effect` versions into consuming projects; their bins are still hoisted automatically. [#134][#134]

### Dependencies

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | acorn | dependency | removed | ^8.17.0 | — |  |
  | acorn-typescript | dependency | removed | ^1.4.13 | — | [#134][#134] Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#134]: https://github.com/spencerbeggs/vitest-agent/pull/134

## 1.1.6

### Bug Fixes

- Completed the transitive Effect peer closure so no `@effect` peer resolution escapes to the consuming workspace's importer. Previously a consumer workspace that also contained an effect v4 beta project could have its package manager auto-install the v4 beta into the v3 stack, crashing at runtime with module-not-found errors.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 1.0.5 | 1.0.6 |
| @vitest-agent/mcp | dependency | updated | 1.3.3 | 1.3.4 |
| @vitest-agent/reporter | dependency | updated | 1.0.5 | 1.0.6 |
| @vitest-agent/sdk | dependency | updated | 1.3.1 | 1.3.2 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effect/experimental | dependency | added | — | ^0.60.0 |  |
  | @effect/workflow | dependency | added | — | ^0.18.2 |  |
  | @effect/printer | dependency | added | — | ^0.49.0 |  |
  | @effect/printer-ansi | dependency | added | — | ^0.49.0 |  |
  | @effect/typeclass | dependency | added | — | ^0.40.0 | [#128][#128] Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

[#128]: https://github.com/spencerbeggs/vitest-agent/pull/128

## 1.1.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 1.0.4 | 1.0.5 |
| @vitest-agent/mcp | dependency | updated | 1.3.2 | 1.3.3 |
| @vitest-agent/reporter | dependency | updated | 1.0.4 | 1.0.5 |
| @vitest-agent/sdk | dependency | updated | 1.3.0 | 1.3.1 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | workspaces-effect | dependency | updated | ^1.3.0 | ^2.0.2 | Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

## 1.1.4

### Bug Fixes

- [`45529da`](https://github.com/spencerbeggs/vitest-agent/commit/45529da0b14ea7f828dce0fec941b166cac1bdb5) The reporter now threads each test's module path into history writes and classification lookups, so identically-named tests in different files are tracked as independent history series instead of colliding (see the `@vitest-agent/sdk` fix for `test_history` identity)

  | Dependency | Type | Action | From | To |
  | --- | --- | --- | --- | --- |
  | @vitest-agent/sdk | dependency | updated | 1.2.0 | 1.3.0 |
  | @vitest-agent/mcp | dependency | updated | 1.3.1 | 1.3.2 |
  | @vitest-agent/cli | dependency | updated | 1.0.3 | 1.0.4 |
  | @vitest-agent/reporter | dependency | updated | 1.0.3 | 1.0.4 |

### Dependencies

- [`45529da`](https://github.com/spencerbeggs/vitest-agent/commit/45529da0b14ea7f828dce0fec941b166cac1bdb5) \| Dependency \| Type \| Action \| From \| To \|
  \| ----------------- \| ---------- \| ------- \| ------ \| ------ \|
  \| workspaces-effect \| dependency \| updated \| ^1.2.0 \| ^1.3.0 \|

## 1.1.3

### Patch Changes

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/mcp | dependency | updated | 1.3.0 | 1.3.1 |
| @vitest-agent/sdk | dependency | updated | 1.1.0 | 1.2.0 |
| @vitest-agent/cli | dependency | updated | 1.0.2 | 1.0.3 |
| @vitest-agent/reporter | dependency | updated | 1.0.2 | 1.0.3 |

## 1.1.2

### Bug Fixes

- [`3cf7502`](https://github.com/spencerbeggs/vitest-agent/commit/3cf7502360086e80ed5ea96ab1154bf1e9537ef5) Fixed the discovery project cache persisting for the life of the process with no invalidation, which could serve a long-lived MCP server stale test project include-globs (and stale/"lost" test counts) after test files were added, removed, or moved on disk. The cache now self-invalidates when the on-disk test-file set changes, so moving or adding test files no longer produces phantom count drops and no restart is needed.
- Suppressed the repeated benign `[vite] (ssr) Failed to load source map` warnings that Vite core emits under v8 coverage due to missing `.js.map` files in the TypeScript npm tarball. All other Vite warnings still pass through unchanged, so console output stays clean under coverage with no config required.

  | Dependency | Type | Action | From | To |
  | --- | --- | --- | --- | --- |
  | @vitest-agent/mcp | dependency | updated | 1.2.0 | 1.3.0 |

## 1.1.1

### Build System

- [`edad2ac`](https://github.com/spencerbeggs/vitest-agent/commit/edad2acebe07258be116f9e7633ca8f66024d8d5) The published `peerDependencies` on `@vitest-agent/cli` and `@vitest-agent/mcp` are now exact-pinned instead of an inexact caret range, so an installed plugin always pulls the exact cli and mcp versions it was built against. They are declared as source `workspace:*` dependencies and promoted back to peers by the build transform.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/mcp | dependency | updated | 1.1.0 | 1.2.0 |

- [`edad2ac`](https://github.com/spencerbeggs/vitest-agent/commit/edad2acebe07258be116f9e7633ca8f66024d8d5) \| Dependency \| Type \| Action \| From \| To \|
  \| ----------------- \| -------------- \| ------- \| ------ \| ----- \|
  \| @vitest-agent/cli \| peerDependency \| updated \| ^1.0.2 \| 1.0.2 \|
  \| @vitest-agent/mcp \| peerDependency \| updated \| ^1.1.0 \| 1.1.0 \|

## 1.1.0

### Features

- [`4b4f91e`](https://github.com/spencerbeggs/vitest-agent/commit/4b4f91ec09e713cec7ffbc3464c70cfac4637e94) ### VITEST_AGENT_CONSOLE Env Var

Set `VITEST_AGENT_CONSOLE` to override the console mode that `AgentPlugin` resolves from the `console` option matrix for a single Vitest invocation. Accepted values mirror the per-executor slots:

- `human` executor: `passthrough`, `silent`, `stream`, `agent`
- `agent` executor: `passthrough`, `silent`, `agent`
- `ci` executor: `passthrough`, `silent`, `ci-annotations`

An invalid value for the detected executor is silently ignored and a diagnostic is written to stderr, leaving the config-derived mode in effect. This is an escape hatch for CI pipelines, local debugging sessions, and test setups where modifying `vitest.config.ts` is not practical.

### Bug Fixes

- [`4b4f91e`](https://github.com/spencerbeggs/vitest-agent/commit/4b4f91ec09e713cec7ffbc3464c70cfac4637e94) `CoverageOptions` is now exported from the `@vitest-agent/plugin` entry point. The interface appears in `CoverageAnalyzer`'s public method signatures and was reachable through type inference but not directly importable. The package now reports zero API Extractor errors with no new suppressions.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/reporter | dependency | updated | 1.0.1 | 1.0.2 |
| @vitest-agent/sdk | dependency | updated | 1.0.1 | 1.1.0 |

- [`3e0cfe3`](https://github.com/spencerbeggs/vitest-agent/commit/3e0cfe38157ef21bfe1d817f557914ce79a43885) \| Dependency \| Type \| Action \| From \| To \|
  \| ------------------ \| ------------- \| ------- \| ------- \| ------ \|
  \| @savvy-web/bundler \| devDependency \| updated \| ^0.11.1 \| ^1.0.1 \|

### Maintenance

- [`4b4f91e`](https://github.com/spencerbeggs/vitest-agent/commit/4b4f91ec09e713cec7ffbc3464c70cfac4637e94) Removed the cross-package version drift check from `AgentPlugin`. The plugin no longer compares its version against `@vitest-agent/sdk` and `@vitest-agent/reporter` at construction time and no longer writes a version drift warning to stderr. The `CURRENT_PLUGIN_VERSION` constant remains exported for version introspection.

## 1.0.1

### Bug Fixes

- [`3cfd166`](https://github.com/spencerbeggs/vitest-agent/commit/3cfd166de45227d28aa77d16f7b4237053509e27) `AgentPlugin.discover()` no longer picks up or runs test files inside `node_modules`. The custom `test.exclude` emitted for packages with a `__test__` directory now preserves Vitest's default `**/node_modules/**` exclusion.

  | Dependency | Type | Action | From | To |
  | --- | --- | --- | --- | --- |
  | @vitest-agent/mcp | dependency | updated | 1.0.0 | 1.0.1 |
  | @vitest-agent/reporter | dependency | updated | 1.0.0 | 1.0.1 |
  | @vitest-agent/sdk | dependency | updated | 1.0.0 | 1.0.1 |
  | @vitest-agent/cli | dependency | updated | 1.0.0 | 1.0.1 |

## 1.0.0

### Features

- [`e509228`](https://github.com/spencerbeggs/vitest-agent/commit/e5092289c0f64446dddc8ad0abc25856d8d08e97) Initial stable release of the Vitest plugin for LLM coding agents. `AgentPlugin` targets Vitest >= 4.1.0 with four-environment detection, reporter-chain management, Full and UI-only operating modes gated by Vitest's native `coverage.enabled`, a `ConfigValidation` service for coverage-config diagnostics, pluggable rendering via `VitestAgentReporterFactory`, typed `coverageTargets` with `COVERAGE_LEVELS` presets, and per-project trend tracking.

Add it to your `vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";
import { AgentPlugin } from "@vitest-agent/plugin";

export default async () => {
  const { projects, tags } = await AgentPlugin.discover();
  const coverage = AgentPlugin.COVERAGE_LEVELS.basic;
  return defineConfig({
    plugins: [
      AgentPlugin({
        console: { human: "stream", agent: "agent" },
        coverageTargets: coverage.coverageTargets,
      }),
    ],
    test: {
      ...(projects ? { projects } : {}),
      tags,
      coverage: {
        enabled: true,
        provider: "v8",
        thresholds: coverage.thresholds,
      },
    },
  });
};
```

For the Claude Code integration, register the marketplace and install the plugin at project scope so it is shared with your whole team (both commands write to `.claude/settings.json`):

```bash
# Register the marketplace for your team
claude plugin marketplace add spencerbeggs/bot --scope project

# Install the plugin from the registered marketplace
claude plugin install vitest-agent@spencerbeggs --scope project
```

### Patch Changes

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/cli | dependency | updated | 0.0.0 | 1.0.0 |
| @vitest-agent/mcp | dependency | updated | 0.0.0 | 1.0.0 |
| @vitest-agent/reporter | dependency | updated | 0.0.0 | 1.0.0 |
| @vitest-agent/sdk | dependency | updated | 0.0.0 | 1.0.0 |
