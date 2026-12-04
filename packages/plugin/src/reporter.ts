import { mkdirSync, statSync } from "node:fs";
import { dirname } from "node:path";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { RuntimeEnv } from "@effected/env";
import type { WalkerSyncOps } from "@effected/walker";
import type {
	TestAnnotationInput,
	TestArtifactInput,
	TestAttachmentInput,
	TestAttemptInput,
	TestErrorInput,
	TestOutcome,
} from "@vitest-agent/engine";
import {
	ConfigLive,
	DataReader,
	DataStore,
	DetailResolver,
	EnvironmentDetector,
	ExecutorResolver,
	HistoryTracker,
	OutputPipelineLive,
	PathResolutionLive,
	RunContextLive,
	RunContextService,
	VitestAgentConfigFile,
	ensureMigrated,
	formatFatalError,
	historyKey,
	probeHostMetadataFromEnv,
	resolveDataPath,
	resolveLogFile,
	resolveLogLevel,
	withPersistTransaction,
} from "@vitest-agent/engine";
import { DefaultVitestAgentReporter } from "@vitest-agent/reporter";
import type {
	AgentReport,
	AgentReporterOptions,
	ConsoleMode,
	CoverageBaselines,
	ModuleCacheStat,
	PersistenceStatus,
	PostRunTiming,
	ResolvedReporterConfig,
	ResolvedThresholds,
	RunDiagnostics,
	RunEvent,
	StrayOutput,
	SuggestedActionRecord,
	TestClassification,
	TraceStep,
	Transport,
	VitestAgentReporter,
	VitestAgentReporterFactory,
	VitestTestModule,
} from "@vitest-agent/sdk";
import {
	RunRetentionPolicy,
	VitestAgentConfig,
	buildAgentReport,
	coerceErrorField,
	computeTrend,
	coverageTargetsOf,
	coverageVerdict,
	finalAttemptErrors,
	hasNativeThreshold,
	isTimeoutError,
	isWholeRun,
	normalizeTraceSteps,
	suggestedActionsFromRunDiagnostics,
} from "@vitest-agent/sdk";
import type { LogLevel } from "effect";
import { Effect, Layer, Option, PubSub } from "effect";
import { SecureRandom } from "effect/crypto";
import { CoverageAnalyzerLive } from "./layers/CoverageAnalyzerLive.js";
import { ReporterLive } from "./layers/ReporterLive.js";
import { CoverageAnalyzer } from "./services/CoverageAnalyzer.js";
import { buildReporterKit, normalizeReporters } from "./utils/build-reporter-kit.js";
import { captureEnvVars } from "./utils/capture-env.js";
import { captureSettings, hashSettings } from "./utils/capture-settings.js";
import { collectPerformanceHints } from "./utils/collect-performance-hints.js";
import { formatFailureSummary, shouldWriteFailureSummary } from "./utils/failure-summary.js";
import { collectModuleCacheStats } from "./utils/module-cache-stats.js";
import { processFailure } from "./utils/process-failure.js";
import type { ReportWriter } from "./utils/report-writer.js";
import { assertReportCapable, createReportWriter } from "./utils/report-writer.js";
import { resolveNoColor } from "./utils/resolve-no-color.js";
import { resolveRunAttribution } from "./utils/resolve-run-attribution.js";
import { resolveThresholds } from "./utils/resolve-thresholds.js";
import { routeRenderedOutput } from "./utils/route-rendered-output.js";
import { publishCoverageVerdict, publishRunDiagnostics, publishRunScope } from "./utils/run-diagnostics.js";
import type { CliScopeFilters } from "./utils/run-scope.js";
import { resolveRunScope } from "./utils/run-scope.js";
import { runsInCi } from "./utils/runs-in-ci.js";
import type { StrayOutputCapture } from "./utils/stray-output-capture.js";
import { strayOutputCaptureOf } from "./utils/stray-output-capture.js";
import { stringifyFailureValue } from "./utils/stringify-failure-value.js";

/**
 * Cache of in-flight `resolveDataPath` promises, keyed by `projectDir`.
 *
 * Multi-project Vitest configs construct one `AgentReporter` instance per
 * project (typical: 4-5 reporters per repo). Each instance's `ensureDbPath`
 * runs `resolveDataPath(projectDir)` under `PathResolutionLive`, which
 * pulls in `WorkspacesLive` — a layer that eagerly scans lockfiles and
 * walks the workspace package graph. Without this cache, that scan
 * happens N times in serial during reporter init, adding seconds of
 * overhead to every `vitest run`.
 *
 * The cache is module-local: one entry per `projectDir` (in practice,
 * always `process.cwd()` for a single Vitest invocation), shared across
 * all reporter instances within the same Node process. Sufficient
 * because reporter instances are created in the main Vitest process,
 * not in worker forks.
 *
 * @internal
 */
const dbPathCache = new Map<string, Promise<string>>();

/**
 * The run's stray output on every project report: it arrives on one stream
 * shared by every project, so no report owns it more than another.
 */
const withStrayOutput = (
	reports: ReadonlyArray<AgentReport>,
	strayOutput: StrayOutput | undefined,
): ReadonlyArray<AgentReport> =>
	strayOutput === undefined ? reports : reports.map((report) => ({ ...report, strayOutput }));

/**
 * One project's module cache stat on its report (issue #741). The reporter
 * groups an unnamed Vitest project under `"default"`; the stats are keyed by
 * Vitest's own name for it (`""`).
 */
const moduleCacheOf = (projectName: string, stats: ReadonlyMap<string, ModuleCacheStat>): ModuleCacheStat | undefined =>
	stats.get(projectName) ?? (projectName === "default" ? stats.get("") : undefined);

const withModuleCache = (
	report: AgentReport,
	projectName: string,
	stats: ReadonlyMap<string, ModuleCacheStat>,
): AgentReport => {
	const stat = moduleCacheOf(projectName, stats);
	return stat === undefined ? report : { ...report, moduleCache: stat };
};

/**
 * Safely read a raw Vitest error object's `stacks` array. The property
 * access itself can throw on hostile shapes (live getters — the same
 * ConfigError class of failure `coerceErrorField` guards); frames are
 * dropped rather than crashing the persistence loop.
 */
function readErrorStacks(
	source: unknown,
): ReadonlyArray<{ file?: string; line?: number; column?: number; method?: string }> | undefined {
	if (source === null || typeof source !== "object") return undefined;
	try {
		const value = (source as { stacks?: unknown }).stacks;
		return Array.isArray(value)
			? (value as ReadonlyArray<{ file?: string; line?: number; column?: number; method?: string }>)
			: undefined;
	} catch {
		return undefined;
	}
}

function resolveDataPathCached(projectDir: string): Promise<string> {
	const cached = dbPathCache.get(projectDir);
	if (cached !== undefined) return cached;
	const promise = Effect.runPromise(
		resolveDataPath(projectDir).pipe(
			Effect.provide(PathResolutionLive(projectDir).pipe(Layer.provideMerge(NodeServices.layer))),
		),
	);
	dbPathCache.set(projectDir, promise);
	// Surface rejection to callers without leaving an unhandled-rejection
	// warning attached to the cached reference.
	promise.catch(() => undefined);
	return promise;
}

/**
 * Cache of the run-retention policy resolved from `vitest-agent.config.toml`,
 * keyed by `projectDir` for the same reason as `dbPathCache`: one load per
 * process, however many reporter instances a multi-project config builds.
 *
 * @internal
 */
const retentionPolicyCache = new Map<string, Promise<Option.Option<RunRetentionPolicy>>>();

/**
 * The run-retention policy the `[retention]` table of
 * `vitest-agent.config.toml` asks for (issue 623): the default policy when
 * the file or table is absent, `Option.none()` when `retention.enabled` is
 * `false`. Loads the config through `ConfigLive(projectDir)` alone — the
 * light half of `PathResolutionLive`, without the workspace scan — so a
 * programmatic `cacheDir` still gets the configured policy.
 *
 * A config that cannot be read resolves to `Option.none()`: the prune is
 * skipped for this run rather than applied under a policy nobody chose, and
 * the same unreadable file already surfaces through `resolveDataPath`.
 */
function resolveRetentionPolicyCached(projectDir: string): Promise<Option.Option<RunRetentionPolicy>> {
	const cached = retentionPolicyCache.get(projectDir);
	if (cached !== undefined) return cached;
	const promise = Effect.runPromise(
		Effect.gen(function* () {
			const configFile = yield* VitestAgentConfigFile;
			const config = yield* configFile.loadOrDefault(new VitestAgentConfig({}));
			return RunRetentionPolicy.fromConfig(config);
		}).pipe(
			Effect.provide(ConfigLive(projectDir).pipe(Layer.provideMerge(NodeServices.layer))),
			Effect.catch(() => Effect.succeed(Option.none<RunRetentionPolicy>())),
		),
	);
	retentionPolicyCache.set(projectDir, promise);
	return promise;
}

/**
 * Compute updated baselines using ratchet logic: take the max of actual vs previous,
 * capped by targets if set.
 *
 * @internal
 */
function computeUpdatedBaselines(
	existing: CoverageBaselines | undefined,
	actual: { statements: number; branches: number; functions: number; lines: number },
	targets: ResolvedThresholds | undefined,
): CoverageBaselines {
	const prev = existing?.global ?? {};
	const cap = targets?.global ?? {};

	const ratchet = (metric: "statements" | "branches" | "functions" | "lines"): number => {
		const actualVal = actual[metric];
		const prevVal = prev[metric] ?? 0;
		const targetVal = cap[metric];

		const newVal = Math.max(actualVal, prevVal);
		if (targetVal !== undefined && newVal > targetVal) {
			return targetVal;
		}
		return newVal;
	};

	return {
		updatedAt: new Date().toISOString(),
		global: {
			lines: ratchet("lines"),
			functions: ratchet("functions"),
			branches: ratchet("branches"),
			statements: ratchet("statements"),
		},
		patterns: existing?.patterns ?? [],
	};
}

/**
 * The output of the persist phase of `onTestRunEnd`, consumed by the
 * always-runs render phase. On a persist failure (including a migration
 * failure that disables persistence entirely), the render phase falls
 * back to a `PersistResult` built from `fallbackReports` with empty
 * classifications and no trend summary — see the render-despite-
 * persistence-failure contract (issues #195 / #143).
 *
 * @internal
 */
interface PersistResult {
	reports: AgentReport[];
	classifications: Map<string, TestClassification>;
	trendSummary?: {
		direction: "improving" | "regressing" | "stable";
		runCount: number;
		firstMetric?: { name: string; from: number; to: number; target?: number };
	};
}

/**
 * Fully resolved reporter options with all defaults applied.
 *
 * @internal
 */
interface ResolvedOptions {
	cacheDir?: string;
	/** Programmatic run-retention override; `false` disables pruning. See `AgentReporterOptions.retention`. */
	retention?: RunRetentionPolicy | false;
	consoleOutput: "failures" | "full" | "silent";
	omitPassingTests: boolean;
	coverageThresholds: ResolvedThresholds;
	coverageTargets?: ResolvedThresholds;
	autoUpdate: boolean;
	coverageConsoleLimit: number;
	includeBareZero: boolean;
	githubActions: boolean;
	githubSummary: boolean;
	githubSummaryFile: string | undefined;
	/** `.vitest/<scope>` directory name; undefined disables report files. */
	reportScope?: string;
	detail?: "minimal" | "neutral" | "standard" | "verbose";
	consoleMode: ConsoleMode;
	mcp?: boolean;
	projectFilter?: string;
	reporter: VitestAgentReporterFactory;
	/**
	 * Whether this run collects coverage, resolved by AgentPlugin from
	 * Vitest's coverage.enabled: `"full"` when it does, `"ui-only"` when it
	 * does not. Since #805 it no longer decides persistence; `persist` does.
	 * Defaults to "full" when constructed directly (without the plugin).
	 */
	coverageMode: "full" | "ui-only";
	/**
	 * Whether the run is recorded in SQLite (issue #625). Resolved by the
	 * plugin from `AgentPlugin({ persist })` and the `VITEST_AGENT_PERSIST`
	 * override; defaults to `true` when constructed directly.
	 */
	persist: boolean;
	/** Transport binding threaded onto ResolvedReporterConfig for custom reporters. */
	transport: Transport;
	/**
	 * Project-level `test.passWithNoTests` captured from the resolved
	 * Vitest config and forwarded onto `ResolvedReporterConfig` for
	 * consumer reporters / UIs that want to render the resolved policy.
	 * The MCP `run_tests` tool does not read this snapshot — when its
	 * per-call override is unset the tool forwards nothing to
	 * `createVitest` and Vitest re-resolves from the project config.
	 */
	passWithNoTests?: boolean;
	/** Config-time suggested actions forwarded onto every `ReporterRenderInput` (issue #544). */
	suggestedActions?: ReadonlyArray<SuggestedActionRecord>;
}

/**
 * Constructor argument shape for {@link AgentReporter}.
 *
 * The reporter is constructed by `AgentPlugin` in production with a
 * fully-resolved set of plugin-internal values; tests sometimes
 * construct it directly with a subset, so every field is optional and
 * the constructor applies internal defaults. Public consumers building
 * custom reporters do not touch this — they implement
 * `VitestAgentReporterFactory` and the plugin calls them with a
 * resolved `ReporterKit`.
 *
 * Extends the schema-defined `AgentReporterOptions` (which after
 * the 2.0 cleanup carries only `projectFilter`) plus the function-typed
 * and plugin-resolved fields the reporter needs at construction.
 * @public
 */
export interface AgentReporterConstructorOptions extends AgentReporterOptions {
	reporter?: VitestAgentReporterFactory;
	/**
	 * Optional event tap. The reporter constructs a `RunEvent` for
	 * each Vitest streaming callback (`onTestRunStart`,
	 * `onTestModuleQueued`, `onTestModuleStart`, `onTestCaseResult`,
	 * `onTestModuleEnd`, `onTestRunEnd`) and invokes this callback with
	 * the event. Hosts drive a live renderer (Ink, debug logging, etc.)
	 * from here without coupling the reporter to a specific transport.
	 *
	 * Errors thrown by the callback are caught and written to stderr —
	 * a malfunctioning tap must not break persistence.
	 */
	onRunEvent?: (event: RunEvent) => void;
	/**
	 * Whether this run collects coverage, resolved by AgentPlugin from
	 * Vitest's coverage.enabled (`"ui-only"` = coverage off). Defaults to
	 * "full" when AgentReporter is constructed directly (without the
	 * plugin). A run without coverage is still recorded (#805): only
	 * `persist` turns the database off.
	 *
	 * @internal
	 */
	coverageMode?: "full" | "ui-only";
	/**
	 * Whether the run is recorded in SQLite (issue #625). The plugin
	 * resolves it from `AgentPlugin({ persist })` and the
	 * `VITEST_AGENT_PERSIST` operator override; defaults to `true` when
	 * `AgentReporter` is constructed directly. `false` routes
	 * `onTestRunEnd` through the DB-free path — every render and
	 * `RunEvent` still happens, coverage is still analyzed when the run
	 * collected it, and `data.db` is never resolved, created or opened.
	 *
	 * @internal
	 */
	persist?: boolean;
	consoleMode?: ConsoleMode;
	mcp?: boolean;
	githubActions?: boolean;
	/**
	 * The sync filesystem the module cache directory is read through (issue
	 * #741). Defaults to `@effected/walker`'s `nodeWalkerSyncOps`; tests pass a
	 * virtual volume.
	 *
	 * @internal
	 */
	moduleCacheOps?: WalkerSyncOps;
	/**
	 * The `.vitest/<scope>` directory name for `report`-targeted rendered
	 * output. Undefined disables report files.
	 *
	 * @internal
	 */
	reportScope?: string;
	transport?: Transport;
	/**
	 * Optional `test.passWithNoTests` value the plugin captured from the
	 * resolved Vitest config. The reporter forwards it onto the
	 * `ResolvedReporterConfig` it surfaces to renderers and the MCP
	 * `run_tests` tool.
	 */
	passWithNoTests?: boolean;
	/**
	 * Run-level suggested actions the plugin resolved at config time — the
	 * `ConfigValidation` warnings and info entries, mapped onto
	 * `SuggestedActionRecord`s (issue #544). Forwarded verbatim onto
	 * `ReporterRenderInput.suggestedActions` for every render, so the
	 * `Actions:` trailer repeats them in watch mode. Absent when the config
	 * validated clean.
	 *
	 * @internal
	 */
	suggestedActions?: ReadonlyArray<SuggestedActionRecord>;
	coverageThresholds?: ResolvedThresholds | Record<string, unknown>;
	coverageTargets?: ResolvedThresholds | Record<string, unknown>;
	/**
	 * Test-only override: when set, bypasses the XDG path resolver and
	 * writes the SQLite database to `${cacheDir}/data.db`. Not a public
	 * user option — production deployments resolve the database path
	 * via the XDG / `vitest-agent.config.toml` stack inside the plugin.
	 *
	 * @internal
	 */
	cacheDir?: string;
	/**
	 * Run-retention override (issue 623). A `RunRetentionPolicy` is applied
	 * as given; `false` disables run pruning for this reporter; absent means
	 * the policy the `[retention]` table of `vitest-agent.config.toml`
	 * resolves to (the default of `RunRetentionPolicy.DEFAULT_KEEP_RUNS`
	 * newest runs per project when the table is absent). Takes precedence
	 * over the TOML file, like `cacheDir` does for the database path.
	 *
	 * @internal
	 */
	retention?: RunRetentionPolicy | false;
}

