import { AgentPlugin } from "@vitest-agent/plugin";
import { defineConfig } from "vitest/config";

// The plugin owns the console in every slot ("silent"), so it captures what
// workers write past Vitest's console capture.
export default defineConfig({
	plugins: [AgentPlugin({ console: { human: "silent", agent: "silent", ci: "silent" } })],
	test: { pool: "forks", coverage: { enabled: false } },
});
