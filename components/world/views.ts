import { Engine, Part, clamp, ease, lerp, mix3, norm, out3, type Cam, type Vec } from './engine';
import { Machine, type Crop } from './machine';

/** What an act knows at each moment. */
export type Now = {
  t: number; dt: number;
  /** 0 to 1 while the scene builds itself; 1 when a picture was already there. */
  intro: number;
  /** 0 at the top of the page, 1 when the opening has scrolled away. */
  away: number;
  /** Scroll through an opening that holds still, 0 to 1. */
  hold: number;
  /** How far the visitor has turned the machine, in radians. */
  turn: number;
  /** A standing picture: words above, product below. */
  tall?: boolean;
  /** The page reads from the right. */
  rtl?: boolean;
  /** Which of several things to show; all when empty. */
  only?: number[];
  ask: Ask;
};
/** What the page asks for. */
export type Ask = { crops?: (Crop | null)[]; evening?: boolean; black?: boolean; low?: boolean; seeds?: boolean; full?: boolean; lift?: number | null; step?: number; tool?: Tool };
export type Tool = 'bare' | 'boom' | 'blade' | 'mill';
type Scene = Record<string, never> & object;
type Act = { build: (e: Engine) => unknown; step: (e: Engine, n: Now, s: never) => void };
export type View = {
  packs: string[]; maps: string[]; top: 'walnut' | 'oak' | 'soil';
  at: Vec; to: Vec;
  /** Height of the picture as an angle: lying picture, standing picture. */
  fov: [number, number];
  act: keyof typeof ACTS;
  /** Dragging turns the machine itself, all the way round. */
  spin?: boolean;
  /** How far the camera may swing, in radians. */
  swing?: number;
  /** Shows only these things of the scene. */
  only?: number[];
  /** What a standing picture does differently. */
  tall?: { at?: Vec; to?: Vec; only?: number[] };
  /** A chooser: one nearly square picture instead of a lying and a standing one. */
  mid?: boolean;
  /** There is a still picture of the beginning; the scene builds itself from there. */
  start?: boolean;
  /** Scroll positions (0 to 1) at which the next words appear. */
  scenes?: number[];
  /** Ground under the menu in each of them. */
  tones?: ('day' | 'night' | 'solid')[];
};
/** Shapes of the still pictures: lying, standing, and nearly square for the choosers. */
export const RATIO = { wide: 2.6, tall: 0.5, mid: 1.25 } as const;

const DESK = ['c03', 'parts', 'sprout', 'props'], KITCHEN = ['c08', 'parts', 'sprout', 'props'];
export const CROPS: Crop[] = ['chili', 'basil', 'mint', 'tomato', 'lettuce', 'red'];
export const MIX3: Crop[] = ['chili', 'chili', 'chili'];
export const MIX8: Crop[] = ['lettuce', 'red', 'basil', 'lettuce', 'tomato', 'chili', 'basil', 'tomato'];

export const VIEWS = {
  home: { packs: [...DESK, 'chili'], maps: ['c03', 'c08'], top: 'walnut', at: [-0.05, 0.40, 1.42], to: [0.01, 0.232, 0], fov: [24, 50], act: 'home', start: true, scenes: [0.095, 0.275, 0.455, 0.635, 0.815], tones: ['day', 'day', 'night', 'solid', 'night', 'day'] },
  c03: { packs: [...DESK, 'chili'], maps: ['c03'], top: 'walnut', at: [0, 0.42, 1.5], to: [0, 0.208, 0], fov: [23, 23], act: 'pick', mid: true, spin: true, start: true },
  grow: { packs: [...DESK, 'tomato'], maps: ['c03'], top: 'walnut', at: [-0.125, 0.300, 0.56], to: [0.000, 0.120, -0.012], fov: [24, 24], act: 'stages', mid: true, swing: 0.12 },
  c08: { packs: [...KITCHEN, 'lettuce', 'red', 'basil', 'tomato', 'chili'], maps: ['c08'], top: 'oak', at: [0, 0.46, 1.6], to: [0, 0.202, 0], fov: [23, 23], act: 'pick8', mid: true, spin: true, start: true },
  supplies: { packs: ['c03', 'parts', 'sprout', 'props', 'shelf'], maps: [], top: 'oak', at: [0.04, 0.26, 0.72], to: [0.035, 0.052, 0], fov: [28, 54], act: 'shelf', tall: { at: [-0.02, 0.27, 0.72], to: [-0.042, 0.060, 0], only: [0, 1, 2, 3, 4, 5, 6] } },
  pods: { packs: ['c03', 'parts', 'sprout', 'props', 'shelf'], maps: [], top: 'oak', at: [-0.10, 0.17, 0.42], to: [-0.085, 0.032, 0.01], fov: [23, 38], act: 'shelf', only: [0, 1, 2, 3, 4] },
  spares: { packs: ['c03', 'parts', 'sprout', 'props', 'shelf'], maps: [], top: 'oak', at: [0.0, 0.17, 0.42], to: [0.012, 0.030, 0.02], fov: [23, 38], act: 'shelf', only: [4, 5, 6] },
  'plant-food': { packs: ['c03', 'parts', 'sprout', 'props', 'shelf'], maps: [], top: 'oak', at: [0.12, 0.20, 0.52], to: [0.128, 0.076, -0.03], fov: [25, 40], act: 'shelf', only: [7] },
  seeds: { packs: ['c03', 'parts', 'sprout', 'props', 'shelf'], maps: [], top: 'oak', at: [0.20, 0.17, 0.44], to: [0.206, 0.052, 0], fov: [25, 40], act: 'shelf', only: [8, 9] },
  gifting: { packs: [...DESK, 'basil', 'box'], maps: ['c03'], top: 'walnut', at: [-0.04, 0.42, 1.6], to: [0.05, 0.215, 0], fov: [24, 48], act: 'gift', start: true, tall: { to: [0.085, 0.235, 0] } },
  support: { packs: [...DESK, 'basil'], maps: ['c03'], top: 'walnut', at: [0.10, 0.36, 1.10], to: [0, 0.190, 0], fov: [27, 50], act: 'care' },
  about: { packs: ['c03', 'c08', 'parts', 'sprout', 'props', 'chili', 'lettuce', 'red', 'basil', 'tomato'], maps: ['c03', 'c08'], top: 'oak', at: [-0.10, 0.46, 1.95], to: [-0.06, 0.232, 0], fov: [29, 47], act: 'both', start: true, tall: { at: [-0.06, 0.56, 1.92], to: [0.0, 0.215, 0] } },
  welcome: { packs: ['c03', 'c08', 'parts', 'sprout', 'props', 'chili', 'lettuce', 'red', 'basil', 'tomato', 'mazraa', 'falaj'], maps: ['c03', 'c08'], top: 'oak', at: [-0.12, 0.40, 1.85], to: [-0.035, 0.362, 0], fov: [31, 46], act: 'falaj', start: true, scenes: [0.125, 0.382, 0.612], tones: ['night', 'night', 'night', 'night'] },
  farms: { packs: ['rover', 'field'], maps: [], top: 'soil', at: [0.93, 0.225, 0.80], to: [0.0, 0.145, 0.0], fov: [24, 54], act: 'rows', swing: 0.10 },
  flight: { packs: ['rover', 'field'], maps: [], top: 'soil', at: [0.98, 0.115, 0.60], to: [0.0, 0.120, 0.0], fov: [26, 50], act: 'flight', swing: 0.06 },
  machine: { packs: ['rover', 'field'], maps: [], top: 'soil', at: [0.86, 0.275, 0.98], to: [0.0, 0.134, 0.0], fov: [22.5, 22.5], act: 'yard', mid: true, spin: true, swing: 0.10 },
  desk: { packs: ['c03', 'parts', 'sprout', 'props'], maps: [], top: 'walnut', at: [0.24, 0.34, 1.10], to: [0.24, 0.13, 0], fov: [24, 34], act: 'bare' },
} satisfies Record<string, View>;
export type ViewName = keyof typeof VIEWS;

