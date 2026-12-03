---
"@vitest-agent/pnpm-plugin-vitest-agent": major
---

## Breaking Changes

### `catalog:vitest-agent` no longer serves `@vitest-agent/sidecar`

The sidecar package is retired, so the catalog and its `:peers` twin drop the entry. A manifest that still names `@vitest-agent/sidecar` with `catalog:vitest-agent` fails to install.

- Remove the dependency. Nothing replaces it: `@vitest-agent/plugin` no longer uses a platform binary.
