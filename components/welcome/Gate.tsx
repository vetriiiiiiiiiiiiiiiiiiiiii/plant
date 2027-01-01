'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import Flight from '../farm/Flight';
import type { MotionWords } from '../world/Pause';

/** Corners of an eight-pointed star, two squares laid over each other, as the carved screen has them. */
const star = (r: number, turn: number, x: number, y: number) => Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8 + turn, d = i % 2 ? r * 0.7654 : r; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; });

/**
 * The way out of the room: a star opens in the evening wall, and behind it lies the field. The field waits under
 * the last stretch of the ride (styles/welcome.css); this only cuts the opening. Without motion it is the next picture.
 */
export default function Gate({ alt, d, children }: { alt: string; d: MotionWords; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null), ring = useRef<SVGPolygonElement>(null);
  useEffect(() => {
    const el = root.current!, page = el.parentElement!, html = document.documentElement;
    // a small device keeps the last picture of the room while the star opens, instead of drawing two worlds
    const small = devicePixelRatio * innerWidth < 900 || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 3;
    let raf = 0, was = -2;
    const draw = () => {
      raf = 0;
      const pin = el.querySelector<HTMLElement>('.w3-pin')!, W = innerWidth, H = innerHeight;
      const on = html.dataset.motion === 'full' && !page.querySelector('.w3[data-plain]');
      el.toggleAttribute('data-gate', on);
      const k = on ? Math.min(1, Math.max(-1, -el.getBoundingClientRect().top / (H * 0.95))) : 1;
      // the words of the evening leave as the star opens, those of the field come once it is wide
      el.toggleAttribute('data-opening', k > 0.06);
      el.toggleAttribute('data-open', k > 0.93);
      // only one of the two worlds works while the other cannot be seen
      el.querySelector('.w3')!.toggleAttribute('data-covered', on && k <= 0);
      page.querySelector('.w3-wel')?.toggleAttribute('data-covered', on && (k >= 1 || (k > 0.03 && small)));
      if (k === was && k === 1) return;
      was = k;
      if (k >= 1) { pin.style.clipPath = ''; ring.current!.setAttribute('points', ''); return; }
      // slow at first, a window on the wall; then it comes towards the reader
      const q = Math.max(0, k), r = (0.02 + 0.30 * Math.min(1, q * 1.7) + 1.5 * q ** 4) * Math.hypot(W, H) * 0.62 * Math.min(1, q * 9);
      const p = star(r, 0.9 * (1 - q) ** 2, W * (W <= H ? 0.5 : html.dir === 'rtl' ? 0.33 : 0.67), H * (W <= H ? 0.68 : 0.52));
      pin.style.clipPath = `polygon(${p.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
      ring.current!.setAttribute('points', r > 1 && k > 0 ? p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ') : '');
    };
    const ask = () => (raf ||= requestAnimationFrame(draw));
    draw();
    const look = new MutationObserver(ask);
    look.observe(page, { attributes: true, subtree: true, attributeFilter: ['data-plain'] });
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    addEventListener('mt:motion', ask);
    return () => { cancelAnimationFrame(raf); look.disconnect(); removeEventListener('scroll', ask); removeEventListener('resize', ask); removeEventListener('mt:motion', ask); };
  }, []);
  return (
    <div ref={root} className="wel-gate">
      <Flight alt={alt} d={d}>{children}</Flight>
      <div className="wel-ring" aria-hidden="true"><svg><polygon ref={ring} /></svg></div>
    </div>
  );
}
