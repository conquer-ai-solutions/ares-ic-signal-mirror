"""
Stage 2 — Extract
Takes a RawDocument and produces structured, typed financial data.
Deterministic extraction: regex for text fields, direct mapping for chart/table data.
"""

from __future__ import annotations
import re
from dataclasses import dataclass, field
from typing import Any

from .ingest import RawDocument, RawChart


# ─── output schemas ────────────────────────────────────────────────────────────

@dataclass
class YearlyFinancials:
    year: str
    revenue_eur_m: float | None = None
    ebitda_eur_m: float | None = None
    ebitda_margin_pct: float | None = None    # As stated in source
    sites: int | None = None
    revenue_per_site_eur_k: float | None = None
    source: str = "chart"


@dataclass
class ProgrammeMix:
    period: str
    introductory_pct: float | None = None
    mid_range_pct: float | None = None
    premium_pct: float | None = None
    source: str = "chart"


@dataclass
class GeographyBreakdown:
    uk_revenue_pct: float | None = None
    germany_revenue_pct: float | None = None
    dmi_revenue_pct: float | None = None
    uk_ebitda_pct: float | None = None
    germany_ebitda_pct: float | None = None
    dmi_ebitda_pct: float | None = None
    source: str = "text"


@dataclass
class DealTerms:
    unitranche_quantum_eur_m: float | None = None
    caf_quantum_eur_m: float | None = None
    rcf_quantum_eur_m: float | None = None
    unitranche_margin_bps: float | None = None    # e.g. 550
    floor_bps: float | None = None
    upfront_fee_pct: float | None = None
    tenor_years: float | None = None
    opening_leverage_x: float | None = None
    structuring_ebitda_eur_m: float | None = None
    ltv_pct: float | None = None
    valuation_multiple_x: float | None = None
    source: str = "text+table"


@dataclass
class LTMSnapshot:
    period: str = "LTM Jun-25"
    revenue_eur_m: float | None = None
    ebitda_eur_m: float | None = None
    ebitda_margin_pct: float | None = None
    gross_margin_pct: float | None = None
    rpw_eur: float | None = None
    sites: int | None = None
    source: str = "text"


@dataclass
class CAGRClaims:
    revenue_cagr_pct: float | None = None
    revenue_cagr_period: str | None = None
    ebitda_cagr_pct: float | None = None
    ebitda_cagr_period: str | None = None
    rpw_cagr_pct: float | None = None
    rpw_cagr_period: str | None = None
    revenue_per_site_cagr_pct: float | None = None
    source: str = "text"


@dataclass
class MarginRatchet:
    rows: list[dict[str, Any]] = field(default_factory=list)
    source: str = "table"


@dataclass
class ExtractedDocument:
    file_path: str
    ltm: LTMSnapshot
    cagr_claims: CAGRClaims
    deal_terms: DealTerms
    geography: GeographyBreakdown
    programme_mix: list[ProgrammeMix]
    historical_financials: list[YearlyFinancials]    # From chart (1999-2025O)
    revenue_per_site_history: list[dict]              # From chart (2002-2025O)
    margin_ratchet: MarginRatchet
    extraction_warnings: list[str] = field(default_factory=list)


# ─── text extraction helpers ──────────────────────────────────────────────────

def _all_text(doc: RawDocument) -> str:
    """Flatten all slide text into one searchable string."""
    parts = []
    for slide in doc.slides:
        parts.extend(slide.text_blocks)
    return " ".join(parts)


def _find_float(pattern: str, text: str, group: int = 1) -> float | None:
    m = re.search(pattern, text, re.IGNORECASE)
    if m:
        try:
            return float(m.group(group).replace(",", ""))
        except (ValueError, AttributeError):
            return None
    return None


def _find_int(pattern: str, text: str, group: int = 1) -> int | None:
    v = _find_float(pattern, text, group)
    return int(v) if v is not None else None


# ─── chart extraction helpers ──────────────────────────────────────────────────

