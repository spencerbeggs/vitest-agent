import { createHash } from "node:crypto";
import type { SettingsInput } from "@vitest-agent/engine";

/**
 * Extract a serializable settings snapshot from the resolved Vitest config.
 * @param config - The resolved Vitest config record
 * @param vitestVersion - The running Vitest version string
 * @returns A `SettingsInput` ready for persistence
 * @public
 */
export function captureSettings(config: Record<string, unknown>, vitestVersion: string): SettingsInput {
	const pool = config.pool as string | undefined;
	const environment = config.environment as string | undefined;
	const testTimeout = config.testTimeout as number | undefined;
	const hookTimeout = config.hookTimeout as number | undefined;
	const slowTestThreshold = config.slowTestThreshold as number | undefined;
	const maxConcurrency = config.maxConcurrency as number | undefined;
	const maxWorkers = config.maxWorkers as number | undefined;
	const isolate = config.isolate as boolean | undefined;
	const bail = config.bail as number | undefined;
	const globals = config.globals as boolean | undefined;
	const fileParallelism = config.fileParallelism as boolean | undefined;
	const sequenceSeed = (config.sequence as Record<string, unknown>)?.seed as number | undefined;
	// Recorded only for a run that collects coverage (#805): the reader
	// derives "coverage was on for this run" from this column, and Vitest
	// resolves a default provider even when coverage is off.
	const coverage = config.coverage as Record<string, unknown> | undefined;
	const coverageProvider = coverage?.enabled === true ? (coverage.provider as string | undefined) : undefined;

	return {
		vitestVersion: vitestVersion,
		...(pool !== undefined && { pool }),
		...(environment !== undefined && { environment }),
		...(testTimeout !== undefined && { testTimeout: testTimeout }),
		...(hookTimeout !== undefined && { hookTimeout: hookTimeout }),
		...(slowTestThreshold !== undefined && { slowTestThreshold: slowTestThreshold }),
		...(maxConcurrency !== undefined && { maxConcurrency: maxConcurrency }),
		...(maxWorkers !== undefined && { maxWorkers: maxWorkers }),
		...(isolate !== undefined && { isolate }),
		...(bail !== undefined && { bail }),
		...(globals !== undefined && { globals }),
		...(fileParallelism !== undefined && { fileParallelism: fileParallelism }),
		...(sequenceSeed !== undefined && { sequenceSeed: sequenceSeed }),
		...(coverageProvider !== undefined && { coverageProvider: coverageProvider }),
	};
}

/**
 * Compute a stable SHA-256 hash of a settings record for change detection.
 * @param settings - The settings record to hash (keys are sorted for stability)
 * @returns A hex-encoded SHA-256 digest
 * @public
 */
export function hashSettings(settings: Record<string, unknown>): string {
	const json = JSON.stringify(settings, Object.keys(settings).sort());
	return createHash("sha256").update(json).digest("hex");
}
