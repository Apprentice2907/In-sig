import { useMemo, useRef, useState } from 'react'
import { ME, TRIGGERS, VERTICALS, archByKey, companyById, contactById, itemById, sourceById, tLabel, vLabel } from '../data'
import { bandOf, fmtAge, fmtClock, fmtDateY } from '../engine/rules'
import { claim, dismiss, estimateDealL, logTouch, pushCrm, reopen, sendBrief, useDesk, useEngine } from '../store'
import type { Contact, Signal, Workflow } from '../types'
import { Avatar, Close, Drawer, EmailStatus, I, KV, Modal, Score, Search, Status, Tabs, useNow, usePage } from '../ui/bits'
import { Breakdown, FeedRows, ScanProgress, ago, partText } from '../ui/pipeline'

const NEW_WF: Workflow = { status: 'new' }
const wfOf = (wf: Record<string, Workflow>, id: string): Workflow => wf[id] ?? NEW_WF
const briefAt = (s: Signal, w: Workflow) => w.briefSentAt ?? s.autoBriefAt

// ---------- generated text ----------
const eventPhrase = (s: Signal) =>
  ({ land: `the land allotment at ${s.city}`, expansion: `the ${s.city} project announcement`, hiring: `that you are building the engineering team for ${s.city}`, partner: 'your capacity announcement', tender: 'the notice for your piping requirement' })[s.trigger]

export const outreach = (s: Signal, c: Contact) => {
  const co = companyById.get(s.companyId)!
  return {
    subject: `${co.name.split(' ').slice(0, 2).join(' ')} · ${s.city} — ${s.product.split(',')[0]}`,
    body: `Hi ${c.name.split(' ')[0]},\n\nI saw ${eventPhrase(s)}. Rex Edge manufactures stainless pipe and tube for exactly this duty: ${s.product}.\n\nBefore your specification is frozen, could I send sizing data, mill test certificates and a budgetary price for your team to review? Fifteen minutes this week would be enough.\n\nRegards,\n${ME.name}\n${ME.role}, Rex Edge`,
  }
}

function Brief({ s }: { s: Signal }) {
  const co = companyById.get(s.companyId)!
  const prim = itemById.get(s.primaryId)!
  return (
    <div className="modal-b mail">
      <p className="note">To {ME.name}. Subject: {co.name}, {tLabel(s.trigger).toLowerCase()} in {s.city}</p>
      <h3>{co.name} <Score score={s.score} band={s.band} /></h3>
      <h4>What happened</h4><p>{prim.title}. <span className="note">{sourceById.get(prim.src)!.name}, {fmtDateY(s.publishedAt)}</span></p>
      <h4>Why now</h4><p>{s.whyNow}</p>
      <h4>What to say</h4><p>{s.angle}</p>
      <h4>Who to contact</h4>
      <ul>{s.contactIds.map((i) => contactById.get(i)!).map((p) => (<li key={p.id}><b>{p.name}</b>, {p.title}<small>{p.email ?? 'Email not found'}{p.phone ? `, ${p.phone}` : ''}</small></li>))}</ul>
    </div>
  )
}

const payloadOf = (s: Signal) => {
  const co = companyById.get(s.companyId)!
  return {
    account: { name: co.legal, domain: co.domain, industry: vLabel(s.vertical), city: co.city, state: co.state, employees: co.emp, intent_band: s.band, intent_score: s.score },
    contacts: s.contactIds.map((i) => { const c = contactById.get(i)!; return { name: c.name, title: c.title, email: c.email, email_status: c.emailStatus, buyer_role: archByKey.get(c.arch)!.label } }),
    opportunity: { name: `${co.name.split(' ')[0]} — ${s.product.split(',')[0]}`, stage: 'New signal', est_value_inr_lakh: estimateDealL(s), source: 'upstream_signal_engine' },
    note: { signal_id: s.id, trigger: s.trigger, why_now: s.whyNow, sources: s.itemIds.map((i) => sourceById.get(itemById.get(i)!.src)!.name) },
  }
}

