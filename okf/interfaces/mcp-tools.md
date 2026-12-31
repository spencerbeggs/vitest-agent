---
type: Interface
title: "MCP tool and prompt surface"
description: "The 31 action-keyed tools and six framing prompts @vitest-agent/mcp serves over stdio: families, discriminators, strictness, the TDD error envelope, and what stays stable across a minor."
x-okfit-kind: mcp
resource: ../../packages/mcp/src/tools
status: stable
tags:
  - mcp
  - tdd
  - compat
generated:
  by: okfit/claude-code
  at: 2026-12-31T18:48:10Z
x-okfit-integrity:
  generated:
    body: 7187acc86e47047c
---

# MCP tool and prompt surface

## Contract, from the consumer's side

A client connects over stdio, speaks one of three protocol revisions —
the stateless `2026-07-28` (no `initialize`; `server/discover` plus a
per-request protocol `_meta`, every result wrapped in the stateless frame)
or the stateful `2025-11-25` / `2025-06-18` (opened with `initialize`) —
receives the same `instructions` orientation on either handshake, and sees
31 tools plus six prompts. On the stateless revision, `tools/list` and
`prompts/list` carry a one-hour private cache hint. Invalid params surface as an `isError` result
on the two newer revisions and as a JSON-RPC `-32602` error on
`2025-06-18`, for every tool alike — the seven action-keyed tools included
(they answered `isError` there before `@effected/mcp-kit` 0.2.0, released under its pre-rename name). Every served `inputSchema` is strict at every object
level: an unknown key anywhere in the payload — including inside a nested
object, an array element, or the branch an `action` / `kind` discriminator
selects — fails with `InvalidParams` naming the key's path and that level's
accepted params, rather than being silently dropped and the call running
wider than intended. A call with only its documented params is never
rejected at the parameter boundary. This is served-schema behavior a
client can rely on regardless of which tool it calls: the served JSON
Schema always sets `additionalProperties: false`, a top-level `action` /
`kind` union is always a `oneOf` with an `x-discriminator`, and `$ref`
roots are inlined so every top-level schema satisfies `type: "object"`.

Every successful result carries the result in `structuredContent`,
encoded through the tool's declared `success` schema (an undeclared key
never appears — it is stripped, not merely unused). Every tool serves an
object-rooted `outputSchema`, so a client can validate it. Read every
field from `structuredContent`: Claude Code forwards only
`structuredContent` to the model when a result carries it, and the
server's `instructions` say the same. A result field that happens to hold
markdown text — `triage_brief.markdown`, `wrapup_prompt.markdown`,
`help.helpText` — is data inside that object, not a rendering.

A domain "no" is not an error. A TDD phase-transition denial, an
`AGENT_ALREADY_REGISTERED` registration conflict, one of the five tagged
TDD errors, or a `run_tests` argument refused as unsafe is a member of the
`success` union, typically `{ ok: false, error: {...} }`, `{ accepted:
false, denialReason, remediation }`, or `{ kind: "error", message }`.
A client's tool-result handling never special-cases one of these.

An `isError: true` result carries no `structuredContent`, and its text is
one of three things:

- **Invalid params.** The text names the unknown key(s) and the accepted
  params. Fix the call.
- **A refusal the caller can fix.** For example, `hypothesis` or
  `tdd_task` `start` given an unknown id. The text states the reason and
  folds in the remediation, often ending `Try <tool>.` Fix the call.
- **An internal failure.** The fixed text `Tool execution failed due to an
  internal server error.` The server logged the detail on stderr. Report
  it; do not retry unchanged.

`ping` returns `{ message: "pong", distribution }`: the `{ name, version }`
of the carrier package that launched the bin (`@vitest-agent/plugin`), or
`null` when `@vitest-agent/mcp` was launched directly.

## Tool families

The 31 tools group by shape, not by table:

- **Meta.** `ping`, `help` — `help` is the orientation surface listing
  every family and its discriminator values; a client should call it
  before assuming a shape from this document, since new variants land on
  the discriminant tuples between minors.
