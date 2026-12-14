# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-14T21:42:02Z
- Commit: 4c88ed3cf52e432388d1bb1caf31224e83996388
- Intent: login-page
- Breadth: full scan (first scan, no prior store)
- Depth: Minimal
- Scanned by: developer agent (working alone; no architect link)

Build output (`out/`, `.next/`), `node_modules/` and AI-DLC's own install were left out unopened.

## Scope of Analysis

```yaml
scope_version: 1
kind: full
intent: login-page
fingerprint: 491aff4054c5f416ca3d81167df5912a6e4da87e
analyzed:
  paths:
    - ./
  components:
    - Next.js App Entry
    - UI Shell
    - UI State Providers
    - UI Views
    - UI Dialogs
    - UI Components and Charts
    - Composition Root
    - Planner Workspace
    - Application Use Cases
    - Application Read Models
    - Application Ports
    - Domain Model
    - Recommendation Engine
    - Storage Adapters
    - Sync Adapter
    - Calendar Adapter
    - System Adapters
    - Test Support
    - CI Deploy Workflow
shallow:
  paths:
    - package-lock.json
```
