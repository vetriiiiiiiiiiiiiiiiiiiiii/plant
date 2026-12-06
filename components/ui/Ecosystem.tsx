'use client';

import { useEffect, useRef, useState } from 'react';
import { EcosystemDiagram } from '../graphics/Diagrams';
import { tick } from '@/lib/sound';

type Step = { k: string; indoor: string; field: string };

export default function Ecosystem({ steps, indoorLabel, fieldLabel, title }: { steps: Step[]; indoorLabel: string; fieldLabel: string; title: string }) {
  const [active, setActive] = useState(0);
  const interacted = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.4 });
    if (root.current) io.observe(root.current);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const id = setInterval(() => {
      if (visible && !interacted.current && !reduced) setActive((a) => (a + 1) % steps.length);
    }, 4200);
    return () => {
      clearInterval(id);
      io.disconnect();
    };
  }, [steps.length]);

  const choose = (i: number) => {
    interacted.current = true;
    setActive(i);
    tick('hover');
  };
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const rtl = document.documentElement.dir === 'rtl';
    const next = e.key === (rtl ? 'ArrowLeft' : 'ArrowRight') ? 1 : e.key === (rtl ? 'ArrowRight' : 'ArrowLeft') ? -1 : 0;
    if (!next) return;
    e.preventDefault();
    const n = (i + next + steps.length) % steps.length;
    choose(n);
    tabs.current[n]?.focus();
  };

  return (
    <div className="ecosystem" ref={root}>
      <div style={{ color: 'var(--gold)' }} data-cursor="explore">
        <EcosystemDiagram active={active} labels={steps.map((s) => s.k)} className="eco-diagram" />
      </div>
      <div>
        <div className="eco-tabs" role="tablist" aria-label={title}>
          {steps.map((s, i) => (
            <button
              key={s.k}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              role="tab"
              id={`eco-tab-${i}`}
              aria-selected={active === i}
              aria-controls="eco-panel"
              tabIndex={active === i ? 0 : -1}
              className="eco-tab"
              onClick={() => choose(i)}
              onKeyDown={(e) => onKey(e, i)}
            >
              {s.k}
            </button>
          ))}
        </div>
        <div id="eco-panel" role="tabpanel" aria-labelledby={`eco-tab-${active}`} className="eco-panels" aria-live="polite">
          <div>
            <span className="eyebrow">{indoorLabel}</span>
            <p className="body" style={{ marginTop: 14, color: 'var(--fg)' }} key={'i' + active}>{steps[active].indoor}</p>
          </div>
          <div>
            <span className="eyebrow">{fieldLabel}</span>
            <p className="body" style={{ marginTop: 14, color: 'var(--fg)' }} key={'f' + active}>{steps[active].field}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
