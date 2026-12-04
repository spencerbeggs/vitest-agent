import { AgentPlugin } from "@vitest-agent/plugin";
import type { TestProjectInlineConfiguration } from "vitest/config";
import { configDefaults, defineConfig } from "vitest/config";

/** Test file names, as Vitest's own default spells them for TypeScript. */
const TEST_FILES = "*.{test,spec}.{ts,tsx}";

type ProjectTest = NonNullable<TestProjectInlineConfiguration["test"]>;

/**
 * One Vitest project for one workspace package: its tests live under
 * `__test__/`, and `fixtures/`, `snapshots/` and `utils/` directly under it
 * hold support files, some of them test files a fixture runs for itself.
 *
 * A custom `exclude` replaces Vitest's default, so the default is restated.
 */
const packageProject = (name: string, dir: string, test: ProjectTest = {}): TestProjectInlineConfiguration => ({
	extends: true,
	test: {
		name,
		environment: "node",
		include: [`${dir}/__test__/**/${TEST_FILES}`],
		exclude: [...configDefaults.exclude, `${dir}/__test__/{fixtures,snapshots,utils}/**`],
		...test,
	},
});

// Issue #626: the pure-tier packages share no module-level state across test
// files, so they skip per-file worker isolation and reuse each fork's module
// graph (effect and the kit load once per worker instead of once per file).
// mcp, cli, plugin, sidecar and playground keep the root's forks + isolation:
// mcp calls process.chdir() and keys state on globalThis (unaudited for
// cross-file leaks), and the others spawn processes or built bins.
const noIsolation = { isolate: false } as const;

const projects: TestProjectInlineConfiguration[] = [
	packageProject("@vitest-agent/sdk", "packages/sdk", noIsolation),
	packageProject("@vitest-agent/engine", "packages/engine", noIsolation),
	packageProject("@vitest-agent/ui", "packages/ui", noIsolation),
	packageProject("@vitest-agent/reporter", "packages/reporter", noIsolation),
	packageProject("@vitest-agent/cli", "packages/cli"),
	packageProject("@vitest-agent/mcp", "packages/mcp"),
	packageProject("@vitest-agent/plugin", "packages/plugin"),
	// The agent plugin's module hooks; its bash hooks are tested with bats.
	packageProject("@vitest-agent/ai-plugins", "plugin"),
	// The playground keeps its tests beside the source they exercise.
	packageProject("playground", "playground", { include: [`playground/src/**/${TEST_FILES}`] }),
];

export default defineConfig({
	plugins: [
		AgentPlugin({
			console: {
				human: "stream",
				agent: "agent",
			},
			// Targets are a signal: coverage below them is reported as its own
			// verdict and never fails the run (#806). No native thresholds.
			coverageTargets: { lines: 70, functions: 70, branches: 65, statements: 70 },
		}),
	],
	test: {
		projects,
		// A test carries a tag because its file says so: `@module-tag e2e` at the
		// top of a `*.e2e.test.ts`, `@module-tag int` in a `*.int.test.ts`.
		tags: [...AgentPlugin.TAGS],
		pool: "forks",
		globalSetup: ["vitest.setup.ts"],
		// Coverage is an opt-in run (#805): `pnpm run test:coverage`, CI's
		// `ci:test`, or `run_tests` with `coverage: true`.
		coverage: {
			provider: "v8",
			excludeAfterRemap: true,
			exclude: [
				"**/*.{test,spec}.ts",
				"**/cli/src/bin.ts",
				"**/cli/src/index.ts",
				"**/cli/src/main.ts",
				"**/reporter/src/index.ts",
				"**/plugin/src/index.ts",
				"**/cli/src/commands/**",
				"**/cli/src/layers/**",
				"**/engine/src/services/*.ts",
				"**/engine/src/migrations/**",
				"**/engine/src/layers/OutputPipelineLive.ts",
			],
		},
	},
});
