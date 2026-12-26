import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CONTACTS, DEAL_STAGES, ME, TEAM, TRIGGERS, VERTICALS, archByKey, companyById, contactsOf, stageLabel, tLabel, vLabel } from '../data'
import { DAY, bandOf, fmtAge, fmtClock, fmtDate, fmtDateY, fmtL } from '../engine/rules'
import { addDeal, logActivity, moveDeal, useDesk, useEngine } from '../store'
import type { Band, Deal, DealStage, Trigger, Vertical, WfStatus } from '../types'
import { Avatar, BAND_LABEL, EmailStatus, I, Modal, Popover, Status } from '../ui/bits'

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

const BANDS: Band[] = ['hot', 'warm', 'cold']
const sum = (d: Deal[]) => d.reduce((a, x) => a + x.amountL, 0)
const isOpen = (d: Deal) => d.stage !== 'won' && d.stage !== 'lost'
const to = (id: string) => { window.location.hash = `#/crm/companies/${encodeURIComponent(id)}` }
const Intent = ({ b, n }: { b: Band; n?: number }) => <span className={`tag t-${b}`}>{BAND_LABEL[b]}{n != null && ` ${n}`}</span>
const StageTag = ({ s }: { s: DealStage }) => <span className={`tag s-${s}`}>{stageLabel(s)}</span>
const Owner = ({ name }: { name: string | null }) => (name ? <span className="own"><Avatar name={name} />{name}</span> : <span className="dim">Unassigned</span>)
const CoLink = ({ id }: { id: string }) => { const n = companyById.get(id)!.name; return <a className="own link" href={`#/crm/companies/${encodeURIComponent(id)}`}><Avatar name={n} co />{n}</a> }

// ---------------- dashboard ----------------
const Report = ({ title, sub, wide, children }: { title: string; sub?: string; wide?: boolean; children: ReactNode }) => (<section className={`report${wide ? ' wide' : ''}`}><h2>{title}</h2>{sub && <p>{sub}</p>}{children}</section>)
const Legend = ({ items }: { items: [string, string][] }) => <div className="legend">{items.map(([k, l]) => (<span key={k}><i className={`f-${k}`} />{l}</span>))}</div>
const bandLegend: [string, string][] = [['hot', 'Hot'], ['warm', 'Warm'], ['cold', 'Cold']]

function Weekly({ recs }: { recs: Rec[] }) {
  const now = Date.now()
  const weeks = Array.from({ length: 13 }, (_, i) => { const hi = now - (12 - i) * 7 * DAY; const inW = recs.filter((r) => r.t > hi - 7 * DAY && r.t <= hi); return { lo: hi - 7 * DAY, hot: inW.filter((r) => r.band === 'hot').length, warm: inW.filter((r) => r.band === 'warm').length, cold: inW.filter((r) => r.band === 'cold').length } })
  const max = Math.ceil(Math.max(...weeks.map((w) => w.hot + w.warm + w.cold), 4) / 5) * 5
  const y = (n: number) => 10 + 190 * (1 - n / max)
  return (
    <svg viewBox="0 0 700 226" className="chart" role="img" aria-label="Signals found each week, split by intent">
      {[0, max / 2, max].map((t) => (<g key={t}><line x1={30} x2={700} y1={y(t)} y2={y(t)} /><text x={24} y={y(t) + 4} textAnchor="end">{Math.round(t)}</text></g>))}
      {weeks.map((w, i) => { let acc = 0; const x = 36 + i * 51; return (<g key={i}>{(['cold', 'warm', 'hot'] as Band[]).map((b) => { const n = w[b]; const top = y(acc + n); const h = y(acc) - top; acc += n; return n ? <rect key={b} x={x} y={top} width={38} height={Math.max(1, h - 1)} className={`f-${b}`}><title>{`Week of ${fmtDate(w.lo)}: ${n} ${b}`}</title></rect> : null })}{i % 2 === 0 && <text x={x + 19} y={220} textAnchor="middle">{i === 12 ? 'This week' : fmtDate(w.lo + DAY)}</text>}</g>) })}
    </svg>
  )
}
function Donut({ rows }: { rows: { key: string; label: string; n: number }[] }) {
  const tot = rows.reduce((a, r) => a + r.n, 0) || 1
  let acc = 0
  const C = 2 * Math.PI * 58
  return (
    <div className="donut"><svg viewBox="0 0 160 160" role="img" aria-label="Signals by type">{rows.map((r, i) => { const f = r.n / tot; const el = <circle key={r.key} cx={80} cy={80} r={58} className={`c${i}`} strokeDasharray={`${Math.max(0, f * C - 1.5)} ${C}`} strokeDashoffset={-acc * C} transform="rotate(-90 80 80)"><title>{`${r.label}: ${r.n}`}</title></circle>; acc += f; return el })}<text x={80} y={86} textAnchor="middle">{tot}</text></svg>
      <ul>{rows.map((r, i) => (<li key={r.key}><i className={`c${i}`} />{r.label}<b>{Math.round((r.n / tot) * 100)}%</b></li>))}</ul></div>
  )
}
const Bars = ({ rows, fmt = String, pct }: { rows: { label: string; v: number; parts?: Record<Band, number> }[]; fmt?: (n: number) => string; pct?: boolean }) => {
  const max = Math.max(...rows.map((r) => r.v), 1)
  return <div className="bars">{rows.map((r, i) => (<div key={r.label}><span>{r.label}</span><div>{r.parts ? BANDS.map((b) => (r.parts![b] ? <i key={b} className={`f-${b}`} style={{ width: `${(r.parts![b] / max) * 100}%` }} title={`${r.parts![b]} ${b}`} /> : null)) : <i className="f-main" style={{ width: `${(r.v / max) * 100}%` }} />}</div><b>{fmt(r.v)}{pct && i > 0 && <small>{rows[i - 1].v ? Math.round((r.v / rows[i - 1].v) * 100) : 0}%</small>}</b></div>))}</div>
}
function Spread({ recs, hot, warm }: { recs: Rec[]; hot: number; warm: number }) {
  const b = Array.from({ length: 20 }, (_, i) => recs.filter((r) => Math.min(19, Math.floor(r.score / 5)) === i).length)
  const max = Math.max(...b, 1)
  return (
    <svg viewBox="0 0 700 200" className="chart" role="img" aria-label="How many signals got each score">
      {b.map((n, i) => { const h = (140 * n) / max; const m = i * 5 + 2.5; return <rect key={i} x={i * 35 + 2} y={170 - h} width={31} height={h} className={`f-${m >= hot ? 'hot' : m >= warm ? 'warm' : 'cold'}`}><title>{`Score ${i * 5} to ${i * 5 + 4}: ${n}`}</title></rect> })}
      <line x1={0} x2={700} y1={170} y2={170} />
      {([[warm, 'Warm from'], [hot, 'Hot from']] as [number, string][]).map(([v, l]) => (<g key={l}><line className="cut" x1={v * 7} x2={v * 7} y1={6} y2={170} /><text x={v * 7 + 6} y={16}>{l} {v}</text></g>))}
      {[0, 25, 50, 75, 100].map((t) => (<text key={t} x={t * 7} y={190} textAnchor={t === 0 ? 'start' : t === 100 ? 'end' : 'middle'}>{t}</text>))}
    </svg>
  )
}

