import { SITE } from '@/lib/site';

type Shape = 'wide' | 'tall' | 'mid';
const WIDTHS: Record<Shape, number[]> = { wide: [1300, 2600], tall: [600, 1000], mid: [750, 1500] };
const SIZE: Record<Shape, [number, number]> = { wide: [2600, 1000], tall: [1000, 2000], mid: [1500, 1200] };
/** How wide each picture is drawn, see `.w3-pic` and `.pick-frame`. */
const DRAWN: Record<Shape, string> = { wide: 'max(140vw, 276vh)', tall: 'max(105vw, 71vh)', mid: '(min-width: 64em) max(62vw, 125vh), 125vw' };
const set = (name: string, k: Shape, type: string) => WIDTHS[k].map((w) => `${SITE.world}/${name}-${k}-${w}.${type} ${w}w`).join(', ');

function Shot({ name, alt, className, mid, first }: { name: string; alt: string; className?: string; mid?: boolean; first?: boolean }) {
  const main: Shape = mid ? 'mid' : 'wide', upright = '(max-aspect-ratio: 1/1)';
  return (
    <picture className={className}>
      {!mid && <source media={upright} type="image/avif" srcSet={set(name, 'tall', 'avif')} sizes={DRAWN.tall} width={1000} height={2000} />}
      <source type="image/avif" srcSet={set(name, main, 'avif')} sizes={DRAWN[main]} />
      {!mid && <source media={upright} type="image/webp" srcSet={set(name, 'tall', 'webp')} sizes={DRAWN.tall} width={1000} height={2000} />}
      <img src={`${SITE.world}/${name}-${main}-${WIDTHS[main][0]}.webp`} srcSet={set(name, main, 'webp')} sizes={DRAWN[main]} width={SIZE[main][0]} height={SIZE[main][1]} alt={alt} draggable={false} loading="lazy" fetchPriority={first ? 'high' : undefined} decoding="async" />
    </picture>
  );
}

/**
 * The scene as a picture. The 3D view is laid exactly over it, so its box is also the camera's.
 * With `start` there are two: the beginning, from which the live view takes over, and the finished
 * scene for everybody who sees it without motion. The hidden one is never loaded.
 */
export default function Still({ name, start, alt, first = false, mid = false, frame = true, className = '' }: { name: string; start?: string; alt: string; first?: boolean; mid?: boolean; frame?: boolean; className?: string }) {
  return (
    <span className={`w3-pic ${mid ? 'w3-mid' : ''} ${className}`} data-frame={frame ? '' : undefined}>
      {start && <Shot name={start} alt={alt} className="w3-start" mid={mid} first={first} />}
      <Shot name={name} alt={alt} className={start ? 'w3-end' : undefined} mid={mid} first={first} />
    </span>
  );
}
