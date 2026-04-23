# Vanilla Data Model — Demo
**Owner:** Dale Parr
**Purpose:** Shared data contract between OCR Ingest Pipeline and Credit Quality module for working POC demo
**Reference:** Appendix II (BMSI / EconWise / Oak Electrical / Project NEW) — Hard FM comparables
**Status:** Draft v2 — updated to reflect operational KPI layer from Ares benchmarking example

---

## Design Principles

- Flat JSON structures — no nested ORM complexity
- Everything the Credit Quality module needs arrives in one `DealPayload` object
- Derived fields (margins, CAGR) are calculated deterministically and stored — not recomputed on the fly
- Confidence flags travel with every extracted value
- Sector config lives in a separate YAML — editable without touching code
- Customer concentration is a **threshold rule** (hard floor), not a weighted average input

---

## Core Entities

```
Deal
 └── Financials          (year-keyed P&L rows + LTM; central_overheads included)
 └── DerivedMetrics      (revenue CAGR, EBITDA CAGR, margins — deterministic)
 └── Operational         (revenue mix, revenue model, route to market, self-delivery)
 └── CustomerProfile     (concentration, retention, relationship tenure, end-market split)
 └── ExtractionMeta      (source attribution + confidence per field)

SectorConfig            (standalone YAML — weights, thresholds, benchmarks by sector)

CreditQualityScore      (output — pillar scores, signals, overall rating)

ComparableSet           (peer deals for benchmarking — same schema as DealPayload)
```

---

## 1. DealPayload (pipeline → credit quality input)

```json
{
  "deal_id": "project-new",
  "deal_name": "Project NEW",
  "sector": "hard_fm",
  "geography": "uk",
  "currency": "GBP",
  "currency_unit": "millions",
  "fiscal_year_end": "Dec",
  "ownership": "sponsor_owned",
  "ev": { "equity": 59, "earn_out": 13.7 },

  "financials": {
    "period_label": "FY25A",
    "2023": {
      "revenue": null,
      "gross_profit": null,
      "ebitda": null,
      "central_overheads": null,
      "capex": null,
      "ocf": null,
      "fcf": null
    },
    "2024": { "revenue": null, "gross_profit": null, "ebitda": null, "central_overheads": null, "capex": null, "ocf": null, "fcf": null },
    "2025": { "revenue": null, "gross_profit": null, "ebitda": null, "central_overheads": null, "capex": null, "ocf": null, "fcf": null },
    "ltm":  { "revenue": null, "gross_profit": null, "ebitda": null, "central_overheads": null, "capex": null, "ocf": null, "fcf": null }
  },

  "derived": {
    "revenue_cagr_pct": null,
    "ebitda_cagr_pct": null,
    "gross_margin_pct":           { "2023": null, "2024": null, "2025": null, "ltm": null },
    "ebitda_margin_pct":          { "2023": null, "2024": null, "2025": null, "ltm": null },
    "central_overheads_pct":      { "2023": null, "2024": null, "2025": null, "ltm": null },
    "ocf_margin_pct":             { "2023": null, "2024": null, "2025": null, "ltm": null },
    "fcf_margin_pct":             { "2023": null, "2024": null, "2025": null, "ltm": null }
  },

  "operational": {
    "revenue_mix": {
      "hard_pct": null,
      "soft_pct": null
    },
    "key_services": [],
    "revenue_model": {
      "maintenance_pct": null,
      "installation_pct": null,
      "contracted_pct": null,
      "reoccurring_pct": null,
      "projects_pct": null
    },
    "route_to_market": {
      "subcontract_pct": null,
      "facility_management_pct": null,
      "end_client_pct": null
    },
    "self_delivered_pct": null,
    "subcontracted_pct": null
  },

  "customer_profile": {
    "total_customers": null,
    "concentration": {
      "top_1_pct": null,
      "top_5_pct": null,
      "top_10_pct": null
    },
    "avg_relationship_years": null,
    "end_market_split": {},
    "top_customer_examples": [],
    "retention": {
      "grr_pct": null,
      "nrr_pct": null
    },
    "direct_staff_churn_pct": null
  },

  "market": {
    "market_growth_rate_pct": null,
    "market_position": null,
    "market_share_pct": null,
    "nps_score": null
  },

  "confidence": {
    "revenue": "high",
    "ebitda": "high",
    "ocf": "medium",
    "fcf": "medium",
    "customer_concentration": "high",
    "revenue_model": "medium",
    "market_growth_rate": "low",
    "nps_score": "low"
  },

  "sources": [
    {
      "field": "revenue.2025",
      "document": "Project_NEW_IC_Early_Read.pdf",
      "page": null,
      "table": "Appendix II"
    }
  ]
}
```

