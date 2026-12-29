/**
 * The catalogue. One file feeds the selector, product pages, comparison, supply
 * finder, list, enquiry e-mails and docs/03-compatibility.md.
 *
 * Every fact carries a status:
 *   confirmed    stated by the client, safe to publish
 *   provisional  our working assumption, shown only while NEXT_PUBLIC_CATALOGUE=preview
 *   missing      nobody has told us yet; pages say so in plain words
 *
 * To put a product on sale: replace `provisional(...)` or `missing()` with
 * `confirmed(...)`, then set NEXT_PUBLIC_CATALOGUE=live. Live mode hides
 * everything that is not confirmed.
 */
export type Status = 'confirmed' | 'provisional' | 'missing';
export type Fact<T> = { status: Status; value?: T };
export const confirmed = <T,>(value: T): Fact<T> => ({ status: 'confirmed', value });
export const provisional = <T,>(value: T): Fact<T> => ({ status: 'provisional', value });
export const missing = <T,>(): Fact<T> => ({ status: 'missing' });

export const MODE: 'preview' | 'live' = process.env.NEXT_PUBLIC_CATALOGUE === 'live' ? 'live' : 'preview';

/** May this fact be shown to visitors right now? */
export const visible = (f: Fact<unknown>) => f.status === 'confirmed' || (MODE === 'preview' && f.status === 'provisional');

// ---------------------------------------------------------------- systems
export const SYSTEMS = ['tabletop', 'g12', 'g30'] as const;
export type System = (typeof SYSTEMS)[number];
export const isSystem = (v: unknown): v is System => SYSTEMS.includes(v as System);

// ---------------------------------------------------------------- tabletop
export const PLANTS = ['zz', 'snake', 'rubber'] as const;
export const CASINGS = ['round', 'square'] as const;
export const FINISHES = ['lime', 'stone', 'copper', 'clay'] as const;
export type Plant = (typeof PLANTS)[number];
export type Casing = (typeof CASINGS)[number];
export type Finish = (typeof FINISHES)[number];
export type Config = { plant: Plant; casing: Casing; finish: Finish };

export const LATIN: Record<Plant, string> = { zz: 'Zamioculcas zamiifolia', snake: 'Dracaena trifasciata', rubber: 'Ficus elastica' };

/** Which finishes each casing is made in. */
export const finishesFor: Record<Casing, Fact<readonly Finish[]>> = {
  round: provisional(['lime', 'stone', 'copper', 'clay']),
  square: provisional(['lime', 'stone', 'clay']),
};

export const comboOk = (c: Pick<Config, 'casing' | 'finish'>) => (finishesFor[c.casing].value ?? []).includes(c.finish);
export const DEFAULT_CONFIG: Config = { plant: 'zz', casing: 'round', finish: 'lime' };

const F_CODE: Record<Finish, string> = { lime: 'LI', stone: 'ST', copper: 'CO', clay: 'CL' };
const P_CODE: Record<Plant, string> = { zz: 'ZZ', snake: 'SN', rubber: 'RU' };
export const configCode = (c: Config) => `T1-${P_CODE[c.plant]}-${c.casing === 'round' ? 'R' : 'S'}-${F_CODE[c.finish]}`;
export const configImage = (c: Config) => `${c.plant}-${c.casing}-${c.finish}`;

/** What arrives with a tabletop plant. Keys are looked up in the dictionaries. */
export const tabletop = {
  contents: provisional(['plant', 'pot', 'cartridge', 'card'] as const),
  dimensions: missing<string>(),
  weight: missing<string>(),
  power: missing<string>(),
  capacity: missing<string>(),
  refillable: provisional(true),
  warranty: missing<string>(),
  stock: missing<number>(),
};

// ---------------------------------------------------------------- crops and gardens
export const CROPS = ['basil', 'mint', 'parsley', 'chives', 'rocket', 'lettuce', 'redLettuce', 'chard', 'viola'] as const;
export type Crop = (typeof CROPS)[number];
export type CropGroup = 'herbs' | 'salad' | 'flowers';
export const cropGroup: Record<Crop, CropGroup> = {
  basil: 'herbs', mint: 'herbs', parsley: 'herbs', chives: 'herbs', rocket: 'salad', lettuce: 'salad', redLettuce: 'salad', chard: 'salad', viola: 'flowers',
};