/**
 * Vitest's attachment payload as it reaches a reporter, read
 * defensively -- the reporter never trusts a live getter on a foreign
 * object.
 * @internal
 */
interface RawAttachment {
	contentType?: string;
	path?: string;
	body?: string | Uint8Array;
	bodyEncoding?: "base64" | "utf-8";
}

/**
 * Size of a path-only attachment. Vitest has already rewritten `path`
 * to its `.vitest/attachments/` location (or left an external URL), so
 * a miss here is a dangling or remote descriptor, not an error.
 */
const attachmentPathByteSize = (path: string): number => {
	try {
		return statSync(path).size;
	} catch {
		return 0;
	}
};

/**
 * Read one property off a user-authored artifact or attachment object.
 * Both carry arbitrary user data and may expose live getters that throw,
 * so every read is guarded -- the same discipline `coerceErrorField`
 * applies to error objects.
 */
const readField = (raw: Record<string, unknown>, key: string): unknown => {
	try {
		return raw[key];
	} catch {
		return undefined;
	}
};

/**
 * Normalize one Vitest attachment onto a `TestAttachmentInput`.
 *
 * A `Uint8Array` body is base64-encoded and declared as such, matching
 * what Vitest does for its own consumers. A string body is passed
 * through with whatever encoding the producer declared. `byteSize` is
 * always the size of the decoded payload: the raw array length, the
 * base64-decoded length, the UTF-8 length of a text body, or the
 * on-disk size of a path-only attachment.
 */
const toAttachmentInput = (att: RawAttachment): TestAttachmentInput => {
	// An attachment is user-authored data that reaches us by reference, so
	// any of its fields may be a live getter that throws. Every read goes
	// through `readField`: a field that explodes reads as absent, and the
	// attachment degrades to the descriptor we could assemble rather than
	// aborting the whole persistence walk.
	const raw = att as unknown as Record<string, unknown>;
	const contentType = readField(raw, "contentType");
	const path = readField(raw, "path");
	const descriptor = {
		...(typeof contentType === "string" && { contentType }),
		...(typeof path === "string" && { path }),
	};
	const body = readField(raw, "body");
	if (body instanceof Uint8Array) {
		return {
			...descriptor,
			body: Buffer.from(body).toString("base64"),
			bodyEncoding: "base64",
			byteSize: body.byteLength,
		};
	}
	if (typeof body === "string") {
		// Vitest stamps `bodyEncoding ??= "base64"` on every body before a
		// reporter sees it (`.repos/vitest/.../runtime/runner/artifact.ts:185`),
		// so an undeclared body only reaches here from a hand-built object. We
		// still record what we assumed rather than leaving NULL, so `byteSize`
		// and `bodyEncoding` always agree on the row.
		const bodyEncoding = readField(raw, "bodyEncoding") === "base64" ? "base64" : "utf-8";
		return {
			...descriptor,
			body,
			bodyEncoding,
			byteSize: Buffer.byteLength(body, bodyEncoding === "base64" ? "base64" : "utf8"),
		};
	}
	return {
		...descriptor,
		byteSize: typeof path === "string" ? attachmentPathByteSize(path) : 0,
	};
};

const toAttachmentInputs = (attachments: ReadonlyArray<RawAttachment>): Array<TestAttachmentInput> =>
	attachments.map(toAttachmentInput);

/**
 * Strip the inline body off attachment inputs, leaving only the
 * descriptor (`contentType`, `path`, `byteSize`).
 *
 * The run-event stream is a live channel a subscriber may buffer, log or
 * forward; an inline body can be up to the 64 KiB cap per attachment, so
 * events carry the descriptor and leave the bytes to the database. The
 * persistence path keeps using `toAttachmentInputs`.
 */
const toAttachmentDescriptors = (attachments: ReadonlyArray<RawAttachment>): Array<TestAttachmentInput> =>
	toAttachmentInputs(attachments).map(({ body: _body, bodyEncoding: _bodyEncoding, ...descriptor }) => descriptor);

/** One `TestCase.attempts()` entry ready to persist, with the error objects it raised. */
interface AttemptRow {
	readonly input: TestAttemptInput;
	readonly errors: ReadonlyArray<unknown>;
}

/**
 * Read `TestCase.attempts()` (Vitest 5.1+) defensively: a missing method (an
 * older Vitest), a throwing getter or a malformed entry yields no row rather
 * than failing the run's persistence.
 * @internal
 */
const readAttemptRows = (testCase: unknown): ReadonlyArray<AttemptRow> => {
	let raw: ReadonlyArray<unknown> = [];
	try {
		const attempts = (testCase as { attempts?: () => ReadonlyArray<unknown> }).attempts?.();
		if (Array.isArray(attempts)) raw = attempts;
	} catch {
		return [];
	}
	const rows: Array<AttemptRow> = [];
	for (const entry of raw) {
		try {
			const a = entry as {
				state?: unknown;
				errors?: unknown;
				duration?: unknown;
				startTime?: unknown;
				retryIndex?: unknown;
				repeatIndex?: unknown;
			};
			if (a.state !== "passed" && a.state !== "failed" && a.state !== "skipped") continue;
			if (typeof a.retryIndex !== "number" || typeof a.repeatIndex !== "number") continue;
			rows.push({
				input: {
					retryIndex: a.retryIndex,
					repeatIndex: a.repeatIndex,
					state: a.state,
					...(typeof a.duration === "number" && Number.isFinite(a.duration) && { duration: a.duration }),
					...(typeof a.startTime === "number" && Number.isFinite(a.startTime) && { startTime: a.startTime }),
				},
				errors: Array.isArray(a.errors) ? a.errors : [],
			});
		} catch {
			// a malformed attempt is skipped
		}
	}
	return rows;
};

/**
 * Which attempt raised `error`: by object identity (Vitest slices each
 * attempt's errors out of the test result's list), else by message (the last matching attempt, since retries
 * usually repeat one message and the final attempt is the one reported) for
 * a result that crossed a serialization boundary.
 * @internal
 */
const attemptIndexForError = (rows: ReadonlyArray<AttemptRow>, error: unknown, message: string): number | undefined => {
	const byIdentity = rows.findIndex((r) => r.errors.includes(error));
	if (byIdentity !== -1) return byIdentity;
	const byMessage = rows.findLastIndex((r) => r.errors.some((e) => coerceErrorField(e, "message") === message));
	return byMessage === -1 ? undefined : byMessage;
};

/**
 * Read the Vitest 5.1 trace-timeline steps (`internal:browserTrace`
 * artifacts, `experimental.traceTimeline`) of a failed test's deciding attempt.
 *
 * @remarks
 * Only a failed test reports steps: a test that passed on a retry still holds
 * the failed attempt's trace artifact, but its failure is not reported. The
 * deciding attempt is the last one that recorded errors (the one
 * `finalAttemptErrors` reports); without `attempts()` the last attempt a
 * trace exists for is used. `artifact.data` is experimental and typed
 * `unknown`, so every read is guarded: anything unreadable yields no steps and
 * never fails the caller. This is a read-only carve-out of the one
 * `internal:` type; the artifact itself is never persisted to `test_artifacts`.
 * @internal
 */
const traceStepsOf = (
	testCase: unknown,
	rows: ReadonlyArray<AttemptRow>,
	root?: string,
): { readonly steps: ReadonlyArray<TraceStep>; readonly attemptIndex: number | undefined } => {
	try {
		const tc = testCase as {
			result?: () => { state?: unknown } | undefined;
			artifacts?: () => ReadonlyArray<unknown>;
		};
		if (tc.result?.()?.state !== "failed") return { steps: [], attemptIndex: undefined };
		const artifacts = tc.artifacts?.();
		if (!Array.isArray(artifacts)) return { steps: [], attemptIndex: undefined };
		const decided = rows.findLastIndex((r) => r.errors.length > 0);
		const row = decided === -1 ? undefined : rows[decided];
		const steps = normalizeTraceSteps(
			artifacts,
			row === undefined ? undefined : { retryIndex: row.input.retryIndex, repeatIndex: row.input.repeatIndex },
			root,
		);
		return { steps, attemptIndex: row === undefined ? undefined : decided };
	} catch {
		return { steps: [], attemptIndex: undefined };
	}
};

/**
 * Map Vitest annotations onto `DataStore.writeAnnotations` inputs.
 * @internal
 */
export const toAnnotationInputs = (
	testCaseId: number,
	annotations: ReadonlyArray<{
		message: string;
		type?: string;
		location?: { file: string; line: number; column: number };
		attachment?: RawAttachment;
	}>,
): Array<TestAnnotationInput> =>
	annotations.map((anno) => ({
		testCaseId,
		type: anno.type ?? "notice",
		message: anno.message,
		...(anno.location !== undefined && {
			locationFile: anno.location.file,
			locationLine: anno.location.line,
			locationColumn: anno.location.column,
		}),
		attachments: toAttachmentInputs(anno.attachment !== undefined ? [anno.attachment] : []),
	}));

/**
 * JSON-encode an artifact's custom fields, minus the ones modelled as
 * their own columns. Returns `undefined` when there is nothing to store
 * or when the object resists encoding -- a throwing getter surfaced by
 * `Object.entries`, or a circular structure `JSON.stringify` rejects.
 * Losing the `data` blob is acceptable; aborting the whole run's
 * persistence over one malformed user artifact is not.
 */
const collectArtifactData = (raw: Record<string, unknown>, skipMessage: boolean): string | undefined => {
	try {
		const custom: Record<string, unknown> = {};
		for (const [key, value] of Object.entries(raw)) {
			if (key === "type" || key === "location" || key === "attachments") continue;
			if (key === "message" && skipMessage) continue;
			custom[key] = value;
		}
		if (Object.keys(custom).length === 0) return undefined;
		return JSON.stringify(custom);
	} catch {
		return undefined;
	}
};

/**
 * Map Vitest test artifacts onto `DataStore.writeArtifacts` inputs.
 *
 * `internal:` is a Vitest-reserved type prefix; `internal:annotation`
 * never reaches `artifacts()` anyway, but the guard keeps any future
 * internal type out of `test_artifacts`.
 * @internal
 */
export const toArtifactInputs = (
	testCaseId: number,
	artifacts: ReadonlyArray<Record<string, unknown> & { type?: string }>,
): Array<TestArtifactInput> => {
	const out: Array<TestArtifactInput> = [];
	for (const raw of artifacts) {
		const rawType = readField(raw, "type");
		const type = typeof rawType === "string" ? rawType : "";
		if (type === "" || type.startsWith("internal:")) continue;
		const location = readField(raw, "location") as { file: string; line: number; column: number } | undefined;
		const rawAttachments = readField(raw, "attachments");
		const attachments = Array.isArray(rawAttachments) ? (rawAttachments as Array<RawAttachment>) : [];
		// `message` is consumed as its own column only when it is a string;
		// anything else stays in the custom data rather than vanishing.
		const message = readField(raw, "message");
		const messageIsString = typeof message === "string";
		const data = collectArtifactData(raw, messageIsString);
		out.push({
			testCaseId,
			type,
			...(messageIsString && { message: message as string }),
			...(data !== undefined && { data }),
			...(location !== undefined && {
				locationFile: location.file,
				locationLine: location.line,
				locationColumn: location.column,
			}),
			attachments: toAttachmentInputs(attachments),
		});
	}
	return out;
};
/**
 * Vitest Reporter that produces structured output for LLM coding agents.
 *
 * @remarks
 * `AgentReporter` implements three Vitest Reporter lifecycle hooks:
 *
 * - {@link AgentReporter.onInit | onInit} -- stores the Vitest instance
 *   for project enumeration (used in Phase 2 overview generation)
 * - {@link AgentReporter.onCoverage | onCoverage} -- stashes the istanbul
 *   CoverageMap for merging into reports
 * - {@link AgentReporter.onTestRunEnd | onTestRunEnd} -- groups test
 *   modules by project, builds reports, writes data to SQLite,
 *   updates the manifest, and emits console/GFM output
 *
 * The reporter handles both single-package repos and monorepos by grouping
 * results via Vitest's native `TestProject` API. In single-project mode,
 * results are written with project name "default".
 *
 * Not to be confused with Vitest 5's own `AgentReporter` export from
 * `vitest/node` (an alias of `MinimalReporter`) — this is
 * `@vitest-agent/plugin`'s `AgentReporter`, an unrelated class.
 *
 * @privateRemarks
 * The `onCoverage` hook fires **before** `onTestRunEnd` in Vitest's lifecycle.
 * Coverage data must be stashed as instance state and merged during
 * `onTestRunEnd`. This ordering is a Vitest design constraint, not a bug.
 *
 * @example
 * ```typescript
 * import { AgentReporter } from "@vitest-agent/plugin";
 * import { defineConfig } from "vitest/config";
 *
 * export default defineConfig({
 *   test: {
 *     reporters: [
 *       new AgentReporter({
 *         cacheDir: ".vitest-agent",
 *         consoleOutput: "failures",
 *         coverageThresholds: { global: { lines: 80 } },
 *       }),
 *     ],
 *   },
 * });
 * ```
 *
 * @see `AgentPlugin` for the convenience plugin wrapper
 * @see {@link https://vitest.dev/api/advanced/reporters.html | Vitest Reporter API}
 * @public
 */

export class AgentReporter {
	private options: ResolvedOptions;
	private dbPath: string | null = null;
	/**
	 * Set to `true` once `onTestRunEnd` has done this run's work.
	 *
	 * Vitest can fire `onTestRunEnd` more than once per run in some
	 * multi-project configurations (e.g., once per project group, with the
	 * same `testModules` array each time). The first call does the work and
	 * the flag prevents subsequent invocations from re-rendering and
	 * re-writing to the DB. The flag is PER RUN, not per instance: Vitest
	 * keeps one reporter instance alive across watch-mode reruns, so
	 * `onTestRunStart` re-arms it — otherwise every rerun after the first
	 * would silently skip persistence, rendering and `RunFinished`
	 * (issue #576).
	 */
	private rendered = false;

	/**
	 * `performance.now()` at this run's `onTestRunStart`, for the run's
	 * execution time (issue #544). `undefined` when `onTestRunStart` never
	 * fired (tests invoking `onTestRunEnd` directly).
	 */
	private runStartedAt: number | undefined = undefined;

	/**
	 * `Date.now()` at this run's `onTestRunStart`: the cutoff for counting the
	 * module cache entries the run wrote (issue #741).
	 */
	private runStartedAtEpoch: number | undefined = undefined;

	/** The sync filesystem the module cache directory is read through. */
	private readonly moduleCacheOps: WalkerSyncOps | undefined;

