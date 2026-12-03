/**
 * Map a tagged-error `_tag` to the exit code of the `agent register-agent` /
 * `agent end-agent` family. Unknown tags collapse to `5` (other unexpected
 * defect).
 *
 * @internal
 */
export const exitCodeForTag = (tag: string): number => {
	switch (tag) {
		case "RegistrationConflictError":
			return 1;
		case "SidecarTimeoutError":
			return 2;
		case "DataStoreError":
			return 3;
		case "ProjectIdentityNotResolvableError":
			return 4;
		default:
			return 5;
	}
};

/**
 * The exit code for a squashed failure: the sidecar family's code for its
 * `_tag`, or the defect code when it has no string tag. The `codeOf` that
 * `orReportCause` hands to `CliExit.reportCause`.
 *
 * @internal
 */
export const failureCode = (error: unknown): number => {
	try {
		const tag = (error as { readonly _tag?: unknown } | null | undefined)?._tag;
		return exitCodeForTag(typeof tag === "string" ? tag : "Defect");
	} catch {
		// A throwing getter must not turn a reported failure into a defect.
		return exitCodeForTag("Defect");
	}
};
