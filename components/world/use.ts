'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { decideMotion } from '@/lib/motion';
import type { World } from './run';
import type { Ask, ViewName } from './views';

/**
 * Brings a place to life where the device and the visitor's settings allow it
 * (`data-motion="full"`). Everywhere else the still picture stays, which is a complete page too.
 */
export function useWorld(root: RefObject<HTMLElement | null>, view: ViewName, ask: Ask = {}) {
  const api = useRef<World | null>(null);
  const now = useRef(ask);
  now.current = ask;
  const [live, setLive] = useState(false);
  const [paused, setPaused] = useState(false);
  const key = JSON.stringify(ask);

  useEffect(() => {
    const el = root.current, html = document.documentElement;
    if (!el) return;
    // the not-found page is drawn by the browser alone, so the script in the head has not run there
    if (!html.dataset.motion) decideMotion();
    let gone = false;
    const end = () => { api.current?.destroy(); api.current = null; setLive(false); delete el.dataset.live; };
    const start = async () => {
      if (html.dataset.motion !== 'full') { end(); el.dataset.plain = ''; return; }
      if (api.current) return;
      delete el.dataset.plain;
      const { mountWorld } = await import('./run');
      if (gone || api.current || html.dataset.motion !== 'full') return;
      api.current = mountWorld(el, view, {
        ready: () => { el.dataset.live = ''; setLive(true); },
        fail: () => { end(); el.dataset.plain = ''; },
      }, now.current);
    };
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = () => { if (mq.matches) { html.dataset.motion = 'lite'; dispatchEvent(new Event('mt:motion')); } };
    start();
    mq.addEventListener('change', onMq);
    addEventListener('mt:motion', start);
    return () => { gone = true; mq.removeEventListener('change', onMq); removeEventListener('mt:motion', start); end(); };
  }, [root, view]);

  useEffect(() => { api.current?.ask(JSON.parse(key)); }, [key]);
  const pause = () => setPaused((v) => (api.current?.pause(!v), !v));
  const turn = (by: number) => api.current?.turn(by);
  return { live, paused, pause, turn };
}
