import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CliLog } from "@effected/cli-kit";
import { RunOnce } from "@effected/commands";
import { nodeRunOnceHost } from "@effected/commands/node-sync";
import { Audience, EnvOverride } from "@effected/env";
import {
	EnvironmentDetector,
	EnvironmentDetectorLive,
	ExecutorResolver,
	ExecutorResolverLive,
	LoggerLive,
	formatFatalError,
	resolveLogLevel,
} from "@vitest-agent/engine";
import type {
	AgentPluginOptions,
	ConsoleMode,
	CoverageLevelName,
	Environment,
	Executor,
	RunEvent,
	Transport,
	VitestAgentReporterFactory,
} from "@vitest-agent/sdk";
import { AgentConsoleMode, CiConsoleMode, CoverageLevel, HumanConsoleMode } from "@vitest-agent/sdk";
import { Effect, Layer, Option, Result } from "effect";
import type { TestTagDefinition } from "vitest/config";
import type { VitestPluginContext } from "vitest/node";
import { ConfigValidationLive } from "./layers/ConfigValidationLive.js";
import { AgentReporter } from "./reporter.js";
import { ConfigValidation } from "./services/ConfigValidation.js";
import { publishConfigSuggestedActions, suggestedActionsFromValidation } from "./utils/config-suggested-actions.js";
import { ConfigurationError } from "./utils/configuration-error.js";
import { ensureGithubActionsReporter } from "./utils/ensure-github-reporter.js";
import { isBenignViteSourceMapWarning } from "./utils/is-benign-vite-source-map-warning.js";
import { assertFlatScope } from "./utils/report-writer.js";
import { resolveCoverageDirIsolation } from "./utils/resolve-coverage-dir-isolation.js";
import { PERSIST_ENV_VAR, resolvePersistence } from "./utils/resolve-persistence.js";
import { resolveThresholds } from "./utils/resolve-thresholds.js";
import { runScriptOptions, shellCommand } from "./utils/run-script-lock.js";
import { runsInCi } from "./utils/runs-in-ci.js";
import type { StrayOutputLogger } from "./utils/stray-output-capture.js";
import { installStrayOutputCapture } from "./utils/stray-output-capture.js";
import { stripConsoleReporters } from "./utils/strip-console-reporters.js";
import { tagPresets } from "./utils/tag-presets.js";
import { readVitestVersion, vitestPeerVersionMismatchMessage } from "./utils/vitest-peer-version-mismatch-error.js";

/**
 * Plugin options shape with the (function-typed) `reporter` factory added
 * on top of the schema-defined `AgentPluginOptions`. Schema can't
 * easily encode functions, so the factory lives outside the published
 * Effect Schema.
 * @public
 */
export interface AgentPluginConstructorOptions extends AgentPluginOptions {
	/**
	 * Factory that builds the reporter(s) the plugin will dispatch to.
	 * Defaults to the built-in `defaultReporter` from this package.
	 *
	 * Returning an array of reporters is supported: each is called once per
	 * run and their `RenderedOutput[]` results are concatenated and routed.
	 *
	 * Pass a factory function to swap out the default rendering pipeline:
	 * ```ts
	 * agentPlugin({ reporter: () => myReporter })
	 * ```
	 */
	reporter?: VitestAgentReporterFactory;
	/**
	 * Optional live event tap. The plugin forwards every per-test and
	 * per-module `RunEvent` to this callback as the test run
	 * progresses. Hosts drive a live renderer (Ink, debug logging) from
	 * here. Throwing taps are caught and logged to stderr.
	 */
	onRunEvent?: (event: RunEvent) => void;
}

/**
 * Resolve which {@link ConsoleMode} value applies to the active executor.
 * Looks up `console.{executor}` in the user-supplied matrix, falls back to
 * the per-slot default.
 *
 * Per-slot defaults:
 * - `human` → `passthrough` (Vitest's own reporters do the visible work).
 *   Users opt into `stream` for the progressively-drawn, animated
 *   agent-shaped live renderer by setting the `human` slot to `"stream"`;
 *   the default reporter owns the live Ink mount end to end (T6 contract
 *   — users do not import or wire the live renderer themselves).
 * - `agent` → `agent` (markdown-flavored final-frame string).
 * - `ci` → `passthrough` (Vitest's reporters produce log-friendly output;
 *   the dedicated `ci-annotations` reporter is opt-in until the GHA
 *   annotations writer ships).
 *
 * `VITEST_AGENT_CONSOLE` is read through `@effected/env`'s `EnvOverride`
 * (case-insensitive, per-audience accepted literals), with the executor as
 * the `Audience`. A value the executor does not accept is ignored with one
 * `[vitest-agent:plugin]` diagnostic line, worded here from
 * `EnvOverride.readResult`'s structured rejection and sent to `report`
 * (default: `process.stderr`), never stdout. `configureVitest` passes the
 * per-Vitest-instance dedupe sink so the line prints once per run rather than
 * once per project (issue #459).
 *
 * @internal
 */
