// Post-2.0 incremental migration (issue 810: share CI test history through
// a run-record artifact).
//
// A run record (`run.json`) written on another machine, CI above all, is
// loaded with `vitest-agent db import`. It lands in two tables of its own
// rather than in `test_runs`:
//
//   imported_runs           one row per project report of a record
//   imported_test_failures  the tests that failed in it
//
// A run record lists failing modules only, so an imported run has no row for
// a test that passed. Every reader of `test_runs` and `test_history` assumes
// a complete run (the latest run of a project, the ten-run window of a test,
// the classification of a failure, retention), and a failure-only run mixed
// in would change each of those answers. Kept apart, local reads are
// untouched and a reader asks for imported history by name.
//
// `origin` is where the run executed (`ci`, or `local` for a record copied
// from another machine). `import_key` identifies one project report of one
// run, so importing a record twice writes it once.

import { Effect } from "effect";
import { SqlClient } from "effect/sql/SqlClient";

/** @internal */
const migration = Effect.gen(function* () {
	const sql = yield* SqlClient;

	yield* sql`
		CREATE TABLE imported_runs (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			import_key TEXT NOT NULL UNIQUE,
			origin TEXT NOT NULL CHECK (origin IN ('local', 'ci')),
			provider TEXT,
			run_id TEXT,
			attempt TEXT,
			job TEXT,
			commit_sha TEXT,
			ref TEXT,
			project TEXT NOT NULL,
			timestamp TEXT NOT NULL,
			reason TEXT NOT NULL CHECK (reason IN ('passed', 'failed', 'interrupted')),
			total INTEGER NOT NULL,
			passed INTEGER NOT NULL,
			failed INTEGER NOT NULL,
			skipped INTEGER NOT NULL,
			duration REAL NOT NULL,
			scope_key TEXT,
			scope_repeatable INTEGER CHECK (scope_repeatable IN (0, 1)),
			imported_at TEXT NOT NULL
		)
	`;
	yield* sql`CREATE INDEX idx_imported_runs_project ON imported_runs(project, origin, timestamp)`;

	yield* sql`
		CREATE TABLE imported_test_failures (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			imported_run_id INTEGER NOT NULL REFERENCES imported_runs(id) ON DELETE CASCADE,
			module_path TEXT NOT NULL,
			full_name TEXT NOT NULL,
			duration REAL,
			error_message TEXT
		)
	`;
	yield* sql`CREATE INDEX idx_imported_test_failures_run ON imported_test_failures(imported_run_id)`;
	yield* sql`CREATE INDEX idx_imported_test_failures_lookup ON imported_test_failures(full_name, module_path)`;
});

export default migration;
