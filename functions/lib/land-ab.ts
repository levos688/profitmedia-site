// A/B tests of the numbered landing pages: variants, counts and traffic shares.
import { aggregateAbEvents } from '../api/ab-d1-store';

export const LAND_PAGES = ['1', '2', '3', '4', '5'] as const;
export const LAND_SLOTS: Record<string, string[]> = {
  page: ['all'],
  cta: ['meet', 'cost'],
  btn: ['short', 'quiz', 'slot'],
  trigger: ['exit', 'scroll50', 'scroll70', 'time25', 'time30'],
  popup: ['quiz', 'callback'],
  form: ['two', 'four'],
};
export const LAND_METRICS = ['impression', 'click', 'conversion'];

export type Counts = { impression: number; click: number; conversion: number };
export type Store = Record<string, Record<string, Counts>>;

export function isLandEvent(experiment: string, variant: string, metric: string): boolean {
  const m = experiment.match(/^p([1-5])_([a-z]+)$/);
  return Boolean(m && LAND_SLOTS[m[2]]?.includes(variant) && LAND_METRICS.includes(metric));
}

export async function readLandStats(db: D1Database, from?: string, to?: string): Promise<Store> {
  const store: Store = {};
  for (const row of await aggregateAbEvents(db, 'land', 'all', from, to)) {
    const variants = (store[row.experiment] ||= {});
    const counts = (variants[row.variant] ||= { impression: 0, click: 0, conversion: 0 });
    if (LAND_METRICS.includes(row.metric)) counts[row.metric as keyof Counts] += Number(row.count) || 0;
  }
  return store;
}

/** Same careful rule as the other pages: equal traffic until there is data, never 100% to one arm. */
export function landWeights(stats: Store, page: string, slot: string): { weights: Record<string, number>; leader: string | null } {
  const variants = LAND_SLOTS[slot];
  const equal = { weights: Object.fromEntries(variants.map((v) => [v, 1 / variants.length])), leader: null };
  const rows = variants.map((v) => ({ v, ...(stats[`p${page}_${slot}`]?.[v] || { impression: 0, click: 0, conversion: 0 }) }));
  const total = rows.reduce((sum, r) => sum + r.conversion, 0);
  if (variants.length < 2 || total < 3 || Math.min(...rows.map((r) => r.impression)) < 15) return equal;
  const rate = (r: Counts) => (r.impression ? r.conversion / r.impression : 0);
  const [best, next] = [...rows].sort((a, b) => rate(b) - rate(a) || b.conversion - a.conversion);
  const lift = rate(next) > 0 ? rate(best) / rate(next) : best.conversion >= 3 ? Infinity : 1;
  if (lift < 1.5) return equal;
  const share = lift >= 2 && best.conversion >= 5 ? 0.8 : 0.7;
  return {
    weights: Object.fromEntries(variants.map((v) => [v, v === best.v ? share : (1 - share) / (variants.length - 1)])),
    leader: best.v,
  };
}
