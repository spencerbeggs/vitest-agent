import type {
	AgentReport,
	BehaviorDetail,
	BehaviorRow,
	BehaviorStatus,
	CacheManifest,
	CoverageBaselines,
	CoverageReport,
	FileCoverageReport,
	GoalDetail,
	GoalStatus,
	HistoryRecord,
	ModuleCacheStat,
	RunScope,
	StrayOutput,
	TestSeriesStats,
	TraceStep,
	TrendRecord,
} from "@vitest-agent/sdk";
import {
	DataStoreError,
	RunScopeFilter,
	StrayOutputSample,
	WHOLE_SCOPE_KEY,
	extractSqlReason,
	summarizeTestSeries,
} from "@vitest-agent/sdk";
import { DateTime, Effect, Layer, Option, Schema } from "effect";
import { SqlClient } from "effect/sql/SqlClient";
import type {
	AcceptanceMetrics,
	CitedArtifactRow,
	ClassificationQueryOptions,
	CommitChangesEntry,
	CoverageRunSource,
	CoverageScopeSummary,
	CurrentTddPhase,
	FailureSignatureDetail,
	FlakyTest,
	HistoryQueryOptions,
	HypothesisDetail,
	ImportedHistory,
	ImportedHistoryOptions,
	ImportedTestFailureSummary,
	LatestInvocation,
	MainAgentRef,
	ModuleCacheHistory,
	ModuleCacheHistoryOptions,
	ModuleListEntry,
	NoteRow,
	PersistedAttachment,
	PersistentFailure,
	ProjectRunSummary,
	RetriedTest,
	RetriedTestQueryOptions,
	RunScopeSummary,
	SessionDetail,
	SettingsListEntry,
	SettingsRow,
	StrayOutputHistory,
	StrayOutputHistoryOptions,
	SuiteListEntry,
	TagInventoryRow,
	TddArtifactRow,
	TddTaskDetail,
	TddTaskSummary,
	TestAnnotationRow,
	TestArtifactQueryOptions,
	TestArtifactRow,
	TestAttemptRow,
	TestError,
	TestListEntry,
	TestLookupOptions,
	TurnSearchOptions,
	TurnSummary,
} from "../services/DataReader.js";
import { DataReader } from "../services/DataReader.js";
import type { ArtifactKind, ArtifactSuite, ChangeKind, Phase } from "../services/DataStore.js";
import { historyKey } from "../services/HistoryTracker.js";

/** The `test_runs.stray_*` columns as a row reads them (all NULL when the run recorded nothing). */
interface StrayOutputColumns {
	readonly stray_total: number | null;
	readonly stray_stdout: number | null;
	readonly stray_stderr: number | null;
	readonly stray_bytes: number | null;
	readonly stray_samples: string | null;
}

const decodeStraySamples = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Array(StrayOutputSample)));

/**
 * The run's stray output from its `test_runs` row, or `null` when the row
 * recorded none (every `stray_*` column NULL: a run that wrote nothing, a
 * passthrough-mode run, or a row older than migration 0004). Pure; the
 * inverse is `DataStoreLive`'s `strayOutputColumns`. A samples column that
 * does not decode reads as no samples rather than failing the row.
 */
const strayOutputFromRow = (row: StrayOutputColumns): StrayOutput | null =>
	row.stray_total === null
		? null
		: {
				total: row.stray_total,
				stdout: row.stray_stdout ?? 0,
				stderr: row.stray_stderr ?? 0,
				bytes: row.stray_bytes ?? 0,
				samples: Option.getOrElse(decodeStraySamples(row.stray_samples ?? "[]"), () => []),
			};

/** The `test_runs.module_cache_*` columns as a row reads them (all NULL when the run recorded no stat). */
interface ModuleCacheColumns {
	readonly module_cache_enabled: number | null;
	readonly module_cache_transform_ms: number | null;
	readonly module_cache_tracked_ms: number | null;
	readonly module_cache_modules_written: number | null;
}

/**
 * The run's module cache stat from its `test_runs` row, or `null` when the row
 * recorded none (every column NULL: no timing data, or a row older than
 * migration 0008). Pure; the inverse is `DataStoreLive`'s `moduleCacheColumns`.
 * The share is derived, not stored.
 */
const moduleCacheFromRow = (row: ModuleCacheColumns): ModuleCacheStat | null =>
	row.module_cache_enabled === null || row.module_cache_transform_ms === null || row.module_cache_tracked_ms === null
		? null
		: {
				enabled: row.module_cache_enabled === 1,
				transformMs: row.module_cache_transform_ms,
				trackedMs: row.module_cache_tracked_ms,
				share: row.module_cache_tracked_ms > 0 ? row.module_cache_transform_ms / row.module_cache_tracked_ms : 0,
				...(row.module_cache_modules_written !== null && { modulesWritten: row.module_cache_modules_written }),
			};

/** The `test_runs.scope_*` columns as a row reads them (all NULL on a row older than migration 0009). */
interface ScopeColumns {
	readonly scope_key: string | null;
	readonly scope_projects: string | null;
	readonly scope_tags: string | null;
	readonly scope_repeatable: number | null;
	readonly scope_filters: string | null;
}

const decodeScopeProjects = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Array(Schema.String)));
const decodeScopeFilters = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Array(RunScopeFilter)));

/**
 * The run's scope from its `test_runs` row, or `null` when the row has no
 * scope key: a partial run recorded before migration 0009, whose filter was
 * never stored. Pure; the inverse is `DataStoreLive`'s `scopeColumns`.
 */
const scopeFromRow = (row: ScopeColumns): RunScope | null =>
	row.scope_key === null
		? null
		: {
				key: row.scope_key,
				projects:
					row.scope_projects === null ? null : Option.getOrElse(decodeScopeProjects(row.scope_projects), () => []),
				tags: row.scope_tags,
				repeatable: row.scope_repeatable !== 0,
				filters: Option.getOrElse(decodeScopeFilters(row.scope_filters ?? "[]"), () => []),
			};