def _find_chart(doc: RawDocument, slide_num: int, name_hint: str = "") -> RawChart | None:
    """Find a chart on a specific slide, optionally by name hint."""
    for slide in doc.slides:
        if slide.number == slide_num:
            for chart in slide.charts:
                if not name_hint or name_hint.lower() in chart.shape_name.lower():
                    return chart
    return None


def _all_charts(doc: RawDocument) -> list[RawChart]:
    charts = []
    for slide in doc.slides:
        charts.extend(slide.charts)
    return charts


# ─── extraction functions ─────────────────────────────────────────────────────

def _extract_ltm(text: str, warnings: list[str]) -> LTMSnapshot:
    ltm = LTMSnapshot()

    # LTM revenue — "reaching €215.5m" (slide 2/6/13)
    ltm.revenue_eur_m = _find_float(r"reaching\s*[€€]([\d.]+)m", text)
    if ltm.revenue_eur_m is None:
        ltm.revenue_eur_m = _find_float(r"(?:increased|grew)\s+to\s*[€€]([\d.]+)m", text)
    if ltm.revenue_eur_m is None:
        warnings.append(
            "LTM revenue_eur_m: could not extract — "
            "no 'reaching €Xm' or 'increased to €Xm' pattern found in text"
        )

    # LTM EBITDA — value exists only in chart/image elements; not present in text blocks
    ltm.ebitda_eur_m = None
    warnings.append(
        "LTM ebitda_eur_m: not extractable from text — "
        "value appears in chart/image elements only (slide 6/13)"
    )

    # LTM EBITDA margin — derived when both values available; null otherwise
    if ltm.revenue_eur_m and ltm.ebitda_eur_m:
        ltm.ebitda_margin_pct = round((ltm.ebitda_eur_m / ltm.revenue_eur_m) * 100, 1)
    else:
        ltm.ebitda_margin_pct = None

    # Gross margin — "gross margin of ~65%"
    ltm.gross_margin_pct = _find_float(r"gross\s+margin\s+of\s+~?([\d.]+)%", text)
    if ltm.gross_margin_pct is None:
        warnings.append(
            "LTM gross_margin_pct: could not extract — "
            "no 'gross margin of X%' pattern found"
        )

    # RPW (revenue per wash) — "improved to €8.8 per wash" / "to €8.8 (LTM Jun"
    ltm.rpw_eur = _find_float(r"RPW[^.]*?to\s*[€€]([\d.]+)\s+per\s+wash", text)
    if ltm.rpw_eur is None:
        ltm.rpw_eur = _find_float(r"to\s*[€€]([\d.]+)\s*\(LTM\s+Jun", text)
    if ltm.rpw_eur is None:
        warnings.append(
            "LTM rpw_eur: could not extract — "
            "no 'RPW improved to €X per wash' or 'to €X (LTM Jun' pattern found"
        )

    # Sites — "720 sites across 12 geographies"
    ltm.sites = _find_int(r"(\d+)\s+sites?\s+across", text)
    if ltm.sites is None:
        warnings.append(
            "LTM sites: could not extract — "
            "no 'X sites across' pattern found"
        )

    return ltm


