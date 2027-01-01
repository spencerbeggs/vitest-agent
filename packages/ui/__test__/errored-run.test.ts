/**
 * A run that errored shows its cause (issues #775, #865, #793).
 */

import type { AgentReport, DispatchInputs, ProjectSummary, RenderState } from "@vitest-agent/sdk";
import { describe, expect, it } from "vitest";
import { classifyOutcome, classifyRunShape } from "../src/dispatcher/classify.js";
import { dispatch } from "../src/dispatcher/dispatch.js";
import { errorLocation } from "../src/errored-run.js";
import { reduceRenderStateAll } from "../src/reducer.js";
import { renderAgent } from "../src/render-agent.js";
import { synthesizeFromAgentReport } from "../src/synthesize.js";

const report = (overrides: Partial<AgentReport>): AgentReport => ({
	timestamp: "2026-05-12T00:00:00.000Z",
	reason: "failed",
	summary: { total: 0, passed: 0, failed: 0, skipped: 0, duration: 0, modules: 0 },
	failed: [],
	unhandledErrors: [],
	failedFiles: [],
	...overrides,
});

const stateOf = (input: AgentReport): RenderState => reduceRenderStateAll(synthesizeFromAgentReport(input));

const project = (name: string, state: RenderState): ProjectSummary => ({ name, ...state.totals });

/** Dispatch a state as a run of `projects` projects. */
const dispatched = (state: RenderState, projects = 1): string => {
	const summaries = Array.from({ length: projects }, (_, i) => project(`p${i}`, state));
	const inputs: DispatchInputs = {
		state,
		shape: classifyRunShape(state, summaries),
		outcome: classifyOutcome(state),
		projects: summaries,
		trend: null,
		belowTarget: [],
		runCommand: null,
	};
	return dispatch(inputs, {});
};

const SETUP_ERROR = {
	message: 'Command "turbo build" failed (exit 2)\n\nstderr:\nsrc/a.ts(3,1): error TS2322: nope\n\nstdout:\nFailed: 1',
	stack: "at run (/repo/node_modules/pkg/index.js:1:1)\nat setup (/repo/vitest.setup.ts:5:3)",
};

const NO_TESTS = "No tests ran because of an error before they started.";

describe("a run that errored before any test", () => {
	const state = stateOf(report({ unhandledErrors: [SETUP_ERROR] }));

	for (const [surface, output] of [
		["single-project cell", dispatched(state)],
		["workspace cell", dispatched(state, 2)],
		["renderAgent", renderAgent(state)],
	] as const) {
		it(`should show the error in place of the 0/0 totals in the ${surface}`, () => {
			expect(output).toContain(NO_TESTS);
			expect(output).toContain(
				[
					"Unhandled errors:",
					'- Command "turbo build" failed (exit 2)',
					"  stderr:",
					"  src/a.ts(3,1): error TS2322: nope",
					"  stdout:",
					"  Failed: 1",
					"  at /repo/vitest.setup.ts:5:3",
				].join("\n"),
			);
			expect(output).not.toMatch(/0\/0|wrong working directory|0 tests collected/);
		});
	}

	it("should bound a long error message without naming a tool that has no record of it", () => {
		const message = ["setup failed", ...Array.from({ length: 200 }, (_, i) => `line ${i + 1}`)].join("\n");

		const output = renderAgent(stateOf(report({ unhandledErrors: [{ message }] })));

		expect(output).toContain("- setup failed\n  ... 161 lines omitted\n");
		expect(output).toContain("  line 200");
		expect(output).not.toContain("line 161\n");
	});
});

describe("the location of an error", () => {
	for (const [frame, expected] of [
		["at setup (/repo/vitest.setup.ts:5:3)", "/repo/vitest.setup.ts:5:3"],
		["at /repo/src/a.ts:1:2", "/repo/src/a.ts:1:2"],
		["    at file:///repo/src/a.ts:10:20  ", "file:///repo/src/a.ts:10:20"],
		["at run (C:\\repo\\a.ts:3:4)", "C:\\repo\\a.ts:3:4"],
		["Error: see a.ts:3:4 for details", undefined],
		["at native", undefined],
	] as const) {
		it(`should read ${expected ?? "nothing"} from "${frame.trim()}"`, () => {
			expect(errorLocation(frame)).toBe(expected);
		});
	}

	it("should read a very long stack line in linear time", () => {
		const startedAt = performance.now();

		const location = errorLocation(`Error: ${"!".repeat(200_000)}\nat /repo/a.ts:1:2`);

		expect(location).toBe("/repo/a.ts:1:2");
		// The quadratic version takes tens of seconds here.
		expect(performance.now() - startedAt).toBeLessThan(1000);
	});
});

