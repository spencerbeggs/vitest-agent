import { Fmt } from "@effected/cli-kit";
import type { FailureRecord, FileCoverageReport, ProjectSummary, RenderState } from "@vitest-agent/sdk";
import { initialRenderState } from "@vitest-agent/sdk";
import { describe, expect, it } from "vitest";
import {
	formatBelowTargetTable,
	formatFailure,
	formatProjectsTable,
	formatTotals,
	formatWorkspaceTotal,
} from "../../src/dispatcher/helpers.js";

const baseState = (overrides: Partial<RenderState> = {}): RenderState => ({
	...initialRenderState,
	phase: "finished",
	...overrides,
});

describe("formatTotals", () => {
	it("omits timed out when timeoutCount is zero", () => {
		const state = baseState({
			totals: { passCount: 5, failCount: 0, skipCount: 0, timeoutCount: 0, durationMs: 42 },
		});
		expect(formatTotals(state)).toBe("Tests: 5/5 passed (42ms)");
	});

	it("folds timeoutCount into the total and adds a 'timed out' part for a timeout-only run (issue #224)", () => {
		const state = baseState({
			totals: { passCount: 0, failCount: 0, skipCount: 0, timeoutCount: 1, durationMs: 5000 },
		});
		expect(formatTotals(state)).toBe("Tests: 0/1 passed, 1 timed out (5s)");
	});

	it("shows failed, timed out, and skipped together in that order when all are nonzero", () => {
		const state = baseState({
			totals: { passCount: 2, failCount: 1, skipCount: 3, timeoutCount: 1, durationMs: 100 },
		});
		expect(formatTotals(state)).toBe("Tests: 2/7 passed, 1 failed, 1 timed out, 3 skipped (100ms)");
	});
});

describe("formatProjectsTable", () => {
	const baseProject = (overrides: Partial<ProjectSummary> = {}): ProjectSummary => ({
		name: "pkg-a",
		passCount: 3,
		failCount: 0,
		skipCount: 0,
		durationMs: 100,
		...overrides,
	});

	it("renders a 'N timed out' part and uses the ✗ glyph when timeoutCount > 0 and failCount is 0 (issue #242)", () => {
		const project = baseProject({ passCount: 3, failCount: 0, skipCount: 0, timeoutCount: 2 });
		const [, row] = formatProjectsTable([project]);
		expect(row).toContain("✗");
		expect(row).toContain("3/5 passed, 2 timed out");
	});

	it("shows a lone tag's count when only some of the project's tests carry it", () => {
		const [, row] = formatProjectsTable([baseProject({ passCount: 10, tagCounts: { e2e: 4 } })]);
		expect(row).toContain("e2e:4");
	});

	it("hides a lone tag that every test in the project carries", () => {
		const [, row] = formatProjectsTable([baseProject({ passCount: 10, tagCounts: { unit: 10 } })]);
		expect(row).not.toContain("unit:");
	});

	it("lists several tags in name order", () => {
		const [, row] = formatProjectsTable([baseProject({ passCount: 10, tagCounts: { int: 2, e2e: 4 } })]);
		expect(row).toContain("e2e:4  int:2");
	});

	it("aligns the counts column by display width, not UTF-16 length", () => {
		const lines = formatProjectsTable([baseProject({ name: "日本語" }), baseProject({ name: "abcdef" })]);
		const counted = lines.slice(1).map((line) => Fmt.width(line.slice(0, line.indexOf("3 passed"))));
		expect(counted).toEqual([12, 12]);
	});
});

describe("formatWorkspaceTotal", () => {
	it("folds timeoutCount across projects into the total and renders a 'N timed out' part (issue #242)", () => {
		const projects: ReadonlyArray<ProjectSummary> = [
			{ name: "pkg-a", passCount: 3, failCount: 0, skipCount: 0, timeoutCount: 2, durationMs: 100 },
			{ name: "pkg-b", passCount: 5, failCount: 0, skipCount: 0, durationMs: 50 },
		];
		const total = formatWorkspaceTotal(projects);
		expect(total).toContain("8/10 passed");
		expect(total).toContain("2 timed out");
	});
});

