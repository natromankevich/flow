# Code Structure

## Repository Layout

```
flow/
  .github/workflows/deploy.yml   CI: typecheck, test, static build, GitHub Pages deploy
  src/
    app/            Next.js App Router entry: layout.tsx, page.tsx, globals.css
    ui/             React client components
      App.tsx       Provider tree, Shell, hash-based view switching
      state/        Context providers: Toast, Modal, Planner, Focus; useStartFocus hook
      views/        TodayView, PlanView, ProgressView, NotesBanner (ExamplesBanner)
      dialogs/      DialogHost + 7 dialogs (Recommend, Detail, Editor, Log, Focus, Calendar, Backup)
      components/   DialogShell, Icon, Badges, Dots, ProgressRing, PaceBlock, WhyQuote, FocusPill, colors
      charts/       SVG charts: WeekBars, Sparkline, Heatmap, ConsistencyChart
      format.ts, download.ts
    composition/    container.ts (composition root)
    application/    PlannerWorkspace.ts, ports/, useCases/, queries/
    domain/         Pure model and rules; recommendation/ subpackage
    adapters/       storage/, sync/, calendar/, system/ (+ adapters.test.ts)
    testing/        builders.ts, fakes.ts
  next.config.ts, tsconfig.json, vitest.config.ts, package.json, .nvmrc, README.md
```

Build output (`out/`, `.next/`) and `node_modules/` are gitignored and not part of the source.

## File Classification

| Category | Files |
|---|---|
| Model/Entity | `domain/initiative.ts`, `domain/session.ts`, `domain/plannerState.ts`, `domain/dates.ts` |
| Service/UseCase | `application/useCases/*.ts`, `application/PlannerWorkspace.ts`, `domain/progress.ts`, `domain/reminders.ts`, `domain/calendarBlocks.ts`, `domain/recommendation/*` |
| Query/Read model | `application/queries/readModels.ts` |
| Repository/DAO | `adapters/storage/*` |
| Port (interface) | `application/ports/index.ts` |
| Controller/Handler (UI) | `ui/App.tsx`, `ui/views/*`, `ui/dialogs/*` |
| UI state | `ui/state/*` |
| Utility/Helper | `ui/format.ts`, `ui/download.ts`, `ui/components/colors.ts`, `adapters/system/SystemClock.ts` |
| Configuration | `composition/container.ts`, `next.config.ts`, `tsconfig.json`, `vitest.config.ts` |
| Static/Asset | `app/globals.css`, `app/layout.tsx` (fonts, metadata) |
| Test | `**/*.test.ts`, `testing/*` |
| Seed data | `domain/exampleData.ts` |

## Code Patterns

- **Immutable state + pure change functions**: every use case calls `workspace.apply(state => newState)`; domain types are `readonly`.
- **Use-case classes with constructor injection** (`SaveInitiative`, `LogSession`, ...), wired once in `createContainer`.
- **React Context providers** with a `useX()` hook per provider; `usePlanner` throws outside its provider.
- **Discriminated union for modal routing**: `ModalState` kinds rendered by `DialogHost` via `switch`.
- **Uncontrolled forms**: `<form onSubmit>` + `new FormData(event.currentTarget)`; validation errors rendered in `<ul className="note" role="alert">` (`InitiativeEditorDialog.tsx`).
- **Styling**: one global stylesheet with CSS custom properties (light/dark), class names such as `.btn`, `.field`, `.sheet`, `.card`; per-initiative colour via `--c` custom property (`components/colors.ts`). No CSS modules or utility framework.
- **Client components**: files using hooks start with `'use client'`; `app/page.tsx` is a server component that renders the client `App`.
- **Path alias**: `@/` -> `src/` (tsconfig and vitest).

## Naming Conventions

PascalCase React components and classes, camelCase functions, `*.test.ts` co-located with code. Domain word "session" means a work session (see `business-overview.md`).
