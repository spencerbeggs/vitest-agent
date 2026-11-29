---
"@vitest-agent/mcp": minor
---

## Features

- A `run_tests` timeout now cancels the run instead of abandoning it, so Vitest ends it as `interrupted` and the tests that finished are saved for the query tools. Before, a timed-out run saved nothing.
- The `{ kind: "timeout" }` result carries a `message` that names the `timeout` parameter and says to scope the run or raise the budget. The `timeout` parameter, the tool description and the `help` text now say the 120 s default suits a scoped run and should be raised for a full suite of a large repo.
- The `help` row for `run_tests` now lists `lastFailed` and says when to pass `projectRoot`.
