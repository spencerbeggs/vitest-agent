import { RuntimeEnv } from "@effected/env";
import { DataStoreError } from "@vitest-agent/sdk";
import { Effect, Option } from "effect";
import { describe, expect, it } from "vitest";
import type { MainAgentLookup } from "../src/utils/resolve-run-attribution.js";
import { resolveRunAttribution } from "../src/utils/resolve-run-attribution.js";

const SYSTEM = { actorType: "system", agentId: null, conversationId: null };
const claudeEnv = { AI_AGENT: "claude-code", CLAUDECODE: "1", CLAUDE_CODE_SESSION_ID: "chat-1" };

const found: MainAgentLookup = (chatId) =>
	Effect.succeed(
		chatId === "chat-1" ? Option.some({ agentId: "main-agent", conversationId: "conv-1" }) : Option.none(),
	);
const never: MainAgentLookup = () => Effect.die("the lookup must not run");

const resolve = (env: Record<string, string>, lookup: MainAgentLookup) =>
	Effect.runPromise(resolveRunAttribution(env, RuntimeEnv.fromRecord(env), lookup));

describe("resolveRunAttribution", () => {
	it("takes the agent the environment names, without a lookup", async () => {
		const attribution = await resolve(
			{ ...claudeEnv, VITEST_AGENT_AGENT_ID: "sub-agent", VITEST_AGENT_CONVERSATION_ID: "conv-9" },
			never,
		);
		expect(attribution).toEqual({ actorType: "agent", agentId: "sub-agent", conversationId: "conv-9" });
	});

	it("looks up the main agent of the host session when no agent is named", async () => {
		expect(await resolve(claudeEnv, found)).toEqual({
			actorType: "agent",
			agentId: "main-agent",
			conversationId: "conv-1",
		});
	});

	it("treats an empty agent id as absent", async () => {
		const attribution = await resolve({ ...claudeEnv, VITEST_AGENT_AGENT_ID: "" }, found);
		expect(attribution.agentId).toBe("main-agent");
	});

	it("is system when the host session has no registered agent", async () => {
		expect(await resolve({ ...claudeEnv, CLAUDE_CODE_SESSION_ID: "unknown" }, found)).toEqual(SYSTEM);
	});

	it("is system outside an agent host, without a lookup", async () => {
		expect(await resolve({ CI: "true" }, never)).toEqual(SYSTEM);
	});

	it("is system when the lookup fails", async () => {
		const failing: MainAgentLookup = () =>
			Effect.fail(new DataStoreError({ operation: "read", table: "agents", reason: "boom" }));
		expect(await resolve(claudeEnv, failing)).toEqual(SYSTEM);
	});
});