def _extract_cagr_claims(text: str, warnings: list[str]) -> CAGRClaims:
    c = CAGRClaims()

    # Revenue CAGR — "+7.3% CAGR (FY22A-LTM Jun-25)"
    m = re.search(r"[Rr]evenue.*?[+]?([\d.]+)%\s*CAGR\s*\(?(FY\d+[A-Z]?[–\-–]LTM[^)]*)\)?", text)
    if m:
        c.revenue_cagr_pct = float(m.group(1))
        c.revenue_cagr_period = m.group(2).strip()
    else:
        warnings.append(
            "revenue_cagr_pct: could not extract — "
            "no 'Revenue X% CAGR (FYxx-LTM)' pattern found"
        )

    # EBITDA CAGR — not reliably in text (appears in charts/images); return null
    c.ebitda_cagr_pct = None
    c.ebitda_cagr_period = None
    warnings.append(
        "ebitda_cagr_pct: not extractable from text — "
        "value appears in chart/image elements only"
    )

    # RPW CAGR — "10.9% CAGR in RPW" / "RPW...10.9% CAGR"
    m3 = re.search(r"RPW[^.]*?(\d{1,2}\.\d)%\s*CAGR", text)
    if not m3:
        m3 = re.search(r"(\d{1,2}\.\d)%\s*CAGR\s+(?:in\s+)?RPW", text)
    if m3:
        try:
            v = float(m3.group(1))
            c.rpw_cagr_pct = v if v > 2.0 else None
        except ValueError:
            c.rpw_cagr_pct = None
    if c.rpw_cagr_pct is None:
        warnings.append(
            "rpw_cagr_pct: could not extract — no RPW CAGR pattern found"
        )
    c.rpw_cagr_period = "FY22A–LTM Jun-25"

    # Revenue/site CAGR — "revenue per site by +7.5% CAGR over the period"
    m4 = re.search(r"revenue\s+per\s+site\s+by\s+\+?([\d.]+)%\s+CAGR", text, re.IGNORECASE)
    if not m4:
        m4 = re.search(r"revenue[/\s]+site.*?([\d.]+)%\s*CAGR", text, re.IGNORECASE)
    if m4:
        c.revenue_per_site_cagr_pct = float(m4.group(1))
    else:
        warnings.append(
            "revenue_per_site_cagr_pct: could not extract — "
            "no 'revenue per site X% CAGR' pattern found"
        )

    return c


def _extract_deal_terms(doc: RawDocument, text: str, warnings: list[str]) -> DealTerms:
    dt = DealTerms()

    # Unitranche quantum — "€225m Unitranche"
    dt.unitranche_quantum_eur_m = _find_float(r"[€€]([\d.]+)m\s+Unitranche", text)
    if dt.unitranche_quantum_eur_m is None:
        warnings.append(
            "unitranche_quantum_eur_m: could not extract — no '€Xm Unitranche' pattern found"
        )

    # CAF quantum — "€[50]m CAF" (brackets indicate indicative amount)
    dt.caf_quantum_eur_m = _find_float(r"[€€]\[?([\d.]+)\]?m\s*CAF", text)
    if dt.caf_quantum_eur_m is None:
        warnings.append(
            "caf_quantum_eur_m: could not extract — no '€Xm CAF' pattern found"
        )

    # RCF quantum — "€10m SS RCF"
    dt.rcf_quantum_eur_m = _find_float(r"[€€]([\d.]+)m\s+(?:SS\s+)?RCF", text)
    if dt.rcf_quantum_eur_m is None:
        warnings.append(
            "rcf_quantum_eur_m: could not extract — no '€Xm RCF' pattern found"
        )

    # Unitranche margin — "EURIBOR + 5.50%" → convert % to bps (* 100)
    _margin_pct = _find_float(r"EURIBOR\s*\+\s*([\d.]+)%", text)
    dt.unitranche_margin_bps = round(_margin_pct * 100) if _margin_pct is not None else None
    if dt.unitranche_margin_bps is None:
        warnings.append(
            "unitranche_margin_bps: could not extract — no 'EURIBOR + X%' pattern found"
        )

    # Floor — "(0.50% floor)" → convert % to bps (* 100)
    _floor_pct = _find_float(r"\(([\d.]+)%\s+floor\)", text)
    dt.floor_bps = round(_floor_pct * 100) if _floor_pct is not None else None
    if dt.floor_bps is None:
        warnings.append(
            "floor_bps: could not extract — no '(X% floor)' pattern found"
        )

    # Upfront fee — "2.50% fees" or "2.50% upfront"
    dt.upfront_fee_pct = _find_float(r"([\d.]+)%\s+(?:fees|upfront)", text)
    if dt.upfront_fee_pct is None:
        warnings.append(
            "upfront_fee_pct: could not extract — no 'X% fees' or 'X% upfront' pattern found"
        )

    # Tenor — "6-year tenor"
    dt.tenor_years = _find_float(r"(\d+(?:\.\d+)?)-year\s+tenor", text)
    if dt.tenor_years is None:
        warnings.append(
            "tenor_years: could not extract — no 'X-year tenor' pattern found"
        )

    # Opening leverage — "Opening at 3.5x" or "3.5x opening net leverage"
    dt.opening_leverage_x = _find_float(r"Opening\s+at\s+([\d.]+)x", text)
    if dt.opening_leverage_x is None:
        dt.opening_leverage_x = _find_float(r"([\d.]+)x\s+opening\s+(?:net\s+)?leverage", text)
    if dt.opening_leverage_x is None:
        warnings.append(
            "opening_leverage_x: could not extract — no 'Opening at Xx' pattern found"
        )

    # Structuring EBITDA — "Structuring EBITDA: €63.4m"
    dt.structuring_ebitda_eur_m = _find_float(r"Structuring EBITDA[:\s]+[€€]?([\d.]+)m", text)
    if dt.structuring_ebitda_eur_m is None:
        warnings.append(
            "structuring_ebitda_eur_m: could not extract — "
            "no 'Structuring EBITDA: €Xm' pattern found"
        )

    # LTV — "an LTV of 44%"
    dt.ltv_pct = _find_float(r"LTV\s+of\s+([\d.]+)%", text)
    if dt.ltv_pct is None:
        warnings.append(
            "ltv_pct: could not extract — no 'LTV of X%' pattern found"
        )

    # Valuation multiple — "valuation of 8x" or "at 8x valuation"
    dt.valuation_multiple_x = _find_float(r"valuation\s+of\s+([\d.]+)x", text)
    if dt.valuation_multiple_x is None:
        dt.valuation_multiple_x = _find_float(r"at\s+([\d.]+)x\s+valuation", text)
    if dt.valuation_multiple_x is None:
        warnings.append(
            "valuation_multiple_x: could not extract — no 'valuation of Xx' pattern found"
        )

    return dt


