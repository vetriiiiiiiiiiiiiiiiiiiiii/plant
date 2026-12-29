'use client';

import { useSyncExternalStore } from 'react';
import { SITE } from './site';

/** Review mode: open any page with ?review=1. Remembered for the browser tab. */
export type ReviewState = { on: boolean; grid: boolean; grey: boolean; thumb: boolean; still: boolean; prices: boolean };
const off: ReviewState = { on: false, grid: false, grey: false, thumb: false, still: false, prices: false };
let state = off;
let loaded = false;
const subs = new Set<() => void>();

function load() {
  if (loaded || typeof window === 'undefined' || !SITE.reviewTools) return;
  loaded = true;
  try {
    const saved = sessionStorage.getItem('mt-review');
    if (saved) state = { ...off, ...JSON.parse(saved) };
    const q = new URLSearchParams(location.search).get('review');
    if (q === '1') state = { ...state, on: true };
    if (q === '0') state = off;
  } catch {
    /* not available */
  }
}
export function setReview(p: Partial<ReviewState>) {
  state = { ...state, ...p };
  try {
    sessionStorage.setItem('mt-review', JSON.stringify(state));
  } catch {
    /* ignore */
  }
  subs.forEach((f) => f());
}
export const useReview = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      if (!loaded) {
        load();
        queueMicrotask(f);
      }
      return () => subs.delete(f);
    },
    () => state,
    () => off,
  );