export type Fit = 'yes' | 'no' | 'unknown';
export type Garden = 'g12' | 'g30';
export const GARDENS: Garden[] = ['g12', 'g30'];

/** Which crops each garden is planned for. */
export const cropFit: Record<Crop, Record<Garden, Fit>> = {
  basil: { g12: 'yes', g30: 'yes' },
  mint: { g12: 'yes', g30: 'yes' },
  parsley: { g12: 'yes', g30: 'yes' },
  chives: { g12: 'yes', g30: 'yes' },
  rocket: { g12: 'yes', g30: 'yes' },
  lettuce: { g12: 'yes', g30: 'yes' },
  redLettuce: { g12: 'yes', g30: 'yes' },
  chard: { g12: 'no', g30: 'yes' },
  viola: { g12: 'unknown', g30: 'unknown' },
};

export type GardenFacts = {
  code: string;
  positions: Fact<number>;
  /** Starter pods included in the price. Never assume this equals the positions. */
  allowance: Fact<number>;
  place: Fact<'counter' | 'floor'>;
  footprint: Fact<string>;
  height: Fact<string>;
  water: Fact<'top'>;
  tank: Fact<string>;
  light: Fact<string>;
  power: Fact<string>;
  contents: Fact<readonly string[]>;
  extras: Fact<readonly string[]>;
  warranty: Fact<string>;
};

export const gardens: Record<Garden, GardenFacts> = {
  g12: {
    code: 'G12',
    positions: confirmed(12),
    allowance: provisional(6),
    place: provisional('counter'),
    footprint: missing(),
    height: missing(),
    water: provisional('top'),
    tank: missing(),
    light: missing(),
    power: missing(),
    contents: provisional(['garden', 'starters', 'food', 'guide'] as const),
    extras: provisional(['pods', 'food'] as const),
    warranty: missing(),
  },
  g30: {
    code: 'G30',
    positions: confirmed(30),
    allowance: provisional(12),
    place: provisional('floor'),
    footprint: missing(),
    height: missing(),
    water: provisional('top'),
    tank: missing(),
    light: missing(),
    power: missing(),
    contents: provisional(['garden', 'frame', 'starters', 'food', 'guide'] as const),
    extras: provisional(['pods', 'food'] as const),
    warranty: missing(),
  },
};

export type Starters = Partial<Record<Crop, number>>;
export const countStarters = (s: Starters) => Object.values(s).reduce((a, b) => a + (b ?? 0), 0);

export type PresetKey = 'kitchen' | 'salad' | 'mixed';
export const presets: Record<Garden, Record<PresetKey, Starters>> = {
  g12: {
    kitchen: { basil: 2, mint: 1, parsley: 2, chives: 1 },
    salad: { lettuce: 2, redLettuce: 2, rocket: 2 },
    mixed: { basil: 1, mint: 1, parsley: 1, lettuce: 1, redLettuce: 1, rocket: 1 },
  },
  g30: {
    kitchen: { basil: 4, mint: 2, parsley: 3, chives: 3 },
    salad: { lettuce: 4, redLettuce: 3, rocket: 3, chard: 2 },
    mixed: { basil: 2, mint: 1, parsley: 2, chives: 1, lettuce: 2, redLettuce: 2, rocket: 1, chard: 1 },
  },
};

export type StarterReview = { kept: Starters; removed: { crop: Crop; n: number; why: 'crop' | 'unknown' | 'count' }[] };

/** Move a starter choice to another garden: keep what is valid, say what is not. */
export function moveStarters(s: Starters, to: Garden): StarterReview {
  const kept: Starters = {};
  const removed: StarterReview['removed'] = [];
  let left = gardens[to].allowance.value ?? 0;
  for (const crop of CROPS) {
    const n = s[crop] ?? 0;
    if (!n) continue;
    const fit = cropFit[crop][to];
    if (fit !== 'yes') {
      removed.push({ crop, n, why: fit === 'no' ? 'crop' : 'unknown' });
      continue;
    }
    const k = Math.min(n, left);
    if (k) kept[crop] = k;
    if (k < n) removed.push({ crop, n: n - k, why: 'count' });
    left -= k;
  }
  return { kept, removed };
}