export function resolveConsoleMode(
	options: AgentPluginConstructorOptions,
	executor: Executor,
	_env: Environment,
	report: (line: string) => void = (line) => {
		process.stderr.write(line);
	},
): ConsoleMode {
	const { accepted, rejected } = Effect.runSync(
		readConsoleOverride.pipe(Effect.provideService(Audience, { kind: executor, source: "detected" })),
	);
	if (Option.isSome(rejected)) {
		const { value, audience, accepts } = rejected.value;
		report(
			`[vitest-agent:plugin] ignoring VITEST_AGENT_CONSOLE=${value}: not accepted for the ${audience} audience (accepts ${accepts.join("|")})\n`,
		);
	}
	if (Option.isSome(accepted)) return accepted.value;
	const console = options.console;
	if (executor === "human") {
		return (console?.human as HumanConsoleMode | undefined) ?? "passthrough";
	}
	if (executor === "agent") {
		return (console?.agent as AgentConsoleMode | undefined) ?? "agent";
	}
	return (console?.ci as CiConsoleMode | undefined) ?? "passthrough";
}

/**
 * The `VITEST_AGENT_CONSOLE` override for the current `Audience`, without
 * logging: `accepted` is the literal that audience accepts, `rejected` a set
 * value it does not (with the value, the audience and its literals), both
 * `None` when unset or empty. The accepted type is the union of every slot's
 * literals, not the current audience's; the audience check is a runtime one.
 *
 * @internal
 */
export const readConsoleOverride = EnvOverride.readResult({
	envVar: "VITEST_AGENT_CONSOLE",
	// A record source is re-read on every run of this effect, so a change to
	// `process.env` after module load is seen (core's default ConfigProvider
	// would snapshot it once per process).
	source: process.env,
	accepts: {
		human: HumanConsoleMode.literals,
		agent: AgentConsoleMode.literals,
		ci: CiConsoleMode.literals,
	},
});

/**
 * The plugin owns stdout when the resolved console mode produces visible
 * output that would conflict with Vitest's own reporters. Passthrough lets
 * Vitest emit progress normally; silent strips everything; the other modes
 * (stream, agent, ci-annotations) need exclusive stdout access.
 *
 * @internal
 */
function ownsStdout(mode: ConsoleMode): boolean {
	return mode !== "passthrough";
}

/**
 * Set to the Vitest object reference once we've pushed an aggregating
 * reporter for that Vitest instance. The flag is module-scoped (rather
 * than closure-scoped on the plugin) because Vitest can construct the
 * plugin more than once per `vitest run` invocation (e.g., once per
 * project). Keying the guard on the Vitest reference itself ensures we
 * push exactly one reporter per actual Vitest run, regardless of how
 * many times the plugin or `configureVitest` fires.
 *
 * The terminal/markdown formatters render all projects in one block
 * (Projects header, per-project rows, one Total at the bottom), so we
 * want exactly ONE reporter instance handling the whole run rather than
 * N reporters each rendering their own slice.
 *
 * @internal
 */
const aggregatedReporterByVitest = new WeakSet<object>();

/**
 * Guards the coverage.reportsDirectory isolation decision (issue #194) to
 * run at most once per Vitest run — `configureVitest` fires once per
 * project, but `coverage.reportsDirectory` is root-level config shared by
 * every project in that run.
 *
 * @internal
 */
const coverageDirDecidedByVitest = new WeakSet<object>();

/**
 * Per-Vitest-instance memory of which `ConfigValidation` diagnostic lines
 * have already been written to stderr (issue #400). `configureVitest` fires
 * once per project, but `ConfigValidation` runs against root-level Vitest
 * config that is identical across every project in the run — without this
 * guard, an N-project run prints N identical copies of every warning/info
 * line. Keyed on the vitest instance (like its `WeakSet` siblings above) so
 * a different Vitest run in the same process gets a fresh, empty `Set` and
 * reports again; the dedupe key is the fully rendered line (code + message
 * + remediation), matching what actually reaches stderr.
 *
 * @internal
 */
const reportedConfigDiagnosticsByVitest = new WeakMap<object, Set<string>>();

// Defined in `version.ts` so the bin shim can read it without the plugin graph.
export { CURRENT_PLUGIN_VERSION } from "./version.js";

/**
 * Minimal Vite `Logger` shape this plugin depends on. Only `warn` is
 * wrapped; every other method is forwarded untouched.
 * @internal
 */
