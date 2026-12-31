'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { href, locales, localeMeta, swapLocale, type Locale } from '@/lib/i18n';
import { CATEGORIES, SYSTEMS } from '@/lib/catalogue';
import { whenSizeChanges } from '@/lib/fits';
import { CAT_PIC, OWN_PIC } from '@/lib/pics';
import { listCount, useShop } from '@/lib/shop';
import type { Dictionary } from '@/dictionaries';
import Mark, { Word } from './Mark';
import Pic from './Pic';

type D = { nav: Dictionary['nav']; ui: Dictionary['ui']; systems: Dictionary['cat']['systems']; categories: Dictionary['cat']['categories']; brand: string };

/** Remember where the reader is, so the page opens at the same place in the other language. */
function rememberPlace() {
  let best: { i: number; at: number } | null = null;
  const parts = Array.from(document.querySelectorAll<HTMLElement>('main > *'));
  parts.forEach((el, i) => {
    const r = el.getBoundingClientRect();
    if (r.top <= 120 && r.bottom > 120) best = { i, at: (120 - r.top) / r.height };
  });
  try {
    if (best) sessionStorage.setItem('mt-place', JSON.stringify(best));
  } catch {
    /* not essential */
  }
}

export function Languages({ lang, label }: { lang: Locale; label: string }) {
  const pathname = usePathname();
  return (
    <nav className="langs" aria-label={label}>
      {locales.map((l) => (
        <a
          key={l}
          href={swapLocale(pathname, l)}
          lang={l}
          hrefLang={l}
          aria-current={l === lang ? 'true' : undefined}
          onClick={(e) => {
            document.cookie = `mt-lang=${l};path=/;max-age=31536000;samesite=lax`;
            rememberPlace();
            const q = window.location.search + window.location.hash;
            if (q) {
              e.preventDefault();
              window.location.href = swapLocale(pathname, l) + q;
            }
          }}
        >
          {localeMeta[l].label}
        </a>
      ))}
    </nav>
  );
}

const ListIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.200a1 1 0 0 1-1-.8zM9 10V7a3 3 0 0 1 6 0v3" />
  </svg>
);

