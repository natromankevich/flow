# Code Generation Plan: Login Page Interface

## Summary

- Builds: a `/login` page with an email + password form, a show/hide password toggle, validation, and a placeholder sign-in
- Touches: `src/app/login/page.tsx`, `src/ui/login/`, `src/application/ports/index.ts`, `src/adapters/auth/`, `src/composition/container.ts`, `src/app/globals.css`
- Tests: 2 new unit test files (about 11 tests) for validation, the toggle, the sign-in outcome and the placeholder gateway

## Context

- Zero-Unit express work. Inputs: `inception/requirements-analysis/requirements.md` (FR1-FR5, NFR1-NFR4) and the code knowledge base at `aidlc/spaces/default/codekb/flow/`.
- Testing Contract: test-after, Minimal strategy. Implement each layer, then write and run its tests. Existing tests stay green.
- No user stories in this plan; each step maps to the requirement IDs it implements.
- Brownfield: existing files are edited in place. The only existing files changed are `src/application/ports/index.ts`, `src/composition/container.ts` and `src/app/globals.css` (FR5.2 asks for that CSS change). The README and other configs are not touched.
- No data-model elements are added. Nothing is written to `localStorage`.

## Steps

### Step 1: Project structure [FR1.1]
- [x] Create the folders `src/app/login/`, `src/ui/login/` and `src/adapters/auth/` as files are added in the steps below. No configuration changes are needed: the static export already picks up a new App Router page.

### Step 2: Verify the test runner [NFR3, NFR4]
- [ ] Before writing code, run the existing suite once (`npx vitest run`) and record the baseline: total, passing, failing.
- [x] Confirm the unit-scoped command in `unit-test-instructions.md` runs under the existing `vitest.config.ts` (node environment, `src/**/*.test.ts`). No config change.

### Step 3: Sign-in port and placeholder adapter: implement [FR4.1, NFR2]
- [x] In `src/application/ports/index.ts`, add a `SignInGateway` interface: `readonly name: string; signIn(credentials: { email: string; password: string }): Promise<SignInResult>`. `SignInResult` is `{ status: 'signed-in' } | { status: 'not-connected' }`. A doc comment says a real service (Supabase, Firebase, your own API) only has to implement `signIn`.
- [x] Create `src/adapters/auth/PlaceholderSignInGateway.ts`. `signIn` waits a short, constructor-configurable delay (default 600 ms, 0 in tests), then resolves `{ status: 'not-connected' }`. It makes no network call and does not store, log or keep a reference to the credentials.
- [x] In `src/composition/container.ts`, export `createSignInGateway(): SignInGateway` returning a `PlaceholderSignInGateway`. This is separate from `createContainer`, so the login page never builds the planner workspace (FR1.2).

### Step 4: Sign-in port and placeholder adapter: write and run tests [FR4.1, NFR2, NFR4]
- [x] Create `src/adapters/auth/PlaceholderSignInGateway.test.ts`:
  - resolves `{ status: 'not-connected' }` for valid credentials (happy path);
  - leaves a fake `localStorage`/`sessionStorage` key-value store untouched (it is never given one, and the test checks a global stub stays empty);
  - resolves only after the configured delay, using fake timers.
- [x] Run the unit-scoped command; all pass.

### Step 5: Form logic (business logic): implement [FR2.2, FR3.1, FR3.2, FR3.3, FR3.5, FR4.2, FR4.3, FR4.4]
- [x] Create `src/ui/login/loginForm.ts` with pure functions and no React import:
  - `validateLoginForm({ email, password }): LoginFieldError[]` where `LoginFieldError = { field: 'email' | 'password'; message: string }`. Empty or whitespace email gives "Enter your email address." (FR3.1). An email not matching `^[^\s@]+@[^\s@]+\.[^\s@]+$` after trimming gives "Enter a valid email address." (FR3.2). An empty password gives "Enter your password." (FR3.3). Errors come in field order: email first, then password.
  - `passwordToggle(visible: boolean): { inputType: 'text' | 'password'; label: 'Hide password' | 'Show password' }` (FR2.2).
  - `attemptSignIn(gateway, credentials): Promise<SignInOutcome>` where `SignInOutcome = { kind: 'preview'; message } | { kind: 'signed-in' } | { kind: 'error'; message }`. `not-connected` maps to "Sign-in isn't connected yet. This screen is a preview." (FR4.3). A rejected promise maps to `{ kind: 'error' }` with the error's message, or "Something went wrong. Try again." when it has none (FR4.4). Errors are caught here and returned, never swallowed silently.