// ---------- one signal: its actions, popups and blocks, shared by all three designs ----------
function useSignal(s: Signal | undefined) {
  const w = useDesk((st) => (s ? wfOf(st.wf, s.id) : NEW_WF))
  const [modal, setModal] = useState<null | 'brief' | 'crm' | { mail: Contact }>(null)
  const [draft, setDraft] = useState({ subject: '', body: '' })
  if (!s) return { w, actions: null, modals: null, mail: () => {} }
  const sent = briefAt(s, w)
  const mail = (c: Contact) => { setDraft(outreach(s, c)); setModal({ mail: c }) }
  const first = s.contactIds.map((i) => contactById.get(i)!).find((c) => c.email)
  const co = companyById.get(s.companyId)!
  const actions = (
    <div className="acts">
      {w.status === 'new' ? <button className="btn primary" onClick={() => claim(s)}>Claim</button> : w.status === 'dismissed' ? <button className="btn" onClick={() => reopen(s)}>Reopen</button> : <button className="btn primary" disabled={!first} onClick={() => first && mail(first)}>{I.mail}Write email</button>}
      <button className="btn" onClick={() => { if (!w.crmPushedAt) pushCrm(s); setModal('crm') }}>{w.crmPushedAt ? 'In CRM' : 'Add to CRM'}</button>
      <button className="btn" onClick={() => { if (!sent) sendBrief(s); setModal('brief') }}>{sent ? 'View brief' : 'Send me the brief'}</button>
      {w.status !== 'dismissed' && <button className="lnk" onClick={() => dismiss(s)}>Dismiss</button>}
    </div>
  )
  const modals = (
    <>
      {modal === 'brief' && <Modal title="Sales brief" onClose={() => setModal(null)}><Brief s={s} /></Modal>}
      {modal === 'crm' && (
        <Modal title="Added to the CRM" onClose={() => setModal(null)} width={520}>
          <div className="modal-b"><p>{co.name} is in the CRM with {s.contactIds.length} contacts and one new deal.</p>
            <details><summary>Show the data sent (JSON)</summary><pre>{JSON.stringify(payloadOf(s), null, 2)}</pre></details>
            <p className="note">In this demo it goes to the built-in CRM, not an outside service.</p></div>
          <div className="modal-f"><button className="btn" onClick={() => setModal(null)}>Stay here</button><a className="btn primary" href="#/crm/deals" onClick={() => setModal(null)}>Open in CRM</a></div>
        </Modal>
      )}
      {modal && typeof modal === 'object' && (
        <Modal title={`Email ${modal.mail.name}`} onClose={() => setModal(null)}>
          <div className="modal-b compose">
            <p>To {modal.mail.email} <EmailStatus s={modal.mail.emailStatus} /></p>
            <label>Subject<input value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} /></label>
            <label>Message<textarea rows={11} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} /></label>
          </div>
          <div className="modal-f"><span className="note grow">Demo: the email is logged, not really sent.</span><button className="btn primary" onClick={() => { logTouch(s, modal.mail.id, 'email', `Email sent to ${modal.mail.name}: “${draft.subject}”`); setModal(null) }}>Send and log</button></div>
        </Modal>
      )}
    </>
  )
  return { w, actions, modals, mail }
}

const sizeOf = (s: Signal) => [s.mw && `${s.mw} MW`, s.capexCr && `₹${s.capexCr.toLocaleString('en-IN')} cr`, s.acres && `${s.acres} acres`].filter(Boolean).join(', ')
const Why = ({ s }: { s: Signal }) => (<section><h3>Why now</h3><p className="lead">{s.whyNow}</p></section>)
const Angle = ({ s }: { s: Signal }) => (<section><h3>What to say</h3><p>{s.angle}</p><p className="note">Lead product: {s.product}</p></section>)

