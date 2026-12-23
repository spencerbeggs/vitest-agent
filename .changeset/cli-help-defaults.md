---
"@vitest-agent/cli": patch
---

## Bug Fixes

* `--help` shows the default value of each flag that has a fixed one, such as `--tolerance` and `--format`
* An unknown single-dash word such as `-verbose` is a usage error (exit 64). It used to run the short flag it contained and print the version
