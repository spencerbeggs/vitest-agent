import type {
	AgentReport,
	ArtifactKind,
	ArtifactSuite,
	BehaviorDetail,
	BehaviorRow,
	CacheManifest,
	CitedArtifact,
	CoverageBaselines,
	CoverageReport,
	DataStoreError,
	FileCoverageReport,
	GoalDetail,
	HistoryRecord,
	ModuleCacheStat,
	RunScope,
	StrayOutput,
	TestSeriesStats,
	TraceStep,
	TrendRecord,
} from "@vitest-agent/sdk";
import type { Effect, Option } from "effect";
import { Context } from "effect";
import type { ChangeKind, Phase } from "./DataStore.js";

/** @public */
export interface ProjectRunSummary {
	readonly project: string;
	readonly lastRun: string | null;
	readonly lastResult: "passed" | "failed" | "interrupted" | null;
	readonly total: number;
	readonly passed: number;
	readonly failed: number;
	readonly skipped: number;
	/** The latest run's stray output (issue 578); `null` when it recorded none. */
	readonly strayOutput: StrayOutput | null;
	/** The latest run's module cache stat (issue 741); `null` when it recorded none. */
	readonly moduleCache: ModuleCacheStat | null;
	/** The latest run's scope (issue 802); `null` on a partial run recorded before scopes existed. */
	readonly scope: RunScope | null;
}
/**
 * One scope a project has runs in, as `DataReader.getRunScopes` lists it.
 * @public
 */
export interface RunScopeSummary {
	readonly key: string;
	readonly projects: ReadonlyArray<string> | null;
	readonly tags: string | null;
	/** Runs recorded in this scope. */
	readonly runs: number;
	/** How many of those a non-repeatable filter narrowed further. */
	readonly narrowedRuns: number;
	readonly lastRun: string;
	readonly lastResult: "passed" | "failed" | "interrupted";
}
/**
 * Narrows `DataReader.getImportedHistory`.
 * @public
 */
export interface ImportedHistoryOptions {
	/** Where the runs executed. Defaults to `ci`. */
	readonly origin?: "local" | "ci";
	readonly testName?: string;
	readonly modulePath?: string;
	/** Keep only imported runs recorded in this scope (sdk `RunScope.key`). */
	readonly scopeKey?: string;
	/** Most tests returned; `totalTests` counts them before the cap. */
	readonly maxTests?: number;
}
/**
 * One test's failures across a project's imported runs.
 * @public
 */
export interface ImportedTestFailureSummary {
	readonly fullName: string;
	readonly modulePath: string;
	/** Imported runs in which the test failed. */
	readonly failedRuns: number;
	readonly lastFailedAt: string;
	readonly lastFailedCommit: string | null;
	readonly lastFailedRef: string | null;
	readonly lastErrorMessage: string | null;
	/**
	 * Whether the test failed in the project's newest imported run. Records
	 * that share that run's provider, run id and attempt (the jobs or matrix
	 * legs of one CI run) count as the newest run together.
	 */
	readonly failedInLatestRun: boolean;
}
/**
 * A project's imported run records and the tests that failed in them
 * (issue 810), as `DataReader.getImportedHistory` answers.
 * @public
 */
export interface ImportedHistory {
	readonly origin: "local" | "ci";
	/** Imported runs of the project: one per project report of a run record. */
	readonly runs: number;
	/** How many of those failed. */
	readonly failedRuns: number;
	readonly firstRun: string | null;
	readonly lastRun: string | null;
	readonly lastRunCommit: string | null;
	readonly lastRunRef: string | null;
	/** Tests with a failure, before `maxTests`. */
	readonly totalTests: number;
	/** Most recently failed first. */
	readonly tests: ReadonlyArray<ImportedTestFailureSummary>;
}
/**
 * One scope a project has a coverage trend in, as
 * `DataReader.getCoverageScopes` lists it.
 * @public
 */
export interface CoverageScopeSummary {
	readonly key: string;
	/** Trend entries recorded in this scope. */
	readonly entries: number;
	readonly lastRun: string;
}
/**
 * The run a coverage read answers from, as
 * `DataReader.getCoverageSource` names it (issue 809). Coverage is an
 * opt-in run, so this is often not the project's newest run.
 * @public
 */