**Key notes:**
- `fiscal_year_end` is required — peer comparison must normalise to a common period (BMSI=Dec, EconWise=July, Oak=Jan)
- `ltm` is always derived: `Last full year + stub period − prior stub period`
- `revenue_cagr_pct` formula: `(revenue[end] / revenue[start]) ^ (1/n_years) − 1`
- `revenue_model.contracted_pct` is a primary quality signal for Hard FM — see sector config threshold
- `customer_concentration.top_5_pct` triggers a hard floor rule, not a scored signal (see scoring logic)

---

## 2. SectorConfig — Hard FM (YAML)

```yaml
# sector_config/hard_fm.yaml
# Editable by investment team — no vendor required

sector: hard_fm
version: "2026-Q1"

weights:
  financials: 0.40
  market:     0.30
  esg:        0.10
  cyber:      0.10
  ai_risk:    0.10

thresholds:
  # Hard floors — breach = pillar score capped regardless of other signals
  max_customer_concentration_top5_pct: 60   # >60% top-5 = concentration risk flag; Oak at 97% = hard concern
  min_contracted_revenue_pct:          15   # <15% contracted = lumpy revenue risk
  max_leverage_x:                       4.0  # Hard FM is labour-heavy; 4x is upper bound
  min_self_delivered_pct:              30   # <30% self-delivered = execution/margin risk

  # Scored signals — below threshold reduces pillar score proportionally
  min_revenue_cagr_pct:     4.0
  min_ebitda_margin_pct:   12.0   # Sector is thin; 9% (BMSI) is below median, 17% (Oak) is strong
  min_gross_margin_pct:    28.0
  min_ocf_margin_pct:       6.0
  min_fcf_margin_pct:       3.0
  min_grr_pct:             85.0   # Where available
  max_staff_churn_pct:     20.0

benchmarks:
  market_growth_rate_pct:       4.0   # UK Hard FM market consensus
  sector_ebitda_median_pct:    15.0   # Mid-point of BMSI(9%) to Oak(17%)
  sector_gross_margin_median:  32.0   # Project NEW and Oak at 32%
  sector_revenue_cagr_pct:      6.0   # Oak and NEW both at 6%; BMSI at 7.1%
```

---

## 3. SectorConfig — Auto Services (YAML)

```yaml
# sector_config/auto_services.yaml

sector: auto_services
version: "2026-Q1"

weights:
  financials: 0.40
  market:     0.30
  esg:        0.10
  cyber:      0.10
  ai_risk:    0.10

thresholds:
  max_leverage_x:          3.0
  min_revenue_cagr_pct:    4.0
  min_ebitda_margin_pct:   18.0
  min_ocf_margin_pct:      10.0
  min_fcf_margin_pct:       6.0
  max_customer_concentration_top5_pct: 50

benchmarks:
  market_growth_rate_pct:       3.5
  sector_ebitda_median_pct:    22.0
  sector_gross_margin_median:  40.0
```

---

## 4. CreditQualityScore (output)

