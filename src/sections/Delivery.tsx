import { useState, type ReactNode } from 'react'
import { ARCHETYPES, CORRIDORS, FEED, POLL_ORDER, STATES, TRIGGERS, VERTICALS, sourceById } from '../data'
import { startScan } from '../engine/scan'
import { resetCfg, setCfg, useDesk, useEngine } from '../store'
import type { Config, Vertical, Weights } from '../types'
import { Close, Drawer, I, Popover, Tabs, Toggle, usePage } from '../ui/bits'
import { FeedRows, Inspector, ScanProgress, TechLog } from '../ui/pipeline'

const up = (p: Partial<Config>) => setCfg((c) => ({ ...c, ...p }))
const flip = <T,>(a: T[], x: T) => (a.includes(x) ? a.filter((y) => y !== x) : [...a, x])

function Words({ list, onChange, label }: { list: string[]; onChange: (l: string[]) => void; label: string }) {
  const [v, setV] = useState('')
  const add = () => { const t = v.trim(); if (t && !list.some((x) => x.toLowerCase() === t.toLowerCase())) onChange([...list, t]); setV('') }
  return (
    <div className="words">
      {list.map((k) => (<span key={k}>{k}<button onClick={() => onChange(list.filter((x) => x !== k))} aria-label={`Remove ${k}`}>×</button></span>))}
      <input value={v} aria-label={label} placeholder="Type a word, press Enter" onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add() } }} onBlur={add} />
    </div>
  )
}
const Num = ({ v, on, max = 60, label }: { v: number; on: (n: number) => void; max?: number; label: string }) => (
  <label className="numrow"><span>{label}</span><input type="number" value={v} min={0} max={max} onChange={(e) => on(Math.max(0, Math.min(max, Number(e.target.value) || 0)))} /></label>
)
const Slide = ({ label, v, min, max, on, unit = '' }: { label: string; v: number; min: number; max: number; on: (n: number) => void; unit?: string }) => (
  <label className="slide"><span>{label}</span><b>{v}{unit}</b><input type="range" min={min} max={max} value={v} onChange={(e) => on(+e.target.value)} /></label>
)

/** a dropdown of checkboxes, with the summary shown on the closed button */
function Pick({ title, items, on, onFlip, onAll }: { title: string; items: { key: string; label: string; hint?: string }[]; on: (k: string) => boolean; onFlip: (k: string) => void; onAll: (all: boolean) => void }) {
  const [open, setOpen] = useState(false)
  const sel = items.filter((i) => on(i.key))
  const text = sel.length === items.length ? 'All' : sel.length === 0 ? 'None selected' : sel.length <= 2 ? sel.map((s) => s.label).join(', ') : `${sel.length} of ${items.length} selected`
  return (
    <div className="field"><h3>{title}</h3>
      <Popover label={<><span className="sr">{title}: </span>{text}</>} open={open} setOpen={setOpen}>
        <label className="opt all"><input type="checkbox" checked={sel.length === items.length} onChange={() => onAll(sel.length !== items.length)} /><span>Select all</span></label>
        {items.map((i) => (<label key={i.key} className="opt"><input type="checkbox" checked={on(i.key)} onChange={() => onFlip(i.key)} /><span>{i.label}{i.hint && <small>{i.hint}</small>}</span></label>))}
      </Popover>
    </div>
  )
}

const Sec = ({ title, note, children, open }: { title: string; note: string; children: ReactNode; open?: boolean }) => (
  <details className="sec" open={open}><summary><b>{title}</b><span>{note}</span></summary><div>{children}</div></details>
)
const MODS: [keyof Weights, string][] = [['corridor', 'In a priority city'], ['fit', 'Each product match (up to 3)'], ['scale', 'Large project'], ['fresh', 'Published in the last 3 days'], ['corroboration', 'Each extra source (up to 2)'], ['stack', 'Another signal at the same company'], ['published', 'Minus: tender already public'], ['awarded', 'Minus: already awarded']]

