# Unit Test Instructions: Login Page Interface

## Framework and configuration

- Vitest, as already configured in `vitest.config.ts`: `environment: 'node'`, `include: ['src/**/*.test.ts']`, `@/` alias to `src/`. No configuration change is needed.
- Tests are pure TypeScript (`*.test.ts`); there is no DOM environment, so React components are not rendered in tests.

## Run this work's tests

From the workspace root:

```bash
npx vitest run src/ui/login/loginForm.test.ts src/adapters/auth/PlaceholderSignInGateway.test.ts
```

The existing suite must stay green; Build and Test runs it in full. Baseline it before changes with:

```bash
npx vitest run
```

## Tests (Minimal strategy, about 11)

| File | Covers |
|---|---|
| `src/ui/login/loginForm.test.ts` | Valid input (happy path), FR3.1 empty email, FR3.2 invalid emails (table-driven), FR3.3 empty password, error order, FR2.2 toggle, FR4.3 preview outcome, FR4.4 error outcome and fallback message |
| `src/adapters/auth/PlaceholderSignInGateway.test.ts` | FR4.1 resolves `not-connected` (happy path), resolves after the configured delay (fake timers), NFR2 nothing stored |

## Expected coverage targets

- No line-coverage floor applies to the express scope. Every validation rule and sign-in outcome has at least one test, and each new module has a happy-path test.

## Mocking and stubbing

- The gateway is an interface: tests pass a `PlaceholderSignInGateway` with `delayMs: 0`, or an inline fake whose `signIn` rejects.
- Use `vi.useFakeTimers()` only in the delay test, and restore real timers after it.
- For NFR2, stub `globalThis.localStorage` / `sessionStorage` with an in-memory object and assert it stays empty after `signIn`.

## Test data

- Inline literals only (for example `alex@example.com` / `correct horse`). No fixtures and no real credentials.
