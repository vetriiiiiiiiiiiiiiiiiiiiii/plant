'use client';

import { useState } from 'react';
import { ContourArt } from '../graphics/Art';

type Item = { k: string; v: string; sys: string[] };

export default function AppsExplorer({ items, systemsLabel, tags }: { items: Item[]; systemsLabel: string; tags: Record<string, string> }) {
  const [active, setActive] = useState(0);
  const a = items[active];
  return (
    <div className="apps-explorer">
      <ol className="apps-index" role="list">
        {items.map((it, i) => (
          <li key={it.k}>
            <button
              className="apps-row"
              style={{ width: '100%', textAlign: 'start' }}
              aria-pressed={active === i}
              aria-controls="app-detail"
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
            >
              <span className="h3" style={{ display: 'inline-block', color: active === i ? 'var(--gold-hi)' : undefined }}>{it.k}</span>
              <span className="mono" style={{ color: 'var(--fg-faint)' }}>{it.sys.map((s) => tags[s]).join(' · ')}</span>
            </button>
            <div className="apps-inline-detail body">{it.v}</div>
          </li>
        ))}
      </ol>
      <aside id="app-detail" className="apps-detail" aria-live="polite">
        <div className="apps-detail-art">
          <ContourArt seed={active * 7 + 3} rings={12} />
        </div>
        <div style={{ padding: 28 }}>
          <h3 className="h3">{a.k}</h3>
          <p className="body" style={{ marginTop: 12 }}>{a.v}</p>
          <div style={{ marginTop: 20, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="mono" style={{ color: 'var(--fg-faint)', marginInlineEnd: 8 }}>{systemsLabel}</span>
            {a.sys.map((s) => (
              <span key={s} className="tag">{tags[s]}</span>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
