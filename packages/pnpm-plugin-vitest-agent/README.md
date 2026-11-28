# @vitest-agent/pnpm-plugin-vitest-agent

[![npm](https://img.shields.io/npm/v/@vitest-agent%2Fpnpm-plugin-vitest-agent?label=npm&color=cb3837)](https://www.npmjs.com/package/@vitest-agent/pnpm-plugin-vitest-agent)
[![License: MIT](https://img.shields.io/badge/License-MIT-4caf50.svg)](https://opensource.org/licenses/MIT)
[![Node.js %3E%3D24.11.0](https://img.shields.io/badge/Node.js-%3E%3D24.11.0-5fa04e.svg)](https://nodejs.org/)
[![pnpm](https://img.shields.io/badge/pnpm-%3E%3D11-f69220.svg)](https://pnpm.io/)

A pnpm [config dependency](https://pnpm.io/config-dependencies) that serves two [pnpm catalogs](https://pnpm.io/catalogs) to your workspace:

- **`vitest-agent`**: every published `@vitest-agent/*` package at its current release.
- **`vitest`**: Vitest, `@vitest/coverage-v8`, `@vitest/coverage-istanbul` and `vite`, at the ranges `@vitest-agent/plugin` is built and tested against.

Each has a `:peers` twin (`vitest-agent:peers`, `vitest:peers`) with every range floored to its minor, for use in `peerDependencies`.

## Why

`@vitest-agent/plugin` declares which Vitest it supports through its peer ranges. Copy those ranges into your own manifests and they drift: the plugin moves to a new Vitest, your literal `^5.1.0` stays behind, and every bump means editing every manifest by hand. With this config dependency your manifests write `catalog:vitest`, and one config-dependency bump moves Vitest in step with the plugin.

## Install

Add it as a **config dependency**, not a regular dependency:

```bash
pnpm add --config @vitest-agent/pnpm-plugin-vitest-agent
```

Requires pnpm 11 or newer and Node.js >=24.11.0. Config dependencies and catalogs are pnpm features; there is no npm or bun equivalent.

If your workspace sets `minimumReleaseAge`, exclude the plugin so a fresh release installs at once:

```yaml
minimumReleaseAgeExclude:
  - "@vitest-agent/pnpm-plugin-vitest-agent"
```

The plugin itself adds `@vitest-agent/*` to `minimumReleaseAgeExclude`, so the family's own releases install the day they ship. It leaves Vitest and vite under your quarantine; add `vitest`, `@vitest/*` and `vite` to your own list if you want them to install at once.

## Usage

Dependencies take `vitest-agent` and `vitest`:

```json
{
  "devDependencies": {
    "@vitest-agent/plugin": "catalog:vitest-agent",
    "@vitest/coverage-v8": "catalog:vitest",
    "vitest": "catalog:vitest"
  }
}
```

A package that publishes a peer on Vitest takes it from `vitest:peers`:

```json
{
  "peerDependencies": {
    "vitest": "catalog:vitest:peers"
  }
}
```

Use the `:peers` twin for every peer. `pnpm pack` writes a `catalog:` specifier as the catalog's value, so a peer spelled `catalog:vitest` publishes the dependency range rather than the floored peer range.

A catalog entry in your own `pnpm-workspace.yaml` wins over the served one; the plugin prints a warning naming each override at install time.

## What it does not do

It ships catalogs, `minimumReleaseAgeExclude` entries and a `publicHoistPattern` of `vitest`, `@vitest/*` and `vite`, which puts the `vitest` bin, the coverage providers and vite at the workspace root so a root `vitest.config.ts` and a root `vitest run` resolve them even when only a workspace package declares them. No overrides, and no code API beyond a read-only `catalogs` export.

## License

[MIT](./LICENSE)
