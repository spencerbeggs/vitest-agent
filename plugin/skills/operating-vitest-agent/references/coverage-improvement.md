# Improving coverage

Systematic approach to identifying and covering untested code using
MCP tools.

## Step 1: Identify Coverage Gaps

Use `test_coverage` to see project-wide coverage gaps:

- Files below target with exact uncovered line ranges
- Per-metric values (statements, branches, functions, lines)
- The project's targets, and its native thresholds if it sets any
- `verdict`: whether the project totals meet `coverageTargets`, and which metrics miss

- `baseline`: whether the totals hold the highest totals this scope has recorded
- `source` and `freshness`: the run the numbers came from, and whether files changed after it

For a specific file, use `file_coverage({ filePath: "src/foo.ts" })`
to get per-metric values and uncovered line ranges.

Check `freshness.status` before you read any number. Coverage is collected
only by a coverage run, so the stored result can be older than your edits.
On `stale`, run `run_tests({ coverage: true })` first: uncovered line
ranges from before an edit point at the wrong lines. On `unknown`, compare
`source.timestamp` with when you last changed the file.

## Step 2: Understand Existing Tests

Use `test (action: for_file)({ filePath: "src/foo.ts" })` to find which test
files already cover the source file. Then use
`test (action: get)({ fullName: "Suite > test name" })` to understand
individual test scope and history.

## Step 3: Write Targeted Tests

Focus on the uncovered lines from step 1:

1. Read the source file at the uncovered line ranges
2. Identify untested code paths (branches, error handlers, edge cases)
3. Write tests targeting those specific paths
4. Run with `run_tests({ files: ["path/to/test.ts"] })`

## Step 4: Verify Improvement

1. Run `run_tests({ coverage: true })` with no filter. A filtered run
   leaves the coverage verdict `not-evaluated` and saves no coverage
2. Use `file_coverage` to check the file's updated coverage, and
   `test_coverage` to verify project-wide improvement. Both should now
   report `freshness.status: "fresh"`
3. Use `test_trends` to confirm coverage direction is improving

## Prioritization

Focus on the metrics the coverage verdict lists as missed, and on the
files with the largest gaps. A missed target is a goal to close, not a
failed run. When the project also sets native thresholds, files just
above a threshold come first: a small regression there fails the
build.

## Coverage as a CI status

`vitest-agent coverage check` reads the newest recorded coverage and exits 1
when a total fell below the scope's baseline or a target is missed. It runs
no tests, so a CI job can run it as its own step after `vitest run
--coverage` and report coverage apart from the test result. The baseline
lives in the database. A runner that starts with an empty database
compares the run only with itself. Only the targets can fail the check
there. After a deliberate drop, a person runs
`vitest-agent coverage rebaseline` to accept the current totals. Do not
run it yourself: it refuses in an agent context.

## Recording Progress

Use `note (action: create)` to document:

- Which files you improved and by how much
- Untested paths that were intentionally deferred
- Coverage targets agreed upon with the team