	/**
	 * Stored Vitest instance from {@link AgentReporter.onInit | onInit}.
	 *
	 * @remarks
	 * Available for Phase 2 overview generation. Exposed as a public
	 * property (prefixed with `_`) for testing and extension purposes.
	 *
	 * @internal
	 */
	_vitest: unknown = null;
	/**
	 * Lazily-created writer for `report`-targeted output. Null when
	 * `reportScope` is unset (report files disabled) or before `onInit`.
	 */
	private reportWriter: ReportWriter | null = null;
	private coverage: unknown = null;
	private logLevel: LogLevel.LogLevel | undefined;
	private logFile: string | undefined;
	private onRunEvent: ((event: RunEvent) => void) | undefined;
	/**
	 * Run-event channel. The plugin publishes one `RunEvent` per
	 * Vitest streaming callback onto this `PubSub`; the reporter factory
	 * receives it on the `ReporterKit` and a live-painting reporter
	 * (the default reporter in `stream` mode) subscribes to drive its mount.
	 * The plugin no longer owns any render mount itself.
	 *
	 * @internal
	 */
	private runEvents: PubSub.PubSub<RunEvent>;
	/**
	 * Reporters resolved from the factory at run start (`onInit`). Reused
	 * by `onTestRunEnd` for the `render` call. Undefined when `onInit` did
	 * not run (tests invoking `onTestRunEnd` directly) — `onTestRunEnd`
	 * then resolves the factory itself.
	 *
	 * @internal
	 */
	private reporters: ReadonlyArray<VitestAgentReporter> | undefined;
	/**
	 * The one close of the run-event channel and the reporters, started at
	 * Vitest's close (see `closeReporters`). Undefined until then.
	 *
	 * @internal
	 */
	private closing: Promise<void> | undefined;
	/**
	 * The stray-output capture the plugin installed on this Vitest
	 * instance's Logger (`configureVitest`, only when the plugin owns the
	 * console), found at `onInit`. Undefined otherwise.
	 *
	 * @internal
	 */
	private strayCapture: StrayOutputCapture | undefined;
	/**
	 * Whether the user supplied a custom `reporter` factory. A custom
	 * reporter may subscribe to the run-event channel in any console mode,
	 * so the streaming hooks publish events whenever this is true.
	 *
	 * @internal
	 */
	private readonly hasCustomReporter: boolean;
	private currentRunId: string | null = null;
	private moduleStartedAt: Map<string, string> = new Map();
	/**
	 * Wall-clock start stamp (`Date.now()`) for an in-flight Vitest
	 * setup/teardown hook, keyed `modulePath::hookType::scopeName`.
	 * `onHookStart` writes it, `onHookEnd` reads and clears it to derive
	 * `HookFinished.durationMs` — `ReportedHookContext` carries no
	 * duration of its own.
	 *
	 * @internal
	 */
	private hookStartedAt: Map<string, number> = new Map();
	/**
	 * The watch rerun Vitest announced through `onWatcherRerun` and has not
	 * started yet. `onTestRunStart` moves it to `watchRerun`, so a rerun's
	 * trigger belongs to exactly the run it started (issue #802).
	 *
	 * @internal
	 */
	private pendingWatchRerun:
		| { readonly trigger: string | undefined; readonly rerunsEveryFile: boolean | undefined }
		| undefined;
	/**
	 * The watch rerun the current run is, or `undefined` when the run is not
	 * one. Its trigger is one of `resolveRunScope`'s signals: Vitest reports a
	 * rerun of a few files with the path that changed, or with a label such
	 * as `rerun failed`.
	 *
	 * @internal
	 */
	private watchRerun:
		| { readonly trigger: string | undefined; readonly rerunsEveryFile: boolean | undefined }
		| undefined;
	/**
	 * Original values of coverage-threshold keys deleted from
	 * `vitest.coverageProvider.options.thresholds` while neutralizing a
	 * partial run (issue #160). In `run` mode Vitest re-initializes the
	 * provider on every `vitest.start`, so the snapshot is moot — but in
	 * watch mode the provider is created once and scoped reruns go through
	 * `rerunFiles` without re-initializing it, so a deleted key would stay
	 * gone for the rest of the watch session. `onTestRunStart` restores
	 * these keys (only if still absent — a legitimately re-initialized
	 * provider is left alone) and clears the map. Empty when the last run
	 * was not partial.
	 *
	 * @internal
	 */
	private neutralizedThresholdSnapshot: Map<string, unknown> = new Map();
	/**
	 * Number of `onTestRunStart` calls on this reporter. Vitest narrows only
	 * the first run to `--last-failed` / `--since-last-run`, so those
	 * `cliOptions` signals apply only while this is at most 1 (also the case
	 * when `onTestRunStart` never fired, e.g. tests calling `onTestRunEnd`).
	 *
	 * @internal
	 */
	private runStartCount = 0;
	/**
	 * Snapshot of `vitest.configOverride.testNamePattern` taken once, at
	 * `onInit`. Vitest's own startup copy of the RESOLVED `testNamePattern`
	 * (merging `vitest.config.ts`'s `test.testNamePattern` with any `-t`
	 * flag) into `configOverride` runs before any reporter's `onInit`
	 * (Vitest 5.0 `Vitest._setServer`), so this snapshot always observes it.
	 * Compared against the same field read again at `onTestRunEnd` — a
	 * difference means a watch-mode `t` keypress (`Vitest.changeNamePattern`)
	 * ran in between; no difference means the pattern, if any, was already
	 * baked into the resolved config (issue #401 regression: a project-level
	 * `testNamePattern` must not make every run partial). See
	 * `hasTestNameFilter` in `utils/run-scope.ts` for the decision rule.
	 *
	 * @internal
	 */
	private initialTestNamePattern: RegExp | undefined;

	constructor(options: AgentReporterConstructorOptions = {}) {
		// logLevel and logFile read from VITEST_REPORTER_LOG_LEVEL /
		// VITEST_REPORTER_LOG_FILE env vars — no user option threading.
		this.logLevel = resolveLogLevel(process.env);
		this.logFile = resolveLogFile(process.env);
		this.onRunEvent = options.onRunEvent;
		this.hasCustomReporter = options.reporter !== undefined;
		this.moduleCacheOps = options.moduleCacheOps;

		// The run-event channel. Created unconditionally — it is cheap, and
		// whether anything subscribes is decided downstream: the default
		// reporter subscribes only in `stream` mode, a custom reporter may
		// subscribe in any mode, and the user `onRunEvent` tap is fed
		// alongside the channel. The plugin only publishes; the reporter
		// owns every render mount (including the live Ink mount).
		this.runEvents = Effect.runSync(PubSub.unbounded<RunEvent>());

		// coverageThresholds may be a raw Vitest format (Record<string, unknown>)
		// when AgentReporter is used directly without AgentPlugin. Resolve it.
		const rawThresholds = options.coverageThresholds as Record<string, unknown> | ResolvedThresholds | undefined;
		const resolvedThresholds: ResolvedThresholds =
			rawThresholds && "global" in rawThresholds
				? (rawThresholds as ResolvedThresholds)
				: resolveThresholds(rawThresholds);

		const rawTargets = options.coverageTargets as Record<string, unknown> | ResolvedThresholds | undefined;
		const resolvedTargets: ResolvedThresholds | undefined = rawTargets
			? "global" in rawTargets
				? (rawTargets as ResolvedThresholds)
				: resolveThresholds(rawTargets)
			: undefined;

		// Derive renderer-internal defaults from the resolved console mode.
		const consoleMode: ConsoleMode = options.consoleMode ?? "passthrough";
		const consoleOutput: "failures" | "full" | "silent" = consoleMode === "silent" ? "silent" : "failures";
		const githubActions = options.githubActions ?? false;
		const base: ResolvedOptions = {
			...(options.cacheDir !== undefined ? { cacheDir: options.cacheDir } : {}),
			...(options.retention !== undefined ? { retention: options.retention } : {}),
			consoleOutput,
			omitPassingTests: true,
			coverageThresholds: resolvedThresholds,
			autoUpdate: true,
			coverageConsoleLimit: 10,
			includeBareZero: false,
			githubActions,
			githubSummary: githubActions,
			githubSummaryFile: undefined,
			...(options.reportScope !== undefined ? { reportScope: options.reportScope } : {}),
			consoleMode,
			...(options.mcp !== undefined ? { mcp: options.mcp } : {}),
			...(options.projectFilter !== undefined ? { projectFilter: options.projectFilter } : {}),
			reporter: options.reporter ?? DefaultVitestAgentReporter,
			coverageMode: options.coverageMode ?? "full",
			persist: options.persist ?? true,
			transport: options.transport ?? { kind: "local" },
			...(options.passWithNoTests !== undefined ? { passWithNoTests: options.passWithNoTests } : {}),
			...(options.suggestedActions !== undefined && options.suggestedActions.length > 0
				? { suggestedActions: options.suggestedActions }
				: {}),
		};
		this.options = resolvedTargets ? { ...base, coverageTargets: resolvedTargets } : base;
	}

	/**
	 * The resolved reporter config built at construction time. Exposed for
	 * test inspection and Phase 5 short-circuit logic.
	 *
	 * This getter is @internal — do not reference in user-facing docs.
	 * @internal
	 */
	get resolvedConfig(): ResolvedReporterConfig {
		const opts = this.options;
		return {
			executor: "ci", // placeholder — kit is assembled per-run; this getter exposes construction-time config only
			consoleMode: opts.consoleMode,
			mcp: opts.mcp ?? false,
			consoleOutput: opts.consoleOutput,
			omitPassingTests: opts.omitPassingTests,
			coverageConsoleLimit: opts.coverageConsoleLimit,
			includeBareZero: opts.includeBareZero,
			githubActions: opts.githubActions,
			githubSummary: opts.githubSummary,
			detail: opts.detail ?? "standard",
			noColor: false,
			coverageMode: opts.coverageMode,
			persist: opts.persist,
			transport: opts.transport,
			...(opts.coverageThresholds !== undefined && { coverageThresholds: opts.coverageThresholds }),
			...(opts.coverageTargets !== undefined && { coverageTargets: opts.coverageTargets }),
			...(opts.passWithNoTests !== undefined && { passWithNoTests: opts.passWithNoTests }),
		};
	}

	/**
	 * Store the Vitest instance for project enumeration.
	 *
	 * @remarks
	 * Called once at the start of the test run. The instance is stored
	 * for Phase 2 overview generation via `vitest.projects`.
	 *
	 * @param vitest - The Vitest instance
	 */
	async onInit(vitest: unknown): Promise<void> {
		this._vitest = vitest;
		// Snapshot the resolved testNamePattern before any watch-mode filtering
		// can occur — see `initialTestNamePattern`'s doc comment.
		this.initialTestNamePattern = (
			vitest as { configOverride?: { testNamePattern?: RegExp } } | null
		)?.configOverride?.testNamePattern;
		if (this.options.reportScope !== undefined) {
			// Fail here, before any rendering, rather than mid-routing on the
			// first report-targeted output. `assertReportCapable` only reads
			// the property, so the scope directory stays lazily created.
			assertReportCapable(vitest);
			this.reportWriter = createReportWriter(vitest, this.options.reportScope);
		}
		// With persistence off (issue #625) the database path is never
		// resolved: nothing reads `data.db` back, so neither the XDG walk nor
		// the cache-dir mkdir should run.
		if (this.options.persist) {
			try {
				await this.ensureDbPath();
			} catch {
				// Best-effort: an unusable cache dir must not reject onInit (Vitest
				// awaits it). `onTestRunEnd` re-attempts resolution and, when it
				// fails again, disables persistence while still rendering the
				// summary (issues #195 / #143).
			}
		}
		await this.initReporters();
		this.routeStrayOutput(vitest);
		// The run-event channel and every reporter resolved here live for the
		// whole Vitest session (watch mode reruns many times), so they are
		// released at Vitest's own close — never at `onTestRunEnd`.
		const onClose = (vitest as { onClose?: (fn: () => Promise<void>) => void } | null)?.onClose;
		if (typeof onClose === "function") {
			onClose.call(vitest, () => this.closeReporters());
		}
	}

	/**
	 * Close the reporters resolved at `onInit`, then end the run-event
	 * channel, once, at Vitest's close. Reporters first: a live view folds
	 * every event still queued in its subscription and commits its last
	 * frame in `close`, and `PubSub.shutdown` would drop whatever a
	 * subscriber has not taken yet. The shutdown after is harmless to a
	 * closed view and ends any other subscriber. A failing close is logged,
	 * never thrown — Vitest is shutting down.
	 *
	 * @internal
	 */
	private closeReporters(): Promise<void> {
		this.closing ??= (async () => {
			// Stop routing stray lines before a reporter closes its view: a
			// held partial line goes to the terminal, and later bytes pass
			// straight through.
			this.strayCapture?.route(undefined);
			await Promise.all(
				(this.reporters ?? []).map(async (reporter) => {
					try {
						await reporter.close?.();
					} catch (err) {
						process.stderr.write(`vitest-agent: reporter close failed: ${formatFatalError(err)}\n`);
					}
				}),
			);
			try {
				Effect.runSync(PubSub.shutdown(this.runEvents));
			} catch (err) {
				process.stderr.write(`vitest-agent: run-event channel shutdown threw: ${formatFatalError(err)}\n`);
			}
		})();
		return this.closing;
	}

	/**
	 * Find the stray-output capture on `vitest.logger` and, when a reporter
	 * resolved at `onInit` prints stray lines (a live view), route whole
	 * lines to it so they print above its drawing. The first reporter that
	 * takes a line wins.
	 *
	 * @internal
	 */
	private routeStrayOutput(vitest: unknown): void {
		this.strayCapture = strayOutputCaptureOf((vitest as { logger?: unknown } | null)?.logger);
		const printers = (this.reporters ?? []).flatMap((reporter) =>
			reporter.printStrayLine !== undefined ? [reporter.printStrayLine] : [],
		);
		if (this.strayCapture === undefined || printers.length === 0) return;
		this.strayCapture.route((stream, line) => {
			for (const print of printers) {
				try {
					if (print(stream, line)) return true;
				} catch {
					// A printer bug must not lose the line: fall through to the terminal.
				}
			}
			return false;
		});
	}

	/**
	 * Resolve the reporter factory at run start.
	 *
	 * The factory is invoked here — before any streaming hook fires — so a
	 * reporter that paints live (the default reporter's Ink mount in `stream`
	 * mode) can subscribe to {@link AgentReporter.runEvents | the run-event
	 * channel} before the first `RunStarted` event. The kit built here
	 * carries neutral run health; `detail` is resolved health-aware again
	 * for the render kit at `onTestRunEnd`, and that kit is the one handed
	 * to `render`.
	 *
	 * A resolution failure degrades silently: `this.reporters` stays unset
	 * and `onTestRunEnd` resolves the factory itself from the render kit.
	 *
	 * @internal
	 */
	private async initReporters(): Promise<void> {
		const opts = this.options;
		try {
			const initProgram = Effect.gen(function* () {
				const detector = yield* EnvironmentDetector;
				const executorResolver = yield* ExecutorResolver;
				const detailResolver = yield* DetailResolver;
				const env = yield* detector.detect();
				const executor = yield* executorResolver.resolve(env);
				const detail = yield* detailResolver.resolve(
					executor,
					{ hasFailures: false, belowTargets: false, hasTargets: !!opts.coverageTargets },
					opts.detail,
				);
				const noColor = yield* resolveNoColor;
				return { env, executor, detail, noColor };
			});
			const { env, executor, detail, noColor } = await Effect.runPromise(
				initProgram.pipe(Effect.provide(OutputPipelineLive(process.env).pipe(Layer.provideMerge(NodeServices.layer)))),
			);
			const kit = buildReporterKit({
				env,
				executor,
				detail,
				noColor,
				consoleMode: opts.consoleMode ?? "passthrough",
				mcp: opts.mcp ?? false,
				githubActions: opts.githubActions,
				transport: opts.transport,
				runEvents: this.runEvents,
				...(this.dbPath !== null && { dbPath: this.dbPath }),
				...(opts.projectFilter !== undefined && { projectFilter: opts.projectFilter }),
				...(opts.coverageThresholds !== undefined && { coverageThresholds: opts.coverageThresholds }),
				...(opts.coverageTargets !== undefined && { coverageTargets: opts.coverageTargets }),
				...(opts.passWithNoTests !== undefined && { passWithNoTests: opts.passWithNoTests }),
				coverageMode: opts.coverageMode,
				persist: opts.persist,
			});
			this.reporters = normalizeReporters(opts.reporter(kit));
		} catch (err) {
			process.stderr.write(`vitest-agent: reporter init failed; retrying at run end (${formatFatalError(err)})\n`);
		}
	}

	/**
	 * Should the streaming Vitest hooks publish `RunEvent`s? The
	 * hooks short-circuit when this is false to skip constructing event
	 * objects nothing will read: the default reporter consumes the channel
	 * only in `stream` mode, a custom reporter may consume it in any mode,
	 * and the user `onRunEvent` tap is fed off the same stream.
	 *
	 * @internal
	 */
	private wantsRunEvents(): boolean {
		return this.onRunEvent !== undefined || this.options.consoleMode === "stream" || this.hasCustomReporter;
	}

	/**
	 * Publish a `RunEvent` onto the run-event channel and the
	 * user-supplied tap. A throwing publish or tap is caught and logged to
	 * stderr — a live-render bug must not break persistence.
	 *
	 * @internal
	 */
	private emit(event: RunEvent): void {
		try {
			Effect.runSync(PubSub.publish(this.runEvents, event));
		} catch (err) {
			process.stderr.write(`vitest-agent: run-event publish threw: ${formatFatalError(err)}\n`);
		}
		const tap = this.onRunEvent;
		if (tap !== undefined) {
			try {
				tap(event);
			} catch (err) {
				process.stderr.write(`vitest-agent: onRunEvent tap threw: ${formatFatalError(err)}\n`);
			}
		}
	}

	/**
	 * Walk the suite parent chain to produce the suite-path array used
	 * in `RunEvent.TestStarted` / `RunEvent.TestFinished`.
	 *
	 * @internal
	 */
	private collectSuitePath(testCase: { parent?: { type: string; name: string; parent?: unknown } }): string[] {
		const path: string[] = [];
		let cursor: { type: string; name: string; parent?: unknown } | undefined = testCase.parent;
		while (cursor !== undefined && cursor.type === "suite") {
			path.unshift(cursor.name);
			cursor = cursor.parent as typeof cursor;
		}
		return path;
	}

