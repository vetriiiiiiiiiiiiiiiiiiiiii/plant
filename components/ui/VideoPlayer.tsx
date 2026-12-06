'use client';

import { useEffect, useRef, useState } from 'react';
import { ContourArt } from '../graphics/Art';
import { tick } from '@/lib/sound';

type VDict = { play: string; pause: string; mute: string; unmute: string; fullscreen: string; exitFullscreen: string; seek: string; missingTitle: string; missing: string; caption: string; credit: string; chaptersLabel: string; chapters: string[] };

/** Chapter start times (seconds) for the supplied field film, matched to d.chapters. */
const CHAPTER_T = [0, 48, 66, 90, 108, 171, 216, 246];

const SRC = '/media/robotics-demo.mp4';

const fmt = (s: number) => {
  if (!isFinite(s)) return '00:00';
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

/**
 * Custom player for the field demonstration film. If the file is not present,
 * it says so plainly instead of showing substitute footage.
 */
export default function VideoPlayer({ d, playLabel, available, poster }: { d: VDict; playLabel: string; available: boolean; poster?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const v = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<'ready' | 'missing'>(available ? 'ready' : 'missing');
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [fs, setFs] = useState(false);
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    const onFs = () => setFs(document.fullscreenElement === box.current);
    document.addEventListener('fullscreenchange', onFs);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
    };
  }, []);

  // Metadata can load before hydration attaches onLoadedMetadata
  useEffect(() => {
    const el = v.current;
    if (el && el.readyState >= 1 && isFinite(el.duration)) setDur(el.duration);
  }, []);

  // Pause when scrolled out of view
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting && v.current && !v.current.paused) v.current.pause();
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return setIdle(false);
    let id = setTimeout(() => setIdle(true), 2200);
    const wake = () => {
      setIdle(false);
      clearTimeout(id);
      id = setTimeout(() => setIdle(true), 2200);
    };
    const el = box.current;
    el?.addEventListener('pointermove', wake);
    el?.addEventListener('keydown', wake);
    return () => {
      clearTimeout(id);
      el?.removeEventListener('pointermove', wake);
      el?.removeEventListener('keydown', wake);
    };
  }, [playing]);

  const seekTo = (nt: number) => {
    const el = v.current;
    if (!el) return;
    el.currentTime = nt;
    setT(nt);
    if (!started) {
      setStarted(true);
      el.muted = false;
      setMuted(false);
    }
    if (el.paused) el.play().catch(() => {});
    tick('click');
  };
  // Stills elsewhere on the page can cue the film
  useEffect(() => {
    const on = (e: Event) => seekRef.current((e as CustomEvent<number>).detail);
    window.addEventListener('mt:film-seek', on);
    return () => window.removeEventListener('mt:film-seek', on);
  }, []);
  const seekRef = useRef(seekTo);
  seekRef.current = seekTo;
  const chapterIdx = CHAPTER_T.reduce((acc, ct, i) => (t >= ct ? i : acc), 0);

  const toggle = () => {
    const el = v.current;
    if (!el) return;
    if (!started) {
      setStarted(true);
      el.muted = false;
      setMuted(false);
    }
    if (el.paused) el.play().catch(() => {});
    else el.pause();
    tick('click');
  };

  if (status !== 'ready') {
    return (
      <div className="film" ref={box}>
        <div className="film-poster">
          <ContourArt className="bg" seed={21} />
          <div className="film-missing">
            <span className="eyebrow">{d.missingTitle}</span>
            <p>{d.missing}</p>
          </div>
        </div>
      </div>
    );
  }

  const pct = dur ? (t / dur) * 100 : 0;
  return (
    <figure style={{ margin: 0 }}>
      <div ref={box} className={`film ${idle ? 'is-idle' : ''}`} data-cursor={playing ? undefined : 'play'} data-cursor-label={playLabel}>
        <video
          ref={v}
          src={SRC}
          poster={poster}
          preload="metadata"
          playsInline
          muted={muted}
          onClick={toggle}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
          onDurationChange={(e) => setDur(e.currentTarget.duration)}
          onError={() => setStatus('missing')}
          aria-label={d.caption}
        />
        {!started && (
          <div className="film-poster" style={{ background: poster ? 'transparent' : 'rgba(12,11,9,.35)' }}>
            <button className="film-play" onClick={toggle} aria-label={d.play} data-cursor="hidden">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>
            </button>
            <span className="film-annot mono">{d.caption}</span>
          </div>
        )}
        {started && (
          <div className="film-controls">
            <button onClick={toggle} aria-label={playing ? d.pause : d.play}>
              {playing ? (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z" /></svg>
              )}
            </button>
            <span className="film-time">{fmt(t)}</span>
            <div className="film-range">
              <input
                type="range"
                min={0}
                max={dur || 0}
                step={0.1}
                value={t}
                aria-label={d.seek}
                aria-valuetext={`${fmt(t)} / ${fmt(dur)}`}
                onChange={(e) => {
                  const nt = Number(e.target.value);
                  if (v.current) v.current.currentTime = nt;
                  setT(nt);
                }}
              />
              <div className="film-track" aria-hidden="true">
                <i style={{ width: `${pct}%` }} />
                {dur > 0 && CHAPTER_T.slice(1).map((ct) => <s key={ct} style={{ left: `${(ct / dur) * 100}%` }} />)}
                <b style={{ left: `${pct}%` }} />
              </div>
            </div>
            <span className="film-time">{fmt(dur)}</span>
            <button
              onClick={() => {
                if (!v.current) return;
                v.current.muted = !muted;
                setMuted(!muted);
              }}
              aria-label={muted ? d.unmute : d.mute}
            >
              {muted ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4zM17 9l4 6M21 9l-4 6" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4zM17 8c1.5 1.2 1.5 6.8 0 8M19.5 5.5c3 3 3 10 0 13" /></svg>
              )}
            </button>
            <button
              onClick={() => {
                if (fs) document.exitFullscreen?.();
                else box.current?.requestFullscreen?.().catch(() => (v.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void })?.webkitEnterFullscreen?.());
              }}
              aria-label={fs ? d.exitFullscreen : d.fullscreen}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                {fs ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
              </svg>
            </button>
          </div>
        )}
      </div>
      <nav className="film-chapters" aria-label={d.chaptersLabel}>
        <ol>
          {d.chapters.map((c, i) => (
            <li key={c}>
              <button type="button" onClick={() => seekTo(CHAPTER_T[i])} aria-current={started && i === chapterIdx ? 'true' : undefined} data-cursor="link">
                <span className="mono">{fmt(CHAPTER_T[i])}</span>
                <span>{c}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <figcaption className="mono film-caption">
        <span>{d.caption}</span>
        <span>{d.credit}</span>
      </figcaption>
    </figure>
  );
}