function People({ s, mail }: { s: Signal; mail: (c: Contact) => void }) {
  const acts = useDesk((st) => st.acts)
  const people = s.contactIds.map((i) => contactById.get(i)!)
  if (!people.length) return <div className="empty"><b>No contacts yet</b><span>{s.phase === 'enriching' ? 'Looking them up now.' : 'The contact limit for this scan was used up.'}</span></div>
  return (
    <ul className="people">
      {people.map((p) => {
        const last = acts.filter((a) => a.contactId === p.id && a.signalId === s.id).sort((a, b) => b.t - a.t)[0]
        return (
          <li key={p.id}><Avatar name={p.name} />
            <div className="who"><b>{p.name}</b><small>{p.title}</small></div>
            <div className="reach"><span>{p.email ?? 'No email found'} {p.email && <EmailStatus s={p.emailStatus} />}</span><small>{p.phone ?? 'No direct phone'}{last && `. Last ${last.type} ${fmtAge(last.t)} ago`}</small></div>
            <button className="ibtn" aria-label={`Email ${p.name}`} title="Write email" disabled={!p.email} onClick={() => mail(p)}>{I.mail}</button>
            <button className="ibtn" aria-label={`Log a call with ${p.name}`} title="Log a call" disabled={!p.phone} onClick={() => logTouch(s, p.id, 'call', `Call logged with ${p.name}`)}>{I.phone}</button>
          </li>
        )
      })}
    </ul>
  )
}
const Cites = ({ s }: { s: Signal }) => (
  <ul className="cites">{s.itemIds.map((i) => { const it = itemById.get(i)!; return (<li key={i}><b>{it.title}</b><small>{sourceById.get(it.src)!.name}, {ago(it.ageH)}</small><p>{it.body}</p></li>) })}</ul>
)
function Activity({ s }: { s: Signal }) {
  const acts = useDesk((st) => st.acts)
  const rows = [...acts.filter((a) => a.signalId === s.id).map((a) => ({ t: a.t, who: a.actor, text: a.text })), ...(s.autoBriefAt ? [{ t: s.autoBriefAt, who: 'Upstream', text: 'Brief emailed automatically' }] : []), { t: s.detectedAt, who: 'Upstream', text: `Signal found, score ${s.score}` }].sort((a, b) => b.t - a.t)
  return <ul className="tl">{rows.map((r, i) => (<li key={i}><b>{r.text}</b><small>{r.who}, {fmtClock(r.t).slice(0, 5)}</small></li>))}</ul>
}
function Facts({ s }: { s: Signal }) {
  const co = companyById.get(s.companyId)!
  return <KV rows={[['Signal', tLabel(s.trigger)], ['Location', `${s.city}, ${s.state}`], ['Project size', sizeOf(s) || 'Not stated'], ['Customer type', vLabel(s.vertical)], ['Employees', co.emp ?? '—'], ['Revenue', co.rev ?? '—'], ['Website', co.domain ?? '—']]} />
}

/** the strongest reasons behind the score, in plain words */
function Reasons({ s }: { s: Signal }) {
  const top = s.breakdown.filter((p) => p.pts > 0).sort((a, b) => b.pts - a.pts).slice(0, 4)
  return <ul className="reasons">{top.map((p) => { const [k, v] = partText(p); return (<li key={p.label}>{I.check}<span>{k}<small>{v}</small></span><b>+{p.pts}</b></li>) })}</ul>
}

type Tab = 'overview' | 'contacts' | 'score' | 'sources' | 'activity'
function Record({ s, wide }: { s: Signal; wide?: boolean }) {
  const { w, actions, modals, mail } = useSignal(s)
  const [tab, setTab] = useState<Tab>('overview')
  const co = companyById.get(s.companyId)!
  return (
    <article className="record">
      <header className="rec-h"><Avatar name={co.name} co big /><div><h1>{co.name} <Score score={s.score} band={s.band} /></h1><p>{co.sub}. {s.city}, {s.state} <Status s={w.status} /></p></div>{actions}</header>
      <Tabs label="Company details" value={tab} onChange={setTab} items={[{ key: 'overview', label: 'Overview' }, { key: 'contacts', label: 'Contacts', n: s.contactIds.length }, { key: 'score', label: 'Score' }, { key: 'sources', label: 'Sources', n: s.itemIds.length }, { key: 'activity', label: 'Activity' }]} />
      {tab === 'overview' && (wide
        ? <div className="ov2"><div className="box"><h3>Details</h3><Facts s={s} /></div><div><div className="box"><Why s={s} /><Angle s={s} /></div><div className="box"><h3>Why it scored {s.score}</h3><Reasons s={s} /></div><div className="box people-box"><h3>Who to contact</h3><People s={s} mail={mail} /></div></div></div>
        : <div className="ov1"><div><div className="box"><Why s={s} /><Angle s={s} /></div><div className="box people-box"><h3>Who to contact</h3><People s={s} mail={mail} /></div></div><div><div className="box"><h3>Details</h3><Facts s={s} /></div><div className="box"><h3>Why it scored {s.score}</h3><Reasons s={s} /></div></div></div>)}
      {tab === 'contacts' && <div className="box flush"><People s={s} mail={mail} /></div>}
      {tab === 'score' && <div className="box"><p>Every point comes from a rule the delivery team can change.</p><Breakdown id={s.id} /></div>}
      {tab === 'sources' && <div className="box"><Cites s={s} /></div>}
      {tab === 'activity' && <div className="box"><Activity s={s} /></div>}
      {modals}
    </article>
  )
}

