// Run: npm run test:ab  (esbuild bundle + node:test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVE_AB_VARIANTS,
  buildAllocationStores,
  computeHybridAllocation,
  cvrZScore,
  shouldAutoRetire,
} from '../../functions/api/ab-stats-core';

const s = (impression: number, conversion: number, click = 0) => ({ impression, click, conversion });
type S = ReturnType<typeof s>;

function emptyStore(): any {
  const store: any = {};
  for (const [e, vs] of Object.entries(ACTIVE_AB_VARIANTS)) store[e] = Object.fromEntries(vs.map((v) => [v, s(0, 0)]));
  return store;
}

function alloc(current: S, quiet: S, opts: { recent?: [S, S]; sticky?: string[] } = {}) {
  const decayed = emptyStore();
  decayed.page_design = { current, quiet };
  const recent = opts.recent ? { ...emptyStore(), page_design: { current: opts.recent[0], quiet: opts.recent[1] } } : undefined;
  return computeHybridAllocation({ decayed, recent, sticky: opts.sticky ? { page_design: opts.sticky } : {} }).page_design;
}

/** Spread totals evenly over `days` days ending `endAgo` days before today. */
function dayRows(variant: string, imp: number, conv: number, endAgo: number, days: number, today = '2026-12-15') {
  const rows: any[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(`${today}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - endAgo - i);
    const day = d.toISOString().slice(0, 10);
    rows.push({ day, experiment: 'hero_media', variant, metric: 'impression', count: imp / days });
    rows.push({ day, experiment: 'hero_media', variant, metric: 'conversion', count: conv / days });
  }
  return rows;
}

test('page design 30 days (415/7 vs 428/17): weak arm retired, leader solo', () => {
  const a = alloc(s(415, 7), s(428, 17));
  assert.deepEqual(a.weights, { current: 0, quiet: 1 });
  assert.equal(a.mode, 'solo');
  assert.deepEqual(a.retired, ['current']);
});

test('lifetime -43% (642/12 vs 642/21): retired', () => {
  assert.ok(cvrZScore(s(642, 21), s(642, 12)) >= 1.28);
  assert.equal(alloc(s(642, 12), s(642, 21)).weights.current, 0);
});

test('coin flip (-2%, confidence ~53%) → equal 50/50, no 60/40 floor', () => {
  const a = alloc(s(1385, 38), s(1434, 40));
  assert.equal(a.weights.current, 0.5);
  assert.equal(a.weights.quiet, 0.5);
});

test('leader share follows confidence', () => {
  const a = alloc(s(500, 10), s(500, 15)); // z≈1.0 → ~84%
  assert.ok(a.weights.quiet >= 0.8 && a.weights.quiet <= 0.85, JSON.stringify(a));
});

test('thin leader (<5 leads) capped at 65%', () => {
  const a = alloc(s(200, 2), s(200, 4));
  assert.ok(a.weights.current > 0);
  assert.ok(a.weights.quiet <= 0.65);
});

test('flip guard: lag ahead in recent window is not retired', () => {
  const a = alloc(s(642, 12), s(642, 21), { recent: [s(100, 5), s(100, 2)] });
  assert.ok(a.weights.current > 0);
});

test('sticky retirement keeps arm at 0 even when data is now even', () => {
  const a = alloc(s(400, 10), s(400, 10), { sticky: ['current'] });
  assert.deepEqual(a.weights, { current: 0, quiet: 1 });
});

test('decay: hero photo/video flip → recent winner (photo) leads', () => {
  // Before last 30 days video was better (22/962 vs 32/1014); last 30 days photo (16/423 vs 8/420).
  const rows = [
    ...dayRows('photo', 962, 22, 30, 60),
    ...dayRows('video', 1014, 32, 30, 60),
    ...dayRows('photo', 423, 16, 0, 30),
    ...dayRows('video', 420, 8, 0, 30),
  ];
  const { decayed, recent } = buildAllocationStores(rows, '2026-12-15');
  assert.ok(Math.abs(recent.hero_media.photo.conversion - 16) < 1e-9);
  const a = computeHybridAllocation({ decayed, recent, sticky: {} }).hero_media;
  assert.equal(a.leader, 'photo');
  assert.ok(a.weights.photo > a.weights.video);
  // Lifetime (no decay) would call it a tie.
  const lifetime = emptyStore();
  lifetime.hero_media = { photo: s(1385, 38), video: s(1434, 40) };
  assert.equal(computeHybridAllocation(lifetime).hero_media.weights.photo, 0.5);
});

test('decay weight halves every 21 days', () => {
  const rows = [
    { day: '2026-12-15', experiment: 'hero_media', variant: 'photo', metric: 'impression', count: 100 },
    { day: '2026-11-24', experiment: 'hero_media', variant: 'video', metric: 'impression', count: 100 },
  ];
  const { decayed } = buildAllocationStores(rows, '2026-12-15');
  assert.equal(decayed.hero_media.photo.impression, 100);
  assert.ok(Math.abs(decayed.hero_media.video.impression - 50) < 1e-9);
});

test('noise is not retired: 5 vs 6 leads on 500 each', () => {
  assert.ok(alloc(s(500, 5), s(500, 6)).weights.current > 0.3);
});

test('leader with <5 leads is not retired on z alone', () => {
  assert.equal(shouldAutoRetire(s(300, 4), s(300, 2)), false);
});

test('zero-lead arm is not killed after 40 imps (needs expected-lead floor)', () => {
  assert.equal(shouldAutoRetire(s(300, 9), s(40, 0)), false);
  assert.equal(shouldAutoRetire(s(300, 9), s(140, 0)), true);
});

test('3 arms: retired arm stays at 0 when the other two are close', () => {
  const decayed = emptyStore();
  const [a1, a2, a3] = ACTIVE_AB_VARIANTS.sticky_cta;
  decayed.sticky_cta = { [a1]: s(400, 20), [a2]: s(400, 19), [a3]: s(400, 3) };
  const a = computeHybridAllocation({ decayed, sticky: {} }).sticky_cta;
  assert.equal(a.weights[a3], 0);
  const sum = Object.values(a.weights).reduce((x, y) => x + y, 0);
  assert.ok(Math.abs(sum - 1) < 1e-3);
});