/** The ride on the homepage: how far it goes in chapters, where the C08 stands, what has to be fetched for it. */
const RIDE = 5.55, EAST = 1.35, BIG = ['c08', 'lettuce', 'red', 'basil', 'tomato'];
/** Camera for each chapter: from, to. */
const RIDES: Record<'wide' | 'tall', [Vec, Vec][]> = {
  wide: [[[-0.05, 0.40, 1.42], [0.01, 0.232, 0]], [[-0.22, 0.46, 1.66], [0.0, 0.305, 0]], [[-0.06, 0.180, 0.53], [0.012, 0.212, 0]], [[-0.130, 0.470, 0.45], [0.002, 0.118, -0.022]], [[-0.10, 0.285, 1.42], [0.03, 0.236, 0]], [[EAST, 0.46, 1.62], [EAST, 0.215, 0]]],
  tall: [[[-0.05, 0.40, 1.42], [0.01, 0.232, 0]], [[-0.20, 0.47, 1.86], [0.0, 0.330, 0]], [[-0.06, 0.168, 0.58], [0.0, 0.243, 0]], [[-0.170, 0.600, 0.63], [0.0, 0.112, -0.010]], [[-0.10, 0.285, 1.42], [0.03, 0.236, 0]], [[EAST, 0.54, 1.62], [EAST, 0.235, 0]]],
};

/** The front page: how far its ride goes in chapters, and the two standing views, in the morning and in the evening. Between them the camera follows the water.
    The last fifth of the way stands still, because there the gate opens. */
const FALAJ = 4.1;
const WALKS: Record<'wide' | 'tall', [Vec, Vec][]> = {
  wide: [[[-0.12, 0.40, 1.85], [-0.035, 0.362, 0]], [[-0.10, 0.44, 2.00], [-0.02, 0.368, 0]]],
  tall: [[[-0.06, 0.56, 1.92], [0.0, 0.215, 0]], [[-0.06, 0.58, 2.10], [0.0, 0.36, 0]]],
};

/** Moves a value towards its goal, the same on fast and slow screens. */
const near = (v: number, to: number, dt: number, sec: number) => to + (v - to) * Math.exp((-dt * 3) / sec);

// ------------------------------------------------ the day
/** Sunrise, morning, late afternoon, dusk, night: direction of the sun, its colour, the colour of the sky. */
const DAY = [
  [-0.80, 0.24, 0.52, 2.90, 1.30, 0.50, 1.00, 0.94, 1.02],
  [-0.62, 0.58, 0.60, 2.55, 2.22, 1.76, 1.80, 1.80, 1.80],
  [-0.80, 0.32, 0.44, 2.90, 1.42, 0.56, 1.25, 1.08, 1.00],
  [-0.88, 0.13, 0.36, 0.50, 0.14, 0.04, 0.52, 0.55, 0.70],
  [-0.88, 0.10, 0.30, 0, 0, 0, 0.25, 0.28, 0.33],
];
function day(e: Engine, T: number, lamp: number) {
  const i = clamp(Math.floor(T), 0, 3), k = clamp(T - i), m = DAY[i].map((v, j) => lerp(v, DAY[i + 1][j], k));
  e.sun = norm([m[0], m[1], m[2]]);
  e.sunC = [m[3], m[4], m[5]];
  e.sky = [m[6], m[7], m[8]];
  e.lampC = [3.1 * lamp, 2.86 * lamp, 2.46 * lamp];
  e.on = lamp;
}
const prop = (e: Engine, name: string, x: number, z: number, turn = 0, y = 0, foot?: [number, number], slot = 0) => {
  const p = new Part(e.meshes[`props/${name}`] ?? null);
  p.at = [x, y, z];
  p.turn = turn;
  e.parts.push(p);
  if (foot) e.feet.set([x, z, ...foot], slot * 4);
  return p;
};
const office = (e: Engine, x = 0) => [
  prop(e, 'notebook', x + 0.222, 0.135, -0.42, 0, [0.055, 0.085], 1),
  prop(e, 'pencil', x + 0.212, 0.125, 0.25, 0.0154),
  prop(e, 'cup', x + 0.235, -0.20, -0.6, 0, [0.014, 0.014], 2),
];
const kitchen = (e: Engine) => {
  prop(e, 'board', 0.50, 0.0, 0.35, 0, [0.12, 0.07], 1);
  prop(e, 'citrus', 0.47, 0.01, 0.5, 0.017);
  prop(e, 'bowl', -0.41, -0.10, 0, 0, [0.022, 0.022], 2);
};
const window_ = (e: Engine) => { e.room.win = [-1.6, 0.10, 1.95, 0.02, 2.30]; };

