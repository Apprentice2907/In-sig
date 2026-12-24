// Synthetic dataset for the Rex Edge demo.
// Every company, person, article and record here is invented. Registers and
// portals are named only as the kind of public source the engine would read.
// Re-run with:  npm run dataset   (deterministic: fixed seed)

import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data')
mkdirSync(OUT, { recursive: true })

// ---------- seeded random ----------
let seed = 316
const rnd = () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = (a) => a[Math.floor(rnd() * a.length)]
const between = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1))

// ---------- sources ----------
const sources = [
  { id: 'gnews', name: 'Google News RSS', detail: 'query pack · 31 queries', kind: 'aggregator', cadence: '15 min' },
  { id: 'dcl', name: 'DC Ledger India', detail: 'trade publication · RSS', kind: 'trade', cadence: '30 min' },
  { id: 'capx', name: 'Capex Wire', detail: 'project tracker · API', kind: 'trade', cadence: '1 h' },
  { id: 'coolant', name: 'The Coolant Report', detail: 'thermal trade press · RSS', kind: 'trade', cadence: '1 h' },
  { id: 'midc', name: 'MIDC allotment register', detail: 'Maharashtra · land', kind: 'land', cadence: '6 h' },
  { id: 'sipcot', name: 'SIPCOT allotment orders', detail: 'Tamil Nadu · land', kind: 'land', cadence: '6 h' },
  { id: 'stateland', name: 'YEIDA · UPEIDA · APIIC · TGIIC', detail: 'other state registers · land', kind: 'land', cadence: '6 h' },
  { id: 'parivesh', name: 'PARIVESH clearances', detail: 'environmental filings', kind: 'filing', cadence: '12 h' },
  { id: 'exch', name: 'Exchange announcements', detail: 'BSE / NSE corporate filings', kind: 'filing', cadence: '30 min' },
  { id: 'jobs', name: 'Engineering job boards', detail: 'job posts + careers pages', kind: 'jobs', cadence: '3 h' },
  { id: 'tend', name: 'Tender portals', detail: 'CPPP · eProcure · PSU portals', kind: 'tender', cadence: '2 h' },
]

// ---------- companies ----------
// v: dc | cdu | epc | og | def
const companies = [
  { id: 'vayuna', name: 'Vayuna Data Parks', legal: 'Vayuna Data Parks Pvt Ltd', v: 'dc', sub: 'Hyperscale developer', city: 'Mumbai', state: 'Maharashtra', emp: '201–500', rev: '₹900–1,200 cr', domain: 'vayunadataparks.in', founded: 2017, blurb: 'Builds and leases hyperscale shells in Navi Mumbai and Pune. 112 MW live, 3 campuses. Backed by a Singapore infrastructure fund.' },
  { id: 'kaveri', name: 'Kaveri Colo Infrastructure', legal: 'Kaveri Colo Infrastructure Ltd', v: 'dc', sub: 'Colocation operator', city: 'Chennai', state: 'Tamil Nadu', emp: '501–1,000', rev: '₹1,400–1,800 cr', domain: 'kavericolo.com', founded: 2011, blurb: 'Carrier-neutral colocation in Chennai, Mumbai and Bengaluru. 9 facilities. Moving new halls to high-density racks above 40 kW.' },
  { id: 'northgrid', name: 'NorthGrid Hyperscale India', legal: 'NorthGrid Hyperscale India Pvt Ltd', v: 'dc', sub: 'Hyperscale developer', city: 'Noida', state: 'Uttar Pradesh', emp: '51–200', rev: '₹300–450 cr', domain: 'northgridhyperscale.in', founded: 2020, blurb: 'Build-to-suit campuses in the Greater Noida belt. One 24 MW building live, second under fit-out.' },
  { id: 'sahyadri', name: 'Sahyadri DC Realty', legal: 'Sahyadri DC Realty LLP', v: 'dc', sub: 'DC real estate platform', city: 'Pune', state: 'Maharashtra', emp: '51–200', rev: '₹150–250 cr', domain: 'sahyadridc.in', founded: 2019, blurb: 'Powered-shell developer for data center tenants around Pune. Land bank of 70 acres across Hinjewadi and Chakan.' },
  { id: 'tidewater', name: 'Tidewater Digital Campus', legal: 'Tidewater Digital Campus Pvt Ltd', v: 'dc', sub: 'Cable-landing campus', city: 'Visakhapatnam', state: 'Andhra Pradesh', emp: '51–200', rev: '₹120–200 cr', domain: 'tidewaterdigital.in', founded: 2022, blurb: 'Developing a subsea-cable-linked campus on the Vizag coast. First 30 MW phase in design.' },
  { id: 'indusedge', name: 'Indus Edge Compute', legal: 'Indus Edge Compute Pvt Ltd', v: 'dc', sub: 'AI cloud operator', city: 'Hyderabad', state: 'Telangana', emp: '201–500', rev: '₹500–700 cr', domain: 'indusedgecompute.ai', founded: 2021, blurb: 'GPU cloud for Indian enterprises. Runs 18 MW of direct-to-chip cooled capacity; planning a purpose-built AI campus.' },
  { id: 'arcot', name: 'Arcot Cloud Estates', legal: 'Arcot Cloud Estates Ltd', v: 'dc', sub: 'Colocation operator', city: 'Chennai', state: 'Tamil Nadu', emp: '201–500', rev: '₹600–800 cr', domain: 'arcotcloud.com', founded: 2014, blurb: 'Four colocation buildings in Ambattur and Siruseri. Air-cooled estate now being retrofitted hall by hall.' },

  { id: 'thermacore', name: 'Thermacore Fluid Systems', legal: 'Thermacore Fluid Systems Ltd', v: 'cdu', sub: 'CDU manufacturer', city: 'Pune', state: 'Maharashtra', emp: '501–1,000', rev: '₹700–950 cr', domain: 'thermacorefluid.com', founded: 2006, blurb: 'Makes coolant distribution units, manifolds and skid-mounted pump sets at Chakan. Supplies three of the five largest colo operators.' },
  { id: 'zephyr', name: 'Zephyr Liquid Cooling', legal: 'Zephyr Liquid Cooling Pvt Ltd', v: 'cdu', sub: 'Direct-to-chip systems', city: 'Bengaluru', state: 'Karnataka', emp: '51–200', rev: '₹90–140 cr', domain: 'zephyrlc.io', founded: 2019, blurb: 'Designs in-row CDUs and cold-plate loops. Assembly outsourced today; own line planned at Hosur.' },
  { id: 'nordvik', name: 'Nordvik Thermal India', legal: 'Nordvik Thermal India Pvt Ltd', v: 'cdu', sub: 'CDU manufacturer (MNC arm)', city: 'Sri City', state: 'Andhra Pradesh', emp: '201–500', rev: '₹350–500 cr', domain: 'nordvikthermal.in', founded: 2015, blurb: 'Indian arm of a Nordic heat-exchange group. Imports CDUs today and is localising assembly.' },
  { id: 'coolantdyn', name: 'Coolant Dynamics Asia', legal: 'Coolant Dynamics Asia Pvt Ltd', v: 'cdu', sub: 'Heat-exchanger OEM', city: 'Ahmedabad', state: 'Gujarat', emp: '201–500', rev: '₹260–340 cr', domain: 'coolantdynamics.asia', founded: 2009, blurb: 'Rear-door heat exchangers and plate exchangers for data halls and process plants.' },

  { id: 'trishul', name: 'Trishul Infra EPC', legal: 'Trishul Infra EPC Ltd', v: 'epc', sub: 'Design-build contractor', city: 'Mumbai', state: 'Maharashtra', emp: '1,001–5,000', rev: '₹3,800–4,400 cr', domain: 'trishulinfra.com', founded: 1994, blurb: 'Design-build contractor with a dedicated mission-critical division. 14 data center buildings delivered.' },
  { id: 'varuna', name: 'Varuna MEP Engineers', legal: 'Varuna MEP Engineers Pvt Ltd', v: 'epc', sub: 'MEP contractor', city: 'Gurugram', state: 'Haryana', emp: '501–1,000', rev: '₹600–800 cr', domain: 'varunamep.com', founded: 2003, blurb: 'MEP packages for data centers, pharma and airports across North India.' },
  { id: 'deccan', name: 'Deccan Turnkey Projects', legal: 'Deccan Turnkey Projects Ltd', v: 'epc', sub: 'Turnkey contractor', city: 'Hyderabad', state: 'Telangana', emp: '501–1,000', rev: '₹900–1,100 cr', domain: 'deccanturnkey.in', founded: 1999, blurb: 'Civil and MEP turnkey contractor. Entered data center work in 2023.' },
  { id: 'kalinga', name: 'Kalinga Engineering & Construction', legal: 'Kalinga Engineering & Construction Ltd', v: 'epc', sub: 'Industrial contractor', city: 'Bhubaneswar', state: 'Odisha', emp: '1,001–5,000', rev: '₹1,500–1,900 cr', domain: 'kalingaec.com', founded: 1988, blurb: 'Process plant and pipeline contractor for steel, power and hydrocarbons in eastern India.' },

  { id: 'saurashtra', name: 'Saurashtra Petrochem', legal: 'Saurashtra Petrochem Ltd', v: 'og', sub: 'Petrochemicals', city: 'Jamnagar', state: 'Gujarat', emp: '1,001–5,000', rev: '₹8,000–9,500 cr', domain: 'saurashtrapetrochem.com', founded: 1991, blurb: 'PTA and aromatics producer. Revamping its oxidation section over 2027–28.' },
  { id: 'mahanadi', name: 'Mahanadi Hydrocarbons', legal: 'Mahanadi Hydrocarbons Ltd', v: 'og', sub: 'Refining', city: 'Paradip', state: 'Odisha', emp: '1,001–5,000', rev: '₹21,000–24,000 cr', domain: 'mahanadihydrocarbons.in', founded: 1998, blurb: 'Coastal refinery, 9 MMTPA. Board has cleared a residue-upgrade expansion.' },
  { id: 'godavari', name: 'Godavari Gas Processing', legal: 'Godavari Gas Processing Co Ltd', v: 'og', sub: 'Gas processing', city: 'Kakinada', state: 'Andhra Pradesh', emp: '501–1,000', rev: '₹2,200–2,700 cr', domain: 'godavarigas.in', founded: 2004, blurb: 'Onshore gas processing and LPG recovery for KG-basin fields.' },
  { id: 'narmada', name: 'Narmada Specialty Chemicals', legal: 'Narmada Specialty Chemicals Ltd', v: 'og', sub: 'Specialty chemicals', city: 'Dahej', state: 'Gujarat', emp: '501–1,000', rev: '₹1,100–1,400 cr', domain: 'narmadaspecialty.com', founded: 2001, blurb: 'Fluorochemicals and agro-intermediates. Greenfield unit planned in Dahej PCPIR.' },

  { id: 'aravalli', name: 'Aravalli Defence Systems', legal: 'Aravalli Defence Systems Ltd', v: 'def', sub: 'Munitions & propellants', city: 'Hyderabad', state: 'Telangana', emp: '1,001–5,000', rev: '₹2,600–3,100 cr', domain: 'aravallidefence.in', founded: 1996, blurb: 'Propellants, warheads and test systems. Expanding into the UP defence corridor.' },
  { id: 'vindhya', name: 'Vindhya Naval Engineering', legal: 'Vindhya Naval Engineering Ltd', v: 'def', sub: 'Shipbuilding & outfitting', city: 'Visakhapatnam', state: 'Andhra Pradesh', emp: '1,001–5,000', rev: '₹1,800–2,200 cr', domain: 'vindhyanaval.in', founded: 1985, blurb: 'Hull blocks, piping modules and outfitting for naval auxiliaries.' },
  { id: 'garuda', name: 'Garuda Aerostructures', legal: 'Garuda Aerostructures Pvt Ltd', v: 'def', sub: 'Aerospace manufacturing', city: 'Bengaluru', state: 'Karnataka', emp: '501–1,000', rev: '₹450–600 cr', domain: 'garudaaero.com', founded: 2008, blurb: 'Machined and sheet-metal aerostructures; adding a surface-treatment plant at Devanahalli.' },
]

