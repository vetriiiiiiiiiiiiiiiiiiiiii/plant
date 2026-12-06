'use client';

import { tick } from '@/lib/sound';

export type Still = { src: string; t: number; k: string; v: string; w?: number; h?: number };

const tc = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * Frames from the field footage. Selecting one cues the film on this page to that moment.
 */
export default function Stills({ items, playLabel }: { items: Still[]; playLabel: string }) {
  const cue = (t: number) => {
    const film = document.querySelector('.film');
    if (!film) return;
    film.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.dispatchEvent(new CustomEvent('mt:film-seek', { detail: t }));
    tick('click');
  };
  return (
    <div className="stills">
      {items.map((s, i) => (
        <figure className="still" key={s.src} data-reveal style={{ ['--d' as string]: `${(i % 3) * 0.08}s` }}>
          <button type="button" className="frame" onClick={() => cue(s.t)} aria-label={`${playLabel}: ${s.k} (${tc(s.t)})`} data-cursor="play" data-cursor-label={tc(s.t)}>
            <img src={s.src} alt="" width={s.w ?? 1024} height={s.h ?? 492} loading="lazy" decoding="async" />
            <span className="tc">{tc(s.t)}</span>
          </button>
          <figcaption>
            <strong>{s.k}</strong>
            <span>{s.v}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
