import { useMemo, useState } from 'react'
import { DEAL_STAGES, TEAM, TRIGGERS, VERTICALS, archByKey, companyById, contactsOf, stageLabel, tLabel, vLabel, vShort } from '../data'
import { DAY, bandOf, fmtAge, fmtDate, fmtDateY, fmtL } from '../engine/rules'
import { moveDeal, useDesk, useEngine } from '../store'
import type { Band, Deal, DealStage, Trigger, Vertical, WfStatus } from '../types'
import { BandTag, Drawer, I, KV, Label, ScoreCell } from '../ui/bits'

interface Rec {
  id: string; companyId: string; company: string; vertical: Vertical; trigger: Trigger; city: string; state: string
  score: number; band: Band; t: number; status: WfStatus; owner: string | null; live: boolean
  briefed: boolean; found: number; verified: number; firstTouchH: number | null; delivered: boolean
}

function useRecs(): Rec[] {
  const hist = useDesk((s) => s.hist)
  const wf = useDesk((s) => s.wf)
  const cfg = useDesk((s) => s.cfg)
  const signals = useEngine((s) => s.signals)
  return useMemo(() => {
    const a: Rec[] = hist.map((h) => ({ id: h.id, companyId: h.companyId, company: h.company, vertical: h.vertical, trigger: h.trigger, city: h.city, state: h.state, score: h.score, band: bandOf(h.score, cfg), t: h.detectedAt, status: h.status, owner: h.owner, live: false, briefed: h.briefOpened, found: h.contactsFound, verified: h.contactsVerified, firstTouchH: h.firstTouchH, delivered: h.score >= cfg.minDeliver }))
    const b: Rec[] = Object.values(signals).filter((s) => s.phase === 'ready').map((s) => {
      const w = wf[s.id]
      return { id: s.id, companyId: s.companyId, company: companyById.get(s.companyId)!.name, vertical: s.vertical, trigger: s.trigger, city: s.city, state: s.state, score: s.score, band: s.band, t: s.detectedAt, status: w?.status ?? 'new', owner: w?.owner ?? null, live: true, briefed: !!(w?.briefSentAt ?? s.autoBriefAt), found: s.requested, verified: s.contactIds.length, firstTouchH: w?.touched ? (w.touched - s.detectedAt) / 3_600_000 : null, delivered: s.delivered }
    })
    return [...b, ...a].sort((x, y) => y.t - x.t)
  }, [hist, wf, cfg, signals])
}

/** account temperature: hottest recent signal, losing half a point a day */
const heatOf = (recs: Rec[], now: number) => Math.max(0, ...recs.map((r) => r.score - ((now - r.t) / DAY) * 0.5))

// ---------------- charts (hand-drawn SVG, no chart library) ----------------
const BANDS: Band[] = ['hot', 'warm', 'cold']

function WeeklyChart({ recs }: { recs: Rec[] }) {
  const now = Date.now()
  const weeks = Array.from({ length: 13 }, (_, i) => {
    const hi = now - (12 - i) * 7 * DAY
    const lo = hi - 7 * DAY
    const inW = recs.filter((r) => r.t > lo && r.t <= hi)
    return { lo, hot: inW.filter((r) => r.band === 'hot').length, warm: inW.filter((r) => r.band === 'warm').length, cold: inW.filter((r) => r.band === 'cold').length }
  })
  const top = Math.max(...weeks.map((w) => w.hot + w.warm + w.cold), 4)
  const max = Math.ceil((top * 1.18) / 5) * 5
  const W = 760, H = 216, pad = { l: 26, r: 6, t: 8, b: 22 }
  const bw = (W - pad.l - pad.r) / 13
  const y = (n: number) => pad.t + (H - pad.t - pad.b) * (1 - n / max)
  const ticks = [0, Math.round(max / 2), max]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart">
      {ticks.map((t) => (<g key={t}><line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="grid" /><text x={pad.l - 6} y={y(t) + 3} className="ax" textAnchor="end">{t}</text></g>))}
      {weeks.map((w, i) => {
        let acc = 0
        const x = pad.l + i * bw + 3
        return (
          <g key={i}>
            {(['cold', 'warm', 'hot'] as Band[]).map((b) => {
              const n = w[b]; const y1 = y(acc + n); const h = y(acc) - y1; acc += n
              return n ? <rect key={b} x={x} y={y1} width={bw - 6} height={Math.max(0, h - 1)} className={`f-${b}`}><title>{`${fmtDate(w.lo)} · ${n} ${b}`}</title></rect> : null
            })}
            {i % 2 === 0 && <text x={x + (bw - 6) / 2} y={H - 6} className="ax" textAnchor="middle">{fmtDate(w.lo + DAY)}</text>}
            {i === 12 && <text x={x + (bw - 6) / 2} y={y(acc) - 4} className="ax strong" textAnchor="middle">this wk</text>}
          </g>
        )
      })}
    </svg>
  )
}

