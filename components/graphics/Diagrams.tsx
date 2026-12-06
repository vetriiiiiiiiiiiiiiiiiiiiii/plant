import type { ReactNode } from 'react';
import { rng } from './procedural';

/**
 * Technical figure system. Every figure shares a drafting frame: corner
 * registration marks, edge ticks and a figure index. All motion is CSS
 * (classes dg-*) so prefers-reduced-motion stops it globally.
 */
function Frame({ n, children, className, label }: { n: string; children: ReactNode; className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 400 250" className={`draw ${className ?? ''}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} fill="none" stroke="currentColor" strokeWidth="1">
      <g strokeOpacity="0.5">
        <path d="M4 16V4h12M384 4h12v12M396 234v12h-12M16 246H4v-12" />
        {Array.from({ length: 19 }, (_, i) => (
          <line key={i} x1={20 + i * 20} y1="4" x2={20 + i * 20} y2={i % 5 === 0 ? 10 : 7} />
        ))}
        {Array.from({ length: 11 }, (_, i) => (
          <line key={'v' + i} x1="4" y1={20 + i * 20} x2={i % 5 === 0 ? 10 : 7} y2={20 + i * 20} />
        ))}
      </g>
      <g fill="currentColor" stroke="none" fontFamily="var(--font-plexmono), monospace" fontSize="8" letterSpacing="1.4" opacity="0.7">
        <text x="384" y="242" textAnchor="end" direction="ltr">{n}</text>
      </g>
      {children}
    </svg>
  );
}

const T = ({ x, y, children, anchor = 'start', o = 0.85 }: { x: number; y: number; children: ReactNode; anchor?: 'start' | 'middle' | 'end'; o?: number }) => (
  <text x={x} y={y} textAnchor={anchor} fill="currentColor" stroke="none" fontFamily="var(--f-mono)" fontSize="8.5" letterSpacing="1" opacity={o}>
    {children}
  </text>
);

function Crop({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 C-6 -3 -9 -8 -8 -13 C-3 -11 0 -6 0 0 C0 -6 3 -11 8 -13 C9 -8 6 -3 0 0 Z M0 0 C-3 4 -8 5 -11 3 M0 0 C3 4 8 5 11 3" />
    </g>
  );
}
function Weed({ x, y }: { x: number; y: number }) {
  return <path transform={`translate(${x} ${y})`} d="M0 0 l-4 -5 M0 0 l5 -4 M0 0 l1 6 M0 0 l-6 2 M0 0 l5 4" />;
}

/** Crop / weed identification from above. */
export function VisionDiagram({ crop = 'CROP', weed = 'WEED', className }: { crop?: string; weed?: string; className?: string }) {
  const rows = [70, 125, 180];
  const weeds = [
    [92, 98], [210, 152], [300, 100], [158, 206], [338, 154],
  ];
  return (
    <Frame n="01" className={className}>
      {rows.map((y) => (
        <g key={y}>
          <line x1="24" y1={y + 6} x2="376" y2={y + 6} strokeOpacity="0.18" strokeDasharray="1 4" />
          {Array.from({ length: 8 }, (_, i) => (
            <Crop key={i} x={44 + i * 44} y={y} />
          ))}
        </g>
      ))}
      <g strokeOpacity="0.9">
        {weeds.map(([x, y], i) => (
          <Weed key={i} x={x} y={y} />
        ))}
      </g>
      <g className="dg-scan">
        <rect x="-30" y="34" width="30" height="190" fill="currentColor" fillOpacity="0.08" stroke="none" />
        <line x1="0" y1="30" x2="0" y2="228" strokeWidth="1.2" />
      </g>
      <g className="dg-pulse" strokeWidth="1.1">
        {weeds.map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path d="M-11 -6 v-5 h5 M6 -11 h5 v5 M11 6 v5 h-5 M-6 11 h-5 v-5" />
          </g>
        ))}
        <T x={weeds[2][0] + 14} y={weeds[2][1] - 8}>{weed}</T>
      </g>
      <g strokeOpacity="0.55" strokeDasharray="2 2">
        <rect x="211" y="105" width="22" height="24" />
      </g>
      <T x={238} y={102} o={0.6}>{crop}</T>
    </Frame>
  );
}

