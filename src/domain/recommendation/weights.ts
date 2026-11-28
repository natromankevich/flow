/**
 * Every tunable number of the recommender lives here, named by what it means.
 * Points are additive. A rule earns at most its `max`, and penalties are negative.
 */
export const WEIGHTS = {
  quotaPressure: { max: 40, capRatio: 1.5 },
  quotaMet: { penalty: -6 },
  neglect: { max: 20, capInGaps: 3 },
  deadline: { max: 12, capMilestonesPerWeek: 2, nearBonus: 4, nearDays: 14, overdue: 10, noMilestonesWithinDays: 21, noMilestones: 6 },
  energy: { match: 10, perLevelTooDemanding: -24, easyWhenLow: 2, easyWhenHighSlight: -3, easyWhenHighLarge: -8 },
  time: { fits: 8, partial: 0, tooShort: -18, partialFromShare: 0.5 },
  workedToday: { penalty: -14 },
  skipped: { penalty: -60 },
} as const;

/** A contribution at or above this many points is worth explaining to the user. */
export const REASON_THRESHOLD = 5;
/** A penalty at or below this many points is shown as a caution. */
export const CAUTION_THRESHOLD = -18;
export const MAX_REASONS = 3;
