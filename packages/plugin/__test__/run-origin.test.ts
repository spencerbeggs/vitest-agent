import { describe, expect, it } from "vitest";
import { runOriginOf } from "../src/utils/run-origin.js";

describe("runOriginOf", () => {
	it("is a local run outside CI", () => {
		expect(runOriginOf({})).toEqual({ kind: "local" });
	});

	it("carries the GitHub Actions run coordinates", () => {
		expect(
			runOriginOf({
				GITHUB_ACTIONS: "true",
				GITHUB_RUN_ID: "9001",
				GITHUB_RUN_ATTEMPT: "2",
				GITHUB_JOB: "test",
				GITHUB_SHA: "abc123",
				GITHUB_REF_NAME: "main",
			}),
		).toEqual({
			kind: "ci",
			provider: "github-actions",
			runId: "9001",
			attempt: "2",
			job: "test",
			commit: "abc123",
			ref: "main",
		});
	});

	it("leaves out coordinates the environment does not have", () => {
		expect(runOriginOf({ GITHUB_ACTIONS: "true", GITHUB_SHA: "abc123" })).toEqual({
			kind: "ci",
			provider: "github-actions",
			commit: "abc123",
		});
	});

	it("is a CI run with no coordinates under a bare CI variable", () => {
		const origin = runOriginOf({ CI: "true" });
		expect(origin.kind).toBe("ci");
		expect(origin.runId).toBeUndefined();
	});
});
