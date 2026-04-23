# CLAUDE.md — Agent Session Protocol
**Solution:** Unseen PPTX Ingestion — SVP (`WS1`) · Ares Management
**Generated:** 2026-04-17

---

## Session Start Protocol

Before writing any code, read in this order:
1. **BD0** — Project Constitution (non-negotiable principles)
2. **BD3** — Agent Spec Sheet (flow steps, guardrails, user stories — ground truth)
3. **BD8** — Task Decomposition (find the next `[ ]` task and start there)
4. **BD5** — Decision Log (check for any unresolved TBD items before implementing)

**Ground truth hierarchy:** BD3 wins over inline comments, prior conversation, or your training data. If there is a conflict, follow BD3.

---

## Before Writing Any Code

- [ ] Confirm you have read BD0 and understand all GOV-XX principles
- [ ] Identify the single next `[ ]` task in BD8 — mark it `[~]` (in progress)
- [ ] Check BD5 for any TBD decisions that block your task — do not implement TBD guardrails
- [ ] Write the TC-XX test first and verify it FAILS before implementing (GOV-04)

---

## Test-First Rule (GOV-04)

For every FR-XX or AR-XX implementation:
1. Write TC-XX test
2. Verify test **FAILS** (red)
3. Implement the feature
4. Verify test **PASSES** (green)
5. Mark both `[X]` in BD8

Never mark a task complete if its test is not green.

---

## TBD Rule

If a guardrail in BD3 has `status: TBD`, do **not** implement it. Instead:
1. Note the TBD item in BD6
2. Flag it for a team decision to be logged in BD5
3. Move to the next non-TBD task

---

## Key IDs to Reference

| Prefix | Meaning | Document |
|--------|---------|----------|
| GOV-XX | Governance principle | BD0 |
| FR-WS1-XX | Flow step | BD3 |
| AR-XX | Guardrail | BD3 |
| EC-XX | Edge case | BD3 |
| TC-XX | Test case | BD4 |
| T-XXX | Task | BD8 |
| D-XX | Decision | BD5 |
| US# | User story | BD3 |

---

## Current Project State

**Phase:** POC — April 23rd demo deadline
**Stack:** FastAPI (Python 3.10) + React 19/Vite/TypeScript/Tailwind
**Working directory:** `/Volumes/Expansion/ares/`
**Backend entry:** `backend/api.py`
**Frontend entry:** `frontend/src/App.tsx`
**Pipeline:** `backend/pipeline/ingest.py → extract.py → validate.py`

**Critical known issue:** `extract.py` contains ~8 IMO-specific hardcoded fallback values. Start with US2 (T-006 → T-013) before building the upload endpoint. Running US1 first will produce silent wrong answers.

**Existing endpoints (do not break):**
- `GET /api/health`
- `GET /api/extract`
- `GET /api/validate`
- `GET /api/historical`

---

## Session End Protocol

Before ending your session:
1. Mark completed tasks `[X]` in BD8
2. Append a sprint entry to BD6
3. Log any new decisions in BD5
4. Note any new TBD items in BD3 if discovered
