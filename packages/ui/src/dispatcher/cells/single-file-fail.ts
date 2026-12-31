import type { CellOptions, DispatchInputs } from "@vitest-agent/sdk";
import { formatUnhandledErrorLines } from "../../errored-run.js";
import type { Cell } from "../cell-types.js";
import { withErroredRun } from "../errored-cell.js";
import { buildFooter } from "../footer.js";
import { formatDisplayDuration, formatFailure, soleModulePath } from "../helpers.js";

const DEFAULT_WIDTH = 80;

const renderAgent = (inputs: DispatchInputs, opts: CellOptions): string => {
	const modulePath = soleModulePath(inputs.state);
	if (modulePath === undefined) return "";
	const { passCount, failCount, skipCount, timeoutCount, durationMs } = inputs.state.totals;
	const total = passCount + failCount + skipCount + timeoutCount;
	const parts = [`${passCount}/${total} passed`];
	if (failCount > 0) parts.push(`${failCount} failed`);
	if (timeoutCount > 0) parts.push(`${timeoutCount} timed out`);
	if (skipCount > 0) parts.push(`${skipCount} skipped`);
	const header = `${modulePath}: ${parts.join(", ")} (${formatDisplayDuration(durationMs)})`;
	const sections: string[] = [header];
	if (inputs.state.failures.length > 0) {
		sections.push("Failures:");
		for (const failure of inputs.state.failures) {
			sections.push(...formatFailure(failure, DEFAULT_WIDTH, opts.link));
		}
	}
	sections.push(...formatUnhandledErrorLines(inputs.state.unhandledErrors));
	return `${sections.join("\n")}\n${buildFooter(inputs)}`;
};

export const renderSingleFileFail: Cell = {
	agent: withErroredRun(renderAgent),
};
