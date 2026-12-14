# Deployment Log: Login Page Interface

**Date:** 2026-12-14
**Target:** GitHub Pages, `https://natromankevich.github.io/flow/`
**Pipeline:** existing `.github/workflows/deploy.yml`, unchanged. The Deployment Pipeline stage was skipped because the workflow already covers this change.
**Decision:** Q1 = A. Commit only the login page code on `main` and push.

## Steps

| # | Step | Result |
|---|---|---|
| 1 | Commit `04661b9` "Add login page interface" on `main`: `src/adapters/auth/` (2 files), `src/app/login/page.tsx`, `src/ui/login/` (3 files), `src/app/globals.css`, `src/application/ports/index.ts`, `src/composition/container.ts` | Done |
| 2 | `git push origin main` (`4c88ed3..04661b9`) | Done |
| 3 | Actions run `49407061206`, job `verify-and-build`: `npm ci`, typecheck, `npm test` (11 files, 76/76), static build with `NEXT_PUBLIC_BASE_PATH=/flow`. The route table lists `○ /login`. | Success |
| 4 | Job `deploy`: `actions/deploy-pages@v4` | Success (11s) |

Not committed, as the person chose: `.gitignore`, `.gitattributes`, `.mcp.json`, `aidlc.settings.json` and the `aidlc/` record.

## Migrations

None. The site is static, and data stays in the browser's localStorage.

## Pipeline warnings (not caused by this change)

GitHub Actions reports that `actions/checkout@v4`, `configure-pages@v5`, `setup-node@v4`, `upload-artifact@v4` and `deploy-pages@v4` target Node.js 20, which is deprecated, and are being forced to run on Node.js 24. The run still passed. Moving to newer action versions is a later chore.

## Rollback

Pages serves the last successful deploy, so rolling back means redeploying the previous commit:

```bash
git revert 04661b9
git push origin main
```

The revert removes `/login` and the port additions. The workflow redeploys automatically, and nothing needs migrating back. Alternatively, open **Actions → Deploy to GitHub Pages**, pick the run for `4c88ed3` and choose **Re-run all jobs**.
