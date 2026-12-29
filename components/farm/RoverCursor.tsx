'use client';

import { useEffect, useRef, useState } from 'react';
import { SITE } from '@/lib/site';

/**
 * The pointer drives a small rover. By default only over field content
 * (`data-rover`), because a farm machine has no business on a desk plant.
 * Change SITE.roverCursor to 'all' or 'off' in lib/site.ts.
 */
export default function RoverCursor() {
  // the picture is fetched the first time the pointer reaches a field, never on a phone
  const [live, setLive] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const rover = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLElement>(null);
  const trail = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (SITE.roverCursor === 'off' || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const html = document.documentElement;
    const el = root.current!;
    const c = trail.current!;
    const ctx = c.getContext('2d')!;
    const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || html.hasAttribute('data-still');
    let on = false, raf = 0, mx = 0, my = 0, x = 0, y = 0, a = 0, odo = 0, printed = 0;
    let prints: { x: number; y: number; a: number; life: number }[] = [];

    const size = () => {
      const d = Math.min(devicePixelRatio, 2);
      c.width = innerWidth * d;
      c.height = innerHeight * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    const place = (t: Element | null) => {
      const zone = SITE.roverCursor === 'all' ? t : t?.closest('[data-rover]');
      // fields keep the text cursor, and the turntable shows the hand that turns it
      const field = t?.closest('input, textarea, select, iframe, [data-grab]');
      const next = !!zone && !field && !t?.closest('dialog');
      if (next !== on) {
        on = next;
        html.toggleAttribute('data-driving', on);
        if (on) {
          setLive(true);
          x = mx;
          y = my;
          size();
          kick();
        }
      }
      el.dataset.link = t?.closest('a, button, label, summary') ? '1' : '0';
    };
    const loop = () => {
      raf = 0;
      const still = calm();
      const k = still ? 1 : 0.18;
      const vx = (mx - x) * k;
      const vy = (my - y) * k;
      x += vx;
      y += vy;
      const v = Math.min(Math.hypot(vx, vy), 40);
      if (v > 0.6) {
        const d = Math.atan2(vy, vx) - a;
        a += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, 0.08 + v * 0.02);
      }
      odo += v;
      if (rover.current) rover.current.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${a}rad)`;
      if (dot.current) dot.current.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      if (on && !still && v > 0.8 && odo - printed > 5 && prints.length < 160) {
        printed = odo;
        const fx = Math.cos(a);
        const fy = Math.sin(a);
        for (const s of [-1, 1]) prints.push({ x: x - fx * 16 - fy * 11 * s, y: y - fy * 16 + fx * 11 * s, a, life: 1 });
      }
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      prints = prints.filter((p) => (p.life -= 0.014) > 0);
      for (const p of prints) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.fillStyle = `rgba(214,204,178,${(p.life * 0.34).toFixed(3)})`;
        ctx.fillRect(-1, -3.5, 2, 7);
        ctx.restore();
      }
      if (on ? v > 0.05 || prints.length : prints.length) kick();
    };
    const kick = () => (raf ||= requestAnimationFrame(loop));
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX;
      my = e.clientY;
      place(e.target as Element);
      if (on) kick();
    };
    const scroll = () => on && (place(document.elementFromPoint(mx, my)), kick());
    const leave = () => {
      on = false;
      html.removeAttribute('data-driving');
    };
    addEventListener('pointermove', move, { passive: true });
    addEventListener('scroll', scroll, { passive: true });
    addEventListener('resize', size);
    document.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(raf);
      leave();
      removeEventListener('pointermove', move);
      removeEventListener('scroll', scroll);
      removeEventListener('resize', size);
      document.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <div ref={root} className="rv" aria-hidden="true">
      <canvas ref={trail} />
      <div ref={rover} className="rv-body">
        <svg className="rv-beam" viewBox="0 0 60 60" width="60" height="60">
          <defs>
            <linearGradient id="rv-beam">
              <stop offset="0" stopColor="#f6f0c4" stopOpacity="0.62" />
              <stop offset="1" stopColor="#f6f0c4" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M0 22L56 6V54L0 38Z" fill="url(#rv-beam)" />
        </svg>
        {live && <img src={`${SITE.media}/machine/top.webp`} width={76} height={76} alt="" draggable={false} />}
      </div>
      <i ref={dot} className="rv-dot" />
    </div>
  );
}
