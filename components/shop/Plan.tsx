import type { Colour, Crop, Plan as P, System } from '@/lib/catalogue';
import { SITE } from '@/lib/site';

const pic = (n: string) => `${SITE.pics}/${n}.webp`;
/** Middle of every position in the picture from above (studio/plans.py), in percent; first the front row. */
const AT: Record<System, { ratio: number; size: number; at: [number, number][] }> = {
  c03: { ratio: 1, size: 48, at: [[50, 73.9], [64.9, 48.2], [35.1, 48.2]] },
  c08: { ratio: 1200 / 550, size: 24.5, at: [[17.97, 68.3], [33.46, 68.3], [48.96, 68.3], [64.45, 68.3], [22, 39.8], [39.97, 39.8], [57.94, 39.8], [75.91, 39.8]] },
};
/** How much room each plant takes, next to a basil. */
const WIDE: Record<Crop, number> = { basil: 1, mint: 1.02, chili: 1.24, tomato: 1.30, lettuce: 1.16, red: 1.16 };

export function CropPic({ crop, size = 72, front = true, className }: { crop: Crop; size?: number; front?: boolean; className?: string }) {
  const n = `${front ? 'front' : 'top'}-${crop}`;
  return <img className={className} src={pic(`${n}-240`)} srcSet={`${pic(`${n}-240`)} 240w, ${pic(`${n}-480`)} 480w`} sizes={`${size}px`} width={size} height={size} alt="" loading="lazy" draggable={false} />;
}

type Props = {
  model: System;
  plan: P;
  colour?: Colour;
  /** Makes the positions a choice of their own; `name` is the name of the radio group. */
  onPick?: (i: number) => void;
  name?: string;
  active?: number;
  /** Name for each position, read aloud. */
  say?: (i: number, crop: Crop | null) => string;
  label?: string;
};

/** A product seen from above with whatever grows in it. */
export default function Plan({ model, plan, colour = 'white', onPick, name, active, say, label }: Props) {
  const m = AT[model], base = model === 'c03' ? 'plan-c03' : `plan-c08-${colour}`, w = model === 'c03' ? [320, 640] : [600, 1200];
  return (
    <div className={`plan plan-${model}`} style={{ aspectRatio: m.ratio }} role={onPick ? 'radiogroup' : 'img'} aria-label={label}>
      <img src={pic(`${base}-${w[0]}`)} srcSet={w.map((x) => `${pic(`${base}-${x}`)} ${x}w`).join(', ')} sizes={model === 'c03' ? '320px' : '(min-width: 64em) 560px, 92vw'} width={w[1]} height={Math.round(w[1] / m.ratio)} alt="" draggable={false} />
      {m.at.map(([x, y], i) => {
        const crop = plan[i] ?? null;
        const box = { left: `${x}%`, top: `${y}%`, inlineSize: `${m.size}%` };
        const plant = crop && <CropPic key={crop} crop={crop} size={150} front={false} className="plan-in" />;
        const turn = { ['--turn' as string]: `${(i * 67) % 360}deg`, ['--wide' as string]: crop ? WIDE[crop] : 1 };
        return onPick ? (
          <label key={i} className="plan-at" style={{ ...box, ...turn }}>
            <input type="radio" className="sr" name={name} value={i} checked={active === i} aria-label={say?.(i, crop)} onChange={() => onPick(i)} />
            <i aria-hidden="true" />
            {plant}
          </label>
        ) : (
          <span key={i} className="plan-at" style={{ ...box, ...turn }}>{plant}</span>
        );
      })}
    </div>
  );
}
