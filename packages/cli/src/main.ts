/**
 * Assembled CLI program. Owns the process: resolves the project directory, wires the
 * root platform (no database), and runs the root command through
 * `@effected/cli-kit`'s `CliRuntime.main` under `NodeRuntime.runMain`.
 *
 * `bin.ts` is the published bin shim (`#!/usr/bin/env node` +
 * `main()`); this module is also published as the `./main` subpath so the
 * carrier (`@vitest-agent/plugin`) can ship the same program behind its own
 * bin, threading its identity in through {@link MainOptions.distribution}.
 *
 * @packageDocumentation
 */

import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { CliAudience, CliRuntime } from "@effected/cli-kit";
import type { Distribution } from "@effected/kit";
import { PathResolutionLive, resolveProjectDir } from "@vitest-agent/engine";
import { Layer } from "effect";
import { Command } from "effect/cli";
import { agentCommand } from "./commands/agent.js";
import { coverageCommand } from "./commands/coverage.js";
import { dbCommand } from "./commands/db.js";
import { doctorCommand } from "./commands/doctor.js";
import { ProjectDir } from "./layers/project-data.js";
import { renderFailure } from "./lib/render-failure.js";
import { plainVersionFormatter } from "./lib/version-formatter.js";
import { CURRENT_CLI_VERSION } from "./version.js";

/**
 * The environment variable that overrides the detected audience
 * (`human` | `agent` | `ci`), read by `@effected/env`'s `Audience` through
 * `Config`. The `VITEST_AGENT_` prefix is the family's runtime-override
 * namespace (`VITEST_AGENT_CONSOLE`, `VITEST_AGENT_PROJECT_DIR`,
 * `VITEST_AGENT_CLI_CMD`); the `VITEST_REPORTER_` prefix survives only on the
 * two legacy logging variables.
 */
const AUDIENCE_ENV_VAR = "VITEST_AGENT_AUDIENCE";

const rootCommand = Command.make("vitest-agent").pipe(
	Command.withSharedFlags(CliAudience.flags()),
	Command.withSubcommands([dbCommand, doctorCommand, coverageCommand, agentCommand]),
);

/**
 * Options the carrier's bin shim passes to {@link main}.
 *
 * @public
 */
export interface MainOptions {
	/**
	 * The meta-package the bin was launched through (for example
	 * `@vitest-agent/plugin`), appended to `--version` as
	 * ` via <name> <version>`. Omitted for a direct install of this package.
	 */
	readonly distribution?: Distribution | undefined;
}

/**
 * Assembles and runs the CLI program, taking over the process. Not
 * re-exported from `index.ts` — a library consumer's import graph must not
 * pull in the process-owning module.
 *
 * The one `@effected/cli-kit` wiring: the root carries `CliAudience.flags()`
 * (`--audience <human|agent|ci>`, `--human`, `--agent`, `--ci`), runs through
 * `CliAudience.run`, and `CliRuntime.main`'s `env` option builds the
 * `@effected/env` services (`Audience` with the `VITEST_AGENT_AUDIENCE`
 * override, `TerminalEnv`, `CliTheme`, `CliInteractive`, the gated `Terminal`)
 * plus the kit's colour-decided help formatter, inside failure reporting.
 * `env.formatter` replaces only that formatter's `formatVersion` (no `v`
 * before the version), and `CliRuntime.main`'s `distribution` option wraps
 * it, so `--version` names the carrier (`via @vitest-agent/plugin <version>`)
 * when `options.distribution` is given; the kit provides the same value as
 * `CurrentDistribution`. `env.helpFlags` collapses the audience flags in
 * subcommand help to a one-line pointer; root `--help` still lists them. An
 * audience flag recomputes `CliInteractive` from the
 * TTY facts, so `--human` in an agent-detected shell (Claude Code's terminal)
 * at a real terminal may prompt.
 *
 * Output routing (hooks parse `agent *` stdout with jq, so stdout carries
 * only what a command writes as its result):
 *
 * - `env.log` makes `CliLog.layer` the one logger set, outermost: a
 *   `CliLogger` for ordinary lines and failure reports, plus a diagnostics
 *   sink that is silent unless `VITEST_REPORTER_LOG_LEVEL` is set (then
 *   NDJSON on stderr for every audience), plus an
 *   async NDJSON file when `VITEST_REPORTER_LOG_FILE` is set. The platform
 *   therefore installs no logger of its own (`ProjectDataLive` builds
 *   `PlatformLive` with `logger: false`: the engine's `LoggerLive` would
 *   otherwise replace this set inside the program). The project database
 *   layer is built under that logger, so what it logs while building (the
 *   engine's migration records) reaches the same sink.
 *   `format: "auto"`: NDJSON for an agent or a CI, plain lines for a person.
 *   `argv` (`process.argv.slice(2)`) lets the build-time records follow the
 *   audience flags too, so `--agent` with no agent detected is all NDJSON and
 *   `--human` in an agent shell is all plain, migration records included.
 * - Failures render through `renderFailure` on stderr, first line led by
 *   `vitest-agent: `. `env.displayPath` shows a defect's stack frames
 *   relative to the project directory (absolute when outside it).
 * - An explicit `--help` (or a bare group invocation) prints help on
 *   stdout. A usage error (unknown flag, bad value, unknown subcommand,
 *   conflicting audience flags) prints help AND the parse errors on stderr
 *   (`helpOnUsageError: "stderr"`), so stdout stays empty for a jq-piping
 *   hook.
 *
 * Exit codes are the kit's: `0` success (including bare `--help`), `64` a
 * usage error, `130` a cancelled prompt, `1` any other reported failure.
 * Commands that carry their own code (`db reset` / `db query`, `doctor`, the
 * `agent` sidecar family, `agent record`, `check-test-path`)
 * write their stderr line and record the code through `CliExit`, and succeed;
 * `CliRuntime.main` exits with it after the log sinks drain. No command
 * handler calls `process.exit`.
 *
 * @public
 */
