// Arabic lettering as a solid: the outline is traced from the typeface, given depth and a rounded edge,
// and written in the format of the other models (components/world/pack.ts). Every separate piece of ink is
// a mesh of its own, so the pieces can move on their own.
//   node studio/letters.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const ROOT = path.join(import.meta.dirname, '..'), OUT = path.join(ROOT, 'public/media/v4/world');
/** file: the word, its width in metres */
const WORDS = { mazraa: ['مزرعة', 0.80] };
const DEPTH = 0.020, EDGE = 0.0085, RINGS = 4, METAL = 14, COPPER = [0.72, 0.30, 0.125];
const font = fs.readFileSync(path.join(ROOT, 'public/fonts/v1/ruqaa-arabic.woff2')).toString('base64');
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new' });
const page = await browser.newPage();
await page.setViewport({ width: 2600, height: 1400 });

for (const [name, [word, width]] of Object.entries(WORDS)) {
  await page.setContent(`<style>@font-face{font-family:R;src:url(data:font/woff2;base64,${font})}body{margin:0;background:#000;color:#fff;font:900px/1 R;width:2600px;height:1400px;display:grid;place-items:center}</style><span dir="rtl">${word}</span>`);
  await page.evaluate(() => document.fonts.ready);
  const ink = await sharp(await page.screenshot()).greyscale().trim({ background: '#000', threshold: 20 }).toBuffer();
  const { data, info: { width: W, height: H } } = await sharp(ink).resize({ width: 1700 }).extend({ top: 8, bottom: 8, left: 8, right: 8, background: '#000' }).blur(1.6).greyscale().raw().toBuffer({ resolveWithObject: true });
  const v = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : data[y * W + x]), far = distance(data, W, H);
  const loops = trace(v, W, H).map((l) => thin(l, 0.55)).filter((l) => l.length > 7);
  const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  const inside = ([x, y], l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > y !== l[j][1] > y && x < ((l[j][0] - l[i][0]) * (y - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
  const sign = Math.sign(area(loops.reduce((a, b) => (Math.abs(area(a)) > Math.abs(area(b)) ? a : b))));
  const solid = loops.filter((l) => Math.sign(area(l)) === sign), holes = loops.filter((l) => Math.sign(area(l)) !== sign);
  const k = width / (W - 16), pieces = solid.map((l) => [l, ...holes.filter((h) => inside(h[0], l))]);
  // from right to left, as the word is read; dots and marks after the stroke they belong to
  pieces.sort((a, b) => Math.max(...b[0].map((p) => p[0])) - Math.max(...a[0].map((p) => p[0])));
  const nodes = [], body = [];
  let at = 0;
  pieces.forEach((ls, n) => {
    const V = [], N = [], I = [], caps = [];
    for (const raw of ls) {
      // the same turning sense everywhere: metal on the left hand
      const l = raw, m = l.length, dir = l.map((p, i) => { const q = l[(i + 1) % m], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; });
      const out = dir.map((d) => [d[1] * sign, -d[0] * sign]);
      const nor = l.map((_, i) => { const a = out[(i + m - 1) % m], b = out[i], x = a[0] + b[0], y = a[1] + b[1], d = Math.hypot(x, y) || 1; return [x / d, y / d]; });
      // how far the edge may roll inwards before it meets the other side of the stroke
      const roll = l.map((p, i) => { let t = 0; const max = EDGE / k; while (t < max) { const x = Math.round(p[0] - nor[i][0] * (t + 1)), y = Math.round(p[1] - nor[i][1] * (t + 1)); if (x < 0 || y < 0 || x >= W || y >= H || far[y * W + x] < (t + 1) * 0.86 - 1.5) break; t++; } return t; });
      for (let pass = 0; pass < 3; pass++) roll.forEach((t, i) => { roll[i] = Math.min(t, (roll[(i + m - 1) % m] + roll[(i + 1) % m]) / 2 + 1.2); });
      const P = (i, r) => { const a = (r / RINGS) * (Math.PI / 2), t = roll[i] * (1 - Math.cos(a)); return [(l[i][0] - nor[i][0] * t) * k, (H - l[i][1] + nor[i][1] * t) * k, DEPTH - EDGE + Math.sin(a) * EDGE * (0.35 + 0.65 * Math.min(1, (roll[i] * k) / EDGE))]; };
      const sharpAt = (i) => { const a = out[(i + m - 1) % m], b = out[i]; return a[0] * b[0] + a[1] * b[1] < 0.72; };
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % m, n0 = sharpAt(i) ? out[i] : nor[i], n1 = sharpAt(j) ? out[i] : nor[j], s = V.length;
        const put = (p, q, z) => { V.push(p); N.push([q[0] * Math.sqrt(1 - z * z), -q[1] * Math.sqrt(1 - z * z), z]); };
        put([l[i][0] * k, (H - l[i][1]) * k, 0], n0, 0); put([l[j][0] * k, (H - l[j][1]) * k, 0], n1, 0);
        for (let r = 0; r <= RINGS; r++) { const z = Math.sin((r / RINGS) * (Math.PI / 2)) * 0.985; put(P(i, r), n0, z); put(P(j, r), n1, z); }
        for (let r = 0; r <= RINGS; r++) { const a = s + r * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); }
      }
      caps.push(l.map((_, i) => P(i, RINGS)));
    }
    const { points, tris } = fill(caps), s = V.length;
    points.forEach((p) => { V.push(p); N.push([0, 0, 1]); });
    tris.forEach(([a, b, c]) => I.push(s + a, s + b, s + c));
    // front faces turn towards the reader
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [V[I[i]], V[I[i + 1]], V[I[i + 2]]], u = b.map((x, q) => x - a[q]), w = c.map((x, q) => x - a[q]); const g = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = N[I[i]]; if (g[0] * m[0] + g[1] * m[1] + g[2] * m[2] < 0) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; }
    const lo = [0, 1, 2].map((c) => Math.min(...V.map((p) => p[c]))), hi = [0, 1, 2].map((c) => Math.max(...V.map((p) => p[c])));
    const mid = lo.map((x, c) => (x + hi[c]) / 2), size = Math.max(...hi.map((x, c) => x - lo[c])) / 2 / 32000;
    const add = (t, cols, rows, values) => { const b = code(t, cols, rows, values), a = [at, t, cols, rows]; body.push(b); at += b.length; return a; };
    const lit = [0.707, 0.707, 0.42].map((x) => Math.round(x * 255)), alb = COPPER.map((x) => Math.round(x ** (1 / 2.2) * 255));
    const place = [mid[0] - width / 2, mid[1], 0];
    nodes.push({
      n: `p${n}`, mid: [0, 0, mid[2]], s: size, place,
      pos: add('h', 4, V.length, V.flatMap((p) => [...p.map((x, c) => Math.round((x - mid[c]) / size)), 0])),
      nrm: add('b', 4, V.length, N.flatMap((q) => [...q.map((x) => Math.round(x * 127)), METAL])),
      lit: add('B', 3, V.length, V.flatMap(() => lit)), alb: add('B', 3, V.length, V.flatMap(() => alb)),
      idx: add('H', 1, I.length, I),
    });
    console.log(`p${n}`, V.length, 'corners', I.length / 3, 'triangles', place.map((x) => x.toFixed(3)).join(' '));
  });
  const head = Buffer.from(JSON.stringify({ nodes, high: (H - 16) * k })), len = Buffer.alloc(4);
  len.writeUInt32LE(head.length);
  const file = zlib.gzipSync(Buffer.concat([len, head, ...body]), { level: 9 });
  fs.writeFileSync(path.join(OUT, `${name}.bin`), file);
  console.log(name, Math.round(file.length / 1024), 'KB');
}
await browser.close();

