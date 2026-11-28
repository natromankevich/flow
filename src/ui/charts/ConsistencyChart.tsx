import { type WeekConsistency } from '@/domain/progress';
import { formatDay } from '../format';

const W = 640, H = 190, PAD = 44, GAP = 10, BASE = H - 24, TOP = 12, PLOT = BASE - TOP;
const MIN_LABELLED_RATIO = 0.15;

export function ConsistencyChart({ weeks }: { weeks: readonly WeekConsistency[] }) {
  const n = weeks.length;
  const barWidth = (W - PAD - 10 - GAP * (n - 1)) / n;
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Share of planned sessions completed each week, last ${n} weeks`}>
      {[0, 0.5, 1].map((g) => (
        <g key={g}>
          <line x1={PAD} x2={W - 6} y1={BASE - g * PLOT} y2={BASE - g * PLOT} className="grid-l" />
          <text x={PAD - 8} y={BASE - g * PLOT + 4} textAnchor="end" className="axl">{g * 100}%</text>
        </g>
      ))}
      {weeks.map((week, k) => {
        const x = PAD + k * (barWidth + GAP);
        const ratio = week.ratio;
        const barHeight = ratio === null ? 0 : Math.max(3, ratio * PLOT);
        return (
          <g key={week.weekStart}>
            {ratio === null ? (
              <rect x={x} y={BASE - 2} width={barWidth} height="2" className="zero" />
            ) : (
              <rect x={x} y={BASE - barHeight} width={barWidth} height={barHeight} rx="5" style={{ ['--c' as string]: 'var(--accent)' }}
                className={`bar ${ratio >= 1 ? 'hit' : ''} ${week.isCurrent ? 'cur' : ''}`}>
                <title>Week of {formatDay(week.weekStart)}: {week.done} of {week.planned} sessions</title>
              </rect>
            )}
            {ratio !== null && ratio >= MIN_LABELLED_RATIO && (
              <text x={x + barWidth / 2} y={BASE - barHeight - 5} textAnchor="middle" className="axl">{Math.round(ratio * 100)}</text>
            )}
            {(k % 3 === 0 || k === n - 1) && (
              <text x={x + barWidth / 2} y={H - 6} textAnchor="middle" className="axl">{week.isCurrent ? 'now' : formatDay(week.weekStart)}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
