---
type: DataModel
title: SQLite Schema
description: "The three SQLite databases (per-project data.db, per-client sessions.db, global registry.db), their tables, attribution columns, cascade rules, and migration ledgers, and what breaks when a migration is edited in place."
resource: ../../packages/engine/src/migrations
status: draft
tags:
  - architecture
  - observability
  - tdd
generated:
  by: okfit/claude-code
  at: 2026-12-04T20:59:20Z
x-okfit-integrity:
  generated:
    body: 2e7e8d86ed9194d3
---

# SQLite Schema

## What this covers

Three separate SQLite databases, each with its own migration record and
each opened as an `@effected/store` store: the per-project `data.db`
(`PROJECT_MIGRATIONS` in `migrations/index.ts`, through `makeSqliteStack`),
the per-client session map (`session_map_0001_initial.ts`, the
`SessionMapStore` keyed store), and the global discovery registry
(`registry_0001_initial.ts`, the `RegistryStore` keyed store)[^index]. A maintainer adding a column or table
edits exactly one of these three migration sets — never the wrong one, and
never in place once a migration has shipped.

## The per-project `data.db`

`PROJECT_MIGRATIONS` is `{ "0001_initial": …, "0002_test_artifacts": …,
"0003_run_retention": …, "0004_stray_output": …, "0005_scrub_ci_env_vars": …,
"0006_test_attempts": …, "0007_trace_steps": …, "0008_module_cache": …, "0009_run_scope": …, "0010_coverage_scope": …, "0011_imported_runs": … }`, keyed in application order[^index]. `0001_initial.ts` is the consolidated
fresh-install schema (pre-2.0 policy: one canonical migration defines the
whole schema up to that point); every table below except the two `0002`
widenings and the `test_annotations` recreate comes from
it[^migration-0001-header].

### Run and test-result tables

- `files` — one row per source-relative path, referenced by nearly every
  other table via `file_id` so a path string is never duplicated.
- `settings` / `settings_env_vars` — one row per distinct Vitest config
  fingerprint (`hash` PK) plus its captured env vars; `test_runs` FKs to
  `settings.hash` so repeated runs under the same config share one row.
  The plugin's `captureEnvVars` writes only `CI`, `NODE_ENV`, `VITEST_MODE`
  and, under GitHub Actions, a fixed list of run coordinates
  (`CAPTURED_CI_KEYS`: `GITHUB_ACTIONS`, `GITHUB_RUN_ID`,
  `GITHUB_RUN_ATTEMPT`, `GITHUB_JOB`, `GITHUB_SHA`, `GITHUB_REF_NAME`,
  `RUNNER_OS`, `RUNNER_ARCH`, read through `@effected/env`'s
  `RuntimeEnv.ciRun`)[^capture-env]. Never a `GITHUB_*` / `RUNNER_*` prefix
  sweep: these rows are served back by the MCP `configure` tool, and a
  workflow can export a secret such as `GITHUB_TOKEN` under that prefix
  (see *Migration 0005* below).
- `test_runs` — one row per reporter invocation: `reason` (`passed` /
  `failed` / `interrupted`), full snapshot-outcome columns, the
  attribution/git-context columns described below[^migration-0001-test-runs],
  and, since `0004_stray_output`, the run's stray output: `stray_total` /
  `stray_stdout` / `stray_stderr` (non-blank line counts), `stray_bytes`, and
  `stray_samples` (a JSON array of `{ stream, text }`, the sdk recorder's
  first five lines), all `NULL` when the run recorded nothing (see *Migration
  0004* below). `scoped` (0 or 1) says whether the run was partial; since
  `0009_run_scope` the five `scope_*` columns record which scope it covered
  (see *Migration 0009* below).
- `test_modules` / `test_suites` / `test_cases` — the file → suite → test
  hierarchy for one run, each `ON DELETE CASCADE` from its parent so
  deleting a `test_runs` row (a prune) removes every downstream row
  transitively.
- `test_errors` / `stack_frames` — one row per failure plus its parsed
  stack; `test_errors.signature_hash` FKs to `failure_signatures` with `ON
  DELETE SET NULL` (a stale signature does not orphan the failure row).
- `test_attempts` — one row per retry / repeat attempt of a `test_cases`
  row (`retry_index`, `repeat_index`, `state`, `duration`, `start_time`),
  `ON DELETE CASCADE` from its case; `test_errors.attempt_id` (nullable,
  `ON DELETE CASCADE`) links an error to the attempt that raised it (see
  *Migration 0006* below).
- `test_trace_steps` — the Vitest 5.1 trace-timeline steps of a failed
  attempt, one row per step in `ordinal` order (`name`, `status`,
  `start_time`, `duration`, `depth`, `locator`, `location_*`), `ON DELETE
  CASCADE` from its case and from the optional `attempt_id` (see
  *Migration 0007* below).
- `tags` / `test_case_tags` / `test_suite_tags` — Vitest-native tag
  expressions, many-to-many.
- `test_annotations`, `test_artifacts`, `attachments` — Vitest's
  `context.annotate()` / custom test-artifact surface; see *Migration 0002*
  below.
