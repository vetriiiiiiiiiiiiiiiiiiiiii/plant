'use client';

import { useEffect } from 'react';
import { setReview, useReview, type ReviewState } from '@/lib/review';

const TOOLS: [keyof ReviewState, string][] = [
  ['grid', 'Grid'],
  ['grey', 'Greyscale'],
  ['thumb', 'Thumbnail'],
  ['still', 'Motion off'],
  ['prices', 'Sample prices'],
];

/** Design review bar. English only on purpose: it is a tool for the team, never shown to visitors. */
export default function Review() {
  const r = useReview();
  useEffect(() => {
    const h = document.documentElement;
    h.toggleAttribute('data-grey', r.on && r.grey);
    h.toggleAttribute('data-thumb', r.on && r.thumb);
    const was = h.hasAttribute('data-still');
    h.toggleAttribute('data-still', r.on && r.still);
    if (r.on && r.still !== was) {
      h.dataset.motion = r.still ? 'lite' : 'full';
      dispatchEvent(new Event('mt:motion'));
    }
  }, [r]);
  if (!r.on) return null;
  return (
    <>
      {r.grid && (
        <div className="rev-grid wrap" aria-hidden="true">
          <div className="grid">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
        </div>
      )}
      <aside className="rev" lang="en" dir="ltr">
        <b>Review</b>
        {TOOLS.map(([k, t]) => (
          <button key={k} type="button" aria-pressed={!!r[k]} onClick={() => setReview({ [k]: !r[k] })}>{t}</button>
        ))}
        <button type="button" onClick={() => setReview({ on: false, grid: false, grey: false, thumb: false, still: false, prices: false })}>Close</button>
      </aside>
    </>
  );
}
