'use client';
import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  PageHead,
  Card,
  Kpi,
  Seg,
  Chart,
  Num,
  Empty,
  Modal,
  useAutosave,
  SaveState,
} from '@pillar/core/ui';
import { F, api, toCSV, download } from '@pillar/core/fmt';
import { calc, rank, sizesFor, PARTS, COLORS, rateFor } from '@/lib/model';

/** @typedef {import('@/lib/types').Scenario} Scenario */
/** @typedef {import('@/lib/types').Cur} Cur */
/** @typedef {import('@/lib/types').Cost} Cost */
/**
 * @param {{ data: { scenarios: Scenario[], gateways: import('@/lib/types').Gateway[],
 *   rates: import('@/lib/types').Rate[] }, startId?: number | null }} props
 */
export default function Simulator({ data, startId }) {
  const [scenarios, setScenarios] = useState(data.scenarios);
  const [sid, setSid] = useState(
    startId && data.scenarios.some((s) => s.id === startId) ? startId : data.scenarios[0]?.id,
  );
  // Undefined only when there are no scenarios; the page then shows its empty state before using it.
  const sc = /** @type {Scenario} */ (scenarios.find((s) => s.id === sid));
  const gws = data.gateways.filter((g) => g.active);
  // The name for a copy being saved, or null while that dialog is closed.
  const [naming, setNaming] = useState(/** @type {string | null} */ (null));
  const [err, setErr] = useState('');

  const set = (/** @type {Partial<Scenario>} */ patch) =>
    setScenarios((xs) => xs.map((s) => (s.id === sid ? { ...s, ...patch } : s)));
  // The sale amount the person last typed, and its currency. Switching currency converts from this
  // amount, so JMD → USD → JMD brings back exactly what they entered (no rounding drift).
  const typed = useRef(/** @type {{ sid: number, cur: Cur, ticket: number } | null} */ (null));
  const typeTicket = (/** @type {number} */ v) => {
    typed.current = { sid, cur: sc.charge, ticket: v };
    set({ ticket: v });
  };
  /** @param {Cur} v */
  function switchCharge(v) {
    if (v === sc.charge) return;
    /** @type {{ sid: number, cur: Cur, ticket: number }} */
    const base =
      typed.current?.sid === sid
        ? typed.current
        : (typed.current = { sid, cur: sc.charge, ticket: sc.ticket });
    const ticket =
      base.cur === v
        ? base.ticket
        : v === 'USD'
          ? Math.round((base.ticket / rate) * 100) / 100
          : Math.round(base.ticket * rate);
    set({ charge: v, ticket });
  }
  const saveState = useAutosave(
    sc,
    async (v) => {
      if (v) await api(`/api/scenarios/${v.id}`, { method: 'PATCH', body: v });
    },
    [sid],
  );

  const rate = sc ? rateFor(sc, data.rates) : 157;
  const model = sc ? { ...sc, rate } : null;
  // Null only without a scenario, and the page returns before using it then.
  const R = /** @type {ReturnType<typeof rank>} */ (
    useMemo(() => (model ? rank(gws, sc.ticket, model) : null), [JSON.stringify(model), gws.length]) // eslint-disable-line
  );

  /** @param {import('react').FormEvent} e */
  async function saveAs(e) {
    e.preventDefault();
    setErr('');
    try {
      const r = await api('/api/scenarios', { body: { ...sc, name: naming, copy_from: sc?.id } });
      setScenarios((xs) => [...xs, r.scenario]);
      setSid(r.scenario.id);
      setNaming(null);
    } catch (e) {
      setErr(/** @type {Error} */ (e).message);
    }
  }
  async function newBlank() {
    try {
      const r = await api('/api/scenarios', { body: { name: 'New scenario' } });
      setScenarios((xs) => [...xs, r.scenario]);
      setSid(r.scenario.id);
    } catch (e) {
      setErr(/** @type {Error} */ (e).message);
    }
  }

  if (!sc)
    return (
      <>
        <PageHead title="Compare gateways" />
        <Card>
          <Empty title="No scenarios yet">
            Start one to compare gateways.
            <div style={{ marginTop: 10 }}>
              <button className="btn" onClick={newBlank}>
                New scenario
              </button>
            </div>
          </Empty>
        </Card>
      </>
    );
  if (!gws.length)
    return (
      <>
        <PageHead title="Compare gateways" />
        <Card>
          <Empty title="No active gateways">
            Turn on or add a gateway on the <Link href="/gateways">Gateways</Link> page.
          </Empty>
        </Card>
      </>
    );

  const S = sc.settle,
    m = (/** @type {number} */ v, d = 0) => F.m(v, S, d);
  const calcModel = /** @type {NonNullable<typeof model>} */ (model);
  const best = R.best,
    worst = R.worst;
  const ok = R.ok;
  const yearly = best ? best.r.cost * sc.volume * 12 : 0;
  const saving = best && worst ? (worst.r.cost - best.r.cost) * sc.volume : 0;
  const sizes = sizesFor(sc.charge);
  const curve = gws.map((g, i) => ({
    name: g.name,
    color: COLORS[i % COLORS.length],
    data: sizes.map((a) => {
      const r = calc(g, a, calcModel);
      return r.na ? 0 : r.eff * 100;
    }),
    na: calc(g, sizes[0], calcModel).na,
  }));

  function exportCSV() {
    /** @type {(string | number)[][]} */
    const rows = [
      [
        'Gateway',
        'Type',
        'Gross',
        'Processing',
        'Fixed',
        'Gateway FX',
        'Bank conversion',
        'Monthly share',
        'Float',
        'Total cost',
        'Net',
        'Effective %',
        'Paid out in',
        'Monthly net',
      ],
    ];
    gws.forEach((g, i) => {
      const r = R.res[i];
      rows.push(
        r.na
          ? [g.name, g.kind, r.na]
          : [
              g.name,
              g.kind,
              .../** @type {(keyof Cost & string)[]} */ ([
                'gross',
                'proc',
                'fixed',
                'fx',
                'bank',
                'monthly',
                'float',
                'cost',
                'net',
              ]).map((k) => /** @type {number} */ (r[k]).toFixed(2)),
              (r.eff * 100).toFixed(2),
              r.payoutCur,
              (r.net * sc.volume).toFixed(2),
            ],
      );
    });
    download(
      `gateway-comparison-${sc.name.replace(/\W+/g, '-').toLowerCase()}.csv`,
      toCSV(rows),
      'text/csv',
    );
  }

  return (
    <>
      <PageHead
        title="Compare gateways"
        sub="What each payment really costs after fees, FX spread, bank conversion and waiting for settlement."
      >
        <SaveState state={saveState} />
        <button className="btn ghost" onClick={exportCSV}>
          Download CSV
        </button>
        <button className="btn ghost" onClick={() => setNaming(`${sc.name} (copy)`)}>
          Save as new
        </button>
      </PageHead>
      <div className="grid sim">
        <Card title="Scenario" className="inputs">
          <label className="f">Scenario</label>
          <select value={sid} onChange={(e) => setSid(+e.target.value)}>
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <label className="f">Name</label>
          <input value={sc.name} maxLength={100} onChange={(e) => set({ name: e.target.value })} />
          <label className="f">Customer pays in</label>
          <Seg
            options={[
              ['JMD', 'JMD'],
              ['USD', 'USD'],
            ]}
            value={sc.charge}
            onChange={switchCharge}
          />
          <label className="f">You want the money in</label>
          <Seg
            options={[
              ['JMD', 'JMD'],
              ['USD', 'USD'],
            ]}
            value={sc.settle}
            onChange={(v) => set({ settle: v })}
          />
          <Num
            label="Average sale"
            suffix={sc.charge}
            value={sc.ticket}
            step={sc.charge === 'JMD' ? 100 : 0.01}
            min={0}
            onChange={typeTicket}
          />
          <Num
            label="Sales per month"
            value={sc.volume}
            min={1}
            onChange={(v) => set({ volume: Math.max(1, Math.round(v)) })}
          />
          <label className="f">Exchange rate (J$ per US$1)</label>
          <Seg
            options={[
              [
                'latest',
                `Latest logged (${rateFor(/** @type {Scenario} */ ({ rate_mode: 'latest' }), data.rates).toFixed(2)})`,
              ],
              ['fixed', 'My own'],
            ]}
            value={sc.rate_mode}
            onChange={(v) => set({ rate_mode: v })}
          />
          {sc.rate_mode === 'fixed' && (
            <Num
              value={sc.fixed_rate}
              step={0.25}
              min={1}
              onChange={(v) => set({ fixed_rate: v })}
            />
          )}
          <Num
            label="Your bank's conversion charge"
            suffix="%"
            value={sc.bank_pct}
            step={0.1}
            min={0}
            onChange={(v) => set({ bank_pct: v })}
          />
          <Num
            label="Cost of waiting for cash"
            suffix="% a year"
            value={sc.coc_pct}
            step={0.5}
            min={0}
            onChange={(v) => set({ coc_pct: v })}
          />
          <label className="f">Notes</label>
          <textarea
            rows={3}
            value={sc.notes}
            maxLength={2000}
            onChange={(e) => set({ notes: e.target.value })}
          />
          <p className="note">Changes save to this scenario automatically.</p>
        </Card>
        <div className="stack">
          <div className="grid g4">
            <Kpi
              label="Lowest cost"
              value={best ? gws[best.i].name : '—'}
              note={best ? `${F.p(best.r.eff, 2)} of each sale` : 'No gateway fits'}
              tone="ok"
            />
            <Kpi
              label="You keep per sale"
              value={best ? m(best.r.net, S === 'USD' ? 2 : 0) : '—'}
              note={`of ${m(best ? best.r.gross : 0, S === 'USD' ? 2 : 0)}`}
            />
            <Kpi
              label="Monthly saving vs costliest"
              value={m(saving)}
              note={
                worst && best && worst.i !== best.i
                  ? `against ${gws[worst.i].name}`
                  : 'Only one gateway fits'
              }
              tone="ok"
            />
            <Kpi
              label="Yearly fees with the best"
              value={F.k(yearly, S)}
              note={`${F.n(sc.volume * 12)} sales a year`}
            />
          </div>
          <Card
            title="Where the money goes on one sale"
            sub={`Cost per ${F.m(sc.ticket, sc.charge, sc.charge === 'USD' ? 2 : 0)} sale, in ${S}. Cheapest first.`}
          >
            {ok.length ? (
              <Chart
                kind="hbar"
                labels={ok.map((x) => gws[x.i].name)}
                stacks={PARTS.map(([n, k, c]) => ({
                  name: n,
                  color: c,
                  data: ok.map((x) => x.r[k]),
                }))}
                xFmt={(v) => m(v, S === 'USD' ? 2 : 0)}
                pl={170}
              />
            ) : (
              <Empty title="No gateway accepts this currency">
                Change the currency or add a gateway.
              </Empty>
            )}
            {R.res.some((r) => r.na) && (
              <p className="note">
                {gws
                  .filter((_, i) => R.res[i].na)
                  .map((g) => `${g.name}: ${R.res[gws.indexOf(g)].na}`)
                  .join(' · ')}
              </p>
            )}
          </Card>
          <div className="grid g2">
            <Card title="Effective cost by sale size" sub="Fixed fees hurt small sales most.">
              <Chart
                kind="line"
                labels={sizes.map((a) => F.k(a, sc.charge))}
                series={curve.filter((c) => !c.na)}
                yFmt={(v) => v.toFixed(1) + '%'}
              />
            </Card>
            <Card
              title="Monthly take-home"
              sub={`${F.n(sc.volume)} sales a month, after every cost.`}
            >
              {ok.length ? (
                <Chart
                  kind="bar"
                  labels={ok.map((x) => gws[x.i].name.split(' ')[0])}
                  values={ok.map((x) => x.r.net * sc.volume)}
                  colors={ok.map((x) => COLORS[x.i % COLORS.length])}
                  yFmt={(v) => F.k(v, S)}
                />
              ) : null}
            </Card>
          </div>
          <Card title="Full breakdown">
            <div className="tbl-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Gateway</th>
                    <th>Processing</th>
                    <th>Fixed</th>
                    <th>FX spread</th>
                    <th>Bank</th>
                    <th>Monthly fee</th>
                    <th>Float</th>
                    <th>Total</th>
                    <th>Effective</th>
                    <th>Paid out in</th>
                  </tr>
                </thead>
                <tbody>
                  {gws.map((g, i) => {
                    const r = R.res[i];
                    const d = S === 'USD' ? 2 : 0;
                    return r.na ? (
                      <tr key={g.id}>
                        <td>
                          <b>{g.name}</b>
                        </td>
                        <td colSpan={9} className="note">
                          {r.na}
                        </td>
                      </tr>
                    ) : (
                      <tr key={g.id} className={best && best.i === i ? 'best' : ''}>
                        <td>
                          <b>{g.name}</b>
                          <div className="note">{g.kind}</div>
                        </td>
                        {
                          /** @type {('proc' | 'fixed' | 'fx' | 'bank' | 'monthly' | 'float' | 'cost')[]} */ ([
                            'proc',
                            'fixed',
                            'fx',
                            'bank',
                            'monthly',
                            'float',
                            'cost',
                          ]).map((k) => (
                            <td key={k} className="mono">
                              {m(r[k], d)}
                            </td>
                          ))
                        }
                        <td>
                          <span
                            className={
                              'tag ' + (r.eff < 0.03 ? 'ok' : r.eff < 0.045 ? 'warn' : 'bad')
                            }
                          >
                            {F.p(r.eff, 2)}
                          </span>
                        </td>
                        <td>
                          {r.payoutCur}
                          {g.settle_days ? ` · ${g.settle_days}d` : ' · same day'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="note">
              Rate used: J${rate.toFixed(2)} per US$1. Gateways and fees are fictional examples for
              this concept.
            </p>
          </Card>
        </div>
      </div>
      <Modal open={naming != null} onClose={() => setNaming(null)} title="Save as a new scenario">
        <form className="stack" onSubmit={saveAs}>
          <label className="f">Name</label>
          <input
            value={naming || ''}
            onChange={(e) => setNaming(e.target.value)}
            maxLength={100}
            required
            autoFocus
          />
          {err && <div className="err">{err}</div>}
          <div className="row">
            <span className="sp" />
            <button className="btn">Save</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
