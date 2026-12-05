---
"@vitest-agent/mcp": patch
---

## Maintenance

### The TDD goal and behavior envelopes declare their success shape to the current kit

The `tdd_goal` and `tdd_behavior` result schemas now pass the kit's `successWithoutOk` option, because their `get` members answer `found` rather than `ok: true`. The current `@effected/mcp-kit` rejects such an envelope unless it says so. The served output schemas and every tool result are unchanged.
