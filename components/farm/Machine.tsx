'use client';

import { useEffect, useRef, useState } from 'react';
import type { Dictionary } from '@/dictionaries';
import { slowLine } from '@/lib/line';
import { SITE } from '@/lib/site';

/** Same order as the tool names in the dictionaries. */
const TOOLS = ['bare', 'boom', 'blade', 'rotor'] as const;
const N = 40;
/** Where the rear tool faces the reader. */
const REAR = 17;
const url = (tool: number, i: number) => `${SITE.media}/machine/${TOOLS[tool]}/${String(i).padStart(2, '0')}.webp`;
const wrap = (i: number) => ((i % N) + N) % N;

type Control = { turn: (by: number) => void; tool: (i: number) => void };

/**
 * Studio pictures of the tracked platform, turned by dragging. Coarse steps load
 * first, so it answers at once and gets smoother. It never moves by itself.
 */
export default function Machine({ d, render }: { d: Dictionary['farms']; render: string }) {
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const control = useRef<Control | null>(null);
  const [tool, setTool] = useState(1);

  useEffect(() => {
    const el = box.current!;
    const c = view.current!;
    const ctx = c.getContext('2d')!;
    const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-still');
    const sets: (HTMLImageElement | null)[][] = [];
    let which = 1, pos = 0, to = 0, speed = 0, held = false, last = 0, raf = 0, drawn = '';

    const load = (k: number) => {
      if (sets[k]) return;
      const set = (sets[k] = Array<HTMLImageElement | null>(N).fill(null));
      const order: number[] = [];
      for (const step of slowLine() ? [8, 4] : [8, 4, 2, 1]) for (let i = 0; i < N; i += step) if (!order.includes(i)) order.push(i);
      for (const i of order) {
        const im = new Image();
        im.decoding = 'async';
        im.onload = () => {
          set[i] = im;
          if (k === which) draw();
        };
        im.src = url(k, i);
      }
    };
    const draw = () => {
      const set = sets[which];
      if (!set) return;
      const want = wrap(Math.round(pos));
      for (let s = 0; s <= N / 2; s++)
        for (const i of [wrap(want + s), wrap(want - s)])
          if (set[i]) {
            const id = `${which}/${i}`;
            if (id !== drawn) {
              ctx.drawImage(set[i]!, 0, 0, c.width, c.height);
              drawn = id;
              el.dataset.frame = id;
            }
            return;
          }
    };
    const step = () => {
      raf = 0;
      if (!held && !calm()) {
        to += speed;
        speed *= 0.93;
      } else speed = held ? speed : 0;
      const k = calm() || held ? 1 : 0.16;
      pos += (to - pos) * k;
      if (Math.abs(to - pos) < 0.02 && Math.abs(speed) < 0.02) pos = to;
      draw();
      if (pos !== to || Math.abs(speed) >= 0.02) kick();
    };
    const kick = () => (raf ||= requestAnimationFrame(step));

    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      load(which);
      io.disconnect();
    }, { rootMargin: '600px' });
    io.observe(el);

    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button) return;
      held = true;
      last = e.clientX;
      speed = 0;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      const by = ((e.clientX - last) / el.clientWidth) * N * 0.75;
      last = e.clientX;
      to += by;
      speed = by * 0.5;
      kick();
    };
    const up = () => {
      held = false;
      kick();
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    control.current = {
      turn: (by) => {
        speed = 0;
        to = Math.round(to) + by;
        kick();
      },
      tool: (i) => {
        which = i;
        speed = 0;
        load(i);
        // come round the short way until the tool faces the reader
        const target = i ? REAR : 0;
        const delta = wrap(target - Math.round(pos));
        to = Math.round(pos) + (delta > N / 2 ? delta - N : delta);
        draw();
        kick();
      },
    };
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      control.current = null;
    };
  }, []);

  return (
    <div className="mach">
      <div ref={box} className="mach-view" data-grab role="img" aria-label={`${d.machineTitle}: ${d.tools[tool]}. ${render}`}>
        <img src={url(1, 0)} width={1200} height={760} alt="" loading="lazy" decoding="async" draggable={false} />
        <canvas ref={view} width={1200} height={760} aria-hidden="true" />
      </div>
      <div className="mach-bar">
        <div className="seg" role="group" aria-label={d.toolLabel}>
          {d.tools.map((t, i) => (
            <button
              key={t}
              type="button"
              aria-pressed={tool === i}
              onClick={() => {
                setTool(i);
                control.current?.tool(i);
              }}
            >
              {t}
            </button>
          ))}
        </div>
        {/* arrows point where they turn the machine, in every reading direction */}
        <div className="mach-turn" dir="ltr">
          <button type="button" aria-label={d.turnLeft} onClick={() => control.current?.turn(-5)}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <button type="button" aria-label={d.turnRight} onClick={() => control.current?.turn(5)}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      </div>
      <p className="note-r">{render}</p>
    </div>
  );
}
