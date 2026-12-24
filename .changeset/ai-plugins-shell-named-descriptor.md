---
"@vitest-agent/ai-plugins": patch
---

## Bug Fixes

* A Vitest run written after a named-descriptor redirection, such as `{fd}</dev/null vitest run`, is now attributed to the subagent that started it. The hook's command parser (`@effected/shell` 0.7.0) reads `{fd}<file` as a redirection, where it used to take it for the command's name.
