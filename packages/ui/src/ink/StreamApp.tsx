/** @jsxRuntime automatic */
/**
 * Root Ink component for the `stream` console mode — an agent-shaped,
 * lifecycle-aware live renderer that renders the entire run picture in
 * a single dynamic region.
 *
 * Everything lives in the Live region. The reporter mounts it through the
 * kit's `CliUi.live`, which commits the final frame at the terminal event
 * (`RunFinished` / `RunTimedOut`) and, when the run is not interactive,
 * prints that final frame once as a string.
 *
 * Glyphs come from the kit's `useGlyphs()`, so the tree must render inside
 * the kit's providers: a `CliUi.live` / `CliUi.run` screen, or a
 * `UiProvider` holding `CliUi.context`'s value.
 *
 * Per-shape granularity:
 *
 * | Shape | Live region |
 * | ----- | ----------- |
 * | `workspace` | `Projects (N):` header + all project rows (finished with resolved glyph, running with spinner, capped at MAX_LIVE_RUNNING_ROWS for running rows) + overflow line + Failures + Coverage + Trend + Total |
 * | `single-project` | `Modules (N):` header + all module rows (finished with resolved glyph, running with spinner, capped) + overflow line + Failures + Coverage + Trend + Total |
 * | `single-file` | file-path header + all test rows, each failing row expanding its error inline + Coverage + Trend + Total |
 * | `single-test` | the single `TestRow`, in place |
 *
 * Leaf shapes (`single-file`, `single-test`) expand each failure inline
 * beneath its row and omit the aggregate `Failures` section. Aggregate
 * shapes (`workspace`, `single-project`) render rows without inline errors.
 */

import type { GlyphSet } from "@effected/cli-kit";
import { Fmt } from "@effected/cli-kit";
import { Styled, useGlyphs, useStyle } from "@effected/cli-kit/ui";
import type {
	FailureRecord,
	ModuleRecord,
	ProjectSummary,
	RenderState,
	ReportError,
	TestRecord,
} from "@vitest-agent/sdk";
import {
	coverageVerdictOfState,
	formatConsoleLeaksNote,
	formatCoverageVerdict,
	formatModuleCacheLines,
	formatStrayOutputNote,
} from "@vitest-agent/sdk";
import { Box, Text } from "ink";
import type { FC, ReactNode } from "react";
import { classifyRunShape } from "../dispatcher/classify.js";
import { hasConfiguredThreshold } from "../dispatcher/helpers.js";
import { formatDisplayDuration } from "../format-duration.js";
import { spinnerFrame } from "../spinner.js";
import type { VitestAgentStatusName } from "../theme.js";
import { VitestAgentTokens, statusGlyph, statusToken } from "../theme.js";
import { CountColumns, DURATION_CELL_WIDTH } from "./CountColumns.js";
import type { FileLink } from "./FileLink.js";
import { useFileLink } from "./FileLink.js";
import { ProjectRow } from "./ProjectRow.js";
import { StatusIcon } from "./StatusIcon.js";
import { TagColumns, tagUnion } from "./TagColumns.js";
import { TestRow } from "./TestRow.js";
import { TrendLine } from "./TrendLine.js";

/**
 * Props for the `StreamApp` component.
 *
 * @public
 */
export interface StreamAppProps {
	/** The current reduced render state to display. */
	readonly state: RenderState;
	/** Current spinner frame index (the live view's `frame`: wall-clock ticks of `SPINNER_FRAME_MS`). */
	readonly frameIndex: number;
	/** Current wall-clock time in milliseconds; defaults to `Date.now()`. */
	readonly nowMs?: number;
}

const ANONYMOUS_PROJECT = "default";

/** Maximum number of running rows displayed in the Live region. Beyond this,
 *  excess running units collapse into a single "… and N more running" line. */
const MAX_LIVE_RUNNING_ROWS = 4;

interface ProjectGroup {
	readonly name: string;
	readonly modules: ReadonlyArray<ModuleRecord>;
}

const groupByProject = (state: RenderState): ReadonlyArray<ProjectGroup> => {
	const order: string[] = [];
	const byName = new Map<string, ModuleRecord[]>();
	for (const path of state.moduleOrder) {
		const mod = state.modules[path];
		if (mod === undefined) continue;
		const name = mod.projectName ?? ANONYMOUS_PROJECT;
		const existing = byName.get(name);
		if (existing === undefined) {
			byName.set(name, [mod]);
			order.push(name);
		} else {
			existing.push(mod);
		}
	}
	return order.map((name) => ({ name, modules: byName.get(name) ?? [] }));
};

