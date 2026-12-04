// Issue 808: `coverage check` judges the newest recorded coverage of one
// scope against the scope's baseline in the database and against the
// coverage targets; `coverage rebaseline` accepts a deliberate drop.

import { makeRunScope } from "@vitest-agent/sdk";
import { Effect } from "effect";
import type { SqlClient } from "effect/sql/SqlClient";
import { describe, expect, it } from "vitest";
import { coverageCheckEffect, coverageRebaselineEffect } from "../src/programs/coverage-check.js";
import type { DataReader } from "../src/services/DataReader.js";
import type { TestRunInput } from "../src/services/DataStore.js";
import { DataStore } from "../src/services/DataStore.js";
import { makeTestLayer } from "../src/testing/layers.js";

const run = <A, E>(effect: Effect.Effect<A, E, DataStore | DataReader | SqlClient>) =>
	Effect.runPromise(Effect.provide(effect, makeTestLayer(":memory:")));

const WHOLE = makeRunScope();
const SLICE = makeRunScope({ projects: ["app"] });

const totals = (pct: number) => ({ lines: pct, functions: pct, branches: pct, statements: pct });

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

/** One coverage run at `pct`, with the scope's baseline ratcheted the way the reporter does it. */
const coverageRun = (day: number, pct: number, baseline: number, scope = WHOLE) =>
	Effect.gen(function* () {
		const store = yield* DataStore;
		const timestamp = `2026-01-0${day}T00:00:00.000Z`;
		const runId = yield* store.writeRun(runInput(`run-${scope.key}-${day}`, timestamp, scope));
		yield* store.writeTrends(
			"app",
			runId,
			{ timestamp, coverage: totals(pct), delta: totals(0), direction: "stable" as const },
			scope.key,
		);
		yield* store.writeBaselines({ updatedAt: timestamp, global: totals(baseline), patterns: [] }, scope.key);
	});

const settings = Effect.gen(function* () {
	const store = yield* DataStore;
	yield* store.writeSettings("h", { vitestVersion: "5.1.1" }, {});
	return store;
});

describe("coverageCheckEffect", () => {
	it("fails with no coverage recorded for the scope", async () => {
		const result = await run(Effect.andThen(settings, coverageCheckEffect()));
		expect(result).toEqual({ status: "no-coverage", ok: false, scope: "all", project: null });
	});

	it("passes when the newest coverage holds its baseline", async () => {
		const result = await run(
			Effect.gen(function* () {
				yield* settings;
				yield* coverageRun(1, 80, 80);
				yield* coverageRun(2, 82.4, 82.4);
				return yield* coverageCheckEffect();
			}),
		);
		expect(result).toMatchObject({
			status: "checked",
			ok: true,
			project: "app",
			failed: [],
			regression: { status: "held" },
			targets: { status: "not-evaluated", reason: "no-targets" },
			source: { timestamp: "2026-01-02T00:00:00.000Z", scopeKey: "all" },
		});
	});

	it("fails on a regression against the baseline, unless told not to gate on it", async () => {
		const seeded = Effect.gen(function* () {
			yield* settings;
			yield* coverageRun(1, 85, 85);
			// Coverage dropped; the ratchet kept the high-water mark.
			yield* coverageRun(2, 79, 85);
		});
		const gated = await run(Effect.andThen(seeded, coverageCheckEffect()));
		expect(gated).toMatchObject({ ok: false, failed: ["regression"], regression: { status: "regressed" } });
		const reported = await run(Effect.andThen(seeded, coverageCheckEffect({ regression: false })));
		expect(reported).toMatchObject({ ok: true, failed: [], regression: { status: "regressed" } });
	});

	it("fails on a missed target, unless told not to gate on it", async () => {
		const seeded = Effect.gen(function* () {
			const store = yield* settings;
			yield* coverageRun(1, 60, 60);
			yield* store.writeTargets({ global: totals(70), perFile: false, patterns: [] });
		});
		const gated = await run(Effect.andThen(seeded, coverageCheckEffect()));
		expect(gated).toMatchObject({ ok: false, failed: ["targets"], targets: { status: "missed" } });
		const reported = await run(Effect.andThen(seeded, coverageCheckEffect({ targets: false })));
		expect(reported).toMatchObject({ ok: true, failed: [] });
	});

	it("judges a scope against its own baseline", async () => {
		const result = await run(
			Effect.gen(function* () {
				yield* settings;
				yield* coverageRun(1, 90, 90);
				yield* coverageRun(2, 40, 40, SLICE);
				return {
					whole: yield* coverageCheckEffect(),
					slice: yield* coverageCheckEffect({ scope: SLICE.key }),
					missing: yield* coverageCheckEffect({ scope: "tags=e2e" }),
				};
			}),
		);
		expect(result.whole).toMatchObject({ ok: true, totals: totals(90) });
		expect(result.slice).toMatchObject({ ok: true, totals: totals(40), scope: SLICE.key });
		expect(result.missing).toMatchObject({ status: "no-coverage", ok: false });
	});
});

describe("coverageRebaselineEffect", () => {
	it("accepts the newest totals as the baseline, so the check passes again", async () => {
		const result = await run(
			Effect.gen(function* () {
				yield* settings;
				yield* coverageRun(1, 85, 85);
				yield* coverageRun(2, 79, 85);
				const before = yield* coverageCheckEffect();
				const rebaselined = yield* coverageRebaselineEffect({}, "2026-01-03T00:00:00.000Z");
				return { before, rebaselined, after: yield* coverageCheckEffect() };
			}),
		);
		expect(result.before.ok).toBe(false);
		expect(result.rebaselined).toMatchObject({
			status: "rebaselined",
			scope: "all",
			baseline: totals(79),
			previous: totals(85),
		});
		expect(result.after.ok).toBe(true);
	});

	it("has nothing to do without recorded coverage", async () => {
		const result = await run(Effect.andThen(settings, coverageRebaselineEffect({}, "2026-01-03T00:00:00.000Z")));
		expect(result).toEqual({ status: "no-coverage", scope: "all" });
	});
});
