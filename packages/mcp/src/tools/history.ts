// `test_history` MCP tool — Schema-driven implementation.
//
// The structured payload bundles the underlying `HistoryRecord` plus
// the lighter `flaky` / `persistent` projections the UI uses, so an
// agent doesn't need to recompute them from runs[].

import * as NodeChildProcessSpawner from "@effect/platform-node/NodeChildProcessSpawner";
import * as NodeFileSystem from "@effect/platform-node/NodeFileSystem";
import * as NodePath from "@effect/platform-node/NodePath";
import { Git } from "@effected/git";
import { ToolRefusal } from "@effected/mcp-kit";
import { DataReader } from "@vitest-agent/engine";
import { HistoryRecord, ModuleCacheStat, StrayOutput } from "@vitest-agent/sdk";
import { Effect, Layer, Schema } from "effect";
import { Tool } from "effect/ai";
import { OptionalProject, resolveProject } from "./_resolve-project.js";

const FlakyTestRow = Schema.Struct({
	fullName: Schema.String.annotate({ description: "Full hierarchical test name (`describe > it`)." }),
	modulePath: Schema.String.annotate({
		description: "Project-relative test module path -- disambiguates same-named tests across files.",
	}),
	project: Schema.String,
	passCount: Schema.Finite.annotate({ description: "Number of passing runs in the recent window." }),
	failCount: Schema.Finite.annotate({ description: "Number of failing runs in the recent window." }),
	lastState: Schema.Literals(["passed", "failed"]).annotate({ description: "State of the most recent run." }),
	lastTimestamp: Schema.String.annotate({ description: "ISO-8601 timestamp of the most recent run." }),
}).annotate({
	identifier: "FlakyTestRow",
	description: "A test that produced both passes and failures within the recent run window.",
});

const PersistentFailureRow = Schema.Struct({
	fullName: Schema.String,
	modulePath: Schema.String.annotate({
		description: "Project-relative test module path -- disambiguates same-named tests across files.",
	}),
	project: Schema.String,
	consecutiveFailures: Schema.Finite.annotate({
		description: "Length of the current uninterrupted failure streak.",
	}),
	firstFailedAt: Schema.String.annotate({ description: "ISO-8601 timestamp of the first failure in this streak." }),
	lastFailedAt: Schema.String.annotate({ description: "ISO-8601 timestamp of the most recent failure." }),
	lastErrorMessage: Schema.NullOr(Schema.String).annotate({
		description: "Last error message reported by the failing test, when captured.",
	}),
}).annotate({
	identifier: "PersistentFailureRow",
	description: "A test that has failed in every recent run since `firstFailedAt`.",
});

const RecoveredTestRow = Schema.Struct({
	modulePath: Schema.String.annotate({
		description: "Project-relative test module path -- disambiguates same-named tests across files.",
	}),
	fullName: Schema.String,
	recentRuns: Schema.Array(Schema.Literals(["passed", "failed"])).annotate({
		description: "Last 10 run states for this test, oldest first.",
	}),
}).annotate({
	identifier: "RecoveredTestRow",
	description: "A test whose latest run passed after the previous one failed.",
});

const StrayOutputHistoryRow = Schema.Struct({
	runs: Schema.Finite.annotate({ description: "Recent runs considered (the newest ones, up to 10)." }),
	runsWithStrayOutput: Schema.Finite.annotate({
		description: "How many of those runs wrote to the terminal past Vitest's console capture.",
	}),
	latest: Schema.NullOr(StrayOutput).annotate({
		description:
			"The most recent run's stray output (line counts, bytes, first samples); `null` when it recorded none.",
	}),
}).annotate({
	identifier: "StrayOutputHistoryRow",
	description:
		"How often recent runs of the project wrote straight to the terminal (a test or a child process with inherited stdio). A run-level signal: nothing attributes it to one test.",
});

const ModuleCacheHistoryRow = Schema.Struct({
	runs: Schema.Array(
		Schema.Struct({
			timestamp: Schema.String.annotate({ description: "ISO-8601 timestamp of the run." }),
			moduleCache: ModuleCacheStat,
		}),
	).annotate({
		description:
			"The project's recent runs that recorded a module cache stat, newest first (up to 10). A cold run shows a large transform time and many modules written; a warm run, a small transform time and few or none written.",
	}),
}).annotate({
	identifier: "ModuleCacheHistoryRow",
	description:
		"How well Vitest's fs module cache served the project's recent runs. Exact hit counts are not available: `modulesWritten` counts the misses the cache saved, and `transformMs` is the time the cache did not remove.",
});

