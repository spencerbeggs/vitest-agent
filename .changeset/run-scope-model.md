---
"@vitest-agent/sdk": minor
---

## Features

### `RunScope` says what a run covered

A new `RunScope` schema records what a run was asked to cover. The project filter and the tag expression are the scope, and `key` is that pair as one string: `all` for the whole suite, else `projects=<a>,<b>;tags=<expression>`. Two runs with the same projects and tag expression have the same key. Any other filter (files, a test name pattern, changed, related, a shard, last-failed, a watch rerun) is listed in `filters` and sets `repeatable` to `false`.

- `makeRunScope`, `runScopeKey`, `isWholeRun` and `formatRunScope` build, identify, test and describe a scope.
- `AgentReport` has a new optional `scope` field, and the hosted `run.json` schema has it too.
