# API Documentation

## External / Network APIs

- **HTTP endpoints**: none. The app is a static export with no route handlers, server actions, or middleware (`src/app/` holds only `layout.tsx` and `page.tsx`).
- **Outbound requests**: Google Fonts stylesheet (`fonts.googleapis.com`, `fonts.gstatic.com`) from `src/app/layout.tsx:12-21`. No other network calls; `NoopSyncGateway` sends nothing.
- **Authentication/authorization**: none.

## Browser Contracts

| Contract | Detail | Source |
|---|---|---|
| localStorage key | `throughline.planner.v1`; value is the JSON-serialised `PlannerState` with `version: 1` | `adapters/storage/LocalStoragePlannerRepository.ts:10`, `adapters/storage/JsonPlannerCodec.ts` |
| Storage fallback | In-memory map when `localStorage` is unavailable | `adapters/storage/browserStore.ts` |
| URL hash | `#today`, `#plan`, `#progress` select the view | `ui/App.tsx:15-38` |
| Backup file | `throughline-backup-<date>.json`, same schema as storage; import validated by `JsonPlannerCodec.parse` | `ui/dialogs/BackupDialog.tsx`, `application/useCases/syncAndBackup.ts` |
| Calendar file | `text/calendar` `.ics` (RFC 5545), weekly RRULE or one-off, VALARM reminder | `adapters/calendar/IcsCalendarFormatter.ts` |

## Internal Ports (`src/application/ports/index.ts`)

| Port | Methods | Default adapter |
|---|---|---|
| `PlannerRepository` | `load(): Promise<PlannerState \| null>`, `save(state): Promise<void>` | `LocalStoragePlannerRepository` |
| `SyncGateway` | `name`, `enabled`, `pull()`, `push(state)` | `NoopSyncGateway` (disabled) |
| `Clock` | `today(): LocalDate`, `nowMs(): number` | `SystemClock` |
| `IdGenerator` | `next(): string` | `RandomIdGenerator` |
| `PlannerCodec` | `serialize(state)`, `parse(raw): PlannerState \| null` | `JsonPlannerCodec` |
| `CalendarFormatter` | `format(events): string` | `IcsCalendarFormatter` |

DTOs: `CalendarEvent`, `CalendarFile`.

## UI Action API (`PlannerActions`, `src/ui/state/PlannerProvider.tsx:15-30`)

`saveInitiative(draft, id)` returns validation problems or `[]`; `deleteInitiative`, `setArchived`, `setMilestoneDone`, `snoozeReminder`, `clearExamples`, `logSession`, `deleteSession`, `rememberCheckIn`, `importBackup` persist and update state; `exportWeeklyBlocks`, `exportSingleBlock`, `exportBackup` return files/text. Context value also exposes `state`, `today`, and `sync { status, label }`.

Other provider APIs: `useModal()` (`open(ModalState)`, `close()`), `useToast()` (`show(message)`), `useFocus()` (`start`, `togglePause`, `finish`, `cancel`).

## Errors

- `InvalidInitiativeError(problems)` from `SaveInitiative` (converted to a list by the provider).
- `InvalidBackupError` from `ImportBackup` (shown in the Backup dialog).
- Codec `parse` returns `null` instead of throwing.
