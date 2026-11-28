import { AgentPlugin } from "@vitest-agent/plugin";

export function setup() {
	// Workspace links resolve to source, so only the packages whose tests read their own `dist` build here
	// (the pnpm plugin's tests import its bundled pnpmfile).
	AgentPlugin.runScript(
		"pnpm exec turbo run build --filter=@vitest-agent/cli --filter=@vitest-agent/mcp --filter=@vitest-agent/plugin --filter=@vitest-agent/pnpm-plugin-vitest-agent --output-logs=errors-only",
	);
}
