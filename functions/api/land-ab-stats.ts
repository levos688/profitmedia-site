// Numbers for the CRM's A/B page: every landing page on its own and all of them together.
import { isAbStatsAuthorized } from '../lib/ab-stats-auth';
import { LAND_PAGES, LAND_SLOTS, landWeights, readLandStats, type Counts } from '../lib/land-ab';

interface Env {
  AB_DB: D1Database;
  AB_STATS_TOKEN?: string;
}

const json = (body: object, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const day = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);

export async function onRequestGet(context: { request: Request; env: Env }) {
  if (!isAbStatsAuthorized(context.request, context.env.AB_STATS_TOKEN)) return json({ ok: false, error: 'Unauthorized' }, 401);
  if (!context.env.AB_DB) return json({ ok: false }, 503);
  const url = new URL(context.request.url);
  const stats = await readLandStats(context.env.AB_DB, day(url.searchParams.get('from')), day(url.searchParams.get('to')));
  // Traffic shares always come from all-time numbers, whatever period the table shows.
  const lifetime = await readLandStats(context.env.AB_DB);
  const pages: Record<string, Record<string, object[]>> = {};
  for (const page of [...LAND_PAGES, 'all']) {
    pages[page] = {};
    for (const [slot, variants] of Object.entries(LAND_SLOTS)) {
      const shares = page === 'all' ? null : landWeights(lifetime, page, slot);
      pages[page][slot] = variants.map((variant) => {
        const sum: Counts = { impression: 0, click: 0, conversion: 0 };
        for (const p of page === 'all' ? LAND_PAGES : [page]) {
          const c = stats[`p${p}_${slot}`]?.[variant];
          if (c) (Object.keys(sum) as (keyof Counts)[]).forEach((k) => (sum[k] += c[k]));
        }
        return { variant, ...sum, share: shares ? shares.weights[variant] : null, leader: shares?.leader === variant };
      });
    }
  }
  return json({ ok: true, pages });
}
