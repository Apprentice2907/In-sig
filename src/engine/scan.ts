import { FEED, POLL_ORDER, companyById, itemById, sourceById, tLabel, vLabel, vShort } from '../data'
import { useDesk, useEngine } from '../store'
import type { Config, FeedItem, FitTag, ItemRun, LogLine, Run, Signal } from '../types'
import { bandOf, enrich, groupFor, itemText, ruleCheck, scoreSignal } from './rules'

// A scan is a queue of timed steps on a virtual clock, so the speed control can
// stretch or compress it. Every decision below is computed from the live ruleset:
// change a keyword in Delivery and a different set of items survives.

type Job = { at: number; fn: () => void }
let queue: Job[] = []
let vnow = 0
let timer: number | undefined
let last = 0
let cfg: Config

const after = (ms: number, fn: () => void) => queue.push({ at: vnow + ms, fn })
const jitter = (n: number) => Math.round((Math.random() - 0.5) * n)

const setRun = (fn: (r: Run) => Partial<Run>) => useEngine.setState((s) => ({ run: { ...s.run, ...fn(s.run) } }))
const log = (tag: string, text: string, tone?: LogLine['tone']) => setRun((r) => ({ log: [...r.log.slice(-399), { t: Date.now(), tag, text, tone }] }))
const setItem = (id: string, patch: Partial<ItemRun>) => setRun((r) => ({ items: { ...r.items, [id]: { ...r.items[id], ...patch, at: Date.now() } } }))
const short = (s: string, n = 58) => (s.length > n ? s.slice(0, n - 1) + '…' : s)

function rescore(id: string) {
  const { signals } = useEngine.getState()
  const s = signals[id]
  if (!s) return
  const items = s.itemIds.map((i) => itemById.get(i)!)
  const rich = items.find((i) => i.a.whyNow) ?? items[0]
  const fit = [...new Set(items.flatMap((i) => i.a.fit ?? []))] as FitTag[]
  const mw = Math.max(0, ...items.map((i) => i.a.mw ?? 0)) || undefined
  const capexCr = Math.max(0, ...items.map((i) => i.a.capexCr ?? 0)) || undefined
  const acres = Math.max(0, ...items.map((i) => i.a.acres ?? 0)) || undefined
  const oldest = Math.max(...items.map((i) => i.ageH))
  const publishedAt = Date.now() - oldest * 3_600_000
  const stacked = Object.values(signals).some((o) => o.id !== id && o.companyId === s.companyId)
  const { score, breakdown } = scoreSignal({ vertical: s.vertical, trigger: s.trigger, city: s.city, ageD: oldest / 24, fit, mw, capexCr, stage: rich.a.stage ?? 'pre', sources: new Set(items.map((i) => i.src)).size, stacked }, cfg)
  const next: Signal = {
    ...s, primaryId: rich.id, fit, mw, capexCr, acres, publishedAt, score, band: bandOf(score, cfg), breakdown, stage: rich.a.stage ?? 'pre',
    whyNow: rich.a.whyNow ?? 'Early-stage project signal on a target account.',
    angle: rich.a.angle ?? 'Introduce Rex Edge’s stainless pipe and tube range to the project team.',
    product: rich.a.product ?? 'SS pipe and tube',
  }
  // a later source or a second signal on the account can lift an already-delivered signal over a threshold
  if (s.phase === 'ready') {
    next.delivered = s.delivered || score >= cfg.minDeliver
    if (!s.autoBriefAt && next.delivered && cfg.autoBrief && next.band === 'hot') {
      next.autoBriefAt = Date.now()
      log('DELIVER', `${companyById.get(s.companyId)!.name} now ${score} (hot) → brief emailed`, 'ok')
    }
  }
  useEngine.setState((st) => ({ signals: { ...st.signals, [id]: next } }))
}

function drop(it: FeedItem, stage: ItemRun['stage'], reason: string, extra: Partial<ItemRun> = {}) {
  setItem(it.id, { stage, outcome: 'drop', reason, ...extra })
  log('DROP', `${short(it.title, 46)}  ← ${reason}`, 'drop')
}

function arrive(it: FeedItem) {
  setRun((r) => ({
    items: { ...r.items, [it.id]: { id: it.id, stage: 'fetched', outcome: 'live', at: Date.now() } },
    order: [...r.order, it.id],
    sources: { ...r.sources, [it.src]: { ...r.sources[it.src], got: r.sources[it.src].got + 1 } },
  }))
  after(360 + jitter(120), () => stepRules(it))
}

function stepRules(it: FeedItem) {
  const res = ruleCheck(it, cfg)
  if (!res.pass) return drop(it, 'rules', res.reason!, { checks: res.checks, matched: res.matched })
  setItem(it.id, { stage: 'rules', checks: res.checks, matched: res.matched })
  after(640 + jitter(260), () => stepModel(it))
}

