'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import gsap from 'gsap';
import { world } from '@/lib/store';
import { tick } from '@/lib/sound';

type Ctx = { go: (href: string, label?: string) => void };
const TransitionCtx = createContext<Ctx>({ go: () => {} });
export const useTransition = () => useContext(TransitionCtx);

export function TransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const curtain = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState('');
  const pending = useRef<string | null>(null);
  const busy = useRef(false);

  const go = useCallback(
    (href: string, l?: string) => {
      if (busy.current) return;
      const url = new URL(href, location.href);
      if (url.pathname === location.pathname) {
        if (url.hash) document.querySelector(url.hash)?.scrollIntoView({ behavior: world.reduced ? 'auto' : 'smooth' });
        else window.scrollTo({ top: 0, behavior: world.reduced ? 'auto' : 'smooth' });
        return;
      }
      busy.current = true;
      setLabel(l ?? '');
      tick('click');
      const el = curtain.current;
      router.prefetch(url.pathname);
      if (!el || world.reduced) {
        router.push(url.pathname + url.search + url.hash);
        busy.current = false;
        return;
      }
      pending.current = url.pathname;
      gsap.killTweensOf(el);
      gsap.set(el, { clipPath: 'inset(100% 0% 0% 0%)', visibility: 'visible' });
      gsap.to(el, {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 0.75,
        ease: 'expo.inOut',
        onComplete: () => router.push(url.pathname + url.search + url.hash, { scroll: true }),
      });
      gsap.fromTo(el.querySelector('.line'), { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: 'expo.inOut', transformOrigin: document.dir === 'rtl' ? 'right' : 'left' });
      gsap.fromTo(el.querySelector('.curtain-label'), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, delay: 0.35, ease: 'expo.out' });
    },
    [router],
  );

  // When the new route has rendered, lift the curtain.
  useEffect(() => {
    const el = curtain.current;
    if (!el || !pending.current) return;
    pending.current = null;
    window.scrollTo(0, 0);
    const tl = gsap.timeline({ delay: 0.25, onComplete: () => { busy.current = false; gsap.set(el, { visibility: 'hidden' }); } });
    tl.to(el.querySelector('.curtain-label'), { y: -30, opacity: 0, duration: 0.5, ease: 'expo.in' }).to(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.85, ease: 'expo.inOut' }, '-=0.15');
  }, [pathname]);

  return (
    <TransitionCtx.Provider value={{ go }}>
      {children}
      <div ref={curtain} className="curtain" aria-hidden="true" style={{ visibility: 'hidden' }}>
        <span className="line" />
        <div className="curtain-label">
          <svg viewBox="0 0 64 64" width="40" height="40" fill="none" stroke="var(--gold)" strokeWidth="1.4">
            <path d="M32 2 L62 32 L32 62 L2 32 Z" />
          </svg>
          <span className="h2">{label}</span>
        </div>
      </div>
    </TransitionCtx.Provider>
  );
}

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; label?: string; children: ReactNode };

/** Anchor that plays the curtain transition for same-site navigation. */
export function TLink({ href, label, children, onClick, ...rest }: LinkProps) {
  const { go } = useTransition();
  return (
    <a
      href={href}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        if (rest.target === '_blank') return;
        e.preventDefault();
        go(href, label ?? (typeof children === 'string' ? children : undefined));
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
