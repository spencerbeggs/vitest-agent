import { PnpmConfigPlugin } from "rolldown-pnpm-config";

// The annotation names the return type, which inference would have to reach through rolldown, not a dependency here.
const plugin: ReturnType<typeof PnpmConfigPlugin> = PnpmConfigPlugin({
	name: "@vitest-agent/pnpm-plugin-vitest-agent",
	catalogs: {
		/**
		 * The family catalog: every publishable `@vitest-agent/*` package at its next release
		 * version, consumed as `catalog:vitest-agent` (dependencies) and `catalog:vitest-agent:peers`
		 * (peers). The root `pnpm catalog:sync` keeps it current; never edit a version by hand.
		 *
		 * `@vitest-agent/pnpm-plugin-vitest-agent` is deliberately ABSENT and must stay absent. It is
		 * the package this catalog ships inside: catalogue it, and every catalog rewrite bumps the
		 * plugin, which invalidates the catalog, which writes another changeset — an infinite
		 * release loop. The omission is the termination condition, not an oversight.
		 *
		 * The four `@vitest-agent/sidecar-*` platform packages are absent too: they arrive as
		 * `optionalDependencies` of `@vitest-agent/sidecar`, and no consumer installs one directly.
		 */
		"vitest-agent": {
			packages: {
				"@vitest-agent/cli": {
					dependency: "^4.1.27",
					peer: { value: "^4.1.0", strategy: "lock-minor" },
					source: "workspace",
				},
				"@vitest-agent/engine": {
					dependency: "^4.0.1",
					peer: { value: "^4.0.0", strategy: "lock-minor" },
					source: "workspace",
				},
				"@vitest-agent/mcp": {
					dependency: "^6.4.3",
					peer: { value: "^6.4.0", strategy: "lock-minor" },
					source: "workspace",
				},
				"@vitest-agent/plugin": {
					dependency: "^6.3.2",
					peer: { value: "^6.3.0", strategy: "lock-minor" },
					source: "workspace",
				},
				"@vitest-agent/reporter": {
					dependency: "^6.2.4",
					peer: { value: "^6.2.0", strategy: "lock-minor" },
					source: "workspace",
				},
				"@vitest-agent/sdk": {
					dependency: "^9.3.1",
					peer: { value: "^9.3.0", strategy: "lock-minor" },
					source: "workspace",
				},
				"@vitest-agent/sidecar": {
					dependency: "^2.2.27",
					peer: { value: "^2.2.0", strategy: "lock-minor" },
					source: "workspace",
				},
				"@vitest-agent/ui": {
					dependency: "^6.1.4",
					peer: { value: "^6.1.0", strategy: "lock-minor" },
					source: "workspace",
				},
			},
		},
		/**
		 * Vitest and the packages `@vitest-agent/plugin` peers on, consumed as `catalog:vitest`
		 * (dependencies) and `catalog:vitest:peers` (peers). The `peer` ranges ARE the plugin's
		 * published peer ranges: the plugin declares its peers as `catalog:vitest:peers`, so a
		 * consumer on this catalog always installs a Vitest the plugin accepts.
		 *
		 * `vite` rides along because Vitest runs on it and this repository's packages devDepend on
		 * it; it is not a plugin peer. The catalog sync never touches this catalog (it moves
		 * only `source: "workspace"` entries, and these are npm entries); these entries move only through the user-run `pnpm:up`.
		 */
		vitest: {
			packages: {
				"@vitest/coverage-istanbul": {
					dependency: "^5.1.2",
					peer: { value: "^5.1.0", strategy: "lock-minor" },
				},
				"@vitest/coverage-v8": {
					dependency: "^5.1.2",
					peer: { value: "^5.1.0", strategy: "lock-minor" },
				},
				vite: {
					dependency: "^8.4.0",
					peer: { value: "^8.4.0", strategy: "lock-minor" },
				},
				vitest: {
					dependency: "^5.1.2",
					peer: { value: "^5.1.0", strategy: "lock-minor" },
				},
			},
		},
	},
	// Vitest, its `@vitest/*` satellites and vite are hoisted to the consumer's root, so the `vitest`
	// bin, the coverage providers and vite (which a root `vitest.config.ts` imports through
	// `vitest/config`) resolve from the workspace root even when only a workspace package declares them.
	publicHoistPattern: ["vitest", "@vitest/*", "vite"],
	// The family's own releases install the day they ship: the catalog sync and the release that
	// carries it assume a fresh `@vitest-agent/*` version resolves at once. ONLY the family is
	// served. Lists union across plugins and a consumer cannot subtract an entry, so serving a
	// third-party name (vite, vitest, `@vitest/*`) would switch off every consumer's quarantine for
	// it, and a hijacked release would resolve through the `catalog:vitest` caret with no delay.
	minimumReleaseAgeExclude: ["@vitest-agent/*"],
	// What `rolldown-pnpm-config sync` owns (issue #771): the `vitest-agent` catalog, kept at every
	// publishable family package's next release version. The plugin package itself is always left
	// out, which is what lets the release loop terminate; the four sidecar platform packages are
	// excluded because they reach consumers only as `optionalDependencies` of `@vitest-agent/sidecar`.
	// No breaking-floor pass: every family package is past 1.0 and pins its siblings with
	// `workspace:*`. `--local` compares the remaining served catalogs (`vitest`, `vitest:peers`)
	// with the root pnpm-workspace.yaml.
	sync: {
		catalog: "vitest-agent",
		members: { scope: "@vitest-agent/*", exclude: ["@vitest-agent/sidecar-*"] },
		commit: { scope: "pnpm-plugin-vitest-agent" },
	},
	// Export-only: `pnpm:export` writes this repository's own pnpm-workspace.yaml. Here the config
	// dependencies install the day they ship, and so does Vitest: this repo's `vitest` catalog
	// moves only through a deliberate `pnpm:up`, so a quarantine would only block the upgrade it
	// was chosen for. That reasoning holds for this repo, not for consumers, which is why these
	// entries are local. Ignored by the build and the shipped pnpmfile.
	local: {
		minimumReleaseAgeExclude: {
			value: [
				"@effected/pnpm-plugin-effected",
				"@savvy-web/pnpm-plugin-silk",
				"@tsdoctor/pnpm-plugin-tsdoctor",
				"@vitest-agent/pnpm-plugin-vitest-agent",
				"@vitest/*",
				"vite",
				"vitest",
			],
			strategy: "union",
		},
	},
});

export default plugin;
