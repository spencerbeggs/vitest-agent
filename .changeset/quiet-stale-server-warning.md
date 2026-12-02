---
"@vitest-agent/ai-plugins": patch
---

## Bug Fixes

The stale MCP server warning (issue #461) now fires only when the install the running server loaded has moved, not on every lockfile change. Before, a lockfile rewrite that moved nothing the server holds still warned. A config-dependency bump or a `git checkout` before any install are two examples.

- The MCP launcher records what the server will load just before it starts it. The record lists `@vitest-agent/plugin`, `@vitest-agent/mcp`, `@vitest-agent/engine`, `vitest` and `vite`, each with its version, its real path and, for a workspace-linked package, its dependency links.
- After an install-like command and on each prompt, the check resolves the same packages again. It warns once when one of them has a new version or a new path, has repointed dependencies, or is gone. The warning names the package and its versions, and tells the agent both symptoms: `reason: "stale-install"`, and every file failing with "Worker forks emitted error".
- A server restart through `/mcp` or `/reload-plugins` now clears the warning by itself. Before, only a new session reset it.
- The hook moved from `hooks/lockfile/check.sh` to `hooks/install-drift/check.sh`. On GitHub Copilot the launcher cannot learn the project, so the check stays silent there.
