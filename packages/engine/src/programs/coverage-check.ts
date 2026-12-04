// `coverage check` and `coverage rebaseline` programs (issue 808).
//
// The coverage ratchet lives in the database: each coverage run advances
// the baseline of its scope, and nothing rewrites a config file. `check`
// reads the newest recorded coverage of one scope and judges it twice,
// against that baseline and against `coverageTargets`, so a CI step can
// report coverage as its own status beside the test result. `rebaseline`
// accepts the current totals as the new baseline after a deliberate drop.

import type {
	CoverageRegression,
	CoverageTolerance,
	CoverageTotals,
	CoverageVerdict,
	DataStoreError,
	MetricThresholds,
} from "@vitest-agent/sdk";
import { WHOLE_SCOPE_KEY, coverageRegression, coverageVerdict } from "@vitest-agent/sdk";
import { Effect, Option } from "effect";
import type { CoverageRunSource } from "../services/DataReader.js";
import { DataReader } from "../services/DataReader.js";
import { DataStore } from "../services/DataStore.js";

/**
 * Input for {@link coverageCheckEffect}.
 *
 * @public
 */
export interface CoverageCheckInput {
	/** Scope key to check; the whole workspace when omitted. */
	readonly scope?: string | undefined;
	/** Project whose coverage run to read; the one with the newest coverage run when omitted. */
	readonly project?: string | undefined;
	/** Slack allowed below the baseline; `standard` when omitted. */
	readonly tolerance?: CoverageTolerance | undefined;
	/** Whether a regression against the baseline fails the check. Default `true`. */
	readonly regression?: boolean | undefined;
	/** Whether a missed coverage target fails the check. Default `true`. */
	readonly targets?: boolean | undefined;
}

/**
 * The outcome of {@link coverageCheckEffect}.
 *
 * `no-coverage` means the scope has no recorded coverage run, which fails
 * the check: a gate that passes on missing data hides the run that never
 * collected coverage.
 *
 * @public
 */
export type CoverageCheckResult =
	| {
			readonly status: "no-coverage";
			readonly ok: false;
			readonly scope: string;
			readonly project: string | null;
	  }
	| {
			readonly status: "checked";
			readonly ok: boolean;
			readonly scope: string;
			readonly project: string;
			readonly source: CoverageRunSource;
			readonly totals: CoverageTotals;
			readonly regression: CoverageRegression;
			readonly targets: CoverageVerdict;
			/** The judgements that failed the check: `regression`, `targets`, or both. */
			readonly failed: ReadonlyArray<"regression" | "targets">;
	  };

/**
 * The project whose coverage run in `scope` is newest. Every project of one
 * invocation records the same workspace totals, so any of them answers.
 */
const newestCoverageProject = (scope: string) =>
	Effect.gen(function* () {
		const reader = yield* DataReader;
		const projects = yield* reader.getRunsByProject();
		let newest: CoverageRunSource | undefined;
		let project: string | undefined;
		for (const summary of projects) {
			const source = Option.getOrUndefined(yield* reader.getCoverageSource(summary.project, scope));
			if (source === undefined) continue;
			const hasCoverage = Option.isSome(yield* reader.getCoverage(summary.project, scope));
			if (!hasCoverage) continue;
			if (newest === undefined || source.timestamp > newest.timestamp) {
				newest = source;
				project = summary.project;
			}
		}
		return project;
	});

/**
 * Judge the newest recorded coverage of one scope against its baseline and
 * the project's targets.
 *
 * @param input - the scope, project, tolerance and which judgements gate
 * @returns the outcome; `ok` is what the caller turns into an exit code
 * @public
 */
export const coverageCheckEffect = (
	input: CoverageCheckInput = {},
): Effect.Effect<CoverageCheckResult, DataStoreError, DataReader> =>
	Effect.gen(function* () {
		const reader = yield* DataReader;
		const scope = input.scope ?? WHOLE_SCOPE_KEY;
		const project = input.project ?? (yield* newestCoverageProject(scope));
		if (project === undefined) return { status: "no-coverage" as const, ok: false as const, scope, project: null };
		const coverage = Option.getOrUndefined(yield* reader.getCoverage(project, scope));
		const source = Option.getOrUndefined(yield* reader.getCoverageSource(project, scope));
		if (coverage === undefined || source === undefined) {
			return { status: "no-coverage" as const, ok: false as const, scope, project };
		}
		const regression = coverageRegression(coverage, input.tolerance ?? "standard");
		const targets = coverageVerdict(coverage);
		const failed: Array<"regression" | "targets"> = [];
		if (input.regression !== false && regression.status === "regressed") failed.push("regression");
		if (input.targets !== false && targets.status === "missed") failed.push("targets");
		return {
			status: "checked" as const,
			ok: failed.length === 0,
			scope,
			project,
			source,
			totals: coverage.totals,
			regression,
			targets,
			failed,
		};
	});

/**
 * The outcome of {@link coverageRebaselineEffect}.
 *
 * @public
 */
export type CoverageRebaselineResult =
	| { readonly status: "no-coverage"; readonly scope: string }
	| {
			readonly status: "rebaselined";
			readonly scope: string;
			readonly project: string;
			readonly baseline: CoverageTotals;
			/** The baseline it replaced; `null` when the scope had none. */
			readonly previous: MetricThresholds | null;
	  };

/**
 * Set one scope's baseline to its newest recorded totals. The ratchet only
 * moves up by itself, so a deliberate drop (deleting well-tested code)
 * needs this before `check` passes again.
 *
 * @param input - the scope and project, as for {@link coverageCheckEffect}
 * @param now - the time to stamp the baseline with, ISO-8601
 * @returns what was written
 * @public
 */
export const coverageRebaselineEffect = (
	input: Pick<CoverageCheckInput, "scope" | "project">,
	now: string,
): Effect.Effect<CoverageRebaselineResult, DataStoreError, DataReader | DataStore> =>
	Effect.gen(function* () {
		const reader = yield* DataReader;
		const store = yield* DataStore;
		const scope = input.scope ?? WHOLE_SCOPE_KEY;
		const project = input.project ?? (yield* newestCoverageProject(scope));
		if (project === undefined) return { status: "no-coverage" as const, scope };
		const coverage = Option.getOrUndefined(yield* reader.getCoverage(project, scope));
		if (coverage === undefined) return { status: "no-coverage" as const, scope };
		const previous = Option.getOrUndefined(yield* reader.getBaselines("__global__", scope));
		yield* store.writeBaselines(
			{ updatedAt: now, global: { ...coverage.totals }, patterns: previous?.patterns ?? [] },
			scope,
		);
		return {
			status: "rebaselined" as const,
			scope,
			project,
			baseline: coverage.totals,
			previous: previous === undefined ? null : previous.global,
		};
	});
