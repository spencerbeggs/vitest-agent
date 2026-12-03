---
"@vitest-agent/plugin": minor
---

## Features

### A run is attributed by its host session when no agent is named

A Vitest run started from an agent's shell is now attributed to that session's main agent even when the shell carries no `VITEST_AGENT_AGENT_ID`. The reporter reads the host's own session variable, `CLAUDE_CODE_SESSION_ID` on Claude Code or `COPILOT_AGENT_SESSION_ID` on GitHub Copilot CLI, and looks up the agent registered for it.

- `VITEST_AGENT_AGENT_ID` still wins when it is set.
- A session with no registered agent, and a run outside an agent host, are recorded as `system`, as before.

### No platform binary is installed

`@vitest-agent/plugin` no longer brings `@vitest-agent/sidecar` and its per-platform binary into an install.
