import type {
	Agent,
	AgentNotFoundError,
	ArtifactKind,
	ArtifactSuite,
	BehaviorNotFoundError,
	BehaviorRow,
	BehaviorStatus,
	CoverageBaselines,
	DataStoreError,
	GoalNotFoundError,
	GoalRow,
	GoalStatus,
	IdempotencyHit,
	IllegalStatusTransitionError,
	ModuleCacheStat,
	Phase,
	RegistrationConflictError,
	ResolvedThresholds,
	RunRetentionPolicy,
	RunScope,
	StrayOutput,
	TddTaskAlreadyEndedError,
	TddTaskNotFoundError,
	TraceStep,
	TrendEntry,
} from "@vitest-agent/sdk";
import type { Effect, Option } from "effect";
import { Context, Schema } from "effect";

export type { ArtifactKind, ArtifactSuite, Phase };

/** @public */
export interface CreateGoalInput {
	readonly tddTaskId: number;
	readonly goal: string;
}
/** @public */
export interface UpdateGoalInput {
	readonly id: number;
	readonly goal?: string;
	readonly status?: GoalStatus;
}
/** @public */
export interface CreateBehaviorInput {
	readonly goalId: number;
	readonly behavior: string;
	readonly suggestedTestName?: string;
	readonly dependsOnBehaviorIds?: ReadonlyArray<number>;
}
/** @public */
export interface UpdateBehaviorInput {
	readonly id: number;
	readonly behavior?: string;
	readonly suggestedTestName?: string | null;
	readonly status?: BehaviorStatus;
	readonly dependsOnBehaviorIds?: ReadonlyArray<number>;
}
/** @public */
export interface SettingsInput {
	readonly vitestVersion: string;
	readonly pool?: string;
	readonly environment?: string;
	readonly testTimeout?: number;
	readonly hookTimeout?: number;
	readonly slowTestThreshold?: number;
	readonly maxConcurrency?: number;
	readonly maxWorkers?: number;
	readonly isolate?: boolean;
	readonly bail?: number;
	readonly globals?: boolean;
	readonly fileParallelism?: boolean;
	readonly sequenceSeed?: number;
	readonly coverageProvider?: string;
}
/** @public */
export interface TestRunInput {
	readonly invocationId: string;
	readonly project: string;
	readonly settingsHash: string;
	readonly timestamp: string;
	readonly commitSha: string | null;
	readonly branch: string | null;
	readonly reason: "passed" | "failed" | "interrupted";
	readonly duration: number;
	readonly total: number;
	readonly passed: number;
	readonly failed: number;
	readonly skipped: number;
	readonly scoped: boolean;
	readonly snapshotAdded?: number;
	readonly snapshotMatched?: number;
	readonly snapshotUnmatched?: number;
	readonly snapshotUpdated?: number;
	readonly snapshotUnchecked?: number;
	readonly snapshotTotal?: number;
	readonly snapshotFailure?: boolean;
	readonly snapshotDidUpdate?: boolean;
	readonly snapshotFilesAdded?: number;
	readonly snapshotFilesRemoved?: number;
	readonly snapshotFilesUnmatched?: number;
	readonly snapshotFilesUpdated?: number;
	/**
	 * Attribution columns added by the agent-agnostic taxonomy work. The
	 * reporter walks env vars / session map to populate these; un-attributed
	 * runs default to actor_type='system' and NULL agent/conversation ids.
	 */
	readonly actorType?: "agent" | "user" | "system";
	readonly agentId?: string | null;
	readonly conversationId?: string | null;
	/**
	 * Git context the run executed against. NULL for non-git workspaces.
	 */
	readonly gitBranch?: string | null;
	readonly gitCommitSha?: string | null;
	readonly gitDirty?: boolean | null;
	readonly gitUpstream?: string | null;
	readonly gitWorktreeDir?: string | null;
	/**
	 * Host metadata probe result (terminal pane, CI runner). NULL when no
	 * probe in the priority chain matched.
	 * @public
	 */
	readonly hostSource?: string | null;
	readonly hostValue?: string | null;
	readonly hostMetadata?: Record<string, unknown> | null;
	/**
	 * Output the run wrote straight to the terminal past Vitest's console
	 * capture (issue 578). A run-level signal: every project row of one
	 * invocation carries the same value. Omitted or `null` when the run
	 * recorded nothing, which the row stores as NULL in every `stray_*` column.
	 */
	readonly strayOutput?: StrayOutput | null;
	/**
	 * How well Vitest's fs module cache served this project's run (issue 741).
	 * Per project, so each project row of one invocation carries its own value.
	 * Omitted or `null` when the run produced no timing data, which the row
	 * stores as NULL in every `module_cache_*` column.
	 */
	readonly moduleCache?: ModuleCacheStat | null;
	/**
	 * What the run was asked to cover (issue 802). Run-level: every project
	 * row of one invocation carries the same scope. Omitted, the row records
	 * the whole-suite scope when `scoped` is false, and an unknown,
	 * non-repeatable scope when it is true.
	 */
	readonly scope?: RunScope;
}
/** @public */
export interface ModuleInput {
	readonly fileId: number;
	readonly relativeModuleId: string;
	readonly state: string;
	readonly duration?: number;
	readonly environmentSetupDuration?: number;
	readonly prepareDuration?: number;
	readonly collectDuration?: number;
	readonly setupDuration?: number;
	readonly heap?: number;
}
/** @public */
export interface TestCaseInput {
	readonly suiteId?: number;
	readonly vitestId?: string;
	readonly name: string;
	readonly fullName: string;
	readonly state: string;
	readonly classification?: string;
	readonly duration?: number;
	readonly startTime?: number;
	readonly flaky?: boolean;
	readonly slow?: boolean;
	readonly retryCount?: number;
	readonly repeatCount?: number;
	readonly heap?: number;
	readonly mode?: string;
	readonly each?: boolean;
	readonly fails?: boolean;
	readonly concurrent?: boolean;
	readonly shuffle?: boolean;
	readonly timeout?: number;
	readonly skipNote?: string;
	readonly locationLine?: number;
	readonly locationColumn?: number;
	readonly tags?: readonly string[];
	/**
	 * FK to `turns(id)`. Set by the reporter when the test case row was
	 * authored within a recorded turn (D2 binding rule 1).
	 * @public
	 */
	readonly createdTurnId?: number;
}
/**
 * One retry / repeat attempt of a test case (Vitest 5.1
 * `TestCase.attempts()`), persisted in `test_attempts`.
 * @public
 */
