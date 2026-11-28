import { daysBetween, daysLeftInWeek, startOfWeek, type LocalDate } from '../dates';
import { milestoneCounts, type EnergyLevel, type Initiative } from '../initiative';
import { type PlannerState } from '../plannerState';
import { countSessionsInWeek, daysSinceLastSession } from '../progress';

export interface RecommendationRequest {
  readonly energy: EnergyLevel;
  readonly availableMinutes: number;
  readonly today: LocalDate;
  /** Initiative ids the user already rejected in this check-in. */
  readonly skippedIds?: readonly string[];
}

/** Everything a scoring rule may look at, computed once per initiative. */
export interface RecommendationContext {
  readonly initiative: Initiative;
  readonly request: RecommendationRequest;
  readonly sessionsRemainingThisWeek: number;
  readonly daysLeftInWeek: number;
  readonly daysSinceLastSession: number;
  readonly daysUntilDeadline: number | null;
  readonly milestonesLeft: number;
  readonly milestonesTotal: number;
  readonly workedToday: boolean;
  readonly skipped: boolean;
}

export function buildContext(state: PlannerState, initiative: Initiative, request: RecommendationRequest): RecommendationContext {
  const done = countSessionsInWeek(state.sessions, initiative.id, startOfWeek(request.today));
  const { left, total } = milestoneCounts(initiative);
  return {
    initiative,
    request,
    sessionsRemainingThisWeek: Math.max(0, initiative.sessionsPerWeek - done),
    daysLeftInWeek: daysLeftInWeek(request.today),
    daysSinceLastSession: daysSinceLastSession(state.sessions, initiative, request.today),
    daysUntilDeadline: initiative.deadline ? daysBetween(initiative.deadline, request.today) : null,
    milestonesLeft: left,
    milestonesTotal: total,
    workedToday: state.sessions.some((s) => s.initiativeId === initiative.id && s.date === request.today),
    skipped: (request.skippedIds ?? []).includes(initiative.id),
  };
}
