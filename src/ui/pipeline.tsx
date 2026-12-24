import { useEffect, useMemo, useRef } from 'react'
import { companyById, itemById, sourceById, POLL_ORDER, FIT_LABEL } from '../data'
import { fmtClock } from '../engine/rules'
import { funnel } from '../engine/scan'
import { useDesk, useEngine } from '../store'
import type { FeedItem, ItemRun, ItemStage } from '../types'
import { BandTag, Highlight, KV, Label } from './bits'

export const STAGES: { key: ItemStage; label: string; verb: string }[] = [
  { key: 'fetched', label: 'Fetch', verb: 'fetched' },
  { key: 'rules', label: 'Rules', verb: 'rule check' },
  { key: 'model', label: 'Model', verb: 'model reading' },
  { key: 'dedupe', label: 'Dedupe', verb: 'deduping' },
  { key: 'score', label: 'Score', verb: 'scoring' },
  { key: 'group', label: 'Group', verb: 'mapping roles' },
  { key: 'enrich', label: 'Enrich', verb: 'enriching' },
  { key: 'delivered', label: 'Deliver', verb: 'delivering' },
]
const idx = (s: ItemStage) => STAGES.findIndex((x) => x.key === s)

export function FunnelStrip({ compact }: { compact?: boolean }) {
  const run = useEngine((s) => s.run)
  const signals = useEngine((s) => s.signals)
  const f = useMemo(() => funnel(run, signals), [run, signals])
  const cells = [
    { k: 'Fetched', n: f.fetched, of: f.total, note: `${Object.keys(run.sources).length || POLL_ORDER.length} sources` },
    { k: 'Passed rules', n: f.rulesPass, of: f.fetched, note: f.droppedRules ? `−${f.droppedRules} by rules` : 'keyword · region · age' },
    { k: 'Passed model', n: f.modelPass, of: f.rulesPass, note: f.droppedModel ? `−${f.droppedModel} not a signal` : 'relevance + extraction' },
    { k: 'Unique events', n: f.unique, of: f.modelPass, note: f.merged ? `${f.merged} duplicates merged` : 'cross-source dedupe' },
    { k: 'Enriched', n: f.enriched, of: f.unique, note: `${run.credits} credits used` },
    { k: 'To sales desk', n: f.delivered, of: f.enriched, note: f.stored ? `${f.stored} stored cold` : 'above delivery floor', accent: true },
  ]
  return (
    <div className={`funnel${compact ? ' compact' : ''}`}>
      {cells.map((c, i) => (
        <div key={c.k} className={`fcell${c.accent ? ' accent' : ''}`}>
          <span className="fk">{String(i + 1).padStart(2, '0')} {c.k}</span>
          <b className="fn">{c.n}</b>
          <span className="fbar"><span style={{ width: `${c.of ? Math.min(100, (c.n / c.of) * 100) : 0}%` }} /></span>
          {!compact && <span className="fnote">{c.note}</span>}
        </div>
      ))}
    </div>
  )
}

export function Track({ ir }: { ir: ItemRun }) {
  const at = idx(ir.stage)
  return (
    <span className={`track o-${ir.outcome}`} title={STAGES.map((s) => s.label).join(' → ')}>
      {STAGES.map((s, i) => {
        let c = ''
        if (ir.outcome === 'drop') c = i < at ? 'on' : i === at ? 'bad' : ''
        else if (ir.outcome === 'merged') c = i < at ? 'on' : i === at ? 'mrg' : ''
        else if (ir.outcome === 'live') c = i < at ? 'on' : i === at ? 'now' : ''
        else c = 'on'
        return <i key={s.key} className={c} />
      })}
    </span>
  )
}

export function Verdict({ ir }: { ir: ItemRun }) {
  const signals = useEngine((s) => s.signals)
  if (ir.outcome === 'live') return <span className="vd live">{STAGES[Math.min(idx(ir.stage) + 1, 7)].verb}…</span>
  if (ir.outcome === 'drop') return <span className="vd drop">{ir.reason}</span>
  if (ir.outcome === 'merged') return <span className="vd merged">merged · {ir.reason}</span>
  const sig = ir.signalId ? signals[ir.signalId] : undefined
  if (!sig) return null
  return (
    <span className={`vd ${ir.outcome}`}>
      <b className="mono">{sig.score}</b> <BandTag band={sig.band} /> {ir.outcome === 'stored' ? <em>stored, not sent</em> : <em>→ sales desk</em>}
    </span>
  )
}

export function Wire({ limit, onPick, picked }: { limit?: number; onPick?: (id: string) => void; picked?: string | null }) {
  const run = useEngine((s) => s.run)
  const cfg = useDesk((s) => s.cfg)
  const ids = useMemo(() => { const r = [...run.order].reverse(); return limit ? r.slice(0, limit) : r }, [run.order, limit])
  if (!ids.length) return <div className="wire-empty">No items yet. The wire fills as sources are polled.</div>
  return (
    <div className="wire">
      {ids.map((id) => {
        const it = itemById.get(id)!
        const ir = run.items[id]
        if (!ir) return null
        return (
          <button key={id} className={`wrow o-${ir.outcome}${picked === id ? ' picked' : ''}`} onClick={() => onPick?.(id)} disabled={!onPick}>
            <span className="wsrc">{it.src}</span>
            <span className={`wkind k-${it.kind}`}>{it.kind}</span>
            <span className="wtitle"><Highlight text={it.title} words={ir.matched ?? []} neg={ir.outcome === 'drop' && ir.stage === 'rules' ? cfg.exclude : []} /></span>
            <Track ir={ir} />
            <Verdict ir={ir} />
          </button>
        )
      })}
    </div>
  )
}

