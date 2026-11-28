'use client';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type ModalState =
  | { kind: 'recommend' }
  | { kind: 'detail'; initiativeId: string }
  | { kind: 'edit'; initiativeId: string | null }
  | { kind: 'log'; initiativeId: string; minutes?: number; title?: string }
  | { kind: 'focus' }
  | { kind: 'calendar' }
  | { kind: 'backup' };

interface ModalApi { modal: ModalState | null; open(modal: ModalState): void; close(): void }
const ModalContext = createContext<ModalApi>({ modal: null, open: () => undefined, close: () => undefined });

export function ModalProvider({ children }: { children: ReactNode }) {
  const [modal, setModal] = useState<ModalState | null>(null);
  const close = useCallback(() => setModal(null), []);
  const api = useMemo(() => ({ modal, open: setModal, close }), [modal, close]);
  return <ModalContext.Provider value={api}>{children}</ModalContext.Provider>;
}

export const useModal = (): ModalApi => useContext(ModalContext);
