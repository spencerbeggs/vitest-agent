---
"@vitest-agent/engine": patch
---

## Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/app | dependency | updated | 0.44.0 | 0.45.0 |
| @effected/cli-kit | dependency | updated | 0.39.1 | 0.40.0 |
| @effected/config-file | dependency | updated | 0.39.0 | 0.40.0 |
| @effected/git | dependency | updated | 0.43.0 | 0.44.0 |
| @effected/kit | dependency | updated | 0.21.0 | 0.22.0 |
| @effected/memfs | dependency | updated | 0.32.0 | 0.33.0 |
| @effected/package-json | dependency | updated | 0.35.2 | 0.35.3 |
| @effected/workspaces | dependency | updated | 0.51.2 | 0.52.0 |
| @effected/xdg | dependency | updated | 0.32.0 | 0.33.0 |
| @effected/files | dependency | added | — | 0.13.0 |

## Refactoring

* `ProjectIdentityLive` reads the root `package.json` through `@effected/files`'s `AtomicFile.readFileStringOption`. A missing file is still an absent source, and any other read failure is still a `ProjectIdentitySourceError`
