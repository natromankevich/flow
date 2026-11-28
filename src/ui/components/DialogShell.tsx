'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

/** A native modal <dialog>: focus trapping, Esc to close and a backdrop come from the browser. */
export function DialogShell({ children, onClose, label }: { children: ReactNode; onClose: () => void; label: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog ref={ref} aria-label={label} onClose={onClose} onClick={(event) => { if (event.target === ref.current) onClose(); }}>
      {children}
    </dialog>
  );
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return <button type="button" className="icon-btn" onClick={onClick} aria-label="Close"><Icon name="x" /></button>;
}
