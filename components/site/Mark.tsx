/** The mark: a vessel, the opening in its rim, and a water level that follows the page. */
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
