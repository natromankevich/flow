'use client';
import { useCallback } from 'react';
import { useFocus } from './FocusProvider';
import { useModal } from './ModalProvider';
import { useToast } from './ToastProvider';

/** Starts the focus timer for an initiative and shows it, unless another initiative is already being timed. */
export function useStartFocus(): (initiativeId: string, minutes: number) => void {
  const focus = useFocus();
  const modal = useModal();
  const toast = useToast();
  return useCallback((initiativeId, minutes) => {
    if (!focus.start(initiativeId, minutes)) toast.show('Finish or cancel the current focus session first');
    modal.open({ kind: 'focus' });
  }, [focus, modal, toast]);
}
