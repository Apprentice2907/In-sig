# Prompt: create a new Rex Edge dataset

Copy everything below the line into Claude or ChatGPT. Save each part it returns as a file and bring them back to Claude Code to load into the app.

---

You are building a realistic demo dataset for a B2B sales intelligence product. Read the whole brief before you write any data.

## 1. The company

Rex Edge is an Indian supplier of stainless steel and high-alloy pipe, tube, fittings and prefabricated pipe spools (SS 304L, SS 316L, duplex). It sells to projects, so an order is won months before the purchase order, when an engineer chooses the pipe specification.

Its customers, with the code used in the data:

| Code | Customer type | What they buy pipe for |
|---|---|---|
| `dc` | Data center developers and operators | Facility water headers and liquid cooling loops |
| `cdu` | Makers of coolant distribution units (CDUs), the machines that pump coolant to servers | Tube, manifolds and heat exchanger parts |
| `epc` | EPC and MEP contractors, who design and build plants and data centers | Prefabricated spools and site piping |
| `og` | Oil, gas, petrochemical and chemical plants | Process piping, exchanger tubes |
| `def` | Defense and shipbuilding | Utility and ship piping |

## 2. The agenda

Our product, Upstream, reads public news, land records, filings, job posts and tenders every day. It finds companies that are about to need pipe **before a tender is published**, scores how ready they are, finds the right people and sends a short brief to sales.

The dataset must show that story: a public event happens, we spot it early, we explain why it matters now, and sales knows who to contact and what to say.

## 3. What an intent signal is

An intent signal is a public event suggesting a company will soon buy. There are five types:

| Code | Signal | Examples |
|---|---|---|
| `land` | Land and real estate | Plot allotted, land leased or bought for a campus or plant |
| `expansion` | Facility and expansion | New campus, phase 2, retrofit, board-approved capex, environmental clearance |
| `hiring` | Leadership hiring | Head of thermal, MEP lead, piping lead, delivery head |
| `partner` | Partner and vendor | CDU capacity increase, cooling supply deal, new production line |
| `tender` | Industrial and tender | Expression of interest, tender notice, contract award |

Timing (`stage`) matters: `pre` means before any tender (best), `published` means the tender is already public (late), `awarded` means it is already won by someone (too late).

## 4. How a signal is scored

Score = the sum of these points, from 0 to 100. **70 or more is hot, 45 to 69 is warm, below 45 is cold.** Do not write a score on news items; the app calculates it. Choose the facts so the results come out as asked in section 6.

- Signal type: land 30, expansion 30, partner 30, tender 24, hiring 22
- Customer type: dc 8, cdu 8, epc 6, og 5, def 3
- Priority city +8: Navi Mumbai, Mumbai, Chennai, Hyderabad, Greater Noida, Noida, Pune
- Product fit: +4 for each `fit` tag, up to 3 tags
- Size: +10 if 100 MW or more, or ₹2,000 crore or more. +6 if 30 MW or more, or ₹150 crore or more. +2 for anything smaller that is stated
- Freshness: +8 up to 3 days old, +6 up to 7 days, +4 up to 14 days, +1 up to 30 days
- Same event reported by more sources: +3 for each extra source, up to +6
- Another signal on the same company: +5
- Tender already published: −18. Already awarded: −35

## 5. Rules for all the data

- Set in India, December 2026. Money in ₹ crore, except deal amounts, which are in ₹ lakh.
- **Invent every company, person, email domain and article.** Never use a real company or person, or a name close to one. Real cities, states and industrial areas are fine.
- Use new names. Do not reuse: Vayuna, Kaveri Colo, NorthGrid, Sahyadri, Tidewater, Indus Edge, Arcot, Thermacore, Zephyr, Nordvik, Coolant Dynamics, Trishul, Varuna, Deccan Turnkey, Kalinga, Saurashtra, Mahanadi, Godavari, Narmada, Aravalli, Vindhya, Garuda.
- Mix company sizes, cities, regions and name styles. No two companies should sound alike.
- Technical facts must make sense to a piping engineer. SS 316L suits liquid cooling loops, SS 304L suits facility water, duplex suits seawater and chloride service. Megawatts, acres and cost must fit each other.
- Write like trade news, registers and job boards really do: plain, specific and a little dry. No marketing words.
- Mask phone numbers like `+91 9812• •••72`.

## 6. What to create

Return five parts, **one per message**, each as a single valid JSON block. After each part, stop and wait for me to say "next".

### Part 1: `companies` (22): 7 dc, 4 cdu, 4 epc, 4 og, 3 def

```json
{"id":"shortname","name":"","legal":"… Pvt Ltd","v":"dc","sub":"Hyperscale developer","city":"","state":"","emp":"201–500","rev":"₹900–1,200 cr","domain":"example.in","founded":2017,"blurb":"Two factual sentences."}
```

`id` is lowercase letters only and unique. Every other part refers to it.

### Part 2: `contacts` (one per role for every company, about 95)

```json
{"id":"p_<companyId>_<arch>","companyId":"","arch":"dc_mep","name":"","title":"Head – MEP","dept":"Engineering","seniority":"Director","email":"name@domain","emailStatus":"verified","phone":null,"linkedin":"linkedin.com/in/first-last-ab12cd","city":"","tenureY":4,"confidence":88}
```

Allowed `arch` values, with department and seniority:

