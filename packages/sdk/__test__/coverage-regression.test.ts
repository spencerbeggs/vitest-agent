// Issue 808: the coverage ratchet is the baseline in the database. A total
// below the scope's recorded baseline, less a tolerance, is a regression.

import { describe, expect, it } from "vitest";
import {
	coverageBaselineFloor,
	coverageRegression,
	formatCoverageRegression,
	judgeCoverageRegression,
} from "../src/utils/coverage-regression.js";

const totals = (pct: number) => ({ lines: pct, functions: pct, branches: pct, statements: pct });

describe("coverageBaselineFloor", () => {
	it("mirrors the three autoupdate tolerances", () => {
		expect(coverageBaselineFloor(82.7, "strict")).toBe(82.7);
		expect(coverageBaselineFloor(82.7, "standard")).toBe(82);
		expect(coverageBaselineFloor(82.7, "lenient")).toBe(80);
		expect(coverageBaselineFloor(1.5, "lenient")).toBe(0);
	});
});

describe("judgeCoverageRegression", () => {
	it("has no baseline to compare with before the first coverage run", () => {
		expect(judgeCoverageRegression(totals(50), undefined)).toEqual({
			status: "no-baseline",
			tolerance: "standard",
			regressed: [],
		});
		expect(judgeCoverageRegression(totals(50), {}).status).toBe("no-baseline");
	});

	it("holds when every total is at or above its floor", () => {
		expect(judgeCoverageRegression(totals(82.1), totals(82.7)).status).toBe("held");
		expect(judgeCoverageRegression(totals(82.7), totals(82.7), "strict").status).toBe("held");
	});

	it("names each metric below its floor", () => {
		const judged = judgeCoverageRegression({ ...totals(90), lines: 81.9 }, totals(82.7));
		expect(judged.status).toBe("regressed");
		expect(judged.regressed).toEqual([{ metric: "lines", baseline: 82.7, floor: 82, actual: 81.9 }]);
		expect(formatCoverageRegression(judged)).toBe("Coverage baseline: regressed (lines 81.9% is below 82%).");
	});

	it("is stricter or looser by tolerance", () => {
		expect(judgeCoverageRegression(totals(82.1), totals(82.7), "strict").status).toBe("regressed");
		expect(judgeCoverageRegression(totals(80.5), totals(82.7), "standard").status).toBe("regressed");
		expect(judgeCoverageRegression(totals(80.5), totals(82.7), "lenient").status).toBe("held");
	});

	it("compares only the metrics the baseline recorded", () => {
		expect(judgeCoverageRegression(totals(10), { lines: 5 }).status).toBe("held");
	});
});

describe("coverageRegression", () => {
	it("reads the baseline a coverage report carries", () => {
		const report = {
			totals: totals(70),
			thresholds: { global: {}, patterns: [] },
			baselines: { global: totals(75), patterns: [] },
			scoped: false,
			lowCoverage: [],
			lowCoverageFiles: [],
		};
		expect(coverageRegression(report).status).toBe("regressed");
		expect(coverageRegression({ ...report, baselines: undefined }).status).toBe("no-baseline");
		expect(formatCoverageRegression(coverageRegression({ ...report, totals: totals(75) }))).toBe(
			"Coverage baseline: held.",
		);
	});
});
