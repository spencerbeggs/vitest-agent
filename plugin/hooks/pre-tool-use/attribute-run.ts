/**
 * PreToolUse hook for Bash: put the active agent's ids in front of a Vitest
 * command, so the reporter attributes the run to the agent that started it.
 *
 * Two callers need it. A tracked subagent's shell is the main agent's shell,
 * so nothing in its environment names the subagent: the hook reads the
 * subagent's id from the state file SubagentStart wrote and prefixes it. On a
 * host whose shell does not see the plugin's session values (GitHub Copilot),
 * the main agent's ids are prefixed too. That branch is not shipped yet: the
 * Copilot build leaves this hook out until a Copilot session registers an
 * agent and so has ids. The main agent on Claude Code needs nothing: its
 * shell already carries the ids.
 *
 * The answer replaces the whole tool input, so every other field is carried
 * over.
 */
import { Hook, HookContext } from "@pluginfinity/hooks";
import { detectVitestScripts } from "@vitest-agent/sdk";
import { Effect, FileSystem, Option, Path, Schema } from "effect";
import { attributeCommand } from "../lib/vitest-agent/attribute-command.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A session or agent id that can name a directory or be matched in a file. */
const SAFE_ID = /^[A-Za-z0-9_.-]+$/;

const SubagentState = Schema.fromJsonString(
	Schema.Struct({ agentId: Schema.String, hostAgentId: Schema.optionalKey(Schema.String) }),
);

const PackageScripts = Schema.fromJsonString(
	Schema.Struct({ scripts: Schema.optionalKey(Schema.Record(Schema.String, Schema.String)) }),
);

/** The plugin's state directory, as `va_state_dir` in the bash library resolves it. */
const stateDir = (env: NodeJS.ProcessEnv): string | undefined => {
	const data = env.CLAUDE_PLUGIN_DATA || env.COPILOT_PLUGIN_DATA;
	if (data) return data;
	const base = env.XDG_STATE_HOME || (env.HOME ? `${env.HOME}/.local/state` : undefined);
	return base === undefined ? undefined : `${base}/vitest-agent`;
};

/**
 * The agent id this plugin registered for the subagent the host calls
 * `hostAgentId`, from the state files SubagentStart writes for the session.
 */
const trackedSubagent = (sessionId: string, hostAgentId: string) =>
	Effect.gen(function* () {
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;
		const root = stateDir(process.env);
		if (root === undefined || !SAFE_ID.test(sessionId) || sessionId === "." || sessionId.includes("..")) {
			return Option.none<string>();
		}
		const dir = path.join(root, "active-subagents", sessionId);
		const names = yield* fs.readDirectory(dir).pipe(Effect.orElseSucceed(() => [] as ReadonlyArray<string>));
		for (const name of names) {
			if (!name.endsWith(".json")) continue;
			const state = yield* fs
				.readFileString(path.join(dir, name))
				.pipe(Effect.flatMap(Schema.decodeUnknownEffect(SubagentState)), Effect.option);
			if (Option.isSome(state) && state.value.hostAgentId === hostAgentId && UUID.test(state.value.agentId)) {
				return Option.some(state.value.agentId);
			}
		}
		return Option.none<string>();
	});

const vitestScripts = (projectDir: string) =>
	Effect.gen(function* () {
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;
		return yield* fs.readFileString(path.join(projectDir, "package.json")).pipe(
			Effect.flatMap(Schema.decodeUnknownEffect(PackageScripts)),
			Effect.map((pkg) => detectVitestScripts(pkg.scripts ?? {})),
			// No package.json, or one that does not parse: the other patterns still match.
			Effect.orElseSucceed(() => new Set<string>()),
		);
	});

export default Hook.PreToolUse.make({ tool: "Bash" }, (event) =>
	Effect.gen(function* () {
		const ctx = yield* HookContext;
		const command = event.tool_input.command;
		// Cheap gate before any file is read: every Vitest pattern names
		// `vitest` or a package-manager script.
		if (!/vitest|\b(npm|pnpm|yarn|bun)\b/.test(command)) return Hook.noop();

		const env = yield* ctx.env;
		const conversationId = env.get("VITEST_AGENT_CONVERSATION_ID") ?? "";
		const mainAgentId = env.get("VITEST_AGENT_MAIN_AGENT_ID") ?? "";
		if (!UUID.test(conversationId) || !UUID.test(mainAgentId)) return Hook.noop();

		const subagent =
			event.agent_id === undefined ? Option.none<string>() : yield* trackedSubagent(event.session_id, event.agent_id);

		// The main agent, or a subagent this plugin does not track: the run
		// belongs to the main agent, whose ids the shell already has wherever
		// the session values reach it.
		if (Option.isNone(subagent) && ctx.host === "claude") return Hook.noop();

		const scripts = yield* vitestScripts(yield* ctx.sessionDir);
		const rewritten = attributeCommand(
			command,
			scripts,
			Option.match(subagent, {
				onNone: () => ({ conversationId, agentId: mainAgentId }),
				onSome: (agentId) => ({ conversationId, agentId, parentAgentId: mainAgentId }),
			}),
		);
		if (rewritten === command) return Hook.noop();

		yield* ctx.debug(`attributed command: ${command} -> ${rewritten}`);
		return Hook.allow(undefined, { updatedInput: { ...event.tool_input, command: rewritten } });
	}),
);