function SplitBars({ rows }: { rows: { label: string; hot: number; warm: number; cold: number }[] }) {
  const max = Math.max(...rows.map((r) => r.hot + r.warm + r.cold), 1)
  return (
    <div className="hbars">
      {rows.map((r) => {
        const tot = r.hot + r.warm + r.cold
        return (
          <div key={r.label} className="hbar">
            <span className="hl">{r.label}</span>
            <span className="ht">{BANDS.map((b) => (r[b] ? <i key={b} className={`f-${b}`} style={{ width: `${(r[b] / max) * 100}%` }} title={`${r[b]} ${b}`} /> : null))}</span>
            <b className="mono">{tot}</b>
          </div>
        )
      })}
    </div>
  )
}

function FunnelChart({ steps }: { steps: { label: string; n: number }[] }) {
  const max = steps[0].n || 1
  return (
    <div className="cfunnel">
      {steps.map((s, i) => (
        <div key={s.label} className="cfrow">
          <span className="hl">{s.label}</span>
          <span className="cft"><i style={{ width: `${(s.n / max) * 100}%` }} /></span>
          <b className="mono">{s.n}</b>
          <span className="cfp mono">{i === 0 ? '' : `${steps[i - 1].n ? Math.round((s.n / steps[i - 1].n) * 100) : 0}%`}</span>
        </div>
      ))}
    </div>
  )
}

function Histogram({ recs, hot, warm }: { recs: Rec[]; hot: number; warm: number }) {
  const buckets = Array.from({ length: 20 }, (_, i) => recs.filter((r) => r.score >= i * 5 && r.score < i * 5 + 5 + (i === 19 ? 1 : 0)).length)
  const max = Math.max(...buckets, 1)
  const W = 760, H = 180, pad = { l: 8, r: 8, t: 26, b: 20 }
  const bw = (W - pad.l - pad.r) / 20
  const x = (score: number) => pad.l + (score / 100) * (W - pad.l - pad.r)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart">
      {buckets.map((n, i) => {
        const h = ((H - pad.t - pad.b) * n) / max
        const mid = i * 5 + 2.5
        return <rect key={i} x={pad.l + i * bw + 1.5} y={H - pad.b - h} width={bw - 3} height={h} className={`f-${mid >= hot ? 'hot' : mid >= warm ? 'warm' : 'cold'}`}><title>{`${i * 5}–${i * 5 + 4}: ${n}`}</title></rect>
      })}
      {[[warm, 'warm'], [hot, 'hot']].map(([v, l]) => (<g key={l as string}><line x1={x(v as number)} x2={x(v as number)} y1={6} y2={H - pad.b} className="thr" /><text x={x(v as number) + 5} y={14} className="ax strong">{l} ≥ {v}</text></g>))}
      {[0, 25, 50, 75, 100].map((t) => (<text key={t} x={x(t)} y={H - 5} className="ax" textAnchor={t === 0 ? 'start' : t === 100 ? 'end' : 'middle'}>{t}</text>))}
      <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} className="base" />
    </svg>
  )
}

const Kpi = ({ k, v, sub, tone }: { k: string; v: React.ReactNode; sub?: React.ReactNode; tone?: Band }) => (
  <div className={`kpi${tone ? ` b-${tone}` : ''}`}><span>{k}</span><b>{v}</b>{sub && <em>{sub}</em>}</div>
)
const Card = ({ title, meta, children, span = 1 }: { title: string; meta?: string; children: React.ReactNode; span?: number }) => (
  <section className="card" style={{ gridColumn: `span ${span}` }}><Label right={meta}>{title}</Label>{children}</section>
)
const median = (a: number[]) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] }

