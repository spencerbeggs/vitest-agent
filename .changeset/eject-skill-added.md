---
"@vitest-agent/ai-plugins": minor
---

## Features

* New user-invoked `/vitest-agent:eject` skill, on both Claude Code and GitHub Copilot, that migrates a Vitest config off `AgentPlugin.discover()` to explicit projects and authored tags
* The skill then makes the other changes plugin 7 needs: coverage level presets become numbers, coverage becomes an opt-in run, and the sidecar dependency and its commands are removed

## Documentation

* The `setup` skill writes a plain `defineConfig` with `AgentPlugin.TAGS` and no longer emits `AgentPlugin.discover()`
* The `configure` skill no longer lists `discoverStrategy`
