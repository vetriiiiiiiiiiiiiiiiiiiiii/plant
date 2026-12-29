'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { Dictionary } from '@/dictionaries';
import { earlyAnswers } from '@/lib/early';
import { TOPICS } from '@/lib/enquiry';
import { href, type Locale } from '@/lib/i18n';
import EnquiryForm from '../forms/EnquiryForm';

type D = { contact: Dictionary['contact']; form: Dictionary['form']; words: { optional: string; regions: Dictionary['cat']['regions']; systems: Dictionary['cat']['systems'] } };
type Topic = (typeof TOPICS)[number];
/** Topics with a better page of their own. The rest are answered right here. */
const PAGE: Partial<Record<Topic, string>> = { plant: 'tabletop', company: 'gifting#company', farm: 'farms#request', support: 'support#ask' };

export default function Topics({ lang, d }: { lang: Locale; d: D }) {
  const [t, setT] = useState<Topic>('other');
  const root = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    const q = (earlyAnswers(root.current).topic ?? new URLSearchParams(location.search).get('about')) as Topic;
    if (TOPICS.includes(q)) setT(q);
  }, []);
  const page = PAGE[t];
  return (
    <div className="topics grid">
      <fieldset className="ask" ref={root}>
        <legend className="h3">{d.contact.topic}</legend>
        {TOPICS.map((k) => (
          <label key={k}>
            <input type="radio" name="topic" value={k} checked={t === k} onChange={() => setT(k)} />
            <span>{d.contact.topics[k]}</span>
          </label>
        ))}
      </fieldset>
      <div className="topic-to">
        <h2 className="h3">{page ? d.contact.topics[t] : d.contact.formTitle}</h2>
        {page ? <Link className="btn" href={href(lang, page)}>{d.contact.go}</Link> : <EnquiryForm key={t} lang={lang} kind="general" d={d.form} words={d.words} initial={{ topic: t }} />}
      </div>
    </div>
  );
}
