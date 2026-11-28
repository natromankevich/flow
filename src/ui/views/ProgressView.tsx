'use client';
import { progressReport, type ProgressTableRow } from '@/application/queries/readModels';
import { daysBetween, type LocalDate } from '@/domain/dates';
import { Dots } from '../components/Dots';
import { colorStyle } from '../components/colors';
import { ConsistencyChart } from '../charts/ConsistencyChart';
import { Heatmap } from '../charts/Heatmap';
import { formatAgo, formatDuration, formatPercent } from '../format';
import { useModal } from '../state/ModalProvider';
import { usePlanner } from '../state/PlannerProvider';

export function ProgressView() {
  const { state, today } = usePlanner();
  const modal = useModal();
  if (state.initiatives.every((i) => i.archived)) {
    return (
      <div className="panel empty">
        <p>Progress shows up here once you have an initiative and a few logged sessions.</p>
        <button className="btn primary" onClick={() => modal.open({ kind: 'edit', initiativeId: null })}>New initiative</button>
      </div>
    );
  }
  const report = progressReport(state, today);
  const { careerMinutes, hobbyMinutes } = report.balance;
  const balanceTotal = careerMinutes + hobbyMinutes;
  const percentOf = (minutes: number) => Math.round((minutes / balanceTotal) * 100);
  return (
    <>
      <div className="tiles">
        <div className="tile"><span>Sessions this week</span><b className="num">{report.thisWeek.done}<small style={{ fontSize: 18, color: 'var(--ink-3)' }}> / {report.thisWeek.planned}</small></b></div>
        <div className="tile"><span>Time this week</span><b className="num">{formatDuration(report.minutesThisWeek)}</b></div>
        <div className="tile"><span>Consistency, last 4 weeks</span><b className="num">{formatPercent(report.averageConsistency)}</b></div>
        <div className="tile"><span>Longest streak{report.longestStreak.initiative && ` · ${report.longestStreak.initiative.name}`}</span><b className="num">{report.longestStreak.weeks} wk</b></div>
      </div>

      <section className="panel">
        <div className="sec-h"><h2>Consistency</h2><span className="muted">Share of planned sessions completed each week</span></div>
        <ConsistencyChart weeks={report.consistency} />
      </section>

      <section className="panel">
        <div className="sec-h"><h2>Every day, last 12 weeks</h2><span className="muted">Darker means more minutes</span></div>
        <Heatmap minutesPerDay={report.minutesPerDay} today={today} />
      </section>

      <section className="panel">
        <div className="sec-h"><h2>Career and hobby balance</h2><span className="muted">Last 30 days</span></div>
        {balanceTotal > 0 ? (
          <>
            <div className="split" role="img" aria-label={`Career ${formatDuration(careerMinutes)}, hobbies ${formatDuration(hobbyMinutes)}`}>
              <i className="career" style={{ flex: careerMinutes }} /><i className="hobby" style={{ flex: hobbyMinutes }} />
            </div>
            <div className="legend">
              <span><i style={{ background: 'var(--career)' }} />Career {formatDuration(careerMinutes)} ({percentOf(careerMinutes)}%)</span>
              <span><i style={{ background: 'var(--hobby)' }} />Hobbies {formatDuration(hobbyMinutes)} ({percentOf(hobbyMinutes)}%)</span>
            </div>
          </>
        ) : <p className="muted">Log a session to see the split.</p>}
      </section>

      <section className="panel">
        <div className="sec-h"><h2>By initiative</h2></div>
        <div className="tbl-w">
          <div className="tbl">
            {['Initiative', 'This week', '4 weeks', 'Streak', '30 days', 'Last session'].map((h) => <div className="th" key={h}>{h}</div>)}
            {report.rows.map((row) => (
              <TableRow key={row.initiative.id} row={row} today={today} onOpen={() => modal.open({ kind: 'detail', initiativeId: row.initiative.id })} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function TableRow({ row, today, onOpen }: { row: ProgressTableRow; today: LocalDate; onOpen: () => void }) {
  const { initiative } = row;
  return (
    <>
      <div>
        <button className="btn link" style={{ ...colorStyle(initiative), padding: 0, textDecoration: 'none', color: 'var(--ink)', fontWeight: 600, textAlign: 'left' }} onClick={onOpen}>
          <span className="sw" />{initiative.name}
        </button>
      </div>
      <div><Dots done={row.sessionsDone} target={initiative.sessionsPerWeek} /></div>
      <div className="num">{formatPercent(row.fourWeekRatio)}</div>
      <div className="num">{row.streakWeeks} wk</div>
      <div className="num">{formatDuration(row.minutesLast30Days)}</div>
      <div className="muted">{formatAgo(row.lastSession ? daysBetween(today, row.lastSession) : null)}</div>
    </>
  );
}
