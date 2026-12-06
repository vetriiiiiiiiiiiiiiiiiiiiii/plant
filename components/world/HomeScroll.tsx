'use client';

import { useEffect } from 'react';
import { world } from '@/lib/store';

/**
 * Maps scroll position to a continuous chapter value for the 3D world:
 * each [data-chapter] section contributes an anchor at its top edge, and the
 * chapter is interpolated between anchors. Also drives the manifesto's
 * word-by-word illumination. No React state; one rAF loop.
 */
export default function HomeScroll() {
  useEffect(() => {
    let anchors: { y: number; c: number }[] = [];
    let words: HTMLElement[] = [];
    let manifesto: HTMLElement | null = null;
    const measure = () => {
      anchors = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter]'))
        .map((el) => ({ y: el.getBoundingClientRect().top + window.scrollY, c: parseFloat(el.dataset.chapter || '0') }))
        .sort((a, b) => a.y - b.y);
      manifesto = document.querySelector<HTMLElement>('.manifesto-text');
      words = manifesto ? Array.from(manifesto.querySelectorAll<HTMLElement>('.w')) : [];
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    document.fonts?.ready.then(measure);

    let raf = 0;
    let lit = -1;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const y = window.scrollY;
      let c = anchors[0]?.c ?? 0;
      for (let i = 0; i < anchors.length - 1; i++) {
        const a = anchors[i], b = anchors[i + 1];
        if (y >= a.y && y < b.y) {
          c = a.c + ((y - a.y) / Math.max(1, b.y - a.y)) * (b.c - a.c);
          break;
        }
        if (y >= b.y) c = b.c;
      }
      world.chapter = c;
      if (manifesto && words.length) {
        const r = manifesto.getBoundingClientRect();
        const p = (innerHeight * 0.78 - r.top) / (r.height + innerHeight * 0.25);
        const n = world.reduced ? words.length : Math.floor(Math.min(1, Math.max(0, p)) * (words.length + 1));
        if (n !== lit) {
          lit = n;
          words.forEach((w, i) => w.classList.toggle('lit', i < n));
        }
      }
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);
  return null;
}