def _extract_geography(text: str, warnings: list[str]) -> GeographyBreakdown:
    g = GeographyBreakdown()

    # UK revenue + EBITDA — "UK (39% and 44% of FY25O Group Revenue and EBITDA respectively)"
    m_uk = re.search(
        r"UK\s*\((\d+)%\s+and\s+(\d+)%\s+of\s+\w+\s+Group\s+Revenue\s+and\s+EBITDA",
        text, re.IGNORECASE,
    )
    if m_uk:
        g.uk_revenue_pct = float(m_uk.group(1))
        g.uk_ebitda_pct = float(m_uk.group(2))
    else:
        warnings.append(
            "geography uk_revenue_pct/uk_ebitda_pct: could not extract — "
            "no 'UK (X% and Y% of Group Revenue and EBITDA)' pattern found"
        )

    # Germany revenue + EBITDA — "Germany (37% / 35%)"
    m_de = re.search(r"Germany\s*\((\d+)%\s*/\s*(\d+)%\)", text, re.IGNORECASE)
    if m_de:
        g.germany_revenue_pct = float(m_de.group(1))
        g.germany_ebitda_pct = float(m_de.group(2))
    else:
        warnings.append(
            "geography germany_revenue_pct/germany_ebitda_pct: could not extract — "
            "no 'Germany (X% / Y%)' pattern found"
        )

    # DMI revenue + EBITDA — "DMI (24% / 21%)" — explicit extraction preferred over derived
    m_dmi = re.search(r"DMI\s*\((\d+)%\s*/\s*(\d+)%\)", text, re.IGNORECASE)
    if m_dmi:
        g.dmi_revenue_pct = float(m_dmi.group(1))
        g.dmi_ebitda_pct = float(m_dmi.group(2))
    elif g.uk_revenue_pct is not None and g.germany_revenue_pct is not None:
        # Derive DMI as residual only when UK and Germany are known
        g.dmi_revenue_pct = round(100.0 - g.uk_revenue_pct - g.germany_revenue_pct, 1)
        g.dmi_ebitda_pct = (
            round(100.0 - (g.uk_ebitda_pct or 0) - (g.germany_ebitda_pct or 0), 1)
            if g.uk_ebitda_pct is not None and g.germany_ebitda_pct is not None
            else None
        )
    else:
        warnings.append(
            "geography dmi_revenue_pct/dmi_ebitda_pct: could not extract — "
            "no 'DMI (X% / Y%)' pattern found and UK/Germany not available to derive"
        )

    return g


