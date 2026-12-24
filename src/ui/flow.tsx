import { useMemo } from 'react'
import { POLL_ORDER } from '../data'
import { funnel } from '../engine/scan'
import { useDesk, useEngine } from '../store'
import type { ItemStage } from '../types'

/**
 * The pipeline drawn as a process flow diagram. Every number is live:
 * vessels show the count that has passed them, drains show what was rejected,
 * and a vessel is outlined in amber while items are being worked inside it.
 */
export function FlowDiagram() {
  const run = useEngine((s) => s.run)
  const signals = useEngine((s) => s.signals)
  const cfg = useDesk((s) => s.cfg)
  const f = useMemo(() => funnel(run, signals), [run, signals])

  const { busy, top, hot, warm } = useMemo(() => {
    const busy: Partial<Record<ItemStage, number>> = {}
    for (const i of Object.values(run.items)) if (i.outcome === 'live') busy[i.stage] = (busy[i.stage] ?? 0) + 1
    const sigs = Object.values(signals)
    const sent = sigs.filter((s) => s.delivered)
    return {
      busy,
      top: sigs.reduce((m, s) => Math.max(m, s.score), 0),
      hot: sent.filter((s) => s.band === 'hot').length,
      warm: sent.filter((s) => s.band === 'warm').length,
    }
  }, [run.items, signals])

  const running = run.status === 'running'
  const on = (...st: ItemStage[]) => (st.some((s) => busy[s]) ? ' busy' : '')
  const n = (v: number) => (run.id ? v : '—')

  // gauge: 240° sweep, 0 at lower left
  const R = 36, CX = 742, CY = 96
  const pt = (score: number, r = R) => {
    const a = ((210 - (Math.min(100, Math.max(0, score)) / 100) * 240) * Math.PI) / 180
    return [CX + r * Math.cos(a), CY - r * Math.sin(a)] as const
  }
  const arc = (from: number, to: number) => {
    const [x1, y1] = pt(from), [x2, y2] = pt(to)
    return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${R} ${R} 0 ${to - from > 75 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`
  }
  const [nx, ny] = pt(top, R - 8)

  const feedY = (i: number) => 26 + i * 14
  const Pipe = ({ d }: { d: string }) => (<><path className="fd-pipe" d={d} />{running && <path className="fd-flow" d={d} />}</>)

  return (
    <div className={`fd${running ? ' running' : ''}`}>
      <svg viewBox="0 0 1200 212" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Pipeline: ${f.fetched} fetched, ${f.rulesPass} passed rules, ${f.modelPass} passed model, ${f.unique} unique, ${f.delivered} to sales desk`}>
        {/* feed manifold: one stub per source */}
        {POLL_ORDER.map((id, i) => {
          const st = run.sources[id]?.status ?? 'wait'
          return (
            <g key={id} className={`fd-src s-${st}`}>
              <path d={`M34 ${feedY(i)} H92`} />
              <rect x="28" y={feedY(i) - 3.5} width="7" height="7" />
            </g>
          )
        })}
        <text className="fd-tag" x="28" y="14">S-01…11 SOURCES</text>
        <path className="fd-thin" d={`M92 ${feedY(0)} V${feedY(10)}`} />
        <Pipe d="M92 96 H172" />
        <text className="fd-tag" x="100" y="86">FI-100</text>
        <text className="fd-sm" x="100" y="114">{n(f.fetched)}</text>

        {/* V-101 rules strainer */}
        <g className={`fd-v${on('rules')}`}>
          <rect x="172" y="56" width="104" height="80" />
          <path className="fd-hatch" d="M172 136 L252 56 M172 110 L226 56 M198 136 L276 58 M224 136 L276 84" />
        </g>
        <text className="fd-lbl" x="224" y="46" textAnchor="middle">V-101 RULES STRAINER</text>
        <text className="fd-num" x="224" y="108" textAnchor="middle">{n(f.rulesPass)}</text>
        <path className="fd-waste" d="M224 136 V176 H190" />
        <text className="fd-rej" x="184" y="180" textAnchor="end">−{f.droppedRules} REJECT</text>
        <text className="fd-tag" x="184" y="194" textAnchor="end">keyword · region · age</text>

        <Pipe d="M276 96 H352" />
        <path className="fd-valve" d="M304 86 L320 106 V86 L304 106 Z" />

        {/* R-201 model */}
        <rect className={`fd-v${on('model')}`} x="352" y="52" width="100" height="88" rx="44" />
        <text className="fd-lbl" x="402" y="42" textAnchor="middle">R-201 MODEL</text>
        <text className="fd-num" x="402" y="108" textAnchor="middle">{n(f.modelPass)}</text>
        <path className="fd-waste" d="M402 140 V176 H372" />
        <text className="fd-rej" x="366" y="180" textAnchor="end">−{f.droppedModel} NOT A SIGNAL</text>
        <text className="fd-tag" x="366" y="194" textAnchor="end">{(run.tokens / 1000).toFixed(1)}k tokens</text>

        <Pipe d="M452 96 H528" />

        {/* M-301 dedupe */}
        <path className={`fd-v${on('dedupe')}`} d="M528 56 H606 L634 96 L606 136 H528 Z" />
        <text className="fd-lbl" x="578" y="46" textAnchor="middle">M-301 DEDUPE</text>
        <text className="fd-num" x="576" y="108" textAnchor="middle">{n(f.unique)}</text>
        <text className="fd-tag" x="578" y="152" textAnchor="middle">{f.merged} MERGED</text>

        <Pipe d="M634 96 H698" />

        {/* PI-401 score gauge */}
        <circle className={`fd-v${on('score', 'group')}`} cx={CX} cy={CY} r="44" />
        <path className="fd-arc" d={arc(0, 100)} />
        <path className="fd-arc cold" d={arc(0, cfg.warm)} />
        <path className="fd-arc warm" d={arc(cfg.warm, cfg.hot)} />
        <path className="fd-arc hot" d={arc(cfg.hot, 100)} />
        <path className="fd-needle" d={`M${CX} ${CY} L${nx.toFixed(1)} ${ny.toFixed(1)}`} />
        <circle cx={CX} cy={CY} r="3.5" className="fd-hub" />
        <text className="fd-lbl" x={CX} y="42" textAnchor="middle">PI-401 SCORE</text>
        <text className="fd-sm" x={CX} y="126" textAnchor="middle">{top ? `max ${top}` : '0–100'}</text>
        <text className="fd-tag" x={CX} y="158" textAnchor="middle">SP HOT {cfg.hot} · WARM {cfg.warm}</text>

        <Pipe d="M786 96 H850" />

        {/* E-501 enrich */}
        <rect className={`fd-v${on('enrich')}`} x="850" y="60" width="108" height="72" />
        <text className="fd-lbl" x="904" y="46" textAnchor="middle">E-501 ENRICH</text>
        <text className="fd-num" x="904" y="108" textAnchor="middle">{n(f.enriched)}</text>
        <text className="fd-tag" x="904" y="148" textAnchor="middle">{run.credits} CREDITS</text>

        {/* splitter */}
        <Pipe d="M958 96 H1024" />
        <path className="fd-thin dash" d="M990 96 V178 H1024" />
        <text className="fd-tag" x="984" y="182" textAnchor="end">BELOW FLOOR {cfg.minDeliver}</text>

        {/* T-601 sales desk */}
        <rect className={`fd-tank${on('delivered')}`} x="1024" y="50" width="158" height="92" />
        <text className="fd-lbl inv" x="1036" y="68">T-601 SALES DESK</text>
        <text className="fd-big" x="1036" y="124">{n(f.delivered)}</text>
        <text className="fd-hotn" x="1110" y="104">{hot} HOT</text>
        <text className="fd-warmn" x="1110" y="122">{warm} WARM</text>

        {/* T-602 cold store */}
        <rect className="fd-cold" x="1024" y="156" width="158" height="44" />
        <text className="fd-lbl" x="1036" y="174">T-602 COLD STORE</text>
        <text className="fd-coldn" x="1036" y="192">{n(f.stored)} <tspan className="fd-tag">stored, not sent</tspan></text>
      </svg>
    </div>
  )
}
