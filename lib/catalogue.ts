/**
 * The catalogue. One file feeds the choosers, product pages, comparison, supply
 * finder, list, enquiry e-mails and docs/03-compatibility.md.
 *
 * Every fact carries a status:
 *   confirmed    stated or shown by the client, safe to publish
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

// ---------------------------------------------------------------- the two products
export const SYSTEMS = ['c03', 'c08'] as const;
export type System = (typeof SYSTEMS)[number];
export const isSystem = (v: unknown): v is System => SYSTEMS.includes(v as System);

export const COLOURS = ['white', 'black'] as const;
export type Colour = (typeof COLOURS)[number];

export type ModelFacts = {
  code: string;
  /** Places for a plant. */
  positions: Fact<number>;
  /** Where the owner says it belongs. */
  place: Fact<'desk' | 'home'>;
  colours: Fact<readonly Colour[]>;
  lamp: Fact<'round' | 'ring'>;
  /** The lamp slides up and down its pole. */
  slides: Fact<true>;
  /** A red mark in a clear tube shows the water level. */
  mark: Fact<true>;
  /** In millimetres. */
  base: Fact<{ wide: number; high: number }>;
  rise: Fact<number>;
  lampWide: Fact<number>;
  tank: Fact<string>;
  power: Fact<string>;
  weight: Fact<string>;
  /** Keys are looked up in the dictionaries. `parts` says how many of each. */
  contents: Fact<readonly string[]>;
  parts: number;
  extras: Fact<readonly string[]>;
  warranty: Fact<string>;
  stock: Fact<number>;
};

/** Everything marked `confirmed` can be read off the client's own pictures and drawing, or was stated by the client. */
export const models: Record<System, ModelFacts> = {
  c03: {
    code: 'C03',
    positions: confirmed(3),
    place: confirmed('desk'),
    colours: confirmed(['white'] as const),
    lamp: confirmed('round'),
    slides: confirmed(true),
    mark: confirmed(true),
    base: confirmed({ wide: 120, high: 106 }),
    rise: confirmed(319.3),
    lampWide: confirmed(120),
    tank: missing(),
    power: missing(),
    weight: missing(),
    contents: provisional(['device', 'baskets', 'domes', 'sponges', 'guide'] as const),
    parts: 3,
    extras: provisional(['sponges', 'food', 'seeds'] as const),
    warranty: missing(),
    stock: missing(),
  },
  c08: {
    code: 'C08',
    positions: confirmed(8),
    place: confirmed('home'),
    colours: confirmed(['white', 'black'] as const),
    lamp: confirmed('ring'),
    slides: confirmed(true),
    mark: confirmed(true),
    base: missing(),
    rise: missing(),
    lampWide: missing(),
    tank: missing(),
    power: missing(),
    weight: missing(),
    contents: provisional(['device', 'baskets', 'domes', 'sponges', 'guide'] as const),
    parts: 8,
    extras: provisional(['sponges', 'food', 'seeds'] as const),
    warranty: missing(),
    stock: missing(),
  },
};
export const coloursOf = (m: System) => models[m].colours.value ?? (['white'] as const);

// ---------------------------------------------------------------- what grows in them
export const CROPS = ['basil', 'mint', 'chili', 'tomato', 'lettuce', 'red'] as const;
export type Crop = (typeof CROPS)[number];
export type CropGroup = 'herbs' | 'fruit' | 'salad';
export const cropGroup: Record<Crop, CropGroup> = { basil: 'herbs', mint: 'herbs', chili: 'fruit', tomato: 'fruit', lettuce: 'salad', red: 'salad' };

export type Fit = 'yes' | 'no' | 'unknown';
/** `yes`: the client's pictures show this plant growing in this product. Nothing else is promised. */
export const cropFit: Record<Crop, Record<System, Fit>> = {
  basil: { c03: 'yes', c08: 'yes' },
  mint: { c03: 'yes', c08: 'unknown' },
  chili: { c03: 'yes', c08: 'yes' },
  tomato: { c03: 'yes', c08: 'yes' },
  lettuce: { c03: 'unknown', c08: 'yes' },
  red: { c03: 'unknown', c08: 'yes' },
};

/** One entry for every position; null is left open. */
export type Plan = (Crop | null)[];
export const emptyPlan = (m: System): Plan => Array(models[m].positions.value ?? 0).fill(null);
export const planned = (p: Plan) => p.filter(Boolean).length;
export const countCrops = (p: Plan) => CROPS.map((c) => [c, p.filter((x) => x === c).length] as const).filter(([, n]) => n);

