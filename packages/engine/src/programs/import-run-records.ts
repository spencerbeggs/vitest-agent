// Load run records written on another machine into the project database
// (issue 810). The `vitest-agent db import` command is a thin shell over
// this program.

import type { DataStoreError } from "@vitest-agent/sdk";
import { RunReportFile } from "@vitest-agent/sdk";
import { Effect, FileSystem, Path, Schema } from "effect";
import { importedRunsOf } from "../lib/import-run-report.js";
import type { ImportedRunInput } from "../services/DataStore.js";
import { DataStore } from "../services/DataStore.js";

/** The file name a run record is written under. */
const RUN_RECORD_FILE = "run.json";

/**
 * Input for {@link importRunRecordsEffect}.
 *
 * @public
 */
export interface ImportRunRecordsInput {
	/**
	 * Run record files, or directories searched at any depth for `run.json`
	 * (the layout `gh run download` leaves).
	 */
	readonly paths: ReadonlyArray<string>;
	/** Where the runs executed, for a record that does not say. */
	readonly origin?: "local" | "ci" | undefined;
}

/**
 * The outcome of {@link importRunRecordsEffect}.
 *
 * @public
 */
export interface ImportRunRecordsResult {
	/** Run record files read and accepted. */
	readonly files: number;
	/** Runs written: one per project report of a record. */
	readonly imported: number;
	/** Runs skipped because they were already imported. */
	readonly skipped: number;
	/** Older imported runs dropped past the per-project cap. */
	readonly pruned: number;
	/** Paths that could not be imported, each with the reason. */
	readonly errors: ReadonlyArray<{ readonly path: string; readonly message: string }>;
}

const decodeRunRecord = Schema.decodeUnknownEffect(Schema.fromJsonString(RunReportFile));

/**
 * Import the run records at `input.paths` into `imported_runs`.
 *
 * @remarks
 * A path that cannot be read, is not a run record, or names no origin when
 * `input.origin` is not given is reported in `errors`; the other paths are
 * still imported. Importing a record a second time writes nothing.
 *
 * @public
 */
export const importRunRecordsEffect = (
	input: ImportRunRecordsInput,
): Effect.Effect<ImportRunRecordsResult, DataStoreError, DataStore | FileSystem.FileSystem | Path.Path> =>
	Effect.gen(function* () {
		const fs = yield* FileSystem.FileSystem;
		const path = yield* Path.Path;
		const store = yield* DataStore;
		const errors: Array<{ readonly path: string; readonly message: string }> = [];

		// Expand each path: a directory stands for every `run.json` under it.
		const files: string[] = [];
		for (const given of input.paths) {
			const expanded = yield* Effect.gen(function* () {
				const info = yield* fs.stat(given);
				if (info.type !== "Directory") return [given];
				const entries = yield* fs.readDirectory(given, { recursive: true });
				return entries
					.filter((entry) => path.basename(entry) === RUN_RECORD_FILE)
					.sort()
					.map((entry) => path.join(given, entry));
			}).pipe(Effect.catch(() => Effect.succeed<ReadonlyArray<string> | null>(null)));
			if (expanded === null) errors.push({ path: given, message: "cannot be read" });
			else if (expanded.length === 0) errors.push({ path: given, message: `holds no ${RUN_RECORD_FILE}` });
			else files.push(...expanded);
		}

		const runs: ImportedRunInput[] = [];
		let accepted = 0;
		for (const file of files) {
			const record = yield* fs.readFileString(file).pipe(
				Effect.flatMap(decodeRunRecord),
				Effect.catch(() => Effect.succeed(null)),
			);
			if (record === null) {
				errors.push({ path: file, message: "is not a run record (run.json, schemaVersion 1)" });
				continue;
			}
			if (record.origin === undefined && input.origin === undefined) {
				errors.push({
					path: file,
					message: "does not say where it ran; pass --origin ci or --origin local",
				});
				continue;
			}
			accepted++;
			runs.push(...importedRunsOf(record, { kind: input.origin ?? "ci" }));
		}

		const written = runs.length === 0 ? { imported: 0, skipped: 0, pruned: 0 } : yield* store.importRuns(runs);
		return { files: accepted, ...written, errors };
	});
