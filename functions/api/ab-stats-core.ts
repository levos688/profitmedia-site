import {
  aggregateAbEvents,
  applyAggRowsToStore,
  D1_EVENTS_SINCE,
  insertAbEvents,
  type AbD1Namespace,
} from './ab-d1-store';

export type AbMetric = 'impression' | 'click' | 'conversion';

export type AbChannel = 'all' | 'fb_ads';

export type AbVariantStats = {
  impression: number;
  click: number;
  conversion: number;
};

export type AbStatsStore = Record<string, Record<string, AbVariantStats>>;

const AB_NAMESPACE: AbD1Namespace = 'donhin';

export const AB_EXPERIMENTS = {
  sticky_cta: ['get_consult', 'free_consult', 'ask_lawyer', 'lawyer_reply', 'free_check'],
  popup_delay: ['15s', '18s', '22s', '25s', '28s'],
  popup_scroll: ['80pct', '60pct', '50pct', '40pct'],
  quiz_copy: ['control', 'ask_case', 'dark_band', 'risk_reversal'],
  bottom_copy: ['control', 'ask_lawyer', 'dark_band', 'dark_band_risk', 'answer', 'compensation', 'owed', 'chances', 'amount', 'right', 'sum', 'reply', 'claim'],
  form_button: ['black', 'mist'],
  hero_media: ['photo', 'video'],
  page_design: ['current', 'quiet'],
  lead_source: ['quiz', 'simple', 'top_form', 'popup_quiz', 'popup_simple', 'hero_cta'],
} as const;

/**
 * Live traffic variants only (retired rows stay in stats but get 0 traffic).
 * 2026-10-14 marketing-psychology review (see canvases/donhin-ab-home-review):
 * - sticky_cta: added free_check (Zero-Price Effect challenger)
 * - popup_delay: added 28s (later-is-better trend from 22s/25s)
 * - popup_scroll: added 40pct (earlier-is-better trend from 50pct/60pct vs retired 80pct)
 * - quiz_copy: retired ask_case (clear loser, 0 conv / 13 imp); added risk_reversal
 * - bottom_copy: 2026-10-19 third round. sum / reply / claim.
 *   chances, amount, right retired the same day. Color is not a cell:
 *   light button on the blue band, black button in the white popup.
 * - page_design: 2026-10-19. current vs quiet on the same URL.
 *   Photo/video stays its own test.
 */
export const ACTIVE_AB_VARIANTS: Record<string, readonly string[]> = {
  sticky_cta: ['ask_lawyer', 'lawyer_reply', 'free_check'],
  popup_delay: ['22s', '25s', '28s'],
  popup_scroll: ['60pct', '50pct', '40pct'],
  quiz_copy: ['control', 'dark_band', 'risk_reversal'],
  bottom_copy: ['sum', 'reply', 'claim'],
  form_button: ['black'],
  hero_media: ['photo', 'video'],
  page_design: ['current', 'quiet'],
};

export const AB_TIMEZONE = 'Asia/Jerusalem';
/** Daily buckets start from this date; older totals remain in lifetime keys only. */
export const DAILY_TRACKING_SINCE = '2026-07-22';

const STATS_KEYS: Record<AbChannel, string> = {
  all: 'donhin_ab_stats_v1',
  fb_ads: 'donhin_ab_stats_v1_fb',
};

export function emptyStats(): AbStatsStore {
  const store: AbStatsStore = {};
  for (const [experiment, variants] of Object.entries(AB_EXPERIMENTS)) {
    store[experiment] = {};
    for (const variant of variants) {
      store[experiment][variant] = { impression: 0, click: 0, conversion: 0 };
    }
  }
  return store;
}

export function normalizeStats(raw: AbStatsStore | null): AbStatsStore {
  const base = emptyStats();
  if (!raw) return base;

  for (const [experiment, variants] of Object.entries(AB_EXPERIMENTS)) {
    for (const variant of variants) {
      const current = raw[experiment]?.[variant];
      if (!current) continue;
      base[experiment][variant] = {
        impression: Number(current.impression) || 0,
        click: Number(current.click) || 0,
        conversion: Number(current.conversion) || 0,
      };
    }
  }

  return base;
}

