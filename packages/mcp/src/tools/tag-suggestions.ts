// `tag_suggestions` MCP tool (issue 803): which tests the recorded history
// says should gain or lose the slow and flaky tags. Read-only: it reports
// the evidence and never edits a test file.

import { DataReader } from "@vitest-agent/engine";
import {
	DEFAULT_FLAKY_TAG,
	DEFAULT_SLOW_FILE_THRESHOLD_MS,
	DEFAULT_SLOW_TAG,
	DEFAULT_SLOW_THRESHOLD_MS,
	DEFAULT_TAG_SUGGESTION_MIN_RUNS,
	suggestTags,
} from "@vitest-agent/sdk";
import { Effect, Schema } from "effect";
import { Tool } from "effect/ai";

const testIdentity = {
	project: Schema.String,
	modulePath: Schema.String.annotate({
		description: "Project-relative test module path. Tells same-named tests in different files apart.",
	}),
	fullName: Schema.String.annotate({ description: "Full hierarchical test name (`describe > it`)." }),
};

const SlowTestRow = Schema.Struct({
	...testIdentity,
	medianMs: Schema.Finite.annotate({ description: "Median recorded duration, in milliseconds." }),
	maxMs: Schema.Finite.annotate({ description: "Longest recorded duration, in milliseconds." }),
	runs: Schema.Finite.annotate({ description: "Recorded results the durations come from (at most 10)." }),
	lastTimestamp: Schema.String.annotate({ description: "ISO-8601 time of the newest recorded result." }),
}).annotate({ identifier: "TagSuggestionSlowTest" });

const SlowFileRow = Schema.Struct({
	project: Schema.String,
	modulePath: Schema.String,
	totalMedianMs: Schema.Finite.annotate({
		description: "Sum of the median durations of the file's tests, in milliseconds.",
	}),
	testCount: Schema.Finite.annotate({ description: "Tests of the file that were judged." }),
	untaggedCount: Schema.Finite.annotate({ description: "How many of them lack the slow tag." }),
}).annotate({ identifier: "TagSuggestionSlowFile" });

const FlakyTestRow = Schema.Struct({
	...testIdentity,
	passCount: Schema.Finite,
	failCount: Schema.Finite,
	retriedCount: Schema.Finite.annotate({ description: "Passes that needed a retry." }),
	runs: Schema.Finite.annotate({ description: "Recorded results considered (at most 10)." }),
	lastTimestamp: Schema.String.annotate({ description: "ISO-8601 time of the newest recorded result." }),
}).annotate({ identifier: "TagSuggestionFlakyTest" });

/**
 * The `tag_suggestions` tool's success payload.
 *
 * @public
 */
export const TagSuggestionsResult = Schema.Struct({
	project: Schema.NullOr(Schema.String).annotate({
		description: "The project the suggestions were narrowed to; `null` means every project.",
	}),
	slowTag: Schema.String,
	flakyTag: Schema.String,
	slowThresholdMs: Schema.Finite,
	slowFileThresholdMs: Schema.Finite,
	minRuns: Schema.Finite,
	hasData: Schema.Boolean.annotate({
		description: "`false` when no test history is recorded. Run the tests first.",
	}),
	addSlow: Schema.Array(SlowTestRow).annotate({
		description:
			"Tests whose median duration reaches `slowThresholdMs` and that lack `slowTag`, slowest first. Candidates for the tag.",
	}),
	addSlowFiles: Schema.Array(SlowFileRow).annotate({
		description:
			"Files whose tests together reach `slowFileThresholdMs` with some tests lacking `slowTag`, longest first. Candidates for a file-level tag.",
	}),
	addFlaky: Schema.Array(FlakyTestRow).annotate({
		description:
			"Tests that failed at or after a pass, or passed only on a retry, and that lack `flakyTag`. Most failures and retries first.",
	}),
	removeSlow: Schema.Array(SlowTestRow).annotate({
		description:
			"Tests that carry `slowTag` and whose every recorded duration is below `slowThresholdMs`, fastest first. The tag may no longer be needed. A test in a file whose tests together still reach `slowFileThresholdMs` is left out.",
	}),
	totals: Schema.Struct({
		addSlow: Schema.Finite,
		addSlowFiles: Schema.Finite,
		addFlaky: Schema.Finite,
		removeSlow: Schema.Finite,
	}).annotate({ description: "List sizes before the `limit` cap. A total above a list's length means it was cut." }),
	notJudged: Schema.Struct({
		unknownTags: Schema.Finite.annotate({
			description: "Tests whose newest run is no longer kept, so their tags are unknown.",
		}),
		tooFewRuns: Schema.Finite.annotate({
			description: "Tests with fewer than `minRuns` timed results. Their duration was not judged.",
		}),
	}),
	note: Schema.String.annotate({ description: "How to act on the suggestions." }),
}).annotate({
	identifier: "TagSuggestionsResult",
	title: "tag_suggestions result",
	description: "Tests the recorded history says should gain or lose the slow and flaky tags, with the evidence.",
});
/**
 * The decoded {@link TagSuggestionsResult}.
 *
 * @public
 */
export type TagSuggestionsResultType = Schema.Schema.Type<typeof TagSuggestionsResult>;

const positive = (description: string) => Schema.Finite.check(Schema.isGreaterThan(0)).annotate({ description });

