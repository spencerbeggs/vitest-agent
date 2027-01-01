/**
 * Issue #838: the `get` results of `tdd_goal` and `tdd_behavior` carry
 * `ok: true`, found or missing, like every other success result, so a caller
 * that tests `!result.ok` for errors never misreads one.
 */

import { DataStore } from "@vitest-agent/engine";
import { Effect } from "effect";
import { describe, expect, it } from "vitest";
import { makeHarness } from "./utils/harness.js";

const MISSING_ID = 9999;

const seeded: { goalId?: number; behaviorId?: number } = {};

const seed = Effect.gen(function* () {
	const store = yield* DataStore;
	const sessionId = yield* store.writeSession({
		chatId: "tdd-get-ok",
		project: "default",
		cwd: "/tmp/tdd-get-ok",
		agentKind: "main",
		startedAt: "2026-03-25T08:00:00.000Z",
	});
	const tddTaskId = yield* store.writeTddTask({ sessionId, goal: "g", startedAt: "2026-03-25T08:00:00.000Z" });
	const goal = yield* store.createGoal({ tddTaskId, goal: "a goal" });
	const behavior = yield* store.createBehavior({ goalId: goal.id, behavior: "a behavior" });
	seeded.goalId = goal.id;
	seeded.behaviorId = behavior.id;
}).pipe(Effect.orDie);

const get = (tool: "tdd_goal" | "tdd_behavior", id: () => number) =>
	Effect.runPromise(
		Effect.scoped(
			Effect.gen(function* () {
				const harness = yield* makeHarness({ seed });
				yield* harness.initialize();
				const result = yield* harness.callTool(tool, { action: "get", id: id() });
				return (result as { structuredContent: unknown }).structuredContent;
			}),
		),
	);

describe.each([
	["tdd_goal", () => seeded.goalId as number],
	["tdd_behavior", () => seeded.behaviorId as number],
] as const)("%s get", (tool, existingId) => {
	it("should answer ok: true when the row is found", async () => {
		await expect(get(tool, existingId)).resolves.toMatchObject({ ok: true, action: "get", found: true });
	});

	it("should answer ok: true when the row is missing", async () => {
		await expect(get(tool, () => MISSING_ID)).resolves.toEqual({
			ok: true,
			action: "get",
			found: false,
			id: MISSING_ID,
		});
	});
});
