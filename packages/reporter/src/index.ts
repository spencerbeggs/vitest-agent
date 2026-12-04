/**
 * `@vitest-agent/reporter`
 *
 * The default reporter for the vitest-agent plugin — and the canonical
 * worked example for authors building their own.
 *
 * `DefaultVitestAgentReporter` is the preassembled `VitestAgentReporterFactory`
 * the plugin wires as its built-in when the user's `reporter` option is
 * unset. It branches on every `consoleMode`, dispatches through the
 * shape × outcome matrix, and owns the live Ink mount lifecycle end to
 * end. A custom-reporter author depends on this package, reads
 * `DefaultVitestAgentReporter` next to their own code, and gets the
 * reporter contract types plus the `buildDispatchInputs` dispatch
 * helper from one import — no direct
 * dependency on `@vitest-agent/sdk` or `@vitest-agent/ui` required.
 *
 * @packageDocumentation
 */

// Reporter contract type re-exports from the SDK so a custom-reporter
// author can pull everything they need from one package without adding
// @vitest-agent/sdk as a direct dependency.
export type {
	// SDK types that appear in the public ReporterKit / ReporterRenderInput surface
	AgentReport,
	// Dispatcher types referenced by buildDispatchInputs and the cells
	CellOptions,
	ConsoleMode,
	DetailLevel,
	DispatchInputs,
	Environment,
	Executor,
	FileCoverageReport,
	// Core reporter contract types
	FileLinkTarget,
	PerformanceHint,
	PerformanceHintKind,
	PersistenceStatus,
	PostRunTiming,
	ProjectSummary,
	RenderState,
	RenderedOutput,
	ReporterKit,
	ReporterRenderInput,
	ResolvedReporterConfig,
	ResolvedThresholds,
	RunDiagnostics,
	RunEvent,
	RunOrigin,
	RunOutcome,
	RunShape,
	SuggestedActionRecord,
	TestClassification,
	Transport,
	TrendSummary,
	VitestAgentReporter,
	VitestAgentReporterFactory,
} from "@vitest-agent/sdk";
// --- The default reporter + its dispatch helpers ---
export {
	DefaultVitestAgentReporter,
	type HumanReportRenderOptions,
	type ReportRenderOptions,
	buildDispatchInputs,
	renderAgentStringForReport,
	renderHumanStringForReport,
} from "./defaultReporter.js";

// --- Package version constant ---
/**
 * The version of this package, inlined at build time from
 * package.json#version via rslib-builder's __PACKAGE_VERSION__ substitution.
 * Exported for version introspection by downstream tooling.
 *
 * @public
 */
export const CURRENT_REPORTER_VERSION: string = process.env.__PACKAGE_VERSION__ ?? "0.0.0";
