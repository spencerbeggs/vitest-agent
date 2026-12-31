/**
 * Issue #873: `project` is optional on `test_errors`, `test_history` and
 * `test_trends`. Omitted, it resolves to the only recorded project; with
 * several, or none, the tool refuses and says what to do. It never guesses
 * the latest run's project.
 */

import { DataStore } from "@vitest-agent/engine";
import { Effect } from "effect";
import { describe, expect, it } from "vitest";
import { makeHarness } from "./utils/harness.js";

interface CallToolResult {
	isError?: boolean;
	structuredContent?: { project?: string };
	content: Array<{ text?: string }>;
}

/** One passing run per name, each a minute newer than the one before. */
const seedRuns = (projects: ReadonlyArray<string>) =>
	Effect.gen(function* () {
		const store = yield* DataStore;
		yield* store.writeSettings("hash", { vitestVersion: "5.1.0", pool: "forks", coverageProvider: "v8" }, {});
		for (const [index, project] of projects.entries()) {
			yield* store.writeRun({
				invocationId: `inv-${index}`,
				project,
				settingsHash: "hash",
				timestamp: `2026-03-25T10:${String(index).padStart(2, "0")}:00.000Z`,
				commitSha: null,
				branch: null,
				reason: "passed",
				duration: 1,
				total: 1,
				passed: 1,
				failed: 0,
				skipped: 0,
				scoped: false,
			});
		}
	}).pipe(Effect.orDie);

const call = (tool: string, projects: ReadonlyArray<string>): Promise<CallToolResult> =>
	Effect.runPromise(
		Effect.scoped(
			Effect.gen(function* () {
				const harness = yield* makeHarness({ seed: seedRuns(projects) });
				yield* harness.initialize();
				return (yield* harness.callTool(tool, {})) as CallToolResult;
			}),
		),
	);

describe.each(["test_errors", "test_history", "test_trends"])("%s without a project", (tool) => {
	it("should read the only recorded project and echo it", async () => {
		const result = await call(tool, ["only-one"]);

		expect(result.isError).not.toBe(true);
		expect(result.structuredContent?.project).toBe("only-one");
	});

	it("should refuse, listing the projects most recently run first, when several are recorded", async () => {
		const result = await call(tool, ["oldest", "middle", "newest"]);

		expect(result.isError).toBe(true);
		expect(result.content[0]?.text).toContain("newest, middle, oldest");
	});

	it("should name ten projects and count the rest when many are recorded", async () => {
		const projects = Array.from({ length: 12 }, (_, i) => `p${String(i).padStart(2, "0")}`);

		const result = await call(tool, projects);

		expect(result.isError).toBe(true);
		expect(result.content[0]?.text).toContain("p11, p10, p09, p08, p07, p06, p05, p04, p03, p02, and 2 more");
		expect(result.content[0]?.text).not.toContain("p01");
	});

	it("should refuse and say to run tests first when no run is recorded", async () => {
		const result = await call(tool, []);

		expect(result.isError).toBe(true);
		expect(result.content[0]?.text).toMatch(/run tests first/i);
		expect(result.content[0]?.text).toContain("run_tests");
	});
});
