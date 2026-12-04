import type { RunScope, RunScopeFilter } from "../schemas/RunScope.js";

/**
 * The key of the scope that covers the whole suite.
 *
 * @public
 */
export const WHOLE_SCOPE_KEY = "all";

/**
 * What {@link makeRunScope} builds a scope from.
 *
 * @public
 */
export interface RunScopeInput {
	/** The project filter as given: one name or pattern, or several. */
	readonly projects?: ReadonlyArray<string> | string | undefined;
	/** The tag expressions as given. Vitest requires every one to match. */
	readonly tags?: ReadonlyArray<string> | string | undefined;
	/** The non-repeatable filters that applied. */
	readonly filters?: ReadonlyArray<RunScopeFilter> | undefined;
}

const FILTER_ORDER: ReadonlyArray<RunScopeFilter> = [
	"files",
	"testName",
	"changed",
	"related",
	"shard",
	"lastFailed",
	"sinceLastRun",
	"watch",
];

const asList = (value: ReadonlyArray<string> | string | undefined): ReadonlyArray<string> =>
	value === undefined ? [] : typeof value === "string" ? [value] : value;

/**
 * The project filter in its stored form: trimmed, deduplicated and sorted.
 * `null` when nothing is left, which is a run that was not narrowed by
 * project.
 *
 * @public
 */
export const normalizeScopeProjects = (
	projects: ReadonlyArray<string> | string | undefined,
): ReadonlyArray<string> | null => {
	const names = [
		...new Set(
			asList(projects)
				.map((name) => name.trim())
				.filter((name) => name.length > 0),
		),
	].sort();
	return names.length === 0 ? null : names;
};

/**
 * The tag filter in its stored form: one expression with its whitespace
 * collapsed. Several expressions, which Vitest requires to all match, become
 * one: each in parentheses, sorted, joined by `&&`. `null` when there is no
 * expression.
 *
 * @public
 */
export const normalizeScopeTags = (tags: ReadonlyArray<string> | string | undefined): string | null => {
	const expressions = [
		...new Set(
			asList(tags)
				.map((expression) => expression.trim().replace(/\s+/g, " "))
				.filter((expression) => expression.length > 0),
		),
	].sort();
	if (expressions.length === 0) return null;
	if (expressions.length === 1) return expressions[0] ?? null;
	return expressions.map((expression) => `(${expression})`).join(" && ");
};

/** Keeps a project name from being read as the key's own punctuation. */
const escapeKeyPart = (name: string): string => name.replace(/[%,;=]/g, (ch) => encodeURIComponent(ch));

/**
 * A scope's identity from its normalized project set and tag expression.
 *
 * @public
 */
export const runScopeKey = (projects: ReadonlyArray<string> | null, tags: string | null): string => {
	const parts: Array<string> = [];
	if (projects !== null) parts.push(`projects=${projects.map(escapeKeyPart).join(",")}`);
	if (tags !== null) parts.push(`tags=${tags}`);
	return parts.length === 0 ? WHOLE_SCOPE_KEY : parts.join(";");
};

/**
 * Build a run's scope from the filters it was given.
 *
 * @public
 */
export const makeRunScope = (input: RunScopeInput = {}): RunScope => {
	const projects = normalizeScopeProjects(input.projects);
	const tags = normalizeScopeTags(input.tags);
	const given = new Set(input.filters ?? []);
	const filters = FILTER_ORDER.filter((filter) => given.has(filter));
	return {
		key: runScopeKey(projects, tags),
		projects: projects === null ? null : [...projects],
		tags,
		repeatable: filters.length === 0,
		filters,
	};
};

/**
 * The scope of a run with no filter at all.
 *
 * @public
 */
export const WHOLE_RUN_SCOPE: RunScope = makeRunScope();

/**
 * Did the run cover the whole suite: every project, no tag filter, and no
 * narrower filter?
 *
 * @public
 */
export const isWholeRun = (scope: RunScope): boolean => scope.repeatable && scope.key === WHOLE_SCOPE_KEY;

const FILTER_LABELS: Readonly<Record<RunScopeFilter, string>> = {
	files: "a file filter",
	testName: "a test name pattern",
	changed: "changed files",
	related: "related files",
	shard: "a shard",
	lastFailed: "the last failures",
	sinceLastRun: "changes since the last run",
	watch: "a watch rerun",
};

/**
 * One line that says what a run covered, for a person or an agent.
 *
 * @public
 */
export const formatRunScope = (scope: RunScope): string => {
	const parts: Array<string> = [];
	if (scope.projects !== null) {
		parts.push(`${scope.projects.length === 1 ? "project" : "projects"} ${scope.projects.join(", ")}`);
	}
	if (scope.tags !== null) parts.push(`tags ${scope.tags}`);
	const slice = parts.length === 0 ? "the whole suite" : parts.join(", ");
	if (scope.repeatable) return slice;
	return `${slice}, narrowed by ${scope.filters.map((filter) => FILTER_LABELS[filter]).join(" and ")}`;
};
