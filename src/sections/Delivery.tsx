import { useEffect, useState } from 'react'
import { ARCHETYPES, CORRIDORS, FEED, POLL_ORDER, SOURCES, STATES, TRIGGERS, VERTICALS, sourceById } from '../data'
import { startScan } from '../engine/scan'
import { resetCfg, setCfg, useDesk, useEngine } from '../store'
import type { Config, Trigger, Vertical, Weights } from '../types'
import { Drawer, I, Label, Toggle, useNow } from '../ui/bits'
import { Console, Inspector, Wire } from '../ui/pipeline'
import { FlowDiagram } from '../ui/flow'

const Block = ({ n, title, meta, children }: { n: string; title: string; meta?: string; children: React.ReactNode }) => (
  <section className="rb">
    <header><span className="rbn">{n}</span><h3>{title}</h3>{meta && <em>{meta}</em>}</header>
    {children}
  </section>
)

function Tokens({ list, onChange, neg, placeholder }: { list: string[]; onChange: (l: string[]) => void; neg?: boolean; placeholder: string }) {
  const [v, setV] = useState('')
  const add = () => { const t = v.trim(); if (t && !list.some((x) => x.toLowerCase() === t.toLowerCase())) onChange([...list, t]); setV('') }
  return (
    <div className={`tokens${neg ? ' neg' : ''}`}>
      {list.map((k) => (<span key={k} className="tok">{k}<button onClick={() => onChange(list.filter((x) => x !== k))} aria-label={`Remove ${k}`}>×</button></span>))}
      <input value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add() } if (e.key === 'Backspace' && !v && list.length) onChange(list.slice(0, -1)) }} onBlur={add} />
    </div>
  )
}

const Num = ({ v, on, min = 0, max = 100, w = 46 }: { v: number; on: (n: number) => void; min?: number; max?: number; w?: number }) => (
  <input className="num" type="number" style={{ width: w }} value={v} min={min} max={max} onChange={(e) => on(Math.max(min, Math.min(max, Number(e.target.value) || 0)))} />
)

