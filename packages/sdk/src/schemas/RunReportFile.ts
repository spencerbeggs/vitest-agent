/**
 * The `.vitest/vitest-agent/run.json` file contract.
 *
 * This is a versioned public contract, not the raw `AgentReport`
 * encoding — a Claude Code hook or a CI step reads this file, so the
 * envelope carries its own `schemaVersion`. `reports` holds one
 * `AgentReport` per Vitest project in the run.
 */

import { Schema } from "effect";
import { AgentReport } from "./AgentReport.js";
import { RunDiagnostics } from "./RunDiagnostics.js";
import { RunOrigin } from "./RunOrigin.js";

/**
 * Canonical `$schema` URL for `RunReportFile` — the `schemas/5.0/run.json`
 * document GitHub serves raw from this repository.
 *
 * Written as the first key of `run.json` so an editor or a JSON Schema
 * validator can resolve the contract without knowing about vitest-agent.
 * The same value is derived in `lib/configs/run-report-schema.ts` from
 * `HostedSchema.github` (this module cannot import `@effected/*`); the drift
 * test pins the two together.
 *
 * @public
 */
export const RUN_REPORT_FILE_SCHEMA_URL =
	"https://raw.githubusercontent.com/spencerbeggs/vitest-agent/main/schemas/5.0/run.json";

/**
 * ISO-8601 instant, the shape `Date.prototype.toISOString` produces.
 * `Date.parse` alone is too permissive — it accepts `"Sep 7 2026"` and
 * other locale spellings a JSON Schema validator would reject — so the
 * pattern is checked first and the parse only rules out impossible
 * component values such as month 13. The `u` flag marks the pattern exact:
 * without it effect treats a RegExp as approximate and omits it from the
 * emitted JSON Schema.
 */
const ISO_8601_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/u;

const ISO_8601_MESSAGE = "generatedAt must be an ISO-8601 instant, e.g. 2026-09-07T23:45:57.308Z.";

const IsoInstant = Schema.String.check(
	// No `format: "date-time"` annotation: the pipeline's ajv gate ships
	// without ajv-formats and rejects the document with `unknown format
	// "date-time"`, so the pattern is the contract a reader validates on.
	Schema.isPattern(ISO_8601_INSTANT, {
		description: "An ISO-8601 instant, the shape Date.prototype.toISOString produces.",
		message: ISO_8601_MESSAGE,
	}),
	// Rules out impossible component values (month 13, hour 99) the pattern
	// alone admits. It has no JSON Schema representation, so the emitted
	// document carries only the pattern above.
	Schema.makeFilter((value) => (Number.isNaN(Date.parse(value)) ? ISO_8601_MESSAGE : undefined)),
).annotate({ identifier: "IsoInstant" });

/**
 * Envelope for the `run.json` report file.
 *
 * @public
 */
export const RunReportFile = Schema.Struct({
	$schema: Schema.optionalKey(Schema.String),
	schemaVersion: Schema.Literal(1),
	generatedAt: IsoInstant,
	reports: Schema.Array(AgentReport),
	runDiagnostics: Schema.optionalKey(RunDiagnostics),
	/**
	 * Where the run executed (issue #810). Omitted by a writer older than
	 * the field.
	 */
	origin: Schema.optionalKey(RunOrigin),
}).annotate({
	identifier: "RunReportFile",
	// Reader guidance lives in `description`, a standard keyword. The
	// published document deliberately carries no extension keywords: ajv's
	// strict mode refuses to compile a schema with an undeclared keyword,
	// so an extension would force every validating consumer to register it
	// before they could check a `run.json` at all.
	description:
		"The vitest-agent run report file (.vitest/vitest-agent/run.json): one AgentReport per Vitest project from the most recent run. Read reports[].summary for pass/fail counts and reports[].failed for the failing modules and their tests. schemaVersion is the envelope contract version; generatedAt is when the run finished.",
});
/** @public */
export type RunReportFile = typeof RunReportFile.Type;
