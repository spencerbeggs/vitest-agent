import { describe, expect, it } from "vitest";
import type { TestObservation, TestSeriesStats } from "../src/index.js";
import { suggestedActionsFromRunDiagnostics } from "../src/utils/run-diagnostics-actions.js";
import { suggestTags, summarizeTestSeries, tagSuggestionNotices } from "../src/utils/tag-suggestions.js";

const at = (n: number): string => `2026-06-0${n}T00:00:00.000Z`;
const obs = (n: number, state: "passed" | "failed", durationMs: number | null, retried = false): TestObservation => ({
	timestamp: at(n),
	state,
	durationMs,
	retried,
});
const key = (fullName: string, modulePath = "src/a.test.ts") => ({ project: "app", modulePath, fullName });
const timed = (fullName: string, durations: number[], tags: string[] | null, modulePath?: string): TestSeriesStats =>
	summarizeTestSeries(
		key(fullName, modulePath),
		durations.map((d, i) => obs(i + 1, "passed", d)),
		tags,
	);

describe("summarizeTestSeries", () => {
	it("takes the median and the maximum of the recorded durations", () => {
		const s = timed("t", [10, 5000, 20, 30], []);
		expect(s.medianMs).toBe(25);
		expect(s.maxMs).toBe(5000);
		expect(s.timedRuns).toBe(4);
	});

	it("leaves a result without a duration out of the timing", () => {
		const s = summarizeTestSeries(key("t"), [obs(1, "passed", null), obs(2, "passed", 40)], []);
		expect(s.runs).toBe(2);
		expect(s.timedRuns).toBe(1);
		expect(s.medianMs).toBe(40);
	});

	it("reports no duration when none was recorded", () => {
		const s = summarizeTestSeries(key("t"), [obs(1, "passed", null)], []);
		expect(s.medianMs).toBeNull();
		expect(s.maxMs).toBeNull();
	});

	it("calls a failure after a pass oscillation", () => {
		const s = summarizeTestSeries(key("t"), [obs(1, "passed", 1), obs(2, "failed", 1), obs(3, "passed", 1)], []);
		expect(s.oscillates).toBe(true);
		expect(s.passCount).toBe(2);
		expect(s.failCount).toBe(1);
	});

	it("does not call a clean recovery oscillation", () => {
		const s = summarizeTestSeries(key("t"), [obs(1, "failed", 1), obs(2, "failed", 1), obs(3, "passed", 1)], []);
		expect(s.oscillates).toBe(false);
	});

	it("counts passes that needed a retry", () => {
		const s = summarizeTestSeries(key("t"), [obs(1, "passed", 1, true), obs(2, "passed", 1)], []);
		expect(s.retriedCount).toBe(1);
		expect(s.lastTimestamp).toBe(at(2));
	});
});

