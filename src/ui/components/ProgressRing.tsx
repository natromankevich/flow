const RADIUS = 38;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ProgressRing({ ratio }: { ratio: number }) {
  const filled = CIRCUMFERENCE * Math.min(1, Math.max(0, ratio));
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r={RADIUS} fill="none" strokeWidth="10" className="bg" />
      <circle cx="50" cy="50" r={RADIUS} fill="none" strokeWidth="10" strokeLinecap="round" className="fg"
        strokeDasharray={`${filled.toFixed(1)} ${CIRCUMFERENCE.toFixed(1)}`} />
    </svg>
  );
}
