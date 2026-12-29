/** Shared enquiry rules: used by every form in the browser and again by the API route. */
import { GOVERNORATES, SYSTEMS, check, type ListItem } from './catalogue';

export const KINDS = ['order', 'corporate', 'farm', 'support', 'general'] as const;
export type Kind = (typeof KINDS)[number];
export const isKind = (v: unknown): v is Kind => KINDS.includes(v as Kind);

export const METHODS = ['whatsapp', 'phone', 'email'] as const;
export const FARM_SIZES = ['small', 'large', 'unsure'] as const;
export const FARM_ASKS = ['consultation', 'quotation'] as const;
export const AREA_UNITS = ['feddan', 'hectare', 'sqm'] as const;
export const OPERATIONS = ['weeding', 'spraying', 'cutting', 'other'] as const;
export const TIMELINES = ['now', 'season', 'exploring'] as const;
export const TOPICS = ['c03', 'company', 'c08', 'farm', 'support', 'other'] as const;
export const GIFT_MODELS = ['c03', 'c08', 'both'] as const;

export type Code = 'required' | 'email' | 'phone' | 'tooLong' | 'number' | 'date' | 'consent' | 'choose';
export type Values = Record<string, string>;
export type Errors = Record<string, Code>;

export type Spec = {
  name: string;
  type: 'text' | 'textarea' | 'number' | 'date' | 'select' | 'radio' | 'contact' | 'hidden';
  required?: boolean;
  max?: number;
  options?: readonly string[];
  /** Put the field in the "optional details" group. */
  extra?: boolean;
  /** Two fields share a row on wide screens. */
  half?: boolean;
  auto?: string;
};

const person: Spec[] = [
  { name: 'name', type: 'text', required: true, max: 120, auto: 'name' },
  { name: 'method', type: 'radio', required: true, options: METHODS },
  { name: 'contact', type: 'contact', required: true, max: 160 },
];

/** One definition per enquiry type. The form, the checks and the e-mail follow it. */
export const FORMS: Record<Kind, Spec[]> = {
  order: [
    ...person,
    { name: 'region', type: 'select', required: true, options: GOVERNORATES, half: true },
    { name: 'city', type: 'text', required: true, max: 120, half: true, auto: 'address-level2' },
    { name: 'notes', type: 'textarea', max: 2000, extra: true },
  ],
  corporate: [
    ...person,
    { name: 'model', type: 'radio', required: true, options: GIFT_MODELS },
    { name: 'quantity', type: 'number', required: true, max: 100000, half: true },
    { name: 'city', type: 'text', required: true, max: 120, half: true },
    { name: 'date', type: 'date', required: true, half: true },
    { name: 'company', type: 'text', max: 160, half: true, auto: 'organization' },
    { name: 'branding', type: 'textarea', max: 1000, extra: true },
    { name: 'notes', type: 'textarea', max: 2000, extra: true },
  ],
  farm: [
    { name: 'ask', type: 'radio', required: true, options: FARM_ASKS },
    { name: 'farmSize', type: 'radio', required: true, options: FARM_SIZES },
    { name: 'operation', type: 'select', required: true, options: OPERATIONS, half: true },
    { name: 'crop', type: 'text', required: true, max: 200, half: true },
    { name: 'area', type: 'number', required: true, max: 10000000, half: true },
    { name: 'unit', type: 'select', required: true, options: AREA_UNITS, half: true },
    { name: 'needs', type: 'textarea', required: true, max: 2000 },
    ...person,
    { name: 'region', type: 'select', required: true, options: GOVERNORATES },
    { name: 'company', type: 'text', max: 160, extra: true, half: true, auto: 'organization' },
    { name: 'timeline', type: 'select', options: TIMELINES, extra: true, half: true },
    { name: 'budget', type: 'text', max: 120, extra: true },
    { name: 'notes', type: 'textarea', max: 2000, extra: true },
  ],
  support: [
    { name: 'system', type: 'select', required: true, options: SYSTEMS },
    { name: 'message', type: 'textarea', required: true, max: 3000 },
    ...person,
  ],
  general: [{ name: 'topic', type: 'hidden', options: TOPICS }, ...person, { name: 'message', type: 'textarea', required: true, max: 3000 }],
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9][0-9\s().-]{6,19}$/;

/** Arabic-Indic and Urdu digits are accepted anywhere a number is typed. */
export const latinDigits = (s: string) =>
  s.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0)).replace(/\u066b/g, '.');

export function clean(kind: Kind, raw: Record<string, unknown>): Values {
  const out: Values = {};
  for (const f of FORMS[kind]) {
    let v = String(raw[f.name] ?? '').trim();
    if (f.type === 'number' || f.type === 'contact') v = latinDigits(v);
    out[f.name] = v;
  }
  return out;
}

export function validate(kind: Kind, v: Values, consent: boolean, today = new Date()): Errors {
  const e: Errors = {};
  for (const f of FORMS[kind]) {
    const val = v[f.name] ?? '';
    if (!val) {
      if (f.required) e[f.name] = f.options ? 'choose' : 'required';
      continue;
    }
    if (f.options && !f.options.includes(val)) e[f.name] = 'choose';
    else if (f.type === 'number') {
      const n = Number(val.replace(/,/g, ''));
      if (!Number.isFinite(n) || n <= 0 || n > (f.max ?? Infinity)) e[f.name] = 'number';
    } else if (f.type === 'date') {
      const d = new Date(`${val}T23:59:59`);
      if (Number.isNaN(d.getTime()) || d < today) e[f.name] = 'date';
    } else if (f.type === 'contact') {
      if (v.method === 'email' ? !EMAIL.test(val) : !PHONE.test(val)) e[f.name] = v.method === 'email' ? 'email' : 'phone';
    } else if (f.max && val.length > f.max) e[f.name] = 'tooLong';
  }
  if (!consent) e.consent = 'consent';
  return e;
}

/** Items that may travel with an order request: known, valid and in sensible numbers. */
export function cleanItems(raw: unknown): ListItem[] | null {
  if (!Array.isArray(raw) || !raw.length || raw.length > 40) return null;
  for (const it of raw as ListItem[]) {
    if (!it || typeof it !== 'object' || !['device', 'supply'].includes(it.kind)) return null;
    if (!Number.isInteger(it.qty) || it.qty < 1 || it.qty > 99) return null;
    try {
      if (check(it)) return null;
    } catch {
      return null;
    }
  }
  return raw as ListItem[];
}