```json
{
  "deal_id": "project-new",
  "generated_at": "2026-04-04T00:00:00Z",
  "config_snapshot": { "sector": "hard_fm", "version": "2026-Q1" },

  "overall_score": null,
  "overall_rating": null,

  "hard_floor_breaches": [],

  "pillars": {
    "financials": {
      "score": null,
      "weight": 0.40,
      "signals": [
        { "metric": "revenue_cagr_vs_market",   "value": null, "benchmark": null, "score": null },
        { "metric": "ebitda_cagr",              "value": null, "benchmark": null, "score": null },
        { "metric": "ebitda_margin",            "value": null, "benchmark": null, "score": null },
        { "metric": "gross_margin",             "value": null, "benchmark": null, "score": null },
        { "metric": "central_overheads_pct",    "value": null, "benchmark": null, "score": null },
        { "metric": "ocf_margin",               "value": null, "benchmark": null, "score": null },
        { "metric": "fcf_margin",               "value": null, "benchmark": null, "score": null }
      ]
    },
    "market": {
      "score": null,
      "weight": 0.30,
      "signals": [
        { "metric": "revenue_model_quality",    "value": null, "benchmark": null, "score": null },
        { "metric": "customer_concentration",   "value": null, "benchmark": null, "score": null, "hard_floor": true },
        { "metric": "customer_retention_grr",   "value": null, "benchmark": null, "score": null },
        { "metric": "route_to_market_quality",  "value": null, "benchmark": null, "score": null },
        { "metric": "self_delivery_pct",        "value": null, "benchmark": null, "score": null },
        { "metric": "market_growth_rate",       "value": null, "benchmark": null, "score": null },
        { "metric": "end_market_diversification","value": null, "benchmark": null, "score": null }
      ]
    },
    "esg":     { "score": null, "weight": 0.10, "stub": true },
    "cyber":   { "score": null, "weight": 0.10, "stub": true },
    "ai_risk": { "score": null, "weight": 0.10, "stub": true }
  }
}
```

**Rating scale:**

| Score | Rating | Meaning |
|---|---|---|
| 85–100 | A  | Strong — recommend |
| 70–84  | B+ | Good — proceed with standard conditions |
| 55–69  | B  | Acceptable — flag noted risks |
| 40–54  | C  | Marginal — material concerns |
| 0–39   | D  | Weak — do not recommend |

**Hard floor rule:** Any breach of a `hard_floor` threshold caps the overall rating at B regardless of total score. Breach is recorded in `hard_floor_breaches` with the metric, value, and threshold.

---

## 5. ComparableSet (peer benchmarking)

```json
{
  "deal_id": "project-new",
  "generated_at": "2026-04-04T00:00:00Z",
  "comparables": [
    {
      "deal_id": "bmsi",
      "deal_name": "BMSI",
      "ownership": "primary_buyout_owner_managed",
      "ev": { "equity": 36, "earn_out": 5.7 },
      "fiscal_year_end": "Dec",
      "financials": {
        "latest_period": "FY25A",
        "revenue": 36.5,
        "gross_profit": 11.3,
        "ebitda": 3.3,
        "central_overheads": 8.0,
        "capex": 0.2
      },
      "derived": {
        "revenue_cagr_pct": 7.1,
        "ebitda_cagr_pct": 8.4,
        "gross_margin_pct": 31,
        "ebitda_margin_pct": 9,
        "central_overheads_pct": 22
      },
      "operational": {
        "revenue_mix": { "hard_pct": 100 },
        "revenue_model": { "maintenance_pct": 50, "installation_pct": 50, "contracted_pct": 20, "reoccurring_pct": 35, "projects_pct": 46 },
        "route_to_market": { "subcontract_pct": 57, "facility_management_pct": 16, "end_client_pct": 27 },
        "self_delivered_pct": 72
      },
      "customer_profile": {
        "total_customers": 1000,
        "concentration": { "top_1_pct": 7, "top_5_pct": 26, "top_10_pct": 41 },
        "avg_relationship_years": 5,
        "retention": { "grr_pct": 90, "nrr_pct": 101.7 },
        "direct_staff_churn_pct": 12
      }
    },
    {
      "deal_id": "econwise",
      "deal_name": "EconWise",
      "ownership": "primary_buyout_owner_managed",
      "ev": { "equity": 5, "earn_out": 2.0 },
      "fiscal_year_end": "Jul",
      "financials": {
        "latest_period": "FY25A",
        "revenue": 4.7,
        "gross_profit": 2.4,
        "ebitda": 1.5,
        "capex": 0
      },
      "derived": {
        "revenue_cagr_pct": 39.8,
        "ebitda_cagr_pct": 391,
        "gross_margin_pct": 45,
        "ebitda_margin_pct": 29,
        "central_overheads_pct": 20
      },
      "operational": {
        "revenue_mix": { "hard_pct": 100 },
        "route_to_market": { "subcontract_pct": 56, "facility_management_pct": 44 }
      },
      "customer_profile": {}
    },
    {
      "deal_id": "oak-electrical",
      "deal_name": "Oak Electrical",
      "ownership": "primary_buyout_owner_managed",
      "ev": { "equity": 18, "earn_out": 6.0 },
      "fiscal_year_end": "Jan",
      "financials": {
        "latest_period": "FY26A",
        "revenue": 23.8,
        "gross_profit": 7.6,
        "ebitda": 4.1,
        "central_overheads": 3.6,
        "capex": 0.2
      },
      "derived": {
        "revenue_cagr_pct": 6,
        "ebitda_cagr_pct": 11.8,
        "gross_margin_pct": 32,
        "ebitda_margin_pct": 17,
        "central_overheads_pct": 15
      },
      "operational": {
        "revenue_mix": { "hard_pct": 100 },
        "revenue_model": { "installation_pct": 100 },
        "route_to_market": { "subcontract_pct": 14, "end_client_pct": 86 },
        "self_delivered_pct": 0
      },
      "customer_profile": {
        "concentration": { "top_1_pct": 26, "top_5_pct": 97 },
        "avg_relationship_years": 11
      }
    }
  ]
}
```

