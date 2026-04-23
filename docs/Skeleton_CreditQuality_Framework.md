# Credit Quality Ranking Framework — Design Skeleton
**Owner:** Dale Parr
**Client:** Ares Management
**Test case:** IMO Car Wash (Early Read IC)
**Due:** 4 Apr 2026
**Status:** Draft

---

## 1. Purpose & Scope

> _What this module does, what it does not do, and where it sits in the wider investment narrative tool._

- [ ] Define the module's role in the IC paper output
- [ ] Clarify relationship to other outputs (P&L tab, risk diligence section, narrative summary)
- [ ] Define the audience (analyst, IC committee, external LP?)

---

## 2. Overall Credit Quality Score

> _How sub-risk scores roll up into a single rating._

### 2.1 Rating Scale
- [ ] Define scale (e.g. 1–5, A–E, RAG, numeric 0–100)
- [ ] Define pass/fail thresholds for IC suitability

### 2.2 Weighting Model
- [ ] Define weighting per risk pillar (Financials / Market / ESG / Cyber / AI Risk)
- [ ] Are weights static or configurable per sector / deal type?
- [ ] Who can adjust weights — and how? (UI config, YAML, IC-controlled)

### 2.3 Override & Audit
- [ ] Can an analyst manually override a sub-score? With what governance?
- [ ] Full audit trail of score → inputs → sources

---

## 3. Risk Pillars

### 3.1 Financials

| Sub-metric | Input source | Calc method | Benchmark logic | Score range |
|---|---|---|---|---|
| Revenue CAGR vs market growth | DD financials + external market data | Deterministic (neurosymbolic) | Market CAGR over same period | TBD |
| Gross margin | DD financials | Direct extraction | Sector median | TBD |
| EBITDA margin | DD financials | Direct extraction | Sector median | TBD |
| Financial profile stability | DD financials (3yr) | Variance / trend analysis | Peer set | TBD |
| OCF / FCF margin | DD financials (3yr) | Deterministic calc | Sector median | TBD |

- [ ] Define source priority (DD report > management accounts > audited accounts)
- [ ] Define fallback behaviour when a metric is missing or unreliable
- [ ] Define how LTM figures are handled (see OCR pipeline dependency)

---

### 3.2 Market

| Sub-metric | Input source | Calc method | Benchmark logic | Score range |
|---|---|---|---|---|
| Market position | CIM / DD narrative | NLP extraction | Qualitative + rank | TBD |
| Market share | CIM / DD narrative | NLP extraction + validation | Absolute % + trend | TBD |
| Market growth rate | DD + external data | Deterministic / external API | vs. company revenue CAGR | TBD |
| NPS score | CIM / customer survey data | Direct extraction | Industry benchmark | TBD |
| Ability to meet customer KPCs | DD / customer reference data | NLP extraction | Qualitative rubric | TBD |

- [ ] Define handling for qualitative vs. quantitative metrics
- [ ] Define scoring rubric for narrative-only inputs

---

### 3.3 ESG

- [ ] Define ESG data source (internal assessment / third-party / extracted from DD)
- [ ] Define scoring methodology (framework — SASB, TCFD, other?)
- [ ] Define minimum viable ESG signal for MVP vs. full integration

---

### 3.4 Cyber Risk

- [ ] Define data sources (DD cyber section / third-party scan / questionnaire)
- [ ] Define scoring rubric (maturity model? incident history? controls coverage?)
- [ ] Define MVP scope — extracted from DD text vs. external tool integration

---

### 3.5 AI Risk

> _How replicable is the business? How susceptible to disintermediation or margin erosion from AI?_

- [ ] Define assessment dimensions:
  - Replicability (could an AI agent replace the core service?)
  - Disintermediation risk (does AI remove the need for this business in the value chain?)
  - Margin erosion (does AI compress pricing or shift power to customers/suppliers?)
- [ ] Define input sources (business model description from CIM / DD narrative)
- [ ] Define scoring rubric — qualitative with structured prompting, or quantitative proxy?
- [ ] Define sector-specific calibration (AI risk looks very different for a car wash vs. an analytics platform)

---

## 4. Configuration Layer

> _How the investment team adjusts thresholds without vendor dependency._

- [ ] Design the configuration schema (YAML / JSON / UI-based config panel)
- [ ] Define configurable dimensions:
  - Sector (e.g. FM, auto, healthcare, tech)
  - Geography (UK, Europe, US)
  - IC risk appetite ("risk on" vs. conservative cycle)
  - Deal type (Direct Lending, PE, infra)
- [ ] Define version control for config changes (who changed what, when, why)
- [ ] Define default config vs. deal-level override

---

## 5. Output Format

- [ ] Define where the score surfaces in the IC paper (summary panel? appendix? inline?)
- [ ] Define visual treatment (RAG indicator, radar chart, scorecard table?)
- [ ] Define narrative generation from scores (auto-generated commentary per pillar?)
- [ ] Define export format (embedded in Word/PDF IC paper output)

---

## 6. Data Dependencies

| Dependency | Source | Owner | Risk |
|---|---|---|---|
| Structured financials (P&L, OCF/FCF) | OCR pipeline | Dale | High — OCR accuracy TBC |
| Market growth data | External data source | TBD | Medium — source TBC |
| ESG data | TBD | TBD | Low (MVP) |
| Sector config / benchmark data | Ares historical deals DB | Ares / Conquer | Medium |

---

## 7. Open Questions

- [ ] Does Ares want the credit quality score visible in the IC paper itself, or is it a backstage analytical tool?
- [ ] How do they handle deals that span multiple sectors (e.g. a roll-up)?
- [ ] What happens when source data is incomplete — do they want a confidence indicator alongside the score?
- [ ] Is the AI Risk pillar something Ares wants to define themselves, or are they happy with Conquer proposing a rubric?
- [ ] Cyber risk — extract from DD text only for MVP, or integrate an external scanner?

---

## 8. MVP Scope (POC Delivery — 4 Apr)

- [ ] Define which pillars are in scope for POC (recommendation: Financials + Market as core; ESG/Cyber/AI as stubs)
- [ ] Define minimum viable config layer for demo
- [ ] Define test inputs (IMO Car Wash ER + DD materials from Megan)
- [ ] Define success criteria (what does Megan need to see to validate this works?)
