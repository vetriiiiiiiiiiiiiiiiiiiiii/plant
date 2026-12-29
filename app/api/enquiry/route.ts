import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import { randomBytes } from 'crypto';
import path from 'path';
import { clean, cleanItems, isKind, validate, type Kind } from '@/lib/enquiry';
import { isLocale } from '@/lib/i18n';

export const runtime = 'nodejs';

const LIMIT = Number(process.env.ENQUIRY_RATE_LIMIT) || 5;
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > LIMIT;
}

/** Short reference people can read out on the phone: no 0/O or 1/I. */
function reference() {
  const abc = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  return 'MT-' + Array.from(randomBytes(6), (b) => abc[b % abc.length]).join('');
}

const fail = (error: string, status: number, extra: object = {}) => NextResponse.json({ ok: false, error, ...extra }, { status });

/** Farm leads, company gifts, orders and support can each go to their own team. */
const hookFor = (kind: Kind) => process.env[`ENQUIRY_WEBHOOK_URL_${kind.toUpperCase()}`] || process.env.ENQUIRY_WEBHOOK_URL;

/**
 * One endpoint for every enquiry.
 *  - webhook set           → POST the record as JSON to that team
 *  - development, no hook  → append to .data/enquiries.ndjson
 *  - otherwise             → 503, and the page says plainly that nothing was sent
 */
export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (limited(ip)) return fail('rate', 429);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail('server', 400);
  }
  if (!body || typeof body !== 'object' || !isKind(body.kind)) return fail('server', 400);
  const kind = body.kind;

  // Honeypot: tell bots it worked, deliver nothing.
  if (body.website) return NextResponse.json({ ok: true, ref: reference() });

  const values = clean(kind, (body.values ?? {}) as Record<string, unknown>);
  const errors = validate(kind, values, body.consent === true);
  if (Object.keys(errors).length) return fail('validation', 422, { fields: errors });

  let items;
  if (kind === 'order') {
    items = cleanItems(body.items);
    if (!items) return fail('items', 422);
  }

  // For testing the failure and retry screens. Never active on a normal live site.
  if ((process.env.NODE_ENV !== 'production' || process.env.ENQUIRY_ALLOW_SIMULATE === '1') && req.headers.get('x-mt-simulate') === 'fail') return fail('server', 502);

  const now = new Date().toISOString();
  const record = {
    ref: reference(),
    kind,
    locale: isLocale(String(body.locale)) ? String(body.locale) : 'en',
    values,
    ...(items ? { items } : {}),
    consent: { given: true, text: String(body.consentText ?? '').slice(0, 600), at: now, reminders: body.reminders === true },
    receivedAt: now,
  };

  const hook = hookFor(kind);
  try {
    if (hook) {
      const r = await fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(record), signal: AbortSignal.timeout(10_000) });
      if (!r.ok) throw new Error(`webhook ${r.status}`);
    } else if (process.env.NODE_ENV !== 'production') {
      const dir = path.join(process.cwd(), '.data');
      await fs.mkdir(dir, { recursive: true });
      await fs.appendFile(path.join(dir, 'enquiries.ndjson'), JSON.stringify(record) + '\n');
    } else {
      return fail('unconfigured', 503);
    }
  } catch (err) {
    console.error('[enquiry] delivery failed', err instanceof Error ? err.message : err);
    return fail('server', 502);
  }
  return NextResponse.json({ ok: true, ref: record.ref });
}