- `import_durations`, `task_metadata`, `console_logs` — per-module import
  timing, arbitrary key/value metadata scoped to exactly one of
  case/suite/module (a `CHECK` enforces exactly-one), and captured
  `console.log` output.
- `test_history` — a denormalized append log independent of `test_runs`
  retention, keyed `UNIQUE(project, module_path, full_name, timestamp)`, the
  source `HistoryTracker`'s classification reads from. Each series keeps its
  newest 10 rows: `DataStore.writeHistory` prunes per write, or, inside
  the reporter's run transaction, once per run before commit (see
  *Run persistence* below). Since `0003_run_retention` its `run_id` is
  nullable with `ON DELETE SET NULL`, so a pruned run detaches its history
  rows instead of deleting them (see *Run retention* below).
- `imported_runs` / `imported_test_failures` — runs loaded from a run
  record written on another machine, kept apart from `test_runs` and
  `test_history` (see *Migration 0011* below).
- `coverage_baselines`, `coverage_trends`, `file_coverage`,
  `source_test_map` — coverage policy state, trend history keyed by
  `targets_hash` (invalidated when `coverageTargets` changes), per-file
  coverage tiers, and the source-to-test correlation the plugin's discovery
  step writes. Coverage is one whole-workspace map per run, so the
  reporter writes `file_coverage` rows **once per invocation**, under the
  `test_runs` row of the first project group it persists (the project of
  the first collected module); the other projects' runs in that
  `invocation_id` carry no `file_coverage` rows. `coverage_trends` stays
  one row **per project** per run (keyed `UNIQUE(project, scope_key,
  timestamp)` since `0010`; `UNIQUE(project, timestamp)` before), so
  every project keeps its own trend series and `getLatestRun`'s totals
  still read the project's own run. Since `0010_coverage_scope` all three
  coverage tables carry the run's `scope_key`, and a trend series or a
  ratcheted baseline is one project in one scope (see *Migration 0010*
  below). Readers never assume rows live under a
  project's own `run_id`: `DataReaderLive` resolves a run to the sibling run
  in the same `invocation_id` that carries `file_coverage` rows (its
  `idx_test_runs_invocation` lookup), preferring the run itself when it has
  rows — which is how a database an older version wrote (an identical copy
  under every run of the invocation) still reads back as exactly one copy.
  `getCoverage`, `getLatestRun`, and `getFileCoverage` all go through that
  resolution, and it never crosses an invocation boundary. The analyzer also
  drops any map key under a `node_modules` segment, and keys outside
  Vitest's resolved `coverage.include` / `coverage.exclude`, before a row can
  be written (issue 622; the per-project semantics are in
  [Limitation: coverage is one workspace-wide
  map](../limitations/coverage-shared-across-projects.md)).
- `notes` (+ `notes_fts` and its four triggers) — a hierarchical, FTS5-backed
  note store; `parent_note_id` self-references `ON DELETE CASCADE`.
- `commits`, `run_changed_files`, `run_triggers`, `build_artifacts` — git
  and CI provenance per run.
- `hook_executions` — one row per Vitest lifecycle hook execution, scoped to
  at most one of module/suite/case (`CHECK … <= 1`).
- `failure_signatures` — the write-once-then-increment table `DataStore`'s
  `writeFailureSignature` upserts into (see *DataStore write path*, in
  `okf/modules/engine.md`). `occurrence_count` counts failed tests, once
  per distinct signature per test per run; a sighting on a recovered
  (retried-then-passed) test advances `last_seen_at` without counting, so
  a signature seen only on recovered attempts has `occurrence_count` 0.
- `mcp_idempotent_responses` — the MCP server's idempotent-replay store,
  keyed `(procedure_path, key)`: `@effected/mcp-kit`'s `ToolReplay` reads and
  writes it through `makeReplayStore` (`packages/mcp/src/replay.ts`), which
  splits the kit's `<tool>:<key>` store key into those two columns.

### The agent-agnostic taxonomy tables

Added on top of the pre-2.0 baseline, in the same `0001_initial.ts`:

- `sessions` — one row per host chat/window (`chat_id` UNIQUE), with
  `agent_kind` (`main` / `subagent`), `parent_session_id` (self-FK, `ON
  DELETE SET NULL`), and the `conversation_id` / `host_kind` columns that
  let a cross-window rollup and a non-Claude-Code host both resolve.
- `agents` — a `STRICT` table of first-class agent invocations:
  `agent_id` TEXT PK, `session_id` FK `ON DELETE RESTRICT` (a session with
  live agents cannot be deleted), `parent_agent_id` self-FK also
  `RESTRICT` (an agent with attributed actions cannot be dropped), and
  `idempotency_key` unique per session (`uniq_agents_session_idempotency`).
- `turns` — the append-only per-session event log; `type` is one of the
  seven `TurnPayload` discriminators (`user_prompt`, `tool_call`,
  `tool_result`, `file_edit`, `hook_fire`, `note`, `hypothesis`), `payload`
  is the JSON-serialized union member, unique on `(session_id, turn_no)`.
