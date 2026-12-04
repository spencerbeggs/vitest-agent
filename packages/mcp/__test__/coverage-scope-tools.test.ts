// Issue 807: the coverage read tools answer per scope. The whole workspace
// is the default; a project or tag slice is read by passing its scope key.

import { DataStore, ProjectDiscoveryTest } from "@vitest-agent/engine";
import type { RunScope } from "@vitest-agent/sdk";
import { makeRunScope } from "@vitest-agent/sdk";
import { Effect, Layer, ManagedRuntime } from "effect";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { makeCaller } from "./utils/caller.js";
import { DataStoreTestLayer } from "./utils/layers.js";

const testRuntime = ManagedRuntime.make(Layer.mergeAll(DataStoreTestLayer, ProjectDiscoveryTest.layer([])));
const call = makeCaller(testRuntime);

const WHOLE = makeRunScope();
const SLICE = makeRunScope({ tags: ["!e2e"] });

const coverageRun = (invocationId: string, timestamp: string, pct: number, scope: RunScope) =>
	Effect.gen(function* () {
		const store = yield* DataStore;
		const runId = yield* store.writeRun({
			invocationId,
			project: "app",
			settingsHash: "h",
			timestamp,
			commitSha: null,
			branch: null,
			reason: "passed",
			duration: 1,
			total: 1,
			passed: 1,
			failed: 0,
			skipped: 0,
			scoped: scope.key !== WHOLE.key,
			scope,
		});
		const fileId = yield* store.ensureFile("src/utils.ts");
		yield* store.writeCoverage(
			runId,
			[{ fileId, statements: pct, branches: pct, functions: pct, lines: pct, uncoveredLines: "1-2" }],
			scope.key,
		);
		yield* store.writeTrends(
			"app",
			runId,
			{
				timestamp,
				coverage: { lines: pct, functions: pct, branches: pct, statements: pct },
				delta: { lines: 0, functions: 0, branches: 0, statements: 0 },
				direction: "stable",
			},
			scope.key,
		);
	});

beforeAll(async () => {
	await testRuntime.runPromise(
		Effect.gen(function* () {
			const store = yield* DataStore;
			yield* store.writeSettings("h", { vitestVersion: "5.1.1" }, {});
			yield* store.writeTargets({ global: { lines: 90 }, perFile: false, patterns: [] });
			yield* coverageRun("whole", "2026-01-01T00:00:00.000Z", 80, WHOLE);
			yield* coverageRun("slice-1", "2026-01-02T00:00:00.000Z", 40, SLICE);
			yield* coverageRun("slice-2", "2026-01-03T00:00:00.000Z", 45, SLICE);
		}),
	);
});

afterAll(async () => {
	await testRuntime.dispose();
});

const SCOPES = [
	{ key: SLICE.key, entries: 2, lastRun: "2026-01-03T00:00:00.000Z" },
	{ key: "all", entries: 1, lastRun: "2026-01-01T00:00:00.000Z" },
];

describe("coverage tools per scope (issue #807)", () => {
	it("test_trends answers the whole workspace by default and lists every scope with a series", async () => {
		const result = await call("test_trends", { project: "app" });
		expect(result.scope).toBe("all");
		expect(result.scopes).toEqual(SCOPES);
		expect(result.dataAvailable).toBe(true);
		if (result.dataAvailable) expect(result.trends.entries.map((e) => e.coverage.lines)).toEqual([80]);
	});

	it("test_trends reads a slice's own series by its scope key", async () => {
		const result = await call("test_trends", { project: "app", scope: SLICE.key });
		expect(result.scope).toBe(SLICE.key);
		expect(result.dataAvailable).toBe(true);
		if (result.dataAvailable) expect(result.trends.entries.map((e) => e.coverage.lines)).toEqual([40, 45]);
	});

	it("test_trends says a scope has no series and still lists the ones that do", async () => {
		const result = await call("test_trends", { project: "app", scope: "tags=int" });
		expect(result).toEqual({ dataAvailable: false, project: "app", scope: "tags=int", scopes: SCOPES });
	});

	it("test_coverage is not disturbed by a later slice run, and judges only the whole workspace against targets", async () => {
		const whole = await call("test_coverage", { project: "app" });
		expect(whole.dataAvailable).toBe(true);
		if (whole.dataAvailable) {
			expect(whole.coverage.totals.lines).toBe(80);
			expect(whole.verdict.status).toBe("missed");
		}

		const slice = await call("test_coverage", { project: "app", scope: SLICE.key });
		expect(slice.dataAvailable).toBe(true);
		if (slice.dataAvailable) {
			expect(slice.coverage.totals.lines).toBe(45);
			expect(slice.verdict).toMatchObject({ status: "not-evaluated", reason: "scoped" });
		}

		const missing = await call("test_coverage", { project: "app", scope: "tags=int" });
		expect(missing.dataAvailable).toBe(false);
	});

	it("file_coverage reads a file's numbers from the scope asked for", async () => {
		const whole = await call("file_coverage", { filePath: "src/utils.ts", project: "app" });
		const slice = await call("file_coverage", { filePath: "src/utils.ts", project: "app", scope: SLICE.key });
		expect(whole.dataAvailable && whole.matched && whole.report.summary.lines).toBe(80);
		expect(slice.dataAvailable && slice.matched && slice.report.summary.lines).toBe(45);
	});
});