- **Read-only queries.** `test_status`,
  `test_overview`, `test_coverage`, `file_coverage`, `test_history`,
  `test_trends`, `test_errors`, `cache_health`, `settings_list`,
  `turn_search`, `failure_signature_get`, `acceptance_metrics`,
  `commit_changes`, `configure`, `tag_suggestions` (see *Tag suggestions*
  below). `test_coverage` returns
  `{ dataAvailable, project, coverage, verdict, baseline, source?,
  freshness? }`, where `verdict` is the same `CoverageVerdict` `run_tests`
  returns: coverage judged against `coverageTargets`, apart from the test
  result. `baseline`, `source` and `freshness` are described under
  *Coverage reads name their run* below. `project` is optional on
  `test_errors`, `test_history` and `test_trends` (issue 873): omitted, the
  tool reads the only recorded project. With several projects it refuses
  and lists up to ten names, most recently run first; with none it says to
  run tests first. It never guesses.
- **Action-keyed consolidated tools.** Each per-CRUD family collapses to
  one tool discriminated on an `action` (or `kind`) literal:
  - `inventory` — `kind: project | module | suite | session | tag`.
  - `test` — `action: list | get | for_file | for_tag | annotations |
    artifacts`. `get` refuses to guess an ambiguous `fullName` given
    without `modulePath`: it answers `ambiguous: true` with the matching
    `candidateModules[]` rather than picking one.
  - `note` — `action: create | list | get | update | delete | search`.
  - `hypothesis` — `action: record | validate | list`.
  - `tdd_task` — `action: start | end | get | resume` (the underlying
    tables retain the `tdd_tasks` naming).
  - `tdd_goal`, `tdd_behavior` — `action: create | update | delete | get |
    list`. Every success result carries `ok: true`; `get` also answers
    `found: true | false`.
- **Standalone TDD tools.** `tdd_phase_transition_request` (the headline
  write — accept/deny is a deterministic function of artifact-log state at
  request time), `tdd_artifact_list` (read-only; every row carries `suite:
  "vitest" | "bats"` — its description disambiguates it from
  `test({ action: "artifacts" })`, which reads Vitest 5's own annotation /
  artifact surface, a different concept from a TDD artifact), and
  `tdd_progress_push`.
- **Agent registration.** `register_agent` — wraps `DataStore.registerAgent`
  and validates that `agentType` begins with `${hostKind}-`;
  returns `{ ok: true, agentId, conversationId, idempotencyKey }` or
  `{ ok: false, error: { code, ... } }` with `code` one of
  `AGENT_ALREADY_REGISTERED` (carries `existingAgentId`),
  `PARENT_AGENT_NOT_FOUND`, `SESSION_NOT_FOUND`,
  `INVALID_AGENT_TYPE_PREFIX` (carries `expectedPrefix`).
