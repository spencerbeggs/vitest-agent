// Issue 802: a run's scope persists on its `test_runs` row and reads back
// through `DataReader`, so two runs of the same projects and tag expression
// are recognizably the same scope, and history can be asked per scope.

import type { RunScope } from "@vitest-agent/sdk";
import { makeRunScope } from "@vitest-agent/sdk";
import { Effect, Option } from "effect";
import { SqlClient } from "effect/sql/SqlClient";
import { describe, expect, it } from "vitest";
import { DataReader } from "../src/services/DataReader.js";
import type { TestRunInput } from "../src/services/DataStore.js";
import { DataStore } from "../src/services/DataStore.js";
import { makeTestLayer } from "../src/testing/layers.js";

const run = <A, E>(effect: Effect.Effect<A, E, DataStore | DataReader | SqlClient>) =>
	Effect.runPromise(Effect.provide(effect, makeTestLayer(":memory:")));

const NOT_SLOW = makeRunScope({ tags: ["!slow"] });
const NOT_SLOW_ONE_FILE = makeRunScope({ tags: ["!slow"], filters: ["files"] });
const WHOLE = makeRunScope();

const runInput = (
	overrides: Partial<TestRunInput> & Pick<TestRunInput, "invocationId" | "timestamp">,
	scope?: RunScope,
): TestRunInput => ({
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
	scoped: false,
	...(scope !== undefined && { scope }),
	...overrides,
});

const seed = Effect.gen(function* () {
	const store = yield* DataStore;
	yield* store.writeSettings("h", { vitestVersion: "5.1.1" }, {});
	return store;
});

describe("run scope persistence", () => {
	it("round-trips the scope through getLatestRun and getRunsByProject", async () => {
		const scope = makeRunScope({ projects: ["web", "app"], tags: ["int"], filters: ["shard"] });
		const { summary, report } = await run(
			Effect.gen(function* () {
				const store = yield* seed;
				const reader = yield* DataReader;
				yield* store.writeRun(runInput({ invocationId: "i1", timestamp: "2026-01-01T00:00:00.000Z" }, scope));
				const summaries = yield* reader.getRunsByProject();
				return {
					summary: summaries.find((s) => s.project === "app"),
					report: Option.getOrThrow(yield* reader.getLatestRun("app")),
				};
			}),
		);
		expect(report.scope).toEqual(scope);
		expect(summary?.scope).toEqual(scope);
	});

	it("gives two runs with the same projects and tag expression the same scope key", async () => {
		const keys = await run(
			Effect.gen(function* () {
				const store = yield* seed;
				const sql = yield* SqlClient;
				yield* store.writeRun(
					runInput({ invocationId: "i1", timestamp: "2026-01-01T00:00:00.000Z" }, makeRunScope({ tags: ["!slow"] })),
				);
				yield* store.writeRun(
					runInput({ invocationId: "i2", timestamp: "2026-01-02T00:00:00.000Z" }, makeRunScope({ tags: [" !slow "] })),
				);
				return yield* sql<{ scope_key: string; scope_repeatable: number }>`
					SELECT scope_key, scope_repeatable FROM test_runs ORDER BY id`;
			}),
		);
		expect(keys).toEqual([
			{ scope_key: "tags=!slow", scope_repeatable: 1 },
			{ scope_key: "tags=!slow", scope_repeatable: 1 },
		]);
	});

	it("stores a run with a file filter as not repeatable", async () => {
		const rows = await run(
			Effect.gen(function* () {
				const store = yield* seed;
				const sql = yield* SqlClient;
				yield* store.writeRun(
					runInput({ invocationId: "i1", timestamp: "2026-01-01T00:00:00.000Z", scoped: true }, NOT_SLOW_ONE_FILE),
				);
				return yield* sql<{ scope_key: string; scope_repeatable: number; scope_filters: string }>`
					SELECT scope_key, scope_repeatable, scope_filters FROM test_runs`;
			}),
		);
		expect(rows).toEqual([{ scope_key: "tags=!slow", scope_repeatable: 0, scope_filters: '["files"]' }]);
	});

	it("records the whole-suite scope for a caller that passes none, and an unknown one when it said partial", async () => {
		const { full, partial } = await run(
			Effect.gen(function* () {
				const store = yield* seed;
				const reader = yield* DataReader;
				yield* store.writeRun(runInput({ invocationId: "i1", timestamp: "2026-01-01T00:00:00.000Z" }));
				const full = Option.getOrThrow(yield* reader.getLatestRun("app")).scope;
				yield* store.writeRun(runInput({ invocationId: "i2", timestamp: "2026-01-02T00:00:00.000Z", scoped: true }));
				const partial = Option.getOrThrow(yield* reader.getLatestRun("app")).scope;
				return { full, partial };
			}),
		);
		expect(full).toEqual(WHOLE);
		expect(partial).toBeUndefined();
	});

	it("lists the scopes a project has runs in, most recently run first", async () => {
		const scopes = await run(
			Effect.gen(function* () {
				const store = yield* seed;
				const reader = yield* DataReader;
				yield* store.writeRun(runInput({ invocationId: "i1", timestamp: "2026-01-01T00:00:00.000Z" }, WHOLE));
				yield* store.writeRun(runInput({ invocationId: "i2", timestamp: "2026-01-02T00:00:00.000Z" }, NOT_SLOW));
				yield* store.writeRun(
					runInput({ invocationId: "i3", timestamp: "2026-01-03T00:00:00.000Z", reason: "failed" }, NOT_SLOW_ONE_FILE),
				);
				yield* store.writeRun(
					runInput({ invocationId: "i4", timestamp: "2026-01-04T00:00:00.000Z", project: "other" }, WHOLE),
				);
				return yield* reader.getRunScopes("app");
			}),
		);
		expect(scopes).toEqual([
			{
				key: "tags=!slow",
				projects: null,
				tags: "!slow",
				runs: 2,
				narrowedRuns: 1,
				lastRun: "2026-01-03T00:00:00.000Z",
				lastResult: "failed",
			},
			{
				key: "all",
				projects: null,
				tags: null,
				runs: 1,
				narrowedRuns: 0,
				lastRun: "2026-01-01T00:00:00.000Z",
				lastResult: "passed",
			},
		]);
	});

	it("narrows history to one scope's repeatable runs", async () => {
		const { every, notSlow, whole } = await run(
			Effect.gen(function* () {
				const store = yield* seed;
				const reader = yield* DataReader;
				const write = (invocationId: string, timestamp: string, state: string, scope: RunScope) =>
					Effect.gen(function* () {
						const runId = yield* store.writeRun(runInput({ invocationId, timestamp }, scope));
						yield* store.writeHistory("app", "adds", "a.test.ts", runId, timestamp, state, 1, false, 0, null);
					});
				yield* write("i1", "2026-01-01T00:00:00.000Z", "passed", WHOLE);
				yield* write("i2", "2026-01-02T00:00:00.000Z", "failed", NOT_SLOW);
				yield* write("i3", "2026-01-03T00:00:00.000Z", "passed", NOT_SLOW_ONE_FILE);
				const states = (scopeKey?: string) =>
					reader
						.getHistory("app", scopeKey === undefined ? {} : { scopeKey })
						.pipe(Effect.map((history) => history.tests.flatMap((t) => t.runs.map((r) => r.state))));
				return { every: yield* states(), notSlow: yield* states("tags=!slow"), whole: yield* states("all") };
			}),
		);
		expect(every).toEqual(["passed", "failed", "passed"]);
		expect(notSlow).toEqual(["failed"]);
		expect(whole).toEqual(["passed"]);
	});
});
