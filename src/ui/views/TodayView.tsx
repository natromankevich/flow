'use client';
import { todayOverview } from '@/application/queries/readModels';
import { type Initiative } from '@/domain/initiative';
import { Dots } from '../components/Dots';
import { KindChip, StatusPill } from '../components/Badges';
import { Icon } from '../components/Icon';
import { ProgressRing } from '../components/ProgressRing';
import { WhyQuote } from '../components/WhyQuote';
import { colorStyle } from '../components/colors';
import { formatDay, plural } from '../format';
import { useModal } from '../state/ModalProvider';
import { usePlanner } from '../state/PlannerProvider';
import { useStartFocus } from '../state/useStartFocus';
import { useToast } from '../state/ToastProvider';
import { ExamplesBanner } from './NotesBanner';

const TINY_SESSION_MINUTES = 10;
const reminderHeadline = (initiative: Initiative, idleDays: number): string => {
  const variants = [
    `It's been ${plural(idleDays, 'day')} since you touched ${initiative.name}.`,
    `${initiative.name} has been waiting ${plural(idleDays, 'day')}.`,
    `${initiative.name} has gone quiet for ${plural(idleDays, 'day')}.`,
  ];
  return variants[initiative.id.charCodeAt(0) % variants.length];
};

export function TodayView() {
  const { state, today, actions } = usePlanner();
  const modal = useModal();
  const toast = useToast();
  const startFocus = useStartFocus();
  const overview = todayOverview(state, today);
  const { total, career, hobby } = overview;

  if (overview.rows.length === 0) {
    return (
      <>
        <ExamplesBanner />
        <div className="panel empty">
          <h2 className="sec-h" style={{ font: '700 22px var(--display)' }}>Start with one thing that matters</h2>
          <p>Add a career project or a hobby, say why it matters, and how often you want to work on it.</p>
          <button className="btn primary" onClick={() => modal.open({ kind: 'edit', initiativeId: null })}><Icon name="plus" />New initiative</button>
        </div>
      </>
    );
  }

  const percent = total.planned ? total.done / total.planned : 0;
  return (
    <>
      <ExamplesBanner />
      <section className="hero">
        <div className="ring"><ProgressRing ratio={percent} /><b className="num">{Math.round(percent * 100)}%</b></div>
        <div>
          <p className="eyebrow">Week of {formatDay(overview.weekStart)}</p>
          <h2 className="num">{total.done} of {total.planned} sessions done</h2>
          <p className="muted">
            {plural(overview.daysLeft, 'day')} left this week
            {career.planned > 0 && ` · Career ${career.done}/${career.planned}`}
            {hobby.planned > 0 && ` · Hobbies ${hobby.done}/${hobby.planned}`}
          </p>
        </div>
        <button className="btn primary lg" onClick={() => modal.open({ kind: 'recommend' })}><Icon name="bolt" />What should I do now?</button>
      </section>

      {overview.reminders.map(({ initiative, idleDays }) => (
        <article className="nudge" key={initiative.id} style={colorStyle(initiative)}>
          <p className="eyebrow">A gentle reminder</p>
          <h3>{reminderHeadline(initiative, idleDays)}</h3>
          <WhyQuote initiative={initiative} />
          <div className="btns">
            <button className="btn primary" onClick={() => startFocus(initiative.id, TINY_SESSION_MINUTES)}><Icon name="play" />Just 10 minutes</button>
            <button className="btn ghost" onClick={() => void actions.snoozeReminder(initiative.id).then(() => toast.show('Snoozed for 3 days'))}>Snooze 3 days</button>
            <button className="btn link" onClick={() => modal.open({ kind: 'edit', initiativeId: initiative.id })}>Change my reason</button>
          </div>
        </article>
      ))}

      <section>
        <div className="sec-h">
          <h2>This week</h2>
          <button className="btn sm ghost" onClick={() => modal.open({ kind: 'edit', initiativeId: null })}><Icon name="plus" />New initiative</button>
        </div>
        <div className="list">
          {overview.rows.map(({ initiative, sessionsDone, status }) => (
            <article className="row" key={initiative.id} style={colorStyle(initiative)}>
              <button className="row-main" onClick={() => modal.open({ kind: 'detail', initiativeId: initiative.id })}>
                <span className="row-t">{initiative.name} <KindChip kind={initiative.kind} /></span>
                <span className="row-s">{initiative.nextAction ? `Next: ${initiative.nextAction}` : initiative.goal || 'No next action set'}</span>
              </button>
              <div className="row-meta"><Dots done={sessionsDone} target={initiative.sessionsPerWeek} /><StatusPill status={status} /></div>
              <div className="btns">
                <button className="btn sm primary" aria-label={`Start ${initiative.name}`} onClick={() => startFocus(initiative.id, initiative.sessionMinutes)}>
                  <Icon name="play" />{initiative.sessionMinutes} min
                </button>
                <button className="btn sm ghost" onClick={() => modal.open({ kind: 'log', initiativeId: initiative.id })}>Log</button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
