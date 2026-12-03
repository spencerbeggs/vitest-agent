---
type: Convention
title: Root prepare stays husky-only — never a build step
description: "Root package.json's prepare script must remain \"husky\" alone: a build step there makes every install, a frozen-lockfile CI install included, depend on a full workspace build succeeding; the case that forced the rule was the since-retired sidecar's cross-compiled win32 SEA binary, which broke installs on non-Windows hosts."
tags: [ci, deps, dx]
status: stable
stale_after: 2027-03-13T00:00:00Z
sources:
  - id: root-package-json
    resource: ../../package.json
    title: Root package.json scripts.prepare
  - id: sidecar-win32-package-json
    resource: https://github.com/spencerbeggs/vitest-agent/blob/36da863fa4e74a02de78aa58e97eb6c0a9138a1b/packages/sidecar-win32-x64/package.json
    title: "sidecar-win32-x64's os/cpu restriction and its own build script (retired in issue 815)"
  - id: sidecar-win32-build
    resource: https://github.com/spencerbeggs/vitest-agent/blob/36da863fa4e74a02de78aa58e97eb6c0a9138a1b/packages/sidecar-win32-x64/effected.toml
    title: "sidecar-win32-x64's exe-mode SEA build config (retired in issue 815)"
  - id: owner-note
    resource: "conversation with the repository owner"
    author: "human:spencer@beg.gs"
    last_modified: 2026-09-13T00:00:00Z
    title: Why the build step was removed from root prepare
generated:
  by: okfit/claude-code
  at: 2026-12-03T23:22:56Z
x-okfit-integrity:
  generated:
    body: 12cee3345c581c96
---

# Root prepare stays husky-only — never a build step

## `scripts.prepare` at the workspace root is `"husky"`, and only `"husky"`

Root `package.json`'s `prepare` script is `"husky"`[^root-package-json] —
nothing else. `prepare` runs on a plain local `pnpm install` with no
arguments, which is exactly the path a frozen-lockfile CI install and every
contributor's first checkout take. Keep it to the one line that installs the
Husky git hooks; do not fold a build step, a codegen step, or any other
workspace-wide command into it, even temporarily.

## Why: an install must not depend on a build

A workspace-wide `build` in the root `prepare` runs on every install, on
whatever single host runs it. A build failure then aborts the whole
`pnpm install`, and a frozen-lockfile install, the one a CI runner or a
fresh clone performs after its cache is cleared, has no cached artifact
to fall back to. A build that is merely slow makes every install slow.

The case that forced this rule was the sidecar. Four `packages/sidecar-*`
packages each built a platform-restricted Node Single Executable
Application binary (for example, `sidecar-win32-x64` declared `os:
["win32"], cpu: ["x64"]`[^sidecar-win32-package-json] and built through
the `[package.build.exe]` table of its `effected.toml`[^sidecar-win32-build]).
A build from `prepare` cross-compiled all four, and the win32 target could
not obtain its Windows Node runtime archive on a Linux or macOS host, so
the install failed outright[^owner-note]. Those packages were deleted in
issue 815 ([Decision 90](../decisions/90-bash-run-attribution.md)). The
rule stays because the general failure mode does not depend on them.

## If a package needs its own build on install, that build stays scoped to that package

Do not solve "a package is not built yet" by adding a build step to the
root `prepare`. A package that genuinely needs a fresh build the moment its
own dependencies resolve declares that in its own lifecycle scripts,
scoped to itself, not by making every install of the whole workspace
responsible for building everything. Verify a change to this rule against
`jq .scripts.prepare package.json` before assuming it holds; a build step
landing back in the root `prepare` script is the regression this
convention exists to catch.

## Related concepts

- [modules/sidecar.md](../modules/sidecar.md) documents the retired sidecar
  module and its four platform sub-packages, including their build shape.
- [modules/workspace.md](../modules/workspace.md) documents the workspace
  root's own tooling and lifecycle scripts.

[^root-package-json]: ../../package.json
[^sidecar-win32-package-json]: <https://github.com/spencerbeggs/vitest-agent/blob/36da863fa4e74a02de78aa58e97eb6c0a9138a1b/packages/sidecar-win32-x64/package.json>
[^sidecar-win32-build]: <https://github.com/spencerbeggs/vitest-agent/blob/36da863fa4e74a02de78aa58e97eb6c0a9138a1b/packages/sidecar-win32-x64/effected.toml>
[^owner-note]: conversation with the repository owner
