/** Deterministic helpers for procedural SVG art (safe for server rendering). */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

function hash(x: number, y: number, seed: number) {
  const h = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return h - Math.floor(h);
}
export function noise2(x: number, y: number, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, seed), b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed), d = hash(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x: number, y: number, seed = 0, oct = 4) {
  let v = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    v += a * noise2(x * f, y * f, seed + i * 13);
    f *= 2;
    a *= 0.5;
  }
  return v;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Concentric, noise-warped closed contours — a topographic plan. */
export function contourPaths(opts: { cx: number; cy: number; rings: number; step: number; seed: number; amp?: number; freq?: number; squash?: number }) {
  const { cx, cy, rings, step, seed, amp = 0.28, freq = 1.4, squash = 1 } = opts;
  const out: string[] = [];
  for (let k = 1; k <= rings; k++) {
    const base = k * step;
    let d = '';
    const N = 96;
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI * 2;
      const nx = Math.cos(t) * freq + k * 0.07, ny = Math.sin(t) * freq + seed;
      const r = base * (1 + amp * (fbm(nx, ny, seed, 3) - 0.5) * 2);
      const x = cx + Math.cos(t) * r;
      const y = cy + Math.sin(t) * r * squash;
      d += (i === 0 ? 'M' : 'L') + r2(x) + ' ' + r2(y);
    }
    out.push(d + 'Z');
  }
  return out;
}

/** Stacked dune ridge lines across a width. */
export function dunePaths(opts: { w: number; h: number; lines: number; seed: number; top?: number }) {
  const { w, h, lines, seed, top = 0.35 } = opts;
  const out: { d: string; o: number }[] = [];
  for (let i = 0; i < lines; i++) {
    const t = i / (lines - 1);
    const y0 = h * (top + (1 - top) * Math.pow(t, 1.6));
    let d = '';
    const N = 80;
    for (let j = 0; j <= N; j++) {
      const x = (j / N) * w;
      const n = fbm(j / N * 3 + i * 0.3, i * 0.21, seed, 4);
      const ridge = 1 - Math.abs(n * 2 - 1);
      const y = y0 - ridge * h * (0.06 + 0.1 * (1 - t)) + Math.sin(j / N * 6 + i) * 3;
      d += (j === 0 ? 'M' : 'L') + r2(x) + ' ' + r2(y);
    }
    out.push({ d, o: 0.15 + 0.75 * t });
  }
  return out;
}