export interface CoverageRunSource {
	readonly runId: number;
	/** ISO-8601 time the run was recorded. */
	readonly timestamp: string;
	readonly scopeKey: string;
	/** `null` when the run was recorded outside a git checkout. */
	readonly commitSha: string | null;
	readonly branch: string | null;
	/** Whether the checkout had uncommitted changes; `null` when unknown. */
	readonly dirty: boolean | null;
	/** The physical root of the checkout the run was recorded in. */
	readonly worktreeDir: string | null;
}
/**
 * Options for `DataReader.getModuleCacheHistory`.
 * @public
 */
export interface ModuleCacheHistoryOptions {
	/** Only runs of this project; every project otherwise. */
	readonly project?: string;
	/** How many of the most recent runs that recorded a stat to return. Default 10. */
	readonly limit?: number;
}
/**
 * One run's module cache stat (issue 741).
 * @public
 */
export interface ModuleCacheHistoryRun {
	readonly project: string;
	readonly timestamp: string;
	readonly moduleCache: ModuleCacheStat;
}
/**
 * The module cache stats of recent runs, newest first, so a cold run (large
 * transform time, many modules written) reads against a warm one (small
 * transform time, none written). Runs that recorded no stat are skipped.
 * @public
 */
export interface ModuleCacheHistory {
	readonly runs: ReadonlyArray<ModuleCacheHistoryRun>;
}
/**
 * Options for `DataReader.getStrayOutputHistory`.
 * @public
 */
export interface StrayOutputHistoryOptions {
	/** Only runs of this project; every project otherwise. */
	readonly project?: string;
	/** How many of the most recent runs to consider. Default 10. */
	readonly limit?: number;
}
/**
 * How often recent runs wrote stray output (issue 578). A "run" is one
 * reporter invocation: stray output is a run-level signal that every project
 * row of an invocation repeats, so rows are counted once per `invocation_id`.
 * @public
 */
