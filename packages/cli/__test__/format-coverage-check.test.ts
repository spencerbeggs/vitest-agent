// Issue 808: the markdown `vitest-agent coverage check` prints.

import type { CoverageCheckResult } from "@vitest-agent/engine";
import { describe, expect, it } from "vitest";
import { formatCoverageCheck, formatCoverageRebaseline } from "../src/lib/format-coverage-check.js";

const totals = (pct: number) => ({ lines: pct, functions: pct, branches: pct, statements: pct });

const checked = (
	overrides: Partial<Extract<CoverageCheckResult, { status: "checked" }>> = {},
): CoverageCheckResult => ({
	status: "checked",
	ok: true,
	scope: "all",
	project: "app",
	source: {
		runId: 1,
		timestamp: "2026-01-02T00:00:00.000Z",
		scopeKey: "all",
		commitSha: "abcdef0123456789",
		branch: "main",
		dirty: false,
		worktreeDir: "/repo",
	},
	totals: totals(82.456),
	regression: { status: "held", tolerance: "standard", regressed: [] },
	targets: { status: "met", missed: [], filesBelowTarget: 0 },
	failed: [],
	...overrides,
});

describe("formatCoverageCheck", () => {
	it("states the run it read, the totals and both judgements", () => {
		expect(formatCoverageCheck(checked())).toBe(
			[
				"## Coverage check: passed",
				"",
				"Read from the coverage run of 2026-01-02T00:00:00.000Z at `abcdef0`, the whole workspace.",
				"",
				"- Totals: lines 82.46%, functions 82.46%, branches 82.46%, statements 82.46%",
				"- Coverage baseline: held.",
				"- Coverage targets: met.",
			].join("\n"),
		);
	});

	it("points at rebaseline when the baseline regressed", () => {
		const text = formatCoverageCheck(
			checked({
				ok: false,
				scope: "projects=app",
				failed: ["regression"],
				regression: {
					status: "regressed",
					tolerance: "standard",
					regressed: [{ metric: "lines", baseline: 85, floor: 85, actual: 79 }],
				},
				targets: { status: "not-evaluated", reason: "scoped", missed: [], filesBelowTarget: 0 },
			}),
		);
		expect(text).toContain("## Coverage check: failed");
		expect(text).toContain("scope `projects=app`");
		expect(text).toContain("- Coverage baseline: regressed (lines 79% is below 85%).");
		expect(text).toContain("- Coverage targets: not evaluated (filtered run).");
		expect(text).toContain("`vitest-agent coverage rebaseline`");
	});

	it("says so when no targets are configured or no coverage is recorded", () => {
		expect(
			formatCoverageCheck(
				checked({ targets: { status: "not-evaluated", reason: "no-targets", missed: [], filesBelowTarget: 0 } }),
			),
		).toContain("- Coverage targets: none configured.");
		expect(formatCoverageCheck({ status: "no-coverage", ok: false, scope: "all", project: null })).toContain(
			"No coverage is recorded for the whole workspace.",
		);
	});
});

describe("formatCoverageRebaseline", () => {
	it("states the new baseline", () => {
		expect(
			formatCoverageRebaseline({
				status: "rebaselined",
				scope: "all",
				project: "app",
				baseline: totals(79),
				previous: totals(85),
			}),
		).toBe("Baseline for the whole workspace set to lines 79%, functions 79%, branches 79%, statements 79%.");
		expect(formatCoverageRebaseline({ status: "no-coverage", scope: "tags=e2e" })).toContain("nothing to rebaseline");
	});
});