// ---------------------------------------------------------------- choosing a garden
export type Where = 'counter' | 'floor' | 'outside';
export type What = 'herbs' | 'salad' | 'both' | 'fruit';
export type Advice = { pick: Garden | null; reason: 'outside' | 'fruit' | 'counterHerbs' | 'counterSalad' | 'counterBoth' | 'floorHerbs' | 'floorSalad' | 'floorBoth' };

export function advise(where: Where, what: What): Advice {
  if (where === 'outside') return { pick: null, reason: 'outside' };
  if (what === 'fruit') return { pick: null, reason: 'fruit' };
  if (where === 'counter') return { pick: 'g12', reason: what === 'herbs' ? 'counterHerbs' : what === 'salad' ? 'counterSalad' : 'counterBoth' };
  return what === 'herbs' ? { pick: 'g12', reason: 'floorHerbs' } : { pick: 'g30', reason: what === 'salad' ? 'floorSalad' : 'floorBoth' };
}

// ---------------------------------------------------------------- supplies
export const CATEGORIES = ['pods', 'plant-food', 'seeds', 'cartridges'] as const;
export type Category = (typeof CATEGORIES)[number];
export type Supply = {
  sku: string;
  category: Category;
  /** Picture in /media/v1/supplies */
  image: 'pods' | 'inserts' | 'seeds' | 'food' | 'cartridge';
  /** Does the item itself contain seeds or plant food? Shown on every card. */
  hasSeeds: boolean;
  hasFood: Fact<boolean>;
  pack: Fact<number>;
  mix?: Starters;
  crop?: Crop;
  fits: Record<System, Fit>;
  /** Other item needed to use this one. */
  needs?: string;
  stock: Fact<number>;
};

export const supplies: Supply[] = [
  { sku: 'POD-HERB', category: 'pods', image: 'pods', hasSeeds: true, hasFood: missing(), pack: provisional(6), mix: { basil: 2, mint: 1, parsley: 2, chives: 1 }, fits: { tabletop: 'no', g12: 'yes', g30: 'yes' }, stock: missing() },
  { sku: 'POD-LEAF', category: 'pods', image: 'pods', hasSeeds: true, hasFood: missing(), pack: provisional(6), mix: { lettuce: 2, redLettuce: 2, rocket: 2 }, fits: { tabletop: 'no', g12: 'yes', g30: 'yes' }, stock: missing() },
  { sku: 'POD-CHRD', category: 'pods', image: 'pods', hasSeeds: true, hasFood: missing(), pack: provisional(6), mix: { chard: 6 }, fits: { tabletop: 'no', g12: 'no', g30: 'yes' }, stock: missing() },
  { sku: 'POD-FLWR', category: 'pods', image: 'pods', hasSeeds: true, hasFood: missing(), pack: provisional(6), mix: { viola: 6 }, fits: { tabletop: 'no', g12: 'unknown', g30: 'unknown' }, stock: missing() },
  { sku: 'INS-OPEN', category: 'pods', image: 'inserts', hasSeeds: false, hasFood: provisional(false), pack: provisional(6), fits: { tabletop: 'no', g12: 'yes', g30: 'unknown' }, stock: missing() },
  { sku: 'FOOD-01', category: 'plant-food', image: 'food', hasSeeds: false, hasFood: confirmed(true), pack: provisional(1), fits: { tabletop: 'unknown', g12: 'yes', g30: 'yes' }, stock: missing() },
  { sku: 'SEED-BAS', category: 'seeds', image: 'seeds', hasSeeds: true, hasFood: provisional(false), pack: provisional(1), crop: 'basil', fits: { tabletop: 'no', g12: 'yes', g30: 'unknown' }, needs: 'INS-OPEN', stock: missing() },
  { sku: 'SEED-LET', category: 'seeds', image: 'seeds', hasSeeds: true, hasFood: provisional(false), pack: provisional(1), crop: 'lettuce', fits: { tabletop: 'no', g12: 'yes', g30: 'unknown' }, needs: 'INS-OPEN', stock: missing() },
  { sku: 'SEED-ROC', category: 'seeds', image: 'seeds', hasSeeds: true, hasFood: provisional(false), pack: provisional(1), crop: 'rocket', fits: { tabletop: 'no', g12: 'yes', g30: 'unknown' }, needs: 'INS-OPEN', stock: missing() },
  { sku: 'CART-T1', category: 'cartridges', image: 'cartridge', hasSeeds: false, hasFood: provisional(false), pack: provisional(1), fits: { tabletop: 'yes', g12: 'no', g30: 'no' }, stock: missing() },
];

