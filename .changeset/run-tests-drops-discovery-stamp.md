---
"@vitest-agent/mcp": major
---

## Breaking Changes

`run_tests` no longer returns `discoveryLastScannedAt` on its `ok` result. The field reported the last scan of `AgentPlugin.discover()`, which `@vitest-agent/plugin` 7 removes. Stop reading it: the result carries no replacement, and a test count no longer depends on a discovery scan.