// ---------- buyer's group archetypes ----------
const archetypes = {
  dc: [
    { key: 'dc_delivery', label: 'Head of Data Center Delivery', titles: ['Head – Data Center Delivery', 'VP – Design & Construction', 'Director – DC Projects'], dept: 'Projects', sen: 'VP' },
    { key: 'dc_mep', label: 'MEP Lead', titles: ['MEP Lead – Data Centers', 'GM – MEP Engineering', 'Head – MEP'], dept: 'Engineering', sen: 'Director' },
    { key: 'dc_thermal', label: 'Thermal / Liquid Cooling Head', titles: ['Head – Thermal Engineering', 'Principal Engineer – Liquid Cooling', 'Director – Mechanical & Cooling'], dept: 'Engineering', sen: 'Director' },
    { key: 'dc_proc', label: 'Procurement Director', titles: ['Director – Procurement', 'Head – Strategic Sourcing', 'VP – Supply Chain'], dept: 'Procurement', sen: 'Director' },
    { key: 'dc_pm', label: 'Project Director (Construction)', titles: ['Project Director', 'Sr. Project Manager – Campus Build'], dept: 'Projects', sen: 'Manager' },
  ],
  cdu: [
    { key: 'cdu_ops', label: 'Head of Manufacturing', titles: ['Head – Manufacturing', 'VP – Operations', 'Plant Head'], dept: 'Operations', sen: 'VP' },
    { key: 'cdu_sourcing', label: 'Sourcing Head', titles: ['Head – Sourcing', 'GM – Supply Chain', 'Director – Materials'], dept: 'Procurement', sen: 'Director' },
    { key: 'cdu_design', label: 'Design Engineering Lead', titles: ['Lead – Product Engineering', 'Chief Design Engineer', 'Head – R&D (Fluid Systems)'], dept: 'Engineering', sen: 'Director' },
    { key: 'cdu_quality', label: 'Quality Head', titles: ['Head – Quality', 'GM – QA/QC'], dept: 'Quality', sen: 'Manager' },
  ],
  epc: [
    { key: 'epc_pm', label: 'EPC Project Manager', titles: ['Project Manager – Mission Critical', 'Sr. Project Manager', 'Project Director'], dept: 'Projects', sen: 'Manager' },
    { key: 'epc_piping', label: 'Piping Lead', titles: ['Lead – Piping Engineering', 'Head – Piping & Mechanical', 'Chief Engineer – Piping'], dept: 'Engineering', sen: 'Director' },
    { key: 'epc_mep', label: 'MEP Design Head', titles: ['Head – MEP Design', 'GM – Building Services'], dept: 'Engineering', sen: 'Director' },
    { key: 'epc_proc', label: 'Procurement Manager', titles: ['GM – Procurement', 'Head – Contracts & Procurement', 'Procurement Manager – Mechanical'], dept: 'Procurement', sen: 'Manager' },
  ],
  og: [
    { key: 'og_projects', label: 'Projects Head', titles: ['Head – Projects', 'ED – Projects', 'GM – Capital Projects'], dept: 'Projects', sen: 'VP' },
    { key: 'og_piping', label: 'Piping / Mechanical Head', titles: ['Chief Manager – Piping', 'Head – Mechanical Engineering', 'DGM – Static Equipment & Piping'], dept: 'Engineering', sen: 'Director' },
    { key: 'og_materials', label: 'Materials & Contracts Manager', titles: ['GM – Materials & Contracts', 'Chief Manager – Materials', 'Head – Purchase'], dept: 'Procurement', sen: 'Manager' },
    { key: 'og_inspection', label: 'Inspection (QA/QC) Head', titles: ['Head – Inspection', 'DGM – QA/QC'], dept: 'Quality', sen: 'Manager' },
  ],
  def: [
    { key: 'def_program', label: 'Program Director', titles: ['Program Director', 'ED – New Projects', 'GM – Infrastructure Projects'], dept: 'Projects', sen: 'VP' },
    { key: 'def_utilities', label: 'Utilities & Piping Head', titles: ['Head – Utilities & Piping', 'DGM – Plant Engineering', 'Chief Engineer – Utilities'], dept: 'Engineering', sen: 'Director' },
    { key: 'def_materials', label: 'Materials Management Head', titles: ['Head – Materials Management', 'GM – Purchase', 'Addl. GM – Procurement'], dept: 'Procurement', sen: 'Manager' },
    { key: 'def_qa', label: 'Quality Assurance Head', titles: ['Head – Quality Assurance', 'DGM – QA'], dept: 'Quality', sen: 'Manager' },
  ],
}

// ---------- contacts (stands in for the Apollo.io People Search response) ----------
const first = ['Arvind', 'Meenakshi', 'Rohit', 'Sunita', 'Karthik', 'Farhan', 'Deepa', 'Nikhil', 'Anjali', 'Suresh', 'Vikram', 'Lakshmi', 'Imran', 'Pooja', 'Rajesh', 'Shalini', 'Gaurav', 'Nandini', 'Harish', 'Tanvi', 'Abhijit', 'Revathi', 'Manoj', 'Sneha', 'Prakash', 'Kavita', 'Sandeep', 'Aparna', 'Yogesh', 'Bhavna', 'Ramesh', 'Ishita', 'Venkat', 'Shreya', 'Dinesh', 'Madhuri', 'Ashwin', 'Zoya', 'Girish', 'Pallavi']
const last = ['Iyer', 'Deshpande', 'Reddy', 'Nair', 'Kulkarni', 'Mehta', 'Banerjee', 'Shetty', 'Qureshi', 'Menon', 'Joshi', 'Pillai', 'Chatterjee', 'Rao', 'Patil', 'Sinha', 'Krishnan', 'Agarwal', 'Naidu', 'Bhatt', 'Mishra', 'Thomas', 'Gokhale', 'Saxena', 'Hegde', 'Mukherjee', 'Kapoor', 'Subramanian', 'Dutta', 'Pandey']
const used = new Set()
const contacts = []
for (const c of companies) {
  for (const a of archetypes[c.v]) {
    let f, l
    do {
      f = pick(first)
      l = pick(last)
    } while (used.has(f + l))
    used.add(f + l)
    const r = rnd()
    const emailStatus = r < 0.78 ? 'verified' : r < 0.91 ? 'catch-all' : 'not found'
    const hasPhone = rnd() < 0.62
    const fmt = pick(['fl', 'f.l', 'f.l', 'fl1'])
    const local = fmt === 'fl' ? (f[0] + l).toLowerCase() : fmt === 'fl1' ? (f + l[0]).toLowerCase() : `${f}.${l}`.toLowerCase()
    contacts.push({
      id: `p_${c.id}_${a.key}`,
      companyId: c.id,
      arch: a.key,
      name: `${f} ${l}`,
      title: pick(a.titles),
      dept: a.dept,
      seniority: a.sen,
      email: emailStatus === 'not found' ? null : `${local}@${c.domain}`,
      emailStatus,
      // masked the way a data vendor shows a number before the credit is spent
      phone: hasPhone ? `+91 ${pick(['98', '99', '97', '90'])}${between(10, 99)}• •••${between(10, 99)}` : null,
      linkedin: `linkedin.com/in/${f.toLowerCase()}-${l.toLowerCase()}-${between(1000, 9999).toString(16)}${between(100, 999)}`,
      city: c.city,
      tenureY: between(1, 9),
      confidence: emailStatus === 'verified' ? between(88, 99) : emailStatus === 'catch-all' ? between(61, 79) : between(30, 48),
    })
  }
}