interface ViteLoggerLike {
	warn: (msg: string, options?: unknown) => void;
	[key: string]: unknown;
}

/**
 * Minimal shape of Vite's resolved config this plugin's `configResolved`
 * hook depends on.
 * @internal
 */
interface ResolvedConfigLike {
	logger: ViteLoggerLike;
}

/**
 * Wraps `resolvedConfig.logger.warn` in place so the benign Vite
 * "Failed to load source map" / ENOENT `.js.map` noise (GitHub issue #110)
 * never reaches stdout, while every other warning still passes through
 * untouched.
 *
 * Every Vite per-environment logger (`environment.logger`) delegates its
 * `warn` calls to the single root `resolvedConfig.logger.warn` function
 * reference (see Vite's `PartialEnvironment` constructor), so mutating that
 * one function here intercepts the warning regardless of which environment
 * (`client`, `ssr`, ...) triggered it. Wrapping happens in `configResolved`
 * (rather than returning a `customLogger` from the plugin's `config` hook)
 * because Vite's own config-resolution pipeline can construct or replace
 * the logger between `config` and `configResolved` — mutating the already-
 * resolved logger instance in place is the wiring that survives.
 *
 * @internal
 */
function installViteSourceMapWarningFilter(resolvedConfig: ResolvedConfigLike): void {
	const originalWarn = resolvedConfig.logger.warn.bind(resolvedConfig.logger);
	resolvedConfig.logger.warn = (msg: string, options?: unknown) => {
		if (isBenignViteSourceMapWarning(msg)) {
			return;
		}
		originalWarn(msg, options);
	};
}

/**
 * Vitest plugin that injects `AgentReporter` into the reporter chain.
 *
 * @param options - Plugin configuration options
 * @param _layer - Internal: override the EnvironmentDetector layer (for testing)
 * @returns Vitest plugin object with `configureVitest` hook
 *
 * @public
 */
