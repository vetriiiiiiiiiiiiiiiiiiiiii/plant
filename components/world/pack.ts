/** Reads the packed products and plants written by studio/pack.py. */
type Arr = [at: number, type: string, cols: number, rows: number];
export type NodeInfo = { n: string; mid: number[]; s: number; pos: Arr; nrm: Arr; lit: Arr; alb: Arr; uv?: Arr; piv?: Arr; idx: Arr; tall?: number; /** Where a piece belongs in the whole (lettering). */ place?: number[] };
/** x, y, z, direction of the pull tab, direction in which a plant leans out. */
export type Spot = [number, number, number, number, number];
export type Head = { nodes: NodeInfo[]; spots?: Spot[]; reach?: number[]; top?: number; /** A channel: distance, x, z, and the direction across, every few centimetres. */ way?: number[][]; long?: number };

const SIZE: Record<string, number> = { h: 2, H: 2, b: 1, B: 1, I: 4 };
const TYPE = { h: Int16Array, H: Uint16Array, b: Int8Array, B: Uint8Array, I: Uint32Array };

/** Undoes "difference to the neighbour, one byte plane after the other". */
export function unpack(body: Uint8Array, [at, t, cols, rows]: Arr) {
  const size = SIZE[t], n = cols * rows;
  const out = new TYPE[t as keyof typeof TYPE](n);
  for (let c = 0; c < cols; c++) {
    let v = 0;
    for (let r = 0, i = at + c * rows, o = c; r < rows; r++, i++, o += cols) {
      let d = body[i];
      if (size > 1) d |= body[i + n] << 8;
      if (size > 2) d |= (body[i + 2 * n] << 16) | (body[i + 3 * n] << 24);
      out[o] = v += d;
      v = out[o];
    }
  }
  return out;
}

const kept = new Map<string, Promise<{ head: Head; body: Uint8Array }>>();
export function loadPack(url: string) {
  let p = kept.get(url);
  if (!p) {
    p = (async () => {
      const r = await fetch(url);
      if (!r.ok || !r.body) throw new Error(`${r.status} ${url}`);
      const raw = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const len = new DataView(raw).getUint32(0, true);
      return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len))) as Head, body: new Uint8Array(raw, 4 + len) };
    })();
    kept.set(url, p);
    // long enough for scenes that open together; after that the browser's own cache is the better place
    p.finally(() => setTimeout(() => kept.delete(url), 8000)).catch(() => kept.delete(url));
  }
  return p;
}
