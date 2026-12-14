# Developer Code Scan: flow (Throughline)

- Intent: login-page ("add login page interface")
- Breadth: full scan of the whole repo (first scan, no existing store)
- Depth: Minimal
- Commit: 4c88ed3cf52e432388d1bb1caf31224e83996388
- Scanned: 2026-12-14T21:42:02Z

## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - `src/app/` (layout.tsx, page.tsx, globals.css)
  - `src/ui/` (App.tsx, format.ts, download.ts, state/, components/, dialogs/, views/ read in full; charts/ read for imports and structure)
  - `src/composition/container.ts`
  - `src/application/` (PlannerWorkspace.ts, ports/, useCases/, queries/)
  - `src/domain/` (all modules including recommendation/)
  - `src/adapters/` (storage/, sync/, system/, calendar/, adapters.test.ts)
  - `src/testing/` (builders.ts, fakes.ts)
  - `package.json`, `next.config.ts`, `vitest.config.ts`, `tsconfig.json`, `.nvmrc`, `README.md`
  - `.github/workflows/deploy.yml`
  - project-owned lines of `.gitignore` (lines above the AI-DLC block)
- **Skimmed only**:
  - `src/**/*.test.ts` (test names and structure read; assertion bodies only sampled)
  - `src/ui/charts/` (SVG rendering detail not traced line by line)
  - `package-lock.json` (only the resolved versions of direct dependencies)
  - `next-env.d.ts` (generated, gitignored; noted only)
- **Left out**:
  - `node_modules/` (dependencies)
  - `.next/` (tool cache / build output)
  - `out/` (static export build output)
  - AI-DLC install and workspace: `.claude/`, `aidlc/`, `aidlc.settings.json`, `aidlc.settings.local.json`, AI-DLC block of `.gitignore`, AI-DLC block of `.gitattributes`, the MCP servers AI-DLC added to `.mcp.json`

### Packages Found
- `throughline` (package.json name; repo folder `flow`) — single Next.js web app — TypeScript/React — local-first planner for career projects and hobbies; no workspaces, single package.
- Internal layers (by directory, README-documented "dependencies point inward"):
  - `src/domain/` — pure TypeScript entities and rules (dates, initiative, session, plannerState, progress, reminders, calendarBlocks, exampleData, recommendation/)
  - `src/application/` — ports, use-case classes, read-model queries, `PlannerWorkspace`
  - `src/adapters/` — port implementations (localStorage repository, JSON codec, ICS formatter, clock/id generator, no-op sync gateway)
  - `src/composition/` — composition root `createContainer`
  - `src/ui/` — React client components, context providers, dialogs, views, SVG charts
  - `src/app/` — Next.js App Router entry (root layout, single page, global CSS)
  - `src/testing/` — test builders and fakes

### Build System
- **Type**: npm + Next.js CLI (`next dev`, `next build`), TypeScript compiler for typecheck only (`noEmit`), Vitest for tests
- **Config Files**: `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts`, `.nvmrc` (22)
- **Build Dependencies**: `next build` with `output: 'export'` writes a static site to `out/`; `basePath` and `assetPrefix` come from `NEXT_PUBLIC_BASE_PATH` (set by CI to `/<repo>`); `trailingSlash: true`; `images.unoptimized: true`; `reactStrictMode: true`. Path alias `@/*` -> `src/*` in both tsconfig and vitest.

### APIs Discovered
- No HTTP endpoints, route handlers, server actions, or middleware — `src/app/` contains only `layout.tsx` and `page.tsx`; static export.
- Internal TypeScript ports — `src/application/ports/index.ts` — 6 interfaces: `PlannerRepository` (load/save), `SyncGateway` (name/enabled/pull/push), `Clock` (today/nowMs), `IdGenerator` (next), `PlannerCodec` (serialize/parse), `CalendarFormatter` (format), plus DTOs `CalendarEvent`, `CalendarFile`.
- UI-facing action API — `src/ui/state/PlannerProvider.tsx` `PlannerActions` — 13 methods (saveInitiative, deleteInitiative, setArchived, setMilestoneDone, snoozeReminder, clearExamples, logSession, deleteSession, rememberCheckIn, exportWeeklyBlocks, exportSingleBlock, exportBackup, importBackup).
- Browser storage contract — `localStorage` key `throughline.planner.v1` (`src/adapters/storage/LocalStoragePlannerRepository.ts:10`), JSON document with `version: 1`.
- File outputs — JSON backup download, `.ics` calendar export (RFC 5545) via `src/ui/download.ts`.
- External: Google Fonts stylesheet loaded from `fonts.googleapis.com` in `src/app/layout.tsx:12-21`.

### Frameworks & Libraries
- next — ^16.4.6 (locked 16.4.6) — App Router, static export
- react / react-dom — ^19.0.0 (locked 19.3.1) — UI
- typescript — ^5.6.0 (locked 5.9.3) — strict typecheck
- vitest — ^5.1.2 (locked 5.1.2) — unit tests
- @types/node ^22, @types/react ^19, @types/react-dom ^19 — typings
- No CSS framework, no UI kit, no state-management library, no auth library, no HTTP client, no form library.