function Rules() {
  const cfg = useDesk((s) => s.cfg)
  const rev = useDesk((s) => s.cfgRev)
  const up = (p: Partial<Config>) => setCfg((c) => ({ ...c, ...p }))
  const w = (k: keyof Weights, n: number) => setCfg((c) => ({ ...c, weights: { ...c.weights, [k]: n } }))
  const flip = <T extends string>(arr: T[], x: T) => (arr.includes(x) ? arr.filter((y) => y !== x) : [...arr, x])
  const [openV, setOpenV] = useState<Vertical>('dc')
  return (
    <div className="rules">
      <div className="rules-h">
        <div><span className="eyebrow">Workspace · Rex Edge</span><h2>Search parameters</h2></div>
        <div className="rules-rev"><span className="mono">r{rev}</span><button className="lnk" onClick={resetCfg}>restore defaults</button></div>
      </div>

      <Block n="A" title="Target verticals" meta="ideal customer profile">
        {VERTICALS.map((v) => (
          <label key={v.key} className="rrow">
            <Toggle on={cfg.verticals[v.key]} onChange={(on) => up({ verticals: { ...cfg.verticals, [v.key]: on } })} />
            <span className="rname">{v.label}</span><span className="rmeta mono">{v.short}</span>
          </label>
        ))}
      </Block>

      <Block n="B" title="Signal types" meta="base points">
        {TRIGGERS.map((t) => (
          <div key={t.key} className="rrow">
            <Toggle on={cfg.triggers[t.key]} onChange={(on) => up({ triggers: { ...cfg.triggers, [t.key]: on } })} />
            <span className="rname">{t.label}<small>{t.hint}</small></span>
            <Num v={cfg.weights[t.key as Trigger]} on={(n) => w(t.key, n)} max={60} />
          </div>
        ))}
      </Block>

      <Block n="C" title="Geography" meta={`${cfg.regions.length} of ${STATES.length} states`}>
        <div className="chips">
          {STATES.map((s) => (<button key={s} className={`chip${cfg.regions.includes(s) ? ' on' : ''}`} onClick={() => up({ regions: flip(cfg.regions, s) })}>{s}</button>))}
        </div>
        <Label right={`+${cfg.weights.corridor} pts`}>Priority corridors</Label>
        <div className="chips">
          {CORRIDORS.map((s) => (<button key={s} className={`chip sm${cfg.corridors.includes(s) ? ' on' : ''}`} onClick={() => up({ corridors: flip(cfg.corridors, s) })}>{s}</button>))}
        </div>
      </Block>

      <Block n="D" title="Keywords" meta="checked before any model call">
        <Label right={`${cfg.include.length}`}>Must match at least one</Label>
        <Tokens list={cfg.include} onChange={(include) => up({ include })} placeholder="add keyword ↵" />
        <Label right={`${cfg.exclude.length}`}>Negative — drop on match</Label>
        <Tokens neg list={cfg.exclude} onChange={(exclude) => up({ exclude })} placeholder="add negative ↵" />
      </Block>

      <Block n="E" title="Freshness and intent bands">
        <div className="slide"><span>Freshness window</span><input type="range" min={3} max={60} value={cfg.freshnessDays} onChange={(e) => up({ freshnessDays: +e.target.value })} /><b className="mono">{cfg.freshnessDays} d</b></div>
        <div className="zones" aria-hidden>
          <span className="z cold" style={{ width: `${cfg.warm}%` }}>cold</span>
          <span className="z warm" style={{ width: `${cfg.hot - cfg.warm}%` }}>warm</span>
          <span className="z hot" style={{ width: `${100 - cfg.hot}%` }}>hot</span>
          <i className="floor" style={{ left: `${cfg.minDeliver}%` }} title="delivery floor" />
        </div>
        <div className="slide"><span>Hot from</span><input type="range" min={cfg.warm + 5} max={95} value={cfg.hot} onChange={(e) => up({ hot: +e.target.value })} /><b className="mono">{cfg.hot}</b></div>
        <div className="slide"><span>Warm from</span><input type="range" min={10} max={cfg.hot - 5} value={cfg.warm} onChange={(e) => up({ warm: +e.target.value })} /><b className="mono">{cfg.warm}</b></div>
        <div className="slide"><span>Delivery floor</span><input type="range" min={0} max={90} value={cfg.minDeliver} onChange={(e) => up({ minDeliver: +e.target.value })} /><b className="mono">{cfg.minDeliver}</b></div>
        <p className="note">Signals under the floor are scored and stored in the CRM as cold, but no brief is sent.</p>
      </Block>

      <Block n="F" title="Score modifiers" meta="points">
        <div className="wgrid">
          {([['fit', 'Per product-fit term (max 3)'], ['scale', 'Large project (≥100 MW or ≥₹2,000 cr)'], ['fresh', 'Published in last 3 days'], ['corroboration', 'Each extra source (max 2)'], ['stack', 'Second signal on same account'], ['published', 'Penalty · tender already public'], ['awarded', 'Penalty · already awarded']] as [keyof Weights, string][]).map(([k, l]) => (
            <div key={k} className="wrow2"><span>{l}</span><Num v={cfg.weights[k]} on={(n) => w(k, n)} max={60} /></div>
          ))}
        </div>
      </Block>

      <Block n="G" title="Buyer’s group matrix" meta="roles to enrich">
        <div className="seg">
          {VERTICALS.map((v) => (<button key={v.key} className={openV === v.key ? 'on' : ''} onClick={() => setOpenV(v.key)}>{v.short}</button>))}
        </div>
        {ARCHETYPES[openV].map((a) => (
          <label key={a.key} className="rrow">
            <Toggle on={cfg.personas[a.key]} onChange={(on) => up({ personas: { ...cfg.personas, [a.key]: on } })} />
            <span className="rname">{a.label}<small>{a.dept} · {a.sen}</small></span>
          </label>
        ))}
      </Block>

      <Block n="H" title="Enrichment and delivery">
        <div className="rrow"><span className="rname">Contact credit cap per scan<small>one credit per contact returned</small></span><Num v={cfg.creditCap} on={(n) => up({ creditCap: n })} max={500} w={56} /></div>
        <label className="rrow"><Toggle on={cfg.autoBrief} onChange={(autoBrief) => up({ autoBrief })} /><span className="rname">Email brief automatically for hot signals<small>warm signals wait for the rep</small></span></label>
      </Block>
    </div>
  )
}

