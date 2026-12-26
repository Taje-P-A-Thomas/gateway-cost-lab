import { handler, int, num, fail } from '@pillar/core/route';
import { db, getAll } from '@/lib/db';
import { rank, rateFor } from '@/lib/model';

export const dynamic = 'force-dynamic';
// GET /api/compare?scenario=ID[&ticket=N] — the server runs the same model the screen uses.
export const GET = handler(db, async ({ user, url }) => {
  const { gateways, scenarios, rates } = await getAll(user.id);
  const sc = scenarios.find((s) => s.id === int(url.searchParams.get('scenario')));
  if (!sc) throw fail(404, 'Scenario not found.');
  const rate = rateFor(sc, rates);
  const ticket = url.searchParams.has('ticket')
    ? num(url.searchParams.get('ticket'), sc.ticket)
    : sc.ticket;
  const gws = gateways.filter((g) => g.active);
  const { res, best, worst } = rank(gws, ticket, { ...sc, rate });
  return {
    scenario: sc.name,
    rate,
    ticket,
    currency: sc.settle,
    results: gws.map((g, i) => ({ gateway: g.name, ...res[i] })),
    best: best ? gws[best.i].name : null,
    monthly_saving_vs_worst: best && worst ? (worst.r.cost - best.r.cost) * sc.volume : 0,
  };
});
