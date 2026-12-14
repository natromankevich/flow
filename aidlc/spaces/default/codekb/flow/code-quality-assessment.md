# Code Quality Assessment

## Summary Ratings

| Aspect | Rating | Evidence |
|---|---|---|
| Naming clarity | good | Intent-revealing names, named constants for magic numbers (`weights.ts`, `LIMITS`) |
| Function size | good | Most functions are short; largest files are `readModels.ts` (174 lines) and `initiative.ts` (177 lines) |
| Error handling | fair | Domain/use cases validate and throw typed errors; UI action calls are fire-and-forget (see Technical Debt) |
| Test presence | fair | Domain, use cases and adapters tested; no UI tests |
| Duplication | good | Minor repeated inline styles in UI |
| Dead code | good | `noUnusedLocals` enforced by tsc |

## Tests

- Vitest, 9 co-located `*.test.ts` files, about 50 cases, covering dates, initiative, progress, reminders, calendar blocks, example data, recommendation, use cases (workspace, initiatives, sessions, sync, backup, calendar) and adapters (codec, repository, ICS folding, no-op sync).
- Builders and fakes in `src/testing/`.
- `environment: 'node'`; `*.test.tsx` not collected; no DOM environment; no coverage configuration or threshold.

## Linting and Formatting

- `npm run lint` runs `next lint`, but the repo has no ESLint config file and no ESLint packages in `package.json`. Whether `next lint` still exists in Next.js 16 was not verified [assumption: treat the lint script as non-functional until checked].
- No Prettier config.
- TypeScript `strict` mode is the effective static check; CI runs `typecheck` and `test`, not `lint`.

## CI/CD

GitHub Actions on push to `main`: `npm ci` -> `typecheck` -> `test` -> `build` -> deploy `out/` to GitHub Pages. No preview environments, no lint step, no coverage gate.

## Documentation

README is complete for running, deploying, data location, architecture, sync extension and tests. Source files carry short doc comments explaining intent.

## Technical Debt

1. **ICS semicolons not escaped**: `src/adapters/calendar/IcsCalendarFormatter.ts:10` uses `'\;'`, which in JavaScript is `;`, so `;` in titles/descriptions is emitted unescaped (RFC 5545 requires `\;`). No test covers it.
2. **Unhandled UI promise rejections**: `void actions.x(...)` in views/dialogs and no error path in `PlannerProvider.apply` (`src/ui/state/PlannerProvider.tsx:71-75`); a storage write failure (for example quota exceeded) is not surfaced to the user.
3. **Lint script without linter** (see above).
4. **No UI tests / no coverage config**.
5. **Generic dialog accessible name**: every dialog has `aria-label="Dialog"` (`src/ui/dialogs/DialogHost.tsx:34`).
6. **Minor**: repeated inline style objects (`src/ui/App.tsx:61-62`, dialogs).

## Security Notes

- No secrets in source; no auth; data stays in the browser.
- Published Pages site is publicly reachable (README.md:29).
- Backup import validates and repairs input via `JsonPlannerCodec` before use.

## Intent Notes (login-page)

- No existing auth/user/session-for-auth code; "session" is already a domain term for logged work (`src/domain/session.ts`).
- Static export rules out server-side auth in this app; a client-only login page is a UI gate, not access control (README.md:29-32). Requirements should state which is intended.
- Routing options: new App Router route (`src/app/login/page.tsx`, exported as its own HTML under `basePath`), a hash view in `src/ui/App.tsx`, or a gate in the provider tree.
- Form styling: `src/app/globals.css:166` covers `input[type=text|date|time|number]` but not `email`/`password`.
- Test setup only supports logic in `.ts` files under the node environment; component tests need config and dependency changes.
