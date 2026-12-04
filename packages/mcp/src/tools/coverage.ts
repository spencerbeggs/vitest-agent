// `test_coverage` MCP tool — Schema-driven implementation.

import { ToolOutputSchema } from "@effected/mcp-kit";
import { DataReader } from "@vitest-agent/engine";
import {
	CoverageRegression,
	CoverageReport,
	CoverageVerdict,
	coverageRegression,
	coverageVerdict,
} from "@vitest-agent/sdk";
import { Effect, Option, Schema } from "effect";
import { Tool } from "effect/ai";
import { CoverageFreshness, CoverageSource, coverageProvenance } from "./_coverage-freshness.js";

const CoverageAvailable = Schema.Struct({
	dataAvailable: Schema.Literal(true),
	project: Schema.String,
	coverage: CoverageReport,
	verdict: CoverageVerdict,
	baseline: CoverageRegression,
	source: Schema.optional(CoverageSource),
	freshness: Schema.optional(CoverageFreshness),
}).annotate({ identifier: "TestCoverageAvailable" });

const CoverageAbsent = Schema.Struct({
	dataAvailable: Schema.Literal(false),
	project: Schema.String,
}).annotate({ identifier: "TestCoverageAbsent" });

/**
 * The `test_coverage` tool's success payload.
 *
 * @public
 */
export const TestCoverageResult = ToolOutputSchema.objectRooted(
	Schema.Union([CoverageAvailable, CoverageAbsent]),
).annotate({
	identifier: "TestCoverageResult",
	title: "test_coverage result",
	description: "Per-project coverage report. Discriminate on `dataAvailable` for cold-start handling.",
});
/**
 * The decoded {@link TestCoverageResult}.
 *
 * @public
 */
export type TestCoverageResultType = Schema.Schema.Type<typeof TestCoverageResult>;

/**
 * The `test_coverage` tool's parameters.
 *
 * @public
 */
export const TestCoverageInput = Schema.Struct({
	project: Schema.optionalKey(Schema.String).annotate({ description: "Project name" }),
	scope: Schema.optionalKey(Schema.String).annotate({
		description:
			"A scope key, as `test_history` lists them in `scopes[].key` and `run_tests` returns in `scope.key`: `all`, or `projects=<a>,<b>;tags=<expr>`. Default `all`, the whole workspace. Coverage of a project or tag slice is its own series.",
	}),
});
/**
 * The decoded {@link TestCoverageInput}.
 *
 * @public
 */
export type TestCoverageInputType = Schema.Schema.Type<typeof TestCoverageInput>;

/**
 * Handler for {@link testCoverageTool}.
 *
 * @public
 */
export const handleTestCoverage = (
	input: TestCoverageInputType,
): Effect.Effect<TestCoverageResultType, never, DataReader> =>
	Effect.gen(function* () {
		const reader = yield* DataReader;
		const project = input.project ?? "default";
		const coverageOpt = yield* reader.getCoverage(project, input.scope);
		if (Option.isNone(coverageOpt)) {
			return { dataAvailable: false as const, project };
		}
		const sourceOpt = yield* reader.getCoverageSource(project, input.scope);
		const provenance = Option.isSome(sourceOpt) ? yield* coverageProvenance(sourceOpt.value) : {};
		return {
			dataAvailable: true as const,
			project,
			coverage: coverageOpt.value,
			verdict: coverageVerdict(coverageOpt.value),
			baseline: coverageRegression(coverageOpt.value),
			...provenance,
		};
	}).pipe(Effect.orDie);

/**
 * The Effect-native `test_coverage` tool.
 *
 * @public
 */
export const testCoverageTool = Tool.make("test_coverage", {
	description:
		"Use when coverage drops and you need per-metric gap analysis against targets and any thresholds. Returns a typed JSON object in structuredContent ({ dataAvailable, project, coverage, verdict, baseline, source, freshness } or absent variant). `verdict` is the coverage judged against coverageTargets: a signal, apart from the test result. `baseline` is the coverage judged against the highest totals this scope has recorded: `regressed` when a total fell below it. Coverage is an opt-in run, so the numbers can be old: `source` names the run they came from (time, age, commit, scope), and `freshness.status` is `stale` when source files changed after it. Refresh a stale result with `run_tests` and `coverage: true` before acting on it.",
	parameters: TestCoverageInput,
	success: TestCoverageResult,
	dependencies: [DataReader],
})
	.annotate(Tool.Title, "Test coverage")
	.annotate(Tool.Readonly, true)
	.annotate(Tool.Destructive, false)
	.annotate(Tool.OpenWorld, false)
	.annotate(Tool.Idempotent, true);
