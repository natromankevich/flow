'use client';
import { usePlanner } from '../state/PlannerProvider';
import { useToast } from '../state/ToastProvider';

export function ExamplesBanner() {
  const { state, actions } = usePlanner();
  const toast = useToast();
  if (!state.hasExamples) return null;
  return (
    <div className="banner">
      <span>These are example initiatives so you can see how it works. Edit them or start fresh.</span>
      <button className="btn sm" onClick={() => void actions.clearExamples().then(() => toast.show('Examples cleared'))}>Clear examples</button>
    </div>
  );
}
