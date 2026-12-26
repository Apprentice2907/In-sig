import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { HISTORY, ME, companyById, stageLabel } from './data'
import { DAY, defaultConfig } from './engine/rules'
import type { Activity, Config, Deal, DealStage, HistSignal, Run, Signal, Workflow } from './types'

// Two stores on purpose. The engine store is written only by the tab that runs the
// scan; the desk store is written by whoever clicks. Other tabs mirror both through
// the storage event, so Delivery and Sales can sit on two screens.

// ---------------- engine store ----------------
export const emptyRun = (): Run => ({ id: 0, status: 'idle', startedAt: 0, endedAt: 0, sources: {}, items: {}, order: [], log: [], credits: 0, tokens: 0, cfgRev: 0 })
interface EngineState { run: Run; signals: Record<string, Signal>; speed: number; /** the first-visit data was loaded; a reset must stay empty */ seeded?: boolean }
export const useEngine = create<EngineState>()(
  persist(() => ({ run: emptyRun(), signals: {}, speed: 1 }) as EngineState, { name: 'rex-engine-v3' }),
)

// ---------------- desk store ----------------
interface Account { addedAt: number; owner: string | null }
interface DeskState {
  seededAt: number
  cfg: Config
  cfgRev: number
  wf: Record<string, Workflow>
  hist: HistSignal[]
  deals: Deal[]
  acts: Activity[]
  accounts: Record<string, Account>
}

let uid = 0
const nid = (p: string) => `${p}_${Date.now().toString(36)}${(uid++).toString(36)}`

function seed(): DeskState {
  const now = Date.now()
  const hist: HistSignal[] = HISTORY.signals.map((s: any, i: number) => ({
    id: s.id, companyId: s.companyId, company: s.company, vertical: s.vertical, city: s.city, state: s.state, trigger: s.trigger,
    score: s.score, detectedAt: now - s.ageD * DAY - ((i * 37) % 24) * 3_600_000, status: s.status, owner: s.owner,
    firstTouchH: s.firstTouchH, briefOpened: s.briefOpened, contactsFound: s.contactsFound, contactsVerified: s.contactsVerified,
  }))
  const deals: Deal[] = HISTORY.deals.map((d: any) => {
    const createdAt = now - d.ageD * DAY
    const closed = d.stage === 'won' || d.stage === 'lost'
    return { id: d.id, signalId: d.signalId, companyId: d.companyId, company: d.company, vertical: d.vertical, name: d.name, stage: d.stage, amountL: d.amountL, owner: d.owner, createdAt, closeAt: closed ? createdAt + (now - createdAt) * 0.7 : now + d.closeInD * DAY }
  })
  const acts: Activity[] = []
  const accounts: Record<string, Account> = {}
  for (const s of hist) {
    if (s.briefOpened) acts.push({ id: `a_b_${s.id}`, t: s.detectedAt + 90_000, type: 'brief', companyId: s.companyId, signalId: s.id, actor: 'Engine', text: 'Sales brief emailed and opened' })
    if (s.status === 'claimed' || s.status === 'converted') {
      const t = s.detectedAt + (s.firstTouchH ?? 12) * 3_600_000
      acts.push({ id: `a_c_${s.id}`, t, type: 'claim', companyId: s.companyId, signalId: s.id, actor: s.owner ?? ME.name, text: 'Signal claimed' })
      acts.push({ id: `a_e_${s.id}`, t: t + 40 * 60_000, type: 'email', companyId: s.companyId, signalId: s.id, actor: s.owner ?? ME.name, text: 'First outreach email sent to buyer’s group' })
      if (!accounts[s.companyId] || accounts[s.companyId].addedAt > t) accounts[s.companyId] = { addedAt: t, owner: s.owner }
    }
    if (s.status === 'dismissed') acts.push({ id: `a_d_${s.id}`, t: s.detectedAt + 20 * 3_600_000, type: 'dismiss', companyId: s.companyId, signalId: s.id, actor: ME.name, text: 'Signal dismissed' })
  }
  for (const d of deals) {
    acts.push({ id: `a_s_${d.id}`, t: d.createdAt, type: 'stage', companyId: d.companyId, dealId: d.id, actor: d.owner ?? ME.name, text: `Deal created · ${d.name}` })
    if (d.stage !== 'qualified') acts.push({ id: `a_s2_${d.id}`, t: d.createdAt + (now - d.createdAt) * 0.6, type: 'stage', companyId: d.companyId, dealId: d.id, actor: d.owner ?? ME.name, text: `Moved to ${stageLabel(d.stage)}` })
    if (!accounts[d.companyId]) accounts[d.companyId] = { addedAt: d.createdAt, owner: d.owner }
  }
  return { seededAt: now, cfg: defaultConfig(), cfgRev: 1, wf: {}, hist, deals, acts, accounts }
}

export const useDesk = create<DeskState>()(persist(() => seed(), { name: 'rex-desk-v3' }))

// keep tabs in step
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === 'rex-engine-v3') void useEngine.persist.rehydrate()
    if (e.key === 'rex-desk-v3') void useDesk.persist.rehydrate()
  })
}

// ---------------- actions ----------------
const act = (a: Omit<Activity, 'id' | 't'> & { t?: number }) => ({ id: nid('a'), t: Date.now(), ...a }) as Activity
const wfOf = (id: string): Workflow => useDesk.getState().wf[id] ?? { status: 'new' }
const setWf = (id: string, patch: Partial<Workflow>, extra: Activity[] = [], more: Partial<DeskState> = {}) =>
  useDesk.setState((s) => ({ wf: { ...s.wf, [id]: { ...wfOf(id), ...patch } }, acts: [...s.acts, ...extra], ...more }))