/** Boom with nozzles that open only above targets. */
export function SprayDiagram({ className }: { className?: string }) {
  const nozzles = [60, 100, 140, 180, 220, 260, 300, 340];
  const active = new Set([100, 220, 300]);
  return (
    <Frame n="02" className={className}>
      <line x1="40" y1="60" x2="360" y2="60" strokeWidth="2" />
      <path d="M200 30 v30 M180 30 h40" />
      {nozzles.map((x) => (
        <g key={x}>
          <path d={`M${x} 60 v8 l-3 4 h6 l-3 -4`} />
          {active.has(x) && (
            <path className="dg-spray" d={`M${x} 74 L${x - 18} 196 L${x + 18} 196 Z`} fill="currentColor" fillOpacity="0.12" strokeOpacity="0.6" strokeDasharray="2 3" />
          )}
        </g>
      ))}
      <line x1="24" y1="200" x2="376" y2="200" />
      <g strokeOpacity="0.3">
        {Array.from({ length: 35 }, (_, i) => (
          <line key={i} x1={26 + i * 10} y1="200" x2={20 + i * 10} y2="210" />
        ))}
      </g>
      {[60, 140, 180, 260, 340].map((x) => (
        <g key={x} transform={`translate(${x} 200)`}>
          <path d="M0 0 V-22 M0 -10 C-6 -12 -10 -16 -10 -22 M0 -14 C6 -16 9 -20 9 -26" />
        </g>
      ))}
      {[100, 220, 300].map((x) => (
        <Weed key={x} x={x} y={194} />
      ))}
      <path d="M40 228 h320" strokeOpacity="0.4" />
      <path d="M40 224 v8 M360 224 v8" strokeOpacity="0.4" />
    </Frame>
  );
}

/** Serpentine route across rows with a moving platform. */
export function RouteDiagram({ className }: { className?: string }) {
  const route = 'M50 60 H350 C370 60 370 95 350 95 H50 C30 95 30 130 50 130 H350 C370 130 370 165 350 165 H50 C30 165 30 200 50 200 H350';
  return (
    <Frame n="03" className={className}>
      <rect x="40" y="44" width="320" height="172" strokeOpacity="0.35" strokeDasharray="4 4" />
      {[60, 95, 130, 165, 200].map((y) => (
        <g key={y} strokeOpacity="0.25">
          {Array.from({ length: 30 }, (_, i) => (
            <circle key={i} cx={56 + i * 10} cy={y} r="1.2" />
          ))}
        </g>
      ))}
      <path d={route} strokeOpacity="0.35" />
      <path d={route} className="dg-dash" strokeWidth="1.5" strokeDasharray="6 1200" />
      <g className="dg-rover" style={{ offsetPath: `path('${route}')` }}>
        <rect x="-8" y="-6" width="16" height="12" fill="var(--bg, #0c0b09)" />
        <path d="M-8 -6 h16 v12 h-16 z M-8 -3 h16 M-8 3 h16" />
        <path d="M8 0 l22 -10 v20 z" fill="currentColor" fillOpacity="0.1" strokeOpacity="0.4" />
      </g>
    </Frame>
  );
}

