---
"@vitest-agent/ai-plugins": minor
---

## Features

### A bundled hook attributes shell test runs

The Bash hook that marked a Vitest run with the agent that started it is now a bundled Node hook. It no longer calls the `vitest-agent` CLI or a native sidecar binary.

- A run started by the `tdd-task` agent from the shell is attributed to that agent, with the main agent as its parent.
- The hook ships to Claude Code only. A GitHub Copilot session registers no agent yet, so it has no ids to put in front of a command.
- A run that is not the first command is found: `cd packages/a && pnpm vitest run` is attributed.
- The hook needs `node` on `PATH`. Without it the run is still recorded, attributed to the session's main agent.

## Maintenance

- The `VITEST_AGENT_SIDECAR_BIN` session value is gone, and SessionStart no longer resolves a sidecar binary.
