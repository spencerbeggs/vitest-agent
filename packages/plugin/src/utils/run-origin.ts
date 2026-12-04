import { RuntimeEnv } from "@effected/env";
import type { RunOrigin } from "@vitest-agent/sdk";
import { Option } from "effect";

/**
 * Where a run executes, from the environment (issue #810).
 *
 * A run in CI carries the provider and whichever coordinates
 * `@effected/env`'s `RuntimeEnv` reads for it: the run, the attempt, the
 * job, the commit and the branch or tag. Anything else is a local run. The
 * result goes into `run.json`, so a run record uploaded from CI names the
 * commit and the CI run it came from.
 *
 * @internal
 */
export const runOriginOf = (env: Readonly<Record<string, string | undefined>>): RunOrigin => {
	const runtime = RuntimeEnv.fromRecord(env);
	if (Option.isNone(runtime.ci)) return { kind: "local" };
	const run = Option.getOrUndefined(runtime.ciRun);
	const coordinate = (value: Option.Option<string> | undefined): string | undefined => {
		const text = value === undefined ? undefined : Option.getOrUndefined(value);
		return text === undefined || text.length === 0 ? undefined : text;
	};
	const runId = coordinate(run?.runId);
	const attempt = coordinate(run?.attempt);
	const job = coordinate(run?.jobId);
	const commit = coordinate(run?.sha);
	const ref = coordinate(run?.refName);
	return {
		kind: "ci",
		provider: runtime.ci.value,
		...(runId !== undefined && { runId }),
		...(attempt !== undefined && { attempt }),
		...(job !== undefined && { job }),
		...(commit !== undefined && { commit }),
		...(ref !== undefined && { ref }),
	};
};
