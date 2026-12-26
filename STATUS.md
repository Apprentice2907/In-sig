# Rex Edge Signal Engine — status
Updated: 2026-12-26 · Phase: building · ~70% of the Phase 1 demo
**Goal:** Live demo of the Upstream B2B intent signal engine for Rex Edge (PRD dated 5 Dec 2026), to win the pilot.

## Now
- Three-section demo runs locally and on Vercel, on a synthetic dataset: Delivery, Sales desk, CRM.
- Tested: two-window sync, email composer, deal stage moves; all sales flows pass in all 3 white designs; new DEMO-SCRIPT.md not rehearsed end to end. Layout holds down to ~1024 px.
- Git: branch `main` pushed to github.com/Apprentice2907/In-sig (public).

## Live
- https://rex-signal-engine.vercel.app (Vercel production, project `rex-signal-engine`). White designs at `/?design=1|2|3`, deployed 2026-12-26. Update: `vercel deploy --prod`.

## Next
- User runs `DATASET-PROMPT.md` and brings back the 5 JSON parts; merge into `src/data/dataset.json`, check 5 hot / 20 warm / 5 cold.
- All 3 white designs kept as standalone links (`/?design=1|2|3`). Redesign with preloaded v1 data is live and committed.

## Pending
- Real sources, a real LLM call and Apollo.io are not connected; all are simulated from `src/data/dataset.json`.
- "Send brief" and "Push to CRM" do not leave the browser (PRD criteria 3 and 4 need SendGrid/Resend and a webhook).
- Client review of scoring weights and intent thresholds (hot 70, warm 45, delivery floor 45).
- Mouse drag of a deal card not confirmed by hand (automation cannot do a native drag); the per-card stage dropdown is confirmed.

## Feedback (latest corrections from the user)
- UI must not look AI-made; client is technical.
- 2026-12-26: schematic rejected (too AI, too complex, sharp corners, colours off user habit). Wants white theme, simple, easy to navigate, like UserGems / Brixi / 6sense; CRM same as HubSpot.
- Sales sees the pipeline but cannot change parameters; only Delivery can.

## Decisions (what · why)
- Browser-only app (Vite + React + zustand), no backend · demo needs no deploy and cannot fail on a network call.
- Two persisted stores (engine, desk) synced by the storage event · Delivery and Sales can run on two screens.
- Scores come from an additive rubric with editable weights, not a model opinion · every point is traceable for a technical buyer.
- Companies, people and articles are invented; registers are named only as source types · no fake news about real firms.
- White UI in three layouts on shared logic; colour by habit: red hot, amber warm, grey cold · CRM copies HubSpot's structure under our own name, no logo.

## Pointers
- Presenting: `DEMO-SCRIPT.md` · new data: `DATASET-PROMPT.md`.
- Run: `npm run dev` (port 5177) or preview config `rex-signal-engine` in `D:\KamiLabs\.claude\launch.json`.
- Dataset: `npm run dataset` regenerates `src/data/dataset.json` from `scripts/generate-dataset.mjs` (seed 316).
- Pipeline logic: `src/engine/rules.ts` (filters, scoring), `src/engine/scan.ts` (timed run; `prefill()` fills first visit, Reset empties).
