'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { COUNTRIES, INTERESTS, validate, type EnquiryInput, type FieldErrors } from '@/lib/enquiry';
import type { Dictionary } from '@/dictionaries';
import type { Locale } from '@/lib/i18n';
import { Arrow } from '../graphics/Mark';
import { tick } from '@/lib/sound';

type F = Dictionary['contact']['form'];
const EMPTY: EnquiryInput = { name: '', company: '', email: '', phone: '', country: '', interest: '', message: '' };

export default function EnquiryForm({ f, lang, initialInterest }: { f: F; lang: Locale; initialInterest?: string }) {
  const [v, setV] = useState<EnquiryInput>({ ...EMPTY, interest: initialInterest ?? '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [serverError, setServerError] = useState<string>('');
  const formRef = useRef<HTMLFormElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  // Localised country names are computed in the browser to avoid ICU differences between server and client.
  const [countries, setCountries] = useState<{ head: { c: string; n: string }[]; rest: { c: string; n: string }[] }>({ head: [], rest: [] });
  useEffect(() => {
    let names: Intl.DisplayNames | null = null;
    try {
      names = new Intl.DisplayNames([lang], { type: 'region' });
    } catch {}
    const list = COUNTRIES.map((c) => ({ c, n: names?.of(c) ?? c }));
    const head = list.slice(0, 6);
    const rest = list.slice(6).sort((a, b) => a.n.localeCompare(b.n, lang));
    setCountries({ head, rest });
  }, [lang]);

  const set = (k: keyof EnquiryInput) => (e: { target: { value: string } }) => {
    const nv = { ...v, [k]: e.target.value };
    setV(nv);
    if (touched[k]) setErrors(validate(nv));
  };
  const blur = (k: keyof EnquiryInput) => () => {
    setTouched((t) => ({ ...t, [k]: true }));
    setErrors(validate(v));
  };
  const err = (k: keyof EnquiryInput) => (touched[k] || state === 'error' ? errors[k] : undefined);
  const msg = (code?: string) => (code ? f.errors[code as keyof F['errors']] : '');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const hp = (formRef.current?.elements.namedItem('website') as HTMLInputElement | null)?.value ?? '';
    const errs = validate(v);
    setErrors(errs);
    setTouched({ name: true, email: true, phone: true, country: true, interest: true, message: true, company: true });
    if (Object.keys(errs).length) {
      setState('error');
      setServerError(f.errors.summary);
      requestAnimationFrame(() => {
        const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
        first?.focus();
      });
      return;
    }
    setState('sending');
    setServerError('');
    try {
      const r = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...v, locale: lang, website: hp }),
      });
      const data = await r.json().catch(() => ({}));
      if (r.ok && data.ok) {
        setState('done');
        tick('click');
        requestAnimationFrame(() => doneRef.current?.focus());
        return;
      }
      if (data.fields) setErrors(data.fields);
      setState('error');
      setServerError(data.error === 'rate' ? f.errors.rate : data.error === 'unconfigured' ? f.errors.unconfigured : data.error === 'validation' ? f.errors.summary : f.errors.server);
    } catch {
      setState('error');
      setServerError(f.errors.server);
    }
    requestAnimationFrame(() => statusRef.current?.focus());
  };

  if (state === 'done') {
    return (
      <div className="stack" style={{ ['--s' as string]: '20px' }} role="status">
        <h2 ref={doneRef} tabIndex={-1} className="h2">{f.successTitle}</h2>
        <p className="lede">{f.success}</p>
        <button
          className="btn ghost"
          onClick={() => {
            setV(EMPTY);
            setTouched({});
            setErrors({});
            setState('idle');
          }}
        >
          {f.another}
        </button>
      </div>
    );
  }

  const field = (k: keyof EnquiryInput, label: string, type: string, opts: { full?: boolean; optional?: boolean; auto?: string; dir?: 'ltr' } = {}) => (
    <div className={`field ${opts.full ? 'full' : ''}`} data-invalid={!!err(k)}>
      <label htmlFor={`f-${k}`}>
        {label}
        {opts.optional && <span className="opt">({f.optional})</span>}
      </label>
      <input
        id={`f-${k}`}
        name={k}
        type={type}
        value={v[k] ?? ''}
        onChange={set(k)}
        onBlur={blur(k)}
        autoComplete={opts.auto}
        required={!opts.optional}
        aria-invalid={!!err(k)}
        aria-describedby={err(k) ? `e-${k}` : undefined}
        dir={opts.dir}
        style={opts.dir === 'ltr' ? { textAlign: 'start' } : undefined}
      />
      <span className="underline" />
      <span id={`e-${k}`} className="err" aria-live="polite">{msg(err(k))}</span>
    </div>
  );

  return (
    <form ref={formRef} className="form" noValidate onSubmit={submit} aria-busy={state === 'sending'}>
      {field('name', f.name, 'text', { auto: 'name' })}
      {field('company', f.company, 'text', { optional: true, auto: 'organization' })}
      {field('email', f.email, 'email', { auto: 'email', dir: 'ltr' })}
      {field('phone', f.phone, 'tel', { optional: true, auto: 'tel', dir: 'ltr' })}
      <div className="field full" data-invalid={!!err('country')}>
        <label htmlFor="f-country">{f.country}</label>
        <select id="f-country" name="country" value={v.country} onChange={set('country')} onBlur={blur('country')} required aria-invalid={!!err('country')} aria-describedby={err('country') ? 'e-country' : undefined} autoComplete="country">
          <option value="">{f.countryPlaceholder}</option>
          {countries.head.map(({ c, n }) => (
            <option key={c} value={c}>{n}</option>
          ))}
          <option disabled>──────────</option>
          {countries.rest.map(({ c, n }) => (
            <option key={c} value={c}>{n}</option>
          ))}
        </select>
        <span className="underline" />
        <span id="e-country" className="err" aria-live="polite">{msg(err('country'))}</span>
      </div>
      <fieldset className="field full interest-group" data-invalid={!!err('interest')} aria-describedby={err('interest') ? 'e-interest' : undefined}>
        <legend>{f.interest}</legend>
        {INTERESTS.map((i) => (
          <label key={i}>
            <input
              type="radio"
              name="interest"
              value={i}
              checked={v.interest === i}
              onChange={(e) => {
                set('interest')(e);
                setTouched((t) => ({ ...t, interest: true }));
                tick('hover');
              }}
              aria-invalid={!!err('interest')}
            />
            <span>{f.interests[i]}</span>
          </label>
        ))}
        <span id="e-interest" className="err" aria-live="polite" style={{ flexBasis: '100%' }}>{msg(err('interest'))}</span>
      </fieldset>
      <div className="field full" data-invalid={!!err('message')}>
        <label htmlFor="f-message">{f.message}</label>
        <textarea id="f-message" name="message" value={v.message} onChange={set('message')} onBlur={blur('message')} required aria-invalid={!!err('message')} aria-describedby={err('message') ? 'e-message' : undefined} rows={5} />
        <span className="underline" />
        <span id="e-message" className="err" aria-live="polite">{msg(err('message'))}</span>
      </div>
      <div className="hp" aria-hidden="true">
        <label htmlFor="f-website">Website</label>
        <input id="f-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {state === 'error' && serverError && (
        <div ref={statusRef} tabIndex={-1} className="form-status" role="alert">{serverError}</div>
      )}
      <div className="full" style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap', marginTop: 24 }}>
        <button type="submit" className="btn" disabled={state === 'sending'} data-magnetic>
          {state === 'sending' ? f.sending : f.submit}
          <Arrow />
        </button>
        <span className="mono" style={{ color: 'var(--fg-faint)' }}>{f.privacy}</span>
      </div>
    </form>
  );
}
