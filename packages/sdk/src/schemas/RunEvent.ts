import { Schema } from "effect";
import { ReportError, TestClassification, TestState } from "./Common.js";
import { ConsoleLeaks } from "./ConsoleLeaks.js";
import { CoverageTotals, FileCoverageReport, GlobShortfall } from "./Coverage.js";
import { ModuleCacheEntry } from "./ModuleCache.js";
import { StrayOutput } from "./StrayOutput.js";
import { TestArtifactLocation, TestAttachment } from "./TestArtifacts.js";
import { MetricThresholds } from "./Thresholds.js";

// --- Helper shapes ---

/**
 * Coverage metric whose threshold can be violated independently.
 * @public
 */
export const CoverageMetric = Schema.Literals(["lines", "branches", "functions", "statements"]).annotate({
	identifier: "CoverageMetric",
});
/** @public */
export type CoverageMetric = typeof CoverageMetric.Type;

/**
 * Severity tier for a suggested action emitted during a run.
 * @public
 */
export const ActionSeverity = Schema.Literals(["info", "warn", "blocker"]).annotate({
	identifier: "ActionSeverity",
});
/** @public */
export type ActionSeverity = typeof ActionSeverity.Type;

/**
 * Lifecycle scope of a Vitest setup/teardown hook.
 * @public
 */
export const HookType = Schema.Literals(["beforeAll", "afterAll", "beforeEach", "afterEach"]).annotate({
	identifier: "HookType",
});
/** @public */
export type HookType = typeof HookType.Type;

/**
 * Terminal status of a Vitest hook run.
 * @public
 */
export const HookStatus = Schema.Literals(["passed", "failed"]).annotate({ identifier: "HookStatus" });
/** @public */
export type HookStatus = typeof HookStatus.Type;

/**
 * Output stream a captured user `console.log` was written to.
 * @public
 */
export const ConsoleLogLevel = Schema.Literals(["stdout", "stderr"]).annotate({ identifier: "ConsoleLogLevel" });
/** @public */
export type ConsoleLogLevel = typeof ConsoleLogLevel.Type;

/**
 * A coverage gap surfaced to the renderer — a per-file shortfall that
 * a renderer may want to call out individually.
 * @public
 */
export const CoverageGap = Schema.Struct({
	file: Schema.String,
	missing: CoverageTotals,
	uncoveredLines: Schema.optional(Schema.String),
}).annotate({ identifier: "CoverageGap" });
/** @public */
export type CoverageGap = typeof CoverageGap.Type;

// --- Discriminated union ---

/**
 * The reducer projects this union into `RenderState`. Renderers
 * never read the raw event stream — they read the projected state.
 *
 * @remarks
 * Adding a variant here is one change in one place; the reducer's
 * exhaustive `Match.exhaustive` will surface any renderer that hasn't
 * been updated to consume the new state shape.
 * @public
 */
