import { writeFileSync } from "node:fs";
import { test } from "vitest";

// Spins only for the e2e suite, which names the file to record the worker's
// pid in. The deadline is a safety net so no worker can spin for ever; it is
// far beyond anything the suite waits for.
const pidFile = process.env.VA_STUCK_WORKER_PID_FILE;

test("never yields the event loop", { timeout: 0 }, () => {
	if (pidFile === undefined) return;
	writeFileSync(pidFile, String(process.pid));
	const deadline = Date.now() + 90_000;
	while (Date.now() < deadline) {
		// synchronous on purpose: no cancel message is ever read
	}
});
