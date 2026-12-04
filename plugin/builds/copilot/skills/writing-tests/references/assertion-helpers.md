# Assertion helpers

Write a helper when two or more tests make the same group of `expect` calls. Name it for the property it checks, such as `expectValidUser`.

## Wrap the helper in `vi.defineHelper`

A failure inside a plain helper function points at the line inside the helper. Every test that calls the helper then reports the same line. `vi.defineHelper` (Vitest 4.1.0) removes the helper's frames, so the failure points at the call in the test.

```ts
import { expect, test, vi } from "vitest";

const expectValidUser = vi.defineHelper((user: { id?: string; email?: string }) => {
  expect(user).toHaveProperty("id");
  expect(user.email).toMatch(/@/);
});

test("returns a valid user", async () => {
  expectValidUser(await fetchUser("alice")); // a failure is reported on this line
});
```

- **Export the helper from the project's shared test utilities.** Do not define it again in each file.
- **Keep one property per helper.** A helper that checks five unrelated things hides which one the test is about.
- **Pass the value in.** A helper that fetches its own subject hides the action the test performs.

## When to write a matcher instead

Write a matcher with `expect.extend` when the check should read as `expect(value).toBeX()`, needs `.not`, or is used as an asymmetric matcher inside `toEqual`.

```ts
expect.extend({
  toBeIsoDate(received: unknown) {
    return {
      pass: typeof received === "string" && !Number.isNaN(Date.parse(received)),
      message: () => `${String(received)} is${this.isNot ? " not" : ""} an ISO date`,
    };
  },
});
```

- **Do not invert `pass` for `isNot`.** Vitest does that.
- **Declare the matcher's type.** Add it to the `Matchers<R, T>` interface in an ambient file that imports `vitest`, and include that file in the test `tsconfig.json`.
- **Register matchers in a setup file** named in `test.setupFiles`, so every test file has them.

## When to leave the assertions inline

Leave them inline when only one test makes them, or when the two tests check different properties with similar code.
