// `test_status` MCP tool — Schema-driven implementation.

import { ToolOutputSchema } from "@effected/mcp-kit";
import { DataReader } from "@vitest-agent/engine";
import { CacheManifestEntry, ModuleCacheStat, RunScope, StrayOutput } from "@vitest-agent/sdk";
import { Effect, Option, Schema } from "effect";
import { Tool } from "effect/ai";

/**
 * A manifest entry plus the project's latest-run stray output (issue 578),
 * present only when that run recorded any. Derived from the sdk entry's
 * fields so the two cannot drift.
 */
const StatusEntry = Schema.Struct({
	...CacheManifestEntry.fields,
	strayOutput: Schema.optionalKey(StrayOutput).annotate({
		description:
			"Output the latest run wrote straight to the terminal past Vitest's console capture (a test or a child process with inherited stdio). Absent when it recorded none.",
	}),
	moduleCache: Schema.optionalKey(ModuleCacheStat).annotate({
		description:
			"How well Vitest's fs module cache served the project's latest run: whether it was on, the time spent transforming modules and its share of tracked time, and the cache entries written (misses saved). Exact hit counts are not available. Absent when the run recorded none.",
	}),
	scope: Schema.optionalKey(RunScope).annotate({
		description:
			"What the project's latest run was asked to cover: the project filter and tag expression (`key`), and whether a narrower filter made it not `repeatable`. A status from a run that is not the whole suite (`key` other than `all`, or `repeatable: false`) covers only that slice. Absent on a partial run recorded before scopes existed.",
	}),
}).annotate({ identifier: "TestStatusEntry" });

const StatusAvailable = Schema.Struct({
	dataAvailable: Schema.Literal(true).annotate({
		description: "Discriminant — `true` when at least one project entry exists in the manifest.",
	}),
	manifestUpdatedAt: Schema.String,
	projectFilter: Schema.optional(Schema.String).annotate({
		description: "Echo of the optional `project` filter.",
	}),
	entries: Schema.Array(StatusEntry).annotate({
		description: "Per-project last-run summary rows. Filtered by `projectFilter` when set.",
	}),
}).annotate({ identifier: "TestStatusAvailable" });

const StatusAbsent = Schema.Struct({
	dataAvailable: Schema.Literal(false).annotate({
		description: "Discriminant — `false` when no manifest exists or the project filter matched nothing.",
	}),
	projectFilter: Schema.optional(Schema.String),
	reason: Schema.Literals(["no_manifest", "project_filter_empty"]),
}).annotate({ identifier: "TestStatusAbsent" });

/**
 * The `test_status` tool's success payload.
 *
 * @public
 */
export const TestStatusResult = ToolOutputSchema.objectRooted(Schema.Union([StatusAvailable, StatusAbsent])).annotate({
	identifier: "TestStatusResult",
	title: "test_status result",
	description: "Per-project last-run summary. Discriminate on `dataAvailable` for cold-start handling.",
});
/**
 * The decoded {@link TestStatusResult}.
 *
 * @public
 */
export type TestStatusResultType = Schema.Schema.Type<typeof TestStatusResult>;

/**
 * The `test_status` tool's parameters.
 *
 * @public
 */
export const TestStatusInput = Schema.Struct({
	project: Schema.optionalKey(Schema.String).annotate({ description: "Filter to a specific project" }),
});
/**
 * The decoded {@link TestStatusInput}.
 *
 * @public
 */
export type TestStatusInputType = Schema.Schema.Type<typeof TestStatusInput>;

/**
 * Handler for {@link testStatusTool}: the single implementation of the
 * tool.
 *
 * @public
 */
export const handleTestStatus = (input: TestStatusInputType): Effect.Effect<TestStatusResultType, never, DataReader> =>
	Effect.gen(function* () {
		const reader = yield* DataReader;
		const manifestOpt = yield* reader.getManifest();
		if (Option.isNone(manifestOpt)) {
			return {
				dataAvailable: false as const,
				reason: "no_manifest" as const,
				...(input.project !== undefined && { projectFilter: input.project }),
			};
		}
		const manifest = manifestOpt.value;
		const summaries = yield* reader.getRunsByProject();
		const strayByProject = new Map(summaries.map((summary) => [summary.project, summary.strayOutput] as const));
		const cacheByProject = new Map(summaries.map((summary) => [summary.project, summary.moduleCache] as const));
		const scopeByProject = new Map(summaries.map((summary) => [summary.project, summary.scope] as const));
		const entries = (
			input.project === undefined ? manifest.projects : manifest.projects.filter((e) => e.project === input.project)
		).map((entry) => {
			const strayOutput = strayByProject.get(entry.project) ?? null;
			const moduleCache = cacheByProject.get(entry.project) ?? null;
			const scope = scopeByProject.get(entry.project) ?? null;
			return {
				...entry,
				...(strayOutput !== null && { strayOutput }),
				...(moduleCache !== null && { moduleCache }),
				...(scope !== null && { scope }),
			};
		});
		if (entries.length === 0) {
			return {
				dataAvailable: false as const,
				reason: "project_filter_empty" as const,
				...(input.project !== undefined && { projectFilter: input.project }),
			};
		}
		return {
			dataAvailable: true as const,
			manifestUpdatedAt: manifest.updatedAt,
			...(input.project !== undefined && { projectFilter: input.project }),
			entries,
		};
	}).pipe(Effect.orDie);

/**
 * The Effect-native `test_status` tool.
 *
 * @public
 */
export const testStatusTool = Tool.make("test_status", {
	description:
		"Use when you need each project's current pass/fail state from the most recent run. Returns a typed JSON object in structuredContent ({ dataAvailable, manifestUpdatedAt, projectFilter?, entries[] } or absent variant); an entry carries strayOutput when the project's latest run wrote straight to the terminal, and moduleCache (fs module cache on/off, transform time and share, modules written) when it recorded one.",
	parameters: TestStatusInput,
	success: TestStatusResult,
	dependencies: [DataReader],
})
	.annotate(Tool.Title, "Test status")
	.annotate(Tool.Readonly, true)
	.annotate(Tool.Destructive, false)
	.annotate(Tool.OpenWorld, false)
	.annotate(Tool.Idempotent, true);
