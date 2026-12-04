---
"@vitest-agent/mcp": minor
---

## Features

### `run_tests` returns two verdicts

An `ok` result has a new `verdicts` field: `tests` is `passed` or `failed`, and `coverage` is the run's coverage against the project's `coverageTargets`. A missed target never changes `tests`.

- `coverage.status` is `not-evaluated` unless the call passed `coverage: true` with no filter and the project sets targets. `coverage.reason` says which.
- `test_coverage` returns the same verdict as `verdict`, beside `coverage`.
