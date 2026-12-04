---
type: Invariant
title: Test-path classification — one pure rule for the recommended test layout
description: "classifyTestPath is the single pure rule that judges a path against the recommended test layout. Its verdict is advice and never a statement of what Vitest collects, and null always means no verdict. The CLI's check-test-path command and the test-location hook derive from it and re-implement nothing."
status: stable
tags: [testing]
resource: ../../packages/sdk/src/utils/test-location.ts
sources:
  - id: test-location
    resource: ../../packages/sdk/src/utils/test-location.ts
  - id: test-location-test
    resource: ../../packages/sdk/__test__/test-location.test.ts
  - id: check-test-path
    resource: ../../packages/cli/src/commands/agent.ts
  - id: test-location-hook
    resource: ../../plugin/hooks/pre-tool-use/test-location.sh
  - id: project-discovery-live
    resource: ../../packages/engine/src/layers/ProjectDiscoveryLive.ts
generated:
  by: okfit/claude-code
  at: 2026-12-04T20:59:20Z
x-okfit-integrity:
  generated:
    body: 194f57b2ba8ff321
---

# Test-path classification — one pure rule for the recommended test layout

## Property

`classifyTestPath(workspaces, filePath)` is the one function in the family
that judges a path against the recommended test layout. It answers a
`TestPathVerdict` of `valid`, `excluded` or `invalid`, or `null` when the
rule has nothing to say[^test-location]. Three things hold:

1. **One rule.** `@vitest-agent/cli`'s `agent check-test-path` calls
   `classifyTestPath` directly, and the agent plugin's test-location hook
   calls that command. Neither re-implements the layout
   rule[^check-test-path][^test-location-hook].
2. **The verdict is advice.** It says where a path sits against the
   recommended layout. It says nothing certain about collection: a
   project's own `include` globs decide what Vitest collects, and the rule
   never reads a Vitest config.
3. **`null` is no verdict.** A caller must fail open on `null` and never
   read it as `invalid`.

The rule itself: the recommended layout puts a test file under
`<workspace>/src/**` or `<workspace>/__test__/**`. A helper directory
(`fixtures`, `snapshots` or `utils`) that sits directly under `__test__/`
is `excluded`. A same-named directory nested deeper, such as
`__test__/unit/utils/`, is an ordinary `valid` location. Any other first
segment is `invalid`, with a `suggestedPath` of
`<workspace>/__test__/<basename>`. A path that crosses `node_modules`,
`.git` or `dist`, or that no supplied workspace contains, earns `null`.

Through plugin 6 a second consumer existed: the plugin's discovery walker
built its include globs from the same constants, so the verdict matched
what the default discovery collected. Plugin 7 removed discovery
([Decision 95](../decisions/95-explicit-projects-authored-tags.md)).
Nothing ties the rule to collection any more, which is why the verdict is
advice.

## Mechanism

`classifyTestPath` is pure. It takes the caller's list of `WorkspaceLike`
entries (`{ name, path }`) and the path to classify. It finds the deepest
containing workspace with `findOwningWorkspace`, so a nested package
outranks a repository root that also contains the file. It then inspects
only the path segments relative to that workspace root[^test-location]. If
any segment names a `NON_DISCOVERABLE_DIRS` entry it returns `null`: a
vendored checkout or an installed package carries its own layout, and a
verdict would advise moving someone else's file. Otherwise it inspects the
first segment (`src` is `valid`) or, for `__test__`, only the segment
directly beneath it.

The function takes no filesystem access, so it cannot see a nested
`package.json` that marks an independent unit. `agent check-test-path` is
the caller that adds that probe. It resolves the workspace root with
`findWorkspaceRootSync`, lists the workspace packages, and exits 1 with
empty stdout when there is no verdict: no workspace root, workspace
patterns that cannot be read, no containing workspace, a nested manifest
on the way to the file, or a `null` from the rule. It prints the `{
verdict, workspace, suggestedPath }` JSON only for a real verdict. It does
not read the Vitest config[^check-test-path].

The test-location hook acts on that output. It runs only when a `Write`
creates a new test file, adds a note for an `invalid` verdict, and never
denies[^test-location-hook].

The module's constants have one other consumer. The engine's
`ProjectDiscoveryLive` builds its skip list from
`NON_DISCOVERABLE_DIRS`[^project-discovery-live]. `SRC_DIR`, `TEST_DIR`,
`TEST_HELPER_DIRS` and `TEST_FILE_GLOB_SUFFIX` are used inside the rule
and stay exported.

`packages/sdk/__test__/test-location.test.ts` pins the function. It
exercises `isTestFileName`, `findOwningWorkspace` and `classifyTestPath`
over constructed `WorkspaceLike` lists[^test-location-test].

## What a refactor would have to break

- Checking every intermediate segment for a helper directory, in place of
  only the one directly under `__test__/`, would flip
  `__test__/unit/utils/some.test.ts` from `valid` to `excluded`. That is
  the regression issue 251 named, and the test file's coverage of that
  nesting shape catches it.
- Returning `invalid` for an unowned path, or for a path under
  `node_modules`, would break the distinction between "outside the
  recommended layout" and "no opinion". `check-test-path` would then print
  a verdict for a vendored file, and the hook would advise moving it.
- Re-deriving the layout rule in the hook's bash, or in the CLI command,
  would create a second source of truth. That was the defect of issue 227.
- Making the rule read a Vitest config, or making the hook deny on
  `invalid`, would turn advice back into a claim about collection that the
  rule cannot support. A project with `include: ["e2e/**/*.test.ts"]`
  would have valid files blocked (issue 801).

See [Convention: test layout](../conventions/test-layout.md) for the rule
as contributors follow it, and [Decision
95](../decisions/95-explicit-projects-authored-tags.md) for why the hook
advises.

[^test-location]: `../../packages/sdk/src/utils/test-location.ts`
[^test-location-test]: `../../packages/sdk/__test__/test-location.test.ts`
[^check-test-path]: `../../packages/cli/src/commands/agent.ts`
[^test-location-hook]: `../../plugin/hooks/pre-tool-use/test-location.sh`
[^project-discovery-live]: `../../packages/engine/src/layers/ProjectDiscoveryLive.ts`
