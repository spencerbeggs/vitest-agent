import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assert, describe, it } from "@effect/vitest";
import { runHookModule } from "@pluginfinity/hooks/testing";
import { Effect } from "effect";
import attributeRun from "../hooks/pre-tool-use/attribute-run.js";

const conversationId = "11111111-1111-4111-8111-111111111111";
const mainAgentId = "22222222-2222-4222-8222-222222222222";
const subagentId = "33333333-3333-4333-8333-333333333333";
const sessionEnv = { VITEST_AGENT_CONVERSATION_ID: conversationId, VITEST_AGENT_MAIN_AGENT_ID: mainAgentId };
const mainPrefix = `VITEST_AGENT_CONVERSATION_ID=${conversationId} VITEST_AGENT_AGENT_ID=${mainAgentId}`;

/** A scratch project and plugin state directory, removed when the test ends. */
const sandbox = Effect.acquireRelease(
	Effect.sync(() => {
		const root = mkdtempSync(join(tmpdir(), "va-attribute-"));
		const project = join(root, "project");
		const state = join(root, "state");
		mkdirSync(join(project, ".git"), { recursive: true });
		writeFileSync(join(project, "package.json"), JSON.stringify({ scripts: { test: "vitest run" } }));
		mkdirSync(join(state, "active-subagents", "sess-1"), { recursive: true });
		writeFileSync(
			join(state, "active-subagents", "sess-1", "1-2.json"),
			JSON.stringify({ agentId: subagentId, agentType: "vitest-agent:tdd-task", hostAgentId: "host-agent-1" }),
		);
		// The hook reads the state directory from its own process environment,
		// which in this in-process run is the test's.
		const previous = process.env.CLAUDE_PLUGIN_DATA;
		process.env.CLAUDE_PLUGIN_DATA = state;
		return { root, project, state, previous };
	}),
	({ root, previous }) =>
		Effect.sync(() => {
			if (previous === undefined) delete process.env.CLAUDE_PLUGIN_DATA;
			else process.env.CLAUDE_PLUGIN_DATA = previous;
			rmSync(root, { recursive: true, force: true });
		}),
);

const run = (
	box: { project: string; state: string },
	input: Record<string, unknown>,
	options: { host?: "claude" | "copilot"; sessionEnv?: Record<string, string> } = {},
) =>
	runHookModule(attributeRun, {
		input: { tool_name: "Bash", session_id: "sess-1", cwd: box.project, ...input },
		host: options.host ?? "claude",
		env: { CLAUDE_PROJECT_DIR: box.project },
		// The build declares the session variables; a hook reads only declared ones.
		facts: { env: { vars: { VITEST_AGENT_CONVERSATION_ID: "", VITEST_AGENT_MAIN_AGENT_ID: "" } } },
		sessionEnv: options.sessionEnv ?? sessionEnv,
	});

const updatedCommand = (stdout: string): string | undefined => {
	const match = /"command":"((?:[^"\\]|\\.)*)"/.exec(stdout);
	return match?.[1];
};

describe("attribute-run hook", () => {
	it.effect("answers nothing for the main agent on Claude Code", () =>
		Effect.gen(function* () {
			const box = yield* sandbox;
			const answer = yield* run(box, { tool_input: { command: "pnpm test" } });
			assert.strictEqual(answer.exitCode, 0);
			assert.strictEqual(updatedCommand(answer.stdout), undefined);
		}).pipe(Effect.scoped),
	);

	it.effect("prefixes a tracked subagent's run with its own id and its parent", () =>
		Effect.gen(function* () {
			const box = yield* sandbox;
			const answer = yield* run(box, {
				agent_id: "host-agent-1",
				agent_type: "vitest-agent:tdd-task",
				tool_input: { command: "pnpm test", description: "run", timeout: 1000 },
			});
			assert.strictEqual(
				updatedCommand(answer.stdout),
				`VITEST_AGENT_CONVERSATION_ID=${conversationId} VITEST_AGENT_AGENT_ID=${subagentId} VITEST_AGENT_PARENT_AGENT_ID=${mainAgentId} pnpm test`,
			);
			// The answer replaces the whole input: the other fields ride along.
			assert.include(answer.stdout, '"description":"run"');
			assert.include(answer.stdout, '"timeout":1000');
		}).pipe(Effect.scoped),
	);

	it.effect("answers nothing for a subagent it does not track", () =>
		Effect.gen(function* () {
			const box = yield* sandbox;
			const answer = yield* run(box, { agent_id: "someone-else", tool_input: { command: "pnpm test" } });
			assert.strictEqual(updatedCommand(answer.stdout), undefined);
		}).pipe(Effect.scoped),
	);

	it.effect("prefixes the main agent's ids on a host whose shell lacks them", () =>
		Effect.gen(function* () {
			const box = yield* sandbox;
			const answer = yield* run(box, { tool_input: { command: "npx vitest run" } }, { host: "copilot" });
			assert.strictEqual(updatedCommand(answer.stdout), `${mainPrefix} npx vitest run`);
		}).pipe(Effect.scoped),
	);

	it.effect("answers nothing when the session has no ids", () =>
		Effect.gen(function* () {
			const box = yield* sandbox;
			const answer = yield* run(
				box,
				{ agent_id: "host-agent-1", tool_input: { command: "vitest run" } },
				{ sessionEnv: {} },
			);
			assert.strictEqual(updatedCommand(answer.stdout), undefined);
		}).pipe(Effect.scoped),
	);

	it.effect("answers nothing for a command that runs no Vitest", () =>
		Effect.gen(function* () {
			const box = yield* sandbox;
			const answer = yield* run(box, { agent_id: "host-agent-1", tool_input: { command: "pnpm run build" } });
			assert.strictEqual(updatedCommand(answer.stdout), undefined);
		}).pipe(Effect.scoped),
	);
});
