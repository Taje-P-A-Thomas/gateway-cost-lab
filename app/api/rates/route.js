import { handler, num, date, str, fail } from '@pillar/core/route';
import { db } from '@/lib/db';
export const dynamic = 'force-dynamic';
const SEL =
  "SELECT id, to_char(day, 'YYYY-MM-DD') AS day, usd_jmd, source FROM fx_rates WHERE user_id = $1";
export const GET = handler(db, async ({ user }) => ({
  rates: await db.q(SEL + ' ORDER BY day', [user.id]),
}));
// Add or replace rates. Body: { day, usd_jmd, source } or { rows: [{ day, usd_jmd }] } for a pasted list.
export const POST = handler(db, async ({ user, body }) => {
  /** @type {Record<string, unknown>[]} */
  const rows = Array.isArray(body.rows) ? body.rows : [body];
  if (rows.length > 2000) throw fail(400, 'Send up to 2,000 rates at a time.');
  const clean = rows.map((r) => ({
    day: date(r.day),
    v: num(r.usd_jmd, NaN),
    src: str(r.source ?? body.source ?? 'Entered by you', 60),
  }));
  const bad = clean.findIndex((r) => !r.day || !(r.v > 0 && r.v < 10000));
  if (bad >= 0) throw fail(400, `Row ${bad + 1} needs a date like 2026-12-01 and a rate above 0.`);
  await db.tx(async (c) => {
    for (const r of clean)
      await c.query(
        `INSERT INTO fx_rates (user_id, day, usd_jmd, source) VALUES ($1,$2,$3,$4)
      ON CONFLICT (user_id, day) DO UPDATE SET usd_jmd = EXCLUDED.usd_jmd, source = EXCLUDED.source`,
        [user.id, r.day, r.v, r.src],
      );
  });
  return { saved: clean.length, rates: await db.q(SEL + ' ORDER BY day', [user.id]) };
});
