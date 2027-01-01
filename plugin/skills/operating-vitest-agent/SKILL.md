---
name: operating-vitest-agent
description: >-
  Use when driving a project through the vitest-agent MCP tools: scoping `run_tests`, a run that times out, a git
  worktree, a subset run, coverage targets and verdicts, `consoleLeaks`, narrowing `test_history`, diagnosing a failing or
  flaky test, or raising coverage.
---

# Operating vitest-agent as an Agent

Read this first when you drive a project that uses `@vitest-agent/*`. The body holds the facts that otherwise cost trial and error. Read a page from the table when its moment arrives.

## Which page to read

| When you are | Read |
| :-- | :-- |
| Scoping a run, reading the return shape and its `verdicts`, or asking why a subset run skipped coverage thresholds or what `consoleLeaks` means | [Running tests](references/running-tests.md) |
| Diagnosing a failing, flaky or persistent test | [Debugging a failure](references/debugging.md) |
| Raising coverage, targeting uncovered lines, or closing the gap to a target | [Improving coverage](references/coverage-improvement.md) |
| Reading the console-mode matrix as prose | <https://vitest-agent.dev/guide/console-modes> |

## The facts that save the most time

1. **A shell `vitest` run and `run_tests` are both recorded.** Either works,
   when the project's config loads `AgentPlugin`, and every query tool reads
   the run back. `run_tests` also returns the structured result, so nothing
   has to be parsed from output. Inside the `tdd-task` agent, prefer
   `run_tests`: from the shell, only
   the last Vitest run of a command counts as phase evidence, and a run in
   the background counts as none.
   - **Coverage is an opt-in run.** A `run_tests` call collects coverage only
     with `coverage: true`. Ask for it on an unfiltered run, when you want
     coverage to read back. Every other run records tests only and is faster.
2. **`run_tests` has no `filter` parameter.** Scope with `project` (the Vitest
   project name), `files` (globs), or `tags`. An unknown key like `filter` is
   rejected with an error naming the offending key and the accepted params —
   fix the call and re-run. The `ok` result echoes the resolved `scope`
   (`project`, `files`, `tags`) so you can confirm what actually ran.
3. **Scope every run you can; give a full-suite run a bigger `timeout`.**
   `run_tests` stops after `timeout` seconds (default `120`) and returns
   `{ kind: "timeout", timeoutSeconds }`. That is the budget running out, not
   a hung server or a missing feature. A full run of a large monorepo
   (hundreds of test files) does not fit in 120 s. While iterating, pass
   `files` or `project`. When you need the whole suite, size the budget:
   `run_tests({ timeout: 900 })`. After a timeout, retry once with a narrower
   scope or a larger `timeout`; do not report it as a bug.
4. **Every checkout of a repo shares one database; in a worktree, pass
   `projectRoot`.** The database is keyed to the repository, not the
   checkout, so the primary checkout and all its git worktrees write the same
   `data.db` by design. Each run records the worktree and branch it came from,
   and `test_history` defaults to your own worktree; the other query tools
   (`test_status`, `triage_brief`, `test_overview`, ...) still show every
   checkout's runs. A row your worktree never produced does not mean the
   server opened the wrong database. The server's Vitest root is fixed at the
   checkout it started in, so a `run_tests` call from a sibling worktree is
   refused with `{ kind: "error" }` naming both trees. Pass your worktree's
   absolute path, `run_tests({ projectRoot: "/abs/path/to/worktree", files:
   [...] })`, and check the `projectRoot` the result echoes.
5. **Narrow `test_history` with `testName` or `modulePath`.** A call with only
   `project` returns a capped page of every test in the project with its
   stored runs, which buries the one test you care about. Pass
   `testName: "<fullName>"` for one test or `modulePath` for one file. `limit`
   trims runs per test (at most 10 are stored), not the number of tests.
6. **Coverage is a verdict of its own and never fails a run.** The `ok`
   result carries `verdicts: { tests, coverage }`. `tests` is `passed` or
   `failed`. `coverage` judges the run's coverage against the project's
   `coverageTargets`: `met`, `missed` or `not-evaluated`.
   - A `missed` coverage verdict is a signal, not a failure. Report it
     beside the test result. The run is not red.
   - The coverage verdict is `not-evaluated` for a filtered run (`reason:
     "scoped"`), a run without `coverage: true` (`"no-coverage"`), and a
     project with no targets (`"no-targets"`).
   - Native `coverage.thresholds`, when a project sets them, are a hard
     gate on every coverage run. A filtered coverage run in such a project
     fails Vitest's own check, because its totals are lower than a whole
     run's.
   - Coverage is saved per scope. A `project` or `tags` slice has its own
     trend and baseline, read back by passing the run's `scope.key` as
     `scope` to `test_trends`, `test_coverage` or `file_coverage`. A run
     narrowed by `files` or `lastFailed` returns its coverage and saves none
     of it.
   - Coverage read back can be old, because only a coverage run refreshes
     it. `test_coverage` and `file_coverage` return `source` (the run the
     numbers came from: its time, age, commit and scope) and `freshness`.
     When `freshness.status` is `stale`, files changed after that run: run
     `run_tests` with `coverage: true` in the same scope before you act on
     the numbers or the uncovered lines.
   - `test_coverage` also returns `baseline`: the totals judged against the
     highest totals the scope has recorded. `regressed` means coverage
     dropped. It is a signal, like the targets verdict.