export interface TestAttemptInput {
	/** Zero-based retry index within the repeat. */
	readonly retryIndex: number;
	/** Zero-based repeat index. */
	readonly repeatIndex: number;
	readonly state: "passed" | "failed" | "skipped";
	readonly duration?: number;
	readonly startTime?: number;
}
/** @public */
export interface StackFrameInput {
	readonly ordinal: number;
	readonly method: string | null;
	readonly filePath: string;
	readonly line: number;
	readonly col: number;
	readonly sourceMappedLine?: number;
	readonly functionBoundaryLine?: number;
}
/** @public */
export interface TestErrorInput {
	readonly testCaseId?: number;
	/** `test_attempts.id` of the attempt that raised this error, when known. */
	readonly attemptId?: number;
	readonly testSuiteId?: number;
	readonly moduleId?: number;
	readonly scope: "test" | "suite" | "module" | "unhandled";
	readonly name?: string;
	readonly message: string;
	readonly diff?: string;
	readonly actual?: string;
	readonly expected?: string;
	readonly stack?: string;
	readonly causeErrorId?: number;
	readonly signatureHash?: string;
	readonly frames?: ReadonlyArray<StackFrameInput>;
	readonly ordinal?: number;
}

/**
 * Ceiling on an inline attachment body. Vitest has already copied file
 * attachments into `.vitest/attachments/`, so a large body is referenced
 * by `path` rather than duplicated into `data.db`.
 * @public
 */