// ---------- the scan, read-only for sales ----------
function ScanBanner() {
  const run = useEngine((s) => s.run)
  const hot = useEngine((s) => Object.values(s.signals).filter((x) => x.delivered && x.band === 'hot').length)
  const n = useEngine((s) => Object.values(s.signals).filter((x) => x.delivered).length)
  const cfg = useDesk((s) => s.cfg)
  const [open, setOpen] = useState(false)
  const on = (o: Record<string, boolean>, l: { key: string; label: string }[]) => l.filter((x) => o[x.key]).map((x) => x.label).join(', ')
  return (
    <>
      <div className="banner" role="status">
        {run.status === 'running' ? <><i className="spin" /><span>A scan is running. {n} signals so far.</span></> : run.id ? <span>The last scan found <b>{hot} hot</b> signals out of {n}.</span> : <span>No scan yet. Signals appear here on their own once delivery starts one.</span>}
        <button className="lnk" onClick={() => setOpen(true)}>{run.status === 'running' ? 'Watch the scan' : 'View scan'}</button>
      </div>
      <Drawer label="Scan" open={open} onClose={() => setOpen(false)}>
        <header className="dr-h"><div><h2>Scan</h2><p className="ro">{I.lock} View only. The delivery team controls the search.</p></div><Close onClick={() => setOpen(false)} /></header>
        <div className="dr-b"><ScanProgress />
          {run.order.length > 0 && <section><h3>Latest articles</h3><FeedRows ids={[...run.order].reverse().slice(0, 8)} /></section>}
          <section><h3>Search settings</h3><KV rows={[['Customer types', on(cfg.verticals, VERTICALS)], ['Buying signals', on(cfg.triggers, TRIGGERS)], ['States', `${cfg.regions.length} selected`], ['Published in', `Last ${cfg.freshnessDays} days`], ['Hot from', cfg.hot], ['Warm from', cfg.warm], ['Keywords', cfg.include.join(', ')], ['Skipped words', cfg.exclude.join(', ')]]} /></section>
        </div>
      </Drawer>
    </>
  )
}

/** ninety days of signals for one company; bigger dots scored higher */
function Past({ s }: { s: Signal }) {
  const hist = useDesk((st) => st.hist)
  const cfg = useDesk((st) => st.cfg)
  const now = Date.now()
  const dots = [...hist.filter((h) => h.companyId === s.companyId).map((h) => ({ t: h.detectedAt, score: h.score, band: bandOf(h.score, cfg) })), { t: s.detectedAt, score: s.score, band: s.band }]
  const x = (t: number) => 8 + Math.max(0, 1 - (now - t) / (91 * 86_400_000)) * 144
  return <svg className="past" viewBox="0 0 160 24" role="img" aria-label={`${dots.length} signals in 90 days`}><path d="M2 12h156" />{dots.map((d, i) => (<circle key={i} cx={x(d.t)} cy={12} r={2.5 + d.score / 22} className={d.band}><title>{`${fmtDateY(d.t)}, score ${d.score}`}</title></circle>))}</svg>
}

function OpenRow({ s }: { s: Signal }) {
  const { actions, modals, mail } = useSignal(s)
  return (
    <div className="openrow">{actions}
      <div className="cols"><div><Why s={s} /><Angle s={s} /><details><summary>How it scored {s.score}</summary><Breakdown id={s.id} /></details><details><summary>Sources ({s.itemIds.length})</summary><Cites s={s} /></details><details><summary>Activity</summary><Activity s={s} /></details></div><section><h3>Who to contact</h3><People s={s} mail={mail} /></section></div>
      {modals}
    </div>
  )
}

