import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { validate, type EnquiryInput } from '@/lib/enquiry';

export const runtime = 'nodejs';

const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > 5;
}

/**
 * Enquiry delivery:
 *  - ENQUIRY_WEBHOOK_URL set → POST the enquiry as JSON (CRM, Zapier, Make, Slack, email service…)
 *  - development without a webhook → append to .data/enquiries.ndjson
 *  - otherwise → 503 "not configured", and the UI says the message was not sent.
 */
export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (limited(ip)) return NextResponse.json({ ok: false, error: 'rate' }, { status: 429 });

  let body: EnquiryInput;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'server' }, { status: 400 });
  }
  const clean: EnquiryInput = {
    name: String(body.name ?? '').trim(),
    company: String(body.company ?? '').trim(),
    email: String(body.email ?? '').trim(),
    phone: String(body.phone ?? '').trim(),
    country: String(body.country ?? '').trim(),
    interest: String(body.interest ?? '').trim(),
    message: String(body.message ?? '').trim(),
    locale: ['en', 'ar', 'ur'].includes(String(body.locale)) ? String(body.locale) : 'en',
  };
  // Honeypot: pretend success to bots without delivering anything.
  if (body.website) return NextResponse.json({ ok: true });

  const errors = validate(clean);
  if (Object.keys(errors).length) return NextResponse.json({ ok: false, error: 'validation', fields: errors }, { status: 422 });

  const record = { ...clean, receivedAt: new Date().toISOString() };
  const hook = process.env.ENQUIRY_WEBHOOK_URL;
  try {
    if (hook) {
      const r = await fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(record) });
      if (!r.ok) throw new Error(`webhook ${r.status}`);
    } else if (process.env.NODE_ENV !== 'production') {
      const dir = path.join(process.cwd(), '.data');
      await fs.mkdir(dir, { recursive: true });
      await fs.appendFile(path.join(dir, 'enquiries.ndjson'), JSON.stringify(record) + '\n');
    } else {
      return NextResponse.json({ ok: false, error: 'unconfigured' }, { status: 503 });
    }
  } catch (err) {
    console.error('[enquiry] delivery failed', err);
    return NextResponse.json({ ok: false, error: 'server' }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
