/**
 * Decides whether the scenes move (`data-motion="full"`) or stand still as pictures (`lite`).
 * app/[lang]/layout.tsx writes this function into the head of every page, so it runs before
 * anything is drawn. It must not use anything from outside itself.
 */
export function decideMotion() {
  const h = document.documentElement;
  let m = 'lite';
  try {
    const c = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection || {};
    const r = JSON.parse(sessionStorage.getItem('mt-review') || '{}');
    if (r.on && r.still) h.setAttribute('data-still', '');
    else if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !c.saveData && !/^(slow-2g|2g|3g)$/.test(c.effectiveType || '') && innerHeight >= 480 && 'WebGL2RenderingContext' in window) m = 'full';
  } catch (e) {
    // storage may be switched off; still pictures are fine then
  }
  h.setAttribute('data-motion', m);
}