const RetriedTestRow = Schema.Struct({
	fullName: Schema.String,
	modulePath: Schema.String.annotate({
		description: "Project-relative test module path -- disambiguates same-named tests across files.",
	}),
	attempts: Schema.Array(
		Schema.Struct({
			id: Schema.Finite.annotate({ description: "`test_attempts.id`." }),
			retryIndex: Schema.Finite.annotate({ description: "Zero-based retry index within the repeat." }),
			repeatIndex: Schema.Finite.annotate({ description: "Zero-based repeat index." }),
			state: Schema.Literals(["passed", "failed", "skipped"]).annotate({
				description: "Outcome of this attempt alone, after applying the test's expected-failure option.",
			}),
			duration: Schema.NullOr(Schema.Finite).annotate({ description: "Attempt duration in milliseconds." }),
			startTime: Schema.NullOr(Schema.Finite).annotate({ description: "Attempt start time (epoch ms)." }),
			errorIds: Schema.Array(Schema.Finite).annotate({
				description:
					"`test_errors.id` values this attempt raised; pass one as `citedTestErrorId` to `hypothesis (action: record)`.",
			}),
		}),
	).annotate({ description: "Every attempt, ordered by repeat then retry." }),
}).annotate({
	identifier: "RetriedTestRow",
	description: "A test that ran more than one attempt (a retry or a repeat) in the project's latest run.",
});

const RunScopeRow = Schema.Struct({
	key: Schema.String.annotate({
		description: "The scope's identity: `all` for the whole suite, else `projects=<a>;tags=<expression>`.",
	}),
	projects: Schema.NullOr(Schema.Array(Schema.String)).annotate({
		description: "The project filter; `null` when runs of this scope were not narrowed by project.",
	}),
	tags: Schema.NullOr(Schema.String).annotate({ description: "The tag expression; `null` when there is none." }),
	runs: Schema.Finite.annotate({ description: "Runs recorded in this scope." }),
	narrowedRuns: Schema.Finite.annotate({
		description:
			"How many of those a file filter, a test name pattern, a shard or a rerun narrowed further. A `scope` read leaves them out.",
	}),
	lastRun: Schema.String.annotate({ description: "ISO-8601 timestamp of the scope's most recent run." }),
	lastResult: Schema.Literals(["passed", "failed", "interrupted"]).annotate({
		description: "Result of the scope's most recent run.",
	}),
}).annotate({
	identifier: "RunScopeRow",
	description: "One scope the project has runs in: a project filter plus a tag expression.",
});

const CiTestFailureRow = Schema.Struct({
	fullName: Schema.String,
	modulePath: Schema.String.annotate({
		description: "Project-relative test module path -- disambiguates same-named tests across files.",
	}),
	failedRuns: Schema.Finite.annotate({ description: "Imported CI runs in which the test failed." }),
	failedInLatestRun: Schema.Boolean.annotate({
		description:
			"Whether the test failed in the newest imported CI run of the project, in any of its jobs or matrix legs.",
	}),
	lastFailedAt: Schema.String.annotate({ description: "ISO-8601 timestamp of the newest CI run it failed in." }),
	lastFailedCommit: Schema.NullOr(Schema.String).annotate({ description: "Commit that run tested." }),
	lastFailedRef: Schema.NullOr(Schema.String).annotate({ description: "Branch or tag that run tested." }),
	lastErrorMessage: Schema.NullOr(Schema.String).annotate({
		description: "First error message of that failure, cut at 500 characters.",
	}),
}).annotate({
	identifier: "CiTestFailureRow",
	description: "A test that failed in at least one imported CI run.",
});

