const RE_DIRECT = /^\s*vitest(\s|$)/;
const RE_RUNNER = /^\s*(npx|pnpx|bunx)\s+vitest(\s|$)/;
const RE_PM_EXEC = /^\s*(npm|pnpm|yarn|bun)\s+(exec|dlx|x)\s+vitest(\s|$)/;
// pnpm, yarn and bun run a local bin by name; npm does not.
const RE_PM_BIN = /^\s*(pnpm|yarn|bun)\s+vitest(\s|$)/;
const RE_NODE_BIN = /^\s*node\s+(\.\/)?node_modules\/\.bin\/vitest(\s|$)/;

const matchPmScript = (command: string, scripts: ReadonlySet<string>): boolean => {
	if (scripts.size === 0) return false;
	const trimmed = command.trimStart();
	for (const scriptName of scripts) {
		const escaped = scriptName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		const re = new RegExp(`^(npm|pnpm|yarn|bun)\\s+(run\\s+)?${escaped}(\\s|$)`);
		if (re.test(trimmed)) return true;
	}
	return false;
};

/**
 * Return `true` if the command invokes Vitest in any of the five
 * supported shapes. The `vitestScripts` set carries the names of
 * package.json scripts that were detected as containing `vitest`
 * (see {@link detectVitestScripts}).
 * @public
 */
export const isVitestInvocation = (command: string, vitestScripts: ReadonlySet<string>): boolean => {
	if (RE_DIRECT.test(command)) return true;
	if (RE_RUNNER.test(command)) return true;
	if (RE_PM_EXEC.test(command)) return true;
	if (RE_PM_BIN.test(command)) return true;
	if (RE_NODE_BIN.test(command)) return true;
	if (matchPmScript(command, vitestScripts)) return true;
	return false;
};

/**
 * Detect which package.json scripts invoke Vitest by inspecting the
 * `scripts` field. Resolves one hop of script reference (e.g.,
 * `"test": "pnpm test:unit && pnpm test:int"` finds vitest if either
 * `test:unit` or `test:int` mentions vitest). Multi-hop indirection
 * is a documented limitation.
 * @public
 */
export const detectVitestScripts = (scripts: Record<string, string>): Set<string> => {
	const directHits = new Set<string>();
	for (const [name, body] of Object.entries(scripts)) {
		if (/\bvitest\b/.test(body)) directHits.add(name);
	}
	// One-hop indirection: a script that runs another script which is
	// itself a vitest hit also counts.
	const includesScriptRef = (body: string, scriptName: string): boolean => {
		const escaped = scriptName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		const re = new RegExp(`(npm|pnpm|yarn|bun)\\s+(run\\s+)?${escaped}(\\s|$|&)`);
		return re.test(body);
	};
	for (const [name, body] of Object.entries(scripts)) {
		if (directHits.has(name)) continue;
		for (const hit of directHits) {
			if (includesScriptRef(body, hit)) {
				directHits.add(name);
				break;
			}
		}
	}
	return directHits;
};