const moduleRunning = (m: ModuleRecord): boolean => m.status !== "finished";

const moduleElapsedMs = (m: ModuleRecord, nowMs: number): number => {
	if (m.status === "finished") return m.durationMs;
	if (m.startedAt === undefined) return 0;
	const started = Date.parse(m.startedAt);
	return Number.isNaN(started) ? 0 : Math.max(0, nowMs - started);
};

interface Counts {
	passCount: number;
	failCount: number;
	skipCount: number;
	timeoutCount: number;
}

const sumCounts = (modules: ReadonlyArray<ModuleRecord>): Counts => {
	let passCount = 0;
	let failCount = 0;
	let skipCount = 0;
	let timeoutCount = 0;
	for (const m of modules) {
		passCount += m.passCount;
		failCount += m.failCount;
		skipCount += m.skipCount;
		timeoutCount += m.timeoutCount;
	}
	return { passCount, failCount, skipCount, timeoutCount };
};

/**
 * Build a `ProjectSummary` from a project's name and its rolled-up
 * counts. Includes `timeoutCount` only when nonzero, matching
 * `summarizeProject`'s convention in `@vitest-agent/reporter` (issue #242).
 *
 * @public
 */
export const buildProjectSummary = (name: string, counts: Counts): ProjectSummary => ({
	name,
	passCount: counts.passCount,
	failCount: counts.failCount,
	skipCount: counts.skipCount,
	durationMs: 0,
	...(counts.timeoutCount > 0 ? { timeoutCount: counts.timeoutCount } : {}),
});

const mergeTagCounts = (modules: ReadonlyArray<ModuleRecord>): Record<string, number> => {
	const out: Record<string, number> = {};
	for (const m of modules) {
		for (const [tag, count] of Object.entries(m.tagCounts ?? {})) {
			out[tag] = (out[tag] ?? 0) + count;
		}
	}
	return out;
};

/** How many tests the modules have reported so far. */
const testTotal = (modules: ReadonlyArray<ModuleRecord>): number => {
	const { passCount, failCount, skipCount } = sumCounts(modules);
	return passCount + failCount + skipCount;
};

const projectElapsedMs = (group: ProjectGroup, nowMs: number): number => {
	if (!group.modules.some(moduleRunning)) {
		let total = 0;
		for (const m of group.modules) total += m.durationMs;
		return total;
	}
	let earliest = Number.POSITIVE_INFINITY;
	for (const m of group.modules) {
		if (m.startedAt === undefined) continue;
		const started = Date.parse(m.startedAt);
		if (!Number.isNaN(started) && started < earliest) earliest = started;
	}
	return earliest === Number.POSITIVE_INFINITY ? 0 : Math.max(0, nowMs - earliest);
};

const moduleIcon = (m: ModuleRecord): "passed" | "failed" | "timed-out" | "skipped" => {
	if (m.failCount > 0) return "failed";
	if (m.timeoutCount > 0) return "timed-out";
	// Skip-only: at least one skip and no passes / fails / timeouts. Avoids
	// painting a false-positive ✓ on a module whose tests were all skipped.
	if (m.skipCount > 0 && m.passCount === 0) return "skipped";
	return "passed";
};

/**
 * One `single-project`-shape row: a module with the four count columns.
 *
 * Used in the Live region for both running rows (spinner, `running=true`)
 * and finished rows (resolved glyph, `running=false`).
 */
