'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageHead, Card, Kpi, Seg, Chart, Empty, Modal } from '@pillar/core/ui';
import { F, api, toCSV, download, signed } from '@pillar/core/fmt';
import { useDateFormat } from '@pillar/core/date-format';

const today = () => new Date().toISOString().slice(0, 10);
/** @typedef {import('@/lib/types').Rate} Rate */
/** @param {{ data: { rates: Rate[] } }} props */
export default function Rates({ data }) {
  const df = useDateFormat();
  const router = useRouter();
  const [rates, setRates] = useState(data.rates);
  const [span, setSpan] = useState('90');
  const [form, setForm] = useState(
    /** @type {{ day: string, usd_jmd: number | string }} */ ({
      day: today(),
      usd_jmd: rates.at(-1)?.usd_jmd ?? 157,
    }),
  );
  // The import box's text, or null while it is closed.
  const [paste, setPaste] = useState(/** @type {string | null} */ (null));
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const shown = span === 'all' ? rates : rates.slice(-Number(span));
  const last = rates.at(-1),
    first = shown[0];
  const vals = shown.map((r) => r.usd_jmd);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  const chg = last && first ? (last.usd_jmd - first.usd_jmd) / first.usd_jmd : 0;
  // 20-day moving average to smooth daily noise.
  const ma = shown.map((_, i) => {
    const w = shown.slice(Math.max(0, i - 19), i + 1);
    return w.reduce((a, r) => a + r.usd_jmd, 0) / w.length;
  });

  /** @param {import('react').FormEvent} e */
  async function add(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const r = await api('/api/rates', { body: form });
      setRates(r.rates);
      setMsg('Rate saved.');
      router.refresh();
    } catch (e) {
      setErr(/** @type {Error} */ (e).message);
    }
  }
  /** @param {import('react').FormEvent} e */
  async function importPaste(e) {
    // The import form is only on screen while the box is open.
    const text = /** @type {string} */ (paste);
    e.preventDefault();
    setErr('');
    setMsg('');
    const rows = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .filter((l) => !/^date|^day/i.test(l))
      .map((l) => {
        const [day, v] = l.split(/[,\t;]+/);
        return { day: day?.trim(), usd_jmd: Number(v) };
      });
    if (!rows.length) return setErr('Paste at least one line like 2026-12-01, 157.40');
    try {
      const r = await api('/api/rates', { body: { rows, source: 'Imported by you' } });
      setRates(r.rates);
      setPaste(null);
      setMsg(`${r.saved} rates imported.`);
      router.refresh();
    } catch (e) {
      setErr(/** @type {Error} */ (e).message);
    }
  }
  /** @param {number} id */
  async function remove(id) {
    try {
      await api(`/api/rates/${id}`, { method: 'DELETE', body: {} });
      setRates((xs) => xs.filter((x) => x.id !== id));
      router.refresh();
    } catch (e) {
      setErr(/** @type {Error} */ (e).message);
    }
  }
  return (
    <>
      <PageHead title="JMD/USD rate log" sub="Scenarios set to 'latest' use the newest rate here.">
        <button
          className="btn ghost"
          onClick={() =>
            download(
              'usd-jmd-rates.csv',
              toCSV([
                ['Date', 'J$ per US$1', 'Source'],
                ...rates.map((r) => [r.day, r.usd_jmd, r.source]),
              ]),
              'text/csv',
            )
          }
        >
          Download CSV
        </button>
        <button
          className="btn ghost"
          onClick={() => {
            setErr('');
            setPaste('');
          }}
        >
          Paste a list
        </button>
      </PageHead>
      <div className="grid g4">
        <Kpi
          label="Latest"
          value={last ? `J$${last.usd_jmd.toFixed(2)}` : '—'}
          note={last ? F.d(last.day, df) : 'No rates yet'}
        />
        <Kpi
          label={`Change over ${span === 'all' ? 'all ' : 'last '}${shown.length} entr${shown.length === 1 ? 'y' : 'ies'}`}
          value={F.p(chg, 2)}
          note={chg > 0 ? 'JMD weaker' : chg < 0 ? 'JMD stronger' : 'Flat'}
          tone={chg > 0 ? 'warn' : 'ok'}
        />
        <Kpi
          label="Average"
          value={`J$${avg.toFixed(2)}`}
          note={`over ${vals.length} entr${vals.length === 1 ? 'y' : 'ies'}`}
        />
        <Kpi
          label="Range"
          value={
            vals.length ? `${Math.min(...vals).toFixed(2)}–${Math.max(...vals).toFixed(2)}` : '—'
          }
          note="lowest to highest"
        />
      </div>
      <div className="grid rates" style={{ marginTop: 16 }}>
        <Card
          title="Rate history"
          right={
            <Seg
              options={[
                ['30', '30'],
                ['90', '90'],
                ['all', 'All'],
              ]}
              value={span}
              onChange={setSpan}
            />
          }
        >
          {shown.length > 1 ? (
            <Chart
              kind="line"
              labels={shown.map((r) => r.day.slice(5))}
              yMin={Math.floor(Math.min(...vals) - 1)}
              yMax={Math.ceil(Math.max(...vals) + 1)}
              yFmt={(v) => v.toFixed(0)}
              series={[
                { name: 'J$ per US$1', color: '#047857', data: vals, area: true },
                { name: '20-entry average', color: '#94a3b8', data: ma, dash: true, w: 2 },
              ]}
            />
          ) : (
            <Empty title="Not enough rates">Add two or more to see a chart.</Empty>
          )}
          <p className="note">
            Sample rates are fictional and only drift around a plausible level.
          </p>
        </Card>
        <Card title="Add or correct a rate">
          <form className="stack" onSubmit={add}>
            <label className="f">Date</label>
            <input
              type="date"
              value={form.day}
              max={today()}
              onChange={(e) => setForm({ ...form, day: e.target.value })}
              required
            />
            <label className="f">J$ per US$1</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={form.usd_jmd}
              onChange={(e) => setForm({ ...form, usd_jmd: e.target.value })}
              required
            />
            <p className="note">A date that already has a rate gets replaced.</p>
            {err && !paste && <div className="err">{err}</div>}
            {msg && <div className="note ok">{msg}</div>}
            <button className="btn">Save rate</button>
          </form>
        </Card>
      </div>
      <Card title="Entries" style={{ marginTop: 16 }}>
        <div className="tbl-wrap" style={{ maxHeight: 360, overflow: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>J$ per US$1</th>
                <th>Day change</th>
                <th>Source</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {[...rates]
                .reverse()
                .slice(0, 200)
                .map((r, i, arr) => {
                  const prev = arr[i + 1];
                  const d = prev ? Math.round((r.usd_jmd - prev.usd_jmd) * 100) / 100 : 0;
                  return (
                    <tr key={r.id}>
                      <td>{r.day}</td>
                      <td className="mono">{r.usd_jmd.toFixed(2)}</td>
                      <td
                        className="mono"
                        style={{ color: d > 0 ? '#b45309' : d < 0 ? '#047857' : undefined }}
                      >
                        {prev ? signed(d, 2) : ''}
                      </td>
                      <td className="note">{r.source}</td>
                      <td>
                        <button className="btn sm ghost" onClick={() => remove(r.id)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </Card>
      <Modal open={paste != null} onClose={() => setPaste(null)} title="Paste a list of rates">
        <form className="stack" onSubmit={importPaste}>
          <p className="note">
            One per line: date, rate. For example 2026-12-01, 157.40. Up to 2,000 lines.
          </p>
          <textarea
            rows={10}
            className="mono"
            value={paste || ''}
            onChange={(e) => setPaste(e.target.value)}
            autoFocus
          />
          {err && <div className="err">{err}</div>}
          <div className="row">
            <span className="sp" />
            <button className="btn">Import</button>
          </div>
        </form>
      </Modal>
    </>
  );
}