- `tool_invocations` and `file_edits` — the two payload kinds `writeTurn`
  additionally fans out into their own row, keyed by `turn_id`.
- `hypotheses` — one row per recorded hypothesis, with an optional citation
  into `test_errors` / `stack_frames` and a validation outcome.
- `tdd_tasks`, `tdd_session_goals`, `tdd_session_behaviors`,
  `tdd_behavior_dependencies`, `tdd_phases`, `tdd_artifacts` — the TDD
  orchestration hierarchy. See *Cascades and their consequences* below for
  the two FK choices that matter most here.

Six action tables carry the `actor_type` / `agent_id` / `conversation_id`
triad — `test_runs`, `notes`, `hypotheses`, `tdd_phases`, plus `sessions`
and `agents` in their own narrower form. Each of the four narrower tables
repeats the same pair of `CHECK` constraints inline[^migration-0001-test-runs]:
an `agent_id` is required exactly when `actor_type = 'agent'` and forbidden
otherwise, and `conversation_id` is only ever non-`NULL` for an `agent`
actor. **What breaks if this is wrong:** a row claiming `actor_type =
'user'` with a non-`NULL` `agent_id` (or vice versa) fails the `INSERT` at
the database layer, not in application code — the CHECK is the single point
of truth, so a caller cannot construct an inconsistent attribution row even
via a raw `DataStore` call bypassing the schema helpers.

`test_runs` also carries a run's git context — `git_branch`,
`git_commit_sha`, `git_dirty` (`0` / `1`), `git_upstream`, and
`git_worktree_dir` (the physical worktree root) — beside the `host_source`
/ `host_value` / `host_metadata` triple[^migration-0001-test-runs]. The
reporter fills them once per run from engine's `RunContextService`
(`captureRunContext(process.cwd())`); under GitHub Actions the CI run's
SHA and ref name win for `git_commit_sha` / `git_branch`, since a CI
checkout is a detached HEAD, and any git failure records `NULL`. Rows
written before that capture existed have `NULL` git columns outside
GitHub Actions. **What breaks if this is wrong:** every checkout and
worktree of a repository shares one `data.db`, so `git_worktree_dir` is
the only thing that tells their runs apart; `DataReader`'s history and
classification reads filter on it (keeping `NULL` rows), and a run
recorded with the wrong worktree shows up in another checkout's
`test_history`.

### Immutability triggers

Six `AFTER UPDATE` triggers (`sessions`, `agents`, `test_runs`, `hypotheses`,
`notes`, `tdd_phases`) `RAISE(ABORT, …)` when an `UPDATE` would change a
non-`NULL` `conversation_id` to a different value[^migration-0001-triggers].
`sessions` is the sole exception: because `record session-start` inserts the
row before `register-agent` resolves the canonical conversation id, the
trigger's `WHEN` clause permits exactly one `NULL → value` transition and
still forbids any value-to-different-value change. **What breaks if this is
wrong:** without the trigger, a bug that re-derives `conversation_id` mid-run
would silently re-attribute every already-written turn/hypothesis/note to a
different conversation on the next `UPDATE`; the trigger turns that bug into
an immediate `SQLITE_CONSTRAINT` at the write site instead of a silent
cross-conversation data leak discovered later.

### Cascades and their consequences

- `agents.session_id` and `agents.parent_agent_id` are `ON DELETE
  RESTRICT`, not `CASCADE`[^migration-0001-agents] — deleting a session or
  agent that still has children fails outright. A prune routine has to
  delete agents leaf-first; the schema will not silently orphan attribution.
- `tdd_phases.behavior_id` references `tdd_session_behaviors(id) ON DELETE
  CASCADE`: deleting a behavior (a main-agent action under user
  confirmation) removes every phase transition recorded against it, and
  transitively every `tdd_artifacts` row that references those phases.
- `tdd_artifacts.behavior_id` denormalizes the same behavior reference one
  level down, with its own `ON DELETE CASCADE` and an index on
  it[^migration-0001-behavior-id] — this exists purely so behavior-scoped
  evidence queries are a single-hop `WHERE behavior_id = ?` instead of
  joining `tdd_artifacts → tdd_phases → behavior_id`. **What breaks if this
  is wrong:** if a future migration changed this FK's cascade rule without
  also updating `tdd_phases.behavior_id`'s, a behavior deletion could leave
  `tdd_artifacts` rows referencing a live phase whose behavior no longer
  exists — the two cascades have to move together.
- `tdd_behavior_dependencies` is a junction table with a `CHECK (behavior_id
  != depends_on_id)` — see
  [Junction Table for Behavior Dependencies](../decisions/d14-junction-table-for-behavior-dependencies.md).
  See [tdd_phases.behavior_id Cascade](../decisions/d15-tdd-phases-behavior-id-cascade.md)
  for the cascade choice itself.
