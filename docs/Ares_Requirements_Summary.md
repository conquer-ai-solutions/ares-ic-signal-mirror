# Ares Management — Requirements Summary
**Source:** "Ares x Conquer — Next Steps" (23 Mar 2026) + Megan de Jager follow-up email (24 Mar 2026)
**Prepared for:** Conquer AI team
**Deal context:** IMO Car Wash (initial test case); broader European Direct Lending workflow

---

## Context & Strategic Frame

Ares recently reset their AI strategy globally under a new CIO who is building an internal engineering capability. The core tension is **buy vs. build** — they want vendor speed now, with the flexibility to internalise later. They are actively talking to other vendors and have an internal solo developer building a parallel solution (Megan is running a live deal through it). The benchmarking of Conquer's POC against that internal build is a key internal proof point for getting budget approved.

---

## Requirements Summary

### 1. Credit Quality Rating Framework
*Raised in Megan's email. Strongly corroborated in transcript.*

Ares wants a structured credit quality scoring module that wraps sub-risk assessments into a single overall rating. The sub-risks Megan has defined are:

**Financials**
- Revenue CAGR — benchmarked to market growth over the same period (are they gaining or losing market share?)
- Gross margin
- EBITDA margin
- Stability of financial profile
- Cash flow generation (OCF / FCF margin over the last 3 years)

**Market**
- Market position
- Market share
- Market growth rate
- NPS score
- Ability to meet customer KPCs (Key Performance Criteria)

**Other risk factors**
- ESG score
- Cyber risk
- AI risk — how replicable is the business? How susceptible to disintermediation or margin erosion?

**Transcript signal:** Alex and Megan both emphasised that risk thresholds are deeply sector-specific — e.g., 7x leverage is acceptable for a high-recurring tech asset, but only 3x for auto repair; 12% CAGR is strong in dentistry (market grows at 2–3%) but only moderate in tech. The tool must allow these parameters to be configured by sector, geography, and IC risk appetite — and **updated by the investment team directly**, not via vendor. IC can change stance quarter to quarter ("risk on" changes deal limits).

---

### 2. Key Diligence Areas — Sector-Specific Risk Identification
*Raised in Megan's email (referencing slides 7–9 of the IMO Early Read IC presentation). Corroborated in transcript.*

Ares wants the tool to produce a **first-pass identification and summary of key risks** for any given deal. This is prescriptive and sector-specific. In the meeting, Alex described this as codifying Ares's institutional memory — their own view of what makes a good or bad deal by sector, country, and category.

The bonus request is the ability to **suggest risk mitigants**, not just flag the risks. Megan noted this can be trained further based on Ares's sector experience over time.

**Transcript signal:** Alex explicitly said: *"What I think Megan's also saying is we want to codify our institutional memory to the point where we have our own approach to investments."* User-editable configuration is critical — they cited the example of IC asking for an AI risk page on every new deal, and needing to add/configure this themselves without relying on a vendor.

---

### 3. Competitor Benchmarking
*Raised in Megan's email (with screenshot). Partially corroborated in transcript.*

Ares wants to benchmark deals against competitors using data built up from historical deal reviews stored in the database. The KPI overview shared (Appendix II — BMSI, EconWise, Oak Electrical vs. Project NEW) is the template format they have in mind — comparing financials, operational KPIs, route to market, customer concentration, and revenue model across comparable businesses.

**Transcript signal:** Not deeply explored in the call — this is a **new requirement surfaced post-demo** in Megan's email. The data foundation for this (historical deal database) aligns with the knowledge graph / institutional memory architecture discussed in the meeting.

---

### 4. P&L Tab — Historical & Forecast
*New requirement from Megan's email. Not covered in the meeting.*

Megan is proposing a Pitchbook-style P&L tab pulling in historical and forecast financials, with the longer-term intent to overlay a model. Her specific concern is **OCR accuracy** across differently formatted financial reports — she wants to test how reliable extraction will be.

