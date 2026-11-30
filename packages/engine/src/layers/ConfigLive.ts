import { ConfigFile, ConfigResolver, MergeStrategy } from "@effected/config-file";
import { TomlCodec } from "@effected/config-file/toml";
import { Git } from "@effected/git";
import { VitestAgentConfig } from "@vitest-agent/sdk";
import type { FileSystem, Path } from "effect";
import { Effect, Layer } from "effect";
import type { ChildProcessSpawner } from "effect/process";
import { VitestAgentConfigFile } from "../services/Config.js";

const CONFIG_FILENAME = "vitest-agent.config.toml";

/**
 * The repository root git answers for `projectDir`, the upward walk's
 * physical `ceiling` (as `@effected/config-file` recommends for a
 * `Git.repoRoot` answer). Outside a repository, or with no `git` on `PATH`,
 * there is no ceiling and the walk runs to the filesystem root.
 */
const repoRootCeiling = (projectDir: string): Effect.Effect<string | undefined, never, Git> =>
	Effect.flatMap(Git, (git) => git.repoRoot(projectDir)).pipe(Effect.orElseSucceed(() => undefined));

/**
 * Build the live `ConfigFile` layer for a given project directory.
 *
 * Resolves the optional `vitest-agent.config.toml` from (in order):
 *
 * 1. The workspace root (when `projectDir` is inside a pnpm/npm/yarn workspace).
 * 2. The git repository root (when `projectDir` is inside a git repo).
 * 3. Walking upward from `projectDir`, stopping at the git repository root
 *    (inclusive, compared physically) so a config file above the repository
 *    is never picked up. Outside a repository the walk runs to the
 *    filesystem root.
 *
 * The first found file wins (`MergeStrategy.firstMatch()`). If no file is
 * present, downstream callers use `loadOrDefault(new VitestAgentConfig({}))`
 * to get an empty config.
 *
 * The repository root comes from `git rev-parse --show-toplevel` through
 * `@effected/git`'s `Git.layer`, over the `ChildProcessSpawner`,
 * `FileSystem` and `Path` the front end's `NodePlatformLayer` supplies.
 *
 * @param projectDir - Absolute path inside the user's workspace. Resolvers
 *   anchor here rather than `process.cwd()` so the plugin-spawned MCP server
 *   sees the right config even when invoked from elsewhere.
 * @public
 */
export const ConfigLive = (
	projectDir: string,
): Layer.Layer<
	VitestAgentConfigFile,
	never,
	ChildProcessSpawner.ChildProcessSpawner | FileSystem.FileSystem | Path.Path
> => ConfigFileLive(projectDir).pipe(Layer.provide(Git.layer));

/**
 * `ConfigLive` with `Git` left as a requirement, so a test can answer the
 * repository root with a `Git.layerTest` double.
 *
 * @internal
 */
export const ConfigFileLive = (
	projectDir: string,
): Layer.Layer<VitestAgentConfigFile, never, FileSystem.FileSystem | Path.Path | Git> =>
	Layer.unwrap(
		Effect.map(repoRootCeiling(projectDir), (ceiling) =>
			ConfigFile.layer(VitestAgentConfigFile, {
				schema: VitestAgentConfig,
				codec: TomlCodec,
				strategy: MergeStrategy.firstMatch(),
				resolvers: [
					ConfigResolver.workspaceRoot({ filename: CONFIG_FILENAME, cwd: projectDir }),
					ConfigResolver.gitRoot({ filename: CONFIG_FILENAME, cwd: projectDir }),
					ConfigResolver.upwardWalk({
						filename: CONFIG_FILENAME,
						cwd: projectDir,
						...(ceiling !== undefined && { ceiling }),
					}),
				],
			}),
		),
	);
