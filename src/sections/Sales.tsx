import { useEffect, useMemo, useRef, useState } from 'react'
import { ARCHETYPES, FIT_LABEL, ME, TRIGGERS, VERTICALS, archByKey, companyById, contactById, itemById, sourceById, tLabel, vLabel, vShort } from '../data'
import { fmtAge, fmtClock, fmtDateY } from '../engine/rules'
import { claim, dismiss, estimateDealL, logTouch, pushCrm, reopen, sendBrief, useDesk, useEngine } from '../store'
import type { Band, Config, Contact, Signal, Workflow } from '../types'
import { BandTag, Drawer, I, KV, Label, Lamp, Modal, ScoreCell, useNow } from '../ui/bits'
import { Breakdown, Console, FunnelStrip, Wire } from '../ui/pipeline'
import { FlowDiagram } from '../ui/flow'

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
  const people = s.contactIds.map((i) => contactById.get(i)!)
  return (
    <div className="mailwrap">
      <div className="mailmeta">
        <div><span>From</span>Upstream signals &lt;signals@upstream.rexedge.demo&gt;</div>
        <div><span>To</span>{ME.name}</div>
        <div><span>Subject</span><b>[{s.band.toUpperCase()} {s.score}] {co.name} — {tLabel(s.trigger)}, {s.city}</b></div>
      </div>
      <div className="mail">
        <div className={`mail-band b-${s.band}`}>{s.band} intent · score {s.score} / 100 · {vLabel(s.vertical)}</div>
        <h3>{co.name}</h3>
        <p className="mail-sub">{co.sub} · {co.city}, {co.state} · {co.emp} employees</p>
        <h4>What happened</h4>
        <p>{prim.title}. <span className="src">Source: {sourceById.get(prim.src)!.name}{s.itemIds.length > 1 ? ` + ${s.itemIds.length - 1} more` : ''}, {fmtDateY(s.publishedAt)}</span></p>
        <h4>Why now</h4>
        <p>{s.whyNow}</p>
        <h4>Who to contact</h4>
        <table className="mail-t"><tbody>
          {people.map((p) => (<tr key={p.id}><td><b>{p.name}</b><br />{p.title}</td><td>{p.email ?? '—'}<br />{p.phone ?? 'no direct line'}</td><td>{p.emailStatus}</td></tr>))}
        </tbody></table>
        <h4>Suggested angle</h4>
        <p>{s.angle}</p>
        <p className="mail-prod">Lead product: {s.product}</p>
      </div>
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

// ---------- drawer ----------
function SignalDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useEngine((st) => st.signals[id])
  const w = useDesk((st) => wfOf(st.wf, id))
  const acts = useDesk((st) => st.acts)
  const [modal, setModal] = useState<null | 'brief' | 'payload' | { mail: Contact }>(null)
  const [sending, setSending] = useState(false)
  const [draft, setDraft] = useState({ subject: '', body: '' })
  if (!s) return null
  const co = companyById.get(s.companyId)!
  const people = s.contactIds.map((i) => contactById.get(i)!)
  const group = ARCHETYPES[s.vertical]
  const sent = briefAt(s, w)
  const mine = acts.filter((a) => a.signalId === id).sort((a, b) => b.t - a.t)

  const doBrief = () => { setSending(true); const ms = sendBrief(s); window.setTimeout(() => setSending(false), Math.min(ms, 1600)) }
  const openMail = (c: Contact) => { setDraft(outreach(s, c)); setModal({ mail: c }) }

  return (
    <>
      <div className="sheet-h"><span>Signal datasheet</span><span>{s.id}</span></div>
      <header className="dr-h">
        <div>
          <span className="eyebrow">{vLabel(s.vertical)} · {tLabel(s.trigger)} · {s.id}</span>
          <h2>{co.name}</h2>
          <p className="dr-sub">{co.sub} · {s.city}, {s.state}</p>
        </div>
        <div className={`bigscore b-${s.band}`}><b>{s.score}</b><BandTag band={s.band} solid /></div>
        <button className="ibtn dr-x" onClick={onClose} aria-label="Close">{I.x}</button>
      </header>

      <div className="dr-actions">
        {w.status === 'new' && <button className="btn primary" onClick={() => claim(s)}>{I.check}Claim signal</button>}
        {w.status !== 'new' && <span className={`st st-${w.status}`}>{w.status}{w.owner ? ` · ${w.owner}` : ''}</span>}
        <button className="btn" onClick={() => (sent ? setModal('brief') : doBrief())} disabled={sending}>{I.mail}{sending ? 'Sending…' : sent ? 'View brief' : 'Send sample brief'}</button>
        <button className="btn" onClick={() => { pushCrm(s); setModal('payload') }}>{I.db}{w.crmPushedAt ? 'View CRM payload' : 'Push to CRM'}</button>
        <span className="grow" />
        {w.status === 'dismissed' ? <button className="btn ghost" onClick={() => reopen(s)}>Reopen</button> : <button className="btn ghost" onClick={() => dismiss(s)}>Dismiss</button>}
      </div>
      {(sent || w.crmPushedAt) && (
        <div className="dr-receipts">
          {sent && <span>{I.check} Brief delivered {fmtClock(sent)}{w.briefMs ? ` · ${(w.briefMs / 1000).toFixed(1)} s` : s.autoBriefAt ? ' · auto, hot signal' : ''} · <button className="lnk" onClick={() => setModal('brief')}>view brief</button></span>}
          {w.crmPushedAt && <span>{I.check} In CRM since {fmtClock(w.crmPushedAt)}</span>}
        </div>
      )}

      <div className="dr-body">
        <section>
          <Label right={`published ${fmtAge(s.publishedAt)} ago`}>Why now</Label>
          <p className="lead">{s.whyNow}</p>
          <div className="facts">
            {s.mw && <span><b>{s.mw} MW</b>IT load</span>}
            {s.capexCr && <span><b>₹{s.capexCr.toLocaleString('en-IN')} cr</b>stated value</span>}
            {s.acres && <span><b>{s.acres} acres</b>site</span>}
            <span><b>{s.itemIds.length}</b>source{s.itemIds.length > 1 ? 's' : ''}</span>
            {s.fit.map((f) => (<span key={f} className="tag">{FIT_LABEL[f]}</span>))}
          </div>
        </section>

        <section>
          <Label right={s.product}>Suggested angle</Label>
          <p>{s.angle}</p>
        </section>

        <section>
          <Label right={`${people.filter((p) => p.emailStatus === 'verified').length} of ${people.length} verified`}>Buyer’s group</Label>
          <div className="people">
            {group.map((a) => {
              const p = people.find((x) => x.arch === a.key)
              if (!p) return (<div key={a.key} className="person none"><div><b>{a.label}</b><span>not requested or no credit left</span></div></div>)
              return (
                <div key={a.key} className="person">
                  <span className="av">{p.name.split(' ').map((x) => x[0]).join('')}</span>
                  <div className="pmain">
                    <b>{p.name}</b><span>{p.title}</span>
                    <span className="prole">{a.label} · {p.seniority} · {p.tenureY} y in role</span>
                  </div>
                  <div className="pcontact mono">
                    <span>{p.email ?? 'email not found'}</span>
                    <span className={`es es-${p.emailStatus.replace(' ', '-')}`}><i>{p.emailStatus} · {p.confidence}%</i> {p.phone ?? 'no direct line'}</span>
                  </div>
                  <div className="pact">
                    <button className="ibtn" title="Write email" disabled={!p.email} onClick={() => openMail(p)}>{I.mail}</button>
                    <button className="ibtn" title="Log a call" disabled={!p.phone} onClick={() => logTouch(s, p.id, 'call', `Call logged with ${p.name}`)}>{I.phone}</button>
                    <span className="ibtn" title={p.linkedin}>{I.link}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section>
          <Label right="every point is traceable">Score breakdown</Label>
          <Breakdown id={s.id} />
        </section>

        <section>
          <Label right={co.domain}>Company snapshot</Label>
          <p>{co.blurb}</p>
          <KV rows={[['Legal name', co.legal], ['Headquarters', `${co.city}, ${co.state}`], ['Employees', co.emp], ['Revenue band', co.rev], ['Founded', co.founded]]} />
        </section>

        <section>
          <Label right={`${s.itemIds.length} merged into one signal`}>Source citations</Label>
          {s.itemIds.map((iid) => {
            const it = itemById.get(iid)!
            return (
              <div key={iid} className="cite">
                <div className="cite-h"><span className="wsrc">{it.src}</span><b>{sourceById.get(it.src)!.name}</b><span className="mono">{it.ageH < 36 ? `${Math.round(it.ageH)} h` : `${Math.round(it.ageH / 24)} d`} ago</span></div>
                <p className="cite-t">{it.title}</p>
                <p className="cite-b">{it.body}</p>
              </div>
            )
          })}
        </section>

        {mine.length > 0 && (
          <section>
            <Label>Activity on this signal</Label>
            <ul className="tl">{mine.map((a) => (<li key={a.id}><span className="mono">{fmtClock(a.t)}</span><b>{a.actor}</b><span>{a.text}</span></li>))}</ul>
          </section>
        )}
      </div>

      {modal === 'brief' && <Modal title="Sales brief — as delivered to the inbox" onClose={() => setModal(null)} width={640}><Brief s={s} /></Modal>}
      {modal === 'payload' && (
        <Modal title="CRM sync" onClose={() => setModal(null)} width={640}>
          <div className="http"><b>POST</b> /hooks/crm/upsert <span className="ok">200 OK</span><span className="mono">demo listener · no external call</span></div>
          <pre className="json tall">{JSON.stringify(payloadOf(s), null, 2)}</pre>
          <div className="modal-f"><span className="note">1 account, {s.contactIds.length} contacts and 1 opportunity are now in the CRM section.</span><a className="btn primary" href="#/crm/deals" onClick={() => setModal(null)}>Open in CRM {I.arrow}</a></div>
        </Modal>
      )}
      {modal && typeof modal === 'object' && (
        <Modal title={`Email to ${modal.mail.name}`} onClose={() => setModal(null)} width={600}>
          <div className="compose">
            <div className="cmeta"><span>To</span>{modal.mail.email}<i className={`es es-${modal.mail.emailStatus.replace(' ', '-')}`}>{modal.mail.emailStatus}</i></div>
            <div className="cmeta"><span>Subject</span><input value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} /></div>
            <textarea value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} rows={12} />
          </div>
          <div className="modal-f"><span className="note">Draft built from the signal. Edit before sending.</span>
            <button className="btn primary" onClick={() => { logTouch(s, modal.mail.id, 'email', `Email sent to ${modal.mail.name} — “${draft.subject}”`); setModal(null) }}>{I.send}Send and log</button>
          </div>
        </Modal>
      )}
    </>
  )
}

// ---------- read-only engine view ----------
function ParamsReadOnly({ cfg, rev }: { cfg: Config; rev: number }) {
  return (
    <div className="ro">
      <KV rows={[
        ['Verticals', VERTICALS.filter((v) => cfg.verticals[v.key]).map((v) => v.label).join(' · ')],
        ['Signal types', TRIGGERS.filter((t) => cfg.triggers[t.key]).map((t) => t.label).join(' · ')],
        ['States', `${cfg.regions.length} in scope`],
        ['Priority corridors', cfg.corridors.join(' · ')],
        ['Keywords', cfg.include.join(', ')],
        ['Negative keywords', cfg.exclude.join(', ')],
        ['Freshness window', `${cfg.freshnessDays} days`],
        ['Bands', `hot ≥ ${cfg.hot} · warm ≥ ${cfg.warm} · delivery floor ${cfg.minDeliver}`],
        ['Ruleset', `r${rev}`],
      ]} />
    </div>
  )
}

function EngineStrip() {
  const run = useEngine((s) => s.run)
  const cfg = useDesk((s) => s.cfg)
  const rev = useDesk((s) => s.cfgRev)
  const [open, setOpen] = useState(false)
  const [params, setParams] = useState(false)
  const running = run.status === 'running'
  useEffect(() => { if (running) setOpen(true) }, [running])
  const lastLine = run.log[run.log.length - 1]
  return (
    <div className={`estrip${running ? ' running' : ''}`}>
      <div className="estrip-h">
        <Lamp state={run.status} />
        <div className="estate">
          <b>{running ? `Scan #${run.id} in progress` : run.id ? `Scan #${run.id} finished ${fmtClock(run.endedAt)}` : 'Engine idle'}</b>
          <span>{run.id ? (lastLine ? lastLine.text : '') : 'Waiting for the delivery team to start a scan. New signals will appear below on their own.'}</span>
        </div>
        <FunnelStrip compact />
        <div className="elock">
          <span>{I.lock} View only</span>
          <button className="lnk" onClick={() => setParams(true)}>parameters r{run.id ? run.cfgRev : rev}</button>
          <button className="lnk" onClick={() => setOpen(!open)}>{open ? 'hide pipeline' : 'show pipeline'}</button>
        </div>
      </div>
      {open && <div className="estrip-fd"><FlowDiagram /></div>}
      {open && (
        <div className="estrip-b">
          <div className="pane grow"><Label right="live · read only">Wire</Label><Wire limit={7} /></div>
          <div className="pane"><Label right="engine log">Console</Label><Console lines={60} /></div>
        </div>
      )}
      {params && <Modal title={<>{I.lock} Search parameters — set by the delivery team</>} onClose={() => setParams(false)}><ParamsReadOnly cfg={cfg} rev={rev} /><div className="modal-f"><span className="note">Sales can read these but not change them. Ask delivery to adjust keywords, regions or thresholds.</span></div></Modal>}
    </div>
  )
}

// ---------- page ----------
export function Sales() {
  const signals = useEngine((s) => s.signals)
  const run = useEngine((s) => s.run)
  const wf = useDesk((s) => s.wf)
  const now = useNow(30_000)
  const [band, setBand] = useState<'all' | Band>('all')
  const [status, setStatus] = useState('open')
  const [vert, setVert] = useState('all')
  const [q, setQ] = useState('')
  const [cold, setCold] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const mountedAt = useRef(Date.now())

  const all = useMemo(() => Object.values(signals).filter((s) => s.phase !== 'scoring'), [signals])
  const visible = all.filter((s) => cold || s.delivered || s.phase === 'enriching')
  const rows = visible
    .filter((s) => band === 'all' || s.band === band)
    .filter((s) => { const st = wfOf(wf, s.id).status; return status === 'all' || (status === 'open' ? st !== 'dismissed' : st === status) })
    .filter((s) => vert === 'all' || s.vertical === vert)
    .filter((s) => !q || `${companyById.get(s.companyId)!.name} ${s.city} ${s.whyNow}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.score - a.score || b.detectedAt - a.detectedAt)
  const count = (b: Band) => visible.filter((s) => s.band === b).length
  const mineN = visible.filter((s) => wfOf(wf, s.id).owner === ME.name).length

  return (
    <div className="sales">
      <EngineStrip />
      <div className="sales-h">
        <div>
          <span className="eyebrow">Sales desk · {ME.name}</span>
          <h1>Signals{run.id ? <small> from scan #{run.id}</small> : null}</h1>
        </div>
        <div className="tally">
          <div className="b-hot"><b>{count('hot')}</b><span>hot</span></div>
          <div className="b-warm"><b>{count('warm')}</b><span>warm</span></div>
          <div className="b-cold"><b>{count('cold')}</b><span>cold</span></div>
          <div><b>{mineN}</b><span>claimed by me</span></div>
        </div>
      </div>

      <div className="filters">
        <div className="seg">
          {(['all', 'hot', 'warm', 'cold'] as const).map((b) => (<button key={b} className={band === b ? 'on' : ''} onClick={() => setBand(b)}>{b}{b !== 'all' && <i>{count(b)}</i>}</button>))}
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="open">Open (not dismissed)</option><option value="new">New</option><option value="claimed">Claimed</option><option value="converted">Converted</option><option value="dismissed">Dismissed</option><option value="all">All statuses</option>
        </select>
        <select value={vert} onChange={(e) => setVert(e.target.value)}>
          <option value="all">All verticals</option>{VERTICALS.map((v) => (<option key={v.key} value={v.key}>{v.label}</option>))}
        </select>
        <input className="search" placeholder="Search account, city, reason" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="chk"><input type="checkbox" checked={cold} onChange={(e) => setCold(e.target.checked)} />show stored cold signals</label>
        <span className="grow" /><span className="mono dim">{rows.length} shown</span>
      </div>

      <div className="tblwrap">
        <table className="tbl sig">
          <thead><tr><th style={{ width: 92 }}>Score</th><th style={{ width: 70 }}>Intent</th><th>Account</th><th>Signal</th><th>Why now</th><th style={{ width: 56 }}>Age</th><th style={{ width: 118 }}>Contacts</th><th style={{ width: 150 }}>Status</th></tr></thead>
          <tbody>
            {rows.map((s) => {
              const co = companyById.get(s.companyId)!
              const w = wfOf(wf, s.id)
              const ver = s.contactIds.filter((i) => contactById.get(i)!.emailStatus === 'verified').length
              return (
                <tr key={s.id} className={`r-${s.band}${w.status === 'dismissed' ? ' off' : ''}${s.detectedAt > mountedAt.current - 1500 ? ' arr' : ''}`} onClick={() => setOpen(s.id)}>
                  <td><ScoreCell score={s.score} band={s.band} /></td>
                  <td><BandTag band={s.band} /></td>
                  <td><b>{co.name}</b><span className="sub">{vShort(s.vertical)} · {s.city}</span></td>
                  <td>{tLabel(s.trigger)}<span className="sub">{[s.mw && `${s.mw} MW`, s.capexCr && `₹${s.capexCr.toLocaleString('en-IN')} cr`, s.itemIds.length > 1 && `${s.itemIds.length} sources`].filter(Boolean).join(' · ') || sourceById.get(itemById.get(s.primaryId)!.src)!.name}</span></td>
                  <td className="why">{s.whyNow}</td>
                  <td className="mono">{fmtAge(s.publishedAt, now)}</td>
                  <td className="mono nw">{s.phase === 'enriching' ? <span className="pending">enriching…</span> : <>{ver}<span className="dim">/{s.contactIds.length} verified</span></>}</td>
                  <td>
                    <span className={`st st-${w.status}`}>{w.status}</span>
                    <span className="marks">{briefAt(s, w) && <i title="Brief sent">{I.mail}</i>}{w.crmPushedAt && <i title="In CRM">{I.db}</i>}{w.touched && <i title="Outreach logged">{I.send}</i>}</span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="empty">
            {all.length === 0 ? (<><b>No signals yet.</b><span>This table fills by itself while the engine runs. Nothing needs to be refreshed.</span></>) : (<><b>Nothing matches these filters.</b><span>Clear a filter to see more.</span></>)}
          </div>
        )}
      </div>

      <Drawer open={!!open} onClose={() => setOpen(null)} width={680}>{open && <SignalDrawer id={open} onClose={() => setOpen(null)} />}</Drawer>
    </div>
  )
}