// ---------- the raw feed ----------
// a.rel=false items are noise the model should throw away, with the reason it gives.
// ageH = hours before "now" at the moment the demo is opened.
const D = 24
const feed = [
  // ===== land =====
  { id: 'f001', src: 'midc', kind: 'land', ageH: 1 * D + 5, geo: 'Maharashtra',
    title: 'Allotment order — Plot Gen-41/2, TTC Industrial Area, Mahape',
    body: 'Allotment of plot Gen-41/2 admeasuring 15.4 ha in TTC Industrial Area, Mahape, Navi Mumbai to Vayuna Data Parks Pvt Ltd for IT/ITES — data centre park. Lease term 95 years. Premium paid in full. Building plan submission due within 6 months of possession.',
    fields: [['Plot', 'Gen-41/2, TTC Indl. Area, Mahape'], ['Area', '15.4 ha (38.1 acres)'], ['Allottee', 'Vayuna Data Parks Pvt Ltd'], ['Purpose', 'IT/ITES — data centre park'], ['Premium', '₹412.6 cr'], ['Order no.', 'MIDC/RO(TTC)/GEN-41/8842']],
    a: { rel: true, co: 'vayuna', city: 'Navi Mumbai', vertical: 'dc', trigger: 'land', event: 'vayuna-mahape-land', acres: 38, capexCr: 413, fit: [], stage: 'pre',
      whyNow: 'Land is allotted and paid for; building plans are due in 6 months, so the cooling design brief is being written now.',
      angle: 'A 38-acre park at Mahape supports roughly 150 MW. Offer a budgetary take-off for SS 304L facility-water headers and 316L secondary loops before the design consultant fixes the pipe spec.', product: 'SS 304L / 316L pipe, facility water + TCS loops' } },
  { id: 'f002', src: 'dcl', kind: 'news', ageH: 1 * D + 2, geo: 'Maharashtra',
    title: 'Vayuna picks up 38 acres at Mahape for its fourth campus',
    body: 'Vayuna Data Parks has taken possession of a 38-acre plot in the TTC Industrial Area at Mahape, Navi Mumbai. People close to the developer say the campus is planned for 150 MW across five buildings, with the first two designed for liquid-cooled AI halls. A design consultant is expected to be appointed this quarter.',
    a: { rel: true, co: 'vayuna', city: 'Navi Mumbai', vertical: 'dc', trigger: 'land', event: 'vayuna-mahape-land', acres: 38, mw: 150, fit: ['liquid'], stage: 'pre' } },
  { id: 'f003', src: 'gnews', kind: 'news', ageH: 20, geo: 'Maharashtra',
    title: 'Navi Mumbai data centre land deal: Vayuna pays ₹412 crore for Mahape plot',
    body: 'In one of the larger data centre land transactions this year, Vayuna Data Parks has paid about ₹412 crore for a 38-acre industrial plot at Mahape. The company did not comment on the timeline.',
    a: { rel: true, co: 'vayuna', city: 'Navi Mumbai', vertical: 'dc', trigger: 'land', event: 'vayuna-mahape-land', acres: 38, capexCr: 412, fit: [], stage: 'pre' } },
  { id: 'f004', src: 'sipcot', kind: 'land', ageH: 5 * D + 3, geo: 'Tamil Nadu',
    title: 'Allotment order — Plot B-17 & B-18, SIPCOT IT Park, Siruseri',
    body: 'Plots B-17 and B-18 (combined 22.3 acres) at SIPCOT IT Park, Siruseri allotted on 99-year lease to Kaveri Colo Infrastructure Ltd for establishment of a data centre campus with captive substation.',
    fields: [['Plot', 'B-17, B-18 — SIPCOT IT Park, Siruseri'], ['Area', '22.3 acres'], ['Allottee', 'Kaveri Colo Infrastructure Ltd'], ['Purpose', 'Data centre campus + 230 kV substation'], ['Lease', '99 years'], ['Order no.', 'SIPCOT/SIR/ALT/2026/1193']],
    a: { rel: true, co: 'kaveri', city: 'Chennai', vertical: 'dc', trigger: 'land', event: 'kaveri-siruseri-land', acres: 22, fit: [], stage: 'pre',
      whyNow: 'Fresh allotment next to Kaveri’s existing Siruseri halls; the operator has said new halls go above 40 kW per rack, which rules out air.',
      angle: 'Kaveri already buys CDUs from two vendors. Position Rex Edge on the building side: 316L headers and spool pieces for the technology cooling loop, pre-pickled and passivated.', product: 'SS 316L pipe spools, TCS loop' } },
  { id: 'f005', src: 'stateland', kind: 'land', ageH: 9 * D, geo: 'Uttar Pradesh',
    title: 'YEIDA — Data centre park scheme, Sector 28: allotment list (round 3)',
    body: 'Allotment of plot DC-07, Sector 28, YEIDA (25.0 acres) to NorthGrid Hyperscale India Pvt Ltd under the data centre park scheme. Allottee to commence construction within 12 months.',
    fields: [['Plot', 'DC-07, Sector 28, YEIDA'], ['Area', '25.0 acres'], ['Allottee', 'NorthGrid Hyperscale India Pvt Ltd'], ['Scheme', 'Data centre park — round 3'], ['Start by', 'within 12 months']],
    a: { rel: true, co: 'northgrid', city: 'Greater Noida', vertical: 'dc', trigger: 'land', event: 'northgrid-yeida-land', acres: 25, fit: [], stage: 'pre',
      whyNow: 'Third NorthGrid plot in the Noida belt, with a 12-month construction clock from allotment.',
      angle: 'NorthGrid builds to a tenant spec. Ask who the anchor tenant’s cooling consultant is and offer mill test certificates and sizing data for 316L loop piping early.', product: 'SS 316L seamless pipe, secondary loop' } },
  { id: 'f006', src: 'stateland', kind: 'land', ageH: 12 * D, geo: 'Andhra Pradesh',
    title: 'APIIC — Allotment, IT SEZ Madhurawada Hill No. 4',
    body: 'Allotment of 60 acres at Hill No. 4, Madhurawada to Tidewater Digital Campus Pvt Ltd for an integrated data centre and cable landing station. Phase 1 (30 MW) to be commissioned within 30 months.',
    fields: [['Site', 'Hill No. 4, Madhurawada, Visakhapatnam'], ['Area', '60 acres'], ['Allottee', 'Tidewater Digital Campus Pvt Ltd'], ['Purpose', 'Data centre + cable landing station'], ['Phase 1', '30 MW in 30 months']],
    a: { rel: true, co: 'tidewater', city: 'Visakhapatnam', vertical: 'dc', trigger: 'land', event: 'tidewater-vizag-land', acres: 60, mw: 30, fit: [], stage: 'pre',
      whyNow: 'Coastal site: chloride exposure makes material grade an early design decision, well before procurement.',
      angle: 'Lead with corrosion. A coastal campus needs 316L at minimum on external runs; share Rex Edge’s chloride pitting data and offer duplex for seawater-adjacent lines.', product: 'SS 316L / duplex pipe, coastal service' } },
  { id: 'f007', src: 'capx', kind: 'news', ageH: 20 * D, geo: 'Maharashtra',
    title: 'Sahyadri DC Realty closes 18-acre purchase at Chakan Phase IV',
    body: 'Sahyadri DC Realty has registered the purchase of 18 acres at Chakan Phase IV, Pune, taking its land bank to about 70 acres. The firm builds powered shells for data centre tenants and typically hands the fit-out to the tenant.',
    a: { rel: true, co: 'sahyadri', city: 'Pune', vertical: 'dc', trigger: 'land', event: 'sahyadri-chakan-land', acres: 18, fit: [], stage: 'pre',
      whyNow: 'Land banked, no tenant named yet. Early, but the shell developer does not buy cooling pipework itself.',
      angle: 'Low-effort touch: ask Sahyadri which tenants are in discussion. The piping buyer will be the tenant or its EPC, not Sahyadri.', product: 'Introductory — tenant not yet known' } },

  // ===== expansion / facility news =====
  { id: 'f010', src: 'dcl', kind: 'news', ageH: 14, geo: 'Telangana',
    title: 'Indus Edge Compute to build 120 MW AI campus at Chandanvelly, all direct-to-chip',
    body: 'Indus Edge Compute will build a 120 MW campus at Chandanvelly near Hyderabad, designed from the outset for direct-to-chip liquid cooling at up to 130 kW per rack. The company said it is evaluating CDU suppliers and will run facility water at 32°C. Ground-breaking is planned for March.',
    a: { rel: true, co: 'indusedge', city: 'Hyderabad', vertical: 'dc', trigger: 'expansion', event: 'indusedge-chandanvelly', mw: 120, capexCr: 5200, fit: ['liquid', 'cdu'], stage: 'pre',
      whyNow: 'CDU suppliers are being evaluated this quarter and ground-breaking is in March — the loop material is specified alongside the CDU.',
      angle: 'At 130 kW per rack every hall carries a 316L secondary loop. Offer orbital-weld-ready 316L tube with Ra ≤ 0.8 µm and a cleanliness certificate — the two things cold-plate vendors ask the builder for.', product: 'SS 316L seamless tube, CDU secondary loop' } },
  { id: 'f011', src: 'gnews', kind: 'news', ageH: 11, geo: 'Telangana',
    title: 'Hyderabad to get 120 MW AI data centre; Indus Edge to invest ₹5,200 crore',
    body: 'Indus Edge Compute on Tuesday announced a ₹5,200 crore investment in a 120 MW artificial-intelligence data centre campus near Hyderabad. The state government said land has been identified at Chandanvelly.',
    a: { rel: true, co: 'indusedge', city: 'Hyderabad', vertical: 'dc', trigger: 'expansion', event: 'indusedge-chandanvelly', mw: 120, capexCr: 5200, fit: [], stage: 'pre' } },
  { id: 'f012', src: 'coolant', kind: 'news', ageH: 3 * D + 6, geo: 'Tamil Nadu',
    title: 'Arcot Cloud to convert Halls 3 and 4 at Ambattur to liquid cooling',
    body: 'Arcot Cloud Estates will retrofit two air-cooled halls at its Ambattur campus with rear-door heat exchangers and in-row CDUs, adding 36 MW of high-density capacity. The work will be done with halls live, in four-week windows, starting February. A mechanical contractor has not been named.',
    a: { rel: true, co: 'arcot', city: 'Chennai', vertical: 'dc', trigger: 'expansion', event: 'arcot-ambattur-retrofit', mw: 36, fit: ['liquid', 'cdu', 'piping'], stage: 'pre',
      whyNow: 'Retrofit starts in February with no mechanical contractor named — pipework is still open, and live-hall work favours prefabricated spools.',
      angle: 'Retrofits in live halls cannot do hot work. Pitch prefabricated, flanged 316L spools cut to a laser survey, delivered hall by hall to match their four-week windows.', product: 'Prefabricated SS 316L spools, retrofit' } },
  { id: 'f013', src: 'exch', kind: 'filing', ageH: 6 * D, geo: 'Tamil Nadu',
    title: 'Kaveri Colo Infrastructure Ltd — Outcome of board meeting: fund raise of ₹2,100 crore',
    body: 'The Board has approved raising up to ₹2,100 crore through non-convertible debentures and a rights issue. Proceeds will fund Siruseri Campus 2 (Chennai) and Airoli Campus 3 (Mumbai), including high-density liquid-cooled halls.',
    fields: [['Filing', 'Reg. 30 — outcome of board meeting'], ['Amount', '₹2,100 cr'], ['Use of proceeds', 'Siruseri Campus 2, Airoli Campus 3']],
    a: { rel: true, co: 'kaveri', city: 'Chennai', vertical: 'dc', trigger: 'expansion', event: 'kaveri-fundraise', capexCr: 2100, fit: ['liquid'], stage: 'pre',
      whyNow: 'Money is approved for the same Siruseri land allotted this week — two signals on one account inside seven days.',
      angle: 'Funding plus land means design starts now. Ask for a meeting with the MEP lead on loop material standards across both campuses, so one spec covers Chennai and Mumbai.', product: 'Frame agreement — SS 316L loop piping' } },
  { id: 'f014', src: 'capx', kind: 'news', ageH: 15 * D, geo: 'Uttar Pradesh',
    title: 'NorthGrid signs 48 MW pre-lease with a US cloud provider for Greater Noida',
    body: 'NorthGrid Hyperscale has signed a 48 MW pre-lease for its second Greater Noida building. The tenant’s design standard calls for a mix of air and liquid-cooled data halls. Fit-out is scheduled to begin mid-year.',
    a: { rel: true, co: 'northgrid', city: 'Greater Noida', vertical: 'dc', trigger: 'expansion', event: 'northgrid-prelease', mw: 48, fit: ['liquid'], stage: 'pre',
      whyNow: 'A signed pre-lease fixes the tenant’s design standard; fit-out packages are tendered privately in the next two quarters.',
      angle: 'The tenant standard decides the pipe spec, not NorthGrid. Use this to ask NorthGrid’s delivery head which MEP contractors are on the fit-out bid list.', product: 'SS 316L pipe, tenant fit-out' } },
  { id: 'f015', src: 'parivesh', kind: 'filing', ageH: 22 * D, geo: 'Maharashtra',
    title: 'EC granted — Sahyadri DC Realty LLP, IT/data centre building at Hinjewadi Phase III',
    body: 'Environmental clearance granted for construction of an IT / data centre building with built-up area 1,12,400 sq m at Hinjewadi Phase III, Pune. Proposed DG capacity 64 MVA; cooling by chilled water with provision for liquid cooling.',
    fields: [['Proposal', 'SIA/MH/INFRA2/448120/2026'], ['Project', 'IT / data centre building'], ['Built-up area', '1,12,400 sq m'], ['Status', 'EC granted']],
    a: { rel: true, co: 'sahyadri', city: 'Pune', vertical: 'dc', trigger: 'expansion', event: 'sahyadri-hinjewadi-ec', fit: ['liquid'], stage: 'pre',
      whyNow: 'Clearance is the last gate before construction tendering.',
      angle: 'EC in hand means the shell goes to contractors next. Find out which EPC is pricing it and brief them on chilled-water header sizes.', product: 'SS 304L chilled-water headers' } },

  // ===== hiring =====
  { id: 'f020', src: 'jobs', kind: 'job', ageH: 2 * D, geo: 'Telangana',
    title: 'Head – Thermal & Liquid Cooling Engineering | Indus Edge Compute | Hyderabad',
    body: 'Own the thermal architecture for our new 120 MW campus: CDU selection, secondary loop design, water quality and commissioning. You will write the piping material specification and approve vendors. 15+ years in mission-critical or process cooling.',
    fields: [['Role', 'Head – Thermal & Liquid Cooling Engineering'], ['Location', 'Hyderabad'], ['Experience', '15+ years'], ['Reports to', 'Chief Infrastructure Officer']],
    a: { rel: true, co: 'indusedge', city: 'Hyderabad', vertical: 'dc', trigger: 'hiring', event: 'indusedge-thermal-head-job', fit: ['liquid', 'cdu', 'piping'], stage: 'pre',
      whyNow: 'The job description says this hire writes the piping material specification and approves vendors.',
      angle: 'Whoever takes this role will write the spec in their first 90 days. Get Rex Edge’s 316L loop datasheet to the Chief Infrastructure Officer now, and to the new head the week they join.', product: 'Vendor pre-qualification — SS 316L tube' } },
  { id: 'f021', src: 'jobs', kind: 'job', ageH: 4 * D, geo: 'Andhra Pradesh',
    title: 'MEP Lead – Data Centre Projects | Tidewater Digital Campus | Visakhapatnam',
    body: 'Lead MEP design and contractor management for Phase 1 (30 MW). Chilled water plant, liquid cooling readiness, fuel and fire systems. 12+ years, data centre experience mandatory.',
    fields: [['Role', 'MEP Lead – Data Centre Projects'], ['Location', 'Visakhapatnam'], ['Experience', '12+ years']],
    a: { rel: true, co: 'tidewater', city: 'Visakhapatnam', vertical: 'dc', trigger: 'hiring', event: 'tidewater-mep-job', mw: 30, fit: ['liquid'], stage: 'pre',
      whyNow: 'Tidewater is staffing the design team eight days after its land allotment.',
      angle: 'Second signal on Tidewater. Reach the project director now; when the MEP lead joins, have the coastal-grade recommendation already on file.', product: 'SS 316L / duplex pipe, coastal service' } },
  { id: 'f022', src: 'jobs', kind: 'job', ageH: 7 * D, geo: 'Maharashtra',
    title: 'Head of Data Center – India Delivery | Vayuna Data Parks | Navi Mumbai',
    body: 'Lead design, procurement and construction for a 150 MW multi-building campus. Owner’s representative to the design consultant and general contractor. 18+ years.',
    fields: [['Role', 'Head of Data Center – India Delivery'], ['Location', 'Navi Mumbai'], ['Experience', '18+ years']],
    a: { rel: true, co: 'vayuna', city: 'Navi Mumbai', vertical: 'dc', trigger: 'hiring', event: 'vayuna-delivery-head-job', mw: 150, fit: [], stage: 'pre',
      whyNow: 'Vayuna opened this role a week before taking possession at Mahape — the campus has a budget and an owner.',
      angle: 'Pair this with the Mahape land signal: the delivery head will choose the design consultant. Ask for the consultant shortlist.', product: 'SS 304L / 316L pipe, campus-wide' } },
  { id: 'f023', src: 'jobs', kind: 'job', ageH: 3 * D, geo: 'Maharashtra',
    title: 'Piping Engineer – CDU secondary loops (data centre projects) | Trishul Infra EPC | Mumbai',
    body: 'Detailed engineering of chilled water and technology cooling system piping for liquid-cooled halls. Stress analysis, isometric review, SS 304L/316L material take-off. 3 positions.',
    fields: [['Role', 'Piping Engineer – CDU secondary loops'], ['Openings', '3'], ['Location', 'Mumbai (Powai)'], ['Experience', '6–10 years']],
    a: { rel: true, co: 'trishul', city: 'Mumbai', vertical: 'epc', trigger: 'hiring', event: 'trishul-piping-jobs', fit: ['cdu', 'piping', 'ss'], stage: 'pre',
      whyNow: 'Three piping engineers for liquid-cooled halls means Trishul has won, or expects to win, a liquid-cooled build.',
      angle: 'Trishul will be doing SS take-offs within weeks. Offer their piping lead a standing price list for 304L/316L in the sizes a TCS loop uses, with 3-week delivery from stock.', product: 'SS 304L / 316L pipe + fittings, stock programme' } },
  { id: 'f024', src: 'jobs', kind: 'job', ageH: 5 * D, geo: 'Karnataka',
    title: 'Supply Chain Manager – stainless tube & manifolds | Zephyr Liquid Cooling | Hosur',
    body: 'Build the vendor base for our first in-house CDU line: SS 316L tube, manifolds, quick-disconnects, plate heat exchangers. Target 40 units a month by Q3.',
    fields: [['Role', 'Supply Chain Manager'], ['Location', 'Hosur'], ['Experience', '8–12 years']],
    a: { rel: true, co: 'zephyr', city: 'Hosur', vertical: 'cdu', trigger: 'hiring', event: 'zephyr-supply-chain-job', fit: ['cdu', 'ss'], stage: 'pre',
      whyNow: 'Zephyr is building its stainless tube vendor base from zero for a new line.',
      angle: 'A CDU maker with no incumbent tube supplier. Offer cut-to-length 316L tube kits per CDU model, so their line receives one kit per unit.', product: 'SS 316L tube kits for CDU assembly' } },
  { id: 'f025', src: 'jobs', kind: 'job', ageH: 19 * D, geo: 'Karnataka',
    title: 'Head – Utilities & Piping | Garuda Aerostructures | Devanahalli',
    body: 'Set up utilities for a new surface-treatment plant: DM water, chemical dosing and effluent lines in SS and PVDF. 12+ years in process utilities.',
    fields: [['Role', 'Head – Utilities & Piping'], ['Location', 'Devanahalli, Bengaluru'], ['Experience', '12+ years']],
    a: { rel: true, co: 'garuda', city: 'Bengaluru', vertical: 'def', trigger: 'hiring', event: 'garuda-utilities-job', fit: ['piping', 'ss'], stage: 'pre',
      whyNow: 'A new surface-treatment plant needs both stainless and polymer piping; the role was posted 19 days ago and is still open.',
      angle: 'One of the few accounts that needs both Rex Edge lines: SS for DM water, PVDF for acid dosing. Send a combined capability note.', product: 'SS 316L pipe + PVDF piping' } },

  // ===== partner / vendor =====
  { id: 'f030', src: 'coolant', kind: 'news', ageH: 2 * D + 4, geo: 'Maharashtra',
    title: 'Thermacore to triple CDU output at Chakan with ₹180 crore second plant',
    body: 'Thermacore Fluid Systems will add a second plant at Chakan, taking CDU capacity from 900 to 2,800 units a year. The company said stainless tube and manifold supply is its main bottleneck and it is qualifying two additional tube vendors. Trial production is due in six months.',
    a: { rel: true, co: 'thermacore', city: 'Pune', vertical: 'cdu', trigger: 'partner', event: 'thermacore-chakan-plant', capexCr: 180, fit: ['cdu', 'ss'], stage: 'pre',
      whyNow: 'Thermacore has said publicly that stainless tube supply is its bottleneck and that it is qualifying two more vendors.',
      angle: 'They named the problem. Offer a qualification lot of 316L tube within two weeks, with PMI and hydro test reports, and a capacity commitment for 2,800 units a year.', product: 'SS 316L tube, OEM supply agreement' } },
  { id: 'f031', src: 'gnews', kind: 'news', ageH: 2 * D, geo: 'Maharashtra',
    title: 'Pune cooling equipment maker Thermacore plans ₹180 crore expansion',
    body: 'Thermacore Fluid Systems said it will invest ₹180 crore in a new unit at Chakan to meet demand from data centres.',
    a: { rel: true, co: 'thermacore', city: 'Pune', vertical: 'cdu', trigger: 'partner', event: 'thermacore-chakan-plant', capexCr: 180, fit: ['cdu'], stage: 'pre' } },
  { id: 'f032', src: 'dcl', kind: 'news', ageH: 8 * D, geo: 'Tamil Nadu',
    title: 'Zephyr and Kaveri Colo sign 40 MW direct-to-chip deployment',
    body: 'Zephyr Liquid Cooling will supply in-row CDUs and cold-plate loops for 40 MW of capacity across Kaveri Colo’s Chennai halls. Deliveries start next quarter. Zephyr will assemble the units at its new Hosur line.',
    a: { rel: true, co: 'zephyr', city: 'Chennai', vertical: 'cdu', trigger: 'partner', event: 'zephyr-kaveri-deal', mw: 40, fit: ['liquid', 'cdu'], stage: 'pre',
      whyNow: 'Zephyr now has a 40 MW order to fill from a line that is still buying its first tube.',
      angle: 'Zephyr has the order but not the supply chain. Quote against the 40 MW bill of material directly.', product: 'SS 316L tube + manifolds' } },
  { id: 'f033', src: 'coolant', kind: 'news', ageH: 11 * D, geo: 'Andhra Pradesh',
    title: 'Nordvik Thermal to localise CDU assembly at Sri City',
    body: 'Nordvik Thermal India will start assembling 600 kW and 1.2 MW CDUs at Sri City, with a target of 60% local content by value in the first year. The company is looking for Indian suppliers of stainless tube, skids and control panels.',
    a: { rel: true, co: 'nordvik', city: 'Sri City', vertical: 'cdu', trigger: 'partner', event: 'nordvik-sricity-line', fit: ['cdu', 'ss'], stage: 'pre',
      whyNow: 'A 60% local-content target forces Nordvik to replace imported stainless tube with Indian supply.',
      angle: 'An MNC arm will need EN/ASTM dual certification. Lead with Rex Edge’s dual-certified 316L and PED approval if held.', product: 'SS 316L tube, dual-certified' } },
  { id: 'f034', src: 'capx', kind: 'news', ageH: 18 * D, geo: 'Gujarat',
    title: 'Coolant Dynamics Asia wins rear-door heat exchanger order for 2,400 racks',
    body: 'Coolant Dynamics Asia has won an order for rear-door heat exchangers covering 2,400 racks from an unnamed hyperscale customer. Delivery over nine months from its Sanand plant.',
    a: { rel: true, co: 'coolantdyn', city: 'Ahmedabad', vertical: 'cdu', trigger: 'partner', event: 'coolantdyn-rdhx-order', fit: ['liquid'], stage: 'pre',
      whyNow: 'A nine-month delivery schedule sets a known monthly tube requirement.',
      angle: 'Rear-door units use small-bore tube in volume. Ask for the tube schedule and quote a monthly call-off.', product: 'SS 304L small-bore tube' } },

  // ===== EPC =====
  { id: 'f040', src: 'exch', kind: 'filing', ageH: 4 * D, geo: 'Maharashtra',
    title: 'Trishul Infra EPC Ltd — Receipt of order worth ₹640 crore',
    body: 'The Company has received a Letter of Award for design-and-build of two data centre buildings (72 MW IT load) in Navi Mumbai from a domestic hyperscale developer. Scope includes civil, MEP and technology cooling systems. Completion in 20 months.',
    fields: [['Filing', 'Reg. 30 — receipt of order'], ['Value', '₹640 cr'], ['Scope', 'Design-build, 2 buildings, 72 MW'], ['Completion', '20 months']],
    a: { rel: true, co: 'trishul', city: 'Navi Mumbai', vertical: 'epc', trigger: 'expansion', event: 'trishul-navi-mumbai-loa', mw: 72, capexCr: 640, fit: ['cdu', 'piping'], stage: 'pre',
      whyNow: 'Trishul holds the award and the scope names technology cooling systems; it buys the pipe, and it posted three piping roles the day before.',
      angle: 'The buyer is now known. Go to Trishul’s procurement head with a firm offer for the TCS loop pipe on both buildings, and ask to be on the approved-make list.', product: 'SS 316L pipe + fittings, 72 MW build' } },
  { id: 'f041', src: 'capx', kind: 'news', ageH: 10 * D, geo: 'Uttar Pradesh',
    title: 'Varuna MEP bags mechanical package for 24 MW Greater Noida data centre',
    body: 'Varuna MEP Engineers has been awarded the mechanical and plumbing package for a 24 MW data centre building in Greater Noida. Chilled water piping will be in stainless steel on the tenant’s instruction.',
    a: { rel: true, co: 'varuna', city: 'Greater Noida', vertical: 'epc', trigger: 'expansion', event: 'varuna-noida-mep', mw: 24, fit: ['piping', 'ss'], stage: 'pre',
      whyNow: 'The package is awarded and the tenant has mandated stainless — the material order follows within weeks.',
      angle: 'Stainless is already mandated. Compete on delivery: offer staged delivery to site with heat-number traceability per spool.', product: 'SS 304L chilled-water pipe' } },
  { id: 'f042', src: 'dcl', kind: 'news', ageH: 6 * D + 8, geo: 'Telangana',
    title: 'Three contractors shortlisted for Indus Edge’s Chandanvelly campus',
    body: 'Deccan Turnkey Projects, Trishul Infra EPC and one international contractor have been shortlisted for the civil and MEP works at Indus Edge Compute’s 120 MW campus. Bids are due next month.',
    a: { rel: true, co: 'deccan', city: 'Hyderabad', vertical: 'epc', trigger: 'expansion', event: 'indusedge-epc-shortlist', mw: 120, fit: ['piping'], stage: 'pre',
      whyNow: 'Bids are due next month; each bidder is collecting pipe prices now.',
      angle: 'Give the same budgetary quote to every shortlisted bidder so Rex Edge is in the winning bid whoever wins. Deccan is new to data centres and will need more help.', product: 'SS 316L pipe, bid-stage budgetary offer' } },
  { id: 'f043', src: 'tend', kind: 'tender', ageH: 13 * D, geo: 'Odisha',
    title: 'Award notice — Kalinga Engineering & Construction, raw water pipeline (MS) for steel plant',
    body: 'Work order issued to Kalinga Engineering & Construction Ltd for a 14 km mild steel raw water pipeline, 900 mm dia. Value ₹86 crore.',
    fields: [['Notice', 'Award of contract'], ['Value', '₹86 cr'], ['Material', 'Mild steel, 900 mm']],
    a: { rel: true, co: 'kalinga', city: 'Jajpur', vertical: 'epc', trigger: 'tender', event: 'kalinga-ms-pipeline', capexCr: 86, fit: ['piping'], stage: 'awarded',
      whyNow: 'Already awarded and in mild steel. Kept on file because Kalinga also does process piping.',
      angle: 'No stainless in this job. Keep Kalinga warm for its refinery work.', product: 'None on this job' } },

  // ===== oil & gas / process =====
  { id: 'f050', src: 'tend', kind: 'tender', ageH: 5 * D, geo: 'Gujarat',
    title: 'EOI — Supply of SS 316L and duplex piping for PTA oxidation section revamp',
    body: 'Saurashtra Petrochem Ltd invites expressions of interest from manufacturers of SS 316L and duplex (UNS S31803) seamless pipes, 2" to 16", for the PTA oxidation section revamp. Tender will be issued to shortlisted parties in the next quarter.',
    fields: [['Notice', 'Expression of interest'], ['Buyer', 'Saurashtra Petrochem Ltd'], ['Scope', 'SS 316L + duplex seamless, 2"–16"'], ['EOI due', 'in 18 days']],
    a: { rel: true, co: 'saurashtra', city: 'Jamnagar', vertical: 'og', trigger: 'tender', event: 'saurashtra-pta-eoi', fit: ['piping', 'ss'], stage: 'pre',
      whyNow: 'An EOI is the stage before the tender: responding now is the only way onto the shortlist.',
      angle: 'Respond to the EOI with duplex references and NACE test capability. Ask for a plant visit to see the corrosion history of the existing lines.', product: 'SS 316L + duplex S31803 seamless pipe' } },
  { id: 'f051', src: 'exch', kind: 'filing', ageH: 9 * D, geo: 'Odisha',
    title: 'Mahanadi Hydrocarbons Ltd — Board approves ₹4,200 crore residue upgradation project',
    body: 'The Board has approved a residue upgradation project at the Paradip refinery at an estimated cost of ₹4,200 crore. A project management consultant will be appointed within 90 days. Mechanical completion targeted in 42 months.',
    fields: [['Filing', 'Reg. 30 — capital expenditure'], ['Amount', '₹4,200 cr'], ['PMC', 'to be appointed in 90 days']],
    a: { rel: true, co: 'mahanadi', city: 'Paradip', vertical: 'og', trigger: 'expansion', event: 'mahanadi-residue-project', capexCr: 4200, fit: [], stage: 'pre',
      whyNow: 'Board approval is the earliest public point of a refinery project; the consultant who writes the vendor list is appointed within 90 days.',
      angle: 'Get on the approved vendor list before the PMC freezes it. Submit the vendor registration pack to the projects head now.', product: 'Vendor registration — SS / alloy pipe' } },
  { id: 'f052', src: 'tend', kind: 'tender', ageH: 30, geo: 'Andhra Pradesh',
    title: 'NIT — Supply of SS 304L seamless tubes for LPG recovery unit, bid due in 9 days',
    body: 'Godavari Gas Processing Co Ltd invites e-bids for supply of SS 304L seamless tubes (ASTM A213) for heat exchangers of its LPG recovery unit. Estimated value ₹7.8 crore. Technical specification and approved makes attached.',
    fields: [['Notice', 'Notice inviting tender'], ['Buyer', 'Godavari Gas Processing Co Ltd'], ['Value', '₹7.8 cr'], ['Bid due', 'in 9 days'], ['Approved makes', 'listed (4)']],
    a: { rel: true, co: 'godavari', city: 'Kakinada', vertical: 'og', trigger: 'tender', event: 'godavari-ss-tender', capexCr: 8, fit: ['ss'], stage: 'published',
      whyNow: 'Tender is public with four approved makes already listed. Late-stage: this is what the engine is meant to get ahead of.',
      angle: 'Bid only if Rex Edge is an approved make. Otherwise use it to start vendor registration for the next cycle.', product: 'SS 304L seamless tube, ASTM A213' } },
  { id: 'f053', src: 'parivesh', kind: 'filing', ageH: 16 * D, geo: 'Gujarat',
    title: 'EC granted — Narmada Specialty Chemicals Ltd, greenfield fluorochemicals unit, Dahej PCPIR',
    body: 'Environmental clearance granted for a greenfield fluorochemicals and intermediates unit, 48,000 TPA, at Dahej PCPIR. Estimated project cost ₹950 crore.',
    fields: [['Proposal', 'IA/GJ/IND3/431907/2026'], ['Capacity', '48,000 TPA'], ['Cost', '₹950 cr'], ['Status', 'EC granted']],
    a: { rel: true, co: 'narmada', city: 'Dahej', vertical: 'og', trigger: 'expansion', event: 'narmada-dahej-ec', capexCr: 950, fit: ['piping'], stage: 'pre',
      whyNow: 'Fluorochemical service needs lined and polymer piping as well as stainless; clearance means detailed engineering starts.',
      angle: 'Both product lines apply. Offer PVDF / PP-H lined piping for HF service alongside 316L utilities.', product: 'PVDF / PP-H piping + SS 316L utilities' } },

  // ===== defense =====
  { id: 'f060', src: 'stateland', kind: 'land', ageH: 7 * D, geo: 'Uttar Pradesh',
    title: 'UPEIDA — Defence Industrial Corridor, Jhansi node: allotment of 40 acres',
    body: 'Allotment of 40 acres at the Jhansi node of the UP Defence Industrial Corridor to Aravalli Defence Systems Ltd for a propellant and energetic materials plant. Proposed investment ₹1,150 crore.',
    fields: [['Node', 'Jhansi — UP Defence Industrial Corridor'], ['Area', '40 acres'], ['Allottee', 'Aravalli Defence Systems Ltd'], ['Investment', '₹1,150 cr']],
    a: { rel: true, co: 'aravalli', city: 'Jhansi', vertical: 'def', trigger: 'land', event: 'aravalli-jhansi-land', acres: 40, capexCr: 1150, fit: [], stage: 'pre',
      whyNow: 'Propellant plants run nitric-acid service lines in stainless; the plant layout is drawn straight after allotment.',
      angle: 'Defence buyers need vendor registration first. Start the registration with the materials head and send 304L nitric-acid-grade references.', product: 'SS 304L NAG pipe' } },
  { id: 'f061', src: 'capx', kind: 'news', ageH: 14 * D, geo: 'Andhra Pradesh',
    title: 'Vindhya Naval to build pipe fabrication and outfitting shop at Vizag',
    body: 'Vindhya Naval Engineering will invest ₹310 crore in a pipe fabrication and outfitting shop to support auxiliary vessel orders. The shop will handle stainless and cupro-nickel piping modules.',
    a: { rel: true, co: 'vindhya', city: 'Visakhapatnam', vertical: 'def', trigger: 'expansion', event: 'vindhya-pipe-shop', capexCr: 310, fit: ['piping', 'ss'], stage: 'pre',
      whyNow: 'A new pipe shop sets up its raw-material vendor base before the first module order.',
      angle: 'Offer class-approved SS pipe with third-party inspection, and ask what approvals their navy contracts require.', product: 'SS 316L pipe, marine class-approved' } },

  // ===== out of window / out of region (rule filter should stop these) =====
  { id: 'f070', src: 'gnews', kind: 'news', ageH: 41 * D, geo: 'Tamil Nadu',
    title: 'Arcot Cloud commissions fourth building at Siruseri',
    body: 'Arcot Cloud Estates has commissioned its fourth colocation building at Siruseri, adding 18 MW of air-cooled capacity.',
    a: { rel: true, co: 'arcot', city: 'Chennai', vertical: 'dc', trigger: 'expansion', event: 'arcot-siruseri-b4', mw: 18, fit: [], stage: 'awarded',
      whyNow: 'Already commissioned.', angle: 'Nothing to sell into a finished building.', product: 'None' } },
  { id: 'f071', src: 'gnews', kind: 'news', ageH: 3 * D, geo: 'International',
    title: 'Vayuna weighs Jakarta campus with Indonesian partner',
    body: 'Vayuna Data Parks is in talks with an Indonesian conglomerate for a 60 MW data centre campus in Jakarta, according to people aware of the matter.',
    a: { rel: true, co: 'vayuna', city: 'Jakarta', vertical: 'dc', trigger: 'expansion', event: 'vayuna-jakarta', mw: 60, fit: [], stage: 'pre',
      whyNow: 'Outside India.', angle: 'Outside the configured region.', product: 'None' } },
  { id: 'f072', src: 'dcl', kind: 'news', ageH: 26, geo: 'International',
    title: 'US hyperscaler breaks ground on 300 MW liquid-cooled campus in Ohio',
    body: 'Construction has begun on a 300 MW campus near Columbus, Ohio, designed entirely for liquid cooling.',
    a: { rel: false, why: 'Project is outside India.' } },

  // ===== noise: passes keywords, the model rejects it =====
  { id: 'f080', src: 'gnews', kind: 'news', ageH: 9, geo: null,
    title: 'Data centre stocks rally as AI demand outlook improves',
    body: 'Shares of listed data centre and cooling equipment companies gained up to 6% on Wednesday after brokerages raised demand estimates for liquid cooling.',
    a: { rel: false, why: 'Market commentary. No project, site or buyer named.' } },
  { id: 'f081', src: 'coolant', kind: 'news', ageH: 2 * D, geo: null,
    title: 'Opinion: why liquid cooling will not replace air in every hall',
    body: 'Direct-to-chip gets the headlines, but most enterprise racks in India still run under 15 kW. A look at where CDUs make economic sense.',
    a: { rel: false, why: 'Opinion piece. No company event.' } },
  { id: 'f082', src: 'jobs', kind: 'job', ageH: 1 * D, geo: 'Tamil Nadu',
    title: 'Data Center Technician L1 (rotational shifts) | Kaveri Colo | Chennai',
    body: 'Monitor BMS alarms, carry out rack and stack, raise tickets. Diploma with 1–3 years. Rotational shifts.',
    fields: [['Role', 'Data Center Technician L1'], ['Location', 'Chennai'], ['Experience', '1–3 years']],
    a: { rel: false, why: 'Junior operations role. Not a leadership or design hire.' } },
  { id: 'f083', src: 'coolant', kind: 'news', ageH: 4 * D, geo: null,
    title: 'Webinar: Liquid cooling 101 for facility managers — register now',
    body: 'Join a 45-minute session on CDU basics, water quality and commissioning. Free registration.',
    a: { rel: false, why: 'Event promotion.' } },
  { id: 'f084', src: 'gnews', kind: 'news', ageH: 16, geo: null,
    title: 'Stainless steel prices up 3% in December on nickel surcharge',
    body: 'Domestic stainless steel flat and tubular product prices rose about 3% this month as mills passed on a higher nickel surcharge.',
    a: { rel: false, why: 'Commodity price news. No buyer.' } },
  { id: 'f085', src: 'tend', kind: 'tender', ageH: 2 * D, geo: 'Rajasthan',
    title: 'NIT — HVAC and chilled water piping for 300-bed district hospital, Kota',
    body: 'Public works department invites bids for HVAC works including chilled water piping (MS, class C) for the new district hospital building.',
    fields: [['Notice', 'Notice inviting tender'], ['Buyer', 'PWD Rajasthan'], ['Material', 'MS class C']],
    a: { rel: false, why: 'Hospital HVAC in mild steel. Wrong vertical and material.' } },
  { id: 'f086', src: 'dcl', kind: 'news', ageH: 5 * D, geo: null,
    title: 'Draft fire safety norms for data centres released for comment',
    body: 'A standards committee has released draft fire safety norms for data centre buildings above 5 MW. Comments are open for 30 days.',
    a: { rel: false, why: 'Regulation news. No company or project.' } },
  { id: 'f087', src: 'exch', kind: 'filing', ageH: 3 * D, geo: 'Maharashtra',
    title: 'Thermacore Fluid Systems Ltd — Unaudited financial results for the quarter',
    body: 'Revenue from operations ₹214 crore, up 31% year on year. EBITDA margin 14.2%. No change in capital expenditure guidance.',
    fields: [['Filing', 'Reg. 33 — financial results'], ['Revenue', '₹214 cr']],
    a: { rel: false, why: 'Quarterly results with no new capex. The expansion is captured from another source.' } },
  { id: 'f088', src: 'capx', kind: 'news', ageH: 6 * D, geo: 'Odisha',
    title: 'Mahanadi Hydrocarbons completes planned turnaround of crude unit',
    body: 'The refinery has restarted its crude distillation unit after a 28-day planned maintenance turnaround.',
    a: { rel: false, why: 'Maintenance already completed. No upcoming purchase.' } },
  { id: 'f089', src: 'gnews', kind: 'news', ageH: 2 * D, geo: 'Tamil Nadu',
    title: 'Kaveri Colo plants 10,000 saplings around Siruseri campus',
    body: 'As part of its CSR programme, Kaveri Colo Infrastructure planted 10,000 saplings near its Siruseri data centre campus.',
    a: { rel: false, why: 'CSR story. No buying trigger.' } },
  { id: 'f090', src: 'exch', kind: 'filing', ageH: 8 * D, geo: 'Uttar Pradesh',
    title: 'NorthGrid Hyperscale India — Resignation of Chief Financial Officer',
    body: 'The Company informs that its Chief Financial Officer has resigned for personal reasons with effect from the end of the month.',
    fields: [['Filing', 'Change in key managerial personnel']],
    a: { rel: false, why: 'Finance departure. Not a hire in the buyer’s group.' } },
  { id: 'f091', src: 'jobs', kind: 'job', ageH: 3 * D, geo: 'Maharashtra',
    title: 'Sales Executive – cooling products | Thermacore Fluid Systems | Pune',
    body: 'Field sales of CDUs and heat exchangers to data centre customers in the west region. 3–5 years.',
    fields: [['Role', 'Sales Executive'], ['Location', 'Pune']],
    a: { rel: false, why: 'Sales hire at a supplier. Not a buying role.' } },
  { id: 'f092', src: 'dcl', kind: 'news', ageH: 7 * D, geo: null,
    title: 'Colocation pricing in Mumbai firms up 8% in H2: report',
    body: 'Per-kW colocation pricing in Mumbai rose about 8% in the second half as vacancy tightened, according to a consultancy report.',
    a: { rel: false, why: 'Market report. No project trigger.' } },
  { id: 'f093', src: 'capx', kind: 'news', ageH: 4 * D, geo: 'Gujarat',
    title: 'Defence expo recap: 1,100 exhibitors, record footfall at Gandhinagar',
    body: 'The four-day defence exhibition closed with record participation. Several firms displayed naval piping modules and propulsion components.',
    a: { rel: false, why: 'Event recap. No named investment.' } },
  { id: 'f094', src: 'tend', kind: 'tender', ageH: 6 * D, geo: 'Gujarat',
    title: 'Award notice — annual rate contract for SS fasteners, Saurashtra Petrochem',
    body: 'Annual rate contract for SS 316 fasteners awarded. Value ₹1.2 crore.',
    fields: [['Notice', 'Award of contract'], ['Value', '₹1.2 cr']],
    a: { rel: false, why: 'Fasteners, already awarded. Not pipe or tube.' } },

  // ===== noise: the rule filter stops these before the model is called =====
  { id: 'f100', src: 'gnews', kind: 'news', ageH: 1 * D, geo: 'Maharashtra',
    title: 'Greenleaf Homes buys 12 acres in Thane for residential towers',
    body: 'Developer Greenleaf Homes has bought a 12-acre land parcel in Thane for a residential project with a sale value of ₹2,400 crore.' , a: { rel: false, why: 'Residential real estate.' } },
  { id: 'f101', src: 'gnews', kind: 'news', ageH: 2 * D, geo: 'Karnataka',
    title: 'Logistics firm leases 4 lakh sq ft warehouse near Hoskote',
    body: 'A third-party logistics company has leased a 4 lakh sq ft warehouse in the Hoskote industrial area.', a: { rel: false, why: 'Warehousing.' } },
  { id: 'f102', src: 'midc', kind: 'land', ageH: 3 * D, geo: 'Maharashtra',
    title: 'Allotment order — Plot C-112, Butibori: food processing unit',
    body: 'Allotment of plot C-112 admeasuring 2.1 ha at Butibori Industrial Area for a food processing unit.',
    fields: [['Plot', 'C-112, Butibori'], ['Area', '2.1 ha'], ['Purpose', 'Food processing']], a: { rel: false, why: 'Food processing.' } },
  { id: 'f103', src: 'sipcot', kind: 'land', ageH: 4 * D, geo: 'Tamil Nadu',
    title: 'Allotment order — Plot 44, SIPCOT Cheyyar: footwear components',
    body: 'Plot 44 (8.6 acres) at SIPCOT Cheyyar allotted for manufacture of footwear components.',
    fields: [['Plot', '44, SIPCOT Cheyyar'], ['Area', '8.6 acres'], ['Purpose', 'Footwear components']], a: { rel: false, why: 'Footwear.' } },
  { id: 'f104', src: 'gnews', kind: 'news', ageH: 10, geo: null,
    title: 'IPL auction: franchises spend ₹640 crore on day one',
    body: 'Ten franchises spent a combined ₹640 crore on the first day of the player auction.', a: { rel: false, why: 'Sport.' } },
  { id: 'f105', src: 'capx', kind: 'news', ageH: 5 * D, geo: 'Rajasthan',
    title: '600 MW solar park in Bikaner gets land lease approval',
    body: 'The state cabinet has approved a land lease for a 600 MW solar park in Bikaner district.', a: { rel: false, why: 'Solar.' } },
  { id: 'f106', src: 'jobs', kind: 'job', ageH: 2 * D, geo: 'Karnataka',
    title: 'Frontend Developer (React) | fintech startup | Bengaluru',
    body: 'Build customer-facing web applications. 2–4 years of React experience.',
    fields: [['Role', 'Frontend Developer'], ['Location', 'Bengaluru']], a: { rel: false, why: 'Software role.' } },
  { id: 'f107', src: 'gnews', kind: 'news', ageH: 6, geo: null,
    title: 'Crypto mining farm seized in raid; 900 rigs confiscated',
    body: 'Police seized about 900 crypto mining rigs from an unlicensed facility drawing power illegally.', a: { rel: false, why: 'Crypto.' } },
  { id: 'f108', src: 'tend', kind: 'tender', ageH: 3 * D, geo: 'Madhya Pradesh',
    title: 'NIT — DI pipes for municipal water supply scheme, Ujjain',
    body: 'Municipal corporation invites bids for supply and laying of ductile iron pipes for the augmented water supply scheme.',
    fields: [['Notice', 'Notice inviting tender'], ['Material', 'Ductile iron']], a: { rel: false, why: 'Municipal water.' } },
  { id: 'f109', src: 'parivesh', kind: 'filing', ageH: 8 * D, geo: 'Karnataka',
    title: 'EC granted — residential township, 42 acres, Devanahalli',
    body: 'Environmental clearance granted for a residential township with 3,200 dwelling units.',
    fields: [['Project', 'Residential township'], ['Status', 'EC granted']], a: { rel: false, why: 'Residential.' } },
  { id: 'f110', src: 'gnews', kind: 'news', ageH: 30, geo: null,
    title: 'New flagship smartphone launched with vapour chamber cooling',
    body: 'The handset maker said its new flagship uses a larger vapour chamber for sustained gaming performance.', a: { rel: false, why: 'Consumer electronics.' } },
  { id: 'f111', src: 'stateland', kind: 'land', ageH: 6 * D, geo: 'Telangana',
    title: 'TGIIC — allotment of 5 acres at Maheshwaram for EV charger assembly',
    body: 'Allotment of 5 acres at the Maheshwaram electronics cluster for assembly of EV chargers.',
    fields: [['Site', 'Maheshwaram'], ['Area', '5 acres'], ['Purpose', 'EV charger assembly']], a: { rel: false, why: 'EV equipment.' } },
]

