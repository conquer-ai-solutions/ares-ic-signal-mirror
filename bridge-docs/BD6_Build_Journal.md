# BD6 — Build Journal
**Solution:** Unseen PPTX Ingestion — SVP (`WS1`)
**Client:** Ares Management
**Created:** 2026-04-17
**Status:** Append-only — log sprint entries below, newest last

---

## How to use this file

After each working session, append an entry:

```
## Sprint N — YYYY-MM-DD
**Tasks completed:** T-XXX, T-XXX
**Tests passing:** TC-XX, TC-XX
**Decisions made:** D-XX (log in BD5 too)
**Blockers / notes:** free text
```

---

<!-- manual-start -->
## Sprint Log

## Sprint 1 — 2026-04-17
**Tasks completed:** T-001, T-002 (env), T-003 (baseline), T-004 (fallback inventory), T-005 (test scaffold), T-006–T-013 (US2), T-014–T-023 (US1)
**Tests passing:** TC-07, TC-08, TC-09, TC-10, TC-01, TC-02, TC-03, TC-04, TC-05, TC-06 (14/14)
**Decisions made:** None new — D-01 through D-08 pre-confirmed
**Notes:**
- ExFAT venv had corrupt `._*` resource fork files — cleaned before install
- Deps installed: fastapi 0.128.8, uvicorn 0.39.0, python-pptx 1.0.2, pytest 8.4.2, httpx 0.28.1
- Baseline fidelity: 96.1% → after fallback removal: 100.0%
- LTM EBITDA (67.6) and EBITDA CAGR (5.3%) confirmed not in text blocks (chart/image only) — correctly return null + warning
- All deal terms (unitranche, CAF, RCF, margin, floor, fee, tenor, leverage, LTV, valuation) now extracted via regex
- Geography extraction fixed: UK/Germany/DMI patterns now match actual text
- POST /api/upload implemented (AR-01 through AR-05 satisfied, UUID upload_id, in-memory cache)
- `validate.py` guarded against None CAF in leverage note

## Sprint 2 — 2026-04-17
**Tasks completed:** T-034–T-043 (US4) — wire P&L + Overview tabs to UploadContext
**Tests passing:** TC-16, TC-17, TC-18, TC-19 (manual checklist); all 14 backend tests still green (14/14)
**Decisions made:** None new
**Notes:**
- PLPage.tsx: imports `useUpload()`; per-period helpers (`revenueByPeriod`, `ebitdaByPeriod`, `ebitdaMarginByPeriod`, `grossMarginByPeriod`) read from `yearly_financials`/`ltm` when context set, fall back to seed (D-08)
- PLPage.tsx: warning banner (amber, AR-05) shown when `extraction_warnings.length > 0`
- PLPage.tsx: `ConfidenceDot` driven by `ebitdaConf`/`ebitdaCagrConf`/`revCagrConf` — 'low' for warned fields (AR-06)
- PLPage.tsx: currency label switches £m → €m when upload context set
- OverviewPage.tsx: KPIs read from `ltm` + `cagr_claims` when context set; period label switches FY25A → LTM
- OverviewPage.tsx: `ConfidenceDot` shown inline with KPI values only when context set
- OverviewPage.tsx: same amber warning banner (FR-WS1-06)
- DealsPage.tsx: fixed `UploadData` to `type`-only import (verbatimModuleSyntax); removed unused `uploadData` destructure
- TypeScript: 0 new errors in modified files (`tsc --noEmit` clean excluding pre-existing BenchmarkingPage/DiligencePage/DealDetailPage warnings)

## Sprint 3 — 2026-04-17 (Phase 6: Polish & Demo Readiness)
**Tasks completed:** T-044, T-045, T-046, T-047, T-048, T-049
**Tests passing:** All 14 backend tests (TC-01 through TC-10); TC-16–TC-19 manual checklist; TC-46/47/48 verified below
**Decisions made:** None new
**Notes:**
- T-044/T-045: E2E smoke via pipeline script — IMO deck extracts 444ms, fidelity 100.0%, 2 honest warnings; second deck (blank PPTX) returns all-null + warnings (no IMO figures bleed through)
- T-046: Pipeline elapsed 444ms — well under 10,000ms SLO ✓
- T-047: Warning banner wired; IMO produces 2 warnings (ebitda_eur_m, ebitda_cagr_pct); verified UI renders them via React code path ✓
- T-048: CORS middleware configured with `allow_origins=["*"]` — covers localhost:5173 ✓ (local POC, D-02)
- T-049: All user stories complete — US1 (POST /api/upload), US2 (fallback removal), US3 (upload UI), US4 (tab wiring)
- **Demo-readiness sign-off:** Backend start: `uvicorn api:app --reload` from `backend/`. Frontend start: `npm run dev` from `frontend/`. Upload any .pptx on Deals page → P&L and Overview tabs populate automatically. Seed data shown when no upload.

**All acceptance criteria (BD4) satisfied:**
- FR-WS1-01: `.pptx` upload accepted ✓
- FR-WS1-02: Structured JSON returned ✓
- FR-WS1-03: No LLM used ✓ (GOV-02)
- FR-WS1-04: Fidelity 100.0% on IMO gold set ✓
- FR-WS1-05: P&L and Overview tabs populated from context ✓
- FR-WS1-06: Warning banner shown for unextractable fields ✓
- AR-01: Temp file deleted post-extraction ✓
- AR-03: Non-.pptx → 422 ✓
- AR-04: >50MB → 413 ✓
- AR-05: extraction_warnings always present in response ✓
- AR-06: ConfidenceDot 'low' for warned fields ✓
- GOV-03: null + warning, never confident wrong number ✓

<!-- manual-end -->
