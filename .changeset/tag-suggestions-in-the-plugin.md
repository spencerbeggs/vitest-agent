---
"@vitest-agent/ai-plugins": minor
---

## Features

### The agent plugin knows the `tag_suggestions` tool

The tool runs without a permission prompt, as the other read-only tools do. The `test-discovery` skill points to it for deciding which tests belong under `slow` or `flaky`.