/** Difference to the neighbour, column after column, one byte plane after the other. */
function code(t, cols, rows, values) {
  const size = { h: 2, H: 2, b: 1, B: 1 }[t], n = cols * rows, b = Buffer.alloc(n * size);
  for (let c = 0; c < cols; c++) for (let r = 0, was = 0; r < rows; r++) { const x = values[r * cols + c], d = (x - was) & 0xffff; was = x; b[c * rows + r] = d & 255; if (size > 1) b[n + c * rows + r] = d >> 8; }
  return b;
}
/** Distance of every point of ink from the edge, in pixels. */
function distance(d, W, H) {
  const f = new Float32Array(W * H).map((_, i) => (d[i] > 127 ? 1e6 : 0)), R = Math.SQRT2;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (f[i]) f[i] = Math.min(f[i], f[i - 1] + 1, f[i - W] + 1, f[i - W - 1] + R, f[i - W + 1] + R); }
  for (let y = H - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; if (f[i]) f[i] = Math.min(f[i], f[i + 1] + 1, f[i + W] + 1, f[i + W + 1] + R, f[i + W - 1] + R); }
  return f;
}
/** Closed outlines where the ink is half covered (marching squares). */
function trace(v, W, H) {
  const next = new Map(), T = 127.5, key = (p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`;
  const mix = (a, b) => (T - a) / (b - a);
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const a = v(x, y), b = v(x + 1, y), c = v(x + 1, y + 1), d = v(x, y + 1), s = (a > T ? 8 : 0) | (b > T ? 4 : 0) | (c > T ? 2 : 0) | (d > T ? 1 : 0);
    if (!s || s === 15) continue;
    const top = () => [x + mix(a, b), y], right = () => [x + 1, y + mix(b, c)], low = () => [x + mix(d, c), y + 1], left = () => [x, y + mix(a, d)];
    const go = { 1: [[left, low]], 2: [[low, right]], 3: [[left, right]], 4: [[right, top]], 5: [[left, top], [right, low]], 6: [[low, top]], 7: [[left, top]], 8: [[top, left]], 9: [[top, low]], 10: [[top, right], [low, left]], 11: [[top, right]], 12: [[right, left]], 13: [[right, low]], 14: [[low, left]] }[s];
    for (const [p, q] of go) { const P = p(), Q = q(); next.set(key(P), [P, Q]); }
  }
  const out = [];
  while (next.size) { const l = []; let [k, e] = next.entries().next().value; while (e) { next.delete(k); l.push(e[0]); k = key(e[1]); e = next.get(k); } out.push(l); }
  return out;
}
/** Fewer corners, nowhere further off than `eps` pixels (Douglas and Peucker). */
function thin(l, eps) {
  let b = 0; l.forEach((p, i) => { if (Math.hypot(p[0] - l[0][0], p[1] - l[0][1]) > Math.hypot(l[b][0] - l[0][0], l[b][1] - l[0][1])) b = i; });
  const part = (a, z) => { let w = 0, at = -1; const [x0, y0] = l[a], [x1, y1] = l[z % l.length], d = Math.hypot(x1 - x0, y1 - y0) || 1; for (let i = a + 1; i < z; i++) { const q = Math.abs((x1 - x0) * (y0 - l[i][1]) - (x0 - l[i][0]) * (y1 - y0)) / d; if (q > w) { w = q; at = i; } } return w > eps || z - a > 26 ? (at < 0 ? [l[a]] : [...part(a, at), ...part(at, z)]) : [l[a]]; };
  return [...part(0, b), ...part(b, l.length)];
}
/** Triangles for an outline with holes: every hole is joined to the outline, then ears are cut off. */
function fill([first, ...rest]) {
  const points = [], id = (l) => l.map((p) => points.push(p) - 1), area = (l) => l.reduce((s, a, i) => { const p = points[a], q = points[l[(i + 1) % l.length]]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  let ring = id(first); if (area(ring) < 0) ring.reverse();
  for (const h of rest) {
    let hole = id(h); if (area(hole) > 0) hole.reverse();
    let best = [Infinity, 0, 0];
    ring.forEach((a, i) => hole.forEach((b, j) => { const d = Math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1]); if (d < best[0]) best = [d, i, j]; }));
    const [, i, j] = best; ring = [...ring.slice(0, i + 1), ...hole.slice(j), ...hole.slice(0, j + 1), ...ring.slice(i)];
  }
  const tris = [], turn = (a, b, c) => (points[b][0] - points[a][0]) * (points[c][1] - points[a][1]) - (points[b][1] - points[a][1]) * (points[c][0] - points[a][0]);
  let guard = ring.length * 3;
  while (ring.length > 3 && guard--) {
    let cutAt = -1, good = -1;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[(i + ring.length - 1) % ring.length], b = ring[i], c = ring[(i + 1) % ring.length];
      if (turn(a, b, c) <= 0) continue;
      if (ring.some((p) => p !== a && p !== b && p !== c && turn(a, b, p) > 1e-12 && turn(b, c, p) > 1e-12 && turn(c, a, p) > 1e-12)) continue;
      // the fattest ear first: fewer slivers
      const e = Math.hypot(points[a][0] - points[c][0], points[a][1] - points[c][1]), q = turn(a, b, c) / (e * e + 1e-9);
      if (q > good) { good = q; cutAt = i; }
    }
    if (cutAt < 0) cutAt = ring.findIndex((b, i) => Math.abs(turn(ring[(i + ring.length - 1) % ring.length], b, ring[(i + 1) % ring.length])) < 1e-9);
    if (cutAt < 0) cutAt = 0;
    const a = ring[(cutAt + ring.length - 1) % ring.length], c = ring[(cutAt + 1) % ring.length];
    tris.push([a, ring[cutAt], c]); ring.splice(cutAt, 1);
  }
  tris.push(ring);
  return { points, tris };
}
