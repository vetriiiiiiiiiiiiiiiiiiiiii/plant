'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import type { Dictionary } from '@/dictionaries';
import { advise, type What, type Where } from '@/lib/catalogue';
import { earlyAnswers } from '@/lib/early';
import { href, type Locale } from '@/lib/i18n';
import { setShop } from '@/lib/shop';
import { track } from '@/lib/track';

/** Two questions, one reasoned answer. "Neither" is a real answer. */
export default function Finder({ lang, d, systems }: { lang: Locale; d: Dictionary['compare']; systems: Dictionary['cat']['systems'] }) {
  const id = useId();
  const [where, setWhere] = useState<Where>();
  const [what, setWhat] = useState<What>();
  const a = where && what ? advise(where, what) : null;
  const say = (w?: Where, t?: What) => {
    if (!w || !t) return;
    const r = advise(w, t);
    track('model_compare', { reason: r.reason });
    if (r.pick) setShop({ model: r.pick });
  };
  const root = useRef<HTMLDivElement>(null);
  // answers given before the page was ready still count
  useEffect(() => {
    const e = earlyAnswers(root.current);
    const w = e[`${id}-w`] as Where | undefined;
    const t = e[`${id}-t`] as What | undefined;
    if (w) setWhere(w);
    if (t) setWhat(t);
    say(w, t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="finder grid" id="finder" ref={root}>
      <fieldset className="ask">
        <legend className="h3">{d.whereQ}</legend>
        {(Object.keys(d.where) as Where[]).map((k) => (
          <label key={k}>
            <input type="radio" name={`${id}-w`} value={k} checked={where === k} onChange={() => (setWhere(k), say(k, what))} />
            <span>{d.where[k]}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="ask">
        <legend className="h3">{d.whatQ}</legend>
        {(Object.keys(d.what) as What[]).map((k) => (
          <label key={k}>
            <input type="radio" name={`${id}-t`} value={k} checked={what === k} onChange={() => (setWhat(k), say(where, k))} />
            <span>{d.what[k]}</span>
          </label>
        ))}
      </fieldset>
      <div className="answer" role="status" data-on={!!a}>
        <h2 className="h3">{d.answer}</h2>
        <p className="lead">{a ? d.reasons[a.reason] : d.pending}</p>
        {a && (
          <div className="acts">
            {a.pick ? (
              <Link className="btn" href={href(lang, a.pick)}>{systems[a.pick]}</Link>
            ) : (
              <Link className="btn" href={href(lang, 'contact?about=c08')}>{d.talk}</Link>
            )}
            {(a.reason === 'deskSalad' || a.reason === 'smallSalad') && <Link className="link" href={href(lang, 'c03')}>{systems.c03}</Link>}
            {a.reason === 'homeHerbs' && <Link className="link" href={href(lang, 'c08')}>{systems.c08}</Link>}
          </div>
        )}
      </div>
    </div>
  );
}
