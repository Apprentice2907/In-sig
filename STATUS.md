# Rex Edge Signal Engine — status
Updated: 2026-12-24 · Phase: building · ~70% of the Phase 1 demo
**Goal:** Live demo of the Upstream B2B intent signal engine for Rex Edge (PRD dated 5 Dec 2026), to win the pilot.

## Now
- Three-section demo runs locally on a synthetic dataset: Delivery, Sales desk, CRM.
- Tested: two-window sync, email composer, deal stage moves; DEMO-SCRIPT.md rehearsed end to end at 1440 px. Layout holds down to ~1024 px.
- Git: branch `main` pushed to github.com/Apprentice2907/In-sig (public).

## Next
- Rehearse `DEMO-SCRIPT.md` end to end in the schematic look at 1440 px; fix any mismatch. (Redesign + `concepts/` pushed in `f467cf0`.)

## Pending
- Real sources, a real LLM call and Apollo.io are not connected; all are simulated from `src/data/dataset.json`.
- "Send brief" and "Push to CRM" do not leave the browser (PRD criteria 3 and 4 need SendGrid/Resend and a webhook).
- Client review of scoring weights and intent thresholds (hot 70, warm 45, delivery floor 45).
- Mouse drag of a deal card not confirmed by hand (automation cannot do a native drag); the per-card stage dropdown is confirmed.

## Blockers
- none

## Feedback (latest corrections from the user)
- UI must not look AI-made; client is technical.
- Sales sees the pipeline but cannot change parameters; only Delivery can.

## Decisions (what · why)
- Browser-only app (Vite + React + zustand), no backend · demo needs no deploy and cannot fail on a network call.
- Two persisted stores (engine, desk) synced by the storage event · Delivery and Sales can run on two screens.
- Scores come from an additive rubric with editable weights, not a model opinion · every point is traceable for a technical buyer.
- Companies, people and articles are invented; registers are named only as source types · no fake news about real firms.
- UI is an engineering drawing set: live flow diagram (`src/ui/flow.tsx`), title block, datasheet drawers; Bahnschrift with Plex fallback · user picked "plant schematic" from five previews.

## Pointers
- UI directions: `concepts/` (5 static previews + gallery; uncommitted).
- Presenting: `DEMO-SCRIPT.md` (12-minute click-by-click walkthrough).
- Run: `npm run dev` (port 5177) or preview config `rex-signal-engine` in `D:\KamiLabs\.claude\launch.json`.
- Dataset: `npm run dataset` regenerates `src/data/dataset.json` from `scripts/generate-dataset.mjs` (seed 316).
- Pipeline logic: `src/engine/rules.ts` (filters, scoring), `src/engine/scan.ts` (timed run).