export type PresetKey = 'herbs' | 'fruit' | 'fruits' | 'salad' | 'mixed';
export const presets: Record<System, Partial<Record<PresetKey, Plan>>> = {
  c03: { fruit: ['chili', 'chili', 'chili'], herbs: ['basil', 'mint', 'basil'], mixed: ['tomato', 'basil', 'chili'] },
  c08: {
    mixed: ['lettuce', 'red', 'basil', 'lettuce', 'tomato', 'chili', 'basil', 'tomato'],
    salad: ['lettuce', 'red', 'lettuce', 'red', 'red', 'lettuce', 'red', 'lettuce'],
    fruits: ['chili', 'tomato', 'chili', 'tomato', 'tomato', 'chili', 'tomato', 'chili'],
  },
};
/** What the pictures show before anybody has chosen. */
export const firstPlan: Record<System, Plan> = { c03: presets.c03.fruit!, c08: presets.c08.mixed! };

export type MoveReview = { kept: Plan; removed: { crop: Crop; n: number; why: 'crop' | 'unknown' | 'count' }[] };

/** Take a choice along to the other product: keep what is valid, say what is not. */
export function movePlan(from: Plan, to: System): MoveReview {
  const kept = emptyPlan(to);
  const removed: MoveReview['removed'] = [];
  const drop = (crop: Crop, why: 'crop' | 'unknown' | 'count') => {
    const r = removed.find((x) => x.crop === crop && x.why === why);
    if (r) r.n++;
    else removed.push({ crop, n: 1, why });
  };
  let i = 0;
  for (const crop of from) {
    if (!crop) continue;
    const fit = cropFit[crop][to];
    if (fit !== 'yes') drop(crop, fit === 'no' ? 'crop' : 'unknown');
    else if (i >= kept.length) drop(crop, 'count');
    else kept[i++] = crop;
  }
  return { kept, removed };
}

// ---------------------------------------------------------------- C03 or C08?
export type Where = 'desk' | 'small' | 'home' | 'outside';
export type What = 'herbs' | 'fruit' | 'salad' | 'both';
export type Advice = { pick: System | null; reason: 'outside' | 'desk' | 'deskSalad' | 'small' | 'smallSalad' | 'home' | 'homeHerbs' };

export function advise(where: Where, what: What): Advice {
  if (where === 'outside') return { pick: null, reason: 'outside' };
  if (where === 'desk') return what === 'salad' ? { pick: 'c08', reason: 'deskSalad' } : { pick: 'c03', reason: 'desk' };
  if (where === 'small') return what === 'salad' ? { pick: 'c08', reason: 'smallSalad' } : { pick: 'c03', reason: 'small' };
  return what === 'herbs' ? { pick: 'c03', reason: 'homeHerbs' } : { pick: 'c08', reason: 'home' };
}

// ---------------------------------------------------------------- supplies
export const CATEGORIES = ['pods', 'plant-food', 'seeds', 'spares'] as const;
export type Category = (typeof CATEGORIES)[number];
export type Supply = {
  sku: string;
  category: Category;
  /** Picture in the `item` folder, and the word for its format. */
  image: 'pods' | 'sponges' | 'seeds' | 'food' | 'baskets' | 'domes';
  /** Does the item itself contain seeds or plant food? Shown on every card. */
  hasSeeds: boolean;
  hasFood: Fact<boolean>;
  pack: Fact<number>;
  crop?: Crop;
  fits: Record<System, Fit>;
  /** Other item needed to use this one. */
  needs?: string;
  stock: Fact<number>;
};

const pod = (sku: string, crop: Crop): Supply => ({ sku, category: 'pods', image: 'pods', hasSeeds: true, hasFood: missing(), pack: provisional(3), crop, fits: cropFit[crop], stock: missing() });
const seed = (sku: string, crop: Crop): Supply => ({ sku, category: 'seeds', image: 'seeds', hasSeeds: true, hasFood: provisional(false), pack: provisional(1), crop, fits: cropFit[crop], needs: 'SPONGE-10', stock: missing() });