- **Triage / wrapup.** `triage_brief`, `wrapup_prompt` — delegate to the
  same formatting code the CLI's `triage` / `wrapup` commands use, so
  outputs are byte-identical across the two front ends. When any of the
  last ten runs wrote straight to the terminal past Vitest's console
  capture, the brief's *Recent Test Runs* section carries one `Stray output
  in N of the last M runs` line (with the newest run's line count, bytes
  and first sample when that run leaked).
- **Stray output on the run-level readers.** Since engine migration
  `0004_stray_output` the persisted `strayOutput` (the sdk `StrayOutput`
  shape: `total` / `stdout` / `stderr` line counts, `bytes`, `samples[]`)
  reaches `test_status` — each entry carries `strayOutput` only when the
  project's latest run recorded any — and `test_history`, whose
  `strayOutput: { runs, runsWithStrayOutput, latest }` counts the project's
  last ten runs (`latest` is the newest run's value or `null`). Both are
  additive: a run older than the migration, a passthrough-mode run, or a
  clean run contributes no value.
- **Module cache.** Since engine migration `0008_module_cache`, the
  persisted per-project fs module cache stat (the sdk `ModuleCacheStat`:
  `enabled`, `transformMs`, `trackedMs`, `share`, optional `modulesWritten`)
  reaches `test_status` — each entry carries `moduleCache` only when the
  project's latest run recorded one — and `test_history`, whose
  `moduleCache: { runs: [{ timestamp, moduleCache }] }` lists the project's
  recent recorded runs newest first, so a cold run (large transform time,
  many modules written) reads against a warm one. The `triage_brief`
  *Recent Test Runs* section shows each project's latest stat against the
  previous run. Exact hit counts are not available and are not estimated:
  `modulesWritten` counts the misses the cache saved. All additive: a run
  with no timing data contributes nothing.
- **Per-attempt results.** Since engine migration `0006_test_attempts`,
  `test_errors` rows carry `attempt` (`{ retryIndex, repeatIndex }`, or
  `null` for suite / module / unhandled errors and errors recorded before
  attempts were persisted), and `test_history` carries `retried[]` — the
  project's latest run's tests that ran more than one attempt, each with
  every attempt's `state`, indexes, `duration`, `startTime` and `errorIds`
  (cite one in `hypothesis`). `retried` honors `testName` / `modulePath`.
  Both are additive output fields; the `why-flaky` prompt tells the agent
  to read them.
- **CI history.** `test_history`'s result carries `ci` (issue #810):
  `null` until a CI run record is imported for the project with
  `vitest-agent db import`, then `runs`, `failedRuns`, `firstRun`,
  `lastRun`, `lastRunCommit`, `lastRunRef`, `totalTests` and `tests[]`
  (`fullName`, `modulePath`, `failedRuns`, `failedInLatestRun`,
  `lastFailedAt`, `lastFailedCommit`, `lastFailedRef`,
  `lastErrorMessage`). `testName`, `modulePath`, `scope` and `maxTests`
  narrow it: `scope` keeps the imported runs whose record carried that
  scope key. A record joins a project through its report's `projectKey`
  (the Vitest project name, or `default`).
  "The latest run" is not one record. The jobs and matrix legs of one CI
  run each upload a record, so the latest run is every imported record
  that shares the newest record's provider, run id and attempt, and
  `failedInLatestRun` is true when the test failed in any of them. A
  record with no run id stands alone.
  A run record lists failing tests only, so `ci` never says a test passed
  in CI, and a test missing from `tests[]` did not fail in any imported
  run. Imported runs change no other field of any tool. An additive
  output field; the tool count stays 31. `ci` and `vitest-agent db
  import` are experimental in 7.0, and the `ci` fields may change in a
  minor release ([Decision 98](../decisions/98-imported-ci-run-records.md)).
- **Tag suggestions.** `tag_suggestions` (issue #803) reports which tests
  the recorded history says should gain or lose the `slow` and `flaky`
  tags. It is read-only and never edits a test file. Every input is
  optional: `project` (omit to judge every project), `slowThresholdMs`
  (default 1000), `slowFileThresholdMs` (default 10000), `minRuns`
  (default 3), `slowTag` (default `slow`), `flakyTag` (default `flaky`)
  and `limit` (default 25 rows per list). The result carries four ranked
  lists, each row with its evidence: `addSlow[]` (median duration at or
  above the threshold over at least `minRuns` timed results, no slow
  tag), `addSlowFiles[]` (files whose tests' medians together reach
  `slowFileThresholdMs` with some tests untagged), `addFlaky[]` (a
  failure at or after the earliest pass, or a pass that needed a retry,
  no flaky tag) and `removeSlow[]` (tagged slow, every recorded duration
  below the threshold, and its file's tests' medians together below
  `slowFileThresholdMs`, so a test tagged because its file runs long as a
  whole keeps the tag). `totals` holds each list's size before the
  `limit` cap, `notJudged` counts the tests skipped (`unknownTags`: the
  newest run was pruned, so its tags are unknown; `tooFewRuns`: fewer
  than `minRuns` timed results), `hasData` is `false` when no history is
  recorded, and `note` says how to act. The result also echoes the
  resolved `project` (`null` for every project), tags and thresholds.
  History keeps the newest 10 results of each test. `run_tests` carries
  the same judgement as `runDiagnostics.tagSuggestions` notices when the
  project's `test.tags` defines `slow` or `flaky`.
- **History scope and size.** Every checkout and git worktree of a
  repository shares one `data.db`, so `test_history` reads one checkout by
  default. Its `worktree` input takes an absolute worktree root, or `"all"`
  for every checkout; omitted, the server resolves the git root of the
  hook-injected `_callerCwd` (an agent never passes it), and with no caller
  directory, or one git cannot resolve, it reads every checkout rather than
  guessing. Runs that recorded no worktree (written before the reporter
  captured git context) are always included, and the narrowing reaches
  `flaky[]` and `persistent[]` too. `maxTests` (positive integer, default
  50) caps the tests returned, tests with a failure in the run window
  first. The result adds `worktree` (the root it read, `null` for every
  checkout), `totalTests` (the uncapped count) and `truncated`, and each
  `history.tests[].runs[]` entry carries the `branch` and `worktreeDir` it
  came from (`null` when unrecorded). Narrow with `testName` or
  `modulePath` rather than paging through a whole project.
- **Trace steps.** Since engine migration `0007_trace_steps`, `test_errors`
  rows carry `traceSteps`: the Vitest 5.1 `experimental.traceTimeline`
  steps of the test's failed attempt, oldest first and capped at ten, each
  `{ name, status?, startTime, duration?, depth, locator?, location? }`
  (milliseconds from the attempt start; `location` repo-relative). The list
  is empty for tests that recorded no trace, for non-test scopes, and on
  Vitest older than 5.1; every error of one test serves the same list.
  An additive output field.
- **Mutation.** `run_tests` — the one tool on the `process` allowlist
  (mutates `process.env.VITEST_AGENT_*` so the in-process reporter
  attributes the run, and points `process.cwd()` at the resolved
  `projectRoot` until the run ends) and the one that blocks the server for
  its duration. A call the caller must fix — an unsafe argument, a refused
  or config-less `projectRoot`, or a `vitest/node` entry that vanished
  under the long-lived server — returns `{ kind: "error" }` with a message
  naming the problem. The vanished-entry case alone also carries
  `reason: "stale-install"` (the one value of the optional `reason` field
  today): the dependency tree was reinstalled under the server, the
  message names the missing path, and the remedy is to restart the MCP
  server (`/mcp` in Claude Code) — retrying cannot fix it. The entry is
  re-resolved on every call, so an install that merely moved vitest heals
  itself without a restart. `timeout` (seconds, default 120) is the run
  budget; the default suits a scoped run, and a full suite of a large repo
  needs a larger one. When it runs out the server cancels the run (Vitest
  ends it `interrupted`, so the plugin reporter saves the tests that
  finished) and returns `{ kind: "timeout", timeoutSeconds, runningFiles?,
  message }`, where `message` names the `timeout` parameter and says to
  scope the run or raise the budget. `runningFiles` lists up to 20 test
  files that had not finished, relative to the project root, and is absent
  when unknown: look there first for a test that hangs. A worker stuck in
  synchronous code is killed after a 5 s grace period, so the call still
  ends (issue 851). The server's own `NODE_PATH` (set by the
  package-manager shim that launched it) is removed for the run and
  restored afterwards, so tests resolve modules from the project rather
  than from the launching install. The same-repository check on
  `projectRoot` runs `git rev-parse --path-format=absolute
  --git-common-dir`, so passing `projectRoot` needs git 2.31 or newer on
  `PATH`; with an older git the check cannot confirm the repository and
  the root is refused.
  The plugin's PreToolUse hook also injects `_callerCwd`, the invoking
  agent's working directory (issue #275). When it names a different working
  tree of the same repository than the resolved root (same git common
  directory, different toplevel), the call is refused with `{ kind:
  "error" }` naming both trees and telling the agent to pass `projectRoot`.
  An absent, empty, relative, nonexistent, non-git or other-repository
  `_callerCwd` means "cannot tell" and never refuses. The hook injects it
  only when SessionStart resolved the project's `@vitest-agent/mcp` at
  5.5.0 or later, because an older server's strict input rejects the
  unknown key and would fail every `run_tests` call. The same hook injects
  `_callerCwd` (and nothing else) into `test_history` from 6.4.0 on.
  An `ok` result carries a required `verdicts: { tests, coverage }`:
  `tests` is `passed` or `failed` (a failed test or file, or an unhandled
  error; coverage never changes it), and `coverage` is the sdk's
  `CoverageVerdict` (`status` `met` / `missed` / `not-evaluated`, an
  optional `reason`, the `missed` metrics, `filesBelowTarget`). The coverage
  verdict is a signal: a missed target never makes the run fail. It is
  `not-evaluated` unless the call passed `coverage: true` unfiltered and the
  project sets `coverageTargets` ([Decision
  91](../decisions/91-coverage-target-verdict.md)).
  An `ok` result no longer carries `scopedNote` (removed in issue #807):
  a filtered run's coverage verdict is `not-evaluated` with reason
  `scoped`. Its `report` (an `AgentReport`) carries two optional
  output-hygiene signals side by side: `consoleLeaks`, the `console.*`
  calls Vitest captured, and `strayOutput`, what the run's test processes
  wrote straight to stdout or stderr past that capture (`total`, `stdout`,
  `stderr`, `bytes`, up to five `samples`). `strayOutput` is present only
  when the project loads the plugin, the plugin owns the console (not
  `passthrough`), and something was written; none of it ever reaches the
  JSON-RPC stdout. The `ok` result also carries an optional `runDiagnostics`
  (Vitest performance hints, post-run timing, persistence status) read from
  the plugin's published slot, and its `suggestedActions` lists the config
  actions followed by the actions derived from `runDiagnostics`. See [Decision
  79](../decisions/79-capture-stray-output-at-vitest-logger-streams.md).
  See [Module: @vitest-agent/mcp](../modules/mcp.md) for the root
  resolution, timeout, coverage-directory, and tag-filter mechanics behind
  its input/output shape.

`set_current_session_id` and `get_current_session_id` are **removed** —
session attribution is recovered automatically at boot and per-call; a
client should not expect either name.

## Prompts

Six framing-only prompts, each emitting one or more templated user
messages and fetching nothing from the database: `triage`, `why-flaky`,
`regression-since-pass`, `explain-failure`, `tdd-resume`, `wrapup`.

| Name | Args | Required | Server-side default |
| --- | --- | --- | --- |
| `triage` | `project` | — | none |
| `why-flaky` | `test`, `project` | `test` | — |
| `regression-since-pass` | `test`, `project` | `test` | — |
| `explain-failure` | `signature` | `signature` | — |
| `tdd-resume` | `sessionId` | — | recovered host `chatId`, else the current session id, else "inferred from recovered SessionContext" wording |
| `wrapup` | `kind`, `since` | — | `kind` defaults to `user_prompt_nudge` |

Prompt arguments are strings on the wire regardless of the parameter's
logical type — `wrapup.kind` is served as a string literal enum, not a
typed discriminant. Every prompt serves a human-readable `title` for a
client's menu — `triage` "Triage Recent Failures", `why-flaky` "Diagnose
a Flaky Test", `regression-since-pass` "Find What Broke a Test",
`explain-failure` "Explain a Failure Class", `tdd-resume` "Resume TDD
Work", `wrapup` "Generate a Session Wrapup" — but the `name` is the
stable key; titles are display text. `tdd-resume`'s
session default is the only server-side input across all six; every other
prompt argument, required or not, is exactly what the caller supplied.

## Progress push wire format

`tdd_progress_push` does not reply with its payload on a bespoke channel.
It emits a standard MCP logging-message notification —
`notifications/message` with `level: "info"` and `logger:
"vitest-agent/channel"` — carrying the enriched event as `data`, broadcast
to every initialized client. A client that wants live TDD progress
narration subscribes to that logger name on the standard notification
channel rather than a custom method; nothing else on the wire carries this
data; a client that misses the notification can always recover the same
information by polling `tdd_task({ action: "get" })`, since every pushed
event is also persisted.

## TDD error envelope shape

The five tagged TDD errors (from `@vitest-agent/sdk`'s `TddErrors`) never
reach a client as a JSON-RPC error. They surface as a success-shape
response with a fixed remediation shape:

```json
{
  "ok": false,
  "error": {
    "_tag": "<TddErrorTag>",
    "...": "error-specific fields",
    "remediation": {
      "hint": "<prose>",
      "suggestedTool": "<tool name>",
      "suggestedArgs": { "...": "..." }
    }
  }
}
```

The remediation is `@effected/kit`'s `Remediation`: `hint` is
required, `suggestedTool` and `suggestedArgs` are optional.
`tdd_phase_transition_request` uses the sibling shape `{ accepted: false,
denialReason, remediation }`, with the same remediation shape, for the
same reason: a denial is data about
what to try next, not a protocol-level failure. A client integrating
against this surface should treat `remediation.suggestedTool` /
`suggestedArgs` as machine-actionable — re-issuing that exact call is the
documented recovery path for every denial and every tagged error this
surface produces.

## What stays stable across a minor

- The split between a domain error in the success channel and an
  `isError` result carrying text only (invalid params, a declared
  refusal, or the generic internal-error message).
- The `{ hint, suggestedTool?, suggestedArgs? }` remediation shape.
- `additionalProperties: false` at every object level of every served
  input schema, and what the unknown-key rejection carries: each unknown
  key's path-qualified location (`Expected no excess property` / `at
  ["testFiles"]`) and one `Accepted params at the root: <list>.` or
  `Accepted params at ["tags"]: <list>.` line per level that had an
  unknown key (`This tool accepts no params.` for a zero-param tool).
- The `notifications/message` / `vitest-agent/channel` wire method for
  progress push.
- The six prompt names and their required-argument sets.
- A tool's discriminant literal, once shipped, is never removed or
  renamed within a major — only added to. New variants are additive:
  `served-enum-drift.test.ts` pins every discriminant tuple
  (`TEST_ACTIONS`, `INVENTORY_KINDS`, `NOTE_ACTIONS`, `HYPOTHESIS_ACTIONS`,
  `TDD_TASK_ACTIONS`, `TDD_GOAL_ACTIONS`, `TDD_BEHAVIOR_ACTIONS`) against
  the served schema, so a client's existing discriminant checks keep
  matching after an upgrade.

What is **not** guaranteed stable: exact tool *description* text (the
model-facing prose Effect serves alongside each parameter — see [Module:
@vitest-agent/mcp](../modules/mcp.md) *Hypothesis session binding* for an
example where description wording was itself the fix for a steering bug),
and any field explicitly documented as best-effort (the progress-push
resolution of `goalId` / `sessionId`). `run_tests` no longer returns
`discoveryLastScannedAt`: mcp 7 removed it with the plugin's discovery scan.

## Source files, by family

- `tools/ping.ts`, `tools/help.ts` — meta.
- `tools/status.ts`, `tools/overview.ts`, `tools/coverage.ts`,
  `tools/file-coverage.ts`, `tools/history.ts`, `tools/trends.ts`,
  `tools/errors.ts`, `tools/cache-health.ts`, `tools/settings-list.ts`,
  `tools/turn-search.ts`, `tools/failure-signature-get.ts`,
  `tools/acceptance-metrics.ts`, `tools/commit-changes.ts`,
  `tools/configure.ts` — read-only queries.
- `tools/inventory.ts`, `tools/test.ts`, `tools/note.ts`,
  `tools/hypothesis.ts`, `tools/tdd-task.ts`, `tools/tdd-goal.ts`,
  `tools/tdd-behavior.ts` — action-keyed consolidated tools.
- `tools/tdd-phase-transition-request.ts`, `tools/tdd-artifact.ts`,
  `tools/tdd-progress-push.ts` — standalone TDD tools.
- `tools/register-agent.ts` — agent registration.
- `tools/triage-brief.ts`, `tools/wrapup-prompt.ts` — triage / wrapup.
- `tools/run-tests.ts` — the mutation tool.
- `tools/_tdd-error-envelope.ts`, `tools/_project-groups.ts`,
  `tools/_resolve-project.ts` — private shared helpers, not served tools. The union-tool, object-rooted-output
  and refusal helpers are `@effected/mcp-kit`'s (`McpToolkit.unionTool` /
  `unionHandler`, `ToolOutputSchema.objectRooted`, `ToolRefusal`); see
  [Decision 73](../decisions/73-adoption-helpers-live-in-the-kit.md).
- `prompts/layer.ts` plus `prompts/triage.ts`, `prompts/why-flaky.ts`,
  `prompts/regression-since-pass.ts`, `prompts/explain-failure.ts`,
  `prompts/tdd-resume.ts`, `prompts/wrapup.ts` — the six prompts.

## `TagFilter`

The structured tag filter accepted on `run_tests` and echoed on its
output, and mirrored in variant form on `inventory` (`kind: "tag"`) and
`test` (`action: "for_tag"`), is `{ all?: string[], any?: string[], none?:
string[] }`. All three sub-arrays AND together with each other and with
`project` / `files`: `all` requires every listed tag on a test, `any`
requires at least one, `none` excludes any test carrying a listed tag —
there is no separate negated form of `all` or `any`, `none` is the one
negation axis. `run_tests`'s `no-match` output variant and its `ok`
variant's `scope` field both echo the filter that was actually used,
including the composed Vitest tag expression, so a client can tell a
correctly scoped run from one where a filter silently widened.

`run_tests` also accepts `lastFailed` (boolean, issue #733), forwarded to
Vitest 5.1's last-failed results cache. It counts as a filter, so the
coverage-scope note applies, and it is echoed as `lastFailed` on both the
`ok` `scope` and the `no-match` `filter` (a required boolean, added to
those output schemas). Vitest throws `VITEST_FILES_NOT_FOUND` in run mode
when the filter selects nothing, even with `passWithNoTests`; the tool
maps that to `no-match`, never `{ kind: "error" }`. With `cache: false`
Vitest records no failures, so `lastFailed` always yields `no-match`.
The plugin records a `lastFailed` run under its scope with the
`lastFailed` filter, so the run is not `repeatable`.

## Run scope

A run's scope is the sdk `RunScope` (issue #802, [Decision
92](../decisions/92-run-scope-model.md)): the project filter and the tag
expression as one `key` (`all` for the whole suite, else
`projects=<a>,<b>;tags=<expression>`), and `repeatable: false` when a
narrower filter (files, a test name pattern, `changed`, `related`, a shard,
`lastFailed`, `sinceLastRun`, or a watch rerun) also applied. Three tools
carry it:

- `run_tests`: the `ok` variant's `scope` adds `key` and `repeatable`. The
  server reads both from the scope the plugin published on the Vitest
  instance (`Symbol.for("vitest-agent:run-scope")`), so they match the
  recorded run. When the project does not load the plugin, `scopeOfFilters`
  derives them from the call's own `project`, tag expression, `files` and
  `lastFailed`.
- `test_status`: each entry carries `scope`, the full `RunScope` of the
  project's latest run. It is absent on a partial run recorded before
  migration `0009_run_scope`, whose filter was never stored.
- `test_history`: the result adds `scopes[]`, the scopes the project has
  runs in, most recently run first. Each row has `key`, `projects`,
  `tags`, `runs`, `narrowedRuns` (runs a narrower filter made not
  repeatable), `lastRun` and `lastResult`. The optional `scope` input takes
  a key and keeps only repeatable runs of that scope, narrowing `history`
  and `recovered`. The result echoes it as `scope` (`null` for every
  scope).

Coverage is recorded per scope too (issue #807, [Decision
93](../decisions/93-coverage-per-scope.md)), and only for a repeatable
scope. Three coverage tools take an optional `scope` key, default `all`
(the whole workspace):

- `test_coverage`: the coverage of the project's newest run that recorded
  that scope. A scope other than `all` reports `scoped: true` and is not
  judged against `coverageTargets`.
- `file_coverage`: per-file coverage from the same run.
- `test_trends`: the trend of one project in one scope. Both result
  shapes (`dataAvailable: true` and `false`) add `scope`, the key the
  answer is for, and `scopes[]`, every scope the project has a trend in,
  newest first, each with `key`, `entries` and `lastRun`. Pass a `key`
  back as `scope` to read that series.

## Coverage reads name their run

Coverage is an opt-in run, so a coverage read usually answers from a run
older than the project's newest one. `test_coverage` and `file_coverage`
say which run, and whether the files changed after it (issue 809). Both
fields are on every `dataAvailable: true` shape, `file_coverage`'s
no-match shape included, and are omitted only when the run row cannot be
found.

`source` is the run the numbers came from:

| Field | Meaning |
| :-- | :-- |
| `runId` | Id of the coverage run |
| `timestamp` | ISO-8601 time it was recorded |
| `ageSeconds` | Seconds between that run and this call |
| `scope` | Scope key the coverage was recorded under |
| `commit`, `branch`, `dirty` | The run's checkout; each is omitted when the run recorded none |

`freshness` says whether to trust the numbers:

| Field | Meaning |
| :-- | :-- |
| `status` | `fresh`, `stale` or `unknown` |
| `changedFiles` | Source files changed after the run, relative to the repository root, at most 20 |
| `changedCount` | How many changed, before the cap |
| `note` | What to do when `stale`, or why the status is `unknown` |

A file counts as changed when it differs from the run's commit in the
checkout the run was recorded in (a tracked change or an untracked file),
has a source-file extension (`js`, `ts`, `jsx`, `tsx` and their `c` / `m`
forms, `vue`, `svelte`, `astro`), and was modified or removed after the
run's timestamp. A file edited before a run on a dirty checkout was
measured by that run and is not stale. A file that no longer exists
counts when the run's checkout was clean (`source.dirty` is `false`), or
when its nearest remaining directory changed after the run; a file
removed before a dirty run was measured without it and is not stale.
`file_coverage` narrows the judgement to the one file asked about, and
always judges that file. `unknown` means the run
recorded no git checkout, or git could not read it; compare
`source.timestamp` with your own edits. On `stale`, run coverage again
(`run_tests` with `coverage: true`, in the same scope) before acting on
the numbers. See [Limitation: coverage check
gaps](../limitations/coverage-check-gaps.md) for the worktree, 500-file
and removed-file edges.

`test_coverage` also returns `baseline`, a `CoverageRegression`: the
totals judged against the highest totals this scope has recorded, at
`standard` tolerance (issue 808, [Decision
94](../decisions/94-coverage-ratchet-and-check.md)). `status` is `held`,
`regressed` or `no-baseline`, and `regressed[]` lists each metric below
its floor with `metric`, `baseline`, `floor` and `actual`. It is always
present on the available shape. `vitest-agent coverage check` gates on the
same judgement ([the CLI interface](cli.md)). No MCP tool changes the
baseline.

## Related

- [Decision 94: The coverage ratchet lives in the database](../decisions/94-coverage-ratchet-and-check.md)
- [Decision 72: Adopt the Effected Front-End Kit](../decisions/72-adopt-the-effected-front-end-kit.md) — why the union tools are `Tool.dynamic`, and why failures are shaped this way
- [Invariant: Strict Tool Inputs](../invariants/strict-tool-inputs.md)
- [Module: @vitest-agent/mcp](../modules/mcp.md)