/** Soil section with cultivation tines. */
export function CultivationDiagram({ className }: { className?: string }) {
  const r = rng(11);
  return (
    <Frame n="04" className={className}>
      <path d="M24 120 C80 116 120 124 180 119 S300 116 376 121" />
      <g strokeOpacity="0.25">
        {Array.from({ length: 6 }, (_, i) => (
          <path key={i} d={`M24 ${140 + i * 16} C110 ${136 + i * 16} 260 ${144 + i * 16} 376 ${139 + i * 16}`} strokeDasharray={i % 2 ? '1 5' : '6 4'} />
        ))}
      </g>
      <g fill="currentColor" stroke="none" opacity="0.5">
        {Array.from({ length: 60 }, (_, i) => (
          <circle key={i} cx={30 + r() * 340} cy={128 + r() * 100} r={r() * 1.4 + 0.3} />
        ))}
      </g>
      <g className="dg-tines">
        <rect x="80" y="44" width="150" height="16" />
        {[95, 125, 155, 185, 215].map((x) => (
          <path key={x} d={`M${x} 60 V136 C${x} 146 ${x + 6} 150 ${x + 14} 150`} strokeWidth="1.4" />
        ))}
        <path d="M230 52 H300" strokeDasharray="3 3" />
      </g>
      {[300, 330, 352].map((x) => (
        <g key={x} transform={`translate(${x} 119)`}>
          <path d="M0 0 V-18 M0 -8 C-5 -10 -8 -13 -8 -18 M0 -12 C5 -14 7 -17 7 -22" />
        </g>
      ))}
      <path d="M44 150 v-30 M40 150 h8 M40 120 h8" strokeOpacity="0.5" />
    </Frame>
  );
}

/** Platform side elevation with exploded attachments. */
export function ModularDiagram({ className }: { className?: string }) {
  return (
    <Frame n="05" className={className}>
      <g>
        <rect x="120" y="54" width="160" height="34" rx="3" />
        <path d="M140 54 V36 h10 V54 M200 36 h60" strokeOpacity="0.6" />
        <rect x="104" y="88" width="192" height="26" rx="13" />
        <g strokeOpacity="0.5">
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1={118 + i * 15} y1="88" x2={118 + i * 15} y2="114" />
          ))}
        </g>
        <circle cx="117" cy="101" r="8" />
        <circle cx="283" cy="101" r="8" />
      </g>
      <g strokeDasharray="3 3" strokeOpacity="0.5">
        <path d="M200 114 V138 M90 138 H310 M90 138 V150 M200 138 V150 M310 138 V150" />
      </g>
      <g className="dg-float">
        <path d="M50 160 H130 M60 160 v12 l-4 5 M80 160 v12 l-4 5 M100 160 v12 l-4 5 M120 160 v12 l-4 5" />
      </g>
      <g className="dg-float" style={{ animationDelay: '-1s' }}>
        {[170, 186, 202, 218, 234].map((x) => (
          <path key={x} d={`M${x} 158 V188 c0 6 4 8 8 8`} />
        ))}
        <path d="M164 158 h76" />
      </g>
      <g className="dg-float" style={{ animationDelay: '-2s' }}>
        <path d="M270 158 h80 v14 h-80 z" />
        {[280, 296, 312, 328, 344].map((x) => (
          <path key={x} d={`M${x} 172 l-6 18 M${x} 172 l6 18`} strokeOpacity="0.8" />
        ))}
      </g>
      <g fontSize="8">
        <T x={90} y={220} anchor="middle" o={0.6}>A</T>
        <T x={202} y={220} anchor="middle" o={0.6}>B</T>
        <T x={310} y={220} anchor="middle" o={0.6}>C</T>
      </g>
    </Frame>
  );
}

/** Abstract crop map — visual pattern, not data. */
export function CropMapDiagram({ className }: { className?: string }) {
  const r = rng(29);
  const cells: { x: number; y: number; o: number; d: number }[] = [];
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 16; x++) {
      const cx = x - 7.5, cy = y - 3.5;
      const o = 0.12 + 0.6 * Math.max(0, 1 - Math.sqrt(cx * cx * 0.08 + cy * cy * 0.25)) + r() * 0.2;
      cells.push({ x: 40 + x * 20, y: 46 + y * 20, o, d: (x + y) * 0.06 });
    }
  return (
    <Frame n="06" className={className}>
      {cells.map((c, i) => (
        <rect key={i} className="dg-cell" x={c.x} y={c.y} width="17" height="17" fill="currentColor" fillOpacity={c.o} stroke="none" style={{ animationDelay: `${c.d}s` }} />
      ))}
      <rect x="38" y="44" width="322" height="162" strokeOpacity="0.4" />
      <path d="M38 222 h322" strokeOpacity="0.4" />
      {Array.from({ length: 9 }, (_, i) => (
        <line key={i} x1={38 + i * 40.25} y1="218" x2={38 + i * 40.25} y2="226" strokeOpacity="0.4" />
      ))}
    </Frame>
  );
}

