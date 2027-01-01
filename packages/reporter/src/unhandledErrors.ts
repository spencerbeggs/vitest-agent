/**
 * Errors that belong to no test, for the GitHub step summary, `summary.md`
 * and the Actions log block. Without them a run whose `globalSetup` threw
 * reads as an empty run on those surfaces (issues #865, #793).
 *
 * @internal
 */

import type { Block } from "@effected/cli-kit";
import { Doc } from "@effected/cli-kit";
import type { AgentReport } from "@vitest-agent/sdk";

/** The sentence the agent output prints for the same run (ui's `errored-run.ts`). */
export const NO_TESTS_RAN = "No tests ran because of an error before they started.";

/** Enough for the output tail a failing `AgentPlugin.runScript` carries. */
const MAX_MESSAGE_LINES = 40;
const MAX_ERRORS = 5;

/** Whether an error ended the run before any test or module was collected. */
export const erroredBeforeCollection = (reports: ReadonlyArray<AgentReport>): boolean =>
	reports.some((report) => report.unhandledErrors.length > 0) &&
	reports.every((report) => report.summary.total === 0 && report.failed.length === 0);

const boundedMessage = (message: string): string => {
	const lines = message.split(/\r?\n/);
	if (lines.length <= MAX_MESSAGE_LINES) return message;
	const omitted = lines.length - MAX_MESSAGE_LINES;
	return [lines[0], `... ${omitted} lines omitted`, ...lines.slice(1 - MAX_MESSAGE_LINES)].join("\n");
};

/** Each distinct unhandled error's message. Vitest hands every project's report the same ones. */
export const unhandledErrorBlocks = (reports: ReadonlyArray<AgentReport>): ReadonlyArray<Block> => {
	const messages = [...new Set(reports.flatMap((report) => report.unhandledErrors.map((error) => error.message)))];
	const hidden = messages.length - MAX_ERRORS;
	return [
		...messages.slice(0, MAX_ERRORS).map((message) => Doc.verbatim(boundedMessage(message))),
		...(hidden > 0 ? [Doc.paragraph(`(+${hidden} more)`)] : []),
	];
};
