import type { CellOptions, DispatchInputs } from "@vitest-agent/sdk";
import { NO_TESTS_RAN, erroredBeforeTests, formatUnhandledErrorLines } from "../errored-run.js";
import type { AgentCellFn } from "./cell-types.js";
import { buildFooter } from "./footer.js";
import { formatFailure } from "./helpers.js";

const DEFAULT_WIDTH = 80;

const renderErroredRun = (inputs: DispatchInputs, opts: CellOptions): string => {
	const sections: Array<ReadonlyArray<string>> = [[NO_TESTS_RAN]];
	if (inputs.state.failures.length > 0) {
		sections.push([
			"Failures:",
			...inputs.state.failures.flatMap((failure) => formatFailure(failure, DEFAULT_WIDTH, opts.link)),
		]);
	}
	const unhandled = formatUnhandledErrorLines(inputs.state.unhandledErrors);
	if (unhandled.length > 0) sections.push(unhandled);
	return `${sections.map((section) => section.join("\n")).join("\n\n")}\n${buildFooter(inputs)}`;
};

/** A fail cell that renders a run which errored before any test started as such. */
export const withErroredRun =
	(cell: AgentCellFn): AgentCellFn =>
	(inputs, opts) =>
		erroredBeforeTests(inputs.state) ? renderErroredRun(inputs, opts) : cell(inputs, opts);