export function AgentPlugin(options: AgentPluginConstructorOptions = {}, _layer?: Layer.Layer<EnvironmentDetector>) {
	const layer = _layer ?? EnvironmentDetectorLive(process.env);

	// Plugin's own debug-log helper: debug records through the engine's
	// `LoggerLive` (`CliLog`'s NDJSON diagnostics-only mode, stderr only, the
	// same shape the engine writes for VITEST_REPORTER_LOG_LEVEL), tagged
	// `vitest-agent:plugin`. Gated on resolveLogLevel so a default run never
	// builds the diagnostics layer. Passing `process.env` lets `LoggerLive`
	// neutralize workflow commands under GitHub Actions, where the runner
	// parses this stderr.
	const logLevel = resolveLogLevel(process.env);
	const shouldLog = logLevel === "Debug" || logLevel === "Trace" || logLevel === "All";
	const diagnostics = shouldLog ? LoggerLive(logLevel, undefined, process.env) : undefined;
	const log = diagnostics
		? (...args: unknown[]) => {
				// One string, not variadic: CliLog's NDJSON `message` is the raw
				// array for a variadic call, a string otherwise.
				Effect.runSync(
					Effect.logDebug(args.map(String).join(" ")).pipe(
						CliLog.component("vitest-agent:plugin"),
						Effect.provide(diagnostics),
					),
				);
			}
		: (..._args: unknown[]) => {};

	const pluginObj: {
		name: "vitest-agent";
		// Inline structural type (not a named export) so api-extractor's public
		// surface doesn't need ResolvedConfigLike/ViteLoggerLike exported —
		// those two interfaces stay @internal implementation details of
		// installViteSourceMapWarningFilter.
		configResolved: (resolvedConfig: { logger: { warn: (msg: string, options?: unknown) => void } }) => void;
		configureVitest(ctx: VitestPluginContext): Promise<void>;
	} = {
		name: "vitest-agent",

		// Installs the benign-source-map-warning filter (GitHub issue #110)
		// as soon as Vite/Vitest hands us the fully resolved config. See
		// installViteSourceMapWarningFilter for why this rides configResolved
		// rather than a config-hook customLogger.
		configResolved(resolvedConfig) {
			installViteSourceMapWarningFilter(resolvedConfig as ResolvedConfigLike);
		},

		async configureVitest(ctx: VitestPluginContext) {
			try {
				const { vitest, project } = ctx;
				log("configureVitest called | project:", project?.name ?? "(root)");

				// `@vitest-agent/plugin` is Vitest-5-only by design (no
				// `experimental_` fallback, no silent degradation — commit
				// f5d5332 deliberately removed the old `typeof` guard here).
				// `defineCacheKeyGenerator` only exists on the Vitest 5
				// configureVitest context; its absence is the reliable signal
				// that the host project's `vitest` peer resolves to Vitest 4
				// (which exposes only the deprecated
				// `experimental_defineCacheKeyGenerator` alias). Fail fast with
				// one clean diagnostic instead of letting the raw
				// "ctx.defineCacheKeyGenerator is not a function" TypeError
				// surface. A peer mismatch is the user's own environment to
				// fix, so it rides ConfigurationError and its single
				// no-stack, no-issue-banner branch in the catch below.
				if (typeof ctx.defineCacheKeyGenerator !== "function") {
					throw new ConfigurationError(vitestPeerVersionMismatchMessage(readVitestVersion(vitest)));
				}

				// Auto-detect the environment, then map to the executor slot.
				// The Environment -> Executor mapping is engine's
				// ExecutorResolverLive, the same one the reporter uses.
				// `inGithubActions` is read independently of the console audience:
				// an agent marker beats CI in `env`, but the humans reviewing the
				// job still want the GitHub extras (issue #624).
				const { env, executor, inGithubActions } = await Effect.runPromise(
					Effect.gen(function* () {
						const detector = yield* EnvironmentDetector;
						const env: Environment = yield* detector.detect();
						const executor = yield* (yield* ExecutorResolver).resolve(env);
						const ci = yield* detector.ci;
						return { env, executor, inGithubActions: Option.contains(ci, "github-actions") };
					}).pipe(Effect.provide(Layer.merge(layer, ExecutorResolverLive))),
				);
				// Report files default on for machine-facing executors and off
				// for a human at a terminal; `report: false` disables them, and
				// `report: { scope }` renames the `.vitest/<scope>` directory.
				const reportOption = options.report;
				const reportScope =
					reportOption === false
						? undefined
						: executor === "human" && reportOption === undefined
							? undefined
							: (reportOption?.scope ?? "vitest-agent");
				if (reportScope !== undefined) assertFlatScope(reportScope);
				// Dedupe per Vitest instance (issues #400, #459): configureVitest
				// fires once per project against identical root-level config, so
				// without this guard an N-project run prints N copies of every line.
				let reportedDiagnostics = reportedConfigDiagnosticsByVitest.get(vitest);
				if (!reportedDiagnostics) {
					reportedDiagnostics = new Set<string>();
					reportedConfigDiagnosticsByVitest.set(vitest, reportedDiagnostics);
				}
				const reportOnce = (line: string) => {
					if (reportedDiagnostics.has(line)) return;
					reportedDiagnostics.add(line);
					process.stderr.write(line);
				};
				const consoleMode = resolveConsoleMode(options, executor, env, reportOnce);
				// `mcp` is auto-derived from the detected executor — the agent
				// slot is the only one that owns the MCP attribution path.
				const mcp = executor === "agent";
				log("env:", env, "| executor:", executor, "| consoleMode:", consoleMode, "| mcp (auto):", mcp);

				// Strip Vitest's own reporters whenever the plugin owns stdout.
				// Passthrough leaves the chain intact so Vitest's reporters run
				// normally; the plugin contributes only persistence-driven side
				// channels (DB writes, MCP tool surface).
				if (ownsStdout(consoleMode)) {
					log("stripping console reporters (consoleMode owns stdout)");
					const stripped = stripConsoleReporters(vitest.config.reporters as unknown[]);
					(vitest.config as { reporters: unknown[] }).reporters = stripped;

					// Suppress Vitest's native coverage text reporter — the plugin
					// owns coverage output too whenever it owns stdout.
					const coverageCfg = vitest.config.coverage as { reporter?: unknown[] } | undefined;
					if (coverageCfg) {
						log("suppressing native coverage text reporter");
						coverageCfg.reporter = [];
					}

					// Capture what workers write past Vitest's console capture
					// (a child process with inherited stdio): every pool worker's
					// stdio is piped into these two Logger streams, and workers are
					// constructed at run time, after this hook. Idempotent per
					// Logger. Not in passthrough, where Vitest's own reporters write
					// user console output through the same streams.
					const logger = (vitest as { logger?: Partial<StrayOutputLogger> }).logger;
					if (logger?.outputStream !== undefined && logger.errorStream !== undefined) {
						installStrayOutputCapture(logger as StrayOutputLogger, {
							stdout: process.stdout,
							stderr: process.stderr,
						});
					}
				}

				// Guarantee the built-in `github-actions` reporter is present
				// whenever the process runs inside GitHub Actions, whatever the
				// console audience (an agent in claude-code-action included),
				// with its markdown job summary disabled. Vitest 5
				// seeds `github-actions` into `configDefaults.reporters` whenever
				// `GITHUB_ACTIONS=true` and normalizes bare names to `[name, {}]`, so
				// the array usually already holds an entry whose job summary is still
				// on — normalize it rather than only appending a missing one.
				// Skip the injection entirely when the resolved console mode is
				// `"silent"` — that is the documented lever for opting out of all
				// GitHub Actions output, including the `::error::` annotations the
				// injected reporter would otherwise emit.
				const githubActions = inGithubActions && consoleMode !== "silent";
				if (githubActions) {
					log("normalizing the github-actions reporter entry");
					const withGithubActions = ensureGithubActionsReporter(vitest.config.reporters as unknown[]);
					(vitest.config as { reporters: unknown[] }).reporters = withGithubActions;
				}

				// GitHub Actions step summary auto-derives from "running in
				// GitHub Actions" and the resolved console mode — there is no
				// user-facing `githubSummary` option. Users who need to
				// suppress it can set the matching `console.<executor>` slot to
				// `"silent"`.
				log("githubActions (auto):", githubActions);

				// Run ConfigValidation — replaces the inline resolveCoverageInput +
				// validateCoverageConfig block (Phase 4). Errors throw and refuse to
				// start the run; warnings and info entries are printed to stderr.
				const validation = await Effect.runPromise(
					Effect.provide(
						Effect.flatMap(ConfigValidation, (cv) =>
							cv.validate({ vitestConfig: vitest.config, pluginOptions: options }),
						),
						ConfigValidationLive,
					),
				);

				// Issue #544: the same warnings and info entries, mapped onto the
				// run's suggested actions so an agent reading the rendered report
				// (or the MCP run_tests payload, which reads the slot published on
				// the Vitest instance) sees what a human reads on stderr below.
				const configSuggestedActions = suggestedActionsFromValidation(validation);
				publishConfigSuggestedActions(vitest as object, configSuggestedActions);

				for (const w of validation.warnings) {
					reportOnce(
						`[vitest-agent:plugin] warning ${w.code}: ${w.message}` +
							(w.remediation ? `\n  ${w.remediation}` : "") +
							"\n",
					);
				}
				for (const i of validation.info) {
					reportOnce(`[vitest-agent:plugin] info ${i.code}: ${i.message}\n`);
				}
				if (validation.errors.length > 0) {
					const body = validation.errors
						.map(
							(e) =>
								`${e.code}${e.path ? ` @ ${e.path}` : ""}: ${e.message}` +
								(e.remediation ? `\n  ${e.remediation}` : ""),
						)
						.join("\n");
					// Throw a plain Error; the outer catch in configureVitest already
					// applies formatFatalError before writing to stderr. Wrapping twice
					// would duplicate the issue-URL footer the formatter appends.
					throw new Error(body);
				}

				// Resolve coverage thresholds from Vitest's native config.
				const coverageConfig = vitest.config.coverage as
					| { thresholds?: Record<string, unknown>; enabled?: boolean; reportsDirectory?: string }
					| undefined;
				const coverageThresholds = coverageConfig?.thresholds
					? resolveThresholds(coverageConfig.thresholds as Record<string, unknown>)
					: undefined;

				// Resolve coverageTargets from plugin options. resolveThresholds
				// preserves the `100: true` shorthand and glob-pattern entries, and
				// leaves unset metrics absent on `global` instead of defaulting to 0.
				const rawTargets = options.coverageTargets as Record<string, unknown> | undefined;
				const coverageTargets = rawTargets ? resolveThresholds(rawTargets) : undefined;

				// Whether this run collects coverage, from Vitest's native
				// coverage.enabled: "full" when it does, "ui-only" when it does
				// not. It no longer decides persistence (#805): a run without
				// coverage is the default run and is still recorded.
				const coverageMode: "full" | "ui-only" = coverageConfig?.enabled === false ? "ui-only" : "full";

				// Issue #625: the explicit SQLite opt-out. `VITEST_AGENT_PERSIST`
				// is the operator override and wins over `options.persist`; an
				// unrecognized value is reported once, the same way an unaccepted
				// `VITEST_AGENT_CONSOLE` is. Never derived from `CI` — some CI
				// setups cache and query `data.db`.
				const persistence = resolvePersistence({ option: options.persist, env: process.env });
				if (persistence.ignoredEnvValue !== undefined) {
					reportOnce(
						`[vitest-agent:plugin] ignoring ${PERSIST_ENV_VAR}=${persistence.ignoredEnvValue}: expected 0|false|off or 1|true|on\n`,
					);
				}
				const persist = persistence.persist;
				log("coverageMode:", coverageMode, "| persist:", persist, `(${persistence.source})`);

				// Issue #194 (remaining scope): two concurrent plain-CLI `vitest run`
				// invocations in one checkout share `coverage.reportsDirectory`; the
				// v8 provider's `clean: true` default `rm -rf`s it at run start, so
				// one run can delete the other's `.tmp` files mid-run. The MCP
				// `run_tests` path already isolates via a per-call temp directory;
				// this mirrors that for the plain-CLI path, but only for the `agent`
				// executor — a human's `./coverage` output and CI's configured
				// directory are never relocated.
				//
				// Guarded by `coverageDirDecidedByVitest` because `configureVitest`
				// fires once per project, but `coverage.reportsDirectory` is
				// root-level config shared by every project in the run.
				//
				// Timing note (vitest@5.0.0, `.repos/vitest/packages/vitest/src/
				// node/core.ts`): `configureVitest` hooks run inside
				// `Vitest._attachProjectServers`, which completes well before
				// `Vitest.initCoverageProvider` is ever invoked (that call is lazy,
				// triggered from `start` / `collect` / `mergeReports`).
				// Mutating `vitest.config.coverage.reportsDirectory` here is
				// therefore always early enough for the coverage provider to pick
				// it up. Cleanup cannot happen inside the reporter's
				// `onTestRunEnd`, though: for a non-watch `vitest run`, Vitest's
				// `Vitest.report("onTestRunEnd", ...)` (triggered via
				// `_testRun.end`) fires and RETURNS before
				// `Vitest.reportCoverage()` writes the lcov/html artifacts to
				// `reportsDirectory` — deleting the directory from inside
				// `onTestRunEnd` would race that write and reintroduce the exact
				// ENOENT clobber this fix exists to prevent. `vitest.onClose(fn)`
				// is the right hook instead: `startVitest`'s non-watch path calls
				// `ctx.close()` in a `finally` block strictly after `ctx.start()` —
				// and therefore after `reportCoverage()` — resolves.
				if (coverageConfig && !coverageDirDecidedByVitest.has(vitest as object)) {
					coverageDirDecidedByVitest.add(vitest as object);
					const dirDecision = resolveCoverageDirIsolation({
						executor,
						coverageEnabled: coverageMode === "full",
						env: process.env,
						configured: coverageConfig.reportsDirectory,
					});
					if (dirDecision.kind === "isolate") {
						const isolatedDir = mkdtempSync(join(tmpdir(), "vitest-agent-cov-"));
						log("isolating coverage.reportsDirectory ->", isolatedDir);
						coverageConfig.reportsDirectory = isolatedDir;
						vitest.onClose(() => {
							try {
								rmSync(isolatedDir, { recursive: true, force: true });
							} catch {
								// best-effort cleanup — a failure here must never crash
								// the run or block the process from closing.
							}
						});
					} else if (dirDecision.kind === "explicit") {
						log("using explicit VITEST_AGENT_COVERAGE_DIR ->", dirDecision.dir);
						coverageConfig.reportsDirectory = dirDecision.dir;
					}
				}

				// `transport` is forward-declared in 2.x; only `{ kind: "local" }`
				// is a valid member. The plugin threads it onto the reporter
				// kit so custom reporters can branch on backend kind.
				const transport: Transport = options.transport ?? { kind: "local" };
				log("transport.kind:", transport.kind);

				// Capture Vitest's native `test.passWithNoTests` (Vitest's own
				// default is `false`) and forward it onto ResolvedReporterConfig
				// so consumer reporters / UIs can render the resolved policy
				// alongside other run context. The MCP `run_tests` tool does
				// not read this snapshot — when its per-call override is unset
				// the tool forwards nothing to `createVitest` and Vitest
				// re-resolves the policy from the project config on disk.
				const passWithNoTestsRaw = (vitest.config as { passWithNoTests?: unknown }).passWithNoTests;
				const passWithNoTests = typeof passWithNoTestsRaw === "boolean" ? passWithNoTestsRaw : undefined;
				log("passWithNoTests (resolved):", passWithNoTests);

				// Push exactly one aggregating reporter per Vitest run. The
				// terminal/markdown formatters render all projects in one block
				// (Projects header + per-project rows + one Total), so a single
				// reporter handling all projects produces the right output. Per-
				// project calls after the first one still apply project-scoped
				// config (reporter stripping, native-coverage suppression) but
				// don't push another reporter.
				if (aggregatedReporterByVitest.has(vitest as object)) {
					log(
						"aggregate reporter already pushed for this Vitest run; skipping push for project:",
						project?.name ?? "(root)",
					);
					return;
				}

				const reporter = new AgentReporter({
					...(coverageThresholds !== undefined ? { coverageThresholds } : {}),
					...(coverageTargets !== undefined ? { coverageTargets } : {}),
					coverageMode,
					persist,
					consoleMode,
					mcp,
					githubActions,
					...(reportScope !== undefined && { reportScope }),
					transport,
					...(passWithNoTests !== undefined ? { passWithNoTests } : {}),
					...(configSuggestedActions.length > 0 ? { suggestedActions: configSuggestedActions } : {}),
					...(options.reporter !== undefined && { reporter: options.reporter }),
					// onRunEvent is the user-facing tee on the plugin's run-event
					// stream (T6 contract). Forward it unconditionally so the
					// user callback runs alongside the built-in reporter for
					// every consoleMode. Errors thrown by the user callback are
					// caught and logged to stderr by `AgentReporter.emit`.
					...(options.onRunEvent !== undefined ? { onRunEvent: options.onRunEvent } : {}),
				});

				// Push reporter into the config (mutating the reporters array)
				(vitest.config.reporters as unknown[]).push(reporter);
				aggregatedReporterByVitest.add(vitest as object);

				log("reporters after push:", vitest.config.reporters.length);
			} catch (err) {
				// A ConfigurationError is the user's own config mistake, not a
				// bug in the plugin: report the message alone — no stack, no
				// "please report an issue" banner — and rethrow so Vitest still
				// fails the run. Its message already carries the `vitest-agent: `
				// marker, so it is written verbatim rather than prefixed twice.
				if (err instanceof ConfigurationError) {
					process.stderr.write(`${err.message}\n`);
					throw err;
				}
				process.stderr.write(`vitest-agent: ${formatFatalError(err)}\n`);
				throw err;
			}
		},
	};

	return pluginObj;
}

