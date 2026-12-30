import { createDb } from '@pillar/core/db';
import { OWNED } from './owned.js';
import { rng } from '@pillar/core/fmt';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS fx_gateways (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES fx_users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, kind TEXT NOT NULL DEFAULT '',
  pct REAL NOT NULL DEFAULT 0, fixed_usd REAL NOT NULL DEFAULT 0, fx_spread REAL NOT NULL DEFAULT 0,
  monthly_usd REAL NOT NULL DEFAULT 0, settle_days INT NOT NULL DEFAULT 0,
  accepts TEXT NOT NULL DEFAULT 'Both' CHECK (accepts IN ('Both','JMD','USD')),
  settles TEXT NOT NULL DEFAULT 'Both' CHECK (settles IN ('Both','JMD','USD')),
  active BOOLEAN NOT NULL DEFAULT TRUE, position INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS fx_scenarios (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES fx_users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  charge TEXT NOT NULL DEFAULT 'JMD' CHECK (charge IN ('JMD','USD')),
  settle TEXT NOT NULL DEFAULT 'JMD' CHECK (settle IN ('JMD','USD')),
  ticket REAL NOT NULL DEFAULT 3500, volume INT NOT NULL DEFAULT 1000,
  rate_mode TEXT NOT NULL DEFAULT 'latest' CHECK (rate_mode IN ('latest','fixed')),
  fixed_rate REAL NOT NULL DEFAULT 157,
  bank_pct REAL NOT NULL DEFAULT 1.5, coc_pct REAL NOT NULL DEFAULT 12,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS fx_rates (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES fx_users(id) ON DELETE CASCADE,
  day DATE NOT NULL, usd_jmd REAL NOT NULL CHECK (usd_jmd > 0), source TEXT NOT NULL DEFAULT '',
  UNIQUE (user_id, day)
);
`;

const GW = [
  ['GlobalCard Pro', 'Global card processor', 2.9, 0.3, 1.0, 0, 2, 'Both', 'USD'],
  ['CaribPay Hub', 'Regional Caribbean gateway', 3.5, 0.25, 1.5, 25, 3, 'Both', 'Both'],
  ['Harbour Bank Acquiring', 'Local bank merchant account', 2.5, 0, 2.5, 40, 1, 'Both', 'JMD'],
  ['Yaad Wallet', 'Mobile wallet', 1.5, 0, 2.0, 0, 0, 'JMD', 'JMD'],
  ['Borderless Payouts', 'Cross-border processor', 3.9, 0.49, 0.6, 0, 5, 'Both', 'Both'],
];
const SC = [
  [
    'Online store, local cards',
    'JMD',
    'JMD',
    3500,
    1200,
    'Most customers pay by local debit or credit card.',
  ],
  [
    'Tourist bookings in USD',
    'USD',
    'JMD',
    85,
    300,
    'Visitors pay in USD; we pay staff and suppliers in JMD.',
  ],
  [
    'SaaS subscriptions',
    'USD',
    'USD',
    29,
    800,
    'Overseas customers, USD costs, keep the money in USD.',
  ],
];
/** @type {import('@pillar/core/db').SeedUser} */
export async function seedUser(c, uid) {
  for (const [i, g] of GW.entries())
    await c.query(
      'INSERT INTO fx_gateways (user_id, name, kind, pct, fixed_usd, fx_spread, monthly_usd, settle_days, accepts, settles, position) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',
      [uid, ...g, i],
    );
  for (const s of SC)
    await c.query(
      'INSERT INTO fx_scenarios (user_id, name, charge, settle, ticket, volume, notes) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [uid, s[0], s[1], s[2], s[3], s[4], s[5]],
    );
  // 120 days of a fictional, gently drifting USD/JMD rate.
  const R = rng(7);
  let r = 154.2;
  const today = new Date();
  for (let k = 119; k >= 0; k--) {
    const d = new Date(today);
    d.setDate(d.getDate() - k);
    if (d.getDay() % 6 === 0) continue;
    r = Math.max(148, Math.min(165, r + (R() - 0.46) * 0.35));
    await c.query('INSERT INTO fx_rates (user_id, day, usd_jmd, source) VALUES ($1,$2,$3,$4)', [
      uid,
      d.toISOString().slice(0, 10),
      Math.round(r * 100) / 100,
      'Sample data',
    ]);
  }
}
export const db = createDb({
  app: 'fintech-fx-simulator',
  prefix: 'fx_',
  schema: SCHEMA,
  seedUser,
  owned: OWNED,
});

/**
 * @param {number} uid
 * @returns {Promise<{ gateways: import('./types.js').Gateway[], scenarios: import('./types.js').Scenario[],
 *   rates: import('./types.js').Rate[] }>}
 */
export const getAll = async (uid) => {
  const [gateways, scenarios, rates] = await Promise.all([
    db.q('SELECT * FROM fx_gateways WHERE user_id = $1 ORDER BY position, id', [uid]),
    db.q('SELECT * FROM fx_scenarios WHERE user_id = $1 ORDER BY id', [uid]),
    db.q(
      "SELECT id, to_char(day, 'YYYY-MM-DD') AS day, usd_jmd, source FROM fx_rates WHERE user_id = $1 ORDER BY day",
      [uid],
    ),
  ]);
  return JSON.parse(JSON.stringify({ gateways, scenarios, rates }));
};