/** @public */
export const DataReaderLive: Layer.Layer<DataReader, never, SqlClient> = Layer.effect(
	DataReader,
	Effect.gen(function* () {
		const sql = yield* SqlClient;

		/**
		 * The run whose `file_coverage` rows describe `runId`'s coverage.
		 *
		 * The reporter writes per-file coverage ONCE per invocation, under
		 * one run of that invocation (issue #622), while every project gets
		 * its own `test_runs` row. A project run's rows therefore live under
		 * the sibling run sharing its `invocation_id`. Preference order: the
		 * run itself when it carries rows (a database an older reporter wrote
		 * holds an identical copy under every run of the invocation — reading
		 * exactly one run keeps that layout deduplicated), else the lowest
		 * sibling run id that carries rows. A run whose invocation wrote no
		 * rows resolves to itself, so the caller's `WHERE run_id = ?` is
		 * simply empty. Never crosses an invocation boundary.
		 */
		const resolveCoverageRunId = (runId: number) =>
			Effect.gen(function* () {
				const rows = yield* sql<{ run_id: number }>`SELECT fc.run_id
					FROM file_coverage fc
					JOIN test_runs tr ON tr.id = fc.run_id
					WHERE tr.invocation_id = (SELECT invocation_id FROM test_runs WHERE id = ${runId})
					ORDER BY CASE WHEN fc.run_id = ${runId} THEN 0 ELSE 1 END, fc.run_id ASC
					LIMIT 1`;
				return rows[0]?.run_id ?? runId;
			});

		const getLatestRun = (project: string): Effect.Effect<Option.Option<AgentReport>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getLatestRun").pipe(Effect.annotateLogs({ project }));
				// Get the latest run for this project
				const runs = yield* sql<{
					id: number;
					timestamp: string;
					reason: string;
					duration: number;
					total: number;
					passed: number;
					failed: number;
					skipped: number;
					project: string;
					stray_total: number | null;
					stray_stdout: number | null;
					stray_stderr: number | null;
					stray_bytes: number | null;
					stray_samples: string | null;
					module_cache_enabled: number | null;
					module_cache_transform_ms: number | null;
					module_cache_tracked_ms: number | null;
					module_cache_modules_written: number | null;
					scope_key: string | null;
					scope_projects: string | null;
					scope_tags: string | null;
					scope_repeatable: number | null;
					scope_filters: string | null;
				}>`SELECT id, timestamp, reason, duration, total, passed, failed, skipped, project, stray_total, stray_stdout, stray_stderr, stray_bytes, stray_samples, module_cache_enabled, module_cache_transform_ms, module_cache_tracked_ms, module_cache_modules_written, scope_key, scope_projects, scope_tags, scope_repeatable, scope_filters
					FROM test_runs
					WHERE project = ${project}
					ORDER BY timestamp DESC LIMIT 1`;

				if (runs.length === 0) return Option.none();
				const run = runs[0];

				// Get failed modules with their test cases
				const failedModules = yield* sql<{
					file_path: string;
					module_state: string;
					module_duration: number | null;
					module_id: number;
				}>`SELECT f.path as file_path, tm.state as module_state, tm.duration as module_duration, tm.id as module_id
					FROM test_modules tm
					JOIN files f ON f.id = tm.file_id
					WHERE tm.run_id = ${run.id} AND tm.state = 'failed'`;

				// Bulk-fetch test cases and errors for all failed modules (3 queries instead of O(M×N))
				const moduleIds = failedModules.map((m) => m.module_id);

				const allTestCases =
					moduleIds.length > 0
						? yield* sql<{
								module_id: number;
								test_case_id: number;
								name: string;
								full_name: string;
								state: string;
								duration: number | null;
								flaky: number | null;
								slow: number | null;
								classification: string | null;
							}>`SELECT tc.module_id, tc.id as test_case_id, tc.name, tc.full_name, tc.state, tc.duration, tc.flaky, tc.slow, tc.classification
							FROM test_cases tc WHERE tc.module_id IN ${sql.in(moduleIds)}`
						: [];

				const allErrors =
					moduleIds.length > 0
						? yield* sql<{
								test_case_id: number | null;
								module_id: number | null;
								scope: string;
								message: string;
								stack: string | null;
								diff: string | null;
							}>`SELECT te.test_case_id, te.module_id, te.scope, te.message, te.stack, te.diff
							FROM test_errors te
							WHERE te.run_id = ${run.id}
							  AND te.module_id IN ${sql.in(moduleIds)}`
						: [];

				// Group in TypeScript
				type TestCaseRow = (typeof allTestCases)[number];
				type ErrorRow = (typeof allErrors)[number];
				const testsByModule = new Map<number, TestCaseRow[]>();
				for (const tc of allTestCases) {
					const arr = testsByModule.get(tc.module_id);
					if (arr) arr.push(tc);
					else testsByModule.set(tc.module_id, [tc]);
				}
				const errorsByTestCase = new Map<number, ErrorRow[]>();
				const errorsByModule = new Map<number, ErrorRow[]>();
				for (const e of allErrors) {
					if (e.scope === "test" && e.test_case_id != null) {
						const arr = errorsByTestCase.get(e.test_case_id);
						if (arr) arr.push(e);
						else errorsByTestCase.set(e.test_case_id, [e]);
					} else if (e.scope === "module" && e.module_id != null) {
						const arr = errorsByModule.get(e.module_id);
						if (arr) arr.push(e);
						else errorsByModule.set(e.module_id, [e]);
					}
				}

				const failedModuleReports = failedModules.map((mod) => {
					const tests = testsByModule.get(mod.module_id) ?? [];
					const modErrors = errorsByModule.get(mod.module_id) ?? [];

					const testReports = tests.map((tc) => {
						const tcErrors = errorsByTestCase.get(tc.test_case_id) ?? [];
						return {
							name: tc.name,
							fullName: tc.full_name,
							state: tc.state as "passed" | "failed" | "skipped" | "pending",
							...(tc.duration != null ? { duration: tc.duration } : {}),
							...(tc.flaky === 1 ? { flaky: true } : {}),
							...(tc.slow === 1 ? { slow: true } : {}),
							...(tcErrors.length > 0
								? {
										errors: tcErrors.map((e) => ({
											message: e.message,
											...(e.stack != null ? { stack: e.stack } : {}),
											...(e.diff != null ? { diff: e.diff } : {}),
										})),
									}
								: {}),
							...(tc.classification != null
								? {
										classification: tc.classification as
											| "stable"
											| "new-failure"
											| "persistent"
											| "flaky"
											| "recovered",
									}
								: {}),
						};
					});

					return {
						file: mod.file_path,
						state: mod.module_state as "passed" | "failed" | "skipped" | "pending",
						...(mod.module_duration != null ? { duration: mod.module_duration } : {}),
						...(modErrors.length > 0
							? {
									errors: modErrors.map((e) => ({
										message: e.message,
										...(e.stack != null ? { stack: e.stack } : {}),
										...(e.diff != null ? { diff: e.diff } : {}),
									})),
								}
							: {}),
						tests: testReports,
					};
				});

				// Get unhandled errors
				const unhandledErrors = yield* sql<{
					message: string;
					stack: string | null;
					diff: string | null;
				}>`SELECT message, stack, diff FROM test_errors
					WHERE run_id = ${run.id} AND scope = 'unhandled'`;

				// Get failed file paths
				const failedFiles = failedModules.map((m) => m.file_path);

				const projectName = run.project;
				const strayOutput = strayOutputFromRow(run);
				const moduleCache = moduleCacheFromRow(run);
				const scope = scopeFromRow(run);

				// Per-file coverage rows for this run, split into the two
				// tiers introduced by migration 0005. `lowCoverage`
				// surfaces threshold violations; `belowTarget` surfaces
				// aspirational-target gaps. Without this assembly, the
				// CLI's `coverage` subcommand had no per-file data to
				// render even though the rows were on disk. The rows live
				// under ONE run of the invocation (issue #622), so resolve
				// which run carries them first.
				const coverageRunId = yield* resolveCoverageRunId(run.id);
				const fileCovRows = yield* sql<{
					file_path: string;
					statements: number;
					branches: number;
					functions: number;
					lines: number;
					uncovered_lines: string | null;
					tier: string;
				}>`SELECT f.path AS file_path, fc.statements, fc.branches, fc.functions, fc.lines,
					   fc.uncovered_lines, fc.tier
					FROM file_coverage fc
					JOIN files f ON f.id = fc.file_id
					WHERE fc.run_id = ${coverageRunId}`;

				const lowCoverage = fileCovRows
					.filter((r) => r.tier === "below_threshold")
					.map((r) => ({
						file: r.file_path,
						summary: {
							statements: r.statements,
							branches: r.branches,
							functions: r.functions,
							lines: r.lines,
						},
						uncoveredLines: r.uncovered_lines ?? "",
					}));
				const belowTarget = fileCovRows
					.filter((r) => r.tier === "below_target")
					.map((r) => ({
						file: r.file_path,
						summary: {
							statements: r.statements,
							branches: r.branches,
							functions: r.functions,
							lines: r.lines,
						},
						uncoveredLines: r.uncovered_lines ?? "",
					}));

				const trendRows = yield* sql<{
					statements: number;
					branches: number;
					functions: number;
					lines: number;
				}>`SELECT statements, branches, functions, lines FROM coverage_trends WHERE run_id = ${run.id} LIMIT 1`;
				const totals = trendRows[0]
					? {
							statements: trendRows[0].statements,
							branches: trendRows[0].branches,
							functions: trendRows[0].functions,
							lines: trendRows[0].lines,
						}
					: { statements: 0, branches: 0, functions: 0, lines: 0 };

				const baselineRows = yield* sql<{
					metric: string;
					value: number;
				}>`SELECT metric, value FROM coverage_baselines
					WHERE project = '__global__' AND kind = 'baseline' AND pattern = ''
						AND scope_key = ${run.scope_key ?? WHOLE_SCOPE_KEY}`;
				const thresholds: { lines?: number; functions?: number; branches?: number; statements?: number } = {};
				for (const b of baselineRows) {
					if (b.metric === "lines") thresholds.lines = b.value;
					else if (b.metric === "functions") thresholds.functions = b.value;
					else if (b.metric === "branches") thresholds.branches = b.value;
					else if (b.metric === "statements") thresholds.statements = b.value;
				}

				const coverage =
					fileCovRows.length > 0 || trendRows.length > 0
						? {
								totals,
								thresholds: { global: thresholds, patterns: [] as Array<[string, typeof thresholds]> },
								scoped: run.scope_key !== null && run.scope_key !== WHOLE_SCOPE_KEY,
								lowCoverage,
								lowCoverageFiles: lowCoverage.map((f) => f.file),
								...(belowTarget.length > 0 ? { belowTarget, belowTargetFiles: belowTarget.map((f) => f.file) } : {}),
							}
						: undefined;

				const report: AgentReport = {
					timestamp: run.timestamp,
					project: projectName,
					reason: run.reason as "passed" | "failed" | "interrupted",
					summary: {
						total: run.total,
						passed: run.passed,
						failed: run.failed,
						skipped: run.skipped,
						duration: run.duration,
					},
					failed: failedModuleReports,
					unhandledErrors: unhandledErrors.map((e) => ({
						message: e.message,
						...(e.stack != null ? { stack: e.stack } : {}),
						...(e.diff != null ? { diff: e.diff } : {}),
					})),
					failedFiles,
					...(coverage ? { coverage } : {}),
					...(strayOutput !== null ? { strayOutput } : {}),
					...(moduleCache !== null ? { moduleCache } : {}),
					...(scope !== null ? { scope } : {}),
				};

				return Option.some(report);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_runs", reason: extractSqlReason(e) }),
				),
			);

		const getRunsByProject = (): Effect.Effect<ReadonlyArray<ProjectRunSummary>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getRunsByProject");
				const rows = yield* sql<{
					project: string;
					last_run: string | null;
					last_result: string | null;
					total: number;
					passed: number;
					failed: number;
					skipped: number;
					stray_total: number | null;
					stray_stdout: number | null;
					stray_stderr: number | null;
					stray_bytes: number | null;
					stray_samples: string | null;
					module_cache_enabled: number | null;
					module_cache_transform_ms: number | null;
					module_cache_tracked_ms: number | null;
					module_cache_modules_written: number | null;
					scope_key: string | null;
					scope_projects: string | null;
					scope_tags: string | null;
					scope_repeatable: number | null;
					scope_filters: string | null;
				}>`SELECT
						t1.project,
						t1.timestamp as last_run,
						t1.reason as last_result,
						t1.total,
						t1.passed,
						t1.failed,
						t1.skipped,
						t1.stray_total,
						t1.stray_stdout,
						t1.stray_stderr,
						t1.stray_bytes,
						t1.stray_samples,
						t1.module_cache_enabled,
						t1.module_cache_transform_ms,
						t1.module_cache_tracked_ms,
						t1.module_cache_modules_written,
						t1.scope_key,
						t1.scope_projects,
						t1.scope_tags,
						t1.scope_repeatable,
						t1.scope_filters
					FROM test_runs t1
					INNER JOIN (
						SELECT project, MAX(timestamp) as max_ts
						FROM test_runs
						GROUP BY project
					) t2 ON t1.project = t2.project
						AND t1.timestamp = t2.max_ts`;

				return rows.map((r) => ({
					project: r.project,
					lastRun: r.last_run,
					lastResult: r.last_result as "passed" | "failed" | "interrupted" | null,
					total: r.total,
					passed: r.passed,
					failed: r.failed,
					skipped: r.skipped,
					strayOutput: strayOutputFromRow(r),
					moduleCache: moduleCacheFromRow(r),
					scope: scopeFromRow(r),
				}));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_runs", reason: extractSqlReason(e) }),
				),
			);

		const getRunScopes = (project: string): Effect.Effect<ReadonlyArray<RunScopeSummary>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getRunScopes").pipe(Effect.annotateLogs({ project }));
				const rows = yield* sql<{
					scope_key: string;
					scope_projects: string | null;
					scope_tags: string | null;
					runs: number;
					narrowed_runs: number;
					last_run: string;
					last_result: string;
				}>`WITH ranked AS (
						SELECT scope_key, scope_projects, scope_tags, scope_repeatable, timestamp, reason,
							ROW_NUMBER() OVER (PARTITION BY scope_key ORDER BY timestamp DESC, id DESC) AS rn
						FROM test_runs
						WHERE project = ${project} AND scope_key IS NOT NULL
					)
					SELECT scope_key,
						MAX(CASE WHEN rn = 1 THEN scope_projects END) AS scope_projects,
						MAX(CASE WHEN rn = 1 THEN scope_tags END) AS scope_tags,
						COUNT(*) AS runs,
						SUM(CASE WHEN scope_repeatable = 0 THEN 1 ELSE 0 END) AS narrowed_runs,
						MAX(timestamp) AS last_run,
						MAX(CASE WHEN rn = 1 THEN reason END) AS last_result
					FROM ranked
					GROUP BY scope_key
					ORDER BY last_run DESC`;
				return rows.map((r) => ({
					key: r.scope_key,
					projects:
						r.scope_projects === null ? null : Option.getOrElse(decodeScopeProjects(r.scope_projects), () => []),
					tags: r.scope_tags,
					runs: r.runs,
					narrowedRuns: r.narrowed_runs,
					lastRun: r.last_run,
					lastResult: r.last_result as "passed" | "failed" | "interrupted",
				}));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_runs", reason: extractSqlReason(e) }),
				),
			);

		const getModuleCacheHistory = (
			options: ModuleCacheHistoryOptions = {},
		): Effect.Effect<ModuleCacheHistory, DataStoreError> =>
			Effect.gen(function* () {
				const limit = options.limit ?? 10;
				yield* Effect.logDebug("getModuleCacheHistory").pipe(
					Effect.annotateLogs({ project: options.project ?? "*", limit }),
				);
				const rows = yield* sql<ModuleCacheColumns & { project: string; timestamp: string }>`SELECT
						project,
						timestamp,
						module_cache_enabled,
						module_cache_transform_ms,
						module_cache_tracked_ms,
						module_cache_modules_written
					FROM test_runs
					WHERE module_cache_enabled IS NOT NULL
					${options.project !== undefined ? sql`AND project = ${options.project}` : sql``}
					ORDER BY timestamp DESC, id DESC
					LIMIT ${limit}`;
				const runs = rows.flatMap((row) => {
					const moduleCache = moduleCacheFromRow(row);
					return moduleCache === null ? [] : [{ project: row.project, timestamp: row.timestamp, moduleCache }];
				});
				return { runs };
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_runs", reason: extractSqlReason(e) }),
				),
			);

		const getStrayOutputHistory = (
			options: StrayOutputHistoryOptions = {},
		): Effect.Effect<StrayOutputHistory, DataStoreError> =>
			Effect.gen(function* () {
				const limit = options.limit ?? 10;
				yield* Effect.logDebug("getStrayOutputHistory").pipe(
					Effect.annotateLogs({ project: options.project ?? "*", limit }),
				);
				// One row per invocation, newest first: every project row of an
				// invocation carries the same stray output, so MAX() over the group
				// reads that one copy and a multi-project run counts once.
				const rows = yield* sql<StrayOutputColumns & { timestamp: string }>`SELECT
						MAX(timestamp) AS timestamp,
						MAX(stray_total) AS stray_total,
						MAX(stray_stdout) AS stray_stdout,
						MAX(stray_stderr) AS stray_stderr,
						MAX(stray_bytes) AS stray_bytes,
						MAX(stray_samples) AS stray_samples
					FROM test_runs
					${options.project !== undefined ? sql`WHERE project = ${options.project}` : sql``}
					GROUP BY invocation_id
					ORDER BY timestamp DESC
					LIMIT ${limit}`;
				const recorded = rows.map(strayOutputFromRow);
				return {
					runs: rows.length,
					runsWithStrayOutput: recorded.filter((s) => s !== null).length,
					latest: recorded[0] ?? null,
				};
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_runs", reason: extractSqlReason(e) }),
				),
			);

		const getHistory = (project: string, options?: HistoryQueryOptions): Effect.Effect<HistoryRecord, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getHistory").pipe(Effect.annotateLogs({ project, ...options }));
				const testName = options?.testName ?? null;
				const modulePath = options?.modulePath ?? null;
				// Per-test run cap, not a row-count LIMIT — a project can have many
				// tests, and a flat LIMIT would starve later tests in the
				// (module_path, full_name) ORDER BY instead of trimming each
				// test's own run history. Default 20 keeps a single-test /
				// single-module query bounded (issue #212 — an unfiltered
				// query previously returned the whole project's history, up to
				// 334KB for one real repro).
				const limit = options?.limit ?? 20;
				// Issue #769: every worktree of a repository shares one data.db, so
				// `worktreeDir` keeps the runs recorded from that checkout (plus
				// older runs that recorded none), and `maxTests` caps the number
				// of tests: a project-only call returned every test, ~460 KB on a
				// large repo. The cap keeps tests with a failure in the window
				// first; the output order stays module path, then name.
				const worktreeDir = options?.worktreeDir ?? null;
				const maxTests = options?.maxTests ?? null;
				const scopeKey = options?.scopeKey ?? null;
				const rows = yield* sql<{
					module_path: string;
					full_name: string;
					timestamp: string;
					state: string;
					branch: string | null;
					worktree_dir: string | null;
					total_tests: number;
				}>`WITH scoped AS (
						SELECT th.module_path, th.full_name, th.timestamp, th.state,
							COALESCE(r.git_branch, r.branch) AS branch, r.git_worktree_dir AS worktree_dir
						FROM test_history th
						JOIN test_runs r ON r.id = th.run_id
						WHERE th.project = ${project}
							AND (${testName} IS NULL OR th.full_name = ${testName})
							AND (${modulePath} IS NULL OR th.module_path = ${modulePath})
							AND (${worktreeDir} IS NULL OR r.git_worktree_dir IS NULL OR r.git_worktree_dir = ${worktreeDir})
							AND (${scopeKey} IS NULL OR (r.scope_key = ${scopeKey} AND r.scope_repeatable = 1))
					),
					ranked AS (
						SELECT *, ROW_NUMBER() OVER (
							PARTITION BY module_path, full_name
							ORDER BY timestamp DESC
						) AS rn
						FROM scoped
					),
					windowed AS (SELECT * FROM ranked WHERE rn <= ${limit}),
					tests AS (
						SELECT module_path, full_name, MAX(CASE WHEN state = 'failed' THEN 1 ELSE 0 END) AS has_fail
						FROM windowed
						WHERE state IN ('passed', 'failed')
						GROUP BY module_path, full_name
					),
					ordered AS (
						SELECT module_path, full_name,
							ROW_NUMBER() OVER (ORDER BY has_fail DESC, module_path, full_name) AS test_rank,
							COUNT(*) OVER () AS total_tests
						FROM tests
					)
					SELECT w.module_path, w.full_name, w.timestamp, w.state, w.branch, w.worktree_dir, o.total_tests
					FROM windowed w
					JOIN ordered o ON o.module_path = w.module_path AND o.full_name = w.full_name
					WHERE (${maxTests} IS NULL OR o.test_rank <= ${maxTests})
					ORDER BY w.module_path, w.full_name, w.timestamp DESC`;

				// Group by the composite (module_path, full_name) key so identically
				// named tests in different files are tracked as distinct series.
				interface Run {
					timestamp: string;
					state: "passed" | "failed";
					branch: string | null;
					worktreeDir: string | null;
				}
				const testsMap = new Map<string, { modulePath: string; fullName: string; runs: Array<Run> }>();
				for (const row of rows) {
					// Only include passed/failed states per HistoryRecord schema
					if (row.state !== "passed" && row.state !== "failed") continue;
					const run: Run = {
						timestamp: row.timestamp,
						state: row.state,
						branch: row.branch,
						worktreeDir: row.worktree_dir,
					};
					const key = historyKey(row.module_path, row.full_name);
					const existing = testsMap.get(key);
					if (existing) {
						existing.runs.push(run);
					} else {
						testsMap.set(key, { modulePath: row.module_path, fullName: row.full_name, runs: [run] });
					}
				}

				const tests = Array.from(testsMap.values()).map(({ modulePath, fullName, runs }) => ({
					modulePath,
					fullName,
					runs,
				}));

				// Use the latest timestamp across all tests, not just the first test
				const latestTimestamp = tests.reduce((latest, t) => {
					const ts = t.runs[0]?.timestamp ?? "";
					if (ts > latest) return ts;
					return latest;
				}, "");

				const record: HistoryRecord = {
					project,
					updatedAt: latestTimestamp || DateTime.formatIso(yield* DateTime.now),
					tests,
					totalTests: rows[0]?.total_tests ?? 0,
				};

				return record;
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_history", reason: extractSqlReason(e) }),
				),
			);

		/**
		 * Shared read for the `coverage_baselines` table's per-`kind` rows
		 * (`baseline` / `threshold` / `target`). Returns `Option.none()` when
		 * no rows of that kind were ever persisted, so a caller can tell
		 * "never configured" apart from "configured with zero metrics"
		 * (issue #237).
		 */
		const getCoveragePolicy = (
			kind: "baseline" | "threshold" | "target",
			project: string,
			scopeKey: string = WHOLE_SCOPE_KEY,
		): Effect.Effect<Option.Option<CoverageBaselines>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getCoveragePolicy").pipe(Effect.annotateLogs({ kind, project, scopeKey }));
				const rows = yield* sql<{
					metric: string;
					value: number;
					pattern: string;
					updated_at: string;
				}>`SELECT metric, value, pattern, updated_at
					FROM coverage_baselines
					WHERE project = ${project} AND kind = ${kind} AND scope_key = ${scopeKey}
					ORDER BY pattern, metric`;

				if (rows.length === 0) return Option.none();

				const global: Record<string, number> = {};
				const patternsMap = new Map<string, Record<string, number>>();
				let updatedAt = rows[0].updated_at;

				for (const row of rows) {
					if (row.updated_at > updatedAt) updatedAt = row.updated_at;
					if (row.pattern === "") {
						global[row.metric] = row.value;
					} else {
						const existing = patternsMap.get(row.pattern);
						if (existing) {
							existing[row.metric] = row.value;
						} else {
							patternsMap.set(row.pattern, { [row.metric]: row.value });
						}
					}
				}

				const patterns: Array<[string, Record<string, number>]> = Array.from(patternsMap.entries());

				const baselines: CoverageBaselines = {
					updatedAt,
					global,
					patterns,
				};

				return Option.some(baselines);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "coverage_baselines", reason: extractSqlReason(e) }),
				),
			);

		const getBaselines = (
			project: string,
			scopeKey: string = WHOLE_SCOPE_KEY,
		): Effect.Effect<Option.Option<CoverageBaselines>, DataStoreError> =>
			getCoveragePolicy("baseline", project, scopeKey);

		const getCoverageScopes = (project: string): Effect.Effect<ReadonlyArray<CoverageScopeSummary>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getCoverageScopes").pipe(Effect.annotateLogs({ project }));
				const rows = yield* sql<{ scope_key: string; entries: number; last_run: string }>`
					SELECT scope_key, COUNT(*) AS entries, MAX(timestamp) AS last_run
					FROM coverage_trends
					WHERE project = ${project}
					GROUP BY scope_key
					ORDER BY last_run DESC`;
				return rows.map((r) => ({ key: r.scope_key, entries: r.entries, lastRun: r.last_run }));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "coverage_trends", reason: extractSqlReason(e) }),
				),
			);

		const getTrends = (
			project: string,
			limit?: number,
			scopeKey: string = WHOLE_SCOPE_KEY,
		): Effect.Effect<Option.Option<TrendRecord>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getTrends").pipe(Effect.annotateLogs({ project, limit: limit ?? 50, scopeKey }));
				const effectiveLimit = limit ?? 50;
				const rows = yield* sql<{
					timestamp: string;
					lines: number;
					functions: number;
					branches: number;
					statements: number;
					direction: string;
					targets_hash: string | null;
				}>`SELECT timestamp, lines, functions, branches, statements, direction, targets_hash
					FROM coverage_trends
					WHERE project = ${project} AND scope_key = ${scopeKey}
					ORDER BY timestamp DESC
					LIMIT ${effectiveLimit}`;

				if (rows.length === 0) return Option.none();

				// Compute deltas (rows are newest-first, reverse for chronological order)
				const chronological = [...rows].reverse();
				const entries = chronological.map((row, i) => {
					const prev = i > 0 ? chronological[i - 1] : null;
					return {
						timestamp: row.timestamp,
						coverage: {
							lines: row.lines,
							functions: row.functions,
							branches: row.branches,
							statements: row.statements,
						},
						delta: prev
							? {
									lines: row.lines - prev.lines,
									functions: row.functions - prev.functions,
									branches: row.branches - prev.branches,
									statements: row.statements - prev.statements,
								}
							: { lines: 0, functions: 0, branches: 0, statements: 0 },
						direction: row.direction as "improving" | "regressing" | "stable",
						...(row.targets_hash != null ? { targetsHash: row.targets_hash } : {}),
					};
				});

				const record: TrendRecord = { entries };
				return Option.some(record);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "coverage_trends", reason: extractSqlReason(e) }),
				),
			);

		const getFlaky = (
			project: string,
			options?: ClassificationQueryOptions,
		): Effect.Effect<ReadonlyArray<FlakyTest>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getFlaky").pipe(Effect.annotateLogs({ project, ...options }));
				// Same optional-predicate shape as getHistory: one query serves the
				// scoped and unscoped calls. Without these, a caller that narrowed
				// `getHistory` to one test still got the whole project's flaky set
				// back alongside it (issue #243).
				const testName = options?.testName ?? null;
				const modulePath = options?.modulePath ?? null;
				const worktreeDir = options?.worktreeDir ?? null;
				const rows = yield* sql<{
					full_name: string;
					module_path: string;
					project: string;
					pass_count: number;
					fail_count: number;
					last_state: string;
					last_timestamp: string;
				}>`SELECT
						th1.full_name,
						th1.module_path,
						th1.project,
						SUM(CASE WHEN th1.state = 'passed' THEN 1 ELSE 0 END) as pass_count,
						SUM(CASE WHEN th1.state = 'failed' THEN 1 ELSE 0 END) as fail_count,
						(SELECT state FROM test_history th2
						 WHERE th2.full_name = th1.full_name
						   AND th2.module_path = th1.module_path
						   AND th2.project = th1.project
						 ORDER BY timestamp DESC LIMIT 1) as last_state,
						MAX(th1.timestamp) as last_timestamp
					FROM test_history th1
					WHERE th1.project = ${project}
						AND (${testName} IS NULL OR th1.full_name = ${testName})
						AND (${modulePath} IS NULL OR th1.module_path = ${modulePath})
						AND (${worktreeDir} IS NULL OR th1.run_id IN (
							SELECT id FROM test_runs WHERE git_worktree_dir IS NULL OR git_worktree_dir = ${worktreeDir}
						))
					GROUP BY th1.full_name, th1.module_path, th1.project
					-- Flaky means oscillation, not a clean recovery. A test with both
						-- passes and fails is only flaky when at least one failure occurs at
						-- or after the earliest pass (a fail-after-pass regression). A
						-- monotonic red->green cycle — every failure precedes every pass — is
						-- a recovery, not flakiness, so it is excluded here. ISO-8601
						-- timestamps compare lexicographically. Grouping keys on module_path
						-- so same-named tests in different files stay distinct series.
						HAVING pass_count > 0 AND fail_count > 0
							AND MAX(CASE WHEN th1.state = 'failed' THEN th1.timestamp END)
								>= MIN(CASE WHEN th1.state = 'passed' THEN th1.timestamp END)`;

				return rows.map((r) => ({
					fullName: r.full_name,
					modulePath: r.module_path,
					project: r.project,
					passCount: r.pass_count,
					failCount: r.fail_count,
					lastState: r.last_state as "passed" | "failed",
					lastTimestamp: r.last_timestamp,
				}));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_history", reason: extractSqlReason(e) }),
				),
			);

		const getPersistentFailures = (
			project: string,
			options?: ClassificationQueryOptions,
		): Effect.Effect<ReadonlyArray<PersistentFailure>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getPersistentFailures").pipe(Effect.annotateLogs({ project, ...options }));
				const testName = options?.testName ?? null;
				const modulePath = options?.modulePath ?? null;
				const worktreeDir = options?.worktreeDir ?? null;
				// Single query with window functions to find tests with 2+ consecutive
				// trailing failures (replaces previous N+1 pattern)
				const rows = yield* sql<{
					full_name: string;
					module_path: string;
					project: string;
					consecutive_failures: number;
					first_failed_at: string;
					last_failed_at: string;
					last_error_message: string | null;
				}>`WITH ranked AS (
					SELECT full_name, module_path, project, state, timestamp, error_message,
						ROW_NUMBER() OVER (
							PARTITION BY project, module_path, full_name
							ORDER BY timestamp DESC
						) as rn
					FROM test_history
					WHERE project = ${project}
						AND (${testName} IS NULL OR full_name = ${testName})
						AND (${modulePath} IS NULL OR module_path = ${modulePath})
						AND (${worktreeDir} IS NULL OR run_id IN (
							SELECT id FROM test_runs WHERE git_worktree_dir IS NULL OR git_worktree_dir = ${worktreeDir}
						))
				),
				streak AS (
					SELECT full_name, module_path, project, state, timestamp, error_message, rn,
						MIN(CASE WHEN state != 'failed' THEN rn END) OVER (
							PARTITION BY project, module_path, full_name
						) as first_pass_rn
					FROM ranked
				)
				SELECT
					full_name, module_path, project,
					COUNT(*) as consecutive_failures,
					MIN(timestamp) as first_failed_at,
					MAX(timestamp) as last_failed_at,
					(SELECT error_message FROM streak s2
					 WHERE s2.full_name = streak.full_name
					   AND s2.module_path = streak.module_path
					   AND s2.project = streak.project
					   AND s2.rn = 1) as last_error_message
				FROM streak
				WHERE state = 'failed'
					AND (first_pass_rn IS NULL OR rn < first_pass_rn)
				GROUP BY full_name, module_path, project
				HAVING consecutive_failures >= 2`;

				return rows.map((row) => ({
					fullName: row.full_name,
					modulePath: row.module_path,
					project: row.project,
					consecutiveFailures: row.consecutive_failures,
					firstFailedAt: row.first_failed_at,
					lastFailedAt: row.last_failed_at,
					lastErrorMessage: row.last_error_message,
				}));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_history", reason: extractSqlReason(e) }),
				),
			);

		const getFileCoverage = (runId: number): Effect.Effect<ReadonlyArray<FileCoverageReport>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getFileCoverage").pipe(Effect.annotateLogs({ runId }));
				// Rows live under one run of the invocation (issue #622).
				const coverageRunId = yield* resolveCoverageRunId(runId);
				const rows = yield* sql<{
					file_path: string;
					statements: number;
					branches: number;
					functions: number;
					lines: number;
					uncovered_lines: string | null;
				}>`SELECT f.path as file_path, fc.statements, fc.branches, fc.functions, fc.lines, fc.uncovered_lines
					FROM file_coverage fc
					JOIN files f ON f.id = fc.file_id
					WHERE fc.run_id = ${coverageRunId}`;

				return rows.map((r) => ({
					file: r.file_path,
					summary: {
						statements: r.statements,
						branches: r.branches,
						functions: r.functions,
						lines: r.lines,
					},
					uncoveredLines: r.uncovered_lines ?? "",
				}));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "file_coverage", reason: extractSqlReason(e) }),
				),
			);

		/**
		 * The project's newest run that recorded coverage in one scope.
		 * Coverage is an opt-in run (#805), so the newest run usually has
		 * none: a coverage run followed by a plain run must still answer from
		 * the coverage run. Every recorded coverage run writes a
		 * `coverage_trends` row under each project's run, carrying the run's
		 * scope key, which marks it (issue 807). The whole scope alone falls
		 * back to the project's newest run: a database written before scopes
		 * existed can hold per-file rows with no trend row.
		 */
		const findCoverageRun = (project: string, scopeKey: string) =>
			Effect.gen(function* () {
				const coverageRuns = yield* sql<{ id: number }>`SELECT tr.id FROM test_runs tr
					WHERE tr.project = ${project}
						AND EXISTS (
							SELECT 1 FROM coverage_trends ct WHERE ct.run_id = tr.id AND ct.scope_key = ${scopeKey}
						)
					ORDER BY tr.timestamp DESC, tr.id DESC LIMIT 1`;
				if (coverageRuns.length > 0 || scopeKey !== WHOLE_SCOPE_KEY) return coverageRuns;
				return yield* sql<{ id: number }>`SELECT id FROM test_runs
					WHERE project = ${project}
					ORDER BY timestamp DESC, id DESC LIMIT 1`;
			});

		const getCoverageSource = (
			project: string,
			scopeKey: string = WHOLE_SCOPE_KEY,
		): Effect.Effect<Option.Option<CoverageRunSource>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getCoverageSource").pipe(Effect.annotateLogs({ project, scopeKey }));
				const runs = yield* findCoverageRun(project, scopeKey);
				if (runs.length === 0) return Option.none();
				const rows = yield* sql<{
					id: number;
					timestamp: string;
					git_commit_sha: string | null;
					git_branch: string | null;
					git_dirty: number | null;
					git_worktree_dir: string | null;
				}>`SELECT id, timestamp, git_commit_sha, git_branch, git_dirty, git_worktree_dir
					FROM test_runs WHERE id = ${runs[0].id}`;
				const row = rows[0];
				if (row === undefined) return Option.none();
				return Option.some({
					runId: row.id,
					timestamp: row.timestamp,
					scopeKey,
					commitSha: row.git_commit_sha,
					branch: row.git_branch,
					dirty: row.git_dirty === null ? null : row.git_dirty === 1,
					worktreeDir: row.git_worktree_dir,
				});
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_runs", reason: extractSqlReason(e) }),
				),
			);

		const getCoverage = (
			project: string,
			scopeKey: string = WHOLE_SCOPE_KEY,
		): Effect.Effect<Option.Option<CoverageReport>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getCoverage").pipe(Effect.annotateLogs({ project, scopeKey }));
				const isWholeScope = scopeKey === WHOLE_SCOPE_KEY;

				// 1. Find the project's newest run that recorded coverage.
				const runs = yield* findCoverageRun(project, scopeKey);

				if (runs.length === 0) return Option.none();
				const projectRunId = runs[0].id;
				// The run carrying this invocation's per-file rows (issue #622):
				// the chosen run itself when it has them, else its sibling.
				const runId = yield* resolveCoverageRunId(projectRunId);

				// 2. Query file_coverage joined with files for that run_id. The
				// reporter writes one row per file that falls below EITHER bar,
				// tagged with `tier`: 'below_threshold' (fails the enforced
				// Vitest thresholds) or 'below_target' (passes thresholds but
				// misses the aspirational coverageTargets). Read both tiers back
				// distinctly rather than folding everything into one list under
				// the "lowCoverage" label (issue #237).
				const fileCoverageRows = yield* sql<{
					file_path: string;
					statements: number;
					branches: number;
					functions: number;
					lines: number;
					uncovered_lines: string | null;
					tier: "below_threshold" | "below_target";
				}>`SELECT f.path as file_path, fc.statements, fc.branches, fc.functions, fc.lines, fc.uncovered_lines, fc.tier
					FROM file_coverage fc JOIN files f ON f.id = fc.file_id
					WHERE fc.run_id = ${runId}`;

				// 3. Get totals from the chosen run's own coverage_trends row, so
				// the totals and the per-file tiers describe one run.
				// When file_coverage is empty (all files above threshold), trends are
				// the only source of coverage info — fall back to a totals-only report
				// rather than returning "no coverage data".
				const trendRows = yield* sql<{
					statements: number;
					branches: number;
					functions: number;
					lines: number;
				}>`SELECT statements, branches, functions, lines
					FROM coverage_trends
					WHERE run_id = ${projectRunId}
					ORDER BY timestamp DESC LIMIT 1`;

				if (fileCoverageRows.length === 0 && trendRows.length === 0) {
					return Option.none();
				}

				// Compute totals: use trends if available, otherwise approximate
				// from file coverage averages (imprecise without per-file
				// statement counts, but acceptable when trend data is unavailable)
				let totals: { statements: number; branches: number; functions: number; lines: number };
				if (trendRows.length > 0) {
					totals = {
						statements: trendRows[0].statements,
						branches: trendRows[0].branches,
						functions: trendRows[0].functions,
						lines: trendRows[0].lines,
					};
				} else {
					const count = fileCoverageRows.length;
					totals = {
						statements: fileCoverageRows.reduce((sum, r) => sum + r.statements, 0) / count,
						branches: fileCoverageRows.reduce((sum, r) => sum + r.branches, 0) / count,
						functions: fileCoverageRows.reduce((sum, r) => sum + r.functions, 0) / count,
						lines: fileCoverageRows.reduce((sum, r) => sum + r.lines, 0) / count,
					};
				}

				// 4. Read the three distinct coverage-policy facets. Each is
				// Option.none() when that kind was never persisted for this
				// project — a run with no `coverage.thresholds` configured
				// leaves `thresholds.global` genuinely empty rather than
				// falling back to the ratcheted baseline (issue #237).
				const thresholdsOpt = yield* getCoveragePolicy("threshold", "__global__");
				const targetsOpt = yield* getCoveragePolicy("target", "__global__");
				const baselinesOpt = yield* getCoveragePolicy("baseline", "__global__", scopeKey);

				const thresholds = Option.getOrElse(thresholdsOpt, () => ({
					updatedAt: "",
					global: {} as Record<string, number>,
					patterns: [] as Array<[string, Record<string, number>]>,
				}));
				const baselines = Option.getOrElse(baselinesOpt, () => ({
					updatedAt: "",
					global: {} as Record<string, number>,
					patterns: [] as Array<[string, Record<string, number>]>,
				}));

				const toFileCoverageReport = (r: (typeof fileCoverageRows)[number]): FileCoverageReport => ({
					file: r.file_path,
					summary: {
						statements: r.statements,
						branches: r.branches,
						functions: r.functions,
						lines: r.lines,
					},
					uncoveredLines: r.uncovered_lines ?? "",
				});

				// 5. Split file_coverage rows by tier. `lowCoverage` = files
				// failing the enforced threshold; `belowTarget` = files passing
				// thresholds but missing the aspirational target.
				const lowCoverage: FileCoverageReport[] = fileCoverageRows
					.filter((r) => r.tier === "below_threshold")
					.map(toFileCoverageReport);
				const belowTarget: FileCoverageReport[] = fileCoverageRows
					.filter((r) => r.tier === "below_target")
					.map(toFileCoverageReport);

				const report: CoverageReport = {
					totals,
					thresholds: {
						global: thresholds.global,
						patterns: thresholds.patterns,
					},
					...(Option.isSome(targetsOpt)
						? { targets: { global: targetsOpt.value.global, patterns: targetsOpt.value.patterns } }
						: {}),
					baselines: {
						global: baselines.global,
						patterns: baselines.patterns,
					},
					// A slice's totals are not judged against the workspace's
					// targets, the same as on the run that recorded them.
					scoped: !isWholeScope,
					lowCoverage,
					lowCoverageFiles: lowCoverage.map((f) => f.file),
					...(belowTarget.length > 0 ? { belowTarget, belowTargetFiles: belowTarget.map((f) => f.file) } : {}),
				};

				return Option.some(report);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "file_coverage", reason: extractSqlReason(e) }),
				),
			);

		const getTestsForFile = (filePath: string): Effect.Effect<ReadonlyArray<string>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getTestsForFile").pipe(Effect.annotateLogs({ filePath }));
				const rows = yield* sql<{
					path: string;
				}>`SELECT DISTINCT f.path
					FROM source_test_map stm
					JOIN files sf ON sf.id = stm.source_file_id
					JOIN test_modules tm ON tm.id = stm.test_module_id
					JOIN files f ON f.id = tm.file_id
					WHERE sf.path = ${filePath}
					ORDER BY f.path`;

				return rows.map((r) => r.path);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "source_test_map", reason: extractSqlReason(e) }),
				),
			);

		const getErrors = (project: string, errorName?: string): Effect.Effect<ReadonlyArray<TestError>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getErrors").pipe(Effect.annotateLogs({ project, errorName: errorName ?? null }));
				// Get the latest run for this project
				const runs = yield* sql<{
					id: number;
				}>`SELECT id FROM test_runs
					WHERE project = ${project}
					ORDER BY timestamp DESC LIMIT 1`;

				if (runs.length === 0) return [];

				const runId = runs[0].id;

				// LEFT JOIN to stack_frames is filtered to ordinal=0 so the
				// row collapses to a single "top frame" per error. Errors
				// with no recorded frames produce top_stack_frame_id=null.
				const baseQuery = errorName
					? sql<{
							id: number;
							top_stack_frame_id: number | null;
							name: string | null;
							message: string;
							diff: string | null;
							actual: string | null;
							expected: string | null;
							stack: string | null;
							scope: string;
							test_full_name: string | null;
							module_file: string | null;
							retry_index: number | null;
							repeat_index: number | null;
							test_case_id: number | null;
						}>`SELECT te.id, te.test_case_id, sf.id AS top_stack_frame_id,
							te.name, te.message, te.diff, te.actual, te.expected, te.stack, te.scope,
							tc.full_name as test_full_name,
							f.path as module_file,
							ta.retry_index, ta.repeat_index
						FROM test_errors te
						LEFT JOIN test_attempts ta ON ta.id = te.attempt_id
						LEFT JOIN test_cases tc ON tc.id = te.test_case_id
						LEFT JOIN test_modules tm ON tm.id = COALESCE(te.module_id, tc.module_id)
						LEFT JOIN files f ON f.id = tm.file_id
						LEFT JOIN stack_frames sf ON sf.error_id = te.id AND sf.ordinal = 0
						WHERE te.run_id = ${runId} AND te.name = ${errorName}`
					: sql<{
							id: number;
							top_stack_frame_id: number | null;
							name: string | null;
							message: string;
							diff: string | null;
							actual: string | null;
							expected: string | null;
							stack: string | null;
							scope: string;
							test_full_name: string | null;
							module_file: string | null;
							retry_index: number | null;
							repeat_index: number | null;
							test_case_id: number | null;
						}>`SELECT te.id, te.test_case_id, sf.id AS top_stack_frame_id,
							te.name, te.message, te.diff, te.actual, te.expected, te.stack, te.scope,
							tc.full_name as test_full_name,
							f.path as module_file,
							ta.retry_index, ta.repeat_index
						FROM test_errors te
						LEFT JOIN test_attempts ta ON ta.id = te.attempt_id
						LEFT JOIN test_cases tc ON tc.id = te.test_case_id
						LEFT JOIN test_modules tm ON tm.id = COALESCE(te.module_id, tc.module_id)
						LEFT JOIN files f ON f.id = tm.file_id
						LEFT JOIN stack_frames sf ON sf.error_id = te.id AND sf.ordinal = 0
						WHERE te.run_id = ${runId}`;

				const rows = yield* baseQuery;

				// Trace-timeline steps are keyed to the test case: every error of a
				// test serves the same ordered list (empty when none was recorded).
				const caseIds = [...new Set(rows.flatMap((r) => (r.test_case_id === null ? [] : [r.test_case_id])))];
				const stepsByCase = new Map<number, Array<TraceStep>>();
				if (caseIds.length > 0) {
					const stepRows = yield* sql<{
						test_case_id: number;
						name: string;
						status: string | null;
						start_time: number;
						duration: number | null;
						depth: number;
						locator: string | null;
						location_file: string | null;
						location_line: number | null;
						location_column: number | null;
					}>`SELECT test_case_id, name, status, start_time, duration, depth, locator,
							location_file, location_line, location_column
						FROM test_trace_steps WHERE test_case_id IN ${sql.in(caseIds)} ORDER BY test_case_id, ordinal, id`;
					for (const s of stepRows) {
						const list = stepsByCase.get(s.test_case_id) ?? [];
						stepsByCase.set(s.test_case_id, list);
						list.push({
							name: s.name,
							...(s.status === "pass" || s.status === "fail" ? { status: s.status } : {}),
							startTime: s.start_time,
							...(s.duration !== null && { duration: s.duration }),
							depth: s.depth,
							...(s.locator !== null && { locator: s.locator }),
							...(s.location_file !== null &&
								s.location_line !== null &&
								s.location_column !== null && {
									location: { file: s.location_file, line: s.location_line, column: s.location_column },
								}),
						});
					}
				}

				return rows.map((r) => ({
					id: r.id,
					topStackFrameId: r.top_stack_frame_id,
					name: r.name,
					message: r.message,
					diff: r.diff,
					actual: r.actual,
					expected: r.expected,
					stack: r.stack,
					scope: r.scope as "test" | "suite" | "module" | "unhandled",
					testFullName: r.test_full_name,
					moduleFile: r.module_file,
					attempt:
						r.retry_index !== null && r.repeat_index !== null
							? { retryIndex: r.retry_index, repeatIndex: r.repeat_index }
							: null,
					traceSteps: r.test_case_id === null ? [] : (stepsByCase.get(r.test_case_id) ?? []),
				}));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_errors", reason: extractSqlReason(e) }),
				),
			);

		// `worktreeDir` (issue #769) picks the latest run recorded from that
		// checkout, or one that recorded none; unset is any checkout.
		const latestRunId = (project: string, worktreeDir: string | null = null) =>
			Effect.gen(function* () {
				const runs = yield* sql<{
					id: number;
				}>`SELECT id FROM test_runs WHERE project = ${project}
					AND (${worktreeDir} IS NULL OR git_worktree_dir IS NULL OR git_worktree_dir = ${worktreeDir})
					ORDER BY timestamp DESC LIMIT 1`;
				return runs.length === 0 ? null : runs[0].id;
			});

		/**
		 * Load the attachments of every owner in `ownerIds` with a single query,
		 * grouped by owner id. Per-owner order follows `attachments.id`. An empty
		 * owner list issues no query.
		 */
		const attachmentsForMany = (column: "annotation_id" | "artifact_id", ownerIds: ReadonlyArray<number>) =>
			Effect.gen(function* () {
				const grouped = new Map<number, Array<PersistedAttachment>>();
				if (ownerIds.length === 0) return grouped;
				interface AttachmentDbRow {
					owner_id: number;
					content_type: string | null;
					path: string | null;
					body: string | null;
					body_encoding: string | null;
					byte_size: number | null;
				}
				const rows =
					column === "annotation_id"
						? yield* sql<AttachmentDbRow>`SELECT annotation_id AS owner_id, content_type, path, body, body_encoding, byte_size FROM attachments WHERE annotation_id IN ${sql.in(ownerIds)} ORDER BY id`
						: yield* sql<AttachmentDbRow>`SELECT artifact_id AS owner_id, content_type, path, body, body_encoding, byte_size FROM attachments WHERE artifact_id IN ${sql.in(ownerIds)} ORDER BY id`;
				for (const r of rows) {
					const attachment: PersistedAttachment = {
						...(r.content_type !== null && { contentType: r.content_type }),
						...(r.path !== null && { path: r.path }),
						...(r.body !== null && { body: r.body }),
						...(r.body_encoding !== null && { bodyEncoding: r.body_encoding as "base64" | "utf-8" }),
						byteSize: r.byte_size,
					};
					const list = grouped.get(r.owner_id);
					if (list === undefined) grouped.set(r.owner_id, [attachment]);
					else list.push(attachment);
				}
				return grouped;
			});

		const getImportedHistory = (
			project: string,
			options?: ImportedHistoryOptions,
		): Effect.Effect<ImportedHistory, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getImportedHistory").pipe(Effect.annotateLogs({ project, ...options }));
				const origin = options?.origin ?? "ci";
				const testName = options?.testName ?? null;
				const modulePath = options?.modulePath ?? null;
				const scopeKey = options?.scopeKey ?? null;
				const summary = yield* sql<{
					runs: number;
					failed_runs: number | null;
					first_run: string | null;
					last_run: string | null;
				}>`SELECT COUNT(*) AS runs,
						SUM(CASE WHEN reason = 'failed' THEN 1 ELSE 0 END) AS failed_runs,
						MIN(timestamp) AS first_run,
						MAX(timestamp) AS last_run
					FROM imported_runs
					WHERE project = ${project} AND origin = ${origin}
						AND (${scopeKey} IS NULL OR scope_key = ${scopeKey})`;
				const latest = yield* sql<{
					id: number;
					commit_sha: string | null;
					ref: string | null;
					provider: string | null;
					run_id: string | null;
					attempt: string | null;
				}>`
					SELECT id, commit_sha, ref, provider, run_id, attempt FROM imported_runs
					WHERE project = ${project} AND origin = ${origin}
						AND (${scopeKey} IS NULL OR scope_key = ${scopeKey})
					ORDER BY timestamp DESC, id DESC LIMIT 1`;
				const latestRun = latest[0];
				// The jobs and matrix legs of one CI run each upload a record, so
				// the newest run is every record sharing its provider, run id and
				// attempt. A record with no run id stands alone.
				const latestIds =
					latestRun === undefined
						? []
						: latestRun.run_id === null
							? [latestRun.id]
							: (yield* sql<{ id: number }>`
									SELECT id FROM imported_runs
									WHERE project = ${project} AND origin = ${origin}
										AND (${scopeKey} IS NULL OR scope_key = ${scopeKey})
										AND run_id = ${latestRun.run_id}
										AND provider IS ${latestRun.provider}
										AND attempt IS ${latestRun.attempt}`).map((r) => r.id);
				const latestSet = new Set(latestIds);
				const rows = yield* sql<{
					full_name: string;
					module_path: string;
					failed_runs: number;
					last_failed_at: string;
					last_commit: string | null;
					last_ref: string | null;
					last_error: string | null;
					run_ids: string;
				}>`WITH failures AS (
						SELECT f.full_name, f.module_path, f.error_message,
							r.id AS run_id, r.timestamp, r.commit_sha, r.ref,
							ROW_NUMBER() OVER (
								PARTITION BY f.module_path, f.full_name ORDER BY r.timestamp DESC, r.id DESC, f.id DESC
							) AS rn
						FROM imported_test_failures f
						JOIN imported_runs r ON r.id = f.imported_run_id
						WHERE r.project = ${project} AND r.origin = ${origin}
							AND (${scopeKey} IS NULL OR r.scope_key = ${scopeKey})
							AND (${testName} IS NULL OR f.full_name = ${testName})
							AND (${modulePath} IS NULL OR f.module_path = ${modulePath})
					)
					SELECT full_name, module_path,
						COUNT(DISTINCT run_id) AS failed_runs,
						MAX(CASE WHEN rn = 1 THEN timestamp END) AS last_failed_at,
						MAX(CASE WHEN rn = 1 THEN commit_sha END) AS last_commit,
						MAX(CASE WHEN rn = 1 THEN ref END) AS last_ref,
						MAX(CASE WHEN rn = 1 THEN error_message END) AS last_error,
						GROUP_CONCAT(DISTINCT run_id) AS run_ids
					FROM failures
					GROUP BY module_path, full_name
					ORDER BY last_failed_at DESC, failed_runs DESC, module_path, full_name`;
				const tests = rows.map(
					(r): ImportedTestFailureSummary => ({
						fullName: r.full_name,
						modulePath: r.module_path,
						failedRuns: r.failed_runs,
						lastFailedAt: r.last_failed_at,
						lastFailedCommit: r.last_commit,
						lastFailedRef: r.last_ref,
						lastErrorMessage: r.last_error,
						failedInLatestRun: r.run_ids.split(",").some((id) => latestSet.has(Number(id))),
					}),
				);
				return {
					origin,
					runs: summary[0]?.runs ?? 0,
					failedRuns: summary[0]?.failed_runs ?? 0,
					firstRun: summary[0]?.first_run ?? null,
					lastRun: summary[0]?.last_run ?? null,
					lastRunCommit: latestRun?.commit_sha ?? null,
					lastRunRef: latestRun?.ref ?? null,
					totalTests: tests.length,
					tests: options?.maxTests === undefined ? tests : tests.slice(0, options.maxTests),
				};
			}).pipe(
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "imported_runs", reason: extractSqlReason(e) }),
				),
			);

		const getRetriedTests = (
			project: string,
			options?: RetriedTestQueryOptions,
		): Effect.Effect<ReadonlyArray<RetriedTest>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getRetriedTests").pipe(Effect.annotateLogs({ project, ...options }));
				const runId = yield* latestRunId(project, options?.worktreeDir ?? null);
				if (runId === null) return [];
				const testName = options?.testName ?? null;
				const modulePath = options?.modulePath ?? null;
				const rows = yield* sql<{
					id: number;
					test_case_id: number;
					full_name: string;
					module_path: string;
					retry_index: number;
					repeat_index: number;
					state: string;
					duration: number | null;
					start_time: number | null;
				}>`SELECT ta.id, ta.test_case_id, tc.full_name, tm.relative_module_id AS module_path,
						ta.retry_index, ta.repeat_index, ta.state, ta.duration, ta.start_time
					FROM test_attempts ta
					JOIN test_cases tc ON tc.id = ta.test_case_id
					JOIN test_modules tm ON tm.id = tc.module_id
					WHERE tm.run_id = ${runId}
						AND (${testName} IS NULL OR tc.full_name = ${testName})
						AND (${modulePath} IS NULL OR tm.relative_module_id = ${modulePath})
						AND (SELECT COUNT(*) FROM test_attempts x WHERE x.test_case_id = ta.test_case_id) > 1
					ORDER BY ta.test_case_id, ta.repeat_index, ta.retry_index, ta.id`;
				if (rows.length === 0) return [];
				const errorRows = yield* sql<{ id: number; attempt_id: number }>`
					SELECT id, attempt_id FROM test_errors WHERE attempt_id IN ${sql.in(rows.map((r) => r.id))} ORDER BY id`;
				const errorsByAttempt = new Map<number, Array<number>>();
				for (const e of errorRows) {
					const list = errorsByAttempt.get(e.attempt_id);
					if (list) list.push(e.id);
					else errorsByAttempt.set(e.attempt_id, [e.id]);
				}
				const byCase = new Map<number, { fullName: string; modulePath: string; attempts: Array<TestAttemptRow> }>();
				for (const r of rows) {
					let entry = byCase.get(r.test_case_id);
					if (entry === undefined) {
						entry = { fullName: r.full_name, modulePath: r.module_path, attempts: [] };
						byCase.set(r.test_case_id, entry);
					}
					entry.attempts.push({
						id: r.id,
						retryIndex: r.retry_index,
						repeatIndex: r.repeat_index,
						state: r.state as TestAttemptRow["state"],
						duration: r.duration,
						startTime: r.start_time,
						errorIds: errorsByAttempt.get(r.id) ?? [],
					});
				}
				return Array.from(byCase.values());
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_attempts", reason: extractSqlReason(e) }),
				),
			);

		const getAnnotationsForTest = (
			project: string,
			fullName: string,
			options?: TestArtifactQueryOptions,
		): Effect.Effect<ReadonlyArray<TestAnnotationRow>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getAnnotationsForTest").pipe(Effect.annotateLogs({ project, fullName }));
				const runId = yield* latestRunId(project);
				if (runId === null) return [];
				const modulePath = options?.modulePath ?? null;
				const rows = yield* sql<{
					id: number;
					type: string;
					message: string;
					location_line: number | null;
					location_column: number | null;
					location_path: string | null;
				}>`SELECT ta.id, ta.type, ta.message, ta.location_line, ta.location_column, f.path AS location_path
					FROM test_annotations ta
					JOIN test_cases tc ON tc.id = ta.test_case_id
					JOIN test_modules tm ON tm.id = tc.module_id
					LEFT JOIN files f ON f.id = ta.location_file_id
					WHERE tm.run_id = ${runId} AND tc.full_name = ${fullName}
						AND (${modulePath} IS NULL OR tm.relative_module_id = ${modulePath})
					ORDER BY ta.id`;
				const attachmentsByOwner = yield* attachmentsForMany(
					"annotation_id",
					rows.map((r) => r.id),
				);
				const out: Array<TestAnnotationRow> = [];
				for (const r of rows) {
					const attachments = attachmentsByOwner.get(r.id) ?? [];
					out.push({
						id: r.id,
						type: r.type,
						message: r.message,
						...(r.location_path !== null &&
							r.location_line !== null &&
							r.location_column !== null && {
								location: { file: r.location_path, line: r.location_line, column: r.location_column },
							}),
						attachments,
					});
				}
				return out;
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_annotations", reason: extractSqlReason(e) }),
				),
			);

		const getArtifactsForTest = (
			project: string,
			fullName: string,
			options?: TestArtifactQueryOptions,
		): Effect.Effect<ReadonlyArray<TestArtifactRow>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getArtifactsForTest").pipe(Effect.annotateLogs({ project, fullName }));
				const runId = yield* latestRunId(project);
				if (runId === null) return [];
				const modulePath = options?.modulePath ?? null;
				const rows = yield* sql<{
					id: number;
					type: string;
					message: string | null;
					data: string | null;
					location_line: number | null;
					location_column: number | null;
					location_path: string | null;
				}>`SELECT ta.id, ta.type, ta.message, ta.data, ta.location_line, ta.location_column, f.path AS location_path
					FROM test_artifacts ta
					JOIN test_cases tc ON tc.id = ta.test_case_id
					JOIN test_modules tm ON tm.id = tc.module_id
					LEFT JOIN files f ON f.id = ta.location_file_id
					WHERE tm.run_id = ${runId} AND tc.full_name = ${fullName}
						AND (${modulePath} IS NULL OR tm.relative_module_id = ${modulePath})
					ORDER BY ta.id`;
				const attachmentsByOwner = yield* attachmentsForMany(
					"artifact_id",
					rows.map((r) => r.id),
				);
				const out: Array<TestArtifactRow> = [];
				for (const r of rows) {
					const attachments = attachmentsByOwner.get(r.id) ?? [];
					out.push({
						id: r.id,
						type: r.type,
						message: r.message,
						data: r.data,
						...(r.location_path !== null &&
							r.location_line !== null &&
							r.location_column !== null && {
								location: { file: r.location_path, line: r.location_line, column: r.location_column },
							}),
						attachments,
					});
				}
				return out;
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_artifacts", reason: extractSqlReason(e) }),
				),
			);

		const getNotes = (
			scope?: string,
			project?: string,
			testFullName?: string,
		): Effect.Effect<ReadonlyArray<NoteRow>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getNotes").pipe(
					Effect.annotateLogs({ scope: scope ?? null, project: project ?? null }),
				);
				// Build dynamic query based on provided filters
				if (scope && project && testFullName) {
					const rows = yield* sql<NoteDbRow>`SELECT * FROM notes
						WHERE scope = ${scope} AND project = ${project} AND test_full_name = ${testFullName}
						ORDER BY created_at DESC`;
					return rows.map(mapNoteRow);
				}
				if (scope && project) {
					const rows = yield* sql<NoteDbRow>`SELECT * FROM notes
						WHERE scope = ${scope} AND project = ${project}
						ORDER BY created_at DESC`;
					return rows.map(mapNoteRow);
				}
				if (scope) {
					const rows = yield* sql<NoteDbRow>`SELECT * FROM notes
						WHERE scope = ${scope}
						ORDER BY created_at DESC`;
					return rows.map(mapNoteRow);
				}
				if (project) {
					const rows = yield* sql<NoteDbRow>`SELECT * FROM notes
						WHERE project = ${project}
						ORDER BY created_at DESC`;
					return rows.map(mapNoteRow);
				}
				const rows = yield* sql<NoteDbRow>`SELECT * FROM notes ORDER BY created_at DESC`;
				return rows.map(mapNoteRow);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError((e) => new DataStoreError({ operation: "read", table: "notes", reason: extractSqlReason(e) })),
			);

		const getNoteById = (id: number): Effect.Effect<Option.Option<NoteRow>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getNoteById").pipe(Effect.annotateLogs({ id }));
				const rows = yield* sql<NoteDbRow>`SELECT * FROM notes WHERE id = ${id}`;
				if (rows.length === 0) return Option.none();
				return Option.some(mapNoteRow(rows[0]));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError((e) => new DataStoreError({ operation: "read", table: "notes", reason: extractSqlReason(e) })),
			);

		const searchNotes = (query: string): Effect.Effect<ReadonlyArray<NoteRow>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("searchNotes").pipe(Effect.annotateLogs({ query }));
				const rows = yield* sql<NoteDbRow>`SELECT n.*
					FROM notes n
					JOIN notes_fts ON n.id = notes_fts.rowid
					WHERE notes_fts MATCH ${query}
					ORDER BY rank`;
				return rows.map(mapNoteRow);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError((e) => new DataStoreError({ operation: "read", table: "notes", reason: extractSqlReason(e) })),
			);

		const getManifest = (): Effect.Effect<Option.Option<CacheManifest>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getManifest");
				const rows = yield* sql<{
					project: string;
					last_run: string | null;
					last_result: string | null;
				}>`SELECT
						t1.project,
						t1.timestamp as last_run,
						t1.reason as last_result
					FROM test_runs t1
					INNER JOIN (
						SELECT project, MAX(timestamp) as max_ts
						FROM test_runs
						GROUP BY project
					) t2 ON t1.project = t2.project
						AND t1.timestamp = t2.max_ts`;

				if (rows.length === 0) return Option.none();

				// Resolve the database file path from SQLite's own metadata.
				// PRAGMA database_list returns one row per attached database;
				// the "main" database is the one we opened.
				const dbList = yield* sql<{ name: string; file: string }>`PRAGMA database_list`.pipe(
					Effect.catch(() => Effect.succeed([] as ReadonlyArray<{ name: string; file: string }>)),
				);
				const mainDb = dbList.find((d) => d.name === "main");
				const dbPath = mainDb?.file ?? "";

				const projects = rows.map((r) => ({
					project: r.project,
					reportFile: dbPath,
					historyFile: dbPath,
					lastRun: r.last_run,
					lastResult: r.last_result as "passed" | "failed" | "interrupted" | null,
				}));

				const latestRun = rows.reduce<string | null>((latest, r) => {
					if (!r.last_run) return latest;
					if (!latest || r.last_run > latest) return r.last_run;
					return latest;
				}, null);

				const manifest: CacheManifest = {
					updatedAt: latestRun ?? DateTime.formatIso(yield* DateTime.now),
					cacheDir: dbPath,
					projects,
				};

				return Option.some(manifest);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_runs", reason: extractSqlReason(e) }),
				),
			);

		const getSettings = (hash: string): Effect.Effect<Option.Option<SettingsRow>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getSettings").pipe(Effect.annotateLogs({ hash }));
				const rows = yield* sql<{
					hash: string;
					vitest_version: string;
					pool: string | null;
					environment: string | null;
					coverage_provider: string | null;
					created_at: string;
				}>`SELECT hash, vitest_version, pool, environment, coverage_provider, created_at
					FROM settings WHERE hash = ${hash}`;

				if (rows.length === 0) return Option.none();
				const row = rows[0];

				// Get env vars
				const envRows = yield* sql<{
					key: string;
					value: string;
				}>`SELECT key, value FROM settings_env_vars WHERE settings_hash = ${hash}`;

				const envVars: Record<string, string> = {};
				for (const ev of envRows) {
					envVars[ev.key] = ev.value;
				}

				const settings: SettingsRow = {
					hash: row.hash,
					reporters: null,
					coverageEnabled: row.coverage_provider != null,
					coverageProvider: row.coverage_provider,
					coverageThresholds: null,
					coverageTargets: null,
					pool: row.pool,
					shard: null,
					project: null,
					environment: row.environment,
					envVars,
					capturedAt: row.created_at,
				};

				return Option.some(settings);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "settings", reason: extractSqlReason(e) }),
				),
			);

		const getLatestSettings = (): Effect.Effect<Option.Option<SettingsRow>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getLatestSettings");
				const rows = yield* sql<{
					hash: string;
					pool: string | null;
					environment: string | null;
					coverage_provider: string | null;
					created_at: string;
				}>`SELECT hash, pool, environment, coverage_provider, created_at
					FROM settings ORDER BY rowid DESC LIMIT 1`;

				if (rows.length === 0) return Option.none();
				const row = rows[0];

				const envRows = yield* sql<{
					key: string;
					value: string;
				}>`SELECT key, value FROM settings_env_vars WHERE settings_hash = ${row.hash}`;

				const envVars: Record<string, string> = {};
				for (const ev of envRows) {
					envVars[ev.key] = ev.value;
				}

				const settings: SettingsRow = {
					hash: row.hash,
					reporters: null,
					coverageEnabled: row.coverage_provider != null,
					coverageProvider: row.coverage_provider,
					coverageThresholds: null,
					coverageTargets: null,
					pool: row.pool,
					shard: null,
					project: null,
					environment: row.environment,
					envVars,
					capturedAt: row.created_at,
				};

				return Option.some(settings);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "settings", reason: extractSqlReason(e) }),
				),
			);

		const getTestByFullName = (
			project: string,
			fullName: string,
			options?: TestLookupOptions,
		): Effect.Effect<Option.Option<TestListEntry>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getTestByFullName").pipe(Effect.annotateLogs({ project, fullName, ...options }));

				const runs = yield* sql<{ id: number }>`SELECT id FROM test_runs
					WHERE project = ${project}
					ORDER BY timestamp DESC LIMIT 1`;

				if (runs.length === 0) return Option.none();
				const runId = runs[0].id;

				// `full_name` is not file-qualified (Decision D20), so the same
				// name can exist in several modules of one run. The optional
				// module predicate picks a variant deterministically; the
				// ORDER BY makes the unfiltered case stable rather than
				// returning whichever row SQLite happened to visit first
				// (issue #243). Callers that must not guess should check
				// `getTestModulesByFullName` for ambiguity first.
				const modulePath = options?.modulePath ?? null;
				const rows = yield* sql<{
					id: number;
					full_name: string;
					state: string;
					duration: number | null;
					relative_module_id: string;
					classification: string | null;
				}>`SELECT tc.id, tc.full_name, tc.state, tc.duration, f.path as relative_module_id, tc.classification
					FROM test_cases tc
					JOIN test_modules tm ON tm.id = tc.module_id
					JOIN files f ON f.id = tm.file_id
					WHERE tm.run_id = ${runId} AND tc.full_name = ${fullName}
						AND (${modulePath} IS NULL OR f.path = ${modulePath})
					ORDER BY f.path ASC, tc.id ASC
					LIMIT 1`;

				if (rows.length === 0) return Option.none();
				const r = rows[0];
				return Option.some({
					id: r.id,
					fullName: r.full_name,
					state: r.state,
					duration: r.duration,
					module: r.relative_module_id,
					classification: r.classification,
				});
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_cases", reason: extractSqlReason(e) }),
				),
			);

		const getTestModulesByFullName = (
			project: string,
			fullName: string,
		): Effect.Effect<ReadonlyArray<string>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getTestModulesByFullName").pipe(Effect.annotateLogs({ project, fullName }));

				const runs = yield* sql<{ id: number }>`SELECT id FROM test_runs
					WHERE project = ${project}
					ORDER BY timestamp DESC LIMIT 1`;

				if (runs.length === 0) return [];
				const runId = runs[0].id;

				const rows = yield* sql<{ relative_module_id: string }>`SELECT DISTINCT f.path as relative_module_id
					FROM test_cases tc
					JOIN test_modules tm ON tm.id = tc.module_id
					JOIN files f ON f.id = tm.file_id
					WHERE tm.run_id = ${runId} AND tc.full_name = ${fullName}
					ORDER BY f.path ASC`;

				return rows.map((r) => r.relative_module_id);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_cases", reason: extractSqlReason(e) }),
				),
			);

		const listTests = (
			project: string,
			options?: { state?: string; module?: string; limit?: number },
		): Effect.Effect<ReadonlyArray<TestListEntry>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("listTests").pipe(Effect.annotateLogs({ project }));

				// Find latest run_id
				const runs = yield* sql<{ id: number }>`SELECT id FROM test_runs
					WHERE project = ${project}
					ORDER BY timestamp DESC LIMIT 1`;

				if (runs.length === 0) return [];
				const runId = runs[0].id;

				const effectiveLimit = Math.min(options?.limit ?? 100, 500);
				const state = options?.state;
				const mod = options?.module;

				// Use separate SQL branches for filter combinations
				if (state && mod) {
					const rows = yield* sql<{
						id: number;
						full_name: string;
						state: string;
						duration: number | null;
						file_path: string;
						classification: string | null;
					}>`SELECT tc.id, tc.full_name as "full_name", tc.state, tc.duration, f.path as file_path, tc.classification
						FROM test_cases tc
						JOIN test_modules tm ON tm.id = tc.module_id
						JOIN files f ON f.id = tm.file_id
						WHERE tm.run_id = ${runId} AND tc.state = ${state} AND f.path = ${mod}
						ORDER BY tc.full_name
						LIMIT ${effectiveLimit}`;
					return rows.map(mapTestListRow);
				}
				if (state) {
					const rows = yield* sql<{
						id: number;
						full_name: string;
						state: string;
						duration: number | null;
						file_path: string;
						classification: string | null;
					}>`SELECT tc.id, tc.full_name as "full_name", tc.state, tc.duration, f.path as file_path, tc.classification
						FROM test_cases tc
						JOIN test_modules tm ON tm.id = tc.module_id
						JOIN files f ON f.id = tm.file_id
						WHERE tm.run_id = ${runId} AND tc.state = ${state}
						ORDER BY tc.full_name
						LIMIT ${effectiveLimit}`;
					return rows.map(mapTestListRow);
				}
				if (mod) {
					const rows = yield* sql<{
						id: number;
						full_name: string;
						state: string;
						duration: number | null;
						file_path: string;
						classification: string | null;
					}>`SELECT tc.id, tc.full_name as "full_name", tc.state, tc.duration, f.path as file_path, tc.classification
						FROM test_cases tc
						JOIN test_modules tm ON tm.id = tc.module_id
						JOIN files f ON f.id = tm.file_id
						WHERE tm.run_id = ${runId} AND f.path = ${mod}
						ORDER BY tc.full_name
						LIMIT ${effectiveLimit}`;
					return rows.map(mapTestListRow);
				}

				const rows = yield* sql<{
					id: number;
					full_name: string;
					state: string;
					duration: number | null;
					file_path: string;
					classification: string | null;
				}>`SELECT tc.id, tc.full_name as "full_name", tc.state, tc.duration, f.path as file_path, tc.classification
					FROM test_cases tc
					JOIN test_modules tm ON tm.id = tc.module_id
					JOIN files f ON f.id = tm.file_id
					WHERE tm.run_id = ${runId}
					ORDER BY tc.full_name
					LIMIT ${effectiveLimit}`;
				return rows.map(mapTestListRow);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_cases", reason: extractSqlReason(e) }),
				),
			);

		const listModules = (project: string): Effect.Effect<ReadonlyArray<ModuleListEntry>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("listModules").pipe(Effect.annotateLogs({ project }));

				const runs = yield* sql<{ id: number }>`SELECT id FROM test_runs
					WHERE project = ${project}
					ORDER BY timestamp DESC LIMIT 1`;

				if (runs.length === 0) return [];
				const runId = runs[0].id;

				const rows = yield* sql<{
					id: number;
					file_path: string;
					state: string;
					test_count: number;
					duration: number | null;
				}>`SELECT tm.id, f.path as file_path, tm.state,
						(SELECT COUNT(*) FROM test_cases tc WHERE tc.module_id = tm.id) as test_count,
						tm.duration
					FROM test_modules tm
					JOIN files f ON f.id = tm.file_id
					WHERE tm.run_id = ${runId}
					ORDER BY f.path`;

				return rows.map((r) => ({
					id: r.id,
					file: r.file_path,
					state: r.state,
					testCount: r.test_count,
					duration: r.duration,
				}));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_modules", reason: extractSqlReason(e) }),
				),
			);

		const listSuites = (
			project: string,
			options?: { module?: string },
		): Effect.Effect<ReadonlyArray<SuiteListEntry>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("listSuites").pipe(Effect.annotateLogs({ project }));

				const runs = yield* sql<{ id: number }>`SELECT id FROM test_runs
					WHERE project = ${project}
					ORDER BY timestamp DESC LIMIT 1`;

				if (runs.length === 0) return [];
				const runId = runs[0].id;

				const mod = options?.module;

				if (mod) {
					const rows = yield* sql<{
						id: number;
						name: string;
						file_path: string;
						state: string;
						test_count: number;
					}>`SELECT ts.id, ts.name, f.path as file_path, ts.state,
							(SELECT COUNT(*) FROM test_cases tc WHERE tc.suite_id = ts.id) as test_count
						FROM test_suites ts
						JOIN test_modules tm ON tm.id = ts.module_id
						JOIN files f ON f.id = tm.file_id
						WHERE tm.run_id = ${runId} AND f.path = ${mod}
						ORDER BY ts.name`;
					return rows.map((r) => ({
						id: r.id,
						name: r.name,
						module: r.file_path,
						state: r.state,
						testCount: r.test_count,
					}));
				}

				const rows = yield* sql<{
					id: number;
					name: string;
					file_path: string;
					state: string;
					test_count: number;
				}>`SELECT ts.id, ts.name, f.path as file_path, ts.state,
						(SELECT COUNT(*) FROM test_cases tc WHERE tc.suite_id = ts.id) as test_count
					FROM test_suites ts
					JOIN test_modules tm ON tm.id = ts.module_id
					JOIN files f ON f.id = tm.file_id
					WHERE tm.run_id = ${runId}
					ORDER BY ts.name`;
				return rows.map((r) => ({
					id: r.id,
					name: r.name,
					module: r.file_path,
					state: r.state,
					testCount: r.test_count,
				}));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_suites", reason: extractSqlReason(e) }),
				),
			);

		const listSettings = (): Effect.Effect<ReadonlyArray<SettingsListEntry>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("listSettings");
				const rows = yield* sql<{
					hash: string;
					created_at: string;
				}>`SELECT hash, created_at FROM settings ORDER BY rowid DESC`;

				return rows.map((r) => ({
					hash: r.hash,
					capturedAt: r.created_at,
				}));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "settings", reason: extractSqlReason(e) }),
				),
			);

		interface SessionRow {
			id: number;
			chat_id: string;
			project: string;
			cwd: string;
			agent_kind: string;
			agent_type: string | null;
			parent_session_id: number | null;
			triage_was_non_empty: number;
			started_at: string;
			ended_at: string | null;
			end_reason: string | null;
			conversation_id: string | null;
		}

		const sessionRowToDetail = (r: SessionRow): SessionDetail => ({
			id: r.id,
			chatId: r.chat_id,
			project: r.project,
			cwd: r.cwd,
			agentKind: r.agent_kind as "main" | "subagent",
			agentType: r.agent_type,
			parentSessionId: r.parent_session_id,
			triageWasNonEmpty: r.triage_was_non_empty === 1,
			startedAt: r.started_at,
			endedAt: r.ended_at,
			endReason: r.end_reason,
			conversationId: r.conversation_id,
		});

		const getSessionById = (id: number): Effect.Effect<Option.Option<SessionDetail>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getSessionById").pipe(Effect.annotateLogs({ id }));
				const rows =
					yield* sql<SessionRow>`SELECT id, chat_id, project, cwd, agent_kind, agent_type, parent_session_id, triage_was_non_empty, started_at, ended_at, end_reason, conversation_id FROM sessions WHERE id = ${id} LIMIT 1`;
				if (rows.length === 0) return Option.none<SessionDetail>();
				return Option.some<SessionDetail>(sessionRowToDetail(rows[0]));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "sessions", reason: extractSqlReason(e) }),
				),
			);

		const getSessionByChatId = (chatId: string): Effect.Effect<Option.Option<SessionDetail>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getSessionByChatId").pipe(Effect.annotateLogs({ chatId }));
				const rows =
					yield* sql<SessionRow>`SELECT id, chat_id, project, cwd, agent_kind, agent_type, parent_session_id, triage_was_non_empty, started_at, ended_at, end_reason, conversation_id FROM sessions WHERE chat_id = ${chatId} LIMIT 1`;
				if (rows.length === 0) return Option.none<SessionDetail>();
				return Option.some<SessionDetail>(sessionRowToDetail(rows[0]));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "sessions", reason: extractSqlReason(e) }),
				),
			);

		const getMainAgentForChat = (chatId: string): Effect.Effect<Option.Option<MainAgentRef>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getMainAgentForChat").pipe(Effect.annotateLogs({ chatId }));
				const rows = yield* sql<{ agent_id: string; conversation_id: string | null }>`
					SELECT a.agent_id AS agent_id, COALESCE(a.conversation_id, s.conversation_id) AS conversation_id
					FROM sessions s
					JOIN agents a ON a.session_id = s.id
					WHERE s.chat_id = ${chatId} AND a.parent_agent_id IS NULL
					ORDER BY a.started_at DESC, a.agent_id DESC
					LIMIT 1`;
				const row = rows[0];
				if (row === undefined) return Option.none<MainAgentRef>();
				return Option.some<MainAgentRef>({ agentId: row.agent_id, conversationId: row.conversation_id });
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError((e) => new DataStoreError({ operation: "read", table: "agents", reason: extractSqlReason(e) })),
			);

		const findSessionsByChatPrefix = (prefix: string): Effect.Effect<ReadonlyArray<SessionDetail>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("findSessionsByChatPrefix").pipe(Effect.annotateLogs({ prefix }));
				const pattern = `${prefix}%`;
				const rows =
					yield* sql<SessionRow>`SELECT id, chat_id, project, cwd, agent_kind, agent_type, parent_session_id, triage_was_non_empty, started_at, ended_at, end_reason, conversation_id FROM sessions WHERE chat_id LIKE ${pattern} ESCAPE '\\' ORDER BY started_at DESC`;
				return rows.map(sessionRowToDetail);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "sessions", reason: extractSqlReason(e) }),
				),
			);

		const findActiveSubagentSession = (
			parentSessionId: number,
		): Effect.Effect<Option.Option<SessionDetail>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("findActiveSubagentSession").pipe(Effect.annotateLogs({ parentSessionId }));
				const rows =
					yield* sql<SessionRow>`SELECT id, chat_id, project, cwd, agent_kind, agent_type, parent_session_id, triage_was_non_empty, started_at, ended_at, end_reason, conversation_id FROM sessions WHERE parent_session_id = ${parentSessionId} AND agent_kind = 'subagent' AND ended_at IS NULL ORDER BY started_at DESC LIMIT 1`;
				if (rows.length === 0) return Option.none<SessionDetail>();
				return Option.some<SessionDetail>(sessionRowToDetail(rows[0]));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "sessions", reason: extractSqlReason(e) }),
				),
			);

		const getSessionByTddTaskId = (tddTaskId: number): Effect.Effect<Option.Option<SessionDetail>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getSessionByTddTaskId").pipe(Effect.annotateLogs({ tddTaskId }));
				const rows =
					yield* sql<SessionRow>`SELECT id, chat_id, project, cwd, agent_kind, agent_type, parent_session_id, triage_was_non_empty, started_at, ended_at, end_reason, conversation_id FROM sessions WHERE id = (SELECT session_id FROM tdd_tasks WHERE id = ${tddTaskId}) LIMIT 1`;
				if (rows.length === 0) return Option.none<SessionDetail>();
				return Option.some<SessionDetail>(sessionRowToDetail(rows[0]));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "sessions", reason: extractSqlReason(e) }),
				),
			);

		const searchTurns = (options: TurnSearchOptions): Effect.Effect<ReadonlyArray<TurnSummary>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("searchTurns").pipe(Effect.annotateLogs({ ...options }));
				const limit = options.limit ?? 100;
				const sessionFilter = options.sessionId !== undefined ? sql` AND session_id = ${options.sessionId}` : sql``;
				const typeFilter = options.type !== undefined ? sql` AND type = ${options.type}` : sql``;
				const sinceFilter = options.since !== undefined ? sql` AND occurred_at >= ${options.since}` : sql``;
				const rows = yield* sql<{
					id: number;
					session_id: number;
					turn_no: number;
					type: string;
					payload: string;
					occurred_at: string;
				}>`SELECT id, session_id, turn_no, type, payload, occurred_at FROM turns WHERE 1=1${sessionFilter}${typeFilter}${sinceFilter} ORDER BY occurred_at DESC, turn_no DESC LIMIT ${limit}`;
				return rows.map((r) => ({
					id: r.id,
					sessionId: r.session_id,
					turnNo: r.turn_no,
					type: r.type,
					payload: r.payload,
					occurredAt: r.occurred_at,
				}));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError((e) => new DataStoreError({ operation: "read", table: "turns", reason: extractSqlReason(e) })),
			);

		const computeAcceptanceMetrics = (): Effect.Effect<AcceptanceMetrics, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("computeAcceptanceMetrics");

				// Metric 1: phase-evidence integrity — sessions where the
				// first test_failed_run artifact precedes the first
				// code_written artifact (red-before-code).
				const m1 = yield* sql<{ total: number; compliant: number }>`
					WITH task_orderings AS (
						SELECT
							p.tdd_task_id,
							MIN(CASE WHEN a.artifact_kind = 'test_failed_run' THEN a.id END) AS first_failed_run,
							MIN(CASE WHEN a.artifact_kind = 'code_written'    THEN a.id END) AS first_code_written
						FROM tdd_artifacts a
						JOIN tdd_phases p ON a.phase_id = p.id
						WHERE a.artifact_kind IN ('test_failed_run', 'code_written')
						GROUP BY p.tdd_task_id
					)
					SELECT
						COUNT(*) AS total,
						COALESCE(SUM(CASE WHEN first_failed_run < first_code_written THEN 1 ELSE 0 END), 0) AS compliant
					FROM task_orderings
					WHERE first_code_written IS NOT NULL
				`;

				// Metric 2: compliance-hook responsiveness — sessions that
				// fired SessionEnd, PreCompact, or Stop and produced a follow-up
				// note/hypothesis/tdd_session_end tool call.
				const m2 = yield* sql<{ total: number; with_followup: number }>`
					WITH wrap_up_fires AS (
						SELECT t.session_id
						FROM turns t
						WHERE t.type = 'hook_fire'
							AND json_extract(t.payload, '$.hook_kind') IN ('SessionEnd', 'PreCompact', 'Stop')
					),
					followups AS (
						SELECT DISTINCT t.session_id
						FROM turns t
						JOIN tool_invocations ti ON ti.turn_id = t.id
						WHERE ti.tool_name IN ('note', 'hypothesis', 'tdd_task', 'note_create', 'hypothesis_validate', 'tdd_session_end')
					)
					SELECT
						(SELECT COUNT(DISTINCT session_id) FROM wrap_up_fires) AS total,
						(SELECT COUNT(DISTINCT wf.session_id)
							FROM wrap_up_fires wf JOIN followups f ON f.session_id = wf.session_id) AS with_followup
				`;

				// Metric 3: orientation usefulness — sessions with non-empty
				// triage that referenced an orientation tool in their first
				// three completed tool invocations (tool_result turns, numbered
				// sequentially per session via ROW_NUMBER so interleaved
				// user_prompt/tool_call turns don't compress the window).
				const m3 = yield* sql<{ total: number; referenced_count: number }>`
					WITH triaged_sessions AS (
						SELECT id AS session_id FROM sessions WHERE triage_was_non_empty = 1
					),
					ranked_tool_results AS (
						SELECT session_id, id AS turn_id,
							ROW_NUMBER() OVER (PARTITION BY session_id ORDER BY turn_no) AS result_no
						FROM turns
						WHERE type = 'tool_result'
					),
					first_three_tool_calls AS (
						SELECT r.session_id, ti.tool_name
						FROM ranked_tool_results r
						JOIN tool_invocations ti ON ti.turn_id = r.turn_id
						WHERE r.result_no <= 3
					),
					referenced AS (
						SELECT DISTINCT ts.session_id
						FROM triaged_sessions ts
						JOIN first_three_tool_calls ftc ON ftc.session_id = ts.session_id
						WHERE ftc.tool_name IN ('tdd_session_resume', 'run_tests', 'test_history',
							'failure_signature_get', 'tdd_session_start')
					)
					SELECT
						(SELECT COUNT(*) FROM triaged_sessions) AS total,
						(SELECT COUNT(*) FROM referenced) AS referenced_count
				`;

				// Metric 4: anti-pattern detection rate — completed TDD
				// sessions with zero test_weakened artifacts.
				const m4 = yield* sql<{ total: number; clean_sessions: number }>`
					SELECT
						COUNT(*) AS total,
						COALESCE(SUM(CASE WHEN weakened_count = 0 THEN 1 ELSE 0 END), 0) AS clean_sessions
					FROM (
						SELECT ts.id AS tdd_task_id,
							COUNT(a.id) AS weakened_count
						FROM tdd_tasks ts
						LEFT JOIN tdd_phases p ON p.tdd_task_id = ts.id
						LEFT JOIN tdd_artifacts a ON a.phase_id = p.id AND a.artifact_kind = 'test_weakened'
						WHERE ts.ended_at IS NOT NULL
						GROUP BY ts.id
					) tasks_with_counts
				`;

				const ratio = (n: number, d: number): number => (d === 0 ? 0 : n / d);
				return {
					phaseEvidenceIntegrity: {
						total: m1[0].total,
						compliant: m1[0].compliant,
						ratio: ratio(m1[0].compliant, m1[0].total),
					},
					complianceHookResponsiveness: {
						total: m2[0].total,
						withFollowup: m2[0].with_followup,
						ratio: ratio(m2[0].with_followup, m2[0].total),
					},
					orientationUsefulness: {
						total: m3[0].total,
						referencedCount: m3[0].referenced_count,
						ratio: ratio(m3[0].referenced_count, m3[0].total),
					},
					antiPatternDetectionRate: {
						total: m4[0].total,
						cleanSessions: m4[0].clean_sessions,
						ratio: ratio(m4[0].clean_sessions, m4[0].total),
					},
				};
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) =>
						new DataStoreError({
							operation: "read",
							table: "tdd_tasks",
							reason: extractSqlReason(e),
						}),
				),
			);

		const listSessions = (options: {
			readonly project?: string;
			readonly agentKind?: "main" | "subagent";
			readonly limit?: number;
		}): Effect.Effect<ReadonlyArray<SessionDetail>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("listSessions").pipe(Effect.annotateLogs({ ...options }));
				const limit = options.limit ?? 50;
				const project = options.project ?? null;
				const agentKind = options.agentKind ?? null;
				const rows = yield* sql<SessionRow>`
					SELECT id, chat_id, project, cwd, agent_kind, agent_type,
						parent_session_id, triage_was_non_empty, started_at, ended_at, end_reason, conversation_id
					FROM sessions
					WHERE (${project} IS NULL OR project = ${project})
						AND (${agentKind} IS NULL OR agent_kind = ${agentKind})
					ORDER BY started_at DESC
					LIMIT ${limit}
				`;
				return rows.map(sessionRowToDetail);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "sessions", reason: extractSqlReason(e) }),
				),
			);

		const getFailureSignatureByHash = (
			hash: string,
		): Effect.Effect<Option.Option<FailureSignatureDetail>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getFailureSignatureByHash").pipe(Effect.annotateLogs({ hash }));
				const sigRows = yield* sql<{
					signature_hash: string;
					first_seen_run_id: number | null;
					first_seen_at: string;
					last_seen_at: string | null;
					occurrence_count: number;
				}>`
					SELECT signature_hash, first_seen_run_id, first_seen_at, last_seen_at, occurrence_count
					FROM failure_signatures WHERE signature_hash = ${hash} LIMIT 1
				`;
				if (sigRows.length === 0) return Option.none<FailureSignatureDetail>();
				const errRows = yield* sql<{ run_id: number; message: string; name: string | null }>`
					SELECT run_id, message, name FROM test_errors
					WHERE signature_hash = ${hash}
					ORDER BY run_id DESC
					LIMIT 10
				`;
				const sig = sigRows[0];
				return Option.some<FailureSignatureDetail>({
					signatureHash: sig.signature_hash,
					firstSeenRunId: sig.first_seen_run_id,
					firstSeenAt: sig.first_seen_at,
					lastSeenAt: sig.last_seen_at,
					occurrenceCount: sig.occurrence_count,
					recentErrors: errRows.map((e) => ({ runId: e.run_id, message: e.message, errorName: e.name })),
				});
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "failure_signatures", reason: extractSqlReason(e) }),
				),
			);

		interface RawGoalRow {
			id: number;
			session_id: number;
			ordinal: number;
			goal: string;
			status: string;
			created_at: string;
		}

		interface RawBehaviorRow {
			id: number;
			goal_id: number;
			ordinal: number;
			behavior: string;
			suggested_test_name: string | null;
			status: string;
			created_at: string;
		}

		const goalRowFromDb = (row: RawGoalRow) => ({
			id: row.id,
			sessionId: row.session_id,
			ordinal: row.ordinal,
			goal: row.goal,
			status: row.status as GoalStatus,
			createdAt: row.created_at,
		});

		const behaviorRowFromDb = (row: RawBehaviorRow): BehaviorRow => ({
			id: row.id,
			goalId: row.goal_id,
			ordinal: row.ordinal,
			behavior: row.behavior,
			suggestedTestName: row.suggested_test_name,
			status: row.status as BehaviorStatus,
			createdAt: row.created_at,
		});

		const fetchGoalsWithBehaviors = (sessionId: number) =>
			Effect.gen(function* () {
				const goals = yield* sql<RawGoalRow>`
					SELECT id, session_id, ordinal, goal, status, created_at
					FROM tdd_session_goals
					WHERE session_id = ${sessionId}
					ORDER BY ordinal
				`;
				if (goals.length === 0) return [] as ReadonlyArray<GoalDetail>;
				const goalIds = goals.map((g) => g.id);
				const behaviors = yield* sql<RawBehaviorRow>`
					SELECT id, goal_id, ordinal, behavior, suggested_test_name, status, created_at
					FROM tdd_session_behaviors
					WHERE goal_id IN ${sql.in(goalIds)}
					ORDER BY goal_id, ordinal
				`;
				const byGoal = new Map<number, BehaviorRow[]>();
				for (const id of goalIds) byGoal.set(id, []);
				for (const b of behaviors) {
					const list = byGoal.get(b.goal_id);
					if (list) list.push(behaviorRowFromDb(b));
				}
				return goals.map<GoalDetail>((g) => ({
					...goalRowFromDb(g),
					behaviors: byGoal.get(g.id) ?? [],
				}));
			});

		const getGoalById = (id: number): Effect.Effect<Option.Option<GoalDetail>, DataStoreError> =>
			Effect.gen(function* () {
				const goalRows = yield* sql<RawGoalRow>`
					SELECT id, session_id, ordinal, goal, status, created_at
					FROM tdd_session_goals
					WHERE id = ${id}
				`;
				if (goalRows.length === 0) return Option.none<GoalDetail>();
				const beh = yield* sql<RawBehaviorRow>`
					SELECT id, goal_id, ordinal, behavior, suggested_test_name, status, created_at
					FROM tdd_session_behaviors
					WHERE goal_id = ${id}
					ORDER BY ordinal
				`;
				return Option.some<GoalDetail>({
					...goalRowFromDb(goalRows[0]),
					behaviors: beh.map(behaviorRowFromDb),
				});
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "tdd_session_goals", reason: extractSqlReason(e) }),
				),
			);

		const getGoalsByTddTask = (tddTaskId: number): Effect.Effect<ReadonlyArray<GoalDetail>, DataStoreError> =>
			fetchGoalsWithBehaviors(tddTaskId).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "tdd_session_goals", reason: extractSqlReason(e) }),
				),
			);

		const getBehaviorById = (id: number): Effect.Effect<Option.Option<BehaviorDetail>, DataStoreError> =>
			Effect.gen(function* () {
				const rows = yield* sql<{
					b_id: number;
					b_goal_id: number;
					b_ordinal: number;
					b_behavior: string;
					b_suggested_test_name: string | null;
					b_status: string;
					b_created_at: string;
					g_id: number;
					g_goal: string;
					g_status: string;
				}>`
					SELECT b.id AS b_id, b.goal_id AS b_goal_id, b.ordinal AS b_ordinal, b.behavior AS b_behavior,
					       b.suggested_test_name AS b_suggested_test_name, b.status AS b_status,
					       b.created_at AS b_created_at,
					       g.id AS g_id, g.goal AS g_goal, g.status AS g_status
					FROM tdd_session_behaviors b
					JOIN tdd_session_goals g ON g.id = b.goal_id
					WHERE b.id = ${id}
				`;
				if (rows.length === 0) return Option.none<BehaviorDetail>();
				const r = rows[0];
				const deps = yield* sql<RawBehaviorRow>`
					SELECT b.id, b.goal_id, b.ordinal, b.behavior, b.suggested_test_name, b.status, b.created_at
					FROM tdd_behavior_dependencies d
					JOIN tdd_session_behaviors b ON b.id = d.depends_on_id
					WHERE d.behavior_id = ${id}
					ORDER BY b.ordinal
				`;
				return Option.some<BehaviorDetail>({
					id: r.b_id,
					goalId: r.b_goal_id,
					ordinal: r.b_ordinal,
					behavior: r.b_behavior,
					suggestedTestName: r.b_suggested_test_name,
					status: r.b_status as BehaviorStatus,
					createdAt: r.b_created_at,
					parentGoal: {
						id: r.g_id,
						goal: r.g_goal,
						status: r.g_status as GoalStatus,
					},
					dependencies: deps.map(behaviorRowFromDb),
				});
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "tdd_session_behaviors", reason: extractSqlReason(e) }),
				),
			);

		const getBehaviorsByGoal = (goalId: number): Effect.Effect<ReadonlyArray<BehaviorRow>, DataStoreError> =>
			Effect.gen(function* () {
				const rows = yield* sql<RawBehaviorRow>`
					SELECT id, goal_id, ordinal, behavior, suggested_test_name, status, created_at
					FROM tdd_session_behaviors
					WHERE goal_id = ${goalId}
					ORDER BY ordinal
				`;
				return rows.map(behaviorRowFromDb);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "tdd_session_behaviors", reason: extractSqlReason(e) }),
				),
			);

		const getBehaviorsByTddTask = (tddTaskId: number): Effect.Effect<ReadonlyArray<BehaviorRow>, DataStoreError> =>
			Effect.gen(function* () {
				const rows = yield* sql<RawBehaviorRow>`
					SELECT b.id, b.goal_id, b.ordinal, b.behavior, b.suggested_test_name, b.status, b.created_at
					FROM tdd_session_behaviors b
					JOIN tdd_session_goals g ON g.id = b.goal_id
					WHERE g.session_id = ${tddTaskId}
					ORDER BY g.ordinal, b.ordinal
				`;
				return rows.map(behaviorRowFromDb);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "tdd_session_behaviors", reason: extractSqlReason(e) }),
				),
			);

		const getBehaviorDependencies = (behaviorId: number): Effect.Effect<ReadonlyArray<BehaviorRow>, DataStoreError> =>
			Effect.gen(function* () {
				const rows = yield* sql<RawBehaviorRow>`
					SELECT b.id, b.goal_id, b.ordinal, b.behavior, b.suggested_test_name, b.status, b.created_at
					FROM tdd_behavior_dependencies d
					JOIN tdd_session_behaviors b ON b.id = d.depends_on_id
					WHERE d.behavior_id = ${behaviorId}
					ORDER BY b.ordinal
				`;
				return rows.map(behaviorRowFromDb);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) =>
						new DataStoreError({ operation: "read", table: "tdd_behavior_dependencies", reason: extractSqlReason(e) }),
				),
			);

		const resolveGoalIdForBehavior = (behaviorId: number): Effect.Effect<Option.Option<number>, DataStoreError> =>
			Effect.gen(function* () {
				const rows = yield* sql<{ goal_id: number }>`
					SELECT goal_id FROM tdd_session_behaviors WHERE id = ${behaviorId}
				`;
				return rows.length === 0 ? Option.none<number>() : Option.some(rows[0].goal_id);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "tdd_session_behaviors", reason: extractSqlReason(e) }),
				),
			);

		const getTddTaskById = (id: number): Effect.Effect<Option.Option<TddTaskDetail>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getTddTaskById").pipe(Effect.annotateLogs({ id }));
				const taskRows = yield* sql<{
					id: number;
					session_id: number;
					goal: string;
					started_at: string;
					ended_at: string | null;
					outcome: string | null;
					run_id: string | null;
				}>`
					SELECT id, session_id, goal, started_at, ended_at, outcome, run_id
					FROM tdd_tasks WHERE id = ${id} LIMIT 1
				`;
				if (taskRows.length === 0) return Option.none<TddTaskDetail>();
				const tddTask = taskRows[0];
				const goals = yield* fetchGoalsWithBehaviors(id);
				const phaseRows = yield* sql<{
					id: number;
					behavior_id: number | null;
					phase: string;
					started_at: string;
					ended_at: string | null;
					transition_reason: string | null;
				}>`
					SELECT id, behavior_id, phase, started_at, ended_at, transition_reason
					FROM tdd_phases WHERE tdd_task_id = ${id}
					ORDER BY started_at ASC
				`;
				const artifactRows = yield* sql<{
					id: number;
					phase_id: number;
					artifact_kind: string;
					test_case_id: number | null;
					test_run_id: number | null;
					recorded_at: string;
				}>`
					SELECT a.id, a.phase_id, a.artifact_kind, a.test_case_id, a.test_run_id, a.recorded_at
					FROM tdd_artifacts a
					JOIN tdd_phases p ON a.phase_id = p.id
					WHERE p.tdd_task_id = ${id}
					ORDER BY a.recorded_at ASC
				`;
				return Option.some<TddTaskDetail>({
					id: tddTask.id,
					sessionId: tddTask.session_id,
					goal: tddTask.goal,
					startedAt: tddTask.started_at,
					endedAt: tddTask.ended_at,
					outcome: tddTask.outcome,
					runId: tddTask.run_id,
					goals,
					phases: phaseRows.map((p) => ({
						id: p.id,
						behaviorId: p.behavior_id,
						phase: p.phase,
						startedAt: p.started_at,
						endedAt: p.ended_at,
						transitionReason: p.transition_reason,
					})),
					artifacts: artifactRows.map((a) => ({
						id: a.id,
						phaseId: a.phase_id,
						artifactKind: a.artifact_kind,
						testCaseId: a.test_case_id,
						testRunId: a.test_run_id,
						recordedAt: a.recorded_at,
					})),
				});
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "tdd_tasks", reason: extractSqlReason(e) }),
				),
			);

		const getCurrentTddPhase = (tddTaskId: number): Effect.Effect<Option.Option<CurrentTddPhase>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getCurrentTddPhase").pipe(Effect.annotateLogs({ tddTaskId }));
				const rows = yield* sql<{
					id: number;
					phase: string;
					started_at: string;
					behavior_id: number | null;
				}>`
					SELECT id, phase, started_at, behavior_id FROM tdd_phases
					WHERE tdd_task_id = ${tddTaskId} AND ended_at IS NULL
					ORDER BY started_at DESC LIMIT 1
				`;
				if (rows.length === 0) return Option.none<CurrentTddPhase>();
				return Option.some<CurrentTddPhase>({
					id: rows[0].id,
					phase: rows[0].phase as Phase,
					startedAt: rows[0].started_at,
					behaviorId: rows[0].behavior_id,
				});
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "tdd_phases", reason: extractSqlReason(e) }),
				),
			);

		const getTddArtifactWithContext = (
			artifactId: number,
		): Effect.Effect<Option.Option<CitedArtifactRow>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getTddArtifactWithContext").pipe(Effect.annotateLogs({ artifactId }));
				const rows = yield* sql<{
					id: number;
					phase_id: number;
					artifact_kind: string;
					test_case_id: number | null;
					test_case_created_turn_at: string | null;
					test_case_authored_in_session: number;
					test_run_id: number | null;
					test_first_failure_run_id: number | null;
					behavior_id: number | null;
					suite: string;
				}>`
					SELECT
						a.id,
						a.phase_id,
						a.artifact_kind,
						a.test_case_id,
						ttc.occurred_at AS test_case_created_turn_at,
						CASE
							WHEN ttc.session_id = sess.id THEN 1
							ELSE 0
						END AS test_case_authored_in_session,
						a.test_run_id,
						a.test_first_failure_run_id,
						p.behavior_id,
						a.suite
					FROM tdd_artifacts a
					JOIN tdd_phases p ON p.id = a.phase_id
					JOIN tdd_tasks ts ON ts.id = p.tdd_task_id
					JOIN sessions sess ON sess.id = ts.session_id
					LEFT JOIN test_cases tc ON tc.id = a.test_case_id
					LEFT JOIN turns ttc ON ttc.id = tc.created_turn_id
					WHERE a.id = ${artifactId}
				`;
				if (rows.length === 0) return Option.none<CitedArtifactRow>();
				const r = rows[0];
				return Option.some<CitedArtifactRow>({
					id: r.id,
					phase_id: r.phase_id,
					artifact_kind: r.artifact_kind as ArtifactKind,
					test_case_id: r.test_case_id,
					test_case_created_turn_at: r.test_case_created_turn_at,
					test_case_authored_in_session: r.test_case_authored_in_session === 1,
					test_run_id: r.test_run_id,
					test_first_failure_run_id: r.test_first_failure_run_id,
					behavior_id: r.behavior_id,
					suite: r.suite as ArtifactSuite,
				});
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "tdd_artifacts", reason: extractSqlReason(e) }),
				),
			);

		const getCommitChanges = (sha?: string): Effect.Effect<ReadonlyArray<CommitChangesEntry>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getCommitChanges").pipe(Effect.annotateLogs({ sha: sha ?? "ALL" }));

				const commitRows =
					sha !== undefined
						? yield* sql<{
								sha: string;
								parent_sha: string | null;
								message: string | null;
								author: string | null;
								committed_at: string | null;
								branch: string | null;
							}>`SELECT sha, parent_sha, message, author, committed_at, branch FROM commits WHERE sha = ${sha}`
						: yield* sql<{
								sha: string;
								parent_sha: string | null;
								message: string | null;
								author: string | null;
								committed_at: string | null;
								branch: string | null;
							}>`
							SELECT sha, parent_sha, message, author, committed_at, branch FROM commits
							ORDER BY committed_at DESC NULLS LAST LIMIT 20
						`;

				const out: CommitChangesEntry[] = [];
				for (const c of commitRows) {
					const fileRows = yield* sql<{ path: string; change_kind: string }>`
						SELECT f.path, rcf.change_kind
						FROM run_changed_files rcf
						JOIN files f ON f.id = rcf.file_id
						WHERE rcf.commit_sha = ${c.sha}
					`;
					out.push({
						sha: c.sha,
						parentSha: c.parent_sha,
						message: c.message,
						author: c.author,
						committedAt: c.committed_at,
						branch: c.branch,
						files: fileRows.map((r) => ({
							filePath: r.path,
							changeKind: r.change_kind as ChangeKind,
						})),
					});
				}
				return out;
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "commits", reason: extractSqlReason(e) }),
				),
			);

		const listTddTasksForSession = (
			sessionId: number,
			options?: { readonly walkParents?: boolean; readonly walkConversation?: boolean },
		): Effect.Effect<ReadonlyArray<TddTaskSummary>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("listTddTasksForSession").pipe(
					Effect.annotateLogs({
						sessionId,
						walkParents: options?.walkParents ?? false,
						walkConversation: options?.walkConversation ?? false,
					}),
				);
				// When `walkParents`, collect the ancestor chain via
				// parent_session_id. Bound the loop by table size to
				// avoid infinite loops if a cycle were ever introduced.
				const sessionIds: number[] = [sessionId];
				if (options?.walkParents === true) {
					let currentId: number | null = sessionId;
					for (let i = 0; i < 64 && currentId !== null; i++) {
						const parentRows: ReadonlyArray<{ parent_session_id: number | null }> = yield* sql<{
							parent_session_id: number | null;
						}>`
								SELECT parent_session_id FROM sessions WHERE id = ${currentId} LIMIT 1
							`;
						const next: number | null = parentRows[0]?.parent_session_id ?? null;
						if (next === null || sessionIds.includes(next)) break;
						sessionIds.push(next);
						currentId = next;
					}
				}
				// Detached-session fallback (issue #144): when `sessionId`'s
				// own session carries a non-null conversation_id, also pull
				// in every OTHER session sharing that conversation_id — a
				// named-teammate or otherwise parent-link-less session
				// still resolves to the conversation's open task. Never
				// triggers when conversation_id is null.
				if (options?.walkConversation === true) {
					const convRows: ReadonlyArray<{ conversation_id: string | null }> = yield* sql<{
						conversation_id: string | null;
					}>`
							SELECT conversation_id FROM sessions WHERE id = ${sessionId} LIMIT 1
						`;
					const conversationId = convRows[0]?.conversation_id ?? null;
					if (conversationId !== null) {
						const conversationSessionRows: ReadonlyArray<{ id: number }> = yield* sql<{ id: number }>`
								SELECT id FROM sessions WHERE conversation_id = ${conversationId}
							`;
						for (const row of conversationSessionRows) {
							if (!sessionIds.includes(row.id)) sessionIds.push(row.id);
						}
					}
				}
				const rows = yield* sql<{
					id: number;
					session_id: number;
					goal: string;
					started_at: string;
					ended_at: string | null;
					outcome: string | null;
					agent_kind: string;
				}>`
					SELECT t.id, t.session_id, t.goal, t.started_at, t.ended_at, t.outcome, s.agent_kind
					FROM tdd_tasks t
					JOIN sessions s ON s.id = t.session_id
					WHERE t.session_id IN ${sql.in(sessionIds)}
					ORDER BY (CASE WHEN s.agent_kind = 'main' THEN 0 ELSE 1 END), t.started_at DESC
				`;
				return rows.map((r) => ({
					id: r.id,
					sessionId: r.session_id,
					goal: r.goal,
					startedAt: r.started_at,
					endedAt: r.ended_at,
					outcome: r.outcome as TddTaskSummary["outcome"],
				}));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "tdd_tasks", reason: extractSqlReason(e) }),
				),
			);

		const countRecentArtifactsInOtherSessionsOfConversation = (input: {
			readonly tddTaskId: number;
			readonly sinceIso: string;
		}): Effect.Effect<number, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("countRecentArtifactsInOtherSessionsOfConversation").pipe(Effect.annotateLogs(input));
				const ownerRows: ReadonlyArray<{ session_id: number; conversation_id: string | null }> = yield* sql<{
					session_id: number;
					conversation_id: string | null;
				}>`
						SELECT t.session_id, s.conversation_id
						FROM tdd_tasks t
						JOIN sessions s ON s.id = t.session_id
						WHERE t.id = ${input.tddTaskId}
						LIMIT 1
					`;
				const owner = ownerRows[0];
				if (owner === undefined || owner.conversation_id === null) return 0;

				const countRows: ReadonlyArray<{ n: number }> = yield* sql<{ n: number }>`
						SELECT COUNT(*) AS n
						FROM tdd_artifacts a
						JOIN tdd_phases p ON p.id = a.phase_id
						JOIN tdd_tasks t ON t.id = p.tdd_task_id
						JOIN sessions s ON s.id = t.session_id
						WHERE s.conversation_id = ${owner.conversation_id}
							AND s.id != ${owner.session_id}
							AND a.recorded_at >= ${input.sinceIso}
					`;
				return countRows[0]?.n ?? 0;
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "tdd_artifacts", reason: extractSqlReason(e) }),
				),
			);

		const listTddArtifactsForTask = (input: {
			readonly tddTaskId: number;
			readonly artifactKind?: ArtifactKind;
			readonly phaseId?: number;
			readonly behaviorId?: number;
			readonly limit?: number;
		}): Effect.Effect<ReadonlyArray<TddArtifactRow>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("listTddArtifactsForTask").pipe(Effect.annotateLogs(input));
				const limit = input.limit ?? 50;
				const rows = yield* sql<{
					id: number;
					tdd_task_id: number;
					phase_id: number;
					phase_name: string;
					artifact_kind: string;
					behavior_id: number | null;
					test_case_id: number | null;
					test_run_id: number | null;
					test_first_failure_run_id: number | null;
					recorded_at: string;
					suite: string;
				}>`
					SELECT
						a.id,
						p.tdd_task_id AS tdd_task_id,
						a.phase_id,
						p.phase AS phase_name,
						a.artifact_kind,
						p.behavior_id,
						a.test_case_id,
						a.test_run_id,
						a.test_first_failure_run_id,
						a.recorded_at,
						a.suite
					FROM tdd_artifacts a
					JOIN tdd_phases p ON p.id = a.phase_id
					WHERE p.tdd_task_id = ${input.tddTaskId}
						AND (${input.artifactKind ?? null} IS NULL OR a.artifact_kind = ${input.artifactKind ?? null})
						AND (${input.phaseId ?? null} IS NULL OR a.phase_id = ${input.phaseId ?? null})
						AND (${input.behaviorId ?? null} IS NULL OR p.behavior_id = ${input.behaviorId ?? null})
					ORDER BY a.recorded_at DESC, a.id DESC
					LIMIT ${limit}
				`;
				return rows.map((r) => ({
					id: r.id,
					tddTaskId: r.tdd_task_id,
					phaseId: r.phase_id,
					phaseName: r.phase_name as Phase,
					artifactKind: r.artifact_kind as ArtifactKind,
					behaviorId: r.behavior_id,
					testCaseId: r.test_case_id,
					testRunId: r.test_run_id,
					testFirstFailureRunId: r.test_first_failure_run_id,
					recordedAt: r.recorded_at,
					suite: r.suite as ArtifactSuite,
				}));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "tdd_artifacts", reason: extractSqlReason(e) }),
				),
			);

		const listHypotheses = (options: {
			readonly sessionId?: number;
			readonly outcome?: "confirmed" | "refuted" | "abandoned" | "open";
			readonly limit?: number;
		}): Effect.Effect<ReadonlyArray<HypothesisDetail>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("listHypotheses").pipe(Effect.annotateLogs({ ...options }));
				const limit = options.limit ?? 50;
				const sessionId = options.sessionId ?? null;
				const outcome = options.outcome ?? null;
				const rows = yield* sql<{
					id: number;
					session_id: number;
					content: string;
					cited_test_error_id: number | null;
					cited_stack_frame_id: number | null;
					validation_outcome: string | null;
					validated_at: string | null;
				}>`
					SELECT id, session_id, content, cited_test_error_id, cited_stack_frame_id,
						validation_outcome, validated_at
					FROM hypotheses
					WHERE (${sessionId} IS NULL OR session_id = ${sessionId})
						AND (
							${outcome} IS NULL
							OR (${outcome} = 'open' AND validation_outcome IS NULL)
							OR (${outcome} != 'open' AND validation_outcome = ${outcome})
						)
					ORDER BY id DESC
					LIMIT ${limit}
				`;
				return rows.map((r) => ({
					id: r.id,
					sessionId: r.session_id,
					content: r.content,
					citedTestErrorId: r.cited_test_error_id,
					citedStackFrameId: r.cited_stack_frame_id,
					validationOutcome: r.validation_outcome as "confirmed" | "refuted" | "abandoned" | null,
					validatedAt: r.validated_at,
				}));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "hypotheses", reason: extractSqlReason(e) }),
				),
			);

		const findIdempotentResponse = (
			procedurePath: string,
			key: string,
		): Effect.Effect<Option.Option<string>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("findIdempotentResponse").pipe(Effect.annotateLogs({ procedurePath, key }));
				const rows = yield* sql<{
					result_json: string;
				}>`
					SELECT result_json FROM mcp_idempotent_responses
					WHERE procedure_path = ${procedurePath} AND key = ${key}
					LIMIT 1
				`;
				return rows.length === 0 ? Option.none() : Option.some(rows[0].result_json);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) =>
						new DataStoreError({
							operation: "read",
							table: "mcp_idempotent_responses",
							reason: extractSqlReason(e),
						}),
				),
			);

		const getLatestInvocation = (): Effect.Effect<Option.Option<LatestInvocation>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getLatestInvocation");
				// A project's stored reason leaves unhandled errors out, and Vitest
				// fails the run for them.
				const rows = yield* sql<{ timestamp: string; reason: LatestInvocation["reason"] }>`
					SELECT timestamp, CASE
						WHEN EXISTS (SELECT 1 FROM test_errors WHERE run_id = test_runs.id AND scope = 'unhandled')
						THEN 'failed' ELSE reason END AS reason
					FROM test_runs
					WHERE invocation_id = (SELECT invocation_id FROM test_runs ORDER BY id DESC LIMIT 1)
					ORDER BY id DESC
				`;
				if (rows.length === 0) return Option.none();
				const has = (reason: LatestInvocation["reason"]) => rows.some((row) => row.reason === reason);
				return Option.some({
					recordedAt: rows[0].timestamp,
					reason: has("failed") ? "failed" : has("interrupted") ? "interrupted" : "passed",
				} as const);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_runs", reason: extractSqlReason(e) }),
				),
			);

		const getLatestTestCaseForSession = (
			chatId: string,
			options?: { readonly state?: "failed" },
		): Effect.Effect<Option.Option<number>, DataStoreError> =>
			Effect.gen(function* () {
				const state = options?.state ?? null;
				yield* Effect.logDebug("getLatestTestCaseForSession").pipe(Effect.annotateLogs({ chatId }));
				// Find the most-recently-added test case (from the latest invocation,
				// which stores one run per project) whose
				// module file was edited in the given session. Uses LIKE suffix-matching
				// because the reporter stores relative paths while hooks store absolute.
				const rows = yield* sql<{ id: number }>`
					SELECT tc.id
					FROM test_cases tc
					JOIN test_modules tm ON tc.module_id = tm.id
					JOIN files f_mod ON f_mod.id = tm.file_id
					WHERE tm.run_id IN (SELECT id FROM test_runs WHERE invocation_id = (SELECT invocation_id FROM test_runs ORDER BY id DESC LIMIT 1))
					  AND (${state} IS NULL OR tc.state = ${state})
					  AND EXISTS (
						SELECT 1
						FROM file_edits fe
						JOIN turns t ON fe.turn_id = t.id
						JOIN sessions s ON t.session_id = s.id
						JOIN files f_edit ON fe.file_id = f_edit.id
						WHERE s.chat_id = ${chatId}
						  AND (
							f_edit.path = f_mod.path
							OR f_edit.path LIKE '%/' || f_mod.path
							OR f_mod.path LIKE '%/' || f_edit.path
						  )
					  )
					ORDER BY tc.id DESC
					LIMIT 1
				`;
				return rows.length === 0 ? Option.none() : Option.some(rows[0].id);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) =>
						new DataStoreError({
							operation: "read",
							table: "test_cases",
							reason: extractSqlReason(e),
						}),
				),
			);

		const listTagInventory = (options?: {
			readonly project?: string;
		}): Effect.Effect<ReadonlyArray<TagInventoryRow>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("listTagInventory").pipe(Effect.annotateLogs({ project: options?.project }));

				if (options?.project) {
					// Project-scoped: find the latest run for the specific project, then
					// count test cases carrying each tag in that run.
					const runs = yield* sql<{ id: number }>`SELECT id FROM test_runs
						WHERE project = ${options.project}
						ORDER BY timestamp DESC LIMIT 1`;

					if (runs.length === 0) return [];
					const runId = runs[0].id;

					const rows = yield* sql<{
						tag: string;
						project: string;
						module_count: number;
						test_count: number;
					}>`
						SELECT t.name AS tag, ${options.project} AS project,
							COUNT(DISTINCT tm.id) AS module_count,
							COUNT(tc.id) AS test_count
						FROM test_cases tc
						JOIN test_modules tm ON tm.id = tc.module_id
						JOIN test_case_tags tct ON tct.test_case_id = tc.id
						JOIN tags t ON t.id = tct.tag_id
						WHERE tm.run_id = ${runId}
						GROUP BY t.name
						ORDER BY t.name
					`;

					return rows.map((r) => ({
						tag: r.tag,
						project: r.project,
						moduleCount: r.module_count,
						testCount: r.test_count,
					}));
				}

				// Unscoped: for each project find its latest run, then aggregate tags.
				// Uses a subquery to pick the max(timestamp) run per project so that
				// only the most recent run contributes to the inventory.
				const rows = yield* sql<{
					tag: string;
					project: string;
					module_count: number;
					test_count: number;
				}>`
					SELECT t.name AS tag, tr.project AS project,
						COUNT(DISTINCT tm.id) AS module_count,
						COUNT(tc.id) AS test_count
					FROM test_runs tr
					JOIN (
						SELECT project, MAX(timestamp) AS max_ts
						FROM test_runs
						GROUP BY project
					) latest ON tr.project = latest.project AND tr.timestamp = latest.max_ts
					JOIN test_modules tm ON tm.run_id = tr.id
					JOIN test_cases tc ON tc.module_id = tm.id
					JOIN test_case_tags tct ON tct.test_case_id = tc.id
					JOIN tags t ON t.id = tct.tag_id
					GROUP BY tr.project, t.name
					ORDER BY tr.project, t.name
				`;

				return rows.map((r) => ({
					tag: r.tag,
					project: r.project,
					moduleCount: r.module_count,
					testCount: r.test_count,
				}));
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError((e) => new DataStoreError({ operation: "read", table: "tags", reason: extractSqlReason(e) })),
			);

		const listTestsForTag = (
			tag: string,
			options?: { readonly project?: string },
		): Effect.Effect<ReadonlyArray<TestListEntry>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("listTestsForTag").pipe(Effect.annotateLogs({ tag, project: options?.project }));

				if (options?.project) {
					// Project-scoped
					const runs = yield* sql<{ id: number }>`SELECT id FROM test_runs
						WHERE project = ${options.project}
						ORDER BY timestamp DESC LIMIT 1`;

					if (runs.length === 0) return [];
					const runId = runs[0].id;

					const rows = yield* sql<{
						id: number;
						full_name: string;
						state: string;
						duration: number | null;
						file_path: string;
						classification: string | null;
					}>`
						SELECT tc.id, tc.full_name, tc.state, tc.duration, f.path AS file_path, tc.classification
						FROM test_cases tc
						JOIN test_modules tm ON tm.id = tc.module_id
						JOIN files f ON f.id = tm.file_id
						JOIN test_case_tags tct ON tct.test_case_id = tc.id
						JOIN tags t ON t.id = tct.tag_id
						WHERE tm.run_id = ${runId} AND t.name = ${tag}
						ORDER BY tc.full_name
					`;

					return rows.map(mapTestListRow);
				}

				// Unscoped: one result set across all projects' latest runs
				const rows = yield* sql<{
					id: number;
					full_name: string;
					state: string;
					duration: number | null;
					file_path: string;
					classification: string | null;
				}>`
					SELECT tc.id, tc.full_name, tc.state, tc.duration, f.path AS file_path, tc.classification
					FROM test_runs tr
					JOIN (
						SELECT project, MAX(timestamp) AS max_ts
						FROM test_runs
						GROUP BY project
					) latest ON tr.project = latest.project AND tr.timestamp = latest.max_ts
					JOIN test_modules tm ON tm.run_id = tr.id
					JOIN files f ON f.id = tm.file_id
					JOIN test_cases tc ON tc.module_id = tm.id
					JOIN test_case_tags tct ON tct.test_case_id = tc.id
					JOIN tags t ON t.id = tct.tag_id
					WHERE t.name = ${tag}
					ORDER BY tr.project, tc.full_name
				`;

				return rows.map(mapTestListRow);
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError((e) => new DataStoreError({ operation: "read", table: "tags", reason: extractSqlReason(e) })),
			);

		const getTestSeriesStats = (options?: {
			readonly project?: string;
		}): Effect.Effect<ReadonlyArray<TestSeriesStats>, DataStoreError> =>
			Effect.gen(function* () {
				yield* Effect.logDebug("getTestSeriesStats").pipe(Effect.annotateLogs({ project: options?.project }));
				const project = options?.project ?? null;
				// History keeps the newest 10 results of each test, so the whole
				// table is a bounded window and the median is taken in memory.
				const rows = yield* sql<{
					project: string;
					module_path: string;
					full_name: string;
					timestamp: string;
					state: string;
					duration: number | null;
					flaky: number | null;
					retry_count: number | null;
					run_id: number | null;
				}>`SELECT project, module_path, full_name, timestamp, state, duration, flaky, retry_count, run_id
					FROM test_history
					WHERE state IN ('passed', 'failed')
						AND (${project} IS NULL OR project = ${project})
					ORDER BY project, module_path, full_name, timestamp`;
				// Rows arrive grouped by test and ordered by time, so each group's
				// last row is that test's newest result.
				const groups: Array<typeof rows> = [];
				let start = 0;
				while (start < rows.length) {
					const first = rows[start];
					let end = start + 1;
					while (
						end < rows.length &&
						rows[end].project === first.project &&
						rows[end].module_path === first.module_path &&
						rows[end].full_name === first.full_name
					) {
						end += 1;
					}
					groups.push(rows.slice(start, end));
					start = end;
				}

				// A test's tags are read from its newest result. That run's row
				// may have been pruned, and the tags are then unknown.
				const runIds = [
					...new Set(groups.map((g) => g[g.length - 1].run_id).filter((id): id is number => id !== null)),
				];
				const seriesKey = (runId: number, modulePath: string, fullName: string): string =>
					`${runId}\u0000${modulePath}\u0000${fullName}`;
				const tagsByResult = new Map<string, string[]>();
				for (let i = 0; i < runIds.length; i += 500) {
					const tagRows = yield* sql<{
						run_id: number;
						module_path: string;
						full_name: string;
						tag: string;
					}>`SELECT tm.run_id AS run_id, tm.relative_module_id AS module_path, tc.full_name AS full_name, t.name AS tag
						FROM test_modules tm
						JOIN test_cases tc ON tc.module_id = tm.id
						JOIN test_case_tags tct ON tct.test_case_id = tc.id
						JOIN tags t ON t.id = tct.tag_id
						WHERE tm.run_id IN ${sql.in(runIds.slice(i, i + 500))}`;
					for (const r of tagRows) {
						const key = seriesKey(r.run_id, r.module_path, r.full_name);
						const list = tagsByResult.get(key);
						if (list === undefined) tagsByResult.set(key, [r.tag]);
						else list.push(r.tag);
					}
				}

				return groups.map((group) => {
					const newest = group[group.length - 1];
					const tags =
						newest.run_id === null
							? null
							: (tagsByResult.get(seriesKey(newest.run_id, newest.module_path, newest.full_name)) ?? []).sort();
					return summarizeTestSeries(
						{ project: newest.project, modulePath: newest.module_path, fullName: newest.full_name },
						group.map((r) => ({
							timestamp: r.timestamp,
							state: r.state as "passed" | "failed",
							durationMs: r.duration,
							retried: r.flaky === 1 || (r.retry_count ?? 0) > 0,
						})),
						tags,
					);
				});
			}).pipe(
				Effect.annotateLogs("service", "DataReader"),
				Effect.mapError(
					(e) => new DataStoreError({ operation: "read", table: "test_history", reason: extractSqlReason(e) }),
				),
			);

		return {
			getLatestRun,
			getRunsByProject,
			getRunScopes,
			getStrayOutputHistory,
			getModuleCacheHistory,
			getHistory,
			getBaselines,
			getTrends,
			getCoverageScopes,
			getCoverageSource,
			getFlaky,
			getPersistentFailures,
			getFileCoverage,
			getCoverage,
			getTestsForFile,
			getErrors,
			getRetriedTests,
			getImportedHistory,
			getAnnotationsForTest,
			getArtifactsForTest,
			getNotes,
			getNoteById,
			searchNotes,
			getManifest,
			getSettings,
			getLatestSettings,
			getTestByFullName,
			getTestModulesByFullName,
			listTests,
			listModules,
			listSuites,
			listSettings,
			getSessionById,
			getSessionByChatId,
			getMainAgentForChat,
			findSessionsByChatPrefix,
			findActiveSubagentSession,
			getSessionByTddTaskId,
			listSessions,
			searchTurns,
			computeAcceptanceMetrics,
			getFailureSignatureByHash,
			getTddTaskById,
			getGoalById,
			getGoalsByTddTask,
			getBehaviorById,
			getBehaviorsByGoal,
			getBehaviorsByTddTask,
			getBehaviorDependencies,
			resolveGoalIdForBehavior,
			getCurrentTddPhase,
			getTddArtifactWithContext,
			getCommitChanges,
			listTddTasksForSession,
			countRecentArtifactsInOtherSessionsOfConversation,
			listTddArtifactsForTask,
			listHypotheses,
			findIdempotentResponse,
			getLatestInvocation,
			getLatestTestCaseForSession,
			listTagInventory,
			listTestsForTag,
			getTestSeriesStats,
		};
	}),
);

