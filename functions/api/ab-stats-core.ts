import {
  aggregateAbEvents,
  aggregateAbEventsByDay,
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
  /** Arms at 0% traffic (sticky retirements + retired now). */
  retired?: string[];
};

/**
 * Allocation input.
 * - decayed: counts weighted by age (half-life DECAY_HALF_LIFE_DAYS) — fresh data decides, old data fades.
 * - recent: raw last RECENT_GUARD_DAYS — never retire an arm that is ahead right now.
 * - sticky: arms already retired for the current roster; stay at 0% until the roster changes.
 */
export type AllocationInputs = {
  decayed: AbStatsStore;
  recent?: AbStatsStore;
  sticky?: Record<string, readonly string[]>;
};

/** Each day of data counts half as much every 21 days (3 weeks old = ½, 6 weeks = ¼). */
export const DECAY_HALF_LIFE_DAYS = 21;
/** Older than 6 half-lives (<2% weight) is ignored. */
const DECAY_WINDOW_DAYS = DECAY_HALF_LIFE_DAYS * 6;
/** Flip guard window (raw counts). */
export const RECENT_GUARD_DAYS = 30;
const RECENT_GUARD_MIN_IMP = 30;

const MIN_LEADER_LEADS = 2;
/** Zero-lead challenger counts as a signal after this many impressions. */
const ZERO_CVR_SIGNAL_IMP = 8;
/** Dead arm (0 leads) or ≥3× worse: retire once lag had enough impressions to expect ≥4 leads at leader CVR. */
const LIFT_CRUSH = 3.0;
const MIN_EXPECTED_LEADS_TO_RETIRE = 4;
const MIN_DEAD_ARM_IMP = 80;
/**
 * Statistical auto-retire (weight → 0): one-sided two-proportion z-test on decayed counts.
 * 90% confidence (z ≥ 1.28): little traffic, a wrong retire only costs one variant of a design coin flip.
 */
const RETIRE_Z = 1.28;
const RETIRE_MIN_LEADER_LEADS = 5;
const RETIRE_MIN_LAG_IMP = 100;
const RETIRE_MIN_LIFT = 1.35;
/** Brand-new arm (0 impressions): explore at most this share so winners keep delivering leads. */
const NEWCOMER_EXPLORE_SHARE = 0.3;
/** Leader share = confidence Φ(z). Capped so challengers keep exploring until retired. */
const MIN_LEADS_MATERIAL = 5;
const THIN_SHARE_MAX = 0.65;
const SHARE_MAX = 0.85;
/** Below this confidence it is a coin flip → equal traffic (no more 60/40 on a −2% gap). */
const MIN_TILT_CONFIDENCE = 0.55;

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

