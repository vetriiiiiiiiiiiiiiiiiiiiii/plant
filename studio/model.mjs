// Writes small generated models in the format that components/world/pack.ts reads.
import fs from 'node:fs';
import zlib from 'node:zlib';

/** Difference to the neighbour, column after column, one byte plane after the other. */
function code(t, cols, rows, values) {
  const size = { h: 2, H: 2, b: 1, B: 1 }[t], n = cols * rows, b = Buffer.alloc(n * size);
  for (let c = 0; c < cols; c++) for (let r = 0, was = 0; r < rows; r++) { const x = values[r * cols + c], d = (x - was) & 0xffff; was = x; b[c * rows + r] = d & 255; if (size > 1) b[n + c * rows + r] = d >> 8; }
  return b;
}
/**
 * meshes: { n, V: corners, N: directions, I: triangles, look: surface number of the shader, lit, alb, UV, own: middle stays where it is, more }
 * lit: room light, room light among plants, lamp light. alb: colour, linear.
 */
export function write(file, meshes, extra = {}) {
  const nodes = [], body = [];
  let at = 0;
  const add = (t, cols, rows, values) => { const b = code(t, cols, rows, values), a = [at, t, cols, rows]; body.push(b); at += b.length; return a; };
  for (const { n, V, N, I, look, lit = [0.707, 0.707, 0.42], alb, UV, mid, more = {} } of meshes) {
    const side = (f, c) => V.reduce((m, p) => f(m, p[c]), f === Math.min ? Infinity : -Infinity);
    const lo = [0, 1, 2].map((c) => side(Math.min, c)), hi = [0, 1, 2].map((c) => side(Math.max, c)), m = lo.map((x, c) => (x + hi[c]) / 2), s = Math.max(...hi.map((x, c) => x - lo[c])) / 2 / 32000;
    const light = Array.isArray(lit[0]) ? lit : null, paint = Array.isArray(alb?.[0]) ? alb : null;
    nodes.push({
      n, mid: mid ? mid(m) : m, s, ...more,
      pos: add('h', 4, V.length, V.flatMap((p) => [...p.map((x, c) => Math.round((x - m[c]) / s)), 0])),
      nrm: add('b', 4, V.length, N.flatMap((q) => [...q.map((x) => Math.round(x * 127)), look])),
      ...(alb ? { lit: add('B', 3, V.length, V.flatMap((_, i) => (light ? light[i] : lit).map((x) => Math.round(Math.min(1, x) * 255)))), alb: add('B', 3, V.length, V.flatMap((_, i) => (paint ? paint[i] : alb).map((x) => Math.round(Math.min(1, x) ** (1 / 2.2) * 255)))) } : {}),
      ...(UV ? { uv: add('H', 2, V.length, UV.flatMap((u) => u.map((x) => Math.round(x * 65535)))) } : {}),
      idx: add('H', 1, I.length, I),
    });
    console.log(n, V.length, 'corners', I.length / 3, 'triangles', m.map((x) => x.toFixed(3)).join(' '));
  }
  const head = Buffer.from(JSON.stringify({ nodes, ...extra })), len = Buffer.alloc(4);
  len.writeUInt32LE(head.length);
  const out = zlib.gzipSync(Buffer.concat([len, head, ...body]), { level: 9 });
  fs.writeFileSync(file, out);
  console.log(file.split('/').pop(), Math.round(out.length / 1024), 'KB');
}
