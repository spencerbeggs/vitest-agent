import type { RuntimeEnv } from "@effected/env";
import type { DataStoreError } from "@vitest-agent/sdk";
import { Effect, Option } from "effect";

/**
 * Who a test run is attributed to: the agent that started it, or `system`
 * for a run nobody's agent started (CI, a person at a terminal).
 */
export type RunAttribution =
	| { readonly actorType: "agent"; readonly agentId: string; readonly conversationId: string | null }
	| { readonly actorType: "system"; readonly agentId: null; readonly conversationId: null };

const SYSTEM: RunAttribution = { actorType: "system", agentId: null, conversationId: null };

/** The main agent registered for a host session, or `None`. */
export type MainAgentLookup = (
	chatId: string,
) => Effect.Effect<Option.Option<{ readonly agentId: string; readonly conversationId: string | null }>, DataStoreError>;

/**
 * Resolve a run's attribution from its environment.
 *
 * 1. `VITEST_AGENT_AGENT_ID` names the agent outright. The agent plugin sets
 *    it for the session, `run_tests` passes it to its in-process run, and
 *    the plugin's Bash hook prefixes a tracked subagent's own.
 * 2. Otherwise the host session `@effected/env` reads from the agent host's
 *    own variable (`CLAUDE_CODE_SESSION_ID`, `COPILOT_AGENT_SESSION_ID`)
 *    names the session, and its registered main agent is looked up. This
 *    covers a shell the plugin's session values do not reach.
 * 3. Otherwise the run is `system`.
 *
 * A failed lookup is `system`, never a failed run.
 */
export const resolveRunAttribution = (
	env: Readonly<Record<string, string | undefined>>,
	runtimeEnv: Pick<RuntimeEnv, "agentSession">,
	lookup: MainAgentLookup,
): Effect.Effect<RunAttribution> => {
	const agentId = env.VITEST_AGENT_AGENT_ID;
	if (agentId !== undefined && agentId.length > 0) {
		return Effect.succeed({
			actorType: "agent",
			agentId,
			conversationId: env.VITEST_AGENT_CONVERSATION_ID ?? null,
		});
	}
	return Option.match(runtimeEnv.agentSession, {
		onNone: () => Effect.succeed(SYSTEM),
		onSome: (session) =>
			lookup(session.id).pipe(
				Effect.map(
					Option.match({
						onNone: () => SYSTEM,
						onSome: (agent): RunAttribution => ({
							actorType: "agent",
							agentId: agent.agentId,
							conversationId: agent.conversationId,
						}),
					}),
				),
				Effect.catch(() => Effect.succeed(SYSTEM)),
			),
	});
};
