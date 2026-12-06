/**
 * House lettering for the English hero: a monoline, round-ended display hand with
 * diamond dots taken from Arabic nuqta. Drawn as SVG strokes so it can "write itself"
 * on load. Each glyph is a centre-line path on a grid where y=12 is the ascender,
 * y=54 the x-height, y=94 the baseline and y=130 the descender.
 */

type Glyph = { w: number; d: string; dots?: [number, number][] };

const O = (x = 0) => `M${x} 74a20 20 0 1 0 40 0a20 20 0 1 0 -40 0`;

/*
 * Arabic borrowings: "a" carries the two dots of ya (ي) under it, "b" and "u" carry the single dot
 * of ba (ب) below, "u" sits on ba's flat, upturned boat, and p carries a dot above.
 */
const G: Record<string, Glyph> = {
  a: { w: 40, d: `${O()}M40 54V82q0 12 12 12`, dots: [[10, 120], [32, 120]] },
  b: { w: 40, d: 'M0 12V94H22q18 0 18 -18V72q0 -18 -18 -18H0', dots: [[20, 120]] },
  c: { w: 38, d: 'M38 62A20 20 0 1 0 38 86' },
  d: { w: 40, d: `${O()}M40 12V84q0 10 10 10` },
  e: { w: 40, d: 'M1 74H40A20 20 0 1 0 34 90' },
  f: { w: 28, d: 'M8 94V34q0 -22 22 -22M0 58H26' },
  g: { w: 40, d: `${O()}M40 54V114q0 18 -20 18q-10 0 -16 -6` },
  h: { w: 38, d: 'M0 12V94M0 74a19 20 0 0 1 38 0V94' },
  i: { w: 0, d: 'M0 60V94', dots: [[0, 28]] },
  j: { w: 8, d: 'M8 60V118q0 14 -14 14', dots: [[8, 28]] },
  k: { w: 32, d: 'M0 12V94M30 54L4 80M14 70L32 94' },
  l: { w: 10, d: 'M0 12V84q0 10 10 10' },
  m: { w: 60, d: 'M0 54V94M0 74a15 20 0 0 1 30 0V94M30 74a15 20 0 0 1 30 0V94' },
  n: { w: 38, d: 'M0 54V94M0 74a19 20 0 0 1 38 0V94' },
  o: { w: 40, d: O() },
  p: { w: 40, d: `${O()}M0 54V130`, dots: [[22, 24]] },
  q: { w: 40, d: `${O()}M40 54V130` },
  r: { w: 28, d: 'M0 54V94M0 80q0 -26 28 -26' },
  s: { w: 34, d: 'M34 60q-4 -6 -16 -6q-16 0 -16 10q0 9 16 11q18 2 18 11q0 10 -18 10q-14 0 -18 -7' },
  t: { w: 26, d: 'M8 22V82q0 12 16 12M0 56H26' },
  u: { w: 46, d: 'M0 54V80q0 14 14 14H32q14 0 14 -14V54', dots: [[23, 128]] },
  v: { w: 40, d: 'M0 54L20 94L40 54' },
  w: { w: 60, d: 'M0 54L15 94L30 62L45 94L60 54' },
  x: { w: 36, d: 'M0 54L36 94M36 54L0 94' },
  y: { w: 38, d: 'M0 54V76a19 20 0 0 0 38 0M38 54V114q0 18 -20 18', dots: [[8, 140], [30, 140]] },
  z: { w: 34, d: 'M0 54H34L0 94H34' },
  A: { w: 48, d: 'M0 94L24 12L48 94M9 64H39' },
  B: { w: 36, d: 'M0 94V12H14a18 20 0 0 1 0 40H0M14 52h4a18 21 0 0 1 0 42H0' },
  C: { w: 46, d: 'M46 26A27 41 0 1 0 46 80' },
  D: { w: 44, d: 'M0 12V94H10a34 41 0 0 0 0 -82H0' },
  E: { w: 34, d: 'M34 12H0V94H34M0 52H28' },
  F: { w: 34, d: 'M34 12H0V94M0 52H28' },
  G: { w: 48, d: 'M46 26A27 41 0 1 0 50 64H30' },
  H: { w: 40, d: 'M0 12V94M40 12V94M0 52H40' },
  I: { w: 0, d: 'M0 12V94' },
  K: { w: 36, d: 'M0 12V94M34 12L4 60M16 44L36 94' },
  L: { w: 32, d: 'M0 12V94H32' },
  M: { w: 52, d: 'M0 94V12L26 66L52 12V94' },
  N: { w: 40, d: 'M0 94V12L40 94V12' },
  O: { w: 54, d: 'M0 53a27 41 0 1 0 54 0a27 41 0 1 0 -54 0' },
  P: { w: 36, d: 'M0 94V12H14a20 21 0 0 1 0 42H0' },
  R: { w: 38, d: 'M0 94V12H14a20 21 0 0 1 0 42H0M16 54L38 94' },
  S: { w: 36, d: 'M34 22q-6 -10 -18 -10q-16 0 -16 18q0 14 18 20q18 6 18 22q0 22 -18 22q-14 0 -18 -10' },
  T: { w: 44, d: 'M0 12H44M22 12V94' },
  U: { w: 40, d: 'M0 12V70a20 24 0 0 0 40 0V12' },
  V: { w: 48, d: 'M0 12L24 94L48 12' },
  W: { w: 70, d: 'M0 12L18 94L35 30L52 94L70 12' },
  Y: { w: 44, d: 'M0 12L22 52L44 12M22 52V94' },
  '.': { w: 0, d: '', dots: [[0, 90]] },
  ',': { w: 6, d: 'M6 88L0 104' },
  '-': { w: 22, d: 'M0 72H22' },
  "'": { w: 0, d: 'M0 12V30' },
  '&': { w: 40, d: 'M40 94L6 44q-6 -12 6 -26q10 -10 20 0q8 10 -6 24L8 62q-10 10 -4 22q8 14 24 8q10 -4 14 -24' },
};

