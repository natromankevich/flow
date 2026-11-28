import { type Initiative } from '@/domain/initiative';
import { type DeadlinePace, type PaceVerdict, type WeeklyStatus } from '@/domain/progress';
import { KIND_LABEL } from '../format';

export const KindChip = ({ kind }: { kind: Initiative['kind'] }) => <span className={`chip ${kind}`}>{KIND_LABEL[kind]}</span>;

export const StatusPill = ({ status }: { status: WeeklyStatus }) => (
  <span className={`pill st-${status.kind === 'on-pace' ? 'pace' : status.kind}`}>{status.label}</span>
);

const PACE_TONE: Record<PaceVerdict, string> = {
  'on-track': 'ok', finished: 'ok', 'slightly-behind': 'warn', behind: 'bad', overdue: 'bad', 'no-milestones': '',
};
export const PacePill = ({ pace }: { pace: DeadlinePace }) => <span className={`pill ${PACE_TONE[pace.verdict]}`}>{pace.label}</span>;
