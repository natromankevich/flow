# Deployment Execution Questions

The deploy target is the existing `.github/workflows/deploy.yml`. Every push to `main` on `origin` (`github.com/natromankevich/flow`) runs `npm ci`, typecheck, tests and the static build, then publishes `out/` to GitHub Pages.

Pre-deployment checks, already answered from the work:
- Local checks pass: typecheck, 76/76 tests and the static build (see `construction/build-and-test/test-results.md`).
- No database migrations: the site is static, and planner data lives in the browser's localStorage.
- No dependent services: the placeholder sign-in makes no network calls.
- No AWS involvement, so no credential check is needed.
- Deployment window: none needed. Deploys are static, and the Pages deploy replaces the site atomically.

Your local changes that are not part of this work will not be committed unless you say so: `.gitignore`, `.gitattributes`, `.mcp.json` and `aidlc.settings.json`.

## Question 1

How should the login page be deployed?

A. Commit the login page code (the 3 new folders and 3 changed files) on `main` and push, which starts the GitHub Pages deploy
B. Same as A, and also commit the AI-DLC record (`aidlc/` folder) in the same push
C. Don't deploy now. I'll commit and push myself later
X. Other (please specify)

[Answer]: A
