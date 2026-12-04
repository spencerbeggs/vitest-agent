import type { RunScope, RunScopeFilter } from "@vitest-agent/sdk";
import { makeRunScope } from "@vitest-agent/sdk";

/**
 * The run-scoping options the reporter reads from the Vitest instance's
 * `config.cliOptions`: the raw options object `startVitest` captures
 * verbatim, which is also how MCP `run_tests`' programmatic filters arrive.
 * Settings from a config file do not populate `cliOptions`, and that is the
 * wanted meaning: what a project's own `vitest.config.ts` includes is the
 * suite, not a filter on it.
 *
 * @public
 */
export interface CliScopeFilters {
	/** `--project`: a workspace-project name filter. */
	readonly project?: ReadonlyArray<string> | string | undefined;
	/** `--tags-filter`: one tag expression or several, all of which must match. */
	readonly tagsFilter?: ReadonlyArray<string> | undefined;
	/** `--changed`: git-changed-file scoping; `true` or a ref string. */
	readonly changed?: boolean | string | undefined;
	/** `--related`: file(s) whose dependents should run. */
	readonly related?: ReadonlyArray<string> | string | undefined;
	/** `--shard`: a shard specifier such as `"1/3"`. */
	readonly shard?: string | undefined;
	/** `--dir`: a directory the run is limited to. */
	readonly dir?: string | undefined;
	/** `--last-failed`: reruns only the tests that failed in the previous run. */
	readonly lastFailed?: boolean | undefined;
	/**
	 * `--since-last-run`: reruns only tests affected by changes since the
	 * previous run. Vitest sets the resolved `changed` option but never
	 * `cliOptions.changed`, so the `changed` signal does not catch it.
	 */
	readonly sinceLastRun?: boolean | undefined;
}

/**
 * The `-t` / `--testNamePattern` snapshot the reporter takes.
 *
 * @remarks
 * Vitest copies the RESOLVED `testNamePattern` (the config file's
 * `test.testNamePattern` merged with any `-t` flag) into
 * `configOverride.testNamePattern` at startup, before any reporter's `onInit`
 * runs. Reading that value alone cannot tell a permanent config-file pattern,
 * which is part of the suite, from a CLI `-t` or a watch-mode `t` keypress,
 * which is a filter. Three fields tell them apart:
 *
 * - `cli`: `config.cliOptions.testNamePattern`, the raw CLI value.
 *   `undefined` for a config-file pattern; a non-empty string for `-t foo`.
 * - `initial`: the `configOverride.testNamePattern` taken once at `onInit`.
 * - `current`: the same value read again at `onTestRunEnd`. It differs from
 *   `initial` only when a watch-mode filter was applied or cleared.
 *
 * @public
 */
export interface TestNamePatternSnapshot {
	readonly cli: string | RegExp | undefined;
	readonly initial: RegExp | undefined;
	readonly current: RegExp | undefined;
}

/**
 * Everything {@link resolveRunScope} reads. Every field is something Vitest
 * or the caller stated; none is a count of what ran.
 *
 * @public
 */
export interface RunScopeSignals {
	/** Vitest's `filenamePattern` for this run: the file filters it was started with. */
	readonly filenamePattern?: ReadonlyArray<string> | undefined;
	/**
	 * `AgentReporter`'s construction-time `projectFilter` option. The plugin
	 * never passes it; only a caller that constructs the reporter directly
	 * does. The CLI `--project` flag arrives in `cliFilters`.
	 */
	readonly projectFilter?: string | undefined;
	/** `config.cliOptions`, narrowed to the fields {@link CliScopeFilters} names. */
	readonly cliFilters?: CliScopeFilters | undefined;
	/**
	 * Is this the first run of this Vitest instance? Defaults to `true`.
	 * Vitest limits only the first run to `--last-failed` and
	 * `--since-last-run`, yet `cliOptions` keeps both set in watch mode.
	 */
	readonly isFirstRun?: boolean | undefined;
	/** See {@link TestNamePatternSnapshot}. */
	readonly testNamePattern?: TestNamePatternSnapshot | undefined;
	/**
	 * The trigger Vitest reported through `onWatcherRerun` for this run:
	 * `undefined` on a run that is not a watch rerun.
	 */
	readonly watchTrigger?: string | undefined;
	/** Did `onWatcherRerun` fire for this run? */
	readonly isWatchRerun?: boolean | undefined;
	/**
	 * Did the rerun name every test file Vitest knows? `false` when the list
	 * `onWatcherRerun` reported leaves one out; `undefined` when the reporter
	 * could not read the known files.
	 *
	 * @remarks
	 * A trigger alone does not settle it. Vitest's UI and API rerun a
	 * hand-picked list of files with no trigger, the same shape as the `r`
	 * key, which reruns every file.
	 */
	readonly rerunsEveryFile?: boolean | undefined;
}

