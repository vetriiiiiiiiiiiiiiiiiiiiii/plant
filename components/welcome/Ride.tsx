'use client';

import { useRef, type ReactNode } from 'react';
import Link from 'next/link';
import Pause, { type MotionWords } from '../world/Pause';
import Still from '../world/Still';
import { useWorld } from '../world/use';

type Stop = { title: string; ar?: string; body: string };
type Copy = MotionWords & { l1: string; l2: string; ar?: string; sub: string; enter: string; look: string; home: string; alt: string; word: Stop; eve: Stop; whole: Stop };
const Ar = ({ t }: { t?: string }) => (t ? <span className="ar" lang="ar" dir="rtl">{t}</span> : null);

/** The opening of the front page: one room, four chapters, steered by scrolling (`majlis` in components/world/views.ts). Without motion it is four pictures. */
export default function Ride({ d }: { d: Copy }) {
  const root = useRef<HTMLElement>(null);
  const { live, paused, pause } = useWorld(root, 'welcome');
  const stop = (name: string, s: Stop, more?: ReactNode) => (
    <div className={`w3-scene wel-${name}`} data-dark="" suppressHydrationWarning>
      <Still name={`welcome-${name}`} alt="" frame={false} />
      <div className="w3-copy wrap">
        <div className="w3-text">
          <h2 className="h1">{s.title}<Ar t={s.ar} /></h2>
          <p className="lead">{s.body}</p>
          {more}
        </div>
      </div>
    </div>
  );
  return (
    <section ref={root} className="w3 w3-home w3-wel" data-view="welcome" data-night="" data-bleed="4.58" suppressHydrationWarning>
      <div className="w3-pin">
        <canvas aria-hidden="true" />
        <div className="w3-scene w3-one" data-dark="" data-on="" suppressHydrationWarning>
          <Still name="welcome-end" start="welcome-start" alt={d.alt} first />
          <div className="w3-copy wrap">
            <div className="w3-text">
              <h1 className="h1 wel-h">{d.l1} <span>{d.l2}</span><Ar t={d.ar} /></h1>
              <p className="lead">{d.sub}</p>
              <p className="acts">
                <Link className="btn wel-btn" href={d.home}>{d.enter}</Link>
                <a className="link" href="#where">{d.look}</a>
              </p>
            </div>
          </div>
        </div>
        {stop('word', d.word)}
        {stop('eve', d.eve)}
        {stop('night', d.whole, <p className="acts"><Link className="btn wel-btn" href={d.home}>{d.enter}</Link></p>)}
        <span className="w3-rail" aria-hidden="true"><i /></span>
        <Pause d={d} live={live} paused={paused} onClick={pause} />
      </div>
    </section>
  );
}
