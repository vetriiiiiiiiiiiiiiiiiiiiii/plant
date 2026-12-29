'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import type { Dictionary } from '@/dictionaries';
import { CASINGS, FINISHES, PLANTS, comboOk, configCode, configImage, finishesFor, samplePrice, tabletop, visible, type Config } from '@/lib/catalogue';
import { earlyAnswers } from '@/lib/early';
import { fill, money } from '@/lib/format';
import { href, type Locale } from '@/lib/i18n';
import { useReview } from '@/lib/review';
import { addItem, setShop, useShop } from '@/lib/shop';
import { SITE } from '@/lib/site';
import { track } from '@/lib/track';
import { CasingIcon } from '../site/Mark';

type D = { selector: Dictionary['selector']; plants: Dictionary['cat']['plants']; casings: Dictionary['cat']['casings']; finishes: Dictionary['cat']['finishes']; ui: Dictionary['ui']; title: string; body: string; ar?: string; pets: string };

const url = (n: string, w: number) => `${SITE.media}/selector/${n}-${w}.webp`;
const Shot = ({ n, className, onLoad, alt, lazy }: { n: string; className: string; onLoad?: () => void; alt: string; lazy?: boolean }) => (
  <img className={className} src={url(n, 600)} srcSet={`${url(n, 600)} 600w, ${url(n, 1200)} 1200w`} sizes="(min-width: 1024px) 56vw, 90vw" width={1200} height={1500} alt={alt} onLoad={onLoad} loading={lazy ? 'lazy' : undefined} draggable={false} />
);

