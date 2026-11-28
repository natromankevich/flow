'use client';
import { useState } from 'react';
import { initiativeDetail } from '@/application/queries/readModels';
import { Icon } from '../components/Icon';
import { KindChip, StatusPill } from '../components/Badges';
import { CloseButton } from '../components/DialogShell';
import { PaceBlock } from '../components/PaceBlock';
import { WhyQuote } from '../components/WhyQuote';
import { colorStyle } from '../components/colors';
import { WeekBars } from '../charts/WeekBars';
import { downloadTextFile } from '../download';
import { formatDay, formatDuration } from '../format';
import { useModal } from '../state/ModalProvider';
import { usePlanner } from '../state/PlannerProvider';
import { useToast } from '../state/ToastProvider';
import { useStartFocus } from '../state/useStartFocus';

export function InitiativeDetailDialog({ initiativeId }: { initiativeId: string }) {
  const { state, today, actions } = usePlanner();
  const modal = useModal();
  const toast = useToast();
  const startFocus = useStartFocus();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const detail = initiativeDetail(state, initiativeId, today);
  if (!detail) return null;
  const { initiative } = detail;

  const addToCalendar = async () => {
    const file = await actions.exportWeeklyBlocks(initiative.id);
    if (file.eventCount === 0) { toast.show('Set preferred days first'); return; }
    downloadTextFile(file.filename, file.content, file.mimeType);
    toast.show(`Saved ${file.filename}`);
  };

  return (
    <div className="sheet" style={colorStyle(initiative)}>
      <div className="sh-h">
        <div>
          <div className="btns"><KindChip kind={initiative.kind} /><StatusPill status={detail.status} />{initiative.archived && <span className="pill">Archived</span>}</div>
          <h2 style={{ marginTop: 8 }}>{initiative.name}</h2>
          {initiative.goal && <p className="muted">Goal: {initiative.goal}</p>}
        </div>
        <CloseButton onClick={modal.close} />
      </div>
      <WhyQuote initiative={initiative} />
      {initiative.nextAction && <p><span className="lbl">Next action</span> · {initiative.nextAction}</p>}
      <div className="btns">
        <button className="btn primary" onClick={() => startFocus(initiative.id, initiative.sessionMinutes)}><Icon name="play" />Start {initiative.sessionMinutes} min</button>
        <button className="btn" onClick={() => modal.open({ kind: 'log', initiativeId: initiative.id })}>Log a session</button>
        <button className="btn ghost" onClick={() => modal.open({ kind: 'edit', initiativeId: initiative.id })}>Edit</button>
      </div>
      {detail.pace && <div><h4 className="lbl" style={{ marginBottom: 8 }}>Timeline</h4><PaceBlock initiative={initiative} pace={detail.pace} /></div>}
      <div>
        <h4 className="lbl" style={{ marginBottom: 6 }}>Last 12 weeks</h4>
        <WeekBars weeks={detail.weeks} target={initiative.sessionsPerWeek} />
        <p className="help">Solid bars met the weekly target. Faded bars fell short. The dashed bar is this week.</p>
      </div>
      <div className="stat-line">
        <span>This week <b>{detail.sessionsDone}/{initiative.sessionsPerWeek}</b></span>
        <span>Streak <b>{detail.streakWeeks} wk</b></span>
        <span>Total time <b>{formatDuration(detail.totalMinutes)}</b></span>
        <span>Sessions <b>{detail.sessionCount}</b></span>
        <span>Last session <b>{detail.lastSession ? formatDay(detail.lastSession) : 'never'}</b></span>
      </div>
      {initiative.milestones.length > 0 && (
        <div>
          <h4 className="lbl" style={{ marginBottom: 4 }}>Milestones</h4>
          <ul className="ms-list">
            {initiative.milestones.map((milestone) => (
              <li key={milestone.id}>
                <label>
                  <input type="checkbox" checked={milestone.done} onChange={(e) => void actions.setMilestoneDone(initiative.id, milestone.id, e.target.checked)} />
                  <span className={milestone.done ? 'done' : ''}>{milestone.text}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
      {detail.recentSessions.length > 0 && (
        <div>
          <h4 className="lbl" style={{ marginBottom: 4 }}>Recent sessions</h4>
          <div className="slog">
            {detail.recentSessions.map((session) => (
              <div key={session.id}>
                <span>{formatDay(session.date)}</span>
                <span className="num">{session.minutes} min</span>
                <span className="muted">{session.note}</span>
                <button className="icon-btn" style={{ width: 28, height: 28 }} aria-label="Delete session" onClick={() => void actions.deleteSession(session.id)}><Icon name="x" /></button>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="btns" style={{ justifyContent: 'space-between', borderTop: '1px solid var(--line)', paddingTop: 14 }}>
        <div className="btns">
          <button className="btn sm ghost" onClick={() => void actions.setArchived(initiative.id, !initiative.archived).then(() => { toast.show(initiative.archived ? 'Restored' : 'Archived'); if (!initiative.archived) modal.close(); })}>
            {initiative.archived ? 'Restore' : 'Archive'}
          </button>
          <button className="btn sm ghost danger" onClick={() => {
            if (!confirmDelete) { setConfirmDelete(true); return; }
            void actions.deleteInitiative(initiative.id).then(() => { modal.close(); toast.show('Deleted'); });
          }}>{confirmDelete ? 'Confirm delete' : 'Delete'}</button>
        </div>
        <button className="btn sm ghost" onClick={() => void addToCalendar()}><Icon name="cal" />Add to calendar</button>
      </div>
    </div>
  );
}
