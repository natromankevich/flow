'use client';
import { useCallback, useEffect, useState } from 'react';
import { formatLongDay } from './format';
import { FocusPill } from './components/FocusPill';
import { Icon, type IconName } from './components/Icon';
import { DialogHost } from './dialogs/DialogHost';
import { FocusProvider } from './state/FocusProvider';
import { ModalProvider, useModal } from './state/ModalProvider';
import { PlannerProvider, usePlanner } from './state/PlannerProvider';
import { ToastProvider } from './state/ToastProvider';
import { PlanView } from './views/PlanView';
import { ProgressView } from './views/ProgressView';
import { TodayView } from './views/TodayView';

type ViewId = 'today' | 'plan' | 'progress';
const VIEWS: ReadonlyArray<{ id: ViewId; label: string; icon: IconName }> = [
  { id: 'today', label: 'Today', icon: 'today' },
  { id: 'plan', label: 'Plan', icon: 'plan' },
  { id: 'progress', label: 'Progress', icon: 'progress' },
];
const isViewId = (value: string): value is ViewId => VIEWS.some((v) => v.id === value);

/** Views live in the URL hash, so the static export needs only one page and works under any base path. */
function useHashView(): [ViewId, (view: ViewId) => void] {
  const [view, setView] = useState<ViewId>('today');
  useEffect(() => {
    const read = () => { const hash = window.location.hash.slice(1); if (isViewId(hash)) setView(hash); };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const change = useCallback((next: ViewId) => {
    window.history.replaceState(null, '', `#${next}`);
    setView(next);
    document.getElementById('main')?.scrollTo({ top: 0 });
  }, []);
  return [view, change];
}

function NavButtons({ view, onChange }: { view: ViewId; onChange: (view: ViewId) => void }) {
  return (
    <>
      {VIEWS.map(({ id, label, icon }) => (
        <button key={id} className="navb" aria-current={view === id ? 'page' : 'false'} onClick={() => onChange(id)}><Icon name={icon} />{label}</button>
      ))}
    </>
  );
}

function Shell() {
  const { today, sync } = usePlanner();
  const modal = useModal();
  const [view, setView] = useHashView();
  const title = view === 'today' ? formatLongDay(today) : view === 'plan' ? 'Plan' : 'Progress';
  return (
    <div className="app">
      <aside className="side" aria-label="Main">
        <div className="brand"><i />Throughline</div>
        <NavButtons view={view} onChange={setView} />
        <div className="side-foot">
          <button className="btn ghost sm" style={{ justifyContent: 'flex-start' }} onClick={() => modal.open({ kind: 'calendar' })}><Icon name="cal" />Calendar export</button>
          <button className="btn ghost sm" style={{ justifyContent: 'flex-start' }} onClick={() => modal.open({ kind: 'backup' })}>Backup and restore</button>
          <div className="sync" data-s={sync.status} role="status">{sync.label}</div>
        </div>
      </aside>
      <div className="main" id="main">
        <header className="top">
          <h1>{title}</h1>
          <div className="btns">
            <button className="btn primary" onClick={() => modal.open({ kind: 'recommend' })}><Icon name="bolt" />What now?</button>
          </div>
        </header>
        <main id="view">
          {view === 'today' && <TodayView />}
          {view === 'plan' && <PlanView />}
          {view === 'progress' && <ProgressView />}
        </main>
        <div className="narrow-tools">
          <button className="btn ghost sm" onClick={() => modal.open({ kind: 'calendar' })}><Icon name="cal" />Calendar export</button>
          <button className="btn ghost sm" onClick={() => modal.open({ kind: 'backup' })}>Backup and restore</button>
        </div>
      </div>
      <nav className="tabs" aria-label="Main"><NavButtons view={view} onChange={setView} /></nav>
      <DialogHost />
      <FocusPill />
    </div>
  );
}

export function App() {
  return (
    <ToastProvider>
      <ModalProvider>
        <PlannerProvider>
          <FocusProvider>
            <Shell />
          </FocusProvider>
        </PlannerProvider>
      </ModalProvider>
    </ToastProvider>
  );
}
