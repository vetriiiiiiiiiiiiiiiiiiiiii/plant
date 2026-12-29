import { CROPS, type Crop, type Garden, type Starters } from '@/lib/catalogue';
import { CropArt } from './Crop';

/** Rows and columns of every trough, from the top level down. */
export const LAYOUT: Record<Garden, { cols: number; rows: number }[]> = {
  g12: [{ cols: 6, rows: 2 }],
  g30: [{ cols: 5, rows: 2 }, { cols: 5, rows: 2 }, { cols: 5, rows: 2 }],
};

/** Spread the chosen starters over the positions, same crops together. */
export function spread(garden: Garden, s: Starters): (Crop | null)[] {
  const total = LAYOUT[garden].reduce((a, t) => a + t.cols * t.rows, 0);
  const flat: (Crop | null)[] = CROPS.flatMap((c) => Array<Crop>(s[c] ?? 0).fill(c));
  while (flat.length < total) flat.push(null);
  return flat.slice(0, total);
}

type Props = {
  garden: Garden;
  starters: Starters;
  label: string;
  onPick?: (crop: Crop | null) => void;
  className?: string;
};

const C = 100; // one position
const PAD = 26;

/** A garden seen from above: rim, notch, growing positions. */
export default function Tray({ garden, starters, label, onPick, className = '' }: Props) {
  const plants = spread(garden, starters);
  let at = 0;
  return (
    <div className={`tray tray-${garden} ${className}`} role="img" aria-label={label}>
      {LAYOUT[garden].map((t, k) => {
        const w = t.cols * C + PAD * 2;
        const h = t.rows * C + PAD * 2;
        const from = at;
        at += t.cols * t.rows;
        return (
          <svg key={k} viewBox={`0 0 ${w} ${h + 6}`} aria-hidden="true">
            <rect x="1.5" y="1.5" width={w - 3} height={h - 3} rx="34" fill="var(--tray)" stroke="var(--tray-edge)" strokeWidth="1.5" />
            <rect x="13" y="13" width={w - 26} height={h - 26} rx="24" fill="var(--tray-in)" />
            {/* the notch where water goes in */}
            <path d={`M${w / 2 - 34} ${h - 14}h68v12.500h-68z`} fill="var(--tray)" />
            <rect x={w / 2 - 34} y={h - 15} width="68" height="15" rx="4" fill="none" stroke="var(--tray-edge)" strokeWidth="1.5" />
            <rect x={w / 2 - 16} y={h - 9.500} width="32" height="4" rx="2" fill="var(--water)" />
            {Array.from({ length: t.cols * t.rows }, (_, i) => {
              const x = PAD + (i % t.cols) * C;
              const y = PAD + Math.floor(i / t.cols) * C;
              const c = plants[from + i];
              return (
                <g key={i} transform={`translate(${x} ${y})`} className="pos" data-on={!!c} onClick={onPick && (() => onPick(c))}>
                  <circle cx="50" cy="50" r="33" fill="var(--tray-hole)" stroke="var(--tray-ring)" strokeWidth="2" />
                  {!c && <circle cx="50" cy="50" r="25" fill="none" stroke="var(--tray-ring)" strokeWidth="1.5" strokeDasharray="3 5" />}
                  {c && (
                    <g className="pos-in">
                      <CropArt crop={c} seed={(from + i) % 7} />
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        );
      })}
    </div>
  );
}