export function Console({ lines = 400 }: { lines?: number }) {
  const log = useEngine((s) => s.run.log)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight }, [log.length])
  return (
    <div className="console" ref={ref}>
      {log.length === 0 && <div className="cl dim"><span className="ct">--:--:--</span><span className="cg">IDLE</span><span>engine waiting for a scan</span></div>}
      {log.slice(-lines).map((l, i) => (
        <div key={i} className={`cl ${l.tone ?? ''}`}>
          <span className="ct">{fmtClock(l.t)}</span><span className="cg">{l.tag}</span><span>{l.text}</span>
        </div>
      ))}
    </div>
  )
}

/** what the model returned for one item, as the JSON the pipeline stores */
export const extractionOf = (it: FeedItem) => {
  const a = it.a
  if (!a.rel) return { relevant: false, reason: a.why }
  return {
    relevant: true,
    company: companyById.get(a.co!)?.legal ?? a.co,
    project_location: a.city,
    vertical: a.vertical,
    trigger_type: a.trigger,
    event_key: a.event,
    facts: { mw: a.mw ?? null, capex_cr: a.capexCr ?? null, acres: a.acres ?? null },
    fit_terms: (a.fit ?? []).map((f) => FIT_LABEL[f]),
    stage: a.stage,
  }
}

export function Inspector({ id }: { id: string }) {
  const it = itemById.get(id)!
  const ir = useEngine((s) => s.run.items[id])
  const sig = useEngine((s) => (ir?.signalId ? s.signals[ir.signalId] : undefined))
  const cfg = useDesk((s) => s.cfg)
  const src = sourceById.get(it.src)!
  if (!ir) return null
  const reachedModel = idx(ir.stage) >= 2
  return (
    <div className="insp">
      <div className="sheet-h"><span>Item inspection</span><span>{id}</span></div>
      <header className="dr-h">
        <div>
          <span className="eyebrow">{src.name} · {it.kind} · {it.id}</span>
          <h2>{it.title}</h2>
        </div>
      </header>
      <div className="dr-body">
        <section>
          <Label right={`published ${it.ageH < 36 ? `${Math.round(it.ageH)} h` : `${Math.round(it.ageH / 24)} d`} ago`}>Raw item</Label>
          <p className="raw"><Highlight text={it.body} words={ir.matched ?? cfg.include} neg={cfg.exclude} /></p>
          {it.fields && <KV rows={it.fields.map(([k, v]) => [k, v])} />}
        </section>
        <section>
          <Label right="deterministic · no model cost">Step 1 · rule checks</Label>
          <ul className="checks">
            {(ir.checks ?? []).map((c) => (
              <li key={c.name} className={c.ok ? 'ok' : 'bad'}><i>{c.ok ? 'PASS' : 'FAIL'}</i><b>{c.name}</b><span>{c.detail}</span></li>
            ))}
            {!ir.checks && <li className="dim"><span>waiting…</span></li>}
          </ul>
        </section>
        <section>
          <Label right="structured JSON schema">Step 2 · model extraction</Label>
          {reachedModel ? <pre className="json">{JSON.stringify(extractionOf(it), null, 2)}</pre> : <p className="note">{ir.outcome === 'drop' ? 'Never sent to the model: stopped by a rule check, so it cost nothing.' : 'Queued for the model.'}</p>}
        </section>
        {ir.outcome === 'merged' && <section><Label>Step 3 · dedupe</Label><p className="note">Merged into <b className="mono">{ir.signalId}</b>: {ir.reason}. It adds a corroborating source to that signal’s score and no second brief is sent.</p></section>}
        {sig && ir.outcome !== 'merged' && sig.breakdown.length > 0 && (
          <section>
            <Label right={<><b className="mono">{sig.score}</b> / 100</>}>Step 4 · score</Label>
            <Breakdown id={sig.id} />
          </section>
        )}
      </div>
    </div>
  )
}

export function Breakdown({ id }: { id: string }) {
  const sig = useEngine((s) => s.signals[id])
  if (!sig) return null
  const max = Math.max(...sig.breakdown.map((p) => Math.abs(p.pts)), 1)
  return (
    <div className="bd">
      {sig.breakdown.map((p, i) => (
        <div key={i} className={`bdrow${p.pts < 0 ? ' neg' : p.pts === 0 ? ' zero' : ''}`}>
          <span className="bdl">{p.label}</span>
          <span className="bdbar"><span style={{ width: `${(Math.abs(p.pts) / max) * 100}%` }} /></span>
          <b className="mono">{p.pts > 0 ? '+' : ''}{p.pts}</b>
          <span className="bdn">{p.note}</span>
        </div>
      ))}
      <div className="bdrow total"><span className="bdl">Intent score</span><span /><b className="mono">{sig.score}</b><span className="bdn"><BandTag band={sig.band} /></span></div>
    </div>
  )
}
