---
"@vitest-agent/plugin": patch
---

## Maintenance

* The missing coverage provider check resolves packages through `ModuleResolver`, the new name of `ModuleResolution` in `@effected/commands` 0.31.0. The diagnostics it reports are unchanged.
