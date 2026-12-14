# Requirements: Login Page Interface

## Intent Analysis

- **Request** [desc]: Initial description: "add login page interface".
- **Goal**: Give Throughline a finished-looking sign-in screen now, so a real sign-in service can be connected later without redesigning the UI [Q1].
- **Type**: New feature (UI only), brownfield.
- **Scope**: One new page and its form logic. The existing planner screens are not changed.
- **Complexity**: Simple.
- **Depth**: Minimal (express plan) [scope].

## Sources

- [desc] Initial description: "add login page interface"
- [scope] Workflow-selected scope: express (Minimal depth, Minimal test strategy)
- [Q1] Signing in is **interface only**: a placeholder, with no real authentication
- [Q2] The page is a **separate `/login` page** with its own URL
- [Q3] Sign-in method is **email and password**
- [Q4] Extras: **show/hide password toggle** only
- [codekb] `aidlc/spaces/default/codekb/flow/` (architecture.md, code-structure.md, business-overview.md, code-quality-assessment.md)

## Functional Requirements

### FR1 Login page route

- **FR1.1** The app shall serve a login page at the `/login` route, built as an App Router page (`src/app/login/page.tsx`) that is included in the static export and works under the configured `basePath` [Q2][codekb].
  - Pass: after `npm run build`, the export contains a login page (for example `out/login/index.html`), and opening `<basePath>/login/` shows the login form.
- **FR1.2** The login page shall not load or change planner data. It shall not mount the planner providers or show the "Loading your plan..." splash [codekb][assumption].
  - Pass: opening `/login` writes nothing to the `throughline.planner.v1` localStorage key.

### FR2 Login form

- **FR2.1** The form shall contain an email field (`type="email"`, `autocomplete="username"`), a password field (`type="password"`, `autocomplete="current-password"`) and a "Sign in" submit button [Q3].
- **FR2.2** The form shall include a show/hide password toggle. Activating it switches the password field between hidden and visible text, and its accessible label says which it will do ("Show password" / "Hide password") [Q4].
  - Pass: after one toggle the field's `type` is `text`; after a second it is `password` again.
- **FR2.3** The page shall not show "Forgot password?", "Create account" or "Remember me" controls [Q4].

### FR3 Validation

- **FR3.1** When the form is submitted with an empty email, the page shall show "Enter your email address." and shall not submit [Q3][assumption].
- **FR3.2** When the email is not a valid address (no `@`, or no text before or after it, checked with the same basic pattern in a pure function), the page shall show "Enter a valid email address." and shall not submit [assumption].
- **FR3.3** When the password is empty, the page shall show "Enter your password." and shall not submit [Q3][assumption].
- **FR3.4** Errors shall appear in the app's existing alert style (`<ul className="note" role="alert">`, as in `InitiativeEditorDialog.tsx`) and each invalid field shall have `aria-invalid="true"` [codekb].
- **FR3.5** Validation shall live in a pure TypeScript function (for example `validateLoginForm(input) -> errors[]`), separate from the React component [codekb][assumption].
  - Pass: unit tests in a `*.test.ts` file run under the existing Vitest setup.

### FR4 Placeholder sign-in

- **FR4.1** On a valid submit, the page shall call a single sign-in function behind an interface (for example `SignInGateway.signIn(email, password)`), whose only implementation for now is a placeholder that does no network call and stores no credentials [Q1].
- **FR4.2** While the placeholder call is running, the "Sign in" button shall be disabled and show "Signing in..." so the form cannot be submitted twice [assumption].
- **FR4.3** When the placeholder completes, the page shall show the message "Sign-in isn't connected yet. This screen is a preview." and shall not navigate away or set any signed-in state [Q1][assumption].
- **FR4.4** When the sign-in function rejects with an error, the page shall show its message in the alert area and enable the button again [assumption].

### FR5 Look and navigation

- **FR5.1** The page shall use the existing global stylesheet and design tokens (`.field`, `.btn`, the CSS custom properties) and look correct in both light and dark modes [codekb].
- **FR5.2** `globals.css` shall style `input[type="email"]` and `input[type="password"]` like the inputs it already styles [codekb].
- **FR5.3** The page shall show the product name "Throughline" and a link back to the planner ("Back to planner") that goes to the app's home page under `basePath` [assumption].

## Non-Functional Requirements

- **NFR1 Accessibility**: Every input has a visible `<label>`; the whole form can be filled and submitted with the keyboard alone; focus moves to the alert area when errors appear; the page has no critical issues in an axe or Lighthouse accessibility check [assumption].
- **NFR2 Security honesty**: The page shall not claim to protect data. No password is written to localStorage, sessionStorage, cookies, the URL or the console [Q1].
- **NFR3 No regressions**: `npm run typecheck`, `npm test` and `npm run build` keep passing. Existing tests stay green [scope].
- **NFR4 Testing**: Minimal strategy. At least one unit test per validation rule (FR3.1-FR3.3), one test for the toggle's state logic if it is extracted (FR2.2), and one for the placeholder gateway (FR4.1) [scope].

## Constraints

- Static export (`output: 'export'`, `basePath`, `trailingSlash`): no server routes, middleware, server actions or server-set cookies [codekb].
- Vitest runs in a `node` environment and only picks up `src/**/*.test.ts`, so tests cover the pure logic, not rendered React components [codekb].
- The word "session" already means a work session in the domain (`src/domain/session.ts`). New code shall use "sign-in" wording and never name anything `session` [codekb].
- No new runtime dependencies [assumption].

## Assumptions & Open Questions

- [assumption] The main planner (`/`) stays reachable without signing in. Nothing redirects to `/login`; there is no gate, because sign-in is interface only [Q1].
- [assumption] No link to `/login` is added to the planner's navigation yet. The page is reached by its URL until a real sign-in service exists.
- [assumption] The exact message wording in FR3 and FR4 can be adjusted at review without changing the requirement.
- [assumption] FR1.2: the login page renders outside the planner providers.
- Open question for later: which real service (Supabase, Firebase, Cloudflare Access) will replace the placeholder. Out of scope here.

## Out of Scope

- Real authentication, accounts, tokens, signed-in state, route protection or redirects [Q1].
- Sign-up, password reset, "Remember me", social or magic-link sign-in [Q3][Q4].
- Changes to the existing planner screens, data model or sync.
- Browser-rendered (DOM) component tests or a change to the Vitest environment.
