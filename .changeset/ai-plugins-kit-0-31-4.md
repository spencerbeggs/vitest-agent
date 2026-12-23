---
"@vitest-agent/ai-plugins": patch
---

## Maintenance

* The Claude Code build's `attribute-run` hook is rebundled against the @effected kit 0.31.4 and reads only the `scripts` field of the project's `package.json`, with a size limit. Which commands it attributes is unchanged.