function Dashboard({ recs }: { recs: Rec[] }) {
  const deals = useDesk((s) => s.deals)
  const cfg = useDesk((s) => s.cfg)
  const [by, setBy] = useState<'v' | 's'>('v')
  const delivered = recs.filter((r) => r.delivered)
  const claimed = recs.filter((r) => r.status === 'claimed' || r.status === 'converted').length
  const linked = new Set(deals.filter((d) => d.signalId).map((d) => d.signalId)).size
  const won = deals.filter((d) => d.stage === 'won')
  const touches = recs.filter((r) => r.firstTouchH != null).map((r) => r.firstTouchH!).sort((a, b) => a - b)
  const found = recs.reduce((a, r) => a + r.found, 0)
  const got = recs.reduce((a, r) => a + r.verified, 0)
  const split = (l: string, f: (r: Rec) => boolean) => { const x = recs.filter(f); const n = (b: Band) => x.filter((r) => r.band === b).length; return { label: l, v: x.length, parts: { hot: n('hot'), warm: n('warm'), cold: n('cold') } } }
  const states = [...new Set(recs.map((r) => r.state))].map((s) => split(s, (r) => r.state === s)).sort((a, b) => b.v - a.v).slice(0, 7)
  const pc = (a: number, b: number) => `${b ? Math.round((a / b) * 100) : 0}%`
  return (
    <div className="dash">
      <div className="kpis">
        <div><span>Signals, last 90 days</span><b>{recs.length}</b></div>
        {BANDS.map((b) => (<div key={b}><span>{BAND_LABEL[b]}</span><b>{recs.filter((r) => r.band === b).length}</b></div>))}
        <div><span>Open deals</span><b>{fmtL(sum(deals.filter(isOpen)))}</b></div><div><span>Won deals</span><b>{fmtL(sum(won))}</b></div>
      </div>
      <Report title="Signals found each week" sub="Last 13 weeks" wide><Legend items={bandLegend} /><Weekly recs={recs} /></Report>
      <Report title="Signals by type" sub="Last 90 days"><Donut rows={TRIGGERS.map((t) => ({ key: t.key, label: t.label, n: recs.filter((r) => r.trigger === t.key).length }))} /></Report>
      <Report title="From signal to won deal" sub="The small number is the share that moved on from the step before" wide><Bars pct rows={[{ label: 'Signals found', v: recs.length }, { label: 'Sent to sales', v: delivered.length }, { label: 'Brief opened', v: delivered.filter((r) => r.briefed).length }, { label: 'Claimed by a rep', v: claimed }, { label: 'Became a deal', v: linked }, { label: 'Won', v: won.length }]} /></Report>
      <Report title="Where signals come from"><select aria-label="Group by" value={by} onChange={(e) => setBy(e.target.value as 'v' | 's')}><option value="v">By customer type</option><option value="s">By state (top 7)</option></select><Bars rows={by === 'v' ? VERTICALS.map((v) => split(v.label, (r) => r.vertical === v.key)) : states} /><Legend items={bandLegend} /></Report>
      <Report title="Score distribution" sub="Where the hot and warm levels fall" wide><Spread recs={recs} hot={cfg.hot} warm={cfg.warm} /></Report>
      <Report title="Deal value by stage"><Bars fmt={(n) => (n ? fmtL(n) : '—')} rows={DEAL_STAGES.filter((s) => s.key !== 'lost').map((s) => ({ label: s.label, v: sum(deals.filter((d) => d.stage === s.key)) }))} /></Report>
      <Report title="Results by rep" wide><table className="hs"><thead><tr><th>Rep</th><th>Signals claimed</th><th>Open deals</th><th>Won</th></tr></thead><tbody>{TEAM.map((u) => { const d = deals.filter((x) => x.owner === u.name); return (<tr key={u.id}><td><Owner name={u.name} /></td><td>{recs.filter((r) => r.owner === u.name).length}</td><td>{fmtL(sum(d.filter(isOpen)))}</td><td>{fmtL(sum(d.filter((x) => x.stage === 'won')))}</td></tr>) })}</tbody></table></Report>
      <Report title="Engine quality" sub="Last 90 days"><dl className="props">{[['Contacts found with an email', pc(got, found)], ['Usual time to first contact', touches.length ? `${Math.round(touches[Math.floor(touches.length / 2)])} hours` : '—'], ['Briefs opened', pc(delivered.filter((r) => r.briefed).length, delivered.length)], ['Signals dismissed by reps', pc(recs.filter((r) => r.status === 'dismissed').length, recs.length)]].map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}</dl></Report>
    </div>
  )
}

