import { Schema } from "effect";
import type { CoverageReport, CoverageTotals } from "../schemas/Coverage.js";
import type { MetricThresholds } from "../schemas/Thresholds.js";

const METRICS = ["lines", "functions", "branches", "statements"] as const;

/**
 * How much a coverage total may sit below its recorded baseline before it
 * counts as a regression: `strict` allows nothing, `standard` ignores a
 * dip inside the same whole percent, and `lenient` allows two more points
 * below that. The names follow the `AgentPlugin.COVERAGE_AUTOUPDATE`
 * functions, and `standard` and `lenient` round as those do. `strict`
 * differs: here it is the exact baseline, where the autoupdate function
 * rounds up.
 * @public
 */
export const CoverageTolerance = Schema.Literals(["strict", "standard", "lenient"]).annotate({
	identifier: "CoverageTolerance",
});
/** @public */
export type CoverageTolerance = typeof CoverageTolerance.Type;

/**
 * One coverage metric whose total is below its baseline's floor.
 * @public
 */
export const RegressedCoverageMetric = Schema.Struct({
	metric: Schema.Literals(METRICS),
	baseline: Schema.Number.annotate({ description: "The highest total recorded for this scope." }),
	floor: Schema.Number.annotate({ description: "The baseline less the tolerance: the value the total fell below." }),
	actual: Schema.Number,
}).annotate({ identifier: "RegressedCoverageMetric" });
/** @public */
export type RegressedCoverageMetric = typeof RegressedCoverageMetric.Type;

/**
 * Coverage judged against the baseline recorded for its scope.
 *
 * The baseline is the highest total a scope has recorded, kept in the
 * database and never written to a config file. `no-baseline` means the
 * scope has no earlier coverage run to compare with.
 * @public
 */
export const CoverageRegression = Schema.Struct({
	status: Schema.Literals(["held", "regressed", "no-baseline"]).annotate({
		description:
			"`held`: every total is at or above its baseline's floor. `regressed`: at least one fell below. `no-baseline`: the scope has no recorded baseline.",
	}),
	tolerance: CoverageTolerance,
	regressed: Schema.Array(RegressedCoverageMetric).annotate({
		description: "The metrics below their floor. Empty unless `status` is `regressed`.",
	}),
}).annotate({
	identifier: "CoverageRegression",
	description: "Coverage against the scope's recorded baseline. It is separate from the test result.",
});
/** @public */
export type CoverageRegression = typeof CoverageRegression.Type;

/**
 * The lowest total a baseline accepts under a tolerance.
 *
 * @param baseline - the recorded baseline value
 * @param tolerance - how much slack to allow
 * @returns the floor a total must reach
 * @public
 */
export function coverageBaselineFloor(baseline: number, tolerance: CoverageTolerance): number {
	if (tolerance === "strict") return baseline;
	const floored = Math.floor(baseline);
	return tolerance === "standard" ? floored : Math.max(0, floored - 2);
}

/**
 * Judge coverage totals against a recorded baseline.
 *
 * @param totals - the totals of the coverage run
 * @param baseline - the scope's baseline; `undefined` or empty when none was recorded
 * @param tolerance - how much slack to allow, `standard` by default
 * @returns the judgement
 * @public
 */
export function judgeCoverageRegression(
	totals: CoverageTotals,
	baseline: MetricThresholds | undefined,
	tolerance: CoverageTolerance = "standard",
): CoverageRegression {
	const regressed: RegressedCoverageMetric[] = [];
	let compared = 0;
	for (const metric of METRICS) {
		const recorded = baseline?.[metric];
		if (typeof recorded !== "number") continue;
		compared++;
		const floor = coverageBaselineFloor(recorded, tolerance);
		const actual = totals[metric];
		if (actual < floor) regressed.push({ metric, baseline: recorded, floor, actual });
	}
	if (compared === 0) return { status: "no-baseline", tolerance, regressed: [] };
	return { status: regressed.length > 0 ? "regressed" : "held", tolerance, regressed };
}

/**
 * Judge a coverage report against the baseline it carries.
 *
 * @param coverage - a coverage report read for one scope
 * @param tolerance - how much slack to allow, `standard` by default
 * @returns the judgement
 * @public
 */
export function coverageRegression(
	coverage: CoverageReport,
	tolerance: CoverageTolerance = "standard",
): CoverageRegression {
	return judgeCoverageRegression(coverage.totals, coverage.baselines?.global, tolerance);
}

const pct = (n: number): string => `${Math.round(n * 100) / 100}%`;

/**
 * One line that states a regression judgement.
 *
 * @param regression - the judgement to state
 * @returns the line, e.g. `"Coverage baseline: regressed (lines 78.4% is below 80%)."`
 * @public
 */
export function formatCoverageRegression(regression: CoverageRegression): string {
	if (regression.status === "no-baseline") return "Coverage baseline: none recorded for this scope.";
	if (regression.status === "held") return "Coverage baseline: held.";
	const metrics = regression.regressed.map((m) => `${m.metric} ${pct(m.actual)} is below ${pct(m.floor)}`).join(", ");
	return `Coverage baseline: regressed (${metrics}).`;
}
