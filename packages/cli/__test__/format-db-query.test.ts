/**
 * Unit tests for the pure `db query` table formatter.
 */

import { describe, expect, it } from "vitest";
import { formatDbQuery } from "../src/lib/format-db-query.js";

describe("formatDbQuery", () => {
	describe("table format", () => {
		it("should render (0 rows) for an empty result set", () => {
			expect(formatDbQuery([])).toBe("(0 rows)");
		});

		it("should render column headers followed by one line per row", () => {
			const out = formatDbQuery([{ name: "alpha" }, { name: "beta" }]);
			const lines = out.split("\n");
			expect(lines[0]).toBe("name");
			expect(lines[1]).toBe("alpha");
			expect(lines[2]).toBe("beta");
		});

		it("should pad every cell to its column's widest value", () => {
			const out = formatDbQuery([
				{ id: 1, label: "short" },
				{ id: 200, label: "x" },
			]);
			const lines = out.split("\n");
			// Column "id" width is max(2, 1, 3) = 3; "label" width is max(5, 5, 1) = 5.
			expect(lines[0]).toBe("id   label");
			expect(lines[1]).toBe("1    short");
			expect(lines[2]).toBe("200  x");
		});

		it("should align a column holding wide characters by terminal columns", () => {
			const out = formatDbQuery([
				{ name: "日本", n: 1 },
				{ name: "abc", n: 2 },
			]);
			// "日本" takes four columns, so the column is four wide, not three.
			expect(out.split("\n")).toEqual(["name  n", "日本  1", "abc   2"]);
		});

		it("should render NULL for null and undefined cell values", () => {
			const out = formatDbQuery([{ a: null, b: undefined }]);
			const lines = out.split("\n");
			expect(lines[0]).toBe("a     b");
			expect(lines[1]).toBe("NULL  NULL");
		});

		it("should stringify mixed-type columns", () => {
			const out = formatDbQuery([{ n: 42, s: "text", flag: 0 }]);
			const lines = out.split("\n");
			expect(lines[1]).toContain("42");
			expect(lines[1]).toContain("text");
			expect(lines[1]).toContain("0");
		});
	});
});
