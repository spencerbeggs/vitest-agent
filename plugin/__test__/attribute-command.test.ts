import { describe, expect, it } from "vitest";
import { MAX_COMMAND_LENGTH, attributeCommand } from "../hooks/lib/vitest-agent/attribute-command.js";

const conversationId = "11111111-1111-4111-8111-111111111111";
const agentId = "22222222-2222-4222-8222-222222222222";
const parentAgentId = "33333333-3333-4333-8333-333333333333";
const main = { conversationId, agentId };
const prefix = `VITEST_AGENT_CONVERSATION_ID=${conversationId} VITEST_AGENT_AGENT_ID=${agentId}`;
const scripts = new Set(["test", "ci:test"]);

describe("attributeCommand", () => {
	it("prefixes a bare vitest run", () => {
		expect(attributeCommand("vitest run", scripts, main)).toBe(`${prefix} vitest run`);
	});

	it("adds the parent agent for a subagent", () => {
		expect(attributeCommand("npx vitest run", scripts, { ...main, parentAgentId })).toBe(
			`${prefix} VITEST_AGENT_PARENT_AGENT_ID=${parentAgentId} npx vitest run`,
		);
	});

	it("finds a run that is not the first command", () => {
		expect(attributeCommand("cd packages/sdk && pnpm exec vitest run | tail -5", scripts, main)).toBe(
			`cd packages/sdk && ${prefix} pnpm exec vitest run | tail -5`,
		);
	});

	it("finds a local bin run through the package manager", () => {
		expect(attributeCommand("cd packages/a && pnpm vitest run", new Set(), main)).toBe(
			`cd packages/a && ${prefix} pnpm vitest run`,
		);
	});

	it("prefixes every run in the command", () => {
		expect(attributeCommand("pnpm run test; pnpm ci:test", scripts, main)).toBe(
			`${prefix} pnpm run test; ${prefix} pnpm ci:test`,
		);
	});

	it("goes in front of an assignment the user wrote", () => {
		expect(attributeCommand("CI=true vitest run", scripts, main)).toBe(`${prefix} CI=true vitest run`);
	});

	it("goes after a reserved word", () => {
		expect(attributeCommand("if vitest run; then echo ok; fi", scripts, main)).toBe(
			`if ${prefix} vitest run; then echo ok; fi`,
		);
	});

	it.each([
		["a command that does not run Vitest", "git status && ls"],
		["a script that is not a Vitest script", "pnpm run build"],
		["vitest named only as an argument", "grep vitest package.json"],
		["a run that already names an agent", `VITEST_AGENT_AGENT_ID=${parentAgentId} vitest run`],
		["a run under sudo, which drops the assignments", "sudo vitest run"],
		["a command the parser cannot finish", "vitest run 'unterminated"],
	])("leaves %s alone", (_label, command) => {
		expect(attributeCommand(command, scripts, main)).toBe(command);
	});

	it("reads past a named-descriptor redirection to the command", () => {
		expect(attributeCommand("{fd}</dev/null vitest run", scripts, main)).toBe(`{fd}</dev/null ${prefix} vitest run`);
	});

	it("leaves an oversized command alone", () => {
		const command = `vitest run ${"a".repeat(MAX_COMMAND_LENGTH)}`;
		expect(attributeCommand(command, scripts, main)).toBe(command);
	});

	it("quotes an id that is not plain text", () => {
		const out = attributeCommand("vitest run", scripts, { conversationId: "a b; rm -rf /", agentId });
		expect(out).toContain("VITEST_AGENT_CONVERSATION_ID='a b; rm -rf /'");
	});
});
