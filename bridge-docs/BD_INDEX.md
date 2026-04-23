# BD_INDEX — Master Registry
**Solution:** Unseen PPTX Ingestion — SVP (`WS1`) · Ares Management
**Generated:** 2026-04-17

---

## Document Map

| File | Purpose | Read when |
|------|---------|-----------|
| `BD0_Project_Constitution.md` | Non-negotiable principles, tech stack, code style | Start of every session |
| `BD1_Context_and_Constraints.md` | User goals, personas, constraints, risk register | Scoping / planning |
| `BD2_System_Architecture.md` | Inputs/outputs, runtime flow diagram, architecture decisions | Designing new components |
| `BD3_Agent_Spec_Sheet.md` | Flow steps, guardrails, edge cases, user stories — **ground truth** | Before implementing any task |
| `BD4_Acceptance_Criteria.md` | Test IDs, traceability matrix, observability checks | Writing tests |
| `BD5_Decision_Log.md` | Confirmed + recommended decisions, TBD items | Before implementing TBD guardrails |
| `BD6_Build_Journal.md` | Sprint-by-sprint build log | End of each session |
| `BD7_Environment_Runbook.md` | How to start stack, run tests, verify pipeline, rollback | Environment setup |
| `BD8_Task_Decomposition.md` | Phased task list with TC-XX refs — source of truth for what to do next | Every session |
| `CLAUDE.md` | Session start/end protocol for Claude agent | Loaded automatically |
| `BD_VALIDATION.md` | Manifest quality checks and warnings | After regenerating docs |

---

## Solution Summary

| Field | Value |
|-------|-------|
| ID | WS1 |
| Name | Unseen PPTX Ingestion — SVP |
| Client | Ares Management |
| Phase | POC |
| Demo deadline | April 23rd 2026 |
| P0 stories | US1 (upload endpoint), US2 (remove fallbacks), US3 (upload UI) |
| P1 stories | US4 (wire P&L + Overview) |
| Total tasks | T-001 → T-049 |
| Total tests | TC-01 → TC-19 |

---

## ID Cross-Reference

| ID Range | Type | Source |
|----------|------|--------|
| GOV-01–05 | Governance principles | BD0 |
| FR-WS1-01–07 | Flow steps | BD3 |
| AR-01–06 | Guardrails | BD3 |
| EC-01–05 | Edge cases | BD3 |
| TC-01–19 | Test cases | BD4 |
| T-001–049 | Tasks | BD8 |
| D-01–08 | Decisions | BD5 |
| US1–4 | User stories | BD3 |

---

## Integrity Checksums

> Regenerate this table after any BD file update using:
> `sha256sum /Volumes/Expansion/ares/bridge-docs/*.md`

| File | SHA-256 |
|------|---------|
| BD0_Project_Constitution.md | _(run sha256sum to populate)_ |
| BD1_Context_and_Constraints.md | _(run sha256sum to populate)_ |
| BD2_System_Architecture.md | _(run sha256sum to populate)_ |
| BD3_Agent_Spec_Sheet.md | _(run sha256sum to populate)_ |
| BD4_Acceptance_Criteria.md | _(run sha256sum to populate)_ |
| BD5_Decision_Log.md | _(run sha256sum to populate)_ |
| BD7_Environment_Runbook.md | _(run sha256sum to populate)_ |
| BD8_Task_Decomposition.md | _(run sha256sum to populate)_ |
| CLAUDE.md | _(run sha256sum to populate)_ |
