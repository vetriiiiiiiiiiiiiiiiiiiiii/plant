'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import type { Dictionary } from '@/dictionaries';
import { CROPS, countCrops, coloursOf, cropFit, deviceCode, emptyPlan, planned, presets, samplePrice, type Colour, type Crop, type Plan as P, type PresetKey, type System } from '@/lib/catalogue';
import { earlyAnswers } from '@/lib/early';
import { fill, listed, money } from '@/lib/format';
import { href, type Locale } from '@/lib/i18n';
import { useReview } from '@/lib/review';
import { addItem, carryPlan, setShop, useShop } from '@/lib/shop';
import { track } from '@/lib/track';
import Pause from '../world/Pause';
import Still from '../world/Still';
import { useWorld } from '../world/use';
import Plan, { CropPic } from './Plan';

export type ChooserWords = { chooser: Dictionary['chooser']; product: Pick<Dictionary['product'], 'switch' | 'movedTitle' | 'movedKept' | 'movedReview' | 'why' | 'dismiss'>; crops: Dictionary['cat']['crops']; colours: Dictionary['cat']['colours']; systems: Dictionary['cat']['systems']; ui: Dictionary['ui'] };
type Props = { lang: Locale; model: System; d: ChooserWords; title: string; body: string; ar?: string; gift?: boolean; as?: 'h1' | 'h2'; switcher?: boolean; more?: { href: string; text: string } };

/** The other product, taking the chosen plants along. */
export function ModelSwitch({ lang, model, d }: { lang: Locale; model: System; d: Pick<ChooserWords, 'product' | 'systems'> }) {
  return (
    <nav className="seg" aria-label={d.product.switch}>
      {(['c03', 'c08'] as const).map((m) => (
        <Link
          key={m}
          href={href(lang, m)}
          aria-current={m === model ? 'page' : undefined}
          onClick={() => {
            if (m === model) return;
            carryPlan(model, m);
            track('model_compare', { to: m });
          }}
        >
          {d.systems[m]}
        </Link>
      ))}
    </nav>
  );
}

