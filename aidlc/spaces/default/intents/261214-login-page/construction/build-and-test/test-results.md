# Test Results: Login Page Interface

All runs used Node 22.12.0, after `npm ci`. Run date: 2026-12-14.

## Build

| Command | Exit | Result |
|---|---|---|
| `npm run typecheck` | 0 | `tsc --noEmit` clean |
| `npm run build` | 0 | Compiled successfully. Routes: `/` (static), `/_not-found` (static), `/login` (static). `out/login/index.html` written. |

## Unit tests

| Command | Exit | Files | Tests | Passed | Failed | Skipped |
|---|---|---|---|---|---|---|
| `npx vitest run src/ui/login/loginForm.test.ts src/adapters/auth/PlaceholderSignInGateway.test.ts` (from `unit-test-instructions.md`) | 0 | 2 | 18 | 18 | 0 | 0 |
| `npx vitest run` (full suite, regression check) | 0 | 11 | 76 | 76 | 0 | 0 |

- The full suite has 58 existing tests and 18 new ones. No existing test failed.
- No pre-change baseline was recorded, because Vitest could not start before the dependency reinstall. The 58 existing tests passing on the changed tree is the regression evidence.
- No coverage floor applies (express scope, Minimal strategy), so no coverage run was made.

## Browser check (real browser engine)

The static export (`out/`) was served with `python3 -m http.server 4173`. `/login/` was then exercised in the Claude desktop app's built-in Chromium-based browser pane.

| Check | Requirement | Observed | Result |
|---|---|---|---|
| Page loads with title "Sign in · Throughline", Email and Password fields, Show password and Sign in buttons | FR1.1, FR2.1 | As expected | Pass |
| Empty submit | FR3.1, FR3.3, FR3.4, NFR1 | "Enter your email address." and "Enter your password." in a `role="alert"` list; both inputs `aria-invalid="true"`; focus moved to the error list | Pass |
| Invalid email `not-an-email` | FR3.2 | "Enter a valid email address." | Pass |
| Show password toggle | FR2.2 | Input type became `text`; button reads "Hide password" with `aria-pressed="true"` | Pass |
| Valid submit `test@example.test` / test password | FR4.2, FR4.3 | Button read "Signing in..." and was disabled; then re-enabled with "Sign-in isn't connected yet. This screen is a preview." in the `role="status"` region; no error list | Pass |
| No credential storage | NFR2 | localStorage, sessionStorage and cookies unchanged after submit; URL unchanged (no credentials in the query) | Pass |
| No forgot / create account / remember-me controls | FR2.3 | None present | Pass |
| "Back to planner" link | FR5.3 | Present, `href="/"` | Pass |
| Light and dark themes | FR5.1, FR5.2 | Both render with the existing tokens; inputs styled in both | Pass |

- FR4.4 (a rejected sign-in shows the error) cannot be triggered in the browser, because the placeholder never rejects. It is covered by a unit test in Node.
- FR1.2 (no planner data on the login page) was checked by reading the code, and confirmed by localStorage being unchanged.

## Failures

None.
