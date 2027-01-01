import { Effect, Schema } from "effect";
import { Tool } from "effect/ai";

/**
 * The `help` tool's success payload.
 *
 * @public
 */
export const HelpResult = Schema.Struct({
	helpText: Schema.String.annotate({
		description: "Markdown table of every MCP tool with parameters and a one-line description.",
	}),
}).annotate({
	identifier: "HelpResult",
	title: "help result",
	description: "Static help reference. Read structuredContent.helpText.",
});
/**
 * The decoded {@link HelpResult}.
 *
 * @public
 */
export type HelpResultType = Schema.Schema.Type<typeof HelpResult>;

/**
 * The static markdown `help` returns. Exported so `__test__/help-drift.test.ts`
 * can pin its tool and prompt rows to the served toolkit and prompt layer.
 *
 * @internal
 */
export const HELP_TEXT = `# vitest-agent MCP Tools

> Consolidated tool surface (Phase 3 of the agent-agnostic taxonomy).
> Action-keyed tools collapse the prior 5–6 CRUD families into one tool
> per noun: \`hypothesis\`, \`note\`, \`inventory\`, \`test\`,
> \`tdd_goal\`, \`tdd_behavior\`, \`tdd_task\`.

## General

| Tool | Parameters | Description |
| ---- | ---------- | ----------- |
| \`help\` | _(none)_ | List all available MCP tools with parameters |
| \`ping\` | _(none)_ | Ping the MCP server — returns 'pong'. Used to verify hot-patch reload |

## Test Data (read-only)

| Tool | Parameters | Description |
| ---- | ---------- | ----------- |
| \`test_status\` | \`project?\` | Per-project test pass/fail state; an entry carries \`strayOutput\` when the latest run wrote straight to the terminal, and \`moduleCache\` (fs module cache on/off, transform time and share, modules written) when it recorded one, and \`scope\` (what the latest run covered: \`key\`, and \`repeatable: false\` when a file filter or a rerun narrowed it) |
| \`test_overview\` | \`project?\` | Test landscape with run metrics |
| \`test_coverage\` | \`project?\`, \`scope?\` | Coverage gaps with uncovered lines, of the whole workspace or of one scope, with the run they came from (\`source\`), whether files changed since (\`freshness\`) and the judgement against the scope's baseline |
| \`file_coverage\` | \`filePath\`, \`project?\`, \`scope?\` | Per-file coverage with uncovered lines and related tests, with the run it came from (\`source\`) and whether the file changed since (\`freshness\`) |
| \`test_history\` | \`project?\`, \`testName?\`, \`modulePath?\`, \`limit?\`, \`scope?\` | Flaky/persistent/recovered tests, \`scopes[]\` (the scopes the project has runs in: a project filter plus a tag expression; pass a \`key\` as \`scope\` to read one scope's history), plus \`strayOutput\` (how many of the last 10 runs wrote straight to the terminal), \`moduleCache\` (recent runs' fs module cache stats, newest first: cold versus warm), \`retried[]\` (tests that ran more than one attempt in the latest run, each attempt's state and error ids), and \`ci\` (the tests that failed in imported CI run records, with how many CI runs each failed in; \`null\` until \`vitest-agent db import\` has loaded some) |
| \`test_trends\` | \`project?\`, \`limit?\`, \`scope?\` | Coverage trajectory over time, one series per scope; lists the scopes that have one |
| \`test_errors\` | \`project?\`, \`errorName?\` | Errors with diffs, stacks, each row's \`annotations[]\` (the test annotations the author recorded), each row's \`attempt\` (which retry/repeat raised it), and the cite-able \`testErrorId\` / \`topStackFrameId\` values needed by \`hypothesis (action: record)\` |
| \`tag_suggestions\` | \`project?\`, \`slowThresholdMs?\`, \`slowFileThresholdMs?\`, \`minRuns?\`, \`slowTag?\`, \`flakyTag?\`, \`limit?\` | Which tests the recorded runs say should be tagged slow or flaky, ranked with the evidence: \`addSlow[]\`, \`addSlowFiles[]\`, \`addFlaky[]\`, and \`removeSlow[]\` (tagged slow, no longer slow). Never edits a test file |
| \`test\` | \`action\` (\`list\`/\`get\`/\`for_file\`/\`for_tag\`/\`annotations\`/\`artifacts\`), plus per-action params | Consolidated test inspection: list/get/for_file/for_tag/annotations/artifacts |

\`test\` actions:
- \`{ action: "list", project?, state?, module?, limit? }\`
- \`{ action: "get", fullName, project?, modulePath? }\` — a \`fullName\` present in more than one module returns \`found: false\` with \`ambiguous: true\` and \`candidateModules[]\`; pass \`modulePath\` to pick one
- \`{ action: "for_file", filePath }\`
- \`{ action: "for_tag", tag, project? }\` — list every test carrying a tag, grouped by project (or one group when project is supplied)
- \`{ action: "annotations", fullName, project?, modulePath?, maxBytes? }\` — the test annotations the author recorded via \`context.annotate\`, with attachment descriptors (\`contentType\`, \`path\`, \`byteSize\`)
- \`{ action: "artifacts", fullName, project?, modulePath?, maxBytes? }\` — the test artifacts recorded for the test, same descriptor shape. These are Vitest test artifacts, not TDD artifacts
- \`maxBytes\` (both actions) is the total byte budget for inline attachment bodies across the response; it defaults to 0, so a \`body\` is returned only when you ask for one and the running total stays inside the budget

## Discovery

| Tool | Parameters | Description |
| ---- | ---------- | ----------- |
| \`inventory\` | \`kind\` (\`project\`/\`module\`/\`suite\`/\`session\`/\`tag\`), plus per-kind params | Consolidated entity discovery |
| \`settings_list\` | _(none)_ | Vitest config snapshots |

\`inventory\` kinds:
- \`{ kind: "project" }\`
- \`{ kind: "module", project? }\`
- \`{ kind: "suite", project?, module? }\`
- \`{ kind: "session", project?, agentKind?, limit? }\` (omit \`id\` to list)
- \`{ kind: "session", id }\` (single-session detail)
- \`{ kind: "tag", project? }\` — per-tag module/test counts; unscoped form carries a \`byProject\` breakdown per tag

## Execution

| Tool | Parameters | Description |
| ---- | ---------- | ----------- |
| \`run_tests\` | \`files?\`, \`project?\`, \`tags?\`, \`lastFailed?\`, \`coverage?\`, \`passWithNoTests?\`, \`timeout?\`, \`projectRoot?\` | Run vitest with optional filters. \`tags\` is a structured \`{ all?, any?, none? }\` filter that intersects with \`project\` and \`files\` via AND. When the resolved filter set matches zero test cases the result discriminator is \`no-match\` (carrying the resolved filter context) rather than \`ok\`. \`coverage: true\` collects coverage for this run; without it the run records tests only and is faster, whatever the project's \`coverage.enabled\` says, so ask for it on an unfiltered run when you want coverage to read back. \`passWithNoTests\` is a per-call override of Vitest's project-level \`test.passWithNoTests\` policy. A \`kind: "error"\` result with \`reason: "stale-install"\` means the vitest install was replaced under this long-lived server; restart the MCP server (\`/mcp\`) instead of retrying. \`timeout\` (seconds, default 120) is the run budget: a \`kind: "timeout"\` result means it ran out, so scope the run or raise it for a full suite of a large repo; the tests that finished are saved as an interrupted run, and \`runningFiles\`, when known, names the files that had not finished. \`projectRoot\`: pass your worktree's absolute path when it differs from the checkout the server started in |
| \`register_agent\` | \`sessionId\`, \`agentType\`, \`hostKind?\`, \`parentAgentId?\`, \`clientNonce?\`, \`startGitBranch?\`, \`startGitCommitSha?\`, \`startWorktreeDir?\` | Idempotent agent invocation registration |

## Diagnostics

| Tool | Parameters | Description |
| ---- | ---------- | ----------- |
| \`cache_health\` | _(none)_ | Database health and staleness check |
| \`configure\` | \`settingsHash?\` | View captured Vitest settings |
| \`failure_signature_get\` | \`hash\` | Stable failure signature with recent example errors |
| \`turn_search\` | \`sessionId?\`, \`since?\`, \`type?\`, \`limit?\` | Search turns (default limit 100) |
| \`acceptance_metrics\` | _(none)_ | Four spec Annex A acceptance metrics |
| \`triage_brief\` | \`project?\`, \`maxLines?\` | Orientation triage (recent runs, stray output, sessions, metrics) |
| \`wrapup_prompt\` | \`sessionId?\`, \`chatId?\`, \`kind?\`, \`userPromptHint?\` | Tailored wrap-up prompt |
| \`commit_changes\` | \`sha?\` | Commit metadata + changed files |

## Notes

| Tool | Parameters | Description |
| ---- | ---------- | ----------- |
| \`note\` | \`action\` (\`create\`/\`list\`/\`get\`/\`update\`/\`delete\`/\`search\`), plus per-action params | Consolidated note CRUD with FTS5 search |

\`note\` actions:
- \`{ action: "create", title, content, scope, project?, testFullName?, modulePath?, parentNoteId?, createdBy?, expiresAt?, pinned? }\`
- \`{ action: "list", scope?, project?, testFullName? }\`
- \`{ action: "get", id }\`
- \`{ action: "update", id, title?, content?, pinned?, expiresAt? }\`
- \`{ action: "delete", id }\`
- \`{ action: "search", query }\`

## Hypotheses

| Tool | Parameters | Description |
| ---- | ---------- | ----------- |
| \`hypothesis\` | \`action\` (\`record\`/\`validate\`/\`list\`), plus per-action params | Consolidated hypothesis surface |

\`hypothesis\` actions:
- \`{ action: "record", sessionId, content, createdTurnId?, citedTestErrorId?, citedStackFrameId? }\`
- \`{ action: "validate", id, outcome, validatedAt?, validatedTurnId? }\` — \`validatedAt\` defaults server-side to now when omitted; an explicit value is honored verbatim
- \`{ action: "list", sessionId?, outcome?, limit? }\`

## TDD lifecycle

| Tool | Parameters | Description |
| ---- | ---------- | ----------- |
| \`tdd_task\` | \`action\` (\`start\`/\`end\`/\`get\`/\`resume\`), plus per-action params | TDD task lifecycle |
| \`tdd_goal\` | \`action\` (\`create\`/\`update\`/\`delete\`/\`get\`/\`list\`), plus per-action params | Goals under a TDD task |
| \`tdd_behavior\` | \`action\` (\`create\`/\`update\`/\`delete\`/\`get\`/\`list_by_goal\`/\`list_by_tdd_task\`), plus per-action params | Behaviors under a goal |
| \`tdd_artifact_list\` | \`tddTaskId\`, \`artifactKind?\`, \`phaseId?\`, \`behaviorId?\`, \`limit?\`, \`format?\` | List recorded TDD artifacts (newest first); use to find the artifact id to cite in \`tdd_phase_transition_request\`. TDD artifacts are red/green evidence rows, not Vitest test artifacts (see \`test\` action \`artifacts\`) |
| \`tdd_phase_transition_request\` | \`tddTaskId\`, \`goalId\`, \`requestedPhase\`, \`citedArtifactId?\`, \`citedArtifactKind?\`, \`behaviorId?\`, \`reason?\` | Request a phase transition; validates D2 binding rules. \`citedArtifactId\` is optional — when omitted, the most recent matching artifact (kind from \`citedArtifactKind\` or the transition's required-evidence rule) is auto-resolved |
| \`tdd_progress_push\` | \`payload\` | Push a TDD progress event to the main agent (best-effort) |

\`tdd_task\` actions:
- \`{ action: "start", goal, sessionId|chatId, parentTddTaskId?, startedAt?, runId? }\`
- \`{ action: "end", tddTaskId, outcome, summaryNoteId? }\`
- \`{ action: "get", tddTaskId }\`
- \`{ action: "resume", tddTaskId }\`

\`tdd_goal\` actions:
- \`{ action: "create", tddTaskId, goal }\`
- \`{ action: "update", id, goal?, status? }\`
- \`{ action: "delete", id }\`
- \`{ action: "get", id }\`
- \`{ action: "list", tddTaskId }\`

\`tdd_behavior\` actions:
- \`{ action: "create", goalId, behavior, suggestedTestName?, dependsOnBehaviorIds? }\`
- \`{ action: "update", id, behavior?, suggestedTestName?, status?, dependsOnBehaviorIds? }\`
- \`{ action: "delete", id }\`
- \`{ action: "get", id }\`
- \`{ action: "list_by_goal", goalId }\`
- \`{ action: "list_by_tdd_task", tddTaskId }\`

## Prompts

Six framing-only prompts (\`prompts/get\`; Claude Code surfaces them as slash commands):

| Prompt | Arguments | Description |
| ------ | --------- | ----------- |
| \`triage\` | \`project?\` | Orient toward a triage workflow over the most recent run |
| \`why-flaky\` | \`test\`, \`project?\` | Diagnose why a named test is flaky |
| \`regression-since-pass\` | \`test\`, \`project?\` | Walk back from the last passing run to the change that broke it |
| \`explain-failure\` | \`signature\` | Root-cause explanation from a failure signature's recurrence history |
| \`tdd-resume\` | \`sessionId?\` | Resume the active TDD task from its current phase |
| \`wrapup\` | \`kind?\`, \`since?\` | The same wrap-up content the post-hooks emit automatically |

## Parameter Key

- **Required** parameters are unmarked
- **Optional** parameters have \`?\` suffix
- \`project\` filters to a Vitest project name
- \`state\` accepts: \`passed\`, \`failed\`, \`skipped\`, \`pending\`
- \`scope\` accepts: \`global\`, \`project\`, \`module\`, \`suite\`, \`test\`, \`note\`
`;

/**
 * The Effect-native `help` tool. `structuredContent.helpText` carries the
 * markdown reference.
 *
 * @public
 */
export const helpTool = Tool.make("help", {
	description: "List all available MCP tools with parameters. The markdown reference is in structuredContent.helpText.",
	success: HelpResult,
})
	.annotate(Tool.Title, "Help")
	.annotate(Tool.Readonly, true)
	.annotate(Tool.Destructive, false)
	.annotate(Tool.OpenWorld, false)
	.annotate(Tool.Idempotent, true);

/**
 * Handler for {@link helpTool}.
 *
 * @public
 */
export const handleHelp = (): Effect.Effect<HelpResultType> => Effect.succeed({ helpText: HELP_TEXT });
