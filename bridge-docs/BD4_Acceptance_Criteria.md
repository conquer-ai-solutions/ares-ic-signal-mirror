# BD4 — Acceptance Criteria Register
**Solution:** Unseen PPTX Ingestion — SVP (`WS1`)
**Client:** Ares Management
**Generated:** 2026-04-17

---

## Offline Evals

**Gold set:** IMO Car Wash PPTX — known-good extraction output from previous test run. Re-run after removing fallbacks to confirm real extraction still matches.

| Metric | Target |
|--------|--------|
| Fields extracted / fields total | ≥ 0.7 for IMO gold set |
| Hardcoded fallback values in `extract.py` | 0 (grep test) |
| `fidelity_score_pct` for IMO gold set | ≥ 80 |
| Extraction warnings surfaced in UI | 100% |

---

## Online Metrics (April 23rd demo)

| Metric | Target |
|--------|--------|
| Task success rate | Analyst can upload any PPTX and see populated P&L tab without error |
| Upload-to-UI latency | < 10 seconds |
| Silent wrong answers | Zero — null preferred over hardcoded value |
| Demo operator interventions | Zero — no code changes during demo |

---

## Traceability Matrix

| Test ID | Acceptance Criterion | Story | Flow Ref | Guardrail Ref |
|---------|---------------------|-------|----------|---------------|
| TC-01 | `POST /api/upload` returns 200 with valid PPTX | US1 | FR-WS1-02, FR-WS1-04 | — |
| TC-02 | Response always contains `upload_id`, `meta`, `data` keys | US1 | FR-WS1-04 | AR-05 |
| TC-03 | `meta.extraction_warnings[]` present even when empty | US1 | FR-WS1-04 | AR-05 |
| TC-04 | Temp file deleted from filesystem after extraction | US1 | FR-WS1-03 | AR-01 |
| TC-05 | Non-PPTX upload returns 422 | US1 | FR-WS1-02 | AR-03 |
| TC-06 | File >50MB returns 413 | US1 | FR-WS1-02 | AR-04 |
| TC-07 | `grep "215\.5\|67\.6\|8\.8\|720"` returns 0 matches in `extract.py` | US2 | FR-WS1-03 | AR-02 |
| TC-08 | IMO re-extraction returns correct LTM revenue without fallback | US2 | FR-WS1-03 | AR-02 |
| TC-09 | Unmatched field returns `null` with non-empty warning string | US2 | FR-WS1-03 | AR-02 |
| TC-10 | IMO `fidelity_score_pct` ≥ 80 after fallback removal | US2 | FR-WS1-03 | — |
| TC-11 | Upload zone renders on Deals page | US3 | FR-WS1-01 | — |
| TC-12 | Loading state shown during upload | US3 | FR-WS1-02 | — |
| TC-13 | `UploadContext` populated after successful upload | US3 | FR-WS1-05 | — |
| TC-14 | Warning banner shown when `extraction_warnings.length > 0` | US3 | FR-WS1-06 | AR-05 |
| TC-15 | Toast shown on 422, 413, or network error | US3 | FR-WS1-02 | — |
| TC-16 | `PLPage` reads `yearly_financials` from `UploadContext` when set | US4 | FR-WS1-05 | AR-06 |
| TC-17 | `OverviewPage` reads `ltm` from `UploadContext` when set | US4 | FR-WS1-05 | AR-06 |
| TC-18 | `ConfidenceDot` set to `'low'` for warned fields | US4 | FR-WS1-07 | AR-06 |
| TC-19 | Both tabs render seed data (no error) when `UploadContext` is empty | US4 | FR-WS1-05 | — |

---

## Observability Checks

| Check | Implementation |
|-------|----------------|
| P95 latency | Log `elapsed_ms` on every `/api/upload` response |
| Extraction warnings count | Log `extraction_warnings.length` per upload |
| Fidelity score | `fidelity_score_pct` returned in every response |
| Cost per task | Zero — no LLM calls |
| Determinism check | Re-POST same PPTX → identical output |
