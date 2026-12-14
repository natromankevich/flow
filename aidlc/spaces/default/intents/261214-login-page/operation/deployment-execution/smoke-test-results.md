# Smoke Test Results: Login Page Interface

**Environment:** production (GitHub Pages), `https://natromankevich.github.io/flow/`
**Run:** 2026-12-14, after Actions run `49407061206` succeeded

| Check | Method | Expected | Observed | Result |
|---|---|---|---|---|
| Planner home responds | `curl` `/flow/` | 200 | 200 | Pass |
| Login page responds | `curl` `/flow/login/` | 200 | 200 | Pass |
| Login page title | HTML `<title>` | "Sign in · Throughline" | "Sign in · Throughline" | Pass |
| Styles load under the `/flow` base path | Real browser (Chromium-based pane), computed style of Sign in button | Accent colour applied | `rgb(43, 68, 224)` | Pass |
| Empty-submit validation | Real browser | Both required-field errors | "Enter your email address." / "Enter your password." | Pass |
| Show password toggle | Real browser | Input becomes `type="text"` | `text` | Pass |
| Back to planner link uses base path | Real browser, `href` | `/flow/` | `/flow/` | Pass |
| CI tests in pipeline | Actions log | All pass | 76/76 | Pass |

The full behaviour checks (bad email, the "Signing in..." state, the preview message, no storage, light and dark themes) were run against the same build output in Build and Test (`construction/build-and-test/test-results.md`).

**Verdict: PASS.**
