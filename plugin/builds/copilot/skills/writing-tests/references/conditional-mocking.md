# Conditional mocking

Use `vi.when` (Vitest 5.0.0) when a mock must return different results for different arguments. It replaces an `if` or `switch` chain inside `mockImplementation`. On an earlier Vitest, keep `mockImplementation`.

```ts
import { expect, test, vi } from "vitest";

test("returns user data", async () => {
  const db = { findById: vi.fn<FindById>() };

  vi.when(db.findById)
    .calledWith(1)
    .thenResolve({ id: 1, name: "Ella" })
    .calledWith(2)
    .thenResolve({ id: 2, name: "Gracie" });

  await expect(getUserById(db, 1)).resolves.toEqual({ id: 1, name: "Ella" });
});
```

`calledWith(...args)` declares a behavior. A `then*` method attaches an action to it.

| Action | Same as |
| --- | --- |
| `thenReturn(value)` | `mockReturnValue(value)` |
| `thenThrow(error)` | `mockThrow(error)` |
| `thenResolve(value)` | `mockResolvedValue(value)` |
| `thenReject(error)` | `mockRejectedValue(error)` |

Each has a `Once` form, such as `thenRejectOnce`, which is the same as passing `{ times: 1 }`.

## Two orders to get right

- **Behaviors match first-in-first-out.** The first `calledWith` whose arguments match the call wins. Register a specific matcher before a broad one such as `expect.any(String)`.
- **Actions on one behavior are used last-in-first-out.** Register the action with no `times` limit first, then the limited ones that override it for a while.

```ts
vi.when(fetchInstance)
  .calledWith("/data/config.json")
  .thenResolve(new Response("{}")) // every call after the first
  .thenRejectOnce(new Error("network error")); // the first call
```

- **A new behavior that an existing one already matches is merged into it.** After `calledWith(expect.any(String))`, a later `calledWith("admin@example.com")` adds its action to the broad behavior. It does not create a narrower one. Register the narrow behavior first.

## Calls that match nothing

A call that matches no behavior runs the spy's original implementation, or returns `undefined` when there is none. That hides a call the test did not expect. Choose one of these:

- **`vi.when(spy, { onUnmatched: "throw" })`** fails the test on an unregistered call and names the arguments. Use it by default for a mock of a collaborator.
- **`{ onUnmatched: (...args) => value }`** computes a fallback.
- **A broad `calledWith` registered last** returns, rejects or throws for everything else.

## Prove every behavior was used

```ts
const w = vi.when(db.findById).calledWith(1).thenResolveOnce(ella).calledWith(2).thenResolveOnce(gracie);

await loadDashboard(db);

expect(w).toHaveBeenExhausted();
```

The assertion fails and lists each behavior that was never matched. An action with no `times` limit counts as used after one call.

## Cleanup

Declare the chain with `using` to restore the spy when the block exits: `using w = vi.when(spy).calledWith("hello").thenReturn("mocked")`. The runtime requirements are in [resource cleanup](resource-cleanup.md).

## When not to use it

Use `mockReturnValue` when the mock returns one value whatever the arguments. Assert on what the code under test returns, not on what the mock was told to return.
