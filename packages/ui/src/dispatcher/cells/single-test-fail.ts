import type { CellOptions, DispatchInputs } from "@vitest-agent/sdk";
import { formatTotalsLine } from "../../counts.js";
import { formatUnhandledErrorLines } from "../../errored-run.js";
import { statusGlyph } from "../../theme.js";
import type { Cell } from "../cell-types.js";
import { withErroredRun } from "../errored-cell.js";
import { buildFooter } from "../footer.js";
import { formatDisplayDuration, formatFailure, formatTestName, soleTest } from "../helpers.js";

const DEFAULT_WIDTH = 80;

const renderAgent = (inputs: DispatchInputs, opts: CellOptions): string => {
	const test = soleTest(inputs.state);
	if (test === undefined) return "";
	const duration = test.durationMs ?? 0;
	const header = `${statusGlyph("failure")} ${formatTestName(test)} (${formatDisplayDuration(duration)})`;
	const failure = inputs.state.failures[0];
	const unhandled = inputs.state.unhandledErrors;
	const lines = [
		header,
		formatTotalsLine({ label: "Tests", ...inputs.state.totals, unhandledErrors: unhandled.length }),
		...(failure === undefined ? [] : formatFailure(failure, DEFAULT_WIDTH, opts.link)),
		...formatUnhandledErrorLines(unhandled),
	];
	return `${lines.join("\n")}\n${buildFooter(inputs)}`;
};

export const renderSingleTestFail: Cell = {
	agent: withErroredRun(renderAgent),
};
