import type { CellOptions, DispatchInputs } from "@vitest-agent/sdk";
import { formatUnhandledErrorLines } from "../../errored-run.js";
import type { Cell } from "../cell-types.js";
import { withErroredRun } from "../errored-cell.js";
import { buildFooter } from "../footer.js";
import {
	formatCoverageTargetLine,
	formatFailure,
	formatProjectsTable,
	formatTrendLine,
	formatWorkspaceTotal,
} from "../helpers.js";

const DEFAULT_WIDTH = 80;

const renderAgent = (inputs: DispatchInputs, opts: CellOptions): string => {
	const sections: string[][] = [];
	const projects = formatProjectsTable(inputs.projects);
	if (projects.length > 0) sections.push([...projects]);
	if (inputs.state.failures.length > 0) {
		const failureLines = ["Failures:"];
		for (const failure of inputs.state.failures) {
			failureLines.push(...formatFailure(failure, DEFAULT_WIDTH, opts.link));
		}
		sections.push(failureLines);
	}
	const unhandled = formatUnhandledErrorLines(inputs.state.unhandledErrors);
	if (unhandled.length > 0) sections.push([...unhandled]);
	const summaryLines: string[] = [];
	const target = formatCoverageTargetLine(inputs.state);
	if (target !== null) summaryLines.push(target);
	const trend = formatTrendLine(inputs.trend);
	if (trend !== null) summaryLines.push(trend);
	if (summaryLines.length > 0) sections.push(summaryLines);
	if (inputs.projects.length > 0) {
		sections.push([formatWorkspaceTotal(inputs.projects)]);
	}
	return `${sections.map((section) => section.join("\n")).join("\n\n")}\n${buildFooter(inputs)}`;
};

export const renderWorkspaceFail: Cell = {
	agent: withErroredRun(renderAgent),
};