// ---------- page ----------
type Which = 'all' | 'hot' | 'warm' | 'cold' | 'mine'
const go = (id = '') => { window.location.hash = id ? `#/sales/${encodeURIComponent(id)}` : '#/sales' }

export function Sales({ id, design }: { id: string; design: 1 | 2 | 3 }) {
  const signals = useEngine((s) => s.signals)
  const runId = useEngine((s) => s.run.id)
  const wf = useDesk((s) => s.wf)
  const now = useNow(30_000)
  const [which, setWhich] = useState<Which>('all')
  const [status, setStatus] = useState('open')
  const [vert, setVert] = useState('all')
  const [q, setQ] = useState('')
  const mounted = useRef(Date.now())

  const all = useMemo(() => Object.values(signals).filter((s) => s.phase !== 'scoring'), [signals])
  const base = all
    .filter((s) => { const st = wfOf(wf, s.id).status; return status === 'open' ? st !== 'dismissed' : st === status })
    .filter((s) => vert === 'all' || s.vertical === vert)
    .filter((s) => !q || `${companyById.get(s.companyId)!.name} ${s.city} ${s.whyNow}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.score - a.score || b.detectedAt - a.detectedAt)
  const pick = (k: Which) => base.filter((s) => (k === 'cold' ? s.band === 'cold' : s.delivered || s.phase === 'enriching') && (k === 'all' || k === 'cold' || (k === 'mine' ? wfOf(wf, s.id).owner === ME.name : s.band === k)))
  const rows = pick(which)
  const { view, pager } = usePage(rows, `${which}${status}${vert}${q}${runId}`)
  const cur = signals[id]
  const tabs = <Tabs label="Show signals" value={which} onChange={(k) => { setWhich(k); if (design === 1 && id) go() }} items={([['all', 'All'], ['hot', 'Hot'], ['warm', 'Warm'], ['cold', 'Cold, not sent'], ['mine', 'Mine']] as [Which, string][]).map(([key, label]) => ({ key, label, n: pick(key).length }))} />
  const filters = (
    <>
      <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="open">Open signals</option><option value="new">New only</option><option value="claimed">Claimed</option><option value="converted">Won</option><option value="dismissed">Dismissed</option></select>
      <select aria-label="Customer type" value={vert} onChange={(e) => setVert(e.target.value)}><option value="all">All customer types</option>{VERTICALS.map((v) => (<option key={v.key} value={v.key}>{v.label}</option>))}</select>
    </>
  )
  const search = <Search value={q} onChange={setQ} label="Search companies" />
  const empty = <div className="empty"><b>{all.length ? 'Nothing matches' : 'No signals yet'}</b><span>{all.length ? 'Try another tab or clear the search.' : 'They appear here on their own while a scan runs.'}</span></div>
  const isNew = (s: Signal) => (s.detectedAt > mounted.current - 1500 ? ' arr' : '')
  const verified = (s: Signal) => s.contactIds.filter((i) => contactById.get(i)!.emailStatus === 'verified').length

  if (design === 1) return (
    <div className="split">
      <aside className="panel list"><h1>Signals</h1>{search}{filters}
        <h2>Hottest companies</h2>
        <nav aria-label="Companies"><a href="#/sales" className={cur ? '' : 'on'}><span className="allic">{I.signals}</span><span>All signals</span></a>
          {rows.map((s) => { const n = companyById.get(s.companyId)!.name; return (<a key={s.id} href={`#/sales/${encodeURIComponent(s.id)}`} className={id === s.id ? 'on' : ''}><Avatar name={n} co /><span>{n}<small>{tLabel(s.trigger)}</small></span><b className={`dot ${s.band}`}>{s.score}</b></a>) })}
        </nav>
      </aside>
      <main className="page"><ScanBanner />
        {cur ? <><a className="back" href="#/sales">{I.left}All signals</a><Record key={cur.id} s={cur} /></> : (
          <>{tabs}<div className="card">{rows.length ? (
            <><table className="tbl"><thead><tr><th>Company</th><th>Why now</th><th>Score</th><th>Contacts</th><th>Status</th></tr></thead><tbody>
              {view.map((s) => { const co = companyById.get(s.companyId)!; return (
                <tr key={s.id} className={`click${isNew(s)}`} onClick={() => go(s.id)}>
                  <td className="c-co"><Avatar name={co.name} co /><div><a className="name" href={`#/sales/${encodeURIComponent(s.id)}`} onClick={(e) => e.stopPropagation()}>{co.name}</a><small>{s.city}, {fmtAge(s.publishedAt, now)} ago</small></div></td>
                  <td className="c-why">{s.whyNow}</td><td><Score score={s.score} band={s.band} /></td>
                  <td className="nw">{s.phase === 'enriching' ? <span className="oc live"><i className="spin" />Finding</span> : <>{s.contactIds.length}<small>{verified(s)} verified</small></>}</td><td><Status s={wfOf(wf, s.id).status} /></td>
                </tr>) })}
            </tbody></table>{pager}</>) : empty}</div></>
        )}
      </main>
    </div>
  )

  if (design === 2) {
    const shown = cur ?? rows[0]
    return (
      <main className="page fixed"><div className="page-h"><h1>Signals</h1><ScanBanner /></div>
        <div className="toolbar">{tabs}<span className="grow" />{search}{filters}</div>
        <div className="master">
          <div className="card leads" role="list">{rows.length ? rows.map((s) => { const co = companyById.get(s.companyId)!; return (
            <a role="listitem" key={s.id} href={`#/sales/${encodeURIComponent(s.id)}`} className={`${shown?.id === s.id ? 'on' : ''}${isNew(s)}`}><Avatar name={co.name} /><span><b>{co.name}</b><small>{tLabel(s.trigger)}, {s.city}</small></span><i className={`ring ${s.band}`}>{s.score}</i><time>{fmtAge(s.publishedAt, now)}</time></a>) }) : empty}</div>
          <div className="card rec">{shown ? <Record key={shown.id} s={shown} wide /> : <div className="empty"><b>Select a company</b><span>Its details open here.</span></div>}</div>
        </div>
      </main>
    )
  }

  return (
    <main className="page"><div className="page-h"><h1>Signals</h1><ScanBanner /></div>
      <div className="card"><div className="toolbar">{tabs}<span className="grow" />{search}{filters}</div>
        {rows.length ? <><table className="tbl big"><thead><tr><th>Company</th><th className="c-temp">Intent</th><th>Next step</th><th className="c-past">Last 90 days</th><th>Status</th><th><span className="sr">Open</span></th></tr></thead>
          {view.map((s) => { const co = companyById.get(s.companyId)!; const w = wfOf(wf, s.id); const open = id === s.id; const first = s.contactIds.map((i) => contactById.get(i)!).find((c) => c.emailStatus === 'verified'); return (
            <tbody key={s.id} className={open ? 'open' : ''}>
              <tr className={`click${isNew(s)}`} onClick={() => go(open ? '' : s.id)}>
                <td className="c-co"><Avatar name={co.name} co /><div><button className="name" aria-expanded={open}>{co.name}</button><small>{vLabel(s.vertical)}, {s.city}</small></div></td>
                <td className="c-temp"><b className={`temp ${s.band}`}>{s.score}</b><small>{s.band}</small></td>
                <td className="c-why">{s.phase === 'enriching' ? <span className="oc live"><i className="spin" />Finding contacts</span> : <>{w.crmPushedAt ? 'Move the deal forward in the CRM' : w.touched ? 'Add to the CRM' : first ? <>Email <b>{first.name}</b>, {first.title}</> : 'Call the company'}<small>{tLabel(s.trigger)}{sizeOf(s) && `, ${sizeOf(s)}`}</small></>}</td>
                <td className="c-past"><Past s={s} /></td><td><Status s={w.status} /></td><td className={`chev${open ? ' up' : ''}`}>{I.down}</td>
              </tr>
              {open && <tr className="det"><td colSpan={6}><OpenRow s={s} /></td></tr>}
            </tbody>) })}
        </table>{pager}</> : empty}
      </div>
    </main>
  )
}
