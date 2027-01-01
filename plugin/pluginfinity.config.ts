import type { PluginfinityConfigInput } from "pluginfinity";
import { defineConfig } from "pluginfinity";

type HookEntries = NonNullable<NonNullable<PluginfinityConfigInput["hooks"]>["PreToolUse"]>;

/**
 * This plugin's own MCP tools, in Claude Code's spelling. Claude Code names a
 * plugin server's tools `mcp__plugin_<plugin>_<server>__<tool>`; a user who
 * wires the server directly in settings.json gets `mcp__<server>__<tool>`.
 */
const MCP_TOOL = "mcp__(plugin_vitest-agent_mcp|vitest-agent_mcp)__";

/**
 * The PreToolUse entries scoped to this plugin's MCP tools. Their matchers are
 * written in Claude Code's terms. Copilot applies Claude matcher semantics to
 * Claude names for its native tools, but how it spells a plugin MCP tool in a
 * hook payload is unmeasured, so the Copilot build drops these matchers and
 * each script checks the tool name itself (va_mcp_op).
 */
const mcpPreToolUse = (withMatcher: boolean): HookEntries =>
	[
		{ matcher: `${MCP_TOOL}.*`, script: "hooks/pre-tool-use/mcp.sh", timeout: 5 },
		{ matcher: `${MCP_TOOL}(run_tests|test_history)`, script: "hooks/pre-tool-use/mcp-run-tests.sh", timeout: 5 },
		{
			matcher: `${MCP_TOOL}(tdd_goal|tdd_behavior)`,
			script: "hooks/pre-tool-use/tdd-restricted.sh",
			timeout: 5,
		},
	].map(({ matcher, ...entry }) => (withMatcher ? { matcher, ...entry } : entry));

/**
 * Claude Code `if` rules for the Bash hooks that act on few commands. A rule
 * is checked in-process, so a Bash call that matches none of a script's rules
 * spawns no process for it. Each list is a SUPERSET of what the script itself
 * accepts: the script keeps its own filter, and `if` only saves the spawn.
 * `__test__/hook-if.bats` holds each list against its script's filter.
 *
 * A rule is one pattern, with no alternation, so the lists are substrings
 * every accepted command must contain:
 *
 * - `attribute-run.ts`: a Vitest run names `vitest` or a `test` script, and
 *   both contain "test". A Vitest script under another name (`pnpm run ci`)
 *   is a deliberate gap: the rule saves a `node` start on every other call.
 * - `test-run.sh` (va_is_vitest_cmd): `vitest`, `jest`, or a `test` script.
 *   All three contain "est", which one rule covers where "test" and "jest"
 *   would take two entries and could run the script twice for one call.
 * - `git-commit.sh`: the script wants the substring "git commit" or
 *   "git push", so "git " followed by anything.
 * - `install-drift/check.sh` (va_is_install_cmd): a package manager or git. No one
 *   substring covers them, so it takes one entry per name ("npm" covers pnpm,
 *   "bun" covers bunx). A call such as `pnpm install && git pull` matches two
 *   entries; the script claims the tool call (va_claim_call) so only one of
 *   the runs acts.
 *
 * Copilot has no `if`: it gets each script once, unfiltered.
 */
const BASH_IF = {
	attributeRun: ["Bash(*test*)"],
	testRun: ["Bash(*est*)"],
	gitCommit: ["Bash(*git *)"],
	installDrift: ["Bash(*npm*)", "Bash(*yarn*)", "Bash(*bun*)", "Bash(*npx*)", "Bash(*corepack*)", "Bash(*git*)"],
} as const;

/**
 * One entry per rule where the host has `if`, else the entry once.
 *
 * A script with several rules gets the rule as a trailing argument too (the
 * script ignores it). Without it the entries would differ only in `if`, and
 * a host that drops identical handlers before it evaluates `if` would keep
 * one rule and never run the script for the others.
 */
const onlyIf = (filtered: boolean, rules: readonly string[], entry: HookEntries[number]): HookEntries =>
	filtered
		? rules.map((rule) => ({ ...entry, if: rule, ...(rules.length > 1 ? { args: [`--if=${rule}`] } : {}) }))
		: [entry];

/** `claude` has `if` and plugin MCP matchers; Copilot has neither. */
const preToolUse = (claude: boolean): HookEntries => [
	...mcpPreToolUse(claude),
	{ script: "hooks/pre-tool-use/record.sh", timeout: 5 },
	{ matcher: "Bash|Edit|Write|MultiEdit", script: "hooks/pre-tool-use/bash-tdd.sh", timeout: 5 },
	{ matcher: "Write", script: "hooks/pre-tool-use/test-location.sh", timeout: 10 },
	// Claude Code only. Copilot has no `if`, so the entry would start `node` on
	// every Bash call, and a Copilot session registers no agent yet, so the
	// hook would have no ids to prefix there.
	...(claude
		? onlyIf(true, BASH_IF.attributeRun, {
				matcher: "Bash",
				module: "hooks/pre-tool-use/attribute-run.ts",
				timeout: 5,
			})
		: []),
];

