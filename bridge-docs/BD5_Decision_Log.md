# BD5 — Decision Log
**Solution:** Unseen PPTX Ingestion — SVP (`WS1`)
**Client:** Ares Management
**Created:** 2026-04-17
**Status:** Append-only — never overwrite existing entries

---

## Pre-populated Decisions

| ID | Decision | Choice | Status | Rationale |
|----|----------|--------|--------|-----------|
| D-01 | LLM service | None | Confirmed | Extraction is fully deterministic. GOV-02 prohibits LLM-emitted financial figures. |
| D-02 | Auth service | None | Confirmed | Local POC — no auth required for April 23rd demo. |
| D-03 | Canonical store | In-memory dict keyed by UUID | Confirmed | No DB needed for POC; satisfies FCA data residency constraint (AR-01). |
| D-04 | Runtime flow pattern | Synchronous request-response + in-memory cache | Confirmed | Single-concurrent-user demo context. No queue or async job needed. |
| D-05 | Temp file handling | `tempfile.NamedTemporaryFile` deleted post-extraction | Confirmed | Satisfies AR-01. Simpler than a named temp dir. |
| D-06 | Frontend state | React `UploadContext` (`useContext`) | Confirmed | No new state library. Satisfies GOV-05. |
| D-07 | Hardcoded fallback removal | Strip all IMO values; return `null` + warning | Confirmed | GOV-03 — a null is always better than a confident wrong number. |
| D-08 | Seed data strategy | `UploadContext` overlays seed data; tabs fall back to `seed.ts` when context empty | Recommended — awaiting confirmation | Prevents breaking existing demo flow if upload not used. |

---

<!-- manual-start -->
## Team Decisions (add below as they are made)

| ID | Decision | Choice | Status | Date |
|----|----------|--------|--------|------|
| D-08 | Seed data strategy | `UploadContext` overlays seed data; tabs fall back to `seed.ts` when context empty | Confirmed (recommended approach adopted) | 2026-04-17 |

<!-- manual-end -->
