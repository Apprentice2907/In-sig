# Rex Edge demo: walkthrough

About 12 minutes: Delivery (set the search and watch it run), Sales desk (act on a signal), CRM (where it is stored and measured).

The same steps work in all three designs. Where a click differs, the step says so.

| Design | Add to the address |
|---|---|
| 1. Side list | `/?design=1` |
| 2. Split view | `/?design=2` |
| 3. One table | `/?design=3` |

## Before the call (2 minutes)

1. Open the design you chose. On this PC: `npm run dev`, then `http://localhost:5177/?design=1`.
2. Open **Demo options**, choose **Reset demo** and confirm. The app opens with results already loaded; the reset empties it, so the client sees the scan happen. Leave the scan speed on **Normal**; a scan then takes about 18 seconds.
3. Optional: open a second window of the same browser on **Sales desk**, beside the first. Signals arrive there while the scan runs.
4. Share a window at least 1280 px wide.

Say this once, early: **all companies, people and articles on screen are invented.** The filters, duplicate check and scoring are real; the sources, the AI reading and the contact lookup are simulated.

## Act 1: Delivery (4 minutes)

| Click | Say |
|---|---|
| Open **Customer type** and **Buying signal** (design 3: they are already open as tick boxes). | "You choose who to look for and what they must be doing. Only the delivery team can change this." |
| Point at **Must mention one of** and **Skip if it mentions** (design 2: **More settings**, then **Keywords**). | "These run first, before any AI. Junk is dropped for free." |
| Click **Start scan**. | "It is reading 11 sources: land registers, exchange filings, clearances, job boards, tenders, trade news." |
| While it runs, point at the **Result** column. | "Every article shows what is happening to it, and why it was kept or dropped." |
| When it finishes, read the five numbers. | "64 articles. 48 matched the filters. 34 were real buying signals. 30 after removing duplicates. 25 went to sales; the other 5 were cold, so they were only stored." |
| Click **Not sent**, then the crypto mining story. | "Here is each check it went through. This one hit a skipped word, so it never reached the AI." Close with Esc. |
| Click **More settings**, open **Points**. | "The score is a points table you control. Nothing is hidden in a model." |

### Show that the settings are real

1. Untick **Oil, gas & process** and **Defense** under customer type (design 3: click **Change search** first).
2. Point at "Settings changed", then click **Scan again**.
3. The numbers are now 64, 48, 27, 23, 21. "Same articles, different rules, different result."
4. Tick both again and rescan, so Sales has all 25.

## Act 2: Sales desk (4 minutes)

| Click | Say |
|---|---|
| Open **Sales desk**. | "5 hot, 20 warm, hottest first. The list filled by itself." |
| Click **View scan**, then close it. | "Sales can see the scan and the settings, but cannot change them." |
| Open **Indus Edge Compute**, score 80 (design 2: it is already open; design 3: the row opens in place). | "Why now, what to say, who to contact and why it scored 80, on one screen." |
| Open **Score** (design 3: **How it scored 80**). | "Every point comes from a rule you can edit." |
| Click **View brief**, then Esc. | "Hot signals are briefed automatically. This is the email." |
| Click **Claim**. | "It is Priya's now, so nobody else chases it." |
| Click the envelope next to **Sunita Rao**, then **Send and log**. | "A first email drafted from the signal. The rep edits it, and it is logged." |
| Click **Add to CRM**, then **Open in CRM**. | "One company, five contacts and one deal, with no typing." |

## Act 3: CRM (4 minutes)

| Click | Say |
|---|---|
| You land on **Deals**. Point at **New signal**. | "The deal we just made is here, ₹4.80 crore. This works the way HubSpot does; in production the same data goes to your own CRM." |
| Move it to **Qualified** with the stage menu on the card. | "From here it is your normal pipeline." |
| Click the deal name. | "One company page: details on the left, everything that happened in the middle, contacts, deals and signals on the right." |
| Click **Note**, type a line, **Save**. | "Reps log notes, emails and calls here." |
| In the side menu, open **Signals**. | "Every signal is kept, including cold ones that were never sent." |
| Open **Dashboard**. | "Signals per week, how many became deals, value by stage, and results by rep." |
| Point at **Engine quality**. | "This is how you hold us to account." |

## Questions a technical buyer will ask

- **Is the AI real here?** No. In this demo the model's verdict and extracted fields are stored with each article. The keyword rules, dedupe and scoring are computed live. In the pilot the model step is a real LLM call returning the same JSON shape.
- **Is that Apollo data?** No. The contacts are invented and stand in for the Apollo.io response. Credits are counted the way Apollo would charge them.
- **Did that email go anywhere?** No. Nothing leaves the browser. Real delivery by email and a real CRM webhook are pilot work (PRD acceptance criteria 3 and 4).
- **Where do the scores come from?** A fixed points table, visible under More settings, Points, and in every signal's score. The weights are a starting proposal for Rex Edge to review.
- **Are the sources real?** The source types are real (state industrial land registers, exchange filings, environmental clearances, tender portals, job boards, news). The items are written for the demo.
- **What happens to duplicates?** The same event from several sources becomes one signal with several sources, and gets a few extra points.

## If something goes wrong

- **Sales does not fill in the second window:** it is in a different browser or a private window. Use the same browser, or click **Sales desk** in the first one.
- **The link does not load:** some networks block `vercel.app` addresses. Use another network or run it on this PC.
- **The screen looks odd after earlier clicking:** **Demo options**, **Reset demo**, then scan again.
- **Short on time:** set the scan speed to **4× faster** and skip the "settings are real" part.
