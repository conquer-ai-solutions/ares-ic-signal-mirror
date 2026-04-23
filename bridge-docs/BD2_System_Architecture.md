# BD2 — System Architecture Narrative
**Solution:** Unseen PPTX Ingestion — SVP (`WS1`)
**Client:** Ares Management
**Generated:** 2026-04-17

---

## Inputs & Outputs

### Inputs
| Type | Description |
|------|-------------|
| Document | PPTX file uploaded via `multipart/form-data` POST |
| Structured | Existing `sectorConfig` from `seed.ts` (sector thresholds for scoring) |
| Event | User file-drop or file-picker selection on Deals page |

### Outputs
| Type | Description |
|------|-------------|
| Primary | Structured JSON: `LTMSnapshot`, `CAGRClaims`, `DealTerms`, `YearlyFinancials`, `FidelityReport` — shaped to match existing `seed.ts` schema so frontend tabs populate without changes |
| Format | JSON response from `POST /api/upload`; consumed by React state, replaces seed data in P&L and Overview tabs |
| Explainability | `extraction_warnings[]` array listing every field that could not be extracted and why; `fidelity_score_pct` integer |

### Trust / UX
| Mechanism | Implementation |
|-----------|----------------|
| Citations | Every extracted field includes a `source` string (e.g. `"slide 6, table row 3"`) |
| Confidence score | Existing `ConfidenceDot` component (high/medium/low) wired to extraction confidence |
| Uncertainty path | If `extraction_warnings` is non-empty, a warning banner appears above the P&L tab content |
| Escalation | Fields that return `null` display `—` with a low-confidence dot; analyst must manually fill |

### Edge Cases
| ID | Description |
|----|-------------|
| EC-01 | PPTX has no financial tables — all numeric fields return null with warnings; UI shows empty state with warning banner |
| EC-02 | PPTX uses non-standard currency (JPY, USD) — extraction proceeds; currency symbol extracted from text or defaults to unknown |
| EC-03 | File too large (>50MB) — 413 response with user-facing error message |
| EC-04 | Non-PPTX file uploaded — 422 response with clear error; frontend shows toast |
| EC-05 | Slide count >200 — extraction runs but warns that large decks may miss figures on later slides |

---

## System of Record

| Dimension | Value |
|-----------|-------|
| Canonical store | In-memory Python dict keyed by upload session ID (UUID). No database. |
| Raw artifacts | Uploaded PPTX written to `tempfile.NamedTemporaryFile`, deleted after extraction |
| Extraction first | ✓ Yes — extract deterministically, score second, never infer |
| LLM service | None — extraction is fully deterministic |
| Auth service | None — local POC, no auth required |

---

## Runtime Flow

```
[User] drops PPTX on Deals page
    │
    ▼ FR-WS1-01
[Frontend] POST /api/upload (multipart/form-data)
    │
    ▼ FR-WS1-02  ── AR-03: reject non-.pptx ──► 422
                 ── AR-04: reject >50MB     ──► 413
    │
    ▼ FR-WS1-03
[Backend] write to NamedTemporaryFile
    │
    ├─► ingest(path)    → RawDocument
    ├─► extract(raw)    → ExtractedDocument   (AR-02: no hardcoded fallbacks)
    ├─► validate(ext)   → FidelityReport
    └─► delete temp file                      (AR-01: never persisted)
    │
    ▼ FR-WS1-04
[Backend] return JSON
    {
      upload_id, meta { filename, elapsed_ms,
                        fidelity_score_pct,
                        extraction_warnings[] },  ← AR-05: always present
      data { ltm, cagr_claims, deal_terms,
             yearly_financials[], programme_mix }
    }
    │
    ▼ FR-WS1-05
[Frontend] store in UploadContext
    │
    ├─► PLPage       reads yearly_financials from context   ── FR-WS1-06
    ├─► OverviewPage reads ltm from context                 ── FR-WS1-06
    └─► ConfidenceDot set to 'low' for warned fields        ── FR-WS1-07
    │
    ▼
[UI] warnings banner if extraction_warnings.length > 0      (AR-06: never hide nulls)
```

### Caching
- Extraction result cached in-memory by `upload_id` (UUID) for duration of server session
- Cache invalidated on server restart

### Fallbacks
- If extraction returns `null` for a field → frontend renders `—` with low-confidence dot
- If backend unreachable → frontend falls back to static `seed.ts` data with warning banner

---

## Architecture Decisions (pre-logged in BD5)

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Storage | `NamedTemporaryFile` (deleted post-extraction) | No DB needed for POC; satisfies FCA data residency constraint |
| State management | React `UploadContext` | No new state library; fits GOV-05 |
| API shape | New `POST /api/upload` endpoint | Keeps existing GET endpoints intact; no breaking changes |
| Fallback removal | Strip all IMO values, return `null` + warning | GOV-03 — silent wrong answers are worse than honest nulls |