/** From a seedling under its dome to a full plant, with the lamp moving up ahead of it. */
function life(m: Machine, g: number, extra: Partial<Machine['pose']> = {}) {
  m.set({ grow: g, up: ease((g - 0.10) / 0.62), dome: 1 - ease((g - 0.13) / 0.09), ripe: 0.30 + 0.70 * ease((g - 0.55) / 0.45), ...extra });
}

/** Growth over the opening: a short wait on the seedlings, then up. */
const soon = (k: number) => out3((k - 0.06) / 0.90);

type Stage = { grow: number; up: number; dome: number; lift: number; level: number; T: number; turn: number; at: Vec; to: Vec };
const STAGES: Stage[] = [
  { grow: 0.105, up: 0, dome: 1, lift: 0, level: 0.80, T: 1, turn: 1.2, at: [-0.125, 0.300, 0.56], to: [0.000, 0.120, -0.012] },
  { grow: 0.50, up: 0.55, dome: 0, lift: 1, level: 0.62, T: 1, turn: 0.9, at: [0.06, 0.310, 0.92], to: [0.004, 0.176, 0.0] },
  { grow: 0.78, up: 1, dome: 0, lift: 0, level: 0.48, T: 4, turn: 0.45, at: [-0.10, 0.320, 1.46], to: [0.012, 0.222, 0] },
  { grow: 1, up: 1, dome: 0, lift: 0, level: 0.92, T: 1, turn: 0.95, at: [-0.21, 0.440, 1.48], to: [0.004, 0.224, 0] },
];

/** The camera drives along with the machine; field, crops and weeds pass by without end. */
const ROWS = {
  build(e: Engine) {
    const h = e.heads.rover as unknown as { wheels: [number, number, number, string][] }, f = e.heads.field as unknown as { loop: number; pitch: number };
    e.sun = norm(e.room.sun as Vec);
    e.sunC = [4.6, 2.75, 1.45];
    e.sky = [1.15, 1.15, 1.15];
    e.on = 1; e.tree = 0; e.full = 0; e.fog = 0.17; e.cut = -0.168;
    e.cast = [0.05, 0.06, 0.02, 0.78];
    const root = new Part(null), add = (m: string, k: 'solid' | 'belt' = 'solid') => { const p = new Part(e.meshes[`rover/${m}`] ?? null, k); p.on = root; e.parts.push(p); return p; };
    e.parts.push(root);
    add('body');
    const blade = add('blade');
    const lugs = add('lugs', 'belt');
    const wheels = h.wheels.map(([x, y, z, k]) => { const p = add(k); p.at = [x, y, z]; p.size = 1; return p; });
    const flow: { p: Part; x: number; loop: number }[] = [];
    const pass = (mesh: string, kind: 'soil' | 'plant', x: number, z: number, loop: number, far = false) => { const p = new Part(e.meshes[`field/${mesh}`] ?? null, kind); p.at = [0, 0, z]; p.far = far; p.sway = 0.6; p.seed = x * 3 + z * 7; e.parts.push(p); flow.push({ p, x, loop }); return p; };
    for (let i = 0; i < 5; i++) pass('near', 'soil', i * f.loop, 0, 5 * f.loop, i > 2);
    for (let i = 0; i < 3; i++) pass('clods', 'soil', i * f.loop, 0, 3 * f.loop, true);
    for (let i = 0; i < 4; i++) pass('far', 'soil', i * f.loop * 2, 0, 8 * f.loop, true);
    for (let i = 0; i < 3; i++) pass('weeds', 'plant', i * f.loop, 0, 3 * f.loop).cut = 1;
    const beds: { low: Part; mid: Part[]; x: number; z: number }[] = [];
    for (let k = -9; k <= 2; k++) {
      const z = (k < 0 ? k + 0.1 : k + 0.9) * f.pitch, tone = [2, 5, 9].includes(Math.abs(k)) ? 'r' : 'g';
      for (let i = 0; i < 5; i++) {
        const low = pass(`low-${tone}`, 'plant', i * f.loop, z, 5 * f.loop, true);
        const mid = Math.abs(z) < 1.3 ? [0, 1, 2, 3].map((q) => pass(`mid-${tone}`, 'plant', i * f.loop + q * 0.4, z, 5 * f.loop)) : [];
        beds.push({ low, mid, x: i * f.loop, z });
      }
    }
    const spray = Array.from({ length: 14 }, (_, i) => { const p = new Part(e.meshes['field/clod'] ?? null, 'soil'); p.seed = i; p.far = true; e.parts.push(p); return p; });
    return { root, blade, lugs, wheels, flow, beds, spray, s: 0, v: 0, loop: f.loop };
  },
  step(e: Engine, n: Now, m: { root: Part; lugs: Part; wheels: Part[]; flow: { p: Part; x: number; loop: number }[]; beds: { low: Part; mid: Part[]; x: number; z: number }[]; spray: Part[]; s: number; v: number; loop: number }) {
    m.v = near(m.v, n.intro > 0.12 ? 0.092 : 0, n.dt, 1.6);
    m.s += m.v * n.dt;
    const s = m.s, wrap = (x: number, l: number, right: number) => right - ((((right - x) % l) + l) % l);
    m.flow.forEach(({ p, x, loop }) => { p.at[0] = wrap(x - s, loop, 1.75); });
    m.beds.forEach((b) => {
      const x = b.low.at[0], close = !!b.mid.length && Math.hypot(clamp(e.cam.at[0], x, x + m.loop) - e.cam.at[0], b.z - e.cam.at[2]) < (e.weak ? 1.15 : 1.55) && x + m.loop > -1.3;
      b.low.show = !close && x + m.loop > -7.5;
      b.mid.forEach((p) => { p.show = close; });
    });
    // it rocks a little over the clods
    const q = s * 21;
    m.root.at = [0, 0.0012 + Math.sin(q) * 0.0005 + Math.sin(q * 0.41) * 0.0008, Math.sin(q * 0.23) * 0.0012];
    m.root.turn = Math.sin(q * 0.17) * 0.010;
    m.root.tip = Math.sin(q * 0.31 + 1) * 0.006;
    const lug = 0.0855 * 0.125;
    m.lugs.grow = ((s / lug) % 1 + 1) % 1;
    m.wheels.forEach((w, i) => { w.roll = -s / (i % 6 === 0 ? 0.030 : i % 6 === 1 ? 0.0219 : 0.0119); });
    m.spray.forEach((p, i) => {
      const c = n.t * 1.9 + i * 0.37, t = c % 1, r = Math.sin((Math.floor(c) + i) * 12.9898) * 43758.5453, a = r - Math.floor(r), b = (r * 7.13) % 1;
      p.show = m.v > 0.03;
      p.at = [-0.172 - t * (0.035 + a * 0.05), Math.max(0, t * (0.05 + a * 0.05) - t * t * 0.13), (Math.floor(a * 5) - 2) * 0.0375 + b * 0.03 * t];
      p.size = 0.35 + 0.6 * Math.abs(b); p.turn = c * 5; p.tip = c * 4;
    });
    e.on = near(e.on, 1, n.dt, 1);
  },
};

