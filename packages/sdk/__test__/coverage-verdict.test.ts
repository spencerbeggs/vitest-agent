import { describe, expect, it } from "vitest";
import type { CoverageReport } from "../src/index.js";
import { coverageVerdict, coverageVerdictOfState, formatCoverageVerdict, hasNativeThreshold } from "../src/index.js";

const report = (over: Partial<CoverageReport> = {}): CoverageReport => ({
	totals: { lines: 62.5, functions: 80, branches: 70, statements: 75 },
	thresholds: { global: {}, patterns: [] },
	targets: { global: { lines: 70, functions: 70, branches: 65, statements: 70 }, patterns: [] },
	scoped: false,
	lowCoverage: [],
	lowCoverageFiles: [],
	...over,
});

describe("coverageVerdict", () => {
	it("is not evaluated when the run collected no coverage", () => {
		expect(coverageVerdict(undefined)).toEqual({
			status: "not-evaluated",
			reason: "no-coverage",
			missed: [],
			filesBelowTarget: 0,
		});
	});

	it("is not evaluated when the project sets no targets", () => {
		const { targets: _targets, ...bare } = report();
		expect(coverageVerdict(bare).reason).toBe("no-targets");
		expect(coverageVerdict(report({ targets: { global: {}, patterns: [] } })).reason).toBe("no-targets");
	});

	it("is not evaluated for a filtered run, whose totals cover only the files that ran", () => {
		const verdict = coverageVerdict(report({ scoped: true }));
		expect(verdict.status).toBe("not-evaluated");
		expect(verdict.reason).toBe("scoped");
	});

	it("names each metric below its target", () => {
		const verdict = coverageVerdict(report());
		expect(verdict.status).toBe("missed");
		expect(verdict.missed).toEqual([{ metric: "lines", target: 70, actual: 62.5 }]);
	});

	it("is met when every total is at or above target, and still counts files below target", () => {
		const verdict = coverageVerdict(
			report({
				totals: { lines: 70, functions: 80, branches: 65, statements: 75 },
				belowTarget: [
					{ file: "a.ts", summary: { lines: 10, functions: 10, branches: 10, statements: 10 }, uncoveredLines: "1-9" },
				],
			}),
		);
		expect(verdict).toEqual({ status: "met", missed: [], filesBelowTarget: 1 });
	});

	it("judges glob-only targets as met, since no project total has a number to miss", () => {
		const verdict = coverageVerdict(report({ targets: { global: {}, patterns: [["src/**", { lines: 90 }]] } }));
		expect(verdict.status).toBe("met");
	});
});

describe("coverageVerdictOfState", () => {
	it("judges the render state's coverage block the same way", () => {
		expect(coverageVerdictOfState(null).reason).toBe("no-coverage");
		const base = { metrics: report().totals, thresholds: {}, gaps: [], violations: [] };
		expect(coverageVerdictOfState(base).reason).toBe("no-targets");
		expect(coverageVerdictOfState({ ...base, targets: { lines: 70 }, filesBelowTarget: 2 })).toEqual({
			status: "missed",
			missed: [{ metric: "lines", target: 70, actual: 62.5 }],
			filesBelowTarget: 2,
		});
		expect(coverageVerdictOfState({ ...base, targets: { lines: 70 }, scoped: true }).reason).toBe("scoped");
	});
});

describe("formatCoverageVerdict", () => {
	it("says nothing when there is no coverage or no target", () => {
		expect(formatCoverageVerdict(coverageVerdict(undefined))).toBeNull();
	});

	it("states a missed target with its numbers and that the run does not fail", () => {
		expect(formatCoverageVerdict(coverageVerdict(report()))).toBe(
			"Coverage targets: missed (lines 62.5% of 70%). This does not fail the run.",
		);
	});

	it("states met, a file count and a filtered run", () => {
		expect(formatCoverageVerdict({ status: "met", missed: [], filesBelowTarget: 0 })).toBe("Coverage targets: met.");
		expect(formatCoverageVerdict({ status: "met", missed: [], filesBelowTarget: 2 })).toBe(
			"Coverage targets: met. 2 files are below target.",
		);
		expect(formatCoverageVerdict(coverageVerdict(report({ scoped: true })))).toBe(
			"Coverage targets: not evaluated (filtered run).",
		);
	});
});

describe("a native threshold gate beside the targets", () => {
	it("counts a project-wide number or a glob entry as a gate", () => {
		expect(hasNativeThreshold(report())).toBe(false);
		expect(hasNativeThreshold(report({ thresholds: { global: { lines: 50 }, patterns: [] } }))).toBe(true);
		expect(hasNativeThreshold(report({ thresholds: { global: {}, patterns: [["src/core/**", { lines: 90 }]] } }))).toBe(
			true,
		);
	});

	it("does not promise the run passes when a gate is configured", () => {
		expect(formatCoverageVerdict(coverageVerdict(report()), { gated: true })).toBe(
			"Coverage targets: missed (lines 62.5% of 70%).",
		);
	});
});