// ---------------- list pages: one table for every object ----------------
interface Col<T> { key: string; label: string; cell: (r: T) => ReactNode; val: (r: T) => string | number; right?: boolean }
interface Filter<T> { key: string; label: string; options: [string, string][]; test: (r: T, v: string) => boolean }
interface ViewDef<T> { key: string; label: string; test: (r: T) => boolean }

function download(name: string, rows: (string | number)[][]) {
  // a leading =, +, - or @ would run as a formula when opened in a spreadsheet
  const q = (v: string | number) => `"${(typeof v === 'string' ? v.replace(/^([=+\-@])/, "'$1") : String(v)).replace(/"/g, '""')}"`
  const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' }))
  const a = document.createElement('a'); a.href = url; a.download = `${name}.csv`; a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function List<T extends { id: string }>({ obj, rows, cols, views, filters, first, onOpen, board, action }: { obj: string; rows: T[]; cols: Col<T>[]; views: ViewDef<T>[]; filters: Filter<T>[]; first: string; onOpen: (r: T) => void; board?: (rows: T[]) => ReactNode; action?: ReactNode }) {
  const [view, setView] = useState(views[0].key)
  const [q, setQ] = useState('')
  const [f, setF] = useState<Record<string, string>>({})
  const [openF, setOpenF] = useState('')
  const [sort, setSort] = useState<{ k: string; d: 1 | -1 }>({ k: first, d: -1 })
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [size, setSize] = useState(25)
  const [page, setPage] = useState(0)
  const [asBoard, setBoard] = useState(!!board)
  const list = rows.filter(views.find((v) => v.key === view)!.test).filter((r) => filters.every((x) => !f[x.key] || x.test(r, f[x.key]))).filter((r) => !q || cols.some((c) => String(c.val(r)).toLowerCase().includes(q.toLowerCase())))
  const sc = cols.find((c) => c.key === sort.k)!
  list.sort((a, b) => { const x = sc.val(a), y = sc.val(b); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * sort.d })
  const pages = Math.max(1, Math.ceil(list.length / size))
  const p = Math.min(page, pages - 1)
  const shown = list.slice(p * size, (p + 1) * size)
  const chosen = list.filter((r) => sel.has(r.id))
  const active = Object.values(f).some(Boolean) || !!q
  const allOn = shown.length > 0 && shown.every((r) => sel.has(r.id))
  const flip = (ids: string[], on: boolean) => setSel((o) => { const n = new Set(o); ids.forEach((i) => (on ? n.add(i) : n.delete(i))); return n })
  return (
    <>
      <div className="vtabs" role="group" aria-label="Views">{views.map((v) => (<button key={v.key} aria-pressed={view === v.key} onClick={() => { setView(v.key); setPage(0) }}>{v.label}{view === v.key && <em>{list.length}</em>}</button>))}</div>
      <div className="tools">
        <label className="hsearch"><input type="search" placeholder="Search" aria-label={`Search ${obj}`} value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} />{I.search}</label>
        {filters.map((x) => (
          <Popover key={x.key} className={f[x.key] ? 'set' : ''} label={f[x.key] ? `${x.label}: ${x.options.find((o) => o[0] === f[x.key])![1]}` : x.label} open={openF === x.key} setOpen={(o) => setOpenF(o ? x.key : '')}>
            {[['', 'Any'], ...x.options].map(([v, l]) => (<button key={v} className="pick" aria-pressed={(f[x.key] ?? '') === v} onClick={() => { setF({ ...f, [x.key]: v }); setOpenF(''); setPage(0) }}>{l}{(f[x.key] ?? '') === v && I.check}</button>))}
          </Popover>
        ))}
        {active && <button className="hlink" onClick={() => { setF({}); setQ('') }}>Clear</button>}
        <span className="grow" />
        {board && <div className="mode" role="group" aria-label="Layout"><button aria-pressed={asBoard} onClick={() => setBoard(true)}>Board</button><button aria-pressed={!asBoard} onClick={() => setBoard(false)}>Table</button></div>}
        <button className="hbtn" onClick={() => { const d = chosen.length ? chosen : list; download(obj.toLowerCase(), [cols.map((c) => c.label), ...d.map((r) => cols.map((c) => c.val(r)))]) }}>Export{chosen.length ? ` ${chosen.length} selected` : ''}</button>
        {action}
      </div>
      {asBoard && board ? board(list) : (
        <>
          <div className="hswrap"><table className="hs"><thead><tr><th className="ck"><input type="checkbox" aria-label="Select all on this page" checked={allOn} onChange={() => flip(shown.map((r) => r.id), !allOn)} /></th>{cols.map((c) => (<th key={c.key} className={c.right ? 'r' : ''} aria-sort={sort.k === c.key ? (sort.d === 1 ? 'ascending' : 'descending') : undefined}><button onClick={() => setSort({ k: c.key, d: sort.k === c.key ? (sort.d === 1 ? -1 : 1) : 1 })}>{c.label}<i>{sort.k === c.key ? (sort.d === 1 ? '↑' : '↓') : ''}</i></button></th>))}</tr></thead>
            <tbody>{shown.map((r) => (<tr key={r.id} className={sel.has(r.id) ? 'on' : ''} onClick={() => onOpen(r)}><td className="ck" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label="Select row" checked={sel.has(r.id)} onChange={() => flip([r.id], !sel.has(r.id))} /></td>{cols.map((c) => (<td key={c.key} className={c.right ? 'r' : ''}>{c.cell(r)}</td>))}</tr>))}</tbody></table>
            {!list.length && <div className="empty"><b>No {obj.toLowerCase()} match</b><span>Change the view or clear the filters.</span></div>}</div>
          <nav className="hpager" aria-label="Pages"><button disabled={p === 0} onClick={() => setPage(p - 1)}>{I.left}Prev</button>{Array.from({ length: pages }, (_, i) => (<button key={i} aria-current={i === p ? 'page' : undefined} onClick={() => setPage(i)}>{i + 1}</button>))}<button disabled={p === pages - 1} onClick={() => setPage(p + 1)}>Next{I.right}</button>
            <select aria-label="Rows per page" value={size} onChange={(e) => { setSize(+e.target.value); setPage(0) }}>{[25, 50, 100].map((n) => (<option key={n} value={n}>{n} per page</option>))}</select></nav>
        </>
      )}
    </>
  )
}