/** C03 and C08 together, growing. */
const BOTH = {
  build(e: Engine, bowl = true, wide = [-0.34, 0.03, 0.13, 0]) {
    window_(e);
    // side by side, or one in front of the other where the picture is narrow
    const { tall } = e, [ax, az, bx, bz] = tall ? [-0.135, 0.26, 0.075, -0.14] : wide;
    const a = new Machine(e, 'c03', MIX3, ax, az, 0.34), b = new Machine(e, 'c08', MIX8, bx, bz, 0.12);
    e.feet.set([ax, az, 0.026, 0.026], 0);
    if (bowl) prop(e, 'bowl', tall ? 0.175 : -0.165, tall ? 0.22 : 0.15, 0, 0, [0.022, 0.022], 1);
    e.cast = [0.00, 0.18, 0, 0.62];
    e.room.win = [-1.6, 0.46, 2.50, 0.02, 2.80];
    e.tree = 0.8;
    return { a, b };
  },
  step(e: Engine, n: Now, s: { a: Machine; b: Machine }) {
    day(e, lerp(0.40, 1, ease(n.intro)), 0);
    life(s.a, 0.105 + 0.895 * soon(n.intro));
    life(s.b, 0.105 + 0.895 * soon(n.intro - 0.06));
  },
};

const ACTS = {
  /**
   * One ride in six chapters, steered by scrolling: morning on the desk, everything apart in the air,
   * under water among the roots, the red mark, evening, and along the table to the C08.
   */
  home: {
    build(e) { window_(e); const m = new Machine(e, 'c03', MIX3, 0, 0, 0.28); e.feet.set([0, 0, 0.026, 0.026], 0); const things = office(e).map((p) => ({ p, x: p.at[0] })); return { m, big: null, asked: false, things, level: 0.62, lamp: 0 }; },
    step(e, n, s: { m: Machine; big: Machine | null; asked: boolean; things: { p: Part; x: number }[]; level: number; lamp: number }) {
      const u = n.hold * RIDE, go = [0, 1, 2, 3, 4, 5].map((k) => (k ? ease((u - k + 0.72) / 0.52) : 1)), [, air, dive, mark, eve, east] = go;
      // the C08 is fetched while the ride has begun, not before
      if (!s.asked && u > 0.4) { s.asked = true; for (const p of BIG) if (!e.heads[p]) e.more(e.base, p).catch(() => {}); }
      if (!s.big && u > 0.4 && BIG.every((p) => e.heads[p])) { s.big = new Machine(e, 'c08', MIX8, EAST, 0, 0.16); prop(e, 'bowl', EAST - 0.40, 0.02); }
      const night = eve * (1 - east);
      s.lamp = near(s.lamp, eve > 0.62 && east < 0.45 ? 1 : 0, n.dt, 0.45);
      day(e, lerp(lerp(0.30, 1, ease(n.intro / 0.9)), 4, night), s.lamp);
      // under water nobody sees the plants begin again; the evening shows them grown
      const g = lerp(lerp(0.105 + 0.895 * soon(n.intro), 0.105, mark), 1, eve), apart = air * (1 - ease(mark * 1.25));
      s.level = near(s.level, mark > 0.5 && eve < 0.4 ? (n.ask.full ? 0.92 : 0.10) : 0.62, n.dt, 1.1);
      if (s.big) life(s.big, 1);
      life(s.m, g, { level: s.level, up: lerp(ease((g - 0.10) / 0.62), 0.30, mark * (1 - eve)), dome: (1 - ease((g - 0.13) / 0.09)) * (apart > 0.01 ? 0 : 1) });
      // also at 0: it puts everything back in place, however fast somebody scrolls
      s.m.apart(apart, n.t, dive * (1 - mark));
      s.m.root.turn = e.stands[0].turn = lerp(lerp(lerp(0.28, 0.62 + (u - 1) * 0.5 * air, air), 1.2, mark), 0.28, eve);
      // the water comes up through the room, and runs off again
      const wave = dive * (1 - mark); e.wet = [lerp(-0.012, 0.262, ease(wave * 1.05)), ease(wave * 7)];
      const away = air * 0.9;
      s.things.forEach(({ p, x }, i) => { p.at[0] = x + away; p.show = away < 0.88; if (i !== 1) e.feet[i ? 8 : 4] = away < 0.5 ? x + away : -9; });
      e.cast = [lerp(0.06, EAST, east), lerp(0.18, 0.27, air * (1 - mark)), 0, lerp(0.52, 0.60, air * (1 - mark))];
      if (east > 0.3) e.room.win = [-1.6 + EAST, 0.10, 1.95, 0.02, 2.30]; else window_(e);
      const c = RIDES[n.tall ? 'tall' : 'wide'];
      let at = c[0][0], to = c[0][1];
      for (let k = 1; k < 6; k++) { at = mix3(at, c[k][0], go[k]); to = mix3(to, c[k][1], go[k]); }
      // on a phone it steps aside for the button, away from where the lines begin
      const x = n.tall && n.rtl !== undefined ? (n.rtl ? 0.045 : -0.055) * mark * (1 - eve) : 0;
      e.cam.at = [at[0] + x, at[1], at[2]]; e.cam.to = [to[0] + x, to[1], to[2]];
    },
  },
  /** The C03 on its own: turn it, choose what grows, switch the lamp on. */
  pick: {
    build(e) { window_(e); const m = new Machine(e, 'c03', MIX3, 0, 0, 0.28); e.feet.set([0, 0, 0.026, 0.026], 0); e.cast = [0.04, 0.18, 0, 0.36]; return chooser(m, MIX3); },
    step(e, n, s: Chooser) { choose(e, n, s, 0.28); },
  },
  pick8: {
    build(e) { window_(e); const m = new Machine(e, 'c08', MIX8, 0, 0, 0.16); e.cast = [0.04, 0.18, 0, 0.42]; return chooser(m, MIX8); },
    step(e, n, s: Chooser) { choose(e, n, s, 0.16); },
  },
  /** Four moments between the seed and the harvest; the page says which one. */
  stages: {
    build(e) {
      window_(e);
      const m = new Machine(e, 'c03', ['tomato', 'tomato', 'tomato'], 0, 0, STAGES[0].turn);
      e.feet.set([0, 0, 0.026, 0.026], 0);
      prop(e, 'cup', 0.36, -0.15, -0.6, 0, [0.014, 0.014], 2);
      e.cast = [0.05, 0.18, 0, 0.44];
      return { m, now: { ...STAGES[0], at: [...STAGES[0].at], to: [...STAGES[0].to] }, lamp: 0, fresh: true };
    },
    step(e, n, s: { m: Machine; now: Stage; lamp: number; fresh: boolean }) {
      const goal = STAGES[clamp(n.ask.step ?? 0, 0, STAGES.length - 1)], w = s.now, dt = s.fresh ? 9 : n.dt;
      s.fresh = false;
      // seedlings start again quickly, plants take their time
      w.grow = near(w.grow, goal.grow, dt, goal.grow > w.grow ? 1.7 : 0.7);
      w.up = near(w.up, goal.up, dt, 1.1); w.dome = near(w.dome, goal.dome, dt, 0.7); w.lift = near(w.lift, goal.lift, dt, 1.0);
      w.level = near(w.level, goal.level, dt, 1.4); w.T = near(w.T, goal.T, dt, 1.5); w.turn = near(w.turn, goal.turn, dt, 1.2);
      w.at = w.at.map((v, i) => near(v, goal.at[i], dt, 1.25)) as Vec; w.to = w.to.map((v, i) => near(v, goal.to[i], dt, 1.25)) as Vec;
      s.lamp = near(s.lamp, goal.T > 2.5 && w.T > 2.2 ? 1 : 0, dt, 0.5);
      day(e, w.T, s.lamp);
      const { m } = s;
      m.root.turn = e.stands[0].turn = w.turn;
      m.set({ grow: w.grow, up: w.up, dome: w.dome, level: w.level, ripe: 0.15 + 1.05 * ease((w.grow - 0.70) / 0.30) });
      m.baskets.forEach((_, i) => m.lift(i, i === 0 ? w.lift : 0));
      e.cam.at = w.at; e.cam.to = w.to;
    },
  },
  /** Everything a refill consists of, side by side. */
  shelf: {
    build(e) {
      window_(e);
      const put = (mesh: string, k: 'solid' | 'plant' | 'glass', x: number, y: number, z: number, turn = 0, tip = 0) => { const p = new Part(e.meshes[mesh] ?? null, k); p.at = [x, y, z]; p.turn = turn; p.tip = tip; p.open = 1; p.dew = 0; e.parts.push(p); return p; };
      e.cast = [0.06, 0.04, 0, 0.30];
      const all: { p: Part; y: number; d: number }[] = [];
      const add = (p: Part, d: number) => { all.push({ p, y: p.at[1], d }); return p; };
      // plugs standing and one lying, baskets, a complete one with its dome, food, seeds
      ([[-0.150, 0.022, 0.3], [-0.112, 0.036, 1.2], [-0.131, -0.014, 2.0]] as const).forEach(([x, z, t], i) => add(put('shelf/plug', 'solid', x, 0, z, t), i * 0.05));
      add(put('shelf/plug', 'solid', -0.082, 0.0138, 0.046, 0.7, 1.571), 0.12);
      const b = add(put('parts/basket', 'solid', -0.040, 0.040, -0.012, -0.3), 0.22);
      const q = put('sprout/sprout', 'plant', 0, 0.0056, 0), kids = [put('parts/sponge', 'solid', 0, 0, 0), put('parts/dome', 'glass', 0, 0, 0), q];
      kids.forEach((k) => { k.on = b; });
      const c = add(put('parts/basket', 'solid', 0.024, 0.040, 0.022, 0.4), 0.30); void c;
      add(put('parts/dome', 'glass', 0.066, -0.0062, 0.050, 0), 0.36);
      add(put('shelf/bottle', 'solid', 0.128, 0, -0.030, 0.2), 0.46);
      add(put('shelf/packet', 'solid', 0.206, 0, -0.012, -0.16), 0.56);
      add(put('shelf/seeds', 'solid', 0.200, 0, 0.044, 0), 0.62);
      return { all, kids };
    },
    step(e, n, s: { all: { p: Part; y: number; d: number }[]; kids: Part[] }) {
      day(e, lerp(0.45, 1, ease(n.intro)), 0);
      s.all.forEach(({ p, y, d }, i) => { const q = clamp((n.intro - 0.08 - d) / 0.34); p.show = q > 0 && (!n.only || n.only.includes(i)); p.at[1] = y + (1 - out3(q)) * 0.10; });
      s.kids.forEach((k) => { k.show = s.all[4].p.show; });
      e.full = 0;
    },
  },
  /** The box lifts off, and the machine underneath is already growing. */
  gift: {
    build(e) {
      window_(e);
      const m = new Machine(e, 'c03', ['basil', 'basil', 'basil'], 0, 0, 0.28);
      e.feet.set([0, 0, 0.026, 0.026], 0);
      const box = new Part(e.meshes['box/cover'] ?? null), card = new Part(e.meshes['box/card'] ?? null);
      card.at = [-0.155, 0, 0.115]; card.turn = 0.32;
      e.parts.push(box, card);
      prop(e, 'cup', 0.47, 0.03, -0.6, 0, [0.014, 0.014], 2);
      e.cast = [0.10, 0.22, 0, 0.58];
      return { m, box, card };
    },
    step(e, n, s: { m: Machine; box: Part; card: Part }) {
      day(e, lerp(0.45, 1, ease(n.intro / 0.8)), 0);
      const k = n.intro, up = ease((k - 0.14) / 0.30), over = ease((k - 0.42) / 0.34), down = ease((k - 0.62) / 0.36);
      // up over the lamp, aside, and down on its side
      s.box.at = [lerp(0, 0.300, over), lerp(up * 0.52, 0.101, down), lerp(0, -0.33, over)];
      s.box.turn = lerp(0.28, -0.30, over);
      s.box.tip = over * down * 1.5708;
      s.box.open = 1 - down * 0.5;
      e.feet.set([s.box.at[0] + 0.02, s.box.at[2], 0.17 * ease(down * 1.4 - 0.4), 0.095], 4);
      s.card.show = k > 0.40; s.card.at[1] = (1 - out3((k - 0.40) / 0.25)) * 0.05;
      life(s.m, lerp(0.32, 1, ease((k - 0.40) / 0.60)), { up: lerp(0.62, 1, ease((k - 0.5) / 0.4)) });
    },
  },
  /** What an owner does, again and again: dome off, lamp up, water in. */
  care: {
    build(e) { window_(e); const m = new Machine(e, 'c03', ['basil', 'basil', 'basil'], 0, 0, 0.36); e.feet.set([0, 0, 0.026, 0.026], 0); prop(e, 'cup', 0.30, -0.16, -0.6, 0, [0.014, 0.014], 2); e.cast = [0.04, 0.18, 0, 0.44]; return { m }; },
    step(e, n, s: { m: Machine }) {
      day(e, lerp(0.45, 1, ease(n.intro)), 0);
      const q = n.t % 15, g = q < 9.5 ? 0.105 + 0.62 * ease((q - 2.2) / 6.2) : lerp(0.725, 0.105, ease((q - 13.4) / 1.5));
      life(s.m, g, { level: q < 9.4 ? lerp(0.80, 0.10, ease((q - 1) / 8)) : lerp(0.10, 0.80, ease((q - 9.8) / 2.4)) });
    },
  },
  both: BOTH,
  /**
   * The front page: a green room with both gardens, the word مزرعة (mazra'a, farm) in copper, and a falaj, the
   * channel that has watered the farms of Oman and the Emirates for centuries. Four chapters steered by scrolling:
   * the room in the light of a carved screen, the first water, plants rising wherever it has passed, and the
   * evening where it arrives. After that a gate opens into the field (components/welcome/Ride.tsx).
   */
  falaj: {
    build(e) {
      const s = BOTH.build(e, false, [-0.215, 0.17, 0.13, -0.03]);
      e.paint = [0.020, 0.078, 0.043];
      e.coat = [0.006, 0.036, 0.023, 0.96];
      e.stars = 1; e.tree = 0.22; e.wide = true;
      // the carved screen goes up to the ceiling, so its light reaches the far end of the table too
      e.room.win = [-1.6, 0.46, 7, 0.02, 9];
      const word = (e.heads.mazraa?.nodes ?? []).map((x) => { const p = new Part(e.meshes[`mazraa/${x.n}`] ?? null); e.parts.push(p); return { p, x: x.place![0], y: x.place![1] }; });
      const add = (m: string, k: 'solid' | 'stream' = 'solid') => { const p = new Part(e.meshes[`falaj/${m}`] ?? null, k); e.parts.push(p); return p; };
      add('channel'); add('near').open = 1; add('far').open = 1;
      const water = add('water', 'stream'), way = e.heads.falaj?.way ?? [[0, 0, 0, 0, 1]], long = e.heads.falaj?.long ?? 1;
      const at = (d: number) => { const f = clamp(d / long) * (way.length - 1), i = Math.min(way.length - 2, Math.floor(f)), k = f - i; return way[i].map((v, c) => lerp(v, way[i + 1][c], k)); };
      // two rows on either bank: salad by the water, taller plants behind
      // a small device gets the plants with fewer leaves
      const beds: { p: Part; q: Part; s: number; x: number }[] = [], kinds: Crop[] = e.weak ? ['lettuce', 'red', 'lettuce', 'basil', 'red', 'lettuce', 'red', 'red', 'basil', 'lettuce', 'lettuce'] : ['lettuce', 'red', 'lettuce', 'basil', 'red', 'lettuce', 'chili', 'red', 'basil', 'lettuce', 'tomato'];
      const gap = e.weak ? 0.120 : 0.088;
      for (let i = 0, d = 0.30; d < long - 0.80; i++, d = 0.30 + i * gap) for (const side of [1, -1]) {
        const [, x, z, nx, nz] = at(d + (side > 0 ? 0 : gap * 0.5)), wild = Math.sin(i * 12.9898 + side * 4.1) * 43758.5453, r = wild - Math.floor(wild), near = nz * side > 0;
        // the tall ones stand at the back, so nothing hides the water
        const kind = near ? kinds[[0, 1, 2, 4, 5, 7][(i * 5 + 1) % 6]] : kinds[(i * 3) % kinds.length], low = kind === 'lettuce' || kind === 'red';
        const o = side * ((low ? 0.100 : 0.122) + r * 0.024), p = new Part(e.meshes[`${kind}/${kind}`] ?? null, 'plant'), q = new Part(e.meshes['sprout/sprout'] ?? null, 'plant');
        p.at = q.at = [x + nx * o, 0.019, z + nz * o]; p.turn = r * 6.28; q.turn = r * 9; p.seed = q.seed = i * 2.4 + side; p.size = (near ? 0.78 : low ? 1.0 : 0.62) + r * 0.22; p.open = 0.5;
        e.parts.push(p, q); beds.push({ p, q, s: d, x: x + nx * o });
      }
      return { ...s, word, water, beds, at, long };
    },
    step(e, n, s: ReturnType<typeof BOTH.build> & { word: { p: Part; x: number; y: number }[]; water: Part; beds: { p: Part; q: Part; s: number; x: number }[]; at: (d: number) => number[]; long: number }) {
      const u = n.hold * FALAJ, go = ease((u - 0.24) / 0.62), eve = ease((u - 2.30) / 0.62), c = WALKS[n.tall ? 'tall' : 'wide'];
      const run = clamp((u - 0.48) / 1.94), front = run * s.long, soft = (d: number) => s.at(Math.max(0, d));
      s.water.grow = run * 1.02;
      // the pieces of the word come forward out of the room, turn, and settle on the wall one after the other
      s.word.forEach(({ p, x, y }, i) => {
        const late = clamp((u - 2.20 - i * 0.07) / 0.42), k = n.tall ? late : Math.max(late, clamp((n.intro - 0.10 - i * 0.085) / 0.40)), q = out3(k), sink = 1 - q;
        p.show = k > 0.001 && (go < 0.97 || eve > 0.02);
        p.at = [0.02 + x + sink * 0.10, 0.505 + y - sink * 0.30, e.room.wall + 0.004 + sink * 0.46];
        p.turn = sink * (i % 2 ? -2.4 : 2.1); p.tip = -sink * 1.5; p.size = 0.55 + 0.45 * q;
      });
      // the camera flies along the channel behind the water, with the plants rising on both sides
      const w = ease((u - 0.9) / 1.3), back = n.tall ? lerp(0.50, 1.00, w) : lerp(0.46, 1.02, w), from = soft(Math.max(0.30, front - back)), m = soft(Math.max(0.55, front + lerp(0.02, -0.10, w)));
      const high = n.tall ? lerp(0.22, 0.50, w) : lerp(0.165, 0.43, w), off = (n.tall ? 0.10 : 0.13) + 0.16 * w;
      const stop = (i: 0 | 1, by: Vec) => mix3(mix3(c[0][i], by, go), c[1][i], eve);
      e.cam.at = stop(0, [from[1] + 0.06, high, from[2] + off]);
      e.cam.to = stop(1, [m[1], n.tall ? 0.05 : 0.045, m[2] - 0.03]);
      const reach = e.weak ? 0.95 : 1.35, cx = e.cam.to[0];
      e.cast = [lerp(0, cx, go * (1 - eve)), lerp(0.34, 0.12, go * (1 - eve)), lerp(-0.10, m[2], go * (1 - eve)), lerp(0.80, 0.62, go * (1 - eve))];
      for (const b of s.beds) {
        const g = clamp((front - b.s + 0.02) / 0.34), seen = Math.abs(b.x - cx) < reach + eve * 0.6;
        b.p.grow = clamp((g - 0.16) / 0.84); b.p.show = seen && g > 0.16; b.p.ripe = clamp((g - 0.5) * 2); b.p.open = 0.5 - eve * 0.35;
        b.q.grow = clamp(g / 0.16); b.q.show = seen && g > 0.01 && g < 0.42; b.q.size = 1.25 * (1 - ease((g - 0.26) / 0.16) * 0.95);
      }
      // the stars of the screen wander slowly over the wall
      day(e, lerp(lerp(lerp(0.55, 1.45, ease(n.intro)), 1.0, go) + Math.sin(n.t * 0.11) * 0.10 * (1 - eve), 3.5, eve), ease((eve - 0.35) / 0.5));
      if (eve > 0) { const k = eve * 0.85; e.sky = [e.sky[0] * (1 - k) + 0.86 * k, e.sky[1] * (1 - k) + 0.72 * k, e.sky[2] * (1 - k) + 0.55 * k]; }
      e.halo = e.on;
      // beyond the end of the table
      e.back = [0.016 * (1 - eve), 0.105 - 0.09 * eve, 0.066 - 0.056 * eve];
      life(s.a, 0.105 + 0.895 * soon(n.intro)); life(s.b, 0.105 + 0.895 * soon(n.intro - 0.06));
    },
  },
  rows: ROWS,
  /** From between the plants to high above the rows. */
  flight: {
    build: ROWS.build,
    step(e, n, m: ReturnType<typeof ROWS.build>) {
      const k = ease(n.hold), t = !!n.tall;
      e.cam.at = mix3(mix3([0.98, 0.115, 0.60], [1.18, 0.42, 0.86], clamp(k * 2)), t ? [1.05, 1.12, 0.92] : [1.30, 0.86, 1.02], ease(k * 1.6 - 0.6));
      e.cam.to = mix3([0.0, t ? 0.17 : 0.120, 0.0], t ? [-0.12, 0.10, -0.12] : [-0.22, 0.02, -0.18], k);
      ROWS.step(e, n, m);
    },
  },
  /** The same machine standing still between the rows: turn it, change the tool at its back. */
  yard: {
    build(e) {
      const m = ROWS.build(e), tools: Record<string, Part[]> = { blade: [m.blade] };
      e.cut = -9;
      e.fog = 0.24;
      const more = (n: string) => { const p = new Part(e.meshes[`rover/${n}`] ?? null); p.on = m.root; e.parts.push(p); return p; };
      tools.boom = [more('boom')];
      const axle = more('axle');
      tools.mill = [more('mill'), axle];
      m.spray.forEach((p) => { p.show = false; });
      return { ...m, tools, axle, hub: (e.heads.rover as unknown as { rotor: Vec }).rotor, k: { boom: 0, blade: 0, mill: 0 } as Record<string, number>, first: true };
    },
    step(e, n, m: ReturnType<typeof ROWS.build> & { tools: Record<string, Part[]>; axle: Part; hub: Vec; k: Record<string, number>; first: boolean }) {
      m.flow.forEach(({ p, x, loop }) => { p.at[0] = 1.75 - ((((1.75 - x) % loop) + loop) % loop); });
      m.beds.forEach((b) => { const x = b.low.at[0], close = !!b.mid.length && x < 1.0 && x + m.loop > -1.2 && b.z > -0.9; b.low.show = !close && x + m.loop > -6; b.mid.forEach((p) => { p.show = close; }); });
      const want = n.ask.tool ?? 'boom';
      for (const [name, parts] of Object.entries(m.tools)) {
        const k = (m.k[name] = m.first ? +(name === want) : near(m.k[name], +(name === want), n.dt, 0.55));
        // hooked on from behind and below, taken off the same way
        parts.forEach((p) => { p.show = k > 0.04; p.at = [-(1 - k) * 0.10, -(1 - k) * 0.05, 0]; p.size = 0.4 + 0.6 * ease(k * 1.15); });
      }
      m.axle.at = [m.axle.at[0] + m.hub[0], m.axle.at[1] + m.hub[1], m.axle.at[2] + m.hub[2]];
      m.axle.roll = -n.t * 2.2;
      m.first = false;
      // the tool sits at the back, so that is the side it shows first
      m.root.turn = 1.55 + n.turn;
      m.root.at = [0, 0.0012, 0];
    },
  },
  /** Only the desk, the wall and the light. */
  bare: {
    build(e) { window_(e); office(e, 0.02); e.cast = [0.25, 0.1, 0, 0.40]; return {}; },
    step(e, n) { day(e, lerp(0.15, 1, ease(n.intro)) + Math.sin(n.t * 0.05) * 0.0, 0); },
  },
} satisfies Record<string, Act>;

