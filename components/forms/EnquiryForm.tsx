'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import type { Dictionary } from '@/dictionaries';
import { FORMS, clean, validate, type Code, type Errors, type Kind, type Spec, type Values } from '@/lib/enquiry';
import { EMIRATES, GOVERNORATES, isEmirate, type ListItem } from '@/lib/catalogue';
import { earlyAnswers } from '@/lib/early';
import { href, type Locale } from '@/lib/i18n';
import { track } from '@/lib/track';

type F = Dictionary['form'];
type Props = {
  lang: Locale;
  kind: Kind;
  d: F;
  words: { optional: string; regions: Dictionary['cat']['regions']; systems: Dictionary['cat']['systems'] };
  initial?: Values;
  items?: ListItem[];
  submit?: string;
  blocked?: string;
  /** Replaces the plain confirmation. */
  done?: (ref: string) => ReactNode;
  onSent?: (ref: string) => void;
};
type State = 'idle' | 'sending' | 'sent' | 'error';

/** Label and choices for a field. Everything visible comes from the dictionaries. */
function words(kind: Kind, f: Spec, d: F, w: Props['words'], method: string) {
  const choices: Record<string, Record<string, string>> = { method: d.methods, region: w.regions, ask: d.asks, farmSize: d.farmSizes, operation: d.operations, unit: d.units, timeline: d.timelines, system: w.systems, model: d.models };
  const label = f.name === 'contact' ? d.contact[(method as keyof F['contact']) || 'whatsapp'] : f.name === 'city' && kind === 'corporate' ? d.cityDelivery : (d as unknown as Record<string, string>)[f.name];
  return { label, choices: choices[f.name] ?? {} };
}

/**
 * One form for every kind of request. Answers stay on screen after a failure,
 * and a half-written form survives a language change in the same tab.
 */
