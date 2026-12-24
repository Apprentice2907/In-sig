import { ARCHETYPES, CONTACTS, CORRIDORS, STATES } from '../data'
import type { Band, Config, FeedItem, FitTag, RuleCheck, ScorePart, Stage, Trigger, Vertical } from '../types'

export const DAY = 86_400_000

export const defaultConfig = (): Config => ({
  verticals: { dc: true, cdu: true, epc: true, og: true, def: true },
  triggers: { land: true, expansion: true, hiring: true, partner: true, tender: true },
  regions: [...STATES],
  corridors: CORRIDORS.filter((c) => !['Bengaluru', 'Visakhapatnam'].includes(c)),
  include: ['data centre', 'data center', 'hyperscale', 'colocation', 'liquid cooling', 'liquid-cooled', 'direct-to-chip', 'CDU', 'heat exchanger', 'MEP', 'pipe', 'piping', 'stainless', 'SS 316L', 'duplex', 'refinery', 'petrochem', 'chemical', 'defence', 'shipyard'],
  exclude: ['residential', 'municipal', 'warehouse', 'solar park', 'crypto'],
  freshnessDays: 30,
  weights: { land: 30, expansion: 30, hiring: 22, partner: 30, tender: 24, corridor: 8, fit: 4, scale: 10, fresh: 8, corroboration: 3, stack: 5, published: 18, awarded: 35 },
  hot: 70,
  warm: 45,
  minDeliver: 45,
  personas: Object.fromEntries(Object.values(ARCHETYPES).flat().map((a) => [a.key, true])),
  creditCap: 200,
  autoBrief: true,
})

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** short tokens (CDU, MEP) need whole-word matches; longer ones match as substrings */
export const kwRegex = (k: string) => new RegExp(k.length <= 3 ? `\\b${esc(k)}\\b` : esc(k), 'i')
export const itemText = (it: FeedItem) => `${it.title} ${it.body} ${(it.fields ?? []).map((f) => f[1]).join(' ')}`

/** Step 2a — cheap deterministic checks, run before any model call. */
export function ruleCheck(it: FeedItem, cfg: Config): { pass: boolean; checks: RuleCheck[]; matched: string[]; reason?: string } {
  const text = itemText(it)
  const ageD = it.ageH / 24
  const checks: RuleCheck[] = []
  const fresh = ageD <= cfg.freshnessDays
  checks.push({ name: 'freshness', ok: fresh, detail: `${ageD < 1 ? `${Math.round(it.ageH)} h` : `${Math.round(ageD)} d`} old · window ${cfg.freshnessDays} d` })
  const regionOk = it.geo === null || cfg.regions.includes(it.geo)
  checks.push({ name: 'region', ok: regionOk, detail: it.geo === null ? 'no location in text · deferred to model' : regionOk ? `${it.geo} · in scope` : `${it.geo} · out of scope` })
  const neg = cfg.exclude.filter((k) => kwRegex(k).test(text))
  checks.push({ name: 'negative keywords', ok: neg.length === 0, detail: neg.length ? `hit: ${neg.join(', ')}` : `0 of ${cfg.exclude.length} hit` })
  const matched = cfg.include.filter((k) => kwRegex(k).test(text))
  checks.push({ name: 'ICP keywords', ok: matched.length > 0, detail: matched.length ? matched.slice(0, 5).join(', ') : `0 of ${cfg.include.length} matched` })
  const failed = checks.find((c) => !c.ok)
  let reason: string | undefined
  if (failed) {
    reason = failed.name === 'freshness' ? `older than ${cfg.freshnessDays}-day window` : failed.name === 'region' ? `region out of scope (${it.geo})` : failed.name === 'negative keywords' ? `negative keyword “${neg[0]}”` : 'no ICP keyword matched'
  }
  return { pass: !failed, checks, matched, reason }
}

export const bandOf = (score: number, cfg: Config): Band => (score >= cfg.hot ? 'hot' : score >= cfg.warm ? 'warm' : 'cold')

const VERT_PTS: Record<Vertical, number> = { dc: 8, cdu: 8, epc: 6, og: 5, def: 3 }

