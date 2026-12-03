import { Data } from "effect";

/**
 * A hook `record` program refused its input: the chat or TDD task it names is
 * unknown or already closed, or the payload is not what the program reads.
 * `message` is the one-line reason the CLI prints.
 *
 * @public
 */
export class RecordError extends Data.TaggedError("RecordError")<{
	readonly message: string;
}> {}
