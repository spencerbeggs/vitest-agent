---
"@vitest-agent/mcp": patch
---

## Bug Fixes

- `run_tests` no longer passes the MCP server's own `NODE_PATH` to the tests it runs. The package-manager shim that launched the server sets `NODE_PATH` to that install's `node_modules`, so a test asserting that a bare specifier does not resolve passed under `vitest run` but failed under `run_tests`. The variable is removed for the run and restored afterwards.
