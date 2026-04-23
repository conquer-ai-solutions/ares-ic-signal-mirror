# BD8 — Task Decomposition
**Solution:** Unseen PPTX Ingestion — SVP (`WS1`)
**Client:** Ares Management
**Generated:** 2026-04-17

> Mark tasks `[X]` only when the corresponding TC-XX test passes green.
> One task in-progress at a time.

---

## Phase 1 — Setup & Verification

| ID | Task | Ref | Done |
|----|------|-----|------|
| T-001 | Confirm `python-pptx`, `fastapi`, `uvicorn` present: `pip show python-pptx fastapi uvicorn` | BD7 | [ ] |
| T-002 | Start backend and frontend; verify `GET /api/health` returns `{"status":"ok"}` | BD7 | [ ] |
| T-003 | Run `GET /api/extract` against IMO deck; record baseline `fidelity_score_pct` and `extraction_warnings[]` | BD7 | [ ] |
| T-004 | Grep `extract.py` for all hardcoded fallback values; document count (expected ~8–12) | BD7 | [ ] |
| T-005 | Set up test file: copy `pytest` scaffold or create `tests/test_upload.py` with empty test class | GOV-04 | [ ] |

---

## Phase 2 — Foundation: Remove Hardcoded Fallbacks (US2)

| ID | Task | Ref | Done |
|----|------|-----|------|
| T-006 | TC-07: Write test — `grep "215\.5\|67\.6\|8\.8\|720"` in `extract.py` must return 0 matches | TC-07 | [ ] |
| T-007 | Verify TC-07 FAILS (red) before making changes | GOV-04 | [ ] |
| T-008 | Remove each hardcoded fallback value in `extract.py`; replace with `return None` and `warnings.append("field_name: could not extract — <reason>")` | AR-02, FR-WS1-03 | [ ] |
| T-009 | TC-07: Verify grep test now passes (0 matches) | TC-07 | [ ] |
| T-010 | TC-08: Write test — re-extract IMO deck; assert `ltm.revenue_eur_m` is non-null and matches known value via regex | TC-08 | [ ] |
| T-011 | TC-09: Write test — pass synthetic PPTX with no financials; assert unmatched fields return `null` with non-empty warning string | TC-09 | [ ] |
| T-012 | TC-10: Run `GET /api/validate`; assert `fidelity_score_pct >= 80` for IMO after fallback removal | TC-10 | [ ] |
| T-013 | Mark US2 complete; log result in BD6 | BD6 | [ ] |

---

## Phase 3 — US1: POST /api/upload endpoint

| ID | Task | Ref | Done |
|----|------|-----|------|
| T-014 | TC-01: Write test — `POST /api/upload` with valid PPTX returns 200 | TC-01 | [ ] |
| T-015 | TC-02: Write test — response contains `upload_id`, `meta`, `data` keys | TC-02 | [ ] |
| T-016 | TC-03: Write test — `meta.extraction_warnings[]` present even when empty list | TC-03 | [ ] |
| T-017 | TC-04: Write test — temp file absent from filesystem after upload | TC-04 | [ ] |
| T-018 | TC-05: Write test — non-PPTX file returns 422 | TC-05 | [ ] |
| T-019 | TC-06: Write test — file >50MB returns 413 | TC-06 | [ ] |
| T-020 | Verify all TC-01–TC-06 FAIL (red) | GOV-04 | [ ] |
| T-021 | Implement `POST /api/upload` in `api.py`: accept `UploadFile`, validate MIME + size, write to `NamedTemporaryFile`, run `ingest→extract→validate`, delete temp, return JSON with `upload_id` (UUID), `meta`, `data` | FR-WS1-02, FR-WS1-03, FR-WS1-04, AR-01, AR-03, AR-04, AR-05 | [ ] |
| T-022 | Run TC-01–TC-06; verify all pass (green) | TC-01–TC-06 | [ ] |
| T-023 | Mark US1 complete; log in BD6 | BD6 | [ ] |

