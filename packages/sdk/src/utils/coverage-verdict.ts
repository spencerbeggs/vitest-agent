import { Schema } from "effect";
import type { CoverageReport, CoverageTotals } from "../schemas/Coverage.js";
import type { CoverageRenderState } from "../schemas/RenderState.js";
import type { MetricThresholds } from "../schemas/Thresholds.js";

const METRICS = ["lines", "functions", "branches", "statements"] as const;

/**
 * One coverage metric whose project total is below its target.
 * @public
 */
export const MissedCoverageTarget = Schema.Struct({
	metric: Schema.Literals(METRICS),
	target: Schema.Number,
	actual: Schema.Number,
}).annotate({ identifier: "MissedCoverageTarget" });
/** @public */
export type MissedCoverageTarget = typeof MissedCoverageTarget.Type;

/**
 * Coverage judged against `coverageTargets`, apart from the tests.
 *
 * A missed target is a signal: it never fails a run. `not-evaluated` carries
 * the `reason`: the run collected no coverage, the project sets no targets,
 * or the run was filtered, so its totals cover only the files that ran.
 * @public
 */
export const CoverageVerdict = Schema.Struct({
	status: Schema.Literals(["met", "missed", "not-evaluated"]).annotate({
		description:
			"`met`: every project total is at or above its target. `missed`: at least one is below. `not-evaluated`: see `reason`.",
	}),
	reason: Schema.optionalKey(Schema.Literals(["no-coverage", "no-targets", "scoped"])).annotate({
		description:
			"Why the verdict is `not-evaluated`: the run collected no coverage, the project sets no `coverageTargets`, or the run was filtered.",
	}),
	missed: Schema.Array(MissedCoverageTarget).annotate({
		description: "The metrics whose project total is below target. Empty unless `status` is `missed`.",
	}),
	filesBelowTarget: Schema.Number.annotate({
		description:
			"How many files are individually below the target for their path. May be above zero when `status` is `met`.",
	}),
}).annotate({
	identifier: "CoverageVerdict",
	description:
		"Coverage against the project's coverageTargets. It is separate from the test result: a missed target does not fail the run.",
});
/** @public */
export type CoverageVerdict = typeof CoverageVerdict.Type;

/**
 * The facts a coverage verdict is judged from.
 * @public
 */
export interface CoverageTargetFacts {
	readonly totals: CoverageTotals;
	/** The project-wide target numbers; `undefined` when the project sets no targets. */
	readonly targets: MetricThresholds | undefined;
	readonly scoped?: boolean | undefined;
	readonly filesBelowTarget?: number | undefined;
}

/**
 * Judge coverage totals against the project's targets.
 *
 * @param facts - the totals, the targets and whether the run was filtered
 * @returns the verdict
 * @public
 */
export function judgeCoverageTargets(facts: CoverageTargetFacts): CoverageVerdict {
	const { targets } = facts;
	if (targets === undefined) {
		return { status: "not-evaluated", reason: "no-targets", missed: [], filesBelowTarget: 0 };
	}
	const filesBelowTarget = facts.filesBelowTarget ?? 0;
	if (facts.scoped === true) {
		return { status: "not-evaluated", reason: "scoped", missed: [], filesBelowTarget };
	}
	const missed: MissedCoverageTarget[] = [];
	for (const metric of METRICS) {
		const target = targets[metric];
		const actual = facts.totals[metric];
		if (typeof target === "number" && actual < target) missed.push({ metric, target, actual });
	}
	return { status: missed.length > 0 ? "missed" : "met", missed, filesBelowTarget };
}

/**
 * The project-wide target numbers of a coverage report, or `undefined` when
 * it carries no target at all: no metric number and no glob entry.
 *
 * @param coverage - the coverage report
 * @returns the target numbers to judge the totals against
 * @public
 */
export function coverageTargetsOf(coverage: CoverageReport): MetricThresholds | undefined {
	const targets = coverage.targets;
	if (targets === undefined) return undefined;
	const hasNumber = METRICS.some((metric) => typeof targets.global[metric] === "number");
	return hasNumber || targets.patterns.length > 0 ? targets.global : undefined;
}

