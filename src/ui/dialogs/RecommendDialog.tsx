'use client';
import { useState } from 'react';
import { type EnergyLevel } from '@/domain/initiative';
import { recommend } from '@/domain/recommendation/recommend';
import { Icon } from '../components/Icon';
import { KindChip } from '../components/Badges';
import { CloseButton } from '../components/DialogShell';
import { WhyQuote } from '../components/WhyQuote';
import { colorStyle } from '../components/colors';
import { downloadTextFile } from '../download';
import { useModal } from '../state/ModalProvider';
import { usePlanner } from '../state/PlannerProvider';
import { useToast } from '../state/ToastProvider';
import { useStartFocus } from '../state/useStartFocus';

const ENERGY_CHOICES: ReadonlyArray<{ value: EnergyLevel; title: string; hint: string }> = [
  { value: 'low', title: 'Low', hint: 'Tired or scattered' },
  { value: 'medium', title: 'Medium', hint: 'Steady' },
  { value: 'high', title: 'High', hint: 'Sharp, ready for hard things' },
];
const TIME_CHOICES = [15, 30, 45, 60, 90, 120] as const;
const MAX_ALTERNATIVES = 2;
const MINUTE_STEP = 5;

/** Next clock time on a five-minute mark, as "HH:MM". */
function nextFiveMinutes(now: Date): string {
  const rounded = new Date(now);
  rounded.setMinutes(Math.ceil((now.getMinutes() + 1) / MINUTE_STEP) * MINUTE_STEP, 0, 0);
  return `${String(rounded.getHours()).padStart(2, '0')}:${String(rounded.getMinutes()).padStart(2, '0')}`;
}

export function RecommendDialog() {
  const { state, today, actions } = usePlanner();
  const modal = useModal();
  const toast = useToast();
  const startFocus = useStartFocus();
  const [energy, setEnergy] = useState<EnergyLevel>(state.lastCheckIn.energy);
  const [minutes, setMinutes] = useState(state.lastCheckIn.minutes);
  const [skipped, setSkipped] = useState<readonly string[]>([]);

  const choose = (nextEnergy: EnergyLevel, nextMinutes: number) => {
    setEnergy(nextEnergy);
    setMinutes(nextMinutes);
    setSkipped([]);
    void actions.rememberCheckIn({ energy: nextEnergy, minutes: nextMinutes });
  };

  const ranked = recommend(state, { energy, availableMinutes: minutes, today, skippedIds: skipped });
  const [best, ...others] = ranked;

  const start = (initiativeId: string, plannedMinutes: number) => {
    modal.close();
    startFocus(initiativeId, plannedMinutes);
  };
  const addToCalendar = async (initiativeId: string, plannedMinutes: number) => {
    const file = await actions.exportSingleBlock(initiativeId, nextFiveMinutes(new Date()), plannedMinutes);
    downloadTextFile(file.filename, file.content, file.mimeType);
    toast.show(`Saved ${file.filename}`);
  };

  return (
    <div className="sheet">
      <div className="sh-h"><div><p className="eyebrow">Quick check-in</p><h2>What should I do now?</h2></div><CloseButton onClick={modal.close} /></div>
      <div className="field"><span className="lbl" id="e-l">How is your energy?</span>
        <div className="big-segs" role="group" aria-labelledby="e-l">
          {ENERGY_CHOICES.map(({ value, title, hint }) => (
            <button key={value} className="pick" aria-pressed={energy === value} onClick={() => choose(value, minutes)}><span>{title}</span><small>{hint}</small></button>
          ))}
        </div></div>
      <div className="field"><span className="lbl" id="t-l">How much time do you have?</span>
        <div className="time-chips" role="group" aria-labelledby="t-l">
          {TIME_CHOICES.map((m) => (
            <button key={m} className="pick" aria-pressed={minutes === m} onClick={() => choose(energy, m)}>{m < 120 ? `${m} min` : '2 h +'}</button>
          ))}
        </div></div>
      <div aria-live="polite">
        {!best ? <p className="muted">Add an initiative first and I can suggest what to do.</p> : (
          <>
            <article className="rec" style={colorStyle(best.initiative)}>
              <p className="eyebrow">Best next move</p>
              <h3>{best.initiative.name}</h3>
              <div className="btns">
                <KindChip kind={best.initiative.kind} />
                <span className="muted num">{best.suggestedMinutes} min</span>
                {best.initiative.nextAction && <span className="muted">· Next: {best.initiative.nextAction}</span>}
              </div>
              <ul className="why-list">{best.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
              {best.caution && <p className="note">{best.caution}. It is still your most useful option, so consider a short version.</p>}
              <WhyQuote initiative={best.initiative} label="Why you picked it" />
              <div className="btns">
                <button className="btn primary" onClick={() => start(best.initiative.id, best.suggestedMinutes)}><Icon name="play" />Start {best.suggestedMinutes} min</button>
                <button className="btn ghost" onClick={() => setSkipped([...skipped, best.initiative.id])}>Not this one</button>
                <button className="btn ghost" onClick={() => void addToCalendar(best.initiative.id, best.suggestedMinutes)}><Icon name="cal" />Add to calendar</button>
              </div>
            </article>
            {others.length > 0 && (
              <div className="field" style={{ marginTop: 6 }}>
                <span className="lbl">Also good</span>
                {others.slice(0, MAX_ALTERNATIVES).map((alternative) => (
                  <div className="alt" key={alternative.initiative.id} style={colorStyle(alternative.initiative)}>
                    <div><b>{alternative.initiative.name}</b><span>{alternative.suggestedMinutes} min{alternative.reasons[0] ? ` · ${alternative.reasons[0]}` : ''}</span></div>
                    <button className="btn sm" onClick={() => start(alternative.initiative.id, alternative.suggestedMinutes)}>Start</button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
