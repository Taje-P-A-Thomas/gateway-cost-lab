'use client';
import { useState } from 'react';
import { PageHead, Card, Kpi, Chart, Empty } from '@pillar/core/ui';
import { F, noSept } from '@pillar/core/fmt';
import { calc, addBizDays, COLORS, rateFor } from '@/lib/model';

/** @param {Date} d */
const iso = (d) => d.toISOString().slice(0, 10);
/** @param {Date} d */
const fmtDay = (d) =>
  noSept(d.toLocaleDateString('en-JM', { weekday: 'short', day: 'numeric', month: 'short' }));
/**
 * @param {{ data: { scenarios: import('@/lib/types').Scenario[], gateways: import('@/lib/types').Gateway[],
 *   rates: import('@/lib/types').Rate[] } }} props
 */
export default function Settlement({ data }) {
  const [sid, setSid] = useState(data.scenarios[0]?.id);
  const [start, setStart] = useState(iso(new Date()));
  const sc = data.scenarios.find((s) => s.id === sid);
  const gws = data.gateways.filter((g) => g.active);
  if (!sc || !gws.length)
    return (
      <>
        <PageHead title="Settlement" />
        <Card>
          <Empty title="Nothing to show">Add a scenario and at least one active gateway.</Empty>
        </Card>
      </>
    );
  const model = { ...sc, rate: rateFor(sc, data.rates) };
  const S = sc.settle;
  // The gateways that can take this scenario's charge.
  const fit =
    /** @type {{ g: import('@/lib/types').Gateway, i: number, r: import('@/lib/types').Cost }[]} */ (
      gws.map((g, i) => ({ g, i, r: calc(g, sc.ticket, model) })).filter((x) => !x.r.na)
    );
  // Sales spread evenly over business days; each day's sales land after the gateway's delay.
  const days = 14,
    perDay = sc.volume / 22;
  const s0 = new Date(start + 'T12:00:00');
  /** @type {Date[]} */
  const window = [];
  for (let d = new Date(s0); window.length < days; d.setDate(d.getDate() + 1))
    window.push(new Date(d));
  const sellDays = window.filter((d) => d.getDay() % 6 !== 0);
  const landing = fit.map(({ g, r }) =>
    window.map(
      (w) =>
        sellDays.filter((sd) => iso(addBizDays(sd, g.settle_days)) === iso(w)).length *
        perDay *
        r.net,
    ),
  );
  const first = fit.map(({ g }) =>
    addBizDays(s0.getDay() % 6 === 0 ? addBizDays(s0, 1) : s0, g.settle_days),
  );
  return (
    <>
      <PageHead title="Settlement" sub="When the money from your sales actually reaches you." />
      <Card>
        <div className="grid g3">
          <div className="stack">
            <label className="f">Scenario</label>
            <select value={sid} onChange={(e) => setSid(+e.target.value)}>
              {data.scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="stack">
            <label className="f">First day of sales</label>
            <input
              type="date"
              value={start}
              onChange={(e) => e.target.value && setStart(e.target.value)}
            />
          </div>
          <div className="stack">
            <label className="f">Assumed pace</label>
            <div style={{ paddingTop: 8 }}>{F.n(perDay, 1)} sales each business day</div>
          </div>
        </div>
      </Card>
      <div className="grid g3" style={{ marginTop: 16 }}>
        {fit.slice(0, 3).map(({ g, r }, k) => (
          <Kpi
            key={g.id}
            label={g.name}
            value={fmtDay(first[k])}
            note={`first payout · ${F.m(r.float * sc.volume, S)} a month in waiting cost`}
          />
        ))}
      </div>
      <Card
        title="Cash landing over the next two weeks"
        sub={`Net money arriving each day, in ${S}, if sales start on ${fmtDay(s0)}.`}
        style={{ marginTop: 16 }}
      >
        {fit.length ? (
          <Chart
            kind="line"
            labels={window.map((d) => fmtDay(d).replace(/^\w+ /, ''))}
            series={fit.map(({ g, i }, k) => ({
              name: g.name,
              color: COLORS[i % COLORS.length],
              data: landing[k],
            }))}
            yFmt={(v) => F.k(v, S)}
          />
        ) : (
          <Empty title="No gateway accepts this currency" />
        )}
      </Card>
      <Card title="Payout schedule" style={{ marginTop: 16 }}>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Gateway</th>
                <th>Delay</th>
                <th>Sale on {fmtDay(s0)} lands</th>
                <th>Cash in first 14 days</th>
                <th>Monthly cost of waiting</th>
              </tr>
            </thead>
            <tbody>
              {fit.map(({ g, r }, k) => (
                <tr key={g.id}>
                  <td>
                    <b>{g.name}</b>
                  </td>
                  <td>
                    {g.settle_days
                      ? `${g.settle_days} business day${g.settle_days === 1 ? '' : 's'}`
                      : 'Same day'}
                  </td>
                  <td>{fmtDay(first[k])}</td>
                  <td className="mono">
                    {F.m(
                      landing[k].reduce((a, b) => a + b, 0),
                      S,
                    )}
                  </td>
                  <td className="mono">{F.m(r.float * sc.volume, S)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">
          Business days skip weekends only; public holidays aren't counted in this concept.
        </p>
      </Card>
    </>
  );
}
