// CLI record command -- write session/turn data to the database.
//
// Hook scripts in plugins/claude-code/hooks/ shell out to these subcommands. The
// record-turn and record-session libs (in ../lib) implement the actual
// write effects; commands here are thin `effect/cli` wrappers.

import { CliExit, CliFormat, Fmt } from "@effected/cli-kit";
import type { RunInvocationMethod } from "@vitest-agent/engine";
import {
	ChangeKind,
	DataReader,
	DataStore,
	dispatchRecordTddArtifactEffect,
	recordRunWorkspaceChangesEffect,
	recordSessionEnd,
	recordSessionStart,
	recordTurnEffect,
} from "@vitest-agent/engine";
import type { ArtifactKind, ArtifactSuite } from "@vitest-agent/sdk";
import { Effect, Option, Schema } from "effect";
import { Argument, Command, Flag } from "effect/cli";
import { ProjectDataLive } from "../layers/project-data.js";
import { nowIso } from "./flag-defaults.js";

/**
 * The `record` family's one failure line, `record <name>: <error>`, with exit
 * code 1. It runs in place of the stdout write, so stdout stays empty.
 */
const reportFailure =
	(name: string) =>
	(err: unknown): Effect.Effect<void, never, CliExit> =>
		CliExit.report(1, `record ${name}: ${Fmt.describe(err)}`);

const chatId = Flag.String("chat-id").pipe(
	Flag.withDescription("Host chat id (`session_id` in the Claude Code hook envelope; equivalent in other clients)"),
);

const occurredAt = Flag.String("occurred-at").pipe(
	Flag.withDefault(nowIso),
	Flag.withDescription("ISO 8601 timestamp; defaults to now"),
);

const payloadArg = Argument.String("payload-json").pipe(
	Argument.withDescription("Stringified JSON payload (validated against TurnPayload)"),
);

const project = Flag.String("project");
const cwd = Flag.String("cwd");
const projectOptional = Flag.optional(Flag.String("project"));
const cwdOptional = Flag.optional(Flag.String("cwd"));

const turnSubcommand = Command.make(
	"turn",
	{ chatId, occurredAt, project: projectOptional, cwd: cwdOptional, payload: payloadArg },
	({ chatId, occurredAt, project, cwd, payload }) =>
		recordTurnEffect({
			chatId,
			payloadJson: payload,
			occurredAt,
			...(project._tag === "Some" && { project: project.value }),
			// Ambient input: the engine program never reads process.cwd() itself.
			cwd: cwd._tag === "Some" ? cwd.value : process.cwd(),
		}).pipe(
			Effect.flatMap((result) => CliFormat.printJson(result, { indent: 0 })),
			Effect.catch(reportFailure("turn")),
		),
).pipe(Command.withDescription("Validate a TurnPayload JSON and write a turn row"));
const agentKind = Flag.Literals("agent-kind", ["main", "subagent"]).pipe(Flag.withDefault("main"));
const agentType = Flag.optional(Flag.String("agent-type"));
const parentChatId = Flag.optional(Flag.String("parent-chat-id"));
const triageWasNonEmpty = Flag.Boolean("triage-was-non-empty").pipe(Flag.withDefault(false));
const startedAt = Flag.String("started-at").pipe(Flag.withDefault(nowIso));

const sessionStartSubcommand = Command.make(
	"session-start",
	{
		chatId,
		project,
		cwd,
		agentKind,
		agentType,
		parentChatId,
		triageWasNonEmpty,
		startedAt,
	},
	(opts) =>
		recordSessionStart({
			chatId: opts.chatId,
			project: opts.project,
			cwd: opts.cwd,
			agentKind: opts.agentKind as "main" | "subagent",
			...(opts.agentType._tag === "Some" && { agentType: opts.agentType.value }),
			...(opts.parentChatId._tag === "Some" && {
				parentChatId: opts.parentChatId.value,
			}),
			triageWasNonEmpty: opts.triageWasNonEmpty,
			startedAt: opts.startedAt,
		}).pipe(
			Effect.flatMap((result) => CliFormat.printJson(result, { indent: 0 })),
			Effect.catch(reportFailure("session-start")),
		),
).pipe(Command.withDescription("Insert a new sessions row"));

const endedAt = Flag.String("ended-at").pipe(Flag.withDefault(nowIso));
const endReason = Flag.optional(Flag.String("end-reason"));