// ---------------- overview ----------------
function Overview({ recs }: { recs: Rec[] }) {
  const deals = useDesk((s) => s.deals)
  const accounts = useDesk((s) => s.accounts)
  const cfg = useDesk((s) => s.cfg)
  const now = Date.now()
  const last30 = recs.filter((r) => now - r.t <= 30 * DAY)
  const prev30 = recs.filter((r) => now - r.t > 30 * DAY && now - r.t <= 60 * DAY)
  const n = (b: Band) => recs.filter((r) => r.band === b).length
  const open = deals.filter((d) => d.stage !== 'won' && d.stage !== 'lost')
  const won = deals.filter((d) => d.stage === 'won')
  const sum = (d: Deal[]) => d.reduce((a, x) => a + x.amountL, 0)
  const delivered = recs.filter((r) => r.delivered)
  const claimed = recs.filter((r) => r.status === 'claimed' || r.status === 'converted')
  const withDeal = new Set(deals.map((d) => d.signalId)).size
  const touch = median(recs.filter((r) => r.firstTouchH != null).map((r) => r.firstTouchH!))
  const found = recs.reduce((a, r) => a + r.found, 0)
  const verified = recs.reduce((a, r) => a + r.verified, 0)
  const by = <K extends string>(keys: { key: K; label: string }[], f: (r: Rec) => K) => keys.map((k) => ({ label: k.label, hot: recs.filter((r) => f(r) === k.key && r.band === 'hot').length, warm: recs.filter((r) => f(r) === k.key && r.band === 'warm').length, cold: recs.filter((r) => f(r) === k.key && r.band === 'cold').length }))
  const states = [...new Set(recs.map((r) => r.state))].map((s) => ({ key: s, label: s })).map((k) => ({ k, n: recs.filter((r) => r.state === k.key).length })).sort((a, b) => b.n - a.n).slice(0, 7).map((x) => x.k)
  const delta = prev30.length ? Math.round(((last30.length - prev30.length) / prev30.length) * 100) : 0
  const stageRows = DEAL_STAGES.filter((s) => s.key !== 'lost').map((s) => ({ ...s, n: deals.filter((d) => d.stage === s.key).length, v: sum(deals.filter((d) => d.stage === s.key)) }))
  const maxV = Math.max(...stageRows.map((s) => s.v), 1)
  const live = recs.filter((r) => r.live).length

  return (
    <div className="ov">
      <div className="kpis">
        <Kpi k="Signals stored · 90 d" v={recs.length} sub={<>{last30.length} in last 30 d · <i className={delta >= 0 ? 'up' : 'down'}>{delta >= 0 ? '+' : ''}{delta}%</i> vs prior 30{live ? ` · ${live} from today’s scan` : ''}</>} />
        <Kpi k="Hot" v={n('hot')} sub={`score ≥ ${cfg.hot}`} tone="hot" />
        <Kpi k="Warm" v={n('warm')} sub={`${cfg.warm}–${cfg.hot - 1}`} tone="warm" />
        <Kpi k="Cold" v={n('cold')} sub={`under ${cfg.warm} · stored, not sent`} tone="cold" />
        <Kpi k="Open pipeline" v={fmtL(sum(open))} sub={`${open.length} opportunities · ${Object.keys(accounts).length} accounts`} />
        <Kpi k="Won from signals" v={fmtL(sum(won))} sub={`${won.length} deals · ${delivered.length ? Math.round((withDeal / delivered.length) * 100) : 0}% of delivered signals became a deal`} />
      </div>

      <div className="cards">
        <Card title="Signals per week by intent band" meta="13 weeks" span={2}><WeeklyChart recs={recs} /><Legend /></Card>
        <Card title="Signal to revenue funnel" meta="step conversion">
          <FunnelChart steps={[{ label: 'Detected', n: recs.length }, { label: 'Delivered to sales', n: delivered.length }, { label: 'Brief opened', n: delivered.filter((r) => r.briefed).length }, { label: 'Claimed by a rep', n: claimed.length }, { label: 'Opportunity', n: withDeal }, { label: 'Won', n: won.length }]} />
        </Card>
        <Card title="By signal type"><SplitBars rows={by(TRIGGERS, (r) => r.trigger)} /></Card>
        <Card title="By vertical"><SplitBars rows={by(VERTICALS, (r) => r.vertical)} /></Card>
        <Card title="By state" meta="top 7"><SplitBars rows={by(states, (r) => r.state)} /></Card>
        <Card title="Score distribution" meta="where the thresholds cut" span={2}><Histogram recs={recs} hot={cfg.hot} warm={cfg.warm} /></Card>
        <Card title="Pipeline by stage" meta="₹ value">
          <div className="hbars wide">{stageRows.map((s) => (<div key={s.key} className="hbar"><span className="hl">{s.label}</span><span className="ht"><i className={s.key === 'won' ? 'f-ok' : 'f-ink'} style={{ width: `${(s.v / maxV) * 100}%` }} /></span><b className="mono">{s.v ? fmtL(s.v) : '—'}</b></div>))}</div>
        </Card>
        <Card title="Engine quality" meta="90 d">
          <KV rows={[['Contacts requested', found], ['Returned with email', `${verified} · ${found ? Math.round((verified / found) * 100) : 0}%`], ['Median time to first touch', `${Math.round(touch)} h`], ['Briefs opened', `${delivered.length ? Math.round((delivered.filter((r) => r.briefed).length / delivered.length) * 100) : 0}% of delivered`], ['Dismissed by reps', `${recs.length ? Math.round((recs.filter((r) => r.status === 'dismissed').length / recs.length) * 100) : 0}%`]]} />
        </Card>
        <Card title="By owner" meta="claimed · open ₹ · won ₹" span={2}>
          <table className="tbl mini"><tbody>
            {TEAM.map((u) => { const d = deals.filter((x) => x.owner === u.name); return (<tr key={u.id}><td><span className="av sm">{u.initials}</span> <b>{u.name}</b><span className="sub">{u.role}</span></td><td className="mono">{recs.filter((r) => r.owner === u.name).length} signals</td><td className="mono">{fmtL(sum(d.filter((x) => x.stage !== 'won' && x.stage !== 'lost')))}</td><td className="mono ok">{sum(d.filter((x) => x.stage === 'won')) ? fmtL(sum(d.filter((x) => x.stage === 'won'))) : '—'}</td></tr>) })}
          </tbody></table>
        </Card>
      </div>
    </div>
  )
}
const Legend = () => (<div className="legend">{BANDS.map((b) => (<span key={b}><i className={`f-${b}`} />{b}</span>))}</div>)

