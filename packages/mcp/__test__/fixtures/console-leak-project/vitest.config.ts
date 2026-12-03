import { AgentPlugin } from "@vitest-agent/plugin";
import { defineConfig } from "vitest/config";

// Force the silent/stripped-reporter topology regardless of executor so the
// e2e proves the task-tree walk works where onConsoleLog would have been
// gated. "silent" strips Vitest's reporters; task.logs is still populated
// by Vitest's internal console interception.
export default defineConfig({
	plugins: [AgentPlugin({ console: { human: "silent", agent: "silent", ci: "silent" } })],
	test: { coverage: { enabled: false } },
});