export const RunEvent = Schema.Union([
	Schema.TaggedStruct("RunStarted", {
		runId: Schema.String,
		startedAt: Schema.String,
		configHash: Schema.String,
	}),
	Schema.TaggedStruct("ModuleQueued", {
		modulePath: Schema.String,
		projectName: Schema.optional(Schema.String),
	}),
	Schema.TaggedStruct("ModuleStarted", {
		modulePath: Schema.String,
		startedAt: Schema.String,
		projectName: Schema.optional(Schema.String),
	}),
	Schema.TaggedStruct("TestStarted", {
		modulePath: Schema.String,
		testName: Schema.String,
		suitePath: Schema.Array(Schema.String),
	}),
	Schema.TaggedStruct("TestFinished", {
		modulePath: Schema.String,
		testName: Schema.String,
		suitePath: Schema.Array(Schema.String),
		status: TestState,
		durationMs: Schema.Number,
		error: Schema.optional(ReportError),
		timedOut: Schema.optional(Schema.Boolean),
	}),
	Schema.TaggedStruct("ModuleFinished", {
		modulePath: Schema.String,
		passCount: Schema.Number,
		failCount: Schema.Number,
		skipCount: Schema.Number,
		durationMs: Schema.Number,
		projectName: Schema.optional(Schema.String),
		timeoutCount: Schema.optional(Schema.Number),
		tagCounts: Schema.optional(Schema.Record(Schema.String, Schema.Number)),
	}),
	Schema.TaggedStruct("ModuleCollected", {
		modulePath: Schema.String,
		testCount: Schema.Number,
		suiteCount: Schema.Number,
	}),
	Schema.TaggedStruct("SuiteStarted", {
		modulePath: Schema.String,
		suitePath: Schema.Array(Schema.String),
		suiteName: Schema.String,
	}),
	Schema.TaggedStruct("SuiteFinished", {
		modulePath: Schema.String,
		suitePath: Schema.Array(Schema.String),
		suiteName: Schema.String,
		passCount: Schema.Number,
		failCount: Schema.Number,
		skipCount: Schema.Number,
	}),
	Schema.TaggedStruct("HookStarted", {
		modulePath: Schema.String,
		hookType: HookType,
		scopeName: Schema.String,
	}),
	Schema.TaggedStruct("HookFinished", {
		modulePath: Schema.String,
		hookType: HookType,
		scopeName: Schema.String,
		durationMs: Schema.Number,
		status: HookStatus,
		error: Schema.optional(ReportError),
	}),
	Schema.TaggedStruct("ConsoleLog", {
		modulePath: Schema.optional(Schema.String),
		testName: Schema.optional(Schema.String),
		level: ConsoleLogLevel,
		content: Schema.String,
		time: Schema.Number,
	}),
	Schema.TaggedStruct("RunTimedOut", {
		message: Schema.String,
	}),
	Schema.TaggedStruct("TestAnnotated", {
		modulePath: Schema.String,
		testName: Schema.String,
		suitePath: Schema.Array(Schema.String),
		annotation: Schema.String,
		annotationType: Schema.String,
		location: Schema.optional(TestArtifactLocation),
		attachments: Schema.Array(TestAttachment),
	}),
	Schema.TaggedStruct("TestArtifactRecorded", {
		modulePath: Schema.String,
		testName: Schema.String,
		suitePath: Schema.Array(Schema.String),
		artifact: Schema.String,
		location: Schema.optional(TestArtifactLocation),
		attachments: Schema.Array(TestAttachment),
	}),
	Schema.TaggedStruct("WatcherReady", {}),
	Schema.TaggedStruct("WatcherRerun", {
		triggerFiles: Schema.Array(Schema.String),
		reason: Schema.optional(Schema.String),
	}),
	Schema.TaggedStruct("TrendComputed", {
		direction: Schema.Literals(["improving", "regressing", "stable"]),
		runCount: Schema.Number,
	}),
	Schema.TaggedStruct("CoverageReady", {
		metrics: CoverageTotals,
		thresholds: MetricThresholds,
		gaps: Schema.Array(CoverageGap),
		// Issue #160: set when this run's coverage was scoped to a subset of
		// the project's test files. `scopedFiles` / `totalFiles` are the
		// tested-vs-project file counts a scoped-coverage note renders as
		// "(N of M test files)"; `totalFiles` is omitted when the emitter
		// doesn't know the project total.
		scoped: Schema.optional(Schema.Boolean),
		scopedFiles: Schema.optional(Schema.Number),
		totalFiles: Schema.optional(Schema.Number),
		// Issue #391: threshold globs whose aggregate is below their numbers.
		globShortfalls: Schema.optional(Schema.Array(GlobShortfall)),
		// Issue #806: the project's `coverageTargets` totals and the count of
		// files below their target. `targets` is absent when the project sets
		// none. A missed target is a signal and never a violation.
		targets: Schema.optional(MetricThresholds),
		filesBelowTarget: Schema.optional(Schema.Number),
		// Whether the project configures any native `coverage.thresholds`, a
		// glob entry included: `thresholds` above holds the project-wide numbers alone.
		gated: Schema.optional(Schema.Boolean),
	}),
	Schema.TaggedStruct("ThresholdViolation", {
		metric: CoverageMetric,
		expected: Schema.Number,
		actual: Schema.Number,
	}),
	Schema.TaggedStruct("FailureClassified", {
		modulePath: Schema.String,
		testName: Schema.String,
		classification: TestClassification,
	}),
	Schema.TaggedStruct("SuggestedAction", {
		severity: ActionSeverity,
		title: Schema.String,
		detail: Schema.String,
		targetTool: Schema.optional(Schema.String),
	}),
	Schema.TaggedStruct("RunFinished", {
		runId: Schema.String,
		finishedAt: Schema.String,
		passCount: Schema.Number,
		failCount: Schema.Number,
		skipCount: Schema.Number,
		durationMs: Schema.Number,
		timeoutCount: Schema.optional(Schema.Number),
		/**
		 * Count of every collected module, passing modules included.
		 * Carries `AgentReport.summary.modules` (or the live module
		 * count) into the event stream so the reducer can fold the
		 * true count into `RenderState` even when `moduleOrder` only
		 * tracks failing modules (report replay). See issue #204.
		 */
		collectedModules: Schema.optional(Schema.Number),
		/**
		 * Process-level errors with no owning module (an unhandled
		 * rejection, a worker crash) — Vitest's `unhandledErrors`
		 * argument to `onTestRunEnd`. Optional so hand-built fixtures
		 * and older replay data keep decoding. See issue #240.
		 */
		unhandledErrors: Schema.optional(Schema.Array(ReportError)),
		/**
		 * What the run wrote straight to the terminal, past Vitest's console
		 * capture (`AgentReport.strayOutput`). Optional: absent when the run
		 * wrote nothing stray, and in older replay data.
		 */
		strayOutput: Schema.optional(StrayOutput),
		/**
		 * `console.*` output Vitest captured from tests that did not fail
		 * (`AgentReport.consoleLeaks`). Optional: absent when the run logged
		 * nothing, and in older replay data (issue #544).
		 */
		consoleLeaks: Schema.optional(ConsoleLeaks),
		/**
		 * How well Vitest's fs module cache served each project's run
		 * (`AgentReport.moduleCache`), one entry per project that has data.
		 * Optional: absent when no project produced timing data, and in older
		 * replay data (issue #741).
		 */
		moduleCache: Schema.optional(Schema.Array(ModuleCacheEntry)),
	}),
]).annotate({ identifier: "RunEvent" });
/** @public */
export type RunEvent = typeof RunEvent.Type;

/**
 * Convenience: discriminator-keyed map of the individual variants.
 *
 * Useful for callers that want to construct an event by tag without
 * pulling the whole union shape into scope.
 * @public
 */
export type RunEventByTag = {
	[E in RunEvent as E["_tag"]]: E;
};

/**
 * Helper alias for {@link FileCoverageReport} re-exported under the
 * event-domain name used in the spec.
 * @public
 */
export { FileCoverageReport as CoverageFile };