/**
 * Dual-output preset shape returned by `AgentPlugin.COVERAGE_LEVELS` and
 * `AgentPlugin.COVERAGE_LEVELS_PER_FILE`. The `thresholds` half is
 * passed to Vitest's native `coverage.thresholds`; the `coverageTargets`
 * half is passed to `AgentPlugin({ coverageTargets })`.
 *
 * `thresholds` carries the optional top-level `perFile` flag. Under
 * Vitest 5 a glob-pattern entry may carry its own `perFile`, and a file a
 * pattern matches does NOT inherit the top-level one — the top-level
 * setting applies only to files no pattern matches.
 * @public
 */
export interface CoverageLevelPreset {
	readonly thresholds: {
		readonly lines: number;
		readonly functions: number;
		readonly branches: number;
		readonly statements: number;
		readonly perFile?: boolean;
	};
	readonly coverageTargets: {
		readonly lines: number;
		readonly functions: number;
		readonly branches: number;
		readonly statements: number;
	};
}

const PRESET_METRICS = (level: CoverageLevel) => ({
	lines: level.lines,
	functions: level.functions,
	branches: level.branches,
	statements: level.statements,
});

const buildPreset = (
	thresholdsLevel: CoverageLevel,
	targetsLevel: CoverageLevel,
	perFile: boolean,
): CoverageLevelPreset =>
	Object.freeze({
		thresholds: Object.freeze({
			...PRESET_METRICS(thresholdsLevel),
			...(perFile ? { perFile: true as const } : {}),
		}),
		coverageTargets: Object.freeze(PRESET_METRICS(targetsLevel)),
	});