export interface StrayOutputHistory {
	/** Runs considered: the most recent ones, up to the requested limit. */
	readonly runs: number;
	/** How many of them recorded any stray output. */
	readonly runsWithStrayOutput: number;
	/** The most recent run's stray output, when that run recorded any. */
	readonly latest: StrayOutput | null;
}
/** @public */
export interface FlakyTest {
	readonly fullName: string;
	readonly modulePath: string;
	readonly project: string;
	readonly passCount: number;
	readonly failCount: number;
	readonly lastState: "passed" | "failed";
	readonly lastTimestamp: string;
}
/** @public */
export interface PersistentFailure {
	readonly fullName: string;
	readonly modulePath: string;
	readonly project: string;
	readonly consecutiveFailures: number;
	readonly firstFailedAt: string;
	readonly lastFailedAt: string;
	readonly lastErrorMessage: string | null;
}
/** @public */
export interface TestError {
	/** `test_errors.id` — required by `hypothesis (action: record).citedTestErrorId`. */
	readonly id: number;
	/**
	 * `stack_frames.id` for the top frame of this error (ordinal 0), or
	 * `null` if no frames were captured. Required by
	 * `hypothesis (action: record).citedStackFrameId`.
	 */
	readonly topStackFrameId: number | null;
	readonly name: string | null;
	readonly message: string;
	readonly diff: string | null;
	readonly actual: string | null;
	readonly expected: string | null;
	readonly stack: string | null;
	readonly scope: "test" | "suite" | "module" | "unhandled";
	readonly testFullName: string | null;
	readonly moduleFile: string | null;
	/**
	 * The retry / repeat attempt that raised this error (zero-based indexes),
	 * or `null` when the error is not tied to an attempt: suite, module and
	 * unhandled errors, and errors persisted before attempts were recorded.
	 */
	readonly attempt: { readonly retryIndex: number; readonly repeatIndex: number } | null;
	/** Trace-timeline steps recorded for the test's failed attempt; empty when none. */
	readonly traceSteps: ReadonlyArray<TraceStep>;
}
/** One persisted retry / repeat attempt of a test (`test_attempts`). @public */
export interface TestAttemptRow {
	readonly id: number;
	readonly retryIndex: number;
	readonly repeatIndex: number;
	readonly state: "passed" | "failed" | "skipped";
	readonly duration: number | null;
	readonly startTime: number | null;
	/** `test_errors.id` values raised by this attempt; cite one in a hypothesis. */
	readonly errorIds: ReadonlyArray<number>;
}
/** A test that ran more than one attempt (retry or repeat) in a run. @public */
export interface RetriedTest {
	readonly fullName: string;
	readonly modulePath: string;
	readonly attempts: ReadonlyArray<TestAttemptRow>;
}
/** @public */
export interface RetriedTestQueryOptions {
	/** Exact `full_name` match. */
	readonly testName?: string;
	/** Exact module path match. */
	readonly modulePath?: string;
	/**
	 * Read the latest run recorded from this git worktree root (or one that recorded none) instead of the
	 * project's latest run from any checkout.
	 */
	readonly worktreeDir?: string;
}
/** @public */
export interface NoteRow {
	readonly id: number;
	readonly title: string;
	readonly content: string;
	readonly scope: "global" | "project" | "module" | "suite" | "test" | "note";
	readonly project: string | null;
	readonly testFullName: string | null;
	readonly modulePath: string | null;
	readonly parentNoteId: number | null;
	readonly createdBy: string | null;
	readonly expiresAt: string | null;
	readonly pinned: boolean;
	readonly createdAt: string;
	readonly updatedAt: string;
}
/** @public */
export interface SettingsRow {
	readonly hash: string;
	readonly reporters: string | null;
	readonly coverageEnabled: boolean;
	readonly coverageProvider: string | null;
	readonly coverageThresholds: string | null;
	readonly coverageTargets: string | null;
	readonly pool: string | null;
	readonly shard: string | null;
	readonly project: string | null;
	readonly environment: string | null;
	readonly envVars: Record<string, string>;
	readonly capturedAt: string;
}
/** @public */
export interface TestListEntry {
	readonly id: number;
	readonly fullName: string;
	readonly state: string;
	readonly duration: number | null;
	readonly module: string;
	readonly classification: string | null;
}
/** @public */
export interface ModuleListEntry {
	readonly id: number;
	readonly file: string;
	readonly state: string;
	readonly testCount: number;
	readonly duration: number | null;
}
/** @public */
export interface SuiteListEntry {
	readonly id: number;
	readonly name: string;
	readonly module: string;
	readonly state: string;
	readonly testCount: number;
}
/** @public */
export interface SettingsListEntry {
	readonly hash: string;
	readonly capturedAt: string;
}
/** @public */
export interface SessionDetail {
	readonly id: number;
	readonly chatId: string;
	readonly project: string;
	readonly cwd: string;
	readonly agentKind: "main" | "subagent";
	readonly agentType: string | null;
	readonly parentSessionId: number | null;
	readonly triageWasNonEmpty: boolean;
	readonly startedAt: string;
	readonly endedAt: string | null;
	readonly endReason: string | null;
	/** Canonical conversation UUID this session belongs to (issue #144), null when unset. */
	readonly conversationId: string | null;
}
/** @public */
export interface TurnSummary {
	readonly id: number;
	readonly sessionId: number;
	readonly turnNo: number;
	readonly type: string;
	readonly payload: string;
	readonly occurredAt: string;
}
/** @public */
export interface HistoryQueryOptions {
	/** Exact `full_name` match — narrows to a single test's history. */
	readonly testName?: string;
	/** Exact `module_path` match — narrows to tests in one file. */
	readonly modulePath?: string;
	/** Max runs kept per (module_path, full_name) pair, most-recent-first. Default 20 (the writer keeps 10). */
	readonly limit?: number;
	/**
	 * Keep only runs recorded in this scope (`RunScope.key`, issue 802), and
	 * of those only the repeatable ones: a run a file filter or a rerun
	 * narrowed is not a sample of the scope.
	 */
	readonly scopeKey?: string;
	/**
	 * Keep only runs recorded from this git worktree root (`test_runs.git_worktree_dir`),
	 * plus runs that recorded none (older rows). Unset reads every checkout.
	 */
	readonly worktreeDir?: string;
	/**
	 * Max tests returned. Tests with a failure in the window come first, then by module path and name.
	 * Unset returns every test; `HistoryRecord.totalTests` carries the uncapped count either way.
	 */
	readonly maxTests?: number;
}
/**
 * Narrowing options shared by the classification reads
 * (`DataReader.getFlaky` / `getPersistentFailures`). Mirrors the
 * `testName` / `modulePath` half of {@link HistoryQueryOptions} so a
 * caller that scoped `getHistory` to one test can scope the derived
 * classifications to the same test instead of receiving the whole
 * project's rows.
 *
 * @public
 */
export interface ClassificationQueryOptions {
	/** Exact `full_name` match — narrows to a single test's classification. */
	readonly testName?: string;
	/** Exact `module_path` match — narrows to tests in one file. */
	readonly modulePath?: string;
	/** Same worktree filter as {@link HistoryQueryOptions.worktreeDir}. */
	readonly worktreeDir?: string;
}
/**
 * Narrowing options for `DataReader.getTestByFullName`. A
 * `full_name` is not file-qualified (Decision D20), so the same name can
 * exist in more than one module; `modulePath` disambiguates.
 *
 * @public
 */