const owners: [string, string][] = TEAM.map((u) => [u.name, u.name])
const bandOpts: [string, string][] = [['hot', 'Hot'], ['warm', 'Warm'], ['cold', 'Cold']]
const vertOpts: [string, string][] = VERTICALS.map((v) => [v.key, v.label])

function Companies({ recs }: { recs: Rec[] }) {
  const accounts = useDesk((s) => s.accounts); const deals = useDesk((s) => s.deals); const cfg = useDesk((s) => s.cfg)
  const rows = useMemo(() => { const now = Date.now(); return Object.entries(accounts).map(([id, a]) => { const co = companyById.get(id)!; const r = recs.filter((x) => x.companyId === id); const heat = Math.round(heatOf(r, now)); return { id, co, owner: a.owner, heat, band: bandOf(heat, cfg), n: r.length, last: r[0]?.t ?? a.addedAt, open: sum(deals.filter((d) => d.companyId === id && isOpen(d))) } }) }, [accounts, recs, deals, cfg])
  type R = (typeof rows)[number]
  return <List<R> obj="Companies" rows={rows} first="heat" onOpen={(r) => to(r.id)}
    views={[{ key: 'all', label: 'All companies', test: () => true }, { key: 'my', label: 'My companies', test: (r) => r.owner === ME.name }, { key: 'hot', label: 'Hot companies', test: (r) => r.band === 'hot' }]}
    filters={[{ key: 'o', label: 'Company owner', options: owners, test: (r, v) => r.owner === v }, { key: 'b', label: 'Intent', options: bandOpts, test: (r, v) => r.band === v }, { key: 'v', label: 'Industry', options: vertOpts, test: (r, v) => r.co.v === v }]}
    cols={[{ key: 'name', label: 'Company name', cell: (r) => <CoLink id={r.id} />, val: (r) => r.co.name }, { key: 'heat', label: 'Intent', cell: (r) => <Intent b={r.band} n={r.heat} />, val: (r) => r.heat }, { key: 'owner', label: 'Company owner', cell: (r) => <Owner name={r.owner} />, val: (r) => r.owner ?? '' }, { key: 'ind', label: 'Industry', cell: (r) => vLabel(r.co.v), val: (r) => vLabel(r.co.v) }, { key: 'city', label: 'City', cell: (r) => r.co.city, val: (r) => r.co.city }, { key: 'n', label: 'Signals', cell: (r) => r.n, val: (r) => r.n, right: true }, { key: 'last', label: 'Last signal', cell: (r) => `${fmtAge(r.last)} ago`, val: (r) => r.last }, { key: 'open', label: 'Open deals', cell: (r) => (r.open ? fmtL(r.open) : '--'), val: (r) => r.open, right: true }]} />
}
function Contacts() {
  const accounts = useDesk((s) => s.accounts); const acts = useDesk((s) => s.acts)
  const rows = Object.keys(accounts).flatMap((id) => contactsOf(id)).map((c) => ({ ...c, owner: accounts[c.companyId].owner, touch: Math.max(0, ...acts.filter((a) => a.contactId === c.id).map((a) => a.t)) }))
  type R = (typeof rows)[number]
  return <List<R> obj="Contacts" rows={rows} first="touch" onOpen={(r) => to(r.companyId)}
    views={[{ key: 'all', label: 'All contacts', test: () => true }, { key: 'my', label: 'My contacts', test: (r) => r.owner === ME.name }, { key: 'ver', label: 'Verified email', test: (r) => r.emailStatus === 'verified' }]}
    filters={[{ key: 'o', label: 'Contact owner', options: owners, test: (r, v) => r.owner === v }, { key: 'e', label: 'Email status', options: [['verified', 'Verified'], ['catch-all', 'Unconfirmed'], ['not found', 'Not found']], test: (r, v) => r.emailStatus === v }]}
    cols={[{ key: 'name', label: 'Name', cell: (r) => <span className="own link"><Avatar name={r.name} />{r.name}</span>, val: (r) => r.name }, { key: 'title', label: 'Job title', cell: (r) => r.title, val: (r) => r.title }, { key: 'co', label: 'Primary company', cell: (r) => <CoLink id={r.companyId} />, val: (r) => companyById.get(r.companyId)!.name }, { key: 'email', label: 'Email', cell: (r) => (r.email ? <span className="own">{r.email} <EmailStatus s={r.emailStatus} /></span> : '--'), val: (r) => r.email ?? '' }, { key: 'phone', label: 'Phone number', cell: (r) => r.phone ?? '--', val: (r) => r.phone ?? '' }, { key: 'owner', label: 'Contact owner', cell: (r) => <Owner name={r.owner} />, val: (r) => r.owner ?? '' }, { key: 'touch', label: 'Last contacted', cell: (r) => (r.touch ? `${fmtAge(r.touch)} ago` : '--'), val: (r) => r.touch }]} />
}
function Signals({ recs }: { recs: Rec[] }) {
  return <List<Rec> obj="Signals" rows={recs} first="t" onOpen={(r) => to(r.companyId)}
    views={[{ key: 'all', label: 'All signals', test: () => true }, { key: 'hot', label: 'Hot', test: (r) => r.band === 'hot' }, { key: 'warm', label: 'Warm', test: (r) => r.band === 'warm' }, { key: 'cold', label: 'Cold, stored only', test: (r) => r.band === 'cold' }, { key: 'now', label: 'From the last scan', test: (r) => r.live }]}
    filters={[{ key: 'o', label: 'Owner', options: owners, test: (r, v) => r.owner === v }, { key: 's', label: 'Status', options: [['new', 'New'], ['claimed', 'Claimed'], ['converted', 'Won'], ['dismissed', 'Dismissed']], test: (r, v) => r.status === v }, { key: 't', label: 'Signal type', options: TRIGGERS.map((t) => [t.key, t.label]), test: (r, v) => r.trigger === v }]}
    cols={[{ key: 'co', label: 'Company', cell: (r) => <CoLink id={r.companyId} />, val: (r) => r.company }, { key: 'score', label: 'Intent', cell: (r) => <Intent b={r.band} n={r.score} />, val: (r) => r.score }, { key: 'type', label: 'Signal type', cell: (r) => tLabel(r.trigger), val: (r) => tLabel(r.trigger) }, { key: 'loc', label: 'Location', cell: (r) => `${r.city}, ${r.state}`, val: (r) => `${r.city}, ${r.state}` }, { key: 't', label: 'Found on', cell: (r) => (r.live ? 'Today' : fmtDateY(r.t)), val: (r) => r.t }, { key: 'sent', label: 'Sent to sales', cell: (r) => (r.delivered ? 'Yes' : 'No, stored'), val: (r) => (r.delivered ? 'Yes' : 'No') }, { key: 'st', label: 'Status', cell: (r) => <Status s={r.status} />, val: (r) => r.status }, { key: 'owner', label: 'Owner', cell: (r) => <Owner name={r.owner} />, val: (r) => r.owner ?? '' }]} />
}