	/**
	 * Vitest streaming hook: a test run is about to start. Mints a
	 * synthetic `runId` for the duration of this run and emits a
	 * `RunStarted` event for live subscribers.
	 */
	onTestRunStart(_specifications: ReadonlyArray<unknown>): void {
		// A new run: re-arm the onTestRunEnd idempotence guard and drop the
		// previous run's coverage stash (issue #576). Both are per-run state
		// on an instance Vitest reuses across watch-mode reruns; within a
		// run the guard still collapses Vitest's repeated onTestRunEnd calls.
		this.rendered = false;
		this.coverage = null;
		this.runStartCount += 1;
		this.runStartedAt = performance.now();
		this.runStartedAtEpoch = Date.now();
		// The rerun this run is, if Vitest announced one (issue #802). Moved
		// unconditionally: `onTestRunEnd` reads it whether or not anything is
		// subscribed to the run-event channel.
		this.watchRerun = this.pendingWatchRerun;
		this.pendingWatchRerun = undefined;
		// Stray output is per run: what a watch-mode idle period wrote is not this run's.
		this.strayCapture?.reset();
		// Restore any coverage-threshold keys neutralized by a partial run
		// (issue #160 / #237 watch-mode follow-up). Runs unconditionally,
		// before the wantsRunEvents early return, and is a no-op when the
		// snapshot is empty (the common case — last run was not partial, or
		// this is the very first run).
		if (this.neutralizedThresholdSnapshot.size > 0) {
			try {
				const provider = (
					this._vitest as {
						coverageProvider?: { options?: { thresholds?: Record<string, unknown> } };
					} | null
				)?.coverageProvider;
				const thresholds = provider?.options?.thresholds;
				if (thresholds !== undefined && typeof thresholds === "object") {
					for (const [key, value] of this.neutralizedThresholdSnapshot) {
						// Only re-add if still absent — a legitimately
						// re-initialized provider (e.g. `run` mode) already has
						// its own fresh values and must be left alone.
						if (!(key in thresholds)) thresholds[key] = value;
					}
				}
			} catch {
				// Best-effort — threshold restoration must never crash the run.
			}
			this.neutralizedThresholdSnapshot = new Map();
		}
		if (!this.wantsRunEvents()) return;
		this.currentRunId = SecureRandom.uuidV4Unsafe();
		this.moduleStartedAt.clear();
		this.emit({
			_tag: "RunStarted",
			runId: this.currentRunId,
			startedAt: new Date().toISOString(),
			configHash: "live",
		});
	}

	/**
	 * Read the owning Vitest project name off a `TestModule`. Vitest 5
	 * attaches `project` to every module (`reported-tasks.ts`); an empty name (the unnamed
	 * default project) collapses to `undefined` so the renderer treats it
	 * as a single anonymous project.
	 *
	 * @internal
	 */
	private moduleProjectName(testModule: { project?: { name?: string } }): string | undefined {
		const name = testModule.project?.name;
		return name !== undefined && name.length > 0 ? name : undefined;
	}

	/**
	 * Vitest streaming hook: a test module has been queued.
	 */
	onTestModuleQueued(testModule: { relativeModuleId: string; project?: { name?: string } }): void {
		if (!this.wantsRunEvents()) return;
		const projectName = this.moduleProjectName(testModule);
		this.emit({
			_tag: "ModuleQueued",
			modulePath: testModule.relativeModuleId,
			...(projectName !== undefined && { projectName }),
		});
	}

	/**
	 * Vitest streaming hook: a test module is starting execution.
	 */
	onTestModuleStart(testModule: { relativeModuleId: string; project?: { name?: string } }): void {
		if (!this.wantsRunEvents()) return;
		const startedAt = new Date().toISOString();
		this.moduleStartedAt.set(testModule.relativeModuleId, startedAt);
		const projectName = this.moduleProjectName(testModule);
		this.emit({
			_tag: "ModuleStarted",
			modulePath: testModule.relativeModuleId,
			startedAt,
			...(projectName !== undefined && { projectName }),
		});
	}

	/**
	 * Vitest streaming hook: a test module has finished collecting its
	 * tests and suites, before execution begins.
	 */
	onTestModuleCollected(testModule: {
		relativeModuleId: string;
		children: { allTests(filter?: string): Iterable<unknown>; allSuites(): Iterable<unknown> };
	}): void {
		if (!this.wantsRunEvents()) return;
		let testCount = 0;
		for (const _ of testModule.children.allTests()) testCount++;
		let suiteCount = 0;
		for (const _ of testModule.children.allSuites()) suiteCount++;
		this.emit({ _tag: "ModuleCollected", modulePath: testModule.relativeModuleId, testCount, suiteCount });
	}

	/**
	 * Vitest streaming hook: a test case is about to run.
	 *
	 * Emits a standalone `TestStarted` so the renderer gets a render
	 * frame for the transient "running" state. `onTestCaseReady` fires
	 * before `onTestCaseResult`; emitting here — rather than synthesizing
	 * `TestStarted` back-to-back with `TestFinished` inside
	 * `onTestCaseResult` — gives the running state a real lifetime in the
	 * event stream and is the prerequisite for any future per-test
	 * animation.
	 */
	onTestCaseReady(testCase: {
		name: string;
		parent?: { type: string; name: string; parent?: unknown };
		module?: { relativeModuleId: string };
	}): void {
		if (!this.wantsRunEvents()) return;
		const modulePath = testCase.module?.relativeModuleId ?? "";
		if (modulePath === "") return;
		this.emit({
			_tag: "TestStarted",
			modulePath,
			testName: testCase.name,
			suitePath: this.collectSuitePath(testCase),
		});
	}

	/**
	 * Vitest streaming hook: a test case has produced a result.
	 *
	 * Emits only `TestFinished` — the matching `TestStarted` is emitted
	 * by `onTestCaseReady`, which fires earlier in the lifecycle.
	 */
	onTestCaseResult(testCase: {
		name: string;
		parent?: { type: string; name: string; parent?: unknown };
		module?: { relativeModuleId: string };
		result():
			| {
					state: string;
					errors?: ReadonlyArray<{
						message: string;
						diff?: string;
						expected?: unknown;
						actual?: unknown;
						stacks?: ReadonlyArray<unknown>;
					}>;
			  }
			| undefined;
		attempts?(): ReadonlyArray<{
			errors?: ReadonlyArray<{
				message: string;
				diff?: string;
				expected?: unknown;
				actual?: unknown;
				stacks?: ReadonlyArray<unknown>;
			}>;
		}>;
		diagnostic(): { duration: number } | undefined;
	}): void {
		if (!this.wantsRunEvents()) return;
		const modulePath = testCase.module?.relativeModuleId ?? "";
		if (modulePath === "") return;
		const suitePath = this.collectSuitePath(testCase);
		const result = testCase.result();
		const diag = testCase.diagnostic();
		const status =
			result?.state === "passed" || result?.state === "failed" || result?.state === "skipped"
				? result.state
				: "pending";
		const firstError = finalAttemptErrors(testCase)?.[0];
		const expectedStr = stringifyFailureValue(firstError?.expected);
		const receivedStr = stringifyFailureValue(firstError?.actual);
		const { steps: traceSteps } =
			firstError !== undefined
				? traceStepsOf(testCase, readAttemptRows(testCase), this.vitestRoot())
				: { steps: [] as ReadonlyArray<TraceStep> };
		const error =
			firstError !== undefined
				? {
						message: firstError.message,
						...(firstError.diff !== undefined && { diff: firstError.diff }),
						...(expectedStr !== undefined && { expected: expectedStr }),
						...(receivedStr !== undefined && { received: receivedStr }),
						...(traceSteps.length > 0 && { traceSteps }),
					}
				: undefined;
		const timedOut = result?.state === "failed" && firstError !== undefined && isTimeoutError(firstError);
		this.emit({
			_tag: "TestFinished",
			modulePath,
			testName: testCase.name,
			suitePath,
			status,
			durationMs: diag?.duration ?? 0,
			...(error !== undefined && { error }),
			...(timedOut && { timedOut: true }),
		});
	}

	/**
	 * Vitest streaming hook: a test module has finished. Emits a
	 * `ModuleFinished` carrying the tallied counts plus a duration
	 * derived from the module's diagnostic.
	 */
	onTestModuleEnd(testModule: {
		relativeModuleId: string;
		project?: { name?: string };
		children: {
			allTests(filter?: string): Iterable<{
				result(): { state: string; errors?: ReadonlyArray<{ message: string; name?: string }> } | undefined;
				attempts?(): ReadonlyArray<{ errors?: ReadonlyArray<{ message: string; name?: string }> }>;
				tags?: ReadonlyArray<string>;
			}>;
		};
		diagnostic(): { duration: number } | undefined;
	}): void {
		if (!this.wantsRunEvents()) return;
		let pass = 0;
		let fail = 0;
		let skip = 0;
		let timeout = 0;
		for (const test of testModule.children.allTests()) {
			const result = test.result();
			const state = result?.state;
			if (state === "passed") pass++;
			else if (state === "failed") {
				const firstError = finalAttemptErrors(test)?.[0];
				if (firstError !== undefined && isTimeoutError(firstError)) timeout++;
				else fail++;
			} else skip++;
		}
		const tagCounts: Record<string, number> = {};
		for (const test of testModule.children.allTests()) {
			for (const tag of test.tags ?? []) {
				tagCounts[tag] = (tagCounts[tag] ?? 0) + 1;
			}
		}
		const projectName = this.moduleProjectName(testModule);
		this.emit({
			_tag: "ModuleFinished",
			modulePath: testModule.relativeModuleId,
			passCount: pass,
			failCount: fail,
			skipCount: skip,
			timeoutCount: timeout,
			durationMs: testModule.diagnostic()?.duration ?? 0,
			...(projectName !== undefined && { projectName }),
			...(Object.keys(tagCounts).length > 0 && { tagCounts }),
		});
	}

	/**
	 * Walk a suite/test entity's parent chain to its owning module path.
	 *
	 * @internal
	 */
	private entityModulePath(entity: { relativeModuleId?: string; module?: { relativeModuleId?: string } }): string {
		return entity.relativeModuleId ?? entity.module?.relativeModuleId ?? "";
	}

	/**
	 * Vitest streaming hook: a test suite is about to run.
	 */
	onTestSuiteReady(testSuite: {
		name: string;
		module?: { relativeModuleId?: string };
		parent?: { type: string; name: string; parent?: unknown };
	}): void {
		if (!this.wantsRunEvents()) return;
		const modulePath = this.entityModulePath(testSuite);
		if (modulePath === "") return;
		this.emit({
			_tag: "SuiteStarted",
			modulePath,
			suitePath: this.collectSuitePath(testSuite),
			suiteName: testSuite.name,
		});
	}

	/**
	 * Vitest streaming hook: a test suite has finished running.
	 */
	onTestSuiteResult(testSuite: {
		name: string;
		module?: { relativeModuleId?: string };
		parent?: { type: string; name: string; parent?: unknown };
		children: { allTests(filter?: string): Iterable<{ result(): { state: string } | undefined }> };
	}): void {
		if (!this.wantsRunEvents()) return;
		const modulePath = this.entityModulePath(testSuite);
		if (modulePath === "") return;
		let pass = 0;
		let fail = 0;
		let skip = 0;
		for (const test of testSuite.children.allTests()) {
			const state = test.result()?.state;
			if (state === "passed") pass++;
			else if (state === "failed") fail++;
			else skip++;
		}
		this.emit({
			_tag: "SuiteFinished",
			modulePath,
			suitePath: this.collectSuitePath(testSuite),
			suiteName: testSuite.name,
			passCount: pass,
			failCount: fail,
			skipCount: skip,
		});
	}

	/**
	 * Derive `modulePath` / `scopeName` / a stable key for a Vitest
	 * setup/teardown hook from its `ReportedHookContext` entity.
	 *
	 * @internal
	 */
	private hookScope(hook: {
		name: string;
		entity?: { name?: string; relativeModuleId?: string; module?: { relativeModuleId?: string } };
	}): { modulePath: string; scopeName: string } {
		const entity = hook.entity ?? {};
		const modulePath = entity.relativeModuleId ?? entity.module?.relativeModuleId ?? "";
		const scopeName = entity.name ?? entity.relativeModuleId ?? "";
		return { modulePath, scopeName };
	}

	/**
	 * Vitest streaming hook: a `beforeAll` / `afterAll` / `beforeEach` /
	 * `afterEach` hook is starting.
	 */
	onHookStart(hook: {
		name: string;
		entity?: { name?: string; relativeModuleId?: string; module?: { relativeModuleId?: string } };
	}): void {
		if (!this.wantsRunEvents()) return;
		if (
			hook.name !== "beforeAll" &&
			hook.name !== "afterAll" &&
			hook.name !== "beforeEach" &&
			hook.name !== "afterEach"
		)
			return;
		const { modulePath, scopeName } = this.hookScope(hook);
		this.hookStartedAt.set(`${modulePath}::${hook.name}::${scopeName}`, Date.now());
		this.emit({ _tag: "HookStarted", modulePath, hookType: hook.name, scopeName });
	}

	/**
	 * Vitest streaming hook: a setup/teardown hook has finished. Duration
	 * is derived from the stamp `onHookStart` recorded — `ReportedHookContext`
	 * carries none of its own. Status is a best-effort read of the
	 * entity's collected errors.
	 */
	onHookEnd(hook: {
		name: string;
		entity?: {
			name?: string;
			relativeModuleId?: string;
			module?: { relativeModuleId?: string };
			errors?: () => ReadonlyArray<{ message: string; stack?: string; diff?: string }>;
		};
	}): void {
		if (!this.wantsRunEvents()) return;
		if (
			hook.name !== "beforeAll" &&
			hook.name !== "afterAll" &&
			hook.name !== "beforeEach" &&
			hook.name !== "afterEach"
		)
			return;
		const { modulePath, scopeName } = this.hookScope(hook);
		const key = `${modulePath}::${hook.name}::${scopeName}`;
		const startedAt = this.hookStartedAt.get(key);
		this.hookStartedAt.delete(key);
		const durationMs = startedAt !== undefined ? Date.now() - startedAt : 0;
		const entityErrors = typeof hook.entity?.errors === "function" ? hook.entity.errors() : [];
		const firstError = entityErrors[0];
		this.emit({
			_tag: "HookFinished",
			modulePath,
			hookType: hook.name,
			scopeName,
			durationMs,
			status: entityErrors.length > 0 ? "failed" : "passed",
			...(firstError !== undefined && {
				error: {
					message: firstError.message,
					...(firstError.stack !== undefined && { stack: firstError.stack }),
					...(firstError.diff !== undefined && { diff: firstError.diff }),
				},
			}),
		});
	}

	/**
	 * Vitest streaming hook: a captured `console.log` / `console.error`
	 * from user test code. The Vitest log carries a `taskId` rather than
	 * a module/test path; resolving it back to one would need the task
	 * registry, so `modulePath` / `testName` are left unset.
	 */
	onUserConsoleLog(log: { content: string; type: "stdout" | "stderr"; time: number }): void {
		if (!this.wantsRunEvents()) return;
		this.emit({ _tag: "ConsoleLog", level: log.type, content: log.content, time: log.time });
	}

	/**
	 * Vitest streaming hook: the run exceeded its configured process
	 * timeout. Terminal — moves the renderer to a final frame.
	 */
	onProcessTimeout(): void {
		if (!this.wantsRunEvents()) return;
		this.emit({ _tag: "RunTimedOut", message: "Test run exceeded the configured process timeout." });
	}

	/**
	 * Vitest streaming hook: a test case recorded an annotation.
	 */
	onTestCaseAnnotate(
		testCase: {
			name: string;
			parent?: { type: string; name: string; parent?: unknown };
			module?: { relativeModuleId: string };
		},
		annotation: {
			message: string;
			type?: string;
			location?: { file: string; line: number; column: number };
			attachment?: {
				contentType?: string;
				path?: string;
				body?: string | Uint8Array;
				bodyEncoding?: "base64" | "utf-8";
			};
		},
	): void {
		if (!this.wantsRunEvents()) return;
		const modulePath = testCase.module?.relativeModuleId ?? "";
		if (modulePath === "") return;
		this.emit({
			_tag: "TestAnnotated",
			modulePath,
			testName: testCase.name,
			suitePath: this.collectSuitePath(testCase),
			annotation: annotation.message,
			annotationType: annotation.type ?? "notice",
			...(annotation.location !== undefined && { location: annotation.location }),
			attachments: toAttachmentDescriptors(annotation.attachment !== undefined ? [annotation.attachment] : []),
		});
	}

	/**
	 * Vitest streaming hook: a test case recorded an artifact.
	 */
	onTestCaseArtifactRecord(
		testCase: {
			name: string;
			parent?: { type: string; name: string; parent?: unknown };
			module?: { relativeModuleId: string };
		},
		artifact: {
			type?: string;
			location?: { file: string; line: number; column: number };
			attachments?: ReadonlyArray<{
				contentType?: string;
				path?: string;
				body?: string | Uint8Array;
				bodyEncoding?: "base64" | "utf-8";
			}>;
		},
	): void {
		if (!this.wantsRunEvents()) return;
		const modulePath = testCase.module?.relativeModuleId ?? "";
		if (modulePath === "") return;
		// `internal:` is Vitest's reserved prefix; those artifacts are its
		// own bookkeeping and never surface on the run-event stream.
		const type = artifact.type ?? "";
		if (type === "" || type.startsWith("internal:")) return;
		this.emit({
			_tag: "TestArtifactRecorded",
			modulePath,
			testName: testCase.name,
			suitePath: this.collectSuitePath(testCase),
			artifact: type,
			...(artifact.location !== undefined && { location: artifact.location }),
			attachments: toAttachmentDescriptors(artifact.attachments ?? []),
		});
	}

	/**
	 * Vitest streaming hook: watch mode has finished its initial run and
	 * is waiting for file changes.
	 */
	onWatcherStart(): void {
		if (!this.wantsRunEvents()) return;
		this.emit({ _tag: "WatcherReady" });
	}

