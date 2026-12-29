'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Dictionary } from '@/dictionaries';
import { CROPS, check, configCode, configImage, comboOk, gardens, samplePrice, supply, type ListItem } from '@/lib/catalogue';
import { comma, listed, money, stop } from '@/lib/format';
import { href, type Locale } from '@/lib/i18n';
import { useReview } from '@/lib/review';
import { patchItem, removeItem, setShop, useShop } from '@/lib/shop';
import { SITE } from '@/lib/site';
import EnquiryForm from '../forms/EnquiryForm';

type D = { list: Dictionary['list']; ui: Dictionary['ui']; cat: Dictionary['cat']; form: Dictionary['form']; selector: Dictionary['selector']; nav: Dictionary['nav'] };

function describe(it: ListItem, d: D, lang: Locale) {
  if (it.kind === 'tabletop') {
    const c = it.config;
    return { name: d.cat.plants[c.plant].name, sub: `${d.cat.casings[c.casing]}${comma(lang)}${d.cat.finishes[c.finish].name}`, code: configCode(c), img: `${SITE.media}/selector/${configImage(comboOk(c) ? c : { ...c, finish: 'lime' })}-600.webp`, edit: 'tabletop#choose' };
  }
  if (it.kind === 'garden') {
    const s = listed(CROPS.filter((c) => it.starters[c]).map((c) => `${d.cat.crops[c]} ${it.starters[c]}`), lang);
    return { name: d.cat.systems[it.garden], sub: s ? `${d.list.starters}: ${s}` : d.list.noStarters, code: gardens[it.garden].code, img: `${SITE.media}/thumb/${it.garden}.webp`, edit: `gardens/${it.garden.slice(1)}#starters` };
  }
  const s = supply(it.sku);
  return { name: d.cat.supplies[it.sku] ?? it.sku, sub: `${s ? d.cat.formats[s.image] + stop(lang) : ''}${d.list.forSystem}: ${d.cat.systems[it.system]}`, code: it.sku, img: `${SITE.media}/supplies/${s?.image ?? 'pods'}-480.webp`, edit: `supplies/${s?.category ?? ''}` };
}

export default function ListView({ lang, d }: { lang: Locale; d: D }) {
  const shop = useShop();
  const review = useReview();
  const [sent, setSent] = useState(false);
  const bad = shop.list.some((it) => check(it));

  if (!shop.list.length && !sent)
    return (
      <div className="empty">
        <p className="h3">{d.list.empty}</p>
        <p className="lead">{d.list.emptyBody}</p>
        <div className="acts">
          <Link className="btn" href={href(lang, 'tabletop')}>{d.nav.tabletop}</Link>
          <Link className="link" href={href(lang, 'supplies')}>{d.nav.supplies}</Link>
        </div>
      </div>
    );

  return (
    <div className="list grid">
      {!sent && (
        <ul className="list-items">
          {shop.list.map((it) => {
            const x = describe(it, d, lang);
            const p = check(it);
            return (
              <li key={it.id} data-bad={!!p || undefined}>
                <div className="item-pic"><img src={x.img} alt="" width={480} height={480} /></div>
                <div className="list-what">
                  <h2 className="h4">{x.name}</h2>
                  <p className="muted">{x.sub}</p>
                  <p className="small muted code">{x.code}</p>
                  {p && <p className="flag">{d.list.problems[p]}</p>}
                  {it.kind === 'tabletop' && (
                    <div className="list-gift">
                      <label className="check">
                        <input type="checkbox" checked={it.gift} onChange={(e) => patchItem(it.id, { gift: e.target.checked })} />
                        <span>{d.selector.gift}</span>
                      </label>
                      {it.gift && (
                        <label className="f">
                          <span>{d.selector.note} <span className="muted">({d.ui.optional})</span></span>
                          <textarea rows={2} maxLength={300} value={it.note} onChange={(e) => patchItem(it.id, { note: e.target.value })} />
                          <span className="small muted">{d.selector.noteHint}</span>
                        </label>
                      )}
                    </div>
                  )}
                </div>
                <div className="list-end">
                  <b className="num">{review.prices ? money(samplePrice(it), lang) : d.ui.onRequest}</b>
                  <span className="stepper">
                    <button type="button" aria-label={`${d.ui.less}: ${x.name}`} aria-disabled={it.qty < 2} onClick={() => it.qty > 1 && patchItem(it.id, { qty: it.qty - 1 })}>−</button>
                    <output className="num" aria-label={d.ui.quantity}>{it.qty}</output>
                    <button type="button" aria-label={`${d.ui.more}: ${x.name}`} aria-disabled={it.qty > 98} onClick={() => it.qty < 99 && patchItem(it.id, { qty: it.qty + 1 })}>+</button>
                  </span>
                  <span className="list-acts small">
                    <Link className="link" href={href(lang, x.edit)}>{d.list.edit}</Link>
                    <button type="button" className="link" onClick={() => removeItem(it.id)} aria-label={`${d.ui.remove}: ${x.name}`}>{d.ui.remove}</button>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="list-send">
        {!sent && (
          <>
            {review.prices && <p className="list-total"><span>{d.ui.total}</span> <b className="h3 num">{money(shop.list.reduce((a, b) => a + samplePrice(b), 0), lang)}</b> <span className="small muted">{d.ui.sample}</span></p>}
            <p className="note-line">{d.list.note}</p>
            <h2 className="h3">{d.list.formTitle}</h2>
          </>
        )}
        <EnquiryForm
          lang={lang}
          kind="order"
          d={{ ...d.form, doneTitle: d.list.doneTitle }}
          words={{ optional: d.ui.optional, regions: d.cat.regions, systems: d.cat.systems }}
          items={shop.list}
          submit={d.list.send}
          blocked={bad ? d.list.blocked : undefined}
          onSent={(ref) => {
            setSent(true);
            setShop((s) => ({ last: { ref, at: new Date().toISOString(), items: s.list }, list: [] }));
          }}
          done={(ref) => (
            <>
              <p className="ref code">{ref}</p>
              <p className="lead">{d.list.doneBody}</p>
              <p>{d.list.doneChange} <Link className="link" href={href(lang, 'contact')}>{d.nav.contact}</Link></p>
              <p className="h4 sent-next">{d.list.doneNext}</p>
              <div className="acts">
                <Link className="link" href={href(lang, 'support/tabletop')}>{d.nav.guideTabletop}</Link>
                <Link className="link" href={href(lang, 'support/gardens')}>{d.nav.guideGardens}</Link>
              </div>
            </>
          )}
        />
      </div>
    </div>
  );
}