describe("a module that fails to load", () => {
	const loadError = {
		message: "TypeError: Cannot resolve './missing.js'\nimported by a.test.ts",
		stack: "at loader (/repo/node_modules/vite/index.js:1:1)\nat /repo/src/a.test.ts:3:8",
	};
	const broken = { file: "src/a.test.ts", state: "failed" as const, errors: [loadError], tests: [] };
	const block = [
		"TypeError: Cannot resolve './missing.js'",
		"imported by a.test.ts",
		"at /repo/src/a.test.ts:3:8",
	].join("\n  ");

	it("should show the error with its file and line when nothing else ran", () => {
		const state = stateOf(report({ failed: [broken], failedFiles: [broken.file] }));

		for (const output of [dispatched(state), renderAgent(state)]) {
			expect(output).toContain(NO_TESTS);
			expect(output).toContain(`\n  ${block}\n`);
		}
	});

	it("should show the error with its file and line beside collected tests", () => {
		const state = stateOf(
			report({
				summary: { total: 2, passed: 2, failed: 0, skipped: 0, duration: 1, modules: 2 },
				failed: [broken],
				failedFiles: [broken.file],
			}),
		);

		const output = dispatched(state);

		expect(output).toContain("2/3 passed, 1 failed");
		expect(output).toContain(`\n  ${block}\n`);
	});
});

describe("unhandled errors beside collected tests", () => {
	const unhandled = { message: "unhandled rejection: boom\nsecond line", stack: "at /repo/src/a.ts:1:2" };
	const failing = (tests: ReadonlyArray<string>) => ({
		file: "src/a.test.ts",
		state: "failed" as const,
		tests: tests.map((name) => ({ name, fullName: name, state: "failed" as const, errors: [{ message: "nope" }] })),
	});
	const stateWith = (passed: number, tests: ReadonlyArray<string>, modules = 1): RenderState =>
		stateOf(
			report({
				summary: { total: passed + tests.length, passed, failed: tests.length, skipped: 0, duration: 1, modules },
				failed: tests.length > 0 ? [failing(tests)] : [],
				unhandledErrors: [unhandled],
			}),
		);
	const block = "Unhandled errors:\n- unhandled rejection: boom\n  second line\n  at /repo/src/a.ts:1:2\n";

	for (const [cell, state, projects, counts] of [
		["single-test", stateWith(0, ["t1"]), 1, "Tests: 0/1 passed, 1 failed, 1 unhandled error"],
		["single-file", stateWith(0, ["t1", "t2"]), 1, "src/a.test.ts: 0/2 passed, 2 failed"],
		["single-project", stateWith(3, [], 2), 1, "Tests: 3/3 passed, 1 unhandled error"],
		["workspace", stateWith(3, ["t1"], 2), 2, "Total: 6/8 passed, 2 failed"],
	] as const) {
		it(`should keep the counts and list the errors in the ${cell} fail cell`, () => {
			const output = dispatched(state, projects);

			expect(output).toContain(counts);
			expect(output).toContain(block);
		});
	}
});

describe("a failed test with a multi-line message", () => {
	const failedWith = (message: string): RenderState =>
		stateOf(
			report({
				summary: { total: 2, passed: 0, failed: 2, skipped: 0, duration: 1, modules: 1 },
				failed: [
					{
						file: "src/a.test.ts",
						state: "failed",
						tests: ["t1", "t2"].map((name) => ({
							name,
							fullName: name,
							state: "failed" as const,
							errors: [{ message }],
						})),
					},
				],
			}),
		);
	const command = ["Command failed: node cli.js", "stdout:", "AssertionError: expected 2 to equal 1", "", "exit 1"];
	const hint = "(use the test_errors MCP tool for the full message)";

	it("should show the first line and the assertion line, naming test_errors for the cut rest", () => {
		const output = renderAgent(failedWith(command.join("\n")));

		expect(output).toContain(
			[
				"- src/a.test.ts > t1",
				"  Command failed: node cli.js",
				"  AssertionError: expected 2 to equal 1",
				`  ... 2 more lines ${hint}`,
			].join("\n"),
		);
	});

	it("should show the last non-empty line when no line reads as an assertion", () => {
		const output = dispatched(failedWith("Command failed: node cli.js\nstdout:\nsegmentation fault\n\n"));

		expect(output).toContain(
			["  Command failed: node cli.js", "  segmentation fault", `  ... 1 more line ${hint}`].join("\n"),
		);
	});

	it("should add no hint when both lines are the whole message", () => {
		const output = dispatched(failedWith("boom\nexpected 2 to equal 1"));

		expect(output).toContain("  boom\n  expected 2 to equal 1\n");
		expect(output).not.toContain(hint);
	});
});