export function jerusalemDateKey(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: AB_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function dailyStatsKey(channel: AbChannel, day: string): string {
  return `${STATS_KEYS[channel]}_day_${day}`;
}

export function enumerateDays(from: string, to: string): string[] {
  const start = new Date(`${from}T12:00:00Z`);
  const end = new Date(`${to}T12:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) return [];
  const days: string[] = [];
  for (let cursor = new Date(start); cursor <= end; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    days.push(cursor.toISOString().slice(0, 10));
  }
  return days;
}

export function mergeStats(target: AbStatsStore, source: AbStatsStore): AbStatsStore {
  const out = normalizeStats(target);
  for (const [experiment, variants] of Object.entries(AB_EXPERIMENTS)) {
    for (const variant of variants) {
      const row = source[experiment]?.[variant];
      if (!row) continue;
      out[experiment][variant].impression += Number(row.impression) || 0;
      out[experiment][variant].click += Number(row.click) || 0;
      out[experiment][variant].conversion += Number(row.conversion) || 0;
    }
  }
  return out;
}

async function readKvLifetime(kv: KVNamespace, channel: AbChannel): Promise<AbStatsStore> {
  const raw = await kv.get<AbStatsStore>(STATS_KEYS[channel], 'json');
  return normalizeStats(raw);
}

async function readKvDay(kv: KVNamespace, channel: AbChannel, day: string): Promise<AbStatsStore> {
  const raw = await kv.get<AbStatsStore>(dailyStatsKey(channel, day), 'json');
  return normalizeStats(raw);
}

async function readD1Range(
  db: D1Database,
  channel: AbChannel,
  from?: string,
  to?: string,
): Promise<AbStatsStore> {
  const rows = await aggregateAbEvents(db, AB_NAMESPACE, channel, from, to);
  return applyAggRowsToStore(emptyStats(), rows);
}

/** Lifetime = frozen KV baseline + all D1 events (no more KV puts on track). */
export async function readAbStats(
  kv: KVNamespace,
  db: D1Database,
  channel: AbChannel = 'all',
): Promise<AbStatsStore> {
  const [kvPart, d1Part] = await Promise.all([
    readKvLifetime(kv, channel),
    readD1Range(db, channel),
  ]);
  return mergeStats(kvPart, d1Part);
}

export async function readAbStatsDay(
  kv: KVNamespace,
  db: D1Database,
  channel: AbChannel,
  day: string,
): Promise<AbStatsStore> {
  if (day < D1_EVENTS_SINCE) {
    return readKvDay(kv, channel, day);
  }
  // Migration day may have both KV morning + D1 afternoon.
  const [kvPart, d1Part] = await Promise.all([
    day === D1_EVENTS_SINCE ? readKvDay(kv, channel, day) : Promise.resolve(emptyStats()),
    readD1Range(db, channel, day, day),
  ]);
  return mergeStats(kvPart, d1Part);
}

export async function readAbStatsRange(
  kv: KVNamespace,
  db: D1Database,
  channel: AbChannel,
  from: string,
  to: string,
): Promise<AbStatsStore> {
  const days = enumerateDays(from, to);
  if (!days.length) return emptyStats();
  const stores = await Promise.all(days.map((day) => readAbStatsDay(kv, db, channel, day)));
  return stores.reduce((acc, store) => mergeStats(acc, store), emptyStats());
}

export async function readAllAbStats(
  kv: KVNamespace,
  db: D1Database,
): Promise<Record<AbChannel, AbStatsStore>> {
  const [all, fb_ads] = await Promise.all([
    readAbStats(kv, db, 'all'),
    readAbStats(kv, db, 'fb_ads'),
  ]);
  return { all, fb_ads };
}

export type AbTrackEvent = {
  experiment: string;
  variant: string;
  metric: AbMetric;
};

function assertTrackEvent(event: AbTrackEvent): void {
  if (!(event.experiment in AB_EXPERIMENTS)) {
    throw new Error('Unknown experiment');
  }
  const variants = AB_EXPERIMENTS[event.experiment as keyof typeof AB_EXPERIMENTS];
  if (!variants.includes(event.variant as (typeof variants)[number])) {
    throw new Error('Unknown variant');
  }
  if (!['impression', 'click', 'conversion'].includes(event.metric)) {
    throw new Error('Unknown metric');
  }
}

function applyEventsToStore(stats: AbStatsStore, events: AbTrackEvent[]): AbStatsStore {
  const next = normalizeStats(stats);
  for (const event of events) {
    next[event.experiment][event.variant][event.metric] += 1;
  }
  return next;
}

/** Append events to D1 (batched INSERT). No KV puts. */
export async function incrementAbMetrics(
  db: D1Database,
  events: AbTrackEvent[],
  channel: AbChannel = 'all',
): Promise<void> {
  if (!events.length) return;
  for (const event of events) assertTrackEvent(event);
  await insertAbEvents(db, AB_NAMESPACE, channel, events, jerusalemDateKey());
}

export async function incrementAbMetric(
  db: D1Database,
  experiment: string,
  variant: string,
  metric: AbMetric,
  channel: AbChannel = 'all',
): Promise<void> {
  return incrementAbMetrics(db, [{ experiment, variant, metric }], channel);
}

export function withRates(stats: AbStatsStore) {
  const experiments = new Set([...Object.keys(stats), ...Object.keys(ACTIVE_AB_VARIANTS)]);
  return [...experiments].map((experiment) => {
    const stored = stats[experiment] || {};
    const active = ACTIVE_AB_VARIANTS[experiment] || [];
    const ids = new Set([...Object.keys(stored), ...active]);
    return {
      experiment,
      variants: [...ids].map((variant) => {
        const values = stored[variant] || { impression: 0, click: 0, conversion: 0 };
        const ctr = values.impression > 0 ? (values.click / values.impression) * 100 : 0;
        const cvr = values.impression > 0 ? (values.conversion / values.impression) * 100 : 0;
        return {
          variant,
          ...values,
          ctr: Number(ctr.toFixed(2)),
          cvr: Number(cvr.toFixed(2)),
        };
      }),
    };
  });
}

export type AbMetricTotals = {
  impression: number;
  click: number;
  conversion: number;
  ctr: number;
  cvr: number;
};

export function sumExperiment(
  stats: AbStatsStore,
  experiment: string,
  onlyActive = false,
): AbMetricTotals {
  const variants = onlyActive
    ? ACTIVE_AB_VARIANTS[experiment] || Object.keys(stats[experiment] || {})
    : Object.keys(stats[experiment] || {});
  let impression = 0;
  let click = 0;
  let conversion = 0;
  for (const variant of variants) {
    const row = stats[experiment]?.[variant];
    if (!row) continue;
    impression += row.impression;
    click += row.click;
    conversion += row.conversion;
  }
  return {
    impression,
    click,
    conversion,
    ctr: impression > 0 ? Number(((click / impression) * 100).toFixed(2)) : 0,
    cvr: impression > 0 ? Number(((conversion / impression) * 100).toFixed(2)) : 0,
  };
}

export type AbWidgetSummary = {
  id: string;
  label: string;
  impression: number;
  click: number;
  conversion: number;
  ctr: number;
  cvr: number;
};

export type AbPageSummary = {
  views: number;
  leads: number;
  cvr: number;
};

export function buildWidgetSummary(stats: AbStatsStore): {
  widgets: AbWidgetSummary[];
  page: AbPageSummary;
} {
  const sticky = sumExperiment(stats, 'sticky_cta', true);
  const delay = sumExperiment(stats, 'popup_delay', true);
  const scroll = sumExperiment(stats, 'popup_scroll', true);
  const forms = sumExperiment(stats, 'lead_source', false);
  const heroClicks = stats.lead_source?.hero_cta?.click || 0;
  const formLeads = Math.max(0, forms.conversion);
  const formImpressions = Math.max(
    0,
    forms.impression - (stats.lead_source?.hero_cta?.impression || 0),
  );

  const widgets: AbWidgetSummary[] = [
    { id: 'sticky_cta', label: 'Кнопка внизу экрана', ...sticky },
    { id: 'popup_delay', label: 'Таймер popup', ...delay },
    { id: 'popup_scroll', label: 'Скролл popup', ...scroll },
    {
      id: 'lead_source',
      label: 'Источники заявок',
      impression: formImpressions,
      click: forms.click + heroClicks,
      conversion: formLeads,
      ctr:
        formImpressions > 0
          ? Number((((forms.click + heroClicks) / formImpressions) * 100).toFixed(2))
          : 0,
      cvr: formImpressions > 0 ? Number(((formLeads / formImpressions) * 100).toFixed(2)) : 0,
    },
  ];

  const views = sticky.impression;
  const leads =
    formLeads > 0 ? formLeads : Math.max(sticky.conversion, delay.conversion, scroll.conversion);
  const page: AbPageSummary = {
    views,
    leads,
    cvr: views > 0 ? Number(((leads / views) * 100).toFixed(2)) : 0,
  };

  return { widgets, page };
}

export type AbDailyPoint = {
  date: string;
  views: number;
  leads: number;
  cvr: number;
};

export async function readDailySeries(
  kv: KVNamespace,
  db: D1Database,
  channel: AbChannel,
  from: string,
  to: string,
): Promise<AbDailyPoint[]> {
  const days = enumerateDays(from, to);
  const stores = await Promise.all(days.map((day) => readAbStatsDay(kv, db, channel, day)));
  return days.map((date, index) => {
    const summary = buildWidgetSummary(stores[index]);
    return {
      date,
      views: summary.page.views,
      leads: summary.page.leads,
      cvr: summary.page.cvr,
    };
  });
}

export type AbAllocation = {
  mode: 'equal' | 'hybrid' | 'catchup' | 'solo';
  weights: Record<string, number>;
  leader: string | null;
  reason: string;
};

const MIN_LEADER_LEADS = 2;
/** Crush / retire candidate (≥×3.0 → 90/10; solo needs retire rules). */
const LIFT_CRUSH = 3.0;
/** Soft tiers for a zero-CVR challenger (impressions only; real retire needs the expected-lead floor below). */
const LIFT_HINT = 1.1;
const LIFT_SOFT = 1.35;
const LIFT_CLEAR = 1.6;
const ZERO_CVR_HINT_IMP = 8;
const ZERO_CVR_SOFT_IMP = 15;
/** Dead arm (0 leads) or ≥3× crush: retire once lag had enough impressions to expect this many leads at leader CVR. */
const MIN_EXPECTED_LEADS_TO_RETIRE = 4;
const MIN_DEAD_ARM_IMP = 80;
/**
 * Statistical auto-retire (weight → 0): one-sided two-proportion z-test.
 * 90% confidence (z ≥ 1.28): the test runs on little traffic, so waiting for 95% kept clear losers
 * alive for weeks (lifetime 3.27% vs 1.87% = z 1.59 never retired). Cost of a wrong retire is low:
 * the weaker arm only loses a page-design coin flip, and a new variant can be added any time.
 */
const RETIRE_Z = 1.28;
const RETIRE_MIN_LEADER_LEADS = 5;
const RETIRE_MIN_LAG_IMP = 100;
const RETIRE_MIN_LIFT = 1.35;
/** Brand-new arm (0 impressions): explore at most this share so winners keep delivering leads. */
const NEWCOMER_EXPLORE_SHARE = 0.3;
/** Material relative CVR gap (e.g. 24% worse) + enough leads → leader ≥75%. */
const REL_GAP_MATERIAL = 0.2;
const MIN_LEADS_MATERIAL = 5;
/** Alive challengers keep at least this combined share while test is alive (not crush/solo). */
const EXPLORE_FLOOR = 0.15;
const THIN_SHARE_MIN = 0.55;
const THIN_SHARE_MAX = 0.65;
const NORM_SHARE_MIN = 0.6;
const NORM_SHARE_MAX = 0.85;

function variantScore(experiment: string, values: AbVariantStats): number {
  const cvr = values.impression > 0 ? (values.conversion / values.impression) * 100 : 0;
  const ctr = values.impression > 0 ? (values.click / values.impression) * 100 : 0;
  if (experiment === 'sticky_cta' || experiment === 'quiz_copy' || experiment === 'bottom_copy' || experiment === 'form_button' || experiment === 'hero_media' || experiment === 'page_design') {
    return values.conversion * 1000 + cvr * 10 + ctr;
  }
  return values.conversion * 1000 + cvr;
}

function cvrOf(values: AbVariantStats): number {
  return values.impression > 0 ? values.conversion / values.impression : 0;
}

function equalWeights(variants: readonly string[], reason?: string): AbAllocation {
  const weights: Record<string, number> = {};
  const weight = Number((1 / Math.max(variants.length, 1)).toFixed(4));
  for (const variant of variants) weights[variant] = weight;
  if (variants.length === 2) {
    weights[variants[0]] = 0.5;
    weights[variants[1]] = 0.5;
  }
  return {
    mode: 'equal',
    weights,
    leader: null,
    reason: reason || 'Недостаточно данных — равный трафик',
  };
}

type AbRow = { variant: string; values: AbVariantStats };

/** Better of two rows by CVR (then conversions, then score). */
function betterRow(experiment: string, a: AbRow, b: AbRow): AbRow {
  const cvrA = cvrOf(a.values);
  const cvrB = cvrOf(b.values);
  if (cvrA !== cvrB) return cvrA > cvrB ? a : b;
  if (a.values.conversion !== b.values.conversion) {
    return a.values.conversion > b.values.conversion ? a : b;
  }
  return variantScore(experiment, a.values) >= variantScore(experiment, b.values) ? a : b;
}

function pickLeaderAmong(experiment: string, rows: AbRow[]): AbRow {
  return rows.reduce((best, row) => betterRow(experiment, best, row));
}

/** Impressions a zero-lead lag needs before it counts as dead (≥4 expected leads at the leader's CVR). */
function retireImpressionFloor(leader: AbVariantStats): number {
  const leaderCvr = cvrOf(leader);
  if (leaderCvr <= 0) return MIN_DEAD_ARM_IMP;
  return Math.max(MIN_DEAD_ARM_IMP, Math.ceil(MIN_EXPECTED_LEADS_TO_RETIRE / leaderCvr));
}

/** One-sided two-proportion z-score: positive when leader CVR > lag CVR. */
export function cvrZScore(leader: AbVariantStats, lag: AbVariantStats): number {
  const n1 = leader.impression;
  const n2 = lag.impression;
  if (n1 <= 0 || n2 <= 0) return 0;
  const p1 = leader.conversion / n1;
  const p2 = lag.conversion / n2;
  if (p1 <= p2) return 0;
  const pooled = (leader.conversion + lag.conversion) / (n1 + n2);
  if (pooled <= 0 || pooled >= 1) return 0;
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2));
  return se > 0 ? (p1 - p2) / se : 0;
}

/** Standard normal CDF (Abramowitz-Stegun 7.1.26 erf approximation, error < 1.5e-7). */
function normalCdf(z: number): number {
  const t = 1 / (1 + 0.3275911 * (Math.abs(z) / Math.SQRT2));
  const poly = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
  const erf = 1 - poly * Math.exp(-(z * z) / 2);
  return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}

/**
 * Automatic retirement (weight → 0) of a clearly weak arm, no manual step:
 * 1. Dead arm (0 leads) or ≥3× worse, once the lag had enough impressions to expect ≥4 leads.
 * 2. Proven CVR loser: leader ≥5 leads, lag ≥100 imp, CVR ≥1.35× better, z ≥ 1.28 (90% one-sided).
 */
export function shouldAutoRetire(leader: AbVariantStats, lag: AbVariantStats): boolean {
  if (leader.conversion < MIN_LEADER_LEADS) return false;
  const leaderCvr = cvrOf(leader);
  const lagCvr = cvrOf(lag);
  if (leaderCvr <= lagCvr) return false;

  const lift = lagCvr > 0 ? leaderCvr / lagCvr : Number.POSITIVE_INFINITY;
  if (lift >= LIFT_CRUSH && lag.impression >= retireImpressionFloor(leader)) return true;

  if (leader.conversion < RETIRE_MIN_LEADER_LEADS) return false;
  if (lag.impression < RETIRE_MIN_LAG_IMP) return false;
  if (lift < RETIRE_MIN_LIFT) return false;
  return cvrZScore(leader, lag) >= RETIRE_Z;
}

/**
 * CVR(leader)/CVR(lag). Null if not enough signal.
 * Zero-CVR lag: gradual pressure by impressions; Infinity (retire-eligible) only past the expected-lead floor.
 */
function cvrLift(leader: AbVariantStats, lag: AbVariantStats): number | null {
  if (leader.conversion < MIN_LEADER_LEADS) return null;
  const lagCvr = cvrOf(lag);
  if (lagCvr <= 0) {
    const floor = retireImpressionFloor(leader);
    if (lag.impression >= floor) return Number.POSITIVE_INFINITY;
    if (lag.impression >= Math.max(40, Math.floor(floor * 0.5))) return LIFT_CLEAR;
    if (lag.impression >= ZERO_CVR_SOFT_IMP) return LIFT_SOFT;
    if (lag.impression >= ZERO_CVR_HINT_IMP) return LIFT_HINT;
    return null;
  }
  return cvrOf(leader) / lagCvr;
}

function formatLift(lift: number): string {
  if (!Number.isFinite(lift)) return '∞';
  return lift.toFixed(1);
}

function formatRelGap(relGap: number): string {
  const pct = Math.round(relGap * 100);
  return pct === 0 ? '0%' : `−${pct}%`;
}

function impNote(rows: AbRow[]): string {
  return rows.map((r) => r.values.impression).join('/');
}

/**
 * CVR² exploit-first share for the leader among alive arms.
 * Returns null when there is no meaningful CVR lead (stay equal / other paths).
 */
function cvrSquaredLeaderShare(
  leader: AbVariantStats,
  aliveOthers: AbRow[],
): { share: number; label: string; relGap: number } | null {
  const leaderCvr = cvrOf(leader);
  if (leaderCvr <= 0 || aliveOthers.length === 0) return null;

  const lagCvrs = aliveOthers.map((r) => cvrOf(r.values));
  const worstLag = Math.min(...lagCvrs);
  if (leaderCvr <= worstLag) return null;

  const relGap = (leaderCvr - worstLag) / leaderCvr;
  if (relGap < 0.01) return null;

  const rawLeader = leaderCvr * leaderCvr;
  const rawSum = rawLeader + lagCvrs.reduce((s, c) => s + c * c, 0);
  let share = rawSum > 0 ? rawLeader / rawSum : 0.5;

  let label = 'CVR²';
  if (leader.conversion < MIN_LEADS_MATERIAL) {
    share = Math.min(THIN_SHARE_MAX, Math.max(THIN_SHARE_MIN, share));
    label = 'CVR² (мало лидов)';
  } else {
    if (relGap >= REL_GAP_MATERIAL) {
      share = Math.max(share, 0.75);
      label = 'CVR²+gap≥20%';
    }
    // Confidence ramp: the surer the lead (weakest z among challengers), the faster traffic moves.
    // Φ(z) is the chance the leader is truly better; z ≥ 1.28 retires the arm instead (weight 0).
    const zMin = Math.min(...aliveOthers.map((r) => cvrZScore(leader, r.values)));
    const confidence = normalCdf(zMin);
    if (confidence > share) {
      share = confidence;
      label = `${label} · уверенность ${Math.round(confidence * 100)}%`;
    }
    share = Math.min(NORM_SHARE_MAX, Math.max(NORM_SHARE_MIN, share));
  }

  share = Math.min(share, 1 - EXPLORE_FLOOR);
  return { share: Number(share.toFixed(2)), label, relGap };
}

/** Leader keeps `leaderShare`; remainder split equally among alive challengers; retired = 0. */
function weightsWithLeader(
  allVariants: readonly string[],
  leaderId: string,
  aliveOtherIds: string[],
  retiredIds: string[],
  leaderShare: number,
  mode: AbAllocation['mode'],
  reason: string,
): AbAllocation {
  const weights: Record<string, number> = {};
  for (const id of allVariants) weights[id] = 0;
  for (const id of retiredIds) weights[id] = 0;

  if (aliveOtherIds.length === 0) {
    weights[leaderId] = 1;
    return { mode: 'solo', weights, leader: leaderId, reason };
  }

  const lead = Number(Math.min(0.9, leaderShare).toFixed(2));
  const rest = Number((1 - lead).toFixed(4));
  weights[leaderId] = lead;
  let assigned = 0;
  aliveOtherIds.forEach((id, index) => {
    if (index === aliveOtherIds.length - 1) {
      weights[id] = Number((rest - assigned).toFixed(4));
    } else {
      const each = Number((rest / aliveOtherIds.length).toFixed(4));
      weights[id] = each;
      assigned += each;
    }
  });

  return { mode, weights, leader: leaderId, reason };
}

function allocateExperiment(experiment: string, variants: readonly string[], rows: AbRow[]): AbAllocation {
  if (rows.length < 2) return equalWeights(variants);

  const leader = pickLeaderAmong(experiment, rows);
  const others = rows.filter((r) => r.variant !== leader.variant);
  const lifts = others.map((row) => ({ row, lift: cvrLift(leader.values, row.values) }));
  const retiredIds = lifts
    .filter(({ row }) => shouldAutoRetire(leader.values, row.values))
    .map(({ row }) => row.variant);
  const aliveOthers = others.filter((r) => !retiredIds.includes(r.variant));
  const note = impNote(rows);

  if (aliveOthers.length === 0) {
    return weightsWithLeader(
      variants,
      leader.variant,
      [],
      retiredIds,
      1,
      'solo',
      `Победа ${leader.variant}: solo 100% (показов ${note}). Добавь новый вариант для следующего теста.`,
    );
  }

  const signaled = lifts.filter(({ row, lift }) => !retiredIds.includes(row.variant) && lift != null);
  // Shift only when every alive challenger has a lift signal (avoid over-shifting on partial data).
  if (signaled.length === aliveOthers.length && signaled.length > 0) {
    const minLift = Math.min(
      ...signaled.map(({ lift }) => (lift == null || !Number.isFinite(lift) ? LIFT_CRUSH : lift)),
    );

    // Crush path (unchanged priority over CVR²).
    if (minLift >= LIFT_CRUSH) {
      const share = 0.9;
      const split =
        aliveOthers.length === 1
          ? `${Math.round(share * 100)}/${Math.round((1 - share) * 100)}`
          : `${Math.round(share * 100)}% лидеру, остальное поровну`;
      const leaderCvrPct = (cvrOf(leader.values) * 100).toFixed(2);
      const lagCvrPct =
        aliveOthers.length === 1 ? (cvrOf(aliveOthers[0].values) * 100).toFixed(2) : null;
      const cvrGapNote =
        lagCvrPct != null
          ? `, CVR ${leaderCvrPct}% vs ${lagCvrPct}%`
          : `, CVR лидера ${leaderCvrPct}%`;
      return weightsWithLeader(
        variants,
        leader.variant,
        aliveOthers.map((r) => r.variant),
        retiredIds,
        share,
        'hybrid',
        `Разгром ${leader.variant}: ${split} (CVR ×${formatLift(minLift)}${cvrGapNote}, показов ${note})`,
      );
    }

    const squared = cvrSquaredLeaderShare(leader.values, aliveOthers);
    if (squared) {
      const { share, label, relGap } = squared;
      const leaderCvrPct = (cvrOf(leader.values) * 100).toFixed(2);
      const lagCvrPct =
        aliveOthers.length === 1 ? (cvrOf(aliveOthers[0].values) * 100).toFixed(2) : null;
      const gapNote =
        lagCvrPct != null
          ? `, CVR ${leaderCvrPct}% vs ${lagCvrPct}%, ${formatRelGap(relGap)}`
          : `, CVR лидера ${leaderCvrPct}%, ${formatRelGap(relGap)}`;
      const split =
        aliveOthers.length === 1
          ? `${Math.round(share * 100)}/${Math.round((1 - share) * 100)}`
          : `${Math.round(share * 100)}% лидеру, остальное поровну`;
      return weightsWithLeader(
        variants,
        leader.variant,
        aliveOthers.map((r) => r.variant),
        retiredIds,
        share,
        'hybrid',
        `${label} ${leader.variant}: ${split} (CVR ×${formatLift(minLift)}${gapNote}, показов ${note})`,
      );
    }
  }

  // Exploration only for true newcomers (0 impressions), and only when established
  // arms already have lead signal worth protecting. 0 leads everywhere → equal, never fake 70/30.
  const newcomers = rows.filter((r) => r.values.impression === 0);
  const established = rows.filter((r) => r.values.impression > 0);
  if (newcomers.length > 0 && established.length > 0) {
    const establishedMaxLeads = Math.max(...established.map((r) => r.values.conversion));
    if (establishedMaxLeads < MIN_LEADER_LEADS) {
      const newIds = newcomers.map((r) => r.variant).join(', ');
      return equalWeights(
        variants,
        `Новый вариант (${newIds}), у текущих мало лидов — равный трафик (показов ${note})`,
      );
    }
    const weights: Record<string, number> = {};
    for (const id of variants) weights[id] = 0;

    const exploreTotal = NEWCOMER_EXPLORE_SHARE;
    const keepTotal = Number((1 - exploreTotal).toFixed(4));
    let exploreAssigned = 0;
    newcomers.forEach((row, index) => {
      if (index === newcomers.length - 1) {
        weights[row.variant] = Number((exploreTotal - exploreAssigned).toFixed(4));
      } else {
        const each = Number((exploreTotal / newcomers.length).toFixed(4));
        weights[row.variant] = each;
        exploreAssigned += each;
      }
    });

    // Majority stays on arms that already have data (protect conversion rate).
    const establishedLeader = pickLeaderAmong(experiment, established);
    if (established.length === 1) {
      weights[established[0].variant] = keepTotal;
    } else {
      let keepAssigned = 0;
      established.forEach((row, index) => {
        if (index === established.length - 1) {
          weights[row.variant] = Number((keepTotal - keepAssigned).toFixed(4));
        } else {
          const each = Number((keepTotal / established.length).toFixed(4));
          weights[row.variant] = each;
          keepAssigned += each;
        }
      });
    }

    const newIds = newcomers.map((r) => r.variant).join(', ');
    return {
      mode: 'catchup',
      weights,
      leader: establishedLeader.variant,
      reason: `Новый вариант (${newIds}): разведка ≤${Math.round(exploreTotal * 100)}%, проверенные ≥${Math.round(keepTotal * 100)}% (показов ${note})`,
    };
  }

  // A retired arm must stay at 0% even when the remaining arms are too close to tilt.
  if (retiredIds.length > 0) {
    const aliveIds = [leader.variant, ...aliveOthers.map((r) => r.variant)];
    const weights: Record<string, number> = {};
    for (const id of variants) weights[id] = 0;
    let assigned = 0;
    const each = Number((1 / aliveIds.length).toFixed(4));
    aliveIds.forEach((id, index) => {
      if (index === aliveIds.length - 1) {
        weights[id] = Number((1 - assigned).toFixed(4));
      } else {
        weights[id] = each;
        assigned += each;
      }
    });
    return {
      mode: 'hybrid',
      weights,
      leader: leader.variant,
      reason: `Отключены ${retiredIds.join(', ')} → 0%; среди остальных равный трафик (показов ${note})`,
    };
  }

  const maxLeads = Math.max(...rows.map((r) => r.values.conversion));
  return equalWeights(
    variants,
    maxLeads < MIN_LEADER_LEADS
      ? `Близко / мало лидов — равный трафик (показов ${note})`
      : `Близко по CVR — равный трафик (показов ${note})`,
  );
}

/**
 * Signal path (2+ arms):
 * equal → newcomer explore ≤30% → CVR² exploit-first (60–85%, explore ≥15%;
 * gap≥20% + ≥5 leads → ≥75%) → crush 90% → solo (≥3×, ≥40 imp).
 * Never boost a weaker under-sampled arm just because it has fewer impressions.
 */
export function computeHybridAllocation(stats: AbStatsStore): Record<string, AbAllocation> {
  const out: Record<string, AbAllocation> = {};

  for (const [experiment, variants] of Object.entries(ACTIVE_AB_VARIANTS)) {
    const rows = variants.map((variant) => ({
      variant,
      values: stats[experiment]?.[variant] || { impression: 0, click: 0, conversion: 0 },
    }));
    out[experiment] = allocateExperiment(experiment, variants, rows);
  }

  return out;
}

export function shiftDate(day: string, deltaDays: number): string {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + deltaDays);
  return date.toISOString().slice(0, 10);
}

export function previousPeriod(from: string, to: string): { from: string; to: string } {
  const days = enumerateDays(from, to).length || 1;
  const prevTo = shiftDate(from, -1);
  const prevFrom = shiftDate(prevTo, -(days - 1));
  return { from: prevFrom, to: prevTo };
}
