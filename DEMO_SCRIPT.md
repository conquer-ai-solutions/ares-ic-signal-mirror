# IC Signal — Demo Script
**April 23rd 2026 · Ares Management**
**Audience:** Megan de Jager, Alex Davies
**Duration:** ~45 minutes (30 demo + 15 Q&A)

> Lines in *italics* are suggested spoken words.
> Lines starting with `[` are stage directions for you.
> Keep it conversational — this is a working session, not a sales pitch.

---

## Opening (2 min)

*"Thanks for making the time. Before we get into it — I want to acknowledge we went quiet after the 4th of April deadline. We made a deliberate call to push past the date rather than show you something that confirmed the concern you raised in March: that LLM tools produce inconsistent, unauditable financial figures. What I want to show you today is what we built instead."*

*"The structure for today is simple — we'll upload a deck, walk through every tab in the tool, and you can push on anything that looks wrong or incomplete. We'd rather you break it here than in an IC meeting."*

---

## 1. The Deals Page + Upload (5 min)

`[Open browser → http://localhost:5173 → Deals page is visible with upload zone]`

*"This is the entry point. A deal doesn't get created manually — it comes from a document. So the first thing we do is drop in the IC pack."*

`[Drag the IMO Car Wash PPTX onto the upload zone]`

*"That's it. Watch the tabs."*

`[Wait 1–2 seconds for the UI to populate]`

*"Under half a second. The system has read the deck, extracted the financials, cross-validated them for internal consistency, and populated the interface. No prompting, no copying and pasting, no analyst time spent on data entry."*

**If Megan asks "how?" at this point:**
*"It uses pattern-matching rules that target specific table structures, label formats, and text patterns in the PPTX. A language model is not involved in extracting any of the numbers you're about to see. Every figure is anchored to a specific slide and table — or it's blank."*

---

## 2. Overview Tab (5 min)

`[Click Overview tab]`

*"First thing you see is the credit quality score — 67 out of 100, rated B+. That's generated against the sector config for Hard FM. We'll come back to what drives that score in a moment."*

*"The deal snapshot on the right is pulled directly from the document — sector, geography, EV, fiscal year. Nothing typed in manually."*

`[Point to the Key Metrics strip at the bottom]`

*"Revenue, EBITDA margin, gross margin, revenue CAGR — all extracted. You'll notice the period label says LTM where it should. That comes from the document, not from us pre-loading it."*

`[Point to the flags panel if visible]`

*"Flags are surfaced automatically based on what the system finds relative to sector thresholds. Not a narrative — a structured signal for the analyst to act on."*

**Key message to land here:**
*"The overview is what an analyst would spend the first hour building manually. This is ready before they've opened the document."*

---

## 3. P&L Tab (8 min)

`[Click P&L tab]`

*"Historical financials — three years plus LTM, with derived metrics: gross margin, EBITDA margin, overhead percentage. The CAGR rows at the bottom are calculated, not stated — the system computes them from the period data, not from what the management team put in the summary slide."*

`[Point to the confidence dots on the right of each row]`

*"These are confidence indicators. Green means the value was extracted cleanly and cross-validated. If you see a low signal on any row, that means the system couldn't fully anchor that figure and is telling you to verify it manually. It doesn't hide uncertainty — it shows it."*

`[Point to any amber warning banner if visible]`

*"This banner lists every field the system couldn't extract from this deck and why. For the IMO deck, EBITDA and EBITDA CAGR aren't in the text — they're in a chart image, which we can't read in this version. So they come back blank with a warning, not with a guess."*

**This is a key Megan moment — she raised OCR/accuracy in March:**
*"The specific concern you raised in March was about tools that produce inconsistent results on calculated values — LTM from mid-year data, three-year CAGRs. The answer here is that we compute them deterministically from the extracted period data. There's no model 'estimating' a CAGR — it's arithmetic on anchored inputs."*

`[Point to the bar chart at the bottom]`

*"Revenue and EBITDA charted across periods. This updates automatically from whatever deck is loaded — no hardcoding."*

---

## 4. Credit Tab (7 min)

`[Click Credit tab]`

*"This is the scoring layer. Five pillars: Financials, Market, ESG, Cyber, and AI Risk. Each pillar has a weighted contribution to the overall score."*

`[Click to expand the Financials pillar]`

*"Each signal — revenue CAGR versus market, EBITDA margin against sector floor, gross margin, overheads — is scored individually, with a benchmark comparison and a delta indicator. The score isn't a narrative summary. It's a structured output you can defend."*

`[Point to the ESG / Cyber / AI Risk pillars showing "Pending assessment"]`

*"Market, ESG, Cyber, and AI Risk are scaffolded but not yet scored — they need data that isn't in the financial deck. That's honest: the system tells you what it knows and what it doesn't. This is where your sector expertise gets codified over time."*

`[Point to the hard floor checks panel]`