const CiHistory = Schema.Struct({
	runs: Schema.Finite.annotate({
		description:
			"Imported CI runs of the project. A CI job that runs the suite uploads one record, so a workflow with several jobs counts once per job.",
	}),
	failedRuns: Schema.Finite.annotate({ description: "How many of those runs failed." }),
	firstRun: Schema.String.annotate({ description: "ISO-8601 timestamp of the oldest imported CI run." }),
	lastRun: Schema.String.annotate({ description: "ISO-8601 timestamp of the newest imported CI run." }),
	lastRunCommit: Schema.NullOr(Schema.String).annotate({ description: "Commit the newest run tested." }),
	lastRunRef: Schema.NullOr(Schema.String).annotate({ description: "Branch or tag the newest run tested." }),
	totalTests: Schema.Finite.annotate({
		description: "Tests with a CI failure, before the `maxTests` cap.",
	}),
	tests: Schema.Array(CiTestFailureRow).annotate({
		description:
			"Tests that failed in an imported CI run, most recently failed first; narrowed by `testName` / `modulePath` / `scope`. A test missing from this list did not fail in any imported run. `failedRuns` below `runs` means it failed in some CI runs and not in others: flaky in CI, or fixed or broken along the way.",
	}),
}).annotate({
	identifier: "CiHistory",
	description:
		"What the project's imported CI run records say (`vitest-agent db import`). A run record lists failures only, so this holds no passing test. These runs appear nowhere else in this result.",
});

/**
 * The `test_history` tool's success payload.
 *
 * @public
 */
export const TestHistoryResult = Schema.Struct({
	project: Schema.String.annotate({ description: "Workspace project key the history was computed for." }),
	worktree: Schema.NullOr(Schema.String).annotate({
		description:
			"The git worktree root the history was narrowed to (issue #769): runs recorded from that checkout plus older runs " +
			"that recorded none. `null` means every checkout of the repository, which all share one database.",
	}),
	scope: Schema.NullOr(Schema.String).annotate({
		description:
			"The scope key `history` and `recovered` were narrowed to (the `scope` input); `null` means runs of every scope.",
	}),
	scopes: Schema.Array(RunScopeRow).annotate({
		description:
			"The scopes this project has runs in, most recently run first. Pass a `key` as the `scope` input to read one scope's history.",
	}),
	totalTests: Schema.Finite.annotate({
		description:
			"Tests that matched before the `maxTests` cap. More than `history.tests.length` means the list was truncated.",
	}),
	truncated: Schema.Boolean.annotate({
		description:
			"`true` when `maxTests` dropped tests. Narrow with testName or modulePath, or raise maxTests, to see the rest.",
	}),
	hasData: Schema.Boolean.annotate({
		description: "`false` when no history rows exist for the project — agent should suggest running tests first.",
	}),
	history: HistoryRecord.annotate({ description: "Raw per-test history record (stored in `test_runs` joins)." }),
	flaky: Schema.Array(FlakyTestRow).annotate({ description: "Tests with mixed pass/fail outcomes recently." }),
	persistent: Schema.Array(PersistentFailureRow).annotate({ description: "Tests failing across consecutive runs." }),
	recovered: Schema.Array(RecoveredTestRow).annotate({
		description: "Tests that just transitioned from failing to passing in the last run.",
	}),
	strayOutput: StrayOutputHistoryRow,
	moduleCache: ModuleCacheHistoryRow,
	retried: Schema.Array(RetriedTestRow).annotate({
		description:
			"Tests that ran more than one attempt in the latest run (Vitest 5.1+), each with every attempt's state and error ids: which attempt failed and how. Narrowed by `testName` / `modulePath`; empty when nothing retried or repeated.",
	}),
	ci: Schema.NullOr(CiHistory).annotate({
		description:
			"Failures from imported CI run records: whether a test fails in CI, how often and on which commit. `null` when no CI run record has been imported for the project. To fill it, download the CI run-record artifacts and run `vitest-agent db import <dir>`.",
	}),
}).annotate({
	identifier: "TestHistoryResult",
	title: "test_history result",
	description: "Per-project flaky/persistent/recovered test classifications computed from `test_runs` history.",
});
/**
 * The decoded {@link TestHistoryResult}.
 *
 * @public
 */
export type TestHistoryResultType = Schema.Schema.Type<typeof TestHistoryResult>;

/** The default `maxTests` cap (issue #769: a project-only call returned ~460 KB). */
const DEFAULT_MAX_TESTS = 50;

/** The Node platform the caller-worktree lookup runs git on; bound once so it memoizes. */
const GitPlatform = Git.layer.pipe(
	Layer.provide(NodeChildProcessSpawner.layer),
	Layer.provide(Layer.mergeAll(NodeFileSystem.layer, NodePath.layer)),
);