/** Growing tower elevation with water circuit and light bars. */
export function TowerSection({ className }: { className?: string }) {
  const tiers = [50, 85, 120, 155, 190];
  return (
    <Frame n="07" className={className}>
      <rect x="170" y="36" width="60" height="186" rx="4" />
      <rect x="140" y="222" width="120" height="12" rx="2" />
      <path d="M126 30 V222 M274 30 V222" strokeWidth="1.6" />
      <path className="dg-glow" d="M126 40 V214 M274 40 V214" strokeWidth="3" strokeOpacity="0.5" />
      {tiers.map((y, i) => (
        <g key={y}>
          <path d={`M170 ${y} l-18 8 M230 ${y} l18 8`} />
          <Crop x={150} y={y + 6} s={0.9} />
          <Crop x={250} y={y + 6} s={0.9} />
          {i % 2 === 0 && <path d={`M160 ${y + 10} c-2 8 -6 12 -10 14 M240 ${y + 10} c2 8 6 12 10 14`} strokeOpacity="0.45" />}
        </g>
      ))}
      <path d="M200 228 V44" strokeOpacity="0.3" />
      <path className="dg-flow" d="M200 228 V44" strokeWidth="1.6" strokeDasharray="4 10" />
      <path className="dg-flow down" d="M186 44 V228 M214 44 V228" strokeDasharray="2 12" strokeOpacity="0.7" />
      <path d="M300 36 h40 M300 222 h40 M320 36 v186" strokeOpacity="0.45" />
      <path d="M316 40 l4 -4 4 4 M316 218 l4 4 4 -4" strokeOpacity="0.45" />
      <path d="M60 128 h50" strokeOpacity="0.45" strokeDasharray="2 3" />
      <circle cx="56" cy="128" r="3" />
    </Frame>
  );
}

/** Four-stage loop shared by tower and field. */
export function EcosystemDiagram({ active, labels, className }: { active: number; labels: string[]; className?: string }) {
  const R = 150;
  const nodes = labels.map((_, i) => {
    const a = -Math.PI / 2 + (i / labels.length) * Math.PI * 2;
    return { x: 220 + Math.cos(a) * R, y: 200 + Math.sin(a) * R };
  });
  return (
    <svg viewBox="0 0 440 400" className={`draw ${className ?? ''}`} aria-hidden="true" fill="none" stroke="currentColor">
      <circle cx="220" cy="200" r={R} strokeOpacity="0.25" />
      <circle cx="220" cy="200" r={R} className="dg-orbit" strokeDasharray="2 940" strokeWidth="3" strokeLinecap="round" />
      <circle cx="220" cy="200" r={R - 44} strokeOpacity="0.15" strokeDasharray="1 5" />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <line key={i} x1={220 + Math.cos(a) * 60} y1={200 + Math.sin(a) * 60} x2={220 + Math.cos(a) * 76} y2={200 + Math.sin(a) * 76} strokeOpacity="0.4" />;
      })}
      <path d="M220 150 L270 200 L220 250 L170 200 Z" strokeOpacity="0.7" />
      <path d="M185 165 h70 v70 h-70 z" strokeOpacity="0.35" />
      <g transform="translate(220 200)">
        <path d="M0 18 V-14 M0 -2 C-8 -4 -12 -9 -13 -16 M0 -2 C8 -4 12 -9 13 -16" strokeWidth="1.4" />
      </g>
      {nodes.map((p, i) => (
        <g key={i} style={{ transition: 'opacity .6s' }} opacity={i === active ? 1 : 0.45}>
          <circle cx={p.x} cy={p.y} r={i === active ? 18 : 10} fill={i === active ? 'currentColor' : 'var(--ink)'} style={{ transition: 'r .6s' }} />
          <text x={p.x} y={p.y + (i === 2 ? 40 : i === 0 ? -30 : 4)} dx={i === 1 ? 30 : i === 3 ? -30 : 0} textAnchor={i === 1 ? 'start' : i === 3 ? 'end' : 'middle'} fill="currentColor" stroke="none" fontFamily="var(--f-mono)" fontSize="12" letterSpacing="1">
            {String(i + 1).padStart(2, '0')}
          </text>
        </g>
      ))}
    </svg>
  );
}

