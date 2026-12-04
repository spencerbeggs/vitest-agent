---
"@vitest-agent/mcp": minor
---

## Features

### The tools report and filter by run scope

- `run_tests`: `scope` in an `ok` result has two new fields. `key` names the slice the run was recorded under, and `repeatable` is `false` when `files` or `lastFailed` narrowed it.
- `test_status`: each entry carries the `scope` of the project's latest run.
- `test_history`: a new `scope` input takes a scope key and keeps only that scope's runs. The result lists the project's scopes in `scopes`.
