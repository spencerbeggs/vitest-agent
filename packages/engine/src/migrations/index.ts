import migration0001 from "./0001_initial.js";
import migration0002 from "./0002_test_artifacts.js";
import migration0003 from "./0003_run_retention.js";
import migration0004 from "./0004_stray_output.js";
import migration0005 from "./0005_scrub_ci_env_vars.js";
import migration0006 from "./0006_test_attempts.js";
import migration0007 from "./0007_trace_steps.js";
import migration0008 from "./0008_module_cache.js";
import migration0009 from "./0009_run_scope.js";
import migration0010 from "./0010_coverage_scope.js";
import migration0011 from "./0011_imported_runs.js";

/**
 * Every migration that must run against a per-project `data.db`, keyed by
 * migration id in application order.
 *
 * This is the single source of truth for the project database's migration
 * set: `makeSqliteStack` (and through it `PlatformLive`, `ensureMigrated`,
 * the testing layers, `ReporterLive` and `SidecarLive`) defaults to it and
 * runs it through `@effected/store` (keys parsed as effect/sql's
 * `fromRecord` parses them, so 2.x ledgers adopt), so adding a migration file and
 * registering it here is enough to reach every process that opens a project
 * database.
 *
 * The session-map and discovery-registry databases are separate schemas with
 * their own migrations and are deliberately not listed here.
 *
 * @public
 */
export const PROJECT_MIGRATIONS = {
	"0001_initial": migration0001,
	"0002_test_artifacts": migration0002,
	"0003_run_retention": migration0003,
	"0004_stray_output": migration0004,
	"0005_scrub_ci_env_vars": migration0005,
	"0006_test_attempts": migration0006,
	"0007_trace_steps": migration0007,
	"0008_module_cache": migration0008,
	"0009_run_scope": migration0009,
	"0010_coverage_scope": migration0010,
	"0011_imported_runs": migration0011,
} as const;