// ---------- CRM history: what the engine "found" over the previous 90 days ----------
const histCompanies = [
  ['Konkan Digital Realty', 'dc', 'Mumbai', 'Maharashtra'], ['Pallava Data Estates', 'dc', 'Chennai', 'Tamil Nadu'],
  ['Ganga Cloud Parks', 'dc', 'Noida', 'Uttar Pradesh'], ['Hoysala Compute Campus', 'dc', 'Bengaluru', 'Karnataka'],
  ['Frostline Thermal Works', 'cdu', 'Pune', 'Maharashtra'], ['Cauvery Heat Transfer', 'cdu', 'Coimbatore', 'Tamil Nadu'],
  ['Satpura Projects & Engineering', 'epc', 'Nagpur', 'Maharashtra'], ['Chola MEP Contracts', 'epc', 'Chennai', 'Tamil Nadu'],
  ['Kutch Offshore Energy', 'og', 'Mundra', 'Gujarat'], ['Brahmaputra Fertilisers', 'og', 'Dibrugarh', 'Assam'],
  ['Shivalik Ordnance Works', 'def', 'Dehradun', 'Uttarakhand'], ['Malabar Marine Systems', 'def', 'Kochi', 'Kerala'],
].map(([name, v, city, state], i) => ({ id: `h${i}`, name, v, city, state }))

