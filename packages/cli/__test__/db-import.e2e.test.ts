/**
 * `vitest-agent db import` (issue 810): loads run records written on another
 * machine into the project `data.db`, once, and exits 1 on a path it cannot
 * import. Spawns the built dev bin, so the suite is `.e2e.test.ts`.
 *
 * @module-tag e2e
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { CliSession } from "./utils/cli-test.js";
import { openSession } from "./utils/cli-test.js";

let session: CliSession;
let workspaceDir: string;
let artifacts: string;

const record = (day: number, failing: ReadonlyArray<string>, origin: boolean) => ({
	schemaVersion: 1,
	generatedAt: `2026-11-0${day}T10:00:01.000Z`,
	reports: [
		{
			timestamp: `2026-11-0${day}T10:00:00.000Z`,
			project: "alpha",
			reason: failing.length > 0 ? "failed" : "passed",
			summary: { total: 3, passed: 3 - failing.length, failed: failing.length, skipped: 0, duration: 10 },
			failed:
				failing.length === 0
					? []
					: [
							{
								file: "src/a.test.ts",
								state: "failed",
								tests: failing.map((fullName) => ({
									name: fullName,
									fullName,
									state: "failed",
									errors: [{ message: "boom" }],
								})),
							},
						],
			unhandledErrors: [],
			failedFiles: failing.length === 0 ? [] : ["src/a.test.ts"],
		},
	],
	...(origin && {
		origin: { kind: "ci", provider: "github-actions", runId: String(day), commit: `sha-${day}`, ref: "main" },
	}),
});

const writeRecord = (dir: string, body: unknown): string => {
	mkdirSync(dir, { recursive: true });
	const file = join(dir, "run.json");
	writeFileSync(file, JSON.stringify(body), "utf-8");
	return file;
};

beforeEach(async () => {
	session = await openSession();
	workspaceDir = join(session.sandbox.root, "workspace");
	mkdirSync(workspaceDir);
	writeFileSync(join(workspaceDir, "package.json"), JSON.stringify({ name: "import-fixture" }), "utf-8");
	artifacts = join(session.sandbox.root, "artifacts");
	writeRecord(join(artifacts, "1"), record(1, [], true));
	writeRecord(join(artifacts, "2", "vitest-agent"), record(2, ["wobbles"], true));
});

afterEach(() => session.close());

const run = (args: ReadonlyArray<string>, expectExit: number) =>
	session.run(args, { env: { VITEST_AGENT_PROJECT_DIR: workspaceDir }, expectExit });

const importedRows = async (): Promise<
	ReadonlyArray<{ origin: string; commit_sha: string | null; failures: number }>
> => {
	const dbPath = (await run(["db", "path"], 0)).stdout.trim();
	const db = new DatabaseSync(dbPath, { readOnly: true });
	try {
		return db
			.prepare(
				`SELECT r.origin, r.commit_sha,
					(SELECT COUNT(*) FROM imported_test_failures f WHERE f.imported_run_id = r.id) AS failures
				FROM imported_runs r ORDER BY r.timestamp`,
			)
			.all() as unknown as ReadonlyArray<{ origin: string; commit_sha: string | null; failures: number }>;
	} finally {
		db.close();
	}
};

describe("db import", () => {
	it("imports every run record under a directory, once", async () => {
		const first = await run(["db", "import", artifacts], 0);
		expect(first.stdout).toContain("Imported 2 runs from 2 run records.");
		expect(await importedRows()).toEqual([
			{ origin: "ci", commit_sha: "sha-1", failures: 0 },
			{ origin: "ci", commit_sha: "sha-2", failures: 1 },
		]);

		const again = await run(["db", "import", artifacts, "--format", "json"], 0);
		expect(JSON.parse(again.stdout)).toMatchObject({ files: 2, imported: 0, skipped: 2, errors: [] });
		expect(await importedRows()).toHaveLength(2);
	});

	it("exits 1 on a record that does not say where it ran, and takes --origin for it", async () => {
		const old = writeRecord(join(session.sandbox.root, "old"), record(3, [], false));

		const refused = await run(["db", "import", old], 1);
		expect(refused.stderr).toContain("does not say where it ran; pass --origin ci or --origin local");
		expect(await importedRows()).toEqual([]);

		const accepted = await run(["db", "import", old, "--origin", "ci"], 0);
		expect(accepted.stdout).toContain("Imported 1 run from 1 run record.");
		expect(await importedRows()).toEqual([{ origin: "ci", commit_sha: null, failures: 0 }]);
	});
});
