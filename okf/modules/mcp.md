---
type: Module
title: "@vitest-agent/mcp"
description: "The Model Context Protocol server (vitest-agent-mcp bin) exposing the action-keyed tool surface to LLM agents over stdio, built on Effect's native McpServer with no MCP SDK, tRPC, or zod."
x-okfit-kind: package
x-okfit-layer: L4
resource: ../../packages/mcp
status: stable
tags:
  - architecture
  - effect
  - mcp
  - tdd
  - observability
generated:
  by: okfit/claude-code
  at: 2026-12-31T18:48:10Z
x-okfit-integrity:
  generated:
    body: 94c6052ffe60efd0
---

# @vitest-agent/mcp

## Purpose

`@vitest-agent/mcp` is the Model Context Protocol server exposing the
action-keyed tool surface to LLM agents over stdio (the `vitest-agent-mcp`
bin). It is built on Effect's native `McpServer`
(`effect/ai`) through the `@effected/mcp-kit` front-end kit[^server-ts]:
the 31 tools (24 `Tool.make`, seven union-parameter `Tool.dynamic`) are
assembled into one `Toolkit`, registered strict-by-default with
`McpToolkit.layer`, and served alongside six framing-only prompts as a
single Effect `Layer` over `McpStdio.layer`. There is no MCP SDK, no tRPC, and no zod — the wire
protocol, JSON Schema generation, and input validation all come from
`effect`.

A separate package from `@vitest-agent/cli` for module-boundary reasons and
so the MCP tool surface can evolve on its own release cadence, not for
install-cost reasons: `@vitest-agent/plugin` declares `@vitest-agent/mcp` as
an exact-pinned regular `dependency` and ships the `vitest-agent-mcp` bin
itself as a shim over `@vitest-agent/mcp/main`, so every plugin
consumer installs it whether or not they run Claude Code — an MCP server
that is downloaded but never started costs a non-Claude-Code user only a
download.

## Boundary

Rank 4 in the workspace's ranked layering. Its only workspace runtime
dependencies are `@vitest-agent/engine` and `@vitest-agent/sdk`; it never
imports `@vitest-agent/cli` — the two front ends never import each other —
nor `@vitest-agent/plugin`, `@vitest-agent/reporter`, or `@vitest-agent/ui`.
`packages/mcp/__test__/boundaries.test.ts` enforces the contract with
`@effected/workspaces/testing`'s `SourceBoundary.scan` over every `.ts`
file under `src/`, after asserting `SourceBoundary.verifyFixtures()` as a
positive control[^boundaries-test]:

- **Forbidden imports.** `@vitest-agent/cli`, `@vitest-agent/plugin`,
  `@vitest-agent/reporter`, `@vitest-agent/ui`, and the three retired
  dependencies this package replaced — `@modelcontextprotocol/sdk`,
  `@trpc/server`, `zod` — may not appear anywhere under `src/`.
- **`process` allowlist.** Only `main.ts` and `tools/run-tests.ts` may
  reference `process`; `version.ts`'s `process.env.__PACKAGE_VERSION__`
  build-time literal is exempt, and its user list is pinned to exactly
  `["version.ts"]`. `run-tests.ts` is on the allowlist because it
  mutates `process.env.VITEST_AGENT_*` on the in-process Vitest run so the
  reporter attributes it to the active agent, and points `process.cwd()`
  at the validated project root for the run's duration — see *MCP boot
  context recovery* and *`run_tests` root handling* below. Every other tool reaches ambient input through
  `McpSession`, never `process.env`; `McpSession.layerTest({ cwd, … })`
  requires an explicit `cwd` for the same reason.
- **stdout stays clean.** stdout is the JSON-RPC wire, so no file may
  call a `console` stdout method, and only `tools/run-tests.ts` may write
  to stdout (its per-run stdout sink).

See [Package Boundaries](../invariants/package-boundaries.md) for the
invariant this test enforces across every package, not only this one.

## Public surface

Two entry points: `.` (the side-effect-free programmatic barrel —
`ServerLayer` / `SERVER_INSTRUCTIONS`, `Kit` / `toolHandlers` /
`ToolsLayer`, `McpSession` and its ref helpers, `PromptsLayer`,
`ToolRefusal`, the `Remediation` / `TddErrorEnvelope`
types, the `@deprecated` no-op `RenderText`, every tool's input and result
schemas, and `CURRENT_MCP_VERSION`) and `./main` (the assembled
program that owns the process, published so the plugin's carrier bin can
ship the same function). `index.ts` never imports `main.ts`, so a library
consumer's import graph never pulls in the process-owning module.

## Key files

- `src/bin.ts` — the published shim: `#!/usr/bin/env node`, `void main()`,
  nothing else.
- `src/main.ts` — the assembled program that owns the process:
  `main(options?)` with an optional `distribution`, crash guards,
  `projectDir` / `dbPath` resolution, boot-time session recovery,
  `PlatformLive` (engine), `NodeStdio`, `NodeRuntime.runMain` over
  `McpStdio.launch`.
- `src/server.ts` — `ServerLayer({ version })` and `SERVER_INSTRUCTIONS`[^server-ts].
- `src/toolkit.ts` — `Kit = Toolkit.make(<31 tools>)`;
  `makeToolHandlers(store)`, the handler record with the four write tools
  wrapped once through `replayWith(store)`; `toolHandlers =
  Effect.map(makeReplayStore, makeToolHandlers)`; and
  `ToolsLayer = Kit.toLayer(toolHandlers)`.
- `src/session.ts` — the `McpSession` service and its ref
  constructors[^session-ts].
- `src/replay.ts` — idempotent replay for the four write tools: the
  per-tool replay-key functions, `makeReplayStore` (a `ToolReplayStore`
  over `DataReader` / `DataStore`), `replayWith(store)`, which wraps a
  handler in `@effected/mcp-kit`'s `ToolReplay.wrap` over an already-built
  store.
- `src/annotations.ts` — `RenderText`, a `@deprecated` no-op annotation
  nothing reads any more; kept exported until the next major.
- `src/tools/` — one file per tool (31) plus the private helpers
  `_tdd-error-envelope.ts`, `_project-groups.ts`, `_resolve-project.ts`
  and `_coverage-freshness.ts`; the union-tool,
  object-rooted-output and refusal helpers come from `@effected/mcp-kit`
  (`McpToolkit.unionTool` / `unionHandler`, `ToolOutputSchema.objectRooted`,
  `ToolRefusal`) — see
  [MCP Tools](../interfaces/mcp-tools.md) for the full tool table.
- `src/prompts/` — `layer.ts` (`PromptsLayer`) plus one pure factory per
  prompt.
- `src/utils/` — `safe-format-fatal-error.ts`, `replay-marker.ts`.
- `src/version.ts` — `CURRENT_MCP_VERSION`.

## Process boundary and server bootstrap (`main.ts`)

`main.ts` carries one runtime static import — `McpGuard` from the
dependency-free `@effected/mcp-kit/guard` — and `main(options)` is
`McpGuard.run({ label: "vitest-agent-mcp", host: process, policy: {
onUncaught: "exitBeforeConnect", onRejection: "log" }, injectCrash, load
})`[^main-ts]. The guard registers the `unhandledRejection` /
`uncaughtException` process handlers before it calls `load`, and `load`
`await import(...)`s every other module (`effect`, `@effect/platform-node`,
`@vitest-agent/engine`, `./session.js`, `./server.js`, `./version.js`), so a
throw during evaluation of the server graph is still reported on stderr
instead of crashing silently — this is the one sanctioned dynamic-import
site in the family. A `load` rejection — an import, `dbPath` resolution —
exits 1 with `vitest-agent-mcp: startup failed: …` whatever the policy;
left to the `unhandledRejection` guard the event loop would drain to exit
0 with no server listening.