function MoreSettings({ onClose, keywords }: { onClose: () => void; keywords?: ReactNode }) {
  const cfg = useDesk((s) => s.cfg)
  const [v, setV] = useState<Vertical>('dc')
  const w = (k: keyof Weights, n: number) => setCfg((c) => ({ ...c, weights: { ...c.weights, [k]: n } }))
  return (
    <>
      <header className="dr-h"><div><h2>More settings</h2><p>Changes are saved as you make them and apply to the next scan.</p></div><Close onClick={onClose} /></header>
      <div className="dr-b">
        <Sec open title="Hot, warm and cold" note={`Hot from ${cfg.hot}, warm from ${cfg.warm}`}>
          <Slide label="Hot from" v={cfg.hot} min={cfg.warm + 5} max={95} on={(hot) => up({ hot })} />
          <Slide label="Warm from" v={cfg.warm} min={10} max={cfg.hot - 5} on={(warm) => up({ warm })} />
          <Slide label="Send to sales from" v={cfg.minDeliver} min={0} max={90} on={(minDeliver) => up({ minDeliver })} />
          <p className="note">Signals below this score are saved in the CRM but not sent to sales.</p>
        </Sec>
        {keywords && <Sec title="Keywords" note={`${cfg.include.length} to look for, ${cfg.exclude.length} to skip`}>{keywords}</Sec>}
        <Sec title="Priority cities" note={`${cfg.corridors.length} selected`}>
          <div className="optgrid">{CORRIDORS.map((c) => (<label key={c} className="opt"><input type="checkbox" checked={cfg.corridors.includes(c)} onChange={() => up({ corridors: flip(cfg.corridors, c) })} /><span>{c}</span></label>))}</div>
        </Sec>
        <Sec title="Points" note="How the score adds up">
          {TRIGGERS.map((t) => (<Num key={t.key} label={t.label} v={cfg.weights[t.key]} on={(n) => w(t.key, n)} />))}
          {MODS.map(([k, l]) => (<Num key={k} label={l} v={cfg.weights[k]} on={(n) => w(k, n)} />))}
        </Sec>
        <Sec title="Who to contact" note="Job roles to look up">
          <select value={v} aria-label="Customer type" onChange={(e) => setV(e.target.value as Vertical)}>{VERTICALS.map((x) => (<option key={x.key} value={x.key}>{x.label}</option>))}</select>
          {ARCHETYPES[v].map((a) => (<label key={a.key} className="opt"><input type="checkbox" checked={cfg.personas[a.key]} onChange={(e) => up({ personas: { ...cfg.personas, [a.key]: e.target.checked } })} /><span>{a.label}</span></label>))}
          <Num label="Contact lookups allowed per scan" v={cfg.creditCap} max={500} on={(creditCap) => up({ creditCap })} />
        </Sec>
        <div className="switch"><span><b>Email hot signals to sales automatically</b><small>Warm signals wait for the rep to open them.</small></span><Toggle label="Email hot signals automatically" on={cfg.autoBrief} onChange={(autoBrief) => up({ autoBrief })} /></div>
      </div>
      <footer className="dr-f"><button className="btn" onClick={resetCfg}>Restore defaults</button><button className="btn primary" onClick={onClose}>Done</button></footer>
    </>
  )
}

const V_ITEMS = VERTICALS
const T_ITEMS = TRIGGERS
const S_ITEMS = STATES.map((s) => ({ key: s, label: s }))
type Trig = keyof Config['triggers']
const setV = (k: string) => setCfg((c) => ({ ...c, verticals: { ...c.verticals, [k]: !c.verticals[k as Vertical] } }))
const allV = (a: boolean) => setCfg((c) => ({ ...c, verticals: Object.fromEntries(VERTICALS.map((v) => [v.key, a])) as Config['verticals'] }))
const setT = (k: string) => setCfg((c) => ({ ...c, triggers: { ...c.triggers, [k]: !c.triggers[k as Trig] } }))
const allT = (a: boolean) => setCfg((c) => ({ ...c, triggers: Object.fromEntries(TRIGGERS.map((t) => [t.key, a])) as Config['triggers'] }))
const setS = (k: string) => setCfg((c) => ({ ...c, regions: flip(c.regions, k) }))
const allS = (a: boolean) => up({ regions: a ? [...STATES] : [] })

