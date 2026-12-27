import { str, num, fail } from '@pillar/core/route';
/** @typedef {import('./types.js').Gateway} Gateway */
/** @typedef {import('./types.js').Scenario} Scenario */
/** @typedef {import('./types.js').Cur3} Cur3 */
const CUR3 = ['Both', 'JMD', 'USD'];
/** @param {number} v @param {number} lo @param {number} hi */
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
/** @typedef {Omit<Gateway, 'id' | 'position'>} GatewayFields */
/**
 * A gateway's fields from a request body, checked and kept in range. Fields not sent keep their value.
 * @param {Record<string, unknown>} b
 * @param {Partial<GatewayFields>} [cur]
 * @returns {GatewayFields}
 */
export function gatewayFields(b, cur = {}) {
  /**
   * @template {keyof GatewayFields} K
   * @param {K} k
   * @param {(v: unknown) => GatewayFields[K]} f
   */
  const pick = (k, f) => (b[k] !== undefined ? f(b[k]) : cur[k]);
  const g = {
    name: pick('name', (v) => str(v, 80)),
    kind: pick('kind', (v) => str(v, 80)) ?? '',
    pct: pick('pct', (v) => clamp(num(v), 0, 20)) ?? 0,
    fixed_usd: pick('fixed_usd', (v) => clamp(num(v), 0, 50)) ?? 0,
    fx_spread: pick('fx_spread', (v) => clamp(num(v), 0, 20)) ?? 0,
    monthly_usd: pick('monthly_usd', (v) => clamp(num(v), 0, 100000)) ?? 0,
    settle_days: pick('settle_days', (v) => Math.round(clamp(num(v), 0, 60))) ?? 0,
    accepts:
      pick('accepts', (v) =>
        CUR3.includes(/** @type {string} */ (v)) ? /** @type {Cur3} */ (v) : 'Both',
      ) ?? 'Both',
    settles:
      pick('settles', (v) =>
        CUR3.includes(/** @type {string} */ (v)) ? /** @type {Cur3} */ (v) : 'Both',
      ) ?? 'Both',
    active: pick('active', (v) => !!v) ?? true,
  };
  if (!g.name) throw fail(400, 'Give the gateway a name.');
  return /** @type {GatewayFields} */ (g);
}
/** @typedef {Omit<Scenario, 'id' | 'updated_at'>} ScenarioFields */
/**
 * @param {Record<string, unknown>} b
 * @param {Partial<ScenarioFields>} [cur]
 * @returns {ScenarioFields}
 */
export function scenarioFields(b, cur = {}) {
  /**
   * @template {keyof ScenarioFields} K
   * @param {K} k
   * @param {(v: unknown) => ScenarioFields[K]} f
   */
  const pick = (k, f) => (b[k] !== undefined ? f(b[k]) : cur[k]);
  /** @param {unknown} v @returns {import('./types.js').Cur} */
  const c2 = (v) => (v === 'USD' ? 'USD' : 'JMD');
  const s = {
    name: pick('name', (v) => str(v, 100)),
    charge: pick('charge', c2) ?? 'JMD',
    settle: pick('settle', c2) ?? 'JMD',
    ticket: pick('ticket', (v) => clamp(num(v), 0.01, 10_000_000)) ?? 3500,
    volume: pick('volume', (v) => Math.round(clamp(num(v), 1, 10_000_000))) ?? 1000,
    rate_mode: pick('rate_mode', (v) => (v === 'fixed' ? 'fixed' : 'latest')) ?? 'latest',
    fixed_rate: pick('fixed_rate', (v) => clamp(num(v, 157), 1, 10000)) ?? 157,
    bank_pct: pick('bank_pct', (v) => clamp(num(v), 0, 20)) ?? 1.5,
    coc_pct: pick('coc_pct', (v) => clamp(num(v), 0, 100)) ?? 12,
    notes: pick('notes', (v) => str(v, 2000)) ?? '',
  };
  if (!s.name) throw fail(400, 'Give the scenario a name.');
  return /** @type {ScenarioFields} */ (s);
}
