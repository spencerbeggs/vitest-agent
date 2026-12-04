/**
 * Publish the run's diagnostics on the Vitest instance (issue #544).
 *
 * `onTestRunEnd` assembles a `RunDiagnostics` (performance hints, post-run
 * timing, persistence status) and hands it to every reporter on
 * `ReporterRenderInput.runDiagnostics`. The MCP `run_tests` tool runs Vitest
 * in-process and shapes its own payload, so the plugin also stores the same
 * diagnostics on the Vitest instance under {@link RUN_DIAGNOSTICS_SYMBOL},
 * mirroring `publishConfigSuggestedActions`.
 *
 * @internal
 */

import type { CoverageVerdict, RunDiagnostics, RunScope } from "@vitest-agent/sdk";

/**
 * The `Symbol.for` key under which `onTestRunEnd` publishes the run's
 * diagnostics on the Vitest instance. `Symbol.for` resolves to the identical
 * symbol across module copies in one process, so the MCP `run_tests` tool
 * reads the same slot without importing the plugin.
 *
 * @internal
 */
export const RUN_DIAGNOSTICS_SYMBOL: unique symbol = Symbol.for("vitest-agent:run-diagnostics");

/**
 * Publish the run's diagnostics on the Vitest instance for readers in the
 * same process (the MCP `run_tests` tool). Any defined diagnostics are
 * published, so a clean run still carries its post-run timing and overwrites
 * the previous run's value; only `undefined` clears the slot, so a watch-mode
 * rerun never reports a stale diagnostic.
 *
 * @internal
 */
export const publishRunDiagnostics = (vitest: object, d: RunDiagnostics | undefined): void => {
	(vitest as Record<symbol, unknown>)[RUN_DIAGNOSTICS_SYMBOL] = d;
};

/**
 * The `Symbol.for` key under which `onTestRunEnd` publishes the run's
 * coverage verdict (issue #806) on the Vitest instance, for the MCP
 * `run_tests` tool to read without importing the plugin.
 *
 * @internal
 */
export const COVERAGE_VERDICT_SYMBOL: unique symbol = Symbol.for("vitest-agent:coverage-verdict");

/**
 * Publish the run's coverage verdict on the Vitest instance. Every run
 * overwrites the slot, a run with no coverage included, so a watch-mode
 * rerun never reports a stale verdict.
 *
 * @internal
 */
export const publishCoverageVerdict = (vitest: object, verdict: CoverageVerdict): void => {
	(vitest as Record<symbol, unknown>)[COVERAGE_VERDICT_SYMBOL] = verdict;
};

/**
 * The well-known symbol the plugin publishes a run's scope under on the
 * Vitest instance (issue #802). The MCP server reads it back without
 * importing the plugin, so the scope `run_tests` returns is the one the run
 * was recorded with.
 *
 * @internal
 */
export const RUN_SCOPE_SYMBOL: unique symbol = Symbol.for("vitest-agent:run-scope");

/**
 * Publish the run's scope on the Vitest instance. Every run overwrites the
 * slot, so a watch-mode rerun never reports the previous run's scope. A
 * missing instance (a test that calls `onTestRunEnd` directly) is a no-op.
 *
 * @internal
 */
export const publishRunScope = (vitest: unknown, scope: RunScope): void => {
	if (typeof vitest !== "object" || vitest === null) return;
	(vitest as Record<symbol, unknown>)[RUN_SCOPE_SYMBOL] = scope;
};
