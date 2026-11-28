import { type LocalDate } from '@/domain/dates';
import { weeklyBlocks } from '@/domain/calendarBlocks';
import { findInitiative } from '@/domain/plannerState';
import { type PlannerWorkspace } from '../PlannerWorkspace';
import { type CalendarEvent, type CalendarFile, type CalendarFormatter, type Clock } from '../ports';

const MIME_TYPE = 'text/calendar';
const WEEKLY_REMINDER_MINUTES = 10;
const ONE_OFF_REMINDER_MINUTES = 5;

const slug = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'plan';

function describe(parts: { goal: string; nextAction: string; purpose: string }): string {
  return [
    parts.goal && `Goal: ${parts.goal}`,
    parts.nextAction && `Next action: ${parts.nextAction}`,
    parts.purpose && `Why you picked this: ${parts.purpose}`,
  ].filter(Boolean).join('\n');
}

/** Weekly repeating blocks for every initiative that has preferred days. Optionally limited to one initiative. */
export class ExportWeeklyBlocks {
  constructor(private readonly workspace: PlannerWorkspace, private readonly clock: Clock, private readonly formatter: CalendarFormatter) {}

  async execute(onlyInitiativeId: string | null = null): Promise<CalendarFile> {
    const state = await this.workspace.current();
    const chosen = state.initiatives.filter((i) => onlyInitiativeId === null || i.id === onlyInitiativeId);
    const events: CalendarEvent[] = weeklyBlocks(chosen, this.clock.today()).map((block) => ({
      uid: `${block.initiative.id}@throughline`,
      title: `${block.initiative.kind === 'career' ? 'Career' : 'Hobby'}: ${block.initiative.name}`,
      description: describe(block.initiative),
      reminderText: block.initiative.purpose ? `Why: ${block.initiative.purpose}` : block.initiative.name,
      reminderMinutesBefore: WEEKLY_REMINDER_MINUTES,
      firstDate: block.firstDate,
      startTime: block.startTime,
      durationMinutes: block.durationMinutes,
      repeat: { weekdays: block.weekdays, until: block.repeatsUntil },
    }));
    const only = onlyInitiativeId === null ? null : findInitiative(state, onlyInitiativeId);
    return {
      filename: `throughline-${only ? slug(only.name) : 'weekly-plan'}.ics`,
      mimeType: MIME_TYPE,
      content: events.length > 0 ? this.formatter.format(events) : '',
      eventCount: events.length,
    };
  }
}

/** One block today, for the activity the recommender picked. */
export class ExportSingleBlock {
  constructor(private readonly workspace: PlannerWorkspace, private readonly clock: Clock, private readonly formatter: CalendarFormatter) {}

  async execute(initiativeId: string, startTime: string, minutes: number): Promise<CalendarFile> {
    const initiative = findInitiative(await this.workspace.current(), initiativeId);
    if (!initiative) return { filename: 'throughline-block.ics', mimeType: MIME_TYPE, content: '', eventCount: 0 };
    const today: LocalDate = this.clock.today();
    const event: CalendarEvent = {
      uid: `${initiative.id}-${this.clock.nowMs()}@throughline`,
      title: initiative.name,
      description: describe({ goal: '', nextAction: initiative.nextAction, purpose: initiative.purpose }),
      reminderText: initiative.purpose ? `Why: ${initiative.purpose}` : initiative.name,
      reminderMinutesBefore: ONE_OFF_REMINDER_MINUTES,
      firstDate: today, startTime, durationMinutes: minutes, repeat: null,
    };
    return { filename: `throughline-${slug(initiative.name)}-block.ics`, mimeType: MIME_TYPE, content: this.formatter.format([event]), eventCount: 1 };
  }
}
