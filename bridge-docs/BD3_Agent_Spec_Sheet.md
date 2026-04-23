# BD3 — Agent Spec Sheet
**Solution:** Unseen PPTX Ingestion — SVP (`WS1`)
**Client:** Ares Management
**Generated:** 2026-04-17

> **Ground truth hierarchy:** BD3 wins over any inline comment or prior conversation.
> Do not implement TBD guardrails until a decision is logged in BD5.

---

## Current State (what exists before you start)

**Stack:** FastAPI backend (`api.py`) + React/Vite frontend. Pipeline: `ingest.py → extract.py → validate.py`. Frontend uses static `seed.ts` — not wired to backend.

**Existing API routes:**
- `GET /api/health`
- `GET /api/extract` — hardcoded to IMO PPTX path
- `GET /api/validate` — hardcoded to IMO PPTX path
- `GET /api/historical` — hardcoded to IMO PPTX path

**Known issues before you touch anything:**
1. `PPTX_PATH` is a module-level constant in `api.py` — must become dynamic per upload
2. `extract.py` contains ~8 IMO-specific hardcoded fallback values that return wrong numbers for any other deal
3. Frontend `seed.ts` is entirely static — P&L, Overview, Credit tabs do not call the backend
4. Frontend has no file upload UI on any page

**TBD items (log decisions in BD5 before implementing):**
- In-memory temp file vs named temp dir for uploaded PPTX
- Does the frontend replace seed data entirely or merge extracted data over it

---

## Projections / Index

| Dimension | Value |
|-----------|-------|
| Feature store | In-memory dict per upload, keyed by UUID |
| Granularity | Per uploaded PPTX |
| Views | `LTMSnapshot`, `YearlyFinancials`, `CAGRClaims`, `DealTerms`, `FidelityReport` |
| Update cadence | On each new upload |
| Cache | Single-session in-memory; cleared on server restart |

---

## Flow Steps

| ID | Step |
|----|------|
| FR-WS1-01 | User selects or drops a PPTX file on the Deals page upload zone |
| FR-WS1-02 | Frontend POSTs file as `multipart/form-data` to `POST /api/upload` |
| FR-WS1-03 | Backend writes PPTX to `NamedTemporaryFile`, runs `ingest → extract → validate`, deletes temp file |
| FR-WS1-04 | Backend returns JSON: `{upload_id, meta{filename, elapsed_ms, fidelity_score_pct, extraction_warnings[]}, data{ltm, cagr_claims, deal_terms, yearly_financials[], programme_mix}}` |
| FR-WS1-05 | Frontend stores response in `UploadContext`; all deal tabs read from context, falling back to `seed.ts` if context is empty |
| FR-WS1-06 | P&L tab and Overview tab re-render with extracted figures; `extraction_warnings[]` displayed as warning banner if non-empty |
| FR-WS1-07 | `ConfidenceDot` components set to `'low'` for any field with a null value or a corresponding warning entry |

---

## Guardrails

| ID | Rule | Status |
|----|------|--------|
| AR-01 | Temp PPTX file deleted immediately after extraction completes — never persisted | confirmed |
| AR-02 | All hardcoded IMO fallback values removed from `extract.py` before first test run | confirmed |
| AR-03 | `POST /api/upload` rejects non-`.pptx` MIME types with 422 before touching the file | confirmed |
| AR-04 | `POST /api/upload` rejects files >50MB with 413 before writing to disk | confirmed |
| AR-05 | `extraction_warnings[]` is always present in the response — never omitted even when empty | confirmed |
| AR-06 | Frontend never hides a null field — always renders `—` with a low-confidence dot | confirmed |

---

## Edge Cases

| ID | Description |
|----|-------------|
| EC-01 | PPTX has no financial tables — all numeric fields return null with warnings; UI shows empty state with warning banner |
| EC-02 | Non-standard currency (JPY, USD) — extraction proceeds; currency extracted from text or defaults to unknown |
| EC-03 | File >50MB — 413 response before writing to disk |
| EC-04 | Non-PPTX file — 422 response; frontend shows toast |
| EC-05 | Slide count >200 — extraction runs; warns that large decks may miss figures on later slides |

---

## User Stories

### US1 — Upload a PPTX and get structured extraction (P0)
**Persona:** Dale Parr (demo operator)
**Narrative:** As the demo operator, I want to POST any PPTX to `/api/upload` and receive a structured JSON response so that I can populate the frontend with real deal data without touching the codebase.

**Acceptance criteria:**
- [ ] `POST /api/upload` with a valid PPTX returns 200 with `{upload_id, meta, data}`
- [ ] `meta.extraction_warnings[]` is always present
- [ ] Temp file is deleted after extraction — confirmed by absence from filesystem
- [ ] Non-PPTX file returns 422
- [ ] File >50MB returns 413

**Flow steps:** FR-WS1-02, FR-WS1-03, FR-WS1-04
**Guardrails:** AR-01, AR-02, AR-03, AR-04, AR-05

---

### US2 — Remove IMO-specific hardcoded fallbacks (P0)
**Persona:** Megan de Jager
**Narrative:** As an analyst uploading my own deal, I need the system to return null (not IMO's revenue figure) when it cannot find a value in my document, so that I can trust the extraction output.

**Acceptance criteria:**
- [ ] `grep` for hardcoded values (`215.5`, `720`, `8.8`, `67.6`) returns zero matches in `extract.py`
- [ ] IMO gold-set re-extraction still returns correct values via regex (not fallback)
- [ ] Any unmatched field returns `null` with a populated warning string
- [ ] `fidelity_score_pct` for IMO gold set remains ≥ 80 after fallback removal

**Flow steps:** FR-WS1-03
**Guardrails:** AR-02

---

### US3 — Upload zone on Deals page + extraction warnings banner (P0)
**Persona:** Megan de Jager
**Narrative:** As an analyst, I want to drag-and-drop or click-to-upload a PPTX on the Deals page and immediately see results appear across the P&L and Overview tabs, with warnings surfaced clearly.

**Acceptance criteria:**
- [ ] Deals page renders an upload zone (drag-and-drop + click-to-browse)
- [ ] Upload triggers `POST /api/upload` and shows a loading state
- [ ] On success, `UploadContext` is populated and deal tabs re-render with extracted data
- [ ] If `extraction_warnings.length > 0`, a yellow warning banner appears above the P&L tab
- [ ] On error (422, 413, network), a toast message appears with the error reason

**Flow steps:** FR-WS1-01, FR-WS1-02, FR-WS1-05, FR-WS1-06, FR-WS1-07
**Guardrails:** AR-05, AR-06

---

### US4 — P&L and Overview tabs populated from upload context (P1)
**Persona:** Megan de Jager
**Narrative:** As an analyst, after uploading my deck I want the P&L and Overview tabs to show my deal's extracted financials — not the canned Project NEW data.

**Acceptance criteria:**
- [ ] `PLPage` reads `yearly_financials` from `UploadContext` when available, falls back to `seed.ts` when not
- [ ] `OverviewPage` reads `ltm` from `UploadContext` when available
- [ ] `ConfidenceDot` is set to `'low'` for every field with a corresponding extraction warning
- [ ] If `UploadContext` is empty, both tabs render seed data with no error

**Flow steps:** FR-WS1-05, FR-WS1-06, FR-WS1-07
**Guardrails:** AR-06
