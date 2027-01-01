// Turn a run record (`run.json`) into the rows `DataStore.importRuns`
// writes (issue 810). Pure: the caller reads the file and owns the store.

import type { AgentReport, RunOrigin, RunReportFile } from "@vitest-agent/sdk";
import type { ImportedRunInput, ImportedTestFailureInput } from "../services/DataStore.js";

/** Longest error message kept for one imported failure. */
const MAX_ERROR_MESSAGE_LENGTH = 500;

const erroredBeforeCollection = (report: AgentReport): boolean =>
	report.projectKey === undefined &&
	report.project === undefined &&
	report.summary.total === 0 &&
	report.failed.length === 0 &&
	report.unhandledErrors.length > 0;

/**
 * The rows one run record imports as: one per project report, each with the
 * tests that failed in it.
 *
 * @remarks
 * `fallbackOrigin` is used only when the record does not name its own
 * origin (a record written before `origin` existed). A run record lists
 * failing modules only, so the rows carry no test that passed. A failing
 * module with no failed test (a collection error, a hook that threw)
 * contributes to the run's `reason` and adds no failure row. A report of an
 * error that stopped the run before collection names no project and holds no
 * test, so it imports as nothing.
 *
 * @public
 */
export const importedRunsOf = (file: RunReportFile, fallbackOrigin: RunOrigin): ReadonlyArray<ImportedRunInput> => {
	const origin = file.origin ?? fallbackOrigin;
	const recorded = file.reports.filter((report) => !erroredBeforeCollection(report));
	return recorded.map((report): ImportedRunInput => {
		const project = report.projectKey ?? report.project ?? "default";
		const failures: ImportedTestFailureInput[] = [];
		for (const mod of report.failed) {
			for (const test of mod.tests) {
				if (test.state !== "failed") continue;
				const message = test.errors?.[0]?.message;
				failures.push({
					modulePath: mod.file,
					fullName: test.fullName,
					duration: test.duration ?? null,
					errorMessage: message === undefined ? null : message.slice(0, MAX_ERROR_MESSAGE_LENGTH),
				});
			}
		}
		return {
			importKey: [
				origin.kind,
				origin.provider ?? "",
				origin.runId ?? "",
				origin.attempt ?? "",
				origin.job ?? "",
				project,
				report.timestamp,
			].join("|"),
			origin: origin.kind,
			provider: origin.provider ?? null,
			runId: origin.runId ?? null,
			attempt: origin.attempt ?? null,
			job: origin.job ?? null,
			commitSha: origin.commit ?? null,
			ref: origin.ref ?? null,
			project,
			timestamp: report.timestamp,
			reason: report.reason,
			total: report.summary.total,
			passed: report.summary.passed,
			failed: report.summary.failed,
			skipped: report.summary.skipped,
			duration: report.summary.duration,
			scopeKey: report.scope?.key ?? null,
			scopeRepeatable: report.scope?.repeatable ?? null,
			failures,
		};
	});
};
