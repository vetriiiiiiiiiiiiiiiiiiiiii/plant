'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Locale } from '@/lib/i18n';
import Mark from './Mark';

export type FrameCopy = { brand: string; nav: string[]; l1: string; l2: string; sub: string; cta: string; second: string; dir: 'ltr' | 'rtl' };
type Pics = { a: ReactNode; aTall: ReactNode; b: ReactNode; bTall: ReactNode; c: [ReactNode, ReactNode, ReactNode] };
type Key = 'a' | 'b' | 'c';
export type Direction = { key: Key; name: string; pick?: string; text: { k: string; v: string }[] };

function Bar({ d, phone }: { d: FrameCopy; phone?: boolean }) {
  return (
    <div className="fr-bar">
      <span className="fr-brand"><Mark id={`fr-${phone ? 'p' : 'd'}-${d.dir}-${d.nav[0].length}`} />{d.brand}</span>
      {phone ? <span className="fr-menu"><i /><i /></span> : <span className="fr-nav">{d.nav.map((n) => <span key={n}>{n}</span>)}</span>}
    </div>
  );
}

/** One direction as a screen: live text over the picture, sized in units of the screen it stands for. */
function Frame({ k, phone, lang, d, pics, grid }: { k: Key; phone?: boolean; lang: Locale; d: FrameCopy; pics: Pics; grid: boolean }) {
  const acts = (
    <span className="fr-acts">
      <b className="fr-btn">{d.cta}</b>
      <span className="fr-link">{d.second}</span>
    </span>
  );
  return (
    <div className={`fr fr-${k} ${phone ? 'fr-ph' : 'fr-dt'}`}>
      <div className="fr-in" lang={lang} dir={d.dir}>
        {k === 'c' ? (
          <ol className="fr-three">
            {pics.c.map((p, i) => <li key={i}>{p}<i>{i + 1}</i></li>)}
          </ol>
        ) : (
          <div className="fr-shot">{k === 'a' ? (phone ? pics.aTall : pics.a) : phone ? pics.bTall : pics.b}</div>
        )}
        <Bar d={d} phone={phone} />
        {k === 'b' && <><i className="fr-line" /><i className="fr-line fr-line-2" /></>}
        {k === 'b' && !phone ? (
          <>
            <p className="fr-t1 fr-l1">{d.l1}</p>
            <p className="fr-t1 fr-l2">{d.l2}</p>
            <p className="fr-t2">{d.sub}</p>
            {acts}
          </>
        ) : (
          <div className="fr-text">
            <p className="fr-t1"><span>{d.l1}</span> <span>{d.l2}</span></p>
            <p className="fr-t2">{d.sub}</p>
            {acts}
          </div>
        )}
        {grid && <div className="fr-grid">{Array.from({ length: phone ? 4 : 12 }, (_, i) => <i key={i} />)}</div>}
      </div>
    </div>
  );
}

