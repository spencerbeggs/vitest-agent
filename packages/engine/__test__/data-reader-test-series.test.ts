/**
 * getTestSeriesStats on DataReaderLive (issue 803): per-test duration and
 * outcome statistics from `test_history`, with the tags of each test's
 * newest recorded result.
 */

import * as NodeServices from "@effect/platform-node/NodeServices";
import { layer as sqliteClientLayer } from "@effect/sql-sqlite-node/SqliteClient";
import * as SqliteMigrator from "@effect/sql-sqlite-node/SqliteMigrator";
import { RunRetentionPolicy } from "@vitest-agent/sdk";
import { Effect, Layer } from "effect";
import type { SqlClient } from "effect/sql/SqlClient";
import { describe, expect, it } from "vitest";
import { DataReaderLive } from "../src/layers/DataReaderLive.js";
import { DataStoreLive } from "../src/layers/DataStoreLive.js";
import { PROJECT_MIGRATIONS } from "../src/migrations/index.js";
import { DataReader } from "../src/services/DataReader.js";
import { DataStore } from "../src/services/DataStore.js";

const makeLayer = () => {
	const SqliteLayer = sqliteClientLayer({ filename: ":memory:" });
	const PlatformLayer = NodeServices.layer;
	const MigratorLayer = SqliteMigrator.layer({
		loader: SqliteMigrator.fromRecord(PROJECT_MIGRATIONS as never),
	}).pipe(Layer.provide(Layer.merge(SqliteLayer, PlatformLayer)));
	return Layer.mergeAll(
		DataStoreLive.pipe(Layer.provide(SqliteLayer)),
		DataReaderLive.pipe(Layer.provide(SqliteLayer)),
		MigratorLayer,
		SqliteLayer,
		PlatformLayer,
	);
};

const run = <A, E>(effect: Effect.Effect<A, E, DataStore | DataReader | SqlClient>) =>
	Effect.runPromise(Effect.provide(effect, makeLayer()));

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

const MODULE = "src/a.test.ts";

/** One run of `project` holding the given tests, each also written to history. */
const seedRun = (
	project: string,
	day: number,
	tests: ReadonlyArray<{
		fullName: string;
		state: "passed" | "failed";
		duration: number;
		tags?: string[];
		retryCount?: number;
	}>,
) =>
	Effect.gen(function* () {
		const store = yield* DataStore;
		const timestamp = `2026-06-0${day}T00:00:00.000Z`;
		yield* store.writeSettings("series-hash", settingsInput, {});
		const runId = yield* store.writeRun({
			invocationId: `series-${project}-${day}`,
			project,
			settingsHash: "series-hash",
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
		const fileId = yield* store.ensureFile(MODULE);
		const [moduleId] = yield* store.writeModules(runId, [
			{ fileId, relativeModuleId: MODULE, state: "passed", duration: 10 },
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
			yield* store.writeHistory(
				project,
				t.fullName,
				MODULE,
				runId,
				timestamp,
				t.state,
				t.duration,
				false,
				t.retryCount ?? 0,
				null,
			);
		}
		return runId;
	});

describe("getTestSeriesStats", () => {
	it("returns nothing for an empty database", async () => {
		const result = await run(Effect.flatMap(DataReader, (reader) => reader.getTestSeriesStats()));
		expect(result).toEqual([]);
	});

	it("folds each test's history into durations, outcomes and its newest tags", async () => {
		const result = await run(
			Effect.gen(function* () {
				yield* seedRun("app", 1, [
					{ fullName: "slow", state: "passed", duration: 2000 },
					{ fullName: "wobbly", state: "passed", duration: 5 },
				]);
				yield* seedRun("app", 2, [
					{ fullName: "slow", state: "passed", duration: 4000 },
					{ fullName: "wobbly", state: "failed", duration: 6 },
				]);
				yield* seedRun("app", 3, [
					{ fullName: "slow", state: "passed", duration: 3000, tags: ["slow", "e2e"] },
					{ fullName: "wobbly", state: "passed", duration: 7, retryCount: 1 },
				]);
				const reader = yield* DataReader;
				return yield* reader.getTestSeriesStats({ project: "app" });
			}),
		);

		expect(result.map((s) => s.fullName)).toEqual(["slow", "wobbly"]);
		const [slow, wobbly] = result;
		expect(slow).toMatchObject({
			project: "app",
			modulePath: MODULE,
			runs: 3,
			timedRuns: 3,
			medianMs: 3000,
			maxMs: 4000,
			passCount: 3,
			failCount: 0,
			oscillates: false,
			lastTimestamp: "2026-06-03T00:00:00.000Z",
		});
		// Tags come from the newest result, not from an older untagged one.
		expect(slow.tags).toEqual(["e2e", "slow"]);
		expect(wobbly).toMatchObject({ passCount: 2, failCount: 1, retriedCount: 1, oscillates: true });
		expect(wobbly.tags).toEqual([]);
	});

	it("narrows to one project and keeps projects apart", async () => {
		const { all, one } = await run(
			Effect.gen(function* () {
				yield* seedRun("app", 1, [{ fullName: "shared", state: "passed", duration: 10 }]);
				yield* seedRun("lib", 1, [{ fullName: "shared", state: "passed", duration: 900, tags: ["slow"] }]);
				const reader = yield* DataReader;
				return {
					all: yield* reader.getTestSeriesStats(),
					one: yield* reader.getTestSeriesStats({ project: "lib" }),
				};
			}),
		);
		expect(all.map((s) => [s.project, s.medianMs, s.tags])).toEqual([
			["app", 10, []],
			["lib", 900, ["slow"]],
		]);
		expect(one.map((s) => s.project)).toEqual(["lib"]);
	});

	it("reports unknown tags for a test whose newest run was pruned", async () => {
		const result = await run(
			Effect.gen(function* () {
				yield* seedRun("app", 1, [{ fullName: "old", state: "passed", duration: 10, tags: ["slow"] }]);
				yield* seedRun("app", 2, [{ fullName: "current", state: "passed", duration: 10, tags: ["slow"] }]);
				const store = yield* DataStore;
				const pruned = yield* store.pruneRuns(new RunRetentionPolicy({ keepRuns: 1 }));
				expect(pruned.prunedRuns).toBe(1);
				const reader = yield* DataReader;
				return yield* reader.getTestSeriesStats();
			}),
		);
		expect(result.map((s) => [s.fullName, s.tags])).toEqual([
			["current", ["slow"]],
			["old", null],
		]);
	});
});
