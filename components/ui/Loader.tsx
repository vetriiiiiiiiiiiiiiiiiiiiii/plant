'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { world } from '@/lib/store';
import { Mark } from '../graphics/Mark';

/**
 * First-visit identity sequence. Progress is real: fonts, document load and —
 * where the page has a WebGL scene — the first rendered frame.
 */
export default function Loader({ label }: { label: string }) {
  const root = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    if (html.classList.contains('no-loader')) {
      world.ready = true;
      setDone(true);
      return;
    }
    const el = root.current!;
    const getLenis = () => (window as unknown as { __lenis?: { stop(): void; start(): void } }).__lenis;
    const wantsScene = !!document.querySelector('[data-scene]');
    const tasks = { fonts: false, load: false, scene: !wantsScene };
    const target = () => (Number(tasks.fonts) + Number(tasks.load) + Number(tasks.scene)) / 3;
    document.fonts?.ready.then(() => (tasks.fonts = true));
    if (document.readyState === 'complete') tasks.load = true;
    else window.addEventListener('load', () => (tasks.load = true), { once: true });
    const onScene = () => (tasks.scene = true);
    window.addEventListener('mt:scene-ready', onScene);
    window.addEventListener('mt:scene-fallback', onScene);
    const giveUp = setTimeout(() => Object.keys(tasks).forEach((k) => ((tasks as Record<string, boolean>)[k] = true)), 7000);

    // stroke-draw the mark
    const paths = el.querySelectorAll<SVGPathElement>('.loader-mark path');
    paths.forEach((p) => {
      const len = p.getTotalLength();
      p.style.strokeDasharray = `${len}`;
      p.style.strokeDashoffset = `${len}`;
    });
    gsap.to(paths, { strokeDashoffset: 0, duration: 1.6, ease: 'power3.inOut', stagger: 0.12 });

    const shown = { v: 0 };
    let raf = 0;
    let finished = false;
    const started = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const minT = Math.min(1, (performance.now() - started) / 1600);
      const goal = Math.min(target(), minT);
      shown.v += (goal - shown.v) * 0.08;
      if (goal >= 1 && shown.v > 0.995) shown.v = 1;
      if (count.current) count.current.textContent = String(Math.round(shown.v * 100)).padStart(3, '0');
      if (bar.current) bar.current.style.transform = `scaleX(${shown.v})`;
      if (shown.v === 1 && !finished) {
        finished = true;
        cancelAnimationFrame(raf);
        exit();
      }
    };
    raf = requestAnimationFrame(loop);

    const exit = () => {
      try {
        sessionStorage.setItem('mt-intro', '1');
      } catch {}
      const tl = gsap.timeline({
        onComplete: () => {
          html.classList.add('no-loader');
          setDone(true);
        },
      });
      tl.to(el.querySelector('.loader-mark'), { scale: 0.8, opacity: 0, duration: 0.6, ease: 'expo.in' })
        .to(el.querySelectorAll('.loader-meta > *'), { y: 20, opacity: 0, duration: 0.4, stagger: 0.05, ease: 'expo.in' }, '<')
        .add(() => {
          world.ready = true;
          getLenis()?.start();
          window.dispatchEvent(new Event('mt:intro'));
        })
        .to(el, { clipPath: 'polygon(0% 0%, 100% 0%, 100% 0%, 50% 0%, 0% 0%)', duration: 1.2, ease: 'expo.inOut' });
    };

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(giveUp);
      window.removeEventListener('mt:scene-ready', onScene);
      window.removeEventListener('mt:scene-fallback', onScene);
    };
  }, []);

  if (done) return null;
  return (
    <div ref={root} className="loader" role="status" aria-live="polite" style={{ clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 50% 92%, 0% 100%)' }}>
      <Mark className="loader-mark" />
      <div className="loader-meta">
        <div>
          <div className="eyebrow">{label}</div>
          <div className="mono" style={{ color: 'var(--fg-faint)', marginTop: 8 }}>Project MT / UAE</div>
        </div>
        <span className="loader-count" ref={count} aria-hidden="true">000</span>
      </div>
      <div className="loader-bar" ref={bar} />
    </div>
  );
}