const postToolUse = (claude: boolean): HookEntries => [
	...onlyIf(claude, BASH_IF.testRun, { matcher: "Bash", script: "hooks/post-tool-use/test-run.sh", timeout: 10 }),
	...onlyIf(claude, BASH_IF.gitCommit, { matcher: "Bash", script: "hooks/post-tool-use/git-commit.sh", timeout: 10 }),
	...onlyIf(claude, BASH_IF.installDrift, { matcher: "Bash", script: "hooks/install-drift/check.sh", timeout: 5 }),
	{ script: "hooks/post-tool-use/record.sh", timeout: 10 },
	{ script: "hooks/post-tool-use/tdd-artifact.sh", timeout: 20 },
	{ script: "hooks/post-tool-use/test-quality.sh", timeout: 10 },
];

export default defineConfig({
	name: "vitest-agent",
	description:
		"Vitest test data, coverage analysis, TDD orchestration and notes for LLM coding agents, served by the vitest-agent MCP server and recorded by lifecycle hooks.",
	author: { name: "C. Spencer Beggs", url: "https://spencerbeg.gs" },
	homepage: "https://github.com/spencerbeggs/vitest-agent",
	repository: "https://github.com/spencerbeggs/vitest-agent.git",
	license: "MIT",
	keywords: ["vitest", "testing", "tdd", "coverage", "mcp"],
	env: {
		prefix: "VITEST_AGENT",
		vars: {
			VITEST_AGENT_CHAT_ID: {
				default: "",
				description: "The host session id; set by SessionStart once the main agent is registered",
			},
			VITEST_AGENT_CONVERSATION_ID: {
				default: "",
				description: "The canonical conversation UUID register-agent returns; set by SessionStart",
			},
			VITEST_AGENT_MAIN_AGENT_ID: {
				default: "",
				description: "The main agent's UUID register-agent returns; set by SessionStart",
			},
			VITEST_AGENT_AGENT_ID: {
				default: "",
				description:
					"The active agent's UUID; SessionStart sets it to the main agent, the attribute-run hook prefixes a tracked subagent's own per command",
			},
			VITEST_AGENT_MCP_VERSION: {
				default: "",
				description:
					"Version of the @vitest-agent/mcp the project's server bin runs, when resolvable; set by SessionStart to gate hook-injected tool-input fields",
			},
		},
	},
	hooks: {
		SessionStart: [{ script: "hooks/session/start.sh", timeout: 30 }],
		UserPromptSubmit: [
			{ script: "hooks/user-prompt-submit/record.sh", timeout: 5 },
			{ script: "hooks/install-drift/check.sh", timeout: 5 },
		],
		PreToolUse: preToolUse(true),
		PostToolUse: postToolUse(true),
		// A Bash command that exits non-zero, as a red test run does, arrives here and not on PostToolUse.
		PostToolUseFailure: [{ matcher: "Bash", script: "hooks/post-tool-use/tdd-artifact.sh", timeout: 20 }],
		SessionEnd: [{ script: "hooks/session/end-record.sh", timeout: 10 }],
		Stop: [{ script: "hooks/stop/record.sh", timeout: 10 }],
		PreCompact: [{ script: "hooks/pre-compact/record.sh", timeout: 5 }],
		SubagentStart: [{ script: "hooks/subagent/start-tdd.sh", timeout: 10 }],
		SubagentStop: [{ script: "hooks/subagent/stop-tdd.sh", timeout: 10 }],
		// Claude Code only: Copilot has no elicitation events.
		Elicitation: [{ matcher: "*", script: "hooks/elicitation/session-id.sh", timeout: 5, fallback: "omit" }],
		ElicitationResult: [{ matcher: "*", script: "hooks/elicitation/result-record.sh", timeout: 5, fallback: "omit" }],
	},
	mcpServers: {
		// biome-ignore lint/suspicious/noTemplateCurlyInString: pluginfinity placeholder
		mcp: { command: "sh", args: ["${PLUGIN_ROOT}/bin/start-mcp.sh", "--noop=1"] },
	},
	claude: true,
	copilot: {
		hooks: { PreToolUse: preToolUse(false), PostToolUse: postToolUse(false) },
	},
});
