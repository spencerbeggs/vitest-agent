/**
 * Light end-of-run log block for GitHub Actions.
 *
 * @privateRemarks
 * Wraps a summary of the run in GitHub's collapsed-group log markers so it
 * is collapsed by default in the Actions log viewer and never competes
 * with Vitest's own console output. Pushed alongside `renderGithubSummary`
 * whenever `kit.config.githubActions` is true. All data is derived from
 * fields already on `ReporterRenderInput` / `ReporterKit` — no new
 * plumbing. No ANSI escapes: GitHub renders raw log text.
 *
 * Built as an `@effected/cli-kit` `Doc` (a top-level collapsible is a
 * `::group::`) and rendered with `Render.githubLog`, which also neutralizes
 * any workflow command a project name or path could otherwise inject.
 *
 * The per-project counts come from `summarizeProject`, the same projection
 * the step-summary totals table renders, so a timed-out test reads
 * `timed out` here as it does there instead of folding into `failed`.
 *
 * @internal
 */

import type { Block } from "@effected/cli-kit";
import { CliPath, Doc, Fmt, Render, Status } from "@effected/cli-kit";
import type {
	AgentReport,
	RenderedOutput,
	ReporterKit,
	ReporterRenderInput,
	StrayOutput,
	TestClassification,
} from "@vitest-agent/sdk";
import { coverageVerdict, formatCoverageVerdict, formatStrayOutputNote, hasNativeThreshold } from "@vitest-agent/sdk";
import { summarizeProject } from "./projectSummary.js";
import { NO_TESTS_RAN, erroredBeforeCollection, unhandledErrorBlocks } from "./unhandledErrors.js";

const MAX_NAMED_FILES = 3;

/**
 * The run's stray output. It is a run-level signal (the bytes arrive on one
 * stream shared by every project), so every project report of a run carries
 * the same value and the first one found is the run's; `undefined` when the
 * run wrote nothing past Vitest's console capture.
 */
export const strayOutputOf = (reports: ReadonlyArray<AgentReport>): StrayOutput | undefined =>
	reports.find((report) => report.strayOutput !== undefined)?.strayOutput;

/**
 * Renders a coverage-target file path relative to `process.cwd()` for
 * display, through the kit's `CliPath.shown`: relative and `/`-joined when
 * the file lies under the working directory, as given (never a `../../..`
 * chain) when it does not, and always one terminal-safe line. An in-tree
 * name that merely begins with two dots (`..foo.ts`) stays relative. The
 * working directory itself shows as the path given, not `.`.
 */
export function toDisplayPath(file: string): string {
	const shown = CliPath.shown(process.cwd(), file);
	return shown === "." ? file : shown;
}

const NON_STABLE_CLASSIFICATIONS: ReadonlyArray<TestClassification> = [
	"new-failure",
	"persistent",
	"flaky",
	"recovered",
];

/**
 * `<project>: <passed>/<total> passed, <failed> failed, <timed out> timed out, <skipped> skipped` — every counter
 * shown, zeros included, read from the same `ProjectSummary` the totals table renders.
 */
const projectCounts = (report: AgentReport): Block => {
	const { passCount, failCount, skipCount, timeoutCount = 0 } = summarizeProject(report);
	return Doc.counts({
		label: report.project ?? "default",
		layout: "inline",
		total: () => report.summary.total,
		counters: [
			Doc.counter(Status.core, "success", { key: "passed", label: "passed", n: passCount, showZero: true }),
			Doc.counter(Status.core, "failure", { key: "failed", label: "failed", n: failCount, showZero: true }),
			Doc.counter(Status.core, "warning", { key: "timedOut", label: "timed out", n: timeoutCount, showZero: true }),
			Doc.counter(Status.core, "skip", { key: "skipped", label: "skipped", n: skipCount, showZero: true }),
		],
	});
};

export function renderGithubLog(input: ReporterRenderInput, kit: ReporterKit): RenderedOutput {
	// Coverage is run-level: every project report of a run carries the same
	// one, so the first report that has it speaks for the run. Summing across
	// reports would count each file once per project.
	const runCoverage = input.reports.find((r) => r.coverage)?.coverage;
	const belowTarget = runCoverage?.belowTarget ?? [];
	const names = belowTarget.slice(0, MAX_NAMED_FILES).map((f) => toDisplayPath(f.file));
	const suffix = belowTarget.length > MAX_NAMED_FILES ? `, +${belowTarget.length - MAX_NAMED_FILES} more` : "";

	// Coverage against targets, apart from the test counts (#806).
	const targetLine = formatCoverageVerdict(coverageVerdict(runCoverage), {
		gated: runCoverage !== undefined && hasNativeThreshold(runCoverage),
	});

	const classificationCounts = new Map<TestClassification, number>();
	for (const classification of input.classifications.values()) {
		classificationCounts.set(classification, (classificationCounts.get(classification) ?? 0) + 1);
	}
	const classificationParts = NON_STABLE_CLASSIFICATIONS.filter(
		(kind) => (classificationCounts.get(kind) ?? 0) > 0,
	).map((kind) => `${kind}: ${classificationCounts.get(kind)}`);

	// Run-level: every project report of a run carries the same value, so the
	// first one found is the run's. Same wording as the human and agent notes.
	const stray = strayOutputOf(input.reports);
	const [headline, ...samples] = stray === undefined ? [] : formatStrayOutputNote(stray);

	const body = Doc.concat(
		erroredBeforeCollection(input.reports) ? Doc.paragraph(NO_TESTS_RAN) : input.reports.map(projectCounts),
		unhandledErrorBlocks(input.reports),
		targetLine !== null && Doc.paragraph(targetLine),
		belowTarget.length > 0 &&
			Doc.paragraph(`coverage: ${belowTarget.length} file(s) below target (${names.join(", ")}${suffix})`),
		classificationParts.length > 0 && Doc.paragraph(`classifications: ${classificationParts.join(", ")}`),
		stray !== undefined && Doc.paragraph(`${headline} ${Fmt.plural(stray.bytes, "byte")} recorded.`),
		stray !== undefined && samples.length > 0 && Doc.verbatim(samples.join("\n")),
		kit.config.dbPath !== undefined && Doc.paragraph(`db: ${kit.config.dbPath}`),
	);

	// A `ci` context neutralizes workflow commands by default; `Render.githubLog`
	// neutralizes regardless, since its output is for the Actions runner.
	const ctx = Render.contextOf({ audience: "ci", displayPath: toDisplayPath });
	const content = Render.githubLog([Doc.collapsible("vitest-agent", body)], ctx);
	return { target: "stdout", content, contentType: "text/plain" };
}
