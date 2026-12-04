import type { DispatchInputs } from "@vitest-agent/sdk";
import type { Cell } from "../cell-types.js";
import { buildFooter } from "../footer.js";
import { formatCoverageSummaryLines, formatProjectsTable, formatTrendLine, formatWorkspaceTotal } from "../helpers.js";

const renderAgent = (inputs: DispatchInputs): string => {
	const sections: string[][] = [];
	const projects = formatProjectsTable(inputs.projects);
	if (projects.length > 0) sections.push([...projects]);
	const summaryLines: string[] = [];
	summaryLines.push(...formatCoverageSummaryLines(inputs.state));
	const trend = formatTrendLine(inputs.trend);
	if (trend !== null) summaryLines.push(trend);
	if (summaryLines.length > 0) sections.push(summaryLines);
	if (inputs.projects.length > 0) {
		sections.push([formatWorkspaceTotal(inputs.projects)]);
	}
	return `${sections.map((section) => section.join("\n")).join("\n\n")}\n${buildFooter(inputs)}`;
};

export const renderWorkspacePass: Cell = {
	agent: renderAgent,
};
