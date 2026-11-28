import { catalogs as declared } from "rolldown-pnpm-config/virtual/catalogs";

/**
 * The catalogs a consumer installs, as the plugin's `updateConfig` hook presents
 * them to pnpm: `vitest-agent` (every publishable `@vitest-agent/*` package) and
 * `vitest` (Vitest and the packages `@vitest-agent/plugin` peers on), each with a
 * `:peers` twin whose ranges are floored to their minor for use in
 * `peerDependencies`.
 *
 * @public
 */
export const catalogs: ReadonlyMap<string, ReadonlyMap<string, string>> = new Map([
	["vitest-agent", new Map(declared.get("vitest-agent") ?? [])],
	["vitest-agent:peers", new Map(declared.get("vitest-agent:peers") ?? [])],
	["vitest", new Map(declared.get("vitest") ?? [])],
	["vitest:peers", new Map(declared.get("vitest:peers") ?? [])],
]);