const Days = () => {
  const d = useDesk((s) => s.cfg.freshnessDays)
  return <div className="field"><h3>Published in</h3><select aria-label="Published in" value={d} onChange={(e) => up({ freshnessDays: +e.target.value })}>{[7, 14, 30, 60].map((x) => (<option key={x} value={x}>Last {x} days</option>))}</select></div>
}
const Picks = () => {
  const cfg = useDesk((s) => s.cfg)
  return (
    <>
      <Pick title="Customer type" items={V_ITEMS} on={(k) => cfg.verticals[k as Vertical]} onFlip={setV} onAll={allV} />
      <Pick title="Buying signal" items={T_ITEMS} on={(k) => cfg.triggers[k as Trig]} onFlip={setT} onAll={allT} />
      <Pick title="States" items={S_ITEMS} on={(k) => cfg.regions.includes(k)} onFlip={setS} onAll={allS} />
      <Days />
    </>
  )
}
const Keywords = () => {
  const cfg = useDesk((s) => s.cfg)
  return (
    <>
      <details className="kw"><summary>Must mention one of <em>{cfg.include.length}</em></summary><Words label="Add a keyword" list={cfg.include} onChange={(include) => up({ include })} /></details>
      <details className="kw"><summary>Skip if it mentions <em>{cfg.exclude.length}</em></summary><Words label="Add a word to skip" list={cfg.exclude} onChange={(exclude) => up({ exclude })} /></details>
    </>
  )
}

function useScanState() {
  const run = useEngine((s) => s.run)
  const cfg = useDesk((s) => s.cfg)
  const rev = useDesk((s) => s.cfgRev)
  const running = run.status === 'running'
  const none = !Object.values(cfg.verticals).some(Boolean) || !Object.values(cfg.triggers).some(Boolean) || !cfg.regions.length
  return { run, cfg, running, none, stale: run.id > 0 && !running && run.cfgRev !== rev }
}
const ScanButton = ({ onStart }: { onStart?: () => void }) => {
  const { run, running, none } = useScanState()
  return <button className="btn primary" onClick={() => { startScan(); onStart?.() }} disabled={running || none}>{running ? <><i className="spin" />Scanning</> : run.id ? 'Scan again' : 'Start scan'}</button>
}
const Notices = () => {
  const { stale, none } = useScanState()
  return none ? <p className="stale">Choose at least one customer type, signal and state.</p> : stale ? <p className="stale">Settings changed. Scan again to update the results.</p> : null
}

function SourceTable() {
  const run = useEngine((s) => s.run)
  return (
    <table className="tbl"><thead><tr><th>Source</th><th>Articles</th><th>Status</th></tr></thead>
      <tbody>{POLL_ORDER.map((sid) => { const s = sourceById.get(sid)!; const r = run.sources[sid]; return (<tr key={sid}><td><span className="name">{s.name}</span><small>{s.detail}</small></td><td>{r?.got ?? 0} of {r?.total ?? FEED.filter((f) => f.src === sid).length}</td><td>{r?.status === 'done' ? <span className="oc okc">{I.check}Read</span> : r?.status === 'poll' ? <span className="oc live"><i className="spin" />Reading</span> : <span className="oc">Waiting</span>}</td></tr>) })}</tbody></table>
  )
}

type View = 'all' | 'sent' | 'skipped' | 'sources' | 'log'
function Results({ onPick, sources = true }: { onPick: (id: string) => void; sources?: boolean }) {
  const run = useEngine((s) => s.run)
  const [view, setView] = useState<View>('all')
  const all = [...run.order].reverse()
  const sent = all.filter((i) => run.items[i]?.outcome === 'pass')
  const skipped = all.filter((i) => ['drop', 'merged', 'stored'].includes(run.items[i]?.outcome))
  const { view: ids, pager } = usePage(view === 'sent' ? sent : view === 'skipped' ? skipped : all, `${view}${run.id}`)
  const items: { key: View; label: string; n?: number }[] = [{ key: 'all', label: 'All articles', n: all.length }, { key: 'sent', label: 'Sent to sales', n: sent.length }, { key: 'skipped', label: 'Not sent', n: skipped.length }]
  if (sources) items.push({ key: 'sources', label: 'Sources', n: POLL_ORDER.length })
  items.push({ key: 'log', label: 'Technical log' })
  return (
    <div>
      <Tabs label="Show" value={view} onChange={setView} items={items} />
      <div className="card">
        {view === 'log' ? <TechLog /> : view === 'sources' ? <SourceTable /> : ids.length ? <><FeedRows ids={ids} onPick={onPick} />{pager}</> : <div className="empty"><b>{run.id ? 'Nothing here yet' : 'No scan yet'}</b><span>Articles appear here as the scan reads them.</span></div>}
      </div>
    </div>
  )
}