Boot order inside `load`[^main-ts]: resolve `projectDir` via
`resolveProjectDir({ env, cwd: process.cwd() })` (precedence
`VITEST_AGENT_PROJECT_DIR` → `VITEST_AGENT_REPORTER_PROJECT_DIR` →
`CLAUDE_PROJECT_DIR` → cwd; the agent plugin's loader sets
`VITEST_AGENT_REPORTER_PROJECT_DIR` because Claude Code does not reliably
propagate `CLAUDE_PROJECT_DIR` to MCP subprocesses, so that fallback must
stay), resolve `dbPath` via `resolveDataPath` under
`PathResolutionLive(projectDir)` + `NodeServices.layer` (a failure here must
not start the server — it exits 1 so the loader can print install
instructions), build `McpSession.layer` with the recovered boot context,
build `Main = ServerLayer({ version }).pipe(Layer.provide(Session),
Layer.provide(PlatformLive(...)), Layer.provide(<CurrentDistribution>),
Layer.provide(NodeStdio.layer))` — `CurrentDistribution` (from
`@effected/kit`) carries the launching carrier's identity for `ping`,
`none` on a direct install — and return `{ layer: Main, runMain:
NodeRuntime.runMain, format: safeFormatFatalError }`. The guard launches
`Main` under `runMain(McpStdio.launch(...), { teardown: McpStdio.teardown
})` and itself tracks when the server is serving, which is what
`exitBeforeConnect` keys off. `McpStdio.launch` provides `LogToStderr`
around the whole launch and reports a launch failure on stderr itself (so
it never lands on the wire), and `McpStdio.teardown` maps stdin EOF — an
interrupt-only exit, the ordinary end of every session — to exit 0
instead of 130. No `process.exit` call is needed on that path: with
SQLite and the protocol scoped under `Main`, the process exits within a
fraction of a second of stdin EOF.

## `ServerLayer` (`server.ts`)

`ServerLayer({ version })` is `McpStdio.layer({ name: "vitest-agent",
version, description, instructions, registrations })`, where
`registrations` is `Layer.mergeAll(McpToolkit.layer(Kit).pipe(
Layer.provide(ToolsLayer)), PromptsLayer)` with a request-services
middleware's `.layer` provided to it[^server-ts]. Passing the bundle as
`registrations`, rather than providing the transport to it, is what makes
every tool and prompt register before the first request is read, with any
build-time log on stderr. Its output is what `McpStdio.layer` returns,
`McpServer.McpServer | McpServer.McpRequest<"Requires", Scope.Scope>` —
not `never`, and not `McpServerClient`. The test harness still merges a
test's extra toolkit layers beside `ServerLayer` (`extraLayers` in
`__test__/utils/harness.ts`); they reach the same registry through the
shared memo map, and the `server-layer` and `server-protocols` suites pin
that they are served. Its input `R`
is declared by hand: `PlatformServices | McpSession | DataReader |
DataStore | ProjectDiscovery`.

