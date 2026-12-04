/**
 * Issue 810: `test_history` reports the tests that failed in imported CI run
 * records under `ci`, apart from the project's own history.
 */

import { DataStore } from "@vitest-agent/engine";
import { Effect } from "effect";
import { describe, expect, it } from "vitest";
import type { HarnessOptions, McpHarness } from "./utils/harness.js";
import { makeHarness } from "./utils/harness.js";

interface CallToolResult {
	isError?: boolean;
	structuredContent?: Record<string, unknown>;
}

const PROJECT = "ci-proj";

const importedRun = (day: number, failing: ReadonlyArray<string>) => ({
	importKey: `ci|github-actions|${day}|1|test|${PROJECT}|2026-11-0${day}T10:00:00.000Z`,
	origin: "ci" as const,
	provider: "github-actions",
	runId: String(day),
	attempt: "1",
	job: "test",
	commitSha: `sha-${day}`,
	ref: "main",
	project: PROJECT,
	timestamp: `2026-11-0${day}T10:00:00.000Z`,
	reason: failing.length > 0 ? ("failed" as const) : ("passed" as const),
	total: 5,
	passed: 5 - failing.length,
	failed: failing.length,
	skipped: 0,
	duration: 900,
	scopeKey: "all",
	scopeRepeatable: true,
	failures: failing.map((fullName) => ({
		modulePath: "src/a.test.ts",
		fullName,
		duration: 4,
		errorMessage: `${fullName} failed`,
	})),
});

const seed: Effect.Effect<void, never, DataStore> = Effect.gen(function* () {
	const store = yield* DataStore;
	yield* store.importRuns([importedRun(1, []), importedRun(2, ["wobbles"]), importedRun(3, ["wobbles", "breaks"])]);
}).pipe(Effect.orDie);

const withHarness = <A>(f: (harness: McpHarness) => Effect.Effect<A>, options?: HarnessOptions): Promise<A> =>
	Effect.runPromise(Effect.scoped(Effect.flatMap(makeHarness(options), f)));

const history = (args: unknown, options?: HarnessOptions): Promise<CallToolResult> =>
	withHarness(
		(h) => h.initialize().pipe(Effect.andThen(h.callTool("test_history", args))),
		options,
	) as Promise<CallToolResult>;

describe("test_history ci block (issue 810)", () => {
	it("is null when no CI run record has been imported", async () => {
		const result = await history({ project: PROJECT });
		expect(result.isError).toBe(false);
		expect(result.structuredContent?.ci).toBeNull();
	});

	it("lists the tests that failed in imported CI runs", async () => {
		const result = await history({ project: PROJECT }, { seed });
		expect(result.isError).toBe(false);
		expect(result.structuredContent?.hasData).toBe(false);
		expect(result.structuredContent?.ci).toMatchObject({
			runs: 3,
			failedRuns: 2,
			firstRun: "2026-11-01T10:00:00.000Z",
			lastRun: "2026-11-03T10:00:00.000Z",
			lastRunCommit: "sha-3",
			lastRunRef: "main",
			totalTests: 2,
		});
		const ci = result.structuredContent?.ci as { tests: Array<Record<string, unknown>> };
		const tests = ci.tests;
		expect(tests.map((t) => [t.fullName, t.failedRuns, t.failedInLatestRun, t.lastFailedCommit])).toEqual([
			["wobbles", 2, true, "sha-3"],
			["breaks", 1, true, "sha-3"],
		]);
	});

	it("narrows the CI failures to one test", async () => {
		const result = await history({ project: PROJECT, testName: "wobbles" }, { seed });
		const narrowed = result.structuredContent?.ci as { runs: number; tests: Array<{ fullName: string }> };
		expect(narrowed.runs).toBe(3);
		expect(narrowed.tests.map((t) => t.fullName)).toEqual(["wobbles"]);
	});
});
