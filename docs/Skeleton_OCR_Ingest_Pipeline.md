# Multi-Modal Ingest, Extract & Present Pipeline — Design Skeleton
**Owner:** Dale Parr
**Client:** Ares Management
**Test case:** IMO Car Wash DD materials + IC Early Read
**Due:** 4 Apr 2026
**Status:** Draft

---

## 1. Purpose & Scope

> _The pipeline takes raw, heterogeneous deal documents as input and produces clean, structured, auditable financial and qualitative data as output — with accuracy high enough for IC-grade use._

- [ ] Define pipeline boundaries: what comes in, what goes out, what is out of scope
- [ ] Clarify relationship to credit quality module (structured financials are a core input)
- [ ] Define accuracy standard required for Megan's sign-off (what % error rate is tolerable?)

---

## 2. Supported Input Modalities

> _Megan's core concern: differently formatted reports break extraction. The pipeline must handle all of these reliably._

| Format | Sub-types | Known challenges |
|---|---|---|
| PDF | Native PDF, scanned PDF, image-embedded PDF | Scanned = OCR required; tables vary wildly in structure |
| Word (.docx) | Management accounts, DD reports, IC drafts | Embedded tables, tracked changes, non-standard layouts |
| Excel (.xlsx / .xls) | Financial models, management accounts | Multi-sheet, merged cells, formula-only cells |
| Images | PNG/JPG embedded in reports, screenshots | Pure OCR — no structural cues |
| PowerPoint (.pptx) | Pitchbook-style decks, IC presentations | Mixed text/image, chart images not machine-readable |

- [ ] Prioritise modalities for MVP (recommendation: PDF-first, then Excel, then Word)
- [ ] Define handling for password-protected or corrupted files
- [ ] Define handling for mixed-modality documents (e.g. PDF with embedded Excel tables)

---

## 3. Pipeline Architecture

```
[Input Documents]
       │
       ▼
┌─────────────────────┐
│  1. INGEST          │  File detection, format classification, pre-processing
└─────────────────────┘
       │
       ▼
┌─────────────────────┐
│  2. PARSE           │  Format-specific parsers → normalised intermediate representation
└─────────────────────┘
       │
       ▼
┌─────────────────────┐
│  3. EXTRACT         │  Structured extraction: financials, KPIs, qualitative signals
└─────────────────────┘
       │
       ▼
┌─────────────────────┐
│  4. VALIDATE        │  Cross-check, confidence scoring, deterministic recalculation
└─────────────────────┘
       │
       ▼
┌─────────────────────┐
│  5. PRESENT         │  Output to P&L tab, credit quality module, IC narrative
└─────────────────────┘
```

---

## 4. Stage 1 — Ingest

- [ ] Define file intake method (SharePoint pull / manual upload / drag-and-drop UI)
- [ ] Define file classification logic (how does the pipeline know what type of document it has?)
- [ ] Define pre-processing steps:
  - De-skew / clean scanned pages before OCR
  - Detect and separate embedded sub-documents
  - Language detection (multi-lingual deal docs?)
- [ ] Define failure handling (unreadable file → flag to analyst with reason)

---

## 5. Stage 2 — Parse (Format-Specific)

### PDF
- [ ] Select OCR engine (options: AWS Textract, Azure Document Intelligence, Google Document AI, Tesseract + custom)
- [ ] Define table extraction strategy (bounding box → column inference → cell reconciliation)
- [ ] Handle multi-column layouts and footnotes

### Excel
- [ ] Define sheet traversal logic (which sheets contain financials vs. assumptions vs. output?)
- [ ] Handle merged cells, blank rows used as spacers, formula-only cells
- [ ] Detect and extract named ranges where present

### Word / PowerPoint
- [ ] Extract structured tables vs. inline text tables
- [ ] Handle tracked changes (extract accepted state only?)
- [ ] Extract chart data where possible (chart XML → underlying data series)

### Images
- [ ] Define OCR approach for image-only inputs
- [ ] Define minimum resolution threshold for reliable extraction

---

## 6. Stage 3 — Extract

> _This is where LLM + neurosymbolic logic intersect. LLMs identify and locate; deterministic logic calculates._

### 6.1 Financial Extraction Targets