/**
 * Static namespace attached to the `AgentPlugin` factory function.
 * Exposes coverage-level preset maps, auto-update tolerance functions, the tag presets and `runScript`.
 * @public
 */
export namespace AgentPlugin {
	export const COVERAGE_LEVELS: Readonly<Record<CoverageLevelName, CoverageLevelPreset>> = Object.freeze({
		none: buildPreset(CoverageLevel.none, CoverageLevel.basic, false),
		basic: buildPreset(CoverageLevel.basic, CoverageLevel.standard, false),
		standard: buildPreset(CoverageLevel.standard, CoverageLevel.strict, false),
		strict: buildPreset(CoverageLevel.strict, CoverageLevel.full, false),
		full: buildPreset(CoverageLevel.full, CoverageLevel.full, false),
	});

	export const COVERAGE_LEVELS_PER_FILE: Readonly<Record<CoverageLevelName, CoverageLevelPreset>> = Object.freeze({
		none: buildPreset(CoverageLevel.none, CoverageLevel.basic, true),
		basic: buildPreset(CoverageLevel.basic, CoverageLevel.standard, true),
		standard: buildPreset(CoverageLevel.standard, CoverageLevel.strict, true),
		strict: buildPreset(CoverageLevel.strict, CoverageLevel.full, true),
		full: buildPreset(CoverageLevel.full, CoverageLevel.full, true),
	});

