---
"@vitest-agent/engine": minor
---

## Features

### Runs record their scope

Migration `0009_run_scope` adds five `scope_*` columns to `test_runs`. Existing full runs are backfilled as the whole-suite scope. An existing partial run keeps an empty scope key, because the filter that narrowed it was never stored.

- `TestRunInput` takes a `scope`, and `getLatestRun` and `getRunsByProject` return it.
- `DataReader.getRunScopes(project)` lists the scopes a project has runs in.
- `getHistory` takes a `scopeKey` and keeps only that scope's repeatable runs.
