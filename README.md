# Upstream — B2B intent signal engine (demo)

A working demo of an intent signal engine for an industrial supplier (stainless pipe and tube). It watches public sources for buying triggers such as land allotments, new facilities, leadership hires, vendor deals and tenders, scores each one, finds the people to contact, and hands a brief to sales.

**Everything in this demo is synthetic.** The companies, people, articles and records are invented. No external service is called.

## The three sections

| Section | Who uses it | What it does |
|---|---|---|
| **Delivery** | The team that configures the search | Sets verticals, signal types, geography, keywords, score weights and intent thresholds. Runs a scan and shows every item moving through the pipeline, with the reason for each decision. |
| **Sales desk** | Sales reps | Read-only view of the same pipeline. Signals arrive in a table sorted by score. Each signal shows why now, a suggested angle, the buyer's group with contact details, and a point-by-point score breakdown. Reps claim, email, and push to the CRM. |
| **CRM** | Sales managers | A stand-in for HubSpot, Zoho or Salesforce: analytics overview, companies with a hot / warm / cold temperature, contacts, a deals board, and a log of every signal including the cold ones. |

## Run it

Needs Node 18 or newer.

```bash
npm install
npm run dev
```

Open `http://localhost:5177`. Press **Start scan** on the Delivery tab. Open `#/sales` in a second window of the same browser to watch the sales desk fill while the scan runs.

The same app comes in three layouts: `/?design=1` (side list), `/?design=2` (split view) and `/?design=3` (one table). The CRM is the same in all three.

Other commands:

- `npm run build` — production build into `dist/`
- `npm run typecheck` — TypeScript check
- `npm run dataset` — regenerate `src/data/dataset.json` (seeded, so the output is repeatable)

## The pipeline

1. **Fetch** — poll 11 sources (land registers, exchange filings, clearances, job boards, tender portals, trade news).
2. **Rules** — freshness, region, negative keywords and customer keywords. No model call is spent on items dropped here.
3. **Model** — relevance verdict and structured extraction (company, city, trigger, scale).
4. **Dedupe** — the same event from several sources becomes one signal with several citations.
5. **Score** — an additive points table: trigger type, vertical, corridor, product fit, scale, freshness, corroboration. Hot is 70 and above, warm is 45 and above.
6. **Buyer's group** — map the roles worth contacting for that vertical.
7. **Enrich** — look up contacts for those roles, within a credit cap.
8. **Deliver** — send to the sales desk if above the delivery floor; hot signals are briefed automatically. Everything else is stored as cold.

With the default settings one scan takes 64 items to 25 delivered signals: 64 fetched, 48 pass the rules, 34 pass the model, 30 unique events, 25 to sales, 5 stored cold.

## What is real and what is simulated

| Computed live from the settings | Simulated |
|---|---|
| Keyword, region and freshness rules | Source polling (items come from the dataset file) |
| Dedupe across sources | The model step (verdict and extracted fields are stored with each item) |
| Scoring and intent bands | Contact enrichment (invented contacts stand in for a data provider) |
| Delivery floor, credit cap, auto-brief | Email delivery and the CRM webhook (nothing leaves the browser) |

## How it is built

- Vite, React 18, TypeScript, zustand. No backend, no chart or icon library.
- State lives in two stores saved to `localStorage` and synced across tabs, so Delivery and Sales can run on two screens.
- `src/engine/rules.ts` — filters and scoring. `src/engine/scan.ts` — the timed pipeline run.
- `src/sections/` — the three sections; Delivery and Sales each hold the three layouts. `src/ui/` — shared components.
- `scripts/generate-dataset.mjs` — the dataset generator.

## Presenting it

[DEMO-SCRIPT.md](DEMO-SCRIPT.md) is a click-by-click walkthrough of about 12 minutes, with the questions a technical buyer is likely to ask.
