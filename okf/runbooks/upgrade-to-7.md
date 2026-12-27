---
type: Runbook
title: Upgrade a consumer from the 6.x family to 7.0
description: "How a project on @vitest-agent/plugin 6 moves to 7: run the /vitest-agent:eject skill to replace AgentPlugin.discover() with explicit projects and authored tags, then one step per breaking change (coverage presets, opt-in coverage, native thresholds, the sidecar and sdk ./dispatch, the run_tests result), and the checks that show the upgrade worked."
status: stable
resource: ../../plugin/skills/eject/SKILL.md
tags: [release, compat, dx, testing]
generated:
  by: okfit/claude-code
  at: 2026-12-04T21:45:35Z
sources:
  - id: eject-skill
    resource: ../../plugin/skills/eject/SKILL.md
    title: The /vitest-agent:eject skill
  - id: tag-presets
    resource: ../../packages/plugin/src/utils/tag-presets.ts
    title: The unit, int and e2e definitions behind AgentPlugin.TAGS
  - id: resolve-persistence
    resource: ../../packages/plugin/src/utils/resolve-persistence.ts
    title: The persist option and VITEST_AGENT_PERSIST
  - id: run-tests
    resource: ../../packages/mcp/src/tools/run-tests.ts
    title: The run_tests input and result
  - id: coverage-command
    resource: ../../packages/cli/src/commands/coverage.ts
    title: vitest-agent coverage check
x-okfit-integrity:
  generated:
    body: ca8f6a114d2f59a8
  verified:
    by: human:spencer
    at: 2026-12-27T06:31:26Z
    content: d7cf8331ccd55cc7
verified:
  - by: human:spencer
    at: 2026-12-04T21:02:51Z
  - by: human:spencer
    at: 2026-12-27T06:31:26Z
---

# Upgrade a consumer from the 6.x family to 7.0

## Trigger

A project installs `@vitest-agent/plugin` 6.x and moves to 7.0. The same
steps apply to a project that installs family packages by name or through
`catalog:vitest-agent`. The 7.0 family is `@vitest-agent/plugin` 7,
`@vitest-agent/mcp` 7, `@vitest-agent/cli` 5 and `@vitest-agent/sdk` 10.
The engine, reporter and ui packages have no breaking change.

A project that never called `AgentPlugin.discover()` skips step 2 and
still does step 3.

## Steps

1. **Record what the old config resolves to.** Do this while plugin 6 is
   still installed. Step 9 compares against it.

   ```bash
   npx vitest list --filesOnly --json=before-files.json
   ```

2. **Eject from `AgentPlugin.discover()`.** Plugin 7 removes
   `AgentPlugin.discover()`, `DiscoverStrategy`, the `discoverStrategy`
   option and every helper behind them. A config that still calls them
   does not load. Update the agent plugin, then run the user-invoked skill
   in Claude Code or GitHub Copilot[^eject-skill]:

   ```text
   /vitest-agent:eject
   ```

   The skill rewrites the config. It writes one `test.projects` entry per
   package that has tests, spreads `AgentPlugin.TAGS` into `test.tags`,
   carries over each `additionalTags`, `configure`, `buildProject` and
   `.addProject()` entry, and removes `discoverStrategy` and the imports
   of removed names. The skill then covers more of this runbook. It tags
   the files (step 3), makes the changes in steps 4, 6 and 7, asks the
   question in step 5, and runs the check in step 9. It does not do
   step 8. A project that never called `AgentPlugin.discover()` can still
   run it for those later steps. Without the agent plugin, do the same by
   hand. The config has this shape:

   ```ts
   import { AgentPlugin } from "@vitest-agent/plugin";
   import { configDefaults, defineConfig } from "vitest/config";

   export default defineConfig({
     plugins: [AgentPlugin()],
     test: {
       projects: [
         {
           extends: true,
           test: {
             name: "@scope/pkg",
             environment: "node",
             include: ["packages/pkg/__test__/**/*.{test,spec}.{ts,tsx,js,jsx}"],
             exclude: [...configDefaults.exclude, "packages/pkg/__test__/{fixtures,snapshots,utils}/**"],
           },
         },
       ],
       tags: [...AgentPlugin.TAGS],
     },
   });
   ```

3. **Tag each file that relied on its filename.** Nothing tags a test by
   its name any more. Add a comment at the top of every `*.e2e.test.*`
   file with `@module-tag e2e`, and of every `*.int.test.*` file with
   `@module-tag int`:

   ```ts
   /**
    * @module-tag e2e
    */
   ```

   Do this before you run anything. An untagged `e2e` file gets Vitest's
   5 s timeout and no retries. `AgentPlugin.TAGS` defines `unit`, `int`
   (60 s) and `e2e` (120 s, 2 retries in CI) and applies them to
   nothing[^tag-presets]. Other files stay untagged. If a script or a CI
   workflow passes `--tags-filter "unit"`, either add `@module-tag unit`
   to those files or change the filter to `"!int && !e2e"`. The eject
   skill covers this step too.

4. **Replace the coverage level presets with numbers.**
   `AgentPlugin.COVERAGE_LEVELS`, `AgentPlugin.COVERAGE_LEVELS_PER_FILE`
   and the `CoverageLevelPreset` type are removed. So are the sdk's
   `CoverageLevel`, `CoverageLevelName`, `CoverageInput`,
   `resolveCoverageInput` and `validateCoverageConfig`. Write
   `coverageTargets` as a plain object:

   ```ts
   AgentPlugin({ coverageTargets: { lines: 80, functions: 80, branches: 75, statements: 80 } })
   ```

   The old levels were `basic` 50 for every metric, `standard` 70 with
   branches 65, `strict` 80 with branches 75, and `full` 90 with branches
   85. A level's `coverageTargets` half held the numbers of the next level
   up. Remove `coverage.thresholds: COVERAGE_LEVELS.<level>.thresholds`.
   `AgentPlugin.COVERAGE_AUTOUPDATE` stays.