- `writeTurn`'s two fan-out payloads (`file_edit` → `file_edits`,
  `tool_result` → `tool_invocations`) both key their target row on the
  *result* turn, not the *call* turn, so `tool_invocations.params_hash` is
  always `NULL` — the matching `tool_call` row was written earlier and is
  out of scope by the time the `tool_result` insert runs. **What breaks if
  an entry is wrong:** treating `params_hash` as populated anywhere
  downstream (a report, an MCP tool) silently reads a column that is never
  filled; a consumer needing the call's params has to join back through
  `payload.tool_use_id` on the `turns` table itself.

## Migration 0002 — widening, not replacing

`0002_test_artifacts.ts` demonstrates the append-only discipline against a
concrete example: `test_annotations`, `test_artifacts`, and `attachments`
shipped in `0001_initial` with zero readers and zero writers, so `0002` is
free to drop and recreate `test_annotations` outright (widening `type` from
a three-value `CHECK` to an unconstrained `TEXT`, and dropping three inline
`attachment_*` columns the sibling `attachments` table already modelled
relationally)[^migration-0002]. `test_artifacts` and `attachments` already
had readers by the time `0002` shipped, so those two are `ALTER TABLE ADD
COLUMN` only — `test_artifacts.data` (JSON of custom fields) and
`attachments.byte_size` / `attachments.body_encoding`. See
[Migration 0002 Drops the Dead Table and ALTERs the Live Ones](../decisions/66-migration-0002-drops-the-dead-table-and-alters-the-live-ones.md)
for the rule this exemplifies, and
[Schema Migrations](../conventions/schema-migrations.md) for the standing
convention. **What breaks if this rule is broken:** editing `0001_initial.ts`
in place after 2.0 shipped changes the schema an already-migrated consumer's
`data.db` was built against without a migration ever running against it —
the file on disk and the code's expectation of it silently diverge, and every
downstream read either errors on a missing column or silently returns
`undefined` for one the code assumes exists.

## Migration 0004 — the run's stray output

`0004_stray_output.ts` adds five nullable columns to `test_runs` with
`ALTER TABLE … ADD COLUMN` (issue 578): `stray_total`, `stray_stdout`,
`stray_stderr`, `stray_bytes` (`INTEGER`) and `stray_samples` (`TEXT`, a JSON
array of `{ stream, text }`). They persist the sdk's `StrayOutput` — what a
run wrote straight to the terminal past Vitest's console capture, from a
worker or a child it spawned with inherited stdio — which until then lived
only in the in-memory reports and `run.json`. `test_runs` has live readers
and writers, so the table is widened, never rebuilt, and nothing is
backfilled: all five `NULL` means the run recorded nothing, predates the
migration, or ran with the plugin not owning the console. The reporter
writes the same snapshot to every project row of an invocation (it is a
run-level signal, so nothing attributes it to a project), `DataStoreLive`
stores it inside the persist transaction with the rest of the run, and
`DataReaderLive` reads it back on `ProjectRunSummary.strayOutput`, on the
`AgentReport` `getLatestRun` assembles, and through
`DataReader.getStrayOutputHistory`, which groups by `invocation_id` so a
multi-project run counts once in "stray output in N of the last M runs"
(`triage_brief`, `test_history.strayOutput`). A `stray_samples` value that
no longer decodes reads as an empty samples array rather than failing the
row.

## Migration 0005 — scrub persisted CI secrets

`0005_scrub_ci_env_vars.ts` deletes every `settings_env_vars` row whose key
starts with `GITHUB_` or `RUNNER_` and is not one of the eight run
coordinates the plugin still captures[^migration-0005]. The `LIKE` patterns
escape the `_` (`'GITHUB\_%' ESCAPE '\'`) so `_` is not a one-character
wildcard. The kept list is a frozen copy inside the migration, not an
import of the plugin's `CAPTURED_CI_KEYS`: a migration records what ran,
so a later change to the plugin's list does not change what this one
deleted. Nothing is lost that a reader relies on, because the deleted rows
are exactly the ones no current writer produces; the parent `settings` rows
stay. `packages/engine/__test__/migration-0005.test.ts` pins the delete.

## Migration 0006 — per-attempt test results

`0006_test_attempts.ts` (issue 735) creates `test_attempts`, a child of
`test_cases` with one row per attempt Vitest 5.1's `TestCase.attempts()`
reports: `test_case_id` (`ON DELETE CASCADE`, so run retention and prunes
reap attempts with their cases), `retry_index`, `repeat_index`, `state`
(`passed` / `failed` / `skipped`), `duration` and `start_time`. It also
`ALTER`s `test_errors` to add a nullable `attempt_id` referencing
`test_attempts(id)` with `ON DELETE CASCADE`, nothing backfilled: existing
rows, suite / module / unhandled errors, and errors from a Vitest without
`attempts()` stay `NULL`. A nullable link was chosen over an attempt-scoped
errors child table because that would duplicate the whole `test_errors`
shape and its `stack_frames` / `failure_signatures` wiring. The plugin
writes the rows after `writeTestCases` and links each error by object
identity with the attempt's own error objects, falling back to message
equality when the result crossed a serialization boundary.
`DataReader.getErrors` returns `attempt: { retryIndex, repeatIndex } |
null` per error and `DataReader.getRetriedTests` lists the latest run's
tests that ran more than one attempt. `test_cases.state` still holds only
the final state.