*"Hard floor checks — non-negotiable thresholds. Customer concentration, self-delivered percentage. These run on every deal regardless of sector."*

**If Alex is paying attention here:**
*"The scoring framework is entirely configurable by your team. The thresholds, the weights, the benchmarks — your investment team sets them. We'll show you that in a moment."*

---

## 5. Benchmarking Tab (5 min)

`[Click Benchmarking tab]`

*"Comparable set for Hard FM — BMSI, EconWise, Oak Electrical — against Project NEW. This is the format Megan outlined in her email after the March session."*

`[Scroll slowly through the table]`

*"Financials, financial KPIs, operational KPIs, customer concentration — all in one view. Oak's top-5 concentration at 97% is flagged automatically. Project NEW at 35% is well within threshold."*

*"The comparable set is built from your historical deal reviews. As you process more deals through the system, the benchmarking layer gets richer — it's not a static dataset."*

---

## 6. Diligence Tab (3 min)

`[Click Diligence tab]`

*"Sector-specific risk identification for Hard FM. Five risk areas — revenue quality, customer concentration, EBITDA margin pressure, cash flow gaps, AI and automation risk — each with a risk statement and a suggested mitigant."*

*"This is where Ares's institutional memory starts to get codified. The risk framework is sector-specific, and the mitigants are informed by what you've seen in comparable deals. The system surfaces the flags; your team does the judgement."*

---

## 7. Config Tab (3 min)

`[Click Config tab]`

`[This one is specifically for Alex]`

*"This is the answer to the buy-versus-build question. Every threshold you just saw in the Credit tab — maximum leverage, minimum EBITDA margin, CAGR floor, customer concentration cap — is defined here. Your investment team can open this, change a value, and the next deal processed reflects it immediately. No call to us. No release. No vendor dependency."*

`[Point to the pillar weights]`

*"The weighting between pillars is configurable too. If your IC committee decides ESG deserves more weight this quarter because of regulatory pressure, someone on your team makes that change. It's not locked in our platform."*

**Key message:**
*"This is what Alex described as codifying institutional memory. The system enforces your view of what makes a good deal — not ours."*

---

## 8. If Megan Has Her Own Deck (bonus — use if she brings one)

`[If Megan has an IC pack with her]`

*"Do you want to try it with yours?"*

`[If yes — drag her deck onto the Deals page upload zone]`

*"Same process. Fields it can anchor to your document format will populate. Anything it can't find comes back as a blank with a warning — so you can see immediately where the extraction gaps are for your format."*

*"This is the honest version of a benchmark. Whatever it gets right and wrong on your deck, you can see it in real time."*

---

## Close (2 min)

*"That's the full system. Built against the specific concerns from your March session — deterministic extraction, configurable sector memory, confidence signals on every field."*

*"The question for you is: does this represent a meaningful step forward from what you'd build internally? And if so, what would it take to run this against a live deal your team is actively reviewing?"*

*"We're not asking for a commitment today. We're asking for a second session with a real deck."*

---

## Likely Questions & Answers

| Question | Answer |
|----------|--------|
| *"What happens when our deck format is different?"* | Upload it and the system extracts what it can — blanks with warnings where it can't. We tune the extraction rules for your specific document formats in the next iteration. |
| *"Can it handle PDF as well as PPTX?"* | PPTX is the current format. PDF with OCR is the next phase — we wanted to show you extraction accuracy on PPTX first before adding the complexity of OCR. |
| *"What about SharePoint integration?"* | That was discussed in March. It's architecturally straightforward once the extraction layer is proven — the pipeline just needs a different input source. Not in this POC. |
| *"How does it handle a deck we haven't trained it on?"* | There's no training involved. The rules are deterministic — they either find the pattern in the document or they don't. New deck formats may need rule additions, not retraining. |
| *"What does it cost?"* | [Don't answer this unless Alex raises it directly. If he does: "We'd want to scope the next phase based on your specific workflow before putting a number on it. Fixed fee, no ambiguity — that's the commitment."] |
| *"Could we build this ourselves?"* | You could. Your internal developer has already started. The question is how long it takes to get to IC-grade accuracy on extraction and a configurable scoring layer — and what that costs in engineering time versus using something that's already there. |

---

## One-Line Summary of Each Tab (for your own confidence)

| Tab | What it shows | One-line pitch |
|-----|--------------|----------------|
| Deals | Upload zone + deal list | "The deck goes in here" |
| Overview | Score, snapshot, key metrics | "What an analyst builds in the first hour" |
| P&L | Extracted financials + chart | "Every number traced to source, arithmetic computed not guessed" |
| Credit | Pillar scoring + benchmarks | "Structured, defensible, configurable" |
| Benchmarking | Comparables table | "Your peer set, your deal, one view" |
| Diligence | Risk + mitigants | "Sector-specific flags, not generic AI summaries" |
| Config | Thresholds + weights | "Your team's rules, not ours" |
