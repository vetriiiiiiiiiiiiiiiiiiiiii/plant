import { Engine, Part, clamp, ease } from './engine';

export type Kind = 'c03' | 'c08';
export type Crop = 'chili' | 'basil' | 'mint' | 'tomato' | 'lettuce' | 'red';
export type Pose = {
  /** Lamp: 0 pushed down, 1 at full height. Water: 0 to 1. Clear domes: 0 off, 1 on. */
  up: number; level: number; dome: number;
  /** Plants: 0 a seedling, 1 full grown; one number for all, or one for each position. */
  grow: number | number[]; ripe: number;
};
const FULL: Pose = { up: 1, level: 0.62, dome: 0, grow: 1, ripe: 1 };

/** One product with whatever grows in it, put together from the packed pieces. */
export class Machine {
  readonly root = new Part(null);
  readonly baskets: Part[] = []; readonly domes: Part[] = []; readonly plants: Part[] = []; readonly sprouts: Part[] = []; readonly sponges: Part[] = []; readonly roots: Part[] = [];
  private tubes: Part[] = []; private head: Part; private float: Part; private joints: Part[] = [];
  pose: Pose = { ...FULL };
  readonly top: number;

  constructor(readonly e: Engine, readonly kind: Kind, crops: (Crop | null)[], x = 0, z = 0, turn = 0) {
    const h = e.heads[kind], add = (mesh: string, k: 'solid' | 'plant' | 'glass' = 'solid', on: Part = this.root) => {
      const p = new Part(e.meshes[mesh] ?? null, k);
      p.on = on;
      e.parts.push(p);
      return p;
    };
    this.top = h.top!;
    this.root.at = [x, 0, z];
    this.root.turn = turn;
    e.parts.push(this.root);
    e.stands.push({ map: kind, x, z, turn });
    add(`${kind}/base`);
    this.tubes = [2, 3, 4].map((i) => add(`${kind}/tube${i}`));
    this.head = add(`${kind}/head`);
    this.float = add(`${kind}/float`);
    add(`${kind}/gauge`, 'glass').open = 1;
    if (kind === 'c08') this.joints = [1, 2, 3].map((i) => { const p = add(`c08/joint${i}`); p.show = false; return p; });
    h.spots!.forEach(([sx, sy, sz, tab, out], i) => {
      const b = add('parts/basket');
      b.at = [sx, sy, sz];
      b.turn = tab;
      this.baskets.push(b);
      const s = add('parts/sponge', 'solid', b), r = add('parts/roots', 'plant', b), d = add('parts/dome', 'glass', b);
      r.show = false;
      this.sponges.push(s); this.roots.push(r); this.domes.push(d);
      const p = add(`${crops[i]}/${crops[i]}`, 'plant', b), q = add('sprout/sprout', 'plant', b);
      p.at = q.at = [0, 0.0056, 0];
      p.turn = out - tab + (i % 2 ? 0.24 : -0.24);
      if (kind === 'c08') p.size = [1.16, 1.12, 1.20, 1.14, 1.04, 1.06, 1.18, 1.04][i];
      p.seed = i * 2.4;
      q.seed = i;
      q.turn = i * 1.9;
      this.plants.push(p); this.sprouts.push(q);
    });
  }
  /** Another plant in one position. */
  plant(i: number, crop: Crop | null) { this.plants[i].mesh = crop ? this.e.meshes[`${crop}/${crop}`] ?? null : null; }
  dark(v: boolean) {
    this.e.shell = v ? [0.024, 0.024, 0.026] : [0.8, 0.8, 0.79];
    this.e.rim = v ? [0.024, 0.024, 0.026] : [0.36, 0.37, 0.38];
    this.joints.forEach((j) => (j.show = v));
  }
  set(to: Partial<Pose>) {
    const p = Object.assign(this.pose, to), r = this.e.heads[this.kind].reach!;
    const slide = (i: number) => (r[i] - r[0]) * (p.up - 1) + 0.004 * i * (1 - p.up);
    this.tubes.forEach((t, i) => (t.at = [0, slide(i + 1), 0]));
    this.joints.forEach((t, i) => (t.at = [0, slide(i), 0]));
    this.head.at = [0, slide(3), 0];
    this.float.at = [0, (p.level - 0.62) * 0.022, 0];
    let sum = 0;
    this.plants.forEach((x, i) => {
      const g = Array.isArray(p.grow) ? p.grow[i] ?? 0 : p.grow;
      sum += g;
      // seedlings first; the plant takes over once it is taller than they are
      x.grow = clamp((g - 0.10) / 0.90);
      x.show = g > 0.12 && !!x.mesh;
      x.ripe = p.ripe;
      const s = this.sprouts[i];
      s.show = g > 0.005 && g < 0.34 && !!x.mesh;
      s.grow = clamp(g / 0.12);
      s.size = 1 + clamp((g - 0.1) / 0.2) * 0.25 - ease((g - 0.22) / 0.12) * 1.1;
    });
    this.domes.forEach((d) => { d.fade = clamp(p.dome * 2.2); d.at = [0, (1 - ease(p.dome)) * 0.05, 0]; d.dew = ease(p.dome); d.show = p.dome > 0.02; });
    this.e.full = clamp(sum / this.plants.length * 1.1);
    return this;
  }
  /** Takes a basket out by `k` (0 to 1): up first, then towards the viewer. */
  lift(i: number, k: number) {
    const s = this.e.heads[this.kind].spots![i], a = ease(k);
    this.baskets[i].at = [s[0], s[1] + a * 0.085, s[2] + a * 0.03];
    this.baskets[i].open = this.sponges[i].open = this.roots[i].open = a;
    this.roots[i].show = k > 0.01;
  }
}
