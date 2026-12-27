'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PageHead, Card, Empty, Modal, Chart } from '@pillar/core/ui';
import { F, api } from '@pillar/core/fmt';
import { rank, rateFor } from '@/lib/model';

/** @typedef {import('@/lib/types').Scenario} Scenario */
/**
 * @param {{ data: { scenarios: Scenario[], gateways: import('@/lib/types').Gateway[],
 *   rates: import('@/lib/types').Rate[] } }} props
 */
export default function Scenarios({ data }) {
  const router = useRouter();
  const [list, setList] = useState(data.scenarios);
  const [del, setDel] = useState(/** @type {Scenario | null} */ (null));
  const [err, setErr] = useState('');
  const gws = data.gateways.filter((g) => g.active);
  const rows = list.map((s) => {
    const rate = rateFor(s, data.rates);
    const R = rank(gws, s.ticket, { ...s, rate });
    return {
      s,
      rate,
      best: R.best,
      worst: R.worst,
      fees: R.best ? R.best.r.cost * s.volume : 0,
      net: R.best ? R.best.r.net * s.volume : 0,
      saving: R.best && R.worst ? (R.worst.r.cost - R.best.r.cost) * s.volume : 0,
    };
  });
  /** @param {Scenario | null} copy */
  async function create(copy) {
    setErr('');
    try {
      const r = await api('/api/scenarios', {
        body: copy ? { copy_from: copy.id } : { name: 'New scenario' },
      });
      setList((xs) => [...xs, r.scenario]);
      router.refresh();
    } catch (e) {
      setErr(/** @type {Error} */ (e).message);
    }
  }
  async function remove() {
    // Only reachable from the delete dialog, which is open while del is set.
    const gone = /** @type {Scenario} */ (del);
    try {
      await api(`/api/scenarios/${gone.id}`, { method: 'DELETE', body: {} });
      setList((xs) => xs.filter((x) => x.id !== gone.id));
      setDel(null);
      router.refresh();
    } catch (e) {
      setErr(/** @type {Error} */ (e).message);
    }
  }
  // Monthly fees in JMD for a fair side-by-side chart.
  /** @param {number} v @param {(typeof rows)[number]} r */
  const toJ = (v, r) => (r.s.settle === 'USD' ? v * r.rate : v);
  return (
    <>
      <PageHead
        title="Scenarios"
        sub="Each line of business, with the gateway that costs least for it."
      >
        <button className="btn" onClick={() => create(null)}>
          New scenario
        </button>
      </PageHead>
      {err && (
        <div className="err" style={{ marginBottom: 12 }}>
          {err}
        </div>
      )}
      {rows.length ? (
        <>
          <Card
            title="Monthly fees with the best gateway"
            sub="Shown in J$ so scenarios compare fairly."
          >
            <Chart
              kind="hbar"
              labels={rows.map((r) => r.s.name)}
              values={rows.map((r) => toJ(r.fees, r))}
              xFmt={(v) => F.k(v, 'JMD')}
              pl={200}
            />
          </Card>
          <div style={{ height: 16 }} />
          <Card>
            <div className="tbl-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Scenario</th>
                    <th>Sale</th>
                    <th>Per month</th>
                    <th>Best gateway</th>
                    <th>Effective cost</th>
                    <th>Monthly fees</th>
                    <th>Monthly take-home</th>
                    <th>Saving vs costliest</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.s.id}>
                      <td>
                        <Link href={`/?s=${r.s.id}`}>
                          <b>{r.s.name}</b>
                        </Link>
                        <div className="note">
                          {r.s.charge} in → {r.s.settle} out
                        </div>
                      </td>
                      <td className="mono">
                        {F.m(r.s.ticket, r.s.charge, r.s.charge === 'USD' ? 2 : 0)}
                      </td>
                      <td>{F.n(r.s.volume)}</td>
                      <td>
                        {r.best ? gws[r.best.i].name : <span className="note">None fits</span>}
                      </td>
                      <td>{r.best ? F.p(r.best.r.eff, 2) : '—'}</td>
                      <td className="mono">{F.m(r.fees, r.s.settle)}</td>
                      <td className="mono">{F.m(r.net, r.s.settle)}</td>
                      <td className="mono">{F.m(r.saving, r.s.settle)}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <Link className="btn sm ghost" href={`/?s=${r.s.id}`}>
                          Open
                        </Link>{' '}
                        <button className="btn sm ghost" onClick={() => create(r.s)}>
                          Copy
                        </button>{' '}
                        <button className="btn sm ghost" onClick={() => setDel(r.s)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : (
        <Card>
          <Empty title="No scenarios yet">Add one for each way you take payments.</Empty>
        </Card>
      )}
      <Modal open={!!del} onClose={() => setDel(null)} title="Delete scenario?">
        <p>
          Delete <b>{del?.name}</b>? This can't be undone.
        </p>
        <div className="row">
          <span className="sp" />
          <button className="btn ghost" onClick={() => setDel(null)}>
            Cancel
          </button>
          <button className="btn danger" onClick={remove}>
            Delete
          </button>
        </div>
      </Modal>
    </>
  );
}
