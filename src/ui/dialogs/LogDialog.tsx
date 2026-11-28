'use client';
import { type FormEvent } from 'react';
import { findInitiative } from '@/domain/plannerState';
import { SESSION_LIMITS } from '@/domain/session';
import { countSessionsInWeek } from '@/domain/progress';
import { startOfWeek, isLocalDate } from '@/domain/dates';
import { CloseButton } from '../components/DialogShell';
import { colorStyle } from '../components/colors';
import { useModal } from '../state/ModalProvider';
import { usePlanner } from '../state/PlannerProvider';
import { useToast } from '../state/ToastProvider';

export function LogDialog({ initiativeId, minutes, title }: { initiativeId: string; minutes?: number; title?: string }) {
  const { state, today, actions } = usePlanner();
  const modal = useModal();
  const toast = useToast();
  const initiative = findInitiative(state, initiativeId);
  if (!initiative) return null;
  const openMilestones = initiative.milestones.filter((m) => !m.done);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const rawDate = String(form.get('date') ?? '');
    const logged = Math.round(Number(form.get('minutes'))) || initiative.sessionMinutes;
    await actions.logSession({
      initiativeId: initiative.id,
      minutes: logged,
      date: isLocalDate(rawDate) ? rawDate : today,
      note: String(form.get('note') ?? '').trim(),
      nextAction: String(form.get('nextAction') ?? '').trim(),
      finishedMilestoneIds: form.getAll('milestone').map(String),
    });
    modal.close();
    const done = countSessionsInWeek(state.sessions, initiative.id, startOfWeek(today)) + 1;
    toast.show(done >= initiative.sessionsPerWeek
      ? `Logged ${logged} min. ${initiative.name} is on target for the week.`
      : `Logged ${logged} min. ${done} of ${initiative.sessionsPerWeek} this week.`);
  };

  return (
    <form className="sheet" style={colorStyle(initiative)} autoComplete="off" onSubmit={(e) => void submit(e)}>
      <div className="sh-h">
        <div><p className="eyebrow">{initiative.name}</p><h2>{title ?? 'Log a session'}</h2></div>
        <CloseButton onClick={modal.close} />
      </div>
      <div className="two">
        <div className="field"><label htmlFor="l-m">Minutes</label>
          <input type="number" id="l-m" name="minutes" min={SESSION_LIMITS.minMinutes} max={SESSION_LIMITS.maxMinutes} defaultValue={minutes ?? initiative.sessionMinutes} /></div>
        <div className="field"><label htmlFor="l-d">Day</label>
          <input type="date" id="l-d" name="date" max={today} defaultValue={today} /></div>
      </div>
      <div className="field"><label htmlFor="l-n">What did you do? <span className="help">(optional)</span></label>
        <input type="text" id="l-n" name="note" maxLength={SESSION_LIMITS.noteLength} /></div>
      <div className="field"><label htmlFor="l-x">Next action</label>
        <input type="text" id="l-x" name="nextAction" maxLength={120} defaultValue={initiative.nextAction} />
        <p className="help">Leave the next step ready so starting is easy next time.</p></div>
      {openMilestones.length > 0 && (
        <div className="field"><span className="lbl">Finished a milestone?</span>
          <ul className="ms-list">{openMilestones.map((m) => <li key={m.id}><label><input type="checkbox" name="milestone" value={m.id} /><span>{m.text}</span></label></li>)}</ul></div>
      )}
      <div className="btns" style={{ justifyContent: 'flex-end' }}>
        <button type="button" className="btn ghost" onClick={modal.close}>Cancel</button>
        <button className="btn primary" type="submit">Save session</button>
      </div>
    </form>
  );
}
