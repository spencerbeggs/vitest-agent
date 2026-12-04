# Running Tests via the MCP `run_tests` Tool

## When to use

You want to run the Vitest suite, or part of it, from an agent. `run_tests` returns the structured result, and every query tool then reads the same run. A shell `vitest` run is recorded too, when the project's config loads `AgentPlugin`. Use the shell when it fits better: a flag `run_tests` does not have, or a command the user gave you. A `bats` suite always runs from the shell.

## Scoping a run — there is no `filter` parameter

`run_tests` accepts exactly these inputs:

| Field | Type | Default | Scopes by |
| --- | --- | --- | --- |
| `files` | `string[]` | `[]` | Vitest file patterns: exact paths or globs |
| `project` | `string` | unset | The Vitest **project name** from your config |
| `tags` | `{ all?: string[]; any?: string[]; none?: string[] }` | unset | Vitest tag expression |
| `lastFailed` | `boolean` | `false` | Only the tests that failed in their last run (Vitest 5.1's last-failed results cache) |
| `coverage` | `boolean` | `false` | Not a scope. Collects coverage and judges it against `coverageTargets` |
| `passWithNoTests` | `boolean` | config value | Per-call override of `test.passWithNoTests` |
| `timeout` | `number` (seconds) | `120` | Per-call run budget. The default suits a scoped run; raise it for a full suite of a large repo |
| `projectRoot` | `string` (absolute path) | the server's checkout | The Vitest root for this call. Pass your worktree's absolute path when you work outside the checkout the server started in |

There is **no** `filter` field. Passing one (`run_tests({ filter: "@my/pkg" })`) is rejected with an error naming the unrecognized key and the accepted params — the run does not start. To scope to one package, pass its Vitest project name as `project`; to scope to one file, pass it in `files`. The `ok` result echoes the resolved `scope` (`project`, `files`, `tags`, `lastFailed`) so you can confirm what actually ran.

`scope` also says how the run was recorded. `scope.key` names the slice: `all` for the whole suite, else the project and tag filter, such as `projects=api;tags=not slow`. Two runs with the same `project` and `tags` have the same key, so a tag-filtered run is a slice you can run again and compare. `scope.repeatable` is `false` when `files` or `lastFailed` narrowed the run further. Pass a key as `scope` to `test_history` to read only that slice's runs. Its `scopes[]` lists the keys a project has.

`project` matches the project **name** defined in `vitest.config.ts`, not the npm package name. They often differ — check your config for the actual project name.

`tags` sub-filters AND together (with each other and with `project`/`files`): `all` → `"a and b"`, `any` → `"(a or b)"`, `none` → `"not a and not b"`.

## Return shape

`run_tests` returns one of four variants — discriminate on `kind`:

| `kind` | Fields | Meaning |
| --- | --- | --- |
| `"ok"` | `report`, `verdicts` (`{ tests, coverage }`, below), `classifications` (map of test full-name → `stable`/`new-failure`/`persistent`/`flaky`/`recovered`), `scope` (the resolved `project`/`files`/`tags`/`lastFailed` that actually ran, plus the `key` and `repeatable` it was recorded with), optional `project` | The run completed |
| `"no-match"` | `filter` (the resolved `project`/`files`/`tags`/`resolvedExpression`/`lastFailed`) | A filter was supplied but matched zero tests |
| `"timeout"` | `timeoutSeconds`, `message` | The run exceeded `timeout`. Retry scoped, or with a larger `timeout`. Tests that finished before the budget ran out are saved as an `interrupted` run, so the query tools can read them |
| `"error"` | `message` | The run errored |

A `no-match` is filter-driven: it fires when you supplied a filter and zero tests matched. Treat it as a finding (typo in `project`/`files`?) rather than a pass.

`lastFailed: true` counts as a filter. It reruns only the tests that failed in their last run, read from Vitest's results cache. Vitest throws when nothing is selected, even with `passWithNoTests`; `run_tests` maps that to `no-match`, so "no recorded failures" is a `no-match` and not an error. A project with `cache: false` never records failures, so `lastFailed` always returns `no-match` there. Like any filtered run it is a subset run, so native coverage thresholds are skipped and the coverage verdict is `not-evaluated`.

## Two verdicts: tests and coverage

The `ok` result's `verdicts` field holds the run's two answers:

- `verdicts.tests` is `failed` when a test failed or timed out, or the run raised an unhandled error. Otherwise it is `passed`. Coverage never changes it.
- `verdicts.coverage` judges the run's coverage against the project's `coverageTargets`. Its `status` is `met`, `missed` or `not-evaluated`. On `missed`, `missed` lists each metric with its `target` and `actual`. `filesBelowTarget` counts the files individually below their target, and may be above zero on `met`.

A `missed` coverage verdict never fails the run. Report it beside the test result, as a gap to close, and keep going.

The coverage verdict is `not-evaluated`, with a `reason`, when there is nothing fair to judge:

| `reason` | When |
| --- | --- |
| `scoped` | The run was filtered, so its coverage covers only the files that ran |
| `no-coverage` | The call did not pass `coverage: true` |
| `no-targets` | The project sets no `coverageTargets` |

To get a coverage verdict, call `run_tests({ coverage: true })` with no filter. `test_coverage` returns the same judgment as `verdict` beside `coverage`, for the last run that collected coverage.

## Coverage is recorded per scope

Coverage numbers compare only between runs of the same scope. `run_tests` returns the scope as `scope.key` and says whether a later run can repeat it in `scope.repeatable`.

| The run | What is saved |
| --- | --- |
| No filter | Coverage of the whole workspace, under the key `all` |
| A `project` or `tags` filter | Coverage of that slice, under its own key, with its own trend and baseline |
| Narrowed by `files` or `lastFailed` | The tests. The coverage is returned on the result and not saved |

Read a slice back by passing its key as `scope` to `test_trends`, `test_coverage` or `file_coverage`. Each of them answers for the whole workspace when `scope` is omitted. `test_trends` lists every scope that has a trend in `scopes`.

`report.coverage.scoped` is `true` on a run that was not the whole workspace. Its coverage verdict against targets is `not-evaluated`.

## Native thresholds apply to every coverage run

Native `coverage.thresholds` are an opt-in hard gate, and many projects set none. Vitest measures them against the whole project on every coverage run. A filtered coverage run in a project that sets them fails that check. Collect coverage on an unfiltered run in such a project.

## Coverage is an opt-in run

A `run_tests` call collects coverage only when you pass `coverage: true`. The project's own `coverage.enabled` is not inherited.

- A run without it records the tests and no coverage. It is faster to run and to save.
- Pass `coverage: true` on an unfiltered run when you want coverage to read back with `test_coverage` or `file_coverage`. Those tools answer from the last run that collected coverage.
- Coverage from a filtered run covers only the files that ran. Its coverage verdict is `not-evaluated`.
- In the shell, the same choice is `vitest run --coverage`. The convention is a `test` script without coverage, and `test:coverage` and `ci:coverage` scripts with it.

## Stray console output — `report.consoleLeaks`

When the run produces stray `console.*` output, the `report` object on an
`"ok"` result carries an optional `consoleLeaks` field. It is omitted
entirely when the run produced no user console output.

Shape:

- `total` — total stray console writes across the run
- `byFile` — one entry per file that produced writes:
  - `file` — the test file path
  - `stdout` — writes to stdout-class streams (`log`, `info`, `debug`)
  - `stderr` — writes to stderr-class streams (`error`, `warn`)
  - `tests` (optional) — test names where writes were attributed
  - `sample` (optional) — truncated excerpt of the first write in this file
- `truncated` (optional) — `true` when `byFile` was capped
- `fromFailingTests` (optional) — `{ total, files }` summarizing console
  writes logged inside FAILING tests

`total` and `byFile` count only writes from tests that did **not** fail —
that is the actionable leak signal. Writes logged inside a failing test are
excluded from `total`/`byFile` and instead summarized in
`fromFailingTests`. Some assertion libraries and loggers route failure
output through `console.*`, and that output is not a leak. `consoleLeaks`
is omitted when the run produced no console output at all. A run whose only
console output came from failing tests returns `{ total: 0, byFile: [],
fromFailingTests }`.

Use `byFile[].file` to locate which files to investigate and `sample` to
find the call site, without dumping full log content into agent context.
Read the two buckets from `structuredContent` — Claude Code forwards only
`structuredContent` to the model when present, so there is no result text to
fall back to. `report.consoleLeaks.total > 0` means real leaks from passing
tests; `report.consoleLeaks.fromFailingTests` counts output from failing
tests, which is not a leak.

### Console-output visibility by surface

| Surface | Sees stray `console.*` | Per-test attribution |
| --- | --- | --- |
| `run_tests` (MCP) | yes — `consoleLeaks` signal (counts + sample) | per file, per test where resolvable |
| Human at a TTY | yes — Vitest's own `stdout \|` / `stderr \|` lines | yes (TTY only) |
| Piped shell (default) | no — agent-shaped summary suppresses it | n/a |
| Piped shell + `VITEST_AGENT_CONSOLE=passthrough` | yes — raw passthrough | no (raw, unlabeled) |

### `VITEST_AGENT_CONSOLE` — CLI escape hatch

To see raw console output for a file that `consoleLeaks` flagged, run
Vitest directly on the CLI with the override set:

```bash
VITEST_AGENT_CONSOLE=passthrough pnpm test
```

This overrides the plugin's resolved console mode for the active executor, and Vitest's own reporters then print console output unfiltered. Each executor accepts its own set of modes:

| Executor | Accepted modes |
| --- | --- |
| `human` | `passthrough`, `silent`, `stream`, `agent` |
| `agent` | `passthrough`, `silent`, `agent` |
| `ci` | `passthrough`, `silent`, `ci-annotations` |

A value the active executor does not accept is ignored, with one line on stderr that starts `[vitest-agent:plugin] ignoring VITEST_AGENT_CONSOLE=` and names the accepted modes. The plugin then uses that executor's default.

The override changes only what is printed. `console.log` inside a test is swallowed in every mode but `passthrough`, so read a value out of a probe test with an assertion, not with `console.log`.

## See also

- The facts that save the most time are in this skill's `SKILL.md`.
- <https://vitest-agent.dev/guide/console-modes> — the full console-mode matrix.
- <https://vitest-agent.dev/guide/operating-as-an-agent> — this skill's content, written for a human.
