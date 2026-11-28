import { hooks as generated } from "rolldown-pnpm-config/virtual/pnpmfile";

type CatalogMap = Record<string, Record<string, string>>;

/**
 * The config pnpm hands `updateConfig`. The virtual module types `catalogs` as a
 * `Map`, but pnpm passes, and the generated merge returns, a plain record.
 *
 * @public
 */
export interface PnpmConfig {
	readonly catalogs?: CatalogMap | undefined;
	readonly [key: string]: unknown;
}

/**
 * The plugin's pnpm hooks: the generated `updateConfig`, unchanged.
 *
 * @remarks
 * It serves all four declared catalogs. `vitest-agent` and `vitest` are for
 * dependencies; `vitest-agent:peers` and `vitest:peers` floor each range to its
 * minor and are for peers. `pnpm pack` writes a `catalog:` specifier as the
 * catalog's value, so a peer spelled `catalog:vitest` would publish the
 * dependency range rather than the peer floor. A consumer's own catalog entries
 * win over the served ones.
 *
 * @public
 */
export const hooks = {
	updateConfig(config: PnpmConfig): PnpmConfig | Promise<PnpmConfig> {
		return generated.updateConfig(config as never) as unknown as PnpmConfig | Promise<PnpmConfig>;
	},
};