function stepModel(it: FeedItem) {
  const tokens = Math.round(itemText(it).length / 3.6) + 310
  setRun((r) => ({ tokens: r.tokens + tokens }))
  const a = it.a
  if (!a.rel) return drop(it, 'model', a.why ?? 'not a buying signal')
  if (!cfg.verticals[a.vertical!]) return drop(it, 'model', `${vLabel(a.vertical!)} is switched off`)
  if (!cfg.triggers[a.trigger!]) return drop(it, 'model', `${tLabel(a.trigger!)} is switched off`)
  setItem(it.id, { stage: 'model' })
  log('EXTRACT', `${companyById.get(a.co!)!.name} · ${a.city} · ${vShort(a.vertical!)} · ${a.trigger}  (${tokens} tok)`)
  after(300 + jitter(80), () => stepDedupe(it))
}

function stepDedupe(it: FeedItem) {
  const a = it.a
  const id = a.event!
  const existing = useEngine.getState().signals[id]
  if (existing) {
    useEngine.setState((st) => ({ signals: { ...st.signals, [id]: { ...existing, itemIds: [...existing.itemIds, it.id] } } }))
    rescore(id)
    const first = sourceById.get(itemById.get(existing.itemIds[0])!.src)!.name
    setItem(it.id, { stage: 'dedupe', outcome: 'merged', signalId: id, reason: `same event as ${first}` })
    log('MERGE', `${short(it.title, 44)}  → ${id}  (+1 source)`, 'dim')
    return
  }
  const co = companyById.get(a.co!)!
  const sig: Signal = {
    id, companyId: co.id, itemIds: [it.id], primaryId: it.id, vertical: a.vertical!, trigger: a.trigger!, city: a.city!, state: it.geo ?? co.state,
    publishedAt: Date.now() - it.ageH * 3_600_000, detectedAt: Date.now(), score: 0, band: 'cold', breakdown: [], whyNow: '', angle: '', product: '',
    fit: [], stage: 'pre', contactIds: [], requested: 0, phase: 'scoring', delivered: false,
  }
  useEngine.setState((st) => ({ signals: { ...st.signals, [id]: sig } }))
  setItem(it.id, { stage: 'dedupe', signalId: id })
  after(360 + jitter(100), () => stepScore(it, id))
}

function stepScore(it: FeedItem, id: string) {
  // stacking is mutual: rescore every signal on this account
  const { signals } = useEngine.getState()
  Object.values(signals).filter((s) => s.companyId === signals[id].companyId).forEach((s) => rescore(s.id))
  const s = useEngine.getState().signals[id]
  useEngine.setState((st) => ({ signals: { ...st.signals, [id]: { ...st.signals[id], phase: 'enriching' } } }))
  setItem(it.id, { stage: 'score', score: s.score })
  log('SCORE', `${companyById.get(s.companyId)!.name}  ${s.score}  ${s.band.toUpperCase()}`, s.band === 'hot' ? 'hot' : undefined)
  after(300 + jitter(80), () => stepGroup(it, id))
}

function stepGroup(it: FeedItem, id: string) {
  const s = useEngine.getState().signals[id]
  const roles = groupFor(s.vertical, cfg)
  setItem(it.id, { stage: 'group' })
  log('GROUP', `${roles.length} roles · ${roles.map((r) => r.label.split(' ')[0]).join(', ')}`, 'dim')
  after(540 + jitter(220), () => stepEnrich(it, id))
}

function stepEnrich(it: FeedItem, id: string) {
  const s = useEngine.getState().signals[id]
  const found = enrich(s.companyId, s.vertical, cfg)
  const left = Math.max(0, cfg.creditCap - useEngine.getState().run.credits)
  const got = found.slice(0, left)
  setRun((r) => ({ credits: r.credits + got.length }))
  useEngine.setState((st) => ({ signals: { ...st.signals, [id]: { ...st.signals[id], contactIds: got.map((c) => c.id), requested: found.length } } }))
  setItem(it.id, { stage: 'enrich' })
  const v = got.filter((c) => c.emailStatus === 'verified').length
  log('ENRICH', got.length < found.length ? `credit cap reached · ${got.length}/${found.length} contacts` : `${companyById.get(s.companyId)!.domain} · ${got.length} contacts · ${v} verified`, got.length < found.length ? 'drop' : 'dim')
  after(280 + jitter(60), () => stepDeliver(it, id))
}

function stepDeliver(it: FeedItem, id: string) {
  const s = useEngine.getState().signals[id]
  const deliver = s.score >= cfg.minDeliver
  const auto = deliver && cfg.autoBrief && s.band === 'hot'
  useEngine.setState((st) => ({ signals: { ...st.signals, [id]: { ...st.signals[id], phase: 'ready', delivered: deliver, autoBriefAt: auto ? Date.now() : undefined } } }))
  if (deliver) {
    setItem(it.id, { stage: 'delivered', outcome: 'pass', score: s.score })
    log('DELIVER', `${companyById.get(s.companyId)!.name} → sales desk${auto ? ' · brief emailed' : ''}`, 'ok')
  } else {
    setItem(it.id, { stage: 'delivered', outcome: 'stored', score: s.score, reason: `score ${s.score} under delivery floor ${cfg.minDeliver}` })
    log('STORE', `${companyById.get(s.companyId)!.name}  ${s.score} · kept in CRM as cold, not sent`, 'dim')
  }
}

