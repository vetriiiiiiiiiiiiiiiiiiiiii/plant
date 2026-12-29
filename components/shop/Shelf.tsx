'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { Dictionary } from '@/dictionaries';
import { CATEGORIES, CROPS, SAMPLE_PRICES, SYSTEMS, check, isSystem, shopItems, supply, visible, type Category, type Supply, type System } from '@/lib/catalogue';
import { earlyAnswers } from '@/lib/early';
import { comma, listed, money } from '@/lib/format';
import { href, type Locale } from '@/lib/i18n';
import { useReview } from '@/lib/review';
import { addItem, setShop, useShop } from '@/lib/shop';
import { SITE } from '@/lib/site';
import { track } from '@/lib/track';
import AddSupply from './AddButton';

type D = { shop: Dictionary['shop']; ui: Dictionary['ui']; cat: Pick<Dictionary['cat'], 'systems' | 'categories' | 'formats' | 'supplies' | 'units' | 'crops'>; nav: Pick<Dictionary['nav'], 'chooseSystem' | 'browseAll'> };

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u064b-\u065f\u0300-\u036f]/g, '').replace(/[أإآ]/g, 'ا').replace(/ی/g, 'ي').replace(/ک/g, 'ك').trim();

function Row({ s, lang, d, mine }: { s: Supply; lang: Locale; d: D; mine: System[] }) {
  const review = useReview();
  const fit = SYSTEMS.filter((x) => s.fits[x] === 'yes');
  const maybe = SYSTEMS.filter((x) => s.fits[x] === 'unknown');
  const options = mine.length ? fit.filter((x) => mine.includes(x)) : fit;
  const [pick, setPick] = useState<System>();
  const sys = pick && options.includes(pick) ? pick : options[0];
  const name = d.cat.supplies[s.sku];
  const foodKnown = visible(s.hasFood);
  const asks = maybe.filter((x) => !mine.length || mine.includes(x));
  return (
    <li id={s.sku} className="item">
      <div className="item-pic"><img src={`${SITE.media}/supplies/${s.image}-480.webp`} width={480} height={480} alt="" loading="lazy" /></div>
      <div className="item-what">
        <h2 className="h4">{name}</h2>
        <p className="muted">{d.cat.formats[s.image]}{comma(lang)}<span className="num">{s.pack.value}</span> {d.cat.units[s.image]}</p>
        {s.mix && <p className="small">{listed(CROPS.filter((c) => s.mix![c]).map((c) => `${d.cat.crops[c]}\u00a0${s.mix![c]}`), lang)}</p>}
        {s.needs && <p className="small">{d.shop.needs}: <a className="link" href={`${href(lang, 'supplies/pods')}#${s.needs}`}>{d.cat.supplies[s.needs]}</a></p>}
        <p className="small muted code">{s.sku}</p>
      </div>
      <dl className="item-facts small">
        <div><dt>{d.shop.seedsIn}</dt><dd><span className={s.hasSeeds ? 'st st-yes' : 'st st-no'}>{s.hasSeeds ? d.ui.yes : d.ui.no}</span></dd></div>
        <div><dt>{d.shop.foodIn}</dt><dd><span className={foodKnown ? (s.hasFood.value ? 'st st-yes' : 'st st-no') : 'st'}>{foodKnown ? (s.hasFood.value ? d.ui.yes : d.ui.no) : d.ui.open}</span></dd></div>
        <div><dt>{d.shop.fits}</dt><dd>{fit.length ? fit.map((x) => <span key={x} className="st st-plan">{d.cat.systems[x]}</span>) : <span className="st">{d.ui.open}</span>}</dd></div>
      </dl>
      <div className="item-buy">
        <p><b className="num">{review.prices ? money(SAMPLE_PRICES[s.sku], lang) : d.ui.onRequest}</b></p>
        {options.length > 1 && (
          <div className="seg seg-s" role="group" aria-label={d.shop.forSystem}>
            {options.map((x) => <button key={x} type="button" aria-pressed={x === sys} onClick={() => setPick(x)}>{d.cat.systems[x]}</button>)}
          </div>
        )}
        {sys && <AddSupply lang={lang} sku={s.sku} system={sys} t={{ add: d.ui.add, added: d.ui.added, view: d.ui.viewList, name: `${name}, ${d.cat.systems[sys]}` }} />}
        {asks.length > 0 && (mine.length > 0 || !sys) && (
          <p className="small flag">
            {listed(asks.map((x) => d.cat.systems[x]), lang)}: {d.shop.unknownFit} <Link className="link" href={href(lang, 'contact?about=garden')}>{d.shop.askFit}</Link>
          </p>
        )}
      </div>
    </li>
  );
}