### Step 6: Form logic: write and run tests [FR2.2, FR3.1-FR3.3, FR4.3, FR4.4, NFR4]
- [x] Create `src/ui/login/loginForm.test.ts`:
  - valid email and password give no errors (happy path);
  - empty and whitespace-only email give "Enter your email address." (FR3.1);
  - `alex`, `alex@`, `@example.com` and `alex@example` each give "Enter a valid email address." (FR3.2, table-driven);
  - empty password gives "Enter your password." (FR3.3);
  - both fields empty give two errors, email first;
  - `passwordToggle(false)` / `passwordToggle(true)` return the right input type and label (FR2.2);
  - `attemptSignIn` with the placeholder gateway returns the preview message (FR4.3);
  - `attemptSignIn` with a fake gateway that rejects returns `kind: 'error'` with its message, and falls back to the default message for a non-Error rejection (FR4.4).
- [x] Run the unit-scoped command; all pass.

### Step 7: Frontend: implement the login screen [FR1.1, FR1.2, FR2.1, FR2.2, FR2.3, FR3.4, FR4.2, FR4.3, FR5.1, FR5.3, NFR1, NFR2]
- [x] Create `src/ui/login/LoginScreen.tsx` (`'use client'`), rendered outside the planner providers:
  - The heading "Sign in to Throughline", with the product name.
  - A `<form noValidate>` with labelled fields: Email (`type="email"`, `autoComplete="username"`, `data-testid="login-email"`) and Password (`type` from `passwordToggle`, `autoComplete="current-password"`, `data-testid="login-password"`).
  - A toggle `<button type="button" aria-pressed aria-controls>` with the label from `passwordToggle` (`data-testid="login-toggle-password"`).
  - A submit button "Sign in", which becomes "Signing in..." and is disabled while the call runs (`data-testid="login-submit"`).
  - Errors in `<ul className="note" role="alert" tabIndex={-1}>`, focused when shown, with `aria-invalid` and `aria-describedby` on the invalid fields.
  - The preview message in a `<p role="status">`.
  - A "Back to planner" `next/link` to `/` (`basePath` is applied by Next.js).
  - No "Forgot password?", "Create account" or "Remember me" controls.
  - Credentials stay in component state only and are never written to storage, the URL or the console.
  - It gets its gateway from `createSignInGateway()`.
- [x] Create `src/app/login/page.tsx` (server component) exporting `metadata` (title "Sign in · Throughline") and rendering `<LoginScreen />`.

### Step 8: Frontend: write and run its tests [NFR4]
- [x] The screen's behaviour lives in `loginForm.ts` and is covered by Step 6. Vitest runs without a DOM, so no rendered-component test is added (requirements, Out of Scope). Re-run the unit-scoped command and the full suite (`npx vitest run`) to confirm nothing regressed against the Step 2 baseline.

### Step 9: Styling [FR5.1, FR5.2]
- [x] In `src/app/globals.css`, add `input[type=email]` and `input[type=password]` to the existing input selector on line 165.
- [x] Add a small `.login` block: a centred card using the existing `--surface`, `--line-2` and `--ink-*` tokens, a password row with the toggle button beside the field, and spacing that matches `.field`. It works in light and dark through the existing custom properties.

### Step 10: Build configuration check [FR1.1, NFR3]
- [ ] Run `npm run typecheck` and `npm run build`. Confirm `out/login/index.html` exists. No config file changes.

### Step 11: Documentation and traceability
- [x] Doc comments on `SignInGateway` and `PlaceholderSignInGateway` explain how to plug in a real service. No README change (the README is yours; the summary notes it).

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:cff7d75ead70300a3346098ff62caa3129571437ff17d6c28091c2ae9e854e86",
  "contract_sha256": "sha256:8dc162b647d4a0393008077356256bc796702bc876b60dcef87cbd9e02362c9f"
}
```