export const INLINE_ATTACHMENT_BODY_CAP_BYTES = 64 * 1024;

/** @public */
export interface TestAttachmentInput {
	readonly contentType?: string;
	/** Post-resolution path under `.vitest/attachments/`, or an http(s) URL. */
	readonly path?: string;
	/** Inline body; persisted only when `byteSize` is under the 64 KiB cap. */
	readonly body?: string;
	/** How to read `body`. Vitest treats a string body as base64 unless `"utf-8"`. */
	readonly bodyEncoding?: "base64" | "utf-8";
	readonly byteSize: number;
}
/** @public */
export interface TestAnnotationInput {
	readonly testCaseId: number;
	/** Arbitrary Vitest annotation type -- not an enum. */
	readonly type: string;
	readonly message: string;
	readonly locationFile?: string;
	readonly locationLine?: number;
	readonly locationColumn?: number;
	readonly attachments?: ReadonlyArray<TestAttachmentInput>;
}
/** @public */
export interface TestArtifactInput {
	readonly testCaseId: number;
	/** `pkg:name`; `internal:` types are Vitest's own and are never written. */
	readonly type: string;
	readonly message?: string;
	/** JSON of the artifact's custom fields, minus attachments and location. */
	readonly data?: string;
	readonly locationFile?: string;
	readonly locationLine?: number;
	readonly locationColumn?: number;
	readonly attachments?: ReadonlyArray<TestAttachmentInput>;
}
/** @public */
export interface FileCoverageInput {
	readonly fileId: number;
	readonly statements: number;
	readonly branches: number;
	readonly functions: number;
	readonly lines: number;
	readonly uncoveredLines?: string;
	/**
	 * Coverage tier this row represents. `'below_threshold'` is the
	 * build-failing tier (file falls below the configured minimum
	 * coverage thresholds). `'below_target'` is the warning tier (file
	 * is above thresholds but below the aspirational target).
	 *
	 * Defaults to `'below_threshold'` when omitted, matching the only
	 * tier that existed before migration 0005.
	 * @public
	 */
	readonly tier?: "below_threshold" | "below_target";
}
/** @public */
export interface SuiteInput {
	readonly parentSuiteId?: number;
	readonly name: string;
	readonly fullName: string;
	readonly state: "pending" | "passed" | "failed" | "skipped";
	readonly mode?: "run" | "only" | "skip" | "todo";
	readonly concurrent?: boolean;
	readonly shuffle?: boolean;
	readonly retry?: number;
	readonly repeats?: number;
	readonly locationLine?: number;
	readonly locationColumn?: number;
}
/** @public */
export interface NoteInput {
	readonly title: string;
	readonly content: string;
	readonly scope: "global" | "project" | "module" | "suite" | "test" | "note";
	readonly project?: string;
	readonly testFullName?: string;
	readonly modulePath?: string;
	readonly parentNoteId?: number;
	readonly createdBy?: string;
	readonly expiresAt?: string;
	readonly pinned?: boolean;
}
/** @public */
export interface SessionInput {
	readonly chatId: string;
	readonly project: string;
	readonly cwd: string;
	readonly agentKind: "main" | "subagent";
	readonly agentType?: string;
	readonly parentSessionId?: number;
	readonly triageWasNonEmpty?: boolean;
	readonly startedAt: string;
	/**
	 * Canonical conversation UUID this session belongs to (issue #144).
	 * Set once at INSERT time — `sessions.conversation_id` is immutable
	 * thereafter (see the `trg_sessions_conv_id_immutable` trigger), so
	 * omit it here rather than trying to backfill via an update.
	 */
	readonly conversationId?: string;
}
/** @public */
export interface TurnInput {
	readonly sessionId: number;
	/** When omitted, writeTurn computes MAX(turnNo) + 1 for the session. */
	readonly turnNo?: number;
	readonly type: "user_prompt" | "tool_call" | "tool_result" | "file_edit" | "hook_fire" | "note" | "hypothesis";
	readonly payload: string; // pre-stringified JSON, validated by record CLI
	readonly occurredAt: string;
}
/** @public */
export interface FailureSignatureWriteInput {
	readonly signatureHash: string;
	readonly runId: number;
	readonly seenAt: string;
	/**
	 * Whether this write counts as an occurrence. Defaults to `true`. Pass `false`
	 * for an error from a recovered attempt (the test finally passed): the row is
	 * still upserted and `last_seen_at` advances, but `occurrence_count` is not
	 * incremented, and a brand-new signature starts at 0.
	 */
	readonly countOccurrence?: boolean;
}
/** @public */
export interface HypothesisInput {
	readonly sessionId: number;
	readonly content: string;
	readonly createdTurnId?: number;
	readonly citedTestErrorId?: number;
	readonly citedStackFrameId?: number;
}
/** @public */
export interface ValidateHypothesisInput {
	readonly id: number;
	readonly outcome: "confirmed" | "refuted" | "abandoned";
	readonly validatedTurnId?: number;
	readonly validatedAt: string;
}
/** @public */
export interface IdempotentResponseInput {
	readonly procedurePath: string;
	readonly key: string;
	readonly resultJson: string;
	readonly createdAt: string;
}
/** @public */
export interface TddTaskInput {
	readonly sessionId: number;
	readonly goal: string;
	readonly startedAt: string;
	readonly parentTddTaskId?: number;
	readonly runId?: string;
}
/** @public */
export interface EndTddTaskInput {
	readonly id: number;
	readonly endedAt: string;
	readonly outcome: "succeeded" | "blocked" | "abandoned";
	readonly summaryNoteId?: number;
}
/** @public */
export interface WriteTddPhaseInput {
	readonly tddTaskId: number;
	readonly behaviorId?: number;
	readonly phase: Phase;
	readonly startedAt: string;
	readonly transitionReason?: string;
	readonly parentPhaseId?: number;
}
/** @public */
export interface WriteTddPhaseOutput {
	readonly id: number;
	readonly previousPhaseId: number | null;
}
/** @public */
export interface WriteTddArtifactInput {
	readonly phaseId: number;
	readonly artifactKind: ArtifactKind;
	readonly fileId?: number;
	readonly testCaseId?: number;
	readonly testRunId?: number;
	readonly testFirstFailureRunId?: number;
	readonly diffExcerpt?: string;
	readonly recordedAt: string;
	/** Issue #363: explicit suite marker. Defaults to `"vitest"` when omitted. */
	readonly suite?: ArtifactSuite;
}
/** @public */
export interface WriteCommitInput {
	readonly sha: string;
	readonly parentSha?: string;
	readonly message?: string;
	readonly author?: string;
	readonly committedAt?: string;
	readonly branch?: string;
}
/**
 * How a file changed in a recorded commit or working-tree snapshot. The same
 * set the `run_changed_files.change_kind` CHECK constraint allows.
 *
 * @public
 */
