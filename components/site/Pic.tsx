import pictures from '@/lib/pictures.json';
import { SITE } from '@/lib/site';

type Entry = { w: number; h: number; widths: number[]; alpha?: boolean };
const all = pictures as Record<string, Entry>;

export const picSrc = (name: string, width: number, ext: 'webp' | 'avif' = 'webp') => `${SITE.media}/${name}-${width}.${ext}`;
const set = (name: string, ext: 'webp' | 'avif') => (all[name]?.widths ?? []).map((w) => `${picSrc(name, w, ext)} ${w}w`).join(', ');

type Props = {
  name: string;
  /** Upright version for portrait screens. */
  tall?: string;
  alt: string;
  sizes?: string;
  tallSizes?: string;
  priority?: boolean;
  className?: string;
  imgClass?: string;
  id?: string;
};

/** A picture in AVIF and WebP at several widths, with its size reserved so nothing jumps. */
export default function Pic({ name, tall, alt, sizes = '100vw', tallSizes, priority, className, imgClass, id }: Props) {
  const p = all[name] ?? { w: 16, h: 9, widths: [], alpha: false };
  const t = tall ? all[tall] : undefined;
  const portrait = '(max-aspect-ratio: 1/1)';
  return (
    <picture className={className}>
      {t && <source media={portrait} type="image/avif" srcSet={set(tall!, 'avif')} sizes={tallSizes ?? sizes} width={t.w} height={t.h} />}
      {t && <source media={portrait} type="image/webp" srcSet={set(tall!, 'webp')} sizes={tallSizes ?? sizes} width={t.w} height={t.h} />}
      {!p.alpha && <source type="image/avif" srcSet={set(name, 'avif')} sizes={sizes} />}
      <img
        id={id}
        className={imgClass}
        src={p.widths.length ? picSrc(name, p.widths[0]) : undefined}
        srcSet={set(name, 'webp')}
        sizes={sizes}
        width={p.w}
        height={p.h}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : undefined}
        draggable={false}
      />
    </picture>
  );
}
