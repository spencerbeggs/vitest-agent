import type { PubSub } from "effect";
import type { RenderedOutput } from "../formatters/types.js";
import type { AgentReport } from "../schemas/AgentReport.js";
import type { ConsoleMode, DetailLevel, Environment, Executor, TestClassification } from "../schemas/Common.js";
import type { SuggestedActionRecord } from "../schemas/RenderState.js";
import type { RunDiagnostics } from "../schemas/RunDiagnostics.js";
import type { RunEvent } from "../schemas/RunEvent.js";
import type { RunOrigin } from "../schemas/RunOrigin.js";
import type { ResolvedThresholds } from "../schemas/Thresholds.js";
import type { Transport } from "../schemas/Transport.js";

/**
 * Config the plugin computes from its own options + Vitest's resolved config,
 * then hands to the reporter factory inside {@link ReporterKit}.
 *
 * `dbPath` is optional at the type level so renderers that don't care about
 * the persistence layer (e.g. a stdout-only renderer) can ignore it. The
 * plugin always populates it in practice — the option exists for clarity
 * and to leave room for future "no-persistence" experiments.
 *
 * `detail` is pre-resolved by the plugin (via `DetailResolver`) but
 * reporters that want to override can ignore it. `noColor` is the resolved
 * value of the `NO_COLOR` env var; reporters use it to gate ANSI escapes
 * (hyperlinks are the kit's decision: `@effected/cli-kit`'s `CliLinks`).
 * @public
 */
export interface ResolvedReporterConfig {
	readonly dbPath?: string;
	readonly projectFilter?: string;
	/**
	 * The executor the plugin detected at run time (`human`, `agent`, `ci`).
	 * Renderers branch on this when their per-mode behavior depends on the
	 * observer (e.g. honoring `NO_COLOR` only when a human is watching).
	 */
	readonly executor: Executor;
	/**
	 * The `ConsoleMode` value the plugin selected for the active
	 * executor — the result of looking up `console.{executor}` and falling
	 * back to the per-slot default. Renderers that need to know "what am I
	 * supposed to produce right now?" read this single field.
	 */
	readonly consoleMode: ConsoleMode;
	readonly mcp: boolean;
	readonly consoleOutput: "failures" | "full" | "silent";
	readonly omitPassingTests: boolean;
	readonly coverageConsoleLimit: number;
	readonly includeBareZero: boolean;
	readonly githubActions: boolean;
	readonly githubSummary: boolean;
	readonly githubSummaryFile?: string;
	readonly coverageThresholds?: ResolvedThresholds;
	readonly coverageTargets?: ResolvedThresholds;
	/**
	 * Whether this run collects coverage, resolved from Vitest's native
	 * `coverage.enabled` (set in the config, or by `--coverage` for one run).
	 * - `"full"` — coverage is collected and analyzed.
	 * - `"ui-only"` — the run collects no coverage. The name is historical:
	 *   since plugin 7 such a run is still recorded, and only `persist`
	 *   decides whether the database is written.
	 *
	 * The plugin always resolves this field in `configureVitest`.
	 * @internal
	 */
	readonly coverageMode: "full" | "ui-only";
	/**
	 * Whether this run is recorded in the SQLite `data.db` (issue #625).
	 * `false` when the user passed `AgentPlugin({ persist: false })` or
	 * the `VITEST_AGENT_PERSIST` operator override turned persistence
	 * off: the run still renders, but classifications are empty and
	 * coverage carries no baseline delta or trend, because there is no
	 * history to read. Independent of `coverageMode` — a UI-only run
	 * (`coverage.enabled: false`) skips persistence too, with this field
	 * still reporting what the user asked for.
	 *
	 * The plugin always populates it; it is optional only because a
	 * consumer constructing `ResolvedReporterConfig` by hand may omit it,
	 * in which case treat it as `true`.
	 */
	readonly persist?: boolean;
	readonly detail: DetailLevel;
	readonly noColor: boolean;
	readonly runCommand?: string;
	/**
	 * Transport binding for the persistence layer. Custom reporters
	 * read this when they want to branch on backend kind (e.g. behave
	 * differently against a cloud DB). 2.x ships only `{ kind: "local" }`.
	 */
	readonly transport?: Transport;
	/**
	 * Snapshot of Vitest's `test.passWithNoTests` policy captured from
	 * the resolved config at `configureVitest` time.
	 *
	 * Informational for consumer reporters that want to render the
	 * resolved policy alongside other run context. The MCP `run_tests`
	 * tool does not read this field — when its per-call
	 * `passWithNoTests` override is unset the tool forwards nothing to
	 * `createVitest`, and Vitest re-resolves from the project config on
	 * disk. The `no-match` discriminator is filter-driven and is not
	 * affected by this policy.
	 *
	 * Optional because the field is only present when populated by the
	 * plugin; consumers constructing `ResolvedReporterConfig` directly
	 * may omit it.
	 */
	readonly passWithNoTests?: boolean;
}