function Board({ deals }: { deals: Deal[] }) {
  const [drag, setDrag] = useState<string | null>(null)
  const [over, setOver] = useState<DealStage | null>(null)
  return (
    <div className="board">{DEAL_STAGES.map((st) => { const col = deals.filter((d) => d.stage === st.key).sort((a, b) => b.createdAt - a.createdAt); return (
      <section key={st.key} className={`col${over === st.key ? ' over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(st.key) }} onDragLeave={() => setOver(null)} onDrop={(e) => { e.preventDefault(); const id = drag ?? e.dataTransfer.getData('text/plain'); if (id) moveDeal(id, st.key); setDrag(null); setOver(null) }}>
        <header><b>{st.label}</b><em>{col.length}</em></header>
        <div>{col.map((d) => (
          <article key={d.id} className={drag === d.id ? 'drag' : ''} draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', d.id); e.dataTransfer.effectAllowed = 'move'; setDrag(d.id) }} onDragEnd={() => { setDrag(null); setOver(null) }}>
            <a href={`#/crm/companies/${encodeURIComponent(d.companyId)}`} draggable={false}>{d.name}</a>
            <p>Amount: {fmtL(d.amountL)}</p><p>{d.stage === 'won' || d.stage === 'lost' ? 'Closed' : 'Close date'}: {fmtDateY(d.closeAt)}</p><Owner name={d.owner} />
            <select aria-label={`Stage of ${d.name}`} value={d.stage} onChange={(e) => moveDeal(d.id, e.target.value as DealStage)}>{DEAL_STAGES.map((x) => (<option key={x.key} value={x.key}>{x.label}</option>))}</select>
          </article>))}</div>
        <footer>Total: {col.length ? fmtL(sum(col)) : '₹0'}</footer>
      </section>) })}</div>
  )
}
function Deals() {
  const deals = useDesk((s) => s.deals); const accounts = useDesk((s) => s.accounts)
  const [add, setAdd] = useState(false)
  const [n, setN] = useState({ co: '', name: '', cr: '' })
  const ok = n.co && n.name.trim() && Number(n.cr) > 0
  return (
    <>
      <List<Deal> obj="Deals" rows={deals} first="made" onOpen={(d) => to(d.companyId)} board={(r) => <Board deals={r} />} action={<button className="hbtn main" onClick={() => setAdd(true)}>Add deal</button>}
        views={[{ key: 'all', label: 'All deals', test: () => true }, { key: 'my', label: 'My deals', test: (d) => d.owner === ME.name }, { key: 'open', label: 'Open deals', test: isOpen }]}
        filters={[{ key: 'o', label: 'Deal owner', options: owners, test: (d, v) => d.owner === v }, { key: 's', label: 'Deal stage', options: DEAL_STAGES.map((s) => [s.key, s.label]), test: (d, v) => d.stage === v }, { key: 'v', label: 'Industry', options: vertOpts, test: (d, v) => d.vertical === v }]}
        cols={[{ key: 'name', label: 'Deal name', cell: (d) => <span className="own link">{d.name}</span>, val: (d) => d.name }, { key: 'co', label: 'Company', cell: (d) => <CoLink id={d.companyId} />, val: (d) => d.company }, { key: 'stage', label: 'Deal stage', cell: (d) => <StageTag s={d.stage} />, val: (d) => DEAL_STAGES.findIndex((s) => s.key === d.stage) }, { key: 'amt', label: 'Amount', cell: (d) => fmtL(d.amountL), val: (d) => d.amountL, right: true }, { key: 'close', label: 'Close date', cell: (d) => fmtDateY(d.closeAt), val: (d) => d.closeAt }, { key: 'owner', label: 'Deal owner', cell: (d) => <Owner name={d.owner} />, val: (d) => d.owner ?? '' }, { key: 'made', label: 'Create date', cell: (d) => fmtDateY(d.createdAt), val: (d) => d.createdAt }]} />
      {add && <Modal title="Add deal" width={440} onClose={() => setAdd(false)}>
        <div className="modal-b compose"><label>Company<select value={n.co} onChange={(e) => setN({ ...n, co: e.target.value })}><option value="">Choose a company</option>{Object.keys(accounts).map((id) => companyById.get(id)!).sort((a, b) => a.name.localeCompare(b.name)).map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}</select></label><label>Deal name<input value={n.name} onChange={(e) => setN({ ...n, name: e.target.value })} /></label><label>Amount in ₹ crore<input type="number" min={0} step="0.1" value={n.cr} onChange={(e) => setN({ ...n, cr: e.target.value })} /></label></div>
        <div className="modal-f"><button className="hbtn" onClick={() => setAdd(false)}>Cancel</button><button className="hbtn main" disabled={!ok} onClick={() => { addDeal(n.co, n.name.trim(), Math.round(Number(n.cr) * 100), 'signal'); setN({ co: '', name: '', cr: '' }); setAdd(false) }}>Add deal</button></div></Modal>}
    </>
  )
}

