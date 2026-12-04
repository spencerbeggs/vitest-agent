import { Schema } from "effect";

/**
 * Where a run executed, and the coordinates of the CI run it was part of.
 *
 * @remarks
 * Written into `run.json` so the file describes itself once it leaves the
 * machine that produced it (issue #810): a run record uploaded as a CI
 * artifact carries the commit, the branch and the CI run it came from, and
 * `vitest-agent db import` reads them from here. Every coordinate is a
 * string as the CI provider wrote it, and is omitted when the provider does
 * not expose it.
 *
 * @public
 */
export const RunOrigin = Schema.Struct({
	kind: Schema.Literals(["local", "ci"]).annotate({
		description: "`ci` when the run executed in a CI system, `local` otherwise.",
	}),
	provider: Schema.optionalKey(Schema.String).annotate({
		description: "The CI system, for example `github-actions`. Omitted on a local run.",
	}),
	runId: Schema.optionalKey(Schema.String).annotate({ description: "The CI run, build or pipeline id." }),
	attempt: Schema.optionalKey(Schema.String).annotate({
		description: "The attempt of that CI run, where the provider has one.",
	}),
	job: Schema.optionalKey(Schema.String).annotate({ description: "The job within the CI run." }),
	commit: Schema.optionalKey(Schema.String).annotate({ description: "The commit the run tested." }),
	ref: Schema.optionalKey(Schema.String).annotate({ description: "The short branch or tag name the run tested." }),
}).annotate({
	identifier: "RunOrigin",
	description: "Where the run executed: locally or in CI, with the CI run's coordinates.",
});
/** @public */
export type RunOrigin = typeof RunOrigin.Type;
