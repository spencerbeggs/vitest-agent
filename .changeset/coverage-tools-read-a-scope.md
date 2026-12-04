---
"@vitest-agent/mcp": major
---

## Breaking Changes

### `run_tests` drops `scopedNote`

The `ok` result no longer carries `scopedNote`. The reporter no longer skips native thresholds on a filtered run, so the note had nothing left to explain. Read `scope.key` and `scope.repeatable` for what the run covered, and `verdicts.coverage` for the judgment against targets.

## Features

### Coverage tools read one scope

`test_trends`, `test_coverage` and `file_coverage` take an optional `scope`, the key `run_tests` returns in `scope.key`. Without it each answers for the whole workspace.

```json
{ "project": "app", "scope": "tags=!e2e" }
```

`test_trends` also returns `scope`, the key it answered for, and `scopes`, every scope the project has a trend in.
