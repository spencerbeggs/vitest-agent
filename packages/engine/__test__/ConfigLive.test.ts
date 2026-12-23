import { MemoryFileSystem } from "@effected/memfs";
import { VitestAgentConfig } from "@vitest-agent/sdk";
import { Effect, Layer, Path } from "effect";
import { describe, expect, it } from "vitest";
import { ConfigLive } from "../src/layers/ConfigLive.js";
import { VitestAgentConfigFile } from "../src/services/Config.js";

const WORKSPACE_DIR = "/workspace";

/**
 * Workspace marker so `@effected/config-file`'s `WorkspaceRoot` resolver
 * succeeds. Every seed below carries it; a seed without it is not a workspace.
 */
const WORKSPACE_MARKER = { "/workspace/pnpm-workspace.yaml": "packages: []\n" };

/**
 * Loads the config against a virtual volume seeded with `seed`.
 *
 * The volume replaces the `mkdtemp` + `writeFile` + `rmSync` fixture this
 * suite used to build: `ConfigLive` reaches the filesystem exclusively through
 * `FileSystem.FileSystem` (see `src/layers/ConfigLive.ts`), so a memory volume
 * serves it completely. Unseeded paths fail `NotFound` rather than reading as
 * an empty file, which is what makes the "no file present" case below a real
 * assertion instead of a stub's phantom answer.
 */
const loadConfig = (seed: Record<string, string>) =>
	Effect.runPromise(
		Effect.gen(function* () {
			const config = yield* VitestAgentConfigFile;
			return yield* config.loadOrDefault(new VitestAgentConfig({}));
		}).pipe(
			Effect.provide(
				ConfigLive(WORKSPACE_DIR).pipe(
					Layer.provide(Layer.mergeAll(MemoryFileSystem.layerWith({ ...WORKSPACE_MARKER, ...seed }), Path.layer)),
				),
			),
		),
	);

describe("ConfigLive", () => {
	it("returns the default empty config when no file is present", async () => {
		const result = await loadConfig({});
		expect(result.cacheDir).toBeUndefined();
		expect(result.projectKey).toBeUndefined();
	});

	it("loads cacheDir override from a workspace-root config file", async () => {
		const result = await loadConfig({ "/workspace/vitest-agent.config.toml": 'cacheDir = "/tmp/custom"\n' });
		expect(result.cacheDir).toBe("/tmp/custom");
	});

	it("loads projectKey override from a workspace-root config file", async () => {
		const result = await loadConfig({ "/workspace/vitest-agent.config.toml": 'projectKey = "my-app-personal"\n' });
		expect(result.projectKey).toBe("my-app-personal");
	});

	it("loads both fields from a single config file", async () => {
		const result = await loadConfig({
			"/workspace/vitest-agent.config.toml": 'cacheDir = "/tmp/custom"\nprojectKey = "my-app"\n',
		});
		expect(result.cacheDir).toBe("/tmp/custom");
		expect(result.projectKey).toBe("my-app");
	});

	describe("upward walk bound", () => {
		// No workspace marker, and a config file at neither root, so only the
		// upward walk can find one.
		const PROJECT = "/outer/repo/pkg/src";
		const ABOVE_REPO = { "/outer/vitest-agent.config.toml": 'projectKey = "leaked"\n' };
		const loadFrom = (seed: Record<string, string>) =>
			Effect.runPromise(
				Effect.gen(function* () {
					const config = yield* VitestAgentConfigFile;
					return yield* config.loadOrDefault(new VitestAgentConfig({}));
				}).pipe(
					Effect.provide(
						ConfigLive(PROJECT).pipe(Layer.provide(Layer.mergeAll(MemoryFileSystem.layerWith(seed), Path.layer))),
					),
				),
			);

		it("stops at the git repository root, so a file above the repository is not read", async () => {
			const result = await loadFrom({ ...ABOVE_REPO, "/outer/repo/.git/HEAD": "ref: refs/heads/main\n" });
			expect(result.projectKey).toBeUndefined();
		});

		it("stops at a worktree root, whose .git is a file", async () => {
			const result = await loadFrom({ ...ABOVE_REPO, "/outer/repo/.git": "gitdir: /main/.git/worktrees/repo\n" });
			expect(result.projectKey).toBeUndefined();
		});

		it("still finds a file between the project and the repository root", async () => {
			const result = await loadFrom({
				...ABOVE_REPO,
				"/outer/repo/.git/HEAD": "ref: refs/heads/main\n",
				"/outer/repo/pkg/vitest-agent.config.toml": 'projectKey = "inside"\n',
			});
			expect(result.projectKey).toBe("inside");
		});

		it("walks to the filesystem root outside a repository", async () => {
			const result = await loadFrom({ ...ABOVE_REPO, "/outer/repo/pkg/index.ts": "" });
			expect(result.projectKey).toBe("leaked");
		});
	});
});
