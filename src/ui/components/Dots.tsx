export function Dots({ done, target }: { done: number; target: number }) {
  const count = Math.max(target, done);
  return (
    <span className="dots num" role="img" aria-label={`${done} of ${target} sessions this week`}>
      {Array.from({ length: count }, (_, k) => (
        <span key={k} className={`dot ${k < done ? 'on' : ''} ${k >= target ? 'extra' : ''}`} />
      ))}
    </span>
  );
}