function SourcesPanel() {
  const run = useEngine((s) => s.run)
  return (
    <div className="sources">
      {POLL_ORDER.map((sid) => {
        const s = sourceById.get(sid)!
        const r = run.sources[sid]
        const total = r?.total ?? FEED.filter((f) => f.src === sid).length
        const status = r?.status ?? 'wait'
        return (
          <div key={sid} className={`srow s-${status}`}>
            <span className="sdot" />
            <span className="sname">{s.name}<small>{s.detail}</small></span>
            <span className="scount mono">{r?.got ?? 0}/{total}</span>
            <span className="sticks">{Array.from({ length: total }, (_, i) => (<i key={i} className={i < (r?.got ?? 0) ? 'on' : ''} />))}</span>
          </div>
        )
      })}
    </div>
  )
}

export function Delivery() {
  const run = useEngine((s) => s.run)
  const speed = useEngine((s) => s.speed)
  const cfgRev = useDesk((s) => s.cfgRev)
  const now = useNow(200)
  const [pick, setPick] = useState<string | null>(null)
  const running = run.status === 'running'
  const elapsed = run.startedAt ? ((running ? now : run.endedAt || now) - run.startedAt) / 1000 : 0
  const stale = run.id > 0 && !running && run.cfgRev !== cfgRev

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey && !['INPUT', 'TEXTAREA'].includes(t.tagName)) startScan()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  return (
    <div className="delivery">
      <Rules />
      <div className="live">
        <div className="runbar">
          <button className="run" onClick={startScan} disabled={running}>
            {I.play}<span>{running ? 'Scanning…' : run.id ? 'Run live scan again' : 'Run live scan'}</span><kbd>R</kbd>
          </button>
          <div className="seg speed" title="Playback speed of the pipeline view">
            {[1, 2, 4].map((x) => (<button key={x} className={speed === x ? 'on' : ''} onClick={() => useEngine.setState({ speed: x })}>{x}×</button>))}
          </div>
          <div className="runmeta">
            <div><span>Scan</span><b className="mono">{run.id ? `#${run.id}` : '—'}</b></div>
            <div><span>Elapsed</span><b className="mono">{elapsed.toFixed(1)} s</b></div>
            <div><span>Ruleset</span><b className="mono">r{run.id ? run.cfgRev : cfgRev}</b></div>
            <div><span>Model tokens</span><b className="mono">{(run.tokens / 1000).toFixed(1)}k</b></div>
            <div><span>Enrich credits</span><b className="mono">{run.credits}</b></div>
          </div>
          {stale && <div className="stale">Parameters changed since scan #{run.id} — run again to apply r{cfgRev}</div>}
        </div>

        <FlowDiagram />

        <div className="livegrid">
          <div className="pane">
            <Label right={`${SOURCES.length} connected`}>Sources</Label>
            <SourcesPanel />
          </div>
          <div className="pane grow">
            <Label right="newest first · click a row to inspect">Wire — every item, every decision</Label>
            <div className="wire-head"><span>src</span><span>type</span><span>headline · matched terms marked</span><span>pipeline</span><span>outcome</span></div>
            <Wire onPick={setPick} picked={pick} />
          </div>
        </div>

        <Console />
      </div>
      <Drawer open={!!pick} onClose={() => setPick(null)} width={600}>
        {pick && <><button className="ibtn dr-x" onClick={() => setPick(null)} aria-label="Close">{I.x}</button><Inspector id={pick} /></>}
      </Drawer>
    </div>
  )
}
