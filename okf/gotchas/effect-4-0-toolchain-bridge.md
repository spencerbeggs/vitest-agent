---
type: Gotcha
status: deprecated
title: The lockfile's effect@4.0.7 was a deliberate toolchain bridge, not drift
description: "Retired: the build toolchain left Effect 4.0, the root .pnpmfile.cjs that aliased it back to effect@4.0.7 is deleted, and no override bridge exists; after a kit upgrade pnpm-lock.yaml also holds the previous effect version inside dev tools still on the previous kit release, which is expected, while a second effect copy reaching the workspace's own packages is worth investigating."
resource: ../../pnpm-workspace.yaml
tags: [deps, compat, effect, dx]
stale_after: "2027-01-31T00:00:00Z"
sources:
  - id: pnpm-workspace
    resource: ../../pnpm-workspace.yaml
    title: configDependencies naming @effected/pnpm-plugin-effected
  - id: pnpm-lock
    resource: ../../pnpm-lock.yaml
    title: The lockfile, which holds no effect@4.0.7 entry
  - id: effected-pr-1168
    resource: https://github.com/spencerbeggs/effected/pull/1168
    title: The effected Effect 4.1 round the bridge waited on
generated:
  by: okfit/claude-code
  at: 2026-12-03T05:56:47Z
x-okfit-integrity:
  generated:
    body: b2e35070909e188e
---

# The lockfile's effect@4.0.7 was a deliberate toolchain bridge, not drift

**Deprecated: this trap no longer exists.** The build toolchain
(`@savvy-web/*`, `okfit`, `pluginfinity`) now ships on an `@effected`
release built on Effect 4.1[^effected-pr-1168], so the root `.pnpmfile.cjs`
that aliased it back to `effect@4.0.7` has been deleted. Removing the hook
changed the resolved graph not at all, and `pnpm-lock.yaml` holds no
`effect@4.0.7` entry[^pnpm-lock]: the workspace's own packages and
`@effected/plugin`, which builds them, resolve the `effect` version the
`effected` catalog pins. The catalog itself comes from
`@effected/pnpm-plugin-effected` in `configDependencies`[^pnpm-workspace];
its contract is [Convention: Effect v4
dependencies](../conventions/effect-v4-dependencies.md).

**What this means for a reader now.** A second `effect` version in the
lockfile is not a bridge. After a kit upgrade the previous version stays
in the lockfile inside the closures of published dev tools still on the
previous kit release (okfit, pluginfinity, silk, tsdoctor,
`rolldown-pnpm-config`, `rspress-plugin-api-extractor`); that is
expected and clears as each tool republishes. A second copy reaching one
of the workspace's own packages is real drift (a dependency pinning an
older Effect line, or the catalog not applying), not something to leave
alone; do not restore a `readPackage` hook to paper over either case
without a new Gotcha that says why.

[^effected-pr-1168]: <https://github.com/spencerbeggs/effected/pull/1168>
[^pnpm-lock]: `../../pnpm-lock.yaml`
[^pnpm-workspace]: `../../pnpm-workspace.yaml`