const ModuleStreamRow: FC<{
	module: ModuleRecord;
	nowMs: number;
	frame: string;
	nameWidth: number;
	timedOut: boolean;
	tagUnion: ReadonlyArray<string>;
}> = ({ module, nowMs, frame, nameWidth, timedOut, tagUnion: rowTagUnion }) => {
	const link = useFileLink();
	const running = moduleRunning(module);
	// When the run has been timed out, modules previously in "running" or
	// "queued" must not keep spinning. A running-at-timeout module resolves
	// to ⧖. A queued-but-never-started module keeps the `·` glyph and adds
	// a dim "not started" suffix.
	const queued = module.status === "queued";
	let glyph: ReactNode;
	let notStartedSuffix: ReactNode = null;
	if (timedOut && running) {
		if (queued) {
			glyph = <StatusIcon status="queued" />;
			notStartedSuffix = <Text dimColor> not started — killed before reaching this module</Text>;
		} else {
			glyph = <StatusIcon status="timed-out" />;
		}
	} else if (running) {
		glyph = <Styled token={statusToken("running")}>{frame}</Styled>;
	} else {
		glyph = <StatusIcon status={moduleIcon(module)} />;
	}
	return (
		<Box>
			<Text>{"  "}</Text>
			{glyph}
			<Text> {Fmt.pad(link({ file: module.modulePath }, module.modulePath), nameWidth)} </Text>
			<CountColumns
				passCount={module.passCount}
				failCount={module.failCount}
				skipCount={module.skipCount}
				timeoutCount={module.timeoutCount}
			/>
			<Text dimColor>
				{" "}
				{Fmt.pad(formatDisplayDuration(moduleElapsedMs(module, nowMs)), DURATION_CELL_WIDTH, { align: "right" })}
			</Text>
			{rowTagUnion.length > 0 ? (
				<>
					<Text>{"  "}</Text>
					<TagColumns tags={rowTagUnion} counts={module.tagCounts} />
				</>
			) : null}
			{notStartedSuffix}
		</Box>
	);
};

const INLINE_VALUE_LIMIT = 200;

/** A failing test's error, expanded inline beneath a leaf row or in a failure block. */
const InlineError: FC<{ failure: FailureRecord }> = ({ failure }) => {
	if (failure.error?.message === undefined) return null;
	const first = failure.error.message.split("\n", 1)[0] ?? "";
	const expected = failure.error.expected;
	const received = failure.error.received;
	return (
		<Box flexDirection="column">
			<Text dimColor>
				{"      "}
				{first}
			</Text>
			{expected !== undefined ? (
				<Text dimColor>
					{"      "}
					{"expected: "}
					{expected.slice(0, INLINE_VALUE_LIMIT)}
				</Text>
			) : null}
			{received !== undefined ? (
				<Text dimColor>
					{"      "}
					{"received: "}
					{received.slice(0, INLINE_VALUE_LIMIT)}
				</Text>
			) : null}
		</Box>
	);
};

const failureKey = (f: FailureRecord): string => `failure:${f.modulePath}::${f.suitePath.join("/")}::${f.testName}`;

/** A process-level unhandled error, rendered in the aggregate Unhandled errors block. */
const UnhandledErrorItem: FC<{ error: ReportError }> = ({ error }) => {
	const glyphs = useGlyphs();
	return (
		<Box flexDirection="column">
			<Text>
				{"  "}
				<Styled token={statusToken("failure")}>{statusGlyph("failure", glyphs)}</Styled> unhandled error
			</Text>
			<Text dimColor>
				{"      "}
				{error.message.split("\n", 1)[0] ?? ""}
			</Text>
		</Box>
	);
};

const testKey = (modulePath: string, t: TestRecord): string =>
	`test:${modulePath}::${t.suitePath.join("/")}::${t.testName}`;

const failurePath = (f: FailureRecord, link: FileLink): string =>
	[link({ file: f.modulePath }, f.modulePath), ...f.suitePath, f.testName].join(" › ");

const failureStatus = (f: FailureRecord): VitestAgentStatusName => (f.timedOut === true ? "timeout" : "failure");

/** A failure entry rendered in the Live region. */
const FailureItem: FC<{ failure: FailureRecord }> = ({ failure }) => {
	const glyphs = useGlyphs();
	const link = useFileLink();
	return (
		<Box flexDirection="column">
			<Text>
				{"  "}
				<Styled token={statusToken(failureStatus(failure))}>{statusGlyph(failureStatus(failure), glyphs)}</Styled>{" "}
				{failurePath(failure, link)}
				{failure.classification !== null ? (
					<Styled token={VitestAgentTokens.classification}> [{failure.classification}]</Styled>
				) : null}
			</Text>
			<InlineError failure={failure} />
		</Box>
	);
};

/** The bold line above the totals when the run timed out. */
const RunTimedOutLine: FC = () => {
	const glyphs = useGlyphs();
	const style = useStyle(statusToken("timeout"));
	return (
		<Text {...style} bold>
			{statusGlyph("timeout", glyphs)} Run timed out
		</Text>
	);
};

/**
 * The bottom `Total:` rollup line. In the workspace view `labelWidth`
 * pads the label to the project-row prefix width so the count columns
 * align with the rows above; other shapes omit it.
 */
