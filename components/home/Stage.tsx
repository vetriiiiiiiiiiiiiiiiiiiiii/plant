'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { whenSizeChanges } from '@/lib/fits';
import { LEAVES, OVER } from './plant';
import type { mountStage } from './stage-control';

type Copy = {
  l1: string; l2: string; sub: string; cta: string; ctaHref: string; second: string; ar?: string;
  roomsTitle: string; roomsBody: string; roomsGroup: string; office: string; home: string; roomsAr?: string;
  closeTitle: string; closeBody: string; lift: string; dock: string; closeAr?: string; render: string;
};
type Shots = { office: ReactNode; home: ReactNode; close: ReactNode; lifted: ReactNode };

const Ar = ({ t }: { t?: string }) => (t ? <span className="ar" lang="ar" dir="rtl">{t}</span> : null);
/** One short sentence per line. */
const Lines = ({ t }: { t: string }) => t.split(/(?<=[.۔])\s+/).map((x) => <span key={x} className="ln">{x} </span>);

/**
 * The opening. By default three quiet pictures, one under the other. Where the
 * device and the visitor's settings allow it (`data-motion="full"`, set in the
 * document head) they become one picture that the reader scrolls through.
 */
export default function Stage({ d, shots }: { d: Copy; shots: Shots }) {
  const root = useRef<HTMLElement>(null);
  const api = useRef<ReturnType<typeof mountStage> | null>(null);
  const [room, setRoom] = useState<'office' | 'home'>('home');
  const [up, setUp] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    const el = root.current;
    if (!el) return;
    let gone = false;
    // still version: where the words need more room than the picture leaves, they stand above it
    const scenes = Array.from(el.querySelectorAll<HTMLElement>('.scene-1, .scene-2'));
    const place = () => {
      delete el.dataset.stack;
      if (html.dataset.motion === 'full') return;
      const upright = matchMedia('(max-aspect-ratio: 1/1)').matches;
      const full = scenes.some((s) => {
        if (s.offsetHeight > parseFloat(getComputedStyle(s).minHeight) + 2) return true;
        const words = s.querySelector<HTMLElement>('.copy-text')!;
        const img = s.querySelector('img')!;
        const leaves = img.offsetTop + LEAVES * img.offsetWidth;
        return upright && words.offsetTop + words.offsetHeight > leaves + OVER;
      });
      if (full) el.dataset.stack = '';
    };
    const plain = () => {
      html.dataset.motion = 'lite';
      api.current?.destroy();
      api.current = null;
      place();
    };
    const start = async () => {
      if (html.dataset.motion !== 'full' || api.current) return;
      const { mountStage: mount } = await import('./stage-control');
      if (gone || html.dataset.motion !== 'full') return;
      let stop = false;
      const a = mount(el, { room: setRoom, lifted: setUp, plain: () => ((stop = true), api.current && plain()) });
      api.current = a;
      if (stop) plain();
      html.dataset.stage = '1';
    };
    start();
    const watch = whenSizeChanges(scenes.map((s) => s.querySelector('.copy-text')), place);
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = () => mq.matches && plain();
    mq.addEventListener('change', onMq);
    const onMode = () => (html.dataset.motion === 'full' ? start() : plain());
    addEventListener('mt:motion', onMode);
    return () => {
      gone = true;
      watch();
      mq.removeEventListener('change', onMq);
      removeEventListener('mt:motion', onMode);
      api.current?.destroy();
      api.current = null;
    };
  }, []);

  const pick = (r: 'office' | 'home') => (api.current ? api.current.setRoom(r) : setRoom(r));
  const toggle = () => (api.current ? api.current.setLift(!up) : setUp(!up));

  return (
    <section ref={root} className="stage" data-scene="1" data-near="0" data-room={room} data-up={up ? '1' : '0'} data-bleed="1.55" suppressHydrationWarning>
      <div className="stage-pin">
        <canvas className="stage-gl" aria-hidden="true" />
        <div className="stage-fit">
          <div className="scene scene-1">
            <div className="shot" data-shot="1">{shots.office}</div>
            <div className="copy copy-1 wrap" data-copy="1">
              <div className="copy-text">
                <h1 className="h1">
                  <span>{d.l1}</span> <span>{d.l2}</span>
                </h1>
                <Ar t={d.ar} />
                <p className="lead">{d.sub}</p>
              </div>
              <div className="acts">
                <Link className="btn" href={d.ctaHref}>{d.cta}</Link>
                <a className="link" href="#care">{d.second}</a>
              </div>
            </div>
          </div>
          <div className="scene scene-2" id="rooms">
            <div className="shot" data-shot="2">
              {shots.home}
              <div className="shot-alt" data-show={room === 'office'}>{shots.office}</div>
            </div>
            <div className="copy copy-2 wrap" data-copy="2">
              <div className="copy-text">
                <h2 className="h2"><Lines t={d.roomsTitle} /><Ar t={d.roomsAr} /></h2>
                <p className="lead">{d.roomsBody}</p>
              </div>
              <div className="seg" role="group" aria-label={d.roomsGroup}>
                <button type="button" aria-pressed={room === 'office'} onClick={() => pick('office')}>{d.office}</button>
                <button type="button" aria-pressed={room === 'home'} onClick={() => pick('home')}>{d.home}</button>
              </div>
            </div>
          </div>
          <div className="scene scene-3" id="water-line">
            <div className="shot" data-shot="3">
              {shots.close}
              <div className="shot-alt" data-show={up}>{shots.lifted}</div>
            </div>
            <i className="leader" aria-hidden="true" />
            <div className="copy copy-3" data-copy="3">
              <h2 className="h2">{d.closeTitle}<Ar t={d.closeAr} /></h2>
              <div className="copy-low">
                <p className="lead">{d.closeBody}</p>
                <button type="button" className="btn btn-2" aria-pressed={up} onClick={toggle}>{up ? d.dock : d.lift}</button>
              </div>
            </div>
          </div>
        </div>
        <span className="grip" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 14l6-6 6 6" /></svg>
        </span>
        <p className="stage-note note-r">{d.render}</p>
      </div>
    </section>
  );
}