// ------------------------------------------------ choosing
type Chooser = { m: Machine; now: (Crop | null)[]; g: number[]; lamp: number; T: number; up: number; dark: number; lift: number; which: number };
const chooser = (m: Machine, start: Crop[]): Chooser => ({ m, now: [...start], g: start.map(() => 0.105), lamp: 0, T: 0.45, up: 0, dark: 0, lift: 0, which: 0 });
function choose(e: Engine, n: Now, s: Chooser, face: number) {
  const { m } = s, want = n.ask.crops ?? s.now, eve = !!n.ask.evening;
  s.T = near(s.T, eve ? 4 : 1, n.dt, eve ? 2.2 : 1.6);
  s.lamp = near(s.lamp, eve && s.T > 2.6 ? 1 : 0, n.dt, 0.5);
  day(e, s.T, s.lamp);
  m.dark(!!n.ask.black);
  m.root.turn = face + n.turn;
  e.stands[0].turn = face + n.turn;
  const goal = n.ask.seeds ? 0.105 : 1;
  s.g = s.g.map((g, i) => {
    const w = want[i] ?? null;
    if (w !== s.now[i]) {
      // the old plant goes back into its sponge, the new one comes up
      if (g > 0.02 && s.now[i]) return Math.max(0, g - n.dt / 0.55);
      if (w && !e.meshes[`${w}/${w}`]) return g;
      s.now[i] = w;
      m.plant(i, w);
      return 0;
    }
    return g < goal ? Math.min(goal, g + (n.dt / 3.0) * (0.5 + 0.5 * Math.min(1, n.t))) : Math.max(goal, g - n.dt / 1.4);
  });
  const tall = Math.max(...s.g);
  s.up = near(s.up, n.ask.low ? 0.12 : ease((tall - 0.10) / 0.55), n.dt, 0.5);
  m.set({ grow: s.g, up: s.up, dome: 1 - ease((tall - 0.13) / 0.09), ripe: 0.30 + 0.70 * ease((tall - 0.55) / 0.45), level: 0.62 });
  // one basket taken out, to look at the roots
  if (n.ask.lift != null) s.which = n.ask.lift;
  s.lift = near(s.lift, n.ask.lift != null ? 1 : 0, n.dt, 0.8);
  m.baskets.forEach((_, i) => m.lift(i, i === s.which ? s.lift : 0));
}

/** For studio/posters.mjs, which poses the same scenes for pictures. */
export const studio = { day, life };

export type Running = { scene: unknown; view: View };
export function begin(e: Engine, v: View, tall: boolean, n: Now): Running {
  e.cam = { at: [...((tall && v.tall?.at) || v.at)], to: [...((tall && v.tall?.to) || v.to)], fov: v.fov[tall ? 1 : 0] } as Cam;
  e.parts = [];
  e.stands = [];
  e.feet.fill(0);
  n.tall = e.tall = tall;
  n.only = (tall && v.tall?.only) || v.only;
  const r = { scene: (ACTS[v.act] as Act).build(e), view: v };
  step(e, r, n);
  return r;
}
export function step(e: Engine, r: Running, n: Now) {
  e.t = n.t;
  (ACTS[r.view.act] as Act).step(e, n, r.scene as never);
}
export type { Scene };
