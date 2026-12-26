import { handler, fail } from '@pillar/core/route';
import { db } from '@/lib/db';
import { gatewayFields } from '@/lib/validate';
export const dynamic = 'force-dynamic';
export const GET = handler(db, async ({ user }) => ({
  gateways: await db.q('SELECT * FROM fx_gateways WHERE user_id = $1 ORDER BY position, id', [
    user.id,
  ]),
}));
export const POST = handler(db, async ({ user, body }) => {
  const g = gatewayFields(body);
  const n = await db.one(
    'SELECT count(*)::int AS n, coalesce(max(position), -1) + 1 AS pos FROM fx_gateways WHERE user_id = $1',
    [user.id],
  );
  if (n.n >= 30) throw fail(400, 'You can keep up to 30 gateways.');
  const gateway = await db.one(
    `INSERT INTO fx_gateways (user_id, name, kind, pct, fixed_usd, fx_spread, monthly_usd, settle_days, accepts, settles, active, position)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
    [
      user.id,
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
      n.pos,
    ],
  );
  return { gateway };
});
