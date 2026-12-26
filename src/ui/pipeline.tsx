import { useMemo } from 'react'
import { FIT_LABEL, POLL_ORDER, companyById, itemById, sourceById } from '../data'
import { fmtClock } from '../engine/rules'
import { funnel } from '../engine/scan'
import { useDesk, useEngine } from '../store'
import type { FeedItem, ItemRun, ItemStage, ScorePart } from '../types'
import { Close, Highlight, I, KV, Score } from './bits'

const ORDER: ItemStage[] = ['fetched', 'rules', 'model', 'dedupe', 'score', 'group', 'enrich', 'delivered']
const NEXT: Record<ItemStage, string> = { fetched: 'Checking your filters', rules: 'Reading the article', model: 'Checking for duplicates', dedupe: 'Scoring', score: 'Choosing who to contact', group: 'Finding emails', enrich: 'Sending to sales', delivered: 'Done' }
export const cap = (s = '') => s.charAt(0).toUpperCase() + s.slice(1)
export const ago = (h: number) => (h < 36 ? `${Math.round(h)} hours ago` : `${Math.round(h / 24)} days ago`)

/** what the engine is doing now, and how many items are left after each step */
export function ScanProgress({ children }: { children?: React.ReactNode }) {
  const run = useEngine((s) => s.run)
  const signals = useEngine((s) => s.signals)
  const f = useMemo(() => funnel(run, signals), [run, signals])
  const running = run.status === 'running'
  const src = POLL_ORDER.find((s) => run.sources[s]?.status === 'poll')
  const settled = Object.values(run.items).filter((i) => i.outcome !== 'live').length
  const pct = !run.id ? 0 : running ? Math.min(99, (settled / (f.total || 1)) * 100) : 100
  const steps = [
    { n: f.fetched, k: 'Articles read' }, { n: f.rulesPass, k: 'Match your filters' }, { n: f.modelPass, k: 'Real buying signals' },
    { n: f.unique, k: 'After removing duplicates' }, { n: f.delivered, k: 'Sent to sales' },
  ]
  return (
    <section className="scan" aria-label="Scan progress">
      <div className="scan-h">
        <b role="status">{running ? <><i className="spin" />{src ? `Reading ${sourceById.get(src)!.name}` : 'Finishing the last items'}</> : run.id ? <><span className="okc">{I.check}</span>Scan finished at {fmtClock(run.endedAt).slice(0, 5)}</> : 'No scan yet'}</b>
        {children}
      </div>
      <div className="bar"><i style={{ width: `${pct}%` }} /></div>
      <ol className="steps">{steps.map((s) => (<li key={s.k}><b>{s.n}</b><span>{s.k}</span></li>))}</ol>
    </section>
  )
}

export function Outcome({ ir }: { ir: ItemRun }) {
  const sig = useEngine((s) => (ir.signalId ? s.signals[ir.signalId] : undefined))
  if (ir.outcome === 'live') return <span className="oc live"><i className="spin" />{NEXT[ir.stage]}</span>
  if (ir.outcome === 'drop') return <span className="oc">{cap(ir.reason)}</span>
  if (ir.outcome === 'merged') return <span className="oc">Duplicate, merged</span>
  return sig ? <span className="oc"><Score score={sig.score} band={sig.band} />{ir.outcome === 'stored' && 'Saved, not sent'}</span> : null
}

