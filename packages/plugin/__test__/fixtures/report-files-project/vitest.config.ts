import { AgentPlugin } from "@vitest-agent/plugin";
import { defineConfig } from "vitest/config";

// The console modes are pinned silent so the subprocess's stdout stays empty
// and the assertion reads the written files, never scraped output.
export default defineConfig({
	plugins: [AgentPlugin({ console: { human: "silent", agent: "silent", ci: "silent" } })],
	test: { coverage: { enabled: false } },
});
