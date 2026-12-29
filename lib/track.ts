/**
 * Measurement points. Nothing leaves the browser: events are kept on the page
 * and announced as `mt:track`, so an analytics tool can be connected later,
 * after the owner picks one and the visitor agrees.
 */
export type EventName = 'config_start' | 'product_select' | 'model_compare' | 'supply_search' | 'repeat_order' | 'enquiry_sent';

declare global {
  interface Window {
    mtEvents?: { name: EventName; data: Record<string, string | number>; at: number }[];
  }
}

const once = new Set<string>();

export function track(name: EventName, data: Record<string, string | number> = {}, onceKey?: string) {
  if (typeof window === 'undefined') return;
  if (onceKey) {
    if (once.has(onceKey)) return;
    once.add(onceKey);
  }
  const e = { name, data, at: Date.now() };
  (window.mtEvents ??= []).push(e);
  window.dispatchEvent(new CustomEvent('mt:track', { detail: e }));
}
