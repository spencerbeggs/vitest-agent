import { describe, expect, it } from "vitest";
import { AgentPlugin, TAGS } from "../src/index.js";
import { tagPresets } from "../src/utils/tag-presets.js";

describe("tagPresets", () => {
	it("defines unit, int and e2e, in that order", () => {
		expect(tagPresets(false).map((tag) => tag.name)).toEqual(["unit", "int", "e2e"]);
	});

	it("gives int a minute and e2e two", () => {
		const [unit, int, e2e] = tagPresets(false);
		expect(unit?.timeout).toBeUndefined();
		expect(int?.timeout).toBe(60_000);
		expect(e2e?.timeout).toBe(120_000);
	});

	it("retries e2e only in CI", () => {
		expect(tagPresets(false)[2]?.retry).toBe(0);
		expect(tagPresets(true)[2]?.retry).toBe(2);
	});

	it("describes every tag, so --list-tags explains them", () => {
		for (const tag of tagPresets(false)) expect(tag.description).toEqual(expect.any(String));
	});
});

describe("AgentPlugin.TAGS", () => {
	it("is the preset list, spreadable into test.tags beside a project's own tags", () => {
		const tags = [...AgentPlugin.TAGS, { name: "slow" }];
		expect(tags.map((tag) => tag.name)).toEqual(["unit", "int", "e2e", "slow"]);
	});

	it("is also a named export", () => {
		expect(TAGS).toBe(AgentPlugin.TAGS);
	});

	it("cannot be changed by a config that holds it", () => {
		expect(Object.isFrozen(AgentPlugin.TAGS)).toBe(true);
		expect(AgentPlugin.TAGS.every((tag) => Object.isFrozen(tag))).toBe(true);
	});
});
