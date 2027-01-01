import { describe, expect, it } from "vitest";
import { excerptFailureMessage } from "../src/utils/excerpt-failure-message.js";

describe("excerptFailureMessage", () => {
	it("should prefer the AssertionError line over earlier prose that reads like one", () => {
		const message = [
			"Command failed",
			"// the value we expected to be 3",
			"AssertionError: expected 4 to be 3",
			"at x",
		].join("\n");

		expect(excerptFailureMessage(message)).toEqual({
			lines: ["Command failed", "AssertionError: expected 4 to be 3"],
			omitted: 2,
		});
	});

	it("should fall back to an assertion without the AssertionError name", () => {
		expect(excerptFailureMessage("Timed out\nexpected 4 to be 3\nlast").lines).toEqual([
			"Timed out",
			"expected 4 to be 3",
		]);
	});
});
