/**
 * How an errored run reads on every agent-string surface, shared by
 * `renderAgent` and the dispatcher's fail cells: a run that failed before any
 * test started says so instead of printing 0/0 totals (issues #865, #793),
 * and an error shows several lines of its message and where it came from.
 *
 * @packageDocumentation
 */

import { Fmt } from "@effected/cli-kit";
import type { FailureRecord, RenderState, ReportError } from "@vitest-agent/sdk";
import { SUITE_FAILURE_LABEL, SUITE_LOAD_FAILURE_LABEL } from "./synthesize.js";

/** Printed in place of the totals. It claims no cause the data does not prove. */
export const NO_TESTS_RAN = "No tests ran because of an error before they started.";

/** Message lines shown for one error, enough for a `runScript` output tail's useful end. */
const MAX_ERROR_LINES = 40;
/** Wide enough for a compiler diagnostic. */
const MAX_ERROR_WIDTH = 200;

/** The synthetic record a module that failed to load is reported as. */
export const isLoadFailure = (f: FailureRecord): boolean =>
	f.testName === SUITE_LOAD_FAILURE_LABEL && f.suitePath.length === 0;

/** A synthetic record for an error that belongs to a module or suite, not to a test. */
export const isSuiteFailure = (f: FailureRecord): boolean =>
	(f.testName === SUITE_LOAD_FAILURE_LABEL || f.testName === SUITE_FAILURE_LABEL) && f.suitePath.length === 0;

/** A suite-level error in full: its message lines, then its location when known. */
export const suiteErrorLines = (error: ReportError): ReadonlyArray<string> => {
	const location = errorLocation(error.stack);
	const message = errorLines(error.message, " (use the test_errors MCP tool for the full message)");
	return [...message, ...(location !== undefined ? [`at ${location}`] : [])];
};

/**
 * Whether the run has an error and no real test: no test was collected, only
 * unhandled errors or modules that failed to load.
 */
export const erroredBeforeTests = (state: RenderState): boolean => {
	const loadFailures = state.failures.filter(isLoadFailure).length;
	if (loadFailures === 0 && state.unhandledErrors.length === 0) return false;
	const { passCount, failCount, skipCount, timeoutCount } = state.totals;
	return passCount + failCount + skipCount + timeoutCount - loadFailures === 0;
};

/**
 * The non-blank lines of a message, escape-free and bounded: a long one keeps
 * its first line and its end. `hint` follows the count of omitted lines.
 */
export const errorLines = (message: string, hint = ""): ReadonlyArray<string> => {
	const all = Fmt.sanitize(message)
		.split(/\r?\n/)
		.filter((line) => line.trim() !== "")
		.map((line) => Fmt.truncate(line.trimEnd(), MAX_ERROR_WIDTH));
	if (all.length <= MAX_ERROR_LINES) return all;
	return [all[0] ?? "", `... ${all.length - MAX_ERROR_LINES} lines omitted${hint}`, ...all.slice(1 - MAX_ERROR_LINES)];
};

const FRAME_LOCATION = /^.+:\d+:\d+$/;

/**
 * The last token of a stack line, without the parentheses around it. Cut out
 * before the pattern runs: an unanchored match over the whole line is
 * quadratic, and a stack opens with the message, which can be any length.
 */
const lastToken = (line: string): string => {
	const trimmed = line.trimEnd();
	const end = trimmed.endsWith(")") ? trimmed.slice(0, -1) : trimmed;
	return end.split(/[\s()]/).at(-1) ?? "";
};

/** `file:line:column` of the first stack frame outside dependencies and Node, when there is one. */
export const errorLocation = (stack: string | undefined): string | undefined => {
	for (const line of stack?.split("\n") ?? []) {
		if (line.includes("/node_modules/") || line.includes("node:")) continue;
		const location = lastToken(line);
		if (FRAME_LOCATION.test(location)) return location;
	}
	return undefined;
};

/**
 * The `Unhandled errors:` block: the first error with its message lines, any
 * later one with its first line, each with its location when known. Empty
 * when there are none. Cut lines name no tool: a run that failed before
 * collection is not recorded, so `test_errors` would answer about another run.
 */
export const formatUnhandledErrorLines = (errors: ReadonlyArray<ReportError>): ReadonlyArray<string> => {
	if (errors.length === 0) return [];
	const lines = ["Unhandled errors:"];
	errors.forEach((error, index) => {
		const [first = "", ...rest] = errorLines(error.message);
		lines.push(`- ${first}`);
		if (index === 0) lines.push(...rest.map((line) => `  ${line}`));
		const location = errorLocation(error.stack);
		if (location !== undefined) lines.push(`  at ${location}`);
	});
	return lines;
};