| Target field | Extraction method | Validation rule |
|---|---|---|
| Revenue (annual, each year) | Structured table parse | Cross-check across doc instances |
| Gross profit / Gross margin | Structured table parse | GP = Rev − COGS; margin = GP / Rev |
| EBITDA / EBITDA margin | Structured table parse | Must reconcile with EBIT + D&A |
| Operating cash flow (OCF) | Structured table parse | Must reconcile with P&L bridge |
| Free cash flow (FCF) | Structured table parse / derived | FCF = OCF − Capex |
| LTM figures | Derived calculation | LTM = Last full year + interim − prior interim |
| 3-year CAGR | Derived calculation | Deterministic: (End/Start)^(1/n) − 1 |
| Capex | Structured table parse | Cross-check to cash flow statement |

- [ ] Define handling for mid-year financials (Megan's specific concern — LTM from stub periods)
- [ ] Define handling for restated prior year figures
- [ ] Define handling for currency / unit inconsistencies (£m vs £k in same doc)

### 6.2 Qualitative / KPI Extraction Targets

- [ ] Customer count, top customer concentration
- [ ] Revenue model (contracted / recurring / project split)
- [ ] Route to market
- [ ] NPS / customer satisfaction signals
- [ ] Key diligence risk statements (for credit quality module)
- [ ] Market size / growth rate references

### 6.3 Extraction Architecture Decision

- [ ] Define role boundary between LLM (locate, classify, interpret) and deterministic layer (calculate, validate)
- [ ] Define prompt structure for financial extraction tasks
- [ ] Define confidence threshold below which a value is flagged rather than silently passed

---

## 7. Stage 4 — Validate

> _This is what makes the output IC-grade. Every extracted number must be checked, not trusted._

- [ ] Cross-document reconciliation (same figure appearing in multiple docs — do they agree?)
- [ ] Arithmetic consistency checks (margins recalculate from extracted line items)
- [ ] Outlier detection (flag figures that are implausible given sector/size context)
- [ ] Source attribution — every extracted value must cite its source document, page, and cell/table
- [ ] Confidence score per field (High / Medium / Low / Unextracted)
- [ ] Define analyst review queue for Low-confidence and flagged values

---

## 8. Stage 5 — Present

### 8.1 P&L Tab (Pitchbook-style)

- [ ] Define layout: rows = P&L line items; columns = historical years + forecast years
- [ ] Define calculated rows: Gross margin %, EBITDA margin %, FCF margin %
- [ ] Define conditional formatting (highlight actuals vs. forecast vs. management case)
- [ ] Define model overlay interface (how does an analyst load their own model on top?)

### 8.2 Integration Points

| Downstream consumer | Data passed | Format |
|---|---|---|
| Credit Quality module | Revenue CAGR, margins, OCF/FCF | Structured JSON |
| IC Narrative generator | P&L summary, key variances | Structured text |
| Analyst review UI | Full extracted dataset + confidence flags | Interactive table |
| Audit log | All extractions + sources | Immutable record |

---

## 9. Accuracy & Evaluation Framework

> _Megan wants to test OCR reliability. This section defines how we measure and demonstrate it._

- [ ] Define ground truth dataset (manually verified financials from IMO and historical Ares deals)
- [ ] Define accuracy metrics:
  - Field-level extraction accuracy (% of fields correctly extracted)
  - Numeric precision (extracted value vs. ground truth — tolerance threshold)
  - Table structure accuracy (correct row/column assignment)
- [ ] Define test set composition (cover: native PDF, scanned PDF, Excel, mixed-modality)
- [ ] Define demo output for Megan (side-by-side: source doc vs. extracted output with confidence scores)

---

## 10. Open Questions

- [ ] Which OCR engine gives best accuracy on financial tables? (Need benchmark test across Textract / Azure DI / Google Doc AI)
- [ ] What is Ares's SharePoint structure? (Determines how files flow into the pipeline automatically)
- [ ] How should the pipeline handle documents where management have restated prior years?
- [ ] Is there a tolerance threshold Megan is willing to accept — or is it zero tolerance for financial figures?
- [ ] Should the analyst be able to manually correct an extracted value, and if so, does that correction feed back to improve future extractions?

---

## 11. MVP Scope (POC Delivery — 4 Apr)

- [ ] Define MVP modalities in scope (recommendation: native PDF + Excel as priority)
- [ ] Define MVP extraction targets (P&L line items + LTM + 3yr CAGR as minimum)
- [ ] Define demo scenario with IMO Car Wash materials
- [ ] Define success criteria: what Megan needs to see to validate OCR accuracy is sufficient
- [ ] Identify highest-risk extraction scenario to demo (scanned PDF with complex table layout)