## The session-map database

`session_map_0001_initial.ts` — a per-client SQLite at
`${CLAUDE_PLUGIN_DATA}/sessions.db` (or the client-specific
equivalent)[^session-map]. Two `STRICT` tables: `conversation_map` (keyed on
the transcript-file UUID, mapping to the canonical `conversation_id`) and
`session_map` (keyed on the host's native session id, FKing to
`conversation_map.conversation_id` `ON DELETE RESTRICT`). This is the table
that lets `claude --resume` reuse the same `conversation_id` UUID across a
restarted host session — a host-specific side channel translating
client-native identifiers into the canonical UUIDs `data.db` expects.
Concurrent writers from multiple host windows converge via `UPSERT` on the
native-id keys.

## The discovery registry database

`registry_0001_initial.ts` — one `STRICT` table, `known_projects`, at
`$XDG_DATA_HOME/vitest-agent/registry.db`[^registry] (the path
`resolveHookPaths` derives with `AppStore.location`, `directory: "data"`,
and `SidecarPlatformLive` opens as given with `Store.layerSqliteAs`), keyed by
`project_key` (the filesystem-safe form `ProjectIdentity` produces).
Tooling that needs to enumerate every vitest-agent project a machine has
ever run on (an MCP dashboard, a cross-project query) reads this table
instead of walking the filesystem. Writes are `ON CONFLICT(project_key) DO
UPDATE` upserts and are explicitly best-effort — the registry never blocks
a run.

## The migration-registry triplet

For the project database, only two places have to agree for a migration to
reach every process that opens `data.db`: the migration file itself, and
its entry in `PROJECT_MIGRATIONS`. `makeSqliteStack(filename, migrations =
PROJECT_MIGRATIONS)` defaults its second parameter to that same record
rather than requiring each caller to pass it explicitly[^platform-ts], so
`PlatformLive`, `ensureMigrated`, and the `testing/` layer all resolve to
the one registry without restating it — a test helper or a new call site
that omits the second argument automatically sees every migration
`PROJECT_MIGRATIONS` lists, with nothing left to keep in sync by hand. The
session-map and registry stacks remain genuinely separate: `platform-sidecar.ts`
passes each its own inline single-migration record, because those two
databases have their own schemas entirely. See
[Add a Migration](../runbooks/add-a-migration.md) for the procedure that
adds a new file to `PROJECT_MIGRATIONS`. The choice to persist to SQLite at all, rather than
JSON files, is recorded in
[SQLite over JSON Files](../decisions/18-sqlite-over-json-files.md); the
single-canonical-migration-then-incremental policy in
[Single Pre-2.0 Migration, Incremental After](../decisions/d9-single-pre-2-0-migration-incremental-after.md).

## Migration ledgers

Store records applied migrations in `_store_migrations` (plus a
`_store_meta` table for its own markers), and that is the only live
ledger. Every store opens with `LEDGER_OPTIONS = { adoptMigratorLedger:
true }`[^stores]: on the first open of a database that a 2.x
`SqliteMigrator` migrated, Store copies its `effect_sql_migrations` rows
into `_store_migrations` once (a one-shot marker in `_store_meta`), so
nothing re-runs. Store never writes `effect_sql_migrations`: on an upgraded
database the table stays behind, frozen at the point of adoption, and on a
database this version created it never exists. An older vitest-agent that
still runs `SqliteMigrator` therefore cannot open a file this version
created; see
[Limitation: older installs cannot open newer databases](../limitations/older-installs-cannot-open-newer-databases.md).

Adoption only matches when ids and names agree, which is why every record
stays keyed `NNNN_name` and `Store.fromMigratorRecord` parses the keys with
effect/sql's own `fromRecord` pattern (`0001_initial` → id 1, name
`initial`). Renaming a shipped key would make adoption miss it and re-run
the migration. The rationale is
[Decision 76](../decisions/76-adopt-effected-store-with-an-adopt-only-ledger.md).

The connection settings come from the driver and the stack builder, not
the schema: a 5 s busy timeout and WAL journal mode per connection, with
foreign keys on by default under `node:sqlite`, and `PRAGMA synchronous =
NORMAL` on every `data.db` connection, which `DATA_DB_CONNECTION_OPTIONS`
issues as the connection opens, in `makeSqliteStack`[^platform-ts] and in
`ensureMigrated` alike. The `PRAGMA` statements inside the `0001`
migrations are now redundant but harmless, and stay because `0001` is never
edited; `DataStoreLive`'s per-connection `PRAGMA foreign_keys=ON` is kept as
defense in depth.

## Run persistence

The reporter writes one run (settings, runs, modules, suites, test cases,
tags, errors, coverage, history) inside the engine's
`withPersistTransaction`, so a run is in `data.db` completely or not at
all. A failure partway rolls the whole run back; no half-written run is
left behind. See [Decision 84](../decisions/84-run-persistence-transaction.md).
Other writers (hooks, MCP tools, the CLI) still autocommit per statement,
or use their own transaction as `writeTurn` does.