const sessionEndSubcommand = Command.make("session-end", { chatId, endedAt, endReason }, (opts) =>
	recordSessionEnd({
		chatId: opts.chatId,
		endedAt: opts.endedAt,
		endReason: opts.endReason._tag === "Some" ? opts.endReason.value : null,
	}).pipe(
		Effect.flatMap(() => CliFormat.printJson({ ok: true }, { indent: 0 })),
		Effect.catch(reportFailure("session-end")),
	),
).pipe(Command.withDescription("Update sessions.ended_at + end_reason"));

const artifactKindOpt = Flag.Literals("artifact-kind", [
	"test_written",
	"test_failed_run",
	"code_written",
	"test_passed_run",
	"refactor",
	"test_weakened",
]);
const filePathOpt = Flag.optional(Flag.String("file-path"));
const testCaseIdOpt = Flag.optional(Flag.Int("test-case-id"));
const testRunIdOpt = Flag.optional(Flag.Int("test-run-id"));
const testFirstFailureRunIdOpt = Flag.optional(Flag.Int("test-first-failure-run-id"));
const diffExcerptOpt = Flag.optional(Flag.String("diff-excerpt"));
const recordedAtOpt = Flag.String("recorded-at").pipe(Flag.withDefault(nowIso));
const chatIdOptional = Flag.optional(Flag.String("chat-id")).pipe(
	Flag.withDescription("Host chat id; omit when --tdd-task-id is supplied instead"),
);
const tddTaskIdOpt = Flag.optional(Flag.Int("tdd-task-id")).pipe(
	Flag.withDescription(
		"Explicit TDD task id escape hatch (issue #144): bypasses chat-id -> session -> task resolution entirely",
	),
);
const suiteOpt = Flag.Literals("suite", ["vitest", "bats"]).pipe(
	Flag.withDefault("vitest"),
	Flag.withDescription(
		"Explicit test-runner marker (issue #363): 'vitest' or 'bats'. Distinguishes a bats run-level artifact (no test_case_id) from a vitest one for the D2 phase-transition validator.",
	),
);

const tddArtifactSubcommand = Command.make(
	"tdd-artifact",
	{
		chatId: chatIdOptional,
		tddTaskId: tddTaskIdOpt,
		project: projectOptional,
		cwd: cwdOptional,
		artifactKind: artifactKindOpt,
		filePath: filePathOpt,
		testCaseId: testCaseIdOpt,
		testRunId: testRunIdOpt,
		testFirstFailureRunId: testFirstFailureRunIdOpt,
		diffExcerpt: diffExcerptOpt,
		recordedAt: recordedAtOpt,
		suite: suiteOpt,
	},
	(opts) =>
		Effect.gen(function* () {
			// Resolve filePath -> fileId via DataStore.ensureFile if provided.
			let fileId: number | undefined;
			if (opts.filePath._tag === "Some") {
				const ds = yield* DataStore;
				fileId = yield* ds.ensureFile(opts.filePath.value);
			}
			return yield* dispatchRecordTddArtifactEffect({
				...(opts.chatId._tag === "Some" && { chatId: opts.chatId.value }),
				...(opts.tddTaskId._tag === "Some" && { tddTaskId: opts.tddTaskId.value }),
				...(opts.project._tag === "Some" && { project: opts.project.value }),
				cwd: opts.cwd._tag === "Some" ? opts.cwd.value : process.cwd(),
				artifactKind: opts.artifactKind as ArtifactKind,
				...(fileId !== undefined && { fileId }),
				...(opts.testCaseId._tag === "Some" && { testCaseId: opts.testCaseId.value }),
				...(opts.testRunId._tag === "Some" && { testRunId: opts.testRunId.value }),
				...(opts.testFirstFailureRunId._tag === "Some" && {
					testFirstFailureRunId: opts.testFirstFailureRunId.value,
				}),
				...(opts.diffExcerpt._tag === "Some" && { diffExcerpt: opts.diffExcerpt.value }),
				recordedAt: opts.recordedAt,
				suite: opts.suite as ArtifactSuite,
			});
		}).pipe(
			Effect.flatMap((result) => CliFormat.printJson(result, { indent: 0 })),
			Effect.catch(reportFailure("tdd-artifact")),
		),
).pipe(Command.withDescription("Record a TDD artifact (D7: CLI-only)"));

