/** The mark: a rim, the notch where the cartridge sits, and a water level that follows the page. */
const BODY = 'M3 5h7.4v4.2h7.2V5H25v14.6a4.4 4.4 0 0 1-4.4 4.4H7.4A4.4 4.4 0 0 1 3 19.6z';

export default function Mark({ id, className = 'mark' }: { id: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
      <clipPath id={id}>
        <path d={BODY} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect className="mark-water" x="0" y="0" width="28" height="28" />
      </g>
      <path d={BODY} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}

/** Two casings seen from above. */
export function CasingIcon({ kind }: { kind: 'round' | 'square' }) {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      {kind === 'round' ? <circle cx="20" cy="20" r="14" /> : <rect x="6" y="6" width="28" height="28" rx="8" />}
      {kind === 'round' ? <circle cx="20" cy="20" r="11" /> : <rect x="9" y="9" width="22" height="22" rx="5.5" />}
      <path d="M16 31v3.4h8V31" fill="var(--water)" stroke="none" />
    </svg>
  );
}
