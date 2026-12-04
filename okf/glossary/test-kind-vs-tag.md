---
type: Glossary
title: Test kind vs. Vitest tag
description: >-
  "Test kind" (unit/int/e2e) is this repository's name for three Vitest tags
  whose definitions AgentPlugin.TAGS exports. A test has a kind only because
  its file declares the tag; a filename suffix alone tags nothing.
status: stable
tags: [dx, testing, architecture]
generated:
  by: okfit/claude-code
  at: 2026-12-04T20:59:20Z
sources:
  - id: tag-presets
    resource: ../../packages/plugin/src/utils/tag-presets.ts
  - id: vitest-config
    resource: ../../vitest.config.ts
  - id: vitest-test-tags
    resource: https://vitest.dev/guide/test-tags
x-okfit-integrity:
  generated:
    body: 52f39e864c86a8c7
---

# Test kind vs. Vitest tag

Vitest 5 ships a tagging feature. A test, a suite or a whole file can carry
string tags, a config defines each tag's options under `test.tags`, and
`--tags-filter` selects a run by them[^vitest-test-tags]. **Test kind** is
this repository's name for three of those tags: `unit`, `int` and `e2e`.
A kind is an ordinary Vitest tag. It is not a second mechanism.

## Test kind: declared by the file

A test has a kind only because its file says so. The usual form is a
`@module-tag` line in the comment at the top of the file, which tags every
test in it:

```ts
/**
 * @module-tag e2e
 */
```

A `tags` option on a test or suite works too. An untagged file has no kind
tag. This repository reads an untagged file as a unit test and does not tag
it `unit`.

## The definitions: `AgentPlugin.TAGS`

`AgentPlugin.TAGS` holds the three tag definitions: `unit` with no
options, `int` with a 60 s timeout, and `e2e` with a 120 s timeout and 2
retries in CI[^tag-presets]. A config spreads it into `test.tags` beside
its own tags[^vitest-config]. The export defines the tags. It applies them
to nothing.

## The trap

Through plugin 6 a kind was derived from the filename. A Vite transform
tagged `*.e2e.test.ts` as `e2e` and `*.int.test.ts` as `int`, and every
other test as `unit`. Plugin 7 removed that transform
([Decision 95](../decisions/95-explicit-projects-authored-tags.md)).

The suffix is still the naming convention here, so it is easy to assume
it still does something. It does not. A `*.e2e.test.ts` file with no
`@module-tag e2e` line gets Vitest's default 5 s timeout and no retries,
and `--tags-filter "e2e"` does not select it. To see a test's kind, read
the top of its file, not its name.

A second difference from the wider ecosystem: `unit` here is mostly the
absence of a tag. `--tags-filter "unit"` selects only files that declare
it. To run the tests that are neither `int` nor `e2e`, filter with
`--tags-filter "!int && !e2e"`.

See [Convention: test layout](../conventions/test-layout.md),
[Invariant: test-path classification](../invariants/test-path-classification.md),
and [Decision 23](../decisions/23-vitest-native-tag-classification.md) for
why kind rides Vitest's tags at all.

[^vitest-test-tags]: <https://vitest.dev/guide/test-tags>
[^tag-presets]: `../../packages/plugin/src/utils/tag-presets.ts`
[^vitest-config]: `../../vitest.config.ts`