export interface TestLookupOptions {
	/** Exact `module_path` match — picks one variant of an ambiguous `full_name`. */
	readonly modulePath?: string;
}
/** @public */
export interface TurnSearchOptions {
	readonly sessionId?: number;
	readonly type?: string;
	readonly since?: string;
	readonly limit?: number;
}
/** @public */
export interface AcceptanceMetrics {
	readonly phaseEvidenceIntegrity: { total: number; compliant: number; ratio: number };
	readonly complianceHookResponsiveness: { total: number; withFollowup: number; ratio: number };
	readonly orientationUsefulness: { total: number; referencedCount: number; ratio: number };
	readonly antiPatternDetectionRate: { total: number; cleanSessions: number; ratio: number };
}
/** @public */
export interface FailureSignatureDetail {
	readonly signatureHash: string;
	readonly firstSeenRunId: number | null;
	readonly firstSeenAt: string;
	readonly lastSeenAt: string | null;
	readonly occurrenceCount: number;
	readonly recentErrors: ReadonlyArray<{
		readonly runId: number;
		readonly message: string;
		readonly errorName: string | null;
	}>;
}
/** @public */
export interface TddPhaseDetail {
	readonly id: number;
	readonly behaviorId: number | null;
	readonly phase: string;
	readonly startedAt: string;
	readonly endedAt: string | null;
	readonly transitionReason: string | null;
}
/** @public */
export interface TddArtifactDetail {
	readonly id: number;
	readonly phaseId: number;
	readonly artifactKind: string;
	readonly testCaseId: number | null;
	readonly testRunId: number | null;
	readonly recordedAt: string;
}
/** @public */
export interface TddTaskDetail {
	readonly id: number;
	readonly sessionId: number;
	readonly goal: string;
	readonly startedAt: string;
	readonly endedAt: string | null;
	readonly outcome: string | null;
	readonly runId: string | null;
	readonly goals: ReadonlyArray<GoalDetail>;
	readonly phases: ReadonlyArray<TddPhaseDetail>;
	readonly artifacts: ReadonlyArray<TddArtifactDetail>;
}
/** @public */
export interface CurrentTddPhase {
	readonly id: number;
	readonly phase: Phase;
	readonly startedAt: string;
	readonly behaviorId: number | null;
}
/** @public */
export interface CitedArtifactRow extends CitedArtifact {
	readonly phase_id: number;
}
/** @public */
export interface CommitChangesEntry {
	readonly sha: string;
	readonly parentSha: string | null;
	readonly message: string | null;
	readonly author: string | null;
	readonly committedAt: string | null;
	readonly branch: string | null;
	readonly files: ReadonlyArray<{
		readonly filePath: string;
		readonly changeKind: ChangeKind;
	}>;
}
/** @public */
export interface HypothesisDetail {
	readonly id: number;
	readonly sessionId: number;
	readonly content: string;
	readonly citedTestErrorId: number | null;
	readonly citedStackFrameId: number | null;
	readonly validationOutcome: "confirmed" | "refuted" | "abandoned" | null;
	readonly validatedAt: string | null;
}
/** @public */
export interface TddTaskSummary {
	readonly id: number;
	readonly sessionId: number;
	readonly goal: string;
	readonly startedAt: string;
	readonly endedAt: string | null;
	readonly outcome: "succeeded" | "blocked" | "abandoned" | null;
}

/**
 * Row shape returned by `listTddArtifactsForTask`. Carries every
 * field an agent typically needs to cite an artifact in a subsequent
 * `tdd_phase_transition_request` call without further lookups.
 *
 * @public
 */