// ---------------- company record: about | activity | linked records ----------------
type Kind = 'all' | 'note' | 'email' | 'call' | 'signal'
function CompanyRecord({ id, recs }: { id: string; recs: Rec[] }) {
  const co = companyById.get(id)!
  const deals = useDesk((s) => s.deals).filter((d) => d.companyId === id)
  const acts = useDesk((s) => s.acts).filter((a) => a.companyId === id)
  const acc = useDesk((s) => s.accounts)[id]
  const cfg = useDesk((s) => s.cfg)
  const [tab, setTab] = useState<Kind>('all')
  const [log, setLog] = useState<null | 'note' | 'email' | 'call'>(null)
  const [text, setText] = useState('')
  const r = recs.filter((x) => x.companyId === id)
  const heat = Math.round(heatOf(r, Date.now())); const band = bandOf(heat, cfg)
  const people = contactsOf(id)
  const items = [...acts.map((a) => ({ t: a.t, who: a.actor, text: a.text, kind: a.type as string })), ...r.map((x) => ({ t: x.t, who: 'Upstream', text: `${tLabel(x.trigger)} in ${x.city}, score ${x.score}`, kind: 'signal' }))].filter((a) => tab === 'all' || a.kind === tab).sort((a, b) => b.t - a.t)
  const months = [...new Set(items.map((x) => new Date(x.t).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })))]
  const name: Record<string, string> = { note: 'Note', email: 'Email', call: 'Call', signal: 'Buying signal', brief: 'Sales brief', claim: 'Signal claimed', stage: 'Deal update', push: 'Added to CRM', dismiss: 'Signal dismissed' }
  const save = () => { if (log && text.trim()) { logActivity(id, log, text.trim()); setText(''); setLog(null); setTab('all') } }
  return (
    <div className="hrec">
      <aside className="about">
        <a className="hlink" href="#/crm/companies">{I.left}Companies</a>
        <header><Avatar name={co.name} co big /><div><h1>{co.name}</h1><p>{co.domain ?? vLabel(co.v)}</p><Intent b={band} n={heat} /></div></header>
        <div className="quick">{(['note', 'email', 'call'] as const).map((k) => (<button key={k} aria-pressed={log === k} onClick={() => setLog(log === k ? null : k)}><i>{k === 'email' ? I.mail : k === 'call' ? I.phone : I.plus}</i>{k === 'note' ? 'Note' : k === 'email' ? 'Log email' : 'Log call'}</button>))}</div>
        <h2>About this company</h2>
        <dl className="props">{[['Description', co.blurb ?? co.sub], ['Industry', vLabel(co.v)], ['City', `${co.city}, ${co.state}`], ['Company owner', acc?.owner ?? 'Unassigned'], ['Number of employees', co.emp], ['Annual revenue', co.rev], ['Year founded', co.founded], ['Added on', acc ? fmtDateY(acc.addedAt) : 'Not in the CRM yet']].filter((x) => x[1]).map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}</dl>
      </aside>
      <section className="feed-c">
        <div className="htabs" role="group" aria-label="Activity type">{([['all', 'Activity'], ['note', 'Notes'], ['email', 'Emails'], ['call', 'Calls'], ['signal', 'Signals']] as [Kind, string][]).map(([k, l]) => (<button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>))}</div>
        {log && <div className="acard compose"><label>{name[log]}<textarea autoFocus rows={3} value={text} placeholder={log === 'note' ? 'Write a note' : `What was the ${log} about?`} onChange={(e) => setText(e.target.value)} /></label><div className="modal-f"><button className="hbtn" onClick={() => setLog(null)}>Cancel</button><button className="hbtn main" disabled={!text.trim()} onClick={save}>Save</button></div></div>}
        {months.map((m) => (<div key={m}><h3>{m}</h3>{items.filter((x) => new Date(x.t).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) === m).map((x, i) => (<div key={i} className={`acard k-${x.kind}`}><header><b>{name[x.kind] ?? 'Activity'}</b><span>by {x.who}</span><time>{fmtDate(x.t)}, {fmtClock(x.t).slice(0, 5)}</time></header><p>{x.text}</p></div>))}</div>))}
        {!items.length && <div className="empty"><b>Nothing here yet</b><span>Notes, emails, calls and signals show up here.</span></div>}
      </section>
      <aside className="assoc">
        <details open><summary>Contacts ({people.length})</summary>{people.map((p) => (<div key={p.id} className="as"><b>{p.name}</b><p>{p.title}</p><p>{p.email ?? 'No email found'}</p><p>{p.phone}</p></div>))}{!people.length && <p className="dim">No contacts yet.</p>}</details>
        <details open><summary>Deals ({deals.length})</summary>{deals.map((d) => (<div key={d.id} className="as"><b>{d.name}</b><p>Amount: {fmtL(d.amountL)}</p><select aria-label={`Stage of ${d.name}`} value={d.stage} onChange={(e) => moveDeal(d.id, e.target.value as DealStage)}>{DEAL_STAGES.map((x) => (<option key={x.key} value={x.key}>{x.label}</option>))}</select></div>))}{!deals.length && <p className="dim">No deals yet.</p>}</details>
        <details open><summary>Signals ({r.length})</summary>{r.map((x) => (<div key={x.id} className="as"><b>{tLabel(x.trigger)}</b><p>{fmtDateY(x.t)}, {x.city}</p><Intent b={x.band} n={x.score} /></div>))}</details>
      </aside>
    </div>
  )
}