const owners = ['Priya Nair', 'Rahul Deshmukh', 'Sameer Kulkarni']
const trig = ['land', 'expansion', 'hiring', 'partner', 'tender']
const trigBase = { land: 68, expansion: 66, hiring: 58, partner: 64, tender: 44 }
const histSignals = []
const allCo = [...companies.map((c) => ({ id: c.id, name: c.name, v: c.v, city: c.city, state: c.state })), ...histCompanies]
for (let i = 0; i < 74; i++) {
  const co = pick(allCo)
  const trigger = co.v === 'og' || co.v === 'def' ? pick(['tender', 'expansion', 'land', 'tender']) : co.v === 'cdu' ? pick(['partner', 'partner', 'hiring', 'expansion']) : pick(trig.slice(0, 4))
  const score = Math.max(18, Math.min(97, trigBase[trigger] + between(-22, 24)))
  const ageD = between(8, 92)
  // older signals have had time to move through the workflow
  const r = rnd()
  let status = 'new'
  if (score < 45) status = r < 0.7 ? 'dismissed' : 'new'
  else if (ageD > 45) status = r < 0.3 ? 'converted' : r < 0.62 ? 'claimed' : r < 0.86 ? 'dismissed' : 'new'
  else if (ageD > 20) status = r < 0.18 ? 'converted' : r < 0.6 ? 'claimed' : r < 0.75 ? 'dismissed' : 'new'
  else status = r < 0.06 ? 'converted' : r < 0.45 ? 'claimed' : r < 0.55 ? 'dismissed' : 'new'
  histSignals.push({
    id: `hs${String(i).padStart(3, '0')}`, companyId: co.id, company: co.name, vertical: co.v, city: co.city, state: co.state,
    trigger, score, ageD, status, owner: status === 'new' || status === 'dismissed' ? null : pick(owners),
    firstTouchH: status === 'claimed' || status === 'converted' ? between(2, 70) : null,
    briefOpened: rnd() < (score >= 75 ? 0.9 : score >= 50 ? 0.7 : 0.35),
    contactsFound: between(2, 5), contactsVerified: 0,
  })
}
histSignals.forEach((s) => (s.contactsVerified = Math.max(1, s.contactsFound - (rnd() < 0.55 ? 0 : 1) - (rnd() < 0.15 ? 1 : 0))))

