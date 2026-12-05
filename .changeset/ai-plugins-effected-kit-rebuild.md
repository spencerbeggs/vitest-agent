---
"@vitest-agent/ai-plugins": patch
---

## Maintenance

### The Claude Code attribution hook is rebuilt on the current kit

The bundled PreToolUse hook `hooks/pre-tool-use/attribute-run.mjs` is rebuilt with pluginfinity 0.8.0 and the current `@effected` kit release. The hook behaves the same. The kit code it bundles now masks credentials in git config keys and uses the kit's new `effected.<package>.*` span names.

## Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @pluginfinity/hooks | devDependency | updated | ^0.7.4 | ^0.8.0 |
| pluginfinity | devDependency | updated | ^0.7.4 | ^0.8.0 |
