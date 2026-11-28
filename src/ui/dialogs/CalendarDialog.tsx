'use client';
import { activeInitiatives } from '@/domain/plannerState';
import { DEFAULT_START_TIME } from '@/domain/calendarBlocks';
import { Icon } from '../components/Icon';
import { CloseButton } from '../components/DialogShell';
import { colorStyle } from '../components/colors';
import { downloadTextFile } from '../download';
import { DAY_NAMES, plural } from '../format';
import { useModal } from '../state/ModalProvider';
import { usePlanner } from '../state/PlannerProvider';
import { useToast } from '../state/ToastProvider';

export function CalendarDialog() {
  const { state, actions } = usePlanner();
  const modal = useModal();
  const toast = useToast();
  const initiatives = activeInitiatives(state);
  const scheduled = initiatives.filter((i) => i.preferredDays.length > 0);

  const download = async () => {
    const file = await actions.exportWeeklyBlocks(null);
    downloadTextFile(file.filename, file.content, file.mimeType);
    toast.show(`Saved ${file.filename}`);
  };

  return (
    <div className="sheet">
      <div className="sh-h"><div><p className="eyebrow">Calendar</p><h2>Put your plan in iCal</h2></div><CloseButton onClick={modal.close} /></div>
      <p className="muted">Each initiative with preferred days becomes a weekly repeating block, with an alert 10 minutes before that shows why you picked it. Your calendar app owns the events after import, so changes here do not update it.</p>
      <div className="list">
        {initiatives.map((i) => (
          <div className="alt" key={i.id} style={colorStyle(i)}>
            <div><b>{i.name}</b>
              <span>{i.preferredDays.length > 0
                ? `${[...i.preferredDays].sort().map((d) => DAY_NAMES[d]).join(', ')} at ${i.preferredTime ?? DEFAULT_START_TIME} · ${i.sessionMinutes} min`
                : 'No preferred days set'}</span></div>
            <button className="btn sm ghost" onClick={() => modal.open({ kind: 'edit', initiativeId: i.id })}>{i.preferredDays.length > 0 ? 'Edit' : 'Set days'}</button>
          </div>
        ))}
      </div>
      <div className="btns">
        <button className="btn primary" disabled={scheduled.length === 0} onClick={() => void download()}>
          <Icon name="cal" />Download {plural(scheduled.length, 'weekly block')}
        </button>
      </div>
      <ol className="steps">
        <li>Download the .ics file.</li>
        <li>Double-click it, or import it from your calendar app.</li>
        <li>Choose which calendar should receive the events.</li>
      </ol>
    </div>
  );
}
