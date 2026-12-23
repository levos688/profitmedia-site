// GET ?page=1..4 — traffic shares for the page's tests. POST — record what a visitor saw and did.
import { insertAbEvents, type AbD1Event } from './ab-d1-store';
import { guardPublicPost } from '../lib/request-guard';
import { isLandEvent, LAND_PAGES, LAND_SLOTS, landWeights, readLandStats } from '../lib/land-ab';

interface Env {
  AB_DB: D1Database;
}

const json = (body: object, status = 200, cache = 'no-store') =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': cache } });

export async function onRequestGet(context: { request: Request; env: Env }) {
  const page = new URL(context.request.url).searchParams.get('page') || '';
  if (!context.env.AB_DB || !(LAND_PAGES as readonly string[]).includes(page)) return json({ ok: false }, 400);
  const stats = await readLandStats(context.env.AB_DB);
  const weights: Record<string, Record<string, number>> = {};
  for (const slot of Object.keys(LAND_SLOTS)) weights[`p${page}_${slot}`] = landWeights(stats, page, slot).weights;
  return json({ ok: true, weights }, 200, 'public, max-age=60');
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const blocked = guardPublicPost(context.request);
  if (blocked) return blocked;
  if (!context.env.AB_DB) return json({ ok: false }, 503);
  let body: { channel?: string; events?: AbD1Event[] };
  try {
    body = await context.request.json();
  } catch {
    return json({ ok: false, error: 'Invalid JSON' }, 400);
  }
  const events = Array.isArray(body.events) ? body.events : [];
  if (!events.length || events.length > 12 || !events.every((e) => isLandEvent(String(e?.experiment), String(e?.variant), String(e?.metric)))) {
    return json({ ok: false, error: 'Invalid payload' }, 400);
  }
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());
  await insertAbEvents(context.env.AB_DB, 'land', body.channel === 'fb_ads' ? 'fb_ads' : 'all', events, day);
  return json({ ok: true });
}
