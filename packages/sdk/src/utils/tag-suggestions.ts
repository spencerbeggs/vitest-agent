// Tag suggestions from recorded history (issue 803). Tier membership is a
// measurement: a test belongs in `slow` because it takes long, in `flaky`
// because it fails intermittently. These functions judge that from what the
// database already holds. They only report; nothing here edits a test file.

import type { TagSuggestionNotice } from "../schemas/RunDiagnostics.js";

/**
 * Tag a slow test is expected to carry, unless the caller names another.
 * @public
 */
export const DEFAULT_SLOW_TAG = "slow";

/**
 * Tag a flaky test is expected to carry, unless the caller names another.
 * @public
 */
export const DEFAULT_FLAKY_TAG = "flaky";

/**
 * Median duration, in milliseconds, at or above which a test counts as slow.
 * @public
 */
export const DEFAULT_SLOW_THRESHOLD_MS = 1000;

/**
 * Summed median duration, in milliseconds, at or above which a file counts
 * as slow.
 * @public
 */
export const DEFAULT_SLOW_FILE_THRESHOLD_MS = 10_000;

/**
 * Recorded results a test needs before its duration is judged.
 * @public
 */
export const DEFAULT_TAG_SUGGESTION_MIN_RUNS = 3;

/**
 * One recorded result of a test.
 * @public
 */
export interface TestObservation {
	readonly timestamp: string;
	readonly state: "passed" | "failed";
	readonly durationMs: number | null;
	/** Whether the result needed a retry: Vitest's flaky flag, or a retry count above zero. */
	readonly retried: boolean;
}

/**
 * What the recorded history says about one test.
 * @public
 */
export interface TestSeriesStats {
	readonly project: string;
	readonly modulePath: string;
	readonly fullName: string;
	/** Recorded results, passed or failed. */
	readonly runs: number;
	/** Results that carried a duration. */
	readonly timedRuns: number;
	readonly medianMs: number | null;
	readonly maxMs: number | null;
	readonly passCount: number;
	readonly failCount: number;
	/** Passes that needed a retry. */
	readonly retriedCount: number;
	/** A failure at or after the earliest pass: oscillation, not a clean recovery. */
	readonly oscillates: boolean;
	readonly lastTimestamp: string;
	/** Tags of the newest recorded result, or `null` when that run is no longer kept. */
	readonly tags: ReadonlyArray<string> | null;
}

