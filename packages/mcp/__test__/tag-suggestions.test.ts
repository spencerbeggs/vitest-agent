/**
 * The `tag_suggestions` MCP tool (issue 803): which tests the recorded
 * history says should gain or lose the slow and flaky tags.
 */

import { DataStore, ProjectDiscoveryTest } from "@vitest-agent/engine";
import { Effect, Layer, ManagedRuntime, Schema } from "effect";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { TagSuggestionsResultType } from "../src/tools/tag-suggestions.js";
import { TagSuggestionsResult } from "../src/tools/tag-suggestions.js";
import { makeCaller } from "./utils/caller.js";
import { DataStoreTestLayer } from "./utils/layers.js";

const TestLayer = Layer.mergeAll(DataStoreTestLayer, ProjectDiscoveryTest.layer([]));
const testRuntime = ManagedRuntime.make(TestLayer);
const caller = makeCaller(testRuntime);

afterAll(async () => {
	await testRuntime.dispose();
});

const settingsInput = {
	vitestVersion: "5.1.0",
	pool: "forks",
	environment: "node",
	testTimeout: 5000,
	hookTimeout: 10000,
	slowTestThreshold: 300,
	maxConcurrency: 5,
	maxWorkers: 4,
	isolate: true,
	bail: 0,
	globals: false,
	fileParallelism: true,
	sequenceSeed: 42,
	coverageProvider: "v8",
};

interface Seed {
	fullName: string;
	state: "passed" | "failed";
	duration: number;
	tags?: string[];
}

const seedRun = (project: string, day: number, modulePath: string, tests: ReadonlyArray<Seed>) =>
	Effect.gen(function* () {
		const store = yield* DataStore;
		const timestamp = `2026-06-0${day}T00:00:00.000Z`;
		yield* store.writeSettings("tag-sugg-hash", settingsInput, {});
		const runId = yield* store.writeRun({
			invocationId: `tag-sugg-${project}-${day}`,
			project,
			settingsHash: "tag-sugg-hash",
			timestamp,
			commitSha: "abc",
			branch: "main",
			reason: "passed" as const,
			duration: 100,
			total: tests.length,
			passed: tests.length,
			failed: 0,
			skipped: 0,
			scoped: false,
		});
		const fileId = yield* store.ensureFile(modulePath);
		const [moduleId] = yield* store.writeModules(runId, [
			{ fileId, relativeModuleId: modulePath, state: "passed", duration: 10 },
		]);
		yield* store.writeTestCases(
			moduleId,
			tests.map((t) => ({
				name: t.fullName,
				fullName: t.fullName,
				state: t.state,
				duration: t.duration,
				...(t.tags !== undefined && { tags: t.tags }),
			})),
		);
		for (const t of tests) {
			yield* store.writeHistory(project, t.fullName, modulePath, runId, timestamp, t.state, t.duration, false, 0, null);
		}
	});

describe("tag_suggestions", () => {
	it("says there is no data before any run is recorded", async () => {
		const result = (await caller("tag_suggestions", {})) as TagSuggestionsResultType;
		expect(result.hasData).toBe(false);
		expect(result.addSlow).toEqual([]);
		expect(result.project).toBeNull();
	});

	describe("with recorded history", () => {
		beforeAll(async () => {
			await testRuntime.runPromise(
				Effect.gen(function* () {
					for (const day of [1, 2, 3]) {
						yield* seedRun("app", day, "src/app.test.ts", [
							{ fullName: "boots the server", state: "passed", duration: 6000 + day },
							{ fullName: "renders", state: "passed", duration: 1500 },
							{ fullName: "adds", state: "passed", duration: 2 },
							{ fullName: "used to be slow", state: "passed", duration: 20, tags: ["slow"] },
							{ fullName: "wobbles", state: day === 2 ? "failed" : "passed", duration: 3 },
						]);
						yield* seedRun("lib", day, "src/lib.test.ts", [{ fullName: "crunches", state: "passed", duration: 3000 }]);
					}
				}),
			);
		});

		it("ranks untagged slow tests with their evidence", async () => {
			const result = (await caller("tag_suggestions", { project: "app" })) as TagSuggestionsResultType;
			expect(result.hasData).toBe(true);
			expect(result.project).toBe("app");
			expect(result.addSlow.map((t) => t.fullName)).toEqual(["boots the server", "renders"]);
			expect(result.addSlow[0]).toMatchObject({
				project: "app",
				modulePath: "src/app.test.ts",
				medianMs: 6002,
				maxMs: 6003,
				runs: 3,
				lastTimestamp: "2026-06-03T00:00:00.000Z",
			});
			expect(result.totals.addSlow).toBe(2);
		});

		it("reports the reverse and the flaky tests", async () => {
			const result = (await caller("tag_suggestions", { project: "app" })) as TagSuggestionsResultType;
			expect(result.removeSlow.map((t) => t.fullName)).toEqual(["used to be slow"]);
			expect(result.addFlaky).toEqual([
				expect.objectContaining({ fullName: "wobbles", passCount: 2, failCount: 1, runs: 3 }),
			]);
		});

		it("judges every project when none is named", async () => {
			const result = (await caller("tag_suggestions", {})) as TagSuggestionsResultType;
			expect(result.addSlow.map((t) => `${t.project}:${t.fullName}`)).toEqual([
				"app:boots the server",
				"lib:crunches",
				"app:renders",
			]);
		});

		it("applies the threshold, the tag name and the limit", async () => {
			const result = (await caller("tag_suggestions", {
				slowThresholdMs: 5000,
				slowFileThresholdMs: 7000,
				limit: 1,
			})) as TagSuggestionsResultType;
			expect(result.slowThresholdMs).toBe(5000);
			expect(result.addSlow.map((t) => t.fullName)).toEqual(["boots the server"]);
			expect(result.addSlowFiles).toEqual([
				expect.objectContaining({ project: "app", modulePath: "src/app.test.ts", untaggedCount: 4 }),
			]);
			const renamed = (await caller("tag_suggestions", { slowTag: "heavy", limit: 1 })) as TagSuggestionsResultType;
			expect(renamed.slowTag).toBe("heavy");
			expect(renamed.addSlow).toHaveLength(1);
			expect(renamed.totals.addSlow).toBe(3);
			expect(renamed.removeSlow).toEqual([]);
		});

		it("returns a payload the served schema accepts, with a note that nothing was edited", async () => {
			const result = (await caller("tag_suggestions", {})) as TagSuggestionsResultType;
			expect(() => Schema.decodeUnknownSync(TagSuggestionsResult)(result)).not.toThrow();
			expect(result.note).toContain("No test file was changed");
		});
	});
});
