/**
 * Tiny mutable store shared between DOM and WebGL without React re-renders.
 * Scenes read these values inside requestAnimationFrame / useFrame.
 */
export const world = {
  /** Continuous chapter index on the home page (0 = hero … 6 = closing). */
  chapter: 0,
  /** Normalised pointer, -1..1, y up. */
  px: 0,
  py: 0,
  /** Scroll velocity, roughly px/frame, smoothed. */
  velocity: 0,
  reduced: false,
  /** 'high' desktop GPU, 'mid' tablet / laptop, 'low' phones */
  quality: 'high' as 'high' | 'mid' | 'low',
  ready: false,
  dir: 'ltr' as 'ltr' | 'rtl',
};

export type Quality = typeof world.quality;

export function detectQuality(): Quality {
  if (typeof window === 'undefined') return 'high';
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const w = Math.min(window.innerWidth, window.innerHeight);
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  if (coarse && w < 600) return 'low';
  if (coarse || mem <= 4 || cores <= 4) return 'mid';
  return 'high';
}

let webglCache: boolean | null = null;
export function hasWebGL(): boolean {
  if (webglCache !== null) return webglCache;
  try {
    const c = document.createElement('canvas');
    webglCache = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    webglCache = false;
  }
  return webglCache;
}

export function prefersReduced() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
