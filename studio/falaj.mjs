// The falaj of the front page: a copper channel with a basin at its end, a bank of soil on either side, and the water in it.
// The water is a ribbon; its first number says how far along the channel a point lies, so the shader can let it run.
//   node studio/falaj.mjs
import path from 'node:path';
import { write } from './model.mjs';

const OUT = path.join(import.meta.dirname, '../public/media/v4/world/falaj.bin');
/** From the far right to the two gardens, x and z in metres. */
const WAY = [[3.35, 0.62], [3.0, 0.52], [2.55, 0.24], [2.1, 0.46], [1.65, 0.20], [1.2, 0.42], [0.78, 0.22], [0.42, 0.27], [0.03, 0.19]];
const HALF = 0.036, TALL = 0.030, BED = [0.050, 0.185], STEPS = 210, BASIN = 0.052;

const spline = (t) => { const n = WAY.length - 1, i = Math.min(n - 1, Math.floor(t * n)), f = t * n - i, P = (k) => WAY[Math.max(0, Math.min(n, k))]; return [0, 1].map((c) => { const [a, b, d, e] = [P(i - 1)[c], P(i)[c], P(i + 1)[c], P(i + 2)[c]]; return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f ** 3); }); };
// points at even distances
const fine = Array.from({ length: 4001 }, (_, i) => spline(i / 4000)), run = [0];
for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
const LONG = run.at(-1), at = (s) => { let i = run.findIndex((x) => x >= s); if (i < 1) i = 1; const f = (s - run[i - 1]) / (run[i] - run[i - 1]); return [0, 1].map((c) => fine[i - 1][c] + (fine[i][c] - fine[i - 1][c]) * f); };
const line = Array.from({ length: STEPS + 1 }, (_, i) => { const s = (i / STEPS) * LONG, p = at(s), a = at(Math.max(0, s - 0.004)), b = at(Math.min(LONG, s + 0.004)), d = Math.hypot(b[0] - a[0], b[1] - a[1]); return { s, p, n: [-(b[1] - a[1]) / d, (b[0] - a[0]) / d] }; });
const dice = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (dice(i, j) * (1 - a) + dice(i + 1, j) * a) * (1 - b) + (dice(i, j + 1) * (1 - a) + dice(i + 1, j + 1) * a) * b; };

/** Carries a cross-section along the channel. section: [across, height, direction across, direction up] */
function sweep(section, M, upTo = STEPS, flip = false) {
  const first = M.V.length, k = section.length;
  for (let i = 0; i <= upTo; i++) { const { p, n } = line[i]; for (const [c, h, x, y] of section) { M.V.push([p[0] + n[0] * c, h, p[1] + n[1] * c]); M.N.push([n[0] * x, y, n[1] * x]); } }
  for (let i = 0; i < upTo; i++) for (let j = 0; j < k - 1; j++) { const a = first + i * k + j, t = [a, a + 1, a + k + 1, a, a + k + 1, a + k]; M.I.push(...(flip ? t.reverse() : t)); }
}
/** Every triangle looks the way its corners do. */
const face = (M) => { for (let i = 0; i < M.I.length; i += 3) { const [a, b, c] = [0, 1, 2].map((q) => M.V[M.I[i + q]]), u = b.map((x, q) => x - a[q]), w = c.map((x, q) => x - a[q]), g = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = M.N[M.I[i]]; if (g[0] * m[0] + g[1] * m[1] + g[2] * m[2] < 0) [M.I[i + 1], M.I[i + 2]] = [M.I[i + 2], M.I[i + 1]]; } return M; };
const blank = () => ({ V: [], N: [], I: [] });

// channel: foot, outer wall, rolled rim, inner wall, round floor
const arc = (cx, cy, r, from, to, n, s = 1) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a) * s, Math.sin(a) * s]; });
const half = (q) => {
  const wall = HALF + 0.005, rim = arc(wall, TALL, 0.005, -0.3, Math.PI + 0.3, 7), floor = arc(0, 0.030, 0.0262, -0.25, -Math.PI / 2, 6, -1).map(([x, y, a, b]) => [x * (HALF / 0.0262), y, a, b]);
  return [[wall + 0.003, 0, 1, 0], [wall + 0.003, TALL - 0.006, 1, 0], ...rim, ...floor].map(([c, h, x, y]) => [c * q, h, x * q, y]);
};
const channel = blank();
sweep(half(1), channel); sweep(half(-1), channel);
// basin: a shallow bowl, turned
const end = line.at(-1).p, prof = [[BASIN + 0.004, 0, 1, 0], [BASIN + 0.006, TALL - 0.004, 1, 0.1], ...arc(BASIN + 0.002, TALL + 0.003, 0.005, 0, Math.PI, 6), [BASIN - 0.005, TALL - 0.006, -0.95, 0.3], [BASIN * 0.72, 0.010, -0.6, 0.8], [BASIN * 0.35, 0.006, -0.15, 0.99], [0.0005, 0.005, 0, 1]];
{ const first = channel.V.length, R = 48, k = prof.length; for (let i = 0; i <= R; i++) { const a = (i / R) * Math.PI * 2; for (const [r, h, x, y] of prof) { const d = Math.hypot(x, y); channel.V.push([end[0] + Math.cos(a) * r, h, end[1] + Math.sin(a) * r]); channel.N.push([(Math.cos(a) * x) / d, y / d, (Math.sin(a) * x) / d]); } } for (let i = 0; i < R; i++) for (let j = 0; j < k - 1; j++) { const a = first + i * k + j; channel.I.push(a, a + 1, a + k + 1, a, a + k + 1, a + k); } }

