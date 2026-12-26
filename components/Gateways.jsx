'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageHead, Card, Empty, Modal, Num } from '@pillar/core/ui';
import { F, api } from '@pillar/core/fmt';

const blank = {
  name: '',
  kind: '',
  pct: 2.9,
  fixed_usd: 0.3,
  fx_spread: 1,
  monthly_usd: 0,
  settle_days: 2,
  accepts: 'Both',
  settles: 'Both',
  active: true,
};
const CUR = [
  ['Both', 'JMD and USD'],
  ['JMD', 'JMD only'],
  ['USD', 'USD only'],
];

export default function Gateways({ data }) {
  const router = useRouter();
  const [list, setList] = useState(data.gateways);
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(null);
  const [err, setErr] = useState('');
  const put = (g) =>
    setList((xs) =>
      xs.some((x) => x.id === g.id) ? xs.map((x) => (x.id === g.id ? g : x)) : [...xs, g],
    );
  async function save(e) {
    e.preventDefault();
    setErr('');
    try {
      const r = edit.id
        ? await api(`/api/gateways/${edit.id}`, { method: 'PATCH', body: edit })
        : await api('/api/gateways', { body: edit });
      put(r.gateway);
      setEdit(null);
      router.refresh();
    } catch (e) {
      setErr(e.message);
    }
  }
  async function toggle(g) {
    try {
      const r = await api(`/api/gateways/${g.id}`, {
        method: 'PATCH',
        body: { active: !g.active },
      });
      put(r.gateway);
      router.refresh();
    } catch (e) {
      setErr(e.message);
    }
  }
  async function remove() {
    try {
      await api(`/api/gateways/${del.id}`, { method: 'DELETE', body: {} });
      setList((xs) => xs.filter((x) => x.id !== del.id));
      setDel(null);
      router.refresh();
    } catch (e) {
      setErr(e.message);
    }
  }
  const f = (k) => (v) => setEdit({ ...edit, [k]: v });
  return (
    <>
      <PageHead
        title="Gateways"
        sub="Your gateway profiles. Turned-off gateways stay saved but drop out of comparisons."
      >
        <button
          className="btn"
          onClick={() => {
            setErr('');
            setEdit({ ...blank });
          }}
        >
          Add gateway
        </button>
      </PageHead>
      {err && !edit && (
        <div className="err" style={{ marginBottom: 12 }}>
          {err}
        </div>
      )}
      <Card>
        {list.length ? (
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>On</th>
                  <th>Gateway</th>
                  <th>% fee</th>
                  <th>Fixed</th>
                  <th>FX spread</th>
                  <th>Monthly</th>
                  <th>Payout</th>
                  <th>Accepts</th>
                  <th>Pays out in</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {list.map((g) => (
                  <tr key={g.id} style={{ opacity: g.active ? 1 : 0.55 }}>
                    <td>
                      <input
                        type="checkbox"
                        style={{ width: 'auto' }}
                        checked={g.active}
                        onChange={() => toggle(g)}
                        aria-label={`Include ${g.name}`}
                      />
                    </td>
                    <td>
                      <b>{g.name}</b>
                      <div className="note">{g.kind}</div>
                    </td>
                    <td>{g.pct}%</td>
                    <td>{F.m(g.fixed_usd, 'USD', 2)}</td>
                    <td>{g.fx_spread}%</td>
                    <td>{g.monthly_usd ? F.m(g.monthly_usd, 'USD') : '—'}</td>
                    <td>
                      {g.settle_days
                        ? `${g.settle_days} business day${g.settle_days === 1 ? '' : 's'}`
                        : 'Same day'}
                    </td>
                    <td>{g.accepts}</td>
                    <td>{g.settles === 'Both' ? 'Your choice' : g.settles}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button
                        className="btn sm ghost"
                        onClick={() => {
                          setErr('');
                          setEdit({ ...g });
                        }}
                      >
                        Edit
                      </button>{' '}
                      <button className="btn sm ghost" onClick={() => setDel(g)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No gateways yet">Add the gateways you use or are thinking about.</Empty>
        )}
        <p className="note">
          The five starting gateways are fictional examples for this concept, not real providers.
        </p>
      </Card>
      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? 'Edit gateway' : 'Add gateway'}
        wide
      >
        {edit && (
          <form onSubmit={save}>
            <div className="grid g2">
              <div className="stack">
                <label className="f">Name</label>
                <input
                  value={edit.name}
                  onChange={(e) => f('name')(e.target.value)}
                  required
                  maxLength={80}
                  autoFocus
                />
              </div>
              <div className="stack">
                <label className="f">Type</label>
                <input
                  value={edit.kind}
                  onChange={(e) => f('kind')(e.target.value)}
                  maxLength={80}
                  placeholder="e.g. Local bank merchant account"
                />
              </div>
              <div className="stack">
                <Num
                  label="Percentage fee"
                  suffix="% of each sale"
                  value={edit.pct}
                  step={0.05}
                  min={0}
                  onChange={f('pct')}
                />
              </div>
              <div className="stack">
                <Num
                  label="Fixed fee"
                  suffix="US$ per sale"
                  value={edit.fixed_usd}
                  step={0.01}
                  min={0}
                  onChange={f('fixed_usd')}
                />
              </div>
              <div className="stack">
                <Num
                  label="FX spread"
                  suffix="% when it converts"
                  value={edit.fx_spread}
                  step={0.1}
                  min={0}
                  onChange={f('fx_spread')}
                />
              </div>
              <div className="stack">
                <Num
                  label="Monthly fee"
                  suffix="US$"
                  value={edit.monthly_usd}
                  step={1}
                  min={0}
                  onChange={f('monthly_usd')}
                />
              </div>
              <div className="stack">
                <Num
                  label="Payout delay"
                  suffix="business days"
                  value={edit.settle_days}
                  step={1}
                  min={0}
                  onChange={f('settle_days')}
                />
              </div>
              <div className="stack">
                <label className="f">Accepts payments in</label>
                <select value={edit.accepts} onChange={(e) => f('accepts')(e.target.value)}>
                  {CUR.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div className="stack">
                <label className="f">Pays out in</label>
                <select value={edit.settles} onChange={(e) => f('settles')(e.target.value)}>
                  {[
                    ['Both', 'Your choice'],
                    ['JMD', 'JMD only'],
                    ['USD', 'USD only'],
                  ].map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {err && (
              <div className="err" style={{ marginTop: 10 }}>
                {err}
              </div>
            )}
            <div className="row" style={{ marginTop: 14 }}>
              <span className="sp" />
              <button type="button" className="btn ghost" onClick={() => setEdit(null)}>
                Cancel
              </button>
              <button className="btn">Save gateway</button>
            </div>
          </form>
        )}
      </Modal>
      <Modal open={!!del} onClose={() => setDel(null)} title="Delete gateway?">
        <p>
          Delete <b>{del?.name}</b>? To keep it but leave it out of comparisons, untick it instead.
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
