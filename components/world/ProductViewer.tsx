'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { hasWebGL, world } from '@/lib/store';
import { tick } from '@/lib/sound';
import type { ViewerControl } from './ViewerCanvas';
import { TowerSection, ModularDiagram } from '../graphics/Diagrams';

const ViewerCanvas = dynamic(() => import('./ViewerCanvas'), { ssr: false });

type Props = {
  kind: 'tower' | 'rover';
  label: string;
  title: string;
  hint: string;
  note: string;
  dragLabel: string;
  hotspots: { k: string; v: string }[];
  attachments?: string[];
  attachLabel?: string;
  closeLabel: string;
};

/** Orientation that brings each hotspot round to face the camera. */
const FACE: Record<'tower' | 'rover', number[]> = {
  tower: [-0.4, -0.52, -0.6, 0],
  rover: [-1.3, 0.6, 2.4, 0.8],
};

export default function ProductViewer(p: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const control = useRef<ViewerControl>({ rot: p.kind === 'rover' ? 0.5 : 0, vel: 0, dragging: false, target: null, attachment: 0, active: -1, hotspots: [] });
  const [active, setActive] = useState(-1);
  const [attach, setAttach] = useState(0);
  const [mount, setMount] = useState(false);
  const [gl, setGl] = useState(true);

  useEffect(() => {
    setGl(hasWebGL());
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setMount(true), { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let lastX = 0;
    let id = -1;
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('button')) return;
      if (e.pointerType === 'touch') return; // touch: let page scroll; use buttons
      id = e.pointerId;
      lastX = e.clientX;
      control.current.dragging = true;
      control.current.target = null;
      el.setPointerCapture(id);
      document.documentElement.dataset.dragging = 'true';
    };
    const move = (e: PointerEvent) => {
      if (!control.current.dragging || e.pointerId !== id) return;
      const dx = (e.clientX - lastX) / el.clientWidth;
      lastX = e.clientX;
      control.current.rot += dx * 4;
      control.current.vel = dx * 4 * 0.6;
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      control.current.dragging = false;
      delete document.documentElement.dataset.dragging;
      try {
        el.releasePointerCapture(id);
      } catch {}
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, []);

  const select = (i: number) => {
    const next = active === i ? -1 : i;
    setActive(next);
    control.current.active = next;
    if (next >= 0) control.current.target = FACE[p.kind][next];
    tick('click');
  };
  const chooseAttach = (i: number) => {
    setAttach(i);
    control.current.attachment = i;
    control.current.target = p.kind === 'rover' ? 2.4 : null;
    tick('mech');
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') control.current.vel -= 0.03;
    if (e.key === 'ArrowRight') control.current.vel += 0.03;
  };

  return (
    <div>
      <div
        ref={ref}
        className="viewer"
        data-cursor="drag"
        data-cursor-label={p.dragLabel}
        tabIndex={0}
        role="group"
        aria-roledescription="3D model"
        aria-label={`${p.title}. ${p.hint}`}
        onKeyDown={onKey}
      >
        {gl && mount && !world.reduced ? <ViewerCanvas kind={p.kind} control={control} /> : null}
        {(!gl || world.reduced) && (
          <div style={{ position: 'absolute', inset: '12%', color: 'var(--gold)' }}>
            {p.kind === 'tower' ? <TowerSection /> : <ModularDiagram />}
          </div>
        )}
        <div className="viewer-ui">
          {gl &&
            p.hotspots.map((h, i) => (
              <button
                key={h.k}
                ref={(el) => {
                  control.current.hotspots[i] = el;
                }}
                className="hotspot"
                aria-expanded={active === i}
                aria-controls="hotspot-card"
                aria-label={h.k}
                data-cursor="label"
                data-cursor-label={String(i + 1).padStart(2, '0')}
                onClick={() => select(i)}
                style={{ transform: 'translate3d(-100px,-100px,0)' }}
              />
            ))}
          <div className="viewer-head">
            <span className="eyebrow">{p.label}</span>
            <span className="mono" style={{ color: 'var(--fg-faint)' }}>{p.hint}</span>
          </div>
          <div id="hotspot-card" className="hotspot-card" hidden={active < 0} aria-live="polite">
            {active >= 0 && (
              <>
                <span className="mono gold">{String(active + 1).padStart(2, '0')} / {String(p.hotspots.length).padStart(2, '0')}</span>
                <h3 className="h3" style={{ marginTop: 12 }}>{p.hotspots[active].k}</h3>
                <p className="body" style={{ marginTop: 10 }}>{p.hotspots[active].v}</p>
                <button className="link mono" style={{ marginTop: 16 }} onClick={() => select(active)}>
                  {p.closeLabel}
                </button>
              </>
            )}
          </div>
          <div className="viewer-foot">
            <div className="hotspot-list" role="group" aria-label={p.title}>
              {p.hotspots.map((h, i) => (
                <button key={h.k} aria-pressed={active === i} onClick={() => select(i)} data-magnetic>
                  {h.k}
                </button>
              ))}
            </div>
            {p.attachments && (
              <div className="attach-tabs" role="group" aria-label={p.attachLabel}>
                {p.attachments.map((a, i) => (
                  <button key={a} aria-pressed={attach === i} onClick={() => chooseAttach(i)}>
                    {a}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <p className="mono" style={{ color: 'var(--fg-faint)', marginTop: 14 }}>{p.note}</p>
    </div>
  );
}