export function FeedRows({ ids, onPick }: { ids: string[]; onPick?: (id: string) => void }) {
  const run = useEngine((s) => s.run)
  const cfg = useDesk((s) => s.cfg)
  return (
    <table className="tbl feed">
      <thead><tr><th>Article</th><th className="c-src">Source</th><th className="c-res">Result</th></tr></thead>
      <tbody>
        {ids.map((id) => {
          const it = itemById.get(id)!
          const ir = run.items[id]
          if (!ir) return null
          const title = <Highlight text={it.title} words={ir.matched ?? []} neg={ir.outcome === 'drop' && ir.stage === 'rules' ? cfg.exclude : []} />
          return (
            <tr key={id} className={`${onPick ? 'click ' : ''}o-${ir.outcome}`} onClick={() => onPick?.(id)}>
              <td>{onPick ? <button className="name">{title}</button> : <span className="name">{title}</span>}</td>
              <td className="c-src">{sourceById.get(it.src)!.name}<small>{ago(it.ageH)}</small></td>
              <td className="c-res"><Outcome ir={ir} /></td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

/** what the model returned for one item, as the JSON the pipeline stores */
const extractionOf = (it: FeedItem) => {
  const a = it.a
  if (!a.rel) return { relevant: false, reason: a.why }
  return {
    relevant: true, company: companyById.get(a.co!)?.legal ?? a.co, project_location: a.city, vertical: a.vertical, trigger_type: a.trigger, event_key: a.event,
    facts: { mw: a.mw ?? null, capex_cr: a.capexCr ?? null, acres: a.acres ?? null }, fit_terms: (a.fit ?? []).map((f) => FIT_LABEL[f]), stage: a.stage,
  }
}

export function Inspector({ id, onClose }: { id: string; onClose: () => void }) {
  const it = itemById.get(id)!
  const ir = useEngine((s) => s.run.items[id])
  const sig = useEngine((s) => (ir?.signalId ? s.signals[ir.signalId] : undefined))
  const cfg = useDesk((s) => s.cfg)
  if (!ir) return null
  const read = ORDER.indexOf(ir.stage) >= 2
  return (
    <>
      <header className="dr-h"><div><h2>{it.title}</h2><p>{sourceById.get(it.src)!.name}, {ago(it.ageH)}</p></div><Close onClick={onClose} /></header>
      <div className="dr-b">
        <div className="verdict"><span>Result</span><Outcome ir={ir} /></div>
        <section><h3>Article</h3><p><Highlight text={it.body} words={ir.matched ?? cfg.include} neg={cfg.exclude} /></p>{it.fields && <KV rows={it.fields.map(([k, v]) => [k, v])} />}</section>
        <section><h3>Filter checks</h3>
          <ul className="checks">{(ir.checks ?? []).map((c) => (<li key={c.name} className={c.ok ? 'ok' : 'bad'}>{c.ok ? I.check : I.x}<b>{cap(c.name)}</b><span>{c.detail}</span></li>))}</ul>
        </section>
        {sig && ir.outcome !== 'merged' && sig.breakdown.length > 0 && <section><h3>Score</h3><Breakdown id={sig.id} /></section>}
        {ir.outcome === 'merged' && <section><h3>Duplicate</h3><p>This is the {ir.reason}. It counts as one more source for that signal, and sales is not told twice.</p></section>}
        <section>{read ? <details><summary>What the AI extracted (JSON)</summary><pre>{JSON.stringify(extractionOf(it), null, 2)}</pre></details> : ir.outcome === 'drop' && <p className="note">Stopped by your filters, so it was never sent to the AI and cost nothing.</p>}</section>
      </div>
    </>
  )
}

const PART: Record<string, string> = { 'Trigger type': 'Type of signal', 'Vertical priority': 'Customer type', 'Priority corridor': 'Priority city', 'Product fit terms': 'Product fit', 'Project scale': 'Project size', Freshness: 'How recent', Corroboration: 'Extra sources', 'Account stacking': 'Other signals at this company', 'Stage penalty': 'Already public or awarded' }
const NOTE: Record<string, string> = { land: 'Land deal', expansion: 'New facility or expansion', hiring: 'Hiring', partner: 'Partner deal', tender: 'Tender', DC: 'Data centers', CDU: 'CDU manufacturers', EPC: 'EPC firms', OG: 'Oil, gas & process', DEF: 'Defense' }
export const partText = (p: ScorePart): [string, string] => [PART[p.label] ?? p.label, NOTE[p.note] ?? cap(p.note)]
export function Breakdown({ id }: { id: string }) {
  const sig = useEngine((s) => s.signals[id])
  if (!sig) return null
  return (
    <table className="bd"><tbody>
      {sig.breakdown.map((p, i) => (<tr key={i} className={p.pts < 0 ? 'neg' : p.pts === 0 ? 'zero' : ''}><td>{partText(p)[0]}<small>{partText(p)[1]}</small></td><td>{p.pts > 0 ? '+' : p.pts < 0 ? '−' : ''}{Math.abs(p.pts)}</td></tr>))}
      <tr className="total"><td>Total score</td><td><Score score={sig.score} band={sig.band} /></td></tr>
    </tbody></table>
  )
}

export function TechLog() {
  const log = useEngine((s) => s.run.log)
  return <pre className="log">{log.length ? log.map((l) => `${fmtClock(l.t)}  ${l.tag.padEnd(8)} ${l.text}`).join('\n') : 'The log fills while a scan runs.'}</pre>
}