const TotalsLine: FC<{ totals: RenderState["totals"]; labelWidth?: number | undefined }> = ({ totals, labelWidth }) => (
	<Text>
		<Text bold>{labelWidth !== undefined ? Fmt.pad("Total:", labelWidth) : "Total:"}</Text>{" "}
		<CountColumns
			passCount={totals.passCount}
			failCount={totals.failCount}
			skipCount={totals.skipCount}
			timeoutCount={totals.timeoutCount}
		/>
		<Text dimColor> {Fmt.pad(formatDisplayDuration(totals.durationMs), DURATION_CELL_WIDTH, { align: "right" })}</Text>
	</Text>
);

/**
 * The coverage judgment. A threshold violation is a `failure` (the kit's
 * decision: threshold failure is ✗, only a target shortfall is ⚠).
 */
const CoverageItem: FC<{ state: RenderState }> = ({ state }) => {
	const glyphs = useGlyphs();
	if (state.coverage === null) return null;
	const violations = state.coverage.violations.length;
	// With no threshold configured there is nothing to meet (#806).
	const hasThreshold = violations > 0 || hasConfiguredThreshold(state.coverage);
	const status: VitestAgentStatusName = violations === 0 ? "success" : "failure";
	const verdict = coverageVerdictOfState(state.coverage);
	const targetLine = formatCoverageVerdict(verdict);
	const targetStatus: VitestAgentStatusName | null =
		verdict.status === "missed" ? "warning" : verdict.status === "met" ? "success" : null;
	if (!hasThreshold && targetLine === null) return null;
	return (
		<Box flexDirection="column">
			{hasThreshold ? (
				<Text>
					<Text bold>Coverage:</Text> <Styled token={statusToken(status)}>{statusGlyph(status, glyphs)}</Styled>{" "}
					{violations === 0 ? "all metrics meet thresholds" : Fmt.plural(violations, "threshold violation")}
				</Text>
			) : null}
			{targetLine !== null ? (
				<Text>
					<Text bold>Coverage targets:</Text>{" "}
					{targetStatus !== null ? (
						<>
							<Styled token={statusToken(targetStatus)}>{statusGlyph(targetStatus, glyphs)}</Styled>{" "}
						</>
					) : null}
					{targetLine.replace("Coverage targets: ", "").replace(" This does not fail the run.", "")}
				</Text>
			) : null}
		</Box>
	);
};

const samePath = (a: ReadonlyArray<string>, b: ReadonlyArray<string>): boolean => {
	if (a.length !== b.length) return false;
	for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
	return true;
};

/**
 * Compose the Live region content for the given state + shape. Pure;
 * recomputed every render and every clock tick. Renders the ENTIRE
 * run picture — all rows in discovery order, with running rows capped
 * at MAX_LIVE_RUNNING_ROWS and finished rows always shown.
 */