export const ChangeKind = Schema.Literals(["added", "modified", "deleted", "renamed", "untracked-modified"]);
/** @public */
export type ChangeKind = typeof ChangeKind.Type;
/** @public */
export interface RunChangedFile {
	readonly filePath: string;
	readonly changeKind: ChangeKind;
	readonly commitSha?: string;
}
/** @public */
export interface WriteRunChangedFilesInput {
	readonly runId: number;
	readonly files: ReadonlyArray<RunChangedFile>;
}
/** @public */
export type RunInvocationMethod = "bash" | "mcp" | "cli";

// chatId is the host's chat UUID string; the live layer resolves it to
// sessions.id (integer PK) before writing run_triggers.agent_session_id.
/**
 * Input to `DataStore.registerAgent`.
 *
 * `sessionId` is the FK to `sessions.id` (integer PK), NOT the host's
 * chat UUID string. Callers that hold only the chat UUID must resolve
 * it through `getSessionByChatId` first.
 *
 * `idempotencyKey` is pre-derived by the caller via
 * `deriveIdempotencyKey(...)` — both the sidecar CLI and the MCP
 * server compute it the same way so a hook retry collapses to the
 * same row.
 * @public
 */
export interface RegisterAgentInput {
	readonly sessionId: number;
	readonly agentType: string;
	readonly parentAgentId: string | null;
	readonly conversationId: string | null;
	readonly startedAt: number;
	readonly startGitBranch?: string;
	readonly startGitCommitSha?: string;
	readonly startWorktreeDir?: string;
	readonly idempotencyKey: string;
	/**
	 * Pre-allocated `agents.agent_id` UUID. The sidecar passes
	 * `PerClientSessionMapWriter.mapSession()`'s `main_agent_id` here so
	 * the per-project `agents` row and the per-client session_map row
	 * agree on a single canonical id — the same value the SessionStart
	 * hook exports as `VITEST_AGENT_MAIN_AGENT_ID` / `_AGENT_ID`. When
	 * omitted, the implementation generates a fresh UUID (used by tests
	 * and any caller without a session map).
	 */
	readonly agentId?: string;
}
/**
 * One test that failed in an imported run (issue 810).
 * @public
 */