// ---------------- shell: dark rail, search bar, white page ----------------
const OBJ = [['overview', 'Dashboard', I.chart], ['contacts', 'Contacts', I.people], ['companies', 'Companies', I.building], ['deals', 'Deals', I.deals], ['intent', 'Signals', I.history]] as const

function Find() {
  const accounts = useDesk((s) => s.accounts); const deals = useDesk((s) => s.deals)
  const [q, setQ] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { const d = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setQ('') }; document.addEventListener('mousedown', d); return () => document.removeEventListener('mousedown', d) }, [])
  const has = (s: string) => s.toLowerCase().includes(q.trim().toLowerCase())
  const hits = q.trim().length < 2 ? [] : [
    ...Object.keys(accounts).map((i) => companyById.get(i)!).filter((c) => has(c.name)).map((c) => ({ k: c.id, co: c.id, t: c.name, d: 'Company' })),
    ...CONTACTS.filter((c) => accounts[c.companyId] && has(c.name)).map((c) => ({ k: c.id, co: c.companyId, t: c.name, d: `Contact at ${companyById.get(c.companyId)!.name}` })),
    ...deals.filter((d) => has(d.name)).map((d) => ({ k: d.id, co: d.companyId, t: d.name, d: 'Deal' })),
  ].slice(0, 8)
  return (
    <div className="find" ref={ref}><label>{I.search}<input type="search" value={q} aria-label="Search the CRM" placeholder="Search companies, contacts and deals" onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setQ(''); if (e.key === 'Enter' && hits[0]) { to(hits[0].co); setQ('') } }} /></label>
      {q.trim().length > 1 && <div className="hits">{hits.map((h) => (<a key={h.k} href={`#/crm/companies/${encodeURIComponent(h.co)}`} onClick={() => setQ('')}><b>{h.t}</b><small>{h.d}</small></a>))}{!hits.length && <p>No matches</p>}</div>}</div>
  )
}

