/**
 * The `project` a read tool works on when the caller omits it (issue #873):
 * the only recorded one. With several, or none, the tool refuses and says
 * what to do. It never guesses, for instance the latest run's project, which
 * would answer about a project the caller did not mean.
 */

import { ToolRefusal } from "@effected/mcp-kit";
import { DataReader } from "@vitest-agent/engine";
import { Effect, Schema } from "effect";

/** The most project names a refusal lists. */
const LISTED_PROJECTS = 10;

/** The `project` parameter of a tool that resolves an omitted one through {@link resolveProject}. */
export const OptionalProject = Schema.optionalKey(Schema.String).annotate({
	description:
		"Project name. Omit it when only one project is recorded; with several, the refusal lists their names to pick from.",
});

/** `given` as it is, else the only project with a recorded run. */
export const resolveProject = (given: string | undefined): Effect.Effect<string, ToolRefusal, DataReader> =>
	Effect.gen(function* () {
		if (given !== undefined) return given;
		const reader = yield* DataReader;
		const runs = yield* reader.getRunsByProject().pipe(Effect.orDie);
		const newestFirst = [...runs].sort((a, b) => (b.lastRun ?? "").localeCompare(a.lastRun ?? ""));
		const projects = [...new Set(newestFirst.map((run) => run.project))];
		const [only] = projects;
		if (only === undefined) {
			return yield* Effect.fail(
				ToolRefusal.refuse("No project is recorded: no test run has been saved yet.", {
					hint: "Run tests first with run_tests, then retry.",
					suggestedTool: "run_tests",
				}),
			);
		}
		if (projects.length === 1) return only;
		const listed = projects.slice(0, LISTED_PROJECTS).join(", ");
		const rest = projects.length - LISTED_PROJECTS;
		return yield* Effect.fail(
			ToolRefusal.refuse(
				`Several projects are recorded, most recently run first: ${listed}${rest > 0 ? `, and ${rest} more` : ""}.`,
				{ hint: "Pass project with one of these names." },
			),
		);
	});