**Request services.** Under Effect 4.1 a tool's declared `dependencies`
(and a prompt's services) are per-request `McpServer.McpRequest<"Requires",
S>` requirements, which `Layer.provide` does not discharge; only MCP
middleware does. `server.ts` builds that middleware as `RequestServices =
McpServer.middleware<{ provides: McpSession | DataReader | DataStore |
McpServer.McpServer }>()(…)` in its Effect form: when the layer is built it
reads those four services once with `Effect.context`, then
`Effect.provideContext`s the same context into every request. Every one of
them is fixed for the life of the server, so a per-request lookup would buy
nothing; `McpServer` comes from the transport and is there for
`tdd_progress_push`'s `notifications/message` frame. A new tool that
declares a service outside that `provides` union is unsatisfied until the
service is added to it (and to `ServerLayer`'s `R`). Four facts are
load-bearing:

- **`McpStdio.protocols` order is load-bearing** — `[v2026_07_28,
  v2025_11_25, v2025_06_18]`. `2026-07-28` is the stateless revision
  (SEP-2575): no `initialize`, no session; a client discovers with
  `server/discover` and every request carries
  `params._meta["io.modelcontextprotocol/protocolVersion"]`, and every
  result (including `tools/call`) comes back wrapped in the stateless
  frame (`_meta["io.modelcontextprotocol/serverInfo"]`, `resultType:
  "complete"`, …). Effect's runtime routes a request carrying that
  `_meta` to its adapter, matches `initialize` against the stateful
  adapters only, and sends anything else with no session to the first
  protocol, so the stateless adapter is listed first. The two stateful
  adapters must stay: every shipping client (Claude Code's default stdio
  session, Copilot, Cursor, the Inspector) opens with `initialize`, which
  a server offering only `2026-07-28` answers with `METHOD_NOT_FOUND`.
  Measured with Claude Code 2.1.278: the default and
  `MCP_PROTOCOL_NEGOTIATION=legacy` open `initialize` on `2025-11-25`;
  `MCP_PROTOCOL_NEGOTIATION=auto` opens `server/discover` then
  `subscriptions/listen` on `2026-07-28`. `server/discover` advertises
  every listed adapter in `supportedVersions`.
- **Every log line goes to stderr.** Effect's default logger writes to
  stdout, and stdout is the JSON-RPC wire. `McpStdio.layer` provides
  `Logger.LogToStderr` to everything it provides, and `McpStdio.launch`
  provides it around the whole launch; it also answers a malformed stdin
  line itself instead of wedging core's decoder.
- **`instructions` is the agent-facing orientation.** `server.ts` exports
  `SERVER_INSTRUCTIONS` — what the server is for, call `help` first, the
  strict-input rule, read `structuredContent` for every field, how an
  expected domain error (an `ok: false` success-shaped envelope) differs
  from an `isError` result, and what an `isError` text means — and passes
  it as `instructions`. It surfaces in both the `initialize` result and
  the `server/discover` result. `serverInfo.description` is just the
  one-line human summary. `websiteUrl` stays unset on purpose until the
  site launches.
- **`cacheHints` hold for a server's lifetime.** The toolkit and prompts
  never change while a server runs, so `server.ts` sets a 1-hour private
  hint for `tools` and `prompts`. Only the stateless `2026-07-28` revision
  carries these hints.

## Strict tool registration

Every served `inputSchema` is strict, at every object level, and no tool
registers through `McpServer.toolkit` (Effect's default decode is
`onExcessProperty: "ignore"`, which strips a misspelled filter and runs a
*wider* query while reporting success). Two routes:

- **The 24 `Tool.make` tools** go through `McpToolkit.layer(Kit)`, strict
  `"all"` by default whatever a tool's `Tool.Strict` annotation says. It
  serves Effect's strict document made object-rooted, and core decodes
  with `onExcessProperty: "error"` and `errors: "all"`, so every excess
  key, missing key, and wrong type lands in one `InvalidParams`, each at
  its path. The kit appends one `Accepted params at <path>: …` line per
  level that had an unknown key.
- **The seven action-keyed tools** (`inventory`, `test`, `note`,
  `hypothesis`, `tdd_task`, `tdd_goal`, `tdd_behavior`) are
  `Tool.dynamic`, because core dies at registration on a union
  `parameters` schema. `McpToolkit.unionTool` serves Effect's strict
  document for the union, reshaped to `type: "object"` + `oneOf` +
  `x-discriminator`; the served input schemas are byte-identical to the
  pre-kit ones (pinned by `union-tools-wire.test.ts`). Core never
  re-decodes a dynamic tool, so `McpToolkit.unionHandler` decodes the
  matched branch with `onExcessProperty: "error"` and `errors: "all"`
  inside the handler and appends the same accepted-params lines; invalid
  params therefore answer exactly as they do for a
  `Tool.make` tool (JSON-RPC `-32602` on `2025-06-18`, an `isError` result
  on the newer revisions).

Every tool serves an object-rooted `outputSchema`: a success union is
wrapped in `ToolOutputSchema.objectRooted` (`@effected/mcp-kit`), which adds `type: "object"` beside its
`anyOf` (issue 489).

**Failures.** Every successful result carries the encoded object in
`structuredContent`; Claude Code forwards only `structuredContent` to the
model when a result carries it (Effect-TS/effect#8316), so no tool
renders a text channel of its own. A declared `Error`-shaped failure is
sent as `isError` with its message as the only text and no
`structuredContent`. An undeclared failure or defect becomes core's
scrubbed text, `Tool execution failed due to an internal server error.`,
with the cause logged on stderr. A failure the agent must act on
therefore belongs either in the success shape (`ok: false` / `kind:
"error"`) or in a declared `ToolRefusal` (`@effected/mcp-kit`) built with
`ToolRefusal.refuse(reason, remediation)`: `ToolFailure.message` folds the `@effected/kit`
`Remediation` into the message. `hypothesis` (unknown `tddTaskId` /
`sessionId` / hypothesis id, no session) and `tdd_task` `start` (unknown
`sessionId` / `chatId`, neither supplied, blank `runId`) refuse this way,
pinned in `tools-write.test.ts`.
`test_errors`, `test_history` and `test_trends` refuse an omitted
`project` they cannot resolve: `resolveProject`
(`tools/_resolve-project.ts`, issue 873) answers the only recorded project,
and with several or none it refuses rather than guess.
`run_tests` returns an unsafe file, project or tag argument as `{ kind:
"error", message }`. See [Strict MCP Tool
Inputs](../decisions/50-strict-mcp-tool-inputs.md), [Strict Tool
Inputs](../invariants/strict-tool-inputs.md), and [Decision 72: Adopt the
Effected Front-End Kit](../decisions/72-adopt-the-effected-front-end-kit.md).

## Tools and the toolkit

`toolkit.ts` is the single source of truth for the served tool list:
`Kit = Toolkit.make(...)` over the 31 tools, `makeToolHandlers(store)`
(whose record must `satisfies Toolkit.HandlersFrom<typeof Kit.tools>` — a
tool without a handler, or a handler without a tool, is a compile error),
`toolHandlers = Effect.map(makeReplayStore, makeToolHandlers)` (an Effect,
not a plain record), and `ToolsLayer = Kit.toLayer(toolHandlers)`, the
effect form of `toLayer`, so `DataReader` / `DataStore` are read once when
the handlers layer is built and `ToolsLayer` requires both. Each tool declares its Effect
service dependencies (`McpSession`, `DataReader`, …) as `dependencies`;
those become per-request requirements that `ServerLayer`'s
request-services middleware meets (see `ServerLayer` above), not
`Layer.provide`. Adding a tool that needs a service the middleware does
not yet provide means widening the middleware's `provides` union too. The full grouped tool table — meta, read-only queries,
action-keyed consolidated families, standalone TDD tools, agent
registration, triage/wrapup, and the `run_tests` mutation — belongs to
[MCP Tools](../interfaces/mcp-tools.md), written from the consumer's side.

## `McpSession`

The one per-process service tool handlers read for `cwd` and the host
session[^session-ts]:

```ts
class McpSession extends Context.Service<McpSession, {
  readonly cwd: string;
  readonly currentSessionId: CurrentSessionIdRef;
  readonly sessionContext: SessionContextRef;
}>()("@vitest-agent/mcp/McpSession")
```

`McpSession.layer({ cwd, initialSessionId, initialContext, recover? })` is
built once in `main.ts`; `McpSession.layerTest({ cwd, ...overrides })` is
the test form and requires `cwd` because the module is process-free. The
`SessionContext` type is declared in the engine's `programs/session-env.ts`
and re-exported here so the MCP barrel keeps its own public name.

## TDD error envelope

`tools/_tdd-error-envelope.ts` catches the five tagged TDD errors (from
`@vitest-agent/sdk`'s `TddErrors`) at the MCP boundary through
`@effected/mcp-kit`'s `ToolOutcome`: each error is a `ToolOutcome.error`
schema, each CRUD tool's success schema is `ToolOutcome.envelope(success,
errors, { identifier: "TddErrorEnvelope", description })`, and the handler
catches with `ToolOutcome.catchAsEnvelope`. Every success member carries
`ok: true`, `get` included (issue 838), and `tddEnvelope`'s parameter type
rejects one that does not. The errors surface as
success-shape `{ ok: false, error: { _tag, ..., remediation: { hint,
suggestedTool, suggestedArgs } } }` responses — the remediation is
`@effected/kit`'s `Remediation`, the one remediation shape this package
serves — matching the `tdd_phase_transition_request` `{ accepted: false,
denialReason, remediation }` precedent (which maps the SDK validator's
`humanHint` to `hint` on the wire). Domain errors with remediation hints
come through the success-shape envelope so the agent's tool-result
handling stays uniform; an unexpected defect reaches the agent only as
core's generic internal-error text.

## Idempotent replay

`replay.ts`'s `replayWith(store)({ tool, success, key })(handler)` wraps a
write tool's handler in `@effected/mcp-kit`'s `ToolReplay.wrap` over an
already-built `ToolReplayStore`, so the wrapped handler requires exactly
what the bare one did. `toolkit.ts`'s `makeToolHandlers(store)` applies it
once to `hypothesis`, `tdd_task`, `tdd_goal` and `tdd_behavior`, and
`toolHandlers` builds the store once with `makeReplayStore` when the
handlers layer is built (`@effected/mcp-kit`'s `ToolReplay` guidance for a
server: read the store at build, never per call). Wrapping at build also
means the replay codec is derived once and `wrap`'s wiring check (a `:` in
the tool name) fails the server build instead of the first call. Each
tool's key function (`hypothesisReplayKey`,
`tddTaskReplayKey`, `tddGoalReplayKey`, `tddBehaviorReplayKey`) reads the
already-decoded params and answers `Option.none()` for an action that is
not replayable. `ToolReplay` forms a `<tool>:<key>` store key;
`makeReplayStore` splits it back into the `mcp_idempotent_responses`
table's `(procedure_path, key)` pair, so rows written before `ToolReplay`
keep replaying, and reads and writes go through
`DataReader.findIdempotentResponse` and
`DataStore.recordIdempotentResponse`. A hit returns the stored first
result marked `_idempotentReplay: true`, which each replayable success
member declares through `IdempotentReplayMarker` (`utils/replay-marker.ts`)
or the wire encoder would drop it. A store fault on `get` or `set` is a
miss or a skipped write, never a tool failure, because a cache problem
must not fail a tool whose write may already have succeeded.
`recordIdempotentResponse` is an upsert, so a corrupt row that reads as a
miss is replaced by the re-run's result instead of staying a permanent
miss (issue #423).

The replayed mutation surfaces are `hypothesis`'s `validate` action, `tdd_task`'s `start` / `end` actions, and the `create`
actions inside `tdd_goal` and `tdd_behavior`. `tdd_phase_transition_request`
is deliberately excluded: the accept/deny is a deterministic function of
artifact-log state at the moment of the request, and caching a denial would
replay it against changed state at a later call — the validator is itself
the source of idempotency, a pure function of database state plus the
cited artifact id. `hypothesis`'s `record` action is excluded too: it is an
append-only observation whose binding session is resolved server-side (see
*Hypothesis session binding*), leaving no safe per-call discriminator.
`update` / `delete` / `get` / `list` actions are excluded across the board
— state-dependent reads and intentional state transitions cannot be cached
without inverting the caller's expectation, and destructive ops are guarded
at the hook and permission-prompt layer instead.

## Progress push (`tdd_progress_push`)

Validates the payload against the `ChannelEvent` discriminated union from
`@vitest-agent/sdk`, then for behavior-scoped events resolves `goalId` and
`sessionId` **server-side** from `behaviorId` (via
`DataReader.resolveGoalIdForBehavior` and the goals → sessions FK) so a
stale orchestrator context cannot push the wrong tree coordinates.
Resolution is best-effort and every path returns `{ ok: true }`. Effect's
`McpServer` has no custom-notification surface, so the event is emitted
through the standard `server.notifications["notifications/message"]({
level: "info", logger: "vitest-agent/channel", data })` frame inside
`Effect.ignore` — a logging-message notification broadcast to every
initialized client, not a bespoke channel method.

## Crash resilience

Two independent layers address two different failure modes, and neither
substitutes for the other. **Process-level guards (`main.ts`)** are `McpGuard.run`'s,
registered before any other module is evaluated, under the policy `{
onUncaught: "exitBeforeConnect", onRejection: "log" }`: an unhandled
rejection is logged to stderr and the server stays alive; an uncaught
exception is logged and exits 1 only while the server is not yet serving.
The test-only `VITEST_AGENT_MCP_TEST_INJECT_CRASH` (`<at>:<kind>`, `at` =
`load` or `connected`, a bare `<kind>` meaning `connected`) maps to the
guard's `injectCrash`, whose stderr message is prefixed `[injected]`;
`bin-crash-resilience.e2e.test.ts` proves both the post-connect survival
and the pre-connect exit against the built bin. Under Node, an unhandled promise
rejection anywhere outside a tool call's own await chain otherwise kills
the process, silently deregistering every tool mid-session with no recovery
path. Surviving after connect is acceptable because this process holds no
long-lived mutable state outside SQLite's own transactions — every
`DataStore` / `DataReader` call is self-contained — so a throw that escapes
even the per-call catch at the tool-call boundary cannot leave the *next* call's
bookkeeping half-mutated. **The crash handler must not itself be
crashable**: the guard formats through `safeFormatFatalError`, which
try/catches the core's `formatFatalError` and falls back to a constant,
because that formatter introspects the value it is handed and every
introspection point is hijackable by a `Proxy` trap that throws — and a
throw inside an `uncaughtException` handler is fatal with no second chance.
**The tool-call boundary** is defense in depth, not the primary fix: a
throw or defect *inside* a tool call is caught by core's
`registerToolkit` (reached through `McpToolkit.layer`) and returned as the
scrubbed `isError` text, with the cause logged on stderr. See
[The MCP Server Survives Post-Connect Crashes](../decisions/51-the-mcp-server-survives-post-connect-crashes.md)
and [Decision 73](../decisions/73-adoption-helpers-live-in-the-kit.md).

## Hypothesis session binding

`hypothesis`'s `record` action resolves its binding session server-side
rather than trusting a caller-guessed `sessionId`, in precedence order:
`tddTaskId` (preferred and deterministic — resolved via
`DataReader.getSessionByTddTaskId`; an unknown id is a hard typed failure,
not a silent misattribution), the recovered host context (the main
session, or the active un-ended subagent child when one exists), then a
caller-supplied `sessionId` honored only when no host context was
recovered (dev / test paths). `tddTaskId` accepts a number or a numeric
string (`Schema.Union([Finite, FiniteFromString])`) because LLM callers
routinely stringify numeric tool inputs — the one field in the surface that
still coerces a string, and deliberately `FiniteFromString` rather than
`NumberFromString` so a genuinely non-numeric string still fails validation
instead of coercing to `NaN`. The `validate` action's `validatedAt` is
optional; the server stamps the current time when it is omitted.

## Phase-transition guards and auto-resolve

`tdd_phase_transition_request` is the headline TDD write; `goalId` is
required. The MCP layer wraps the pure `validatePhaseTransition` function
from the SDK with a goal status check, a behavior-membership check (both
run before the D2 binding-rule validator), and the evidence-binding rules
applied via the pure validator; the tool threads the open phase row's id
into the validator's context so the artifact-binding window check can
compare it against the cited artifact's own `phase_id`. On accept with a
`behaviorId`, the server auto-promotes the behavior `pending →
in_progress` in the same SQL transaction as writing the phase row, so the
phase ledger and behavior status never desync. When `citedArtifactId` is
omitted, the tool auto-resolves the most recent matching artifact for the
required-evidence rule of the target phase, scoped by `behaviorId` only for
the transitions where the validator enforces a behavior match. See
[TDD Phase-Transition Evidence Binding](../decisions/d11-tdd-phase-transition-evidence-binding.md)
and [Phase Transition Is Not Idempotent](../gotchas/phase-transition-not-idempotent.md).

## Project handling and history narrowing

The `inventory` tool's `module` / `suite` / `session_list` modes and the
`test` tool's `list` / `for_tag` modes enumerate every project from
`DataReader.getRunsByProject()` when `project` is unspecified, grouping
output under per-project headers — real multi-project Vitest configs have
no literal `"default"` project to fall back to. `test_history` accepts
optional `testName`, `modulePath`, and `limit`, pushed down to
`DataReader.getHistory`'s `HistoryQueryOptions` as SQL predicates rather
than filtered client-side; the narrowing scopes the whole response, not
just the history array — `getFlaky` and `getPersistentFailures` take the
same values, so `hasData` is a statement about the requested scope, not the
whole project. `limit` is validated as a positive integer, because a bare
numeric field previously let `0` / negative / fractional values flow
straight into the window query and return an empty history
indistinguishable from "this test has never run." Because every worktree
of a repository shares one `data.db`, `test_history` also narrows by
checkout (issue #769): `resolveWorktree` takes an explicit `worktree`
input (`"all"` means none), else runs `@effected/git`'s `Git.repoRoot` on
the hook-injected `_callerCwd`, the physical path the reporter's
`RunContextLive` records; any git failure, or no caller directory, reads
every checkout rather than guessing. The root becomes `worktreeDir` on all
three reads. `maxTests` (default `DEFAULT_MAX_TESTS`, 50) caps
`getHistory`'s tests, since a project-only call returned about 460 KB on a
large repository, and the result reports `worktree`, `totalTests` and
`truncated`. `test_history` also takes a `scope` key (issue #802): it
becomes `HistoryQueryOptions.scopeKey`, keeping only repeatable runs of
that scope in `history` and `recovered`, and the result echoes it as
`scope` and lists `scopes[]` from `DataReader.getRunScopes`. Its `ci`
block (issue #810) comes from `DataReader.getImportedHistory(project, {
origin: "ci", … })` with the same `testName` / `modulePath` / `scope` /
`maxTests`, and is `null` when the project has no imported CI run. Its
`failedInLatestRun` counts every record of the newest CI run (same
provider, run id and attempt), so all legs of a matrix count. The `ci`
block is experimental in 7.0. `test_status`
entries carry the latest run's `scope` from
`ProjectRunSummary.scope`. A test's `fullName` is
not file-qualified, so two modules can declare the same name: `test({
action: "get" })` refuses to guess an ambiguous `fullName` given without
`modulePath` and answers `ambiguous: true` with the matching
`candidateModules[]` instead.

## Tag filtering and annotations/artifacts

`run_tests`, `inventory`, and `test` surface Vitest's native tags (the way
agents target test subsets) via input/output variants rather than a new
top-level tool. `run_tests`'s `tags` input carries a `TagFilter` struct
(`all` / `any` / `none`, ANDed together and with `project` / `files`); the
pure `composeTagExpression` helper flattens it to Vitest's `tagsFilter`
expression — `"int and slow"` for `all`, `"(unit or int)"` for an `any`
with two or more entries, `"not slow and not flaky"` for `none`, the three
joined by ` and `, and `null` when every sub-filter is empty.
`sanitizeTestArgs` covers tag values with the same `FORBIDDEN_CHARS` regex
it applies to `files` and `project`. The `kind: "no-match"` result variant
is emitted after `vitest.start` when `testModules.length === 0` and
`unhandledErrors.length === 0` and any filter (`files`, `project`, or
`tags`) was supplied — detection is filter-driven, not result-driven, and
`passWithNoTests` policy never reshapes the discriminator; the variant
carries the resolved `project` / `files` / `tags` plus the composed
`resolvedExpression` string verbatim so the agent can decide whether to
broaden the filter or treat the empty set as a finding. `RunTestsOk.scope`
is the positive counterpart, echoing the resolved `{ project, files, tags
}` on success. The former `scopedNote` field is gone (issue #807): a
filtered run's coverage verdict is `not-evaluated` with reason `scoped`,
and the rendered report carries the scoped-coverage note. `passWithNoTests` has no `AgentPluginOptions`
field: the plugin reads Vitest's native `test.passWithNoTests` from the
resolved config at `configureVitest` time and threads it onto
`ResolvedReporterConfig.passWithNoTests`; `run_tests`'s per-call
`passWithNoTests` override wins for that invocation only.
`test({ action: "annotations" | "artifacts" })` surfaces
Vitest 5's `context.annotate` notes and `recordArtifact` payloads; bodies
are opt-in and budgeted through `maxBytes`, a non-negative total charged
against `applyBodyBudget`, defaulting to `0` so the default response is
descriptors only. See
[Cap Inline Attachment Bodies on Stored Bytes](../decisions/68-cap-inline-attachment-bodies-on-stored-bytes.md)
and
[MCP Attachment Bodies Are Opt-In and Budgeted](../decisions/69-mcp-attachment-bodies-are-opt-in-and-budgeted.md).

## `run_tests` run diagnostics

Besides the config suggested actions, `run_tests` reads the plugin's run
diagnostics from the nested Vitest instance (`readRunDiagnostics`, the slot
`Symbol.for("vitest-agent:run-diagnostics")`, decoded against the sdk
`RunDiagnostics` schema, redeclared locally because mcp never imports the
plugin). The `ok` payload gains an optional `runDiagnostics`, and its
`suggestedActions` becomes the config actions followed by
`suggestedActionsFromRunDiagnostics(runDiagnostics)`, omitted when empty.
`runDiagnostics.tagSuggestions` (issue #803) arrives the same way when the
project's `test.tags` defines `slow` or `flaky`.

The full lists are the read-only `tag_suggestions` tool
(`tools/tag-suggestions.ts`, a `Tool.make`): it reads
`DataReader.getTestSeriesStats`, judges with the sdk's `suggestTags`, and
cuts each of the four lists to `limit` (default 25), with the uncut sizes
in `totals`. The contract is in [the MCP tool
surface](../interfaces/mcp-tools.md).

The `ok` payload also carries a required `verdicts: { tests, coverage }`
(issue 806). `tests` is `failed` when a test failed, a file failed, or the
run raised an unhandled error, and `passed` otherwise; coverage never
changes it. `coverage` is the `CoverageVerdict` the plugin published under
`Symbol.for("vitest-agent:coverage-verdict")` (`readCoverageVerdict`,
decoded against the sdk schema). With no published verdict it is
`not-evaluated` with reason `no-coverage`. See [Decision
91](../decisions/91-coverage-target-verdict.md).

The `ok` payload's `scope` adds `key` and `repeatable` (issue 802). The
server reads the `RunScope` the plugin published under
`Symbol.for("vitest-agent:run-scope")` (`readRunScope`, decoded against the
sdk schema). With none published it derives the scope from the call's own
filters with `scopeOfFilters`: the `project`, the resolved tag expression,
and the `files` and `lastFailed` filters. See [Decision
92](../decisions/92-run-scope-model.md).

## `run_tests` root handling

The server resolves its Vitest root **once, at boot** — `McpSession.cwd` —
and one long-lived process serves every caller, which produced a false
green when an agent working in a git worktree called `run_tests` and the
server silently ran a different tree. `run_tests` accepts an optional,
validated `projectRoot` that overrides `McpSession.cwd` for one call: the
path must resolve to an existing directory sharing a git common directory
with `McpSession.cwd`. The check compares the two with `===`, each read
through the `@effected/git` `Git.commonDir` method (`git rev-parse
--path-format=absolute --git-common-dir`), which is identical across a
repository, its subdirectories, every attached worktree, and any
symlinked path to them, unlike `--show-toplevel`; git prints it absolute
and symlink-resolved, so a macOS tmpdir behind a symlink still compares
equal. A private `gitCommonDir` helper maps any failure to `null`, and
`null` on either side means *cannot confirm same repository*, so the
root is refused. `--path-format` sets the floor for passing `projectRoot` at
git 2.31. The resolved root is always echoed on
`RunTestsOk` and `RunTestsNoMatch` as a required `projectRoot` field, so
even a caller that never passes the param can see which tree answered.
When the plugin hook injects the caller's working directory as
`_callerCwd`, `checkCallerWorktree` compares the caller's and the resolved
root's `Git.treeIdentity` (physical toplevel plus common dir, from one
`git rev-parse`) and refuses only a `sibling-worktree` relation —
same repository, different working tree — with `{ kind: "error" }`
naming both trees. An absent or indeterminate caller directory, or git
failing on either side, means *cannot tell* and proceeds (issue #275).

When `projectRoot` is omitted, the tool anchors the root at the directory
of the config Vitest would load anyway (`resolveConfigAnchoredRoot`)
rather than passing `McpSession.cwd` straight through as Vitest's `root`
— Vitest finds the config file by walking up from `root` but resolves
that config's relative `globalSetup` / `setupFiles` downward from the
resolved root, so those two independent inputs previously diverged when
the server booted inside a monorepo subtree. An explicit, validated
`projectRoot` is used verbatim as `root`, with no anchoring applied — a
caller whose config uses relative setup paths should pass the directory
holding the config. Because Vitest 5 probes only `root` for a config,
the explicit path still runs the same walk (`resolveAnchoredConfigFile`)
and passes the config it finds alongside the verbatim root; finding none
in range returns `{ kind: "error" }` rather than an `ok` run that loaded
no plugin and wrote no rows.

Both helpers share one walk over injected core `FileSystem` / `Path` and
the `@effected/git` `Git` service. The bound is the git work-tree root
from `Git.repoRoot` (`git rev-parse --show-toplevel`, which a linked
worktree answers with its own root). Git prints that root
symlink-resolved while the walk's chain is lexical, so the chain comes
from one call, `Walker.ascendWithin(start, ceiling)`, whose ceiling is
the `Option` of `repoRoot` (`Effect.option`). With `Some(root)` it stops
at the nearest ancestor whose realpath equals the root, inclusive of the
root itself — a lexical stop would match nothing under a symlinked start
such as a macOS `/var` tmpdir and let the bound fail open. Any `repoRoot`
failure (not a repository, or no usable `git`) yields `None`, and
`ascendWithin` then returns exactly `Walker.ascend(start)`'s chain, run
to the filesystem root. The chain is capped at 256 levels. `Walker.findUpward` then probes `vitest.config.*`
before `vite.config.*`, each across `ts` / `mts` / `cts` / `js` / `mjs` /
`cjs`; the nearest directory with any candidate wins. Both helpers return
Effects that never fail: an unreadable candidate reads as absent, and a
defect yields `null` (or `startDir` for `resolveConfigAnchoredRoot`). The
`projectRoot` check (`validateProjectRoot`) and the worktree check
(`checkCallerWorktree`) are themselves `Effect.fn`s over the same
`FileSystem` / `Path` / `Git` services (a `stat` failure or defect reads
as "does not exist" / "not a directory"), and the run body yields all
three in-fiber through `onNodePlatform`, which provides `NodeFileSystem`,
`NodePath`, and `Git.layer` over `NodeChildProcessSpawner.layer` from one
module-level layer so it memoizes; no promise bridge and no
`node:fs/promises` remain. So `git` is spawned per `run_tests` call without a
`projectRoot`, and per explicit-root config lookup and same-repository
check. The tests stub git with `Git.layerTest` over `@effected/memfs`
volumes that declare their own layouts — covering a linked-worktree
bound, a no-repository control, a symlinked root, and a walk that dies —
plus one smoke test on the real tree.

`run_tests` then resolves `vitest/node` with `@effected/commands`'
`ModuleResolver.resolve("vitest/node", { from: root })`, anchored at the
run's validated project root rather than the bare specifier,
because `vitest` is a peer dependency and pnpm routinely materializes more
than one physical copy of the same version; driving the wrong copy split
vitest's module-level `SnapshotClient` singleton and made every snapshot
assertion fail while every other assertion passed. The server is
long-lived, so a lockfile regenerated mid-session (a dependency install or
branch switch) can rename vitest's pnpm store directory out from under
that resolved entry. The entry is re-resolved on every call rather than
cached from boot — the cheapest self-heal, since an install that merely
moved vitest resolves to the new path next call — and before any env write
or temp-dir side effect `staleInstallMessage` checks the resolved entry
with `ModuleResolver.isStale`, otherwise returning `{ kind: "error", reason:
"stale-install" }` naming the missing path and the remedy — restart the
MCP server (`/mcp` in Claude Code) or the session (issue 461). A resolved
path that differs from one loaded earlier is deliberately not refused:
different roots (a sibling worktree with its own lockfile) legitimately
drive different vitest copies, each `createVitest` instance holds its own
copy's state, and the module-identity hazard is between the server and the
project's copy for one root, which anchoring at the root settles —
`vitest-node-module-identity.test.ts` pins that identity (realpath and
`Object.is`) against the live layout (issue 387).

`root` alone does not steer everything a run reads: a consumer config
that resolves a path against `process.cwd()` does not see it, and neither
do the reporter's database path, module info, and run-script lock. Inside
this long-lived server `process.cwd()` is the boot checkout, so before
issue 512 a sibling-worktree `projectRoot` could silently collect the main
checkout's tests. For the run's duration the body
therefore enters the validated root with `@effected/kit`'s
`ProcessScope.chdir`, whose scope restores the previous cwd on every exit
path (issue 512), and writes the `VITEST_AGENT_*` attribution variables
with `ProcessScope.env`, restored the same way. The same scope hides
`NODE_PATH` for the run (issue #763): a package manager's `.bin` shim
exports the launching install's `node_modules` into the server, and every
worker Vitest forks would inherit it, so a bare specifier the project
cannot resolve resolved through another install. When the server's own
directory was deleted (a removed worktree, say) `process.cwd()` throws;
the run does not need the old value, so it proceeds and skips the
restore rather than turning every call into an internal error.

This process-global state is safe because every other tool reads its cwd
from `McpSession`, and because the body runs in a one-permit `Exclusive`
lane (`@effected/kit`), held for the whole run. Effect's `McpServer`
turns a client `notifications/cancelled` into an interrupt of the request
fiber; the lane keeps the permit until the body actually ends, so a
cancelled call only drops its response and the next call waits for the
real run to finish, never interleaving its own chdir and env writes.
Waiting for the permit stays cancellable. The lane run carries a timeout
of the test timeout plus a 120 s allowance for config loading and
teardown; an `ExclusiveTimeout` is reported as the run's `timeout`.
Promise-returning Vitest steps run through `Exclusive.promise`, which on
an interrupt aborts and waits for the promise to settle; `vitest.start`
ignores abort signals, so it runs with `{ abandon: true }`. On a start
timeout the body first reads the unfinished test files from
`vitest.state`, then calls `vitest.cancelCurrentRun("keyboard-input")`,
so Vitest ends the run `interrupted` and the plugin reporter persists the
tests that finished (issue #762). A worker stuck in synchronous code never
finishes its test, so a cancel still pending after 5 s is followed by a
second one, which makes Vitest's pool kill its workers, as a second Ctrl+C
does (issue 851); that one is bounded at 10 s. The scope's `close()` then
tears the run down, bounded at 30 s after a timeout only: a run that did
not time out closes without a deadline, because its `globalSetup` teardown
may be slow and must finish. The three deadlines are `runTestsDeadlines`,
mutable so a test can shorten them, and a failed cancel or close is
ignored. Both timeout paths return `timeoutResult`, whose `message` names
the `timeout` knob; the start timeout also lists up to 20 unfinished files
as `runningFiles`. A bare `Effect.promise`
or `Effect.runPromise` inside the lane would leave the server fiber and its
`LogToStderr`; `__test__/boundaries.test.ts`'s `promiseInExclusive` rule
forbids it.

`runTestsBody` keeps that lifecycle — argument sanitization, root
validation, the explicit-root config guard, the stale-entry guard, the env
writes, the chdir, and the scoped teardown that restores cwd and env
and cleans up — while the result shaping is pure: `deriveRunScope(input)` sanitizes
`files` / `project` / tag values, composes the tag expression, and
computes `hasFilter`, returning a `Result` whose failure is the message the
tool returns as `{ kind: "error" }`; `isNoMatch(scope, testModuleCount,
unhandledErrorCount)` is the filter-driven `no-match` discriminator; and
`toNoMatch` / `toOkPayload` build the two result variants. All four are
`@internal`, exported for `run-tests-result-shaping.test.ts`.

`run_tests` blocks the long-lived stdio server for the run's duration —
acceptable because agents wait for results before proceeding — bounded by
an `Effect.timeout` around `localVitest.start(...)`, folded into an `ok |
timeout | failed` outcome so a timeout can only come from a real
`Cause.TimeoutError`, never from an ordinary error whose message happens to
match a sentinel string. Historically this tool ran Vitest out-of-process
via `spawnSync`; it now runs `createVitest` in-process for the same reason
(the handler already blocks until Vitest completes) with richer result
access (`state.getFiles()` for console-leak collection, direct
`AgentReport` construction) than a spawned process's stdout would allow.
See [run_tests Timeout as a Typed Effect Error](../decisions/63-run-tests-timeout-as-a-typed-effect-error.md).

The nested Vitest is created with `@effected/mcp-kit`'s
`StdioCapture.nullWritable()` as its `stdout` and `stderr` (a real stream,
since Vitest pipes worker output into it), so its Logger writes nothing to
the server's JSON-RPC stdout; `vitest.start` itself runs inside the
installed `StdioCapture`'s discard sink, so a user reporter's
`console.log` is diverted for that async context too.
When the project loads the plugin and the plugin owns the console, the
plugin's stray-output capture wraps that Logger's streams; after the run,
`run_tests` reads it with the sdk's `readStrayOutput(localVitest.logger)`
(a `Symbol.for` key, so no import of the plugin is needed) and puts the
result on the returned report as `strayOutput`, next to `consoleLeaks`.
The capture's original streams are the null sink, not the process
terminal, so it records but never routes lines to a printer ([Decision
79](../decisions/79-capture-stray-output-at-vitest-logger-streams.md)).
`run-tests-stray-output.e2e.test.ts` pins both halves: the signal arrives,
and the protocol stdout stays clean.

## Coverage facets in `test_coverage`

`tools/coverage.ts` reads `DataReader.getCoverage(project, scope)` and renders the three
coverage-policy facets distinctly: Totals, an **Enforced threshold**
column (the persisted Vitest `coverage.thresholds`; blank when the project
never persisted any), and, only when targets were persisted, a **Target**
column (the aspirational `coverageTargets`). The pass/fail icon on each row
keys off the enforced threshold alone, and per-file output is split on the
persisted `file_coverage.tier` into build-blocking gaps and aspirational
improvements. The tool passes `getCoverage` through unchanged: the
enforced `thresholds` / `lowCoverage` pair and the aspirational `targets` /
`belowTarget` pair are distinct result fields, and the split is pinned in
the engine's `DataReaderLive.test.ts`. The result also carries `verdict`
beside `coverage`: the sdk's `coverageVerdict` over the persisted report,
judged against the targets and apart from any test result. See
[Persist Thresholds, Targets and Baselines as Three Facets](../decisions/58-persist-thresholds-targets-and-baselines-as-three-facets.md).

The result also carries `baseline`: the sdk's `coverageRegression` over
the same report at `standard` tolerance, the totals judged against the
scope's high-water mark (issue 808, [Decision
94](../decisions/94-coverage-ratchet-and-check.md)). The server never
writes the baseline.

`test_coverage`, `file_coverage` and `test_trends` each take an optional
`scope`, a scope key as `run_tests` returns it in `scope.key` (issue #807,
[Decision 93](../decisions/93-coverage-per-scope.md)). It defaults to
`all`, the whole workspace, and a tag or project slice is its own series.
`test_trends` reads `DataReader.getTrends(project, limit, scope)` and
answers `scope` and `scopes[]` (from `getCoverageScopes`: `key`,
`entries`, `lastRun`, newest first) in both the available and the absent
shape, so an agent can find the series it wants.

## Coverage source and freshness

`tools/_coverage-freshness.ts` is a private helper shared by
`test_coverage` and `file_coverage` (issue 809). Each handler calls
`DataReader.getCoverageSource(project, scope)` after `getCoverage` and,
when it answers a run, spreads `coverageProvenance(source, filePath?)`
onto the result as `source` and `freshness`. Both are optional in the
served schemas (`CoverageSource`, `CoverageFreshness`).

- `describeCoverageSource(source, nowMs)` maps the engine's
  `CoverageRunSource` to the tool shape: `ageSeconds` from
  `Clock.currentTimeMillis`, and `commit` / `branch` / `dirty` omitted
  when the run row holds `null`.
- `probeChangedFiles(source, filePath?)` lists the files of the run's
  recorded checkout (`worktreeDir`) that differ from the run's commit:
  `@effected/git`'s `Git.nameStatus(worktreeDir, { base: commitSha })`
  plus `Git.untrackedFiles`, filtered to source-file extensions, narrowed
  to `filePath` when one is given, then capped at 500 paths, each
  `stat`-ed for its modification time with concurrency 16. The narrowing
  comes before the cap, so `file_coverage` never drops the file it was
  asked about. A missing file probes as `mtimeMs: null` with
  `removedByMs`: the modification time of its nearest directory that
  still exists, walking up to the checkout root, since removing a file
  updates its directory (`null` when even the root cannot be read). A run
  with no `worktreeDir` or `commitSha`, or any git or filesystem failure,
  answers `Option.none()`.
- `judgeCoverageFreshness(source, probes, filePath?)` is pure: `unknown`
  for `None`; otherwise the changed files are the probes modified after
  the run's timestamp, plus the missing ones that were removed after the
  run. A missing file counts when the run was clean
  (`source.dirty === false`: any removal against its commit came later),
  or when `removedByMs` is after the run's timestamp or unknown. None is
  `fresh`; any is `stale`, with the first 20 paths, the full count and a
  note naming `run_tests` with `coverage: true` and the scope. `filePath`
  narrows to one file by exact or suffix match.

The helper provides its own Node platform (`Git.layer` over
`NodeChildProcessSpawner`, `NodeFileSystem`, `NodePath`), bound once as a
module constant so it memoizes, and never fails: the tools' `Effect.orDie`
sees no error from it. `__test__/coverage-freshness.test.ts` covers the two
pure functions.

Two choices shaped it. The checkout comes from the run row
(`test_runs.git_worktree_dir`), not from a hook-injected caller directory,
so no hook or session value changed and a server that cannot learn its
caller's directory still answers. Staleness compares modification time
with the run's timestamp instead of treating every difference from the
commit as stale, because a run on a dirty checkout measured the edits that
were already there. The same holds for a removal: a file removed before a
dirty run was measured without it, and a rerun at the same commit would
still list it, so counting every missing file made the result `stale`
forever and sent the agent into a rerun loop. The directory's
modification time is the bound on when the file went, with one edge
recorded in [Limitation: coverage check
gaps](../limitations/coverage-check-gaps.md).

## Per-invocation coverage directory

Every `run_tests` invocation acquires its own temporary coverage
`reportsDirectory` (`FileSystem.makeTempDirectory`, prefix
`vitest-agent-cov-`, removed when the run's scope closes), spread onto the `createVitest`
overrides as a field-level merge so the user's provider and thresholds
still apply. `coverage.enabled` is not inherited: the same override sets
it from the call's `coverage` parameter (issue #805), so a call collects
coverage only with `coverage: true`. Vitest's v8 provider deletes the
shared `coverage/` reports directory at run start by default; two runs
concurrently in one checkout otherwise delete each other's in-flight
files. Final coverage artifacts from MCP-driven runs land in the throwaway
directory rather than `./coverage`, which is acceptable because the MCP
path never reads coverage from disk — `CoverageAnalyzer` consumes the
in-memory `CoverageMap` and persists to SQLite, which every MCP coverage
tool reads. See
[Per-Invocation Coverage Directory for MCP Runs](../decisions/49-per-invocation-coverage-directory-for-mcp-runs.md).

## MCP boot context recovery

`main.ts` reads `process.env.VITEST_AGENT_*` at startup and seeds
`McpSession.sessionContext`; `run_tests` reads the ref before each Vitest
invocation and mutates `process.env` so the spawned reporter inherits the
canonical UUIDs. Boot-time recovery alone loses two races: a fresh Claude
Code launch can spawn the MCP child before the SessionStart hook writes the
env file, and `/reload-plugins` restarts the MCP process mid-session with
no session env at all. `createSessionContextRef(initial, recover)`
therefore takes a lazy recovery thunk: when `get()` finds a null value it
invokes the engine's `recoverSessionContextFromSessionEnv`, which reads the
newest-mtime `~/.claude/session-env/<chat_id>/vitest-agent-hook.sh` file
whose exports match this server's `projectDir`, and caches the first
non-null result. Recovery is best-effort and never throws. The agent
plugin's SessionStart hook still writes that file, on Claude Code only,
for this reader ([Decision
82](../decisions/82-session-values-through-pluginfinity-session-env.md)).
`register_agent` is the explicit-call recovery path when boot-time
recovery fails entirely: an orchestrator can call it with host metadata to
establish the session mid-session, reaching the same
`DataStore.registerAgent` code path the SessionStart hook's `vitest-agent agent register-agent` call
would have.

## MCP prompts

`prompts/`. Framing-only prompts surface canonical workflow primings as MCP
prompts so a client can pick a workflow from a menu without the agent
needing to remember which tools to compose. **No tool data is pre-fetched
on the server** — the prompt only orients the agent; the agent then
composes the tools itself. This keeps the server's prompt surface free of
latency and side effects: prompt selection on the client costs zero tool
roundtrips, and the server never reads the database while assembling a
prompt response. The six factories are pure and must not call `DataReader`
/ `DataStore`. `PromptsLayer` is `Layer.mergeAll` of six
`McpServer.prompt(...)` layers, typed `Layer<never, never,
McpServer.McpServer | McpServer.McpRequest<"Requires", McpSession>>`: the
transport supplies `McpServer` because the layer is one of `ServerLayer`'s
`registrations`, and `McpSession` is met per request by the
request-services middleware[^prompts-layer]. Each serves a human-readable `title`
(`McpServer.prompt` accepts one; pinned by
`prompts-layer.test.ts`); prompt arguments are strings on the wire,
so every parameter is a `Schema.String`-based field wrapped in
`Schema.optionalKey` when not required (`wrapup`'s `kind` is
`Schema.Literals(WRAPUP_KINDS)`). `tdd-resume`'s session id default
is the one server-side input — it defaults to the recovered
`McpSession.sessionContext.get()?.chatId ?? McpSession.currentSessionId.get()`.
See [Framing-Only MCP Prompts](../decisions/35-framing-only-mcp-prompts.md).

## Testing surface

`__test__/utils/harness.ts` wraps `@effected/mcp-kit/testing`'s `McpHarness`
around the REAL `ServerLayer` over `Stdio.layerTest` queues — no child
process — so a test sees the exact served schemas and wire results:
`initialize`, `discover` (`server/discover`), `listTools`, `callTool`,
`sendRequest` (for `prompts/list`, `prompts/get`), `awaitNotification`,
`stderrSoFar`, and the options `seed` (populates the same in-memory store
the server reads), `session` (pins an `McpSession` — a fixture `cwd`, a
recovered context), `distribution` (provides `CurrentDistribution`),
`extraLayers`, `protocol`, and `stateless: true` (speaks `2026-07-28`: the
protocol `_meta` is injected on every request). The kit harness supplies the queue-backed `Stdio`,
captures the server's console (`consoleLogSoFar` must stay empty), and
dies a wait the moment stdout carries a line that is not JSON-RPC.
`server-protocols.test.ts` pins `server/discover` (`supportedVersions`,
instructions identity, `serverInfo` under `_meta`), `tools/list` with no
handshake, a revision × outcome matrix (`2026-07-28` / `2025-11-25` /
`2025-06-18` × success / declared failure / invalid params — invalid
params to a `Tool.make` tool is a JSON-RPC `-32602` on `2025-06-18` and an
`isError` result on the two newer revisions), and a strict-plus-lenient
fixture. `served-schema-strict.test.ts` runs `McpToolAudit` (object-rooted
`outputSchema`, title and hints on every tool) over the listing, and
`union-tools-wire.test.ts` pins, through the real `test` tool, that a
union tool's served input document is byte-identical to the pre-kit
pipeline's and that a bad call gets each revision's invalid-params answer. `__test__/utils/mcp-process.ts` spawns the built bin
(`dist/prod/npm/pkg/bin/vitest-agent-mcp.js`, which the root
`vitest.setup.ts` builds before the suite) through
`@effected/mcp-kit/testing`'s `McpProcess` for the e2e suites, with an
absolute tsx `--import` in `NODE_OPTIONS`, because the bin's workspace
siblings resolve to their `src/*.ts`.
`__test__/utils/caller.ts`'s `makeCaller(runtime, session?)` decodes params
through a tool's schema and invokes the handler directly for
handler-level assertions; it builds the record once through
`makeToolHandlers` over a replay store that resolves `DataReader` /
`DataStore` from the calling runtime only when a replayed tool touches it,
because a caller's runtime may carry only `DataReader`. The assertions get full type narrowing (`tool-handlers.test.ts`).
Three drift guards pin the served surface to its own description:
`help-drift.test.ts` pins the `help` tool's text to the served toolkit and
prompt layer, so a new tool or prompt that `help` does not mention fails
until `tools/help.ts` is updated; `served-enum-drift.test.ts` pins every
discriminant tuple to the served `oneOf`; and `prompts-layer.test.ts`
carries the expected prompt-name list a new prompt must be added to. Only
crash-guard behavior and process lifecycle need the real spawned bin — see
[The spawnSync-to-createVitest e2e Gap](../limitations/spawn-sync-e2e-gap.md).
See [Test Patterns](../conventions/test-patterns.md) for the house testing
conventions this harness follows.

## Choices absorbed here

### `spawnSync` for `run_tests`, superseded by in-process `createVitest`

The tool originally shelled out to `npx vitest run` via `spawnSync` with a
configurable timeout, on the reasoning that MCP tool handlers are already
async and blocking on a synchronous spawn keeps the implementation simple:
the tool blocks until Vitest completes, then returns the result, and the
server cannot process other tool requests meanwhile — acceptable because
agents typically wait for results before proceeding. That blocking
posture is unchanged today, but the mechanism moved to `createVitest` (from
`vitest/node`) run in-process, because the in-process API gives direct
access to `state.getFiles()` for console-leak collection and to build the
`AgentReport` without re-parsing a spawned process's stdout, and it is the
same process that later needed root-anchored `vitest/node` resolution
(below) — a resolution problem `spawnSync`, launching a fresh `npx`
process, never had.

### Caller-declared `projectRoot` over server-side worktree detection

The `projectRoot` validation, echo, and config-anchoring behavior described
above under *`run_tests` root handling* is one coherent choice split across
three problems that arrived separately: an unnamed tree answering silently
(fixed by validating a caller-supplied root and always echoing whichever
root ran), an unsupplied root diverging from the config Vitest would
actually load in a monorepo subtree (fixed by anchoring at the config
directory rather than the boot cwd), and a peer-duplicated `vitest/node`
splitting a module-level singleton (fixed by resolving that import from
the validated root rather than this package's own install location). All
three share one general rule: when a tool derives a value the downstream
system also derives, deriving it differently is a bug waiting for the
first caller whose cwd is not the repo root, and when the system truly
cannot tell what the caller meant it reports what it used rather than
guessing.

[^server-ts]: `../../packages/mcp/src/server.ts`
[^prompts-layer]: `../../packages/mcp/src/prompts/layer.ts`
[^main-ts]: `../../packages/mcp/src/main.ts`
[^session-ts]: `../../packages/mcp/src/session.ts:133`
[^boundaries-test]: `../../packages/mcp/__test__/boundaries.test.ts`
