'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import { world, detectQuality, prefersReduced } from '@/lib/store';
import { setSound, storedPreference } from '@/lib/sound';
import Cursor from './Cursor';
import Loader from './Loader';
import { TransitionProvider } from './Transition';

type Props = { children: ReactNode; labels: { explore: string; play: string; drag: string; view: string }; loading: string };

export default function Shell({ children, labels, loading }: Props) {
  const pathname = usePathname();

  // Global systems: quality, reduced motion, smooth scroll, pointer
  useEffect(() => {
    world.quality = detectQuality();
    if (process.env.NODE_ENV !== 'production') (window as unknown as { __mt?: typeof world }).__mt = world;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    world.reduced = prefersReduced();
    const onMq = () => (world.reduced = mq.matches);
    mq.addEventListener('change', onMq);

    let lenis: Lenis | null = null;
    if (!world.reduced) {
      lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 });
      (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
      if (!document.documentElement.classList.contains('no-loader') && !world.ready) lenis.stop();
    }
    let raf = 0;
    let lastY = window.scrollY;
    const header = () => document.querySelector('.header');
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      lenis?.raf(t);
      const y = window.scrollY;
      const v = y - lastY;
      world.velocity += (v - world.velocity) * 0.2;
      const h = header();
      if (h && !document.documentElement.classList.contains('menu-is-open')) {
        if (v > 4 && y > 200) h.classList.add('is-hidden');
        else if (v < -4 || y < 200) h.classList.remove('is-hidden');
      }
      lastY = y;
    };
    raf = requestAnimationFrame(loop);

    const onPointer = (e: PointerEvent) => {
      world.px = (e.clientX / innerWidth) * 2 - 1;
      world.py = -((e.clientY / innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    // Remember sound choice within the session; resume only on a user gesture.
    if (storedPreference()) {
      const resume = () => setSound(true);
      window.addEventListener('pointerdown', resume, { once: true });
      window.addEventListener('keydown', resume, { once: true });
    }
    return () => {
      cancelAnimationFrame(raf);
      lenis?.destroy();
      mq.removeEventListener('change', onMq);
      window.removeEventListener('pointermove', onPointer);
    };
  }, []);

  // Reveal system — re-scan on every route change
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('[data-reveal], .split');
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        }),
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
    );
    const start = () => els.forEach((el) => io.observe(el));
    if (world.ready || document.documentElement.classList.contains('no-loader')) start();
    else window.addEventListener('mt:intro', start, { once: true });
    return () => {
      io.disconnect();
      window.removeEventListener('mt:intro', start);
    };
  }, [pathname]);

  return (
    <TransitionProvider>
      {children}
      <Loader label={loading} />
      <Cursor labels={labels} />
    </TransitionProvider>
  );
}
