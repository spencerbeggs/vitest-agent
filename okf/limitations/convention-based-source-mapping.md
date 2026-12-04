---
type: Limitation
title: Scoped-run source mapping is a filename regex, not an import graph
description: "On a run that is not the whole workspace, the test-to-source mapping strips a literal .test. or .spec. segment from each executed module's path. A test that covers a source file under a differently named path is invisible to the scoped coverage gaps and threshold violations the run lists."
status: stable
x-okfit-bounds: ../modules/plugin.md
tags: [architecture, testing]
generated:
  by: okfit/claude-code
  at: 2026-12-04T20:59:20Z
sources:
  - id: reporter
    resource: ../../packages/plugin/src/reporter.ts
    title: testedFiles in onTestRunEnd, and the source_test_map write
  - id: coverage-analyzer
    resource: ../../packages/plugin/src/layers/CoverageAnalyzerLive.ts
    title: processScoped takes testedFiles as its allow-list
x-okfit-integrity:
  generated:
    body: 4c6a7c334ac6549c
---

# Scoped-run source mapping is a filename regex, not an import graph

When a run is not the whole workspace, `AgentReporter.onTestRunEnd` derives
the set of source files the run exercised. It maps each executed test
module's absolute path through two regex replacements that strip a trailing
`.test` or `.spec` segment back to the bare extension[^reporter]. The same
transformation runs a second time, on the module's relative path, to build
the `sourceFile` of a `source_test_map` row[^reporter].

**Condition.** A coverage run whose scope is not `all`: a run with a
project filter or a tag expression, or one narrowed by a file filter, a
test-name pattern or a watch rerun of some files
([Decision 92](../decisions/92-run-scope-model.md)). Coverage is an opt-in
run in 7.0, so this needs `--coverage` or `coverage: true` together with a
filter.

**Symptom.** `foo.test.ts` maps to `foo.ts`, and `bar.spec.ts` maps to
`bar.ts`. A test file that does not follow the `<name>.test.<ext>` /
`<name>.spec.<ext>` convention against its source is invisible to this
mapping. That covers a test named differently from its source, a test that
exercises several source files, and a test whose only tie to its source is
an import. The regex derives a path that does not exist. In this
repository a test at `packages/<name>/__test__/foo.test.ts` maps to
`packages/<name>/__test__/foo.ts`, not to `packages/<name>/src/foo.ts`.
`CoverageAnalyzer.processScoped` receives the derived `testedFiles` set as
its allow-list[^coverage-analyzer]. A source file the mapping missed is
left out of the scoped run's listed coverage gaps and threshold
violations, even when a test covers it.

The limit does not reach Vitest's own check. Since 7.0 the reporter no
longer switches off native `coverage.thresholds` on a filtered run, so
Vitest judges the run's totals itself
([Decision 93](../decisions/93-coverage-per-scope.md)). The limit also
does not reach the targets verdict, which is `not-evaluated` for any run
that is not the whole workspace.

**Why this is acceptable.** A missed mapping only narrows what the plugin
lists. It never reports a violation that is not there. A filtered coverage
run is now a deliberate act, and an agent that wants a file's coverage
reads it by path with `file_coverage`. An import-graph resolver would have
to parse each test module's imports, resolve them, and keep the graph
current across watch reruns. That is a much larger feature for a signal
that already degrades safely.

Nothing enforces the naming convention. Through plugin 6 the default
discovery strategy collected only `*.test.*` and `*.spec.*` files under
`src/` and `__test__/`. Since plugin 7 a project's own `include` globs
decide what is collected
([Decision 95](../decisions/95-explicit-projects-authored-tags.md)), so a
consumer's layout can stray further from the convention than before.

**What a fix would take.** A `source_test_map` entry populated by tracing
actual `import` resolution, for example through Vite's module graph, which
is available inside the same Vitest process. The filename regex would stay
as the fast path. `source_test_map` already has a mapping-type column, and
the regex writes `convention` there.

[^reporter]: `../../packages/plugin/src/reporter.ts`
[^coverage-analyzer]: `../../packages/plugin/src/layers/CoverageAnalyzerLive.ts`
