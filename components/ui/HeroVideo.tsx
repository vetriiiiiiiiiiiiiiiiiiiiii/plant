'use client';

import { useEffect, useRef, useState } from 'react';
import { ContourArt } from '../graphics/Art';

/** Full-bleed silent loop cut from the real field footage (public/media/robotics-loop.mp4). */
export default function HeroVideo({ available }: { available: boolean }) {
  const [ok, setOk] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setOk(available);
  }, [available]);
  useEffect(() => {
    if (ok) ref.current?.play().catch(() => {});
  }, [ok]);
  return (
    <div className="art-bg" aria-hidden="true">
      <ContourArt seed={57} />
      {ok && (
        <video
          ref={ref}
          src="/media/robotics-loop.mp4"
          muted
          loop
          playsInline
          autoPlay
          preload="auto"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.55 }}
        />
      )}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(12,11,9,.55), rgba(12,11,9,.2) 40%, rgba(12,11,9,.92))' }} />
    </div>
  );
}