**Transcript signal:** This connects directly to Megan's in-meeting concern about calculated values (3-year CAGR, LTM figures from mid-year data) — she noted that LLMs alone give inconsistent results and a deterministic overlay is required. The neurosymbolic / structured extraction approach discussed in the call is the relevant technical answer here. **OCR accuracy across varied report formats is flagged as a live concern** that needs demonstrating in the POC.

---

### 5. External Data / News Integration
*New requirement from Megan's email. Not covered in the meeting.*

Megan wants the tool to pull in external data sources to surface news around the business or industry that could be a red flag — specifically calling out historical or impending regulatory reviews as an example.

**Transcript signal:** Not discussed on the call. This is an **additive request** that extends the tool beyond internal document processing into external signal monitoring. SharePoint integration was discussed in depth, but external data sourcing was not.

---

## Feature Gap Analysis

| Megan's Request | Status in Transcript | Priority Signal |
|---|---|---|
| Credit quality rating (financials, market, ESG, cyber, AI risk) | Strongly discussed — sector-specific params, user-editable config | Core requirement |
| Key diligence areas / risk identification | Strongly discussed — institutional memory codification | Core requirement |
| Competitor benchmarking | Not discussed — new post-demo request | High value-add |
| P&L tab (historical + forecast, OCR) | Partially discussed — data accuracy / OCR concern raised | High — OCR accuracy a live risk |
| External data / news / regulatory signals | Not discussed — new post-demo request | Bonus / phase 2 |

---

## Open Actions (as of 24 Mar 2026)

| Action | Owner | Due | Status |
|---|---|---|---|
| Send alignment document / pre-proposal | Bolaji | 28 Mar | Pending |
| Share client engagement portal/dashboard | Conquer | 28 Mar | Pending |
| Send deal materials (IMO + live deal) | Alex Davies / Ares | 28 Mar | Pending |
| Build working interactive POC with real data | Conquer | 4 Apr | Pending |
| Charts/graphs in next POC version | Dale Parr | 4 Apr | Pending |
| Design sector-specific parameter config framework | Dale Parr | 4 Apr | Pending |
| Send meeting summary to Ares | Bolaji | 24 Mar | ✅ Completed |

---

## Recommended Next Steps

**Step 01 — Send Alignment Document / Pre-Proposal** *(by 28 Mar — Bolaji)*
Cover: how Conquer has understood the use case, proposed pilot approach, resource configuration, effort estimates, and fixed/transparent pricing. Must not read like a builder's quote — Alex was explicit about this.

**Step 02 — Get Session with Megan: Walk Through Her Live Deal** *(by 26 Mar — Luke + Bolaji to schedule; Megan to share deal materials)*
Megan is already working a live deal with a single internal engineer. We need to get in front of her this week to walk through the deal materials together, understand her exact workflow, and establish the benchmark criteria. This is the single most important meeting — everything downstream depends on it.

**Step 03 — Update POC with Real Data from Megan's Deal** *(by 4 Apr — Luke (build) · Dale (neurosymbolic positioning) · Tom (architecture))*
Take the existing POC and rebuild it with Megan's actual deal data. Output must include: IC-ready investment narrative, deterministic financial calculations (neurosymbolic — not LLM guessing), charts & graphs (they said other tools produce "horrible" outputs), and auditable reasoning. This is the head-to-head benchmark vs. their internal dev.

**Step 04 — Design Sector-Specific Parameter Config Framework** *(by 4 Apr — Dale)*
Address Megan's credit quality rating and diligence risk requirements. Design how the investment team configures leverage limits, growth benchmarks, and risk factors by sector — user-editable, no vendor dependency.

---

## Key Risks to Watch

**Competitive pressure:** Ares is talking to other vendors and benchmarking Conquer against an internal developer build. Speed and quality of the POC iteration is the deciding factor.

**OCR accuracy:** Megan has flagged this as a live concern — differently formatted reports are a known problem. This needs to be directly addressed and demonstrated in the POC.

**Buy vs. build:** Alex has signalled someone will eventually push to internalise. The pilot architecture should be designed with this in mind — clean APIs, configurable parameters, and documented handover paths.

**Pricing transparency:** Alex explicitly wants to avoid a "builder's quote." The alignment document must have clear, fixed-fee or well-bounded pricing with no ambiguity.