describe("formatBelowTargetTable", () => {
	const fileReport = (file: string): FileCoverageReport => ({
		file,
		summary: { statements: 50, branches: 50, functions: 50, lines: 50 },
		uncoveredLines: "1-10",
	});

	it("does not truncate a file path longer than the 60-char default column width (issue #237 follow-up)", () => {
		const longPath = "packages/some-really-long-workspace-name/src/deeply/nested/directory/structure/module.ts";
		const rows = formatBelowTargetTable([fileReport(longPath)], 10);
		expect(rows.join("\n")).toContain(longPath);
		expect(rows.join("\n")).not.toContain("…");
	});

	it("caps the rows at the limit and closes with a '… N more' line after the table", () => {
		const rows = formatBelowTargetTable([fileReport("src/a.ts"), fileReport("src/b.ts"), fileReport("src/c.ts")], 1);
		expect(rows.join("\n")).toContain("src/a.ts");
		expect(rows.join("\n")).not.toContain("src/b.ts");
		expect(rows.at(-1)).toBe("… 2 more (use the test_coverage MCP tool for the full list)");
	});

	it("writes each path through link so the hyperlink wraps the path alone, not the padding", () => {
		const rows = formatBelowTargetTable([fileReport("src/a.ts"), fileReport("src/longer.ts")], 10, (_t, l) => `<${l}>`);
		expect(rows).toContain("<src/a.ts>      |   50    |    50    |   50    |   50    | 1-10");
	});
});

describe("formatFailure", () => {
	const failure = (overrides: Partial<FailureRecord> = {}): FailureRecord => ({
		modulePath: "src/a.test.ts",
		testName: "does it",
		suitePath: ["suite"],
		classification: "new-failure",
		...overrides,
	});

	it("renders the title, first message line and diff as one compact item", () => {
		const lines = formatFailure(
			failure({ error: { message: "expected 1 to be 2\nsecond", diff: "- Expected\n+ Received\n\n- 1\n+ 2" } }),
			80,
		);
		expect(lines).toEqual([
			"- src/a.test.ts > suite > does it [new-failure]",
			"  expected 1 to be 2",
			"  ... 1 more line (use the test_errors MCP tool for the full message)",
			"  - Expected",
			"  + Received",
			"  ",
			"  - 1",
			"  + 2",
		]);
	});

	it("never wraps a long title, but truncates the message and diff lines to the width", () => {
		const lines = formatFailure(
			failure({
				testName: "t".repeat(100),
				classification: null,
				error: { message: "m".repeat(100), diff: `+ ${"b".repeat(100)}` },
			}),
			40,
		);
		expect(lines[0]).toBe(`- src/a.test.ts > suite > ${"t".repeat(100)}`);
		expect(lines[1]).toBe(`  ${"m".repeat(37)}…`);
		expect(lines[2]).toBe("  ... line cut (use the test_errors MCP tool for the full message)");
		expect(lines[3]).toBe(`  + ${"b".repeat(35)}…`);
	});

	it("renders the failed attempt's trace steps as a Trace block under the diff", () => {
		const lines = formatFailure(
			failure({
				error: {
					message: "boom",
					traceSteps: [
						{ name: "click", status: "fail", startTime: 12.4, duration: 3.2, depth: 0, locator: "button" },
						{ name: "mark", startTime: 20, depth: 1, location: { file: "src/a.test.ts", line: 4, column: 7 } },
					],
				},
			}),
			80,
		);
		expect(lines.slice(2)).toEqual([
			"  Trace:",
			"    click [button]  +12ms  3ms  FAIL",
			"      mark  +20ms  src/a.test.ts:4:7",
		]);
	});

	it("omits the Trace block when there are no steps", () => {
		expect(formatFailure(failure({ error: { message: "boom", traceSteps: [] } }), 80).join("\n")).not.toContain(
			"Trace",
		);
	});

	it("keeps a 20-column content floor at a tiny width", () => {
		expect(formatFailure(failure({ error: { message: "m".repeat(30) } }), 5)[1]).toBe(`  ${"m".repeat(19)}…`);
	});

	it("strips escape sequences an error message carries", () => {
		expect(formatFailure(failure({ error: { message: "\u001b[31mred\u001b[39m" } }), 80)[1]).toBe("  red");
	});
});
