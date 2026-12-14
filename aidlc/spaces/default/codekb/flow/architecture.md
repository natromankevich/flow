# Architecture

## Architecture Analysis

### System Overview

A single-page, client-rendered Next.js App Router application exported as static files (`next.config.ts`: `output: 'export'`). All logic runs in the browser. Persistence is `localStorage`; a `SyncGateway` port exists for future remote sync but defaults to a no-op.

### Architectural Style

Monolithic front-end using ports-and-adapters (hexagonal) layering, documented in README.md:41 as `domain <- application <- adapters / ui <- composition root`. Evidence: `src/application/ports/index.ts` defines interfaces; `src/adapters/*` implements them; `src/composition/container.ts` is the only place that instantiates concrete adapters.

### Component Relationships

```mermaid
flowchart TD
    AppEntry["Next.js App Entry<br/>src/app"] --> Shell["UI Shell<br/>src/ui/App.tsx"]
    Shell --> Providers["UI State Providers<br/>Toast, Modal, Planner, Focus"]
    Shell --> Views["UI Views"]
    Shell --> Dialogs["UI Dialogs"]
    Views --> Widgets["UI Components and Charts"]
    Dialogs --> Widgets
    Views --> ReadModels["Application Read Models"]
    Dialogs --> Providers
    Views --> Providers
    Providers --> Composition["Composition Root"]
    Composition --> UseCases["Application Use Cases"]
    Composition --> Adapters["Storage, Sync, Calendar, System Adapters"]
    UseCases --> Workspace["Planner Workspace"]
    Workspace --> Ports["Application Ports"]
    Adapters -. implements .-> Ports
    UseCases --> Domain["Domain Model"]
    ReadModels --> Domain
    Dialogs --> Recommender["Recommendation Engine"]
    Recommender --> Domain
    Adapters --> Browser[("localStorage")]
```
<!-- Text fallback: Next.js entry renders the UI shell. The shell mounts four context providers, the three views, and the dialog host. Views and dialogs use shared components/charts, read models, and the providers. PlannerProvider builds the composition root, which wires use cases and adapters. Use cases change state through the Planner Workspace, which depends on ports; adapters implement those ports and the storage adapter writes to localStorage. Read models, use cases and the recommender (called from RecommendDialog) depend on the pure domain. -->

### Data Flow

1. On mount, `PlannerProvider` calls `createContainer({ store: browserStore(), syncGateway })` and `loadState()` (`src/ui/state/PlannerProvider.tsx:59-67`).
2. `PlannerWorkspace.current()` loads from the repository, or builds example data (not saved until the first change).
3. A UI action calls a use case; the use case passes a pure `state => state` function to `PlannerWorkspace.apply`, which stamps `updatedAt`, saves through the repository/codec, and caches the result.
4. The provider replaces its React state and schedules a debounced sync (1500 ms) that is skipped while the gateway is disabled.
5. Views derive screen data on each render through read-model functions (`src/application/queries/readModels.ts`).

### Key Design Decisions

- **Static export, hash-routed views**: one HTML page; Today/Plan/Progress live in `location.hash` so the export works under any `basePath` (`src/ui/App.tsx:23-38`, README.md:69). Consequence for login: Next.js server features (route handlers, middleware, server actions, server-set cookies) are unavailable; a new App Router route is possible but exports as its own static HTML.
- **Single-document state with last-write-wins sync** (`src/application/useCases/syncAndBackup.ts:7-23`).
- **Pluggable recommender**: `ScoringRule` list with named weights (`src/domain/recommendation/`).
- **Composition root in the client**: the container is created inside a React effect, so the app shows a "Loading your plan..." splash until state is loaded (`PlannerProvider.tsx:101`).
- **No authentication layer**: access control is delegated to the hosting edge (README.md:30-32).

### Improvement Opportunities

- Error handling for failed saves/actions in the UI (see `code-quality-assessment.md`).
- A place for cross-cutting gates (auth, onboarding) is not defined; the natural seam is the provider tree in `App()` (`src/ui/App.tsx:90-101`).

## Interaction Diagrams

### Log a session (representative write transaction)

```mermaid
sequenceDiagram
    actor User
    participant Dialog as LogDialog
    participant Provider as PlannerProvider
    participant UC as LogSession
    participant WS as PlannerWorkspace
    participant Repo as LocalStoragePlannerRepository
    participant Codec as JsonPlannerCodec
    participant LS as localStorage
    User->>Dialog: submit form
    Dialog->>Provider: actions.logSession(input)
    Provider->>UC: execute(input)
    UC->>WS: apply(change)
    WS->>Repo: save(next)
    Repo->>Codec: serialize(next)
    Repo->>LS: setItem(throughline.planner.v1)
    WS-->>Provider: next state
    Provider-->>Dialog: state updated
    Dialog->>User: close dialog and show toast
```
<!-- Text fallback: the user submits the Log dialog; it calls actions.logSession on PlannerProvider, which runs the LogSession use case. The use case applies a pure change through PlannerWorkspace, which serialises with JsonPlannerCodec and saves to localStorage via LocalStoragePlannerRepository. The new state flows back to the provider; the dialog closes and a toast is shown. -->

### App start and view switching

```mermaid
sequenceDiagram
    actor User
    participant Page as app/page.tsx
    participant App as App and Shell
    participant Provider as PlannerProvider
    participant WS as PlannerWorkspace
    User->>Page: open site URL
    Page->>App: render App
    App->>Provider: mount providers
    Provider->>WS: loadState()
    WS-->>Provider: saved state or example data
    Provider-->>App: render Shell
    User->>App: click Plan
    App->>App: replaceState hash plan and set view
```
<!-- Text fallback: opening the site renders App from app/page.tsx. App mounts the providers; PlannerProvider loads state through the workspace (saved state or example data) and then renders the Shell. Clicking a nav button replaces the URL hash and switches the view without navigation. -->

### Recommendation ("What now?")

```mermaid
flowchart LR
    A["User opens RecommendDialog"] --> B["Pick energy and minutes"]
    B --> C["actions.rememberCheckIn"]
    B --> D["recommend(state, request)"]
    D --> E["buildContext per initiative"]
    E --> F["ScoringRule.evaluate x7"]
    F --> G["Sum points, pick reasons and caution"]
    G --> H["Ranked list shown"]
    H --> I["Start focus timer, add to calendar, or skip"]
```
<!-- Text fallback: the dialog collects energy and minutes, remembers the check-in, then calls the pure recommend function, which builds a context per active initiative, runs seven scoring rules, sums points, extracts reasons and a caution, and returns a ranked list. The user can start a focus timer, export a calendar block, or skip to the next suggestion. -->
