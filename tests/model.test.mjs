import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { conv, calc, rank, addBizDays, rateFor, sizesFor } from '../lib/model.js';

register('./helpers/next-resolve.mjs', import.meta.url);
const { gatewayFields, scenarioFields } = await import('../lib/validate.js');

/** @typedef {import('../lib/types.js').Cost} Cost */
/** @param {number} a @param {number} b @param {number} [eps] */
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`);
/** @type {import('../lib/types.js').GatewayFees} */
const card = {
  pct: 2.9,
  fixed_usd: 0.3,
  fx_spread: 2,
  monthly_usd: 0,
  settle_days: 2,
  accepts: 'Both',
  settles: 'USD',
};
/** @type {import('../lib/types.js').CalcScenario} */
const usdScenario = {
  charge: 'USD',
  settle: 'USD',
  rate: 157,
  bank_pct: 1.5,
  coc_pct: 12,
  volume: 1000,
};

test('conv converts between JMD and USD', () => {
  assert.equal(conv(10, 'USD', 'JMD', 157), 1570);
  assert.equal(conv(1570, 'JMD', 'USD', 157), 10);
  assert.equal(conv(5, 'JMD', 'JMD', 157), 5);
});

test('calc: a US$100 card payment settled in US$', () => {
  const r = /** @type {Cost} */ (calc(card, 100, usdScenario));
  close(r.proc, 2.9);
  close(r.fixed, 0.3);
  assert.equal(r.fx, 0); // charged and paid out in the same currency
  assert.equal(r.bank, 0);
  close(r.float, (100 * 0.12 * 2) / 365); // two days of money tied up at 12% a year
  close(r.cost, 3.2 + (100 * 0.12 * 2) / 365);
  close(r.net, 100 - r.cost);
  close(r.eff, r.cost / 100);
});

test('calc: a J$10,000 payment through a gateway that only pays out in US$', () => {
  /** @type {import('../lib/types.js').CalcScenario} */
  const sc = { ...usdScenario, charge: 'JMD', settle: 'JMD' };
  const r = /** @type {Cost} */ (calc(card, 10000, sc));
  close(r.proc, 290);
  close(r.fixed, 47.1); // US$0.30 at 157
  close(r.fx, (10000 - 290 - 47.1) * 0.02);
  close(r.bank, (10000 - 290 - 47.1 - r.fx) * 0.015); // converting the US$ payout back to J$
  assert.equal(r.payoutCur, 'USD');
});

test("calc spreads the monthly fee over the month's volume and refuses unsupported currencies", () => {
  const r = /** @type {Cost} */ (
    calc({ ...card, monthly_usd: 50 }, 100, { ...usdScenario, volume: 500 })
  );
  close(r.monthly, 0.1);
  assert.deepEqual(calc({ ...card, accepts: 'JMD' }, 100, usdScenario), {
    na: 'Does not accept USD',
  });
});

test('rank orders gateways from cheapest to dearest', () => {
  const cheap = { ...card, pct: 1.5 };
  /** @type {import('../lib/types.js').GatewayFees} */
  const nope = { ...card, accepts: 'JMD' };
  const r = rank([card, nope, cheap], 100, usdScenario);
  assert.equal(r.best.i, 2);
  assert.equal(r.worst.i, 0);
  assert.equal(r.ok.length, 2);
});

test('addBizDays skips weekends', () => {
  const fri = new Date(2026, 11, 25);
  assert.equal(addBizDays(fri, 1).getDate(), 28); // Monday
  assert.equal(addBizDays(fri, 3).getDate(), 30);
});

test('rateFor uses the fixed rate or the latest logged one', () => {
  const rates = [{ usd_jmd: 155 }, { usd_jmd: 158.2 }];
  assert.equal(rateFor({ rate_mode: 'latest', fixed_rate: 157 }, rates), 158.2);
  assert.equal(rateFor({ rate_mode: 'fixed', fixed_rate: 157 }, rates), 157);
  assert.equal(rateFor({ rate_mode: 'latest', fixed_rate: 157 }, []), 157);
  assert.equal(sizesFor('JMD').length, 10);
});

test('gateway and scenario fields are cleaned', () => {
  const g = gatewayFields({ name: 'Card', pct: 99, settle_days: 2.6, accepts: 'EUR' });
  assert.equal(g.pct, 20);
  assert.equal(g.settle_days, 3);
  assert.equal(g.accepts, 'Both');
  assert.throws(() => gatewayFields({ name: '' }), /Give the gateway a name/);
  const s = scenarioFields({ name: 'Peak', charge: 'USD', volume: 0 });
  assert.equal(s.charge, 'USD');
  assert.equal(s.settle, 'JMD');
  assert.equal(s.volume, 1);
});
