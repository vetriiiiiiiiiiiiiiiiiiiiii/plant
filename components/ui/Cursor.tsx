'use client';

import { useEffect, useRef } from 'react';
import { world } from '@/lib/store';
import { tick } from '@/lib/sound';

type Labels = { explore: string; play: string; drag: string; view: string };
type State = 'default' | 'link' | 'label' | 'explore' | 'play' | 'drag' | 'text' | 'hidden';

/**
 * One fixed layer, two elements and a small trail canvas — all updated in a
 * single rAF loop by writing transforms directly (no React state).
 */
export default function Cursor({ labels }: { labels: Labels }) {
  const root = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const trail = useRef<HTMLCanvasElement>(null);
  const rover = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!fine.matches) return;
    const html = document.documentElement;
    html.classList.add('has-cursor');
    const el = root.current!;
    el.classList.remove('is-off');

    let mx = -100, my = -100, rx = -100, ry = -100, vx = 0, vy = 0;
    let visible = false;
    let state: State = 'default';
    let magnet: HTMLElement | null = null;
    let raf = 0;
    const ctx = trail.current!.getContext('2d')!;
    // Track marks: pairs of tread prints left behind the rover, fading out
    const prints: { x: number; y: number; a: number; life: number }[] = [];
    let trailOn = false;
    let heading = 0;
    let odo = 0;
    let lastPrint = 0;
    const treads = rover.current ? Array.from(rover.current.querySelectorAll<SVGLineElement>('.tread')) : [];

    const resize = () => {
      const c = trail.current!;
      const dpr = Math.min(window.devicePixelRatio, 2);
      c.width = innerWidth * dpr;
      c.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const setState = (s: State, label = '') => {
      if (s === state && text.current!.textContent === label) return;
      state = s;
      el.dataset.state = s;
      text.current!.textContent = label;
    };

    const resolve = (target: Element | null) => {
      const t = target as HTMLElement | null;
      const c = t?.closest<HTMLElement>('[data-cursor], a, button, input, textarea, select, [role="button"], label');
      trailOn = !!t?.closest('[data-trail]');
      const m = t?.closest<HTMLElement>('[data-magnetic]') ?? null;
      if (m !== magnet) {
        if (magnet) {
          magnet.style.transition = 'transform .7s cubic-bezier(.22,1,.36,1)';
          magnet.style.transform = '';
        }
        magnet = m;
        if (magnet) magnet.style.transition = 'transform .25s cubic-bezier(.22,1,.36,1)';
        if (m) tick('hover');
      }
      if (!c) return setState('default');
      const kind = c.dataset.cursor;
      if (kind) {
        const lbl = c.dataset.cursorLabel ?? (labels as Record<string, string>)[kind] ?? '';
        return setState(kind as State, lbl);
      }
      if (c.matches('input:not([type=radio]):not([type=checkbox]), textarea, select')) return setState('hidden');
      setState('link');
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX;
      my = e.clientY;
      if (!visible) {
        visible = true;
        rx = mx;
        ry = my;
        el.style.opacity = '1';
      }
      resolve(e.target as Element);
    };
    const onDown = () => (el.dataset.pressed = 'true');
    const onUp = () => (el.dataset.pressed = 'false');
    const onLeave = () => {
      visible = false;
      el.style.opacity = '0';
    };
    const onScroll = () => {
      const t = document.elementFromPoint(mx, my);
      if (t) resolve(t);
    };

    const loop = () => {
      if (!dot.current || !ring.current) return;
      raf = requestAnimationFrame(loop);
      const k = world.reduced ? 1 : 0.18;
      let tx = mx, ty = my;
      if (magnet) {
        const r = magnet.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const dx = mx - cx, dy = my - cy;
        magnet.style.transform = `translate3d(${(dx * 0.28).toFixed(2)}px, ${(dy * 0.35).toFixed(2)}px, 0)`;
        tx = cx + dx * 0.55;
        ty = cy + dy * 0.55;
      }
      const nx = rx + (tx - rx) * k;
      const ny = ry + (ty - ry) * k;
      vx = nx - rx;
      vy = ny - ry;
      rx = nx;
      ry = ny;
      const speed = Math.min(Math.hypot(vx, vy), 40);
      if (speed > 0.6) {
        const target = Math.atan2(vy, vx);
        let da = target - heading;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        heading += da * Math.min(1, 0.08 + speed * 0.02);
      }
      odo += speed;
      dot.current.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      if (rover.current) {
        const bob = speed > 1 && !world.reduced ? Math.sin(odo * 0.5) * 0.4 : 0;
        rover.current.style.transform = `translate3d(${rx}px, ${ry + bob}px, 0) rotate(${heading}rad)`;
        for (const t of treads) t.style.strokeDashoffset = String(-odo * 0.35);
      }

      // Tread prints behind the rover
      const fwdX = Math.cos(heading), fwdY = Math.sin(heading);
      if (!world.reduced && speed > 0.8 && odo - lastPrint > 5 && prints.length < 160 && (trailOn || state === 'default' || state === 'link')) {
        lastPrint = odo;
        for (const side of [-1, 1]) {
          prints.push({ x: rx - fwdX * 13 - fwdY * 8.5 * side, y: ry - fwdY * 13 + fwdX * 8.5 * side, a: heading, life: 1 });
        }
      }
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (let i = prints.length - 1; i >= 0; i--) {
        const g = prints[i];
        g.life -= 0.014;
        if (g.life <= 0) {
          prints.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.rotate(g.a);
        ctx.fillStyle = `rgba(230,204,144,${(g.life * 0.32).toFixed(3)})`;
        ctx.fillRect(-1, -3, 2, 6);
        ctx.restore();
      }
    };
    raf = requestAnimationFrame(loop);

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', resize);
    document.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      html.classList.remove('has-cursor');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resize);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, [labels]);

  return (
    <>
      <canvas ref={trail} className="cursor-trail" aria-hidden="true" />
      <div ref={root} className="cursor is-off" data-state="default" aria-hidden="true" style={{ opacity: 0 }}>
        <div ref={ring} className="cursor-ring">
          <span className="ring-shape" />
          <svg className="ring-ticks" viewBox="0 0 100 100" fill="none" stroke="var(--gold-hi)" strokeWidth="1.2">
            <path d="M50 0v8M50 92v8M0 50h8M92 50h8" />
          </svg>
          <span ref={text} className="ring-label" />
        </div>
        <div ref={rover} className="cursor-rover">
          <svg viewBox="-24 -17 48 34" width="58" height="41">
            <g className="rv-beam">
              <path d="M14 -7L40 -15V15L14 7Z" fill="url(#rvBeam)" />
            </g>
            <defs>
              <linearGradient id="rvBeam" x1="14" x2="40" y1="0" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#f6e6b4" stopOpacity="0.55" />
                <stop offset="1" stopColor="#f6e6b4" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* boom at the rear */}
            <rect x="-22" y="-15" width="3" height="30" rx="1.2" fill="#8d8880" />
            <path d="M-19 -9H-15M-19 9H-15" stroke="#d9b53a" strokeWidth="1.4" />
            {/* tracks */}
            {[-11.5, 11.5].map((y) => (
              <g key={y}>
                <rect x="-17" y={y - 4} width="34" height="8" rx="4" fill="#191816" />
                <line className="tread" x1="-15" x2="15" y1={y} y2={y} stroke="#4a4640" strokeWidth="6" strokeDasharray="1.6 2.4" />
              </g>
            ))}
            {/* hull */}
            <rect x="-13" y="-8" width="25" height="16" rx="2.5" fill="#b42a1f" />
            <path d="M12 -7.5L17 -4.5V4.5L12 7.5Z" fill="#1d1c1a" />
            <rect x="-10" y="-6" width="13" height="12" rx="1" fill="none" stroke="#ddd6c8" strokeWidth="0.9" />
            <rect x="4" y="-3.2" width="5.5" height="6.4" rx="1" fill="#efeae0" />
            <circle cx="8.6" cy="-1.6" r="0.9" fill="#1d1c1a" />
            <circle cx="8.6" cy="1.6" r="0.9" fill="#1d1c1a" />
            <circle cx="-6" cy="0" r="2.2" fill="#efeae0" />
            <circle cx="16.4" cy="-3.4" r="0.8" fill="#ffe9b0" />
            <circle cx="16.4" cy="3.4" r="0.8" fill="#ffe9b0" />
          </svg>
        </div>
        <div ref={dot} className="cursor-dot" />
      </div>
    </>
  );
}
