# @vitest-agent/ui

## 6.2.10

### Bug Fixes

- A run that errors before any test starts now says that no tests ran and shows the first error with its location, instead of `0/0` totals
- Failing-run output now lists unhandled errors and always includes the counts line
- Multi-line failure messages keep their assertion line, and point to the `test_errors` MCP tool when lines are cut [#897][#897]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 10.0.3 | 10.1.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#897]: https://github.com/spencerbeggs/vitest-agent/pull/897

## 6.2.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | peerDependency | updated | ^0.44.0 | ^0.45.0 |
| @effected/env | peerDependency | updated | ^0.15.0 | ^0.16.0 |
| @effected/glob | peerDependency | updated | ^0.27.0 | ^0.28.0 |
| @effected/walker | peerDependency | updated | ^0.40.0 | ^0.41.0 |

[#885][#885]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#885]: https://github.com/spencerbeggs/vitest-agent/pull/885

## 6.2.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 10.0.2 | 10.0.3 |
| effect | dependency | updated | 4.2.1 | 4.2.2 |
| @effected/cli-kit | peerDependency | updated | ^0.43.0 | ^0.44.0 |
| @effected/walker | peerDependency | updated | ^0.39.0 | ^0.40.0 |

[#879][#879]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#879]: https://github.com/spencerbeggs/vitest-agent/pull/879

## 6.2.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | peerDependency | updated | ^0.42.0 | ^0.43.0 |
| @effected/walker | peerDependency | updated | ^0.38.0 | ^0.39.0 |

[#874][#874]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#874]: https://github.com/spencerbeggs/vitest-agent/pull/874

## 6.2.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 10.0.1 | 10.0.2 |
| @effected/cli-kit | peerDependency | updated | ^0.41.0 | ^0.42.0 |
| @effected/glob | peerDependency | updated | ^0.26.0 | ^0.27.0 |
| @effected/walker | peerDependency | updated | ^0.37.0 | ^0.38.0 |

[#864][#864]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#864]: https://github.com/spencerbeggs/vitest-agent/pull/864

## 6.2.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | peerDependency | updated | ^0.40.0 | ^0.41.0 |
| @effected/glob | peerDependency | updated | ^0.25.0 | ^0.26.0 |
| @effected/walker | peerDependency | updated | ^0.36.0 | ^0.37.0 |

[#852][#852]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#852]: https://github.com/spencerbeggs/vitest-agent/pull/852

## 6.2.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | peerDependency | updated | ^0.39.0 | ^0.40.0 |

[#846][#846]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#846]: https://github.com/spencerbeggs/vitest-agent/pull/846

## 6.2.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 10.0.0 | 10.0.1 |
| effect | dependency | updated | 4.2.0 | 4.2.1 |

[#844][#844]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#844]: https://github.com/spencerbeggs/vitest-agent/pull/844

## 6.2.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | peerDependency | updated | ^0.37.0 | ^0.39.0 |
| @effected/walker | peerDependency | updated | ^0.35.0 | ^0.36.0 |

[#837][#837]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#837]: https://github.com/spencerbeggs/vitest-agent/pull/837

## 6.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | peerDependency | updated | ^0.36.0 | ^0.37.0 |
| @effected/env | peerDependency | updated | ^0.14.0 | ^0.15.0 |
| @effected/glob | peerDependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/walker | peerDependency | updated | ^0.34.0 | ^0.35.0 |

[#835][#835]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#835]: https://github.com/spencerbeggs/vitest-agent/pull/835

## 6.2.0

### Features

#### Reports state the coverage verdict

- The agent output, the stream view, the GitHub Actions log group and the step summary now print coverage against `coverageTargets` as its own line, apart from the test counts. A missed target names each metric with its total and its target.

- The line also appears under a failing run.

- `Coverage: all metrics meet thresholds` prints only when the config sets a native threshold.

- `synthesizeFromAgentReport` and `SynthesizedCoverage` carry the new `targets` and `filesBelowTarget` fields. [#821][#821]

### Bug Fixes

#### The filtered-coverage note no longer says thresholds were skipped

- `formatScopedCoverageNote` returns `Coverage is from a filtered run (2 of 47 test files)`. The earlier text said coverage thresholds were skipped, which is no longer true: Vitest applies its native check to a filtered coverage run.

- A report for a filtered run now lists the threshold violations and glob shortfalls it has, the same as a whole run. [#823][#823]

* The per-project line of the run summary and the tag columns of the live `stream` view now show a lone tag's count when only some of the tests carry it, for example `e2e:4`. A single tag that every test carries is still hidden. Before, a workspace with one tag never showed it, which hid authored tags. [#814][#814]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.3.2 | 10.0.0 |
| @effected/cli-kit | peerDependency | updated | ^0.35.0 | ^0.36.0 |
| @effected/env | peerDependency | updated | ^0.13.0 | ^0.14.0 |

[#820][#820]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#814]: https://github.com/spencerbeggs/vitest-agent/pull/814

[#820]: https://github.com/spencerbeggs/vitest-agent/pull/820

[#821]: https://github.com/spencerbeggs/vitest-agent/pull/821

[#823]: https://github.com/spencerbeggs/vitest-agent/pull/823

## 6.1.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.3.1 | 9.3.2 |
| effect | dependency | updated | 4.1.7 | 4.2.0 |
| @effected/cli-kit | peerDependency | updated | ^0.34.0 | ^0.35.0 |
| @effected/env | peerDependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/glob | peerDependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/walker | peerDependency | updated | ^0.33.0 | ^0.34.0 |

## 6.1.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.3.0 | 9.3.1 |
| @effected/cli-kit | peerDependency | updated | ^0.33.0 | ^0.34.0 |
| @effected/walker | peerDependency | updated | ^0.32.0 | ^0.33.0 |

## 6.1.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.2.2 | 9.3.0 |

## 6.1.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.2.1 | 9.2.2 |
| effect | dependency | updated | 4.1.6 | 4.1.7 |
| @effected/cli-kit | peerDependency | updated | ^0.31.0 | ^0.33.0 |
| @effected/walker | peerDependency | updated | ^0.31.0 | ^0.32.0 |

## 6.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.2.0 | 9.2.1 |
| effect | dependency | updated | 4.1.5 | 4.1.6 |
| @effected/cli-kit | peerDependency | updated | ^0.30.0 | ^0.31.0 |
| @effected/walker | peerDependency | updated | ^0.30.0 | ^0.31.0 |

## 6.1.0

### Features

- Print a `Module cache: on · transform 1.2s (2%) · 14 modules written` line (one per project, prefixed with its name when several report) in the agent and Ink renders and the stream view. The line is left out when no project has data.

* Failure output renders the failed attempt's trace steps as a `Trace:` block under the diff, in both the agent text path and the Ink failure section.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.1.0 | 9.2.0 |

## 6.0.8

### Bug Fixes

- `synthesizeRunEvents` takes each test's error and timeout flag from the attempt that decided its outcome, matching the plugin's live events: a test retried after a timeout and then failing on an assertion is no longer marked as timed out, and a test that passed on a retry carries no error.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.0.5 | 9.1.0 |
| effect | dependency | updated | 4.1.4 | 4.1.5 |

## 6.0.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | peerDependency | updated | ^0.29.0 | ^0.30.0 |
| @effected/glob | peerDependency | updated | ^0.22.0 | ^0.23.0 |
| @effected/walker | peerDependency | updated | ^0.29.0 | ^0.30.0 |

## 6.0.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli-kit | peerDependency | updated | ^0.28.0 | ^0.29.0 |
| @effected/glob | peerDependency | updated | ^0.21.0 | ^0.22.0 |
| @effected/walker | peerDependency | updated | ^0.28.0 | ^0.29.0 |

## 6.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.0.4 | 9.0.5 |
| effect | dependency | updated | 4.1.3 | 4.1.4 |

## 6.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/walker | peerDependency | updated | ^0.27.0 | ^0.28.0 |

## 6.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.0.3 | 9.0.4 |
| effect | dependency | updated | ~4.1.2 | 4.1.3 |
| @effected/cli-kit | peerDependency | updated | ^0.27.1 | ^0.28.0 |
| @effected/env | peerDependency | updated | ^0.11.0 | ^0.12.0 |
| @effected/glob | peerDependency | updated | ^0.20.0 | ^0.21.0 |
| @effected/walker | peerDependency | updated | ^0.26.0 | ^0.27.0 |
| react | peerDependency | updated | ^19.3.1 | ^19.3.0 |

[#701][#701]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#701]: https://github.com/spencerbeggs/vitest-agent/pull/701

## 6.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| react | peerDependency | updated | ^19.3.0 | ^19.3.1 |

[#699][#699]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#699]: https://github.com/spencerbeggs/vitest-agent/pull/699

## 6.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/config-file | peerDependency | removed | ^0.24.0 | — |
| @effected/cli-kit | peerDependency | updated | ^0.26.0 | ^0.27.1 |
| @effected/env | peerDependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/glob | peerDependency | updated | ^0.18.0 | ^0.20.0 |
| @effected/walker | peerDependency | updated | ^0.25.0 | ^0.26.0 |

[#696][#696]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#696]: https://github.com/spencerbeggs/vitest-agent/pull/696

## 6.0.0

### Breaking Changes

- Elements returned by `dispatchInk` and `inkDispatcherTable` must now be drawn under a `UiProvider` from `@effected/cli-kit/ui`. A self-mounted tree already needed one, so only code that renders these elements into its own tree is affected.

### Features

- The Ink components now honour a consumer's token overrides: colours resolve against the theme of the mounted screen instead of the default palette.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/config-file | peerDependency | removed | ^0.24.0 | — |
| @effected/cli-kit | peerDependency | updated | ^0.26.0 | ^0.27.0 |
| @effected/env | peerDependency | updated | ^0.10.0 | ^0.11.0 |
| @effected/glob | peerDependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/walker | peerDependency | updated | ^0.25.0 | ^0.25.1 |

[#690][#690]

### Other

- Deprecated: `inkStyle` and `statusInkStyle` are deprecated. Their signatures and behaviour are unchanged, but they see only the default palette. In a component, use `useStyle` or `Styled` from `@effected/cli-kit/ui`. [#690][#690]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#690]: https://github.com/spencerbeggs/vitest-agent/pull/690

## 5.2.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | peerDependency | removed | ^0.25.0 | — |
| @vitest-agent/sdk | dependency | updated | 9.0.2 | 9.0.3 |
| effect | dependency | updated | ~4.1.1 | ~4.1.2 |
| @effected/config-file | peerDependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/env | peerDependency | updated | ^0.9.0 | ^0.10.0 |
| @effected/glob | peerDependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/walker | peerDependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/cli-kit | peerDependency | added | — | ^0.26.0 |

[#686][#686]

### Maintenance

- Moved onto the `@effected` 0.21 catalog, which renamed the kit libraries this package builds on: `@effected/cli` is now `@effected/cli-kit`, `@effected/mcp` is now `@effected/mcp-kit`, and `@effected/engine` is now `@effected/kit`. Imports changed only. The public API and runtime behavior stay the same. [#686][#686]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#686]: https://github.com/spencerbeggs/vitest-agent/pull/686

## 5.2.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.0.1 | 9.0.2 |
| effect | dependency | updated | ^4.0.7 | ~4.1.1 |
| @effected/cli | peerDependency | updated | ^0.24.0 | ^0.25.0 |
| @effected/config-file | peerDependency | updated | ^0.22.0 | ^0.23.0 |
| @effected/env | peerDependency | updated | ^0.7.0 | ^0.9.0 |
| @effected/glob | peerDependency | updated | ^0.16.0 | ^0.17.0 |
| @effected/walker | peerDependency | updated | ^0.22.0 | ^0.24.0 |

[#683][#683]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#683]: https://github.com/spencerbeggs/vitest-agent/pull/683

## 5.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 9.0.0 | 9.0.1 |
| effect | dependency | updated | ^4.0.6 | ^4.0.7 |
| @effected/cli | peerDependency | updated | ^0.23.0 | ^0.24.0 |
| @effected/env | peerDependency | updated | ^0.6.0 | ^0.7.0 |
| @effected/glob | peerDependency | updated | ^0.15.0 | ^0.16.0 |
| @effected/walker | peerDependency | updated | ^0.21.0 | ^0.22.0 |
| @effected/config-file | peerDependency | added | — | ^0.22.0 |

[#665][#665]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#665]: https://github.com/spencerbeggs/vitest-agent/pull/665

## 5.2.0

### Features

- Exports `formatSuggestedActionLines` as a public helper so reporters can render suggested actions outside the live frame (#544) [#657][#657]

### Bug Fixes

- Projects and coverage tables render with `Doc.table`.
- Column padding uses the kit's `Fmt`, so wide characters are measured by display width and columns stay aligned. [#659][#659]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 8.0.0 | 9.0.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#657]: https://github.com/spencerbeggs/vitest-agent/pull/657

[#659]: https://github.com/spencerbeggs/vitest-agent/pull/659

## 5.1.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | peerDependency | updated | ^0.22.1 | ^0.22.2 |
| @effected/walker | peerDependency | updated | ^0.20.0 | ^0.20.1 |

[#649][#649]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#649]: https://github.com/spencerbeggs/vitest-agent/pull/649

## 5.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | peerDependency | updated | ^0.22.0 | ^0.22.1 |
| @effected/walker | peerDependency | updated | ^0.19.0 | ^0.20.0 |

[#647][#647]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#647]: https://github.com/spencerbeggs/vitest-agent/pull/647

## 5.1.0

### Features

- Dispatcher cells accept `CellOptions.link` to emit file links
- `@vitest-agent/ui/ink` exports `FileLink`, `FileLinkProvider`, `FileLinkProviderProps` and `useFileLink` for Ink renderers
- `formatSuggestedActionLines` renders suggested actions, and the reducer folds console leaks into render state so every cell shows them [#645][#645]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 7.1.0 | 8.0.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#645]: https://github.com/spencerbeggs/vitest-agent/pull/645

## 5.0.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 7.0.5 | 7.1.0 |

## 5.0.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | peerDependency | updated | ^0.20.0 | ^0.22.0 |

[#639][#639]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#639]: https://github.com/spencerbeggs/vitest-agent/pull/639

## 5.0.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 7.0.4 | 7.0.5 |
| effect | dependency | updated | ^4.0.5 | ^4.0.6 |
| @effected/cli | peerDependency | updated | ^0.19.0 | ^0.20.0 |
| @effected/env | peerDependency | updated | ^0.4.0 | ^0.5.0 |
| @effected/glob | peerDependency | updated | ^0.13.0 | ^0.14.0 |
| @effected/walker | peerDependency | updated | ^0.18.0 | ^0.19.0 |

[#634][#634]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#634]: https://github.com/spencerbeggs/vitest-agent/pull/634

## 5.0.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 7.0.3 | 7.0.4 |
| effect | dependency | updated | ^4.0.4 | ^4.0.5 |
| @effected/cli | peerDependency | updated | ^0.18.0 | ^0.19.0 |
| @effected/env | peerDependency | updated | ^0.3.0 | ^0.4.0 |
| @effected/glob | peerDependency | updated | ^0.12.0 | ^0.13.0 |
| @effected/walker | peerDependency | updated | ^0.17.0 | ^0.18.0 |

[#616][#616]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#616]: https://github.com/spencerbeggs/vitest-agent/pull/616

## 5.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 7.0.2 | 7.0.3 |
| effect | dependency | updated | ^4.0.3 | ^4.0.4 |
| @effected/cli | peerDependency | updated | ^0.17.0 | ^0.18.0 |
| @effected/env | peerDependency | updated | ^0.2.0 | ^0.3.0 |
| @effected/glob | peerDependency | updated | ^0.11.0 | ^0.12.0 |
| @effected/walker | peerDependency | updated | ^0.16.0 | ^0.17.0 |

[#610][#610]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#610]: https://github.com/spencerbeggs/vitest-agent/pull/610

## 5.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 7.0.1 | 7.0.2 |
| effect | dependency | updated | 4.0.2 | ^4.0.3 |
| @effected/cli | peerDependency | updated | ^0.16.2 | ^0.17.0 |
| @effected/env | peerDependency | updated | ^0.1.2 | ^0.2.0 |
| @effected/glob | peerDependency | updated | ^0.10.1 | ^0.11.0 |
| @effected/walker | peerDependency | updated | ^0.15.1 | ^0.16.0 |

[#600][#600]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#600]: https://github.com/spencerbeggs/vitest-agent/pull/600

## 5.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 7.0.0 | 7.0.1 |
| effect | dependency | updated | ^4.0.2 | 4.0.2 |
| @effected/cli | peerDependency | updated | ^0.16.1 | ^0.16.2 |
| @effected/env | peerDependency | updated | ^0.1.1 | ^0.1.2 |
| @effected/glob | peerDependency | updated | ^0.10.0 | ^0.10.1 |
| @effected/walker | peerDependency | updated | ^0.15.0 | ^0.15.1 |

[#596][#596]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#596]: https://github.com/spencerbeggs/vitest-agent/pull/596

## 5.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | peerDependency | updated | ^0.16.0 | ^0.16.1 |
| @effected/env | peerDependency | updated | ^0.1.0 | ^0.1.1 |

[#591][#591]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#591]: https://github.com/spencerbeggs/vitest-agent/pull/591

## 5.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | peerDependency | updated | ^0.15.0 | ^0.16.0 |

[#585][#585]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#585]: https://github.com/spencerbeggs/vitest-agent/pull/585

## 5.0.0

### Breaking Changes

- The Ink half of the package moved to a new `@vitest-agent/ui/ink` subpath, so the root entry no longer loads React or Ink.

- Moved to `@vitest-agent/ui/ink`: `StreamApp`, `CountColumns`, `CoverageBlock`, `FailureSection`, `FailuresSection`, `ModuleHeader`, `ProjectRow`, `StatusIcon`, `SuggestedActions`, `TagColumns`, `TestRow`, `TrendLine` (with their `*Props` types), `StatusIconKind`, `DURATION_CELL_WIDTH`, `tagUnion`, `dispatchInk` and `InkCellFn`.

- The root `Cell` type lost its `ink` half. Use the new `inkDispatcherTable[shape][outcome]` from `@vitest-agent/ui/ink` instead; an entry is `undefined` for the one cell with no Ink half (`single-test` x `threshold-violation`).

- `ink` and `react` are now optional peer dependencies, needed only when you import `@vitest-agent/ui/ink`.

### Features

- Supports Ink 8.

- Stray output is now reported. The stray-output note appears in `renderAgent`, `dispatch`, `dispatchInk` and the `StreamApp` live final frame, and the reducer folds `RunFinished.strayOutput` into the render state. [#575][#575]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 6.1.0 | 7.0.0 |
| effect | dependency | updated | ^4.0.0 | ^4.0.2 |
| @effected/cli | peerDependency | updated | ^0.12.0 | ^0.15.0 |
| ink | peerDependency | updated | ^7.1.0 | ^8.0.0 |

[#575][#575]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#575]: https://github.com/spencerbeggs/vitest-agent/pull/575

## 4.1.0

### Features

- The coverage report gains an optional `globShortfalls` field listing each threshold glob whose aggregate coverage (summed covered over total across the files it matches, as Vitest evaluates it) is below its metric numbers, even when every matched file passes an object `perFile`. The agent view lists each shortfall under "Glob aggregates below threshold". The default agent console output (the dispatcher threshold cells) also lists glob aggregate shortfalls and treats them as a threshold outcome, so a run whose only problem is a glob shortfall no longer renders as all-passing. Shortfalls are not persisted to SQLite and are never reported on scoped runs. [#565][#565]

* Added the `SUITE_FAILURE_LABEL` export, the synthetic test name used for a suite-level failure in a module that collected tests. `SUITE_LOAD_FAILURE_LABEL` is unchanged. [#565][#565]

### Bug Fixes

- A project run is no longer mislabeled as a single file. The run shape is now classified on the number of modules that ran (`collectedModules`) rather than the modules that produced events, so a project run where one file fails renders the project headline with `across N files` instead of one file's path carrying the project-wide totals.
- A failing `beforeAll` or `afterAll` hook in a file that loaded and collected tests is no longer reported as "test suite failed to load". It is labeled "test suite failed"; the load label is kept for files that collected nothing (import errors, top-level throws).

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 6.0.0 | 6.1.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#565]: https://github.com/spencerbeggs/vitest-agent/pull/565

## 4.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @effected/cli | peerDependency | updated | ^0.11.0 | ^0.12.0 |

[#563][#563]

### Maintenance

- The unhandled-errors counter now uses the kit's `{ one, other }` plural label. Rendered output is unchanged. [#563][#563]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#563]: https://github.com/spencerbeggs/vitest-agent/pull/563

## 4.0.0

### Breaking Changes

- Removed the unused `RunEventChannel` PubSub module from `@vitest-agent/ui`: `RunEventChannel`, `RunEventChannelLive`, `publish`, `publishAll`, `subscribeRaw`, `accumulateUntilFinished`, `forEachRenderState` and `renderStateStream`. Nothing in the family called them. The plugin owns the run-event `PubSub` on `ReporterKit.runEvents`, and the `stream` live view subscribes to it through `CliUi.live`. A custom reporter subscribes to `ReporterKit.runEvents` directly and folds events with `reduceRenderState`. [#557][#557]

### Refactoring

- `renderAgent` now formats each failure through the dispatcher's shared `formatFailure` helper instead of its own copy. Output is unchanged. [#557][#557]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 5.2.0 | 6.0.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#557]: https://github.com/spencerbeggs/vitest-agent/pull/557

## 3.0.0

### Breaking Changes

- Removed `GlyphSetContext`, `spinnerFrameForTime`, and the `glyphs` prop on `StreamApp`. Glyphs and colors now come from the shared theme.
- `SPINNER_FRAMES` is typed `ReadonlyArray<string>`.
- `@effected/cli`, `@effected/env`, `@effected/glob`, and `@effected/walker` are now peer dependencies.

### Features

- New theme exports built on `@effected/cli`: `VitestAgentStatus`, `VitestAgentTokens`, `inkStyle`, `statusGlyph`, and `statusInkStyle`.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 5.1.3 | 5.2.0 |
| effect | dependency | updated | 4.0.0-rc.118 | ^4.0.0 |
| @effected/cli | peerDependency | added | — | ^0.11.0 |
| @effected/env | peerDependency | added | — | ^0.1.0 |
| @effected/glob | peerDependency | added | — | ^0.10.0 |
| @effected/walker | peerDependency | added | — | ^0.15.0 |

[#539][#539]

### Other

- Rendered output changed: skipped glyphs and pending items are dimmed, regressing trends are yellow, coverage violations show a red `✗`, and durations read like `250ms` and `1m 5s`. [#539][#539]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#539]: https://github.com/spencerbeggs/vitest-agent/pull/539

## 2.5.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 5.1.2 | 5.1.3 |
| effect | dependency | updated | 4.0.0-rc.117 | 4.0.0-rc.118 |

[#514][#514]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#514]: https://github.com/spencerbeggs/vitest-agent/pull/514

## 2.5.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 5.1.1 | 5.1.2 |
| effect | dependency | updated | 4.0.0-rc.116 | 4.0.0-rc.117 |

[#491][#491]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#491]: https://github.com/spencerbeggs/vitest-agent/pull/491

## 2.5.1

### Bug Fixes

- `forEachRenderState` and `renderStateStream` pass the initial render state to `Stream.scan` as a thunk, as Effect rc.116 requires. [#476][#476]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 5.1.0 | 5.1.1 |
| effect | dependency | updated | 4.0.0-rc.115 | 4.0.0-rc.116 |

[#476][#476]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#476]: https://github.com/spencerbeggs/vitest-agent/pull/476

## 2.5.0

### Bug Fixes

- fixes pnpm 12 closure issues

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 5.0.1 | 5.1.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 2.4.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 5.0.0 | 5.0.1 |

## 2.4.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 4.0.0 | 5.0.0 |

## 2.4.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 3.1.2 | 4.0.0 |

## 2.4.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 3.1.1 | 3.1.2 |
| effect | dependency | updated | 4.0.0-rc.112 | 4.0.0-rc.115 |

[#416][#416]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#416]: https://github.com/spencerbeggs/vitest-agent/pull/416

## 2.4.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 3.1.0 | 3.1.1 |

## 2.4.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 3.0.0 | 3.1.0 |

## 2.4.0

### Features

- The `TestAnnotated` and `TestArtifactRecorded` run events now carry the annotation type, source location, and attachment descriptors, matching the wider events the plugin and reporter now emit. Both remain no-ops in the reducer. [#380][#380]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.5.1 | 3.0.0 |

### Maintenance

- Development-time Vitest pin moved to `5.0.0`. Neither package imports
  Vitest at runtime and neither declares a Vitest peer, so there is no
  change to installed behavior. [#380][#380]

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#380]: https://github.com/spencerbeggs/vitest-agent/pull/380

## 2.3.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.5.0 | 2.5.1 |
| effect | dependency | updated | 4.0.0-rc.109 | 4.0.0-rc.112 |

[#377][#377]

### Thanks

Thanks to [@spencerbeggs](https://github.com/apps/spencerbeggs) for their contributions!

[#377]: https://github.com/spencerbeggs/vitest-agent/pull/377

## 2.3.0

### Features

- New `buildProjectSummary(name, counts)` helper builds a `ProjectSummary` from a project's rolled-up counts, including `timeoutCount` only when nonzero (#242).

### Bug Fixes

- `formatProjectRow` and `formatWorkspaceTotal` now render "N timed out" per project and in the workspace total, and mark a project carrying timeouts with the ✗ glyph, so a run with timed-out tests no longer reads as a plain pass or an ordinary failure (#242). [#364][#364]

* `dispatch` and `dispatchInk` now append a "Coverage thresholds skipped: partial run (N of M test files)" note on a scoped run, and `synthesizeFromAgentReport` no longer recomputes threshold violations for a scoped run — thresholds compared against a subset of files were never meaningful (#160).
* `formatBelowTargetTable` no longer truncates file paths; the file column now sizes itself to the longest printed path instead of clipping long paths to a fixed width (#237). [#358][#358]

- A run with unhandled errors is now classified as `some-fail` instead of being reported as passing.
- `renderAgent` and the Ink `StreamApp` now render an "Unhandled errors" section in every run shape, so a process-level unhandled error is no longer invisible in the default reporter output (#240). [#356][#356]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.13 | 2.5.0 |

### Thanks

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#356]: https://github.com/spencerbeggs/vitest-agent/pull/356

[#358]: https://github.com/spencerbeggs/vitest-agent/pull/358

[#364]: https://github.com/spencerbeggs/vitest-agent/pull/364

## 2.2.13

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.12 | 2.4.13 |

## 2.2.12

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.11 | 2.4.12 |

## 2.2.11

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.10 | 2.4.11 |

## 2.2.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.9 | 2.4.10 |

## 2.2.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.8 | 2.4.9 |

## 2.2.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.7 | 2.4.8 |

## 2.2.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.6 | 2.4.7 |

## 2.2.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.5 | 2.4.6 |

## 2.2.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.4 | 2.4.5 |

## 2.2.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.3 | 2.4.4 |

## 2.2.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.2 | 2.4.3 |

## 2.2.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.1 | 2.4.2 |

## 2.2.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.4.0 | 2.4.1 |

## 2.2.0

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.3.1 | 2.4.0 |

### Maintenance

- Bumps all packages to use `effect@rc.109`

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

## 2.1.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.3.0 | 2.3.1 |

## 2.1.3

### Bug Fixes

- A run whose only non-passing signal was one or more timed-out tests was previously classified as all-pass. `classifyOutcome` now routes any `timeoutCount > 0` to `some-fail` (real failures still take precedence), and headers/totals fold "N timed out" into the printed counts wherever they're shown (#224). [#243][#243]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.2.1 | 2.3.0 |

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#243]: https://github.com/spencerbeggs/vitest-agent/pull/243

## 2.1.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.2.0 | 2.2.1 |

## 2.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.1.0 | 2.2.0 |

## 2.1.0

### Features

- New "0 tests collected" warning when a run reports zero passed/failed/skipped/timed-out tests — flags a likely misconfiguration (wrong working directory, a filter that matched nothing, a load-time error) instead of rendering a silent, uninformative pass
- The totals line now appends "across N files" when the collected module count is known

### Bug Fixes

- Module counts ("N modules all-passed") now read from the true collected-module count instead of `moduleOrder.length`, which only tracks failing modules — a fully green report replay no longer misreports as "0 modules all-passed"
- The zero-test guard now accounts for timed-out tests, so a run whose only test timed out no longer prints "0 tests collected" [#223][#223]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.16 | 2.1.0 |

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#223]: https://github.com/spencerbeggs/vitest-agent/pull/223

## 2.0.16

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.15 | 2.0.16 |

## 2.0.15

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.14 | 2.0.15 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | effect | dependency | updated | 4.0.0-beta.101 | 4.0.0-beta.107 | [#219][#219] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#219]: https://github.com/spencerbeggs/vitest-agent/pull/219

## 2.0.14

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.13 | 2.0.14 |

## 2.0.13

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.12 | 2.0.13 |

## 2.0.12

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.11 | 2.0.12 |

## 2.0.11

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.10 | 2.0.11 |

## 2.0.10

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.9 | 2.0.10 |

## 2.0.9

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.8 | 2.0.9 |

## 2.0.8

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.7 | 2.0.8 |

## 2.0.7

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.6 | 2.0.7 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | effect | dependency | updated | 4.0.0-beta.99 | 4.0.0-beta.101 | [#185][#185] Thanks [@spencerbeggs](https://github.com/apps/spencerbeggs)! |

[#185]: https://github.com/spencerbeggs/vitest-agent/pull/185

## 2.0.6

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.5 | 2.0.6 |

## 2.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.4 | 2.0.5 |

## 2.0.4

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.3 | 2.0.4 |

## 2.0.3

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.2 | 2.0.3 |

## 2.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.1 | 2.0.2 |

- | Dependency | Type | Action | From | To |  |
  | --- | --- | --- | --- | --- | --- |
  | effect | dependency | updated | 4.0.0-beta.98 | 4.0.0-beta.99 | Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

## 2.0.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 2.0.0 | 2.0.1 |

## 2.0.0

### Breaking Changes

- ### Effect v4
  `@vitest-agent/ui` now runs on Effect v4 (`effect@4.0.0-beta.98`).
  ### PubSub subscription API
  `subscribeRaw()` now returns `PubSub.Subscription<RunEvent>` instead of `Queue.Dequeue<RunEvent>` — Effect v4 replaces `Queue.take` with `PubSub.take` for pub/sub consumers. `renderStateStream()` no longer requires `Scope.Scope` in its effect context; the scope is now managed internally by `Stream.fromPubSub`.

  `RunEventChannel` is now declared via `Context.Service` instead of `Context.Tag`, and `RunEventChannelLive` uses `Layer.effect` instead of `Layer.scoped`. Consumers of the exported layer are unaffected; anyone constructing the tag shape directly should check `Context.Service`'s API.

### Features

- `synthesizeFromAgentReport` now surfaces suite-level (collection/load) failures in the synthesized event stream: a module that fails to import gets a synthetic failed test (new `SUITE_LOAD_FAILURE_LABEL` export) carrying the import error, so it shows up in the Failures detail instead of being silently dropped.

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.4 | 2.0.0 |

- | Dependency | Type | Action | From | To |  |
  | :-- | :-- | :-- | :-- | :-- | --- |
  | effect | dependency | updated | 3.22.0 | 4.0.0-beta.98 | [#161][#161] Thanks [@spencerbeggs](https://github.com/spencerbeggs)! |

[#161]: https://github.com/spencerbeggs/vitest-agent/pull/161

## 1.1.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.3 | 1.3.4 |

## 1.1.1

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.2 | 1.3.3 |

## 1.1.0

### Features

- The stream console view now aligns every aggregate row into fixed columns: pass/fail/skip/timeout counts render right-aligned in 4-digit cells with dimmed zeros, and durations render right-aligned in a fixed 7-character cell.
- Tag counts render as true columns via the new `TagColumns` component and `tagUnion` helper: every row shows every tag in the view-level union with dimmed zeros, and a view whose union is a single tag shows no tag columns at all. This replaces the old sparse per-row tag suffix.
- The workspace `Total:` line pads its label so its count columns sit directly under the project rows.
- New public exports: `TagColumns`, `TagColumnsProps`, `tagUnion`, and `DURATION_CELL_WIDTH`. [#128][#128]

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.1 | 1.3.2 |

### Patch Changes

Thanks to [@spencerbeggs](https://github.com/spencerbeggs) for their contributions!

[#128]: https://github.com/spencerbeggs/vitest-agent/pull/128

## 1.0.5

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.3.0 | 1.3.1 |

## 1.0.4

### Patch Changes

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.2.0 | 1.3.0 |

## 1.0.3

### Patch Changes

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.1.0 | 1.2.0 |

## 1.0.2

### Dependencies

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.0.1 | 1.1.0 |

- [`3e0cfe3`](https://github.com/spencerbeggs/vitest-agent/commit/3e0cfe38157ef21bfe1d817f557914ce79a43885) \| Dependency \| Type \| Action \| From \| To \|
  \| ------------------ \| ------------- \| ------- \| ------- \| ------ \|
  \| @savvy-web/bundler \| devDependency \| updated \| ^0.11.1 \| ^1.0.1 \|

## 1.0.1

### Patch Changes

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 1.0.0 | 1.0.1 |

## 1.0.0

### Features

- [`e509228`](https://github.com/spencerbeggs/vitest-agent/commit/e5092289c0f64446dddc8ad0abc25856d8d08e97) Initial stable release. Pure rendering-primitives library: the shape-tailored dispatcher matrix, the reducer, the agent and Ink render paths, synthesizers, and the PubSub channel. Knows nothing about the reporter lifecycle.

### Patch Changes

| Dependency | Type | Action | From | To |
| --- | --- | --- | --- | --- |
| @vitest-agent/sdk | dependency | updated | 0.0.0 | 1.0.0 |
