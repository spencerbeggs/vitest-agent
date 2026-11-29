---
"@vitest-agent/engine": minor
"@vitest-agent/plugin": minor
---

## Features

### Workspace keys follow the repository, not the URL spelling

The `data.db` workspace key derived from a git remote or `package.json#repository` now comes from `@effected/git`'s `GitRemote.identity`, so every URL form of one repository resolves to one `data.db`:

* The port and the user are dropped, so a self-hosted forge's ssh and HTTPS remotes share a key.
* `www.` is dropped before github.com, gitlab.com and bitbucket.org.
* npm's repository shorthand (`owner/name`, `github:owner/name`, `gitlab:`, `bitbucket:`) keys the same repository its git remote does.
* A path is lowercased only on github.com, gitlab.com and bitbucket.org; a self-hosted forge keeps its path's case.
* A local remote (a path or a `file://` URL) falls through to the package name.

Repositories on github.com, gitlab.com and bitbucket.org reached through ordinary HTTPS, ssh or scp URLs keep the key they had. A repository in one of the cases above resolves to a new directory, and its earlier history stays in the old `data.db`. Run `vitest-agent db path` to see the resolved location, and set `projectKey` in `vitest-agent.config.toml` to pin a key.