7. **Concurrent runs each get their own coverage directory.** Every
   `run_tests` call writes coverage to its own temporary directory. A plain
   `vitest run` does the same for the `agent` executor only: a human's
   `./coverage` output and CI's configured directory are never moved.
   - `VITEST_AGENT_COVERAGE_DIR_ISOLATION=off|0|false` turns isolation off.
     Two runs then share `coverage.reportsDirectory` and can delete each
     other's `coverage/.tmp` mid-run.
   - `VITEST_AGENT_COVERAGE_DIR=<path>` pins one directory as given, with no
     temporary directory and no cleanup. An orchestrator running several
     agents can point each at a directory it collects afterwards.
   - Stored coverage (`file_coverage`, trends) is the same either
     way. It is read from the in-memory coverage map, never from the report
     on disk.
8. **Stray `console.*` is surfaced by `run_tests` as a signal, not raw logs.**
   The `ok` result's `report.consoleLeaks` field lists writes by file with
   counts, optional per-test attribution, and a truncated sample. `total` /
   `byFile` count only writes from tests that did NOT fail — writes logged
   inside a failing test are excluded from the leak signal and summarized
   separately in `fromFailingTests`, so a red run whose assertion failures
   route through a console-backed logger doesn't look like a leaking green
   run. `run_tests` still null-routes Vitest's stdout; the signal captures
   what was printed without forwarding raw log lines into agent context. To
   see the raw output for a flagged file, run Vitest on the CLI:
   `VITEST_AGENT_CONSOLE=passthrough pnpm test`. Details in
   [references/running-tests.md](references/running-tests.md).
9. **Session attribution is recovered for you.** The SessionStart hook writes
   the `VITEST_AGENT_*` identity variables and the server reads them. Never
   set them by hand. The variables you might set are:
   - `VITEST_REPORTER_LOG_LEVEL` and `VITEST_REPORTER_LOG_FILE`, for the
     diagnostic logger, which is separate from the console reporter.
   - `NO_COLOR`, which turns off ANSI color in rendered output.
   - `VITEST_AGENT_CONSOLE=<mode>`, which overrides the console mode on a CLI
     `vitest` run. [Running tests](references/running-tests.md) lists the
     modes each executor accepts.
   - `console.log` inside a test is swallowed in every mode but
     `passthrough`. **To read a value out of a probe test, use an assertion
     (`expect(...)`), not `console.log`.**
10. **Stale counts mean tests were not re-run**, not a warm cache. Discovery
   re-walks per Vitest run; the MCP serves counts from the database.
11. **Some "leaks" are guardrail tests** that assert on their own output. Do not
   silence output a test captures and `expect`s on.
12. **Restart the MCP server after upgrading or rebuilding `@vitest-agent/*`.**
   The server is long-lived and runs Vitest in-process, so it keeps the
   modules it loaded at startup. After an upgrade, or after rebuilding
   `engine` or `plugin` in a vitest-agent checkout, restart the vitest-agent
   MCP server before the next `run_tests`. Otherwise the run mixes old and new
   modules and fails with an ESM link error such as `does not provide an
   export named ...`.

## Results that lie

- Judge a run by the collected count, never by `0 failed` alone. When
  `collectedModules` is known and nonzero, the totals line carries
  `across N files` — a lower N than you expected means files failed to
  load or were never collected, not that fewer tests existed.
- `0 tests collected` is a warning, not a pass. The agent-facing render
  says so explicitly: *"0 tests collected. A zero-test run usually means
  a wrong working directory, a filter that matched nothing, or a
  load-time error — verify before trusting it."*
- A suite or hook error, such as an `afterAll` throw, fails the report, and
  so does a file that fails to load. `failedFiles` is then non-empty and
  `reason` is `"failed"`, even when every `it` block passed.
- Each project's `test_runs.reason` comes from that project's own report.
  One failing project does not mark the others failed in a `triage_brief`.
  `"interrupted"` is the exception: a killed run is interrupted for every
  project.
- If stderr shows `vitest-agent: persistence failed — results above
  were rendered but NOT recorded: <error>`, the rendered output you're
  looking at is real but nothing reached SQLite for that run —
  `test_status` / `test_history` will not reflect it until the next
  successful run.
- Always invoke vitest from the absolute repo root in the same command
  (`cd /abs/repo && pnpm vitest run --project …`) — a `cd` for one tool
  silently poisons the next command's project filter.
- Never pipe a vitest invocation whose exit code you intend to read
  (`vitest run … | tail` reports tail's exit code, always 0). Use
  `run_tests`' structured return, or the JSON reporter's `outputFile`,
  for machine-readable results.