export const supply = (sku: string) => supplies.find((s) => s.sku === sku);
/** Items whose pack we are allowed to show in the current mode. */
export const shopItems = () => supplies.filter((s) => visible(s.pack));
export const packsFor = (crop: Crop) => supplies.filter((s) => s.mix?.[crop] || s.crop === crop);

// ---------------------------------------------------------------- the list
export type ListItem =
  | { id: string; kind: 'tabletop'; config: Config; qty: number; gift: boolean; note: string }
  | { id: string; kind: 'garden'; garden: Garden; starters: Starters; qty: number }
  | { id: string; kind: 'supply'; sku: string; system: System; qty: number };

export type Problem = 'combo' | 'gone' | 'fitNo' | 'fitUnknown' | 'starters';

/** Re-check an item against today's catalogue. Used on the list and on reorder. */
export function check(item: ListItem): Problem | null {
  if (item.kind === 'tabletop') return comboOk(item.config) ? null : 'combo';
  if (item.kind === 'garden') return moveStarters(item.starters, item.garden).removed.length ? 'starters' : null;
  const s = supply(item.sku);
  if (!s || !visible(s.pack)) return 'gone';
  return s.fits[item.system] === 'yes' ? null : s.fits[item.system] === 'no' ? 'fitNo' : 'fitUnknown';
}

// ---------------------------------------------------------------- prices
/** Prices are in baisa (1 rial = 1000 baisa) and include 5% VAT. None are confirmed. */
export const prices: Record<string, Fact<number>> = {};
export const price = (key: string): Fact<number> => prices[key] ?? missing<number>();

/**
 * Layout samples only. They let the team see real price typography in review
 * mode (?review=1) and are never shown to visitors or stored with a request.
 */
export const SAMPLE_PRICES: Record<string, number> = {
  tabletop: 24500, copper: 6000, square: 1500, g12: 89000, g30: 214500,
  'POD-HERB': 4200, 'POD-LEAF': 4200, 'POD-CHRD': 4200, 'POD-FLWR': 4800, 'INS-OPEN': 2400, 'FOOD-01': 3600, 'SEED-BAS': 0.9e3, 'SEED-LET': 0.9e3, 'SEED-ROC': 0.9e3, 'CART-T1': 5500,
};

export function samplePrice(item: ListItem): number {
  if (item.kind === 'tabletop') return (SAMPLE_PRICES.tabletop + (item.config.finish === 'copper' ? SAMPLE_PRICES.copper : 0) + (item.config.casing === 'square' ? SAMPLE_PRICES.square : 0)) * item.qty;
  if (item.kind === 'garden') return SAMPLE_PRICES[item.garden] * item.qty;
  return (SAMPLE_PRICES[item.sku] ?? 0) * item.qty;
}

// ---------------------------------------------------------------- Oman
export const GOVERNORATES = ['muscat', 'dhofar', 'musandam', 'buraimi', 'dakhiliyah', 'batinahNorth', 'batinahSouth', 'sharqiyahNorth', 'sharqiyahSouth', 'dhahirah', 'wusta'] as const;
export type Governorate = (typeof GOVERNORATES)[number];

/** Where each item can be delivered. Empty until delivery areas are agreed. */
export const regions: Record<string, Fact<readonly Governorate[]>> = {};
export const regionsOf = (key: string): Fact<readonly Governorate[]> => regions[key] ?? missing<readonly Governorate[]>();
