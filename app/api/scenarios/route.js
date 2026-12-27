import { handler, fail, int } from '@pillar/core/route';
import { db } from '@/lib/db';
import { scenarioFields } from '@/lib/validate';
export const dynamic = 'force-dynamic';
const COLS =
  'name, charge, settle, ticket, volume, rate_mode, fixed_rate, bank_pct, coc_pct, notes';
export const GET = handler(db, async ({ user }) => ({
  scenarios: await db.q('SELECT * FROM fx_scenarios WHERE user_id = $1 ORDER BY id', [user.id]),
}));
export const POST = handler(db, async ({ user, body }) => {
  const n = await db.one('SELECT count(*)::int AS n FROM fx_scenarios WHERE user_id = $1', [
    user.id,
  ]);
  if (n.n >= 50) throw fail(400, 'You can keep up to 50 scenarios.');
  /** @type {Partial<import('@/lib/validate').ScenarioFields>} */
  let base = {};
  if (body.copy_from != null) {
    base = await db.one('SELECT * FROM fx_scenarios WHERE id = $1 AND user_id = $2', [
      int(body.copy_from),
      user.id,
    ]);
    if (!base) throw fail(404, 'Scenario to copy not found.');
    base = { ...base, name: `${base.name} (copy)`.slice(0, 100) };
  }
  const s = scenarioFields(body, base);
  const scenario = await db.one(
    `INSERT INTO fx_scenarios (user_id, ${COLS}) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
    [
      user.id,
      s.name,
      s.charge,
      s.settle,
      s.ticket,
      s.volume,
      s.rate_mode,
      s.fixed_rate,
      s.bank_pct,
      s.coc_pct,
      s.notes,
    ],
  );
  return { scenario };
});