/** The three directions, with the same product, words and action in each. */
export default function Directions({ copy, pics, list }: { copy: Record<Locale, FrameCopy>; pics: Pics; list: Direction[] }) {
  const [lang, setLang] = useState<Locale>('en');
  const [grid, setGrid] = useState(false);
  const [grey, setGrey] = useState(false);
  const f = { lang, d: copy[lang], pics, grid };
  const names: Record<Locale, string> = { en: 'English', ar: 'العربية', ur: 'اردو' };
  return (
    <div className="dirs" data-grey={grey || undefined}>
      <div className="dir-tools">
        <div className="seg" role="group" aria-label="Language in the screens">
          {(Object.keys(names) as Locale[]).map((l) => (
            <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{names[l]}</button>
          ))}
        </div>
        <button type="button" className="chip" aria-pressed={grid} onClick={() => setGrid(!grid)}>Show the grid</button>
        <button type="button" className="chip" aria-pressed={grey} onClick={() => setGrey(!grey)}>Greyscale</button>
      </div>
      {list.map((x) => (
        <article key={x.key} className="dir" id={`direction-${x.key}`}>
          <header>
            <h2 className="h2">{x.name}</h2>
            {x.pick && <p className="st st-yes">{x.pick}</p>}
          </header>
          <div className="dir-screens">
            <div role="img" aria-label={`${x.name}, on a desktop screen`}><Frame k={x.key} {...f} /></div>
            <div role="img" aria-label={`${x.name}, on a phone`}><Frame k={x.key} phone {...f} /></div>
          </div>
          <dl>
            {x.text.map((t) => (
              <div key={t.k}><dt className="h4">{t.k}</dt><dd>{t.v}</dd></div>
            ))}
          </dl>
        </article>
      ))}
      <section className="dir-thumbs" aria-label="Thumbnail test">
        <p>Reduced to a thumbnail and drained of colour, you should still see one product, what grows in it, and one action.</p>
        <ul>
          {list.map((x) => (
            <li key={x.key}><div role="img" aria-label={`${x.name}, thumbnail`}><Frame k={x.key} {...f} grid={false} /></div></li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------ measured, not claimed */

/** Reads the colour the browser actually paints. */
function painted(css: string): [number, number, number] {
  const c = document.createElement('canvas');
  c.width = c.height = 1;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.fillStyle = css;
  x.fillRect(0, 0, 1, 1);
  const [r, g, b] = x.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}
const lum = (rgb: number[]) => {
  const [r, g, b] = rgb.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: number[], b: number[]) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const hex = (rgb: number[]) => `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;

export type Swatch = { token: string; name: string; use: string };
export type Pair = { on: string; fg: string; what: string; need: number };

export function Palette({ groups, pairs }: { groups: { title: string; items: Swatch[] }[]; pairs: Pair[] }) {
  const [v, setV] = useState<Record<string, [number, number, number]>>({});
  useEffect(() => {
    const s = getComputedStyle(document.documentElement);
    const all = new Set([...groups.flatMap((g) => g.items.map((i) => i.token)), ...pairs.flatMap((p) => [p.on, p.fg])]);
    setV(Object.fromEntries([...all].map((t) => [t, painted(s.getPropertyValue(`--${t}`).trim())])));
  }, [groups, pairs]);
  return (
    <>
      <div className="pal">
        {groups.map((g) => (
          <div key={g.title} className="pal-g">
            <h3 className="h4">{g.title}</h3>
            <ul>
              {g.items.map((i) => (
                <li key={i.token}>
                  <i style={{ background: `var(--${i.token})` }} />
                  <span><b>{i.name}</b><span className="small muted">{i.use}</span></span>
                  <span className="small code">{v[i.token] ? hex(v[i.token]) : ''}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <table className="pairs">
        <caption className="h4">Contrast, measured in this browser</caption>
        <thead><tr><th scope="col">Where</th><th scope="col">Sample</th><th scope="col">Needs</th><th scope="col">Has</th></tr></thead>
        <tbody>
          {pairs.map((p) => {
            const r = v[p.on] && v[p.fg] ? ratio(v[p.on], v[p.fg]) : 0;
            return (
              <tr key={p.what} data-ok={r ? r >= p.need : undefined}>
                <th scope="row">{p.what}</th>
                <td><span className="pair" style={{ background: `var(--${p.on})`, color: `var(--${p.fg})` }}>{p.need > 3 ? 'Level نبتة' : <i style={{ borderColor: `var(--${p.fg})` }} />}</span></td>
                <td>{p.need}:1</td>
                <td>{r ? <span className={r >= p.need ? 'st st-yes' : 'flag'}>{r.toFixed(1)}:1</span> : ''}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}

/** Shows the size, leading and face a line is really set in. */
export function Measured({ children, role }: { children: ReactNode; role: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [t, setT] = useState('');
  useEffect(() => {
    const read = () => {
      const e = box.current?.firstElementChild;
      if (!e) return;
      const s = getComputedStyle(e);
      const face = s.fontFamily.split(',')[0].replace(/["']/g, '').replace(/^__|_[0-9a-f]{6}$/g, '').replace(/_/g, ' ');
      setT(`${Math.round(parseFloat(s.fontSize))}/${Math.round(parseFloat(s.lineHeight))}, ${face}`);
    };
    document.fonts.ready.then(read);
    addEventListener('resize', read);
    return () => removeEventListener('resize', read);
  }, []);
  return (
    <div className="ms">
      <p className="ms-r muted" lang="en" dir="ltr">{role}<br /><span className="num">{t}</span></p>
      <div ref={box}>{children}</div>
    </div>
  );
}

/** The three speeds on the site. */
export function Speeds({ list }: { list: { token: string; name: string; use: string }[] }) {
  const [n, setN] = useState(0);
  return (
    <div className="speeds">
      <ul key={n} data-go={n > 0 || undefined}>
        {list.map((s) => (
          <li key={s.token}>
            <span className="sp-t" style={{ ['--d']: `var(--${s.token})` } as CSSProperties}><i /></span>
            <b className="num">{s.name}</b>
            <span className="muted">{s.use}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn-2" onClick={() => setN(n + 1)}>Play them</button>
    </div>
  );
}