export const supplies: Supply[] = [
  pod('POD-BASIL', 'basil'),
  pod('POD-CHILI', 'chili'),
  pod('POD-LETTUCE', 'lettuce'),
  { sku: 'SPONGE-10', category: 'pods', image: 'sponges', hasSeeds: false, hasFood: provisional(false), pack: provisional(10), fits: { c03: 'yes', c08: 'yes' }, stock: missing() },
  { sku: 'FOOD-01', category: 'plant-food', image: 'food', hasSeeds: false, hasFood: confirmed(true), pack: provisional(1), fits: { c03: 'yes', c08: 'yes' }, stock: missing() },
  seed('SEED-BASIL', 'basil'),
  seed('SEED-MINT', 'mint'),
  seed('SEED-CHILI', 'chili'),
  seed('SEED-TOMATO', 'tomato'),
  seed('SEED-LETTUCE', 'lettuce'),
  seed('SEED-RED', 'red'),
  { sku: 'BASKET-3', category: 'spares', image: 'baskets', hasSeeds: false, hasFood: provisional(false), pack: provisional(3), fits: { c03: 'yes', c08: 'unknown' }, stock: missing() },
  { sku: 'DOME-3', category: 'spares', image: 'domes', hasSeeds: false, hasFood: provisional(false), pack: provisional(3), fits: { c03: 'yes', c08: 'unknown' }, stock: missing() },
];

export const supply = (sku: string) => supplies.find((s) => s.sku === sku);
/** Items whose pack we are allowed to show in the current mode. */
export const shopItems = () => supplies.filter((s) => visible(s.pack));
export const packsFor = (crop: Crop) => supplies.filter((s) => s.crop === crop);

// ---------------------------------------------------------------- the list
export type ListItem =
  | { id: string; kind: 'device'; model: System; colour: Colour; plan: Plan; qty: number; gift: boolean; note: string }
  | { id: string; kind: 'supply'; sku: string; system: System; qty: number };

export type Problem = 'colour' | 'gone' | 'fitNo' | 'fitUnknown' | 'plan';

/** Re-check an item against today's catalogue. Used on the list and on reorder. */
export function check(item: ListItem): Problem | null {
  if (item.kind === 'device') {
    const m = models[item.model];
    if (!m) return 'gone';
    if (!coloursOf(item.model).includes(item.colour as never)) return 'colour';
    return item.plan.length !== m.positions.value || item.plan.some((c) => c && cropFit[c]?.[item.model] !== 'yes') ? 'plan' : null;
  }
  const s = supply(item.sku);
  if (!s || !visible(s.pack)) return 'gone';
  return s.fits[item.system] === 'yes' ? null : s.fits[item.system] === 'no' ? 'fitNo' : 'fitUnknown';
}
export const deviceCode = (m: System, c: Colour) => `${models[m].code}-${c === 'black' ? 'BK' : 'WH'}`;

// ---------------------------------------------------------------- prices
/** Prices are in baisa (1 rial = 1000 baisa) and include 5% VAT. None are confirmed. */
export const prices: Record<string, Fact<number>> = {};
export const price = (key: string): Fact<number> => prices[key] ?? missing<number>();

/**
 * Layout samples only. They let the team see real price typography in review
 * mode (?review=1) and are never shown to visitors or stored with a request.
 */
export const SAMPLE_PRICES: Record<string, number> = {
  c03: 24500, c08: 49000,
  'POD-BASIL': 2400, 'POD-CHILI': 2400, 'POD-LETTUCE': 2400, 'SPONGE-10': 1900, 'FOOD-01': 3600, 'SEED-BASIL': 900, 'SEED-MINT': 900, 'SEED-CHILI': 900, 'SEED-TOMATO': 900, 'SEED-LETTUCE': 900, 'SEED-RED': 900, 'BASKET-3': 1500, 'DOME-3': 1200,
};

export const samplePrice = (item: ListItem) => (SAMPLE_PRICES[item.kind === 'device' ? item.model : item.sku] ?? 0) * item.qty;

// ---------------------------------------------------------------- Oman
export const GOVERNORATES = ['muscat', 'dhofar', 'musandam', 'buraimi', 'dakhiliyah', 'batinahNorth', 'batinahSouth', 'sharqiyahNorth', 'sharqiyahSouth', 'dhahirah', 'wusta'] as const;
export type Governorate = (typeof GOVERNORATES)[number];
/** The UAE: requests are welcome, delivery there is not settled yet. */
export const EMIRATES = ['abuDhabi', 'dubai', 'sharjah', 'ajman', 'ummAlQuwain', 'rasAlKhaimah', 'fujairah'] as const;
export const isEmirate = (v: string) => (EMIRATES as readonly string[]).includes(v);
export const PLACES = [...GOVERNORATES, ...EMIRATES] as const;

/** Where each item can be delivered. Empty until delivery areas are agreed. */
export const regions: Record<string, Fact<readonly Governorate[]>> = {};
export const regionsOf = (key: string): Fact<readonly Governorate[]> => regions[key] ?? missing<readonly Governorate[]>();