## Run retention

`test_runs` is bounded by `DataStore.pruneRuns(policy)` (issue 623). The
reporter runs it as the last statement of the same persist transaction,
after the run's own rows are written, under the `RunRetentionPolicy` the
`[retention]` table of `vitest-agent.config.toml` resolves to (default:
the newest 200 runs per project, no age limit; `enabled = false` turns it
off); `vitest-agent db prune --keep-runs N [--max-age-days D]` applies the
same method by hand and then checkpoints the WAL. Three steps on the open
connection, with the doomed run ids collected once into a connection-local
temp table (`prune_doomed_runs`) so every step sees the same set:

0. Coverage is written once per invocation under the first project's run
   (issue 622) and read through the lowest sibling run of that invocation,
   so per-project retention can doom the holder while a sibling survives.
   One `UPDATE file_coverage` moves a doomed run's rows onto the lowest
   surviving run of the same invocation; it is skipped when any survivor
   already carries coverage rows (a pre-622 database has a copy under every
   run), so no project's coverage is ever duplicated.
1. `DELETE FROM test_runs ... RETURNING id` over a `ROW_NUMBER() OVER
   (PARTITION BY project ORDER BY timestamp DESC, id DESC)` ranking (plus
   the age cutoff). Each project's newest coverage run of each scope (the
   newest run with a `coverage_trends` row of that `scope_key`) is never
   doomed: coverage is an opt-in run, so plain runs would otherwise push
   the run the coverage readers answer from out of the window. The cascades above do the rest: `scoped_files`,
   `test_modules` → `test_suites` / `test_cases` → `test_case_tags`,
   `test_suite_tags`, `test_errors` → `stack_frames`, `test_annotations` /
   `test_artifacts` → `attachments`, `task_metadata`, `import_durations`,
   `source_test_map`, `console_logs`, `hook_executions`, `file_coverage`,
   `coverage_trends`, `run_changed_files`, `run_triggers`,
   `build_artifacts`. `SET NULL` columns detach instead of deleting:
   `tdd_artifacts.test_run_id` / `test_first_failure_run_id` /
   `test_case_id`, `failure_signatures.first_seen_run_id`,
   `hypotheses.cited_test_error_id` / `cited_stack_frame_id`,
   `hook_executions.error_id` — and, since migration `0003_run_retention`,
   `test_history.run_id` (it was `NOT NULL ... ON DELETE CASCADE` in
   `0001`, which would have deleted the classification history with the
   run; the table was rebuilt with the column nullable and every row kept).
2. `DELETE FROM files WHERE NOT EXISTS (...)` across every column that
   references `files(id)` (`test_modules`, `scoped_files`, `file_coverage`,
   `stack_frames`, `test_annotations`, `test_artifacts`, `import_durations`
   both columns, `source_test_map`, `file_edits`, `run_changed_files`,
   `tdd_artifacts`). A missed reference is a loud FK failure on this
   connection, never a silent orphan.

Not cascaded and not collected: `settings` / `settings_env_vars` rows a
pruned run shared (one per config fingerprint, small), `tags` rows (one
per distinct tag name), `commits`, `failure_signatures` (write-once
counters whose `first_seen_run_id` is nulled), and the TDD / session
tables, which are not run-scoped. `0003_run_retention` also indexes every
child foreign-key column the cascade or the GC reaches (SQLite scans an
unindexed child table once per deleted parent row) and adds
`test_runs(project, timestamp)` for the ranking. Measured on a 2,000-case
run: about 35 ms for the steady-state one-run prune, 2.2 s for a one-off
prune of 100 such runs.

## What derives from these tables

`DataReader`'s assemblers (`packages/engine/src/sql/assemblers.ts`) join
these rows into the domain types every read path serves: the MCP query
tools (`test_errors`, `test_history`, `file_coverage`, `triage_brief`, the
`tdd_*` family), the CLI's `db query` command, and the coverage-trend /
failure-classification logic `HistoryTracker` runs against `test_history`
and `failure_signatures` on every new run. A wrong or missing FK, CHECK, or
index in this schema surfaces as a wrong answer from one of those tools
before it surfaces as a database error — an unindexed lookup column
degrades a query silently rather than failing it.

## Migration 0008 — module cache effectiveness