const testCaseTurnsSubcommand = Command.make("test-case-turns", { chatId }, ({ chatId }) =>
	Effect.gen(function* () {
		const store = yield* DataStore;
		const reader = yield* DataReader;
		const updated = yield* store.backfillTestCaseTurns(chatId);
		const latestId = yield* reader.getLatestTestCaseForSession(chatId);
		const latestFailedId = yield* reader.getLatestTestCaseForSession(chatId, { state: "failed" });
		const latest = Option.getOrNull(yield* reader.getLatestInvocation());
		return {
			updated,
			latestTestCaseId: Option.getOrNull(latestId),
			latestFailedTestCaseId: Option.getOrNull(latestFailedId),
			latestRunAt: latest?.recordedAt ?? null,
			latestRunReason: latest?.reason ?? null,
		};
	}).pipe(
		Effect.flatMap((result) => CliFormat.printJson(result, { indent: 0 })),
		Effect.catch(reportFailure("test-case-turns")),
	),
).pipe(
	Command.withDescription("Backfill test_cases.created_turn_id from file_edits in the current session (BUG-2 fix)"),
);

const invocationMethodOpt = Flag.Literals("invocation-method", ["bash", "mcp", "cli"]).pipe(
	Flag.withDescription('How tests were invoked: "bash", "mcp", or "cli"'),
	Flag.withDefault("bash"),
);

const runTriggerSubcommand = Command.make(
	"run-trigger",
	{ chatId, invocationMethod: invocationMethodOpt },
	({ chatId, invocationMethod }) =>
		Effect.gen(function* () {
			const store = yield* DataStore;
			yield* store.associateLatestRunWithSession({
				chatId,
				invocationMethod: invocationMethod as RunInvocationMethod,
			});
		}).pipe(Effect.catch(reportFailure("run-trigger"))),
).pipe(Command.withDescription("Associate the latest test run with the current Claude Code session"));

const shaOpt = Flag.String("sha");
const parentShaOpt = Flag.optional(Flag.String("parent-sha"));
const messageOpt = Flag.optional(Flag.String("message"));
const authorOpt = Flag.optional(Flag.String("author"));
const committedAtOpt = Flag.optional(Flag.String("committed-at"));
const branchOpt = Flag.optional(Flag.String("branch"));
const projectOpt = Flag.optional(Flag.String("project"));
/**
 * The changed files, decoded at parse time: a malformed array or an unknown
 * `changeKind` is a usage error before anything reaches the database.
 */
const ChangedFiles = Schema.fromJsonString(
	Schema.Array(Schema.Struct({ filePath: Schema.String, changeKind: ChangeKind })),
);
const filesArg = Argument.String("files-json").pipe(
	Argument.withSchema(ChangedFiles),
	Argument.withDescription('JSON array of {"filePath","changeKind"} objects'),
);

const runWorkspaceChangesSubcommand = Command.make(
	"run-workspace-changes",
	{
		sha: shaOpt,
		parentSha: parentShaOpt,
		message: messageOpt,
		author: authorOpt,
		committedAt: committedAtOpt,
		branch: branchOpt,
		project: projectOpt,
		files: filesArg,
	},
	(opts) =>
		Effect.gen(function* () {
			return yield* recordRunWorkspaceChangesEffect({
				sha: opts.sha,
				...(opts.parentSha._tag === "Some" && { parentSha: opts.parentSha.value }),
				...(opts.message._tag === "Some" && { message: opts.message.value }),
				...(opts.author._tag === "Some" && { author: opts.author.value }),
				...(opts.committedAt._tag === "Some" && { committedAt: opts.committedAt.value }),
				...(opts.branch._tag === "Some" && { branch: opts.branch.value }),
				...(opts.project._tag === "Some" && { project: opts.project.value }),
				files: opts.files,
			});
		}).pipe(
			Effect.flatMap((result) => CliFormat.printJson(result, { indent: 0 })),
			Effect.catch(reportFailure("run-workspace-changes")),
		),
).pipe(Command.withDescription("Record a commit + its changed files (driven by post-commit hook)"));

export const recordCommand = Command.make("record").pipe(
	Command.withSubcommands([
		turnSubcommand,
		sessionStartSubcommand,
		sessionEndSubcommand,
		tddArtifactSubcommand,
		runWorkspaceChangesSubcommand,
		runTriggerSubcommand,
		testCaseTurnsSubcommand,
	]),
	Command.withDescription(
		"Hook write surface (Decision D3): turn, session-start, session-end, tdd-artifact, run-workspace-changes",
	),
	Command.provide(ProjectDataLive),
);
