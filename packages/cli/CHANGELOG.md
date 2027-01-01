# @vitest-agent/cli

## 5.0.16

### Features

- `DataReader.getLatestTestCaseForSession` takes an optional `{ state: "failed" }`, and the new `DataReader.getLatestInvocation` returns when the latest invocation was recorded and how it ended

### Bug Fixes

- `vitest-agent agent record test-case-turns` also prints `latestFailedTestCaseId`, `latestRunAt` and `latestRunReason`, so the agent plugin can tie a failed run to the test that failed, see a failure that a pipe hid, and ignore a command that recorded no run
- The latest test case of a session is now looked up in every project of the latest invocation. Before, a failing test was missed when another project was stored after its own [#897][#897]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 4.2.15 | 4.3.0 |
| @vitest-agent/sdk | dependency | updated | 10.0.3 | 10.1.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#897]: https://github.com/spencerbeggs/vitest-agent/pull/897

## 5.0.15

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.45.0 | 0.45.1 |
| @effected/config-file | dependency | updated | 0.47.0 | 0.47.1 |
| @effected/env | dependency | updated | 0.16.0 | 0.16.1 |
| @effected/glob | dependency | updated | 0.28.0 | 0.28.1 |
| @effected/kit | dependency | updated | 0.26.0 | 0.26.1 |
| @effected/walker | dependency | updated | 0.41.0 | 0.41.1 |
| @effected/workspaces | dependency | updated | 0.54.0 | 0.54.1 |
| @vitest-agent/engine | dependency | updated | 4.2.14 | 4.2.15 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 5.0.14

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.44.1 | 0.45.0 |
| @effected/config-file | dependency | updated | 0.46.0 | 0.47.0 |
| @effected/env | dependency | updated | 0.15.1 | 0.16.0 |
| @effected/glob | dependency | updated | 0.27.2 | 0.28.0 |
| @effected/kit | dependency | updated | 0.25.0 | 0.26.0 |
| @effected/walker | dependency | updated | 0.40.0 | 0.41.0 |
| @effected/workspaces | dependency | updated | 0.53.9 | 0.54.0 |
| @vitest-agent/engine | dependency | updated | 4.2.13 | 4.2.14 |

[#885][#885]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#885]: https://github.com/spencerbeggs/vitest-agent/pull/885

## 5.0.13

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.44.0 | 0.44.1 |
| @effected/config-file | dependency | updated | 0.45.0 | 0.46.0 |
| @effected/workspaces | dependency | updated | 0.53.8 | 0.53.9 |
| @vitest-agent/engine | dependency | updated | 4.2.12 | 4.2.13 |

[#883][#883]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#883]: https://github.com/spencerbeggs/vitest-agent/pull/883

## 5.0.12

### Bug Fixes

- `--help` shows the default value of each flag that has a fixed one, such as `--tolerance` and `--format`
- An unknown single-dash word such as `-verbose` is a usage error (exit 64). It used to run the short flag it contained and print the version [#880][#880]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.2.1 | 4.2.2 |
| @effect/sql-sqlite-node | dependency | updated | 4.2.1 | 4.2.2 |
| @effected/cli-kit | dependency | updated | 0.43.0 | 0.44.0 |
| @effected/config-file | dependency | updated | 0.44.0 | 0.45.0 |
| @effected/walker | dependency | updated | 0.39.0 | 0.40.0 |
| @effected/workspaces | dependency | updated | 0.53.7 | 0.53.8 |
| @vitest-agent/engine | dependency | updated | 4.2.11 | 4.2.12 |
| @vitest-agent/sdk | dependency | updated | 10.0.2 | 10.0.3 |
| effect | dependency | updated | 4.2.1 | 4.2.2 |

[#879][#879]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#879]: https://github.com/spencerbeggs/vitest-agent/pull/879

[#880]: https://github.com/spencerbeggs/vitest-agent/pull/880

## 5.0.11

### Bug Fixes

- JSON output from `db query`, `db import`, `doctor`, `coverage check`, `coverage rebaseline`, `agent triage`, `agent wrapup` and `agent check-test-path` writes invisible and text-reordering characters as `\uXXXX`. A parser reads back the same data. [#874][#874]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.42.3 | 0.43.0 |
| @effected/config-file | dependency | updated | 0.43.2 | 0.44.0 |
| @effected/glob | dependency | updated | 0.27.1 | 0.27.2 |
| @effected/walker | dependency | updated | 0.38.1 | 0.39.0 |
| @effected/workspaces | dependency | updated | 0.53.6 | 0.53.7 |
| @vitest-agent/engine | dependency | updated | 4.2.10 | 4.2.11 |

[#874][#874]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#874]: https://github.com/spencerbeggs/vitest-agent/pull/874

## 5.0.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/config-file | dependency | updated | 0.43.1 | 0.43.2 |
| @effected/workspaces | dependency | updated | 0.53.5 | 0.53.6 |
| @vitest-agent/engine | dependency | updated | 4.2.9 | 4.2.10 |

[#871][#871]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#871]: https://github.com/spencerbeggs/vitest-agent/pull/871

## 5.0.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.42.2 | 0.42.3 |
| @effected/config-file | dependency | updated | 0.43.0 | 0.43.1 |
| @effected/glob | dependency | updated | 0.27.0 | 0.27.1 |
| @effected/walker | dependency | updated | 0.38.0 | 0.38.1 |
| @effected/workspaces | dependency | updated | 0.53.2 | 0.53.5 |
| @vitest-agent/engine | dependency | updated | 4.2.8 | 4.2.9 |

[#868][#868]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#868]: https://github.com/spencerbeggs/vitest-agent/pull/868

## 5.0.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.42.0 | 0.42.2 |
| @effected/config-file | dependency | updated | 0.42.0 | 0.43.0 |
| @effected/kit | dependency | updated | 0.24.0 | 0.25.0 |
| @effected/workspaces | dependency | updated | 0.52.6 | 0.53.2 |
| @vitest-agent/engine | dependency | updated | 4.2.7 | 4.2.8 |

[#866][#866]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#866]: https://github.com/spencerbeggs/vitest-agent/pull/866

## 5.0.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.41.2 | 0.42.0 |
| @effected/config-file | dependency | updated | 0.41.0 | 0.42.0 |
| @effected/env | dependency | updated | 0.15.0 | 0.15.1 |
| @effected/glob | dependency | updated | 0.26.0 | 0.27.0 |
| @effected/kit | dependency | updated | 0.22.0 | 0.24.0 |
| @effected/walker | dependency | updated | 0.37.0 | 0.38.0 |
| @effected/workspaces | dependency | updated | 0.52.3 | 0.52.6 |
| @vitest-agent/engine | dependency | updated | 4.2.6 | 4.2.7 |
| @vitest-agent/sdk | dependency | updated | 10.0.1 | 10.0.2 |

[#862][#862]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#862]: https://github.com/spencerbeggs/vitest-agent/pull/862

## 5.0.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.41.1 | 0.41.2 |
| @effected/workspaces | dependency | updated | 0.52.2 | 0.52.3 |
| @vitest-agent/engine | dependency | updated | 4.2.5 | 4.2.6 |

[#856][#856]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#856]: https://github.com/spencerbeggs/vitest-agent/pull/856

## 5.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.40.0 | 0.41.1 |
| @effected/config-file | dependency | updated | 0.40.0 | 0.41.0 |
| @effected/glob | dependency | updated | 0.25.0 | 0.26.0 |
| @effected/walker | dependency | updated | 0.36.0 | 0.37.0 |
| @effected/workspaces | dependency | updated | 0.52.0 | 0.52.2 |
| @vitest-agent/engine | dependency | updated | 4.2.4 | 4.2.5 |

[#852][#852]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#852]: https://github.com/spencerbeggs/vitest-agent/pull/852

## 5.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.39.1 | 0.40.0 |
| @effected/config-file | dependency | updated | 0.39.0 | 0.40.0 |
| @effected/kit | dependency | updated | 0.21.0 | 0.22.0 |
| @effected/workspaces | dependency | updated | 0.51.2 | 0.52.0 |
| @vitest-agent/engine | dependency | updated | 4.2.3 | 4.2.4 |

[#846][#846]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#846]: https://github.com/spencerbeggs/vitest-agent/pull/846

## 5.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.2.0 | 4.2.1 |
| @effect/sql-sqlite-node | dependency | updated | 4.2.0 | 4.2.1 |
| @effected/cli-kit | dependency | updated | 0.39.0 | 0.39.1 |
| @effected/kit | dependency | updated | 0.20.0 | 0.21.0 |
| @vitest-agent/engine | dependency | updated | 4.2.2 | 4.2.3 |
| @vitest-agent/sdk | dependency | updated | 10.0.0 | 10.0.1 |
| effect | dependency | updated | 4.2.0 | 4.2.1 |

[#844][#844]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#844]: https://github.com/spencerbeggs/vitest-agent/pull/844

## 5.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.37.0 | 0.39.0 |
| @effected/config-file | dependency | updated | 0.37.0 | 0.39.0 |
| @effected/kit | dependency | updated | 0.18.0 | 0.20.0 |
| @effected/walker | dependency | updated | 0.35.0 | 0.36.0 |
| @effected/workspaces | dependency | updated | 0.51.0 | 0.51.2 |
| @vitest-agent/engine | dependency | updated | 4.2.1 | 4.2.2 |

[#837][#837]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#837]: https://github.com/spencerbeggs/vitest-agent/pull/837

## 5.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.36.0 | 0.37.0 |
| @effected/config-file | dependency | updated | 0.36.0 | 0.37.0 |
| @effected/env | dependency | updated | 0.14.0 | 0.15.0 |
| @effected/glob | dependency | updated | 0.24.0 | 0.25.0 |
| @effected/kit | dependency | updated | 0.17.0 | 0.18.0 |
| @effected/walker | dependency | updated | 0.34.0 | 0.35.0 |
| @effected/workspaces | dependency | updated | 0.50.0 | 0.51.0 |
| @vitest-agent/engine | dependency | updated | 4.2.0 | 4.2.1 |

[#835][#835]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#835]: https://github.com/spencerbeggs/vitest-agent/pull/835

## 5.0.0

### Breaking Changes

#### `agent inject-env` and `agent sidecar-path` are removed

- The two commands served the per-command environment rewrite, which the agent plugin now does itself in a bundled hook. `@vitest-agent/cli` no longer depends on `@vitest-agent/sidecar`, so installing the CLI or `@vitest-agent/plugin` installs no platform binary.

- A hook or script that called `vitest-agent agent inject-env` has nothing to call. Update the agent plugin, whose `attribute-run` hook replaces it.

- `vitest-agent agent sidecar-path` has no replacement: there is no binary to find. [#820][#820]

### Features

#### `vitest-agent coverage check`

- Reads the newest recorded coverage and exits 1 when a total fell below the scope's baseline or a coverage target is missed. It runs no tests, so a CI job can run it as its own step and report coverage apart from the test result.

```bash
vitest run --coverage
vitest-agent coverage check
```

| Flag | Effect |
| :-- | :-- |
| `--scope <key>` | Check one scope, such as `projects=app` or `tags=!e2e`. Default: the whole workspace |
| `--tolerance strict\|standard\|lenient` | How far below the baseline a total may sit. Default `standard` |
| `--allow-regression` | Report a regression without failing on it |
| `--allow-missed-targets` | Report a missed target without failing on it |
| `--format markdown\|json` | Output format |

- The baseline lives in the project database. On a runner that starts with an empty database, the coverage run writes the first baseline from its own totals, so the check holds against itself and only the targets can fail it. Keep the database between runs to gate on a regression. A scope with no recorded coverage fails the check.

#### `vitest-agent coverage rebaseline`

- Sets a scope's baseline to its newest recorded totals. The baseline only moves up by itself, so run this after a deliberate drop, such as deleting well-tested code. It is for a person: it exits 4 in an agent context, as `db reset` does. [#826][#826]

#### `vitest-agent db import` loads run records from CI

- `db import <path...>` reads run records (`run.json`) written on another machine into the local database. A path is a record, or a directory searched at any depth for `run.json`, which is the layout `gh run download` leaves.

```bash
gh run download --name vitest-agent-run-record --dir ci-records
vitest-agent db import ci-records
```

- Importing a record twice writes it once.

- `--origin ci` or `--origin local` says where a record ran when the record does not, as with one written before plugin 7.

- A path that cannot be imported is named on stderr and the command exits 1. The other paths are still imported.

- `--format json` prints the counts.

- Imported runs are kept apart from the project's own runs. Each project keeps its newest 200.

- This command is experimental in 7.0. Its flags and the shape of what it stores may change in a minor release. [#829][#829]

### Bug Fixes

- `vitest-agent agent check-test-path` no longer reads the Vitest config. It used to exit 1 with no verdict when the config had no file or carried a `discoverStrategy` or `.addProject(` marker. It now renders a verdict in both cases. The verdict is against the recommended layout only: `invalid` means the path is outside `src/` and `__test__/`, not that Vitest never collects it. [#818][#818]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sidecar | dependency | removed | 2.2.28 | — |
| @effected/cli-kit | dependency | updated | 0.35.0 | 0.36.0 |
| @effected/env | dependency | updated | 0.13.0 | 0.14.0 |
| @vitest-agent/engine | dependency | updated | 4.1.0 | 4.2.0 |
| @vitest-agent/sdk | dependency | updated | 9.3.2 | 10.0.0 |

[#820][#820]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#818]: https://github.com/spencerbeggs/vitest-agent/pull/818

[#820]: https://github.com/spencerbeggs/vitest-agent/pull/820

[#826]: https://github.com/spencerbeggs/vitest-agent/pull/826

[#829]: https://github.com/spencerbeggs/vitest-agent/pull/829

## 4.1.29

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.7 | 4.2.0 |
| @effect/sql-sqlite-node | dependency | updated | 4.1.7 | 4.2.0 |
| @effected/cli-kit | dependency | updated | 0.34.1 | 0.35.0 |
| @effected/config-file | dependency | updated | 0.35.0 | 0.36.0 |
| @effected/env | dependency | updated | 0.12.0 | 0.13.0 |
| @effected/glob | dependency | updated | 0.23.2 | 0.24.0 |
| @effected/kit | dependency | updated | 0.16.0 | 0.17.0 |
| @effected/walker | dependency | updated | 0.33.0 | 0.34.0 |
| @effected/workspaces | dependency | updated | 0.49.9 | 0.50.0 |
| @vitest-agent/engine | dependency | updated | 4.0.2 | 4.1.0 |
| @vitest-agent/sdk | dependency | updated | 9.3.1 | 9.3.2 |
| @vitest-agent/sidecar | dependency | updated | 2.2.27 | 2.2.28 |
| effect | dependency | updated | 4.1.7 | 4.2.0 |

## 4.1.28

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/glob | dependency | updated | 0.23.1 | 0.23.2 |
| @effected/workspaces | dependency | updated | 0.49.7 | 0.49.9 |
| @vitest-agent/engine | dependency | updated | 4.0.1 | 4.0.2 |

## 4.1.27

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.34.0 | 0.34.1 |
| @effected/config-file | dependency | updated | 0.34.0 | 0.35.0 |
| @effected/kit | dependency | updated | 0.15.0 | 0.16.0 |
| @effected/workspaces | dependency | updated | 0.49.6 | 0.49.7 |
| @vitest-agent/engine | dependency | updated | 4.0.0 | 4.0.1 |

## 4.1.26

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/config-file | dependency | updated | 0.33.0 | 0.34.0 |
| @effected/workspaces | dependency | updated | 0.49.5 | 0.49.6 |
| @vitest-agent/engine | dependency | updated | 3.6.0 | 4.0.0 |

## 4.1.25

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.33.0 | 0.34.0 |
| @effected/config-file | dependency | updated | 0.31.1 | 0.33.0 |
| @effected/kit | dependency | updated | 0.14.0 | 0.15.0 |
| @effected/walker | dependency | updated | 0.32.0 | 0.33.0 |
| @effected/workspaces | dependency | updated | 0.49.3 | 0.49.5 |
| @vitest-agent/engine | dependency | updated | 3.5.0 | 3.6.0 |
| @vitest-agent/sdk | dependency | updated | 9.3.0 | 9.3.1 |
| @vitest-agent/sidecar | dependency | updated | 2.2.26 | 2.2.27 |

## 4.1.24

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 3.4.3 | 3.5.0 |
| @vitest-agent/sdk | dependency | updated | 9.2.2 | 9.3.0 |
| @vitest-agent/sidecar | dependency | updated | 2.2.25 | 2.2.26 |

## 4.1.23

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.6 | 4.1.7 |
| @effect/sql-sqlite-node | dependency | updated | 4.1.6 | 4.1.7 |
| @effected/cli-kit | dependency | updated | 0.31.0 | 0.33.0 |
| @effected/config-file | dependency | updated | 0.30.0 | 0.31.1 |
| @effected/walker | dependency | updated | 0.31.0 | 0.32.0 |
| @effected/workspaces | dependency | updated | 0.49.2 | 0.49.3 |
| @vitest-agent/engine | dependency | updated | 3.4.2 | 3.4.3 |
| @vitest-agent/sdk | dependency | updated | 9.2.1 | 9.2.2 |
| @vitest-agent/sidecar | dependency | updated | 2.2.24 | 2.2.25 |
| effect | dependency | updated | 4.1.6 | 4.1.7 |

## 4.1.22

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.5 | 4.1.6 |
| @effect/sql-sqlite-node | dependency | updated | 4.1.5 | 4.1.6 |
| @effected/cli-kit | dependency | updated | 0.30.1 | 0.31.0 |
| @effected/config-file | dependency | updated | 0.29.0 | 0.30.0 |
| @effected/walker | dependency | updated | 0.30.0 | 0.31.0 |
| @effected/workspaces | dependency | updated | 0.49.1 | 0.49.2 |
| @vitest-agent/engine | dependency | updated | 3.4.1 | 3.4.2 |
| @vitest-agent/sdk | dependency | updated | 9.2.0 | 9.2.1 |
| @vitest-agent/sidecar | dependency | updated | 2.2.23 | 2.2.24 |
| effect | dependency | updated | 4.1.5 | 4.1.6 |

## 4.1.21

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/glob | dependency | updated | 0.23.0 | 0.23.1 |
| @vitest-agent/engine | dependency | updated | 3.4.0 | 3.4.1 |

## 4.1.20

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | 0.49.0 | 0.49.1 |
| @vitest-agent/engine | dependency | updated | 3.3.1 | 3.4.0 |
| @vitest-agent/sdk | dependency | updated | 9.1.0 | 9.2.0 |
| @vitest-agent/sidecar | dependency | updated | 2.2.22 | 2.2.23 |

## 4.1.19

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | 0.48.2 | 0.49.0 |
| @vitest-agent/engine | dependency | updated | 3.3.0 | 3.3.1 |

## 4.1.18

### Bug Fixes

- `agent check-test-path` classifies paths against the same project directory as every other command. It now follows the full `VITEST_AGENT_PROJECT_DIR` → `VITEST_AGENT_REPORTER_PROJECT_DIR` → `CLAUDE_PROJECT_DIR` → working-directory order, and a blank or unsubstituted `${...}` value counts as unset instead of anchoring the check on an empty path.
- `agent record run-workspace-changes` validates its files-json argument before recording anything. An array entry with an unknown `changeKind`, or text that is not JSON, is now a usage error (exit 64) naming the problem, where it used to reach the database unchecked or exit 1. The post-commit hook ignores the exit code, so hook behaviour is unchanged.

### Refactoring

- Every command writes its output through Effect's `Console` and the kit's `CliFormat.printJson` instead of writing to the process streams directly. The bytes on stdout and stderr are unchanged; JSON output additionally escapes `##[` under GitHub Actions so the runner cannot read it as a workflow command.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.4 | 4.1.5 |
| @effect/sql-sqlite-node | dependency | updated | 4.1.4 | 4.1.5 |
| @effected/cli-kit | dependency | updated | 0.30.0 | 0.30.1 |
| @effected/workspaces | dependency | updated | 0.48.1 | 0.48.2 |
| @vitest-agent/engine | dependency | updated | 3.2.8 | 3.3.0 |
| @vitest-agent/sdk | dependency | updated | 9.0.5 | 9.1.0 |
| @vitest-agent/sidecar | dependency | updated | 2.2.21 | 2.2.22 |
| effect | dependency | updated | 4.1.4 | 4.1.5 |

## 4.1.17

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.29.1 | 0.30.0 |
| @effected/config-file | dependency | updated | 0.28.0 | 0.29.0 |
| @effected/glob | dependency | updated | 0.22.0 | 0.23.0 |
| @effected/walker | dependency | updated | 0.29.0 | 0.30.0 |
| @effected/workspaces | dependency | updated | 0.48.0 | 0.48.1 |
| @vitest-agent/engine | dependency | updated | 3.2.7 | 3.2.8 |

## 4.1.16

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.29.0 | 0.29.1 |
| @effected/workspaces | dependency | updated | 0.47.1 | 0.48.0 |
| @vitest-agent/engine | dependency | updated | 3.2.6 | 3.2.7 |
| @vitest-agent/sidecar | dependency | updated | 2.2.20 | 2.2.21 |

## 4.1.15

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | 0.28.2 | 0.29.0 |
| @effected/config-file | dependency | updated | 0.27.1 | 0.28.0 |
| @effected/glob | dependency | updated | 0.21.0 | 0.22.0 |
| @effected/walker | dependency | updated | 0.28.0 | 0.29.0 |
| @effected/workspaces | dependency | updated | 0.47.0 | 0.47.1 |
| @vitest-agent/engine | dependency | updated | 3.2.5 | 3.2.6 |

## 4.1.14

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 3.2.4 | 3.2.5 |

## 4.1.13

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.1.3 | 4.1.4 |
| @effect/sql-sqlite-node | dependency | updated | 4.1.3 | 4.1.4 |
| @effected/cli-kit | dependency | updated | ^0.28.1 | 0.28.2 |
| @effected/config-file | dependency | updated | ^0.27.1 | 0.27.1 |
| @effected/env | dependency | updated | ^0.12.0 | 0.12.0 |
| @effected/glob | dependency | updated | ^0.21.0 | 0.21.0 |
| @effected/kit | dependency | updated | ^0.14.0 | 0.14.0 |
| @effected/walker | dependency | updated | ^0.28.0 | 0.28.0 |
| @effected/workspaces | dependency | updated | ^0.46.0 | 0.47.0 |
| @vitest-agent/engine | dependency | updated | 3.2.3 | 3.2.4 |
| @vitest-agent/sdk | dependency | updated | 9.0.4 | 9.0.5 |
| @vitest-agent/sidecar | dependency | updated | 2.2.19 | 2.2.20 |
| effect | dependency | updated | 4.1.3 | 4.1.4 |

## 4.1.12

### Bug Fixes

- `vitest-agent agent check-test-path` now fails open (exit 1, empty stdout) when the workspace's `pnpm-workspace.yaml` or `package.json` workspace patterns cannot be read, parsed or compiled. `@effected/workspaces` 0.46 throws a typed error in that case where it used to return no packages, which would have crashed the hook with a stack trace on stderr instead of rendering no verdict.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | ^0.28.0 | ^0.28.1 |
| @effected/config-file | dependency | updated | ^0.27.0 | ^0.27.1 |
| @effected/walker | dependency | updated | ^0.27.0 | ^0.28.0 |
| @effected/workspaces | dependency | updated | ^0.45.0 | ^0.46.0 |
| @vitest-agent/engine | dependency | updated | 3.2.2 | 3.2.3 |

## 4.1.11

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ~4.1.2 | 4.1.3 |
| @effect/sql-sqlite-node | dependency | updated | ~4.1.2 | 4.1.3 |
| @effected/cli-kit | dependency | updated | ^0.27.1 | ^0.28.0 |
| @effected/config-file | dependency | updated | ^0.26.0 | ^0.27.0 |
| @effected/env | dependency | updated | ^0.11.0 | ^0.12.0 |
| @effected/glob | dependency | updated | ^0.20.0 | ^0.21.0 |
| @effected/kit | dependency | updated | ^0.13.0 | ^0.14.0 |
| @effected/walker | dependency | updated | ^0.26.0 | ^0.27.0 |
| @effected/workspaces | dependency | updated | ^0.44.1 | ^0.45.0 |
| @vitest-agent/engine | dependency | updated | 3.2.1 | 3.2.2 |
| @vitest-agent/sdk | dependency | updated | 9.0.3 | 9.0.4 |
| @vitest-agent/sidecar | dependency | updated | 2.2.18 | 2.2.19 |
| effect | dependency | updated | ~4.1.2 | 4.1.3 |

[#701][#701]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#701]: https://github.com/spencerbeggs/vitest-agent/pull/701

## 4.1.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.44.0 | ^0.44.1 |
| @vitest-agent/engine | dependency | updated | 3.2.0 | 3.2.1 |

[#699][#699]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#699]: https://github.com/spencerbeggs/vitest-agent/pull/699

## 4.1.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | ^0.26.0 | ^0.27.1 |
| @effected/config-file | dependency | updated | ^0.24.0 | ^0.26.0 |
| @effected/env | dependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/glob | dependency | updated | ^0.18.0 | ^0.20.0 |
| @effected/kit | dependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/walker | dependency | updated | ^0.25.0 | ^0.26.0 |
| @effected/workspaces | dependency | updated | ^0.42.0 | ^0.44.0 |
| @vitest-agent/engine | dependency | updated | 3.1.1 | 3.2.0 |

[#696][#696]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#696]: https://github.com/spencerbeggs/vitest-agent/pull/696

## 4.1.8

### Bug Fixes

- Subcommand help, and the help printed after a usage error, no longer repeats the INHERITED FLAGS section. It ends with a pointer to the parent command's help instead. Root help is unchanged and the inherited flags still work.

- Failing `agent` hook commands now report through the kit's `CliExit.reportCause`, with the same exit codes. The stderr line can differ: it carries the error's full text and its cause chain, it is sanitized to one line, and an untagged failure or defect reads `5 <message>` rather than `5 UnknownError: <message>` or `5 Defect: <message>`. An interrupt-only cause now writes nothing and stays an interrupt instead of reporting exit 5. [#690][#690]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | dependency | updated | ^0.26.0 | ^0.27.0 |
| @effected/config-file | dependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/env | dependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/glob | dependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/kit | dependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/walker | dependency | updated | ^0.25.0 | ^0.25.1 |
| @effected/workspaces | dependency | updated | ^0.42.0 | ^0.43.0 |
| @vitest-agent/engine | dependency | updated | 3.1.1 | 3.1.2 |

[#690][#690]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#690]: https://github.com/spencerbeggs/vitest-agent/pull/690

## 4.1.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | removed | ^0.25.0 | — |
| @effected/engine | dependency | removed | ^0.11.0 | — |
| @effect/platform-node | dependency | updated | ~4.1.1 | ~4.1.2 |
| @effect/sql-sqlite-node | dependency | updated | ~4.1.1 | ~4.1.2 |
| @effected/config-file | dependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/env | dependency | updated | ^0.9.0 | ^0.10.0 |
| @effected/glob | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/walker | dependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/workspaces | dependency | updated | ^0.41.0 | ^0.42.0 |
| @vitest-agent/engine | dependency | updated | 3.1.0 | 3.1.1 |
| @vitest-agent/sdk | dependency | updated | 9.0.2 | 9.0.3 |
| @vitest-agent/sidecar | dependency | updated | 2.2.17 | 2.2.18 |
| effect | dependency | updated | ~4.1.1 | ~4.1.2 |
| @effected/cli-kit | dependency | added | — | ^0.26.0 |
| @effected/kit | dependency | added | — | ^0.12.0 |

[#686][#686]

### Maintenance

- Moved onto the `@effected` 0.21 catalog, which renamed the kit libraries this package builds on: `@effected/cli` is now `@effected/cli-kit`, `@effected/mcp` is now `@effected/mcp-kit`, and `@effected/engine` is now `@effected/kit`. Imports changed only. The public API and runtime behavior stay the same. [#686][#686]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#686]: https://github.com/spencerbeggs/vitest-agent/pull/686

## 4.1.6

### Bug Fixes

- Command handlers no longer call `process.exit`, so the `VITEST_REPORTER_LOG_FILE` sink keeps its tail when a hook call fails. Exit codes and stderr text are unchanged.
- `agent triage` and `agent wrapup` with `--format json` print through the shared JSON printer: same bytes, with `##[` escaped under GitHub Actions.
- Subcommand help now lists inherited flags. [#683][#683]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.7 | ~4.1.1 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.7 | ~4.1.1 |
| @effected/cli | dependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/config-file | dependency | updated | ^0.22.0 | ^0.23.0 |
| @effected/engine | dependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/env | dependency | updated | ^0.7.0 | ^0.9.0 |
| @effected/glob | dependency | updated | ^0.16.0 | ^0.17.0 |
| @effected/walker | dependency | updated | ^0.22.0 | ^0.24.0 |
| @effected/workspaces | dependency | updated | ^0.40.0 | ^0.41.0 |
| @vitest-agent/engine | dependency | updated | 3.0.1 | 3.1.0 |
| @vitest-agent/sdk | dependency | updated | 9.0.1 | 9.0.2 |
| @vitest-agent/sidecar | dependency | updated | 2.2.16 | 2.2.17 |
| effect | dependency | updated | ^4.0.7 | ~4.1.1 |

[#683][#683]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#683]: https://github.com/spencerbeggs/vitest-agent/pull/683

## 4.1.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.6 | ^4.0.7 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.6 | ^4.0.7 |
| @effected/cli | dependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/config-file | dependency | updated | ^0.21.0 | ^0.22.0 |
| @effected/engine | dependency | updated | ^0.9.0 | ^0.10.0 |
| @effected/env | dependency | updated | ^0.6.0 | ^0.7.0 |
| @effected/glob | dependency | updated | ^0.15.0 | ^0.16.0 |
| @effected/walker | dependency | updated | ^0.21.0 | ^0.22.0 |
| @effected/workspaces | dependency | updated | ^0.39.1 | ^0.40.0 |
| @vitest-agent/engine | dependency | updated | 3.0.0 | 3.0.1 |
| @vitest-agent/sdk | dependency | updated | 9.0.0 | 9.0.1 |
| @vitest-agent/sidecar | dependency | updated | 2.2.15 | 2.2.16 |
| effect | dependency | updated | ^4.0.6 | ^4.0.7 |

[#665][#665]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#665]: https://github.com/spencerbeggs/vitest-agent/pull/665

## 4.1.4

### Bug Fixes

- Flag defaults are computed when a command runs rather than at import time.

### Refactoring

- Version ranges, the version string and failures render through the kit's `Fmt`, version and failure helpers.
- Vitest config filenames come from the shared list in `@vitest-agent/sdk`. [#659][#659]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 2.1.0 | 3.0.0 |
| @vitest-agent/sdk | dependency | updated | 8.0.0 | 9.0.0 |
| @vitest-agent/sidecar | dependency | updated | 2.2.14 | 2.2.15 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#659]: https://github.com/spencerbeggs/vitest-agent/pull/659

## 4.1.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | updated | ^0.22.1 | ^0.22.2 |
| @effected/config-file | dependency | updated | ^0.20.0 | ^0.20.1 |
| @effected/walker | dependency | updated | ^0.20.0 | ^0.20.1 |
| @effected/workspaces | dependency | updated | ^0.38.1 | ^0.39.0 |
| @vitest-agent/engine | dependency | updated | 2.0.1 | 2.1.0 |

[#649][#649]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#649]: https://github.com/spencerbeggs/vitest-agent/pull/649

## 4.1.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | updated | ^0.22.0 | ^0.22.1 |
| @effected/config-file | dependency | updated | ^0.19.1 | ^0.20.0 |
| @effected/walker | dependency | updated | ^0.19.0 | ^0.20.0 |
| @effected/workspaces | dependency | updated | ^0.38.0 | ^0.38.1 |
| @vitest-agent/engine | dependency | updated | 2.0.0 | 2.0.1 |

[#647][#647]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#647]: https://github.com/spencerbeggs/vitest-agent/pull/647

## 4.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 1.2.0 | 2.0.0 |
| @vitest-agent/sdk | dependency | updated | 7.1.0 | 8.0.0 |
| @vitest-agent/sidecar | dependency | updated | 2.2.13 | 2.2.14 |

## 4.1.0

### Features

- `vitest-agent db prune` now also applies the run-retention policy: `--keep-runs N` keeps the newest N runs per project and `--max-age-days D` drops runs older than D days, each overriding the matching `[retention]` field of `vitest-agent.config.toml`; with neither flag the configured policy applies (default: keep the newest 200 runs per project), and a flag re-enables a table set to `enabled = false`. The session-turn prune (`--keep-recent`) is unchanged. After pruning, the command runs `PRAGMA wal_checkpoint(TRUNCATE)` so the freed pages reach the main file at once. [#643][#643]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 1.1.2 | 1.2.0 |
| @vitest-agent/sdk | dependency | updated | 7.0.5 | 7.1.0 |
| @vitest-agent/sidecar | dependency | updated | 2.2.12 | 2.2.13 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#643]: https://github.com/spencerbeggs/vitest-agent/pull/643

## 4.0.13

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | updated | ^0.20.0 | ^0.22.0 |
| @effected/config-file | dependency | updated | ^0.18.0 | ^0.19.1 |
| @effected/workspaces | dependency | updated | ^0.36.1 | ^0.38.0 |
| @vitest-agent/engine | dependency | updated | 1.1.1 | 1.1.2 |

[#639][#639]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#639]: https://github.com/spencerbeggs/vitest-agent/pull/639

## 4.0.12

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.5 | ^4.0.6 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.5 | ^4.0.6 |
| @effected/cli | dependency | updated | ^0.19.0 | ^0.20.0 |
| @effected/config-file | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/engine | dependency | updated | ^0.7.0 | ^0.8.0 |
| @effected/env | dependency | updated | ^0.4.0 | ^0.5.0 |
| @effected/glob | dependency | updated | ^0.13.0 | ^0.14.0 |
| @effected/walker | dependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/workspaces | dependency | updated | ^0.35.0 | ^0.36.1 |
| @vitest-agent/engine | dependency | updated | 1.1.0 | 1.1.1 |
| @vitest-agent/sdk | dependency | updated | 7.0.4 | 7.0.5 |
| @vitest-agent/sidecar | dependency | updated | 2.2.11 | 2.2.12 |
| effect | dependency | updated | ^4.0.5 | ^4.0.6 |

[#634][#634]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#634]: https://github.com/spencerbeggs/vitest-agent/pull/634

## 4.0.11

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 1.0.6 | 1.1.0 |

## 4.0.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.4 | ^4.0.5 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.4 | ^4.0.5 |
| @effected/cli | dependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/config-file | dependency | updated | ^0.16.0 | ^0.17.0 |
| @effected/engine | dependency | updated | ^0.6.0 | ^0.7.0 |
| @effected/env | dependency | updated | ^0.3.0 | ^0.4.0 |
| @effected/glob | dependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/walker | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/workspaces | dependency | updated | ^0.34.0 | ^0.35.0 |
| @vitest-agent/engine | dependency | updated | 1.0.5 | 1.0.6 |
| @vitest-agent/sdk | dependency | updated | 7.0.3 | 7.0.4 |
| @vitest-agent/sidecar | dependency | updated | 2.2.10 | 2.2.11 |
| effect | dependency | updated | ^4.0.4 | ^4.0.5 |

[#616][#616]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#616]: https://github.com/spencerbeggs/vitest-agent/pull/616

## 4.0.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.3 | ^4.0.4 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.3 | ^4.0.4 |
| @effected/cli | dependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/config-file | dependency | updated | ^0.15.0 | ^0.16.0 |
| @effected/engine | dependency | updated | ^0.5.0 | ^0.6.0 |
| @effected/env | dependency | updated | ^0.2.0 | ^0.3.0 |
| @effected/glob | dependency | updated | ^0.11.0 | ^0.12.0 |
| @effected/walker | dependency | updated | ^0.16.0 | ^0.17.0 |
| @effected/workspaces | dependency | updated | ^0.33.0 | ^0.34.0 |
| @vitest-agent/engine | dependency | updated | 1.0.4 | 1.0.5 |
| @vitest-agent/sdk | dependency | updated | 7.0.2 | 7.0.3 |
| @vitest-agent/sidecar | dependency | updated | 2.2.9 | 2.2.10 |
| effect | dependency | updated | ^4.0.3 | ^4.0.4 |

[#610][#610]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#610]: https://github.com/spencerbeggs/vitest-agent/pull/610

## 4.0.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.2 | ^4.0.3 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.2 | ^4.0.3 |
| @effected/cli | dependency | updated | ^0.16.2 | ^0.17.0 |
| @effected/config-file | dependency | updated | ^0.14.3 | ^0.15.0 |
| @effected/engine | dependency | updated | ^0.4.1 | ^0.5.0 |
| @effected/env | dependency | updated | ^0.1.2 | ^0.2.0 |
| @effected/glob | dependency | updated | ^0.10.1 | ^0.11.0 |
| @effected/walker | dependency | updated | ^0.15.1 | ^0.16.0 |
| @effected/workspaces | dependency | updated | ^0.32.1 | ^0.33.0 |
| @vitest-agent/engine | dependency | updated | 1.0.3 | 1.0.4 |
| @vitest-agent/sdk | dependency | updated | 7.0.1 | 7.0.2 |
| @vitest-agent/sidecar | dependency | updated | 2.2.8 | 2.2.9 |
| effect | dependency | updated | 4.0.2 | ^4.0.3 |

[#600][#600]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#600]: https://github.com/spencerbeggs/vitest-agent/pull/600

## 4.0.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.2 | 4.0.2 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.2 | 4.0.2 |
| @effected/cli | dependency | updated | ^0.16.1 | ^0.16.2 |
| @effected/config-file | dependency | updated | ^0.14.2 | ^0.14.3 |
| @effected/engine | dependency | updated | ^0.4.0 | ^0.4.1 |
| @effected/env | dependency | updated | ^0.1.1 | ^0.1.2 |
| @effected/glob | dependency | updated | ^0.10.0 | ^0.10.1 |
| @effected/walker | dependency | updated | ^0.15.0 | ^0.15.1 |
| @effected/workspaces | dependency | updated | ^0.32.0 | ^0.32.1 |
| @vitest-agent/engine | dependency | updated | 1.0.2 | 1.0.3 |
| @vitest-agent/sdk | dependency | updated | 7.0.0 | 7.0.1 |
| @vitest-agent/sidecar | dependency | updated | 2.2.7 | 2.2.8 |
| effect | dependency | updated | ^4.0.2 | 4.0.2 |

[#596][#596]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#596]: https://github.com/spencerbeggs/vitest-agent/pull/596

## 4.0.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | updated | ^0.16.0 | ^0.16.1 |
| @effected/env | dependency | updated | ^0.1.0 | ^0.1.1 |
| @vitest-agent/engine | dependency | updated | 1.0.1 | 1.0.2 |

[#591][#591]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#591]: https://github.com/spencerbeggs/vitest-agent/pull/591

## 4.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | updated | ^0.15.0 | ^0.16.0 |
| @vitest-agent/engine | dependency | updated | 1.0.0 | 1.0.1 |

[#585][#585]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#585]: https://github.com/spencerbeggs/vitest-agent/pull/585

## 4.0.4

### Bug Fixes

- Failure rendering now uses `@effected/cli` 0.14's `isCancelled` and `isNotInteractive`, so a cancelled prompt never prints the "Please report" issue link, even when the cancellation arrives as a defect. [#575][#575]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | ^4.0.0 | ^4.0.2 |
| @effect/sql-sqlite-node | dependency | updated | ^4.0.0 | ^4.0.2 |
| @effected/cli | dependency | updated | ^0.12.0 | ^0.15.0 |
| @effected/engine | dependency | updated | ^0.3.0 | ^0.4.0 |
| @effected/workspaces | dependency | updated | ^0.31.0 | ^0.32.0 |
| @vitest-agent/engine | dependency | updated | 0.6.1 | 1.0.0 |
| @vitest-agent/sdk | dependency | updated | 6.1.0 | 7.0.0 |
| @vitest-agent/sidecar | dependency | updated | 2.2.6 | 2.2.7 |
| effect | dependency | updated | ^4.0.0 | ^4.0.2 |

[#575][#575]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#575]: https://github.com/spencerbeggs/vitest-agent/pull/575

## 4.0.3

### Bug Fixes

- The CLI now opens the project database only for commands that read or write it. Hook commands such as `agent inject-env`, `agent check-test-path`, `agent register-agent` and `agent end-agent` no longer open and migrate a second cwd-derived `data.db` on every call, and `db reset` no longer deletes a database the process holds open.
- `db path`, `db reset` and `db query` resolve the project directory the same way as every other command, honoring `CLAUDE_PROJECT_DIR`. [#565][#565]

* `agent register-agent` and `agent end-agent` now write to the `--project-key` database. They previously reused the cwd-derived data store through Effect's shared layer memo map. [#565][#565]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.6.0 | 0.6.1 |
| @vitest-agent/sdk | dependency | updated | 6.0.0 | 6.1.0 |
| @vitest-agent/sidecar | dependency | updated | 2.2.5 | 2.2.6 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#565]: https://github.com/spencerbeggs/vitest-agent/pull/565

## 4.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | dependency | updated | ^0.11.0 | ^0.12.0 |
| @effected/config-file | dependency | updated | ^0.14.0 | ^0.14.2 |
| @vitest-agent/engine | dependency | updated | 0.5.0 | 0.6.0 |

[#563][#563]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#563]: https://github.com/spencerbeggs/vitest-agent/pull/563

## 4.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.4.0 | 0.5.0 |
| @vitest-agent/sdk | dependency | updated | 5.2.0 | 6.0.0 |
| @vitest-agent/sidecar | dependency | updated | 2.2.4 | 2.2.5 |

## 4.0.0

### Breaking Changes

- `vitest-agent db reset` exit code `5` now means "not interactive": a non-TTY, `--agent`/`--ci`, or an agent-detected shell. Previously it meant only "stdout is not a TTY". Scripts that run in agent-detected shells and relied on the prompt should pass `--human` to force it.
- Ctrl-C at the `db reset` prompt exits `130`.

### Features

#### Audience flags

- Global `--audience <human|agent|ci>` plus the `--human`, `--agent`, and `--ci` shorthands, and the `VITEST_AGENT_AUDIENCE` environment variable, select who the output is for. Agents and CI get NDJSON logs; humans get plain logs. `FORCE_COLOR` is honoured. `--human` re-enables interactive prompting inside an agent-detected shell.

### Bug Fixes

- Unexpected failures print a stack trimmed to this package's own frames followed by a "Please report at" line, and no longer print a doubled `[FAIL]` marker. [#539][#539]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.118 | ^4.0.0 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.118 | ^4.0.0 |
| @effected/cli | dependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/config-file | dependency | updated | ^0.13.1 | ^0.14.0 |
| @effected/engine | dependency | updated | ^0.2.0 | ^0.3.0 |
| @effected/walker | dependency | updated | ^0.14.0 | ^0.15.0 |
| @effected/workspaces | dependency | updated | ^0.30.3 | ^0.31.0 |
| @vitest-agent/engine | dependency | updated | 0.3.2 | 0.4.0 |
| @vitest-agent/sdk | dependency | updated | 5.1.3 | 5.2.0 |
| @vitest-agent/sidecar | dependency | updated | 2.2.3 | 2.2.4 |
| effect | dependency | updated | 4.0.0-rc.118 | ^4.0.0 |
| @effected/env | dependency | added | — | ^0.1.0 |
| @effected/glob | dependency | added | — | ^0.10.0 |

[#539][#539]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#539]: https://github.com/spencerbeggs/vitest-agent/pull/539

## 3.2.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.30.2 | ^0.30.3 |
| @vitest-agent/engine | dependency | updated | 0.3.1 | 0.3.2 |

[#537][#537]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#537]: https://github.com/spencerbeggs/vitest-agent/pull/537

## 3.2.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.3.0 | 0.3.1 |

## 3.2.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.2.11 | 0.3.0 |

## 3.2.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/config-file | dependency | updated | ^0.13.0 | ^0.13.1 |
| @effected/walker | dependency | updated | ^0.13.0 | ^0.14.0 |
| @effected/workspaces | dependency | updated | ^0.30.1 | ^0.30.2 |
| @vitest-agent/engine | dependency | updated | 0.2.10 | 0.2.11 |

[#521][#521]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#521]: https://github.com/spencerbeggs/vitest-agent/pull/521

## 3.2.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.30.0 | ^0.30.1 |
| @vitest-agent/engine | dependency | updated | 0.2.9 | 0.2.10 |

[#519][#519]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#519]: https://github.com/spencerbeggs/vitest-agent/pull/519

## 3.2.2

### Bug Fixes

- Fixes runtime incompatibility with `effect` `4.0.0-rc.118` and the current `@effected` kit. Published `3.2.1` pins `effect`/`@effect/platform-node`/`@effect/sql-sqlite-node` to `4.0.0-rc.117` and older `@effected` package ranges; installed next to a consumer on `rc.118` this fails at import time (for example `ERR_MODULE_NOT_FOUND: effect/process/ChildProcess`). This release moves the dependency range to `4.0.0-rc.118` and the matching `@effected/cli`, `@effected/engine`, and `@effected/workspaces` ranges, and renames every `effect/unstable/*` import to its `effect/*` equivalent to match. No public CLI behavior changes. [#514][#514]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.117 | 4.0.0-rc.118 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.117 | 4.0.0-rc.118 |
| @effected/cli | dependency | updated | ^0.9.0 | ^0.10.0 |
| @effected/engine | dependency | updated | ^0.1.0 | ^0.2.0 |
| @effected/workspaces | dependency | updated | ^0.28.0 | ^0.30.0 |
| @vitest-agent/engine | dependency | updated | 0.2.8 | 0.2.9 |
| @vitest-agent/sdk | dependency | updated | 5.1.2 | 5.1.3 |
| @vitest-agent/sidecar | dependency | updated | 2.2.2 | 2.2.3 |
| effect | dependency | updated | 4.0.0-rc.117 | 4.0.0-rc.118 |
| @effected/config-file | dependency | added | — | ^0.13.0 |
| @effected/walker | dependency | added | — | ^0.13.0 |

[#514][#514]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#514]: https://github.com/spencerbeggs/vitest-agent/pull/514

## 3.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.27.0 | ^0.28.0 |
| @vitest-agent/engine | dependency | updated | 0.2.7 | 0.2.8 |

[#506][#506]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#506]: https://github.com/spencerbeggs/vitest-agent/pull/506

## 3.2.0

### Breaking Changes

- Usage and parse errors now exit with code `64` instead of `1`, matching the BSD `sysexits.h` convention (`EX_USAGE`).
- On a usage error, the help text and the error now both go to stderr and stdout stays empty, so callers that parse stdout (such as the Claude Code hooks piping into `jq`) never receive help text. An explicit `--help` still prints to stdout.
- Platform-level failures are now reported as a single stderr line instead of a multi-line dump. [#502][#502]

### Features

- The CLI now runs on `@effected/cli`'s `CliRuntime.main` and `CliColor`, replacing the previous hand-rolled entry point.
- `--version` now prints `vitest-agent X.Y.Z` (the leading `v` is dropped) and, when launched through the `@vitest-agent/plugin` carrier, appends `  via @vitest-agent/plugin <version> `.
- `main(options?)` accepts a `MainOptions` object for programmatic invocation.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.26.0 | ^0.27.0 |
| @vitest-agent/engine | dependency | updated | 0.2.6 | 0.2.7 |
| @effected/cli | dependency | added | — | ^0.9.0 |
| @effected/engine | dependency | added | — | ^0.1.0 |

[#502][#502]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#502]: https://github.com/spencerbeggs/vitest-agent/pull/502

## 3.1.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.25.0 | ^0.26.0 |
| @vitest-agent/engine | dependency | updated | 0.2.5 | 0.2.6 |

[#497][#497]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#497]: https://github.com/spencerbeggs/vitest-agent/pull/497

## 3.1.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.116 | 4.0.0-rc.117 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.116 | 4.0.0-rc.117 |
| @effected/workspaces | dependency | updated | ^0.24.1 | ^0.25.0 |
| @vitest-agent/engine | dependency | updated | 0.2.4 | 0.2.5 |
| @vitest-agent/sdk | dependency | updated | 5.1.1 | 5.1.2 |
| @vitest-agent/sidecar | dependency | updated | 2.2.1 | 2.2.2 |
| effect | dependency | updated | 4.0.0-rc.116 | 4.0.0-rc.117 |

[#491][#491]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#491]: https://github.com/spencerbeggs/vitest-agent/pull/491

## 3.1.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.24.0 | ^0.24.1 |
| @vitest-agent/engine | dependency | updated | 0.2.3 | 0.2.4 |

[#482][#482]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#482]: https://github.com/spencerbeggs/vitest-agent/pull/482

## 3.1.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.23.0 | ^0.24.0 |
| @vitest-agent/engine | dependency | updated | 0.2.2 | 0.2.3 |

[#480][#480]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#480]: https://github.com/spencerbeggs/vitest-agent/pull/480

## 3.1.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.115 | 4.0.0-rc.116 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.115 | 4.0.0-rc.116 |
| @effected/workspaces | dependency | updated | ^0.22.1 | ^0.23.0 |
| @vitest-agent/engine | dependency | updated | 0.2.1 | 0.2.2 |
| @vitest-agent/sdk | dependency | updated | 5.1.0 | 5.1.1 |
| @vitest-agent/sidecar | dependency | updated | 2.2.0 | 2.2.1 |
| effect | dependency | updated | 4.0.0-rc.115 | 4.0.0-rc.116 |

[#476][#476]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#476]: https://github.com/spencerbeggs/vitest-agent/pull/476

## 3.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.22.0 | ^0.22.1 |
| @vitest-agent/engine | dependency | updated | 0.2.0 | 0.2.1 |

[#470][#470]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#470]: https://github.com/spencerbeggs/vitest-agent/pull/470

## 3.1.0

### Bug Fixes

- fixes pnpm 12 closure issues

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.1.3 | 0.2.0 |
| @vitest-agent/sdk | dependency | updated | 5.0.1 | 5.1.0 |
| @vitest-agent/sidecar | dependency | updated | 2.1.22 | 2.2.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 3.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.1.2 | 0.1.3 |
| @vitest-agent/sdk | dependency | updated | 5.0.0 | 5.0.1 |
| @vitest-agent/sidecar | dependency | updated | 2.1.21 | 2.1.22 |

## 3.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.1.1 | 0.1.2 |
| @vitest-agent/sdk | dependency | updated | 4.0.0 | 5.0.0 |
| @vitest-agent/sidecar | dependency | updated | 2.1.20 | 2.1.21 |

## 3.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/engine | dependency | updated | 0.1.0 | 0.1.1 |

## 3.0.0

### Breaking Changes

#### Internal programs moved to `@vitest-agent/engine`

- `SidecarLive`, `RegisterAgentInput`, `RegisterAgentOutput`, and the `lib/*` hook programs are no longer exported from `@vitest-agent/cli`. They live in `@vitest-agent/engine` — import them from there. The package barrel now exports only `CURRENT_CLI_VERSION`.

#### Environment contract

- The project directory is read from `VITEST_AGENT_PROJECT_DIR`, then `VITEST_AGENT_REPORTER_PROJECT_DIR`, then `CLAUDE_PROJECT_DIR`, falling back to the current working directory.
- Hook path resolution requires `HOME` (or `USERPROFILE` on Windows) to be present in the environment.

### Features

#### `./main` entry point

- `main()` now owns the process — it reads `process.env` and `process.cwd()`, builds the engine's `PlatformLive`, and runs the command tree. `bin.ts` is a shim over it, and the same entry is published at `@vitest-agent/cli/main` so `@vitest-agent/plugin` can ship an identical `vitest-agent` bin.

```ts
import { main } from "@vitest-agent/cli/main";
main();
```

### Bug Fixes

- `vitest-agent --version` reports the real package version instead of `0.0.0`. [#420][#420]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.21.0 | ^0.21.1 |
| @vitest-agent/sdk | dependency | updated | 3.1.2 | 4.0.0 |
| @vitest-agent/sidecar | dependency | updated | 2.1.19 | 2.1.20 |
| @vitest-agent/engine | dependency | added | — | 0.1.0 |

[#420][#420]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#420]: https://github.com/spencerbeggs/vitest-agent/pull/420

## 2.2.19

### Refactoring

- Ported the `vitest-agent` command tree to the PascalCase `effect/unstable/cli` constructors introduced in `effect@4.0.0-rc.113` (`Flag.String`, `Flag.Int`, `Flag.Boolean`, `Flag.Literals`, `Argument.String`). Flag names, defaults, help output, and parsing behaviour are unchanged. [#416][#416]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.112 | 4.0.0-rc.115 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.112 | 4.0.0-rc.115 |
| @effected/workspaces | dependency | updated | ^0.20.3 | ^0.21.0 |
| @vitest-agent/sdk | dependency | updated | 3.1.1 | 3.1.2 |
| @vitest-agent/sidecar | dependency | updated | 2.1.18 | 2.1.19 |
| effect | dependency | updated | 4.0.0-rc.112 | 4.0.0-rc.115 |

[#416][#416]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#416]: https://github.com/spencerbeggs/vitest-agent/pull/416

## 2.2.18

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.20.1 | ^0.20.3 |
| @vitest-agent/sdk | dependency | updated | 3.1.0 | 3.1.1 |
| @vitest-agent/sidecar | dependency | updated | 2.1.17 | 2.1.18 |

[#409][#409]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#409]: https://github.com/spencerbeggs/vitest-agent/pull/409

## 2.2.17

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 3.0.0 | 3.1.0 |
| @vitest-agent/sidecar | dependency | updated | 2.1.16 | 2.1.17 |

## 2.2.16

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.5.1 | 3.0.0 |
| @vitest-agent/sidecar | dependency | updated | 2.1.15 | 2.1.16 |

### Maintenance

- Development-time Vitest pin moved to `5.0.0`. Neither package imports
  Vitest at runtime and neither declares a Vitest peer, so there is no
  change to installed behavior. [#380][#380]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#380]: https://github.com/spencerbeggs/vitest-agent/pull/380

## 2.2.15

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effect/platform-node | dependency | updated | 4.0.0-rc.109 | 4.0.0-rc.112 |
| @effect/sql-sqlite-node | dependency | updated | 4.0.0-rc.109 | 4.0.0-rc.112 |
| @effected/workspaces | dependency | updated | ^0.19.0 | ^0.20.0 |
| @vitest-agent/sdk | dependency | updated | 2.5.0 | 2.5.1 |
| @vitest-agent/sidecar | dependency | updated | 2.1.14 | 2.1.15 |
| effect | dependency | updated | 4.0.0-rc.109 | 4.0.0-rc.112 |

[#377][#377]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#377]: https://github.com/spencerbeggs/vitest-agent/pull/377

## 2.2.14

### Bug Fixes

- `agent check-test-path` now fails open — exits 1 with no verdict — when the workspace's Vitest or Vite config appears to configure a non-default `DiscoverStrategy`, or when the config file can't be found or read at all, instead of confidently rendering a verdict against a discovery layout it doesn't actually understand (#230). [#359][#359]

* `agent record tdd-artifact` gained a `--suite vitest|bats` flag (default `vitest`) so a caller can mark an artifact as coming from a bats run instead of a vitest run — required for `validatePhaseTransition` to accept a bats run-level artifact as evidence (#363). [#366][#366]

- `agent register-agent` now populates `sessions.conversationId`, a column that was never actually set in production, so the cross-session TDD-task lookups it powers were silently going nowhere (#144).
- `agent record tdd-artifact` gained a `--tdd-task-id` escape hatch that bypasses `chat_id` → session → task resolution entirely, for a detached-session environment where neither the parent-session walk nor the conversation-id fallback resolves the right task (#144). [#359][#359]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.18.3 | ^0.19.0 |
| @vitest-agent/sdk | dependency | updated | 2.4.13 | 2.5.0 |
| @vitest-agent/sidecar | dependency | updated | 2.1.13 | 2.1.14 |

[#367][#367]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#359]: https://github.com/spencerbeggs/vitest-agent/pull/359

[#366]: https://github.com/spencerbeggs/vitest-agent/pull/366

[#367]: https://github.com/spencerbeggs/vitest-agent/pull/367

## 2.2.13

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.12 | 2.4.13 |
| @vitest-agent/sidecar | dependency | updated | 2.1.12 | 2.1.13 |

## 2.2.12

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.11 | 2.4.12 |
| @vitest-agent/sidecar | dependency | updated | 2.1.11 | 2.1.12 |

## 2.2.11

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.18.2 | ^0.18.3 |
| @vitest-agent/sdk | dependency | updated | 2.4.10 | 2.4.11 |
| @vitest-agent/sidecar | dependency | updated | 2.1.10 | 2.1.11 |

[#312][#312]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#312]: https://github.com/spencerbeggs/vitest-agent/pull/312

## 2.2.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.18.1 | ^0.18.2 |
| @vitest-agent/sdk | dependency | updated | 2.4.9 | 2.4.10 |
| @vitest-agent/sidecar | dependency | updated | 2.1.9 | 2.1.10 |

[#294][#294]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#294]: https://github.com/spencerbeggs/vitest-agent/pull/294

## 2.2.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/workspaces | dependency | updated | ^0.18.0 | ^0.18.1 |
| @vitest-agent/sdk | dependency | updated | 2.4.8 | 2.4.9 |
| @vitest-agent/sidecar | dependency | updated | 2.1.8 | 2.1.9 |

[#289][#289]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#289]: https://github.com/spencerbeggs/vitest-agent/pull/289

## 2.2.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.7 | 2.4.8 |
| @vitest-agent/sidecar | dependency | updated | 2.1.7 | 2.1.8 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.17.2 | ^0.18.0 | [#284][#284] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#284]: https://github.com/spencerbeggs/vitest-agent/pull/284

## 2.2.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.6 | 2.4.7 |
| @vitest-agent/sidecar | dependency | updated | 2.1.6 | 2.1.7 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.17.1 | ^0.17.2 | [#282][#282] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#282]: https://github.com/spencerbeggs/vitest-agent/pull/282

## 2.2.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.5 | 2.4.6 |
| @vitest-agent/sidecar | dependency | updated | 2.1.5 | 2.1.6 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.17.0 | ^0.17.1 | [#280][#280] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#280]: https://github.com/spencerbeggs/vitest-agent/pull/280

## 2.2.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.4 | 2.4.5 |
| @vitest-agent/sidecar | dependency | updated | 2.1.4 | 2.1.5 |

## 2.2.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.3 | 2.4.4 |
| @vitest-agent/sidecar | dependency | updated | 2.1.3 | 2.1.4 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.16.0 | ^0.17.0 | [#272][#272] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#272]: https://github.com/spencerbeggs/vitest-agent/pull/272

## 2.2.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.2 | 2.4.3 |
| @vitest-agent/sidecar | dependency | updated | 2.1.2 | 2.1.3 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.15.1 | ^0.16.0 | [#267][#267] Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

[#267]: https://github.com/spencerbeggs/vitest-agent/pull/267

## 2.2.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.1 | 2.4.2 |
| @vitest-agent/sidecar | dependency | updated | 2.1.1 | 2.1.2 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.14.2 | ^0.15.1 | [#264][#264] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#264]: https://github.com/spencerbeggs/vitest-agent/pull/264

## 2.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.0 | 2.4.1 |
| @vitest-agent/sidecar | dependency | updated | 2.1.0 | 2.1.1 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.14.0 | ^0.14.2 | [#260][#260] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#260]: https://github.com/spencerbeggs/vitest-agent/pull/260

## 2.2.0

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.3.1 | 2.4.0 |
| @vitest-agent/sidecar | dependency | updated | 2.0.13 | 2.1.0 |

### Maintenance

- Bumps all packages to use `effect@rc.109`

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 2.1.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.3.0 | 2.3.1 |
| @vitest-agent/sidecar | dependency | updated | 2.0.12 | 2.0.13 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.12.0 | ^0.13.0 | [#253][#253] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#253]: https://github.com/spencerbeggs/vitest-agent/pull/253

## 2.1.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.2.1 | 2.3.0 |
| @vitest-agent/sidecar | dependency | updated | 2.0.11 | 2.0.12 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.11.2 | ^0.12.0 | [#249][#249] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#249]: https://github.com/spencerbeggs/vitest-agent/pull/249

## 2.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.2.0 | 2.2.1 |
| @vitest-agent/sidecar | dependency | updated | 2.0.10 | 2.0.11 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | @effected/workspaces | dependency | updated | ^0.11.1 | ^0.11.2 | [#234][#234] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#234]: https://github.com/spencerbeggs/vitest-agent/pull/234

## 2.1.0

### Features

- New `vitest-agent agent check-test-path <path>` subcommand classifies a file path against the test-layout rule (`classifyTestPath` from `@vitest-agent/sdk`) and prints `{ verdict, workspace, suggestedPath }` as JSON.

  Exit `1` means "no verdict was rendered" — not an error, and not the exit-code taxonomy the `agent` sidecar subcommands share. It fires when no workspace contains the path, when the path sits under a directory discovery never walks into, and when a directory between the owning package root and the file declares its own `package.json`, marking an independent unit (a vendored upstream checkout, a fixture package) whose tests belong to a different discovery pass. Nothing is written to stdout in those cases, and callers must fail open.

  Powers the Claude Code plugin's new PreToolUse `test-location` hook, which denies writing a new test file to a location Vitest will never collect. [#228][#228]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.1.0 | 2.2.0 |
| @vitest-agent/sidecar | dependency | updated | 2.0.9 | 2.0.10 |

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#228]: https://github.com/spencerbeggs/vitest-agent/pull/228

## 2.0.17

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.16 | 2.1.0 |
| @vitest-agent/sidecar | dependency | updated | 2.0.8 | 2.0.9 |

## 2.0.16

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.15 | 2.0.16 |
| @vitest-agent/sidecar | dependency | updated | 2.0.7 | 2.0.8 |

## 2.0.15

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.14 | 2.0.15 |
| @vitest-agent/sidecar | dependency | updated | 2.0.6 | 2.0.7 |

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
| @vitest-agent/sidecar | dependency | updated | 2.0.5 | 2.0.6 |

## 2.0.13

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.12 | 2.0.13 |
| @vitest-agent/sidecar | dependency | updated | 2.0.4 | 2.0.5 |

## 2.0.12

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.11 | 2.0.12 |
| @vitest-agent/sidecar | dependency | updated | 2.0.3 | 2.0.4 |

## 2.0.11

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.10 | 2.0.11 |
| @vitest-agent/sidecar | dependency | updated | 2.0.2 | 2.0.3 |

## 2.0.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.9 | 2.0.10 |
| @vitest-agent/sidecar | dependency | updated | 2.0.1 | 2.0.2 |

## 2.0.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.8 | 2.0.9 |
| @vitest-agent/sidecar | dependency | updated | 2.0.0 | 2.0.1 |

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

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.4 | 2.0.5 |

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

- ### Effect v4 + `effect/unstable/cli`
  `@effect/cli` is replaced by the in-core `effect/unstable/cli`. If anything scripts against `@vitest-agent/cli`'s internal Effect Cli constructs: `Options` is now `Flag`, `Args` is now `Argument`, and `ValidationError` is now `CliError`. `Command.run` no longer accepts a `name` option and reads `argv` from the `Stdio` service instead of taking it as an argument.

  The three-command tree (`doctor`, `db`, `agent`) and the exit-code contract of the `vitest-agent` binary itself are unchanged — this is an internal Effect API shape change, not a behavior change to the CLI's shell interface.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.4 | 2.0.0 |
| @vitest-agent/sidecar | dependency | updated | 1.0.2 | 2.0.0 |

- | Dependency | Type | Action | From | To |  |
  | :-- | :-- | :-- | :-- | :-- | --- |
  | @effect/cli | dependency | removed | 0.75.2 | — |  |
  | @effect/cluster | dependency | removed | 0.59.0 | — |  |
  | @effect/experimental | dependency | removed | 0.60.0 | — |  |
  | @effect/platform | dependency | removed | 0.96.3 | — |  |
  | @effect/platform-node | dependency | updated | 0.107.0 | 4.0.0-beta.98 |  |
  | @effect/printer | dependency | removed | 0.49.0 | — |  |
  | @effect/printer-ansi | dependency | removed | 0.49.0 | — |  |
  | @effect/rpc | dependency | removed | 0.75.1 | — |  |
  | @effect/sql | dependency | removed | 0.51.1 | — |  |
  | @effect/sql-sqlite-node | dependency | updated | 0.52.0 | 4.0.0-beta.98 |  |
  | @effect/typeclass | dependency | removed | 0.40.0 | — |  |
  | @effect/workflow | dependency | removed | 0.18.2 | — |  |
  | effect | dependency | updated | 3.22.0 | 4.0.0-beta.98 | [#161][#161] Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

[#161]: https://github.com/spencerbeggs/vitest-agent/pull/161

## 1.0.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.3 | 1.3.4 |

## 1.0.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.2 | 1.3.3 |

## 1.0.6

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

## 1.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.0 | 1.3.1 |

## 1.0.4

### Patch Changes

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.2.0 | 1.3.0 |

## 1.0.3

### Patch Changes

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.1.0 | 1.2.0 |

## 1.0.2

### Dependencies

- [`3e0cfe3`](https://github.com/spencerbeggs/vitest-agent/commit/3e0cfe38157ef21bfe1d817f557914ce79a43885) \| Dependency \| Type \| Action \| From \| To \|
  \| ------------------ \| ------------- \| ------- \| ------- \| ------ \|
  \| @savvy-web/bundler \| devDependency \| updated \| ^0.11.1 \| ^1.0.1 \|

### Maintenance

- [`3e0cfe3`](https://github.com/spencerbeggs/vitest-agent/commit/3e0cfe38157ef21bfe1d817f557914ce79a43885) Removed the cross-package version drift check from the CLI bin entrypoint. The `vitest-agent` CLI no longer compares its version against `@vitest-agent/sdk` at startup and no longer writes a version drift warning to stderr. The `CURRENT_CLI_VERSION` constant remains exported for version introspection.

  | Dependency | Type | Action | From | To |
  | --- | --- | --- | --- | --- |
  | @vitest-agent/sdk | dependency | updated | 1.0.1 | 1.1.0 |
  | @vitest-agent/sidecar | dependency | updated | 1.0.1 | 1.0.2 |

## 1.0.1

### Patch Changes

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.0.0 | 1.0.1 |
| @vitest-agent/sidecar | dependency | updated | 1.0.0 | 1.0.1 |

## 1.0.0

### Features

- [`e509228`](https://github.com/spencerbeggs/vitest-agent/commit/e5092289c0f64446dddc8ad0abc25856d8d08e97) Initial stable release. The `vitest-agent` CLI: a `doctor` command, a `db` command group (`path`, `prune`, `reset`, `query`), and an `agent` namespace for hook-driven plumbing (`triage`, `wrapup`, `record`, `register-agent`, `end-agent`, `inject-env`, `sidecar-path`).

### Patch Changes

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 0.0.0 | 1.0.0 |
| @vitest-agent/sidecar | dependency | updated | 0.0.0 | 1.0.0 |
