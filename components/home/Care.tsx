'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { SITE } from '@/lib/site';
import { whenSizeChanges } from '@/lib/fits';

type D = {
  title: string; body: string; slider: string; play: string; pause: string; refill: string;
  steps: { k: string; v: string }[]; potTitle: string; pot: string[]; youTitle: string; you: string[]; note: string; alt: string; ar?: string; render: string;
};

/** Frame plan, matching studio/section.py: time, cartridge out (low), cartridge in (full). */
const STEPS = 24;
const REFILL = 14;
const END = STEPS - 1;
const src = (i: number) => `${SITE.media}/section/${String(i).padStart(3, '0')}.webp`;

/** Which of the four moments a point in time belongs to. */
function moment(i: number) {
  if (i >= END - 0.2) return 3;
  const f = ((i / END) * 3) % 1;
  return f < 0.5 ? 0 : f < 0.7 ? 1 : 2;
}

/** Where each note points to, in parts of the picture. Two shared heights keep the notes in line. */
const POINT = [
  { x: 0.6, y: 0.785, side: 'right' },
  { x: 0.669, y: 0.6, side: 'right' },
  { x: 0.335, y: 0.785, side: 'left' },
  { x: 0.31, y: 0.6, side: 'left' },
] as const;

export default function Care({ d }: { d: D }) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const t = useRef(0);
  const shown = useRef('');
  const imgs = useRef(new Map<number, ImageBitmap | 'wait'>());
  const run = useRef(0);
  const [at, setAt] = useState(0);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [filling, setFilling] = useState(false);
  const [ready, setReady] = useState(false);

  const draw = useCallback((f: number) => {
    const c = canvas.current;
    const m = imgs.current;
    if (!c) return;
    const near = (i: number) => {
      for (let r = 0; r < STEPS; r++) for (const k of [i - r, i + r]) if (m.get(k) instanceof ImageBitmap && (k < STEPS) === (i < STEPS)) return k;
      return -1;
    };
    const lo = Math.floor(f);
    const exact = m.get(lo) instanceof ImageBitmap && (lo + 1 > END || m.get(lo + 1) instanceof ImageBitmap);
    const i0 = exact ? lo : near(Math.round(f));
    if (i0 < 0) return;
    const i1 = exact && f < END ? Math.min(END, lo + 1) : i0;
    const mix = i1 === i0 ? 0 : f - lo;
    const key = `${i0}-${i1}-${mix.toFixed(3)}`;
    if (key === shown.current) return;
    shown.current = key;
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, c.width, c.height);
    // add the two pictures in proportion, so see-through shadows keep their strength
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 1 - mix;
    g.drawImage(m.get(i0) as ImageBitmap, 0, 0, c.width, c.height);
    if (mix) {
      g.globalAlpha = mix;
      g.drawImage(m.get(i1) as ImageBitmap, 0, 0, c.width, c.height);
    }
    g.globalAlpha = 1;
    setReady(true);
  }, []);

  const load = useCallback(
    async (list: number[]) => {
      const m = imgs.current;
      const q = list.filter((i) => !m.has(i));
      q.forEach((i) => m.set(i, 'wait'));
      const one = async () => {
        for (let i; (i = q.shift()) !== undefined; ) {
          try {
            const r = await fetch(src(i));
            m.set(i, await createImageBitmap(await r.blob()));
            draw(t.current);
          } catch {
            m.delete(i);
          }
        }
      };
      await Promise.all([one(), one(), one(), one()]);
    },
    [draw],
  );

  const go = useCallback(
    (f: number) => {
      t.current = f;
      setAt(f);
      setStep(moment(f));
      draw(f);
      const i = Math.floor(f);
      load([i, Math.min(END, i + 1)]);
    },
    [draw, load],
  );

  // fetch the sequence when the section comes near
  useEffect(() => {
    const el = root.current!;
    const m = imgs.current;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const lite = document.documentElement.dataset.motion !== 'full';
        // the first picture alone, so it does not share a slow line with the other fifty
        load([0]).then(() => {
          if (!lite && root.current) load([8, 16, 23, 4, 12, 20, ...Array(STEPS).keys(), ...Array.from({ length: REFILL * 2 }, (_, k) => STEPS + k)].filter((v, i, a) => a.indexOf(v) === i));
        });
      },
      { rootMargin: '900px 0px' },
    );
    io.observe(el);
    const away = new IntersectionObserver(([e]) => !e.isIntersecting && stop());
    away.observe(el);
    return () => {
      io.disconnect();
      away.disconnect();
      cancelAnimationFrame(run.current);
      m.forEach((b) => b instanceof ImageBitmap && b.close());
      m.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the notes around the drawing need room: with large text they become a list under it
  useEffect(() => {
    const el = root.current!;
    const head = el.querySelector<HTMLElement>('.care-head')!;
    const list = el.querySelector<HTMLElement>('.care-steps')!;
    const notes = Array.from(list.children) as HTMLElement[];
    return whenSizeChanges([head, ...notes], () => {
      delete el.dataset.stack;
      if (getComputedStyle(list).display !== 'block') return;
      const words = document.createRange();
      words.selectNodeContents(head);
      const box = notes.map((n) => n.getBoundingClientRect());
      const end = list.getBoundingClientRect().bottom + 48;
      if (words.getBoundingClientRect().height > head.clientHeight - 48 || box[1].bottom > box[0].top - 4 || box[3].bottom > box[2].top - 4 || box[0].bottom > end || box[2].bottom > end) el.dataset.stack = '';
    });
  }, []);

  const stop = () => {
    cancelAnimationFrame(run.current);
    setPlaying(false);
  };

  const play = () => {
    if (playing) return stop();
    let from = t.current >= END - 0.05 ? 0 : t.current;
    let last = 0;
    setPlaying(true);
    const tick = (now: number) => {
      from = Math.min(END, from + (last ? Math.min(0.05, (now - last) / 1000) : 0) * 2.5);
      last = now;
      go(from);
      if (from >= END) return stop();
      run.current = requestAnimationFrame(tick);
    };
    run.current = requestAnimationFrame(tick);
  };

  /** Lift out, come back full, start over. */
  const refill = async () => {
    stop();
    setFilling(true);
    const out = Array.from({ length: REFILL }, (_, k) => STEPS + k);
    const back = Array.from({ length: REFILL }, (_, k) => STEPS + REFILL * 2 - 1 - k);
    const still = document.documentElement.dataset.motion !== 'full';
    if (!still) await Promise.race([load([...out, ...back]), new Promise((r) => setTimeout(r, 2500))]);
    const all = still ? [] : [...out, -1, ...back];
    const begin = performance.now();
    const beat = 46;
    const tick = (now: number) => {
      // a short hold at the top, while it is filled
      let k = Math.floor((now - begin) / beat);
      if (k >= REFILL) k = Math.max(REFILL, k - 9);
      if (k >= all.length) {
        setFilling(false);
        go(0);
        return;
      }
      const f = all[k];
      if (f > 0 && imgs.current.get(f) instanceof ImageBitmap) {
        shown.current = '';
        const c = canvas.current!;
        const g = c.getContext('2d')!;
        g.globalCompositeOperation = 'copy';
        g.drawImage(imgs.current.get(f) as ImageBitmap, 0, 0, c.width, c.height);
        g.globalCompositeOperation = 'source-over';
        shown.current = `r${f}`;
      }
      run.current = requestAnimationFrame(tick);
    };
    run.current = requestAnimationFrame(tick);
  };

  const low = at >= END - 0.2;
  return (
    <section ref={root} className="care on-moss" id="care">
      <div className="wrap care-in">
        <h2 className="h2 care-head">
          {d.title}
          {d.ar && <span className="ar" lang="ar" dir="rtl">{d.ar}</span>}
        </h2>

        <figure className="care-fig">
          <img src={src(0)} width={1100} height={1250} alt={d.alt} loading="lazy" fetchPriority="high" decoding="async" style={{ visibility: ready ? 'hidden' : undefined }} />
          <canvas ref={canvas} width={1100} height={1250} aria-hidden="true" />
          {POINT.map((p, i) => (
            <i key={i} className="care-dot" data-on={step === i} data-side={p.side} style={{ ['--x' as string]: p.x, ['--y' as string]: p.y }} aria-hidden="true" />
          ))}
        </figure>

        <div className="care-time">
          <p className="care-body">{d.body}</p>
          <label>
            <span className="care-now">
              <span>{d.slider}</span>
              <b>{d.steps[step].k}</b>
            </span>
            <input
              type="range"
              min={0}
              max={END}
              step={0.01}
              value={at}
              disabled={filling}
              aria-label={d.slider}
              aria-valuetext={d.steps[step].k}
              style={{ ['--v' as string]: at / END }}
              onChange={(e) => {
                stop();
                go(Number(e.target.value));
              }}
              onKeyDown={(e) => {
                const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
                if (!way) return;
                e.preventDefault();
                stop();
                const flip = document.documentElement.dir === 'rtl' && /Left|Right/.test(e.key) ? -1 : 1;
                go(Math.min(END, Math.max(0, Math.round(t.current) + way * flip)));
              }}
            />
          </label>
          <div className="care-btns">
            <button type="button" className={`btn ${low ? 'btn-2' : ''}`} onClick={play} disabled={filling}>
              {playing ? d.pause : d.play}
            </button>
            <button type="button" className={`btn ${low ? '' : 'btn-2'}`} onClick={refill} disabled={filling}>
              {d.refill}
            </button>
          </div>
          <p className="sr" role="status">{low ? d.steps[3].k : ''}</p>
        </div>

        <ol className="care-steps">
          {d.steps.map((s, i) => (
            <li key={s.k} data-on={step === i} data-n={i}>
              <h3 className="h4">{s.k}</h3>
              <p>{s.v}</p>
            </li>
          ))}
        </ol>

        <div className="care-lists">
          <div>
            <h3 className="h3">{d.potTitle}</h3>
            <ul>{d.pot.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
          <div>
            <h3 className="h3">{d.youTitle}</h3>
            <ul>{d.you.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        </div>
        <p className="care-note small muted">{d.note} {d.render}.</p>
      </div>
    </section>
  );
}
