---
"@vitest-agent/mcp": minor
---

## Features

### `test_history` reports the tests that failed in CI

The result gains a `ci` object, built from the run records `vitest-agent db import` has loaded. It is `null` until a CI record is imported for the project.

| Field | Holds |
| :-- | :-- |
| `runs`, `failedRuns` | imported CI runs of the project, and how many failed |
| `firstRun`, `lastRun`, `lastRunCommit`, `lastRunRef` | the window the records cover |
| `tests` | each test that failed, with `failedRuns`, `failedInLatestRun`, and the time, commit, ref and error message of its newest failure |

`testName`, `modulePath` and `maxTests` narrow `ci.tests` as they narrow the rest of the result. A run record lists failures only, so a test missing from the list did not fail in any imported run. Imported runs change no other field of any tool.