/**
 * The worktree root to narrow to: an explicit `worktree` wins ("all" means
 * none), else the git root of the hook-injected caller directory. Any git
 * failure (not a repository, no git) reads every checkout rather than
 * guessing. `Git.repoRoot` answers the physical path, as the reporter's
 * `RunContextLive` records it.
 */
const resolveWorktree = (input: TestHistoryInputType): Effect.Effect<string | null> => {
	if (input.worktree === "all") return Effect.succeed(null);
	// An explicit path goes through the same physical `repoRoot` the reporter
	// records, so a symlinked spelling (`/tmp` vs `/private/tmp`), a trailing
	// slash or a subdirectory still matches; git failing keeps it verbatim.
	const explicit = input.worktree;
	const start = explicit ?? input._callerCwd;
	if (start === undefined) return Effect.succeed(null);
	return Effect.gen(function* () {
		const git = yield* Git;
		return yield* git.repoRoot(start);
	}).pipe(
		Effect.provide(GitPlatform),
		Effect.orElseSucceed(() => explicit ?? null),
	);
};

/**
 * The `test_history` tool's parameters.
 *
 * @public
 */
export const TestHistoryInput = Schema.Struct({
	project: OptionalProject,
	testName: Schema.optionalKey(Schema.String).annotate({
		description: "Exact full_name match — narrows to a single test's history.",
	}),
	modulePath: Schema.optionalKey(Schema.String).annotate({
		description: "Exact module_path match — narrows to tests in one file.",
	}),
	// A non-positive or fractional limit used to flow straight
	// into the `rn <= limit` window predicate and silently
	// return an empty history — indistinguishable from "this
	// test has never run". Reject it at the input boundary
	// instead (issue #243).
	limit: Schema.optionalKey(
		Schema.Int.check(Schema.isGreaterThan(0)).annotate({
			description:
				"Max runs kept per test, most-recent-first. Must be a positive integer. Default 20; at most 10 are stored per test.",
		}),
	),
	maxTests: Schema.optionalKey(
		Schema.Int.check(Schema.isGreaterThan(0)).annotate({
			description: `Max tests returned (default ${DEFAULT_MAX_TESTS}). Tests with a recent failure come first; \`truncated\` says whether any were dropped.`,
		}),
	),
	scope: Schema.optionalKey(Schema.String).annotate({
		description:
			"A scope key (`all`, or `projects=<a>;tags=<expression>`): keep only runs recorded in that scope, leaving out the ones a file filter or a rerun narrowed. Take the key from `scopes` in this tool's result or from `scope.key` in a `run_tests` result. Narrows `history`, `recovered` and `ci`. Omit it for runs of every scope.",
	}),
	worktree: Schema.optionalKey(Schema.String).annotate({
		description:
			'Which checkout\'s runs to read. Omit it for the calling worktree (from the hook-injected caller directory; every checkout when that is absent), pass a path inside another checkout (resolved to its worktree root), or "all" for every checkout.',
	}),
	// Injected by the plugin's PreToolUse hook from the payload `.cwd`, as for
	// run_tests (issue #275); resolved to its git worktree root.
	_callerCwd: Schema.optionalKey(Schema.String).annotate({
		description: "Hook-injected caller working directory; do not pass manually.",
	}),
});
/**
 * The decoded {@link TestHistoryInput}.
 *
 * @public
 */
export type TestHistoryInputType = Schema.Schema.Type<typeof TestHistoryInput>;

/**
 * Handler for {@link testHistoryTool}.
 *
 * @public
 */
