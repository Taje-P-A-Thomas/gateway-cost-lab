import { handler, int, fail } from '@pillar/core/route';
import { db } from '@/lib/db';
import { scenarioFields } from '@/lib/validate';
export const dynamic = 'force-dynamic';
export const PATCH = handler(db, async ({ user, params, body }) => {
  const id = int(params.id);
  const cur = await db.one('SELECT * FROM fx_scenarios WHERE id = $1 AND user_id = $2', [
    id,
    user.id,
  ]);
  if (!cur) throw fail(404, 'Scenario not found.');
  const s = scenarioFields(body, cur);
  const scenario = await db.one(
    `UPDATE fx_scenarios SET name=$1, charge=$2, settle=$3, ticket=$4, volume=$5, rate_mode=$6, fixed_rate=$7, bank_pct=$8, coc_pct=$9, notes=$10, updated_at=now()
    WHERE id=$11 RETURNING *`,
    [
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
      id,
    ],
  );
  return { scenario };
});
export const DELETE = handler(db, async ({ user, params }) => {
  const r = await db.q('DELETE FROM fx_scenarios WHERE id = $1 AND user_id = $2 RETURNING id', [
    int(params.id),
    user.id,
  ]);
  if (!r.length) throw fail(404, 'Scenario not found.');
  return { ok: true };
});
