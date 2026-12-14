# Code Summary: Login Page Interface

## Files created

| File | Purpose |
|---|---|
| `src/app/login/page.tsx` | `/login` App Router page (static export), metadata "Sign in · Throughline" |
| `src/ui/login/LoginScreen.tsx` | Client login screen: email/password form, show/hide toggle, alert list, status line, "Back to planner" link; rendered outside the planner providers |
| `src/ui/login/loginForm.ts` | Pure logic: `validateLoginForm`, `passwordToggle`, `attemptSignIn`, `LOGIN_MESSAGES` |
| `src/ui/login/loginForm.test.ts` | Unit tests for validation, toggle and sign-in outcomes (16 cases including table rows) |
| `src/adapters/auth/PlaceholderSignInGateway.ts` | Placeholder `SignInGateway`: no network, stores nothing, resolves `not-connected` after a configurable delay |
| `src/adapters/auth/PlaceholderSignInGateway.test.ts` | Unit tests for the placeholder gateway (4 tests) |

## Files modified

| File | Change |
|---|---|
| `src/application/ports/index.ts` | Added `SignInCredentials`, `SignInResult`, `SignInGateway` port |
| `src/composition/container.ts` | Added `createSignInGateway()`, separate from `createContainer` |
| `src/app/globals.css` | Email/password inputs added to the shared input selector; a `/* login */` style block using existing tokens |

The README and other config files were not changed.

## Key implementation decisions

- Sign-in goes through a `SignInGateway` port, so a real service (Supabase, Firebase, your own API) only has to implement `signIn`.
- All form behaviour lives in `loginForm.ts` with no React import, so it can be tested under the existing node-environment Vitest setup.
- `attemptSignIn` trims the email, catches gateway rejections, and returns them as `{ kind: 'error' }` with a fallback message. Errors are never swallowed silently.
- `PlaceholderSignInGateway` throws `RangeError` for a negative or non-numeric delay. One extra test covers this.
- The status region (`role="status"`) is always rendered so screen readers announce the preview message. The errors list takes focus when it appears.
- Credentials exist only in component state. Nothing is written to storage, the URL or the console.

## Test coverage summary

- Tests written: 2 files, 18 tests. They cover every validation rule (FR3.1-FR3.3), the toggle (FR2.2), the preview and error outcomes (FR4.3, FR4.4), the placeholder gateway (FR4.1) and no storage use (NFR2).
- At first Vitest could not start: `node_modules` lacked rolldown's native binding, and the shell defaulted to Node 16. At your request, dependencies were reinstalled with `npm ci` under Node 22 (`.nvmrc`). That changed `node_modules` only, not the lockfile or any source.
- Unit-scoped command: 2 files, **18/18 passed**.
- Full suite (`npx vitest run`): 11 files, **76/76 passed** (58 existing + 18 new). No regressions.
- `npm run typecheck` (Node 22) passes. It also passed on the unchanged tree before the edits.

## Tests written but not executed

- None. All new tests and the existing suite ran and passed.
- **Static build (`npm run build`): not run here.** It overwrites the existing `out/` folder, so it is left to Build and Test. `out/login/index.html` is not yet confirmed.

## Deviations from the plan

- Step 2's pre-change baseline was never recorded, because the runner could not start before the edits. Instead, the 58 existing tests were confirmed passing after the change. That box is left unticked.
- Step 10's build is left to Build and Test (see above). That box is left unticked.
- One extra test was added (invalid delay value), and three extra `data-testid` attributes (`login-errors`, `login-status`, `login-back`).
