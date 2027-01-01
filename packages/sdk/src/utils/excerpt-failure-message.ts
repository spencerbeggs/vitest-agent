const NAMED_ASSERTION = /\bAssertionError\b/;
// Loose: source lines and command output can read like this too, so a named
// assertion anywhere in the message wins over it.
const ASSERTION_LINE = /\bAssertionError\b|\bexpected\b.*\b(to|but|received)\b/i;

/**
 * The lines of a failure message a summary shows: the first one, then the
 * assertion, or the last line when none reads as one. A message whose first
 * line is its assertion keeps that line alone. `omitted` counts the
 * non-blank lines left out.
 *
 * The message is expected to be free of ANSI escapes; each shown line is
 * trimmed.
 *
 * @public
 */
export const excerptFailureMessage = (
	message: string,
): { readonly lines: ReadonlyArray<string>; readonly omitted: number } => {
	const all = message
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter((line) => line !== "");
	const [first, ...rest] = all;
	if (first === undefined) return { lines: [], omitted: 0 };
	const key =
		rest.find((line) => NAMED_ASSERTION.test(line)) ??
		rest.find((line) => ASSERTION_LINE.test(line)) ??
		(ASSERTION_LINE.test(first) ? undefined : rest.at(-1));
	const lines = key === undefined ? [first] : [first, key];
	return { lines, omitted: all.length - lines.length };
};
