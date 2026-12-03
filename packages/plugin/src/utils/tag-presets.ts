import type { TestTagDefinition } from "vitest/config";

/**
 * The three tag definitions `AgentPlugin.TAGS` holds, built for one environment.
 *
 * @remarks
 * `unit` carries no options and exists so a filter can name it. `int` gives a
 * test a minute. `e2e` gives it two, and two retries in CI, where a spawned
 * process is the usual reason for a one-off failure.
 *
 * Nothing applies these tags for you: a test carries one because its file
 * says so, with a `tags` option on the test or suite or a `@module-tag` JSDoc
 * line at the top of the file.
 * @param inCi - Whether the run is in CI, which decides `e2e`'s retry count
 * @returns Frozen definitions, in `unit`, `int`, `e2e` order
 * @internal
 */
export const tagPresets = (inCi: boolean): ReadonlyArray<Readonly<TestTagDefinition>> =>
	Object.freeze([
		Object.freeze({ name: "unit", description: "Fast tests of one unit, with no process or network." }),
		Object.freeze({
			name: "int",
			description: "Integration tests across modules or a real resource.",
			timeout: 60_000,
		}),
		Object.freeze({
			name: "e2e",
			description: "End-to-end tests that spawn a process or run a built artifact.",
			timeout: 120_000,
			retry: inCi ? 2 : 0,
		}),
	]);
