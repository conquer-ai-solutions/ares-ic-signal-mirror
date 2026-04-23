# BD0 — Project Constitution
**Solution:** Unseen PPTX Ingestion — SVP (`WS1`)
**Client:** Ares Management
**Generated:** 2026-04-17
**Authority:** Dale Parr

---

## Non-Negotiable Principles

| ID | Principle | Rule | Authority |
|----|-----------|------|-----------|
| GOV-01 | Smallest Viable Product | Ship only what is needed to accept an unseen PPTX and populate the existing UI. No new infrastructure, no new databases, no new UI frameworks. | Dale Parr |
| GOV-02 | Deterministic extraction only | No LLM may emit a financial figure. All numeric extraction must be anchored to a source cell, label, or text pattern. If a value cannot be anchored, it MUST return null with a warning string — never a hardcoded fallback. | Dale Parr |
| GOV-03 | No silent wrong answers | The existing IMO-specific hardcoded fallback values (€215.5m, 720 sites, €8.8/wash, etc.) must be removed from extract.py. A null with a logged warning is always preferable to a confident wrong number. | Dale Parr |
| GOV-04 | Test-first | Write a failing test (TC-XX) before implementing each FR-XX or AR-XX. Mark both done only when the test passes green. | Engineering |
| GOV-05 | Existing stack only | Backend: FastAPI + python-pptx (already installed). Frontend: React 19 + Vite + Tailwind (already installed). No new npm packages without explicit approval. | Dale Parr |

> **All agent sessions must acknowledge and comply with these principles before writing any code.**

---

## Tech Stack

- Python 3.10 — FastAPI backend (`api.py`)
- python-pptx — PPTX parsing (`pipeline/ingest.py`)
- React 19 + TypeScript + Vite — frontend
- Tailwind CSS — styling
- Recharts — charts
- React Router v7 — routing

---

## Code Style Rules

- **Python:** dataclasses for all typed outputs; return `null` not fallback values
- **TypeScript:** strict mode, no `any`, typed API response interfaces
- **API responses:** always include `extraction_warnings[]` array, even when empty
- **Frontend:** no new state libraries — `useState`/`useContext` only
