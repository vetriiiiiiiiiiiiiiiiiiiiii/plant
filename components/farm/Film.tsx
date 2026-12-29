'use client';

import { useEffect, useRef, useState } from 'react';
import type { Dictionary } from '@/dictionaries';

/** Chapter starts in seconds, in the order of `film.chapters` in the dictionaries. */
export const CHAPTERS = [0, 48, 66, 90, 108, 171, 216, 246];
const SRC = '/media/robotics-demo.mp4';
const time = (s: number) => (Number.isFinite(s) ? `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '00:00');

/** Jump to a chapter from anywhere on the page. */
export function FilmLink({ at, children }: { at: number; children: React.ReactNode }) {
  return (
    <button
      type="button"
      className="link"
      onClick={() => {
        document.getElementById('film')?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        dispatchEvent(new CustomEvent('mt:film', { detail: CHAPTERS[at] }));
      }}
    >
      {children}
    </button>
  );
}

/** Player for the field footage. Nothing plays by itself, and it starts with sound off. */
export default function Film({ d, available, poster }: { d: Dictionary['film']; available: boolean; poster?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const v = useRef<HTMLVideoElement>(null);
  const [gone, setGone] = useState(!available);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [full, setFull] = useState(false);

  useEffect(() => {
    const el = v.current;
    if (el && el.readyState >= 1 && Number.isFinite(el.duration)) setDur(el.duration);
    const onFull = () => setFull(document.fullscreenElement === box.current);
    const onSeek = (e: Event) => seek((e as CustomEvent<number>).detail);
    document.addEventListener('fullscreenchange', onFull);
    addEventListener('mt:film', onSeek);
    const io = new IntersectionObserver(([e]) => !e.isIntersecting && document.fullscreenElement !== box.current && v.current?.pause());
    if (box.current) io.observe(box.current);
    return () => {
      document.removeEventListener('fullscreenchange', onFull);
      removeEventListener('mt:film', onSeek);
      io.disconnect();
    };
  }, []);

  const play = () => {
    setStarted(true);
    v.current?.play().catch(() => {});
  };
  const seek = (s: number) => {
    if (!v.current) return;
    v.current.currentTime = s;
    setT(s);
    play();
  };
  const toggle = () => (v.current?.paused ? play() : v.current?.pause());
  const at = CHAPTERS.reduce((a, c, i) => (t >= c ? i : a), 0);

  if (gone) return <p className="flag" id="film">{d.missing}</p>;
  return (
    <figure className="film" id="film">
      <div ref={box} className="film-box" data-on={started}>
        <video ref={v} src={SRC} poster={poster} preload="metadata" playsInline muted={muted} onClick={toggle} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} onError={() => setGone(true)} aria-label={d.caption} />
        {!started && (
          <button type="button" className="btn film-start" onClick={play}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>
            {d.play}
          </button>
        )}
      </div>
      <div className="film-bar" dir="ltr">
        <button type="button" onClick={toggle} aria-label={playing ? d.pause : d.play}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z'} /></svg>
        </button>
        <span className="num small">{time(t)}</span>
        <input type="range" min={0} max={dur || 1} step={0.1} value={t} style={{ ['--v' as string]: dur ? t / dur : 0 }} aria-label={d.seek} aria-valuetext={`${time(t)} / ${time(dur)}`} onChange={(e) => seek(Number(e.target.value))} />
        <span className="num small">{time(dur)}</span>
        <button type="button" onClick={() => setMuted(!muted)} aria-label={muted ? d.unmute : d.mute}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d={`M4 9h4l5-4v14l-5-4H4z${muted ? 'M17 9l4 6M21 9l-4 6' : 'M17 8c1.500 1.200 1.500 6.800 0 8M19.500 5.500c3 3 3 10 0 13'}`} /></svg>
        </button>
        <button
          type="button"
          onClick={() => (full ? document.exitFullscreen?.() : box.current?.requestFullscreen ? box.current.requestFullscreen().catch(() => {}) : (v.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void })?.webkitEnterFullscreen?.())}
          aria-label={full ? d.exitFullscreen : d.fullscreen}
        >
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
        </button>
      </div>
      <figcaption className="small muted">
        {d.caption}. {d.silent} {d.credit}
      </figcaption>
      <ol className="film-ch" aria-label={d.chaptersLabel}>
        {d.chapters.map((c, i) => (
          <li key={c}>
            <button type="button" onClick={() => seek(CHAPTERS[i])} aria-current={started && i === at ? 'true' : undefined}>
              <span className="num small muted" dir="ltr">{time(CHAPTERS[i])}</span>
              {c}
            </button>
          </li>
        ))}
      </ol>
    </figure>
  );
}