export interface TddArtifactRow {
	readonly id: number;
	readonly tddTaskId: number;
	readonly phaseId: number;
	readonly phaseName: Phase;
	readonly artifactKind: ArtifactKind;
	readonly behaviorId: number | null;
	readonly testCaseId: number | null;
	readonly testRunId: number | null;
	readonly testFirstFailureRunId: number | null;
	readonly recordedAt: string;
	readonly suite: ArtifactSuite;
}
/** @public */
export interface TagInventoryRow {
	/** The tag name (e.g. `"int"`, `"e2e"`, `"unit"`). */
	readonly tag: string;
	/** The Vitest project this tag was observed in. */
	readonly project: string;
	/**
	 * Number of distinct test modules in the project's latest run that contain
	 * at least one test case carrying this tag.
	 */
	readonly moduleCount: number;
	/**
	 * Number of test cases in the project's latest run that carry this tag.
	 */
	readonly testCount: number;
}
/** @public */
export interface TestArtifactQueryOptions {
	/** Disambiguates a fullName that exists in more than one module. */
	readonly modulePath?: string;
}
/** @public */
export interface PersistedAttachment {
	readonly contentType?: string;
	readonly path?: string;
	readonly body?: string;
	/** How to read `body`. Absent when nothing was stored inline. */
	readonly bodyEncoding?: "base64" | "utf-8";
	readonly byteSize: number | null;
}
/** @public */
export interface TestAnnotationRow {
	readonly id: number;
	readonly type: string;
	readonly message: string;
	readonly location?: { readonly file: string; readonly line: number; readonly column: number };
	readonly attachments: ReadonlyArray<PersistedAttachment>;
}
/** @public */
export interface TestArtifactRow {
	readonly id: number;
	readonly type: string;
	readonly message: string | null;
	readonly data: string | null;
	readonly location?: { readonly file: string; readonly line: number; readonly column: number };
	readonly attachments: ReadonlyArray<PersistedAttachment>;
}
/**
 * The latest Vitest invocation, which stores one run per project.
 *
 * @public
 */
export interface LatestInvocation {
	/** When its last run was recorded, as an ISO 8601 timestamp. */
	readonly recordedAt: string;
	/** `failed` when any project failed or had an unhandled error, else `interrupted` when any was. */
	readonly reason: "passed" | "failed" | "interrupted";
}

/**
 * A session's main agent, as {@link DataReader} resolves it from a host
 * session id.
 * @public
 */
