---
"@vitest-agent/pnpm-plugin-vitest-agent": patch
---

## Dependencies

The shipped `pnpmfile.mjs` is now built with `rolldown-pnpm-config` 4, which is bundled into it. The catalogs it serves (`vitest-agent`, `vitest` and their `:peers` twins), `publicHoistPattern` and `minimumReleaseAgeExclude` are unchanged.

| Dependency | Type | Action | From | To |
| :--- | :--- | :--- | :--- | :--- |
| rolldown-pnpm-config | devDependency | updated | 3.2.1 | 4.1.0 |