/* ---------- Glyphs (applications & principles) ---------- */
const G = ({ children, className }: { children: ReactNode; className?: string }) => (
  <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    {children}
  </svg>
);

export const glyphs = {
  field: (c?: string) => (
    <G className={c}>
      <path d="M4 50 L22 24 H60 L44 50 Z" />
      <path d="M10 41 H50 M15 33 H55 M19 28 H57" strokeOpacity="0.6" />
      <path d="M30 18 h8 v6 h-8 z M34 18 v-6" />
    </G>
  ),
  greenhouse: (c?: string) => (
    <G className={c}>
      <path d="M8 54 V30 C8 18 20 10 32 10 C44 10 56 18 56 30 V54 Z" />
      <path d="M32 10 V54 M8 34 H56 M14 20 L50 20" strokeOpacity="0.5" />
      <path d="M20 54 v-8 M44 54 v-8 M20 46 c-3 -1 -5 -4 -5 -7 M44 46 c3 -1 5 -4 5 -7" />
    </G>
  ),
  indoor: (c?: string) => (
    <G className={c}>
      <rect x="20" y="6" width="24" height="52" rx="2" />
      <path d="M14 6 V58 M50 6 V58" strokeOpacity="0.5" />
      {[14, 26, 38, 50].map((y) => (
        <path key={y} d={`M32 ${y + 4} c-5 -1 -8 -4 -8 -8 M32 ${y + 4} c5 -1 8 -4 8 -8`} />
      ))}
    </G>
  ),
  hospitality: (c?: string) => (
    <G className={c}>
      <path d="M10 44 H54 M14 44 C14 32 22 24 32 24 C42 24 50 32 50 44" />
      <path d="M32 24 V18 M28 18 h8" />
      <path d="M20 52 H44" strokeOpacity="0.5" />
      <path d="M46 16 c-4 -1 -6 -4 -6 -8 c4 0 6 3 6 8 c0 -5 2 -8 6 -8 c0 4 -2 7 -6 8" />
    </G>
  ),
  residential: (c?: string) => (
    <G className={c}>
      <path d="M8 56 V22 L32 6 L56 22 V56 Z" />
      <path d="M24 56 V38 C24 33 28 30 32 30 C36 30 40 33 40 38 V56" />
      <path d="M32 30 V22 M32 26 c-4 0 -6 -3 -6 -6 M32 26 c4 0 6 -3 6 -6" />
    </G>
  ),
  institution: (c?: string) => (
    <G className={c}>
      <path d="M6 22 L32 8 L58 22 Z M10 54 H54 M12 22 V54 M52 22 V54" />
      <circle cx="32" cy="38" r="9" />
      <path d="M32 29 V47 M23 38 H41" strokeOpacity="0.5" />
    </G>
  ),
  roots: (c?: string) => (
    <G className={c}>
      <path d="M6 30 H58" strokeDasharray="2 3" />
      <path d="M32 30 V8 M32 16 c-6 0 -10 -4 -10 -8 M32 16 c6 0 10 -4 10 -8" />
      <path d="M32 30 C30 40 26 46 20 56 M32 30 C34 40 38 46 44 56 M32 30 V58" strokeOpacity="0.7" />
      <path d="M10 44 c4 -2 8 2 12 0 M42 50 c4 -2 8 2 12 0" strokeOpacity="0.5" />
    </G>
  ),
  light: (c?: string) => (
    <G className={c}>
      <path d="M8 10 H56" strokeWidth="2.4" />
      <path d="M16 14 L12 30 M32 14 V30 M48 14 L52 30" strokeOpacity="0.5" strokeDasharray="2 3" />
      <path d="M32 56 V36 M32 44 c-6 0 -9 -4 -9 -8 M32 44 c6 0 9 -4 9 -8" />
      <path d="M14 56 H50" />
    </G>
  ),
  vertical: (c?: string) => (
    <G className={c}>
      <path d="M24 4 V60 M40 4 V60" />
      {[12, 26, 40, 54].map((y) => (
        <path key={y} d={`M24 ${y} c-5 -1 -9 -4 -10 -8 M40 ${y} c5 -1 9 -4 10 -8`} />
      ))}
      <path d="M32 4 V60" strokeOpacity="0.4" strokeDasharray="2 3" />
    </G>
  ),
  closed: (c?: string) => (
    <G className={c}>
      <path d="M32 4 L60 32 L32 60 L4 32 Z" />
      <circle cx="32" cy="32" r="14" strokeOpacity="0.5" />
      <path d="M32 40 V26 M32 31 c-4 0 -6 -3 -6 -6 M32 31 c4 0 6 -3 6 -6" />
    </G>
  ),
};