export interface ImportedTestFailureInput {
	readonly modulePath: string;
	readonly fullName: string;
	readonly duration: number | null;
	readonly errorMessage: string | null;
}
/**
 * One project report of a run record, as `DataStore.importRuns` writes it
 * (issue 810). `importKey` identifies it: a second import of the same key
 * writes nothing.
 * @public
 */
export interface ImportedRunInput {
	readonly importKey: string;
	/** Where the run executed. */
	readonly origin: "local" | "ci";
	readonly provider: string | null;
	readonly runId: string | null;
	readonly attempt: string | null;
	readonly job: string | null;
	readonly commitSha: string | null;
	readonly ref: string | null;
	readonly project: string;
	readonly timestamp: string;
	readonly reason: "passed" | "failed" | "interrupted";
	readonly total: number;
	readonly passed: number;
	readonly failed: number;
	readonly skipped: number;
	readonly duration: number;
	readonly scopeKey: string | null;
	readonly scopeRepeatable: boolean | null;
	readonly failures: ReadonlyArray<ImportedTestFailureInput>;
}
/**
 * What `DataStore.importRuns` did: rows written, rows skipped because their
 * key was already imported, and older imported runs dropped past the
 * per-project cap.
 * @public
 */
export interface ImportRunsResult {
	readonly imported: number;
	readonly skipped: number;
	readonly pruned: number;
}
/**
 * Newest imported runs `DataStore.importRuns` keeps for each project and
 * origin.
 * @public
 */
export const IMPORTED_RUNS_KEEP = 200;
/**
 * What `DataStore.pruneRuns` removed: `test_runs` rows deleted (their
 * cascaded rows are not counted) and orphaned `files` rows garbage-collected.
 * @public
 */