/** The default `limit`: rows kept in each list. */
const DEFAULT_LIMIT = 25;

/**
 * The `tag_suggestions` tool's parameters.
 *
 * @public
 */
export const TagSuggestionsInput = Schema.Struct({
	project: Schema.optionalKey(Schema.String).annotate({
		description: "Narrow to one project. Omit to judge every project.",
	}),
	slowThresholdMs: Schema.optionalKey(
		positive(
			`Median duration, in milliseconds, at which a test counts as slow (default ${DEFAULT_SLOW_THRESHOLD_MS}).`,
		),
	),
	slowFileThresholdMs: Schema.optionalKey(
		positive(
			`Summed median duration, in milliseconds, at which a file counts as slow (default ${DEFAULT_SLOW_FILE_THRESHOLD_MS}).`,
		),
	),
	minRuns: Schema.optionalKey(
		Schema.Int.check(Schema.isGreaterThan(0)).annotate({
			description: `Timed results a test needs before its duration is judged (default ${DEFAULT_TAG_SUGGESTION_MIN_RUNS}; history keeps 10).`,
		}),
	),
	slowTag: Schema.optionalKey(Schema.String).annotate({
		description: `Tag that marks a slow test (default \`${DEFAULT_SLOW_TAG}\`).`,
	}),
	flakyTag: Schema.optionalKey(Schema.String).annotate({
		description: `Tag that marks a flaky test (default \`${DEFAULT_FLAKY_TAG}\`).`,
	}),
	limit: Schema.optionalKey(
		Schema.Int.check(Schema.isGreaterThan(0)).annotate({
			description: `Rows kept in each list (default ${DEFAULT_LIMIT}). \`totals\` carries the full counts.`,
		}),
	),
}).annotate({ identifier: "TagSuggestionsInput" });
/**
 * The decoded {@link TagSuggestionsInput}.
 *
 * @public
 */
export type TagSuggestionsInputType = Schema.Schema.Type<typeof TagSuggestionsInput>;

/**
 * Handler for {@link tagSuggestionsTool}.
 *
 * @public
 */
export const handleTagSuggestions = (
	input: TagSuggestionsInputType,
): Effect.Effect<TagSuggestionsResultType, never, DataReader> =>
	Effect.gen(function* () {
		const reader = yield* DataReader;
		const series = yield* reader.getTestSeriesStats(
			input.project !== undefined ? { project: input.project } : undefined,
		);
		const suggestions = suggestTags(series, {
			slowTag: input.slowTag,
			flakyTag: input.flakyTag,
			slowThresholdMs: input.slowThresholdMs,
			slowFileThresholdMs: input.slowFileThresholdMs,
			minRuns: input.minRuns,
		});
		const limit = input.limit ?? DEFAULT_LIMIT;
		return {
			project: input.project ?? null,
			slowTag: suggestions.slowTag,
			flakyTag: suggestions.flakyTag,
			slowThresholdMs: suggestions.slowThresholdMs,
			slowFileThresholdMs: suggestions.slowFileThresholdMs,
			minRuns: suggestions.minRuns,
			hasData: series.length > 0,
			addSlow: suggestions.addSlow.slice(0, limit),
			addSlowFiles: suggestions.addSlowFiles.slice(0, limit),
			addFlaky: suggestions.addFlaky.slice(0, limit),
			removeSlow: suggestions.removeSlow.slice(0, limit),
			totals: {
				addSlow: suggestions.addSlow.length,
				addSlowFiles: suggestions.addSlowFiles.length,
				addFlaky: suggestions.addFlaky.length,
				removeSlow: suggestions.removeSlow.length,
			},
			notJudged: suggestions.notJudged,
			note: "These are suggestions from recorded runs. No test file was changed. To act on one, add the tag in the test file (a `tags` option on the test or suite, or `@module-tag` in the file's top comment) and define it in `test.tags`. Durations come from the machines that ran the tests, so confirm a threshold against the slowest one, such as a CI runner.",
		};
	}).pipe(Effect.orDie);

/**
 * The Effect-native `tag_suggestions` tool.
 *
 * @public
 */
export const tagSuggestionsTool = Tool.make("tag_suggestions", {
	description:
		"Use to ask which tests should be tagged slow or flaky, judged from recorded runs. Returns ranked lists in structuredContent, each row with its evidence: addSlow[] (median duration at or above slowThresholdMs, no slow tag), addSlowFiles[] (files whose tests together run long), addFlaky[] (failed at or after a pass, or passed only on a retry, no flaky tag) and removeSlow[] (tagged slow, every recorded duration below the threshold, in a file that no longer runs long as a whole). History keeps the newest 10 results of each test. Read-only: it never edits a test file. Optional project, slowThresholdMs (default 1000), slowFileThresholdMs (default 10000), minRuns (default 3), slowTag, flakyTag, limit (default 25 rows per list; totals has the full counts).",
	parameters: TagSuggestionsInput,
	success: TagSuggestionsResult,
	dependencies: [DataReader],
})
	.annotate(Tool.Title, "Tag suggestions")
	.annotate(Tool.Readonly, true)
	.annotate(Tool.Destructive, false)
	.annotate(Tool.OpenWorld, false)
	.annotate(Tool.Idempotent, true);
