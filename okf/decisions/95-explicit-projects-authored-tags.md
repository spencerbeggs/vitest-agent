---
type: Decision
title: A config lists its projects and a test file states its own tags
description: "Plugin 7 removes AgentPlugin.discover(), DiscoverStrategy and the transform that tagged a test by its filename. A config writes test.projects and test.tags itself, AgentPlugin.TAGS exports the unit, int and e2e definitions, test kind is an authored @module-tag, the test-location hook advises and never denies, and the eject skill is the migration path."
status: stable
x-okfit-supersedes:
  - ./39-unified-discoverstrategy-discoverbuilder.md
  - ./61-fail-open-on-non-default-discovery-via-lexical-config-detection.md
  - ./23-vitest-native-tag-classification.md
tags: [architecture, testing, dx]
generated:
  by: okfit/claude-code
  at: 2026-12-04T20:59:20Z
sources:
  - id: tag-presets
    resource: ../../packages/plugin/src/utils/tag-presets.ts
    title: tagPresets, the unit, int and e2e definitions behind AgentPlugin.TAGS
  - id: plugin-ts
    resource: ../../packages/plugin/src/plugin.ts
    title: AgentPlugin.TAGS
  - id: vitest-config
    resource: ../../vitest.config.ts
    title: Root config with an explicit project list and AgentPlugin.TAGS in test.tags
  - id: test-location
    resource: ../../packages/sdk/src/utils/test-location.ts
    title: classifyTestPath, a verdict against the recommended layout
  - id: check-test-path
    resource: ../../packages/cli/src/commands/agent.ts
    title: agent check-test-path, which no longer reads the Vitest config
  - id: test-location-hook
    resource: ../../plugin/hooks/pre-tool-use/test-location.sh
    title: The test-location hook, which adds a note and never denies
  - id: eject-skill
    resource: ../../plugin/skills/eject/SKILL.md
    title: The user-invoked eject skill
  - id: detector
    resource: ../../packages/sdk/src/utils/detect-non-default-discover-strategy.ts
    title: detectNonDefaultDiscoverStrategy, deprecated
  - id: pr-814
    resource: https://github.com/spencerbeggs/vitest-agent/pull/814
    title: Replace automatic discovery with explicit projects and authored tags (issues 798, 799, 800)
  - id: pr-818
    resource: https://github.com/spencerbeggs/vitest-agent/pull/818
    title: Make the test-location hook advice, never a deny (issue 801)
x-okfit-integrity:
  generated:
    body: 93120adde4e9c3a9
  verified:
    by: human:spencer
    at: 2026-12-04T21:02:45Z
    content: 86f312b17da28e5b
verified:
  - by: human:spencer
    at: 2026-12-04T21:02:45Z
---

# A config lists its projects and a test file states its own tags

## Context

Through plugin 6 the plugin built part of a consumer's Vitest config.
`AgentPlugin.discover()` walked the workspace and returned one project per
package ([Decision 39](./39-unified-discoverstrategy-discoverbuilder.md)).
A Vite transform then tagged every test file `unit`, `int` or `e2e` from its
filename suffix ([Decision 23](./23-vitest-native-tag-classification.md)).
The test-location hook denied a new test file outside `src/` and
`__test__/`, and backed off only when a lexical scan of the config found a
custom strategy
([Decision 61](./61-fail-open-on-non-default-discovery-via-lexical-config-detection.md)).

Filename classification stopped fitting once repositories diverged. Real
tiers such as `slow` or `hostile` do not follow file paths. Large consumers
overrode `classify` and `buildProject`, kept hand-written file lists, and
passed the same strategy to two places. Vitest's own guidance is to use tags
for categories and projects for different runner settings[^pr-814].

The hook's deny was also wrong after that change. A project's own `include`
globs decide what Vitest collects, and the hook never reads them. For a
project with `include: ["e2e/**/*.test.ts"]` the deny blocked a valid
file[^pr-818].

## Decision

**The plugin no longer builds a config.** `AgentPlugin.discover()`,
`DiscoverBuilder`, `discoverProjects`, `DiscoverStrategy`,
`DefaultDiscoverStrategy`, the `discoverStrategy` option, the classifier
helpers (`classifyByFilename`, `classifyByDirectory`, `combineClassifiers`),
`findTestFiles`, `Tag` and the tag-injecting Vite transform are removed. A
config that still calls them does not load. A config writes `test.projects`
and `test.tags` itself. This repository's root config lists one
`packageProject(name, dir)` entry per workspace package[^vitest-config].

**`AgentPlugin.TAGS` exports the tag presets.** It holds three Vitest tag
definitions, also exported by name as `TAGS`: `unit` with no options, `int`
with a 60 s timeout, and `e2e` with a 120 s timeout and 2 retries in
CI[^tag-presets][^plugin-ts]. A config spreads it into `test.tags` beside
its own tags. Nothing applies these tags to a test.

