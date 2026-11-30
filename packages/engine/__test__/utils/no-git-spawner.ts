import { Effect, Layer, PlatformError } from "effect";
import { ChildProcessSpawner } from "effect/process";

/**
 * Stub for any spawner method `Git` never calls: it throws rather than
 * answering, so reaching one shows up instead of hiding behind a default.
 */
const unstubbed = (method: string) => (): never => {
	throw new Error(`ChildProcessSpawner double: ${method}() is not stubbed`);
};

/**
 * A spawner double standing in for a machine with no `git` on `PATH`: every
 * spawn fails with `NotFound`, which `Git` reports as a failed command, so
 * no repository root and no git remote are found.
 */
export const noGitSpawner = Layer.succeed(ChildProcessSpawner.ChildProcessSpawner, {
	spawn: () =>
		Effect.fail(
			PlatformError.systemError({
				_tag: "NotFound",
				module: "ChildProcess",
				method: "spawn",
				pathOrDescriptor: "git",
			}),
		),
	exitCode: unstubbed("exitCode"),
	streamString: unstubbed("streamString"),
	streamLines: unstubbed("streamLines"),
	lines: unstubbed("lines"),
	string: unstubbed("string"),
});