const stages = ['qualified', 'technical', 'sample', 'quotation', 'negotiation', 'won', 'lost']
const dealNames = { dc: ['TCS loop piping', 'Facility water headers', '316L spool package'], cdu: ['316L tube supply agreement', 'Tube kits — CDU line', 'Manifold tube call-off'], epc: ['Project pipe package', 'Stock programme — 304L/316L'], og: ['Duplex + 316L pipe', 'Exchanger tube supply'], def: ['NAG pipe package', 'Marine pipe supply'] }
const deals = []
histSignals.filter((s) => s.status === 'converted' || (s.status === 'claimed' && rnd() < 0.45)).forEach((s, i) => {
  const converted = s.status === 'converted'
  const r = rnd()
  const stage = converted ? (s.ageD > 60 ? (r < 0.4 ? 'won' : r < 0.6 ? 'lost' : r < 0.8 ? 'negotiation' : 'quotation') : pick(['technical', 'sample', 'quotation', 'negotiation'])) : pick(['qualified', 'qualified', 'technical'])
  const amountL = between(18, 95) * (s.vertical === 'dc' || s.vertical === 'og' ? 10 : 5) // ₹ lakh
  deals.push({ id: `d${String(i).padStart(3, '0')}`, signalId: s.id, companyId: s.companyId, company: s.company, vertical: s.vertical,
    name: `${s.company.split(' ')[0]} — ${pick(dealNames[s.vertical])}`, stage, amountL, owner: s.owner, ageD: Math.max(1, s.ageD - between(1, 6)), closeInD: between(10, 120) })
})

const team = [
  { id: 'u1', name: 'Priya Nair', role: 'Sr. Manager – Business Development', initials: 'PN' },
  { id: 'u2', name: 'Rahul Deshmukh', role: 'Manager – Projects Sales', initials: 'RD' },
  { id: 'u3', name: 'Sameer Kulkarni', role: 'Head – Growth & Marketing', initials: 'SK' },
]

const dataset = { meta: { seed: 316, note: 'Synthetic. All companies, people, articles and records are invented.', client: 'Rex Edge' }, sources, companies, archetypes, contacts, feed, history: { companies: histCompanies, signals: histSignals, deals }, stages, team }
writeFileSync(join(OUT, 'dataset.json'), JSON.stringify(dataset, null, 1))

const rel = feed.filter((f) => f.a.rel).length
console.log(`sources ${sources.length} · companies ${companies.length} · contacts ${contacts.length} · feed ${feed.length} (relevant ${rel}, noise ${feed.length - rel}) · history signals ${histSignals.length} · deals ${deals.length}`)
console.log('events', new Set(feed.filter((f) => f.a.rel).map((f) => f.a.event)).size)
