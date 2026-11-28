'use client';
import { useState, type FormEvent } from 'react';
import { isLocalDate, type Weekday } from '@/domain/dates';
import { COLOR_SLOTS, ENERGY_RANK, firstUnusedColor, LIMITS, type ColorSlot, type EnergyLevel, type InitiativeDraft, type Kind } from '@/domain/initiative';
import { findInitiative } from '@/domain/plannerState';
import { CloseButton } from '../components/DialogShell';
import { DAY_NAMES } from '../format';
import { useModal } from '../state/ModalProvider';
import { usePlanner } from '../state/PlannerProvider';
import { useToast } from '../state/ToastProvider';

const SESSION_CHOICES = [10, 15, 20, 30, 45, 60, 90, 120];
const ENERGY_CHOICES: ReadonlyArray<{ value: EnergyLevel; label: string }> = [
  { value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' },
];
const WEEKDAYS: readonly Weekday[] = [0, 1, 2, 3, 4, 5, 6];

const asText = (value: FormDataEntryValue | null): string => String(value ?? '').trim();
const asNumber = (value: FormDataEntryValue | null): number | null => {
  const n = Number(value);
  return value !== null && String(value).trim() !== '' && Number.isFinite(n) ? n : null;
};

function readDraft(form: FormData): InitiativeDraft {
  const deadline = asText(form.get('deadline'));
  const time = asText(form.get('time'));
  return {
    name: asText(form.get('name')),
    kind: form.get('kind') === 'hobby' ? 'hobby' : ('career' as Kind),
    color: (COLOR_SLOTS.find((c) => c === Number(form.get('color'))) ?? 0) as ColorSlot,
    purpose: asText(form.get('purpose')),
    goal: asText(form.get('goal')),
    deadline: isLocalDate(deadline) ? deadline : null,
    sessionsPerWeek: Math.round(asNumber(form.get('sessionsPerWeek')) ?? 1),
    sessionMinutes: asNumber(form.get('sessionMinutes')) ?? 30,
    energyNeeded: (Object.keys(ENERGY_RANK) as EnergyLevel[]).find((e) => e === form.get('energy')) ?? 'medium',
    preferredDays: form.getAll('day').map(Number).filter((d): d is Weekday => WEEKDAYS.includes(d as Weekday)),
    preferredTime: time || null,
    nextAction: asText(form.get('nextAction')),
    milestoneTexts: asText(form.get('milestones')).split('\n').map((line) => line.trim()).filter(Boolean),
    reminderAfterDays: asNumber(form.get('reminderAfterDays')),
  };
}

export function InitiativeEditorDialog({ initiativeId }: { initiativeId: string | null }) {
  const { state, actions } = usePlanner();
  const modal = useModal();
  const toast = useToast();
  const [problems, setProblems] = useState<string[]>([]);
  const existing = initiativeId ? findInitiative(state, initiativeId) : undefined;
  const color = existing?.color ?? firstUnusedColor(state.initiatives);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const draft = readDraft(new FormData(event.currentTarget));
    const found = await actions.saveInitiative(draft, existing?.id ?? null);
    if (found.length > 0) { setProblems(found); return; }
    modal.close();
    toast.show(existing ? 'Saved' : `Added ${draft.name}`);
  };

  return (
    <form className="sheet" autoComplete="off" onSubmit={(e) => void submit(e)}>
      <div className="sh-h"><h2>{existing ? 'Edit initiative' : 'New initiative'}</h2><CloseButton onClick={modal.close} /></div>
      {problems.length > 0 && <ul className="note" role="alert">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
      <div className="field"><label htmlFor="f-name">Name</label>
        <input type="text" id="f-name" name="name" required maxLength={LIMITS.nameLength} defaultValue={existing?.name} placeholder="e.g. Architecture deep-dives" autoFocus={!existing} /></div>
      <div className="two">
        <div className="field"><span className="lbl">Type</span>
          <div className="segs">
            <label><input type="radio" name="kind" value="career" defaultChecked={(existing?.kind ?? 'career') === 'career'} /><span>Career</span></label>
            <label><input type="radio" name="kind" value="hobby" defaultChecked={existing?.kind === 'hobby'} /><span>Hobby</span></label>
          </div></div>
        <div className="field"><span className="lbl">Colour</span>
          <div className="segs sw-segs">
            {COLOR_SLOTS.map((slot) => (
              <label key={slot} style={{ ['--c' as string]: `var(--p${slot})` }}>
                <input type="radio" name="color" value={slot} aria-label={`Colour ${slot + 1}`} defaultChecked={slot === color} /><span />
              </label>
            ))}
          </div></div>
      </div>
      <div className="field"><label htmlFor="f-purpose">Why does this matter to you?</label>
        <textarea id="f-purpose" name="purpose" rows={3} maxLength={LIMITS.textLength} defaultValue={existing?.purpose} placeholder="Your own words. I will show this when you have been putting it off." /></div>
      <div className="two">
        <div className="field"><label htmlFor="f-goal">What does done look like?</label>
          <input type="text" id="f-goal" name="goal" maxLength={120} defaultValue={existing?.goal} placeholder="e.g. Five written case studies" /></div>
        <div className="field"><label htmlFor="f-dl">Deadline <span className="help">(optional)</span></label>
          <input type="date" id="f-dl" name="deadline" defaultValue={existing?.deadline ?? ''} /></div>
      </div>
      <div className="two">
        <div className="field"><label htmlFor="f-pw">Sessions per week</label>
          <input type="number" id="f-pw" name="sessionsPerWeek" min={LIMITS.sessionsPerWeek.min} max={LIMITS.sessionsPerWeek.max} defaultValue={existing?.sessionsPerWeek ?? 3} /></div>
        <div className="field"><label htmlFor="f-sm">Typical session</label>
          <select id="f-sm" name="sessionMinutes" defaultValue={existing?.sessionMinutes ?? 45}>
            {SESSION_CHOICES.map((m) => <option key={m} value={m}>{m} min</option>)}
          </select></div>
      </div>
      <div className="field"><span className="lbl">Energy it takes</span>
        <div className="segs">
          {ENERGY_CHOICES.map(({ value, label }) => (
            <label key={value}><input type="radio" name="energy" value={value} defaultChecked={(existing?.energyNeeded ?? 'medium') === value} /><span>{label}</span></label>
          ))}
        </div>
        <p className="help">Used to match tasks to how you feel. Reading is low, deep design work is high.</p></div>
      <div className="field"><span className="lbl">Preferred slots <span className="help">(optional, for your calendar)</span></span>
        <div className="segs">
          {WEEKDAYS.map((day) => (
            <label key={day}><input type="checkbox" name="day" value={day} defaultChecked={existing?.preferredDays.includes(day)} /><span>{DAY_NAMES[day]}</span></label>
          ))}
        </div>
        <div style={{ maxWidth: 160, marginTop: 6 }}><label className="help" htmlFor="f-time">Start time</label>
          <input type="time" id="f-time" name="time" defaultValue={existing?.preferredTime ?? ''} /></div></div>
      <div className="field"><label htmlFor="f-next">Next action</label>
        <input type="text" id="f-next" name="nextAction" maxLength={120} defaultValue={existing?.nextAction} placeholder="The very next small step" /></div>
      <div className="field"><label htmlFor="f-ms">Milestones <span className="help">(one per line)</span></label>
        <textarea id="f-ms" name="milestones" rows={4} defaultValue={existing?.milestones.map((m) => m.text).join('\n')} placeholder={'Outline\nFirst draft\nReview'} /></div>
      <div className="field" style={{ maxWidth: 260 }}><label htmlFor="f-nd">Remind me after</label>
        <input type="number" id="f-nd" name="reminderAfterDays" min={LIMITS.reminderAfterDays.min} max={LIMITS.reminderAfterDays.max} defaultValue={existing?.reminderAfterDays ?? ''} placeholder="Auto" />
        <p className="help">Days without a session. Leave empty for automatic.</p></div>
      <div className="btns" style={{ justifyContent: 'flex-end' }}>
        <button type="button" className="btn ghost" onClick={modal.close}>Cancel</button>
        <button className="btn primary" type="submit">{existing ? 'Save changes' : 'Add initiative'}</button>
      </div>
    </form>
  );
}
