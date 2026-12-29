'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';

type Doc = Document & { startViewTransition?: (f: () => Promise<void>) => { finished: Promise<void>; ready: Promise<void> } };
type Win = Window & { __mtTransit?: Promise<unknown> };
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Next.js has fetched this page ahead of time, so it can be shown at once. */
const fetched = (path: string) => performance.getEntriesByType('resource').some((r) => { const u = new URL(r.name); return u.pathname === path && u.searchParams.has('_rsc') && (r as PerformanceResourceTiming).responseEnd > 0; });

/**
 * The way from one page to the next: the camera moves in on the product, then water rises and
 * brings the new page with it (styles/transit.css). The links stay ordinary links. Without motion, in
 * browsers that cannot do it, or when the next page is still on its way, they simply open.
 */
export default function Transit() {
  const router = useRouter(), path = usePathname();
  const arrived = useRef<(() => void) | null>(null);
  useEffect(() => { arrived.current?.(); arrived.current = null; }, [path]);

  useEffect(() => {
    const doc = document as Doc, win = window as Win;
    let busy = false;
    const go = async (url: URL) => {
      busy = true;
      const to = url.pathname + url.search + url.hash;
      dispatchEvent(new Event('mt:leave'));
      router.prefetch(to);
      if (process.env.NODE_ENV === 'development') await fetch(to).catch(() => {});
      const until = performance.now() + 900;
      await wait(260);
      while (process.env.NODE_ENV === 'production' && !fetched(url.pathname) && performance.now() < until) await wait(50);
      if (process.env.NODE_ENV === 'production' && !fetched(url.pathname)) { busy = false; return router.push(to); }
      const run = doc.startViewTransition!(async () => {
        const here = new Promise<void>((r) => { arrived.current = r; });
        router.push(to);
        await Promise.race([here, wait(1500)]);
        // the page must not rise with a hole where its picture belongs
        const pic = [...document.querySelectorAll<HTMLImageElement>('.w3-pic img')].find((x) => x.checkVisibility());
        // while the browser holds the screen still, it does not fetch lazy pictures
        if (pic) { pic.loading = 'eager'; await Promise.race([pic.decode().catch(() => {}), wait(250)]); }
      });
      run.ready.catch(() => {});
      // the next scene starts working once the water has passed
      win.__mtTransit = run.finished.catch(() => {});
      await win.__mtTransit;
      win.__mtTransit = undefined;
      busy = false;
    };
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.('a');
      if (!a || a.target || a.hasAttribute('download') || !doc.startViewTransition || document.documentElement.dataset.motion !== 'full') return;
      const url = new URL(a.href, location.href);
      // another language is another document, and a place on this page is no journey
      if (url.origin !== location.origin || url.pathname === location.pathname || url.pathname.split('/')[1] !== location.pathname.split('/')[1]) return;
      // the link's own handler still runs, it only leaves the opening of the page to us
      e.preventDefault();
      if (!busy) go(url);
    };
    document.addEventListener('click', click, true);
    return () => document.removeEventListener('click', click, true);
  }, [router]);
  return null;
}
