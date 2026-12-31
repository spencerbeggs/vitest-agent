import { Fmt } from "@effected/cli-kit";

/** Total budget for both streams' tails. */
const MAX_LINES = 80;
const MAX_CHARS = 4096;

const clean = (stream: string | undefined): ReadonlyArray<string> => {
	const text = Fmt.stripAnsi(stream ?? "").trimEnd();
	return text === "" ? [] : text.split(/\r?\n/);
};

const sizeOf = (lines: ReadonlyArray<string>): number => lines.reduce((sum, line) => sum + line.length + 1, 0);

/** The last whole lines that fit; a last line longer than the budget keeps its end. */
const lastLines = (lines: ReadonlyArray<string>, maxLines: number, maxChars: number): ReadonlyArray<string> => {
	const kept: string[] = [];
	let chars = 0;
	for (let i = lines.length - 1; i >= 0 && kept.length < maxLines; i--) {
		const line = lines[i] ?? "";
		if (chars + line.length + 1 > maxChars) {
			if (kept.length === 0) kept.push(line.slice(-(maxChars - 1)));
			break;
		}
		kept.unshift(line);
		chars += line.length + 1;
	}
	return kept;
};

const section = (name: string, all: ReadonlyArray<string>, kept: ReadonlyArray<string>): string => {
	if (all.length === 0) return "";
	const cut = sizeOf(kept) < sizeOf(all) ? " (truncated, full output on the process streams)" : "";
	return `\n\n${name}${cut}:\n${kept.join("\n")}`;
};

/**
 * The text `AgentPlugin.runScript` appends to a failure's message (issue
 * #775): the tail of the child's stderr, then of its stdout, each under its
 * own heading and free of ANSI escapes, at most 80 lines and 4 KiB of output
 * in total. A stream that needs less than half leaves the rest to the other.
 * A cut stream's heading says it was truncated. Empty when the child wrote
 * nothing.
 *
 * @internal
 */
export const formatOutputTail = (stderr: string | undefined, stdout: string | undefined): string => {
	const errAll = clean(stderr);
	const outAll = clean(stdout);
	const outShare = lastLines(outAll, MAX_LINES / 2, MAX_CHARS / 2);
	const errKept = lastLines(errAll, MAX_LINES - outShare.length, MAX_CHARS - sizeOf(outShare));
	const outKept = lastLines(outAll, MAX_LINES - errKept.length, MAX_CHARS - sizeOf(errKept));
	return `${section("stderr", errAll, errKept)}${section("stdout", outAll, outKept)}`;
};