const Boxes = ({ title, items, on, onFlip, onAll }: { title: string; items: { key: string; label: string; hint?: string }[]; on: (k: string) => boolean; onFlip: (k: string) => void; onAll: (a: boolean) => void }) => {
  const full = items.every((i) => on(i.key))
  return (
    <fieldset><legend>{title}</legend><button className="lnk" onClick={() => onAll(!full)}>{full ? 'Clear all' : 'Select all'}</button>
      <div>{items.map((i) => (<label key={i.key} className="opt"><input type="checkbox" checked={on(i.key)} onChange={() => onFlip(i.key)} /><span>{i.label}{i.hint && <small>{i.hint}</small>}</span></label>))}</div>
    </fieldset>
  )
}

export function Delivery({ design }: { design: 1 | 2 | 3 }) {
  const { run, cfg, running } = useScanState()
  const [pick, setPick] = useState<string | null>(null)
  const [more, setMore] = useState(false)
  const [edit, setEdit] = useState(run.id === 0)
  const moreBtn = <button className="btn" onClick={() => setMore(true)}>{I.settings}More settings</button>
  const toSales = !running && run.id > 0 && <a className="btn" href="#/sales">Open sales desk</a>
  const nOn = (o: Record<string, boolean>) => Object.values(o).filter(Boolean).length
  const start = (
    <div className="start"><h2>Find companies that are about to buy</h2>
      <p>Choose what to look for, then start the scan. It reads {POLL_ORDER.length} sources, from land registers to trade news, and sends the best matches to the sales desk.</p></div>
  )

  return (
    <>
      {design === 1 && (
        <div className="split">
          <aside className="panel"><h1>Search</h1><Picks /><Keywords /><div className="panel-f"><Notices /><ScanButton />{moreBtn}</div></aside>
          <main className="page">{run.id === 0 ? start : <><ScanProgress>{toSales}</ScanProgress><Results onPick={setPick} /></>}</main>
        </div>
      )}
      {design === 2 && (
        <main className="page">
          <div className="page-h"><h1>Find buyers</h1><span className="grow" />{toSales}{moreBtn}</div>
          <div className="searchbar"><Picks /><ScanButton /></div>
          <Notices />
          {run.id === 0 ? start : <div className="two"><Results onPick={setPick} sources={false} /><aside><ScanProgress /><div className="card"><SourceTable /></div></aside></div>}
        </main>
      )}
      {design === 3 && (
        <main className="page">
          <div className="page-h"><h1>Delivery</h1><span className="grow" />{toSales}{moreBtn}</div>
          {edit ? (
            <section className="setup">
              <Boxes title="Who are you looking for?" items={V_ITEMS} on={(k) => cfg.verticals[k as Vertical]} onFlip={setV} onAll={allV} />
              <Boxes title="What are they doing?" items={T_ITEMS} on={(k) => cfg.triggers[k as Trig]} onFlip={setT} onAll={allT} />
              <Boxes title="Where?" items={S_ITEMS} on={(k) => cfg.regions.includes(k)} onFlip={setS} onAll={allS} />
              <footer><Days /><Keywords /><span className="grow" /><Notices /><ScanButton onStart={() => setEdit(false)} /></footer>
            </section>
          ) : (
            <section className="summary"><p><b>{nOn(cfg.verticals)}</b> customer types, <b>{nOn(cfg.triggers)}</b> buying signals, <b>{cfg.regions.length}</b> states, last <b>{cfg.freshnessDays}</b> days</p><button className="lnk" onClick={() => setEdit(true)} disabled={running}>Change search</button><span className="grow" /><Notices /><ScanButton /></section>
          )}
          {run.id > 0 && <><ScanProgress /><Results onPick={setPick} /></>}
        </main>
      )}
      <Drawer label="More settings" open={more} onClose={() => setMore(false)}><MoreSettings onClose={() => setMore(false)} keywords={design === 2 && <Keywords />} /></Drawer>
      <Drawer label="Article details" open={!!pick} onClose={() => setPick(null)}>{pick && <Inspector id={pick} onClose={() => setPick(null)} />}</Drawer>
    </>
  )
}