/**
 * Stable comparison key for a `configOverride.testNamePattern` value: `""`
 * for `undefined`, otherwise `RegExp#toString()`, so two `RegExp` objects
 * built from the same pattern compare equal.
 */
function testNamePatternKey(pattern: RegExp | undefined): string {
	return pattern === undefined ? "" : pattern.toString();
}

/**
 * Does the snapshot show a per-run test-name filter, as opposed to the
 * project's own config-file `testNamePattern`?
 *
 * @remarks
 * - `initial` and `current` differ: a watch-mode filter was just applied
 *   (`current` set, a filter) or just cleared (`current` unset, none).
 * - They are the same: a filter only when `cli` is a non-empty value.
 *
 * @public
 */
export function hasTestNameFilter(input: TestNamePatternSnapshot | undefined): boolean {
	if (input === undefined) return false;
	const { cli, initial, current } = input;
	if (testNamePatternKey(initial) !== testNamePatternKey(current)) {
		return current !== undefined;
	}
	return cli !== undefined && cli !== "";
}

/**
 * The watch-mode triggers that rerun every test file. Vitest reports any
 * other trigger for a rerun of a few: the path of a file that changed,
 * `rerun failed`, `update snapshot`, `rerun test`, `rerun suite`. A filter
 * that one of these four sets or clears is read from its own signal.
 */
const WHOLE_RERUN_TRIGGERS: ReadonlySet<string> = new Set([
	"rerun all tests",
	"change pattern",
	"change filename pattern",
	"reset filename pattern",
]);

const nonEmpty = (value: ReadonlyArray<string> | string | undefined): boolean =>
	value !== undefined && value.length > 0;

/**
 * Resolve the scope of a run from what Vitest was told to run.
 *
 * @remarks
 * The project filter and the tag expression are the scope. Each of these
 * makes the run not repeatable and is recorded as a filter:
 *
 * - `files`: a file filter (`filenamePattern`) or `--dir`.
 * - `testName`: a per-run test-name filter ({@link hasTestNameFilter}).
 * - `changed`, `related`, `shard`: the CLI option of that name.
 * - `lastFailed`, `sinceLastRun`: the CLI flag, on the first run only.
 * - `watch`: a watch rerun of some files. Either its trigger says so (see
 *   {@link RunScopeSignals.watchTrigger}), or the list of files it named
 *   leaves out a file Vitest knows ({@link RunScopeSignals.rerunsEveryFile}).
 *
 * Nothing here counts specifications: a run is narrowed only when a filter,
 * a trigger or the rerun's own file list said so.
 *
 * @public
 */
export function resolveRunScope(signals: RunScopeSignals): RunScope {
	const cli = signals.cliFilters;
	const isFirstRun = signals.isFirstRun ?? true;
	const filters: Array<RunScopeFilter> = [];

	if (nonEmpty(signals.filenamePattern) || nonEmpty(cli?.dir)) filters.push("files");
	if (hasTestNameFilter(signals.testNamePattern)) filters.push("testName");
	if (cli?.changed !== undefined && cli.changed !== false && cli.changed !== "") filters.push("changed");
	if (nonEmpty(cli?.related)) filters.push("related");
	if (nonEmpty(cli?.shard)) filters.push("shard");
	if (isFirstRun && cli?.lastFailed === true) filters.push("lastFailed");
	if (isFirstRun && cli?.sinceLastRun === true) filters.push("sinceLastRun");
	if (
		signals.isWatchRerun === true &&
		(signals.rerunsEveryFile === false ||
			(signals.watchTrigger !== undefined && !WHOLE_RERUN_TRIGGERS.has(signals.watchTrigger)))
	) {
		filters.push("watch");
	}

	const projects = [
		...(typeof cli?.project === "string" ? [cli.project] : (cli?.project ?? [])),
		...(signals.projectFilter !== undefined ? [signals.projectFilter] : []),
	];
	return makeRunScope({ projects, tags: cli?.tagsFilter, filters });
}
