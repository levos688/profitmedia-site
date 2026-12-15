// Run: npm run test:ab  (esbuild bundle + node:test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeHybridAllocation, cvrZScore, shouldAutoRetire, ACTIVE_AB_VARIANTS } from '../../functions/api/ab-stats-core';

const s = (impression: number, conversion: number, click = 0) => ({ impression, click, conversion });

function alloc(current: ReturnType<typeof s>, quiet: ReturnType<typeof s>) {
  const stats: any = {};
  for (const [e, vs] of Object.entries(ACTIVE_AB_VARIANTS)) {
    stats[e] = Object.fromEntries(vs.map((v) => [v, s(0, 0)]));
  }
  stats.page_design = { current, quiet };
  return computeHybridAllocation(stats).page_design;
}

test('30 days (415/7 vs 428/17): weak arm retired, leader solo', () => {
  const a = alloc(s(415, 7), s(428, 17));
  assert.equal(a.weights.current, 0);
  assert.equal(a.weights.quiet, 1);
  assert.equal(a.mode, 'solo');
});

test('lifetime (642/12 vs 642/21, -43%): weak arm retired (was stuck at 75/25)', () => {
  const a = alloc(s(642, 12), s(642, 21));
  assert.ok(cvrZScore(s(642, 21), s(642, 12)) >= 1.28);
  assert.equal(a.weights.current, 0);
  assert.equal(a.weights.quiet, 1);
});

test('moderate evidence is not retired but tilts harder than plain CVR²', () => {
  // z ≈ 0.9: not retired, share above the old 75% only if confidence says so
  const a = alloc(s(500, 10), s(500, 15));
  assert.ok(a.weights.current > 0);
  assert.ok(a.weights.quiet >= 0.75 && a.weights.quiet <= 0.85);
});

test('noise is not retired: 5 vs 6 leads on 500 each', () => {
  const a = alloc(s(500, 5), s(500, 6));
  assert.ok(a.weights.current > 0.3);
});

test('leader with <5 leads is not retired on z alone', () => {
  assert.equal(shouldAutoRetire(s(300, 4), s(300, 2)), false);
});

test('zero-lead arm is not killed after 40 imps (needs expected-lead floor)', () => {
  // leader 3% → floor = max(80, ceil(4/0.03)=134)
  assert.equal(shouldAutoRetire(s(300, 9), s(40, 0)), false);
  assert.equal(shouldAutoRetire(s(300, 9), s(140, 0)), true);
});

test('dead-arm / crush needs ≥2 leader leads', () => {
  assert.equal(shouldAutoRetire(s(100, 1), s(500, 0)), false);
});

test('3 arms: retired arm stays at 0 when the other two are close', () => {
  const stats: any = {};
  for (const [e, vs] of Object.entries(ACTIVE_AB_VARIANTS)) stats[e] = Object.fromEntries(vs.map((v) => [v, s(0, 0)]));
  stats.sticky_cta = { [ACTIVE_AB_VARIANTS.sticky_cta[0]]: s(400, 20), [ACTIVE_AB_VARIANTS.sticky_cta[1]]: s(400, 19), [ACTIVE_AB_VARIANTS.sticky_cta[2]]: s(400, 3) };
  const a = computeHybridAllocation(stats).sticky_cta;
  assert.equal(a.weights[ACTIVE_AB_VARIANTS.sticky_cta[2]], 0);
  const sum = Object.values(a.weights).reduce((x, y) => x + y, 0);
  assert.ok(Math.abs(sum - 1) < 1e-3);
});

test('equal arms stay 50/50', () => {
  const a = alloc(s(400, 10), s(400, 10));
  assert.equal(a.weights.current, 0.5);
});
