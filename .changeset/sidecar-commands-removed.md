---
"@vitest-agent/cli": major
---

## Breaking Changes

### `agent inject-env` and `agent sidecar-path` are removed

The two commands served the per-command environment rewrite, which the agent plugin now does itself in a bundled hook. `@vitest-agent/cli` no longer depends on `@vitest-agent/sidecar`, so installing the CLI or `@vitest-agent/plugin` installs no platform binary.

- A hook or script that called `vitest-agent agent inject-env` has nothing to call. Update the agent plugin, whose `attribute-run` hook replaces it.
- `vitest-agent agent sidecar-path` has no replacement: there is no binary to find.