export const handleTestHistory = (
	input: TestHistoryInputType,
): Effect.Effect<TestHistoryResultType, ToolRefusal, DataReader> =>
	Effect.flatMap(resolveProject(input.project), (project) =>
		Effect.gen(function* () {
			const reader = yield* DataReader;
			// `testName` / `modulePath` scope every section, not just
			// `history` — a scoped call that still returned the whole
			// project's flaky/persistent classifications (and a
			// `hasData: true` derived from them) told the agent the
			// requested test had history when it had none (issue #243).
			const worktree = yield* resolveWorktree(input);
			const scopeOptions = {
				...(input.testName !== undefined && { testName: input.testName }),
				...(input.modulePath !== undefined && { modulePath: input.modulePath }),
				...(worktree !== null && { worktreeDir: worktree }),
			};
			const historyOptions = {
				...scopeOptions,
				...(input.limit !== undefined && { limit: input.limit }),
				maxTests: input.maxTests ?? DEFAULT_MAX_TESTS,
				...(input.scope !== undefined && { scopeKey: input.scope }),
			};
			// Effect.all defaults to sequential execution. Keep concurrency
			// explicit so the three independent reads schedule together.
			const [history, flaky, persistent, strayOutput, cacheHistory, retried, scopes, imported] = yield* Effect.all(
				[
					reader.getHistory(project, historyOptions),
					reader.getFlaky(project, scopeOptions),
					reader.getPersistentFailures(project, scopeOptions),
					reader.getStrayOutputHistory({ project }),
					reader.getModuleCacheHistory({ project }),
					reader.getRetriedTests(project, scopeOptions),
					reader.getRunScopes(project),
					reader.getImportedHistory(project, {
						origin: "ci",
						...(input.testName !== undefined && { testName: input.testName }),
						...(input.modulePath !== undefined && { modulePath: input.modulePath }),
						...(input.scope !== undefined && { scopeKey: input.scope }),
						maxTests: input.maxTests ?? DEFAULT_MAX_TESTS,
					}),
				],
				{ concurrency: "unbounded" },
			);

			// t.runs is ordered most-recent-first (see classifyTest's documented
			// "priorRuns" convention), so the current/most recent run is
			// runs[0] and the one before it is runs[1].
			const recovered = history.tests
				.filter((t) => {
					const runs = t.runs;
					if (runs.length < 2) return false;
					const mostRecent = runs[0];
					const previous = runs[1];
					return (
						mostRecent !== undefined &&
						previous !== undefined &&
						mostRecent.state === "passed" &&
						previous.state === "failed"
					);
				})
				.map((t) => ({
					modulePath: t.modulePath,
					fullName: t.fullName,
					recentRuns: t.runs
						.slice(0, 10)
						.reverse()
						.map((r) => r.state),
				}));

			const hasData = history.tests.length > 0 || flaky.length > 0 || persistent.length > 0;
			const totalTests = history.totalTests ?? history.tests.length;
			return {
				project,
				worktree,
				scope: input.scope ?? null,
				scopes,
				totalTests,
				truncated: totalTests > history.tests.length,
				hasData,
				history,
				flaky,
				persistent,
				recovered,
				strayOutput,
				moduleCache: { runs: cacheHistory.runs.map(({ timestamp, moduleCache }) => ({ timestamp, moduleCache })) },
				retried,
				ci:
					imported.runs === 0 || imported.firstRun === null || imported.lastRun === null
						? null
						: {
								runs: imported.runs,
								failedRuns: imported.failedRuns,
								firstRun: imported.firstRun,
								lastRun: imported.lastRun,
								lastRunCommit: imported.lastRunCommit,
								lastRunRef: imported.lastRunRef,
								totalTests: imported.totalTests,
								tests: imported.tests,
							},
			};
		}).pipe(Effect.orDie),
	);

/**
 * The Effect-native `test_history` tool.
 *
 * @public
 */
export const testHistoryTool = Tool.make("test_history", {
	description:
		"Use when failures recur and you need flaky, persistent, and recovered test classifications. Also answers whether a test fails in CI. Returns a typed JSON object in structuredContent (project, hasData, history, flaky[], persistent[], recovered[], strayOutput: how many of the last 10 runs wrote straight to the terminal, moduleCache: the recent runs' fs module cache stats newest first to compare cold and warm runs, retried[]: tests that ran more than one attempt in the latest run with the state and error ids of each attempt). Optional testName/modulePath narrow to a single test; limit caps runs kept per test (default 20) ; maxTests caps the number of tests (default 50, failing tests first; truncated says whether any were dropped). History defaults to the calling worktree (every checkout of a repository shares one database); worktree: 'all' reads every checkout, and each run carries the branch and worktree it came from. scopes[] lists the scopes the project has runs in (a project filter plus a tag expression); pass one key as scope to read only that scope's runs. ci: the tests that failed in imported CI run records (vitest-agent db import), with how many CI runs each failed in and the commit of the newest failure; null when none are imported.",
	parameters: TestHistoryInput,
	success: TestHistoryResult,
	failure: ToolRefusal,
	dependencies: [DataReader],
})
	.annotate(Tool.Title, "Test history")
	.annotate(Tool.Readonly, true)
	.annotate(Tool.Destructive, false)
	.annotate(Tool.OpenWorld, false)
	.annotate(Tool.Idempotent, true);
