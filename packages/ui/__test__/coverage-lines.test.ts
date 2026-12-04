import type { RenderState } from "@vitest-agent/sdk";
import { initialRenderState } from "@vitest-agent/sdk";
import { describe, expect, it } from "vitest";
import {
	formatCoverageJudgmentLine,
	formatCoverageSummaryLines,
	formatCoverageTargetLine,
} from "../src/dispatcher/helpers.js";

type Coverage = NonNullable<RenderState["coverage"]>;

const stateWith = (coverage: Partial<Coverage>): RenderState => ({
	...initialRenderState,
	coverage: {
		metrics: { lines: 62.5, functions: 80, branches: 70, statements: 75 },
		thresholds: {},
		gaps: [],
		violations: [],
		...coverage,
	},
});

describe("the two coverage lines (issue #806)", () => {
	it("prints no threshold line when the project configures no native threshold", () => {
		expect(formatCoverageJudgmentLine(stateWith({}))).toBeNull();
		expect(formatCoverageJudgmentLine(stateWith({ gated: false }))).toBeNull();
	});

	it("prints the threshold line for glob-only native thresholds that are all met", () => {
		expect(formatCoverageJudgmentLine(stateWith({ gated: true }))).toContain("all metrics meet thresholds");
	});

	it("prints the threshold line for a project-wide number when the producer set no gated flag", () => {
		expect(formatCoverageJudgmentLine(stateWith({ thresholds: { lines: 50 } }))).toContain(
			"all metrics meet thresholds",
		);
	});

	it("says a missed target does not fail the run when nothing else can", () => {
		expect(formatCoverageTargetLine(stateWith({ targets: { lines: 70 } }))).toBe(
			"Coverage targets: ⚠ missed (lines 62.5% of 70%). This does not fail the run.",
		);
	});

	it("drops that promise when a native threshold is configured or violated", () => {
		const gated = formatCoverageTargetLine(stateWith({ targets: { lines: 70 }, gated: true }));
		expect(gated).toBe("Coverage targets: ⚠ missed (lines 62.5% of 70%).");
		const violated = stateWith({
			targets: { lines: 70 },
			thresholds: { lines: 65 },
			violations: [{ metric: "lines", expected: 65, actual: 62.5 }],
		});
		expect(formatCoverageSummaryLines(violated).join("\n")).not.toContain("does not fail");
	});
});