/**
 * Plugin-provided primitives passed to the reporter factory at construction
 * time. The `std*` prefix marks these as "the plugin gives you these — do
 * not import equivalents yourself"; they are pre-resolved with full context
 * (environment, executor, NO_COLOR) so the reporter doesn't have to
 * re-derive that state. File hyperlinks are not among them: the reporter
 * reads `@effected/cli-kit`'s `CliLinks` from its own environment.
 *
 * The shape is open to additions: future fields (e.g. `stdLogger`,
 * `stdRuntime`) won't break existing reporters because the parameter is a
 * named-field object. Reporters destructure only what they consume.
 * @public
 */
export interface ReporterKit {
	readonly config: ResolvedReporterConfig;
	readonly stdEnv: Environment;
	/**
	 * Live run-event channel. The plugin publishes one `RunEvent`
	 * per Vitest streaming callback (`onTestRunStart`, `onTestModuleStart`,
	 * `onTestCaseResult`, `onTestRunEnd`, …) onto this `PubSub` as the run
	 * progresses. A reporter that paints live — the default reporter's Ink
	 * mount in `consoleMode: "stream"` — subscribes here at construction time
	 * (the factory is invoked at run start, before the first event) and
	 * drives its renderer off the stream.
	 *
	 * Optional at the type level so a reporter constructed directly
	 * without the plugin (tests, one-shot replay) can omit it; a reporter
	 * that wants live events must guard for `undefined`. The plugin always
	 * populates it.
	 */
	readonly runEvents?: PubSub.PubSub<RunEvent>;
}

/**
 * Per-run data handed to {@link VitestAgentReporter.render} after the plugin
 * has finished persisting and classifying the run.
 *
 * `reports` is one entry per project (multi-project Vitest configs produce
 * multiple). `classifications` is keyed by `TestReport.fullName` and is the
 * stable / new-failure / persistent / flaky / recovered label assigned by
 * `HistoryTracker`. `trendSummary` is present only on full (non-scoped) runs
 * where coverage trends were computed.
 * @public
 */
export interface ReporterRenderInput {
	readonly reports: ReadonlyArray<AgentReport>;
	readonly classifications: ReadonlyMap<string, TestClassification>;
	/**
	 * Run-level suggested actions for the agent (a `SuggestedAction` event
	 * each), rendered as a compact `Actions:` list after the cell output. The
	 * default reporter feeds them to the synthesizer for every report; absent
	 * when the plugin has nothing to suggest (issue #544).
	 */
	readonly suggestedActions?: ReadonlyArray<SuggestedActionRecord>;
	/** Run-level diagnostics (performance hints, post-run timing, persistence status); absent when none were collected (issue #544). */
	readonly runDiagnostics?: RunDiagnostics;
	/**
	 * Where the run executed, with the CI run's coordinates (issue #810).
	 * The default reporter writes it into `run.json`.
	 */
	readonly origin?: RunOrigin;
	readonly trendSummary?: {
		readonly direction: "improving" | "regressing" | "stable";
		readonly runCount: number;
		readonly firstMetric?: {
			readonly name: string;
			readonly from: number;
			readonly to: number;
			readonly target?: number;
		};
	};
}

