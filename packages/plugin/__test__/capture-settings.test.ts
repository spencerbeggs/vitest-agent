import { describe, expect, it } from "vitest";
import { captureSettings, hashSettings } from "../src/utils/capture-settings.js";

describe("captureSettings", () => {
	it("extracts known fields from Vitest config", () => {
		const config = {
			pool: "forks",
			testTimeout: 5000,
			hookTimeout: 10000,
			slowTestThreshold: 300,
			maxConcurrency: 5,
			maxWorkers: 4,
			isolate: true,
			bail: 0,
			globals: false,
			fileParallelism: true,
			sequence: { seed: 42 },
			environment: "node",
			coverage: { enabled: true, provider: "v8" },
		};
		const result = captureSettings(config, "4.1.0");
		expect(result.vitestVersion).toBe("4.1.0");
		expect(result.pool).toBe("forks");
		expect(result.testTimeout).toBe(5000);
		expect(result.isolate).toBe(true);
		expect(result.sequenceSeed).toBe(42);
		expect(result.coverageProvider).toBe("v8");
	});

	it("records no coverage provider for a run that collects no coverage (#805)", () => {
		// Vitest resolves a default provider even when coverage is off.
		expect(captureSettings({ coverage: { enabled: false, provider: "v8" } }, "5.1.0").coverageProvider).toBeUndefined();
		expect(captureSettings({ coverage: { provider: "v8" } }, "5.1.0").coverageProvider).toBeUndefined();
	});

	it("handles missing optional fields", () => {
		const result = captureSettings({}, "4.1.0");
		expect(result.vitestVersion).toBe("4.1.0");
		expect(result.pool).toBeUndefined();
	});
});

describe("hashSettings", () => {
	it("produces consistent SHA-256 for same input", () => {
		const settings = { vitestVersion: "4.1.0", pool: "forks" };
		const hash1 = hashSettings(settings);
		const hash2 = hashSettings(settings);
		expect(hash1).toBe(hash2);
		expect(hash1).toHaveLength(64);
	});

	it("produces different hash for different input", () => {
		const hash1 = hashSettings({ vitestVersion: "4.1.0", pool: "forks" });
		const hash2 = hashSettings({ vitestVersion: "4.1.0", pool: "threads" });
		expect(hash1).not.toBe(hash2);
	});
});
