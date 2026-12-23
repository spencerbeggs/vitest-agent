// Pure formatter for `db query`'s table output.
//
// Renders the row array returned by a read-only SQL query as
// whitespace-padded tabular text. The JSON format is the command's own
// `CliFormat.printJson` call.

import { Fmt } from "@effected/cli-kit";

export type DbQueryRow = Record<string, unknown>;

const renderCell = (value: unknown): string => {
	if (value === null || value === undefined) return "NULL";
	if (typeof value === "object") return JSON.stringify(value);
	return String(value);
};

/**
 * Render query rows as whitespace-padded tabular text.
 *
 * Column headers in the first line, one row per line,
 * each cell padded to its column's widest value, measured in terminal
 * columns (`Fmt.width`: a wide character counts two). An empty result set
 * renders as `(0 rows)`.
 */
export const formatDbQuery = (rows: ReadonlyArray<DbQueryRow>): string => {
	if (rows.length === 0) {
		return "(0 rows)";
	}
	const columns = Object.keys(rows[0]);
	const cells = rows.map((row) => columns.map((col) => renderCell(row[col])));
	const widths = columns.map((col, i) => Math.max(Fmt.width(col), ...cells.map((row) => Fmt.width(row[i]))));
	const renderLine = (values: ReadonlyArray<string>): string =>
		values
			.map((value, i) => Fmt.pad(value, widths[i]))
			.join("  ")
			.trimEnd();
	return [renderLine(columns), ...cells.map(renderLine)].join("\n");
};
