'use client';

import { useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import Pause, { type MotionWords } from '../world/Pause';
import Still from '../world/Still';
import { useWorld } from '../world/use';

type Copy = MotionWords & {
  l1: string; l2: string; sub: string; cta: string; ctaHref: string; second: string; ar?: string; alt: string;
  madeTitle: string; madeBody: string; madeAr?: string;
  rootsTitle: string; rootsBody: string; rootsAr?: string;
  waterTitle: string; waterBody: string; waterAr?: string; fill: string; empty: string;
  eveTitle: string; eveBody: string; eveAr?: string;
  nextTitle: string; nextBody: string; nextAr?: string; nextCta: string; nextHref: string;
};
const Ar = ({ t }: { t?: string }) => (t ? <span className="ar" lang="ar" dir="rtl">{t}</span> : null);

/**
 * The homepage opening: one unbroken ride, steered by scrolling. From the morning desk into the parts
 * of the C03, under water to its roots, up to the water mark, through the evening and on to the C08.
 * The stops are timed in components/world/views.ts. Without motion it is six pictures.
 */
export default function Opening({ d }: { d: Copy }) {
  const root = useRef<HTMLElement>(null);
  const [full, setFull] = useState(false);
  const { live, paused, pause } = useWorld(root, 'home', { full });
  const stop = (name: string, pic: string, dark: boolean, title: string, ar: string | undefined, body: string, more?: ReactNode, id?: string) => (
    <div className={`w3-scene w3-${name}`} data-dark={dark ? '' : undefined} id={id} suppressHydrationWarning>
      <Still name={pic} alt="" frame={false} />
      <div className="w3-copy wrap">
        <div className="w3-text">
          <h2 className="h2">{title}<Ar t={ar} /></h2>
          <p className="lead">{body}</p>
          {more}
        </div>
      </div>
    </div>
  );
  return (
    <section ref={root} className="w3 w3-home" data-view="home" data-bleed="6.78" suppressHydrationWarning>
      <div className="w3-pin">
        <canvas aria-hidden="true" />
        <div className="w3-scene w3-one" data-on="" suppressHydrationWarning>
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
        {stop('parts', 'home-parts', false, d.madeTitle, d.madeAr, d.madeBody)}
        {stop('roots', 'home-roots', true, d.rootsTitle, d.rootsAr, d.rootsBody)}
        {stop('mark', full ? 'home-full' : 'home-low', true, d.waterTitle, d.waterAr, d.waterBody,
          <button type="button" className="btn" aria-pressed={full} onClick={() => setFull(!full)}>{full ? d.empty : d.fill}</button>, 'water')}
        {stop('eve', 'home-evening', true, d.eveTitle, d.eveAr, d.eveBody)}
        {stop('next', 'home-next', false, d.nextTitle, d.nextAr, d.nextBody, <Link className="btn" href={d.nextHref}>{d.nextCta}</Link>)}
        {/* the product's own water gauge shows how far the ride has come */}
        <span className="w3-rail" aria-hidden="true"><i /></span>
        <Pause d={d} live={live} paused={paused} onClick={pause} />
      </div>
    </section>
  );
}
