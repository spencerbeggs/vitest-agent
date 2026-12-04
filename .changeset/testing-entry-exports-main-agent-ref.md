---
"@vitest-agent/engine": patch
---

## Bug Fixes

### `./testing` exports `MainAgentRef`

The `@vitest-agent/engine/testing` entry named the `MainAgentRef` type in its `DataReader` surface without exporting it. It is exported now.