/**
 * Judge a coverage report against its targets.
 *
 * @param coverage - the run's coverage report; `undefined` when the run collected none
 * @returns the verdict; `not-evaluated` when there is nothing to judge
 * @public
 */
export function coverageVerdict(coverage: CoverageReport | undefined): CoverageVerdict {
	if (coverage === undefined) {
		return { status: "not-evaluated", reason: "no-coverage", missed: [], filesBelowTarget: 0 };
	}
	return judgeCoverageTargets({
		totals: coverage.totals,
		targets: coverageTargetsOf(coverage),
		scoped: coverage.scoped,
		filesBelowTarget: coverage.belowTarget?.length ?? coverage.belowTargetFiles?.length ?? 0,
	});
}

/**
 * Judge the coverage block of a render state against its targets.
 *
 * @param coverage - `RenderState.coverage`; `null` when the run collected none
 * @returns the verdict; `not-evaluated` when there is nothing to judge
 * @public
 */
export function coverageVerdictOfState(coverage: CoverageRenderState | null): CoverageVerdict {
	if (coverage === null) {
		return { status: "not-evaluated", reason: "no-coverage", missed: [], filesBelowTarget: 0 };
	}
	return judgeCoverageTargets({
		totals: coverage.metrics,
		targets: coverage.targets,
		scoped: coverage.scoped,
		filesBelowTarget: coverage.filesBelowTarget,
	});
}

const pct = (n: number): string => `${Math.round(n * 100) / 100}%`;

/**
 * Whether a coverage report carries a native `coverage.thresholds` gate: a
 * project-wide metric number or a glob entry. Vitest fails a run that misses
 * one, whatever the verdict against targets says.
 *
 * @param coverage - the coverage report
 * @returns `true` when the project configured any native threshold
 * @public
 */
export function hasNativeThreshold(coverage: Pick<CoverageReport, "thresholds">): boolean {
	const { global, patterns } = coverage.thresholds;
	return METRICS.some((metric) => typeof global[metric] === "number") || patterns.length > 0;
}

/**
 * Options for {@link formatCoverageVerdict}.
 * @public
 */
export interface FormatCoverageVerdictOptions {
	/**
	 * Set when the project also configures a native `coverage.thresholds`
	 * gate. A missed target then drops the "This does not fail the run."
	 * sentence, because a missed threshold does fail it.
	 */
	readonly gated?: boolean | undefined;
}

/**
 * One line that states a coverage verdict, or `null` when there is nothing
 * to say: the run collected no coverage, or the project sets no targets.
 *
 * @param verdict - the verdict to state
 * @param options - whether a native threshold gate is also configured
 * @returns the line, e.g. `"Coverage targets: missed (lines 62.5% of 70%). This does not fail the run."`
 * @public
 */
export function formatCoverageVerdict(
	verdict: CoverageVerdict,
	options: FormatCoverageVerdictOptions = {},
): string | null {
	const files =
		verdict.filesBelowTarget > 0
			? `${verdict.filesBelowTarget} ${verdict.filesBelowTarget === 1 ? "file is" : "files are"} below target`
			: null;
	if (verdict.status === "not-evaluated") {
		return verdict.reason === "scoped" ? "Coverage targets: not evaluated (filtered run)." : null;
	}
	if (verdict.status === "met") {
		return files === null ? "Coverage targets: met." : `Coverage targets: met. ${files}.`;
	}
	const metrics = verdict.missed.map((m) => `${m.metric} ${pct(m.actual)} of ${pct(m.target)}`).join(", ");
	const tail = files === null ? "" : ` ${files}.`;
	// A missed target never fails a run, but with a native threshold also
	// configured the run may still fail on that, so the line stays silent.
	const harmless = options.gated === true ? "" : " This does not fail the run.";
	return `Coverage targets: missed (${metrics}).${tail}${harmless}`;
}
