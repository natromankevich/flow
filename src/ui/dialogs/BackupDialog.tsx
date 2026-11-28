'use client';
import { useState, type ChangeEvent } from 'react';
import { CloseButton } from '../components/DialogShell';
import { downloadTextFile } from '../download';
import { useModal } from '../state/ModalProvider';
import { usePlanner } from '../state/PlannerProvider';
import { useToast } from '../state/ToastProvider';

export function BackupDialog() {
  const { sync, actions, today } = usePlanner();
  const modal = useModal();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);

  const exportJson = async () => {
    downloadTextFile(`throughline-backup-${today}.json`, await actions.exportBackup(), 'application/json');
    toast.show('Backup saved');
  };
  const importJson = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      await actions.importBackup(await file.text());
      modal.close();
      toast.show('Backup restored');
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'That file could not be read.');
    }
  };

  return (
    <div className="sheet">
      <div className="sh-h"><div><p className="eyebrow">Your data</p><h2>Backup and restore</h2></div><CloseButton onClick={modal.close} /></div>
      <p className="muted">Everything lives in this browser only. {sync.label}. A backup file lets you move to another device or recover after clearing site data.</p>
      <div className="btns"><button className="btn primary" onClick={() => void exportJson()}>Download backup</button></div>
      <div className="field">
        <label htmlFor="b-file">Restore from a backup file</label>
        <input id="b-file" className="file-input" type="file" accept="application/json,.json" onChange={(e) => void importJson(e)} />
        <p className="help">Restoring replaces what is stored here.</p>
        {error && <p className="note" role="alert">{error}</p>}
      </div>
    </div>
  );
}
