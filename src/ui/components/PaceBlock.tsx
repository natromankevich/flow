import { type Initiative } from '@/domain/initiative';
import { type DeadlinePace } from '@/domain/progress';
import { colorStyle } from './colors';
import { PacePill } from './Badges';
import { formatDay, plural } from '../format';

export function PaceBlock({ initiative, pace }: { initiative: Initiative; pace: DeadlinePace }) {
  const { done, total } = pace.milestoneCounts;
  const timePercent = Math.round(pace.timeUsed * 100);
  const deadline = initiative.deadline;
  return (
    <div className="pace" style={colorStyle(initiative)}>
      <div className="pace-row"><span>Time used</span><div className="track"><i style={{ width: `${timePercent}%` }} /></div><span>{timePercent}%</span></div>
      <div className="pace-row">
        <span>Milestones</span>
        <div className="track"><i className="ms" style={{ width: `${Math.round((pace.milestonesDone ?? 0) * 100)}%` }} /></div>
        <span>{total ? `${done}/${total}` : '–'}</span>
      </div>
      <div className="btns">
        <PacePill pace={pace} />
        <span className="muted">
          {pace.daysLeft < 0 ? `Deadline passed ${plural(-pace.daysLeft, 'day')} ago`
            : pace.daysLeft === 0 ? 'Deadline is today'
            : `${deadline ? formatDay(deadline) : ''} · ${plural(pace.daysLeft, 'day')} left`}
        </span>
      </div>
    </div>
  );
}
