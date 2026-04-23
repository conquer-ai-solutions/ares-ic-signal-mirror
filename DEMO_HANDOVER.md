# Ares Management — Demo Handover
**Date:** April 23rd 2026
**Presenting to:** Megan de Jager & Alex Davies, Ares Management
**Prepared by:** Dale Parr
**System name:** IC Signal (internal: Conquer Credit Intelligence POC)

---

## The Situation in 60 Seconds

Ares met us in March. Their credit team spends hours manually reading IC packs (60–120 slide PPTX decks) to pull out financials, assess credit quality, and benchmark against comparable deals. They want a tool that does the structured extraction for them — accurately and auditably. Their specific concern: AI tools that hallucinate numbers are dangerous in a credit context. One wrong leverage figure in an IC package can underwrite a bad deal.

They have an internal solo developer building a competing tool. Our demo on April 23rd is a direct benchmark against that build. **The demo outcome determines whether Ares buy or continue building internally.**

Megan is the technical decision-maker day-to-day. Alex is the commercial sponsor. Win Megan first.

---

## What We Built

A working private credit intelligence platform, purpose-built for their workflow. Three components:

**1. Extraction pipeline (backend)**
Takes any IC pack (PPTX file) and pulls out structured financial data using pattern-matching rules — not a language model. Every figure is anchored to a specific slide and table. If a value can't be found, the system returns blank with a clear warning. It does not guess.

Tested against the IMO Car Wash deck (their initial test case): **100% fidelity score**, extraction in under half a second. An earlier build briefly showed **~96%** on that deck before hardcoded fallbacks were stripped out — that was a **development baseline**, not a shipping target. **Production** aim is **99%+** accuracy on agreed metrics across certified real-world decks (with explicit gaps where we do not meet the bar), which is a stricter test than a single gold file.

**2. Sector config framework**
Leverage limits, EBITDA margin floors, CAGR benchmarks for each sector — defined in editable config files. The investment team can change these directly without asking Conquer. This was a hard requirement from both Megan and Alex.

**3. Six-tab credit intelligence UI**
- **Deals** — deal listing + file upload
- **Overview** — credit score, deal snapshot, key metrics
- **P&L** — historical financials with derived metrics and confidence indicators
- **Credit** — five-pillar scoring (Financials, Market, ESG, Cyber, AI Risk)
- **Benchmarking** — comparables table (BMSI, EconWise, Oak Electrical vs the deal)
- **Diligence** — sector-specific risk identification with mitigants
- **Config** — live sector parameters, editable by the team

---

## Before the Demo — Checklist

Run through this the morning of April 23rd:

```
1. Open Terminal — navigate to the ares folder

2. Start the backend:
   cd /Volumes/Expansion/ares/backend
   uvicorn api:app --reload
   → You should see: "Uvicorn running on http://127.0.0.1:8000"

3. Open a second Terminal tab — start the frontend:
   cd /Volumes/Expansion/ares/frontend
   npm run dev
   → You should see: "Local: http://localhost:5173"

4. Open Chrome → go to http://localhost:5173
   → You should see the Deals page with an upload zone

5. Health check — open a third tab and run:
   curl http://localhost:8000/api/health
   → Should return: {"status":"ok"}

6. Test upload — drag the IMO Car Wash PPTX onto the upload zone
   → P&L and Overview tabs should populate with extracted figures within 2 seconds

7. Keep the IMO PPTX on your desktop ready to drag in during the demo
```

> **If Megan brings her own deck:** drag it onto the upload zone in exactly the same way. The system handles any PPTX. Fields it cannot extract will show a dash (—) with a warning — this is intentional and honest, not a failure.

---

## Key Technical Facts — Know These

These are the points Megan will probe on. You don't need to go deep, but knowing the answer confidently matters.

| Question they'll ask | The honest answer |
|---------------------|-------------------|
| "Does it use AI/LLM to extract numbers?" | No. It uses typed extraction rules — pattern matching against the actual text and table structure of the document. A language model is not involved in any financial figure. |
| "What if it can't find a value?" | It returns blank with a warning message. It never fills in a guess. You'll see a low-confidence indicator (coloured dot) next to any field that wasn't fully extracted. |
| "Can we edit the sector parameters ourselves?" | Yes. Config tab — live in the UI. The underlying files are plain text, editable by anyone on the investment team. No vendor required, no release cycle. |
| "What's the fidelity score?" | 100% on the IMO test deck. The system cross-checks extracted values for internal consistency (e.g. does the EBITDA margin match revenue ÷ EBITDA). |
| "Is 96% good enough? What do you target in production?" | The ~96% figure was a pre-cleanup dev measurement on IMO, not the benchmark we report now — gold IMO is 100% on the current checks. Production goal is 99%+ on defined fields across a broader certified set, with honest nulls where we cannot support that. |
| "Can it handle our format?" | Upload it and we'll find out in under a second. That's the honest answer — and demonstrating it live is more convincing than claiming it. |
| "What about OCR?" | The system reads PPTX text blocks and table cells directly — no OCR needed for PPTX format. OCR would be relevant for scanned PDFs, which is a later phase. |

---

## What to Do if Things Go Wrong

| Scenario | Fix |
|----------|-----|
| Backend won't start | Check you're in the `backend/` folder; check Python is active |
| Frontend shows blank page | Hard refresh (Cmd+Shift+R); check `npm run dev` is still running |
| Upload fails silently | Check the backend terminal for error output |
| A field shows — for a Megan deck | Say: "That field wasn't in a location the system could anchor to — it's telling you it doesn't know rather than guessing. We'd tune this for your specific document formats." |
| Megan pushes on a missing feature | "That's on the roadmap for the next iteration — today we wanted to show you the extraction accuracy and scoring framework first." |

---

## The Narrative — What This Demo Needs to Prove

Two things, in this order:

**1. The extraction is trustworthy.**
Every number traces back to a source. No hallucinations. The warning system means an analyst can see immediately what was found versus what wasn't — which is more useful than a confident wrong number.

**2. The investment team controls the parameters.**
The sector config is live and editable. Ares doesn't have to call us to change a leverage cap. That addresses Alex's "buy vs. build" concern directly — they get vendor speed now with the ability to own it later.

If Megan leaves the room believing both of those things, the demo has succeeded.

---

## Context on the People

**Megan de Jager** — Runs credit analytics. Already working a live deal through an internal developer build. She's the benchmark. She raised the LLM inconsistency concern in March — lead with the fact that we heard her and built against it. She's technically fluent; don't oversimplify with her.

**Alex Davies** — Strategic sponsor. Cares about buy-vs-build optionality, pricing transparency, and not being locked in to a vendor. The sector config "no vendor in the loop" message is specifically for him. He also explicitly said he doesn't want a "builder's quote" — don't mention pricing unless he raises it.
