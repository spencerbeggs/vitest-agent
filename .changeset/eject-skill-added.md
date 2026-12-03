---
"@vitest-agent/ai-plugins": minor
---

## Features

* New user-invoked `/vitest-agent:eject` skill, on both Claude Code and GitHub Copilot, that migrates a Vitest config off `AgentPlugin.discover()` to explicit projects and authored tags

## Documentation

* The `setup` skill writes a plain `defineConfig` with `AgentPlugin.TAGS` and no longer emits `AgentPlugin.discover()`
* The `configure` skill no longer lists `discoverStrategy`
