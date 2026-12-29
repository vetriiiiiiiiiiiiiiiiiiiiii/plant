'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import Pause, { type MotionWords } from '../world/Pause';
import Still from '../world/Still';
import { useWorld } from '../world/use';

type Copy = MotionWords & {
  l1: string; l2: string; sub: string; cta: string; ctaHref: string; second: string; ar?: string; alt: string;
  eveTitle: string; eveBody: string; eveAr?: string;
  waterTitle: string; waterBody: string; waterAr?: string; fill: string; empty: string;
};
const Ar = ({ t }: { t?: string }) => (t ? <span className="ar" lang="ar" dir="rtl">{t}</span> : null);

/**
 * The homepage opening: one desk through a day. It holds still while the reader scrolls from the
 * morning into the evening and down to the water mark. Without motion it is three pictures.
 */
export default function Opening({ d }: { d: Copy }) {
  const root = useRef<HTMLElement>(null);
  const [full, setFull] = useState(false);
  const { live, paused, pause } = useWorld(root, 'home', { full });
  return (
    <section ref={root} className="w3 w3-home" data-view="home" data-bleed="1.48" suppressHydrationWarning>
      <div className="w3-pin">
        <canvas aria-hidden="true" />
        <div className="w3-scene w3-one">
          <Still name="home-end" start="home-start" alt={d.alt} first />
          <div className="w3-copy wrap">
            <div className="w3-text">
              <h1 className="h1"><span>{d.l1}</span> <span>{d.l2}</span></h1>
              <Ar t={d.ar} />
              <p className="lead">{d.sub}</p>
              <div className="acts">
                <Link className="btn" href={d.ctaHref}>{d.cta}</Link>
                <a className="link" href="#grow">{d.second}</a>
              </div>
            </div>
          </div>
        </div>
        <div className="w3-scene w3-two" data-dark="">
          <Still name="home-evening" alt="" frame={false} />
          <div className="w3-copy wrap">
            <div className="w3-text">
              <h2 className="h2">{d.eveTitle}<Ar t={d.eveAr} /></h2>
              <p className="lead">{d.eveBody}</p>
            </div>
          </div>
        </div>
        <div className="w3-scene w3-three" data-dark="" id="water">
          <Still name={full ? 'home-full' : 'home-low'} alt="" frame={false} />
          <div className="w3-copy wrap">
            <div className="w3-text">
              <h2 className="h2">{d.waterTitle}<Ar t={d.waterAr} /></h2>
              <p className="lead">{d.waterBody}</p>
              <button type="button" className="btn" aria-pressed={full} onClick={() => setFull(!full)}>{full ? d.empty : d.fill}</button>
            </div>
          </div>
        </div>
        <Pause d={d} live={live} paused={paused} onClick={pause} />
      </div>
    </section>
  );
}
