'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Dictionary } from '@/dictionaries';
import { FARM_ASKS, FARM_SIZES } from '@/lib/enquiry';
import type { Locale } from '@/lib/i18n';
import EnquiryForm from '../forms/EnquiryForm';

const fill = (detail: Record<string, string>) => dispatchEvent(new CustomEvent('mt:fill-farm', { detail }));

/** Goes to the farm form with one answer already given. */
export function FillLink({ to, set, className = 'link', children }: { to: string; set: Record<string, string>; className?: string; children: ReactNode }) {
  return <Link href={to} className={className} onClick={() => fill(set)}>{children}</Link>;
}

/** The farm request. Reads ?size= and ?ask= so links from other pages arrive half filled in. */
export default function FarmForm({ lang, d, words, submit }: { lang: Locale; d: Dictionary['form']; words: { optional: string; regions: Dictionary['cat']['regions']; systems: Dictionary['cat']['systems'] }; submit?: string }) {
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const size = q.get('size');
    const ask = q.get('ask');
    const set: Record<string, string> = {};
    if (FARM_SIZES.includes(size as never)) set.farmSize = size!;
    if (FARM_ASKS.includes(ask as never)) set.ask = ask!;
    if (Object.keys(set).length) fill(set);
  }, []);
  return <EnquiryForm lang={lang} kind="farm" d={d} words={words} submit={submit} />;
}
