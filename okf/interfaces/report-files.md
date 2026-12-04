---
type: Interface
title: Report files
description: The versioned .vitest report files a reporter-independent reader consumes.
x-okfit-kind: wire
resource: ../../packages/plugin/src/utils/report-writer.ts
tags:
  - compat
  - observability
status: draft
generated:
  by: okfit/claude-code
  at: 2026-12-04T20:59:20Z
sources:
  - id: report-writer
    resource: ../../packages/plugin/src/utils/report-writer.ts
  - id: run-report-file-schema
    resource: ../../packages/sdk/src/schemas/RunReportFile.ts
x-okfit-integrity:
  generated:
    body: 2021bdc1e4259bb1
---

# Interface: report files

## What stays stable

`AgentPlugin({ report })` controls a pair of machine-facing files written
through Vitest 5's `vitest.createReport(scope)` into
`<config.root>/.vitest/<scope>/`.[^report-writer] They are independent of
console mode: an `agent`-mode run that prints nothing to stdout still
writes them, because a Claude Code hook, a CI step, or any reader with no
dependency on `@vitest-agent/sdk` needs a durable file, not a stream.

**Where the files land.** The default scope is `vitest-agent`, so the
default destination is `.vitest/vitest-agent/`. `report: { scope }`
renames the directory (rejecting `/`, `\`, `.`, `..`, and an empty
string — the scope is a single flat directory name, never a nested
path); `report: false` disables the files outright. `.vitest/` belongs
in a consumer's `.gitignore`.

**When files are dropped.** Report-file writing defaults **on** for the
`agent` and `ci` executors and **off** for `human` — a human at a
terminal already sees the rendered console output and gets no files
unless they opt in with `report: true`/`{ scope }`. `report: false`
disables them for any executor. A rejected write (disk full, permission
error) is caught and reported to stderr; it never fails the test run.
The handle is created lazily on the first report-targeted output —
`createReport(scope)` mkdirs eagerly and synchronously, so a run that
emits no report output leaves no directory behind — and every queued
write is flushed before `onTestRunEnd` resolves, including on the
persistence-off short-circuit path, so the files exist by the time Vitest
moves on.[^report-writer] A CI job that sets `VITEST_AGENT_PERSIST=0`
skips the database and still writes `run.json`, which is the file to
upload as an artifact.

**Filenames are flat.** Vitest's `Report.writeFile` resolves `filename`
against the scope directory with no `mkdir` and no containment check, so
a nested path or a `..` segment would either reject at write time or
escape the directory; the plugin rejects both up front so the error
message can name the offending filename.[^report-writer] `clean()` is
never called on the report handle — it would wipe a prior shard's
output and is a no-op under Vitest's `--merge-reports` anyway.

## The `run.json` shape

The default reporter emits two files into the scope directory:
`run.json` for machine readers and `summary.md` for humans reading a job
log. `run.json`'s envelope is defined by `RunReportFile` in
`packages/sdk/src/schemas/RunReportFile.ts`:[^run-report-file-schema]

```text
{ $schema?, schemaVersion: 1, generatedAt, reports: AgentReport[], runDiagnostics?, origin? }
```

This is a **public contract**, not the raw `AgentReport` encoding — the
envelope carries its own `schemaVersion` independent of any package
version, because the reader on the other end may not track
`@vitest-agent/sdk` releases at all. `reports` holds one `AgentReport`
per Vitest project in the run. Each report carries `projectKey` (issue
810): the name the project's runs are recorded under, which is the Vitest
project name, or `default` for an unnamed project. It is always written,
unlike `project`, which a single-project run leaves out. A report written
before plugin 7 has no `projectKey`. Each report also carries the coverage report's three
policy facets (`thresholds` / `targets` / `baselines`), the `failed[]`
modules, the optional `consoleLeaks` block, and the optional run-level
`strayOutput` block (the same value on every project's report, since stray
bytes arrive on one stream shared by every project), and the optional
per-project `moduleCache` block (issue 741: whether `fsModuleCache` was on,
the time files spent transforming modules and its share of tracked time, and
the cache entries the run wrote; exact hit counts are unavailable), and the
optional run-level `scope` (issue 802: the `RunScope` the run was asked to
cover, the same value on every project's report; see [Decision
92](../decisions/92-run-scope-model.md)). `generatedAt` is an
ISO-8601 instant. The optional envelope-level `runDiagnostics` carries what
belongs to the whole run rather than one project: Vitest `performanceHints`,
the `postRun` timing, the `persistence` status, and the optional
`tagSuggestions` notices (issue 803: the `slow` and `flaky` tags the
recorded history says a test should gain or lose, only for a tag the
project defines). It is present whenever the
plugin rendered the run: `postRun` always, `persistence` when persistence is on,
and `performanceHints` possibly empty. Adding it did not bump
`schemaVersion` (the schema is not yet a stable contract).

The optional envelope-level `origin` (issue 810) says where the run
executed, so a record uploaded from CI describes itself once it leaves the
runner. A local run writes `{ "kind": "local" }`. A CI run writes `kind:
"ci"` with `provider` (for example `github-actions`) and whichever of
`runId`, `attempt`, `job`, `commit` and `ref` the environment gave. A
record written before plugin 7 has no `origin`.

## Importing a record (experimental in 7.0)

`vitest-agent db import <path...>` loads `run.json` records written on
another machine into the local database, and MCP `test_history` reports
them as its `ci` field. The command and the `ci` field are experimental in
7.0: the record fields, the command's flags and the `ci` shape may change
in a minor release ([Decision 98](../decisions/98-imported-ci-run-records.md)). Three fields of the record drive the import:

- `projectKey` names the project each report joins. An older record falls
  back to `project`, then to `default`.
- `origin` supplies the provider, run id, attempt, job, commit and ref. A
  record with no `origin` is imported only with `--origin ci` or `--origin
  local`.
- `scope.key` is stored with the imported run, so `test_history`'s `scope`
  input narrows `ci` to one scope.

A record lists failing modules only, so an import holds no passing test.
See [Interface: CLI](cli.md) and [Interface: MCP tools](mcp-tools.md).

## The versioning promise

A contract change to `run.json`'s shape bumps `schemaVersion`, the
document's `$id` URL, and its committed path (`schemas/<version>/run.json`)
together — see
[Interface: published-json-schemas](published-json-schemas.md) for how
that document is generated, drift-checked, and served from GitHub raw
without any release-ordering step. A reader pins to the `schemaVersion` it understands
rather than assuming the shape is stable across major versions of the
family; the envelope's whole purpose is to let that reader detect drift
without importing `@vitest-agent/sdk` at all.

[^report-writer]: `../../packages/plugin/src/utils/report-writer.ts`
[^run-report-file-schema]: `../../packages/sdk/src/schemas/RunReportFile.ts`
