'use client';
import { planOverview } from '@/application/queries/readModels';
import { Dots } from '../components/Dots';
import { KindChip, StatusPill } from '../components/Badges';
import { Icon } from '../components/Icon';
import { colorStyle } from '../components/colors';
import { Sparkline } from '../charts/Sparkline';
import { KIND_LABEL, formatDay, plural } from '../format';
import { useModal } from '../state/ModalProvider';
import { usePlanner } from '../state/PlannerProvider';
import { useToast } from '../state/ToastProvider';
import { ExamplesBanner } from './NotesBanner';

export function PlanView() {
  const { state, today, actions } = usePlanner();
  const modal = useModal();
  const toast = useToast();
  const { cards, archived } = planOverview(state, today);
  return (
    <>
      <ExamplesBanner />
      <div className="grid">
        {cards.map(({ initiative, sessionsDone, status, streakWeeks, pace, recentWeeks }) => (
          <article className="card" key={initiative.id} style={colorStyle(initiative)}>
            <button className="card-hit" onClick={() => modal.open({ kind: 'detail', initiativeId: initiative.id })}>
              <div className="card-top"><div><h3>{initiative.name}</h3></div><StatusPill status={status} /></div>
              <div className="btns">
                <KindChip kind={initiative.kind} />
                <span className="muted num">{initiative.sessionsPerWeek}×/week · {initiative.sessionMinutes} min</span>
              </div>
              <p className="clamp">{initiative.purpose || initiative.goal || 'Add a reason to keep this on track.'}</p>
              <Sparkline weeks={recentWeeks} target={initiative.sessionsPerWeek} />
              <div className="card-foot">
                <span><Dots done={sessionsDone} target={initiative.sessionsPerWeek} /></span>
                <span className="num">
                  {streakWeeks > 0 && <><Icon name="flame" size={14} /> {plural(streakWeeks, 'week')}</>}
                  {initiative.deadline && <>{streakWeeks > 0 && ' · '}{formatDay(initiative.deadline)}{pace && ` · ${pace.label}`}</>}
                </span>
              </div>
            </button>
          </article>
        ))}
        <article className="card new">
          <button className="card-hit" onClick={() => modal.open({ kind: 'edit', initiativeId: null })}><Icon name="plus" />New initiative</button>
        </article>
      </div>
      {archived.length > 0 && (
        <details className="panel">
          <summary className="lbl" style={{ cursor: 'pointer' }}>Archived ({archived.length})</summary>
          <div className="list" style={{ marginTop: 12 }}>
            {archived.map((initiative) => (
              <div className="alt" key={initiative.id}>
                <div><b>{initiative.name}</b><span>{initiative.goal || KIND_LABEL[initiative.kind]}</span></div>
                <button className="btn sm" onClick={() => void actions.setArchived(initiative.id, false).then(() => toast.show('Restored'))}>Restore</button>
              </div>
            ))}
          </div>
        </details>
      )}
    </>
  );
}
