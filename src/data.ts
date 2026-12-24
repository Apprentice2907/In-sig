import raw from './data/dataset.json'
import type { Archetype, Company, Contact, DealStage, FeedItem, Source, Trigger, Vertical } from './types'

const ds = raw as unknown as {
  meta: { seed: number; note: string; client: string }
  sources: Source[]
  companies: Company[]
  archetypes: Record<Vertical, Archetype[]>
  contacts: Contact[]
  feed: FeedItem[]
  history: {
    companies: Company[]
    signals: any[]
    deals: any[]
  }
  team: { id: string; name: string; role: string; initials: string }[]
}

export const META = ds.meta
export const SOURCES = ds.sources
export const FEED = ds.feed
export const ARCHETYPES = ds.archetypes
export const CONTACTS = ds.contacts
export const TEAM = ds.team
export const HISTORY = ds.history
export const ME = ds.team[0]

// registers first, aggregator last: the record of origin should win the dedupe
export const POLL_ORDER = ['midc', 'sipcot', 'stateland', 'parivesh', 'exch', 'dcl', 'coolant', 'capx', 'jobs', 'tend', 'gnews']

export const ALL_COMPANIES: Company[] = [...ds.companies, ...ds.history.companies.map((c) => ({ ...c }))]
export const companyById = new Map(ALL_COMPANIES.map((c) => [c.id, c]))
export const itemById = new Map(ds.feed.map((f) => [f.id, f]))
export const sourceById = new Map(ds.sources.map((s) => [s.id, s]))
export const contactById = new Map(ds.contacts.map((c) => [c.id, c]))
export const archByKey = new Map(Object.values(ds.archetypes).flat().map((a) => [a.key, a]))
export const contactsOf = (companyId: string) => ds.contacts.filter((c) => c.companyId === companyId)

export const VERTICALS: { key: Vertical; label: string; short: string }[] = [
  { key: 'dc', label: 'Data centers', short: 'DC' },
  { key: 'cdu', label: 'CDU manufacturers', short: 'CDU' },
  { key: 'epc', label: 'EPC firms', short: 'EPC' },
  { key: 'og', label: 'Oil, gas & process', short: 'O&G' },
  { key: 'def', label: 'Defense', short: 'DEF' },
]
export const vLabel = (v: Vertical) => VERTICALS.find((x) => x.key === v)!.label
export const vShort = (v: Vertical) => VERTICALS.find((x) => x.key === v)!.short

export const TRIGGERS: { key: Trigger; label: string; hint: string }[] = [
  { key: 'land', label: 'Land & real estate', hint: 'allotments, leases, purchases' },
  { key: 'expansion', label: 'Facility & expansion', hint: 'new campus, phase 2, retrofit, capex' },
  { key: 'hiring', label: 'Leadership hiring', hint: 'MEP, thermal, delivery heads' },
  { key: 'partner', label: 'Partner & vendor', hint: 'CDU capacity, supply deals' },
  { key: 'tender', label: 'Industrial & tender', hint: 'EOI, NIT, awards' },
]
export const tLabel = (t: Trigger) => TRIGGERS.find((x) => x.key === t)!.label

export const STATES = ['Maharashtra', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Karnataka', 'Andhra Pradesh', 'Gujarat', 'Odisha', 'Haryana', 'Rajasthan', 'Madhya Pradesh', 'Kerala', 'West Bengal']
export const CORRIDORS = ['Navi Mumbai', 'Mumbai', 'Chennai', 'Hyderabad', 'Greater Noida', 'Noida', 'Pune', 'Bengaluru', 'Visakhapatnam']

export const DEAL_STAGES: { key: DealStage; label: string }[] = [
  { key: 'signal', label: 'New signal' },
  { key: 'qualified', label: 'Qualified' },
  { key: 'technical', label: 'Technical discussion' },
  { key: 'sample', label: 'Sample / spec submitted' },
  { key: 'quotation', label: 'Quotation' },
  { key: 'negotiation', label: 'Negotiation' },
  { key: 'won', label: 'Won' },
  { key: 'lost', label: 'Lost' },
]
export const stageLabel = (s: DealStage) => DEAL_STAGES.find((x) => x.key === s)!.label

export const FIT_LABEL: Record<string, string> = { liquid: 'liquid cooling', cdu: 'CDU', piping: 'piping', ss: 'stainless' }