---

## 6. Demo Seed — Project NEW (from Appendix II)

These are the actual figures from the Ares benchmarking table. Use as seed data until IMO materials arrive.

```json
{
  "deal_id": "project-new",
  "sector": "hard_fm",
  "financials": {
    "period_label": "FY23–FY25A",
    "2025": {
      "revenue": 65,
      "gross_profit": 21,
      "ebitda": 9.3,
      "central_overheads": 12,
      "capex": 0.4
    }
  },
  "derived": {
    "revenue_cagr_pct": 6,
    "ebitda_cagr_pct": 16,
    "gross_margin_pct": { "2025": 32 },
    "ebitda_margin_pct": { "2025": 14 },
    "central_overheads_pct": { "2025": 18 }
  },
  "operational": {
    "revenue_mix": { "hard_pct": 100 },
    "key_services": [
      { "service": "BMS", "pct": 63 },
      { "service": "Electrical", "pct": 18 },
      { "service": "Mechanical", "pct": 13 },
      { "service": "Fit-out", "pct": 6 }
    ],
    "revenue_model": { "maintenance_pct": 31, "installation_pct": 69 },
    "route_to_market": { "subcontract_pct": 41, "facility_management_pct": 12, "end_client_pct": 47 },
    "self_delivered_pct": 46
  },
  "customer_profile": {
    "concentration": { "top_1_pct": 9, "top_5_pct": 35, "top_10_pct": 50 },
    "end_market_split": {
      "retail": 30, "offices": 19, "airports": 12,
      "healthcare": 7, "industrial": 7, "education": 5, "other": 21
    }
  }
}
```

---

## 7. What Gets Stubbed for MVP

| Component | MVP approach |
|---|---|
| OCR extraction | Hardcoded seed data from Appendix II |
| ESG pillar | Score = `null`, displayed as "Pending assessment" |
| Cyber pillar | Score = `null`, displayed as "Pending assessment" |
| AI Risk pillar | Score = `null`, displayed as "Pending assessment" |
| GRR / NRR (Project NEW) | `null` — not in Appendix II for target deal |
| Fiscal year normalisation | Bypassed for demo — single-period comparison only |
| SharePoint integration | Manual upload / hardcoded path |
| External news signals | Out of scope for POC |

---

## 8. Open Items Before Wiring

- [ ] Confirm EV / leverage figures for Project NEW (EV given but no debt figure in Appendix II)
- [ ] Confirm market growth rate for Hard FM — internal Ares view or external source?
- [ ] Does Project NEW have GRR / NRR data in the full DD pack?
- [ ] Confirm rating scale convention with Megan (A–D, or Ares-specific notation?)
- [ ] Fiscal year normalisation needed for peer comparison — confirm scope for POC vs. post-POC
- [ ] Confirm whether "EconWise 391% EBITDA CAGR" is a base effect or should be excluded from benchmarks
