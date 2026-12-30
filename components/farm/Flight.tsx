'use client';

import { useRef, type ReactNode } from 'react';
import Pause, { type MotionWords } from '../world/Pause';
import Still from '../world/Still';
import { useWorld } from '../world/use';

/** The field on the homepage: scrolling lifts the camera from between the lettuces to high above the rows. */
export default function Flight({ alt, d, children }: { alt: string; d: MotionWords; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const { live, paused, pause } = useWorld(root, 'flight');
  return (
    <div ref={root} className="w3 w3-ride" data-view="flight" data-night="" suppressHydrationWarning>
      <div className="w3-pin">
        <Still name="flight-end" start="flight-start" alt={alt} />
        <canvas aria-hidden="true" />
        <div className="w3-copy wrap"><div className="w3-text">{children}</div></div>
        <Pause d={d} live={live} paused={paused} onClick={pause} />
      </div>
    </div>
  );
}
