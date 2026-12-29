'use client';

import { useSyncExternalStore } from 'react';
import { firstPlan, movePlan, planned, type Colour, type ListItem, type MoveReview, type Plan, type System } from './catalogue';

/**
 * Everything a visitor has chosen. It lives on their device, so it survives a
 * language change, a reload and a later visit without an account.
 */
export type Shop = {
  /** The product looked at last. */
  model: System;
  /** What should grow in each position, for both products. */
  plans: Record<System, Plan>;
  /** False until the visitor has changed something: the first plan is only our suggestion. */
  chosen: Record<System, boolean>;
  colour: Colour;
  /** Set after a choice was carried over to the other product, until the visitor has seen it. */
  moved: { to: System; review: MoveReview } | null;
  systems: System[];
  list: ListItem[];
  last: { ref: string; at: string; items: ListItem[] } | null;
};

const KEY = 'mt-shop-2';
const initial: Shop = { model: 'c03', plans: firstPlan, chosen: { c03: false, c08: false }, colour: 'white', moved: null, systems: [], list: [], last: null };

let state: Shop = initial;
let loaded = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...initial, ...(JSON.parse(raw) as Partial<Shop>) };
  } catch {
    /* private mode: keep going in memory */
  }
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY || !e.newValue) return;
    try {
      state = { ...initial, ...JSON.parse(e.newValue) };
      emit();
    } catch {
      /* ignore broken data from another tab */
    }
  });
}

export function setShop(patch: Partial<Shop> | ((s: Shop) => Partial<Shop>)) {
  load();
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked */
  }
  emit();
}

const subscribe = (f: () => void) => {
  subs.add(f);
  if (!loaded) {
    load();
    queueMicrotask(f);
  }
  return () => subs.delete(f);
};

export const useShop = (): Shop => useSyncExternalStore(subscribe, () => state, () => initial);
export const getShop = () => {
  load();
  return state;
};

const uid = () => Math.random().toString(36).slice(2, 9);
const same = (a: ListItem, b: Omit<ListItem, 'id'>) => {
  const strip = (x: object) => JSON.stringify({ ...x, id: 0, qty: 0 });
  return strip(a) === strip(b);
};

type NewItem = ListItem extends infer T ? (T extends ListItem ? Omit<T, 'id'> : never) : never;

export function addItem(item: NewItem) {
  setShop((s) => {
    const i = s.list.findIndex((x) => same(x, item));
    if (i >= 0) return { list: s.list.map((x, k) => (k === i ? { ...x, qty: Math.min(99, x.qty + item.qty) } : x)) };
    return { list: [...s.list, { ...item, id: uid() } as ListItem] };
  });
}

export const removeItem = (id: string) => setShop((s) => ({ list: s.list.filter((x) => x.id !== id) }));
export const patchItem = (id: string, patch: object) => setShop((s) => ({ list: s.list.map((x) => (x.id === id ? ({ ...x, ...patch } as ListItem) : x)) }));
/** Take the chosen plants along to the other product. */
export function carryPlan(from: System, to: System) {
  setShop((s) => {
    if (!s.chosen[from] || !planned(s.plans[from])) return { model: to };
    const review = movePlan(s.plans[from], to);
    return { model: to, plans: { ...s.plans, [to]: review.kept }, chosen: { ...s.chosen, [to]: true }, moved: { to, review } };
  });
}

export const listCount = (s: Shop) => s.list.reduce((a, b) => a + b.qty, 0);