// ---------------- companies ----------------
function Companies({ recs, onOpen }: { recs: Rec[]; onOpen: (id: string) => void }) {
  const accounts = useDesk((s) => s.accounts)
  const deals = useDesk((s) => s.deals)
  const cfg = useDesk((s) => s.cfg)
  const [band, setBand] = useState<'all' | Band>('all')
  const now = Date.now()
  const rows = Object.entries(accounts).map(([id, a]) => {
    const co = companyById.get(id)!
    const r = recs.filter((x) => x.companyId === id)
    const heat = Math.round(heatOf(r, now))
    const d = deals.filter((x) => x.companyId === id && x.stage !== 'won' && x.stage !== 'lost')
    return { id, co, a, r, heat, band: bandOf(heat, cfg), open: d.reduce((s, x) => s + x.amountL, 0), last: r[0]?.t ?? a.addedAt }
  }).filter((x) => band === 'all' || x.band === band).sort((a, b) => b.heat - a.heat)
  return (
    <>
      <div className="filters">
        <div className="seg">{(['all', 'hot', 'warm', 'cold'] as const).map((b) => (<button key={b} className={band === b ? 'on' : ''} onClick={() => setBand(b)}>{b}</button>))}</div>
        <span className="note">Temperature is the hottest signal on the account, cooling by half a point a day.</span>
        <span className="grow" /><span className="mono dim">{rows.length} accounts</span>
      </div>
      <div className="tblwrap">
        <table className="tbl">
          <thead><tr><th style={{ width: 92 }}>Heat</th><th style={{ width: 70 }}>Intent</th><th>Company</th><th>Vertical</th><th>Signals</th><th>Last signal</th><th>Open pipeline</th><th>Owner</th></tr></thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.id} onClick={() => onOpen(x.id)}>
                <td><ScoreCell score={x.heat} band={x.band} /></td><td><BandTag band={x.band} /></td>
                <td><b>{x.co.name}</b><span className="sub">{x.co.city}, {x.co.state}</span></td>
                <td>{vLabel(x.co.v)}</td>
                <td><span className="dots">{x.r.slice(0, 8).reverse().map((r) => (<i key={r.id} className={`f-${r.band}`} title={`${r.score} · ${tLabel(r.trigger)}`} />))}</span><span className="mono dim"> {x.r.length}</span></td>
                <td className="mono">{fmtAge(x.last)} ago</td>
                <td className="mono">{x.open ? fmtL(x.open) : '—'}</td>
                <td>{x.a.owner ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function CompanyPanel({ id, recs, onClose }: { id: string; recs: Rec[]; onClose: () => void }) {
  const co = companyById.get(id)!
  const deals = useDesk((s) => s.deals).filter((d) => d.companyId === id)
  const acts = useDesk((s) => s.acts).filter((a) => a.companyId === id)
  const cfg = useDesk((s) => s.cfg)
  const r = recs.filter((x) => x.companyId === id)
  const heat = Math.round(heatOf(r, Date.now()))
  const band = bandOf(heat, cfg)
  const people = contactsOf(id)
  const timeline = [...acts.map((a) => ({ t: a.t, who: a.actor, text: a.text, kind: a.type })), ...r.map((x) => ({ t: x.t, who: 'Engine', text: `Signal detected · ${tLabel(x.trigger)} · score ${x.score} (${x.band})`, kind: 'signal' }))].sort((a, b) => b.t - a.t)
  return (
    <>
      <div className="sheet-h"><span>Account record</span><span>CRM</span></div>
      <header className="dr-h">
        <div><span className="eyebrow">Company record · {vLabel(co.v)}</span><h2>{co.name}</h2><p className="dr-sub">{co.sub ?? vLabel(co.v)} · {co.city}, {co.state}</p></div>
        <div className={`bigscore b-${band}`}><b>{heat}</b><BandTag band={band} solid /></div>
        <button className="ibtn dr-x" onClick={onClose} aria-label="Close">{I.x}</button>
      </header>
      <div className="dr-body">
        {co.blurb && <section><Label right={co.domain}>About</Label><p>{co.blurb}</p><KV rows={[['Employees', co.emp], ['Revenue band', co.rev], ['Founded', co.founded]]} /></section>}
        <section>
          <Label right={`${r.length} stored`}>Intent history</Label>
          <table className="tbl mini"><tbody>{r.map((x) => (<tr key={x.id}><td className="mono">{fmtDateY(x.t)}</td><td>{tLabel(x.trigger)}</td><td><ScoreCell score={x.score} band={x.band} /></td><td><BandTag band={x.band} /></td><td><span className={`st st-${x.status}`}>{x.status}</span></td></tr>))}</tbody></table>
        </section>
        {deals.length > 0 && <section><Label>Opportunities</Label><table className="tbl mini"><tbody>{deals.map((d) => (<tr key={d.id}><td><b>{d.name}</b></td><td>{stageLabel(d.stage)}</td><td className="mono">{fmtL(d.amountL)}</td><td>{d.owner}</td></tr>))}</tbody></table></section>}
        {people.length > 0 && <section><Label right={`${people.length} in buyer’s group`}>Contacts</Label><table className="tbl mini"><tbody>{people.map((p) => (<tr key={p.id}><td><b>{p.name}</b><span className="sub">{p.title}</span></td><td>{archByKey.get(p.arch)!.label}</td><td className="mono">{p.email ?? '—'}</td><td><span className={`es es-${p.emailStatus.replace(' ', '-')}`}><i>{p.emailStatus}</i></span></td></tr>))}</tbody></table></section>}
        <section><Label right="newest first">Timeline</Label><ul className="tl">{timeline.map((a, i) => (<li key={i} className={`k-${a.kind}`}><span className="mono">{fmtDateY(a.t)}</span><b>{a.who}</b><span>{a.text}</span></li>))}</ul></section>
      </div>
    </>
  )
}

// ---------------- contacts ----------------
function Contacts({ onOpen }: { onOpen: (id: string) => void }) {
  const accounts = useDesk((s) => s.accounts)
  const acts = useDesk((s) => s.acts)
  const [q, setQ] = useState('')
  const rows = Object.keys(accounts).flatMap((id) => contactsOf(id)).filter((p) => !q || `${p.name} ${p.title} ${companyById.get(p.companyId)!.name}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <div className="filters"><input className="search" placeholder="Search name, title, company" value={q} onChange={(e) => setQ(e.target.value)} /><span className="note">Contacts arrive when an account is pushed from the sales desk.</span><span className="grow" /><span className="mono dim">{rows.length} contacts</span></div>
      <div className="tblwrap">
        <table className="tbl">
          <thead><tr><th>Name</th><th>Company</th><th>Buyer’s group role</th><th>Email</th><th>Status</th><th>Phone</th><th>Last touch</th></tr></thead>
          <tbody>{rows.map((p) => { const last = acts.filter((a) => a.contactId === p.id).sort((a, b) => b.t - a.t)[0]; return (
            <tr key={p.id} onClick={() => onOpen(p.companyId)}>
              <td><b>{p.name}</b><span className="sub">{p.title}</span></td><td>{companyById.get(p.companyId)!.name}</td><td>{archByKey.get(p.arch)!.label}</td>
              <td className="mono">{p.email ?? '—'}</td><td><span className={`es es-${p.emailStatus.replace(' ', '-')}`}><i>{p.emailStatus} · {p.confidence}%</i></span></td><td className="mono">{p.phone ?? '—'}</td><td className="mono">{last ? `${last.type} · ${fmtAge(last.t)} ago` : '—'}</td>
            </tr>) })}</tbody>
        </table>
        {rows.length === 0 && <div className="empty"><b>No contacts yet.</b><span>Push a signal to the CRM from the sales desk and its buyer’s group lands here.</span></div>}
      </div>
    </>
  )
}

// ---------------- deals board ----------------
function Deals({ onOpen }: { onOpen: (id: string) => void }) {
  const deals = useDesk((s) => s.deals)
  const [drag, setDrag] = useState<string | null>(null)
  const [over, setOver] = useState<DealStage | null>(null)
  return (
    <div className="board">
      {DEAL_STAGES.map((st) => {
        const col = deals.filter((d) => d.stage === st.key).sort((a, b) => b.createdAt - a.createdAt)
        return (
          <div key={st.key} className={`col c-${st.key}${over === st.key ? ' over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(st.key) }} onDragLeave={() => setOver(null)} onDrop={(e) => { e.preventDefault(); const id = drag ?? e.dataTransfer.getData('text/plain'); if (id) moveDeal(id, st.key); setDrag(null); setOver(null) }}>
            <header><b>{st.label}</b><span className="mono">{col.length}</span><em className="mono">{col.length ? fmtL(col.reduce((a, d) => a + d.amountL, 0)) : '—'}</em></header>
            <div className="colbody">
              {col.map((d) => (
                <article key={d.id} className={`deal${drag === d.id ? ' dragging' : ''}`} draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', d.id); e.dataTransfer.effectAllowed = 'move'; setDrag(d.id) }} onDragEnd={() => setDrag(null)} onClick={() => onOpen(d.companyId)}>
                  <b>{d.name}</b>
                  <span className="sub">{d.company}</span>
                  <footer><span className="mono">{fmtL(d.amountL)}</span><span className="vtag">{vShort(d.vertical)}</span><span className="grow" /><span className="mono dim">{st.key === 'won' || st.key === 'lost' ? fmtDate(d.closeAt) : fmtAge(d.createdAt)}</span></footer>
                  <select className="mv" aria-label="Move to stage" value={d.stage} onClick={(e) => e.stopPropagation()} onChange={(e) => moveDeal(d.id, e.target.value as DealStage)}>
                    {DEAL_STAGES.map((x) => (<option key={x.key} value={x.key}>{x.key === d.stage ? `Stage: ${x.label}` : `Move to ${x.label}`}</option>))}
                  </select>
                </article>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ---------------- intent log ----------------
function IntentLog({ recs, onOpen }: { recs: Rec[]; onOpen: (id: string) => void }) {
  const [band, setBand] = useState<'all' | Band>('all')
  const [st, setSt] = useState('all')
  const rows = recs.filter((r) => (band === 'all' || r.band === band) && (st === 'all' || r.status === st))
  return (
    <>
      <div className="filters">
        <div className="seg">{(['all', 'hot', 'warm', 'cold'] as const).map((b) => (<button key={b} className={band === b ? 'on' : ''} onClick={() => setBand(b)}>{b}<i>{b === 'all' ? recs.length : recs.filter((r) => r.band === b).length}</i></button>))}</div>
        <select value={st} onChange={(e) => setSt(e.target.value)}><option value="all">All statuses</option><option value="new">New</option><option value="claimed">Claimed</option><option value="converted">Converted</option><option value="dismissed">Dismissed</option></select>
        <span className="note">Every signal the engine has scored, including cold ones that were never sent.</span><span className="grow" /><span className="mono dim">{rows.length} records</span>
      </div>
      <div className="tblwrap">
        <table className="tbl">
          <thead><tr><th style={{ width: 104 }}>Detected</th><th style={{ width: 92 }}>Score</th><th style={{ width: 70 }}>Intent</th><th>Company</th><th>Signal type</th><th>Location</th><th>Delivered</th><th>Contacts</th><th>Status</th><th>Owner</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} className={r.live ? 'fresh' : ''} onClick={() => onOpen(r.companyId)}>
              <td className="mono">{r.live ? <span className="livetag">today</span> : fmtDateY(r.t)}</td><td><ScoreCell score={r.score} band={r.band} /></td><td><BandTag band={r.band} /></td>
              <td><b>{r.company}</b><span className="sub">{vShort(r.vertical)}</span></td><td>{tLabel(r.trigger)}</td><td>{r.city}, {r.state}</td>
              <td>{r.delivered ? (r.briefed ? 'brief opened' : 'sent') : <span className="dim">stored only</span>}</td><td className="mono">{r.verified}<span className="dim">/{r.found}</span></td>
              <td><span className={`st st-${r.status}`}>{r.status}</span></td><td>{r.owner ?? '—'}</td>
            </tr>))}</tbody>
        </table>
      </div>
    </>
  )
}

// ---------------- shell ----------------
const TABS = [['overview', 'Overview'], ['companies', 'Companies'], ['contacts', 'Contacts'], ['deals', 'Deals'], ['intent', 'Intent log']] as const

export function Crm({ sub }: { sub: string }) {
  const tab = TABS.some((t) => t[0] === sub) ? sub : 'overview'
  const recs = useRecs()
  const deals = useDesk((s) => s.deals)
  const accounts = useDesk((s) => s.accounts)
  const [open, setOpen] = useState<string | null>(null)
  const counts: Record<string, number> = { companies: Object.keys(accounts).length, contacts: Object.keys(accounts).flatMap((id) => contactsOf(id)).length, deals: deals.length, intent: recs.length }
  return (
    <div className="crm">
      <nav className="crm-nav">
        <span className="eyebrow">CRM · Rex Edge</span>
        {TABS.map(([k, l]) => (<a key={k} href={`#/crm/${k}`} className={tab === k ? 'on' : ''}>{l}{counts[k] != null && <i className="mono">{counts[k]}</i>}</a>))}
        <p className="note">A stand-in for HubSpot, Zoho, Salesforce or Pipedrive. In production the same payload goes to the client’s own CRM.</p>
      </nav>
      <div className="crm-main">
        <div className="crm-h"><h1>{TABS.find((t) => t[0] === tab)![1]}</h1></div>
        {tab === 'overview' && <Overview recs={recs} />}
        {tab === 'companies' && <Companies recs={recs} onOpen={setOpen} />}
        {tab === 'contacts' && <Contacts onOpen={setOpen} />}
        {tab === 'deals' && <Deals onOpen={setOpen} />}
        {tab === 'intent' && <IntentLog recs={recs} onOpen={setOpen} />}
      </div>
      <Drawer open={!!open} onClose={() => setOpen(null)} width={660}>{open && <CompanyPanel id={open} recs={recs} onClose={() => setOpen(null)} />}</Drawer>
    </div>
  )
}
