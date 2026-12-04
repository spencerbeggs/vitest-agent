# Improving coverage

Systematic approach to identifying and covering untested code using
MCP tools.

## Step 1: Identify Coverage Gaps

Use `test_coverage` to see project-wide coverage gaps:

- Files below target with exact uncovered line ranges
- Per-metric values (statements, branches, functions, lines)
- The project's targets, and its native thresholds if it sets any
- `verdict`: whether the project totals meet `coverageTargets`, and which metrics miss

For a specific file, use `file_coverage({ filePath: "src/foo.ts" })`
to get per-metric values and uncovered line ranges.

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

1. Use `file_coverage` to check the file's updated coverage
2. Run `run_tests({ coverage: true })` with no filter, then use
   `test_coverage` to verify project-wide improvement. A filtered run
   leaves the coverage verdict `not-evaluated`
3. Use `test_trends` to confirm coverage direction is improving

## Prioritization

Focus on the metrics the coverage verdict lists as missed, and on the
files with the largest gaps. A missed target is a goal to close, not a
failed run. When the project also sets native thresholds, files just
above a threshold come first: a small regression there fails the
build.

## Recording Progress

Use `note (action: create)` to document:

- Which files you improved and by how much
- Untested paths that were intentionally deferred
- Coverage targets agreed upon with the team
