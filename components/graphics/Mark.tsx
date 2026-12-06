/**
 * Project MT mark: a diamond frame (the field plot / 8-fold geometry),
 * a dune horizon, and a sprout whose leaves and stem form an "M" over a "T".
 */
export function Mark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <path d="M32 2 L62 32 L32 62 L2 32 Z" style={{ ['--len' as string]: 170 }} />
      <path d="M11 41 C21 34.5 43 34.5 53 41" style={{ ['--len' as string]: 50 }} />
      <path d="M32 46 V17" style={{ ['--len' as string]: 30 }} />
      <path d="M32 30 C26 28.5 21.5 24 20.5 17.5" style={{ ['--len' as string]: 20 }} />
      <path d="M32 30 C38 28.5 42.5 24 43.5 17.5" style={{ ['--len' as string]: 20 }} />
      <path d="M27 17 H37" style={{ ['--len' as string]: 12 }} />
    </svg>
  );
}

export function Arrow({ className = 'arrow' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} aria-hidden="true">
      <path d="M2 8h12M9 3l5 5-5 5" />
    </svg>
  );
}

/** Large outlined wordmark used in the footer. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 190" className={className} aria-hidden="true">
      <text x="0" y="160" fill="none" stroke="currentColor" strokeWidth="1" fontFamily="var(--font-kufam), sans-serif" fontSize="200" letterSpacing="6" textLength="1200" lengthAdjust="spacingAndGlyphs">
        PROJECT MT
      </text>
    </svg>
  );
}
