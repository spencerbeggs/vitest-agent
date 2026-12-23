// CLI coverage command -- coverage as its own CI status (issue 808).
//
// `check` reads the newest recorded coverage of one scope and exits 1 on a
// regression against the scope's baseline or a missed coverage target. It
// runs no tests: it is a separate step after a coverage run.

import { CliExit, CliFormat } from "@effected/cli-kit";
import { coverageCheckEffect, coverageRebaselineEffect } from "@vitest-agent/engine";
import { Console, DateTime, Effect, Option } from "effect";
import { Command, Flag } from "effect/cli";
import { ProjectDataLive, ProjectDir } from "../layers/project-data.js";
import { formatCoverageCheck, formatCoverageRebaseline } from "../lib/format-coverage-check.js";

const formatOption = Flag.withDefault(Flag.Literals("format", ["markdown", "json"]), "markdown");

const scopeOption = Flag.String("scope").pipe(
	Flag.withDescription(
		"Scope key to read: `all` (default), or `projects=<a>,<b>;tags=<expr>` as `run_tests` and `test_trends` report it",
	),
	Flag.optional,
);

const projectOption = Flag.String("project").pipe(
	Flag.withDescription("Project whose coverage run to read (default: the newest coverage run in the scope)"),
	Flag.optional,
);

const toleranceOption = Flag.Literals("tolerance", ["strict", "standard", "lenient"]).pipe(
	Flag.withDescription(
		"Slack below the baseline: strict allows none, standard ignores a dip inside the same whole percent, lenient allows two more points",
	),
	Flag.withDefault("standard"),
);

const allowRegressionOption = Flag.Boolean("allow-regression").pipe(
	Flag.withDescription("Report a regression against the baseline without failing on it"),
	Flag.withDefault(false),
);

const allowMissedTargetsOption = Flag.Boolean("allow-missed-targets").pipe(
	Flag.withDescription("Report a missed coverage target without failing on it"),
	Flag.withDefault(false),
);

const checkCommand = Command.make(
	"check",
	{
		scope: scopeOption,
		project: projectOption,
		tolerance: toleranceOption,
		allowRegression: allowRegressionOption,
		allowMissedTargets: allowMissedTargetsOption,
		format: formatOption,
	},
	({ scope, project, tolerance, allowRegression, allowMissedTargets, format }) =>
		Effect.gen(function* () {
			const result = yield* coverageCheckEffect({
				scope: Option.getOrUndefined(scope),
				project: Option.getOrUndefined(project),
				tolerance,
				regression: !allowRegression,
				targets: !allowMissedTargets,
			});
			yield* format === "json"
				? CliFormat.printJson(result, { escape: "invisible" })
				: Console.log(formatCoverageCheck(result));
			if (!result.ok) yield* CliExit.set(1);
		}),
).pipe(
	Command.withDescription(
		"Judge the newest recorded coverage against its baseline and the coverage targets; exits 1 on a regression or a missed target",
	),
	Command.provide(ProjectDataLive),
);

const rebaselineCommand = Command.make(
	"rebaseline",
	{ scope: scopeOption, project: projectOption, format: formatOption },
	({ scope, project, format }) =>
		Effect.gen(function* () {
			// Human-only, as `db reset` is: an agent that lowers the baseline
			// makes its own regression pass.
			const agentId = (yield* ProjectDir).env.VITEST_AGENT_AGENT_ID;
			if (agentId !== undefined && agentId.length > 0) {
				yield* Console.error("coverage rebaseline is human-only; raise coverage, or ask a person to accept the drop");
				return yield* CliExit.set(4);
			}
			const now = DateTime.formatIso(yield* DateTime.now);
			const result = yield* coverageRebaselineEffect(
				{ scope: Option.getOrUndefined(scope), project: Option.getOrUndefined(project) },
				now,
			);
			yield* format === "json"
				? CliFormat.printJson(result, { escape: "invisible" })
				: Console.log(formatCoverageRebaseline(result));
			if (result.status === "no-coverage") yield* CliExit.set(1);
		}),
).pipe(
	Command.withDescription(
		"Accept the newest recorded coverage totals as the baseline of a scope (human-only; blocked in agent contexts)",
	),
	Command.provide(ProjectDataLive),
);

const coverageParent = Command.make("coverage").pipe(
	Command.withDescription("Check recorded coverage against its baseline and targets"),
);

export const coverageCommand = coverageParent.pipe(Command.withSubcommands([checkCommand, rebaselineCommand]));
