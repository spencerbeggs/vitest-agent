---
"@vitest-agent/pnpm-plugin-vitest-agent": minor
---

## Features

- First release of the pnpm config dependency. Install it with `pnpm add --config @vitest-agent/pnpm-plugin-vitest-agent` and write `catalog:vitest-agent` for any `@vitest-agent/*` package and `catalog:vitest` for Vitest, the two coverage providers and `vite`.
- Serves `vitest-agent:peers` and `vitest:peers` twins with each range floored to its minor. The `vitest:peers` ranges are the ones `@vitest-agent/plugin` publishes as its peers.
- Adds `@vitest-agent/*`, `vitest`, `@vitest/*` and `vite` to `minimumReleaseAgeExclude`, so family, Vitest and vite releases install the day they ship.
- Hoists `vitest`, `@vitest/*` and `vite` with `publicHoistPattern`, so a root Vitest config and a root `vitest run` resolve them when only a workspace package declares them.
