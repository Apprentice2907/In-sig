# Rex Edge demo — walkthrough

About 12 minutes. Three acts: Delivery (set the search and watch it run), Sales desk (act on a signal), CRM (where it is stored and measured).

## Before the call (2 minutes)

1. Start the app: `npm run dev` in this folder, then open `http://localhost:5177`.
2. Click **reset demo** (top right) and confirm the browser prompt. This clears earlier scans and test clicks.
3. On Delivery, set the speed to **1×**. A full scan then takes about 18 seconds, which is long enough to talk over.
4. Open a second browser window at `http://localhost:5177/#/sales` and put it beside the first, or on the second screen. Use the same browser, not a private window, or the two will not sync.
5. Share a window at least 1280 px wide. Below that the diagram labels get small.

Say this once, early: **all companies, people and articles on screen are invented.** The pipeline logic is real; the data sources, the model call and the contact lookup are simulated for the demo.

## Act 1 — Delivery: set the search (4 minutes)

| Click | Say |
|---|---|
| Point at the flow diagram across the top. | "We drew the engine the way you would draw a plant: feed lines in, a strainer, a reactor, a gauge, and two tanks out. Red dashed lines are what gets rejected." |
| Point at the left panel, blocks **A** to **H**. | "This is the only place the search is configured. Your delivery team owns it; sales cannot touch it." |
| **A Target verticals** and **B Signal types**. Point at the number box beside each signal type. | "These are your five verticals and five buying triggers from the PRD. The number is how many points that trigger is worth. Nothing is hidden inside a model." |
| **D Keywords**. | "Keywords and negative keywords run first, before any AI call. That is what keeps cost down: junk is dropped for free." |
| **E Freshness and intent bands**. | "Hot is 70 and above, warm is 45 and above. Below 45 a signal is stored but not sent to sales. These are starting values for you to tune." |
| Press **Run live scan** (or the **R** key). | "It is now polling 11 sources: land registers, exchange filings, clearances, job boards, tender portals, trade news." |
| While it runs, point at the **Wire** list. | "Every item is shown, with the decision made on it. Red words are negative keywords, yellow are matches." |
| Point at a dropped row, for example the crypto mining story or the IPL auction story. | "Dropped by rules: a negative keyword, or no customer keyword at all." |
| Point at the tree-planting story about Kaveri Colo. | "This one passed the keywords because it names a data centre company. The model read it and dropped it: a CSR story, no buying trigger." |
| When it finishes (about 18 seconds), read the flow diagram left to right, vessel by vessel. | "64 items in. 48 passed the rules. 34 the model judged to be real signals. 30 unique events after merging 4 duplicates. 25 went to sales, 5 were stored as cold." |
| Scroll the Wire list down past the dropped news items and click a row marked **→ sales desk**. | "For any item you can see the rule checks, the fields the model extracted, and the score, point by point." Close it with Esc. |
| Point at the console at the bottom, lines ending **brief emailed**. | "Five signals scored hot. Each one was emailed to sales the moment it crossed 70, including two that only became hot when a second source confirmed them." |

### Show that the parameters are real

1. In block **A**, switch off **Oil, gas & process** and **Defense**, one after the other.
2. Point at the notice under the run bar: parameters changed since the last scan.
3. Press **Run live scan again**.
4. The diagram now reads 64 → 48 → 27 → 23 → 23 → 21: 23 unique events, 21 to the sales desk. "Same feed, different rules, different result. Nothing here is a recording."
5. Switch both verticals back on and run once more, so the sales desk shows the full 25 for Act 2.

## Act 2 — Sales desk: act on a signal (4 minutes)

| Click | Say |
|---|---|
| Switch to the second window (**Sales desk**). | "This is what your rep sees. The table filled by itself while the scan ran." |
| Point at the strip on top, the lock and **View only**. Click **show pipeline**. | "Sales can watch the same pipeline and read the parameters, but there is nothing here they can change." |
| Point at the table, sorted by score. | "5 hot, 20 warm. Each row says in one line why this matters now. The envelope on the hot rows means the brief is already in the rep's inbox." |
| Click the top row, **Indus Edge Compute**, score 80. | "A 120 MW campus announcement, found in two sources and merged into one signal." |
| Read **Why now** and the suggested angle. | "This is the part a rep would otherwise spend an hour researching." |
| Scroll to the **buyer's group** cards. | "Five roles, the ones you defined in block G on the Delivery side. Email status is shown honestly: verified, catch-all, or not found." |
| Scroll to **Score breakdown**. | "80 is not an opinion. It is trigger type plus vertical plus corridor plus scale plus freshness. Every line is a rule you can edit." |
| Click **View brief**. | "Hot signals are briefed automatically. This is the email as it lands in the rep's inbox." Close it with Esc; the signal stays open. |
| Click **Claim signal**. | "Now it is Priya's. Nobody else on the team will chase it." |
| On the first contact card, click the envelope icon. | "A first email, drafted from the signal. The rep edits it and sends." |
| Click **Send and log**. | "It is logged against the signal and the contact." |
| Click **Push to CRM**. | "This is the exact payload: one account, the contacts, one opportunity." |
| Click **Open in CRM**. | Moves to Act 3. |

## Act 3 — CRM: storage and analytics (4 minutes)

| Click | Say |
|---|---|
| You land on **Deals**. Point at the **New signal** column. | "The opportunity we just pushed is here, Indus at ₹4.80 cr. This board stands in for HubSpot, Zoho or Salesforce; in production the same payload goes to your own CRM." |
| Move that card to **Qualified** with the dropdown on the card (or drag it). | "From here it is your normal pipeline." |
| Click **Intent log**. | "Every signal is kept, including the cold ones that were never sent. If a cold account heats up later, the history is already there." |
| Click **Companies**, then open one row. | "Each account has a temperature, its full signal history, its contacts and a timeline of what the engine and the reps did." |
| Click **Overview**. | "90 days of history: signals per week by hot, warm and cold, and the funnel from detected signal to won deal." |
| Point at **Score distribution**. | "This shows where your thresholds cut. If sales says too much noise, you move the line and see the effect." |
| Point at **Engine quality**. | "And this is how you hold us to account: how many contacts came back with an email, how fast reps responded, how many signals reps dismissed." |

## Questions a technical buyer will ask

- **Is the AI real here?** No. In this demo the model's verdict and extracted fields are stored with each article. The keyword rules, dedupe and scoring are computed live. In the pilot the model step is a real LLM call returning the same JSON shape.
- **Is that Apollo data?** No. The contacts are invented and stand in for the Apollo.io response. Credits are counted the way Apollo would charge them.
- **Did that email go anywhere?** No. Nothing leaves the browser. Real delivery by email and a real CRM webhook are pilot work (PRD acceptance criteria 3 and 4).
- **Where do the scores come from?** A fixed points table, visible in blocks B, E and F and in every signal's breakdown. The weights are a starting proposal for Rex Edge to review.
- **Are the sources real?** The source types are real (state industrial land registers, exchange filings, environmental clearances, tender portals, job boards, news). The items are written for the demo.
- **What happens to duplicates?** The same event from several sources becomes one signal with several citations, and gets a small corroboration bonus.

## If something goes wrong

- **Sales window does not fill:** it is in a different browser or a private window. Open it in the same browser as Delivery, or just click **Sales desk** in the one window.
- **Dragging a deal does nothing:** use the stage dropdown on the card.
- **Screen looks odd after earlier clicking:** press **reset demo** and run the scan again. It takes 18 seconds at 1×, about 5 at 4×.
- **Running short on time:** set the speed to **4×** and skip the "parameters are real" part.
