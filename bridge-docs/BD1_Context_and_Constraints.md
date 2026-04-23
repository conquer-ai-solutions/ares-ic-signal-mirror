# BD1 — Context & Constraints Brief
**Solution:** Unseen PPTX Ingestion — SVP (`WS1`)
**Client:** Ares Management
**Generated:** 2026-04-17

---

## User Goal

**Trigger:** Analyst uploads an unseen IC pack (PPTX) via the Deals UI; the system extracts structured financials, scores the deal, and populates all existing tabs — without Conquer touching the code.

### Jobs to be done

| Type | Job |
|------|-----|
| Primary | Upload a new deal PPTX and see extracted financials in the P&L tab |
| Secondary | Review extraction warnings and confidence dots to understand what was and wasn't found |
| Tertiary | Score the deal against the sector config already loaded in the Config tab |

### Personas

| Name | Role | Need |
|------|------|------|
| Megan de Jager | Credit Analyst, Ares Management | Drop in a PPTX she's already working with and see structured financials — not a demo with canned data |
| Dale Parr | Conquer — demo operator | Run the demo without touching code or restarting servers mid-session |

### Success Criteria

| Dimension | Target |
|-----------|--------|
| Time | Upload to populated UI in under 10 seconds |
| Quality | Zero hardcoded fallback values in extraction output; every null has a warning |
| Adoption | Demo usable on April 23rd with Megan's live IC pack |

### POC Metrics

| Value | Label |
|-------|-------|
| 0 | Hardcoded IMO fallback values remaining in extract.py |
| <10s | Upload-to-populated-UI latency |
| 100% | Extraction warnings surfaced in UI (no silent nulls) |

---

## Constraints

### SLO / SLA

| Dimension | Target |
|-----------|--------|
| P95 latency | 10s end-to-end (upload + extract + render) |
| Throughput | 1 concurrent upload (demo context — no queue needed) |
| Uptime | Local dev server — no uptime SLA for POC |
| Ingestion rate | 1 PPTX per demo session, up to 200 slides |

### Budget

No new infrastructure spend. Backend and frontend already running locally. Zero additional cost.

### Risk Register

| Risk | Mitigation |
|------|------------|
| Privacy / PII — IC packs contain confidential deal data | File stored only in-memory or temp dir — never persisted to disk beyond the session |
| Safety — no LLM-generated figures | Extraction is fully deterministic; no generative model in the pipeline |
| IP — deal materials belong to Ares | Temp files deleted after extraction |
| Regulatory — FCA, GDPR | Deal data must not leave the local environment during the POC |
| Brand — suppressing nulls to look cleaner | Extraction warnings must be visible; do not suppress nulls |

### Golden Rule

> All financial figures must trace to a source location in the document. If the source cannot be identified, the field must be `null`.
