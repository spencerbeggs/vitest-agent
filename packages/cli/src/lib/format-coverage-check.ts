// Markdown rendering for `vitest-agent coverage check` and `rebaseline`.

import type { CoverageCheckResult, CoverageRebaselineResult } from "@vitest-agent/engine";
import { formatCoverageRegression, formatCoverageVerdict } from "@vitest-agent/sdk";

const pct = (n: number): string => `${Math.round(n * 100) / 100}%`;

const scopeLabel = (scope: string): string => (scope === "all" ? "the whole workspace" : `scope \`${scope}\``);

/**
 * Render a coverage check outcome as markdown.
 *
 * @param result - the outcome of `coverageCheckEffect`
 * @returns the report text, without a trailing newline
 */
export const formatCoverageCheck = (result: CoverageCheckResult): string => {
	if (result.status === "no-coverage") {
		return [
			"## Coverage check: no data",
			"",
			`No coverage is recorded for ${scopeLabel(result.scope)}.`,
			"Run the suite with coverage first, in the same scope: `vitest run --coverage`.",
		].join("\n");
	}
	const { totals, source } = result;
	const commit = source.commitSha === null ? "" : ` at \`${source.commitSha.slice(0, 7)}\``;
	const targets =
		formatCoverageVerdict(result.targets, { gated: true }) ??
		(result.targets.reason === "no-targets"
			? "Coverage targets: none configured."
			: "Coverage targets: not evaluated.");
	const lines = [
		`## Coverage check: ${result.ok ? "passed" : "failed"}`,
		"",
		`Read from the coverage run of ${source.timestamp}${commit}, ${scopeLabel(result.scope)}.`,
		"",
		`- Totals: lines ${pct(totals.lines)}, functions ${pct(totals.functions)}, branches ${pct(totals.branches)}, statements ${pct(totals.statements)}`,
		`- ${formatCoverageRegression(result.regression)}`,
		`- ${targets}`,
	];
	if (result.failed.includes("regression")) {
		lines.push(
			"",
			"If the drop is deliberate, accept the current totals as the baseline: `vitest-agent coverage rebaseline`.",
		);
	}
	return lines.join("\n");
};

/**
 * Render a rebaseline outcome as markdown.
 *
 * @param result - the outcome of `coverageRebaselineEffect`
 * @returns the report text, without a trailing newline
 */
export const formatCoverageRebaseline = (result: CoverageRebaselineResult): string => {
	if (result.status === "no-coverage") {
		return `No coverage is recorded for ${scopeLabel(result.scope)}, so there is nothing to rebaseline.`;
	}
	const b = result.baseline;
	return `Baseline for ${scopeLabel(result.scope)} set to lines ${pct(b.lines)}, functions ${pct(b.functions)}, branches ${pct(b.branches)}, statements ${pct(b.statements)}.`;
};
