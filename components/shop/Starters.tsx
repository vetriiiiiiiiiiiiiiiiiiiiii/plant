'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { Dictionary } from '@/dictionaries';
import { CROPS, SAMPLE_PRICES, countStarters, cropFit, gardens, presets, type Crop, type Garden, type PresetKey, type Starters as S } from '@/lib/catalogue';
import { fill, listed, money } from '@/lib/format';
import { href, type Locale } from '@/lib/i18n';
import { useReview } from '@/lib/review';
import { addItem, carryStarters, setShop, useShop } from '@/lib/shop';
import { track } from '@/lib/track';
import Tray from './Tray';
import { CropIcon } from './Crop';

type D = { garden: Dictionary['garden']; crops: Dictionary['cat']['crops']; systems: Dictionary['cat']['systems']; ui: Dictionary['ui']; ar?: string };

/** The other garden, taking the chosen starters along. */
export function SizeSwitch({ lang, garden, d }: { lang: Locale; garden: Garden; d: D }) {
  return (
    <nav className="seg" aria-label={d.garden.switch}>
      {(['g12', 'g30'] as const).map((g) => (
        <Link
          key={g}
          href={href(lang, `gardens/${g.slice(1)}`)}
          aria-current={g === garden ? 'page' : undefined}
          onClick={() => {
            if (g === garden) return;
            carryStarters(garden, g);
            track('model_compare', { to: g });
          }}
        >
          {d.systems[g]}
        </Link>
      ))}
    </nav>
  );
}

/** Choose which included starters come with a garden. */
export default function Starters({ lang, garden, d }: { lang: Locale; garden: Garden; d: D }) {
  const shop = useShop();
  const review = useReview();
  const s = shop.starters[garden];
  const max = gardens[garden].allowance.value ?? 0;
  const n = countStarters(s);
  const full = n >= max;
  const [added, setAdded] = useState(0);
  const [active, setActive] = useState<Crop>('basil');
  const note = useRef<HTMLDivElement>(null);
  const t = d.garden;
  const moved = shop.moved?.to === garden ? shop.moved.review : null;
  const why = moved?.removed.length ? moved.removed : null;

  useEffect(() => {
    if (shop.garden !== garden) setShop({ garden });
  }, [garden, shop.garden]);

  const put = (next: S) => {
    track('config_start', { garden }, `g-${garden}`);
    setAdded(0);
    setShop((x) => ({ starters: { ...x.starters, [garden]: next } }));
  };
  const step = (c: Crop, by: number) => {
    const v = (s[c] ?? 0) + by;
    if (v < 0 || (by > 0 && full) || cropFit[c][garden] !== 'yes') return;
    const next = { ...s, [c]: v };
    if (!v) delete next[c];
    setActive(c);
    put(next);
  };
  const positions = gardens[garden].positions.value!;
  const list = listed(CROPS.filter((c) => s[c]).map((c) => `${d.crops[c]} ${s[c]}`), lang);
  const same = (k: PresetKey) => JSON.stringify(Object.entries(presets[garden][k]).sort()) === JSON.stringify(Object.entries(s).sort());

  return (
    <section className="section start" id="starters">
      <div className="wrap grid">
        <header className="start-head">
          <h2 className="h2">
            {t.startersTitle}
            {d.ar && <span className="ar" lang="ar" dir="rtl">{d.ar}</span>}
          </h2>
          <p className="lead">{t.startersBody}</p>
        </header>

        <div className="start-tray">
          {why && (
            <div className="moved" ref={note} role="status">
              <p className="h4">{t.movedTitle}</p>
              <dl>
                <div>
                  <dt>{t.movedKept}</dt>
                  <dd>{listed(CROPS.filter((c) => moved!.kept[c]).map((c) => `${d.crops[c]} ${moved!.kept[c]}`), lang) || '–'}</dd>
                </div>
                <div>
                  <dt>{t.movedReview}</dt>
                  <dd>
                    {why.map((r, i) => (
                      <span key={i} className="flag">{`${d.crops[r.crop]} ${r.n}: ${t.why[r.why]}`}</span>
                    ))}
                  </dd>
                </div>
              </dl>
              <button type="button" className="link" onClick={() => setShop({ moved: null })}>{t.dismiss}</button>
            </div>
          )}
          <div className="tray-stick">
            <Tray garden={garden} starters={s} label={`${t.positions}: ${positions}. ${fill(t.count, { n, max })}. ${list}`} onPick={(c) => (c ? step(c, -1) : step(active, 1))} />
            <p className="tray-key small muted">
              <span className="st st-yes">{t.legendPlanted}: <b className="num">{n}</b></span>
              <span className="st">{t.legendOpen}: <b className="num">{positions - n}</b></span>
            </p>
          </div>
        </div>

        <div className="start-side">
          <div className="presets" role="group" aria-label={t.presetsLabel}>
            <p className="small muted">{t.presetsLabel}</p>
            {(Object.keys(presets[garden]) as PresetKey[]).map((k) => (
              <button key={k} type="button" className="chip" aria-pressed={same(k)} onClick={() => put(presets[garden][k])}>{t.presets[k]}</button>
            ))}
            {n > 0 && <button type="button" className="link" onClick={() => put({})}>{t.clear}</button>}
          </div>
          <ul className="crops">
            {CROPS.map((c) => {
              const fit = cropFit[c][garden];
              const v = s[c] ?? 0;
              return (
                <li key={c} data-off={fit !== 'yes' || undefined}>
                  <CropIcon crop={c} />
                  <span>
                    {d.crops[c]}
                    {fit !== 'yes' && <small>{t.why[fit === 'no' ? 'crop' : 'unknown']}</small>}
                  </span>
                  {fit === 'yes' && (
                    <span className="stepper">
                      <button type="button" aria-label={`${d.ui.less}: ${d.crops[c]}`} aria-disabled={!v} onClick={() => step(c, -1)}>−</button>
                      <output className="num" aria-label={d.crops[c]}>{v}</output>
                      <button type="button" aria-label={`${d.ui.more}: ${d.crops[c]}`} aria-disabled={full} onClick={() => step(c, 1)}>+</button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="gauge" aria-hidden="true"><i style={{ width: `${(n / max) * 100}%` }} /></div>
          <p className="start-count" role="status">
            <b className="num">{fill(t.count, { n, max })}</b>
            {full && <span className="small muted">{t.full}</span>}
          </p>
          <div className="pick-buy">
            <p>
              <span className="small muted">{d.ui.total}</span>
              <b className="num">{review.prices ? money(SAMPLE_PRICES[garden], lang) : d.ui.onRequest}</b>
              <span className="small muted pick-pn">{review.prices ? d.ui.sample : d.ui.priceNote}</span>
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                addItem({ kind: 'garden', garden, starters: s, qty: 1 });
                track('product_select', { code: gardens[garden].code });
                setAdded(added + 1);
              }}
            >
              {d.ui.add}
            </button>
          </div>
          <p className="done-line" role="status" key={added}>
            {added > 0 ? (
              <>
                {d.ui.added} <Link className="link" href={href(lang, 'list')}>{d.ui.viewList}</Link>
              </>
            ) : (
              n === 0 && <span className="small muted">{t.addNone}</span>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
