import { type WeekCount } from '@/domain/progress';
import { formatDay } from '../format';

const W = 600, H = 140, PAD = 14, GAP = 6, BASE = H - 22, TOP = 10;

export function WeekBars({ weeks, target }: { weeks: readonly WeekCount[]; target: number }) {
  const n = weeks.length;
  const barWidth = (W - PAD * 2 - GAP * (n - 1)) / n;
  const max = Math.max(target, ...weeks.map((w) => w.count), 1) * 1.25;
  const targetY = BASE - (target / max) * (BASE - TOP);
  const showLabel = (k: number) => k === 0 || k === n - 1 || k === Math.floor(n / 2);
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Sessions per week for the last ${n} weeks. Target ${target} per week.`}>
      <line x1={PAD - 6} x2={W - PAD + 6} y1={BASE} y2={BASE} className="grid-l" />
      <line x1={PAD - 6} x2={W - PAD + 6} y1={targetY} y2={targetY} className="tline" />
      <text x={W - PAD + 6} y={targetY - 5} textAnchor="end" className="axl">target {target}/wk</text>
      {weeks.map((week, k) => {
        const x = PAD + k * (barWidth + GAP);
        const label = `Week of ${formatDay(week.weekStart)}`;
        const current = k === n - 1;
        const barHeight = week.count ? Math.max(4, (week.count / max) * (BASE - TOP)) : 0;
        return (
          <g key={week.weekStart}>
            {week.count ? (
              <rect x={x} y={BASE - barHeight} width={barWidth} height={barHeight} rx="4"
                className={`bar ${week.count >= target ? 'hit' : ''} ${current ? 'cur' : ''}`}><title>{label}: {week.count}</title></rect>
            ) : (
              <rect x={x} y={BASE - 2} width={barWidth} height="2" rx="1" className="zero"><title>{label}: 0</title></rect>
            )}
            {showLabel(k) && (
              <text x={x + barWidth / 2} y={H - 5} className="axl" textAnchor={k === 0 ? 'start' : k === n - 1 ? 'end' : 'middle'}
                dx={k === 0 ? -barWidth / 2 : k === n - 1 ? barWidth / 2 : 0}>{current ? 'this week' : label}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