	/**
	 * Vitest streaming hook: watch mode is re-running because tracked
	 * files changed.
	 */
	onWatcherRerun(files: ReadonlyArray<string>, trigger?: string): void {
		// Whether the rerun names every file Vitest knows. Vitest's UI and API
		// rerun a hand-picked list with no trigger, the same shape as the `r`
		// key's rerun of everything, so the trigger alone cannot tell them
		// apart. This compares the two stated file lists, read before the run
		// starts; an unreadable state leaves the answer unknown.
		let rerunsEveryFile: boolean | undefined;
		try {
			const known = (
				this._vitest as { state?: { getFilepaths?: () => ReadonlyArray<string> } } | null
			)?.state?.getFilepaths?.();
			if (known !== undefined) {
				const rerun = new Set(files);
				rerunsEveryFile = known.every((file) => rerun.has(file));
			}
		} catch {
			// Best-effort: the trigger still decides.
		}
		this.pendingWatchRerun = { trigger, rerunsEveryFile };
		if (!this.wantsRunEvents()) return;
		this.emit({
			_tag: "WatcherRerun",
			triggerFiles: [...files],
			...(trigger !== undefined && { reason: trigger }),
		});
	}

	/** The Vitest project root, when the stashed Vitest instance exposes one. */
	private vitestRoot(): string | undefined {
		const root = (this._vitest as { config?: { root?: unknown } } | null | undefined)?.config?.root;
		return typeof root === "string" ? root : undefined;
	}

	private async ensureDbPath(): Promise<string> {
		if (this.dbPath) return this.dbPath;
		// Programmatic cacheDir override: skip the heavy XDG/workspace layer
		// stack entirely. WorkspacesLive eagerly scans lockfiles and walks the
		// package graph at layer construction, which is wasted work when the
		// caller already supplied a literal path.
		if (this.options.cacheDir) {
			mkdirSync(this.options.cacheDir, { recursive: true });
			this.dbPath = `${this.options.cacheDir}/data.db`;
			return this.dbPath;
		}
		// Memoized across reporter instances for the same projectDir so
		// multi-project Vitest configs don't run WorkspacesLive's lockfile
		// scan once per reporter (5+ scans in typical monorepos).
		const projectDir = process.cwd();
		this.dbPath = await resolveDataPathCached(projectDir);
		return this.dbPath;
	}

	/**
	 * Stash coverage data for merging into reports.
	 *
	 * @privateRemarks
	 * This hook fires **before** `onTestRunEnd` in Vitest's lifecycle.
	 * The coverage value is an istanbul CoverageMap that will be duck-typed
	 * and processed during `onTestRunEnd`.
	 *
	 * @param coverage - Istanbul CoverageMap (duck-typed at processing time)
	 *
	 * @see `processCoverage` for the duck-typing logic
	 */
	onCoverage(coverage: unknown): void {
		this.coverage = coverage;
	}