5. **Decide whether coverage may fail a run.** In 7.0 coverage below a
   target is its own verdict and never fails the run. A run with passing
   tests exits 0 and prints a line such as `Coverage targets: missed
   (lines 62.5% of 70%). This does not fail the run.` The
   `TARGET_WITHOUT_THRESHOLD` warning is gone, so targets with no
   thresholds is the recommended setup. Choose one:

   - Leave `coverage.thresholds` unset. To fail a CI job on coverage, add
     `vitest-agent coverage check` as its own step after the coverage
     run. It exits 1 on a missed target or a drop below the recorded
     baseline[^coverage-command].
   - Keep a hard gate. Write literal numbers in `coverage.thresholds`. The
     reporter no longer switches that check off on a filtered run, so a
     filtered coverage run in this project fails Vitest's check when its
     slice is below the thresholds. Collect coverage on unfiltered runs.

   A target set below a threshold you did configure is still an error.

6. **Make coverage an opt-in run.** Remove `coverage.enabled: true` from
   the config and keep the provider and excludes. Add `--coverage` to the
   scripts that need coverage:

   ```json
   {
     "test": "vitest run",
     "test:coverage": "vitest run --coverage",
     "ci:coverage": "vitest run --coverage"
   }
   ```

   A config that keeps `enabled: true` still works and collects coverage
   on every shell run. A run without coverage is now recorded. If the
   project set `coverage.enabled: false` to keep a run out of the
   database, set `AgentPlugin({ persist: false })` or
   `VITEST_AGENT_PERSIST=0` instead. They are the only
   switches[^resolve-persistence].

7. **Remove the sidecar and the sdk dispatch entry.**
   `@vitest-agent/sidecar` and its platform packages are retired, and
   nothing replaces them.

   - Remove `@vitest-agent/sidecar` from every manifest.
     `catalog:vitest-agent` no longer serves it, so a manifest that still
     names it with that catalog fails to install.
   - Remove calls to `vitest-agent agent inject-env` and `vitest-agent
     agent sidecar-path`. Update the agent plugin: its bundled
     `attribute-run` hook does the work, and it needs `node` on `PATH`.
   - Remove imports of `@vitest-agent/sdk/dispatch` (`dispatch`,
     `injectEnv`, `exitCodeForTag`, `DispatchIo`, `DispatchResult`,
     `InjectEnvInput`) and of `buildEnvPrefix` and `rewriteBashCommand`
     from the sdk's main entry. `isVitestInvocation` and
     `detectVitestScripts` stay. Code that put environment assignments in
     front of a Vitest command must segment the command with a shell
     parser itself.

8. **Update code and prompts that read a `run_tests` result.** Three
   things changed[^run-tests]:

   - `run_tests` collects coverage only with `coverage: true`. It no
     longer inherits `coverage.enabled` from the config. Pass it on the
     unfiltered run whose coverage `test_coverage` or `file_coverage`
     should answer from.
   - `discoveryLastScannedAt` is gone, with no replacement.
   - `scopedNote` is gone. Read `scope.key` and `scope.repeatable` for
     what the run covered, and `verdicts.coverage` for the judgment
     against targets.

9. **Install and check the config still collects the same tests.**
   Install the new versions, then:

   ```bash
   npx vitest list --filesOnly --json=after-files.json
   npx vitest list --tags-filter="e2e or int" --json=tagged.json
   ```

   Every file and project in `before-files.json` is in
   `after-files.json`. `tagged.json` lists exactly the files tagged in
   step 3. Delete the three JSON files afterwards.

## End state

The upgrade worked when all of these hold:

- `vitest run` loads the config, passes, and collects no coverage.
- `vitest list --tags-filter="e2e or int"` lists every process-spawning
  and integration test file.
- `vitest run --coverage` prints a `Coverage targets:` line, and exits 0
  when the tests pass and no native threshold is set.
- `vitest-agent coverage check` exits 0 after that coverage run, or exits
  1 and names the missed target.
- A search of the repository finds none of `AgentPlugin.discover`,
  `discoverStrategy`, `COVERAGE_LEVELS`, `@vitest-agent/sidecar`,
  `@vitest-agent/sdk/dispatch`, `inject-env`, `discoveryLastScannedAt` or
  `scopedNote`.
- In an agent session, `run_tests` returns `verdicts` and `scope`, and
  `run_tests` with `coverage: true` returns a coverage verdict other than
  `not-evaluated` with reason `no-coverage`.

## Why each step exists

- Steps 2 and 3: [Decision 95](../decisions/95-explicit-projects-authored-tags.md)
- Steps 4 and 5: [Decision 91](../decisions/91-coverage-target-verdict.md),
  [Decision 93](../decisions/93-coverage-per-scope.md) and
  [Decision 94](../decisions/94-coverage-ratchet-and-check.md)
- Step 6: [Decision 96](../decisions/96-coverage-opt-in-run.md)
- Step 7: [Decision 90](../decisions/90-bash-run-attribution.md)
- Step 8: [Decision 92](../decisions/92-run-scope-model.md) and
  [Interface: MCP tools](../interfaces/mcp-tools.md)

[^eject-skill]: `../../plugin/skills/eject/SKILL.md`
[^tag-presets]: `../../packages/plugin/src/utils/tag-presets.ts`
[^resolve-persistence]: `../../packages/plugin/src/utils/resolve-persistence.ts`
[^run-tests]: `../../packages/mcp/src/tools/run-tests.ts`
[^coverage-command]: `../../packages/cli/src/commands/coverage.ts`