export interface PruneRunsResult {
	readonly prunedRuns: number;
	readonly prunedFiles: number;
}
/** @public */
export interface AssociateRunSessionInput {
	readonly chatId: string;
	readonly invocationMethod: RunInvocationMethod;
}
/** @public */
export class DataStore extends Context.Service<
	DataStore,
	{
		readonly writeSettings: (
			hash: string,
			settings: SettingsInput,
			envVars: Record<string, string>,
		) => Effect.Effect<void, DataStoreError>;
		readonly writeRun: (input: TestRunInput) => Effect.Effect<number, DataStoreError>;
		readonly writeModules: (
			runId: number,
			modules: ReadonlyArray<ModuleInput>,
		) => Effect.Effect<ReadonlyArray<number>, DataStoreError>;
		readonly writeSuites: (
			moduleId: number,
			suites: ReadonlyArray<SuiteInput>,
		) => Effect.Effect<ReadonlyArray<number>, DataStoreError>;
		readonly writeTestCases: (
			moduleId: number,
			tests: ReadonlyArray<TestCaseInput>,
		) => Effect.Effect<ReadonlyArray<number>, DataStoreError>;
		/**
		 * Persist one row per retry / repeat attempt of a test case; returns
		 * the new `test_attempts.id` values in input order so errors can link
		 * to their attempt through `TestErrorInput.attemptId`.
		 */
		readonly writeTestAttempts: (
			testCaseId: number,
			attempts: ReadonlyArray<TestAttemptInput>,
		) => Effect.Effect<ReadonlyArray<number>, DataStoreError>;
		/**
		 * Persist the Vitest 5.1 trace-timeline steps of a test case's failed
		 * attempt (`test_trace_steps`), in input order. `attemptId` links the
		 * steps to their `test_attempts` row when one is known.
		 */
		readonly writeTraceSteps: (
			testCaseId: number,
			attemptId: number | null,
			steps: ReadonlyArray<TraceStep>,
		) => Effect.Effect<void, DataStoreError>;
		readonly writeErrors: (runId: number, errors: ReadonlyArray<TestErrorInput>) => Effect.Effect<void, DataStoreError>;
		/**
		 * Persist `context.annotate` notes and their attachment descriptors.
		 * `runId` is carried for log correlation only -- `test_annotations`
		 * rows are reachable through `test_cases`.
		 */
		readonly writeAnnotations: (
			runId: number,
			annotations: ReadonlyArray<TestAnnotationInput>,
		) => Effect.Effect<void, DataStoreError>;
		/**
		 * Persist `recordArtifact` payloads and their attachment
		 * descriptors. `runId` is carried for log correlation only.
		 */
		readonly writeArtifacts: (
			runId: number,
			artifacts: ReadonlyArray<TestArtifactInput>,
		) => Effect.Effect<void, DataStoreError>;
		/**
		 * Persist a run's per-file coverage rows. `scopeKey` is the key of the
		 * run's scope (sdk `RunScope`), the whole-workspace scope when omitted.
		 */
		readonly writeCoverage: (
			runId: number,
			coverage: ReadonlyArray<FileCoverageInput>,
			scopeKey?: string,
		) => Effect.Effect<void, DataStoreError>;
		readonly writeHistory: (
			project: string,
			fullName: string,
			modulePath: string,
			runId: number,
			timestamp: string,
			state: string,
			duration: number | null,
			flaky: boolean,
			retryCount: number,
			errorMessage: string | null,
		) => Effect.Effect<void, DataStoreError>;
		/**
		 * Persist the ratcheted coverage baseline of one scope (issue 807).
		 * `scopeKey` is the whole-workspace scope when omitted.
		 */
		readonly writeBaselines: (baselines: CoverageBaselines, scopeKey?: string) => Effect.Effect<void, DataStoreError>;
		/**
		 * Persist the resolved (enforced) Vitest `coverage.thresholds` for the
		 * current run, distinct from the ratcheted `coverage_baselines` rows.
		 * Stored under `kind='threshold'`. See issue #237.
		 */
		readonly writeThresholds: (thresholds: ResolvedThresholds) => Effect.Effect<void, DataStoreError>;
		/**
		 * Persist the resolved aspirational `coverageTargets` for the current
		 * run, distinct from the ratcheted `coverage_baselines` rows. Stored
		 * under `kind='target'`. See issue #237.
		 */
		readonly writeTargets: (targets: ResolvedThresholds) => Effect.Effect<void, DataStoreError>;
		/**
		 * Append a trend entry to one series: one project in one scope (issue
		 * 807). `scopeKey` is the whole-workspace scope when omitted.
		 */
		readonly writeTrends: (
			project: string,
			runId: number,
			entry: TrendEntry,
			scopeKey?: string,
		) => Effect.Effect<void, DataStoreError>;
		readonly writeSourceMap: (
			sourceFilePath: string,
			testModuleId: number,
			mappingType: string,
		) => Effect.Effect<void, DataStoreError>;
		readonly ensureFile: (filePath: string) => Effect.Effect<number, DataStoreError>;
		readonly writeNote: (note: NoteInput) => Effect.Effect<number, DataStoreError>;
		readonly updateNote: (id: number, fields: Partial<NoteInput>) => Effect.Effect<void, DataStoreError>;
		readonly deleteNote: (id: number) => Effect.Effect<void, DataStoreError>;
		readonly writeSession: (input: SessionInput) => Effect.Effect<number, DataStoreError>;
		/**
		 * Idempotent variant of `writeSession`: if a row with this
		 * `chat_id` already exists, return its id and leave the stored
		 * fields untouched; otherwise insert a new row. Used by
		 * hook-triggered recording paths (artifacts, turns) that fire
		 * for sessions whose original `SessionStart` may have missed —
		 * e.g. when Claude Code rotates `chat_id` mid-window after a
		 * continuation or compaction. Race-safe via
		 * `INSERT ... ON CONFLICT DO NOTHING`.
		 */
		readonly upsertSession: (input: SessionInput) => Effect.Effect<number, DataStoreError>;
		/**
		 * Backfill `sessions.conversation_id` for a row that was inserted
		 * before the canonical conversation id was known (issue #144) —
		 * `record session-start` always precedes `register-agent`, so the
		 * session row exists first. Race-safe and idempotent: the UPDATE's
		 * `WHERE conversation_id IS NULL` guard means a session that
		 * already carries a value is left untouched (zero rows affected),
		 * matching the trigger's null→value-only relaxation rather than
		 * risking an immutability-violation error on a redundant call.
		 */
		readonly setSessionConversationIdIfNull: (input: {
			readonly sessionId: number;
			readonly conversationId: string;
		}) => Effect.Effect<void, DataStoreError>;
		readonly writeTurn: (input: TurnInput) => Effect.Effect<number, DataStoreError>;
		readonly writeFailureSignature: (input: FailureSignatureWriteInput) => Effect.Effect<void, DataStoreError>;
		readonly endSession: (
			chatId: string,
			endedAt: string,
			endReason: string | null,
		) => Effect.Effect<void, DataStoreError>;
		readonly writeHypothesis: (input: HypothesisInput) => Effect.Effect<number, DataStoreError>;
		readonly validateHypothesis: (input: ValidateHypothesisInput) => Effect.Effect<void, DataStoreError>;
		readonly writeTddTask: (input: TddTaskInput) => Effect.Effect<number, DataStoreError>;
		readonly endTddTask: (input: EndTddTaskInput) => Effect.Effect<void, DataStoreError>;
		readonly createGoal: (
			input: CreateGoalInput,
		) => Effect.Effect<GoalRow, DataStoreError | TddTaskNotFoundError | TddTaskAlreadyEndedError>;
		readonly getGoal: (id: number) => Effect.Effect<Option.Option<GoalRow>, DataStoreError>;
		readonly updateGoal: (
			input: UpdateGoalInput,
		) => Effect.Effect<
			GoalRow,
			DataStoreError | GoalNotFoundError | TddTaskAlreadyEndedError | IllegalStatusTransitionError
		>;
		readonly deleteGoal: (id: number) => Effect.Effect<void, DataStoreError | GoalNotFoundError>;
		readonly listGoalsByTddTask: (
			tddTaskId: number,
		) => Effect.Effect<ReadonlyArray<GoalRow>, DataStoreError | TddTaskNotFoundError>;
		readonly createBehavior: (
			input: CreateBehaviorInput,
		) => Effect.Effect<
			BehaviorRow,
			| DataStoreError
			| GoalNotFoundError
			| BehaviorNotFoundError
			| TddTaskAlreadyEndedError
			| IllegalStatusTransitionError
		>;
		readonly getBehavior: (id: number) => Effect.Effect<Option.Option<BehaviorRow>, DataStoreError>;
		readonly updateBehavior: (
			input: UpdateBehaviorInput,
		) => Effect.Effect<
			BehaviorRow,
			DataStoreError | BehaviorNotFoundError | TddTaskAlreadyEndedError | IllegalStatusTransitionError
		>;
		readonly deleteBehavior: (id: number) => Effect.Effect<void, DataStoreError | BehaviorNotFoundError>;
		readonly listBehaviorsByGoal: (
			goalId: number,
		) => Effect.Effect<ReadonlyArray<BehaviorRow>, DataStoreError | GoalNotFoundError>;
		readonly listBehaviorsByTddTask: (
			tddTaskId: number,
		) => Effect.Effect<ReadonlyArray<BehaviorRow>, DataStoreError | TddTaskNotFoundError>;
		readonly writeTddPhase: (input: WriteTddPhaseInput) => Effect.Effect<WriteTddPhaseOutput, DataStoreError>;
		readonly writeTddArtifact: (input: WriteTddArtifactInput) => Effect.Effect<number, DataStoreError>;
		readonly writeCommit: (input: WriteCommitInput) => Effect.Effect<void, DataStoreError>;
		readonly writeRunChangedFiles: (input: WriteRunChangedFilesInput) => Effect.Effect<void, DataStoreError>;
		readonly recordIdempotentResponse: (input: IdempotentResponseInput) => Effect.Effect<void, DataStoreError>;
		readonly pruneSessions: (
			keepRecent: number,
		) => Effect.Effect<{ readonly affectedSessions: number; readonly prunedTurns: number }, DataStoreError>;
		/**
		 * Apply a run-retention policy: delete every `test_runs` row beyond the
		 * newest `policy.keepRuns` of its project, and any run older than
		 * `policy.maxAgeDays` days when set, letting the schema's cascades drop
		 * the dependent rows (modules, suites, cases, tags, errors, frames,
		 * coverage, trends, triggers), then garbage-collect `files` rows no
		 * table references any more. `test_history` rows survive with a NULL
		 * `run_id`; they keep their own newest-10-per-series window. Before
		 * the delete, `file_coverage` rows held by a doomed run are moved onto
		 * the lowest surviving run of the same invocation (coverage is written
		 * once per invocation, issue 622) unless a survivor already carries
		 * coverage rows, so every sibling project's coverage read stays whole.
		 *
		 * A handful of synchronous statements on the open connection, no
		 * yielding, so it may run inside `withPersistTransaction` after the
		 * run's own rows are written: the run just written is the newest of
		 * its project and is never pruned.
		 */
		readonly pruneRuns: (policy: RunRetentionPolicy) => Effect.Effect<PruneRunsResult, DataStoreError>;
		/**
		 * Write run records from another machine into `imported_runs` and
		 * `imported_test_failures` (issue 810), in one transaction. A key
		 * already imported is skipped. Afterwards each project keeps its newest
		 * {@link IMPORTED_RUNS_KEEP} imported runs of each origin.
		 */
		readonly importRuns: (runs: ReadonlyArray<ImportedRunInput>) => Effect.Effect<ImportRunsResult, DataStoreError>;
		readonly associateLatestRunWithSession: (input: AssociateRunSessionInput) => Effect.Effect<void, DataStoreError>;
		readonly backfillTestCaseTurns: (chatId: string) => Effect.Effect<number, DataStoreError>;
		/**
		 * Idempotently insert an `agents` row.
		 *
		 * Returns `Agent` on a fresh insert, or `IdempotencyHit` carrying
		 * the existing `agentId` when the `(session_id, idempotency_key)`
		 * UNIQUE constraint already has a row. The caller treats the latter
		 * as a successful recovery (same logical agent), not an error.
		 *
		 * Fails with `RegistrationConflictError` when the supplied
		 * `parentAgentId` references an agent in a different session, or
		 * when no such agent exists. Surface to the caller for true
		 * mis-configuration cases; idempotency hits never produce this.
		 */
		readonly registerAgent: (
			input: RegisterAgentInput,
		) => Effect.Effect<Agent | IdempotencyHit, RegistrationConflictError | DataStoreError>;
		/**
		 * Mark an agent as ended. Sets `agents.ended_at` to the supplied
		 * timestamp. Fails with `AgentNotFoundError` when no row exists.
		 */
		readonly endAgent: (agentId: string, endedAt: number) => Effect.Effect<void, AgentNotFoundError | DataStoreError>;
	}
>()("vitest-agent/DataStore") {}