export interface MainAgentRef {
	readonly agentId: string;
	readonly conversationId: string | null;
}
/** @public */
export class DataReader extends Context.Service<
	DataReader,
	{
		readonly getLatestRun: (project: string) => Effect.Effect<Option.Option<AgentReport>, DataStoreError>;
		readonly getRunsByProject: () => Effect.Effect<ReadonlyArray<ProjectRunSummary>, DataStoreError>;
		/** The scopes a project has runs in, most recently run first (issue 802). */
		readonly getRunScopes: (project: string) => Effect.Effect<ReadonlyArray<RunScopeSummary>, DataStoreError>;
		/** Recent runs' module cache stats, newest first; see {@link ModuleCacheHistory}. */
		readonly getModuleCacheHistory: (
			options?: ModuleCacheHistoryOptions,
		) => Effect.Effect<ModuleCacheHistory, DataStoreError>;
		/** How often the most recent runs wrote stray output; see {@link StrayOutputHistory}. */
		readonly getStrayOutputHistory: (
			options?: StrayOutputHistoryOptions,
		) => Effect.Effect<StrayOutputHistory, DataStoreError>;
		readonly getHistory: (
			project: string,
			options?: HistoryQueryOptions,
		) => Effect.Effect<HistoryRecord, DataStoreError>;
		/**
		 * The ratcheted coverage baseline of one scope (issue 807). `scopeKey`
		 * is the whole-workspace scope when omitted.
		 */
		readonly getBaselines: (
			project: string,
			scopeKey?: string,
		) => Effect.Effect<Option.Option<CoverageBaselines>, DataStoreError>;
		/**
		 * The coverage trend of one project in one scope (issue 807).
		 * `scopeKey` is the whole-workspace scope when omitted.
		 */
		readonly getTrends: (
			project: string,
			limit?: number,
			scopeKey?: string,
		) => Effect.Effect<Option.Option<TrendRecord>, DataStoreError>;
		/** The scopes a project has a coverage trend in, newest first. */
		readonly getCoverageScopes: (project: string) => Effect.Effect<ReadonlyArray<CoverageScopeSummary>, DataStoreError>;
		/**
		 * The run `getCoverage` answers from for the same arguments (issue
		 * 809): its time, commit and scope. `None` when `getCoverage` has no
		 * run to read.
		 */
		readonly getCoverageSource: (
			project: string,
			scopeKey?: string,
		) => Effect.Effect<Option.Option<CoverageRunSource>, DataStoreError>;
		readonly getFlaky: (
			project: string,
			options?: ClassificationQueryOptions,
		) => Effect.Effect<ReadonlyArray<FlakyTest>, DataStoreError>;
		readonly getPersistentFailures: (
			project: string,
			options?: ClassificationQueryOptions,
		) => Effect.Effect<ReadonlyArray<PersistentFailure>, DataStoreError>;
		readonly getFileCoverage: (runId: number) => Effect.Effect<ReadonlyArray<FileCoverageReport>, DataStoreError>;
		/**
		 * The coverage report of a project's newest coverage run in one scope
		 * (issue 807). `scopeKey` is the whole-workspace scope when omitted.
		 */
		readonly getCoverage: (
			project: string,
			scopeKey?: string,
		) => Effect.Effect<Option.Option<CoverageReport>, DataStoreError>;
		readonly getTestsForFile: (filePath: string) => Effect.Effect<ReadonlyArray<string>, DataStoreError>;
		readonly getErrors: (
			project: string,
			errorName?: string,
		) => Effect.Effect<ReadonlyArray<TestError>, DataStoreError>;
		/**
		 * Tests that ran more than one attempt (a retry or a repeat) in the
		 * project's latest run, with every attempt in order. Tests that ran
		 * once are omitted.
		 */
		readonly getRetriedTests: (
			project: string,
			options?: RetriedTestQueryOptions,
		) => Effect.Effect<ReadonlyArray<RetriedTest>, DataStoreError>;
		/**
		 * The project's imported run records and the tests that failed in them
		 * (issue 810). Imported runs are kept apart from the project's own:
		 * no other reader sees them.
		 */
		readonly getImportedHistory: (
			project: string,
			options?: ImportedHistoryOptions,
		) => Effect.Effect<ImportedHistory, DataStoreError>;
		/** Annotations recorded for a test in the project's latest run. */
		readonly getAnnotationsForTest: (
			project: string,
			fullName: string,
			options?: TestArtifactQueryOptions,
		) => Effect.Effect<ReadonlyArray<TestAnnotationRow>, DataStoreError>;
		/** Artifacts recorded for a test in the project's latest run. */
		readonly getArtifactsForTest: (
			project: string,
			fullName: string,
			options?: TestArtifactQueryOptions,
		) => Effect.Effect<ReadonlyArray<TestArtifactRow>, DataStoreError>;
		readonly getNotes: (
			scope?: string,
			project?: string,
			testFullName?: string,
		) => Effect.Effect<ReadonlyArray<NoteRow>, DataStoreError>;
		readonly getNoteById: (id: number) => Effect.Effect<Option.Option<NoteRow>, DataStoreError>;
		readonly searchNotes: (query: string) => Effect.Effect<ReadonlyArray<NoteRow>, DataStoreError>;
		readonly getManifest: () => Effect.Effect<Option.Option<CacheManifest>, DataStoreError>;
		readonly getSettings: (hash: string) => Effect.Effect<Option.Option<SettingsRow>, DataStoreError>;
		readonly getLatestSettings: () => Effect.Effect<Option.Option<SettingsRow>, DataStoreError>;
		readonly getTestByFullName: (
			project: string,
			fullName: string,
			options?: TestLookupOptions,
		) => Effect.Effect<Option.Option<TestListEntry>, DataStoreError>;
		/**
		 * Every module path in the project's latest run that carries a test
		 * case with this exact `full_name`, ordered ascending. Length > 1
		 * means the name is ambiguous and callers must disambiguate with
		 * {@link TestLookupOptions.modulePath} rather than guess.
		 */
		readonly getTestModulesByFullName: (
			project: string,
			fullName: string,
		) => Effect.Effect<ReadonlyArray<string>, DataStoreError>;
		readonly listTests: (
			project: string,
			options?: { state?: string; module?: string; limit?: number },
		) => Effect.Effect<ReadonlyArray<TestListEntry>, DataStoreError>;
		readonly listModules: (project: string) => Effect.Effect<ReadonlyArray<ModuleListEntry>, DataStoreError>;
		readonly listSuites: (
			project: string,
			options?: { module?: string },
		) => Effect.Effect<ReadonlyArray<SuiteListEntry>, DataStoreError>;
		readonly listSettings: () => Effect.Effect<ReadonlyArray<SettingsListEntry>, DataStoreError>;
		readonly getSessionById: (id: number) => Effect.Effect<Option.Option<SessionDetail>, DataStoreError>;
		readonly getSessionByChatId: (chatId: string) => Effect.Effect<Option.Option<SessionDetail>, DataStoreError>;
		/**
		 * The main agent registered for the host session `chatId`: the agent
		 * with no parent in that session's `agents` rows, newest first, with
		 * the conversation it belongs to. `None` when the session is unknown or
		 * no agent was registered for it. The reporter uses it to attribute a
		 * run whose environment names the host session but not the agent.
		 */
		readonly getMainAgentForChat: (chatId: string) => Effect.Effect<Option.Option<MainAgentRef>, DataStoreError>;
		/**
		 * Find every session row whose `chat_id` begins with `prefix`.
		 * Used to recover the synthetic subagent row created by the
		 * SubagentStart hook (`<parentChatId>-subagent-<ts>-<pid>`)
		 * when subsequent PostToolUse hooks fire under the bare
		 * parent chat_id. Returns most recent first.
		 */
		readonly findSessionsByChatPrefix: (prefix: string) => Effect.Effect<ReadonlyArray<SessionDetail>, DataStoreError>;
		/**
		 * Find the most-recently-started subagent session whose
		 * `parent_session_id` is `parentSessionId` and that has not ended
		 * (`ended_at IS NULL`). Used to attribute orchestrator (subagent)
		 * MCP writes — e.g. `hypothesis record` — to the running subagent's
		 * own session row instead of the parent main session, since the MCP
		 * server's recovered context only ever names the main agent.
		 */
		readonly findActiveSubagentSession: (
			parentSessionId: number,
		) => Effect.Effect<Option.Option<SessionDetail>, DataStoreError>;
		/**
		 * Resolve the session a TDD task was opened under: the `sessions`
		 * row whose `id` equals `tdd_tasks.session_id` for `tddTaskId`.
		 * Returns `Option.none` when the task — or its session — does not
		 * exist. Lets `hypothesis (action: record)` bind a hypothesis
		 * deterministically from the orchestrator's unambiguous
		 * `tddTaskId` (returned by `tdd_task (action: start)`) instead of
		 * the fragile recovered host context or a caller-guessed
		 * `sessionId`.
		 */
		readonly getSessionByTddTaskId: (tddTaskId: number) => Effect.Effect<Option.Option<SessionDetail>, DataStoreError>;
		readonly listSessions: (options: {
			readonly project?: string;
			readonly agentKind?: "main" | "subagent";
			readonly limit?: number;
		}) => Effect.Effect<ReadonlyArray<SessionDetail>, DataStoreError>;
		readonly searchTurns: (options: TurnSearchOptions) => Effect.Effect<ReadonlyArray<TurnSummary>, DataStoreError>;
		readonly computeAcceptanceMetrics: () => Effect.Effect<AcceptanceMetrics, DataStoreError>;
		readonly getFailureSignatureByHash: (
			hash: string,
		) => Effect.Effect<Option.Option<FailureSignatureDetail>, DataStoreError>;
		readonly getTddTaskById: (id: number) => Effect.Effect<Option.Option<TddTaskDetail>, DataStoreError>;
		readonly getGoalById: (id: number) => Effect.Effect<Option.Option<GoalDetail>, DataStoreError>;
		readonly getGoalsByTddTask: (tddTaskId: number) => Effect.Effect<ReadonlyArray<GoalDetail>, DataStoreError>;
		readonly getBehaviorById: (id: number) => Effect.Effect<Option.Option<BehaviorDetail>, DataStoreError>;
		readonly getBehaviorsByGoal: (goalId: number) => Effect.Effect<ReadonlyArray<BehaviorRow>, DataStoreError>;
		readonly getBehaviorsByTddTask: (tddTaskId: number) => Effect.Effect<ReadonlyArray<BehaviorRow>, DataStoreError>;
		readonly getBehaviorDependencies: (behaviorId: number) => Effect.Effect<ReadonlyArray<BehaviorRow>, DataStoreError>;
		readonly resolveGoalIdForBehavior: (behaviorId: number) => Effect.Effect<Option.Option<number>, DataStoreError>;
		readonly getCurrentTddPhase: (tddTaskId: number) => Effect.Effect<Option.Option<CurrentTddPhase>, DataStoreError>;
		readonly getTddArtifactWithContext: (
			artifactId: number,
		) => Effect.Effect<Option.Option<CitedArtifactRow>, DataStoreError>;
		readonly getCommitChanges: (sha?: string) => Effect.Effect<ReadonlyArray<CommitChangesEntry>, DataStoreError>;
		readonly listTddTasksForSession: (
			sessionId: number,
			options?: {
				/**
				 * When true, also return tdd_tasks belonging to any
				 * ancestor of `sessionId` via `parent_session_id`. Used
				 * by hook-driven artifact recording where the
				 * orchestrator opened the tdd task under the parent
				 * main row but the subagent's own session row is the
				 * one carrying the calling chat_id. Default `false`
				 * preserves the prior single-session contract.
				 */
				readonly walkParents?: boolean;
				/**
				 * When true AND `sessionId`'s session has a non-null
				 * `conversation_id`, also return tdd_tasks belonging to
				 * any OTHER session sharing that `conversation_id` — the
				 * detached-session fallback (issue #144). A session with
				 * a null `conversation_id` never triggers this fallback.
				 * Rows are ordered so a task owned by an `agent_kind =
				 * 'main'` session sorts first, then by `started_at DESC`.
				 * Default `false` preserves the prior contract.
				 */
				readonly walkConversation?: boolean;
			},
		) => Effect.Effect<ReadonlyArray<TddTaskSummary>, DataStoreError>;
		/**
		 * Diagnostic for the `missing_artifact_evidence` phase-transition
		 * denial (issue #144): counts `tdd_artifacts` rows recorded at or
		 * after `sinceIso` under sessions OTHER than the one that opened
		 * `tddTaskId`, but sharing that session's `conversation_id`. Used
		 * to tell an agent "your hooks may be attributing to a detached
		 * session" rather than a bare "no artifact found". Returns 0 when
		 * `tddTaskId` is unknown or its session's `conversation_id` is
		 * null — the diagnostic never fabricates a signal it cannot back.
		 */
		readonly countRecentArtifactsInOtherSessionsOfConversation: (input: {
			readonly tddTaskId: number;
			readonly sinceIso: string;
		}) => Effect.Effect<number, DataStoreError>;
		/**
		 * List artifacts recorded for a TDD task, optionally filtered
		 * by `artifactKind`, `phaseId`, or `behaviorId`. Returns rows in
		 * recorded_at DESC order so the most recently captured artifact
		 * (the typical citation target for a phase transition) appears
		 * first. `limit` defaults to 50.
		 */
		readonly listTddArtifactsForTask: (input: {
			readonly tddTaskId: number;
			readonly artifactKind?: ArtifactKind;
			readonly phaseId?: number;
			readonly behaviorId?: number;
			readonly limit?: number;
		}) => Effect.Effect<ReadonlyArray<TddArtifactRow>, DataStoreError>;
		readonly listHypotheses: (options: {
			readonly sessionId?: number;
			readonly outcome?: "confirmed" | "refuted" | "abandoned" | "open";
			readonly limit?: number;
		}) => Effect.Effect<ReadonlyArray<HypothesisDetail>, DataStoreError>;
		readonly findIdempotentResponse: (
			procedurePath: string,
			key: string,
		) => Effect.Effect<Option.Option<string>, DataStoreError>;
		/**
		 * The newest test case of the latest invocation, in any of its projects,
		 * whose test file was edited in the session. With `state: "failed"`, the newest one that failed.
		 */
		readonly getLatestTestCaseForSession: (
			chatId: string,
			options?: { readonly state?: "failed" },
		) => Effect.Effect<Option.Option<number>, DataStoreError>;
		/**
		 * When the latest invocation was recorded and how it ended. A caller
		 * compares `recordedAt` with the start of a command to tell whether that
		 * command recorded a run.
		 */
		readonly getLatestInvocation: () => Effect.Effect<Option.Option<LatestInvocation>, DataStoreError>;
		/**
		 * Returns one `TagInventoryRow` per `(tag, project)` pair observed in
		 * each project's latest test run. When `project` is supplied, results
		 * are restricted to that project's latest run.
		 */
		readonly listTagInventory: (options?: {
			readonly project?: string;
		}) => Effect.Effect<ReadonlyArray<TagInventoryRow>, DataStoreError>;
		/**
		 * Returns every `TestListEntry` from the latest run of each project
		 * (or the specified project) whose test case carries `tag`.
		 */
		readonly listTestsForTag: (
			tag: string,
			options?: { readonly project?: string },
		) => Effect.Effect<ReadonlyArray<TestListEntry>, DataStoreError>;
		/**
		 * What the recorded history says about each test: durations, passes,
		 * failures, retries, and the tags of its newest recorded result.
		 * `tags` is `null` for a test whose newest run is no longer kept.
		 * The input to `suggestTags` in `@vitest-agent/sdk` (issue 803).
		 */
		readonly getTestSeriesStats: (options?: {
			readonly project?: string;
		}) => Effect.Effect<ReadonlyArray<TestSeriesStats>, DataStoreError>;
	}
>()("vitest-agent/DataReader") {}