export interface ScoreInput {
  vertical: Vertical; trigger: Trigger; city: string; ageD: number; fit: FitTag[]
  mw?: number; capexCr?: number; stage: Stage; sources: number; stacked: boolean
}

/** Transparent additive rubric. Every point on a signal can be traced to a line here. */
export function scoreSignal(s: ScoreInput, cfg: Config): { score: number; breakdown: ScorePart[] } {
  const w = cfg.weights
  const parts: ScorePart[] = []
  parts.push({ label: 'Trigger type', pts: w[s.trigger], note: s.trigger })
  parts.push({ label: 'Vertical priority', pts: VERT_PTS[s.vertical], note: s.vertical.toUpperCase() })
  const inCorridor = cfg.corridors.includes(s.city)
  parts.push({ label: 'Priority corridor', pts: inCorridor ? w.corridor : 0, note: inCorridor ? s.city : `${s.city} · not a priority corridor` })
  const fitPts = Math.min(3, s.fit.length) * w.fit
  parts.push({ label: 'Product fit terms', pts: fitPts, note: s.fit.length ? s.fit.join(' · ') : 'none in text' })
  const big = (s.mw ?? 0) >= 100 || (s.capexCr ?? 0) >= 2000
  const mid = (s.mw ?? 0) >= 30 || (s.capexCr ?? 0) >= 150
  const scaleNote = [s.mw ? `${s.mw} MW` : '', s.capexCr ? `₹${s.capexCr.toLocaleString('en-IN')} cr` : ''].filter(Boolean).join(' · ') || 'size not stated'
  parts.push({ label: 'Project scale', pts: big ? w.scale : mid ? Math.round(w.scale * 0.6) : s.mw || s.capexCr ? Math.round(w.scale * 0.2) : 0, note: scaleNote })
  const f = s.ageD <= 3 ? 1 : s.ageD <= 7 ? 0.75 : s.ageD <= 14 ? 0.5 : s.ageD <= 30 ? 0.15 : 0
  parts.push({ label: 'Freshness', pts: Math.round(w.fresh * f), note: `${s.ageD < 1 ? '<1' : Math.round(s.ageD)} d since publication` })
  const extra = Math.min(2, s.sources - 1)
  parts.push({ label: 'Corroboration', pts: extra * w.corroboration, note: `${s.sources} source${s.sources > 1 ? 's' : ''}` })
  parts.push({ label: 'Account stacking', pts: s.stacked ? w.stack : 0, note: s.stacked ? 'another signal on this account' : 'single signal' })
  if (s.stage === 'published') parts.push({ label: 'Stage penalty', pts: -w.published, note: 'tender already public' })
  if (s.stage === 'awarded') parts.push({ label: 'Stage penalty', pts: -w.awarded, note: 'already awarded / built' })
  const sum = parts.reduce((a, p) => a + p.pts, 0)
  return { score: Math.max(0, Math.min(100, sum)), breakdown: parts }
}

/** Step 3 — which roles to look for, from the persona matrix. */
export const groupFor = (vertical: Vertical, cfg: Config) => ARCHETYPES[vertical].filter((a) => cfg.personas[a.key])

/** Step 4 — stands in for the Apollo.io People Search call. */
export const enrich = (companyId: string, vertical: Vertical, cfg: Config) => {
  const keys = new Set(groupFor(vertical, cfg).map((a) => a.key))
  return CONTACTS.filter((c) => c.companyId === companyId && keys.has(c.arch))
}

// ---------- formatting ----------
export const fmtAge = (t: number, now = Date.now()) => {
  const h = (now - t) / 3_600_000
  if (h < 1) return `${Math.max(1, Math.round(h * 60))}m`
  if (h < 36) return `${Math.round(h)}h`
  return `${Math.round(h / 24)}d`
}
export const fmtClock = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour12: false })
export const fmtDate = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
export const fmtDateY = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
/** ₹ lakh → readable */
export const fmtL = (l: number) => (l >= 100 ? `₹${(l / 100).toFixed(l % 100 === 0 ? 0 : 2)} cr` : `₹${l} L`)
