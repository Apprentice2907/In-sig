export type Vertical = 'dc' | 'cdu' | 'epc' | 'og' | 'def'
export type Trigger = 'land' | 'expansion' | 'hiring' | 'partner' | 'tender'
export type Band = 'hot' | 'warm' | 'cold'
export type FitTag = 'liquid' | 'cdu' | 'piping' | 'ss'
export type Stage = 'pre' | 'published' | 'awarded'

export interface Source { id: string; name: string; detail: string; kind: string; cadence: string }
export interface Company {
  id: string; name: string; legal?: string; v: Vertical; sub?: string; city: string; state: string
  emp?: string; rev?: string; domain?: string; founded?: number; blurb?: string
}
export interface Archetype { key: string; label: string; titles: string[]; dept: string; sen: string }
export interface Contact {
  id: string; companyId: string; arch: string; name: string; title: string; dept: string; seniority: string
  email: string | null; emailStatus: 'verified' | 'catch-all' | 'not found'; phone: string | null
  linkedin: string; city: string; tenureY: number; confidence: number
}
export interface Analysis {
  rel: boolean; why?: string; co?: string; city?: string; vertical?: Vertical; trigger?: Trigger; event?: string
  mw?: number; capexCr?: number; acres?: number; fit?: FitTag[]; stage?: Stage
  whyNow?: string; angle?: string; product?: string
}
export interface FeedItem {
  id: string; src: string; kind: 'news' | 'land' | 'job' | 'tender' | 'filing'; ageH: number; geo: string | null
  title: string; body: string; fields?: [string, string][]; a: Analysis
}

export interface Weights {
  land: number; expansion: number; hiring: number; partner: number; tender: number
  corridor: number; fit: number; scale: number; fresh: number; corroboration: number; stack: number
  published: number; awarded: number
}
export interface Config {
  verticals: Record<Vertical, boolean>
  triggers: Record<Trigger, boolean>
  regions: string[]
  corridors: string[]
  include: string[]
  exclude: string[]
  freshnessDays: number
  weights: Weights
  hot: number
  warm: number
  minDeliver: number
  personas: Record<string, boolean>
  creditCap: number
  autoBrief: boolean
}

export type ItemStage = 'fetched' | 'rules' | 'model' | 'dedupe' | 'score' | 'group' | 'enrich' | 'delivered'
export interface RuleCheck { name: string; ok: boolean; detail: string }
export interface ItemRun {
  id: string; stage: ItemStage; outcome: 'live' | 'pass' | 'drop' | 'merged' | 'stored'
  reason?: string; matched?: string[]; checks?: RuleCheck[]; signalId?: string; score?: number; at: number
}
export interface LogLine { t: number; tag: string; text: string; tone?: 'ok' | 'drop' | 'hot' | 'dim' }
export interface SourceRun { status: 'wait' | 'poll' | 'done'; got: number; total: number }
export interface Run {
  id: number; status: 'idle' | 'running' | 'done'; startedAt: number; endedAt: number
  sources: Record<string, SourceRun>
  items: Record<string, ItemRun>
  order: string[]
  log: LogLine[]
  credits: number
  tokens: number
  cfgRev: number
}

export interface ScorePart { label: string; pts: number; note: string }
export interface Signal {
  id: string; companyId: string; itemIds: string[]; primaryId: string
  vertical: Vertical; trigger: Trigger; city: string; state: string
  publishedAt: number; detectedAt: number
  score: number; band: Band; breakdown: ScorePart[]
  whyNow: string; angle: string; product: string
  mw?: number; capexCr?: number; acres?: number; fit: FitTag[]; stage: Stage
  contactIds: string[]; requested: number; phase: 'scoring' | 'enriching' | 'ready'; delivered: boolean; autoBriefAt?: number
}
export type WfStatus = 'new' | 'claimed' | 'dismissed' | 'converted'
export interface Workflow { status: WfStatus; owner?: string; briefSentAt?: number; briefMs?: number; crmPushedAt?: number; dealId?: string; touched?: number }

export type DealStage = 'signal' | 'qualified' | 'technical' | 'sample' | 'quotation' | 'negotiation' | 'won' | 'lost'
export interface Deal {
  id: string; signalId?: string; companyId: string; company: string; vertical: Vertical; name: string
  stage: DealStage; amountL: number; owner: string | null; createdAt: number; closeAt: number
}
export interface Activity {
  id: string; t: number; type: 'signal' | 'brief' | 'push' | 'email' | 'call' | 'claim' | 'stage' | 'dismiss' | 'note'
  companyId: string; signalId?: string; dealId?: string; contactId?: string; actor: string; text: string
}
export interface HistSignal {
  id: string; companyId: string; company: string; vertical: Vertical; city: string; state: string
  trigger: Trigger; score: number; detectedAt: number; status: WfStatus; owner: string | null
  firstTouchH: number | null; briefOpened: boolean; contactsFound: number; contactsVerified: number
}
