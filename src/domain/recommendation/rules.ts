import { ENERGY_RANK, reminderThresholdDays } from '../initiative';
import { type RecommendationContext } from './context';
import { WEIGHTS } from './weights';

export interface Contribution {
  readonly points: number;
  readonly reason: string;
}

/** One reason to do (or not do) an initiative now. Rules are independent and order does not matter. */
export interface ScoringRule {
  readonly id: string;
  evaluate(context: RecommendationContext): Contribution | null;
}

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;
const DAYS_PER_WEEK = 7;

export const quotaRule: ScoringRule = {
  id: 'weekly-quota',
  evaluate({ initiative, sessionsRemainingThisWeek, daysLeftInWeek }) {
    const { max, capRatio } = WEIGHTS.quotaPressure;
    if (sessionsRemainingThisWeek === 0) return { points: WEIGHTS.quotaMet.penalty, reason: 'Weekly target already met' };
    const pressure = Math.min(sessionsRemainingThisWeek / daysLeftInWeek, capRatio) / capRatio;
    return {
      points: pressure * max,
      reason: `${sessionsRemainingThisWeek} of ${initiative.sessionsPerWeek} sessions still open, ${plural(daysLeftInWeek, 'day')} left this week`,
    };
  },
};

export const neglectRule: ScoringRule = {
  id: 'neglect',
  evaluate({ initiative, daysSinceLastSession }) {
    if (daysSinceLastSession < 1) return null;
    const { max, capInGaps } = WEIGHTS.neglect;
    const expectedGap = DAYS_PER_WEEK / initiative.sessionsPerWeek;
    const points = (Math.min(daysSinceLastSession / expectedGap, capInGaps) / capInGaps) * max;
    const overdue = daysSinceLastSession >= reminderThresholdDays(initiative);
    return {
      points,
      reason: overdue ? `Untouched for ${daysSinceLastSession} days` : `Last session ${plural(daysSinceLastSession, 'day')} ago`,
    };
  },
};

export const deadlineRule: ScoringRule = {
  id: 'deadline',
  evaluate({ daysUntilDeadline, milestonesLeft, milestonesTotal }) {
    const w = WEIGHTS.deadline;
    if (daysUntilDeadline === null) return null;
    if (daysUntilDeadline < 0) {
      return milestonesLeft > 0 || milestonesTotal === 0 ? { points: w.overdue, reason: 'Past its deadline' } : null;
    }
    if (milestonesLeft > 0) {
      const weeksLeft = Math.max(daysUntilDeadline / DAYS_PER_WEEK, 0.5);
      const pressure = Math.min(milestonesLeft / weeksLeft, w.capMilestonesPerWeek) / w.capMilestonesPerWeek;
      const near = daysUntilDeadline <= w.nearDays ? w.nearBonus : 0;
      return {
        points: pressure * w.max + near,
        reason: daysUntilDeadline === 0
          ? 'Deadline is today'
          : `Deadline in ${plural(daysUntilDeadline, 'day')}, ${plural(milestonesLeft, 'milestone')} left`,
      };
    }
    if (milestonesTotal === 0 && daysUntilDeadline <= w.noMilestonesWithinDays) {
      return { points: w.noMilestones, reason: `Deadline in ${plural(daysUntilDeadline, 'day')}` };
    }
    return null;
  },
};

export const energyRule: ScoringRule = {
  id: 'energy-match',
  evaluate({ initiative, request }) {
    const w = WEIGHTS.energy;
    const have = ENERGY_RANK[request.energy];
    const gap = ENERGY_RANK[initiative.energyNeeded] - have;
    if (gap > 0) return { points: w.perLevelTooDemanding * gap, reason: 'Needs more energy than you have right now' };
    if (gap === 0) return { points: w.match, reason: `Matches your ${request.energy} energy` };
    if (request.energy === 'high') {
      return { points: gap === -1 ? w.easyWhenHighSlight : w.easyWhenHighLarge, reason: 'Light for a high-energy moment' };
    }
    return { points: w.easyWhenLow, reason: 'Easy on your energy' };
  },
};

export const timeRule: ScoringRule = {
  id: 'time-fit',
  evaluate({ initiative, request }) {
    const w = WEIGHTS.time;
    const wanted = initiative.sessionMinutes;
    if (request.availableMinutes >= wanted) return { points: w.fits, reason: `Fits in your ${request.availableMinutes} minutes` };
    if (request.availableMinutes >= wanted * w.partialFromShare) return { points: w.partial, reason: 'A short version fits' };
    return { points: w.tooShort, reason: 'Too short for a real session' };
  },
};

export const workedTodayRule: ScoringRule = {
  id: 'worked-today',
  evaluate({ workedToday, sessionsRemainingThisWeek, daysLeftInWeek }) {
    const mustDoEveryRemainingDay = sessionsRemainingThisWeek / daysLeftInWeek >= 1;
    return workedToday && !mustDoEveryRemainingDay ? { points: WEIGHTS.workedToday.penalty, reason: 'Already worked on today' } : null;
  },
};

export const skippedRule: ScoringRule = {
  id: 'skipped',
  evaluate: ({ skipped }) => (skipped ? { points: WEIGHTS.skipped.penalty, reason: 'Skipped' } : null),
};

export const DEFAULT_RULES: readonly ScoringRule[] = [
  quotaRule, neglectRule, deadlineRule, energyRule, timeRule, workedTodayRule, skippedRule,
];