describe("suggestTags", () => {
	it("suggests the slow tag for an untagged test at the threshold, slowest first", () => {
		const result = suggestTags([
			timed("fast", [10, 10, 10], []),
			timed("slow", [1000, 1200, 1100], ["unit"]),
			timed("slower", [9000, 9000, 9000], []),
		]);
		expect(result.addSlow.map((t) => t.fullName)).toEqual(["slower", "slow"]);
		expect(result.addSlow[1]).toMatchObject({ medianMs: 1100, maxMs: 1200, runs: 3 });
	});

	it("leaves a test already tagged slow out of the additions", () => {
		const result = suggestTags([timed("slow", [5000, 5000, 5000], ["slow"])]);
		expect(result.addSlow).toEqual([]);
		expect(result.removeSlow).toEqual([]);
	});

	it("ignores one slow outlier", () => {
		const result = suggestTags([timed("blip", [10, 10, 30_000], [])]);
		expect(result.addSlow).toEqual([]);
	});

	it("does not judge a duration from fewer than minRuns results", () => {
		const series = [timed("new", [8000, 8000], [])];
		expect(suggestTags(series).addSlow).toEqual([]);
		expect(suggestTags(series).notJudged.tooFewRuns).toBe(1);
		expect(suggestTags(series, { minRuns: 2 }).addSlow).toHaveLength(1);
	});

	it("reports a slow-tagged test only when every recorded duration is below the threshold", () => {
		const result = suggestTags([
			timed("was slow", [50, 40, 60], ["slow"]),
			timed("still spiky", [50, 40, 4000], ["slow"]),
		]);
		expect(result.removeSlow.map((t) => t.fullName)).toEqual(["was slow"]);
	});

	it("honors a custom threshold and tag name", () => {
		const result = suggestTags([timed("t", [300, 300, 300], []), timed("u", [300, 300, 300], ["heavy"])], {
			slowThresholdMs: 200,
			slowTag: "heavy",
		});
		expect(result.slowTag).toBe("heavy");
		expect(result.addSlow.map((t) => t.fullName)).toEqual(["t"]);
	});

	it("suggests the flaky tag for an oscillating or retried test that lacks it", () => {
		const oscillating = summarizeTestSeries(
			key("oscillates"),
			[obs(1, "passed", 1), obs(2, "failed", 1), obs(3, "failed", 1), obs(4, "passed", 1)],
			[],
		);
		const retried = summarizeTestSeries(key("retried"), [obs(1, "passed", 1, true)], []);
		const tagged = summarizeTestSeries(key("tagged"), [obs(1, "passed", 1), obs(2, "failed", 1)], ["flaky"]);
		const recovered = summarizeTestSeries(key("recovered"), [obs(1, "failed", 1), obs(2, "passed", 1)], []);
		const result = suggestTags([retried, tagged, recovered, oscillating]);
		expect(result.addFlaky.map((t) => t.fullName)).toEqual(["oscillates", "retried"]);
		expect(result.addFlaky[0]).toMatchObject({ passCount: 2, failCount: 2, retriedCount: 0, runs: 4 });
	});

	it("does not judge a test whose tags are unknown", () => {
		const result = suggestTags([timed("pruned", [9000, 9000, 9000], null)]);
		expect(result.addSlow).toEqual([]);
		expect(result.notJudged.unknownTags).toBe(1);
	});

	it("lists a file whose tests together run long while some lack the tag", () => {
		const many = Array.from({ length: 12 }, (_, i) => timed(`t${i}`, [900, 900, 900], [], "src/heavy.test.ts"));
		const taggedFile = Array.from({ length: 12 }, (_, i) =>
			timed(`s${i}`, [900, 900, 900], ["slow"], "src/tagged.test.ts"),
		);
		const result = suggestTags([...many, ...taggedFile, timed("light", [5, 5, 5], [], "src/light.test.ts")]);
		expect(result.addSlow).toEqual([]);
		expect(result.addSlowFiles).toEqual([
			{ project: "app", modulePath: "src/heavy.test.ts", totalMedianMs: 10_800, testCount: 12, untaggedCount: 12 },
		]);
	});

	it("keeps the tag on quick tests whose file still runs long as a whole", () => {
		const taggedFile = Array.from({ length: 12 }, (_, i) =>
			timed(`s${i}`, [900, 900, 900], ["slow"], "src/tagged.test.ts"),
		);
		const result = suggestTags([...taggedFile, timed("quick now", [5, 5, 5], ["slow"], "src/light.test.ts")]);
		expect(result.addSlowFiles).toEqual([]);
		expect(result.removeSlow.map((t) => t.fullName)).toEqual(["quick now"]);
		expect(tagSuggestionNotices(result, ["slow"]).map((n) => n.count)).toEqual([1]);
	});
});

describe("tagSuggestionNotices", () => {
	const suggestions = suggestTags([
		timed("slow one", [2000, 2000, 2000], []),
		timed("slow two", [1500, 1500, 1500], []),
		timed("quick now", [5, 5, 5], ["slow"]),
		summarizeTestSeries(key("wobbly"), [obs(1, "passed", 1), obs(2, "failed", 1)], []),
	]);

	it("raises nothing for a tag the project does not define", () => {
		expect(tagSuggestionNotices(suggestions, ["unit", "e2e"])).toEqual([]);
	});

	it("summarizes each defined tier with its strongest example", () => {
		expect(tagSuggestionNotices(suggestions, ["slow", "flaky"])).toEqual([
			{ kind: "add", tag: "slow", count: 2, example: "slow one", evidence: "median 2.0s over 3 runs" },
			{ kind: "remove", tag: "slow", count: 1, example: "quick now", evidence: "at most 5ms over 3 runs" },
			{ kind: "add", tag: "flaky", count: 1, example: "wobbly", evidence: "1 failed, 0 retried of 2 runs" },
		]);
	});

	it("becomes info actions that name the tool and promise no edit", () => {
		const actions = suggestedActionsFromRunDiagnostics({
			performanceHints: [],
			tagSuggestions: tagSuggestionNotices(suggestions, ["slow"]),
		});
		expect(actions.map((a) => a.title)).toEqual([
			"2 tests may belong under the `slow` tag",
			"1 test tagged `slow` may no longer need it",
		]);
		expect(actions[0].severity).toBe("info");
		expect(actions[0].detail).toContain("tag_suggestions");
		expect(actions[0].detail).toContain("Nothing is edited for you");
	});
});
