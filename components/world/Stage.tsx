'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { hasWebGL, world } from '@/lib/store';
import { DuneArt } from '../graphics/Art';

const HomeWorld = dynamic(() => import('./HomeWorld'), { ssr: false });

/**
 * Fixed WebGL backdrop for the home page. Falls back to a designed static
 * poster when WebGL is unavailable. All story content lives in HTML above it.
 */
export default function Stage({ note }: { note: string }) {
  const [mode, setMode] = useState<'pending' | 'webgl' | 'fallback'>('pending');
  useEffect(() => {
    world.dir = document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr';
    if (hasWebGL()) setMode('webgl');
    else {
      setMode('fallback');
      window.dispatchEvent(new Event('mt:scene-fallback'));
    }
    return () => {
      world.chapter = 0;
    };
  }, []);
  return (
    <>
      <div className="stage" data-scene aria-hidden="true">
        {mode === 'webgl' ? <HomeWorld /> : (
          <div className="stage-fallback">
            <DuneArt />
          </div>
        )}
      </div>
      <div className="stage-veil" aria-hidden="true" />
      {mode === 'fallback' && <p className="sr-only">{note}</p>}
    </>
  );
}