const liveRegion = (
	state: RenderState,
	shape: ReturnType<typeof classifyRunShape>,
	nowMs: number,
	frame: string,
	glyphs: GlyphSet,
	link: FileLink,
): ReactNode => {
	const groups = groupByProject(state);
	const timedOut = state.phase === "timed-out";
	const finished = state.phase === "finished" || state.phase === "timed-out";
	const ordered = state.moduleOrder.map((p) => state.modules[p]).filter((m): m is ModuleRecord => m !== undefined);

	// Unhandled errors section — shape-independent (unlike the aggregate
	// Failures section, which leaf shapes omit in favor of inline errors).
	// A process-level error has no owning module/test to expand inline
	// under, so every shape — including single-file and single-test —
	// renders it the same way renderAgent does (issue #240).
	const unhandledErrorsSection =
		state.unhandledErrors.length > 0 ? (
			<Box flexDirection="column">
				<Text bold>Unhandled errors:</Text>
				{state.unhandledErrors.map((err, i) => (
					<UnhandledErrorItem key={`unhandled:${i}:${err.message}`} error={err} />
				))}
			</Box>
		) : null;

	// `single-test` is Live-only by spec §11.7 — render the row regardless
	// of phase so the spinner resolves in place on finish. The error
	// block, when the lone test fails, is rendered inline beneath the
	// row so the run's final frame is the permanent record.
	if (shape === "single-test") {
		const sole = ordered[0];
		if (sole === undefined || sole.tests.length === 0) {
			return <Text dimColor>discovering tests{glyphs.ellipsis}</Text>;
		}
		const only = sole.tests[0];
		if (only === undefined) {
			return <Text dimColor>discovering tests{glyphs.ellipsis}</Text>;
		}
		const failure =
			only.status === "failed" || only.status === "timed-out"
				? state.failures.find(
						(f) =>
							f.testName === only.testName && f.modulePath === sole.modulePath && samePath(f.suitePath, only.suitePath),
					)
				: undefined;
		return (
			<>
				<TestRow test={only} indent={0} />
				{failure !== undefined ? <InlineError failure={failure} /> : null}
				{unhandledErrorsSection}
			</>
		);
	}

	// Discovery — `RunStarted` arrived but no module has been observed yet.
	if (groups.length === 0) {
		return <Text dimColor>discovering tests{glyphs.ellipsis}</Text>;
	}

	// Failures section — shared across all non-single-test shapes.
	const failuresSection =
		state.failures.length > 0 ? (
			<Box flexDirection="column">
				{state.failures.map((f) => (
					<FailureItem key={failureKey(f)} failure={f} />
				))}
			</Box>
		) : null;

	// Summary artifacts — coverage, trend, total. Rendered when the run
	// is terminal or when coverage/trend are already available.
	const coverageItem = <CoverageItem state={state} />;
	const trendItem = state.trend !== null ? <TrendLine trend={state.trend} /> : null;
	const totalsItem = (labelWidth?: number): ReactNode => (
		<Box flexDirection="column">
			{finished && timedOut ? <RunTimedOutLine /> : null}
			<TotalsLine totals={state.totals} labelWidth={labelWidth} />
		</Box>
	);

	if (shape === "workspace") {
		// Render every project row in discovery order. Running rows beyond
		// MAX_LIVE_RUNNING_ROWS are hidden; finished rows always appear.
		const nameWidth = Math.max(0, ...groups.map((g) => Fmt.width(g.name)));
		const groupTagCounts = new Map(groups.map((g) => [g.name, mergeTagCounts(g.modules)]));
		const workspaceTags = tagUnion(
			groups.map((g) => groupTagCounts.get(g.name)),
			testTotal(groups.flatMap((g) => g.modules)),
		);
		let runningVisible = 0;
		let runningOverflow = 0;
		const rows: ReactNode[] = [];
		for (const g of groups) {
			const isRunning = g.modules.some(moduleRunning);
			if (isRunning) {
				if (runningVisible < MAX_LIVE_RUNNING_ROWS) {
					runningVisible++;
					const counts = sumCounts(g.modules);
					const summary: ProjectSummary = buildProjectSummary(g.name, counts);
					rows.push(
						<ProjectRow
							key={g.name}
							project={summary}
							counts={counts}
							running={true}
							timedOut={timedOut}
							elapsedMs={projectElapsedMs(g, nowMs)}
							frame={frame}
							nameWidth={nameWidth}
							tagCounts={groupTagCounts.get(g.name)}
							tagUnion={workspaceTags}
						/>,
					);
				} else {
					runningOverflow++;
				}
			} else {
				// Finished row — always show, regardless of count.
				const counts = sumCounts(g.modules);
				const summary: ProjectSummary = buildProjectSummary(g.name, counts);
				rows.push(
					<ProjectRow
						key={g.name}
						project={summary}
						counts={counts}
						running={false}
						timedOut={timedOut}
						elapsedMs={projectElapsedMs(g, nowMs)}
						frame={frame}
						nameWidth={nameWidth}
						tagCounts={groupTagCounts.get(g.name)}
						tagUnion={workspaceTags}
					/>,
				);
			}
		}
		return (
			<>
				<Text bold>Projects ({groups.length}):</Text>
				{rows}
				{runningOverflow > 0 ? (
					<Text dimColor>
						{" "}
						{glyphs.ellipsis} and {runningOverflow} more running
					</Text>
				) : null}
				{failuresSection}
				{unhandledErrorsSection}
				{coverageItem}
				{trendItem}
				{totalsItem(nameWidth + 4)}
			</>
		);
	}

	if (shape === "single-project") {
		// Render every module row in discovery order. Running rows beyond
		// MAX_LIVE_RUNNING_ROWS are hidden; finished rows always appear.
		const nameWidth = Math.max(0, ...ordered.map((m) => Fmt.width(m.modulePath)));
		const moduleTags = tagUnion(
			ordered.map((m) => m.tagCounts),
			testTotal(ordered),
		);
		let runningVisible = 0;
		let runningOverflow = 0;
		const rows: ReactNode[] = [];
		for (const m of ordered) {
			const isRunning = moduleRunning(m);
			if (isRunning) {
				if (runningVisible < MAX_LIVE_RUNNING_ROWS) {
					runningVisible++;
					rows.push(
						<ModuleStreamRow
							key={m.modulePath}
							module={m}
							nowMs={nowMs}
							frame={frame}
							nameWidth={nameWidth}
							timedOut={timedOut}
							tagUnion={moduleTags}
						/>,
					);
				} else {
					runningOverflow++;
				}
			} else {
				// Finished row — always show.
				rows.push(
					<ModuleStreamRow
						key={m.modulePath}
						module={m}
						nowMs={nowMs}
						frame={frame}
						nameWidth={nameWidth}
						timedOut={timedOut}
						tagUnion={moduleTags}
					/>,
				);
			}
		}
		return (
			<>
				<Text bold>Modules ({ordered.length}):</Text>
				{rows}
				{runningOverflow > 0 ? (
					<Text dimColor>
						{" "}
						{glyphs.ellipsis} and {runningOverflow} more running
					</Text>
				) : null}
				{failuresSection}
				{unhandledErrorsSection}
				{coverageItem}
				{trendItem}
				{totalsItem()}
			</>
		);
	}

	// single-file
	const sole = ordered[0];
	if (sole === undefined) {
		return <Text dimColor>discovering tests{glyphs.ellipsis}</Text>;
	}
	return (
		<>
			<Text>
				<Text bold>{link({ file: sole.modulePath }, sole.modulePath)}</Text>
				<Text dimColor> — {sole.tests.length} tests</Text>
			</Text>
			{sole.tests.map((t) => {
				const failure =
					t.status === "failed" || t.status === "timed-out"
						? state.failures.find(
								(f) =>
									f.testName === t.testName && f.modulePath === sole.modulePath && samePath(f.suitePath, t.suitePath),
							)
						: undefined;
				return (
					<Box key={testKey(sole.modulePath, t)} flexDirection="column">
						<TestRow test={t} indent={2} />
						{failure !== undefined ? <InlineError failure={failure} /> : null}
					</Box>
				);
			})}
			{/* No aggregate Failures section: leaf shapes expand each failure
			    inline under its row above (matching single-test), so rendering
			    failuresSection here would print every failure twice.
			    Unhandled errors have no owning test to expand under, so
			    unhandledErrorsSection — unlike failuresSection — is shape-
			    independent and renders here too (issue #240). */}
			{unhandledErrorsSection}
			{coverageItem}
			{trendItem}
			{totalsItem()}
		</>
	);
};