	/**
	 * Tolerance functions for Vitest's `coverage.thresholds.autoUpdate` field.
	 *
	 * Vitest's contract is
	 * `autoUpdate?: boolean | ((newThreshold: number, previousThreshold: number) => number)`.
	 * Pass one of these functions directly. `standard` floors the new value;
	 * `strict` ceils it; `lenient` floors and subtracts 2 (clamped to 0) to
	 * leave a slack buffer, and never returns a value below
	 * `previousThreshold` — so a temporary coverage dip cannot ratchet the
	 * configured floor downward. `standard` and `strict` ignore
	 * `previousThreshold`.
	 *
	 * ```ts
	 * defineConfig({
	 *   test: { coverage: { thresholds: {
	 *     autoUpdate: AgentPlugin.COVERAGE_AUTOUPDATE.standard,
	 *     lines: 80,
	 *   } } },
	 * });
	 * ```
	 */
	export const COVERAGE_AUTOUPDATE: Readonly<{
		standard: (next: number, previous: number) => number;
		strict: (next: number, previous: number) => number;
		lenient: (next: number, previous: number) => number;
	}> = Object.freeze({
		standard: (next: number, _previous: number) => Math.floor(next),
		strict: (next: number, _previous: number) => Math.ceil(next),
		lenient: (next: number, previous: number) => {
			const slack = Math.max(0, Math.floor(next - 2));
			return typeof previous === "number" ? Math.max(previous, slack) : slack;
		},
	});

