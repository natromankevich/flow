import { addDays, startOfWeek, type LocalDate } from '@/domain/dates';
import { formatDay } from '../format';

const WEEKS = 12, CELL = 18, GAP = 4, LEFT = 22;
const W = LEFT + WEEKS * (CELL + GAP);
const H = 7 * (CELL + GAP) + 20;

const levelOf = (minutes: number): string => (minutes === 0 ? '' : minutes <= 30 ? 'l1' : minutes <= 60 ? 'l2' : minutes <= 120 ? 'l3' : 'l4');

export function Heatmap({ minutesPerDay, today }: { minutesPerDay: ReadonlyMap<LocalDate, number>; today: LocalDate }) {
  const thisWeek = startOfWeek(today);
  return (
    <svg className="chart heat" viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: W * 1.6 }} role="img" aria-label={`Minutes worked per day, last ${WEEKS} weeks`}>
      {['M', 'W', 'F'].map((label, k) => <text key={label} x={0} y={k * 2 * (CELL + GAP) + CELL - 4} className="axl">{label}</text>)}
      {Array.from({ length: WEEKS }, (_, column) => {
        const weekStart = addDays(thisWeek, -7 * (WEEKS - 1 - column));
        const x = LEFT + column * (CELL + GAP);
        return (
          <g key={weekStart}>
            {column % 3 === 0 && <text x={x} y={H - 4} className="axl">{formatDay(weekStart)}</text>}
            {Array.from({ length: 7 }, (_, row) => {
              const date = addDays(weekStart, row);
              const y = row * (CELL + GAP);
              if (date > today) return <rect key={date} x={x} y={y} width={CELL} height={CELL} rx="5" className="fut" />;
              const minutes = minutesPerDay.get(date) ?? 0;
              return (
                <rect key={date} x={x} y={y} width={CELL} height={CELL} rx="5" className={levelOf(minutes)}>
                  <title>{formatDay(date)}: {minutes ? `${minutes} min` : 'nothing logged'}</title>
                </rect>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
