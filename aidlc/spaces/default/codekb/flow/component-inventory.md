# Component Inventory

Each heading below is a component name used in the Scope of Analysis block.

### Next.js App Entry
- **Path**: `src/app/` (`layout.tsx`, `page.tsx`, `globals.css`)
- **Responsibility**: root HTML layout, metadata/viewport, Google Fonts, global stylesheet; the single page renders `App`.
- **Depends on**: UI Shell.

### UI Shell
- **Path**: `src/ui/App.tsx`
- **Responsibility**: provider tree (`ToastProvider > ModalProvider > PlannerProvider > FocusProvider > Shell`), sidebar/bottom-tab navigation, hash-based view switch, header, dialog host and focus pill mount points.
- **Depends on**: UI State Providers, UI Views, UI Dialogs, UI Components and Charts.

### UI State Providers
- **Path**: `src/ui/state/` (`PlannerProvider.tsx`, `ModalProvider.tsx`, `ToastProvider.tsx`, `FocusProvider.tsx`, `useStartFocus.ts`)
- **Responsibility**: React contexts for planner state and actions (builds the Composition Root), open dialog, toast messages, and focus timer.
- **Depends on**: Composition Root, Storage Adapters (`browserStore`), Application Use Cases (types/errors).

### UI Views
- **Path**: `src/ui/views/` (`TodayView.tsx`, `PlanView.tsx`, `ProgressView.tsx`, `NotesBanner.tsx`)
- **Responsibility**: the three screens and the example-data banner.
- **Depends on**: Application Read Models, UI State Providers, UI Components and Charts.

### UI Dialogs
- **Path**: `src/ui/dialogs/` (`DialogHost.tsx`, `RecommendDialog.tsx`, `InitiativeDetailDialog.tsx`, `InitiativeEditorDialog.tsx`, `LogDialog.tsx`, `FocusDialog.tsx`, `CalendarDialog.tsx`, `BackupDialog.tsx`)
- **Responsibility**: modal workflows; forms for creating/editing initiatives and logging sessions; recommendation, calendar export, backup/restore.
- **Depends on**: UI State Providers, UI Components and Charts, Recommendation Engine, Application Read Models, Domain Model.

### UI Components and Charts
- **Path**: `src/ui/components/`, `src/ui/charts/`, `src/ui/format.ts`, `src/ui/download.ts`
- **Responsibility**: reusable presentational pieces (native `<dialog>` shell, icons, pills/chips, dots, progress ring, pace block, why-quote, focus pill) and SVG charts; formatting and file-download helpers.
- **Depends on**: Domain Model (types), UI State Providers (FocusPill only).

### Composition Root
- **Path**: `src/composition/container.ts`
- **Responsibility**: instantiates adapters and use cases; the only module that knows concrete classes.
- **Depends on**: Planner Workspace, Application Use Cases, Storage Adapters, Sync Adapter, Calendar Adapter, System Adapters.

### Planner Workspace
- **Path**: `src/application/PlannerWorkspace.ts`
- **Responsibility**: holds cached state, applies pure changes, stamps `updatedAt`, persists via the repository; falls back to example data.
- **Depends on**: Application Ports, Domain Model.

### Application Use Cases
- **Path**: `src/application/useCases/` (`initiativeUseCases.ts`, `sessionUseCases.ts`, `syncAndBackup.ts`, `calendarUseCases.ts`)
- **Responsibility**: 14 use-case classes (SaveInitiative, DeleteInitiative, SetArchived, SetMilestoneDone, SnoozeReminder, ClearExamples, LogSession, DeleteSession, RememberCheckIn, SyncPlanner, ExportBackup, ImportBackup, ExportWeeklyBlocks, ExportSingleBlock).
- **Depends on**: Planner Workspace, Application Ports, Domain Model.

### Application Read Models
- **Path**: `src/application/queries/readModels.ts`
- **Responsibility**: screen projections `todayOverview`, `planOverview`, `initiativeDetail`, `progressReport`.
- **Depends on**: Domain Model.

### Application Ports
- **Path**: `src/application/ports/index.ts`
- **Responsibility**: interfaces for repository, sync, clock, ids, codec, calendar formatter (see `api-documentation.md`).
- **Depends on**: Domain Model (types).

### Domain Model
- **Path**: `src/domain/` (`dates.ts`, `initiative.ts`, `session.ts`, `plannerState.ts`, `progress.ts`, `reminders.ts`, `calendarBlocks.ts`, `exampleData.ts`)
- **Responsibility**: entities, validation/normalisation, streaks, weekly status, deadline pace, reminders, calendar blocks, example data. No I/O or framework.
- **Depends on**: nothing outside `src/domain/`.

### Recommendation Engine
- **Path**: `src/domain/recommendation/` (`context.ts`, `rules.ts`, `weights.ts`, `recommend.ts`)
- **Responsibility**: ranks initiatives with seven independent `ScoringRule`s and tunable weights.
- **Depends on**: Domain Model.

### Storage Adapters
- **Path**: `src/adapters/storage/` (`LocalStoragePlannerRepository.ts`, `JsonPlannerCodec.ts`, `browserStore.ts`, `InMemoryPlannerRepository.ts`)
- **Responsibility**: persist state to `localStorage` (or memory), defensive JSON parsing/repair.
- **Depends on**: Application Ports, Domain Model.

### Sync Adapter
- **Path**: `src/adapters/sync/NoopSyncGateway.ts`
- **Responsibility**: disabled default `SyncGateway`; README documents a Supabase/Firebase replacement.
- **Depends on**: Application Ports.

### Calendar Adapter
- **Path**: `src/adapters/calendar/IcsCalendarFormatter.ts`
- **Responsibility**: RFC 5545 output with line folding, RRULE, VALARM.
- **Depends on**: Application Ports, Domain Model (types).

### System Adapters
- **Path**: `src/adapters/system/SystemClock.ts`
- **Responsibility**: `SystemClock` and `RandomIdGenerator`.
- **Depends on**: Application Ports, Domain Model (`dates`).

### Test Support
- **Path**: `src/testing/` (`builders.ts`, `fakes.ts`) and co-located `*.test.ts`
- **Responsibility**: builders (`anInitiative`, `aSession`, `aState`, `SATURDAY`) and fakes (`FakeClock`, `SequentialIds`, `FakeSyncGateway`).
- **Depends on**: Domain Model, Application Ports.

### CI Deploy Workflow
- **Path**: `.github/workflows/deploy.yml`
- **Responsibility**: typecheck, test, static build with base path, deploy to GitHub Pages.
- **Depends on**: npm scripts in `package.json`.
