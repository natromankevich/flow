# Throughline

A local-first planner for career projects and hobbies. It tracks how consistently you work on each initiative, suggests what to do for your current energy and free time, and reminds you why you picked something when you have been putting it off.

Next.js (static export) + TypeScript + React. No server, no database. Your data stays in your browser.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # domain, use cases, adapters
npm run typecheck
npm run build        # static site in ./out
```

Node 20 or newer (`.nvmrc` pins 22).

## Deploy to GitHub Pages

1. Create the repository on GitHub and push this folder to `main`.
2. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push to `main` again (or run the workflow manually). `.github/workflows/deploy.yml` type-checks, runs the tests, builds with the right base path and publishes `out/`.
4. The site is served at `https://<user>.github.io/<repo>/`.

Notes:

- **Private repositories.** GitHub Pages from a private repository needs a paid plan (Pro, Team or Enterprise Cloud). On a free plan the repository must be public. Check GitHub's current plan table before you rely on this.
- **A published Pages site is reachable by anyone with the link**, even when the repository is private, unless you are on Enterprise Cloud with private Pages. That is acceptable here because the site contains no personal data: your initiatives live in your browser's `localStorage`.
- **Authentication.** Static hosting has no server, so there is no Basic auth. If you want a login, use one of:
  - Cloudflare Pages with Cloudflare Access (free for up to 50 users) in front of the same static build.
  - A `SyncGateway` backed by Supabase or Firebase Auth (below), which also gives you sync across devices.
- Project sites need the repo name as base path. The workflow sets `NEXT_PUBLIC_BASE_PATH` for you. For a `<user>.github.io` repository, remove that line from the workflow.

## Your data

Saved in `localStorage` under `throughline.planner.v1`. It is per browser and per device. Clearing site data deletes it, so use **Backup and restore** (sidebar) to download a JSON file now and then. Restore replaces what is stored.

## Architecture

Dependencies point inward only: `domain ← application ← adapters / ui ← composition root`.

```
src/
  domain/        Pure TypeScript, no framework, no I/O. Entities and rules.
    dates, initiative, session, plannerState, progress, reminders,
    calendarBlocks, recommendation/ (pluggable ScoringRule objects)
  application/   Use cases and the ports they need.
    ports/       PlannerRepository, SyncGateway, Clock, IdGenerator,
                 PlannerCodec, CalendarFormatter
    useCases/    SaveInitiative, LogSession, SyncPlanner, ExportBackup, ...
    queries/     Read models for the screens (todayOverview, planOverview, ...)
  adapters/      Implementations of the ports.
    storage/     LocalStoragePlannerRepository, JsonPlannerCodec
    sync/        NoopSyncGateway
    calendar/    IcsCalendarFormatter (RFC 5545)
    system/      SystemClock, RandomIdGenerator
  composition/   container.ts: the only place that knows concrete classes.
  ui/            React components. They call use cases through PlannerProvider
                 and never touch storage or the domain's internals directly.
  app/           Next.js entry (layout, page, global CSS).
```

Why it is shaped this way:

- The domain is plain functions over immutable data, so the rules that matter (streaks, pacing, reminders, recommendation) are tested without a browser.
- Storage is a port. `localStorage` today; swap the adapter without touching a use case.
- The recommender is a list of `ScoringRule`s with named weights in `domain/recommendation/weights.ts`. Tune a weight or add a rule without editing the others.
- Views are switched by the URL hash on a single page, which keeps the static export simple under any base path.

## Adding sync later

`SyncGateway` is the seam. `SyncPlanner` pulls, compares `updatedAt` (last write wins), then pushes. The default `NoopSyncGateway` is disabled, so nothing leaves the device.

To sync through Supabase (or Firebase):

1. Implement the port in `src/adapters/sync/SupabaseSyncGateway.ts`:

   ```ts
   export class SupabaseSyncGateway implements SyncGateway {
     readonly name = 'Supabase';
     readonly enabled = true;
     pull(): Promise<PlannerState | null> { /* select the user's row */ }
     push(state: PlannerState): Promise<void> { /* upsert the user's row */ }
   }
   ```

2. Store the whole `PlannerState` as one JSON document per user, with row level security so each user reads and writes only their own row. Use `JsonPlannerCodec` to serialise.
3. Pass it in: `<PlannerProvider syncGateway={...}>` in `src/ui/App.tsx`.

The status line in the sidebar switches from "Saved on this device" to the sync state automatically.

## Calendar

Calendar export produces a standard `.ics` file: one weekly repeating block per initiative with preferred days, plus an alert 10 minutes before that carries your reason. It is a one-way export. Calendar apps own the events after import.

## Layout of the tests

Vitest, next to the code they cover (`*.test.ts`). `src/testing/` holds builders and fakes.
