import { handler, int, fail } from '@pillar/core/route';
import { db } from '@/lib/db';
import { gatewayFields } from '@/lib/validate';
export const dynamic = 'force-dynamic';
export const PATCH = handler(db, async ({ user, params, body }) => {
  const id = int(params.id);
  const cur = await db.one('SELECT * FROM fx_gateways WHERE id = $1 AND user_id = $2', [
    id,
    user.id,
  ]);
  if (!cur) throw fail(404, 'Gateway not found.');
  const g = gatewayFields(body, cur);
  const gateway = await db.one(
    `UPDATE fx_gateways SET name=$1, kind=$2, pct=$3, fixed_usd=$4, fx_spread=$5, monthly_usd=$6, settle_days=$7, accepts=$8, settles=$9, active=$10
    WHERE id=$11 RETURNING *`,
    [
      g.name,
      g.kind,
      g.pct,
      g.fixed_usd,
      g.fx_spread,
      g.monthly_usd,
      g.settle_days,
      g.accepts,
      g.settles,
      g.active,
      id,
    ],
  );
  return { gateway };
});
export const DELETE = handler(db, async ({ user, params }) => {
  const r = await db.q('DELETE FROM fx_gateways WHERE id = $1 AND user_id = $2 RETURNING id', [
    int(params.id),
    user.id,
  ]);
  if (!r.length) throw fail(404, 'Gateway not found.');
  return { ok: true };
});