export function Crm({ sub, id }: { sub: string; id: string }) {
  const tab = OBJ.some((o) => o[0] === sub) ? sub : 'overview'
  const recs = useRecs()
  const [sw, setSw] = useState(false)
  const record = tab === 'companies' && companyById.has(id)
  const title = OBJ.find((o) => o[0] === tab)![1]
  return (
    <div className="hub">
      <nav className="rail" aria-label="CRM"><a className="rail-b" href="#/crm/overview" aria-label="Upstream CRM"><b>U</b><span>Upstream CRM</span></a>
        {OBJ.map(([k, l, ic]) => (<a key={k} href={`#/crm/${k}`} aria-current={tab === k ? 'page' : undefined}>{ic}<span>{l}</span></a>))}<hr />
        <a href="#/delivery">{I.search}<span>Delivery</span></a><a href="#/sales">{I.signals}<span>Sales desk</span></a></nav>
      <header className="hbar"><Find /><span className="grow" /><a href="#/delivery">Delivery</a><a href="#/sales">Sales desk</a><span className="me"><Avatar name={ME.name} />{ME.name}</span></header>
      <main className={`hpage page${record ? ' norec' : ''}`} key={`${tab}${id}`}>
        {record ? <CompanyRecord id={id} recs={recs} /> : (
          <><Popover className="objsw" label={<h1>{title}</h1>} open={sw} setOpen={setSw}>{OBJ.map(([k, l]) => (<a key={k} className="pick" href={`#/crm/${k}`} onClick={() => setSw(false)}>{l}{tab === k && I.check}</a>))}</Popover>
            {tab === 'overview' && <Dashboard recs={recs} />}{tab === 'companies' && <Companies recs={recs} />}{tab === 'contacts' && <Contacts />}{tab === 'deals' && <Deals />}{tab === 'intent' && <Signals recs={recs} />}</>
        )}
      </main>
    </div>
  )
}
