import { AgentPlugin } from "@vitest-agent/plugin";
import { defineConfig } from "vitest/config";

// Isolated fixture for `run-tests-stuck-worker.e2e.test.ts` (issue #851): one
// file that passes and one whose test never yields its worker's event loop.
export default defineConfig({
	plugins: [AgentPlugin({ console: { human: "silent", agent: "silent", ci: "silent" } })],
	test: {
		name: "stuck-worker",
		pool: "forks",
		maxWorkers: 2,
		coverage: { enabled: false },
	},
});