export const main = (options: MainOptions = {}): void => {
	const env = process.env;

	// Resolve the project root used for `data.db` resolution. `resolveProjectDir`
	// honors `VITEST_AGENT_PROJECT_DIR` (then the MCP server's
	// `VITEST_AGENT_REPORTER_PROJECT_DIR`, then `CLAUDE_PROJECT_DIR`) before
	// `process.cwd()` so hook-driven invocations resolve the SAME database the
	// MCP server uses. Without this, a PostToolUse/SubagentStart hook that runs
	// from a sub-package cwd (e.g. a monorepo workspace with its own
	// package.json#name) resolves a different per-project `data.db`, so the
	// open TDD task lives in one DB while artifact/turn recording writes to
	// another — silently breaking evidence binding. The plugin's shared hook
	// lib exports `VITEST_AGENT_PROJECT_DIR` from `CLAUDE_PROJECT_DIR`.
	const projectDir = resolveProjectDir({ env, cwd: process.cwd() });

	// The root platform opens NO database: it supplies `ProjectDir` (the
	// resolved project directory every command reads), the path-resolution
	// services, and the Node services (`Stdio` / `Terminal` for the env layer,
	// `FileSystem` / `Path` for the log file sink). The project `data.db`
	// (`ProjectDataLive`) is attached with `Command.provide` to only the
	// commands that use it, so a hook command like `agent check-test-path` never
	// opens or migrates SQLite. A failure building that layer happens inside the
	// command's handler, still inside `CliRuntime.main`, so it still renders
	// through `renderFailure`.
	const platform = Layer.mergeAll(
		Layer.succeed(ProjectDir, { dir: projectDir, env }),
		PathResolutionLive(projectDir),
	).pipe(Layer.provideMerge(NodeServices.layer));

	const program = CliRuntime.main(CliAudience.run(rootCommand, { version: CURRENT_CLI_VERSION }), {
		platform,
		render: renderFailure,
		helpOnUsageError: "stderr",
		// `--version` names the carrier the bin was launched through, and the
		// kit provides it as `CurrentDistribution`.
		...(options.distribution !== undefined ? { distribution: options.distribution } : {}),
		env: {
			audienceEnvVar: AUDIENCE_ENV_VAR,
			formatter: plainVersionFormatter,
			// Subcommand help points at the root's audience flags in one line rather
			// than repeating them. The formatter is the whole program's: `db` and
			// `doctor` get this too, not only the `agent` subtree.
			helpFlags: { inheritedFlags: "summary" },
			// Paths the kit prints (a defect's stack frames, `Doc.print` file
			// targets) relative to the project directory; a path outside it (an
			// installed bin, a global store) stays absolute.
			displayPath: { relativeTo: projectDir },
			log: {
				envVar: "VITEST_REPORTER_LOG_LEVEL",
				format: "auto",
				// The build-time records honour --agent / --human only when handed argv.
				argv: process.argv.slice(2),
				file: { envVar: "VITEST_REPORTER_LOG_FILE" },
			},
		},
	});

	NodeRuntime.runMain(program);
};
