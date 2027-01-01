// `test_trends` MCP tool — Schema-driven implementation.
//
// Wraps the existing `TrendRecord` Schema in a result envelope that
// carries the project name and a `dataAvailable` flag, so callers
// can distinguish "no trend data yet" from "data plus rendering"
// without parsing prose.

import { ToolOutputSchema, ToolRefusal } from "@effected/mcp-kit";
import { DataReader } from "@vitest-agent/engine";
import { TrendRecord, WHOLE_SCOPE_KEY } from "@vitest-agent/sdk";
import { Effect, Option, Schema } from "effect";
import { Tool } from "effect/ai";
import { OptionalProject, resolveProject } from "./_resolve-project.js";

const CoverageScopeRow = Schema.Struct({
	key: Schema.String,
	entries: Schema.Finite.annotate({ description: "Trend entries recorded in this scope." }),
	lastRun: Schema.String,
}).annotate({ identifier: "TestTrendsScopeRow" });

const scopeFields = {
	scope: Schema.String.annotate({ description: "The scope key this answer is for; `all` is the whole workspace." }),
	scopes: Schema.Array(CoverageScopeRow).annotate({
		description:
			"Every scope the project has a coverage trend in, newest first. Pass a `key` back as `scope` to read that series.",
	}),
};

const TrendsAvailable = Schema.Struct({
	dataAvailable: Schema.Literal(true).annotate({
		description: "Discriminant — `true` when at least one trend entry exists for the project.",
	}),
	project: Schema.String,
	...scopeFields,
	trends: TrendRecord.annotate({
		description: "Trend entries oldest-first; the latest entry drives `direction` and the headline metrics.",
	}),
}).annotate({ identifier: "TestTrendsAvailable" });

const TrendsAbsent = Schema.Struct({
	dataAvailable: Schema.Literal(false).annotate({
		description: "Discriminant — `false` when the project has no trend entry in this scope.",
	}),
	project: Schema.String,
	...scopeFields,
}).annotate({ identifier: "TestTrendsAbsent" });

/**
 * The `test_trends` tool's success payload.
 *
 * @public
 */
export const TestTrendsResult = ToolOutputSchema.objectRooted(Schema.Union([TrendsAvailable, TrendsAbsent])).annotate({
	identifier: "TestTrendsResult",
	title: "test_trends result",
	description:
		"Coverage trend record of one project in one scope. Discriminate on `dataAvailable` to handle the cold-start case.",
});
/**
 * The decoded {@link TestTrendsResult}.
 *
 * @public
 */
export type TestTrendsResultType = Schema.Schema.Type<typeof TestTrendsResult>;

/**
 * The `test_trends` tool's parameters.
 *
 * @public
 */
export const TestTrendsInput = Schema.Struct({
	project: OptionalProject,
	limit: Schema.optionalKey(Schema.Finite).annotate({ description: "Max number of trend entries to return" }),
	scope: Schema.optionalKey(Schema.String).annotate({
		description:
			"A scope key, as `test_history` lists them in `scopes[].key` and `run_tests` returns in `scope.key`: `all`, or `projects=<a>,<b>;tags=<expr>`. Default `all`, the whole workspace. Coverage of a project or tag slice is its own series.",
	}),
});
/**
 * The decoded {@link TestTrendsInput}.
 *
 * @public
 */
export type TestTrendsInputType = Schema.Schema.Type<typeof TestTrendsInput>;

/**
 * Handler for {@link testTrendsTool}.
 *
 * @public
 */
export const handleTestTrends = (
	input: TestTrendsInputType,
): Effect.Effect<TestTrendsResultType, ToolRefusal, DataReader> =>
	Effect.flatMap(resolveProject(input.project), (project) =>
		Effect.gen(function* () {
			const reader = yield* DataReader;
			const scope = input.scope ?? WHOLE_SCOPE_KEY;
			const trendsOpt = yield* reader.getTrends(project, input.limit, scope);
			const scopes = yield* reader.getCoverageScopes(project);
			if (Option.isNone(trendsOpt) || trendsOpt.value.entries.length === 0) {
				return { dataAvailable: false as const, project, scope, scopes };
			}
			return {
				dataAvailable: true as const,
				project,
				scope,
				scopes,
				trends: trendsOpt.value,
			};
		}).pipe(Effect.orDie),
	);

/**
 * The Effect-native `test_trends` tool.
 *
 * @public
 */
export const testTrendsTool = Tool.make("test_trends", {
	description:
		"Use when you want to see whether a project's coverage is trending up or down over time. A trend is one project in one scope: the whole workspace by default, or the project or tag slice whose key you pass as `scope`. Returns a typed JSON object in structuredContent ({ dataAvailable, project, scope, scopes, trends? }).",
	parameters: TestTrendsInput,
	success: TestTrendsResult,
	failure: ToolRefusal,
	dependencies: [DataReader],
})
	.annotate(Tool.Title, "Test trends")
	.annotate(Tool.Readonly, true)
	.annotate(Tool.Destructive, false)
	.annotate(Tool.OpenWorld, false)
	.annotate(Tool.Idempotent, true);