/** Equal split among `aliveIds`; everything else in `variants` gets 0. */
function equalWeights(
  variants: readonly string[],
  reason?: string,
  aliveIds: readonly string[] = variants,
): AbAllocation {
  const weights: Record<string, number> = {};
  for (const id of variants) weights[id] = 0;
  const each = Number((1 / Math.max(aliveIds.length, 1)).toFixed(4));
  let assigned = 0;
  aliveIds.forEach((id, index) => {
    if (index === aliveIds.length - 1) {
      weights[id] = Number((1 - assigned).toFixed(4));
    } else {
      weights[id] = each;
      assigned += each;
    }
  });
  return {
    mode: aliveIds.length < variants.length ? 'hybrid' : 'equal',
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
export function normalCdf(z: number): number {
  const t = 1 / (1 + 0.3275911 * (Math.abs(z) / Math.SQRT2));
  const poly = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
  const erf = 1 - poly * Math.exp(-(z * z) / 2);
  return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}

/**
 * Automatic retirement (weight → 0) of a clearly weak arm, no manual step:
 * 1. Dead arm (0 leads) or ≥3× worse, once the lag had enough impressions to expect ≥4 leads.
 * 2. Proven CVR loser: leader ≥5 leads, lag ≥100 imp, CVR ≥1.35× better, z ≥ 1.28 (90% one-sided).
 * Flip guard: never retire an arm that is at least as good as the leader over the recent window.
 */
export function shouldAutoRetire(
  leader: AbVariantStats,
  lag: AbVariantStats,
  recentLeader?: AbVariantStats,
  recentLag?: AbVariantStats,
): boolean {
  if (leader.conversion < MIN_LEADER_LEADS) return false;
  const leaderCvr = cvrOf(leader);
  const lagCvr = cvrOf(lag);
  if (leaderCvr <= lagCvr) return false;

  const lift = lagCvr > 0 ? leaderCvr / lagCvr : Number.POSITIVE_INFINITY;
  const dead = lift >= LIFT_CRUSH && lag.impression >= retireImpressionFloor(leader);
  const proven =
    leader.conversion >= RETIRE_MIN_LEADER_LEADS &&
    lag.impression >= RETIRE_MIN_LAG_IMP &&
    lift >= RETIRE_MIN_LIFT &&
    cvrZScore(leader, lag) >= RETIRE_Z;
  if (!dead && !proven) return false;

  if (recentLeader && recentLag && recentLag.impression >= RECENT_GUARD_MIN_IMP) {
    if (cvrOf(recentLag) >= cvrOf(recentLeader)) return false;
  }
  return true;
}

/** Enough data to compare leader vs this challenger at all. */
function hasSignal(leader: AbVariantStats, lag: AbVariantStats): boolean {
  if (leader.conversion < MIN_LEADER_LEADS) return false;
  return lag.conversion > 0 || lag.impression >= ZERO_CVR_SIGNAL_IMP;
}

function pct(rate: number): string {
  return (rate * 100).toFixed(2);
}

function impNote(rows: AbRow[]): string {
  return rows.map((r) => Math.round(r.values.impression)).join('/');
}

/**
 * Leader share = Φ(z) against the closest challenger: the probability the leader is really better.
 * 53% → equal; 75% → 75/25; ≥90% → the challenger is retired instead (see shouldAutoRetire).
 */
export function confidenceLeaderShare(
  leader: AbVariantStats,
  aliveOthers: readonly { values: AbVariantStats }[],
): { share: number; confidence: number; relGap: number; thin: boolean } | null {
  const leaderCvr = cvrOf(leader);
  if (leaderCvr <= 0 || aliveOthers.length === 0) return null;
  const zMin = Math.min(...aliveOthers.map((r) => cvrZScore(leader, r.values)));
  const confidence = normalCdf(zMin);
  if (confidence < MIN_TILT_CONFIDENCE) return null;
  const thin = leader.conversion < MIN_LEADS_MATERIAL;
  const share = Math.min(thin ? THIN_SHARE_MAX : SHARE_MAX, confidence);
  const bestLagCvr = Math.max(...aliveOthers.map((r) => cvrOf(r.values)));
  const relGap = (leaderCvr - bestLagCvr) / leaderCvr;
  return { share: Number(share.toFixed(2)), confidence, relGap, thin };
}

/** Leader keeps `leaderShare`; remainder split equally among alive challengers; everything else 0. */
function weightsWithLeader(
  allVariants: readonly string[],
  leaderId: string,
  aliveOtherIds: string[],
  leaderShare: number,
  reason: string,
): AbAllocation {
  const weights: Record<string, number> = {};
  for (const id of allVariants) weights[id] = 0;

  if (aliveOtherIds.length === 0) {
    weights[leaderId] = 1;
    return { mode: 'solo', weights, leader: leaderId, reason };
  }

  const lead = Number(Math.max(1 / (aliveOtherIds.length + 1), Math.min(0.9, leaderShare)).toFixed(2));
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

  return { mode: 'hybrid', weights, leader: leaderId, reason };
}

function allocateExperiment(
  experiment: string,
  variants: readonly string[],
  allRows: AbRow[],
  recent: Record<string, AbVariantStats> | undefined,
  sticky: readonly string[],
): AbAllocation {
  const note = impNote(allRows);
  const stickyIds = variants.filter((v) => sticky.includes(v));
  const rows = allRows.filter((r) => !stickyIds.includes(r.variant));
  if (variants.length < 2) return equalWeights(variants, 'Один вариант — без теста, контроля нет');
  if (rows.length === 0) return equalWeights(variants);

  if (rows.length === 1) {
    return weightsWithLeader(
      variants,
      rows[0].variant,
      [],
      1,
      `Победа ${rows[0].variant}: solo 100% (отключены: ${stickyIds.join(', ')}). Добавь новый вариант для следующего теста.`,
    );
  }

  const leader = pickLeaderAmong(experiment, rows);
  const others = rows.filter((r) => r.variant !== leader.variant);
  const newlyRetired = others
    .filter((r) => shouldAutoRetire(leader.values, r.values, recent?.[leader.variant], recent?.[r.variant]))
    .map((r) => r.variant);
  const retiredIds = [...stickyIds, ...newlyRetired];
  const aliveOthers = others.filter((r) => !newlyRetired.includes(r.variant));
  const aliveIds = [leader.variant, ...aliveOthers.map((r) => r.variant)];

  if (aliveOthers.length === 0) {
    return weightsWithLeader(
      variants,
      leader.variant,
      [],
      1,
      `Победа ${leader.variant}: solo 100% (отключены: ${retiredIds.join(', ')}, показов с затуханием ${note}). Добавь новый вариант для следующего теста.`,
    );
  }

  if (aliveOthers.every((r) => hasSignal(leader.values, r.values))) {
    const tilt = confidenceLeaderShare(leader.values, aliveOthers);
    if (tilt) {
      const { share, confidence, relGap, thin } = tilt;
      const split =
        aliveOthers.length === 1
          ? `${Math.round(share * 100)}/${Math.round((1 - share) * 100)}`
          : `${Math.round(share * 100)}% лидеру, остальное поровну`;
      const rates =
        aliveOthers.length === 1
          ? `CVR ${pct(cvrOf(leader.values))}% vs ${pct(cvrOf(aliveOthers[0].values))}%`
          : `CVR лидера ${pct(cvrOf(leader.values))}%`;
      const label = `Уверенность ${Math.round(confidence * 100)}%${thin ? ' (мало лидов)' : ''}`;
      return weightsWithLeader(
        variants,
        leader.variant,
        aliveOthers.map((r) => r.variant),
        share,
        `${label} ${leader.variant}: ${split} (${rates}, −${Math.round(relGap * 100)}%, показов с затуханием ${note})`,
      );
    }
  }

  // Exploration only for true newcomers (0 impressions), and only when established
  // arms already have lead signal worth protecting. 0 leads everywhere → equal, never fake 70/30.
  const alive = rows.filter((r) => aliveIds.includes(r.variant));
  const newcomers = alive.filter((r) => r.values.impression === 0);
  const established = alive.filter((r) => r.values.impression > 0);
  if (newcomers.length > 0 && established.length > 0) {
    const newIds = newcomers.map((r) => r.variant).join(', ');
    const establishedMaxLeads = Math.max(...established.map((r) => r.values.conversion));
    if (establishedMaxLeads < MIN_LEADER_LEADS) {
      return equalWeights(
        variants,
        `Новый вариант (${newIds}), у текущих мало лидов — равный трафик (показов ${note})`,
        aliveIds,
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

    return {
      mode: 'catchup',
      weights,
      leader: pickLeaderAmong(experiment, established).variant,
      reason: `Новый вариант (${newIds}): разведка ≤${Math.round(exploreTotal * 100)}%, проверенные ≥${Math.round(keepTotal * 100)}% (показов ${note})`,
    };
  }

  const offNote = retiredIds.length > 0 ? `; отключены ${retiredIds.join(', ')}` : '';
  const maxLeads = Math.max(...rows.map((r) => r.values.conversion));
  return equalWeights(
    variants,
    maxLeads < MIN_LEADER_LEADS
      ? `Близко / мало лидов — равный трафик${offNote} (показов с затуханием ${note})`
      : `Близко по CVR (уверенность < ${Math.round(MIN_TILT_CONFIDENCE * 100)}%) — равный трафик${offNote} (показов с затуханием ${note})`,
    aliveIds,
  );
}

function isAllocationInputs(input: AbStatsStore | AllocationInputs): input is AllocationInputs {
  return typeof (input as AllocationInputs).decayed === 'object';
}

/**
 * Confidence-matched allocation (2+ arms), on decayed counts:
 * equal (confidence <55%) → newcomer explore ≤30% → leader share = Φ(z) (≤85%, ≤65% while <5 leads)
 * → retire at z ≥ 1.28 (or dead arm), unless the recent window shows the lag ahead → sticky 0%.
 * Passing a plain store keeps the old lifetime behaviour (no decay, no flip guard, no sticky).
 */
export function computeHybridAllocation(input: AbStatsStore | AllocationInputs): Record<string, AbAllocation> {
  const { decayed, recent, sticky } = isAllocationInputs(input) ? input : { decayed: input, recent: undefined, sticky: undefined };
  const out: Record<string, AbAllocation> = {};

  for (const [experiment, variants] of Object.entries(ACTIVE_AB_VARIANTS)) {
    const rows = variants.map((variant) => ({
      variant,
      values: decayed[experiment]?.[variant] || { impression: 0, click: 0, conversion: 0 },
    }));
    const alloc = allocateExperiment(experiment, variants, rows, recent?.[experiment], sticky?.[experiment] || []);
    alloc.retired = Object.entries(alloc.weights)
      .filter(([, w]) => w === 0)
      .map(([id]) => id);
    out[experiment] = alloc;
  }

  return out;
}

function daysBetween(fromDay: string, toDay: string): number {
  const a = Date.parse(`${fromDay}T00:00:00Z`);
  const b = Date.parse(`${toDay}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}

/** Fold per-day rows into decayed (weight ½ every DECAY_HALF_LIFE_DAYS) and raw recent stores. */
export function buildAllocationStores(
  rows: readonly { day: string; experiment: string; variant: string; metric: string; count: number }[],
  today: string,
): { decayed: AbStatsStore; recent: AbStatsStore } {
  const decayed = emptyStats();
  const recent = emptyStats();
  const recentFrom = shiftDate(today, -(RECENT_GUARD_DAYS - 1));
  for (const row of rows) {
    const cell = decayed[row.experiment]?.[row.variant];
    if (!cell) continue;
    const metric = row.metric as AbMetric;
    if (metric !== 'impression' && metric !== 'click' && metric !== 'conversion') continue;
    const count = Number(row.count) || 0;
    const age = Math.max(0, daysBetween(row.day, today));
    cell[metric] += count * 0.5 ** (age / DECAY_HALF_LIFE_DAYS);
    if (row.day >= recentFrom) recent[row.experiment][row.variant][metric] += count;
  }
  return { decayed, recent };
}

const ALLOC_INPUT_CACHE_TTL_SEC = 300;
const STICKY_KEY_PREFIX = 'ab:retired:v1:';

type StickyStore = Record<string, { roster: string; retired: string[]; at: string }>;

function rosterOf(experiment: string): string {
  return (ACTIVE_AB_VARIANTS[experiment] || []).join(',');
}

/** Retirements stick only while the experiment's roster is unchanged (adding a variant resets them). */
export async function readStickyRetired(kv: KVNamespace, channel: AbChannel): Promise<Record<string, string[]>> {
  const raw = (await kv.get<StickyStore>(`${STICKY_KEY_PREFIX}${channel}`, 'json').catch(() => null)) || {};
  const out: Record<string, string[]> = {};
  for (const [experiment, entry] of Object.entries(raw)) {
    if (!entry || entry.roster !== rosterOf(experiment)) continue;
    const active = ACTIVE_AB_VARIANTS[experiment] || [];
    out[experiment] = (entry.retired || []).filter((id) => active.includes(id));
  }
  return out;
}

/** Remember arms retired by this allocation so decay cannot bring them back. Writes only on change. */
export async function persistStickyRetired(
  kv: KVNamespace,
  channel: AbChannel,
  allocation: Record<string, AbAllocation>,
  sticky: Record<string, readonly string[]>,
): Promise<void> {
  const changed = Object.entries(allocation).filter(([experiment, alloc]) =>
    (alloc.retired || []).some((id) => !(sticky[experiment] || []).includes(id)),
  );
  if (changed.length === 0) return;
  const key = `${STICKY_KEY_PREFIX}${channel}`;
  const raw = (await kv.get<StickyStore>(key, 'json').catch(() => null)) || {};
  const at = new Date().toISOString();
  for (const [experiment, alloc] of changed) {
    const roster = rosterOf(experiment);
    const prev = raw[experiment]?.roster === roster ? raw[experiment].retired : [];
    raw[experiment] = { roster, retired: [...new Set([...prev, ...(alloc.retired || [])])], at };
  }
  await kv.put(key, JSON.stringify(raw));
}

/** Decayed + recent stores (cached 5 min in KV) and sticky retirements for the allocator. */
export async function readAllocationInputs(
  kv: KVNamespace,
  db: D1Database,
  channel: AbChannel = 'fb_ads',
  today: string = jerusalemDateKey(),
): Promise<AllocationInputs & { sticky: Record<string, string[]> }> {
  const cacheKey = `ab:alloc-inputs:v1:${channel}:${today}`;
  let stores = await kv
    .get<{ decayed: AbStatsStore; recent: AbStatsStore }>(cacheKey, 'json')
    .catch(() => null);
  if (!stores) {
    const rows = await aggregateAbEventsByDay(db, AB_NAMESPACE, channel, shiftDate(today, -DECAY_WINDOW_DAYS));
    stores = buildAllocationStores(rows, today);
    await kv
      .put(cacheKey, JSON.stringify(stores), { expirationTtl: ALLOC_INPUT_CACHE_TTL_SEC })
      .catch((err) => console.error('alloc-inputs cache put failed', err));
  }
  const sticky = await readStickyRetired(kv, channel);
  return { decayed: normalizeStats(stores.decayed), recent: normalizeStats(stores.recent), sticky };
}

/** Full allocator pass: read inputs, allocate, persist new retirements. */
export async function computeLiveAllocation(
  kv: KVNamespace,
  db: D1Database,
  channel: AbChannel = 'fb_ads',
): Promise<Record<string, AbAllocation>> {
  const inputs = await readAllocationInputs(kv, db, channel);
  const allocation = computeHybridAllocation(inputs);
  await persistStickyRetired(kv, channel, allocation, inputs.sticky).catch((err) =>
    console.error('sticky retire persist failed', err),
  );
  return allocation;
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