/**
 * Root Ink component for the `stream` live renderer. Classifies the run
 * shape and renders the appropriate per-shape live region.
 *
 * @public
 */
export const StreamApp: FC<StreamAppProps> = ({ state, frameIndex, nowMs }) => {
	const now = nowMs ?? Date.now();
	const glyphs = useGlyphs();
	const link = useFileLink();
	const warningStyle = useStyle(statusToken("warning"));
	const frame = spinnerFrame(frameIndex, glyphs);

	// Compute per-project rollups for the classifier. Cheap.
	const groups = groupByProject(state);
	const projects: ReadonlyArray<ProjectSummary> = groups.map((g) => buildProjectSummary(g.name, sumCounts(g.modules)));
	const shape = classifyRunShape(state, projects);

	const liveContent = liveRegion(state, shape, now, frame, glyphs, link);
	// Shape-independent like the unhandled-errors section: stray output has
	// no owning project, module or test.
	const stray = state.strayOutput !== undefined ? formatStrayOutputNote(state.strayOutput) : null;
	const leakLines = state.consoleLeaks !== undefined ? formatConsoleLeaksNote(state.consoleLeaks) : [];
	const leaks = leakLines.length > 0 ? leakLines : null;
	const cacheLines = formatModuleCacheLines(state.moduleCache);

	return (
		<Box flexDirection="column">
			{liveContent}
			{cacheLines.length > 0 ? (
				<Box flexDirection="column" marginTop={1}>
					{cacheLines.map((line, i) => (
						<Text key={`cache:${i}`}>{line}</Text>
					))}
				</Box>
			) : null}
			{stray !== null ? (
				<Box flexDirection="column" marginTop={1}>
					{stray.map((line, i) => (
						<Text key={`stray:${i}`} {...(i === 0 ? warningStyle : {})}>
							{line}
						</Text>
					))}
				</Box>
			) : null}
			{leaks !== null ? (
				<Box flexDirection="column" marginTop={1}>
					{leaks.map((line, i) => (
						<Text key={`leaks:${i}`} {...(i === 0 ? warningStyle : {})}>
							{line}
						</Text>
					))}
				</Box>
			) : null}
		</Box>
	);
};
