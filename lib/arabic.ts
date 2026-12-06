import en from '@/dictionaries/en';
import ar from '@/dictionaries/ar';

/**
 * English → Arabic lookup built by walking the two dictionaries in parallel, so every
 * Arabic word shown on English pages is the site's own reviewed translation, not new copy.
 */
const map = new Map<string, string>();
function walk(a: unknown, b: unknown) {
  if (typeof a === 'string' && typeof b === 'string') {
    if (!map.has(a)) map.set(a, b);
    return;
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of Object.keys(a as object)) walk((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]);
  }
}
walk(en, ar);

export function arabicFor(text: string): string | undefined {
  return map.get(text);
}
