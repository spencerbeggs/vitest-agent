---
"@vitest-agent/mcp": minor
---

## Features

### Coverage reads say how old they are

`test_coverage` and `file_coverage` return `source` and `freshness` with every coverage result. Coverage is collected only by a coverage run, so a result can be older than the code.

* `source` names the run the numbers came from: `runId`, `timestamp`, `ageSeconds`, `scope`, and `commit`, `branch` and `dirty` when the run recorded them.
* `freshness.status` is `stale` when source files changed after that run, `fresh` when none did, and `unknown` when the run's checkout cannot be compared. A stale result lists the changed files and says to run coverage again.

```json
{
  "source": { "runId": 3069, "timestamp": "2026-12-03T23:54:56.656Z", "ageSeconds": 5400, "scope": "all", "commit": "f39017b" },
  "freshness": { "status": "stale", "changedFiles": ["src/parser.ts"], "changedCount": 1, "note": "1 source file changed after the coverage run. ..." }
}
```

`file_coverage` judges only the file it was asked about.

### `test_coverage` judges the baseline

`test_coverage` returns `baseline`: the totals judged against the highest totals the scope has recorded. `status` is `held`, `regressed` or `no-baseline`.
