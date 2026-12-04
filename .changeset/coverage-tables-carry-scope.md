---
"@vitest-agent/engine": minor
---

## Features

### Coverage is stored per scope

Migration `0010_coverage_scope` adds a `scope_key` column to `coverage_trends`, `file_coverage` and `coverage_baselines`. Existing rows are backfilled as the whole-workspace scope, `all`.

- `writeCoverage`, `writeTrends` and `writeBaselines` take an optional scope key. Each trend series is one project in one scope, with its own 50-entry window.
- `getTrends`, `getBaselines` and `getCoverage` take an optional scope key and answer for the whole workspace without one.
- `DataReader.getCoverageScopes(project)` lists the scopes a project has a trend in.
- Run retention keeps the newest coverage run of every scope, not only the newest of the project.