/** One shelf for every supply. Choose systems you own, or browse everything. */
export default function Shelf({ lang, d, category }: { lang: Locale; d: D; category?: Category }) {
  const shop = useShop();
  const mine = shop.systems;
  const [q, setQ] = useState('');
  const [skipped, setSkipped] = useState<string[] | null>(null);

  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const f = new URLSearchParams(location.search).get('for');
    if (isSystem(f)) setShop({ systems: [f] });
    // typed or ticked before the page was ready
    const e = earlyAnswers(root.current);
    if (e.q) setQ(e.q);
    const ticked = SYSTEMS.filter((s) => e[`mine:${s}`]);
    if (ticked.length) setShop((s) => ({ systems: [...new Set([...s.systems, ...ticked])] }));
  }, []);
  useEffect(() => {
    if (q.length < 2) return;
    const t = setTimeout(() => track('supply_search', { length: q.length }), 800);
    return () => clearTimeout(t);
  }, [q]);

  const items = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    return shopItems().filter((s) => {
      if (category && s.category !== category) return false;
      if (mine.length && mine.every((m) => s.fits[m] === 'no')) return false;
      const text = norm([s.sku, d.cat.supplies[s.sku], d.cat.formats[s.image], d.cat.categories[s.category].name, ...CROPS.filter((c) => s.mix?.[c] || s.crop === c).map((c) => d.cat.crops[c])].join(' '));
      return words.every((w) => text.includes(w));
    });
  }, [q, category, mine, d]);

  const flip = (s: System) => setShop({ systems: mine.includes(s) ? mine.filter((x) => x !== s) : [...mine, s] });
  const again = () => {
    const left: string[] = [];
    shop.last!.items.forEach((it) => {
      if (check(it)) left.push(it.kind === 'supply' ? (d.cat.supplies[it.sku] ?? it.sku) : d.cat.systems[it.kind === 'garden' ? it.garden : 'tabletop']);
      else addItem({ ...it, id: undefined } as never);
    });
    track('repeat_order', { items: shop.last!.items.length });
    setSkipped(left);
  };

  return (
    <div className="shelfp" ref={root}>
      {shop.last && (
        <aside className="again">
          <h2 className="h4">{d.shop.againTitle}</h2>
          <p>{d.shop.againBody} <span className="code">{shop.last.ref}</span></p>
          <button type="button" className="btn btn-2" onClick={again}>{d.shop.againCta}</button>
          <p role="status" className="small">
            {skipped && (<>{d.shop.againDone} <Link className="link" href={href(lang, 'list')}>{d.ui.viewList}</Link>{skipped.length > 0 && <span className="flag"> {d.shop.againSkipped} {listed(skipped, lang)}</span>}</>)}
          </p>
        </aside>
      )}
      <div className="filters">
        <fieldset className="mine">
          <legend className="h4">{d.nav.chooseSystem}</legend>
          <p className="small muted">{d.shop.systemsHint}</p>
          <div>
            {SYSTEMS.map((s) => (
              <label key={s} className="chip">
                <input type="checkbox" name="mine" value={s} className="sr" checked={mine.includes(s)} onChange={() => flip(s)} />
                <span>{d.cat.systems[s]}</span>
              </label>
            ))}
            {mine.length > 0 && <button type="button" className="link" onClick={() => setShop({ systems: [] })}>{d.nav.browseAll}</button>}
          </div>
        </fieldset>
        <label className="search">
          <span className="h4">{d.shop.search}</span>
          <input type="search" name="q" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>
      <nav className="cats" aria-label={d.shop.category}>
        <Link href={href(lang, 'supplies')} aria-current={!category ? 'page' : undefined}>{d.shop.all}</Link>
        {CATEGORIES.map((c) => (
          <Link key={c} href={href(lang, `supplies/${c}`)} aria-current={category === c ? 'page' : undefined}>{d.cat.categories[c].name}</Link>
        ))}
      </nav>
      <p className="sr" role="status">{d.shop.results}: {items.length}</p>
      <ul className="items">{items.map((s) => <Row key={s.sku} s={s} lang={lang} d={d} mine={mine} />)}</ul>
      {!items.length && <p className="lead none">{q ? d.shop.none : d.shop.noneFor}</p>}
    </div>
  );
}
