'use client';
import { findInitiative } from '@/domain/plannerState';
import { KIND_LABEL, formatClock } from '../format';
import { WhyQuote } from '../components/WhyQuote';
import { colorStyle } from '../components/colors';
import { useFocus } from '../state/FocusProvider';
import { useModal } from '../state/ModalProvider';
import { usePlanner } from '../state/PlannerProvider';

export function FocusDialog() {
  const { state } = usePlanner();
  const focus = useFocus();
  const modal = useModal();
  const session = focus.session;
  const initiative = session ? findInitiative(state, session.initiativeId) : undefined;
  if (!session || !initiative) return <div className="sheet"><p className="muted">No focus session is running.</p><button className="btn" onClick={modal.close}>Close</button></div>;

  const over = focus.remainingMs < 0;
  const progress = Math.min(100, Math.max(0, (focus.elapsedMs / session.totalMs) * 100));
  const finish = () => {
    const result = focus.finish();
    if (result) modal.open({ kind: 'log', initiativeId: result.initiativeId, minutes: result.minutes, title: 'Nice work. Log it' });
  };
  return (
    <div className="sheet focus" style={colorStyle(initiative)}>
      <p className="eyebrow">Focus · {KIND_LABEL[initiative.kind]}</p>
      <h2 style={{ font: '700 26px/1.15 var(--display)' }}>{initiative.name}</h2>
      <div className={`clock ${over ? 'over' : ''}`} role="timer">{over ? '+' : ''}{formatClock(Math.abs(focus.remainingMs))}</div>
      <div className="clock-bar"><i style={{ width: `${progress}%` }} /></div>
      {initiative.nextAction && <p><span className="lbl">Next action</span> · {initiative.nextAction}</p>}
      <WhyQuote initiative={initiative} label="Why you picked this" />
      <div className="btns" style={{ justifyContent: 'center' }}>
        <button className="btn" onClick={focus.togglePause}>{focus.running ? 'Pause' : 'Resume'}</button>
        <button className="btn primary" onClick={finish}>Finish and log</button>
        <button className="btn ghost" onClick={() => { focus.cancel(); modal.close(); }}>Cancel</button>
      </div>
      <p className="help">Press Esc to hide this. The timer keeps running.</p>
    </div>
  );
}
