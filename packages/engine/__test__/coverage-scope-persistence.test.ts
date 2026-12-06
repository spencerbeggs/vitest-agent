// Issue 807: coverage is recorded per scope. A project or tag slice has its
// own trend series, baseline and per-file rows, and the whole-workspace
// series is what every read answers from unless it names another scope.

import { RunRetentionPolicy, makeRunScope } from "@vitest-agent/sdk";
import { Effect, Option } from "effect";
import { SqlClient } from "effect/sql/SqlClient";
import { describe, expect, it } from "vitest";
import { DataReader } from "../src/services/DataReader.js";
import type { TestRunInput } from "../src/services/DataStore.js";
import { DataStore } from "../src/services/DataStore.js";
import { makeTestLayer } from "../src/testing/layers.js";

const run = <A, E>(effect: Effect.Effect<A, E, DataStore | DataReader | SqlClient>) =>
	Effect.runPromise(Effect.provide(effect, makeTestLayer(":memory:")));

const SLICE = makeRunScope({ tags: ["!e2e"] });
const WHOLE = makeRunScope();

const runInput = (invocationId: string, timestamp: string, scope = WHOLE): TestRunInput => ({
	invocationId,
	timestamp,
	project: "app",
	settingsHash: "h",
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

const entry = (timestamp: string, pct: number) => ({
	timestamp,
	coverage: { lines: pct, functions: pct, branches: pct, statements: pct },
	delta: { lines: 0, functions: 0, branches: 0, statements: 0 },
	direction: "stable" as const,
});

/** One coverage run: the run row, its trend entry, and one low file. */
const coverageRun = (invocationId: string, day: number, pct: number, scope = WHOLE) =>
	Effect.gen(function* () {
		const store = yield* DataStore;
		const timestamp = `2026-01-0${day}T00:00:00.000Z`;
		const runId = yield* store.writeRun(runInput(invocationId, timestamp, scope));
		const fileId = yield* store.ensureFile(`src/${invocationId}.ts`);
		yield* store.writeCoverage(
			runId,
			[{ fileId, statements: pct, branches: pct, functions: pct, lines: pct, uncoveredLines: "1-2" }],
			scope.key,
		);
		yield* store.writeTrends("app", runId, entry(timestamp, pct), scope.key);
		return runId;
	});

const seed = Effect.gen(function* () {
	const store = yield* DataStore;
	yield* store.writeSettings("h", { vitestVersion: "5.1.1" }, {});
	yield* coverageRun("whole-1", 1, 80);
	yield* coverageRun("slice-1", 2, 40, SLICE);
	yield* coverageRun("slice-2", 3, 45, SLICE);
	return store;
});

describe("coverage per scope", () => {
	it("keeps one trend series per scope, the whole workspace's by default", async () => {
		const { whole, slice, missing, scopes } = await run(
			Effect.gen(function* () {
				yield* seed;
				const reader = yield* DataReader;
				return {
					whole: Option.getOrThrow(yield* reader.getTrends("app")),
					slice: Option.getOrThrow(yield* reader.getTrends("app", undefined, SLICE.key)),
					missing: yield* reader.getTrends("app", undefined, "tags=int"),
					scopes: yield* reader.getCoverageScopes("app"),
				};
			}),
		);
		expect(whole.entries.map((e) => e.coverage.lines)).toEqual([80]);
		expect(slice.entries.map((e) => e.coverage.lines)).toEqual([40, 45]);
		expect(slice.entries[1]?.delta.lines).toBe(5);
		expect(Option.isNone(missing)).toBe(true);
		expect(scopes).toEqual([
			{ key: SLICE.key, entries: 2, lastRun: "2026-01-03T00:00:00.000Z" },
			{ key: "all", entries: 1, lastRun: "2026-01-01T00:00:00.000Z" },
		]);
	});

	it("answers getCoverage from the newest coverage run of the scope asked for", async () => {
		const { whole, slice, missing } = await run(
			Effect.gen(function* () {
				yield* seed;
				const reader = yield* DataReader;
				return {
					whole: Option.getOrThrow(yield* reader.getCoverage("app")),
					slice: Option.getOrThrow(yield* reader.getCoverage("app", SLICE.key)),
					missing: yield* reader.getCoverage("app", "tags=int"),
				};
			}),
		);
		// The slice ran later; the whole-workspace read is not disturbed by it.
		expect(whole.totals.lines).toBe(80);
		expect(whole.lowCoverageFiles).toEqual(["src/whole-1.ts"]);
		expect(whole.scoped).toBe(false);
		expect(slice.totals.lines).toBe(45);
		expect(slice.lowCoverageFiles).toEqual(["src/slice-2.ts"]);
		expect(slice.scoped).toBe(true);
		expect(Option.isNone(missing)).toBe(true);
	});

	it("ratchets a baseline per scope", async () => {
		const { whole, slice, missing } = await run(
			Effect.gen(function* () {
				const store = yield* seed;
				const reader = yield* DataReader;
				yield* store.writeBaselines({ updatedAt: "t1", global: { lines: 80 }, patterns: [] });
				yield* store.writeBaselines({ updatedAt: "t2", global: { lines: 40 }, patterns: [] }, SLICE.key);
				yield* store.writeBaselines({ updatedAt: "t3", global: { lines: 45 }, patterns: [] }, SLICE.key);
				return {
					whole: Option.getOrThrow(yield* reader.getBaselines("__global__")),
					slice: Option.getOrThrow(yield* reader.getBaselines("__global__", SLICE.key)),
					missing: yield* reader.getBaselines("__global__", "tags=int"),
				};
			}),
		);
		expect(whole.global).toEqual({ lines: 80 });
		expect(slice.global).toEqual({ lines: 45 });
		expect(Option.isNone(missing)).toBe(true);
	});

	it("stamps per-file rows with the scope key, the whole scope when none is given", async () => {
		const rows = await run(
			Effect.gen(function* () {
				const store = yield* seed;
				const sql = yield* SqlClient;
				const runId = yield* store.writeRun(runInput("plain", "2026-01-04T00:00:00.000Z"));
				const fileId = yield* store.ensureFile("src/plain.ts");
				yield* store.writeCoverage(runId, [{ fileId, statements: 1, branches: 1, functions: 1, lines: 1 }]);
				return yield* sql<{ path: string; scope_key: string }>`
					SELECT f.path, fc.scope_key FROM file_coverage fc JOIN files f ON f.id = fc.file_id ORDER BY fc.id`;
			}),
		);
		expect(rows).toEqual([
			{ path: "src/whole-1.ts", scope_key: "all" },
			{ path: "src/slice-1.ts", scope_key: SLICE.key },
			{ path: "src/slice-2.ts", scope_key: SLICE.key },
			{ path: "src/plain.ts", scope_key: "all" },
		]);
	});

	it("keeps each scope's newest coverage run through retention", async () => {
		const kept = await run(
			Effect.gen(function* () {
				const store = yield* seed;
				const sql = yield* SqlClient;
				// Plain runs push every coverage run out of a one-run window.
				yield* store.writeRun(runInput("plain-1", "2026-01-05T00:00:00.000Z"));
				yield* store.writeRun(runInput("plain-2", "2026-01-06T00:00:00.000Z"));
				yield* store.pruneRuns(RunRetentionPolicy.make({ keepRuns: 1 }));
				return yield* sql<{ invocation_id: string }>`SELECT invocation_id FROM test_runs ORDER BY id`;
			}),
		);
		expect(kept.map((r) => r.invocation_id)).toEqual(["whole-1", "slice-2", "plain-2"]);
	});
});

describe("coverage source (issue 809)", () => {
	it("names the run a coverage read answers from, per scope", async () => {
		const { whole, slice, missing, newestRunId } = await run(
			Effect.gen(function* () {
				const store = yield* seed;
				// A plain run after the coverage runs: the read still answers
				// from the coverage run.
				const newestRunId = yield* store.writeRun({
					...runInput("plain", "2026-01-09T00:00:00.000Z"),
					gitCommitSha: "bbb",
				});
				const reader = yield* DataReader;
				return {
					whole: yield* reader.getCoverageSource("app"),
					slice: yield* reader.getCoverageSource("app", SLICE.key),
					missing: yield* reader.getCoverageSource("app", "projects=other"),
					newestRunId,
				};
			}),
		);
		const wholeSource = Option.getOrThrow(whole);
		expect(wholeSource.runId).not.toBe(newestRunId);
		expect(wholeSource).toMatchObject({
			timestamp: "2026-01-01T00:00:00.000Z",
			scopeKey: "all",
			commitSha: null,
			worktreeDir: null,
			dirty: null,
		});
		expect(Option.getOrThrow(slice)).toMatchObject({ timestamp: "2026-01-03T00:00:00.000Z", scopeKey: SLICE.key });
		expect(Option.isNone(missing)).toBe(true);
	});

	it("carries the checkout the run was recorded in", async () => {
		const source = await run(
			Effect.gen(function* () {
				const store = yield* DataStore;
				yield* store.writeSettings("h", { vitestVersion: "5.1.1" }, {});
				const timestamp = "2026-01-05T00:00:00.000Z";
				const runId = yield* store.writeRun({
					...runInput("git", timestamp),
					gitCommitSha: "abc123",
					gitBranch: "main",
					gitDirty: true,
					gitWorktreeDir: "/repo",
				});
				yield* store.writeTrends("app", runId, entry(timestamp, 90), WHOLE.key);
				return yield* (yield* DataReader).getCoverageSource("app");
			}),
		);
		expect(Option.getOrThrow(source)).toMatchObject({
			commitSha: "abc123",
			branch: "main",
			dirty: true,
			worktreeDir: "/repo",
		});
	});
});
