---
"@vitest-agent/ai-plugins": patch
---

## Bug Fixes

* Hooks now find the `vitest-agent` CLI from a subdirectory of the project, so turns, test runs and TDD artifacts are still recorded when the session or a subagent has changed directory