// Internal DB row shape for notes table
interface NoteDbRow {
	readonly id: number;
	readonly title: string;
	readonly content: string;
	readonly scope: string;
	readonly project: string | null;
	readonly test_full_name: string | null;
	readonly module_path: string | null;
	readonly parent_note_id: number | null;
	readonly created_by: string | null;
	readonly expires_at: string | null;
	readonly pinned: number;
	readonly created_at: string;
	readonly updated_at: string;
}

function mapTestListRow(row: {
	id: number;
	full_name: string;
	state: string;
	duration: number | null;
	file_path: string;
	classification: string | null;
}): TestListEntry {
	return {
		id: row.id,
		fullName: row.full_name,
		state: row.state,
		duration: row.duration,
		module: row.file_path,
		classification: row.classification,
	};
}

function mapNoteRow(row: NoteDbRow): NoteRow {
	return {
		id: row.id,
		title: row.title,
		content: row.content,
		scope: row.scope as NoteRow["scope"],
		project: row.project,
		testFullName: row.test_full_name,
		modulePath: row.module_path,
		parentNoteId: row.parent_note_id,
		createdBy: row.created_by,
		expiresAt: row.expires_at,
		pinned: row.pinned === 1,
		createdAt: row.created_at,
		updatedAt: row.updated_at,
	};
}
