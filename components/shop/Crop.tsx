import type { Crop } from '@/lib/catalogue';

/**
 * Crops seen from above, drawn leaf by leaf in a 100 x 100 field.
 * Same view for every crop, so a tray reads like a planting plan.
 */
type LeafKind = 'oval' | 'tooth' | 'spoon' | 'lobe' | 'frill' | 'paddle';

const P = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** One leaf, growing from (0,0) upwards. */
function leaf(kind: LeafKind, len: number, wid: number) {
  const L = -len;
  const w = wid / 2;
  if (kind === 'oval') return `M0 0C${P(w * 1.25, L * 0.18)} ${P(w * 1.1, L * 0.82)} ${P(0, L)}C${P(-w * 1.1, L * 0.82)} ${P(-w * 1.25, L * 0.18)} 0 0Z`;
  if (kind === 'paddle') return `M0 0C${P(w * 0.3, L * 0.3)} ${P(w * 1.5, L * 0.55)} ${P(w * 0.85, L * 0.86)}C${P(w * 0.5, L * 1.02)} ${P(-w * 0.5, L * 1.02)} ${P(-w * 0.85, L * 0.86)}C${P(-w * 1.5, L * 0.55)} ${P(-w * 0.3, L * 0.3)} 0 0Z`;
  if (kind === 'spoon') return `M0 0L${P(1, L * 0.35)}C${P(w * 1.3, L * 0.45)} ${P(w * 1.1, L * 0.98)} ${P(0, L)}C${P(-w * 1.1, L * 0.98)} ${P(-w * 1.3, L * 0.45)} ${P(-1, L * 0.35)}Z`;
  // edges built from small steps
  const n = kind === 'tooth' ? 6 : kind === 'lobe' ? 4 : 7;
  const env = (t: number) => (kind === 'lobe' ? 0.35 + 0.75 * t : Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) ** 0.7);
  let r = 'M0 0';
  let l = '';
  for (let i = 1; i <= n; i++) {
    const t0 = (i - 0.5) / (n + 0.4);
    const t1 = i / (n + 0.4);
    const out = w * env(t0) * (kind === 'lobe' ? 1.25 : 1.08);
    const inn = w * env(t1) * (kind === 'lobe' ? 0.42 : kind === 'frill' ? 0.84 : 0.8);
    r += `Q${P(out * 1.12, L * t0)} ${P(inn, L * t1)}`;
    l = `Q${P(-out * 1.12, L * t0)} ${P(-(i === 1 ? 0 : w * env((i - 1) / (n + 0.4)) * (kind === 'lobe' ? 0.42 : kind === 'frill' ? 0.84 : 0.8)), L * ((i - 1) / (n + 0.4)))}` + l;
  }
  const lastIn = w * env(n / (n + 0.4)) * (kind === 'lobe' ? 0.42 : 0.82);
  return `${r}Q${P(lastIn * 0.9, L)} ${P(0, L)}Q${P(-lastIn * 0.9, L)} ${P(-lastIn, (L * n) / (n + 0.4))}${l}Z`;
}

