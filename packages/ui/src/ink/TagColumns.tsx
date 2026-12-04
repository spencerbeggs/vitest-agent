/** @jsxRuntime automatic */
/**
 * Fixed-width tag-count columns for aggregate rows in the `stream` view.
 * Every row renders every tag in the view's union so the columns align
 * across rows; a zero count is dimmed gray, a nonzero count cyan. Each
 * cell is the tag label, a colon, and a 4-digit right-aligned count;
 * cells sit two spaces apart.
 */

import { Fmt } from "@effected/cli-kit";
import { Styled } from "@effected/cli-kit/ui";
import { Text } from "ink";
import type { FC } from "react";
import { VitestAgentTokens } from "../theme.js";

/**
 * Compute the view-level tag union: the alphabetically sorted set of tag
 * names across every row's tag counts. A single tag that every test in the
 * view carries says nothing (the whole view is one kind), so it collapses
 * to empty and the view renders no tag columns. A lone tag on only some of
 * the tests is kept: tags are authored per file, and the untagged rest
 * carry none (issue 816).
 *
 * @param rows - each row's per-tag test counts
 * @param totalTests - how many tests the rows hold in all; when omitted, a
 * lone tag is kept, because nothing shows that every test carries it
 * @public
 */
export const tagUnion = (
	rows: ReadonlyArray<Record<string, number> | undefined>,
	totalTests?: number,
): ReadonlyArray<string> => {
	const counts = new Map<string, number>();
	for (const row of rows) {
		for (const [tag, count] of Object.entries(row ?? {})) counts.set(tag, (counts.get(tag) ?? 0) + count);
	}
	if (counts.size === 0) return [];
	if (counts.size === 1 && totalTests !== undefined) {
		const [only] = counts.values();
		if ((only ?? 0) >= totalTests) return [];
	}
	return [...counts.keys()].sort((a, b) => a.localeCompare(b));
};

/**
 * Props for the `TagColumns` component.
 *
 * @public
 */
export interface TagColumnsProps {
	/** The view-level tag union — every row renders every tag in it. */
	readonly tags: ReadonlyArray<string>;
	/** This row's per-tag test counts; tags absent here render a dimmed 0. */
	readonly counts?: Record<string, number> | undefined;
}

/**
 * Renders one row's fixed-width tag cells for the given tag union.
 * Renders nothing when the union is empty.
 *
 * @public
 */
export const TagColumns: FC<TagColumnsProps> = ({ tags, counts }) => {
	if (tags.length === 0) return null;
	return (
		<Text>
			{tags.map((tag, i) => {
				const count = counts?.[tag] ?? 0;
				return (
					<Styled key={tag} token={count > 0 ? VitestAgentTokens.tag : VitestAgentTokens.zero}>
						{i > 0 ? "  " : ""}
						{tag}:{Fmt.pad(String(count), 4, { align: "right" })}
					</Styled>
				);
			})}
		</Text>
	);
};
