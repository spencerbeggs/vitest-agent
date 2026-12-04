import { describe, expect, it } from "vitest";
import { TagColumns, tagUnion } from "../../src/ink/TagColumns.js";
import { renderInk } from "../utils/render-ink.js";

describe("tagUnion", () => {
	it("returns the sorted union of tag names across rows", () => {
		expect(tagUnion([{ unit: 5, int: 1 }, { e2e: 2 }])).toEqual(["e2e", "int", "unit"]);
	});

	it("collapses a lone tag that every test carries (no signal)", () => {
		expect(tagUnion([{ unit: 5 }, { unit: 2 }], 7)).toEqual([]);
	});

	it("keeps a lone tag that only some of the tests carry (issue 816)", () => {
		expect(tagUnion([{ e2e: 4 }, undefined], 20)).toEqual(["e2e"]);
		// Without a total nothing shows that every test carries the tag.
		expect(tagUnion([{ e2e: 4 }])).toEqual(["e2e"]);
	});

	it("returns empty for undefined or empty rows", () => {
		expect(tagUnion([undefined, {}])).toEqual([]);
		expect(tagUnion([])).toEqual([]);
	});
});

describe("TagColumns", () => {
	it("renders every tag in the union as a fixed-width cell, zeros included", async () => {
		const { frame } = await renderInk(<TagColumns tags={["e2e", "int", "unit"]} counts={{ e2e: 25, unit: 37 }} />, 80);
		expect(frame).toBe("e2e:  25  int:   0  unit:  37");
	});

	it("right-aligns a 4-digit count flush against the tag label", async () => {
		const { frame } = await renderInk(<TagColumns tags={["unit"]} counts={{ unit: 1006 }} />, 80);
		expect(frame).toBe("unit:1006");
	});

	it("renders nothing for an empty tag union", async () => {
		const { frame } = await renderInk(<TagColumns tags={[]} counts={{ unit: 5 }} />, 80);
		expect(frame).toBe("");
	});
});
