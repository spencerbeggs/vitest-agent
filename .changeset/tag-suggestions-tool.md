---
"@vitest-agent/mcp": minor
---

## Features

### `tag_suggestions` ranks the tests that should be tagged slow or flaky

A new read-only tool answers "which tests should be tagged slow?" from recorded runs. Each row carries its evidence.

| List | Holds |
| :-- | :-- |
| `addSlow` | tests whose median duration reaches the threshold and that lack the slow tag, slowest first |
| `addSlowFiles` | files whose tests together run long, with some tests untagged |
| `addFlaky` | tests that failed at or after a pass, or passed only on a retry, and that lack the flaky tag |
| `removeSlow` | tests tagged slow whose every recorded duration is below the threshold, in a file that no longer runs long as a whole |

Inputs are all optional: `project`, `slowThresholdMs` (default 1000), `slowFileThresholdMs` (default 10000), `minRuns` (default 3), `slowTag`, `flakyTag` and `limit` (default 25 rows per list). The tool never edits a test file.