const GAP = 20; // advance = glyph width + GAP
const SPACE = 26;
const H = 158;

function layout(text: string) {
  let x = 10;
  const out: { g: Glyph; x: number }[] = [];
  for (const ch of text) {
    if (ch === ' ') {
      x += SPACE;
      continue;
    }
    const g = G[ch] ?? G[ch.toLowerCase()] ?? G[ch.toUpperCase()];
    if (!g) {
      x += SPACE;
      continue;
    }
    out.push({ g, x });
    x += g.w + GAP;
  }
  return { glyphs: out, width: x - GAP + 10 };
}

/** True when every non-space character in the text has a drawn glyph. */
export function canLetter(text: string) {
  return [...text].every((c) => c === ' ' || G[c] || G[c.toLowerCase()] || G[c.toUpperCase()]);
}

const diamond = (x: number, y: number) => `M${x} ${y - 10}l10 10l-10 10l-10 -10z`;

export default function Lettering({ lines, delay = 0.2 }: { lines: string[]; delay?: number }) {
  const laid = lines.map(layout);
  const maxW = Math.max(...laid.map((l) => l.width));
  let n = 0;
  return (
    <span className="lettering" style={{ ['--k' as string]: `min(1.12px, calc((100vw - var(--gutter, 48px) * 2) / ${maxW}))` }}>
      {laid.map((l, li) => (
        <svg
          key={li}
          className="lettering-line"
          viewBox={`0 0 ${l.width} ${H}`}
          style={{ width: `calc(var(--k) * ${l.width})`, height: `calc(var(--k) * ${H})` }}
          aria-hidden="true"
          focusable="false"
        >
          {l.glyphs.map(({ g, x }, gi) => {
            const d = delay + n++ * 0.045;
            return (
              <g key={gi} transform={`translate(${x} 0)`} style={{ ['--d' as string]: `${d.toFixed(3)}s` }}>
                {g.d && <path className="lt-stroke" d={g.d} pathLength={1} />}
                {g.dots?.map(([dx, dy], k) => <path key={k} className="lt-dot" d={diamond(dx, dy)} />)}
              </g>
            );
          })}
        </svg>
      ))}
    </span>
  );
}