export const appGlyphOrder = ['field', 'greenhouse', 'indoor', 'hospitality', 'residential', 'institution'] as const;

/** Larger environment illustrations for the growing page cards. */
export function EnvArt({ kind }: { kind: 'residential' | 'commercial' }) {
  const r = rng(kind === 'residential' ? 4 : 9);
  return (
    <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`env-${kind}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={kind === 'residential' ? '#2c261c' : '#1a2a20'} />
          <stop offset="1" stopColor="#0c0b09" />
        </linearGradient>
      </defs>
      <rect width="400" height="500" fill={`url(#env-${kind})`} />
      <g fill="none" stroke="#c9a35a" strokeWidth="1">
        {kind === 'residential' ? (
          <>
            <path d="M60 80 V300 M340 80 V300" strokeOpacity="0.3" />
            <path d="M150 300 V150 C150 110 175 90 200 90 C225 90 250 110 250 150 V300" strokeOpacity="0.55" />
            <path d="M160 300 V154 C160 118 180 100 200 100 C220 100 240 118 240 154 V300" strokeOpacity="0.25" />
            {Array.from({ length: 6 }, (_, i) => (
              <path key={i} d={`M150 ${160 + i * 24} h100`} strokeOpacity="0.15" />
            ))}
            <path d="M20 300 H380" />
            <rect x="96" y="196" width="34" height="104" rx="3" />
            {[210, 236, 262].map((y) => (
              <path key={y} d={`M113 ${y + 10} c-6 -1 -10 -5 -10 -10 M113 ${y + 10} c6 -1 10 -5 10 -10`} stroke="#9bb070" />
            ))}
            <path d="M88 196 V300 M138 196 V300" stroke="#e6cc90" strokeOpacity="0.7" />
          </>
        ) : (
          <>
            {Array.from({ length: 5 }, (_, row) =>
              Array.from({ length: 7 }, (_, i) => {
                const s = 0.5 + row * 0.18;
                const x = 200 + (i - 3) * 62 * s;
                const y = 140 + row * 60;
                return (
                  <g key={`${row}-${i}`} transform={`translate(${x} ${y}) scale(${s})`} opacity={0.3 + row * 0.15}>
                    <rect x="-12" y="-60" width="24" height="90" rx="2" />
                    {[-48, -28, -8, 12].map((yy) => (
                      <path key={yy} d={`M0 ${yy + 6} c-6 -1 -9 -4 -9 -8 M0 ${yy + 6} c6 -1 9 -4 9 -8`} stroke="#9bb070" />
                    ))}
                  </g>
                );
              }),
            )}
            <path d="M0 470 L200 120 L400 470" strokeOpacity="0.15" />
          </>
        )}
      </g>
      <g fill="#e6cc90">
        {Array.from({ length: 40 }, (_, i) => (
          <circle key={i} cx={r() * 400} cy={r() * 500} r={r() * 0.9 + 0.2} opacity={r() * 0.5} />
        ))}
      </g>
    </svg>
  );
}