	/**
	 * Tag definitions for the three usual kinds of test: `unit`, `int` (one
	 * minute per test) and `e2e` (two minutes, and two retries in CI). Spread
	 * them into `test.tags` beside the project's own tags.
	 *
	 * Vitest applies a tag's options to every test that carries the tag, and
	 * nothing here applies a tag for you. A test carries one because its file
	 * says so: a `tags` option on the test or suite, or a `@module-tag` JSDoc
	 * line at the top of the file for every test in it.
	 *
	 * ```ts
	 * defineConfig({
	 *   plugins: [AgentPlugin()],
	 *   test: { tags: [...AgentPlugin.TAGS, { name: "slow", timeout: 300_000 }] },
	 * });
	 * ```
	 */
	export const TAGS: ReadonlyArray<Readonly<TestTagDefinition>> = tagPresets(runsInCi());

	/**
	 * Run a build step once, suppressing all output unless it fails. Designed
	 * for Vitest `globalSetup` files to run build steps or other preparatory
	 * scripts without polluting agent stdout.
	 *
	 * A string `command` runs through the platform shell (`/bin/sh -c`, or
	 * `cmd.exe /d /s /c` on Windows), as `execSync` ran it; an argv array runs
	 * the executable directly, with no shell. Output is captured to temporary
	 * files, so a chatty build never trips a buffer limit; the trailing 1 MiB
	 * of each stream is kept for the failure.
	 *
	 * Concurrent invocations of the same command from the same directory (two
	 * `vitest` runs started in one checkout at once) serialize through
	 * `@effected/commands`' `RunOnce` file lock, keyed by the working directory
	 * the command runs in plus the command (issue #191): the first
	 * caller runs the command, and a concurrent caller that waited on it skips
	 * its own run once that owner succeeds. A previous, sequential run is never
	 * trusted, so an edit followed by a re-run always rebuilds, unless
	 * `VITEST_AGENT_RUNSCRIPT_BUILT_RECENTLY_MS` opts into trusting a marker
	 * that young.
	 *
	 * Serialization is best-effort by design: a waiter still blocked after the
	 * wait timeout (10 minutes), or a caller that cannot create the lock at
	 * all, runs the command unserialized rather than hanging or failing.
	 * `VITEST_AGENT_RUNSCRIPT_LOCK_STALE_MS`, `_LOCK_WAIT_TIMEOUT_MS` and
	 * `_LOCK_POLL_MS` tune the protocol's timings.
	 *
	 * On failure the captured stderr and stdout are written to their respective
	 * streams before the `CommandFailedError` is thrown, so the error is still
	 * visible to humans and surfaced in CI logs.
	 *
	 * ```ts
	 * // vitest.setup.ts
	 * import { AgentPlugin } from "@vitest-agent/plugin";
	 * export function setup() {
	 *   AgentPlugin.runScript("pnpm exec turbo run build:dev --output-logs=errors-only");
	 * }
	 * ```
	 */
	export function runScript(command: string | readonly [string, ...string[]]): void {
		const run = typeof command === "string" ? shellCommand(command, process.platform, process.env) : { argv: command };
		const outcome = RunOnce.commandSync(runScriptOptions(command, process.cwd(), process.env), nodeRunOnceHost, run);
		if (Result.isSuccess(outcome)) return;
		const failure = outcome.failure;
		if (failure.stderr !== undefined && failure.stderr.length > 0) process.stderr.write(failure.stderr);
		if (failure.stdout !== undefined && failure.stdout.length > 0) process.stdout.write(failure.stdout);
		throw failure;
	}
}