/**
 * The reporter contract. Implement this to plug a custom output strategy
 * into `vitest-agent`.
 *
 * `render` is called once per test run after the plugin has persisted all
 * data. It receives the assembled run plus a second, health-aware
 * {@link ReporterKit}: the kit handed to the factory is resolved at run
 * start (before failures are known), while the kit handed to `render` is
 * resolved at run end and reflects post-run `detail`. A reporter that does
 * construction-time work reads the factory kit; a reporter that renders
 * reads the `render` kit. The reporter returns `RenderedOutput[]` — the
 * plugin routes each entry to its declared `target` (`stdout`, `file`,
 * `github-summary`), so the reporter does not need to know about file
 * paths or write streams.
 *
 * A "no-op" reporter is one line: `() => ({ render: () => [] })`. Useful
 * for users who only want persistence (the MCP/CLI tools see the data) and
 * no console output at all.
 * @public
 */
export interface VitestAgentReporter {
	readonly render: (input: ReporterRenderInput, kit: ReporterKit) => ReadonlyArray<RenderedOutput>;
	/**
	 * Release what the factory acquired, once, when Vitest closes (never per
	 * run: watch mode reruns `render` many times on one reporter). The plugin
	 * calls it before it shuts the {@link ReporterKit.runEvents | run-event
	 * channel} down, so a subscriber can still drain what was published (a
	 * shutdown drops what a subscriber has not pulled) and end its own stream;
	 * a live view waits here for its last frame to commit. Optional; the plugin
	 * awaits it and treats a rejection as a logged warning.
	 */
	readonly close?: () => Promise<void>;
	/**
	 * Print one whole line of stray output: bytes a test process wrote
	 * straight to the terminal, past Vitest's console capture (a child
	 * process spawned with inherited stdio is the usual source). A reporter
	 * that draws in place (a live view) implements this to print the line
	 * above its drawing instead of under it, where the next redraw would
	 * strand it. Return `true` when the line was taken; `false` sends it to
	 * the terminal unchanged.
	 *
	 * The plugin calls it synchronously, from the factory's return until just
	 * before {@link VitestAgentReporter.close | close}, only for lines bound
	 * for the process's own stdout or stderr (never when Vitest was given
	 * other streams, as MCP's `run_tests` does), and only while it owns the
	 * console (any mode but `passthrough`). The line carries no trailing
	 * newline. Optional; without it every line passes through unchanged. The
	 * run's stray output is reported on `AgentReport.strayOutput` either way.
	 */
	readonly printStrayLine?: (stream: "stdout" | "stderr", line: string) => boolean;
}

/**
 * Factory that the plugin's `reporter` option accepts. The plugin calls
 * this once with the resolved kit; the factory returns either a single
 * reporter or an array of reporters bound to that kit.
 *
 * Returning an array models Vitest's own multi-reporter pattern
 * (`reporters: ['default', 'github-actions']`): each reporter handles
 * its own concern (e.g. one for stdout markdown, one for SARIF, one
 * for the GitHub Actions step summary) and the plugin concatenates
 * their `RenderedOutput[]` before routing. Persistence still runs
 * exactly once — the plugin owns the Vitest lifecycle and the
 * reporters never see Vitest events directly.
 *
 * Defaulting to a factory (rather than passing a class or pre-made
 * instance) gives implementations a place to do construction-time work
 * (e.g. opening a file handle, capturing config) while still letting
 * the plugin own the kit assembly.
 * @public
 */
export type VitestAgentReporterFactory = (kit: ReporterKit) => VitestAgentReporter | ReadonlyArray<VitestAgentReporter>;
