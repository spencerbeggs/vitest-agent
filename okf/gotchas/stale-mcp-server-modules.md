---
type: Gotcha
status: draft
title: A long-running vitest-agent MCP server keeps old modules after a relink or reinstall
description: "After a dependency relink or reinstall at the same path (a file: override, pnpm install after a branch switch, a lockfile regeneration), run_tests in a running MCP server runs stale code or fails every file with Worker forks emitted error and total 0, while a fresh process is green; nothing is broken in the tree, the server must be restarted."
resource: ../../packages/mcp/src/tools/run-tests.ts
tags: [dx, mcp, deps]
stale_after: "2027-04-25T00:00:00Z"
generated:
  by: okfit/claude-code
  at: 2026-12-02T23:18:26Z
sources:
  - id: run-tests
    resource: ../../packages/mcp/src/tools/run-tests.ts
  - id: issue-549
    resource: https://github.com/spencerbeggs/vitest-agent/issues/549
    title: "Dev tooling follow-ups from the interactive CLI kit adoption"
  - id: issue-461
    resource: https://github.com/spencerbeggs/vitest-agent/issues/461
    title: "Detect lockfile regeneration and warn that the running MCP server may be stale"
  - id: pr-460
    resource: https://github.com/spencerbeggs/vitest-agent/pull/460
  - id: install-drift-check-sh
    resource: ../../plugin/hooks/install-drift/check.sh
  - id: server-fingerprint-sh
    resource: ../../plugin/hooks/lib/vitest-agent/server-fingerprint.sh
x-okfit-integrity:
  generated:
    body: 9fc04d052a19b8dd
---

# A long-running vitest-agent MCP server keeps old modules after a relink or reinstall

**What you see.** You relink or reinstall a dependency at the same path —
a `file:` override pointed at a sibling checkout's rebuilt `dist`, a `pnpm
install` after a branch switch, a regenerated lockfile — and the next
`run_tests` call through the vitest-agent MCP server either runs code you
have already replaced or fails every test file with `Worker forks emitted
error` and a total of 0, as if the whole suite were broken. The same
`pnpm vitest run` in a fresh shell is green. The observed forms were
`EnvOverride.readResult is not a function` from a server that had loaded
the previous `@effected/env` while the tree already carried the newer one,
and the all-files `forks` failure on pull request 460.[^issue-549][^pr-460]

**What you will wrongly conclude.** That the relinked dependency, the
branch, or the test suite is broken, and start debugging the tree.

**What is actually true.** Nothing in the tree is wrong. The MCP server is
one long-lived Node process: `run_tests` runs Vitest in-process through
`createVitest`, and Node's module cache keeps every module the server has
already imported — its own `@vitest-agent/*` and `@effected/*` dependency
graph, and the `vitest/node` entry it resolved from the project root — for
the life of the process.[^run-tests] A relink that swaps the files under
those paths changes what a *new* process would load, not what this one
already holds, so the server keeps calling into the old graph: an export
added since the server started "is not a function", and a `vitest/node`
whose pnpm store directory was renamed by a lockfile regeneration spawns
`forks` workers that cannot find their modules. Whether the stale copy
still runs or fails loudly depends only on what moved.

**Remedy.** Restart the server: `/mcp` in Claude Code, or end and reopen
the session. There is no in-process reload. Make the restart a reflex
after any `pnpm install`, `file:` override change, dependency relink, or
branch switch that touches `node_modules`; `vitest-agent db` and the
plugin's hooks are unaffected because each hook call is a fresh CLI
process.

**What the code already catches.** Two guards from issue 461 cover most
forms.[^issue-461] `run_tests` checks, before any side effect, that the
`vitest/node` entry it resolved still exists on disk; when an install
renamed it away it returns `{ kind: "error", reason: "stale-install" }`
naming the missing path and the `/mcp` restart remedy
(`staleInstallMessage`).[^run-tests] The agent plugin warns before that
call is made. Its MCP loader records, just before it `exec`s the server,
the version, realpath and dependency-link checksum of
`@vitest-agent/plugin`, `@vitest-agent/mcp`, `@vitest-agent/engine`,
`vitest` and `vite`, and `install-drift/check.sh` compares that record
with what resolves now after an install-like Bash command and on every
prompt.[^server-fingerprint-sh] When one of those packages moved it warns
the user and the agent once for each distinct change; a restart writes a
fresh record and clears it.[^install-drift-check-sh] The signal is the
server's own install, not the lockfile hash: a lockfile change that moves
none of those packages is silent. The dependency-link checksum also
catches a workspace link that a kit bump repoints, as in this
repository's dogfood setup. What neither guard sees is new contents under an
unchanged path, version and set of links, such as a `file:` override
target rebuilt in place, and Copilot, whose launcher writes no record, gets
no warning; there the restart reflex above is the only remedy.

## Related

- [Module: @vitest-agent/mcp](../modules/mcp.md) — the `run_tests` root
  handling and `vitest/node` resolution the stale check sits in.
- [Decision 51 — The MCP Server Survives Post-Connect Crashes](../decisions/51-the-mcp-server-survives-post-connect-crashes.md)
  — why the server is a long-lived process in the first place.

[^run-tests]: `../../packages/mcp/src/tools/run-tests.ts` (`staleInstallMessage`, `resolveVitestNodeEntry`)
[^issue-549]: <https://github.com/spencerbeggs/vitest-agent/issues/549>
[^issue-461]: <https://github.com/spencerbeggs/vitest-agent/issues/461>
[^pr-460]: <https://github.com/spencerbeggs/vitest-agent/pull/460>
[^install-drift-check-sh]: `../../plugin/hooks/install-drift/check.sh`
[^server-fingerprint-sh]: `../../plugin/hooks/lib/vitest-agent/server-fingerprint.sh`
