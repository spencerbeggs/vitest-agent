---
"@vitest-agent/sdk": patch
---

## Maintenance

* Deprecated `canonicalizeGitUrl` and `gitUrlToProjectKey`. vitest-agent no longer keys a repository by them; use `@effected/git`'s `GitRemote.identity`. Both are removed at the next major.
