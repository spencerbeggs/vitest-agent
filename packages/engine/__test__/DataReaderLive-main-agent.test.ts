import { Effect, Option } from "effect";
import { describe, expect, it } from "vitest";
import { DataReader } from "../src/services/DataReader.js";
import { DataStore } from "../src/services/DataStore.js";
import { makeTestLayer } from "../src/testing/index.js";

const run = <A, E>(effect: Effect.Effect<A, E, DataStore | DataReader>) =>
	Effect.runPromise(effect.pipe(Effect.provide(makeTestLayer(":memory:"))) as Effect.Effect<A, E>);

const session = (chatId: string, conversationId?: string) =>
	Effect.flatMap(DataStore, (store) =>
		store.writeSession({
			chatId,
			project: "p",
			cwd: "/c",
			agentKind: "main",
			triageWasNonEmpty: false,
			startedAt: "2026-01-01T00:00:00.000Z",
			...(conversationId !== undefined && { conversationId }),
		}),
	);

const agent = (sessionId: number, key: string, startedAt: number, parentAgentId: string | null = null) =>
	Effect.flatMap(DataStore, (store) =>
		store.registerAgent({
			sessionId,
			agentType: parentAgentId === null ? "claude-code-main" : "claude-code-tdd-task",
			parentAgentId: parentAgentId as never,
			conversationId: null,
			startedAt,
			idempotencyKey: key,
		}),
	);

describe("DataReader.getMainAgentForChat", () => {
	it("returns the session's parentless agent and its conversation", async () => {
		const result = await run(
			Effect.gen(function* () {
				const sid = yield* session("chat-1", "conv-1");
				const main = yield* agent(sid, "k-main", 100);
				const mainId = main._tag === "Agent" ? main.agentId : main.existingAgentId;
				yield* agent(sid, "k-sub", 200, mainId);
				const reader = yield* DataReader;
				return { mainId, found: yield* reader.getMainAgentForChat("chat-1") };
			}),
		);
		expect(Option.getOrNull(result.found)).toEqual({ agentId: result.mainId, conversationId: "conv-1" });
	});

	it("is None for a session with no registered agent", async () => {
		const found = await run(
			Effect.gen(function* () {
				yield* session("chat-2");
				return yield* (yield* DataReader).getMainAgentForChat("chat-2");
			}),
		);
		expect(Option.isNone(found)).toBe(true);
	});

	it("is None for an unknown session", async () => {
		const found = await run(Effect.flatMap(DataReader, (reader) => reader.getMainAgentForChat("nope")));
		expect(Option.isNone(found)).toBe(true);
	});
});
