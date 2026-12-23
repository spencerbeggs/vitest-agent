---
"@vitest-agent/ai-plugins": patch
---

## Bug Fixes

* The `UserPromptSubmit` hook no longer times out after 5 seconds on a busy machine. It started the `vitest-agent` CLI twice for every prompt. The prompt is now recorded in the background, and the CLI runs in the foreground only for a prompt that asks about a failing test.