- dc: `dc_delivery` (Projects, VP), `dc_mep` (Engineering, Director), `dc_thermal` (Engineering, Director), `dc_proc` (Procurement, Director), `dc_pm` (Projects, Manager)
- cdu: `cdu_ops` (Operations, VP), `cdu_sourcing` (Procurement, Director), `cdu_design` (Engineering, Director), `cdu_quality` (Quality, Manager)
- epc: `epc_pm` (Projects, Manager), `epc_piping` (Engineering, Director), `epc_mep` (Engineering, Director), `epc_proc` (Procurement, Manager)
- og: `og_projects` (Projects, VP), `og_piping` (Engineering, Director), `og_materials` (Procurement, Manager), `og_inspection` (Quality, Manager)
- def: `def_program` (Projects, VP), `def_utilities` (Engineering, Director), `def_materials` (Procurement, Manager), `def_qa` (Quality, Manager)

`emailStatus`: about 80% `verified`, 12% `catch-all`, 8% `not found` (then `email` is `null`). About half have a phone; the rest are `null`. `confidence` is 50 to 98.

### Part 3: `feed` (64 public items)

```json
{"id":"f001","src":"midc","kind":"land","ageH":29,"geo":"Maharashtra","title":"","body":"2 to 4 sentences","fields":[["Plot","…"],["Area","15.4 ha (38.1 acres)"]],"a":{"rel":true,"co":"companyId","city":"Navi Mumbai","vertical":"dc","trigger":"land","event":"company-place-topic","mw":150,"acres":38,"capexCr":413,"fit":["liquid","ss"],"stage":"pre","whyNow":"","angle":"","product":""}}
```

- `src` and `kind`: `midc`, `sipcot`, `stateland` use `land`. `parivesh` and `exch` use `filing`. `jobs` uses `job`. `tend` uses `tender`. `gnews`, `dcl`, `capx` and `coolant` use `news`.
- `ageH` is hours since publication, a mix from 2 to 700. Make 2 items older than 720.
- `geo` is the state, `null` if the text names no place, or `International`. Use only these states: Maharashtra, Tamil Nadu, Telangana, Uttar Pradesh, Karnataka, Andhra Pradesh, Gujarat, Odisha, Haryana, Rajasthan, Madhya Pradesh, Kerala, West Bengal.
- `fields` is optional; use it for land, filing, job and tender items.
- `fit` uses only `liquid`, `cdu`, `piping`, `ss`, and only when the text supports it.
- `a.vertical` must match the company's `v`. Leave out `mw`, `acres` or `capexCr` when the text does not state them.
- Items about the same event share the same `event`. That is how duplicates are merged.
- `whyNow`: one sentence on why this week matters. `angle`: two sentences on what to offer and why the buyer cares. `product`: the Rex Edge product to lead with.

**Useful items (`"rel": true`): 34.** They describe 30 different events, so 4 items repeat an event from another source. Every one must contain at least one of these words, and pass all the filters:
data centre, data center, hyperscale, colocation, liquid cooling, liquid-cooled, direct-to-chip, CDU, heat exchanger, MEP, pipe, piping, stainless, SS 316L, duplex, refinery, petrochem, chemical, defence, shipyard.

After scoring, the 30 events should give 5 hot, 20 warm and 5 cold. Every company has at least one event, and at least 6 have two.

**Noise (`"rel": false`): 30.** For these, `a` is only `{"rel":false,"why":"short reason"}`. Make them believable:
- 14 contain a useful word but are not buying signals: share prices, award ceremonies, opinion pieces, CSR stories, commodity prices.
- 16 fail a filter: 6 contain a skipped word (residential, municipal, warehouse, solar park, crypto), 6 contain no useful word, 2 are `International`, 2 are too old.

Useful items must never contain a skipped word.

### Part 4: `history.companies` (12) and `history.signals` (74)

Companies, with ids `h0` to `h11`:
```json
{"id":"h0","name":"","v":"dc","city":"","state":""}
```

Signals from the last 8 to 90 days, about two thirds from Part 1 companies and the rest from these 12:
```json
{"id":"hs000","companyId":"","company":"exact name","vertical":"dc","city":"","state":"","trigger":"expansion","score":66,"ageD":41,"status":"claimed","owner":"Priya Nair","firstTouchH":28,"briefOpened":true,"contactsFound":4,"contactsVerified":3}
```

- `status`: about 11 `converted`, 29 `claimed`, 20 `new`, 14 `dismissed`.
- `owner` is Priya Nair, Rahul Deshmukh or Sameer Kulkarni for claimed and converted, `null` for new and dismissed. `firstTouchH` is `null` when there is no owner.
- Scores: about 29 hot, 40 warm, 5 cold. Higher scores should convert more often, but not always.

### Part 5: `history.deals` (23)

```json
{"id":"d000","signalId":"hs000","companyId":"","company":"exact name","vertical":"dc","name":"Shortname — Facility water headers","stage":"quotation","amountL":840,"owner":"Priya Nair","ageD":73,"closeInD":23}
```

- Each deal comes from a different claimed or converted signal in Part 4 and uses that signal's company, customer type and owner. `ageD` is lower than the signal's.
- `closeInD` is days until the expected close date.

- Stages, in order: `qualified`, `technical`, `sample`, `quotation`, `negotiation`, `won`, `lost`. Use every stage at least once, with the most in `qualified`, 2 `won` and 2 `lost`.
- Amounts from ₹80 lakh to ₹9 crore, matched to the company's size.

## 7. Check before you send each part

- The JSON is valid: no comments, no trailing commas, straight quotes.
- Every `companyId`, `co` and `signalId` exists, and names match exactly.
- Counts match this brief. For Part 3, work out the score of all 30 events and list them in a short table after the JSON, so I can check the 5 hot, 20 warm, 5 cold split.
- No real company or person appears.

Start with Part 1.
