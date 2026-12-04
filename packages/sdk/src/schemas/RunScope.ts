import { Schema } from "effect";

/**
 * A filter that narrows a run to something a later run cannot be asked to
 * repeat by name: the files it took, a test-name pattern, what git or the
 * last run said had changed, a shard, or a watch-mode rerun.
 *
 * @public
 */
export const RunScopeFilter = Schema.Literals([
	"files",
	"testName",
	"changed",
	"related",
	"shard",
	"lastFailed",
	"sinceLastRun",
	"watch",
]).annotate({ identifier: "RunScopeFilter" });
/** @public */
export type RunScopeFilter = typeof RunScopeFilter.Type;

/**
 * What a run was asked to cover.
 *
 * @remarks
 * A scope is the project set plus the tag expression: the two filters that
 * name a slice of the suite a later run can ask for again. `key` is that pair
 * as one string, so two runs with the same projects and tag expression carry
 * the same `key`. Every other filter is recorded in `filters` and makes the
 * run not `repeatable`: such a run still has the `key` of the slice it was
 * taken from, and is not a sample of that slice.
 *
 * @public
 */
export const RunScope = Schema.Struct({
	key: Schema.String.annotate({
		description:
			"The scope's identity: `all` for the whole suite, else `projects=<a>,<b>` and `tags=<expression>` joined by `;`. " +
			"Two runs with the same projects and tag expression have the same key.",
	}),
	projects: Schema.NullOr(Schema.Array(Schema.String)).annotate({
		description: "The project filter, sorted; `null` when the run was not narrowed by project.",
	}),
	tags: Schema.NullOr(Schema.String).annotate({
		description: "The tag expression; `null` when the run had no tag filter.",
	}),
	repeatable: Schema.Boolean.annotate({
		description:
			"`false` when a filter in `filters` narrowed the run further, so the run is not a full sample of the scope `key` names.",
	}),
	filters: Schema.Array(RunScopeFilter).annotate({
		description: "The non-repeatable filters that applied; empty on a repeatable run.",
	}),
}).annotate({ identifier: "RunScope" });
/** @public */
export type RunScope = typeof RunScope.Type;
