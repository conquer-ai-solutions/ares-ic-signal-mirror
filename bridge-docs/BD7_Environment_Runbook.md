# BD7 — Environment Runbook
**Solution:** Unseen PPTX Ingestion — SVP (`WS1`)
**Client:** Ares Management
**Generated:** 2026-04-17

---

## Prerequisites

```bash
# Verify backend dependencies
cd /Volumes/Expansion/ares/backend
pip show fastapi python-pptx uvicorn    # all must be present

# Verify frontend dependencies
cd /Volumes/Expansion/ares/frontend
ls node_modules | head -5               # must be non-empty
```

---

## Start the Stack

### Backend
```bash
cd /Volumes/Expansion/ares/backend
uvicorn api:app --reload --port 8000
# Health check: curl http://localhost:8000/api/health
```

### Frontend
```bash
cd /Volumes/Expansion/ares/frontend
npm run dev
# Opens: http://localhost:5173
```

---

## Verify Existing Pipeline (before making changes)

```bash
# Confirm IMO extraction still works
curl -s http://localhost:8000/api/extract | python3 -m json.tool | head -40

# Check fidelity score
curl -s http://localhost:8000/api/validate | python3 -c "
import sys, json; d = json.load(sys.stdin)
print('Fidelity:', d['fidelity']['score_pct'])
print('Warnings:', d['fidelity']['warnings'])
"
```

---

## Inventory Hardcoded Fallbacks (US2 — do this first)

```bash
# Find all IMO-specific fallback values in extract.py
grep -n "215\.5\|67\.6\|8\.8\|720\|7\.3\|5\.3\|10\.9\|7\.5\|225\|63\.4\|44\b\|8x\|fallback" \
  /Volumes/Expansion/ares/backend/pipeline/extract.py
```

Expected output: ~8–12 lines. Each must be removed and replaced with `return None` + a `warnings.append(...)` call.

After removal, re-run the gold set check:
```bash
curl -s http://localhost:8000/api/extract | python3 -c "
import sys, json; d = json.load(sys.stdin)
ltm = d['data']['ltm']
print('LTM revenue:', ltm['revenue_eur_m'])   # must be non-null for IMO
print('Warnings:', d['meta']['extraction_warnings'])
"
```

---

## Test the New Upload Endpoint

```bash
# After implementing POST /api/upload:
curl -s -X POST http://localhost:8000/api/upload \
  -F "file=@/Volumes/Expansion/ares/docs/IMO Car Wash - Early Read_vDRAFT.pptx" \
  | python3 -m json.tool | head -60

# Test 422 (wrong file type)
curl -s -X POST http://localhost:8000/api/upload \
  -F "file=@/Volumes/Expansion/ares/docs/Ares_Requirements_Summary.md" \
  | python3 -m json.tool

# Test 413 (file too large) — create a 51MB dummy
dd if=/dev/zero of=/tmp/big.pptx bs=1m count=51
curl -s -X POST http://localhost:8000/api/upload \
  -F "file=@/tmp/big.pptx" | python3 -m json.tool
rm /tmp/big.pptx
```

---

## Secrets & Credentials

| Secret | Value | Handling |
|--------|-------|----------|
| LLM API key | None — no LLM in pipeline | N/A |
| Auth credentials | None — local POC | N/A |
| PPTX deal data | Confidential Ares material | Temp file only; deleted post-extraction; never committed to git |

> **Never commit deal PPTX files to the repository.**

---

## SLO Targets

| Dimension | Target | How to verify |
|-----------|--------|---------------|
| P95 latency | < 10s end-to-end | Check `meta.elapsed_ms` in upload response |
| Fidelity score (IMO) | ≥ 80% | `curl /api/validate` after fallback removal |
| Hardcoded fallbacks | 0 | Grep test above returns zero lines |
| Temp file cleanup | 100% | `ls /tmp/*.pptx` returns empty after each upload |

---

## Rollback

If the fallback removal breaks IMO extraction:
```bash
git diff backend/pipeline/extract.py   # review changes
git checkout backend/pipeline/extract.py   # restore to last known-good state
```
The existing `GET /api/extract` endpoint is untouched by this feature — it can always serve the IMO demo as a fallback.
