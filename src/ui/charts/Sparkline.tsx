import { type WeekCount } from '@/domain/progress';

const W = 160, H = 34, GAP = 4;

export function Sparkline({ weeks, target }: { weeks: readonly WeekCount[]; target: number }) {
  const n = weeks.length;
  const barWidth = (W - GAP * (n - 1)) / n;
  const max = Math.max(target, ...weeks.map((w) => w.count), 1);
  return (
    <svg className="spark chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Sessions per week, last ${n} weeks`}>
      {weeks.map((week, k) => {
        const x = k * (barWidth + GAP);
        if (!week.count) return <rect key={week.weekStart} x={x} y={H - 2} width={barWidth} height="2" className="zero" />;
        const height = Math.max(3, (week.count / max) * H);
        return <rect key={week.weekStart} x={x} y={H - height} width={barWidth} height={height} rx="2"
          className={`bar ${week.count >= target ? 'hit' : ''} ${k === n - 1 ? 'cur' : ''}`} />;
      })}
    </svg>
  );
}
