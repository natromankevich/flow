import { type Initiative } from '../initiative';
import { type PlannerState } from '../plannerState';
import { buildContext, type RecommendationContext, type RecommendationRequest } from './context';
import { DEFAULT_RULES, type Contribution, type ScoringRule } from './rules';
import { CAUTION_THRESHOLD, MAX_REASONS, REASON_THRESHOLD } from './weights';

export interface Recommendation {
  readonly initiative: Initiative;
  readonly score: number;
  /** How long to plan: the usual session length, or whatever time is available if that is shorter. */
  readonly suggestedMinutes: number;
  /** The strongest reasons in favour, most convincing first. */
  readonly reasons: readonly string[];
  /** The main reason against, when there is a serious one. */
  readonly caution: string | null;
}

const suggestedMinutes = ({ initiative, request }: RecommendationContext): number =>
  Math.min(initiative.sessionMinutes, request.availableMinutes);

function explain(contributions: readonly Contribution[]): Pick<Recommendation, 'reasons' | 'caution'> {
  const reasons = contributions
    .filter((c) => c.points >= REASON_THRESHOLD)
    .sort((a, b) => b.points - a.points)
    .slice(0, MAX_REASONS)
    .map((c) => c.reason);
  const caution = contributions.find((c) => c.points <= CAUTION_THRESHOLD && c.reason !== 'Skipped');
  return { reasons, caution: caution ? caution.reason : null };
}

/** Ranks active initiatives for the user's current energy and free time, best first. */
export function recommend(
  state: PlannerState,
  request: RecommendationRequest,
  rules: readonly ScoringRule[] = DEFAULT_RULES,
): Recommendation[] {
  return state.initiatives
    .filter((i) => !i.archived)
    .map((initiative) => {
      const context = buildContext(state, initiative, request);
      const contributions = rules.map((rule) => rule.evaluate(context)).filter((c): c is Contribution => c !== null);
      return {
        initiative,
        score: contributions.reduce((sum, c) => sum + c.points, 0),
        suggestedMinutes: suggestedMinutes(context),
        ...explain(contributions),
      };
    })
    .sort((a, b) => b.score - a.score);
}
