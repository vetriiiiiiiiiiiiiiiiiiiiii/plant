'use client';

import { useEffect, useRef, useState } from 'react';
import type { Dictionary } from '@/dictionaries';
import Pause, { type MotionWords } from '../world/Pause';
import Still from '../world/Still';
import { useWorld } from '../world/use';

type D = Dictionary['home']['grow'] & MotionWords & { ar?: string };

/** From the seed to the harvest: four moments, and the C03 shows the chosen one. */
export default function Grow({ d }: { d: D }) {
  const view = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const { live, paused, pause } = useWorld(view, 'grow', { step: at });

  // one after the other, once, only when asked
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => (at < d.steps.length - 1 ? setAt(at + 1) : setPlaying(false)), 4200);
    return () => clearTimeout(t);
  }, [playing, at, d.steps.length]);
  const pick = (i: number) => (setPlaying(false), setAt(i));

  return (
    <section className="grow on-moss" id="grow">
      <div ref={view} className="grow-view" role="img" aria-label={`${d.steps[at].k}. ${d.steps[at].v}`} suppressHydrationWarning>
        <Still name={`grow-${at + 1}`} alt="" mid />
        <canvas aria-hidden="true" />
        <Pause d={d} live={live} paused={paused} onClick={pause} />
      </div>
      <div className="grow-text">
        <h2 className="h2">
          {d.title}
          {d.ar && <span className="ar" lang="ar" dir="rtl">{d.ar}</span>}
        </h2>
        <p className="lead">{d.body}</p>
        <ol className="grow-steps" aria-label={d.label}>
          {d.steps.map((s, i) => (
            <li key={s.k} data-on={at === i || undefined}>
              <button type="button" aria-pressed={at === i} onClick={() => pick(i)}>
                <span className="num" aria-hidden="true">{i + 1}</span>
                <span className="h3">{s.k}</span>
                <span className="grow-v">{s.v}</span>
              </button>
            </li>
          ))}
        </ol>
        <button type="button" className="btn btn-2" onClick={() => { setAt(0); setPlaying(true); }}>{d.play}</button>
      </div>
      <div className="wrap grid grow-lists">
        <div>
          <h3 className="h3">{d.doesTitle}</h3>
          <ul>{d.does.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div>
          <h3 className="h3">{d.youTitle}</h3>
          <ul>{d.you.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      </div>
    </section>
  );
}
