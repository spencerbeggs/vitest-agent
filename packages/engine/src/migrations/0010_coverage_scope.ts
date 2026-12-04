// Post-2.0 incremental migration (issue 807: record coverage per scope).
//
// Coverage numbers only compare between runs of one scope (sdk `RunScope`,
// migration 0009). A tag slice covers less than the whole workspace, so its
// totals, its trend and its ratcheted baseline are a series of their own.
// Until now the three coverage tables held one series, and a run that was not
// the whole workspace wrote no trend or baseline at all.
//
// Each table gains `scope_key`, the scope's identity (`all`, or
// `projects=…;tags=…`):
//
//   coverage_trends     rebuilt; one series per (project, scope_key)
//   file_coverage       ALTER; the scope of the run the rows belong to
//   coverage_baselines  rebuilt
//
// The two rebuilt tables each have a UNIQUE constraint that gains the column,
// and SQLite cannot alter a table constraint in place. `coverage_trends` was
// `UNIQUE(project, timestamp)` and is written with INSERT OR REPLACE, so
// without the column two scopes recorded at one timestamp would overwrite
// each other.
//
// Backfill: every existing row is the whole-workspace scope. A trend or
// baseline row was only ever written by a whole run. A `file_coverage` row
// takes its run's key where the run has one, and `all` otherwise.
//
// In `coverage_baselines` only `kind = 'baseline'` rows vary by scope. The
// `threshold` and `target` rows restate the project's config, which is the
// same for every scope, and stay under `all`.

import { Effect } from "effect";
import { SqlClient } from "effect/sql/SqlClient";

/** @internal */
const migration = Effect.gen(function* () {
	const sql = yield* SqlClient;

	yield* sql`
		CREATE TABLE coverage_trends_scoped (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			run_id INTEGER NOT NULL REFERENCES test_runs(id) ON DELETE CASCADE,
			project TEXT NOT NULL,
			timestamp TEXT NOT NULL,
			lines REAL NOT NULL,
			functions REAL NOT NULL,
			branches REAL NOT NULL,
			statements REAL NOT NULL,
			direction TEXT NOT NULL CHECK (direction IN (
				'improving', 'regressing', 'stable'
			)),
			targets_hash TEXT,
			scope_key TEXT NOT NULL DEFAULT 'all',
			UNIQUE(project, scope_key, timestamp)
		)
	`;
	yield* sql`
		INSERT INTO coverage_trends_scoped (id, run_id, project, timestamp, lines, functions, branches, statements, direction, targets_hash, scope_key)
		SELECT id, run_id, project, timestamp, lines, functions, branches, statements, direction, targets_hash, 'all' FROM coverage_trends`;
	yield* sql`DROP TABLE coverage_trends`;
	yield* sql`ALTER TABLE coverage_trends_scoped RENAME TO coverage_trends`;
	// Dropping the table dropped its indexes. The UNIQUE constraint's own
	// index now serves the (project, scope_key, timestamp) lookups.
	yield* sql`CREATE INDEX idx_coverage_trends_lookup ON coverage_trends(project)`;
	yield* sql`CREATE INDEX idx_coverage_trends_run ON coverage_trends(run_id)`;

	yield* sql`ALTER TABLE file_coverage ADD COLUMN scope_key TEXT NOT NULL DEFAULT 'all'`;
	yield* sql`
		UPDATE file_coverage
		SET scope_key = (SELECT tr.scope_key FROM test_runs tr WHERE tr.id = file_coverage.run_id)
		WHERE EXISTS (
			SELECT 1 FROM test_runs tr WHERE tr.id = file_coverage.run_id AND tr.scope_key IS NOT NULL
		)`;

	yield* sql`
		CREATE TABLE coverage_baselines_scoped (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			project TEXT NOT NULL,
			kind TEXT NOT NULL DEFAULT 'baseline' CHECK (kind IN (
				'baseline', 'threshold', 'target'
			)),
			metric TEXT NOT NULL CHECK (metric IN (
				'lines', 'functions', 'branches', 'statements'
			)),
			value REAL NOT NULL,
			pattern TEXT NOT NULL DEFAULT '',
			updated_at TEXT NOT NULL,
			scope_key TEXT NOT NULL DEFAULT 'all',
			UNIQUE(project, kind, metric, pattern, scope_key)
		)
	`;
	yield* sql`
		INSERT INTO coverage_baselines_scoped (id, project, kind, metric, value, pattern, updated_at, scope_key)
		SELECT id, project, kind, metric, value, pattern, updated_at, 'all' FROM coverage_baselines`;
	yield* sql`DROP TABLE coverage_baselines`;
	yield* sql`ALTER TABLE coverage_baselines_scoped RENAME TO coverage_baselines`;
});

/** @public */
export default migration;