export default function Header({ lang, d }: { lang: Locale; d: D }) {
  const pathname = usePathname();
  const root = useRef<HTMLElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  const shelf = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<'menu' | 'shelf' | null>(null);
  const shop = useShop();
  const count = listCount(shop);
  const at = pathname.split('/')[2] ?? '';

  // how far the page has been read (--pg); the bar turns solid once the opening picture is behind it
  useEffect(() => {
    let raf = 0;
    const run = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      const el = root.current;
      if (!el) return;
      el.style.setProperty('--pg', max > 0 ? Math.min(1, scrollY / max).toFixed(3) : '0.4');
      // over the opening picture the bar has no ground of its own, until words start to pass under it
      const bleed = document.querySelector<HTMLElement>('[data-bleed]');
      const moving = document.documentElement.dataset.motion === 'full' && bleed?.dataset.plain === undefined;
      const solid = !bleed || (moving && bleed.dataset.tone === 'solid') || scrollY > (moving ? Number(bleed.dataset.bleed) * innerHeight : 8);
      el.classList.toggle('is-solid', solid);
      // light words over an evening
      el.classList.toggle('is-night', !solid && (bleed!.dataset.night !== undefined || (moving && bleed!.dataset.tone === 'night')));
    };
    const on = () => (raf ||= requestAnimationFrame(run));
    run();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    addEventListener('mt:scene', on);
    addEventListener('mt:motion', on);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('mt:scene', on);
      removeEventListener('mt:motion', on);
      removeEventListener('scroll', on);
      removeEventListener('resize', on);
    };
  }, [pathname]);

  // the full menu needs room: with large text the short one takes over
  useEffect(() => {
    const el = root.current!;
    const bar = el.querySelector('.head-in')!;
    const brand = bar.querySelector('.brand')!;
    return whenSizeChanges([bar, bar.querySelector('.head-nav ul'), bar.querySelector('.head-supplies'), brand], () => {
      delete el.dataset.tight;
      // the bar runs over, or the brand name has been pushed out of sight
      if (bar.scrollWidth > bar.clientWidth + 1 || brand.scrollHeight > brand.clientHeight + 4) el.dataset.tight = '';
    });
  }, []);

  useEffect(() => {
    menu.current?.close();
    shelf.current?.close();
  }, [pathname]);

  const show = (k: 'menu' | 'shelf') => {
    const el = k === 'menu' ? menu.current : shelf.current;
    const other = k === 'menu' ? shelf.current : menu.current;
    other?.close();
    el?.showModal();
    setOpen(k);
  };
  const shut = (e: React.MouseEvent<HTMLDialogElement>) => {
    // a click on the dimmed page, or on any link inside, closes the panel
    if (e.target === e.currentTarget || (e.target as HTMLElement).closest('a')) e.currentTarget.close();
  };

  const links = [
    { k: 'c03', t: d.nav.c03 },
    { k: 'c08', t: d.nav.c08 },
    { k: 'farms', t: d.nav.farms },
  ];
  const listLabel = `${d.ui.list}, ${d.ui.listCount}: ${count}`;

  return (
    <>
      <header ref={root} className={at === 'farms' ? 'head is-night' : 'head'}>
        <div className="wrap head-in">
          <Link href={href(lang)} className="brand" aria-label={d.brand}>
            <Mark id="mk-h" />
            <Word />
          </Link>
          <nav className="head-nav" aria-label={d.nav.main}>
            <ul>
              {links.map((l) => (
                <li key={l.k}>
                  <Link href={href(lang, l.k)} aria-current={at === l.k ? 'page' : undefined}>
                    {l.t}
                  </Link>
                </li>
              ))}
              <li>
                <button type="button" aria-haspopup="dialog" aria-expanded={open === 'shelf'} data-on={at === 'supplies' || undefined} onClick={() => show('shelf')}>
                  {d.nav.supplies}
                </button>
              </li>
              <li>
                <Link href={href(lang, 'support')} aria-current={at === 'support' ? 'page' : undefined}>
                  {d.nav.support}
                </Link>
              </li>
            </ul>
          </nav>
          <div className="head-end">
            <button type="button" className="head-supplies" aria-haspopup="dialog" aria-expanded={open === 'shelf'} onClick={() => show('shelf')}>
              {d.nav.suppliesShort}
            </button>
            <div className="head-langs">
              <Languages lang={lang} label={d.ui.language} />
            </div>
            <Link href={href(lang, 'list')} className="head-list" aria-label={listLabel} aria-current={at === 'list' ? 'page' : undefined}>
              <ListIcon />
              <span className="head-count num" data-n={count} aria-hidden="true">
                {count}
              </span>
            </Link>
            <button type="button" className="head-menu" aria-haspopup="dialog" aria-expanded={open === 'menu'} aria-label={d.ui.menu} onClick={() => show('menu')}>
              <i />
              <i />
            </button>
          </div>
        </div>
      </header>

      {/* pods, plant food, seeds and spare parts, all at once */}
      <dialog ref={shelf} className="sheet shelf" aria-label={d.nav.supplies} onClose={() => setOpen(null)} onClick={shut}>
        <div className="sheet-in wrap">
          <div className="sheet-top">
            <p className="h3">{d.nav.supplies}</p>
            <form method="dialog">
              <button className="sheet-x">{d.ui.close}</button>
            </form>
          </div>
          <div className="shelf-in">
            <ul className="shelf-cats">
              {CATEGORIES.map((c) => (
                <li key={c}>
                  <Link href={href(lang, `supplies/${c}`)} aria-current={pathname.endsWith(`/supplies/${c}`) ? 'page' : undefined}>
                    <Pic className="pic" name={CAT_PIC[c]} alt="" sizes="(min-width: 1024px) 18vw, 45vw" />
                    <b>{d.categories[c].name}</b>
                    <span className="muted small">{d.categories[c].line}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="shelf-own">
              <p className="h4">{d.nav.chooseSystem}</p>
              <p className="muted small">{d.nav.ownerHint}</p>
              <ul className="shelf-sys">
                {SYSTEMS.map((s) => (
                  <li key={s}>
                    <Link href={href(lang, `supplies?for=${s}`)}>
                      <Pic className="pic" name={OWN_PIC[s]} alt="" sizes="112px" />
                      <span>{d.nav[s]}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={href(lang, 'supplies')} className="link">
                {d.nav.browseAll}
              </Link>
            </div>
          </div>
        </div>
      </dialog>

      <dialog ref={menu} className="sheet menu" aria-label={d.ui.menu} onClose={() => setOpen(null)} onClick={shut}>
        <div className="sheet-in wrap">
          <div className="sheet-top">
            <span className="brand" aria-hidden="true">
              <Mark id="mk-m" />
              <Word />
            </span>
            <form method="dialog">
              <button className="sheet-x">{d.ui.close}</button>
            </form>
          </div>
          <nav aria-label={d.nav.main}>
            <ul className="menu-big">
              {[...links, { k: 'supplies', t: d.nav.supplies }, { k: 'support', t: d.nav.support }].map((l) => (
                <li key={l.k}>
                  <Link href={href(lang, l.k)} aria-current={at === l.k ? 'page' : undefined}>
                    {l.t}
                  </Link>
                </li>
              ))}
            </ul>
            <ul className="menu-small">
              {[
                ['compare', d.nav.compare],
                ['gifting', d.nav.gifting],
                ['list', d.ui.list],
                ['about', d.nav.about],
                ['contact', d.nav.contact],
              ].map(([k, t]) => (
                <li key={k}>
                  <Link href={href(lang, k)}>{t}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <Languages lang={lang} label={d.ui.language} />
        </div>
      </dialog>
    </>
  );
}