`0008_module_cache.ts` (issue 741) adds four nullable columns to `test_runs`
(the ALTER path: the table has live readers and writers, and nothing is
backfilled): `module_cache_enabled` (`INTEGER`, 1 when `fsModuleCache` was on
for the project), `module_cache_transform_ms` and `module_cache_tracked_ms`
(`REAL`, the summed `setupFetchDuration + collectFetchDuration` of the
project's files and its tracked file time) and `module_cache_modules_written`
(`INTEGER`, cache entries written during the run). All NULL means the run
recorded no stat (no timing data, or a run older than the migration);
`module_cache_modules_written` is NULL on its own when the cache was off or
its directory could not be read. The share is not stored: it is
`transform_ms / tracked_ms`. Unlike `strayOutput` this is per project, so each
project row of one invocation carries its own value.

Vitest exposes no hit or miss counters, so exact hit counts are not available
and are never estimated. The reporter derives the stat in
`collectModuleCacheStats` (`packages/plugin/src/utils/module-cache-stats.ts`):
the fetch durations follow Vitest's own transform diagnostic
(`reportTransformDiagnostic` in `reporters/base.ts`), and the writes count the
files in the resolved cache directory (`FileSystemModuleCache.getCacheRoot`,
else the project's `fsModuleCachePath`) named by a 40-hex sha1 cache key whose
mtime is at or after the run's start, read through an injected
`@effected/walker` `WalkerSyncOps`. `DataReader` returns the stat on the
latest run (`getLatestRun`), the project summaries (`getRunsByProject`) and
`getModuleCacheHistory({ project?, limit? })`, which feeds `test_history` and
the `triage_brief` line.

## Migration 0009 — the run's scope

`0009_run_scope.ts` (issue 802) adds five nullable columns to `test_runs`
and records which scope each run covered[^migration-0009]. A scope is the
sdk `RunScope`: the project filter plus the tag expression, with a flag for
filters a later run cannot repeat by name (see [Decision
92](../decisions/92-run-scope-model.md)). It is run-level, so every project
row of one invocation carries the same five values:

- `scope_key` (`TEXT`): the identity, `all` or `projects=…;tags=…`.
- `scope_projects` (`TEXT`): the sorted project filter as a JSON array;
  `NULL` means every project.
- `scope_tags` (`TEXT`): the tag expression; `NULL` means no tag filter.
- `scope_repeatable` (`INTEGER`): 0 when a narrower filter applied.
- `scope_filters` (`TEXT`): those filters as a JSON array.

The migration takes the ALTER path because the table has live readers and
writers. It backfills: a `scoped = 0` row covered the whole suite, so it
gets key `all`, repeatable 1 and filters `[]`. A `scoped = 1` row keeps a
`NULL` key and gets repeatable 0, because the filter that made it partial
was never stored. The index `idx_test_runs_scope(project, scope_key,
timestamp)` serves per-scope reads. `scoped` stays and is still written,
for readers older than this migration.

`DataStore.writeRun` takes `TestRunInput.scope`. Omitted, the row records
the whole-suite scope when `scoped` is false and a `NULL`-key,
non-repeatable scope when it is true. `DataReader` returns the scope on
`getRunsByProject` (`ProjectRunSummary.scope`, `null` for a `NULL` key),
lists a project's scopes with `getRunScopes(project)` (`RunScopeSummary`:
`key`, `projects`, `tags`, `runs`, `narrowedRuns`, `lastRun`,
`lastResult`; `NULL` keys skipped), and narrows `getHistory` with
`HistoryQueryOptions.scopeKey`, which keeps only repeatable runs of that
key.

## Migration 0010 — coverage per scope

`0010_coverage_scope.ts` (issue 807) records coverage per run
scope[^migration-0010]. Each coverage table gains `scope_key`, the scope's
identity (`all`, or `projects=…;tags=…`), as `TEXT NOT NULL DEFAULT
'all'`:

- `coverage_trends`: rebuilt (copied with its ids into
  `coverage_trends_scoped`, dropped, renamed). The unique constraint
  becomes `(project, scope_key, timestamp)`, so `writeTrends`' `INSERT OR
  REPLACE` can never overwrite another scope's row at the same timestamp,
  and its own index serves the per-scope lookups. Dropping the old table
  dropped its indexes, so `idx_coverage_trends_lookup(project)` and
  `idx_coverage_trends_run(run_id)` are recreated. A trend series is one
  project in one scope, and its 50-entry window is per series.
- `file_coverage`: ALTER. Existing rows take their run's
  `test_runs.scope_key` where the run has one, and `all` otherwise.
- `coverage_baselines`: rebuilt too, because SQLite cannot alter a table
  constraint in place. The unique constraint becomes `(project, kind,
  metric, pattern, scope_key)`, and every existing row copies over as
  `all`.

Only `kind = 'baseline'` rows vary by scope. `threshold` and `target` rows
restate the project's config, which is the same in every scope, and stay
under `all`. Every row written before the migration is the whole scope: a
trend or baseline row was only ever written by a whole run.

The reporter writes these tables only for a repeatable scope (see
[Decision 93](../decisions/93-coverage-per-scope.md)). `DataStore`'s
`writeCoverage`, `writeTrends` and `writeBaselines` take an optional
`scopeKey`, `all` when omitted. `DataReader`'s `getCoverage(project,
scopeKey?)`, `getTrends(project, limit?, scopeKey?)` and
`getBaselines(project, scopeKey?)` read one scope, `all` by default, and
`getCoverageScopes(project)` lists the scopes a project has a trend in
(`CoverageScopeSummary`: `key`, `entries`, `lastRun`; newest first).
`getCoverage` answers a scope other than `all` only from a run that
recorded that scope, with `scoped: true`; only `all` falls back to the
project's newest run. `getCoverageSource(project, scopeKey?)` names that
same run from its `test_runs` row (`timestamp`, `git_commit_sha`,
`git_branch`, `git_dirty`, `git_worktree_dir`).

A `kind = 'baseline'` row holds the highest total its scope has recorded
for a metric, with no cap at the target. The reporter raises it at the end
of each repeatable coverage run, and `vitest-agent coverage rebaseline` is
the one path that lowers it ([Decision
94](../decisions/94-coverage-ratchet-and-check.md)).

## Migration 0011 — imported runs

`0011_imported_runs.ts` (issue 810) adds two tables for runs loaded from a
`run.json` run record, normally a CI artifact[^migration-0011]:

- `imported_runs` — one row per project report of an imported record:
  `import_key` (`UNIQUE`), `origin` (`local` or `ci`), `provider`,
  `run_id`, `attempt`, `job`, `commit_sha`, `ref`, `project`, `timestamp`,
  `reason`, the `total` / `passed` / `failed` / `skipped` counts,
  `duration`, `scope_key`, `scope_repeatable` and `imported_at`.
- `imported_test_failures` — one row per failing test of that run
  (`module_path`, `full_name`, `duration`, `error_message`), with
  `imported_run_id` `ON DELETE CASCADE` from `imported_runs`.

They are separate from `test_runs` and `test_history` on purpose. A run
record lists failing modules only, so an imported run has no rows for
passing tests, and every reader of `test_runs` assumes a complete run. No
existing reader sees imported runs: only `DataReader.getImportedHistory`
reads them. `DataStore.importRuns` writes in one transaction, skips an
`import_key` already present, and keeps the newest 200
(`IMPORTED_RUNS_KEEP`) imported runs per project and origin.

`project` holds the report's `projectKey` (the Vitest project name, or
`default`), so an imported run joins the same project's history as a local
run. `import_key` joins the origin kind, provider, run id, attempt, job,
project and report timestamp. `scope_key` is the report's `scope.key`, and
`getImportedHistory`'s `scopeKey` filters on it. The jobs and matrix legs
of one CI run are separate rows that share `provider`, `run_id` and
`attempt`; the reader treats all of them as the latest run when the newest
row is one of them. These tables and their readers are experimental in
7.0 ([Decision 98](../decisions/98-imported-ci-run-records.md)).

[^migration-0011]: `../../packages/engine/src/migrations/0011_imported_runs.ts`
[^migration-0009]: `../../packages/engine/src/migrations/0009_run_scope.ts`
[^migration-0010]: `../../packages/engine/src/migrations/0010_coverage_scope.ts`
[^platform-ts]: `../../packages/engine/src/platform.ts:67`
[^stores]: `../../packages/engine/src/stores.ts:37`
[^index]: `../../packages/engine/src/migrations/index.ts:21`
[^migration-0001-header]: `../../packages/engine/src/migrations/0001_initial.ts:1`
[^migration-0001-test-runs]: `../../packages/engine/src/migrations/0001_initial.ts:109` (attribution CHECKs), `../../packages/engine/src/migrations/0001_initial.ts:120`
[^migration-0001-triggers]: `../../packages/engine/src/migrations/0001_initial.ts:857`
[^migration-0001-agents]: `../../packages/engine/src/migrations/0001_initial.ts:528`
[^migration-0001-behavior-id]: `../../packages/engine/src/migrations/0001_initial.ts:768`
[^migration-0002]: `../../packages/engine/src/migrations/0002_test_artifacts.ts:1`
[^migration-0005]: `../../packages/engine/src/migrations/0005_scrub_ci_env_vars.ts:1`
[^capture-env]: `../../packages/plugin/src/utils/capture-env.ts:1`
[^session-map]: `../../packages/engine/src/migrations/session_map_0001_initial.ts:1`
[^registry]: `../../packages/engine/src/migrations/registry_0001_initial.ts:1`

## Migration 0007 — trace-timeline steps

`0007_trace_steps.ts` (issue 737) creates `test_trace_steps`, a child of
`test_cases` (`test_case_id`, `ON DELETE CASCADE`, so run retention and
prunes reap steps with their cases) with a nullable `attempt_id` referencing
`test_attempts(id)` (`ON DELETE CASCADE`). Each row is one step of the
failed attempt: `ordinal`, `name` (Vitest's `vitest:` prefix removed),
`status` (`pass` / `fail` or `NULL`), `start_time` and `duration` in
milliseconds from the attempt start, `depth` (range nesting), `locator`, and
`location_file` / `location_line` / `location_column` (repo-relative when
under the project root). The table is new, so nothing is backfilled.

The source is the `internal:browserTrace` artifact Vitest 5.1 records for a
failed attempt under `experimental.traceTimeline` (`data: { retry, repeats,
entries[] }`, `entries[].range` pairing a start and an end entry). The
reporter reads that one `internal:` type, merges each range into one step,
drops `onAfterRetryTask`, keeps the last ten (as Vitest's own renderer does)
and writes them with `DataStore.writeTraceSteps`; the artifact itself is
never written to `test_artifacts`. `DataReader.getErrors` returns the steps
as `traceSteps` on every error of the test.