/** Plant, casing, finish. The camera never moves; only the choice changes. */
export default function Selector({ lang, d, gift = false, as: H = 'h2' }: { lang: Locale; d: D; gift?: boolean; as?: 'h1' | 'h2' }) {
  const shop = useShop();
  const review = useReview();
  const id = useId();
  const c = shop.config;
  const ok = comboOk(c);
  const shown: Config = ok ? c : { ...c, finish: 'lime' };
  const name = configImage(shown);
  const label = fill(d.selector.pictureLabel, { plant: d.plants[shown.plant].name, casing: d.casings[shown.casing], finish: d.finishes[shown.finish].name });

  const [cur, setCur] = useState(name);
  const [next, setNext] = useState<string | null>(null);
  const [go, setGo] = useState(false);
  const [added, setAdded] = useState(0);
  const status = useRef<HTMLParagraphElement>(null);
  const root = useRef<HTMLElement>(null);

  // a choice tapped before the page was ready still counts
  useEffect(() => {
    const e = earlyAnswers(root.current);
    const early = { plant: e[`${id}-p`], casing: e[`${id}-c`], finish: e[`${id}-f`] };
    const given = Object.fromEntries(Object.entries(early).filter(([, v]) => v)) as Partial<Config>;
    if (Object.keys(given).length) setShop((s) => ({ config: { ...s.config, ...given } }));
    if (e[`${id}-s`]) setShop({ surface: e[`${id}-s`] as 'light' | 'dark' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the new picture rises behind a water line, once it has loaded
  useEffect(() => {
    if (name === cur) return setNext(null);
    setGo(false);
    setNext(name);
  }, [name, cur]);
  const done = () => {
    if (next) setCur(next);
    setNext(null);
    setGo(false);
  };
  const start = () => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-still');
    if (calm) done();
    else setGo(true);
  };

  const set = (p: Partial<Config>) => {
    track('config_start', {}, 'config');
    setAdded(0);
    setShop((s) => ({ config: { ...s.config, ...p } }));
  };
  const warm = (p: Partial<Config>) => {
    const n = { ...c, ...p };
    if (comboOk(n)) new Image().src = url(configImage(n), innerWidth * devicePixelRatio > 1100 ? 1200 : 600);
  };
  const add = () => {
    if (!ok) return;
    addItem({ kind: 'tabletop', config: c, qty: 1, gift, note: '' });
    track('product_select', { code: configCode(c) });
    setAdded((n) => n + 1);
  };

  const plant = d.plants[c.plant];
  const total = review.prices ? money(samplePrice({ id: '', kind: 'tabletop', config: shown, qty: 1, gift, note: '' }), lang) : d.ui.onRequest;
  const rows = [
    { k: d.selector.code, v: ok ? <span className="code">{configCode(c)}</span> : '–' },
    { k: d.selector.availability, v: d.selector.availabilityValue },
    { k: d.selector.care, v: `${plant.light}. ${plant.water}.` },
    { k: d.selector.delivery, v: d.selector.deliveryValue },
  ];

  return (
    <section ref={root} className="pick" id="choose" data-surface={shop.surface}>
      <div className="pick-view">
        <img className="pick-plate" src={`${SITE.media}/selector/plate-light-1200.webp`} srcSet={`${SITE.media}/selector/plate-light-1200.webp 1200w, ${SITE.media}/selector/plate-light-2250.webp 2250w`} sizes="(min-width: 1024px) 90vw, 170vw" width={2250} height={1500} alt="" loading={H === 'h1' ? 'eager' : 'lazy'} draggable={false} />
        <img className="pick-plate pick-dark" src={`${SITE.media}/selector/plate-dark-1200.webp`} srcSet={`${SITE.media}/selector/plate-dark-1200.webp 1200w, ${SITE.media}/selector/plate-dark-2250.webp 2250w`} sizes="(min-width: 1024px) 90vw, 170vw" width={2250} height={1500} alt="" loading="lazy" draggable={false} />
        <div className="pick-stack" data-go={go} role="img" aria-label={label}>
          {/* further down a page it waits its turn, so it never competes with the opening picture */}
          <Shot key={cur} n={cur} className="pick-shot is-old" alt="" lazy={H !== 'h1'} />
          {next && <Shot key={next} n={next} className="pick-shot is-new" alt="" onLoad={start} />}
          {next && <i className="pick-level" onAnimationEnd={done} />}
        </div>
        <fieldset className="pick-surface">
          <legend className="sr">{d.selector.surface}</legend>
          {(['light', 'dark'] as const).map((k) => (
            <label key={k}>
              <input type="radio" name={`${id}-s`} value={k} className="sr" checked={shop.surface === k} onChange={() => setShop({ surface: k })} />
              <span><span className="sr">{d.selector[k]}</span></span>
            </label>
          ))}
        </fieldset>
        <p className="note-r pick-note">{d.ui.render}</p>
      </div>

      <div className="pick-panel">
        <header>
          <H className={H === 'h1' ? 'h1' : 'h2'}>
            {d.title}
            {d.ar && <span className="ar" lang="ar" dir="rtl">{d.ar}</span>}
          </H>
          <p className="muted">{d.body}</p>
        </header>

        <fieldset className="opt opt-plant">
          <legend>{d.selector.plant}</legend>
          <div>
            {PLANTS.map((p) => (
              <label key={p} onPointerEnter={() => warm({ plant: p })}>
                <input type="radio" name={`${id}-p`} value={p} className="sr" checked={c.plant === p} onChange={() => set({ plant: p })} />
                <img src={`${SITE.media}/thumb/${p}.webp`} width={160} height={200} alt="" loading="lazy" />
                <span>{d.plants[p].name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="opt opt-casing">
          <legend>{d.selector.casing}</legend>
          <div>
            {CASINGS.map((k) => (
              <label key={k} onPointerEnter={() => warm({ casing: k })}>
                <input type="radio" name={`${id}-c`} value={k} className="sr" checked={c.casing === k} onChange={() => set({ casing: k })} />
                <CasingIcon kind={k} />
                <span>{d.casings[k]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="opt opt-finish" aria-describedby={`${id}-f`}>
          <legend>{d.selector.finish}</legend>
          <div>
            {FINISHES.map((f) => {
              const can = (finishesFor[c.casing].value ?? []).includes(f);
              return (
                <label key={f} data-no={!can || undefined} onPointerEnter={() => can && warm({ finish: f })}>
                  <input type="radio" name={`${id}-f`} value={f} className="sr" checked={ok && c.finish === f} disabled={!can} onChange={() => set({ finish: f })} />
                  <img src={`${SITE.media}/thumb/${f}.webp`} width={120} height={120} alt="" loading="lazy" />
                  <span>{d.finishes[f].name}</span>
                  {!can && <small>{d.selector.onlyRound}</small>}
                </label>
              );
            })}
          </div>
          <p id={`${id}-f`} className={ok ? 'small muted' : 'flag'} role={ok ? undefined : 'alert'}>
            {ok ? d.finishes[c.finish].note : d.selector.review}
          </p>
        </fieldset>

        <div className="sum" aria-live="polite">
          <dl>
            {rows.map((r) => (
              <div key={r.k}>
                <dt>{r.k}</dt>
                <dd>{r.v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="small muted">{d.pets}</p>
        <div className="pick-buy">
          <p>
            <span className="small muted">{d.ui.total}</span>
            <b className="num">{ok ? total : '–'}</b>
            <span className="small muted pick-pn">{review.prices ? d.ui.sample : d.ui.priceNote}</span>
          </p>
          <button type="button" className="btn" onClick={add} aria-disabled={!ok}>
            {ok ? d.ui.add : d.selector.pickFinish}
          </button>
        </div>
        <p ref={status} className="done-line" role="status" key={added}>
          {added > 0 && (
            <>
              {d.ui.added} <Link className="link" href={href(lang, 'list')}>{d.ui.viewList}</Link>
            </>
          )}
        </p>
        {!visible(tabletop.contents) && <p className="flag">{d.ui.open}</p>}
      </div>
    </section>
  );
}
