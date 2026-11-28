'use client';
import { DialogShell } from '../components/DialogShell';
import { useModal, type ModalState } from '../state/ModalProvider';
import { BackupDialog } from './BackupDialog';
import { CalendarDialog } from './CalendarDialog';
import { FocusDialog } from './FocusDialog';
import { InitiativeDetailDialog } from './InitiativeDetailDialog';
import { InitiativeEditorDialog } from './InitiativeEditorDialog';
import { LogDialog } from './LogDialog';
import { RecommendDialog } from './RecommendDialog';

function contentFor(modal: ModalState) {
  switch (modal.kind) {
    case 'recommend': return <RecommendDialog />;
    case 'detail': return <InitiativeDetailDialog initiativeId={modal.initiativeId} />;
    case 'edit': return <InitiativeEditorDialog initiativeId={modal.initiativeId} />;
    case 'log': return <LogDialog initiativeId={modal.initiativeId} minutes={modal.minutes} title={modal.title} />;
    case 'focus': return <FocusDialog />;
    case 'calendar': return <CalendarDialog />;
    case 'backup': return <BackupDialog />;
  }
}

const keyOf = (modal: ModalState): string => `${modal.kind}:${'initiativeId' in modal ? modal.initiativeId ?? 'new' : ''}`;

/** Renders whichever dialog is open. Keyed so each dialog starts with fresh form state. */
export function DialogHost() {
  const { modal, close } = useModal();
  if (!modal) return null;
  return <DialogShell key={keyOf(modal)} label="Dialog" onClose={close}>{contentFor(modal)}</DialogShell>;
}