function tick() {
  const t = performance.now()
  const { speed } = useEngine.getState()
  vnow += Math.min(250, t - last) * speed
  last = t
  const due = queue.filter((j) => j.at <= vnow).sort((a, b) => a.at - b.at)
  if (due.length) {
    queue = queue.filter((j) => j.at > vnow)
    due.forEach((j) => j.fn())
  }
  if (!queue.length) finish()
}

function finish() {
  window.clearInterval(timer)
  timer = undefined
  const { run, signals } = useEngine.getState()
  const sig = Object.values(signals)
  const hot = sig.filter((s) => s.band === 'hot').length
  setRun(() => ({ status: 'done', endedAt: Date.now() }))
  log('RUN', `scan #${run.id} complete · ${run.order.length} items · ${sig.length} signals · ${hot} hot · ${run.credits} credits · ${(run.tokens / 1000).toFixed(1)}k tokens`, 'ok')
}

export const isScanning = () => timer !== undefined

/** Queue every step of a scan. The caller decides how fast the queue runs. */
function queueScan() {
  const desk = useDesk.getState()
  cfg = desk.cfg
  const prev = useEngine.getState().run
  queue = []
  vnow = 0
  last = performance.now()
  const sources: Run['sources'] = {}
  for (const sid of POLL_ORDER) sources[sid] = { status: 'wait', got: 0, total: FEED.filter((f) => f.src === sid).length }
  useEngine.setState({ signals: {}, run: { id: prev.id + 1, status: 'running', startedAt: Date.now(), endedAt: 0, sources, items: {}, order: [], log: [], credits: 0, tokens: 0, cfgRev: desk.cfgRev } })
  log('RUN', `scan #${prev.id + 1} started · ${POLL_ORDER.length} sources · ruleset r${desk.cfgRev} · ${cfg.include.length} keywords, ${cfg.exclude.length} negative`)
  let t = 250
  for (const sid of POLL_ORDER) {
    const items = FEED.filter((f) => f.src === sid)
    const src = sourceById.get(sid)!
    after(t, () => {
      setRun((r) => ({ sources: { ...r.sources, [sid]: { ...r.sources[sid], status: 'poll' } } }))
      log('POLL', `${src.name} · ${src.detail}`, 'dim')
    })
    items.forEach((it, k) => after(t + 420 + k * 300 + jitter(90), () => arrive(it)))
    after(t + 420 + items.length * 300 + 160, () => {
      setRun((r) => ({ sources: { ...r.sources, [sid]: { ...r.sources[sid], status: 'done' } } }))
      log('FETCH', `${src.name} · ${items.length} new items`, 'dim')
    })
    t += 620 + items.length * 130
  }
}

export function startScan() {
  if (timer !== undefined) return
  queueScan()
  timer = window.setInterval(tick, 40)
}

/** First visit: run the same scan at once, so every screen opens with the demo data in it. */
export function prefill() {
  const st = useEngine.getState()
  if (st.seeded || st.run.id !== 0) return
  // hundreds of small updates: save them once at the end, not one by one
  const { storage } = useEngine.persist.getOptions()
  useEngine.persist.setOptions({ storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } })
  try {
    queueScan()
    while (queue.length) {
      const next = queue.reduce((a, b) => (b.at < a.at ? b : a))
      queue.splice(queue.indexOf(next), 1)
      vnow = next.at
      next.fn()
    }
    finish()
  } finally {
    useEngine.persist.setOptions({ storage })
  }
  useEngine.setState({ seeded: true })
}

/** A run left "running" by a closed tab would otherwise hang forever. */
export function healStaleRun() {
  const { run } = useEngine.getState()
  if (run.status !== 'running' || timer !== undefined) return
  const lastLog = run.log[run.log.length - 1]?.t ?? run.startedAt
  if (Date.now() - lastLog > 6000) useEngine.setState((s) => ({ run: { ...s.run, status: 'done', endedAt: lastLog } }))
}

// ---------- derived numbers used by both the Delivery and Sales views ----------
export function funnel(run: Run, signals: Record<string, Signal>) {
  const items = Object.values(run.items)
  const total = Object.values(run.sources).reduce((a, s) => a + s.total, 0)
  const reached = (stages: string[]) => items.filter((i) => stages.includes(i.stage)).length
  const droppedAt = (st: string) => items.filter((i) => i.outcome === 'drop' && i.stage === st).length
  const fetched = items.length
  const rulesPass = fetched - droppedAt('rules') - items.filter((i) => i.stage === 'fetched').length
  const modelPass = reached(['dedupe', 'score', 'group', 'enrich', 'delivered'])
  const sigs = Object.values(signals)
  return {
    total, fetched, rulesPass, modelPass,
    unique: sigs.length,
    merged: items.filter((i) => i.outcome === 'merged').length,
    enriched: sigs.filter((s) => s.phase === 'ready').length,
    delivered: sigs.filter((s) => s.delivered).length,
    stored: sigs.filter((s) => s.phase === 'ready' && !s.delivered).length,
    droppedRules: droppedAt('rules'), droppedModel: droppedAt('model'),
  }
}
