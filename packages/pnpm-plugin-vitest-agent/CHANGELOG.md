# @vitest-agent/pnpm-plugin-vitest-agent

## 0.1.7

### Maintenance

#### Updates 8 catalog:vitest-agent versions

- `@vitest-agent/cli` ^4.1.28 -> ^4.1.29 (peer ^4.1.0)
- `@vitest-agent/engine` ^4.0.2 -> ^4.1.0 (peer ^4.1.0)
- `@vitest-agent/mcp` ^6.4.4 -> ^6.4.5 (peer ^6.4.0)
- `@vitest-agent/plugin` ^6.3.3 -> ^6.3.4 (peer ^6.3.0)
- `@vitest-agent/reporter` ^6.2.4 -> ^6.2.5 (peer ^6.2.0)
- `@vitest-agent/sdk` ^9.3.1 -> ^9.3.2 (peer ^9.3.0)
- `@vitest-agent/sidecar` ^2.2.27 -> ^2.2.28 (peer ^2.2.0)
- `@vitest-agent/ui` ^6.1.4 -> ^6.1.5 (peer ^6.1.0)

## 0.1.6

### Maintenance

#### Updates 4 catalog:vitest-agent versions

- `@vitest-agent/cli` ^4.1.27 -> ^4.1.28 (peer ^4.1.0)
- `@vitest-agent/engine` ^4.0.1 -> ^4.0.2 (peer ^4.0.0)
- `@vitest-agent/mcp` ^6.4.3 -> ^6.4.4 (peer ^6.4.0)
- `@vitest-agent/plugin` ^6.3.2 -> ^6.3.3 (peer ^6.3.0)

## 0.1.5

### Maintenance

#### Updates 4 catalog:vitest-agent versions

- `@vitest-agent/cli` ^4.1.26 -> ^4.1.27 (peer ^4.1.0)
- `@vitest-agent/engine` ^4.0.0 -> ^4.0.1 (peer ^4.0.0)
- `@vitest-agent/mcp` ^6.4.2 -> ^6.4.3 (peer ^6.4.0)
- `@vitest-agent/plugin` ^6.3.1 -> ^6.3.2 (peer ^6.3.0)

## 0.1.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| rolldown-pnpm-config | devDependency | updated | 3.2.1 | 4.1.0 |

- The shipped `pnpmfile.mjs` is now built with `rolldown-pnpm-config` 4, which is bundled into it. The catalogs it serves (`vitest-agent`, `vitest` and their `:peers` twins), `publicHoistPattern` and `minimumReleaseAgeExclude` are unchanged.

## 0.1.3

### Maintenance

#### Updates 4 catalog:vitest-agent versions

- `@vitest-agent/cli` ^4.1.25 -> ^4.1.26 (peer ^4.1.0)
- `@vitest-agent/engine` ^3.6.0 -> ^4.0.0 (peer ^4.0.0)
- `@vitest-agent/mcp` ^6.4.1 -> ^6.4.2 (peer ^6.4.0)
- `@vitest-agent/plugin` ^6.3.0 -> ^6.3.1 (peer ^6.3.0)

## 0.1.2

### Maintenance

#### Updates 8 catalog:vitest-agent versions

- `@vitest-agent/cli` ^4.1.24 -> ^4.1.25 (peer ^4.1.0)
- `@vitest-agent/engine` ^3.5.0 -> ^3.6.0 (peer ^3.6.0)
- `@vitest-agent/mcp` ^6.4.0 -> ^6.4.1 (peer ^6.4.0)
- `@vitest-agent/plugin` ^6.2.4 -> ^6.3.0 (peer ^6.3.0)
- `@vitest-agent/reporter` ^6.2.3 -> ^6.2.4 (peer ^6.2.0)
- `@vitest-agent/sdk` ^9.3.0 -> ^9.3.1 (peer ^9.3.0)
- `@vitest-agent/sidecar` ^2.2.26 -> ^2.2.27 (peer ^2.2.0)
- `@vitest-agent/ui` ^6.1.3 -> ^6.1.4 (peer ^6.1.0)

## 0.1.1

### Maintenance

#### Updates 8 catalog:vitest-agent versions

- `@vitest-agent/cli` ^4.1.23 -> ^4.1.24 (peer ^4.1.0)
- `@vitest-agent/engine` ^3.4.3 -> ^3.5.0 (peer ^3.5.0)
- `@vitest-agent/mcp` ^6.3.3 -> ^6.4.0 (peer ^6.4.0)
- `@vitest-agent/plugin` ^6.2.3 -> ^6.2.4 (peer ^6.2.0)
- `@vitest-agent/reporter` ^6.2.2 -> ^6.2.3 (peer ^6.2.0)
- `@vitest-agent/sdk` ^9.2.2 -> ^9.3.0 (peer ^9.3.0)
- `@vitest-agent/sidecar` ^2.2.25 -> ^2.2.26 (peer ^2.2.0)
- `@vitest-agent/ui` ^6.1.2 -> ^6.1.3 (peer ^6.1.0)

## 0.1.0

### Features

- First release of the pnpm config dependency. Install it with `pnpm add --config @vitest-agent/pnpm-plugin-vitest-agent` and write `catalog:vitest-agent` for any `@vitest-agent/*` package and `catalog:vitest` for Vitest, the two coverage providers and `vite`.
- Serves `vitest-agent:peers` and `vitest:peers` twins with each range floored to its minor. The `vitest:peers` ranges are the ones `@vitest-agent/plugin` publishes as its peers.
- Adds `@vitest-agent/*` to `minimumReleaseAgeExclude`, so family releases install the day they ship. Vitest and vite stay under the consumer's own quarantine.
- Hoists `vitest`, `@vitest/*` and `vite` with `publicHoistPattern`, so a root Vitest config and a root `vitest run` resolve them when only a workspace package declares them.
