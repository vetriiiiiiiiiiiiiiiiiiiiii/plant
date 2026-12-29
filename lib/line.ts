/**
 * How fast is the visitor's line? Only Chrome says so itself, so the page measures what it has
 * already fetched. Long picture sequences are left out below about 1.2 Mbit/s.
 */

/** kbit/s while something was arriving, or undefined when too little came over the network (a repeat visit). */
export function lineSpeed(): number | undefined {
  const spans: [number, number][] = [];
  let bytes = 0;
  for (const e of performance.getEntriesByType('resource') as PerformanceResourceTiming[]) {
    if (!e.transferSize || !e.responseStart || e.responseEnd <= e.responseStart) continue;
    bytes += e.transferSize;
    spans.push([e.responseStart, e.responseEnd]);
  }
  if (bytes < 60_000) return undefined;
  // several files arrive at once, so count each moment only once
  spans.sort((a, b) => a[0] - b[0]);
  let ms = 0;
  let end = 0;
  for (const [a, b] of spans) {
    ms += Math.max(0, b - Math.max(a, end));
    end = Math.max(end, b);
  }
  return (bytes * 8) / Math.max(ms, 1);
}

/** True when the visitor asked for less data, or the line is too slow for a picture sequence. */
export function slowLine(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (c?.saveData || /2g|3g/.test(c?.effectiveType ?? '')) return true;
  return (lineSpeed() ?? Infinity) < 1200;
}
