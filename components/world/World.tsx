'use client';

import { useRef, type ReactNode } from 'react';
import Pause, { type MotionWords } from './Pause';
import Still from './Still';
import { useWorld } from './use';
import type { ViewName } from './views';

/** Openings that begin with a picture of their own (a closed box, seedlings under their domes). */
const START: Partial<Record<ViewName, true>> = { gifting: true, about: true, welcome: true };

/** The opening of a page: one real place in 3D, with the page's first words in it. */
export default function World({ view, alt = '', size = 'full', night, d, children }: { view: ViewName; alt?: string; size?: 'full' | 'low'; night?: boolean; d: MotionWords; children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const { live, paused, pause } = useWorld(root, view);
  return (
    <section ref={root} className={`w3 w3-${size}`} data-view={view} data-night={night || undefined} data-bleed="0.01" suppressHydrationWarning>
      <Still name={`${view}-end`} start={START[view] && `${view}-start`} alt={alt} first />
      <canvas aria-hidden="true" />
      <div className="w3-copy wrap"><div className="w3-text">{children}</div></div>
      <Pause d={d} live={live} paused={paused} onClick={pause} />
    </section>
  );
}
