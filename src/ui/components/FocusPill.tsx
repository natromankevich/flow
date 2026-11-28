'use client';
import { findInitiative } from '@/domain/plannerState';
import { formatClock } from '../format';
import { Icon } from './Icon';
import { useFocus } from '../state/FocusProvider';
import { useModal } from '../state/ModalProvider';
import { usePlanner } from '../state/PlannerProvider';

/** Floating reminder that a focus session is running while its dialog is hidden. */
export function FocusPill() {
  const { state } = usePlanner();
  const focus = useFocus();
  const { modal, open } = useModal();
  if (!focus.session || modal?.kind === 'focus') return null;
  const initiative = findInitiative(state, focus.session.initiativeId);
  const over = focus.remainingMs < 0;
  return (
    <div id="pill" style={{ display: 'block' }}>
      <button onClick={() => open({ kind: 'focus' })} aria-label="Open focus timer">
        <Icon name="play" /><span>{initiative?.name ?? 'Focus'}</span><b>{over ? '+' : ''}{formatClock(Math.abs(focus.remainingMs))}</b>
      </button>
    </div>
  );
}
