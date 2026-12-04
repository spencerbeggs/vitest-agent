/**
 * Format the note shown under the coverage of a run that exercised a
 * subset of the project's test files. Its totals are lower than a whole
 * run's by construction, so they are not judged against the project's
 * coverage targets, and they compare only with other runs of the same
 * scope (issue #807). Vitest's native `coverage.thresholds` check, when
 * the project sets one, still applies to the run.
 *
 * @param testedFileCount - number of test files that actually ran
 * @param totalFileCount - total number of test files in the project, when
 *   known. Some callers (formatters working from a persisted
 *   `CoverageReport`, which tracks only the tested-file list) cannot supply
 *   this; the note degrades to `"(N test files)"` when omitted.
 * @returns the note text, e.g. `"Coverage is from a filtered run (2 of 47 test files)"`
 * @public
 */
export function formatScopedCoverageNote(testedFileCount: number, totalFileCount?: number): string {
	const suffix = totalFileCount !== undefined ? `${testedFileCount} of ${totalFileCount}` : `${testedFileCount}`;
	return `Coverage is from a filtered run (${suffix} test files)`;
}
