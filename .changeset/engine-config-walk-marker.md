---
"@vitest-agent/engine": patch
---

## Bug Fixes

* The search for `vitest-agent.config.toml` now stops at the repository root when `git` is not on `PATH` too. Before, it walked on to the filesystem root and could read a config file from outside the repository.

## Refactoring

* `ConfigLive` finds the repository root on disk and runs no `git`, so it no longer requires `ChildProcessSpawner`. Code that still provides one keeps working.
* The fallback project name for a recorded session comes from a size-limited read of `package.json`'s `name` field.
