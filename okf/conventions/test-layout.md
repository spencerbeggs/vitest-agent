---
type: Convention
title: Test layout — flat __test__ directories, explicit projects, and authored kind tags
description: "Put a test under its package's __test__/, list every package as a project in the root vitest.config.ts, and state a test's kind with an @module-tag line. A test that spawns a process must carry @module-tag e2e or it times out in CI. The src/ and __test__/ layout rule is advice: a project's include globs decide what Vitest collects."
tags: [testing, dx]
status: stable
stale_after: 2027-03-13T00:00:00Z
sources:
  - id: test-location
    resource: ../../packages/sdk/src/utils/test-location.ts
    title: classifyTestPath and the layout constants
  - id: tag-presets
    resource: ../../packages/plugin/src/utils/tag-presets.ts
    title: The unit, int and e2e tag definitions behind AgentPlugin.TAGS
  - id: vitest-config
    resource: ../../vitest.config.ts
    title: Root vitest.config.ts — the explicit project list and test.tags
  - id: check-test-path
    resource: ../../packages/cli/src/commands/agent.ts
    title: "`vitest-agent agent check-test-path` subcommand"
  - id: test-location-hook
    resource: ../../plugin/hooks/pre-tool-use/test-location.sh
    title: The test-location hook, which adds a note and never denies
generated:
  by: okfit/claude-code
  at: 2026-12-04T20:59:20Z
x-okfit-integrity:
  generated:
    body: 9391caa9fa1c0704
---

# Test layout — flat __test__ directories, explicit projects, and authored kind tags

## Put a test file under its package's `__test__/`

In this repository a package's tests live in `packages/<name>/__test__/`,
flat. The root `vitest.config.ts` builds each project with
`packageProject(name, dir)`, whose `include` is
`<dir>/__test__/**/*.{test,spec}.{ts,tsx}`[^vitest-config]. A test file
anywhere else in a package is not collected, because no project's
`include` matches it. The one exception is `playground`, which keeps its
tests beside the source they exercise and overrides `include` to
`playground/src/**`.

## Add a project line for a new package

The root config lists its projects explicitly, one `packageProject` call
per workspace package[^vitest-config]. Nothing discovers a package. When
you add a package with tests, add its line to the `projects` array. Then
run `vitest list --project <name>` and check that its files appear.

## Only `fixtures/`, `snapshots/`, and `utils/` directly under `__test__/` are excluded

Each project excludes `<dir>/__test__/{fixtures,snapshots,utils}/**`, and
restates Vitest's default excludes because a custom `exclude` replaces
them[^vitest-config]. The exclusion is anchored at the test root. A suite at
`__test__/fixtures/foo.test.ts` is not collected. A suite at
`__test__/unit/utils/foo.test.ts` is an ordinary test, because `utils`
there is not the directory directly under `__test__/` (issue 251). Put
support files, and test files a fixture runs for itself, in one of the
three helper directories.

## State a test's kind with `@module-tag`, and keep the filename suffix

Test kind is an authored tag. Nothing tags a file by its name. Put the tag
in the comment at the top of the file:

```ts
/**
 * @module-tag e2e
 */
```

Name a file `*.e2e.test.ts` and give it `@module-tag e2e`. Name a file
`*.int.test.ts` and give it `@module-tag int`. Leave a unit test
untagged. The suffix is a naming convention that tells a reader the kind.
The tag is what Vitest acts on. Write both.

The root config spreads `AgentPlugin.TAGS` into `test.tags`, which defines
`unit`, `int` (60 s timeout) and `e2e` (120 s timeout, 2 retries in
CI)[^tag-presets]. Filter a run by kind with Vitest's tag expression, for
example `--tags-filter "int"`, and by package with `--project`.

## Tag anything that spawns a process `e2e`

A test that spawns a process, or runs Vitest in-process, must carry
`@module-tag e2e`. Without the tag it gets Vitest's 5 s default timeout
and no retries. A real spawn plus a handshake routinely takes longer than
that under CI load, so the test times out while the code is correct. The
`.e2e.test.ts` name alone does not help.

## Treat the `src/` and `__test__/` rule as advice

`classifyTestPath` in `@vitest-agent/sdk` judges a path against the
recommended layout: a test file under `<workspace>/src/**` or
`<workspace>/__test__/**`, outside the three helper
directories[^test-location]. The verdict is advice. It does not say what
Vitest collects, because a project's own `include` globs decide that and
the rule never reads them.

`vitest-agent agent check-test-path <path>` prints that verdict. It adds
one filesystem check the pure rule cannot make: a nested `package.json`
between the package root and the file marks an independent unit, and the
command renders no verdict there[^check-test-path]. The agent plugin's
test-location hook calls it when a `Write` creates a new test file. For a
path outside the recommended layout the hook adds a note that names the
recommended path. It never denies the write[^test-location-hook].

When the note appears, or when you are unsure, run `vitest list <file>`.
That is the exact answer to whether a project collects the file.

## Related concepts

- [Decision 95 — A config lists its projects and a test file states its
  own tags](../decisions/95-explicit-projects-authored-tags.md) is the
  rationale for explicit projects, authored tags and the advisory hook.
- [test-path-classification invariant](../invariants/test-path-classification.md)
  states what `classifyTestPath` guarantees.
- [test-kind-vs-tag glossary entry](../glossary/test-kind-vs-tag.md)
  separates this repository's three kinds from Vitest's general tag
  feature.
- [test-patterns convention](./test-patterns.md) documents the test shapes
  that go in these files.
- [discover-api interface](../interfaces/discover-api.md) is the removed
  discovery API, kept as history.

[^test-location]: `../../packages/sdk/src/utils/test-location.ts`
[^tag-presets]: `../../packages/plugin/src/utils/tag-presets.ts`
[^vitest-config]: `../../vitest.config.ts`
[^check-test-path]: `../../packages/cli/src/commands/agent.ts`
[^test-location-hook]: `../../plugin/hooks/pre-tool-use/test-location.sh`