### Test Coverage
- **Test Directories**: co-located `*.test.ts` in `src/domain/`, `src/domain/recommendation/`, `src/application/useCases/`, `src/adapters/`; helpers in `src/testing/`
- **Test Frameworks**: Vitest, `environment: 'node'`, `include: ['src/**/*.test.ts']` (`vitest.config.ts:6`) — 9 test files, about 50 cases, all domain/use-case/adapter level
- **Coverage Config**: absent (no coverage provider or thresholds configured)
- No React component tests, no jsdom/happy-dom, no Testing Library; `*.test.tsx` files would not be collected by the current include pattern.

### Code Quality Indicators
- **Linting**: `npm run lint` = `next lint`, but no ESLint config file and no `eslint`/`eslint-config-next` dependency in `package.json`; no Prettier config. TypeScript `strict`, `noUnusedLocals`, `noFallthroughCasesInSwitch` act as the main static check.
- **CI/CD**: `.github/workflows/deploy.yml` — on push to `main` and manual dispatch: `npm ci`, `npm run typecheck`, `npm test`, `npm run build` with `NEXT_PUBLIC_BASE_PATH=/<repo name>`, upload `out/`, deploy to GitHub Pages. Lint is not run in CI.
- **Documentation**: README covers run, deploy, data location, architecture, sync extension and tests; source has concise intent-level doc comments on most exported functions and ports.

### Technical Debt Signals
- ICS text escaping does not escape semicolons: `'\;'` in a JS string literal is just `;` — `src/adapters/calendar/IcsCalendarFormatter.ts:10`. RFC 5545 requires `\;` in TEXT values.
- Lint script without linter config/dependency — `package.json` `scripts.lint`; CI skips lint.
- Fire-and-forget UI action calls (`void actions.x(...)`) without `.catch`, and `PlannerProvider.apply` has no error path, so a failing `localStorage.setItem` (quota) or use-case error surfaces as an unhandled rejection — e.g. `src/ui/views/PlanView.tsx`, `src/ui/views/TodayView.tsx`, `src/ui/dialogs/InitiativeDetailDialog.tsx`, `src/ui/state/PlannerProvider.tsx:71-75`.
- No UI-level tests; test include pattern excludes `.tsx`.
- No coverage configuration.
- Generic `aria-label="Dialog"` for every dialog — `src/ui/dialogs/DialogHost.tsx:34`.
- Repeated inline style objects in `src/ui/App.tsx:61-62` and several dialogs instead of CSS classes (minor).
- Domain term "session" means a logged work session (`src/domain/session.ts`), which will collide with an authentication "session" if a login feature uses the same word.

## Handoff Summary
- **Intent-relevant finding**: There is no authentication, user, or account code anywhere in the repo; the app is a single client-rendered page. `src/app/page.tsx` renders `<App />` (`src/ui/App.tsx`), which switches the Today/Plan/Progress views by URL hash (`useHashView`, `App.tsx:24-38`) because the site is a static export (`next.config.ts`: `output: 'export'`, `trailingSlash: true`, `basePath` from `NEXT_PUBLIC_BASE_PATH`). A login page can therefore be (a) a new App Router route `src/app/login/page.tsx` (exports to `out/login/index.html`; links must respect `basePath`), (b) a new hash view in `App.tsx`, or (c) a gate rendered before `<Shell />` in the provider tree (`App.tsx:90-101`). Server-side auth (route handlers, middleware, server actions, cookies set by a server) is not available under static export; the README (`README.md:30-32`) names Cloudflare Access or a Supabase/Firebase-backed `SyncGateway` as the intended auth paths. UI building blocks for a login form exist: `.sheet`/`.field`/`.btn primary`/`.note role="alert"` classes in `src/app/globals.css`, uncontrolled `<form>` + `FormData` pattern (`src/ui/dialogs/InitiativeEditorDialog.tsx`), and context providers for toasts and modals (`src/ui/state/`).
- **Risks / follow-up**:
  - `globals.css:166` styles only `input[type=text|date|time|number]`, `select`, `textarea`; `email` and `password` inputs would be unstyled until the selector is extended.
  - Vitest runs in `node` environment and only collects `src/**/*.test.ts`; testing a login component needs either logic extracted into `.ts` (domain/application) or a test-config change (jsdom + `.tsx` include), which adds dependencies.
  - Any credential check would run entirely in the browser of a publicly reachable GitHub Pages site (`README.md:29`); a client-only login is a UI gate, not access control. Whether the intent wants a UI-only page or real authentication is not decided by the code and should be clarified in requirements.
  - "Session" already names a work-log entity (`src/domain/session.ts`, `sessionUseCases.ts`); naming for auth state should avoid that term.
  - Existing tech debt (ICS semicolon escaping, missing lint config, unhandled UI promise rejections) is unrelated to the intent and should not be expanded by it.
