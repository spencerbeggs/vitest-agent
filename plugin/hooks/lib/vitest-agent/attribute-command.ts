import { ShellExports } from "@effected/env";
import { ShellCommand, ShellSyntax } from "@effected/shell";
import { isVitestInvocation } from "@vitest-agent/sdk";
import { Option } from "effect";

/**
 * The ids a Vitest run started from the shell carries so the reporter can
 * attribute it. Each becomes one `VITEST_AGENT_*` assignment in front of the
 * command that runs Vitest.
 */
export interface RunAttribution {
	readonly conversationId: string;
	readonly agentId: string;
	readonly parentAgentId?: string;
}

/**
 * A command longer than this is left alone. The parse is linear, but the hook
 * has a timeout and fails open, and no real test command is this long.
 */
export const MAX_COMMAND_LENGTH = 256 * 1024;

/**
 * Words that may stand in front of a command and take no assignment after
 * them: the prefix goes after these, in front of the command itself.
 */
const LEADING_WORDS: ReadonlySet<string> = new Set(["do", "then", "else", "elif", "{", "!", "if", "while", "until"]);

/** Wrappers that drop or do not pass on an assignment written before them. */
const UNSAFE_WRAPPERS: ReadonlySet<string> = new Set(["sudo"]);

const assignments = (attribution: RunAttribution): string =>
	[
		`VITEST_AGENT_CONVERSATION_ID=${ShellExports.quote(attribution.conversationId)}`,
		`VITEST_AGENT_AGENT_ID=${ShellExports.quote(attribution.agentId)}`,
		...(attribution.parentAgentId === undefined
			? []
			: [`VITEST_AGENT_PARENT_AGENT_ID=${ShellExports.quote(attribution.parentAgentId)}`]),
	].join(" ");

/**
 * Put the attribution in front of every simple command in `command` that
 * runs Vitest, and return the new command. The same text comes back when no
 * command runs Vitest, or when the command cannot be read with confidence.
 *
 * The command is segmented with `@effected/shell`, so a run that is not the
 * first command (`cd pkg && pnpm vitest run`) is found, and the assignments
 * scope to that one process. `vitestScripts` names the `package.json` scripts
 * that run Vitest.
 */
export const attributeCommand = (
	command: string,
	vitestScripts: ReadonlySet<string>,
	attribution: RunAttribution,
): string => {
	if (command.length > MAX_COMMAND_LENGTH) return command;
	const script = ShellSyntax.parse(command);
	if (script.diagnostics.length > 0) return command;

	const inserts: number[] = [];
	for (const segment of script.segments) {
		if (segment.role !== "command") continue;
		const resolved = ShellCommand.fromSegment(segment);
		if (Option.isNone(resolved.name)) continue;
		if (resolved.wrappers.some((wrapper) => UNSAFE_WRAPPERS.has(wrapper))) continue;
		// An assignment the user wrote already names the agent: leave the run alone.
		if (segment.assignments.some((assignment) => assignment.name.startsWith("VITEST_AGENT_"))) continue;

		const first = segment.assignments[0];
		const start =
			first !== undefined
				? first.start
				: segment.words.find((word) => !LEADING_WORDS.has(Option.getOrElse(word.literal, () => "")))?.start;
		if (start === undefined) continue;
		// The text the Vitest patterns read starts at the command, past any
		// assignment the user wrote.
		const afterAssignments = segment.assignments.at(-1)?.end ?? start;
		const text = command.slice(first !== undefined ? afterAssignments : start, segment.end).trimStart();
		if (isVitestInvocation(text, vitestScripts)) inserts.push(start);
	}
	if (inserts.length === 0) return command;

	const prefix = `${assignments(attribution)} `;
	let out = command;
	for (const offset of inserts.sort((a, b) => b - a)) {
		out = `${out.slice(0, offset)}${prefix}${out.slice(offset)}`;
	}
	return out;
};
