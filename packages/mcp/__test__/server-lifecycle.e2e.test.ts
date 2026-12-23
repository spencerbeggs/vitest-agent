/**
 * Server lifecycle over real stdio: the built `vitest-agent-mcp` bin is
 * spawned as a child process and driven with newline-framed JSON-RPC.
 *
 * Contracts the bin owns (not the server layer): the initialize
 * handshake advertises `vitest-agent`, stderr never carries protocol bytes
 * and is silent for a clean session, and stdin EOF ends the process with
 * exit 0 promptly (a client disconnect is the ordinary end of every session,
 * not a crash — without a custom teardown `runMain` would report 130).
 * A client that closes the server's stdout ends it with exit 1, which also
 * proves the stdout capture passes write failures through; a malformed frame
 * is refused without ending the session.
 *
 * @module-tag e2e
 */

import { spawn } from "node:child_process";
import { once } from "node:events";
import { rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect } from "effect";
import { afterAll, describe, expect, it } from "vitest";
import { MCP_BIN, makeEnv, makeScratchProject, spawnMcp } from "./utils/mcp-process.js";

const scratch = makeScratchProject("server-lifecycle-e2e");
const ENV = makeEnv(scratch);

afterAll(() => {
	rmSync(dirname(scratch.projectDir), { recursive: true, force: true });
});

const run = <A, E>(effect: Effect.Effect<A, E, NodeServices.NodeServices>): Promise<A> =>
	Effect.runPromise(effect.pipe(Effect.provide(NodeServices.layer)));

describe("server lifecycle", () => {
	it("completes the initialize handshake and lists tools over real stdio", async () => {
		await run(
			Effect.scoped(
				Effect.gen(function* () {
					const server = yield* spawnMcp(ENV);
					const initialized = (yield* server.handshake()) as {
						readonly result: { readonly protocolVersion: string; readonly serverInfo: { readonly name: string } };
					};
					expect(initialized.result.serverInfo.name).toBe("vitest-agent");
					expect(initialized.result.protocolVersion).toBe("2025-11-25");
					yield* server.send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
					const listed = (yield* server.readUntilResponse(2)).response as {
						readonly result: { readonly tools: ReadonlyArray<{ readonly name: string }> };
					};
					expect(listed.result.tools.length).toBeGreaterThanOrEqual(2);
					expect(listed.result.tools.map((t) => t.name)).toContain("ping");
					yield* server.closeStdin;
				}),
			),
		);
	});

	it("stderr carries no protocol bytes and stays empty across handshake + ping", async () => {
		await run(
			Effect.scoped(
				Effect.gen(function* () {
					const server = yield* spawnMcp(ENV);
					yield* server.handshake();
					yield* server.send({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "ping", arguments: {} } });
					const pong = (yield* server.readUntilResponse(2)).response as {
						readonly result: { readonly structuredContent: { readonly message: string } };
					};
					expect(pong.result.structuredContent.message).toBe("pong");
					const stderr = yield* server.stderrSoFar;
					expect(stderr).not.toContain('"jsonrpc"');
					expect(stderr).not.toContain('"method"');
					expect(stderr).toBe("");
					yield* server.closeStdin;
				}),
			),
		);
	});

	it("exits non-zero with a diagnostic on stderr when startup fails", async () => {
		// A regular file where the XDG data directory should be makes
		// `resolveDataPath` / the SQLite layer fail before the server listens.
		const notADir = join(dirname(scratch.projectDir), "xdg-is-a-file");
		writeFileSync(notADir, "");
		await run(
			Effect.scoped(
				Effect.gen(function* () {
					const server = yield* spawnMcp({ ...ENV, XDG_DATA_HOME: notADir });
					const code = yield* server.exitCode.pipe(
						Effect.timeoutOrElse({ duration: "10 seconds", orElse: () => Effect.fail("did not exit" as const) }),
					);
					expect(code).not.toBe(0);
					expect(yield* server.stderrSoFar).not.toBe("");
				}),
			),
		);
	});

	it("exits 0 within two seconds of stdin closing", async () => {
		await run(
			Effect.scoped(
				Effect.gen(function* () {
					const server = yield* spawnMcp(ENV);
					yield* server.handshake();
					yield* server.closeStdin;
					const code = yield* server.exitCode.pipe(
						Effect.timeoutOrElse({ duration: "2 seconds", orElse: () => Effect.fail("did not exit" as const) }),
					);
					expect(code).toBe(0);
				}),
			),
		);
	});

	it("refuses a null id and invalid UTF-8, then keeps serving", async () => {
		await run(
			Effect.scoped(
				Effect.gen(function* () {
					const server = yield* spawnMcp(ENV);
					yield* server.handshake();
					yield* server.sendRaw('{"jsonrpc":"2.0","id":null,"method":"tools/list"}\n');
					expect(JSON.parse(yield* server.nextLine)).toMatchObject({ id: null, error: { code: -32600 } });
					yield* server.sendRaw(Uint8Array.from([0x22, 0xff, 0x22, 0x0a]));
					expect(JSON.parse(yield* server.nextLine)).toMatchObject({ id: null, error: { code: -32700 } });
					yield* server.send({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "ping", arguments: {} } });
					expect((yield* server.readUntilResponse(2)).response).toMatchObject({
						result: { structuredContent: { message: "pong" } },
					});
					yield* server.closeStdin;
				}),
			),
		);
	});

	it("exits 1 when the client has closed its stdout", async () => {
		const child = spawn(process.execPath, [MCP_BIN], { env: ENV, stdio: ["pipe", "pipe", "ignore"] });
		try {
			child.stdin.on("error", () => {});
			child.stdout.destroy();
			const exited = once(child, "exit", { signal: AbortSignal.timeout(20_000) });
			// Any request will do: its reply is the write that fails. Stdin stays open, so EOF cannot end the server.
			child.stdin.write(
				`${JSON.stringify({
					jsonrpc: "2.0",
					id: 1,
					method: "initialize",
					params: { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "e2e", version: "0" } },
				})}\n`,
			);
			expect((await exited)[0]).toBe(1);
		} finally {
			child.kill("SIGKILL");
		}
	});
});
