---
"@vitest-agent/engine": major
---

## Breaking Changes

Ported the engine to `@effected/git` 0.36, whose `Git.layer` resolves `FileSystem` and `Path` beside the `ChildProcessSpawner`. `RunContextLive(env)` now requires `FileSystem` and `Path` beside the spawner, `ProjectIdentityLive` requires `Path` (through `CandidateContext`), and `ConfigLive(projectDir)` and `PathResolutionLive(projectDir)` require `ChildProcessSpawner`.

`NodePlatformLayer` (`NodeServices.layer`) supplies all three, so a program that provides it needs no change. A program that provided only `FileSystem` and `Path` to `ConfigLive` or `PathResolutionLive` must now provide a spawner too.

`ConfigLive` no longer probes the context for an optional `Git` or spawner to cap its upward walk. It always asks `Git.repoRoot` for the ceiling. Outside a repository, or with no `git` on `PATH`, the walk still runs to the filesystem root.

## Performance

`RunContextLive`'s `captureRunContext` now reads the branch, `HEAD`, the upstream and whether the work tree is dirty from one `Git.workTreeState` call (`git status --porcelain=v2 --branch`), where it used to make four separate git reads. `captureAgentContext`, which records no dirty flag or upstream, keeps its cheap `rev-parse` reads. The recorded values are unchanged: a detached `HEAD` still records `HEAD`, an unborn branch records no branch and no sha, and a deleted upstream still records its name.