export default function EnquiryForm({ lang, kind, d, words: w, initial = {}, items, submit, blocked, done, onSent }: Props) {
  const id = useId();
  const key = `mt-form-${kind}`;
  const [v, setV] = useState<Values>({ method: 'whatsapp', ...initial });
  const [consent, setConsent] = useState(false);
  const [remind, setRemind] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<State>('idle');
  const [fail, setFail] = useState<keyof F['errors'] | null>(null);
  const [ref, setRef] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const alert = useRef<HTMLParagraphElement>(null);
  const ok = useRef<HTMLHeadingElement>(null);
  const trap = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let saved: Values = {};
    try {
      saved = JSON.parse(sessionStorage.getItem(key) ?? 'null') ?? {};
    } catch {
      /* nothing saved */
    }
    // anything typed or ticked before the page was ready still counts
    const { 'consent:on': agreed, 'reminders:on': wants, website: _, ...early } = earlyAnswers(form.current);
    if (agreed) setConsent(true);
    if (wants) setRemind(true);
    setV((x) => ({ ...x, ...saved, ...Object.fromEntries(Object.entries(initial).filter(([, a]) => a)), ...early }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // links elsewhere on the page may fill in an answer, for example the farm size
  useEffect(() => {
    const on = (e: Event) => setV((x) => ({ ...x, ...(e as CustomEvent<Values>).detail }));
    addEventListener(`mt:fill-${kind}`, on);
    return () => removeEventListener(`mt:fill-${kind}`, on);
  }, [kind]);

  const set = (name: string, value: string) => {
    const next = { ...v, [name]: value };
    setV(next);
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    if (errors[name] || (name === 'method' && errors.contact)) {
      const fresh = validate(kind, clean(kind, next), consent);
      setErrors((e) => {
        const c = { ...e };
        for (const n of name === 'method' ? ['method', 'contact'] : [name]) fresh[n] ? (c[n] = fresh[n]) : delete c[n];
        return c;
      });
    }
  };

  const focusFirst = (e: Errors) =>
    requestAnimationFrame(() => {
      const names = [...FORMS[kind].map((f) => f.name), 'consent'];
      const first = names.find((n) => e[n]);
      const el = first ? form.current?.querySelector<HTMLElement>(`[name="${first}"]`) : null;
      el?.closest('details')?.setAttribute('open', '');
      el?.focus();
    });

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === 'sending' || blocked) return;
    const values = clean(kind, v);
    const bad = validate(kind, values, consent);
    setErrors(bad);
    if (Object.keys(bad).length) {
      setFail(null);
      setState('idle');
      return focusFirst(bad);
    }
    setState('sending');
    setFail(null);
    let why: keyof F['errors'] = navigator.onLine === false ? 'offline' : 'server';
    try {
      const sim = (window as unknown as { __mtSimulate?: string }).__mtSimulate;
      const r = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(sim ? { 'x-mt-simulate': sim } : {}) },
        body: JSON.stringify({ kind, locale: lang, values, items, consent, consentText: d.consent, reminders: remind, website: trap.current?.value ?? '' }),
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; ref?: string; error?: string; fields?: Errors };
      if (r.ok && j.ok && j.ref) {
        try {
          sessionStorage.removeItem(key);
        } catch {
          /* ignore */
        }
        track('enquiry_sent', { kind });
        setRef(j.ref);
        setState('sent');
        onSent?.(j.ref);
        requestAnimationFrame(() => ok.current?.focus());
        return;
      }
      if (j.fields) {
        setErrors(j.fields);
        setState('idle');
        return focusFirst(j.fields);
      }
      if (j.error && j.error in d.errors) why = j.error as keyof F['errors'];
    } catch {
      why = navigator.onLine === false ? 'offline' : 'server';
    }
    setFail(why);
    setState('error');
    requestAnimationFrame(() => alert.current?.focus());
  };

  if (state === 'sent')
    return (
      <div className="sent">
        <h3 className="h3" tabIndex={-1} ref={ok}>{d.doneTitle}</h3>
        {done ? done(ref) : (
          <>
            <p>{d.doneBody}</p>
            <p className="ref code">{ref}</p>
            <button type="button" className="link" onClick={() => (setState('idle'), setV({ method: 'whatsapp', ...initial }), setConsent(false))}>{d.again}</button>
          </>
        )}
      </div>
    );

  const err = (n: string) => errors[n] && <p className="err" id={`${id}-${n}-e`}>{d.errors[errors[n] as Code]}</p>;
  const field = (f: Spec) => {
    const { label, choices } = words(kind, f, d, w, v.method);
    const fid = `${id}-${f.name}`;
    const a11y = { 'aria-invalid': errors[f.name] ? true : undefined, 'aria-describedby': errors[f.name] ? `${fid}-e` : undefined, 'aria-required': f.required || undefined };
    const opt = !f.required && !f.extra && <span className="muted"> ({w.optional})</span>;
    if (f.type === 'radio')
      return (
        <fieldset key={f.name} className="f f-radio">
          <legend>{label}{opt}</legend>
          <div>
            {f.options!.map((o) => (
              <label key={o}>
                <input type="radio" name={f.name} value={o} checked={v[f.name] === o} onChange={() => set(f.name, o)} {...a11y} />
                <span>{choices[o]}</span>
              </label>
            ))}
          </div>
          {err(f.name)}
        </fieldset>
      );
    const common = { id: fid, name: f.name, value: v[f.name] ?? '', ...a11y };
    return (
      <div key={f.name} className={`f ${f.half ? 'f-half' : ''}`}>
        <label htmlFor={fid}>{label}{opt}</label>
        {f.type === 'textarea' ? (
          <textarea {...common} rows={4} onChange={(e) => set(f.name, e.target.value)} />
        ) : f.type === 'select' ? (
          <select {...common} onChange={(e) => set(f.name, e.target.value)}>
            <option value="">{d.choose}</option>
            {f.name === 'region'
              ? ([[w.regions.oman, GOVERNORATES], [w.regions.uae, EMIRATES]] as const).map(([land, list]) => (
                  <optgroup key={land} label={land}>{list.map((o) => <option key={o} value={o}>{choices[o]}</option>)}</optgroup>
                ))
              : f.options!.map((o) => <option key={o} value={o}>{choices[o]}</option>)}
          </select>
        ) : (
          <input
            {...common}
            type={f.type === 'date' ? 'date' : f.type === 'contact' ? (v.method === 'email' ? 'email' : 'tel') : 'text'}
            inputMode={f.type === 'number' ? 'decimal' : undefined}
            autoComplete={f.type === 'contact' ? (v.method === 'email' ? 'email' : 'tel') : f.auto}
            dir={f.type === 'contact' ? 'ltr' : undefined}
            onChange={(e) => set(f.name, e.target.value)}
          />
        )}
        {f.name === 'region' && <p className="small muted f-note" role="status">{isEmirate(v.region ?? '') ? d.uaeNote : ''}</p>}
        {err(f.name)}
      </div>
    );
  };
  const main = FORMS[kind].filter((f) => !f.extra && f.type !== 'hidden');
  const extra = FORMS[kind].filter((f) => f.extra);

  return (
    <form ref={form} className="form" onSubmit={send} noValidate aria-busy={state === 'sending'}>
      <div className="f-grid">{main.map(field)}</div>
      {extra.length > 0 && (
        <details className="f-more">
          <summary>{d.more}</summary>
          <div className="f-grid">{extra.map(field)}</div>
        </details>
      )}
      <div className="f f-check">
        <label>
          <input type="checkbox" name="consent" checked={consent} aria-invalid={errors.consent ? true : undefined} aria-describedby={errors.consent ? `${id}-consent-e` : undefined} onChange={(e) => (setConsent(e.target.checked), e.target.checked && setErrors(({ consent: _, ...r }) => r))} />
          <span>
            {d.consent} <Link className="link" href={href(lang, 'privacy')} target="_blank">{d.consentLink}</Link>
          </span>
        </label>
        {err('consent')}
        {(kind === 'order' || kind === 'support') && (
          <label>
            <input type="checkbox" name="reminders" checked={remind} onChange={(e) => setRemind(e.target.checked)} />
            <span>{d.reminders}</span>
          </label>
        )}
      </div>
      <div className="trap" aria-hidden="true">
        <label>Website<input ref={trap} type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <p ref={alert} className="flag form-alert" role="alert" tabIndex={-1} hidden={!fail && !Object.keys(errors).length}>
        {fail ? d.errors[fail] : Object.keys(errors).length ? d.errors.summary : ''}
      </p>
      {blocked && <p className="flag">{blocked}</p>}
      <button type="submit" className="btn" aria-disabled={state === 'sending' || !!blocked}>
        {state === 'sending' ? d.sending : state === 'error' ? d.retry : (submit ?? d.submit)}
      </button>
    </form>
  );
}
