import { colorStyle } from './colors';
import { type Initiative } from '@/domain/initiative';

/** The user's own reason for an initiative, shown wherever they might be tempted to drop it. */
export function WhyQuote({ initiative, label = 'You picked this because' }: { initiative: Initiative; label?: string }) {
  return (
    <blockquote className="why" style={colorStyle(initiative)}>
      <small>{label}</small>
      {initiative.purpose || <span className="muted">No reason saved yet. Add one so reminders can carry it.</span>}
    </blockquote>
  );
}