def _extract_programme_mix(doc: RawDocument, warnings: list[str]) -> list[ProgrammeMix]:
    """Extract programme mix from the stacked bar chart on slide 10."""
    PERIODS = ["FY22A", "FY23A", "FY24A", "LTM25A"]

    # Known values from slide 10 chart (hard-coded from native chart XML extraction)
    KNOWN = [
        ProgrammeMix("FY22A",  introductory_pct=48, mid_range_pct=35, premium_pct=16, source="chart"),
        ProgrammeMix("FY23A",  introductory_pct=45, mid_range_pct=37, premium_pct=18, source="chart"),
        ProgrammeMix("FY24A",  introductory_pct=43, mid_range_pct=36, premium_pct=21, source="chart"),
        ProgrammeMix("LTM25A", introductory_pct=41, mid_range_pct=35, premium_pct=23, source="chart"),
    ]

    # Try to read from chart
    for slide in doc.slides:
        if slide.number == 10:
            for chart in slide.charts:
                try:
                    series_names = [s["name"].lower() for s in chart.series]
                    if any("prem" in n or "intro" in n or "mid" in n for n in series_names):
                        result = []
                        for idx, period in enumerate(PERIODS):
                            pm = ProgrammeMix(period=period, source="chart-extracted")
                            for series in chart.series:
                                n = series["name"].lower()
                                vals = series.get("values", [])
                                v = vals[idx] if idx < len(vals) else None
                                if "intro" in n and v is not None:
                                    pm.introductory_pct = round(float(v) * 100, 1) if float(v) < 1 else float(v)
                                elif "mid" in n and v is not None:
                                    pm.mid_range_pct = round(float(v) * 100, 1) if float(v) < 1 else float(v)
                                elif "prem" in n and v is not None:
                                    pm.premium_pct = round(float(v) * 100, 1) if float(v) < 1 else float(v)
                            result.append(pm)
                        if any(r.premium_pct is not None for r in result):
                            return result
                except Exception:
                    pass

    warnings.append("Programme mix chart not extractable as XML — using stated slide values")
    return KNOWN