/** Choose a plant for every position and see the product grow it. */
export default function Chooser({ lang, model, d, title, body, ar, gift = false, as: H = 'h2', switcher, more }: Props) {
  const shop = useShop();
  const review = useReview();
  const id = useId();
  const c = d.chooser;
  const plan = shop.plans[model];
  const colours = coloursOf(model);
  const colour: Colour = colours.includes(shop.colour as never) ? shop.colour : 'white';
  const [at, setAt] = useState(0);
  const [look, setLook] = useState({ evening: false, seeds: false, lift: false });
  const [added, setAdded] = useState(0);
  const root = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const { live, paused, pause } = useWorld(view, model, { crops: plan, black: colour === 'black', evening: look.evening, seeds: look.seeds, lift: look.lift ? at : null });

  // whatever was tapped before the page was ready still counts
  useEffect(() => {
    const e = earlyAnswers(root.current), place = Number(e[`${id}-at`] ?? 0), crop = e[`${id}-p`];
    if (place) setAt(place);
    if (e[`${id}-k`]) setShop({ colour: e[`${id}-k`] as Colour });
    if (crop) setShop((s) => ({ plans: { ...s.plans, [model]: s.plans[model].map((x, i) => (i === place ? (crop === 'open' ? null : (crop as Crop)) : x)) }, chosen: { ...s.chosen, [model]: true } }));
    setShop({ model });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // in the evening the menu needs a ground of its own
  useEffect(() => { dispatchEvent(new Event('mt:scene')); }, [look.evening]);

  const n = { model: d.systems[model] };
  const Sub = H === 'h1' ? 'h2' : 'h3';
  const set = (next: P) => {
    track('config_start', { model }, `plan-${model}`);
    setAdded(0);
    setShop((s) => ({ plans: { ...s.plans, [model]: next }, chosen: { ...s.chosen, [model]: true }, moved: null }));
  };
  const put = (crop: Crop | null) => set(plan.map((x, i) => (i === at ? crop : x)));
  const own = plan[at];
  const list = listed(countCrops(plan).map(([k, q]) => `${d.crops[k]}\u00a0${q}`), lang);
  const label = fill(c.pictureLabel, { ...n, plants: list || c.none });
  const name = (i: number, crop: Crop | null) => `${fill(c.position, { n: i + 1 })}: ${crop ? d.crops[crop] : c.open}`;
  const mixes = Object.entries(presets[model]) as [PresetKey, P][];
  const moved = shop.moved?.to === model && shop.moved.review.removed.length ? shop.moved.review : null;
  // without motion: the picture that comes closest to the choice
  const main = plan.find(Boolean) ?? null;
  const still = model === 'c08' ? `c08-${colour}` : main ? `c03-${main}` : 'c03-start';
  const item = { kind: 'device' as const, model, colour, plan, qty: 1, gift, note: '' };

  return (
    <section ref={root} className="pick" id="choose">
      <div ref={view} className="pick-view" data-bleed={H === 'h1' && !look.evening ? '0.01' : undefined} role="img" aria-label={label} suppressHydrationWarning>
        <Still name={still} start={`${model}-start`} alt="" mid first={H === 'h1'} />
        <canvas aria-hidden="true" />
        <Pause d={{ ...d.ui, render: d.ui.render }} live={live} paused={paused} onClick={pause} />
      </div>

      <div className="pick-panel">
        <header>
          {switcher && <ModelSwitch lang={lang} model={model} d={d} />}
          <H className={H === 'h1' ? 'h1' : 'h2'}>
            {title}
            {ar && <span className="ar" lang="ar" dir="rtl">{ar}</span>}
          </H>
          <p className="lead">{body}</p>
        </header>

        {moved && (
          <div className="moved" role="status">
            <p className="h4">{d.product.movedTitle}</p>
            <dl>
              <div>
                <dt>{d.product.movedKept}</dt>
                <dd>{listed(countCrops(moved.kept).map(([k, q]) => `${d.crops[k]} ${q}`), lang) || '–'}</dd>
              </div>
              <div>
                <dt>{d.product.movedReview}</dt>
                <dd>{moved.removed.map((r, i) => <span key={i} className="flag">{`${d.crops[r.crop]} ${r.n}: ${fill(d.product.why[r.why], n)}`}</span>)}</dd>
              </div>
            </dl>
            <button type="button" className="link" onClick={() => setShop({ moved: null })}>{d.product.dismiss}</button>
          </div>
        )}

        <div className="pick-where">
          <Sub className="h4">{c.where}</Sub>
          <p className="muted">{c.pick}</p>
          <Plan model={model} plan={plan} colour={colour} active={at} onPick={setAt} name={`${id}-at`} say={name} label={c.where} />
        </div>

        <fieldset className="pick-what">
          <legend>{fill(c.plant, { n: at + 1 })}</legend>
          <div className="pick-crops">
            {CROPS.map((k) => {
              const fit = cropFit[k][model] === 'yes';
              return (
                <label key={k} data-no={!fit || undefined}>
                  <input type="radio" className="sr" name={`${id}-p`} value={k} checked={own === k} disabled={!fit} onChange={() => put(k)} />
                  <CropPic crop={k} size={88} />
                  <span>{d.crops[k]}</span>
                  {!fit && <small>{fill(c.unknown, n)}</small>}
                </label>
              );
            })}
          </div>
          <p className="pick-also">
            <label className="chip">
              <input type="radio" className="sr" name={`${id}-p`} value="open" checked={!own} onChange={() => put(null)} />
              <span>{c.open}</span>
            </label>
            {own && plan.some((x) => x !== own) && <button type="button" className="chip" onClick={() => set(emptyPlan(model).map(() => own))}>{c.everywhere}</button>}
          </p>
        </fieldset>

        <div className="presets" role="group" aria-label={c.mix}>
          <p className="small muted">{c.mix}</p>
          {mixes.map(([k, p]) => <button key={k} type="button" className="chip" aria-pressed={JSON.stringify(p) === JSON.stringify(plan)} onClick={() => set(p)}>{c.presets[k]}</button>)}
        </div>

        {colours.length > 1 && (
          <fieldset className="opt-colour">
            <legend className="h4">{c.colour}</legend>
            {colours.map((k) => (
              <label key={k} className="chip">
                <input type="radio" name={`${id}-k`} value={k} className="sr" checked={colour === k} onChange={() => { setAdded(0); setShop({ colour: k }); }} />
                <span><i data-k={k} aria-hidden="true" />{d.colours[k]}</span>
              </label>
            ))}
          </fieldset>
        )}

        {/* only for the moving view; there from the start, so nothing jumps when that begins */}
        <div className="presets pick-look needs-motion" role="group" aria-label={c.view}>
          <p className="small muted">{c.view}</p>
          <button type="button" className="chip" aria-pressed={look.evening} onClick={() => setLook({ ...look, evening: !look.evening })}>{c.evening}</button>
          <button type="button" className="chip" aria-pressed={look.seeds} onClick={() => setLook({ ...look, seeds: !look.seeds })}>{c.seedlings}</button>
          <button type="button" className="chip" aria-pressed={look.lift} onClick={() => setLook({ ...look, lift: !look.lift })}>{c.roots}</button>
        </div>

        <div className="sum" aria-live="polite">
          <dl>
            <div><dt>{c.sum}</dt><dd>{list || c.none}{colours.length > 1 && `. ${d.colours[colour]}`}</dd></div>
            <div><dt>{c.seeds}</dt><dd>{c.seedsValue}</dd></div>
            <div><dt>{c.availability}</dt><dd>{c.availabilityValue}</dd></div>
            <div><dt>{c.code}</dt><dd><span className="code">{deviceCode(model, colour)}</span></dd></div>
          </dl>
        </div>

        <div className="pick-buy">
          <p>
            <span className="small muted">{d.ui.total}</span>
            <b className="num">{review.prices ? money(samplePrice({ id: '', ...item }), lang) : d.ui.onRequest}</b>
            <span className="small muted pick-pn">{review.prices ? d.ui.sample : d.ui.priceNote}</span>
          </p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              addItem(item);
              track('product_select', { code: deviceCode(model, colour), plants: planned(plan) });
              setAdded((x) => x + 1);
            }}
          >
            {d.ui.add}
          </button>
        </div>
        <p className="done-line" role="status" key={added}>
          {added > 0 ? <>{d.ui.added} <Link className="link" href={href(lang, 'list')}>{d.ui.viewList}</Link></> : more && <Link className="link" href={more.href}>{more.text}</Link>}
        </p>
      </div>
    </section>
  );
}
