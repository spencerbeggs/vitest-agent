import { Schema } from "effect";

/**
 * A single test run outcome (pass or fail only).
 * @public
 */
export const TestRun = Schema.Struct({
	timestamp: Schema.String,
	state: Schema.Literals(["passed", "failed"]),
	/** Git branch the run came from; `null` when it was not recorded (older runs, a non-git workspace). */
	branch: Schema.optionalKey(Schema.NullOr(Schema.String)),
	/** Absolute root of the git worktree the run came from; `null` when it was not recorded. */
	worktreeDir: Schema.optionalKey(Schema.NullOr(Schema.String)),
}).annotate({ identifier: "TestRun" });
/** @public */
export type TestRun = typeof TestRun.Type;

/**
 * History for a single test across multiple runs.
 * @public
 */
export const TestHistory = Schema.Struct({
	modulePath: Schema.String,
	fullName: Schema.String,
	runs: Schema.Array(TestRun),
}).annotate({ identifier: "TestHistory" });
/** @public */
export type TestHistory = typeof TestHistory.Type;

/**
 * Per-project history record containing all tracked tests.
 * @public
 */
export const HistoryRecord = Schema.Struct({
	project: Schema.String,
	updatedAt: Schema.String,
	tests: Schema.Array(TestHistory),
	/** Tests that matched before any `maxTests` cap; more than `tests.length` means the list was truncated. */
	totalTests: Schema.optionalKey(Schema.Finite),
}).annotate({ identifier: "HistoryRecord" });
/** @public */
export type HistoryRecord = typeof HistoryRecord.Type;