const median = (sorted: ReadonlyArray<number>): number | null => {
	if (sorted.length === 0) return null;
	const mid = Math.floor(sorted.length / 2);
	return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/**
 * Fold a test's recorded results into its {@link TestSeriesStats}.
 * @public
 */
export function summarizeTestSeries(
	key: { readonly project: string; readonly modulePath: string; readonly fullName: string },
	observations: ReadonlyArray<TestObservation>,
	tags: ReadonlyArray<string> | null,
): TestSeriesStats {
	const durations = observations
		.map((o) => o.durationMs)
		.filter((d): d is number => d !== null && Number.isFinite(d))
		.sort((a, b) => a - b);
	let passCount = 0;
	let failCount = 0;
	let retriedCount = 0;
	let earliestPass: string | undefined;
	let latestFail: string | undefined;
	let lastTimestamp = "";
	for (const o of observations) {
		if (o.timestamp > lastTimestamp) lastTimestamp = o.timestamp;
		if (o.state === "passed") {
			passCount += 1;
			if (o.retried) retriedCount += 1;
			if (earliestPass === undefined || o.timestamp < earliestPass) earliestPass = o.timestamp;
		} else {
			failCount += 1;
			if (latestFail === undefined || o.timestamp > latestFail) latestFail = o.timestamp;
		}
	}
	return {
		...key,
		runs: observations.length,
		timedRuns: durations.length,
		medianMs: median(durations),
		maxMs: durations.length > 0 ? durations[durations.length - 1] : null,
		passCount,
		failCount,
		retriedCount,
		oscillates: earliestPass !== undefined && latestFail !== undefined && latestFail >= earliestPass,
		lastTimestamp,
		tags,
	};
}

/**
 * Thresholds and tag names for {@link suggestTags}.
 * @public
 */
export interface TagSuggestionOptions {
	readonly slowTag?: string | undefined;
	readonly flakyTag?: string | undefined;
	readonly slowThresholdMs?: number | undefined;
	readonly slowFileThresholdMs?: number | undefined;
	readonly minRuns?: number | undefined;
}

/**
 * A test with the duration evidence behind a `slow` suggestion.
 * @public
 */
export interface SlowTestEvidence {
	readonly project: string;
	readonly modulePath: string;
	readonly fullName: string;
	readonly medianMs: number;
	readonly maxMs: number;
	readonly runs: number;
	readonly lastTimestamp: string;
}

/**
 * A test with the evidence behind a `flaky` suggestion.
 * @public
 */
export interface FlakyTestEvidence {
	readonly project: string;
	readonly modulePath: string;
	readonly fullName: string;
	readonly passCount: number;
	readonly failCount: number;
	readonly retriedCount: number;
	readonly runs: number;
	readonly lastTimestamp: string;
}

/**
 * A file whose tests together run long, some of them without the slow tag.
 * @public
 */
export interface SlowFileEvidence {
	readonly project: string;
	readonly modulePath: string;
	/** Sum of the median durations of the file's tests. */
	readonly totalMedianMs: number;
	readonly testCount: number;
	readonly untaggedCount: number;
}

/**
 * What {@link suggestTags} found, each list ranked strongest evidence first.
 * @public
 */
export interface TagSuggestions {
	readonly slowTag: string;
	readonly flakyTag: string;
	readonly slowThresholdMs: number;
	readonly slowFileThresholdMs: number;
	readonly minRuns: number;
	/** Slow tests that lack the slow tag, slowest first. */
	readonly addSlow: ReadonlyArray<SlowTestEvidence>;
	/** Slow files with untagged tests, longest first. */
	readonly addSlowFiles: ReadonlyArray<SlowFileEvidence>;
	/** Flaky tests that lack the flaky tag, most failures and retries first. */
	readonly addFlaky: ReadonlyArray<FlakyTestEvidence>;
	/** Tests that carry the slow tag, never reached the threshold and sit in a file that is not slow as a whole, fastest first. */
	readonly removeSlow: ReadonlyArray<SlowTestEvidence>;
	/** Tests left out of the judgement, and why. */
	readonly notJudged: {
		/** The newest run of the test is no longer kept, so its tags are unknown. */
		readonly unknownTags: number;
		/** Fewer than `minRuns` timed results. */
		readonly tooFewRuns: number;
	};
}

const positive = (value: number | undefined, fallback: number): number =>
	value !== undefined && Number.isFinite(value) && value > 0 ? value : fallback;

/**
 * Judge which tests should gain or lose the slow and flaky tags.
 *
 * A test is slow when its median recorded duration reaches the threshold
 * over at least `minRuns` timed results. A slow-tagged test is no longer
 * slow only when every recorded duration is below the threshold, so one
 * fast run never suggests removing the tag, and only when its file's tests
 * together stay under the file threshold: a file tagged because it runs
 * long as a whole is made of quick tests. A test is flaky when its
 * results oscillate (a failure at or after its earliest pass) or a pass
 * needed a retry.
 *
 * @public
 */
export function suggestTags(
	series: ReadonlyArray<TestSeriesStats>,
	options: TagSuggestionOptions = {},
): TagSuggestions {
	const slowTag = options.slowTag ?? DEFAULT_SLOW_TAG;
	const flakyTag = options.flakyTag ?? DEFAULT_FLAKY_TAG;
	const slowThresholdMs = positive(options.slowThresholdMs, DEFAULT_SLOW_THRESHOLD_MS);
	const slowFileThresholdMs = positive(options.slowFileThresholdMs, DEFAULT_SLOW_FILE_THRESHOLD_MS);
	const minRuns = Math.max(1, Math.floor(positive(options.minRuns, DEFAULT_TAG_SUGGESTION_MIN_RUNS)));

	const addSlow: SlowTestEvidence[] = [];
	const removeCandidates: Array<{ readonly fileKey: string; readonly evidence: SlowTestEvidence }> = [];
	const addFlaky: FlakyTestEvidence[] = [];
	const files = new Map<
		string,
		{ project: string; modulePath: string; total: number; tests: number; untagged: number }
	>();
	let unknownTags = 0;
	let tooFewRuns = 0;

	for (const s of series) {
		if (s.tags === null) {
			unknownTags += 1;
			continue;
		}
		if ((s.oscillates || s.retriedCount > 0) && !s.tags.includes(flakyTag)) {
			addFlaky.push({
				project: s.project,
				modulePath: s.modulePath,
				fullName: s.fullName,
				passCount: s.passCount,
				failCount: s.failCount,
				retriedCount: s.retriedCount,
				runs: s.runs,
				lastTimestamp: s.lastTimestamp,
			});
		}
		if (s.medianMs === null || s.maxMs === null || s.timedRuns < minRuns) {
			tooFewRuns += 1;
			continue;
		}
		const tagged = s.tags.includes(slowTag);
		const fileKey = `${s.project}\u0000${s.modulePath}`;
		const file = files.get(fileKey) ?? {
			project: s.project,
			modulePath: s.modulePath,
			total: 0,
			tests: 0,
			untagged: 0,
		};
		file.total += s.medianMs;
		file.tests += 1;
		if (!tagged) file.untagged += 1;
		files.set(fileKey, file);

		const evidence: SlowTestEvidence = {
			project: s.project,
			modulePath: s.modulePath,
			fullName: s.fullName,
			medianMs: s.medianMs,
			maxMs: s.maxMs,
			runs: s.timedRuns,
			lastTimestamp: s.lastTimestamp,
		};
		if (!tagged && s.medianMs >= slowThresholdMs) addSlow.push(evidence);
		else if (tagged && s.maxMs < slowThresholdMs) removeCandidates.push({ fileKey, evidence });
	}

	// A quick test in a file that still runs long as a whole keeps the tag:
	// that file is what `addSlowFiles` asks to be tagged in the first place.
	const removeSlow = removeCandidates
		.filter((c) => (files.get(c.fileKey)?.total ?? 0) < slowFileThresholdMs)
		.map((c) => c.evidence);

	const byName = (a: { modulePath: string; fullName: string }, b: { modulePath: string; fullName: string }): number =>
		a.modulePath.localeCompare(b.modulePath) || a.fullName.localeCompare(b.fullName);

	const addSlowFiles = [...files.values()]
		.filter((f) => f.untagged > 0 && f.total >= slowFileThresholdMs)
		.map(
			(f): SlowFileEvidence => ({
				project: f.project,
				modulePath: f.modulePath,
				totalMedianMs: f.total,
				testCount: f.tests,
				untaggedCount: f.untagged,
			}),
		)
		.sort((a, b) => b.totalMedianMs - a.totalMedianMs || a.modulePath.localeCompare(b.modulePath));

	return {
		slowTag,
		flakyTag,
		slowThresholdMs,
		slowFileThresholdMs,
		minRuns,
		addSlow: addSlow.sort((a, b) => b.medianMs - a.medianMs || byName(a, b)),
		addSlowFiles,
		addFlaky: addFlaky.sort((a, b) => b.failCount + b.retriedCount - (a.failCount + a.retriedCount) || byName(a, b)),
		removeSlow: removeSlow.sort((a, b) => a.maxMs - b.maxMs || byName(a, b)),
		notJudged: { unknownTags, tooFewRuns },
	};
}

const seconds = (ms: number): string => (ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)}ms`);

/**
 * The short notices a finished run carries about {@link TagSuggestions}.
 * A tag the project does not define raises nothing: a project that has no
 * `slow` tier is not asked to adopt one after every run.
 *
 * @public
 */
export function tagSuggestionNotices(
	suggestions: TagSuggestions,
	definedTags: ReadonlyArray<string>,
): ReadonlyArray<TagSuggestionNotice> {
	const out: TagSuggestionNotice[] = [];
	if (definedTags.includes(suggestions.slowTag)) {
		const [slowest] = suggestions.addSlow;
		if (slowest !== undefined) {
			out.push({
				kind: "add",
				tag: suggestions.slowTag,
				count: suggestions.addSlow.length,
				example: slowest.fullName,
				evidence: `median ${seconds(slowest.medianMs)} over ${slowest.runs} runs`,
			});
		}
		const [fastest] = suggestions.removeSlow;
		if (fastest !== undefined) {
			out.push({
				kind: "remove",
				tag: suggestions.slowTag,
				count: suggestions.removeSlow.length,
				example: fastest.fullName,
				evidence: `at most ${seconds(fastest.maxMs)} over ${fastest.runs} runs`,
			});
		}
	}
	if (definedTags.includes(suggestions.flakyTag)) {
		const [worst] = suggestions.addFlaky;
		if (worst !== undefined) {
			out.push({
				kind: "add",
				tag: suggestions.flakyTag,
				count: suggestions.addFlaky.length,
				example: worst.fullName,
				evidence: `${worst.failCount} failed, ${worst.retriedCount} retried of ${worst.runs} runs`,
			});
		}
	}
	return out;
}