	/**
	 * Process test results, write reports, and emit formatted output.
	 *
	 * @remarks
	 * This is the main lifecycle hook where all output is generated.
	 * Processing steps:
	 *
	 * 1. Group test modules by `testModule.project.name`
	 * 2. Process stashed coverage data (if available)
	 * 3. Build per-project `AgentReport` objects
	 * 4. Classify tests via HistoryTracker and attach classifications
	 * 5. Write settings, run, modules, test cases, and errors to SQLite
	 * 6. Write per-test history entries
	 * 7. Write baselines and trends
	 * 8. Emit console markdown (unless `"silent"`)
	 * 9. Write GFM summary to `GITHUB_STEP_SUMMARY` (if GitHub Actions)
	 *
	 * File write failures are logged to stderr but do not crash the test run.
	 *
	 * @param testModules - All test modules from the completed run
	 * @param unhandledErrors - Any unhandled errors during the run
	 * @param reason - Overall outcome: `"passed"`, `"failed"`, or `"interrupted"`
	 */
	async onTestRunEnd(
		testModules: ReadonlyArray<unknown>,
		unhandledErrors: ReadonlyArray<unknown>,
		reason: "passed" | "failed" | "interrupted",
	): Promise<void> {
		// Idempotence: in some multi-project configs Vitest fires
		// onTestRunEnd more than once per `vitest run` against the same
		// reporter instance. The first invocation writes the DB and renders
		// the output; subsequent ones must no-op or we'll double-write
		// trend rows and duplicate the stdout block.
		if (this.rendered) return;
		this.rendered = true;
		// Wall time from onTestRunStart to here: Vitest's own run, before any
		// post-run work (issue #544). Absent when onTestRunStart never fired.
		const executionTimeMs = this.runStartedAt !== undefined ? performance.now() - this.runStartedAt : undefined;

		// Normalized ahead of the live RunFinished emit below (the persisting
		// and DB-free paths also read this shape further down) so both carry
		// the same unhandledErrors payload — see issue #240.
		const errors = unhandledErrors as ReadonlyArray<{ message: string; stack?: string }>;
		// A child's unterminated last write belongs to this run: print it now,
		// while the live frame is still up, not at Vitest's close.
		this.strayCapture?.flush();
		// What the run's workers wrote past Vitest's console capture; rides
		// RunFinished and every rendered report (never persisted).
		const strayOutput = this.strayCapture?.snapshot();
		// Module cache effectiveness per project (issue #741): attached to each
		// project's report below and carried on RunFinished for the live view.
		const moduleCacheStats: ReadonlyMap<string, ModuleCacheStat> =
			typeof this._vitest === "object" && this._vitest !== null
				? collectModuleCacheStats(this._vitest, this.runStartedAtEpoch, this.moduleCacheOps)
				: new Map();

		// Emit RunFinished before the heavy persistence pipeline so a live
		// subscriber's terminal frame stays correlated with the events it
		// has already seen. The streaming counts are aggregated from the
		// per-module passes that landed during the run; we cannot wait for
		// the post-aggregation summary to fire RunFinished without
		// breaking the live UX. The live view commits its final frame when
		// it folds this event (the kit's `CliUi.live`, see the reporter's
		// liveView.ts).
		if (this.wantsRunEvents() && this.currentRunId !== null) {
			let pass = 0;
			let fail = 0;
			let skip = 0;
			let timeout = 0;
			let totalDuration = 0;
			for (const mod of testModules as ReadonlyArray<{
				children: {
					allTests(filter?: string): Iterable<{
						result(): { state: string; errors?: ReadonlyArray<{ message: string; name?: string }> } | undefined;
						attempts?(): ReadonlyArray<{ errors?: ReadonlyArray<{ message: string; name?: string }> }>;
					}>;
				};
				diagnostic(): { duration: number } | undefined;
			}>) {
				totalDuration += mod.diagnostic()?.duration ?? 0;
				for (const test of mod.children.allTests()) {
					const result = test.result();
					const state = result?.state;
					if (state === "passed") pass++;
					else if (state === "failed") {
						const firstError = finalAttemptErrors(test)?.[0];
						if (firstError !== undefined && isTimeoutError(firstError)) timeout++;
						else fail++;
					} else skip++;
				}
			}
			this.emit({
				_tag: "RunFinished",
				runId: this.currentRunId,
				finishedAt: new Date().toISOString(),
				passCount: pass,
				failCount: fail,
				skipCount: skip,
				timeoutCount: timeout,
				durationMs: totalDuration,
				// Parity with `synthesizeRunEvents` / `synthesizeFromAgentReport` in
				// @vitest-agent/ui, which both populate `collectedModules` on their
				// RunFinished — the live emit here was the one path missing it.
				collectedModules: testModules.length,
				...(errors.length > 0 && { unhandledErrors: errors }),
				...(strayOutput !== undefined && { strayOutput }),
				...(moduleCacheStats.size > 0 && {
					moduleCache: [...moduleCacheStats].map(([project, moduleCache]) => ({
						...(project !== "" && { project }),
						moduleCache,
					})),
				}),
			});
		}

		const modules = testModules as ReadonlyArray<VitestTestModule>;
		// stderr failure summary (issue #544): when the plugin owns stdout the
		// failure detail never reaches stderr, which is all `vitest doctor`
		// shows from a trial run. Always the last thing written to stderr. In
		// `stream` mode the live view is still mounted (it closes at Vitest's
		// close), so each line goes through a reporter's `printStrayLine` to
		// print above the frame; a raw stderr write would strand frames.
		const writeFailureSummary = (summaryReports: ReadonlyArray<AgentReport>): void => {
			const consoleMode = this.options.consoleMode ?? "passthrough";
			if (!shouldWriteFailureSummary(consoleMode)) return;
			try {
				const summary = formatFailureSummary(summaryReports, reason);
				if (summary === undefined) return;
				const printers =
					consoleMode === "stream"
						? (this.reporters ?? []).flatMap((reporter) =>
								reporter.printStrayLine !== undefined ? [reporter.printStrayLine] : [],
							)
						: [];
				if (printers.length === 0) {
					process.stderr.write(`${summary}\n`);
					return;
				}
				for (const line of summary.split("\n")) {
					const printed = printers.some((print) => {
						try {
							return print("stderr", line);
						} catch {
							return false;
						}
					});
					if (!printed) process.stderr.write(`${line}\n`);
				}
			} catch {
				// A summary bug must never break the run.
			}
		};

		// Capture options for use inside Effect.gen
		const opts = this.options;
		const stashedCoverage = this.coverage;
		const stashedVitest = this._vitest;
		const reportWriter = this.reportWriter;
		const logLevel = this.logLevel;
		const logFile = this.logFile;
		// The run-event channel and the reporters resolved at run start
		// (onInit). `preBuiltReporters` is undefined only when onInit did
		// not run — tests invoking onTestRunEnd directly — in which case
		// the factory is resolved here from the render kit instead.
		const runEvents = this.runEvents;
		const preBuiltReporters = this.reporters;

		// Issue #160: Vitest enforces `coverage.thresholds` against the
		// whole-project denominator regardless of how many test files
		// actually ran — its coverage provider's `allTestsRun` flag only
		// gates `autoUpdate`, not `checkThresholds`. Detect a scoped/partial
		// run here so coverage routes through `processScoped`, our own
		// `ThresholdViolation` events are suppressed, and Vitest's native
		// threshold check is neutralized before it runs (see below).
		const vitestForPartialCheck = stashedVitest as {
			filenamePattern?: ReadonlyArray<string>;
			globTestSpecifications?: () => Promise<ReadonlyArray<unknown>>;
			// Vitest 5 stores the raw CLI/programmatic run-scoping options
			// (`--project`, `--tags-filter`, `--changed`, `--related`,
			// `--shard`, `--last-failed`, `--since-last-run`) on `config.cliOptions` — see Vitest 5.0's
			// `resolveConfig`, which captures the options object
			// `startVitest(mode, filters, options)` receives verbatim. This is
			// also how MCP `run_tests`' programmatic filters arrive (issue
			// #401). `Vitest.changeProjectName` and `Vitest.matchesProjectFilter`
			// are the watch-mode/project-filter counterparts that also
			// read/write `config.cliOptions`. `config.cliOptions.testNamePattern`
			// (read below into a SEPARATE inline type, not `CliScopeFilters` —
			// it is not a `hasCliScopeFilter` signal) is the raw pre-resolution
			// CLI value, `undefined` for a config-file-only pattern; combined
			// with the `initial`/`current` snapshot-diff below it disambiguates
			// a CLI `-t` from a permanent `vitest.config.ts` `testNamePattern`.
			config?: { cliOptions?: CliScopeFilters & { testNamePattern?: string | RegExp } };
			// Vitest copies the RESOLVED `testNamePattern` here at startup —
			// BEFORE any reporter's `onInit` runs — merging `vitest.config.ts`'s
			// `test.testNamePattern` with any `-t` flag (Vitest 5.0
			// `Vitest._setServer`). `Vitest.changeNamePattern` (watch-mode `t`
			// keypress filtering) also writes the resolved `RegExp | undefined`
			// here, AFTER onInit. Reading it alone can't tell a config-file
			// pattern from a live filter — see `initialTestNamePattern` and
			// `hasTestNameFilter` for the snapshot-diff rule that does.
			configOverride?: { testNamePattern?: RegExp | undefined };
		} | null;
		// The run's scope (issue #802): the project filter and the tag
		// expression, plus the filters a later run cannot repeat. Every signal
		// is something Vitest was told; none is a count of what ran.
		const runScope = resolveRunScope({
			filenamePattern: vitestForPartialCheck?.filenamePattern,
			projectFilter: opts.projectFilter,
			cliFilters: vitestForPartialCheck?.config?.cliOptions,
			isFirstRun: this.runStartCount <= 1,
			testNamePattern: {
				cli: vitestForPartialCheck?.config?.cliOptions?.testNamePattern,
				initial: this.initialTestNamePattern,
				current: vitestForPartialCheck?.configOverride?.testNamePattern,
			},
			isWatchRerun: this.watchRerun !== undefined,
			watchTrigger: this.watchRerun?.trigger,
			rerunsEveryFile: this.watchRerun?.rerunsEveryFile,
		});
		publishRunScope(stashedVitest, runScope);
		const isPartial = !isWholeRun(runScope);
		// How many test files the project set holds, for the "N of M" in the
		// scoped-coverage note. A display count only, read after the scope is
		// known; a failed or absent glob leaves the note without its total.
		let totalSpecCount: number | undefined;
		if (isPartial) {
			try {
				const specs = await vitestForPartialCheck?.globTestSpecifications?.();
				if (specs !== undefined) totalSpecCount = specs.length;
			} catch {
				// Best-effort: the note renders without a total.
			}
		}
		// Convention-derived source files exercised by the executed test
		// modules — mirrors the test->source mapping already used for
		// `writeSourceMap` below. Used to scope threshold-worthy files on a
		// partial run (issue #160). Built from the ABSOLUTE `moduleId`, not
		// `relativeModuleId`: coverage providers key the map by absolute
		// path, and `relativeModuleId` is relative to the owning PROJECT's
		// root (not the root config's), so a per-package project would never
		// intersect. Absolute-to-absolute needs no root at all.
		const testedFiles = isPartial
			? Array.from(
					new Set(modules.map((m) => m.moduleId.replace(/\.test\.([^.]+)$/, ".$1").replace(/\.spec\.([^.]+)$/, ".$1"))),
				)
			: undefined;

		if (isPartial) {
			// Neutralize Vitest's native coverage-provider thresholds so its
			// own `checkThresholds` (called unconditionally from
			// `reportCoverage`, which runs AFTER every reporter's
			// `onTestRunEnd` — see `Vitest.runFiles`) cannot fail this run
			// against the whole-project denominator. This mutates the SAME
			// options object the provider reads from at report time. In `run`
			// mode each `vitest.start` re-initializes the provider, so
			// nothing would need restoring there — but in watch mode the
			// provider is created once and scoped reruns go through
			// `rerunFiles` without re-initializing it, so a deleted key would
			// otherwise stay gone for the rest of the watch session. To
			// cover that case, every deleted key's original value is
			// snapshotted into `neutralizedThresholdSnapshot` and restored by
			// the next `onTestRunStart`. There is no supported public API for
			// any of this — `resolveOptions()` only returns the object, it
			// does not accept an override — so this reaches into the
			// provider's internal `options.thresholds` directly, guarded end
			// to end: a missing provider, options, or thresholds shape is a
			// no-op, never a throw.
			this.neutralizedThresholdSnapshot = new Map();
			try {
				const provider = (
					stashedVitest as {
						coverageProvider?: { options?: { thresholds?: Record<string, unknown> } };
					} | null
				)?.coverageProvider;
				const thresholds = provider?.options?.thresholds;
				if (thresholds !== undefined && typeof thresholds === "object") {
					for (const key of Object.keys(thresholds)) {
						// Keep `perFile` / `autoUpdate` (shape-only, not a
						// threshold value) and Vitest's internal `100` key;
						// clear every metric key (`lines`, `functions`,
						// `branches`, `statements`) and every glob-pattern
						// entry, both of which `checkThresholds` reads
						// directly off this same object.
						if (key === "perFile" || key === "autoUpdate" || key === "100") continue;
						this.neutralizedThresholdSnapshot.set(key, thresholds[key]);
						delete thresholds[key];
					}
				}
			} catch {
				// Best-effort — threshold neutralization must never crash the run.
			}
		}
		// Bound emit closure so the Effect.gen program below (a plain
		// generator function with no `this`) can publish coverage events
		// once the CoverageAnalyzer result is in hand.
		const emitEvent = (event: RunEvent): void => {
			this.emit(event);
		};
		const wantsRunEvents = this.wantsRunEvents();

		// Resolve dbPath if onInit didn't run (e.g. unit tests calling
		// onTestRunEnd directly). Memoized after first resolution.
		//
		// A resolution failure (unreadable cache dir, unresolvable workspace
		// identity) disables the persist phase but must NOT skip rendering —
		// the render program is DB-free and the kit's `dbPath` is optional,
		// so the run still reports its results with the persistence warning
		// (issues #195 / #143; same contract as the migration-failure path).
		//
		// Issue #625: with persistence off the path is never resolved — the
		// kit's `dbPath` stays absent and no cache directory is created.
		let dbPath: string | undefined;
		let persistDisabled: string | undefined;
		// Set when `persistDisabled` came from the migration step, so the
		// run diagnostics can point at `vitest-agent db reset` (issue #544);
		// a path problem gets no such remedy.
		let migrationFailed = false;
		if (opts.persist) {
			try {
				dbPath = await this.ensureDbPath();
			} catch (err) {
				persistDisabled = formatFatalError(err);
			}
		}

		// The run-retention policy the persist transaction applies after this
		// run's rows are written (issue 623): the programmatic override first,
		// then the `[retention]` table of `vitest-agent.config.toml`. Resolved
		// here, outside the transaction, because loading the file is I/O.
		const retention: Option.Option<RunRetentionPolicy> =
			dbPath === undefined || persistDisabled !== undefined
				? Option.none()
				: opts.retention === false
					? Option.none()
					: opts.retention !== undefined
						? Option.some(opts.retention)
						: await resolveRetentionPolicyCached(process.cwd());

		// Filter modules to this reporter's project if projectFilter is set
		// (multi-project mode: each reporter instance handles its own project)
		const filteredModules = opts.projectFilter
			? modules.filter((m) => (m.project.name || "default") === opts.projectFilter)
			: modules;

		if (filteredModules.length === 0 && opts.projectFilter) {
			return;
		}

		// In multi-project mode (projectFilter set), only the reporter for the
		// project with the most test modules analyzes coverage and owns the
		// run diagnostics: both are global to the run, not to one project.
		const projectModuleCounts = new Map<string, number>();
		for (const m of modules) {
			const key = m.project.name || "default";
			projectModuleCounts.set(key, (projectModuleCounts.get(key) ?? 0) + 1);
		}
		const primaryProject = Array.from(projectModuleCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];
		const isFirstProject = !opts.projectFilter || opts.projectFilter === primaryProject;

		// Run diagnostics (issue #544): Vitest's performance hints (computed
		// here, where Vitest's stripped reporters would print them), post-run
		// timing, and persistence status. They ride every render's input,
		// append their suggested actions after the config-time ones, and are
		// published on the Vitest instance for the MCP `run_tests` tool.
		// Only the primary-project reporter assembles or publishes them.
		const vitestInstance = typeof stashedVitest === "object" && stashedVitest !== null ? stashedVitest : undefined;
		const performanceHints =
			isFirstProject && vitestInstance !== undefined
				? collectPerformanceHints(vitestInstance, executionTimeMs ?? 0, { isCI: runsInCi() })
				: [];
		let coverageScanMs = 0;
		const buildRunDiagnostics = (
			persistMs: number,
			persistence: PersistenceStatus | undefined,
		): (RunDiagnostics & { readonly postRun: PostRunTiming }) | undefined =>
			isFirstProject
				? {
						performanceHints,
						postRun: {
							persistMs,
							coverageScanMs,
							totalMs: persistMs + coverageScanMs,
							...(executionTimeMs !== undefined && { vitestDurationMs: executionTimeMs }),
						},
						...(persistence !== undefined && { persistence }),
					}
				: undefined;
		const suggestedActionsFor = (
			diagnostics: RunDiagnostics | undefined,
		): ReadonlyArray<SuggestedActionRecord> | undefined => {
			const actions = [
				...(opts.suggestedActions ?? []),
				...(diagnostics !== undefined ? suggestedActionsFromRunDiagnostics(diagnostics) : []),
			];
			return actions.length > 0 ? actions : undefined;
		};
		const publishDiagnostics = (
			diagnostics: (RunDiagnostics & { readonly postRun: PostRunTiming }) | undefined,
			renderMs: number | undefined,
		): void => {
			if (!isFirstProject || vitestInstance === undefined) return;
			publishRunDiagnostics(
				vitestInstance,
				diagnostics !== undefined && renderMs !== undefined
					? { ...diagnostics, postRun: { ...diagnostics.postRun, renderMs } }
					: diagnostics,
			);
		};
		let runDiagnostics: (RunDiagnostics & { readonly postRun: PostRunTiming }) | undefined;
		let renderMs: number | undefined;

		// Coverage analysis needs only the pure `CoverageAnalyzer` service — no
		// database — so the DB-free branch below and the persist program share
		// this one program. Baselines are read from the database, so they are
		// `undefined` whenever persistence is off (issue #625): coverage then
		// renders without a baseline delta, and no trend is computed.
		//
		// In multi-project mode (projectFilter set), only the reporter with the
		// most test modules processes coverage to avoid duplicate output.
		// Coverage is global -- it doesn't belong to any single project.
		const coverageRoot = (() => {
			const root = (stashedVitest as { config?: { root?: unknown } } | null)?.config?.root;
			return typeof root === "string" ? root : undefined;
		})();
		// Vitest's resolved `coverage.include` / `coverage.exclude`, when they
		// are string arrays. The analyzer drops map keys outside them so a
		// dependency Vitest's untested-files glob swept in never becomes a
		// persisted row (issue #622).
		const coverageGlobs = (() => {
			const coverage = (stashedVitest as { config?: { coverage?: unknown } } | null)?.config?.coverage;
			const asGlobs = (value: unknown): ReadonlyArray<string> | undefined =>
				Array.isArray(value) && value.every((v) => typeof v === "string") ? (value as string[]) : undefined;
			const record = typeof coverage === "object" && coverage !== null ? (coverage as Record<string, unknown>) : {};
			const include = asGlobs(record.include);
			const exclude = asGlobs(record.exclude);
			return { ...(include !== undefined ? { include } : {}), ...(exclude !== undefined ? { exclude } : {}) };
		})();
		const analyzeCoverageUntimed = (baselines: CoverageBaselines | undefined) =>
			Effect.gen(function* () {
				const analyzer = yield* CoverageAnalyzer;
				const coverageOpts = {
					thresholds: opts.coverageThresholds,
					includeBareZero: opts.includeBareZero,
					...(opts.coverageTargets ? { targets: opts.coverageTargets } : {}),
					...(baselines ? { baselines } : {}),
					// Issue #160 gap 1: thread the real spec-count total onto a
					// scoped run's CoverageReport so the note can render "N of M".
					...(totalSpecCount !== undefined ? { totalFiles: totalSpecCount } : {}),
					// Coverage-map keys are absolute; the glob patterns are
					// root-relative. The analyzer relativizes keys for globbing only.
					...(coverageRoot !== undefined ? { root: coverageRoot } : {}),
					...coverageGlobs,
				} as const;
				const coverageResult =
					stashedCoverage && isFirstProject
						? isPartial
							? yield* analyzer.processScoped(stashedCoverage, coverageOpts, testedFiles ?? [])
							: yield* analyzer.process(stashedCoverage, coverageOpts)
						: Option.none();
				const coverageReport = Option.getOrUndefined(coverageResult);
				// The verdict against targets, for the MCP `run_tests` tool (#806).
				// Coverage is run-level, so only the reporter that analyzes it speaks.
				if (isFirstProject && vitestInstance !== undefined) {
					publishCoverageVerdict(vitestInstance, coverageVerdict(coverageReport));
				}

				// Emit the coverage events. `onCoverage` only stashes the raw
				// istanbul map — the analyzed `CoverageReport` is the first
				// point at which the typed `CoverageReady` / `ThresholdViolation`
				// payloads can be populated, and it is ready here. A live
				// subscriber gets a coverage frame; without this the events are
				// defined and reduced but never published. `ThresholdViolation`
				// is never emitted for a scoped run (issue #160) — the
				// whole-project denominator is meaningless against a subset of
				// files, and Vitest's own native threshold check is neutralized
				// above for the same reason.
				if (wantsRunEvents && coverageReport !== undefined) {
					const globalThresholds = coverageReport.thresholds.global;
					const eventTargets = coverageTargetsOf(coverageReport);
					emitEvent({
						_tag: "CoverageReady",
						metrics: coverageReport.totals,
						thresholds: globalThresholds,
						gaps: coverageReport.lowCoverage.map((fc) => ({
							file: fc.file,
							missing: fc.summary,
							uncoveredLines: fc.uncoveredLines,
						})),
						...(coverageReport.scoped ? { scoped: coverageReport.scoped } : {}),
						...(coverageReport.scopedFiles !== undefined ? { scopedFiles: coverageReport.scopedFiles.length } : {}),
						...(coverageReport.totalFiles !== undefined ? { totalFiles: coverageReport.totalFiles } : {}),
						...(coverageReport.globShortfalls !== undefined ? { globShortfalls: coverageReport.globShortfalls } : {}),
						gated: hasNativeThreshold(coverageReport),
						...(eventTargets !== undefined
							? { targets: eventTargets, filesBelowTarget: coverageReport.belowTarget?.length ?? 0 }
							: {}),
					});
					if (!coverageReport.scoped) {
						for (const metric of ["lines", "branches", "functions", "statements"] as const) {
							const expected = globalThresholds[metric];
							const actual = coverageReport.totals[metric];
							if (expected !== undefined && actual < expected) {
								emitEvent({ _tag: "ThresholdViolation", metric, expected, actual });
							}
						}
					}
				}
				return coverageReport;
			});
		// Every coverage analysis adds its wall time to `coverageScanMs`.
		const analyzeCoverage = (baselines: CoverageBaselines | undefined) =>
			Effect.suspend(() => {
				const startedAt = performance.now();
				return analyzeCoverageUntimed(baselines).pipe(
					Effect.ensuring(
						Effect.sync(() => {
							coverageScanMs += performance.now() - startedAt;
						}),
					),
				);
			});

		// The DB-free branch: skip the entire persistence pipeline (DataStore,
		// HistoryTracker, migrations) and build an in-memory report for the
		// renderer only. One way in (issue #625): `persist: false` /
		// `VITEST_AGENT_PERSIST=0`. Coverage, when the run collected it, is
		// still analyzed and rendered (without baselines); only the database
		// is skipped, and `dbPath` was never resolved above. A run without
		// coverage is NOT routed here (#805): coverage is an opt-in run, so
		// the default run has none and must still record its tests.
		// Streaming taps (onTestRunStart, onTestCaseResult, etc.) and the
		// RunFinished event above have already fired — no change needed there.
		// The user-supplied reporter factory is still called so the renderer
		// produces output.
		if (!opts.persist) {
			// Group modules by project name (same logic as Full path)
			const uiProjectGroups = new Map<string, VitestTestModule[]>();
			for (const mod of filteredModules) {
				const key = mod.project.name || "default";
				const existing = uiProjectGroups.get(key);
				if (existing) {
					existing.push(mod);
				} else {
					uiProjectGroups.set(key, [mod]);
				}
			}

			// Build in-memory AgentReports via the pure buildAgentReport helper
			const isMultiProject = uiProjectGroups.size > 1 || !!opts.projectFilter;
			const uiReports: AgentReport[] = [];
			const summaryReports = uiReports;
			for (const [projectName, projectModules] of uiProjectGroups) {
				const report = buildAgentReport(
					projectModules,
					errors,
					reason,
					{ omitPassingTests: opts.omitPassingTests, ...(coverageRoot !== undefined && { root: coverageRoot }) },
					isMultiProject ? projectName : undefined,
				);
				uiReports.push({ ...withModuleCache(report, projectName, moduleCacheStats), scope: runScope });
			}

			// Resolve env/executor/detail via the three output-pipeline services
			// plus the pure CoverageAnalyzer. No DataStore, DataReader, or
			// HistoryTracker — nothing here opens SQLite.
			const uiProgram = Effect.gen(function* () {
				const detector = yield* EnvironmentDetector;
				const executorResolver = yield* ExecutorResolver;
				const detailResolver = yield* DetailResolver;

				// No baselines without a database; a run without coverage has
				// no coverage map at all and this yields `undefined`.
				const coverageReport = yield* analyzeCoverage(undefined);
				const reports: AgentReport[] = coverageReport
					? uiReports.map((r) => ({ ...r, coverage: coverageReport }))
					: uiReports;

				const env = yield* detector.detect();
				const executor = yield* executorResolver.resolve(env);
				const health = {
					hasFailures: reports.some((r) => r.failedFiles.length > 0 || r.unhandledErrors.length > 0),
					belowTargets: (coverageReport?.belowTarget?.length ?? 0) > 0,
					hasTargets: !!opts.coverageTargets,
				};
				const detail = yield* detailResolver.resolve(executor, health, opts.detail);

				const githubSummaryFile = process.env.GITHUB_STEP_SUMMARY;
				const kit = buildReporterKit({
					env,
					executor,
					detail,
					noColor: yield* resolveNoColor,
					consoleMode: opts.consoleMode ?? "passthrough",
					mcp: opts.mcp ?? false,
					githubActions: opts.githubActions,
					transport: opts.transport,
					runEvents,
					...(dbPath !== undefined && { dbPath }),
					...(opts.projectFilter !== undefined && { projectFilter: opts.projectFilter }),
					...(opts.coverageThresholds !== undefined && { coverageThresholds: opts.coverageThresholds }),
					...(opts.coverageTargets !== undefined && { coverageTargets: opts.coverageTargets }),
					...(opts.passWithNoTests !== undefined && { passWithNoTests: opts.passWithNoTests }),
					coverageMode: opts.coverageMode,
					persist: opts.persist,
				});

				// Reuse the reporters resolved at run start; resolve the factory
				// here only when onInit did not run. The render kit (this `kit`)
				// is health-aware and is the one handed to `render`.
				const reporters = preBuiltReporters ?? normalizeReporters(opts.reporter(kit));
				// No history → classifications are empty; no trends → trendSummary is undefined
				// Nothing is persisted on this branch: no persist time, and no
				// persistence status.
				runDiagnostics = buildRunDiagnostics(0, undefined);
				const suggestedActions = suggestedActionsFor(runDiagnostics);
				const renderInput = {
					reports: withStrayOutput(reports, strayOutput),
					classifications: new Map<string, TestClassification>(),
					...(suggestedActions !== undefined && { suggestedActions }),
					...(runDiagnostics !== undefined && { runDiagnostics }),
				};
				const renderStartedAt = performance.now();
				const allOutputs = reporters.flatMap((r) => r.render(renderInput, kit));
				for (const output of allOutputs) {
					routeRenderedOutput(output, {
						...(githubSummaryFile !== undefined && { githubSummaryFile }),
						...(reportWriter !== null && { writeReport: reportWriter.write }),
					});
				}
				renderMs = performance.now() - renderStartedAt;
			});

			await Effect.runPromise(
				uiProgram.pipe(
					Effect.provide(
						CoverageAnalyzerLive.pipe(
							Layer.provideMerge(OutputPipelineLive(process.env)),
							Layer.provideMerge(NodeServices.layer),
						),
					),
				),
			).catch((err) => {
				process.stderr.write(`vitest-agent: ${formatFatalError(err)}\n`);
			});
			await reportWriter?.flush();
			publishDiagnostics(runDiagnostics, renderMs);
			writeFailureSummary(summaryReports);
			return;
		}

		// resolveDataPath in onInit already created the parent directory; this
		// mkdirSync is a defensive no-op for users who skip onInit (none in
		// production, but tests sometimes invoke onTestRunEnd directly). An
		// inaccessible cache dir disables persistence, never rendering.
		if (dbPath !== undefined && persistDisabled === undefined) {
			try {
				mkdirSync(dirname(dbPath), { recursive: true });
			} catch (err) {
				persistDisabled = formatFatalError(err);
			}
		}

		// Pure fallback reports, built up front before any Effect runs. If
		// persistence is disabled or fails below, the render phase falls back
		// to these instead of the (absent) classification-enriched reports —
		// results still render, just without history-derived classification.
		// Grouping mirrors the persist program's own grouping (below) exactly.
		//
		// This runs outside any Effect — `buildAgentReport` walks duck-typed
		// Vitest module/suite getters (`state()`, `errors()`) bare, with no
		// try/catch of its own. A malformed reporter-shape module (a throwing
		// getter) must not reject `onTestRunEnd` outright with no render, no
		// persist, and no formatted stderr — that would be worse than the
		// pre-fallback floor. Guard the whole build and degrade to the
		// formatted-stderr floor on any throw.
		let fallbackReports: AgentReport[];
		try {
			const fallbackProjectGroups = new Map<string, VitestTestModule[]>();
			for (const mod of filteredModules) {
				const key = mod.project.name || "default";
				const existing = fallbackProjectGroups.get(key);
				if (existing) {
					existing.push(mod);
				} else {
					fallbackProjectGroups.set(key, [mod]);
				}
			}
			const isMultiProjectFallback = fallbackProjectGroups.size > 1 || !!opts.projectFilter;
			fallbackReports = [];
			for (const [projectName, projectModules] of fallbackProjectGroups) {
				fallbackReports.push({
					...withModuleCache(
						buildAgentReport(
							projectModules,
							errors,
							reason,
							{ omitPassingTests: opts.omitPassingTests, ...(coverageRoot !== undefined && { root: coverageRoot }) },
							isMultiProjectFallback ? projectName : undefined,
						),
						projectName,
						moduleCacheStats,
					),
					scope: runScope,
				});
			}
		} catch (err) {
			process.stderr.write(`vitest-agent: ${formatFatalError(err)}\n`);
			return;
		}

		// Serialize migrations across reporter instances in the same process.
		// Multi-project Vitest runs create one reporter per project, all sharing
		// the same dbPath. Concurrent migration attempts on a fresh database hit
		// SQLITE_BUSY (database is locked) because deferred-transaction write
		// upgrades don't invoke SQLite's busy_handler. After this resolves,
		// concurrent reads/writes from separate connections work under WAL mode.
		//
		// A migration failure no longer aborts the run: it disables the
		// persist phase (recorded as `persistDisabled`, declared with the
		// dbPath resolution above) but rendering still runs below against
		// `fallbackReports` — see the render-despite-persistence-failure
		// contract (issues #195 / #143).
		if (dbPath !== undefined && persistDisabled === undefined) {
			try {
				await ensureMigrated(dbPath, logLevel, logFile, process.env);
			} catch (err) {
				persistDisabled = formatFatalError(err);
				migrationFailed = true;
			}
		}

		const persistProgram = Effect.gen(function* () {
			const store = yield* DataStore;
			const reader = yield* DataReader;
			const tracker = yield* HistoryTracker;

			// Generate invocation ID
			const invocationId = SecureRandom.uuidV4Unsafe();

			// Capture settings from the Vitest instance stored in onInit
			const vitest = stashedVitest as { config?: Record<string, unknown>; version?: string } | null;
			const vitestConfig = (vitest?.config ?? {}) as Record<string, unknown>;
			const vitestVersion = (vitest?.version as string) ?? "unknown";
			const settings = captureSettings(vitestConfig, vitestVersion);
			const settingsHash = hashSettings(settings as unknown as Record<string, unknown>);
			const envVars = captureEnvVars(process.env as Record<string, string | undefined>);
			// The GitHub Actions run's commit and short ref (GITHUB_SHA /
			// GITHUB_REF_NAME), the same for every project's row. Other CIs'
			// coordinates are deliberately not recorded here: these columns have
			// only ever held GitHub's values.
			const runtimeEnv = RuntimeEnv.fromRecord(process.env);
			const ciRun =
				Option.isSome(runtimeEnv.ci) && runtimeEnv.ci.value === "github-actions"
					? Option.getOrUndefined(runtimeEnv.ciRun)
					: undefined;
			const ciCommitSha = ciRun === undefined ? null : Option.getOrNull(ciRun.sha);
			const ciRefName = ciRun === undefined ? null : Option.getOrNull(ciRun.refName);

			// Issue #769: the checkout this run came from. Every worktree of a
			// repository shares one data.db, so the git context (worktree root,
			// branch, sha, dirty, upstream) is what lets `test_history` answer
			// for the caller's own worktree. Captured once per run, before the
			// persist transaction (it spawns git); a git failure is all-null.
			// The CI coordinates win where set: a CI checkout is a detached HEAD.
			const gitContext = yield* Effect.gen(function* () {
				const runContext = yield* RunContextService;
				return yield* runContext.captureRunContext(process.cwd());
			}).pipe(Effect.provide(RunContextLive(process.env)));

			// Group modules by project name
			const projectGroups = new Map<string, VitestTestModule[]>();
			for (const mod of filteredModules) {
				const name = mod.project.name;
				const key = name || "default";
				const existing = projectGroups.get(key);
				if (existing) {
					existing.push(mod);
				} else {
					projectGroups.set(key, [mod]);
				}
			}

			// Read existing baselines from DB
			const baselinesOpt = yield* reader
				.getBaselines("__global__")
				.pipe(Effect.catch(() => Effect.succeed(Option.none<CoverageBaselines>())));
			const baselines = Option.getOrUndefined(baselinesOpt);

			// Process coverage via the shared program (defined above the DB-free
			// branch), with the baselines just read from the database. CPU-only,
			// deliberately outside the persist transaction below.
			const coverageReport = yield* analyzeCoverage(baselines);

			// Build per-project reports
			// BUG FIX: Pass unhandledErrors to ALL projects, not just "default"
			const reports: AgentReport[] = [];
			// In multi-project mode (projectFilter set), always include project name
			const isMultiProject = projectGroups.size > 1 || !!opts.projectFilter;

			// Every write below commits as ONE SQLite transaction (see
			// withPersistTransaction): a failure anywhere rolls the whole run back,
			// so a run is persisted completely or not at all, and the per-statement
			// fsync cost of autocommit is paid once. Coverage analysis above stays
			// outside it so the write lock is held only for the writes. Nothing in
			// here may do genuinely asynchronous work: the block runs in one turn
			// of the event loop.
			yield* withPersistTransaction(
				Effect.gen(function* () {
					// Write settings (idempotent -- INSERT OR IGNORE)
					yield* store.writeSettings(settingsHash, settings, envVars);

					// Per-file coverage rows are written under ONE run of this
					// invocation (issue #622); the flag flips on the first project.
					let fileCoverageWritten = false;

					for (const [projectName, projectModules] of projectGroups) {
						const project = projectName === "default" ? "default" : projectName;

						const baseReport = buildAgentReport(
							projectModules,
							errors,
							reason,
							{ omitPassingTests: opts.omitPassingTests, ...(coverageRoot !== undefined && { root: coverageRoot }) },
							isMultiProject ? projectName : undefined,
						);

						// Compute total duration for the run
						let totalDuration = 0;
						for (const mod of projectModules) {
							totalDuration += mod.diagnostic()?.duration ?? 0;
						}

						// Attribution: the agent the environment names, else the main
						// agent of the host session `@effected/env` reports, else
						// `system` (CI, a person at a terminal).
						const attribution = yield* resolveRunAttribution(process.env, runtimeEnv, reader.getMainAgentForChat);

						// Capture host metadata (terminal pane, CI job) from the
						// RuntimeEnv snapshot. The commit / branch columns come from the
						// CI run coordinates (GITHUB_SHA / GITHUB_REF_NAME under GitHub
						// Actions, which the kit requires GITHUB_ACTIONS to detect);
						// full git context capture rides the RunContext service.
						const hostProbe = probeHostMetadataFromEnv(process.env);

						// Per-project outcome: the Vitest-supplied `reason` is the whole-process
						// outcome; writing it to every project's row marked all 13 projects
						// "failed" when one failed (issue #147). Derive from this project's own
						// report instead. "interrupted" stays global — a killed run is killed
						// for everyone.
						// Note: `baseReport.reason` (self-corrected by `buildAgentReport` to
						// "failed" whenever unhandled errors are present, even with zero
						// failedFiles) can therefore read "failed" while the `projectReason`
						// written to this row reads "passed" for unhandled-only projects —
						// this divergence is intentional; `projectReason` only ever looks at
						// this project's own failed tests / failed files, not unhandled errors.
						const projectReason: "passed" | "failed" | "interrupted" =
							reason === "interrupted"
								? "interrupted"
								: baseReport.summary.failed > 0 || baseReport.failedFiles.length > 0
									? "failed"
									: "passed";

						// Write test run to DB
						const runId = yield* store.writeRun({
							invocationId,
							project,
							settingsHash,
							timestamp: baseReport.timestamp,
							commitSha: ciCommitSha,
							branch: ciRefName,
							reason: projectReason,
							duration: totalDuration,
							total: baseReport.summary.total,
							passed: baseReport.summary.passed,
							failed: baseReport.summary.failed,
							skipped: baseReport.summary.skipped,
							scoped: isPartial,
							scope: runScope,
							actorType: attribution.actorType,
							agentId: attribution.agentId,
							conversationId: attribution.conversationId,
							gitBranch: ciRefName ?? gitContext.gitBranch,
							gitCommitSha: ciCommitSha ?? gitContext.gitCommitSha,
							gitDirty: gitContext.gitDirty,
							gitUpstream: gitContext.gitUpstream,
							gitWorktreeDir: gitContext.gitWorktreeDir,
							hostSource: hostProbe.source,
							hostValue: hostProbe.value,
							hostMetadata: hostProbe.metadata,
							// Run-level (issue 578): the same snapshot on every project's row.
							strayOutput: strayOutput ?? null,
							// Per project (issue 741): this project's own stat.
							moduleCache: moduleCacheOf(projectName, moduleCacheStats) ?? null,
						});

						// Write modules and test cases to DB
						for (const mod of projectModules) {
							const fileId = yield* store.ensureFile(mod.relativeModuleId);

							const moduleIds = yield* store.writeModules(runId, [
								{
									fileId,
									relativeModuleId: mod.relativeModuleId,
									state: mod.state(),
									duration: mod.diagnostic()?.duration ?? 0,
								},
							]);
							const moduleId = moduleIds[0];

							// Write convention-based source-to-test mapping
							const sourceFile = mod.relativeModuleId
								.replace(/\.test\.([^.]+)$/, ".$1")
								.replace(/\.spec\.([^.]+)$/, ".$1");
							if (sourceFile !== mod.relativeModuleId) {
								yield* store.writeSourceMap(sourceFile, moduleId, "convention");
							}

							// Write suites for this module, tracking IDs for parent relationships
							const suiteIdMap = new Map<string, number>();
							for (const suite of mod.children.allSuites()) {
								const parentSuiteId =
									suite.parent && suite.parent.type === "suite" ? suiteIdMap.get(suite.parent.fullName) : undefined;
								const suiteIds = yield* store.writeSuites(moduleId, [
									{
										name: suite.name,
										fullName: suite.fullName,
										state: suite.state(),
										...(parentSuiteId !== undefined && { parentSuiteId }),
										...(suite.options?.mode !== undefined && { mode: suite.options.mode }),
										...(suite.options?.concurrent !== undefined && { concurrent: suite.options.concurrent }),
										...(suite.options?.shuffle !== undefined && { shuffle: suite.options.shuffle }),
										...(suite.options?.retry !== undefined && { retry: suite.options.retry }),
										...(suite.options?.repeats !== undefined && { repeats: suite.options.repeats }),
										...(suite.location?.line !== undefined && { locationLine: suite.location.line }),
										...(suite.location?.column !== undefined && { locationColumn: suite.location.column }),
									} as Parameters<typeof store.writeSuites>[1][number],
								]);
								suiteIdMap.set(suite.fullName, suiteIds[0]);
							}

							// Collect test cases for this module, capturing the parent suite id
							// so listSuites can count tests per suite via test_cases.suite_id.
							const testCases: Array<{
								name: string;
								fullName: string;
								state: string;
								duration?: number;
								flaky?: boolean;
								slow?: boolean;
								retryCount?: number;
								repeatCount?: number;
								tags?: readonly string[];
								suiteId?: number;
							}> = [];
							for (const testCase of mod.children.allTests()) {
								const result = testCase.result();
								const diag = testCase.diagnostic();
								const parent = testCase.parent;
								const parentSuiteId = parent && parent.type === "suite" ? suiteIdMap.get(parent.fullName) : undefined;
								testCases.push({
									name: testCase.name,
									fullName: testCase.fullName,
									state: result?.state ?? "pending",
									...(diag?.duration !== undefined && { duration: diag.duration }),
									...(diag?.flaky !== undefined && { flaky: diag.flaky }),
									...(diag?.slow !== undefined && { slow: diag.slow }),
									...(diag?.retryCount !== undefined && { retryCount: diag.retryCount }),
									...(diag?.repeatCount !== undefined && { repeatCount: diag.repeatCount }),
									...(testCase.tags.length > 0 && { tags: testCase.tags }),
									...(parentSuiteId !== undefined && { suiteId: parentSuiteId }),
								});
							}

							const testCaseIds = yield* store.writeTestCases(
								moduleId,
								testCases.map((tc) => ({
									name: tc.name,
									fullName: tc.fullName,
									state: tc.state,
									...(tc.duration !== undefined && { duration: tc.duration }),
									...(tc.flaky !== undefined && { flaky: tc.flaky }),
									...(tc.slow !== undefined && { slow: tc.slow }),
									...(tc.retryCount !== undefined && { retryCount: tc.retryCount }),
									...(tc.repeatCount !== undefined && { repeatCount: tc.repeatCount }),
									...(tc.tags !== undefined && { tags: tc.tags }),
									...(tc.suiteId !== undefined && { suiteId: tc.suiteId }),
								})),
							);

							// Write test errors for this module's test cases
							// Re-iterate tests to get errors (we need the IDs from writeTestCases)
							let testIdx = 0;
							for (const testCase of mod.children.allTests()) {
								const result = testCase.result();
								const testCaseId = testCaseIds[testIdx];
								// Vitest 5.1 per-attempt results. Each attempt row is written
								// before the errors so an error can link to the attempt that
								// raised it. Older Vitest has no attempts(): nothing to write.
								const attemptRows = readAttemptRows(testCase);
								const attemptIds =
									attemptRows.length > 0
										? yield* store.writeTestAttempts(
												testCaseId,
												attemptRows.map((a) => a.input),
											)
										: [];
								// Trace-timeline steps of the failed attempt (Vitest 5.1
								// `experimental.traceTimeline`), keyed to that attempt's row.
								const trace = traceStepsOf(testCase, attemptRows, coverageRoot);
								if (trace.steps.length > 0) {
									const traceAttemptId = trace.attemptIndex === undefined ? undefined : attemptIds[trace.attemptIndex];
									yield* store.writeTraceSteps(testCaseId, traceAttemptId ?? null, trace.steps);
								}
								if (result?.errors && result.errors.length > 0) {
									const inputs: TestErrorInput[] = [];
									// Retries and repeats surface the same failure several times for one
									// test. Count each distinct signature once per test per run, and not
									// at all when the test finally passed (a recovered attempt is not an
									// occurrence). Every error row is still written, and every row keeps
									// its signature hash (the failure_signatures row is upserted with
									// countOccurrence false so first/last seen exist for flakes).
									const countedSignatures = new Set<string>();
									const countsOccurrence = result.state === "failed";
									for (let ordinal = 0; ordinal < result.errors.length; ordinal++) {
										// Field reads AND the processFailure input go through safe
										// accessors — coerceErrorText(e.message) evaluates a live
										// getter at the read site, and `{ ...e }` invokes every
										// enumerable getter. Both crash on the ConfigError shape.
										const e: unknown = result.errors[ordinal];
										const messageText = coerceErrorField(e, "message") ?? "<missing message>";
										const nameText = coerceErrorField(e, "name");
										const diffText = coerceErrorField(e, "diff");
										const stackText = coerceErrorField(e, "stack");
										const stacksValue = readErrorStacks(e);
										const { frames, signatureHash } = processFailure({
											message: messageText,
											...(nameText !== undefined && { name: nameText }),
											...(stackText !== undefined && { stack: stackText }),
											...(stacksValue !== undefined && { stacks: stacksValue }),
										});
										const attachSignature = signatureHash !== null;
										if (attachSignature && !countedSignatures.has(signatureHash)) {
											countedSignatures.add(signatureHash);
											yield* store.writeFailureSignature({
												signatureHash,
												runId,
												seenAt: baseReport.timestamp,
												countOccurrence: countsOccurrence,
											});
										}
										const attemptIndex = attemptIndexForError(attemptRows, e, messageText);
										const attemptId = attemptIndex === undefined ? undefined : attemptIds[attemptIndex];
										inputs.push({
											testCaseId,
											...(attemptId !== undefined && { attemptId }),
											scope: "test" as const,
											message: messageText,
											...(nameText !== undefined && { name: nameText }),
											...(diffText !== undefined && { diff: diffText }),
											...(stackText !== undefined && { stack: stackText }),
											...(attachSignature && { signatureHash }),
											...(frames.length > 0 && { frames }),
											ordinal,
										});
									}
									yield* store.writeErrors(runId, inputs);
								}
								// Vitest 5 test annotations and test artifacts. Read here
								// rather than from the streaming hooks: `annotations()` and
								// `artifacts()` return the accumulated arrays, so a
								// `--merge-reports` run (which replays no streaming events)
								// still persists them.
								const annotationInputs = toAnnotationInputs(
									testCaseId,
									(testCase as { annotations?: () => ReadonlyArray<never> }).annotations?.() ?? [],
								);
								if (annotationInputs.length > 0) {
									yield* store.writeAnnotations(runId, annotationInputs);
								}
								const artifactInputs = toArtifactInputs(
									testCaseId,
									(testCase as unknown as { artifacts?: () => ReadonlyArray<never> }).artifacts?.() ?? [],
								);
								if (artifactInputs.length > 0) {
									yield* store.writeArtifacts(runId, artifactInputs);
								}
								testIdx++;
							}

							// Write module-level errors
							const modErrors = mod.errors();
							if (modErrors.length > 0) {
								const inputs: TestErrorInput[] = [];
								for (let ordinal = 0; ordinal < modErrors.length; ordinal++) {
									// Safe field reads — see the test-scope site above.
									const e: unknown = modErrors[ordinal];
									const messageText = coerceErrorField(e, "message") ?? "<missing message>";
									const nameText = coerceErrorField(e, "name");
									const stackText = coerceErrorField(e, "stack");
									const stacksValue = readErrorStacks(e);
									const { frames, signatureHash } = processFailure({
										message: messageText,
										...(nameText !== undefined && { name: nameText }),
										...(stackText !== undefined && { stack: stackText }),
										...(stacksValue !== undefined && { stacks: stacksValue }),
									});
									if (signatureHash !== null) {
										yield* store.writeFailureSignature({
											signatureHash,
											runId,
											seenAt: baseReport.timestamp,
										});
									}
									inputs.push({
										moduleId,
										scope: "module" as const,
										message: messageText,
										...(nameText !== undefined && { name: nameText }),
										...(stackText !== undefined && { stack: stackText }),
										...(signatureHash !== null && { signatureHash }),
										...(frames.length > 0 && { frames }),
										ordinal,
									});
								}
								yield* store.writeErrors(runId, inputs);
							}
						}

						// Write unhandled errors
						if (errors.length > 0) {
							const inputs: TestErrorInput[] = [];
							for (let ordinal = 0; ordinal < errors.length; ordinal++) {
								// Safe field reads — see the test-scope site above.
								const e: unknown = errors[ordinal];
								const messageText = coerceErrorField(e, "message") ?? "<missing message>";
								const nameText = coerceErrorField(e, "name");
								const stackText = coerceErrorField(e, "stack");
								const stacksValue = readErrorStacks(e);
								const { frames, signatureHash } = processFailure({
									message: messageText,
									...(nameText !== undefined && { name: nameText }),
									...(stackText !== undefined && { stack: stackText }),
									...(stacksValue !== undefined && { stacks: stacksValue }),
								});
								if (signatureHash !== null) {
									yield* store.writeFailureSignature({
										signatureHash,
										runId,
										seenAt: baseReport.timestamp,
									});
								}
								inputs.push({
									scope: "unhandled" as const,
									message: messageText,
									...(nameText !== undefined && { name: nameText }),
									...(stackText !== undefined && { stack: stackText }),
									...(signatureHash !== null && { signatureHash }),
									...(frames.length > 0 && { frames }),
									ordinal,
								});
							}
							yield* store.writeErrors(runId, inputs);
						}

						// Extract test outcomes for history classification. modulePath comes
						// from the enclosing TestModule's relativeModuleId so identically
						// named tests in different files are tracked as distinct series.
						const testOutcomes: TestOutcome[] = [];
						for (const mod of projectModules) {
							const modulePath = mod.relativeModuleId ?? "";
							for (const testCase of mod.children.allTests()) {
								const state = testCase.result()?.state;
								if (state === "passed" || state === "failed") {
									testOutcomes.push({ modulePath, fullName: testCase.fullName, state });
								}
							}
						}

						// Classify tests via history and attach classifications to failed test reports
						const { classifications } = yield* tracker.classify(project, testOutcomes, baseReport.timestamp);

						// Build lookup maps for diagnostics and errors, keyed by the composite
						// (modulePath, fullName) so cross-file duplicate fullNames don't clobber
						// each other's diagnostics/errors (avoids O(N²) nested loops).
						const diagMap = new Map<string, { duration?: number; flaky?: boolean; retryCount?: number }>();
						const errorMap = new Map<string, string | null>();
						for (const mod of projectModules) {
							const modulePath = mod.relativeModuleId ?? "";
							for (const tc of mod.children.allTests()) {
								const key = historyKey(modulePath, tc.fullName);
								diagMap.set(key, tc.diagnostic() ?? {});
								const tcResult = tc.result();
								if (tcResult?.state === "failed") {
									errorMap.set(key, coerceErrorField(finalAttemptErrors(tc)?.[0], "message") ?? null);
								}
							}
						}

						// Write individual history entries to DB
						for (const outcome of testOutcomes) {
							const key = historyKey(outcome.modulePath, outcome.fullName);
							const diag = diagMap.get(key);
							const errorMessage = outcome.state === "failed" ? (errorMap.get(key) ?? null) : null;

							yield* store.writeHistory(
								project,
								outcome.fullName,
								outcome.modulePath,
								runId,
								baseReport.timestamp,
								outcome.state,
								diag?.duration ?? null,
								diag?.flaky ?? false,
								diag?.retryCount ?? 0,
								errorMessage,
							);
						}

						// Schema types are readonly -- rebuild failed array with classifications applied
						const failedWithClassifications = baseReport.failed.map((mod) => ({
							...mod,
							tests: mod.tests.map((test) => {
								const cls = classifications.get(historyKey(mod.file, test.fullName));
								return cls ? { ...test, classification: cls } : test;
							}),
						}));
						const classifiedReport: AgentReport = { ...baseReport, failed: failedWithClassifications, scope: runScope };

						// Aggregate per-tag pass/fail/skip counts for this project
						const tagCounts: Record<string, { passed: number; failed: number; skipped: number }> = {};
						for (const mod of projectModules) {
							for (const tc of mod.children.allTests()) {
								const state = tc.result()?.state ?? "pending";
								const tags = tc.tags ?? [];
								for (const tag of tags) {
									tagCounts[tag] ??= { passed: 0, failed: 0, skipped: 0 };
									if (state === "passed") tagCounts[tag].passed++;
									else if (state === "failed") tagCounts[tag].failed++;
									else if (state === "skipped") tagCounts[tag].skipped++;
								}
							}
						}
						const reportWithTags: AgentReport =
							Object.keys(tagCounts).length > 0 ? { ...classifiedReport, tagCounts } : classifiedReport;

						// NOTE: Coverage is global, not per-project. In monorepos, each project
						// report receives the same coverage data. Per-project filtering would
						// require path-based heuristics. See architecture doc "Trade-off:
						// Coverage Not Per-Project".
						const report: AgentReport = coverageReport
							? { ...reportWithTags, coverage: coverageReport }
							: reportWithTags;

						reports.push(withModuleCache(report, projectName, moduleCacheStats));

						// Write coverage data to DB. Two tiers persisted:
						//
						// - lowCoverage entries are failures against the minimum
						//   threshold (build-blocking).
						// - belowTarget entries are warnings: above threshold but
						//   below the aspirational target.
						//
						// The two sets can overlap when the build is failing.
						// Dedupe on file path so each file produces a single row;
						// tier resolves to "below_threshold" whenever a file is in
						// lowCoverage (the more severe classification wins).
						//
						// Written ONCE per invocation, under the run of the first
						// project group (the project of the first collected module),
						// not under every project's run (issue #622): the map is one
						// whole-workspace map, so N projects wrote N identical copies
						// of every row. Readers resolve a project run's rows through
						// the sibling run in the same `invocation_id` that carries
						// them (`DataReader.getCoverage` / `getLatestRun`). The trend
						// row below stays per project so every project keeps its own
						// series.
						if (coverageReport && !fileCoverageWritten) {
							fileCoverageWritten = true;
							const tierByFile = new Map<string, "below_threshold" | "below_target">();
							const sourceByFile = new Map<string, (typeof coverageReport.lowCoverage)[number]>();
							for (const fc of coverageReport.belowTarget ?? []) {
								tierByFile.set(fc.file, "below_target");
								sourceByFile.set(fc.file, fc);
							}
							for (const fc of coverageReport.lowCoverage) {
								tierByFile.set(fc.file, "below_threshold");
								sourceByFile.set(fc.file, fc);
							}
							if (tierByFile.size > 0) {
								const coverageInputs = [];
								for (const [file, tier] of tierByFile) {
									const fc = sourceByFile.get(file);
									if (!fc) continue;
									const fileId = yield* store.ensureFile(fc.file);
									coverageInputs.push({
										fileId,
										statements: fc.summary.statements,
										branches: fc.summary.branches,
										functions: fc.summary.functions,
										lines: fc.summary.lines,
										uncoveredLines: fc.uncoveredLines,
										tier,
									});
								}
								yield* store.writeCoverage(runId, coverageInputs);
							}
						}

						// Record coverage trend (full runs only)
						if (coverageReport && !coverageReport.scoped) {
							const existingTrends = yield* reader.getTrends(project).pipe(
								Effect.map((opt) => Option.getOrUndefined(opt)),
								Effect.catch(() => Effect.succeed(undefined)),
							);
							const updatedTrends = computeTrend(coverageReport.totals, existingTrends, opts.coverageTargets);
							// Write the latest trend entry
							const latestEntry = updatedTrends.entries[updatedTrends.entries.length - 1];
							if (latestEntry) {
								yield* store.writeTrends(project, runId, latestEntry);
							}
						}
					}

					// Write updated baselines if autoUpdate is enabled and coverage was processed
					if (opts.autoUpdate && coverageReport) {
						const newBaselines = computeUpdatedBaselines(baselines, coverageReport.totals, opts.coverageTargets);
						yield* store.writeBaselines(newBaselines);
					}

					// Persist the resolved (enforced) thresholds and aspirational
					// targets distinctly from the ratcheted baseline, independent of
					// `autoUpdate` -- an agent asking "what bar am I held to" must
					// never be answered with the baseline (issue #237). A run with
					// neither configured writes nothing. Gated on `!scoped` like the
					// baseline/trend writes above (issue #160) — a partial run's
					// coverage totals reflect the whole project, not just what ran,
					// so writing them as "the enforced bar" would misrepresent a
					// value nothing in this run actually re-validated.
					if (coverageReport && !coverageReport.scoped) {
						if (opts.coverageThresholds !== undefined) {
							yield* store.writeThresholds(opts.coverageThresholds);
						}
						if (opts.coverageTargets !== undefined) {
							yield* store.writeTargets(opts.coverageTargets);
						}
					}

					// Run retention (issue 623), last in the block so the run just
					// written is the newest of its project and is never pruned. Two
					// statements on the open connection, no yielding. A prune
					// failure is logged and the run still commits: the rows above
					// are worth more than the rows the prune would have removed.
					if (Option.isSome(retention)) {
						yield* store.pruneRuns(retention.value).pipe(
							Effect.tap((result) =>
								result.prunedRuns > 0
									? Effect.logDebug("pruned runs", {
											prunedRuns: result.prunedRuns,
											prunedFiles: result.prunedFiles,
										})
									: Effect.void,
							),
							Effect.catch((error) => Effect.logWarning("run retention prune failed", { error: error.message })),
						);
					}
				}),
			);

			// Build trend summary for output context (read back after writing)
			let trendSummary:
				| {
						direction: "improving" | "regressing" | "stable";
						runCount: number;
						firstMetric?: { name: string; from: number; to: number; target?: number };
				  }
				| undefined;
			if (coverageReport && !coverageReport.scoped) {
				const firstProjectKey = Array.from(projectGroups.keys())[0];
				if (firstProjectKey) {
					const tp = firstProjectKey === "default" ? "default" : firstProjectKey;
					const trendsOpt = yield* reader.getTrends(tp).pipe(Effect.catch(() => Effect.succeed(Option.none())));
					if (Option.isSome(trendsOpt)) {
						const entries = trendsOpt.value.entries;
						if (entries.length >= 2) {
							const latest = entries[entries.length - 1];
							const prev = entries[entries.length - 2];
							const direction = latest.direction as "improving" | "regressing" | "stable";
							const metrics = ["lines", "functions", "branches", "statements"] as const;
							let firstMetric: { name: string; from: number; to: number; target?: number } | undefined;
							for (const m of metrics) {
								const from = prev.coverage[m];
								const to = latest.coverage[m];
								if (from !== to) {
									const target = opts.coverageTargets?.global?.[m];
									firstMetric = { name: m, from, to, ...(target !== undefined ? { target } : {}) };
									break;
								}
							}
							trendSummary = { direction, runCount: entries.length, ...(firstMetric ? { firstMetric } : {}) };
						}
					}
				}
			}

			if (wantsRunEvents && trendSummary !== undefined) {
				emitEvent({
					_tag: "TrendComputed",
					direction: trendSummary.direction,
					runCount: trendSummary.runCount,
				});
			}

			// Aggregate classifications into a flat lookup for the user reporter.
			// Reports already carry classification on each test object; this
			// Map gives reporters a global view without traversing reports.
			// Keyed by plain fullName -- this flat Map is a convenience index for
			// downstream reporter/ui consumers (e.g. @vitest-agent/ui's synthesize)
			// that only have a bare test name available, not modulePath. The
			// authoritative per-test classification (already disambiguated by
			// (modulePath, fullName) above) lives on each TestReport itself.
			const classifications = new Map<string, TestClassification>();
			for (const report of reports) {
				for (const mod of report.failed) {
					for (const test of mod.tests) {
						if (test.classification) classifications.set(test.fullName, test.classification);
					}
				}
			}

			yield* Effect.logInfo("reports built").pipe(
				Effect.annotateLogs({ count: reports.length, projects: Array.from(projectGroups.keys()).join(", ") }),
			);

			return { reports, classifications, ...(trendSummary !== undefined && { trendSummary }) };
		});

		let persistFailure: string | undefined;
		let persistResult: PersistResult | undefined;
		let persistMs = 0;
		if (persistDisabled === undefined && dbPath !== undefined) {
			const persistStartedAt = performance.now();
			persistResult = await Effect.runPromise(
				persistProgram.pipe(
					Effect.annotateLogs("service", "reporter"),
					Effect.provide(ReporterLive({ dbPath, env: process.env, logLevel, logFile })),
				),
			).catch((err) => {
				persistFailure = formatFatalError(err);
				return undefined;
			});
			// The persist program also runs the coverage scan; report it apart.
			persistMs = Math.max(0, performance.now() - persistStartedAt - coverageScanMs);
		}

		const persistError = persistDisabled ?? persistFailure;
		runDiagnostics = buildRunDiagnostics(
			persistMs,
			persistError === undefined
				? { ok: true }
				: {
						ok: false,
						reason: persistError,
						...(persistDisabled !== undefined && migrationFailed && { migrationFailed: true }),
					},
		);
		const suggestedActions = suggestedActionsFor(runDiagnostics);

		const renderInputData: PersistResult = persistResult ?? {
			reports: fallbackReports,
			classifications: new Map<string, TestClassification>(),
		};

		// Render ALWAYS runs, whether or not persistence succeeded. Services
		// resolved here (EnvironmentDetector/ExecutorResolver/DetailResolver)
		// need no SQLite -- same DB-free wiring as the `persist: false` branch above
		// (`OutputPipelineLive` + `NodeServices.layer`).
		const renderProgram = Effect.gen(function* () {
			const { reports, classifications, trendSummary } = renderInputData;

			// Resolve env / executor / detail via the pipeline services
			// (not the renderer — rendering is delegated to the user's reporter).
			const detector = yield* EnvironmentDetector;
			const executorResolver = yield* ExecutorResolver;
			const detailResolver = yield* DetailResolver;

			const env = yield* detector.detect();
			const executor = yield* executorResolver.resolve(env);
			const health = {
				hasFailures: reports.some((r) => r.failedFiles.length > 0 || r.unhandledErrors.length > 0),
				belowTargets: reports.some((r) => {
					const cov = r.coverage as { belowTarget?: unknown[] } | undefined;
					return (cov?.belowTarget?.length ?? 0) > 0;
				}),
				hasTargets: !!opts.coverageTargets,
			};
			const detail = yield* detailResolver.resolve(executor, health, opts.detail);

			yield* Effect.logDebug("pipeline resolved").pipe(Effect.annotateLogs({ env, executor, detail }));

			// Build the render kit and resolve the user's reporter(s).
			const githubSummaryFile = process.env.GITHUB_STEP_SUMMARY;
			const kit = buildReporterKit({
				env,
				executor,
				detail,
				noColor: yield* resolveNoColor,
				consoleMode: opts.consoleMode ?? "passthrough",
				mcp: opts.mcp ?? false,
				githubActions: opts.githubActions,
				transport: opts.transport,
				runEvents,
				...(dbPath !== undefined && { dbPath }),
				...(opts.projectFilter !== undefined && { projectFilter: opts.projectFilter }),
				...(opts.coverageThresholds !== undefined && { coverageThresholds: opts.coverageThresholds }),
				...(opts.coverageTargets !== undefined && { coverageTargets: opts.coverageTargets }),
				...(opts.passWithNoTests !== undefined && { passWithNoTests: opts.passWithNoTests }),
				coverageMode: opts.coverageMode,
				persist: opts.persist,
			});

			// Reuse the reporters resolved at run start; resolve the factory
			// here only when onInit did not run. This health-aware render kit
			// is the one handed to `render`.
			const reporters = preBuiltReporters ?? normalizeReporters(opts.reporter(kit));
			const renderInput = {
				reports: withStrayOutput(reports, strayOutput),
				classifications,
				...(suggestedActions !== undefined && { suggestedActions }),
				...(trendSummary !== undefined && { trendSummary }),
				...(runDiagnostics !== undefined && { runDiagnostics }),
			};

			// Concatenate outputs from every user reporter, then route each.
			const renderStartedAt = performance.now();
			const allOutputs = reporters.flatMap((r) => r.render(renderInput, kit));
			yield* Effect.logDebug("reporters rendered").pipe(
				Effect.annotateLogs({ reporterCount: reporters.length, outputs: allOutputs.length }),
			);
			for (const output of allOutputs) {
				routeRenderedOutput(output, {
					...(githubSummaryFile !== undefined && { githubSummaryFile }),
					...(reportWriter !== null && { writeReport: reportWriter.write }),
				});
			}
			renderMs = performance.now() - renderStartedAt;
		});

		await Effect.runPromise(
			renderProgram.pipe(
				Effect.annotateLogs("service", "reporter"),
				Effect.provide(OutputPipelineLive(process.env).pipe(Layer.provideMerge(NodeServices.layer))),
			),
		).catch((err) => {
			process.stderr.write(`vitest-agent: ${formatFatalError(err)}\n`);
		});
		await reportWriter?.flush();
		publishDiagnostics(runDiagnostics, renderMs);

		if (persistError !== undefined) {
			process.stderr.write(
				`vitest-agent: persistence failed — results above were rendered but NOT recorded: ${persistError}\n`,
			);
		}
		writeFailureSummary(renderInputData.reports);
	}
}
