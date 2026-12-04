---
"@vitest-agent/plugin": major
---

## Breaking Changes

### A run without coverage is recorded

A run with coverage off used to skip the database: no results, no history and no classifications were saved. It is now recorded like any other run, with no coverage rows. Coverage becomes an opt-in run:

```ts
export default defineConfig({
  plugins: [AgentPlugin({ coverageTargets: { lines: 70, functions: 70, branches: 65, statements: 70 } })],
  test: {
    // No `enabled: true`. `vitest run --coverage` turns coverage on for one run.
    coverage: { provider: "v8" },
  },
});
```

- Remove `coverage.enabled: true` from your config and add `--coverage` to the scripts that need coverage, such as `test:coverage` and `ci:coverage`. A config that keeps `enabled: true` still works and collects coverage on every shell run.
- If you set `coverage.enabled: false` to keep a run out of the database, set `AgentPlugin({ persist: false })` or `VITEST_AGENT_PERSIST=0` instead. They are now the only switches.
- The stored settings of a run name a coverage provider only when that run collected coverage, so the `configure` MCP tool's `coverageEnabled` is now true for coverage runs alone.
