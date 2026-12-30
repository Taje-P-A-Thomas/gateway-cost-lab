// Fee and FX model, shared by server and browser.
export const COLORS = [
  '#0b6b62',
  '#2563eb',
  '#d97706',
  '#7c3aed',
  '#db2777',
  '#0891b2',
  '#65a30d',
  '#dc2626',
];
/** @typedef {import('./types.js').Cur} Cur */
/** @typedef {import('./types.js').Gateway} Gateway */
/** @typedef {import('./types.js').CalcScenario} CalcScenario */
/** @typedef {import('./types.js').Cost} Cost */
/** @typedef {'proc' | 'fixed' | 'fx' | 'bank' | 'monthly' | 'float'} CostPart */
/** @type {[string, CostPart, string][]} label, part, colour */
export const PARTS = [
  ['Processing %', 'proc', '#0b6b62'],
  ['Fixed fee', 'fixed', '#34d399'],
  ['Gateway FX spread', 'fx', '#f59e0b'],
  ['Bank conversion', 'bank', '#fb7185'],
  ['Monthly fee share', 'monthly', '#818cf8'],
  ['Settlement float', 'float', '#94a3b8'],
];
/** @param {number} x @param {Cur} from @param {Cur} to @param {number} rate JMD per US$ */
export const conv = (x, from, to, rate) => (from === to ? x : from === 'USD' ? x * rate : x / rate);

// sc: { charge, settle, rate, bank_pct, coc_pct, volume }, g: gateway row
/**
 * @param {import('./types.js').GatewayFees} g
 * @param {number} amt the charge, in the scenario's charge currency
 * @param {CalcScenario} sc
 * @returns {import('./types.js').CalcResult}
 */
export function calc(g, amt, sc) {
  const S = sc.settle,
    C = sc.charge,
    r = sc.rate;
  if (g.accepts !== 'Both' && g.accepts !== C) return { na: `Does not accept ${C}` };
  const gross = conv(amt, C, S, r);
  const proc = (gross * g.pct) / 100;
  const fixed = conv(g.fixed_usd, 'USD', S, r);
  /** @type {Cur} */
  const payoutCur = g.settles === 'Both' ? S : g.settles;
  const net1 = gross - proc - fixed;
  const fx = C !== payoutCur ? (net1 * g.fx_spread) / 100 : 0;
  const bank = payoutCur !== S ? ((net1 - fx) * sc.bank_pct) / 100 : 0;
  const monthly = g.monthly_usd > 0 ? conv(g.monthly_usd, 'USD', S, r) / Math.max(1, sc.volume) : 0;
  const float = (gross * (sc.coc_pct / 100) * g.settle_days) / 365;
  const cost = proc + fixed + fx + bank + monthly + float;
  return {
    gross,
    proc,
    fixed,
    fx,
    bank,
    monthly,
    float,
    cost,
    net: gross - cost,
    eff: gross ? cost / gross : 0,
    payoutCur,
  };
}
/**
 * Every gateway's cost, and those that can take the charge, cheapest first.
 * @param {import('./types.js').GatewayFees[]} gws
 * @param {number} amt
 * @param {CalcScenario} sc
 */
export function rank(gws, amt, sc) {
  const res = gws.map((g) => calc(g, amt, sc));
  const ok = /** @type {{ r: Cost, i: number }[]} */ (
    res.map((r, i) => ({ r, i })).filter((x) => !x.r.na)
  ).sort((a, b) => a.r.cost - b.r.cost);
  return { res, ok, best: ok[0], worst: ok[ok.length - 1] };
}
/** @param {Cur} cur */
export const sizesFor = (cur) =>
  cur === 'JMD'
    ? [500, 1000, 2000, 3500, 5000, 8000, 12000, 20000, 35000, 50000]
    : [3, 5, 10, 20, 35, 50, 80, 120, 250, 400];

// Business-day settlement: adds n working days (Mon–Fri).
/** @param {string | number | Date} d @param {number} n @returns {Date} */
export function addBizDays(d, n) {
  const x = new Date(d);
  let k = n;
  while (k > 0) {
    x.setDate(x.getDate() + 1);
    if (x.getDay() % 6 !== 0) k--;
  }
  return x;
}
// The rate a scenario uses: its own fixed rate, or the latest logged rate.
/**
 * @param {Pick<import('./types.js').Scenario, 'rate_mode' | 'fixed_rate'>} sc
 * @param {Pick<import('./types.js').Rate, 'usd_jmd'>[]} rates oldest first
 * @returns {number}
 */
export const rateFor = (sc, rates) =>
  sc.rate_mode === 'fixed' || !rates.length ? sc.fixed_rate : rates[rates.length - 1].usd_jmd;
