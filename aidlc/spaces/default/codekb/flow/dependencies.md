# Dependencies

## External Dependencies

Runtime: `next`, `react`, `react-dom`. Dev: `typescript`, `vitest`, `@types/node`, `@types/react`, `@types/react-dom`. Versions are listed once in `technology-stack.md`.

External services at runtime: Google Fonts only (stylesheet and font files). No backend, auth provider, or analytics.

CI actions: `actions/checkout@v4`, `actions/setup-node@v4`, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`, `actions/deploy-pages@v4`.

## Internal Dependency Graph

```mermaid
flowchart LR
    app["app"] --> ui["ui"]
    ui --> composition["composition"]
    ui --> application["application"]
    ui --> domain["domain"]
    ui --> adapters_storage["adapters/storage (browserStore)"]
    composition --> application
    composition --> adapters["adapters"]
    adapters --> application
    adapters --> domain
    application --> domain
    testing["testing"] --> application
    testing --> domain
```
<!-- Text fallback: app depends on ui. ui depends on composition, application (read models, use-case types and errors), domain (types and a few pure helpers), and adapters/storage for browserStore. composition depends on application and adapters. adapters depend on application ports and domain. application depends on domain. testing depends on application ports and domain. domain depends on nothing. -->

## Observations

- No circular imports were found among the files read.
- Dependency direction matches the README rule (README.md:41) with two pragmatic exceptions in `ui`: `PlannerProvider.tsx` imports `browserStore` from `adapters/storage`, and several dialogs/views import domain helpers directly (for example `LogDialog.tsx` uses `countSessionsInWeek`, `RecommendDialog.tsx` calls `recommend`). README.md:59-60 states the UI "never touch[es] storage or the domain's internals directly"; the direct domain imports are pure functions, so this is a soft deviation.
- The `domain` layer imports nothing outside itself.
