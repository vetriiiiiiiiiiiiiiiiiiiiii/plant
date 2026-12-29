'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Dictionary } from '@/dictionaries';
import { check, coloursOf, countCrops, deviceCode, samplePrice, supply, type ListItem } from '@/lib/catalogue';
import { listed, money, stop } from '@/lib/format';
import { href, type Locale } from '@/lib/i18n';
import { useReview } from '@/lib/review';
import { patchItem, removeItem, setShop, useShop } from '@/lib/shop';
import EnquiryForm from '../forms/EnquiryForm';
import Pic from '../site/Pic';
import Plan from './Plan';

type D = { list: Dictionary['list']; ui: Dictionary['ui']; cat: Dictionary['cat']; form: Dictionary['form']; chooser: Dictionary['chooser']; nav: Dictionary['nav'] };

function describe(it: ListItem, d: D, lang: Locale) {
  if (it.kind === 'device') {
    const own = listed(countCrops(it.plan).map(([c, n]) => `${d.cat.crops[c]}\u00a0${n}`), lang);
    const colour = coloursOf(it.model).length > 1 ? `${d.cat.colours[it.colour]}${stop(lang)}` : '';
    return { name: d.cat.systems[it.model], sub: `${colour}${own ? `${d.list.plants}: ${own}` : d.list.noPlants}`, code: deviceCode(it.model, it.colour), img: '', edit: `${it.model}#choose` };
  }
  const s = supply(it.sku);
  return { name: d.cat.supplies[it.sku] ?? it.sku, sub: `${s ? d.cat.formats[s.image] + stop(lang) : ''}${d.list.forSystem}: ${d.cat.systems[it.system]}`, code: it.sku, img: `item/${s?.image ?? 'sponges'}`, edit: `supplies/${s?.category ?? ''}` };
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
          <Link className="btn" href={href(lang, 'c03')}>{d.nav.c03}</Link>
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
                <div className="item-pic">{it.kind === 'device' ? <Plan model={it.model} plan={it.plan} colour={it.colour} /> : <Pic name={x.img} alt="" sizes="160px" />}</div>
                <div className="list-what">
                  <h2 className="h4">{x.name}</h2>
                  <p className="muted">{x.sub}</p>
                  <p className="small muted code">{x.code}</p>
                  {p && <p className="flag">{d.list.problems[p]}</p>}
                  {it.kind === 'device' && (
                    <div className="list-gift">
                      <label className="check">
                        <input type="checkbox" checked={it.gift} onChange={(e) => patchItem(it.id, { gift: e.target.checked })} />
                        <span>{d.chooser.gift}</span>
                      </label>
                      {it.gift && (
                        <label className="f">
                          <span>{d.chooser.note} <span className="muted">({d.ui.optional})</span></span>
                          <textarea rows={2} maxLength={300} value={it.note} onChange={(e) => patchItem(it.id, { note: e.target.value })} />
                          <span className="small muted">{d.chooser.noteHint}</span>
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
                <Link className="link" href={href(lang, 'support/c03')}>{d.nav.guideC03}</Link>
                <Link className="link" href={href(lang, 'support/c08')}>{d.nav.guideC08}</Link>
              </div>
            </>
          )}
        />
      </div>
    </div>
  );
}