export const setCfg = (fn: (c: Config) => Config) => useDesk.setState((s) => ({ cfg: fn(s.cfg), cfgRev: s.cfgRev + 1 }))
export const resetCfg = () => useDesk.setState((s) => ({ cfg: defaultConfig(), cfgRev: s.cfgRev + 1 }))

export const claim = (sig: Signal) => setWf(sig.id, { status: 'claimed', owner: ME.name, touched: Date.now() }, [act({ type: 'claim', companyId: sig.companyId, signalId: sig.id, actor: ME.name, text: 'Signal claimed' })])
export const dismiss = (sig: Signal) => setWf(sig.id, { status: 'dismissed' }, [act({ type: 'dismiss', companyId: sig.companyId, signalId: sig.id, actor: ME.name, text: 'Signal dismissed' })])
export const reopen = (sig: Signal) => setWf(sig.id, { status: 'new', owner: undefined })

export const sendBrief = (sig: Signal) => {
  const ms = 1400 + Math.round(Math.random() * 1900)
  setWf(sig.id, { briefSentAt: Date.now(), briefMs: ms }, [act({ type: 'brief', companyId: sig.companyId, signalId: sig.id, actor: ME.name, text: `Sales brief emailed to ${ME.name} · delivered in ${(ms / 1000).toFixed(1)} s` })])
  return ms
}

export const estimateDealL = (sig: Signal) => {
  if (sig.mw) return Math.round(sig.mw * (sig.vertical === 'epc' ? 5 : 4)) * 1
  if (sig.vertical === 'cdu') return 220
  if (sig.vertical === 'og') return sig.capexCr && sig.capexCr > 500 ? 600 : 180
  if (sig.vertical === 'def') return 240
  return 150
}

export const pushCrm = (sig: Signal) => {
  const w = wfOf(sig.id)
  if (w.crmPushedAt) return w.dealId
  const co = companyById.get(sig.companyId)!
  const dealId = nid('d')
  const deal: Deal = { id: dealId, signalId: sig.id, companyId: co.id, company: co.name, vertical: sig.vertical, name: `${co.name.split(' ')[0]} — ${sig.product.split(',')[0]}`, stage: 'signal', amountL: estimateDealL(sig), owner: ME.name, createdAt: Date.now(), closeAt: Date.now() + 75 * DAY }
  useDesk.setState((s) => ({
    deals: [...s.deals, deal],
    accounts: s.accounts[co.id] ? s.accounts : { ...s.accounts, [co.id]: { addedAt: Date.now(), owner: ME.name } },
    wf: { ...s.wf, [sig.id]: { ...wfOf(sig.id), status: w.status === 'new' ? 'claimed' : w.status, owner: w.owner ?? ME.name, crmPushedAt: Date.now(), dealId } },
    acts: [...s.acts, act({ type: 'push', companyId: co.id, signalId: sig.id, dealId, actor: ME.name, text: `Pushed to CRM · account, ${sig.contactIds.length} contacts, opportunity note` })],
  }))
  return dealId
}

export const logTouch = (sig: Signal, contactId: string, type: 'email' | 'call', text: string) =>
  setWf(sig.id, { touched: Date.now(), status: wfOf(sig.id).status === 'new' ? 'claimed' : wfOf(sig.id).status, owner: wfOf(sig.id).owner ?? ME.name }, [act({ type, companyId: sig.companyId, signalId: sig.id, contactId, actor: ME.name, text })])

export const moveDeal = (dealId: string, stage: DealStage) =>
  useDesk.setState((s) => {
    const d = s.deals.find((x) => x.id === dealId)
    if (!d || d.stage === stage) return s
    const wf = { ...s.wf }
    if (d.signalId && wf[d.signalId] && (stage === 'won' || stage !== 'signal')) wf[d.signalId] = { ...wf[d.signalId], status: stage === 'won' ? 'converted' : wf[d.signalId].status }
    return {
      wf,
      deals: s.deals.map((x) => (x.id === dealId ? { ...x, stage, closeAt: stage === 'won' || stage === 'lost' ? Date.now() : x.closeAt } : x)),
      acts: [...s.acts, act({ type: 'stage', companyId: d.companyId, dealId, actor: ME.name, text: `Moved to ${stageLabel(stage)}` })],
    }
  })

export const logActivity = (companyId: string, type: 'note' | 'email' | 'call', text: string) =>
  useDesk.setState((s) => ({ acts: [...s.acts, act({ type, companyId, actor: ME.name, text })] }))

export const addDeal = (companyId: string, name: string, amountL: number, stage: DealStage) => {
  const co = companyById.get(companyId)!
  const id = nid('d')
  useDesk.setState((s) => ({
    deals: [...s.deals, { id, companyId, company: co.name, vertical: co.v, name, stage, amountL, owner: ME.name, createdAt: Date.now(), closeAt: Date.now() + 75 * DAY }],
    acts: [...s.acts, act({ type: 'stage', companyId, dealId: id, actor: ME.name, text: `Deal created · ${name}` })],
  }))
}

export const resetDemo = () => {
  useEngine.setState({ run: emptyRun(), signals: {}, speed: 1, seeded: true })
  useDesk.setState(seed())
}
