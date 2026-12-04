import { AgentPlugin } from "@vitest-agent/plugin";
import { defineConfig } from "vitest/config";

// The console modes are pinned silent so the subprocess's stdout stays empty
// and the assertion reads the written files, never scraped output.
export default defineConfig({
	plugins: [AgentPlugin({ console: { human: "silent", agent: "silent", ci: "silent" } })],
	// A single named project: the run record must still name it (issue 810).
	test: { name: "report-fixture", coverage: { enabled: false } },
});
