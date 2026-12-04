// Post-2.0 incremental migration (issue 802: model a run's scope).
//
// Until now a run recorded one bit, `test_runs.scoped`: whether the reporter
// had inferred that the run was partial. A tag-filtered run and a one-file run
// were the same thing, and nothing said which slice either had covered.
//
// A scope (sdk `RunScope`) is the project set plus the tag expression, with a
// flag for the filters a later run cannot repeat by name. It is run-level, so
// every project row of one invocation carries the same five values:
//
//   scope_key         the identity: `all`, or `projects=…;tags=…`
//   scope_projects    the sorted project filter as a JSON array; NULL = every project
//   scope_tags        the tag expression; NULL = no tag filter
//   scope_repeatable  0 when a non-repeatable filter narrowed the run
//   scope_filters     those filters as a JSON array
//
// The table has live readers and writers, so this is the ALTER path. Backfill:
// a row the old reporter judged full (`scoped = 0`) covered the whole suite,
// so it gets the `all` scope. A row it judged partial keeps a NULL key: the
// filter that made it partial was never stored, and it is marked not
// repeatable so no per-scope read mistakes it for a sample of a known scope.
// `scoped` stays, still written, for readers older than this migration.

import { Effect } from "effect";
import { SqlClient } from "effect/sql/SqlClient";

/** @internal */
const migration = Effect.gen(function* () {
	const sql = yield* SqlClient;
	yield* sql`ALTER TABLE test_runs ADD COLUMN scope_key TEXT`;
	yield* sql`ALTER TABLE test_runs ADD COLUMN scope_projects TEXT`;
	yield* sql`ALTER TABLE test_runs ADD COLUMN scope_tags TEXT`;
	yield* sql`ALTER TABLE test_runs ADD COLUMN scope_repeatable INTEGER`;
	yield* sql`ALTER TABLE test_runs ADD COLUMN scope_filters TEXT`;
	yield* sql`UPDATE test_runs SET scope_key = 'all', scope_repeatable = 1, scope_filters = '[]' WHERE scoped = 0`;
	yield* sql`UPDATE test_runs SET scope_repeatable = 0 WHERE scoped = 1`;
	yield* sql`CREATE INDEX idx_test_runs_scope ON test_runs(project, scope_key, timestamp)`;
});

/** @public */
export default migration;
