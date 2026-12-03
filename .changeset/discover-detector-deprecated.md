---
"@vitest-agent/sdk": patch
---

## Maintenance

* `detectNonDefaultDiscoverStrategy` is deprecated. `DiscoverStrategy` and `AgentPlugin.discover()` were removed in `@vitest-agent/plugin` 7, so no config carries the markers it looks for. It will be removed in the next major.

## Documentation

* `classifyTestPath` and `TestPathVerdict` are documented as a verdict against the recommended layout, not a statement of what Vitest collects