// banks: soil heaped up along the channel, running out before the gardens
const stop = line.findIndex((q) => q.p[0] < 0.62), banks = [1, -1].map((q) => {
  const M = blank(), W = 15, paint = [], light = [];
  const high = (i, j) => { const e = Math.min(1, (stop - i) / 9, 1), c = j / (W - 1), { p } = line[i]; const w = BED[0] + (BED[1] - BED[0]) * c * (0.75 + 0.25 * e), x = p[0] + line[i].n[0] * w * q, z = p[1] + line[i].n[1] * w * q; const h = Math.sin(Math.PI * Math.min(1, c * 0.86 + 0.14)) ** 0.75; return [x, Math.max(-0.002, (0.024 * h + 0.011 * (noise(x * 46, z * 46) - 0.42) * h + 0.005 * (noise(x * 120, z * 120) - 0.5) * h) * Math.sqrt(Math.max(0, e)) - (c > 0.98 ? 0.003 : 0)), z]; };
  for (let i = 0; i <= stop; i++) for (let j = 0; j < W; j++) {
    const a = high(Math.min(stop, i + 1), j), b = high(Math.max(0, i - 1), j), c = high(i, Math.min(W - 1, j + 1)), d = high(i, Math.max(0, j - 1)), u = a.map((x, t) => x - b[t]), v = c.map((x, t) => x - d[t]);
    let g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...g) * Math.sign(g[1] || 1) || 1; g = g.map((x) => x / l);
    const p = high(i, j), tone = 0.75 + 0.5 * noise(p[0] * 30, p[2] * 30); M.V.push(p); M.N.push(g); paint.push([0.060 * tone, 0.036 * tone, 0.021 * tone]); const o = 0.50 + 0.22 * Math.min(1, p[1] / 0.02); light.push([o, o * 0.9, 0.34]);
  }
  for (let i = 0; i < stop; i++) for (let j = 0; j < W - 1; j++) { const a = i * W + j; M.I.push(a, a + 1, a + W + 1, a, a + W + 1, a + W); }
  return { ...face(M), alb: paint, lit: light };
});

// water: across from wall to wall, and a round for the basin
const water = { ...blank(), UV: [] }, level = 0.0205, across = [-0.0335, -0.018, 0, 0.018, 0.0335];
line.forEach(({ s, p, n }, i) => across.forEach((c, j) => { water.V.push([p[0] + n[0] * c, level, p[1] + n[1] * c]); water.N.push([0, 1, 0]); water.UV.push([(s / LONG) * 0.97, j / (across.length - 1)]); if (i < STEPS && j < across.length - 1) { const a = i * across.length + j, k = across.length; water.I.push(a, a + 1, a + k + 1, a, a + k + 1, a + k); } }));
{ const c = water.V.length, R = 32; water.V.push([end[0], level, end[1]]); water.N.push([0, 1, 0]); water.UV.push([0.985, 0.5]); for (let i = 0; i <= R; i++) { const a = (i / R) * Math.PI * 2; water.V.push([end[0] + Math.cos(a) * (BASIN - 0.006), level, end[1] + Math.sin(a) * (BASIN - 0.006)]); water.N.push([0, 1, 0]); water.UV.push([0.975 + 0.02 * (0.5 - 0.5 * Math.cos(a - Math.atan2(line.at(-9).p[1] - end[1], line.at(-9).p[0] - end[0]))), 0.5]); if (i < R) water.I.push(c, c + 1 + i, c + 2 + i); } }

write(OUT, [
  { n: 'channel', ...face(channel), look: 14, alb: [0.72, 0.30, 0.125], lit: [0.62, 0.50, 0.30] },
  { n: 'near', ...banks[0], look: 10 }, { n: 'far', ...banks[1], look: 10 },
  { n: 'water', ...face(water), look: 0 },
], { way: line.filter((_, i) => i % 3 === 0).map(({ s, p, n }) => [s, ...p, ...n].map((x) => +x.toFixed(4))), long: +LONG.toFixed(4) });