---

## Phase 4 — US3: Upload zone on Deals page

| ID | Task | Ref | Done |
|----|------|-----|------|
| T-024 | TC-11: Write frontend test (or manual checklist) — upload zone renders on Deals page | TC-11 | [ ] |
| T-025 | TC-12: Write test — loading state shown during upload | TC-12 | [ ] |
| T-026 | TC-13: Write test — `UploadContext` populated after successful upload | TC-13 | [ ] |
| T-027 | TC-14: Write test — warning banner shown when `extraction_warnings.length > 0` | TC-14 | [ ] |
| T-028 | TC-15: Write test — toast shown on 422, 413, network error | TC-15 | [ ] |
| T-029 | Create `src/context/UploadContext.tsx` — typed context with `uploadData` state and `setUploadData` | FR-WS1-05 | [ ] |
| T-030 | Add `UploadContext.Provider` to `App.tsx` wrapping all routes | FR-WS1-05 | [ ] |
| T-031 | Add `UploadZone` component to `DealsPage.tsx`: drag-and-drop + click-to-browse, calls `POST /api/upload`, sets context on success, shows loading state, shows toast on error | FR-WS1-01, FR-WS1-02, AR-03, AR-04 | [ ] |
| T-032 | Run TC-11–TC-15; verify all pass | TC-11–TC-15 | [ ] |
| T-033 | Mark US3 complete; log in BD6 | BD6 | [ ] |

---

## Phase 5 — US4: Wire P&L and Overview to upload context

| ID | Task | Ref | Done |
|----|------|-----|------|
| T-034 | TC-16: Write test — `PLPage` uses `yearly_financials` from context when set | TC-16 | [ ] |
| T-035 | TC-17: Write test — `OverviewPage` uses `ltm` from context when set | TC-17 | [ ] |
| T-036 | TC-18: Write test — `ConfidenceDot` set to `'low'` for warned fields | TC-18 | [ ] |
| T-037 | TC-19: Write test — both tabs render seed data without error when context is empty | TC-19 | [ ] |
| T-038 | Update `PLPage.tsx`: read `yearly_financials` from `UploadContext`; fall back to `seed.ts` when context empty | FR-WS1-05, FR-WS1-06, AR-06 | [ ] |
| T-039 | Update `OverviewPage.tsx`: read `ltm` from `UploadContext`; fall back to `seed.ts` when context empty | FR-WS1-05, FR-WS1-06, AR-06 | [ ] |
| T-040 | Map `extraction_warnings[]` to field-level confidence — `ConfidenceDot` set to `'low'` for warned fields | FR-WS1-07, AR-06 | [ ] |
| T-041 | Add warning banner component above P&L tab content (yellow, lists each warning) | FR-WS1-06 | [ ] |
| T-042 | Run TC-16–TC-19; verify all pass | TC-16–TC-19 | [ ] |
| T-043 | Mark US4 complete; log in BD6 | BD6 | [ ] |

---

## Phase 6 — Polish & Demo Readiness

| ID | Task | Ref | Done |
|----|------|-----|------|
| T-044 | End-to-end smoke test: upload IMO deck; verify P&L tab populates with extracted figures | BD7 | [ ] |
| T-045 | End-to-end smoke test: upload a second (different) PPTX; verify no IMO figures appear | US2 | [ ] |
| T-046 | Verify `elapsed_ms` < 10000 in upload response | BD1 SLO | [ ] |
| T-047 | Verify `extraction_warnings` listed correctly in UI banner for a deck with missing fields | AR-05, AR-06 | [ ] |
| T-048 | Confirm CORS headers on `POST /api/upload` allow `http://localhost:5173` | BD7 | [ ] |
| T-049 | Final BD6 journal entry: sprint summary, all TC pass status, demo-readiness sign-off | BD6 | [ ] |