**Test kind is an authored tag.** A test carries a tag only because its
file says so: a `@module-tag e2e` line in the comment at the top of the
file, or a `tags` option on a test or suite. A filename no longer tags
anything. An untagged `*.e2e.test.ts` gets Vitest's default 5 s timeout and
no retries.

**The layout rule is advice.** `classifyTestPath` still answers `valid`,
`excluded` or `invalid`, but the verdict is against the recommended layout
(`src/` and `__test__/`) and says nothing certain about
collection[^test-location]. `vitest-agent agent check-test-path` no longer
reads the Vitest config, so it renders that verdict for every
config[^check-test-path]. The test-location hook runs only when a `Write`
creates a new test file. For an `invalid` verdict it adds a
`<test_location_note>` that names the recommended path and says to confirm
with `vitest list <file>` that a project collects the file. It never
denies[^test-location-hook]. `VITEST_AGENT_TEST_LOCATION_HOOK=off` still
silences it. `detectNonDefaultDiscoverStrategy` in the sdk is deprecated,
because no config carries the markers it looks for[^detector].

**The eject skill is the migration path.** The user-invoked
`/vitest-agent:eject` skill walks an agent through rewriting a 6.x config:
the projects, the tag definitions, a `@module-tag` line in each file that
relied on its suffix, any custom strategy, and a `vitest list` comparison
that shows nothing was lost[^eject-skill]. It ships to Claude Code and
GitHub Copilot.

## Alternatives rejected

- **Keep discovery as an option beside explicit config.** The strategy
  contract, the scanner, its cache and the transform would all stay, for a
  default that large consumers already override. Two ways to state the same
  config also keep the hook guessing which one is in force.
- **Keep tagging by filename and drop only project discovery.** The
  transform is the half that cannot express a tier such as `slow`. A tag
  the author wrote can be read in the test file; an injected one cannot.
- **A programmatic eject command.** Issue 800 first described one. It would
  have to run on a version that still contains discovery, so a consumer
  already on plugin 7 could not use it. A skill is prose an agent follows on
  any version[^pr-814].
- **Load the Vitest config in the hook for an exact answer.** Loading user
  config on a hook path is slow and runs user code. `vitest list` gives the
  agent the exact answer when it matters[^pr-818].
- **Keep the deny for the recommended layout.** A deny is only right when
  the hook knows the file will not be collected, and it cannot know that.

## Consequences

- This is a breaking change to `@vitest-agent/plugin`. It is also a
  breaking change to `@vitest-agent/mcp`: `run_tests` no longer returns
  `discoveryLastScannedAt`.
- A new workspace package with tests needs a line in the root config's
  project list. Nothing finds it automatically.
- A test that spawns a process must carry `@module-tag e2e`. Its
  `.e2e.test.ts` name is a naming convention only. See [Convention: test
  layout](../conventions/test-layout.md).
- Decision 39 and Decision 61 are superseded in full. Decision 23 is
  superseded in part: test kind still rides Vitest's native tags, storage
  still keeps one `project` column, and filtering is still `--tags-filter`.
  Its filename classification, its transform prelude and its
  one-project-per-package scan are removed.
- [Interface: AgentPlugin.discover() /
  DiscoverStrategy](../interfaces/discover-api.md) describes a removed API
  and is kept as history.
- The plugin's remaining filesystem walk is the module-cache statistics
  read, so [Decision 88](./88-kit-walker-discovery.md) now covers that walk
  and the engine's `ProjectDiscoveryLive` only.
- The run summary shows a lone tag's count unless every test in the project
  carries it, because an authored tag is no longer on every test.

## Related

- [Glossary: test kind vs. Vitest tag](../glossary/test-kind-vs-tag.md)
- [Invariant: test-path classification](../invariants/test-path-classification.md)
- [Module: plugin](../modules/plugin.md)
- [Module: the agent plugin](../modules/claude-code-plugin.md)

[^pr-814]: <https://github.com/spencerbeggs/vitest-agent/pull/814>
[^pr-818]: <https://github.com/spencerbeggs/vitest-agent/pull/818>
[^vitest-config]: `../../vitest.config.ts`
[^tag-presets]: `../../packages/plugin/src/utils/tag-presets.ts`
[^plugin-ts]: `../../packages/plugin/src/plugin.ts`
[^test-location]: `../../packages/sdk/src/utils/test-location.ts`
[^check-test-path]: `../../packages/cli/src/commands/agent.ts`
[^test-location-hook]: `../../plugin/hooks/pre-tool-use/test-location.sh`
[^detector]: `../../packages/sdk/src/utils/detect-non-default-discover-strategy.ts`
[^eject-skill]: `../../plugin/skills/eject/SKILL.md`
