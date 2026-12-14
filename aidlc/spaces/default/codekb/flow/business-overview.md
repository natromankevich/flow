# Business Overview

## Product

Throughline (repo `flow`, package `throughline`) is a local-first personal planner for career projects and hobbies. It helps one person stay consistent with a handful of long-running "initiatives" (README.md:1-5).

## Business Domain

| Concept | Meaning | Source |
|---|---|---|
| Initiative | A career or hobby project with a purpose ("why"), goal, weekly session target, session length, energy needed, optional deadline, preferred days/time, next action and milestones | `src/domain/initiative.ts` |
| Session | A logged block of work on an initiative (date, minutes, note). Not an authentication session. | `src/domain/session.ts` |
| Check-in | The user's current energy and free minutes, remembered between recommendations | `src/domain/plannerState.ts` |
| Planner state | The whole aggregate (initiatives, sessions, snoozes, last check-in), stored as one JSON document | `src/domain/plannerState.ts` |

## Key Functionality

- **Today**: weekly progress ring, reminders for neglected initiatives (with the user's own reason), "What should I do now?" entry point.
- **Plan**: initiative cards with weekly status, streaks, deadline pace and 8-week sparkline; archive/restore.
- **Progress**: 12-week consistency chart, minutes heatmap, career/hobby balance, per-initiative table.
- **Recommendation**: ranks initiatives for current energy and available time using pluggable scoring rules.
- **Focus timer**: countdown with chime, then log the session.
- **Calendar export**: `.ics` weekly repeating blocks or a single block today.
- **Backup and restore**: JSON download/upload of the whole state.
- **Example data**: a six-week sample history on first use, clearable.

## Users and Access

- Single user per browser. No accounts, sign-in, roles, or server. Data lives in `localStorage` under `throughline.planner.v1` (README.md:37).
- Hosted as a static site on GitHub Pages; README.md:29-32 notes the published site is reachable by anyone with the link and that login would need Cloudflare Access or a Supabase/Firebase-backed `SyncGateway`.

## Relevance to the Active Intent (login-page)

No login, user, or account concept exists today. See `architecture.md` (Key Design Decisions) and `code-quality-assessment.md` (Intent Notes) for the constraints a login page must respect.