type Ring = { kind: LeafKind; n: number; len: number; wid: number; at?: number; spin?: number; fill: string; rib?: string; ribW?: number };
const RINGS: Record<Exclude<Crop, 'chives'>, Ring[]> = {
  basil: [
    { kind: 'oval', n: 4, len: 42, wid: 27, fill: '#3f7a36', rib: '#6ba353' },
    { kind: 'oval', n: 4, len: 31, wid: 22, spin: 45, fill: '#55923f', rib: '#86ba62' },
    { kind: 'oval', n: 4, len: 17, wid: 13, spin: 10, fill: '#76ad50', rib: '#a4cd78' },
  ],
  mint: [
    { kind: 'tooth', n: 4, len: 43, wid: 22, fill: '#2f7a56', rib: '#64a884' },
    { kind: 'tooth', n: 4, len: 33, wid: 19, spin: 45, fill: '#3f8f66', rib: '#7bbd97' },
    { kind: 'tooth', n: 4, len: 18, wid: 11, spin: 0, fill: '#5fab7e', rib: '#9ad2b0' },
  ],
  parsley: [
    { kind: 'lobe', n: 7, len: 44, wid: 25, fill: '#34702c' },
    { kind: 'lobe', n: 6, len: 34, wid: 22, spin: 26, fill: '#478a38' },
    { kind: 'lobe', n: 5, len: 21, wid: 16, spin: 8, fill: '#65a64b' },
  ],
  rocket: [
    { kind: 'lobe', n: 6, len: 47, wid: 17, fill: '#4b7f35', rib: '#9cc27a', ribW: 1.6 },
    { kind: 'lobe', n: 5, len: 35, wid: 15, spin: 32, fill: '#639a45', rib: '#b2d490', ribW: 1.4 },
    { kind: 'spoon', n: 3, len: 17, wid: 9, spin: 15, fill: '#84b45f', rib: '#c3dfa4' },
  ],
  lettuce: [
    { kind: 'frill', n: 7, len: 46, wid: 37, fill: '#6fa544', rib: '#c2dc98', ribW: 1.8 },
    { kind: 'frill', n: 6, len: 36, wid: 31, spin: 22, fill: '#8abb59', rib: '#d3e7ae', ribW: 1.6 },
    { kind: 'frill', n: 5, len: 24, wid: 22, spin: 5, fill: '#a9cf76', rib: '#e2f0c4', ribW: 1.4 },
  ],
  redLettuce: [
    { kind: 'frill', n: 7, len: 46, wid: 37, fill: '#5c2a30', rib: '#b0787a', ribW: 1.6 },
    { kind: 'frill', n: 6, len: 36, wid: 31, spin: 22, fill: '#743a3c', rib: '#c08f88', ribW: 1.5 },
    { kind: 'frill', n: 5, len: 23, wid: 21, spin: 5, fill: '#7f8f4c', rib: '#c9d59a', ribW: 1.3 },
  ],
  chard: [
    { kind: 'paddle', n: 5, len: 47, wid: 24, fill: '#2f6530', rib: '#c2384a', ribW: 3 },
    { kind: 'paddle', n: 4, len: 33, wid: 19, spin: 40, fill: '#437f3b', rib: '#d3515f', ribW: 2.6 },
  ],
  viola: [
    { kind: 'spoon', n: 8, len: 40, wid: 17, fill: '#3f7a40', rib: '#77a871' },
    { kind: 'spoon', n: 6, len: 28, wid: 14, spin: 20, fill: '#589252', rib: '#92bf85' },
  ],
};

const turn = (i: number, n: number, seed: number) => (360 / n) * i + Math.sin((i + 1) * 12.9 + seed * 3.7) * 9;

export function CropArt({ crop, seed = 1 }: { crop: Crop; seed?: number }) {
  if (crop === 'chives')
    return (
      <g fill="none" strokeLinecap="round">
        {Array.from({ length: 26 }, (_, i) => {
          const a = ((i * 137.5 + seed * 40) * Math.PI) / 180;
          const r = 22 + ((i * 7.3 + seed * 5) % 25);
          const x = 50 + Math.cos(a) * r;
          const y = 50 + Math.sin(a) * r;
          return <path key={i} d={`M${P(50 + Math.cos(a) * 3, 50 + Math.sin(a) * 3)}Q${P(50 + Math.cos(a + 0.25) * r * 0.6, 50 + Math.sin(a + 0.25) * r * 0.6)} ${P(x, y)}`} stroke={['#3d7a35', '#549644', '#76b058'][i % 3]} strokeWidth="2.8" />;
        })}
      </g>
    );
  return (
    <g>
      {RINGS[crop].map((r, k) => (
        <g key={k}>
          {Array.from({ length: r.n }, (_, i) => {
            const g = 0.93 + (((i * 5 + seed * 3 + k) % 5) / 5) * 0.14;
            return (
              <g key={i} transform={`translate(50 50) rotate(${(turn(i, r.n, seed + k) + (r.spin ?? 0) + seed * 23).toFixed(1)}) scale(${g.toFixed(2)})`}>
                <path d={leaf(r.kind, r.len, r.wid)} fill={r.fill} stroke="rgba(16,32,20,.28)" strokeWidth=".7" />
                {r.rib && <path d={`M0 -3L0 ${(-r.len * 0.84).toFixed(1)}`} stroke={r.rib} strokeWidth={r.ribW ?? 1} strokeLinecap="round" opacity=".8" />}
              </g>
            );
          })}
        </g>
      ))}
      {crop === 'viola' &&
        [[34, 34], [66, 40], [50, 68]].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${i * 50 + seed * 20})`}>
            {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-5.6" rx="4.6" ry="6.200" fill={a === 144 || a === 216 ? '#e9dcf5' : '#6d4ba0'} transform={`rotate(${a})`} />)}
            <circle r="2" fill="#f0c93f" />
          </g>
        ))}
    </g>
  );
}

export function CropIcon({ crop, size = 48 }: { crop: Crop; size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <CropArt crop={crop} seed={2} />
    </svg>
  );
}
