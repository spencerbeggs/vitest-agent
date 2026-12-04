// `file_coverage` MCP tool — Schema-driven implementation.

import { ToolOutputSchema } from "@effected/mcp-kit";
import { DataReader } from "@vitest-agent/engine";
import { CoverageTotals, FileCoverageReport } from "@vitest-agent/sdk";
import { Effect, Option, Schema } from "effect";
import { Tool } from "effect/ai";
import { CoverageFreshness, CoverageSource, coverageProvenance } from "./_coverage-freshness.js";

const CoverageGlobalThresholds = Schema.Struct({
	statements: Schema.optional(Schema.Number),
	branches: Schema.optional(Schema.Number),
	functions: Schema.optional(Schema.Number),
	lines: Schema.optional(Schema.Number),
});

const FileCoverageMatched = Schema.Struct({
	dataAvailable: Schema.Literal(true),
	matched: Schema.Literal(true),
	filePath: Schema.String,
	report: FileCoverageReport,
	globalThresholds: CoverageGlobalThresholds,
	relatedTestFiles: Schema.Array(Schema.String),
	source: Schema.optional(CoverageSource),
	freshness: Schema.optional(CoverageFreshness),
}).annotate({ identifier: "FileCoverageMatched" });

const FileCoverageNoMatch = Schema.Struct({
	dataAvailable: Schema.Literal(true),
	matched: Schema.Literal(false),
	filePath: Schema.String,
	totals: CoverageTotals,
	relatedTestFiles: Schema.Array(Schema.String),
	source: Schema.optional(CoverageSource),
	freshness: Schema.optional(CoverageFreshness),
}).annotate({ identifier: "FileCoverageNoMatch" });

const FileCoverageAbsent = Schema.Struct({
	dataAvailable: Schema.Literal(false),
	filePath: Schema.String,
}).annotate({ identifier: "FileCoverageAbsent" });

/**
 * The `file_coverage` tool's success payload.
 *
 * @public
 */
export const FileCoverageResult = ToolOutputSchema.objectRooted(
	Schema.Union([FileCoverageMatched, FileCoverageNoMatch, FileCoverageAbsent]),
).annotate({
	identifier: "FileCoverageResult",
	title: "file_coverage result",
	description: "Per-file coverage with related tests. Discriminate on `dataAvailable` then on `matched`.",
});
/**
 * The decoded {@link FileCoverageResult}.
 *
 * @public
 */
export type FileCoverageResultType = Schema.Schema.Type<typeof FileCoverageResult>;

/**
 * The `file_coverage` tool's parameters.
 *
 * @public
 */
export const FileCoverageInput = Schema.Struct({
	filePath: Schema.String.annotate({ description: "Source file path to check coverage for" }),
	project: Schema.optionalKey(Schema.String).annotate({ description: "Project name" }),
	scope: Schema.optionalKey(Schema.String).annotate({
		description:
			"A scope key, as `test_history` lists them in `scopes[].key` and `run_tests` returns in `scope.key`: `all`, or `projects=<a>,<b>;tags=<expr>`. Default `all`, the whole workspace. Coverage of a project or tag slice is its own series.",
	}),
});
/**
 * The decoded {@link FileCoverageInput}.
 *
 * @public
 */
export type FileCoverageInputType = Schema.Schema.Type<typeof FileCoverageInput>;

/**
 * Handler for {@link fileCoverageTool}.
 *
 * @public
 */
export const handleFileCoverage = (
	input: FileCoverageInputType,
): Effect.Effect<FileCoverageResultType, never, DataReader> =>
	Effect.gen(function* () {
		const reader = yield* DataReader;
		const project = input.project ?? "default";
		const coverageOpt = yield* reader.getCoverage(project, input.scope);
		if (Option.isNone(coverageOpt)) {
			return { dataAvailable: false as const, filePath: input.filePath };
		}
		const coverage = coverageOpt.value;
		const normalizedPath = input.filePath.replace(/^\.\//, "");
		const match =
			coverage.lowCoverage.find((f) => f.file === normalizedPath) ??
			coverage.lowCoverage.find((f) => f.file.endsWith(normalizedPath) || normalizedPath.endsWith(f.file));
		const relatedTestFiles = yield* reader.getTestsForFile(normalizedPath);
		const sourceOpt = yield* reader.getCoverageSource(project, input.scope);
		const provenance = Option.isSome(sourceOpt)
			? yield* coverageProvenance(sourceOpt.value, match?.file ?? normalizedPath)
			: {};
		if (match) {
			return {
				dataAvailable: true as const,
				matched: true as const,
				filePath: normalizedPath,
				report: match,
				globalThresholds: coverage.thresholds.global,
				relatedTestFiles,
				...provenance,
			};
		}
		return {
			dataAvailable: true as const,
			matched: false as const,
			filePath: normalizedPath,
			totals: coverage.totals,
			relatedTestFiles,
			...provenance,
		};
	}).pipe(Effect.orDie);

/**
 * The Effect-native `file_coverage` tool.
 *
 * @public
 */
export const fileCoverageTool = Tool.make("file_coverage", {
	description:
		"Use when you need coverage for one source file: per-metric values, uncovered lines, and related tests. Returns a typed JSON object in structuredContent ({ dataAvailable, matched?, filePath, report?, totals?, relatedTestFiles[], source, freshness }). Coverage is an opt-in run, so the numbers can be old: `source` names the run they came from (time, age, commit, scope), and `freshness.status` is `stale` when this file changed after it. Refresh a stale result with `run_tests` and `coverage: true` before acting on the uncovered lines.",
	parameters: FileCoverageInput,
	success: FileCoverageResult,
	dependencies: [DataReader],
})
	.annotate(Tool.Title, "File coverage")
	.annotate(Tool.Readonly, true)
	.annotate(Tool.Destructive, false)
	.annotate(Tool.OpenWorld, false)
	.annotate(Tool.Idempotent, true);
