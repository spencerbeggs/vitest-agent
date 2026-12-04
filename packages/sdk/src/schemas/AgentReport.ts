import { Schema } from "effect";
import { FiniteNumber, ReportError, TestClassification, TestRunReason, TestState } from "./Common.js";
import { ConsoleLeaks } from "./ConsoleLeaks.js";
import { CoverageReport } from "./Coverage.js";
import { ModuleCacheStat } from "./ModuleCache.js";
import { RunScope } from "./RunScope.js";
import { StrayOutput } from "./StrayOutput.js";

/**
 * Aggregate test run statistics.
 * @public
 */
export const ReportSummary = Schema.Struct({
	total: FiniteNumber,
	passed: FiniteNumber,
	failed: FiniteNumber,
	skipped: FiniteNumber,
	duration: FiniteNumber,
	/**
	 * Count of every collected module, passing modules included.
	 * `AgentReport.failed` only carries failing modules, so a green run
	 * has no other way to know how many files actually ran — without
	 * this a fully-passing replay reads as "0 modules all-passed"
	 * (issue #204). Optional to keep existing fixtures/reports valid.
	 */
	modules: Schema.optional(FiniteNumber),
}).annotate({ identifier: "ReportSummary" });
/** @public */
export type ReportSummary = typeof ReportSummary.Type;

/**
 * An individual test case result.
 * @public
 */
export const TestReport = Schema.Struct({
	name: Schema.String,
	fullName: Schema.String,
	state: TestState,
	duration: Schema.optional(FiniteNumber),
	flaky: Schema.optional(Schema.Boolean),
	slow: Schema.optional(Schema.Boolean),
	errors: Schema.optional(Schema.Array(ReportError)),
	classification: Schema.optional(TestClassification),
}).annotate({ identifier: "TestReport" });
/** @public */
export type TestReport = typeof TestReport.Type;

/**
 * A test module (file) and its contained test cases.
 * @public
 */
export const ModuleReport = Schema.Struct({
	file: Schema.String,
	state: TestState,
	duration: Schema.optional(FiniteNumber),
	errors: Schema.optional(Schema.Array(ReportError)),
	tests: Schema.Array(TestReport),
}).annotate({ identifier: "ModuleReport" });
/** @public */
export type ModuleReport = typeof ModuleReport.Type;

/**
 * Per-tag pass/fail/skip aggregates for a single project run.
 * @public
 */
export const TagCountEntry = Schema.Struct({
	passed: Schema.optional(FiniteNumber),
	failed: Schema.optional(FiniteNumber),
	skipped: Schema.optional(FiniteNumber),
}).annotate({ identifier: "TagCountEntry" });
/** @public */
export type TagCountEntry = typeof TagCountEntry.Type;

/**
 * Complete per-project test report written to disk as JSON.
 * @public
 */
export const AgentReport = Schema.Struct({
	timestamp: Schema.String,
	project: Schema.optional(Schema.String),
	/**
	 * The name the project's runs are recorded under: the Vitest project
	 * name, or `default` for an unnamed one (issue #810). Always written,
	 * unlike `project`, which a single-project run leaves out, so a run
	 * record imported on another machine joins the same project's history.
	 * Omitted on a report written before the field existed.
	 */
	projectKey: Schema.optional(Schema.String),
	reason: TestRunReason,
	summary: ReportSummary,
	failed: Schema.Array(ModuleReport),
	unhandledErrors: Schema.Array(ReportError),
	failedFiles: Schema.Array(Schema.String),
	coverage: Schema.optional(CoverageReport),
	tagCounts: Schema.optional(Schema.Record(Schema.String, TagCountEntry)),
	consoleLeaks: Schema.optional(ConsoleLeaks),
	strayOutput: Schema.optional(StrayOutput),
	/**
	 * How well Vitest's fs module cache served this project's run (issue
	 * #741). Omitted when the run produced no timing data.
	 */
	moduleCache: Schema.optional(ModuleCacheStat),
	/**
	 * What the run was asked to cover (issue #802). Run-level: every project
	 * report of one run carries the same scope. Omitted on a report recorded
	 * before scopes existed.
	 */
	scope: Schema.optional(RunScope),
}).annotate({ identifier: "AgentReport" });
/** @public */
export type AgentReport = typeof AgentReport.Type;