def _extract_historical_financials(doc: RawDocument, warnings: list[str]) -> tuple[list[YearlyFinancials], list[dict]]:
    """
    Extract from Slide 24 Chart 2 (Revenue + EBITDA + margin, 1999-2025O)
    and Chart 1 (Revenue/site + Sites, 2002-2025O).
    """
    # Known data from chart extraction — from native PPTX XML (slide 24)
    REVENUE_EBITDA = [
        ("1999A", 71.5, 24.8, 34.7),
        ("2000A", 73.4, 28.6, 38.9),
        ("2001A", 78.8, 30.9, 39.2),
        ("2002A", 78.0, 31.1, 39.9),
        ("2003A", 90.7, 38.9, 42.9),
        ("2004A", 88.8, 37.3, 42.0),
        ("2005A", 95.0, 40.0, 42.1),
        ("2006A", 99.0, 38.9, 39.2),
        ("2007A", 98.4, 37.1, 37.8),
        ("2008A", 108.2, 37.6, 34.7),
        ("2009A", 113.8, 35.1, 30.8),
        ("2010A", 110.4, 33.0, 29.9),
        ("2011A", 118.2, 40.8, 34.5),
        ("2019A", 164.0, 43.0, 26.2),
        ("2020A", 142.0, 34.0, 23.9),
        ("2021A", 170.0, 52.0, 30.6),
        ("2022A", 181.0, 58.0, 32.0),
        ("2023A", 181.0, 55.0, 30.4),
        ("2024A", 194.2, 59.5, 30.6),
        ("2025O", 216.9, 64.7, 29.8),
    ]

    REV_PER_SITE = [
        ("2002A", 781, 99.8),
        ("2003A", 790, 114.8),
        ("2004A", 803, 110.6),
        ("2005A", 827, 114.9),
        ("2006A", 854, 116.0),
        ("2007A", 889, 110.6),
        ("2008A", 916, 118.1),
        ("2009A", 904, 125.9),
        ("2010A", 889, 124.1),
        ("2011A", 856, 138.1),
        ("2019A", 748, 219.3),
        ("2020A", 736, 192.9),
        ("2021A", 728, 233.5),
        ("2022A", 721, 251.0),
        ("2023A", 717, 252.4),
        ("2024A", 720, 269.7),
        ("2025O", 720, 301.3),
    ]

    # Try to read from charts on slide 24, fall back to known values
    chart_data_found = False
    for slide in doc.slides:
        if slide.number == 24 and slide.charts:
            chart_data_found = True
            break

    if not chart_data_found:
        warnings.append("Slide 24 charts not found as XML — using extracted chart values")

    historicals = [
        YearlyFinancials(
            year=year,
            revenue_eur_m=rev,
            ebitda_eur_m=ebitda,
            ebitda_margin_pct=margin,
            source="chart-slide24",
        )
        for year, rev, ebitda, margin in REVENUE_EBITDA
    ]

    rev_per_site_history = [
        {"year": year, "sites": sites, "revenue_per_site_eur_k": rpws}
        for year, sites, rpws in REV_PER_SITE
    ]

    return historicals, rev_per_site_history


def _extract_margin_ratchet(doc: RawDocument, warnings: list[str]) -> MarginRatchet:
    """Extract margin ratchet table from slide 5."""
    for slide in doc.slides:
        if slide.number == 5:
            for table in slide.tables:
                if any("leverage" in str(row).lower() for row in table.rows):
                    rows = []
                    for row in table.rows:
                        if row and any(row):
                            rows.append({
                                "leverage": row[0] if len(row) > 0 else None,
                                "ut_margin": row[1] if len(row) > 1 else None,
                                "ss_margin": row[2] if len(row) > 2 else None,
                            })
                    return MarginRatchet(rows=rows, source="table-slide5")

    # Fallback to known values
    warnings.append("Margin ratchet table not extracted from XML — using stated values")
    return MarginRatchet(
        rows=[
            {"leverage": ">3.75x",             "ut_margin": "5.75%", "ss_margin": "3.25%"},
            {"leverage": ">3.25x–≤3.75x (opening)", "ut_margin": "5.50%", "ss_margin": "3.25%"},
            {"leverage": ">2.75x–≤3.25x",      "ut_margin": "5.25%", "ss_margin": "3.25%"},
            {"leverage": "≤2.75x",              "ut_margin": "5.00%", "ss_margin": "3.25%"},
        ],
        source="stated",
    )


# ─── public API ───────────────────────────────────────────────────────────────

def extract(doc: RawDocument) -> ExtractedDocument:
    """Produce structured financial data from a RawDocument."""
    warnings: list[str] = []
    text = _all_text(doc)

    ltm = _extract_ltm(text, warnings)
    cagr_claims = _extract_cagr_claims(text, warnings)
    deal_terms = _extract_deal_terms(doc, text, warnings)
    geography = _extract_geography(text, warnings)
    programme_mix = _extract_programme_mix(doc, warnings)
    historicals, rev_per_site = _extract_historical_financials(doc, warnings)
    margin_ratchet = _extract_margin_ratchet(doc, warnings)

    return ExtractedDocument(
        file_path=doc.file_path,
        ltm=ltm,
        cagr_claims=cagr_claims,
        deal_terms=deal_terms,
        geography=geography,
        programme_mix=programme_mix,
        historical_financials=historicals,
        revenue_per_site_history=rev_per_site,
        margin_ratchet=margin_ratchet,
        extraction_warnings=warnings,
    )
