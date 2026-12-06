'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { href, locales, localeMeta, swapLocale, type Locale } from '@/lib/i18n';
import { isSoundOn, onSound, setSound, tick } from '@/lib/sound';
import { Mark, Arrow } from '../graphics/Mark';
import { ContourArt } from '../graphics/Art';
import { TLink, useTransition } from './Transition';

type NavDict = Record<'home' | 'growing' | 'robotics' | 'applications' | 'about' | 'contact', string>;
type UiDict = { menu: string; close: string; language: string; soundOn: string; soundOff: string; soundLabel: string; enquire: string; current: string };

const ORDER: { key: keyof NavDict; route: string }[] = [
  { key: 'home', route: '' },
  { key: 'growing', route: 'growing' },
  { key: 'robotics', route: 'robotics' },
  { key: 'applications', route: 'applications' },
  { key: 'about', route: 'about' },
  { key: 'contact', route: 'contact' },
];

export function LanguageSwitch({ lang, className = '' }: { lang: Locale; className?: string }) {
  const pathname = usePathname();
  const { go } = useTransition();
  return (
    <nav className={`chip lang-switch ${className}`} aria-label="Language / اللغة / زبان">
      {locales.map((l) => (
        <a
          key={l}
          href={swapLocale(pathname, l)}
          lang={l}
          hrefLang={l}
          aria-current={l === lang ? 'true' : undefined}
          aria-label={localeMeta[l].label}
          onClick={(e) => {
            e.preventDefault();
            if (l === lang) return;
            document.cookie = `mt-lang=${l};path=/;max-age=31536000;samesite=lax`;
            go(swapLocale(pathname, l), localeMeta[l].label);
          }}
        >
          {l === 'en' ? 'EN' : localeMeta[l].label}
        </a>
      ))}
    </nav>
  );
}

function SoundToggle({ ui }: { ui: UiDict }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    setOn(isSoundOn());
    const off = onSound(setOn);
    return () => {
      off();
    };
  }, []);
  return (
    <button
      className={`chip ${on ? 'sound-on' : ''}`}
      aria-pressed={on}
      aria-label={ui.soundLabel}
      onClick={() => {
        setSound(!on);
        tick('click');
      }}
      data-magnetic
    >
      <span className="sound-bars" aria-hidden="true">
        <i /><i /><i /><i />
      </span>
      <span className="sound-text mono">{on ? ui.soundOn : ui.soundOff}</span>
    </button>
  );
}

export default function Header({ lang, nav, ui, arNav }: { lang: Locale; nav: NavDict; ui: UiDict; arNav?: NavDict }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const seg = pathname.split('/')[2] ?? '';
  const idx = Math.max(0, ORDER.findIndex((o) => o.route === seg));

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const html = document.documentElement;
    const lenis = (window as unknown as { __lenis?: { stop(): void; start(): void } }).__lenis;
    html.classList.toggle('menu-is-open', open);
    document.querySelector('.header')?.classList.remove('is-hidden');
    if (open) {
      lenis?.stop();
      const first = menu.current?.querySelector<HTMLElement>('a');
      setTimeout(() => first?.focus(), 250);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setOpen(false);
          btn.current?.focus();
        }
        if (e.key === 'Tab' && menu.current) {
          const f = [btn.current!, ...Array.from(menu.current.querySelectorAll<HTMLElement>('a, button'))];
          const i = f.indexOf(document.activeElement as HTMLElement);
          if (e.shiftKey && i <= 0) {
            e.preventDefault();
            f[f.length - 1].focus();
          } else if (!e.shiftKey && i === f.length - 1) {
            e.preventDefault();
            f[0].focus();
          }
        }
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    } else {
      lenis?.start();
    }
  }, [open]);

  return (
    <>
      <header className={`header ${open ? 'menu-open' : ''}`}>
        <div className="wrap">
          <TLink href={href(lang)} className="brand" aria-label="Project MT" label={nav.home} data-magnetic>
            <Mark />
            <span className="brand-word" aria-hidden="true">
              Project MT
            </span>
          </TLink>
          <div className="header-mid mono" aria-hidden="true">
            <span>{nav[ORDER[idx].key]}</span>
          </div>
          <div className="header-right">
            <LanguageSwitch lang={lang} className="desktop" />
            <SoundToggle ui={ui} />
            <button
              ref={btn}
              className="chip menu-btn"
              aria-expanded={open}
              aria-controls="site-menu"
              onClick={() => {
                setOpen((o) => !o);
                tick('click');
              }}
              data-magnetic
            >
              <span className="menu-text">{open ? ui.close : ui.menu}</span>
              <span className="sr-only">{open ? ui.close : ui.menu}</span>
              <span className="burger" aria-hidden="true">
                <i /><i />
              </span>
            </button>
          </div>
        </div>
      </header>
      <div id="site-menu" ref={menu} className={`menu ${open ? 'is-open' : ''}`} aria-hidden={!open} inert={!open}>
        <div className="wrap menu-inner">
          <nav aria-label={ui.menu}>
            <ul className="menu-list">
              {ORDER.map((o, i) => (
                <li key={o.key}>
                  <TLink href={href(lang, o.route)} aria-current={i === idx ? 'page' : undefined} label={nav[o.key]} onClick={() => setOpen(false)}>
                    {nav[o.key]}
                    {arNav && (
                      <span className="menu-ar" lang="ar" dir="rtl">
                        {arNav[o.key]}
                      </span>
                    )}
                  </TLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="menu-side">
            <ContourArt className="art" seed={13} rings={14} />
            <div>
              <div className="eyebrow" style={{ marginBottom: 14 }}>{ui.language}</div>
              <LanguageSwitch lang={lang} />
            </div>
            <TLink href={href(lang, 'contact')} className="btn" label={nav.contact} onClick={() => setOpen(false)} data-magnetic>
              {ui.enquire}
              <Arrow />
            </TLink>
          </div>
        </div>
      </div>
    </>
  );
}
