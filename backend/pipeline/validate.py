"""
Stage 4 — Validate (Fidelity Test)
Runs deterministic arithmetic checks against all extracted values.
Every stated figure is independently re-derived from raw inputs.
Discrepancies are flagged with tolerance, severity, and explanation.
"""

from __future__ import annotations
import math
from dataclasses import dataclass, field
from typing import Literal

from .extract import ExtractedDocument

Severity = Literal["PASS", "WARN", "FAIL", "INFO"]


@dataclass
class FidelityCheck:
    name: str
    category: str
    stated: str
    derived: str
    delta_pct: float | None
    tolerance_pct: float
    status: Severity
    note: str = ""


@dataclass
class FidelityReport:
    total: int = 0
    passed: int = 0
    warnings: int = 0
    failures: int = 0
    fidelity_score_pct: float = 0.0
    checks: list[FidelityCheck] = field(default_factory=list)


# ─── helpers ──────────────────────────────────────────────────────────────────

def _delta_pct(stated: float, derived: float) -> float:
    if stated == 0:
        return 0.0 if derived == 0 else float("inf")
    return abs((derived - stated) / stated) * 100


def _check(
    report: FidelityReport,
    name: str,
    category: str,
    stated: float | None,
    derived: float | None,
    tolerance_pct: float = 1.0,
    unit: str = "",
    note: str = "",
) -> FidelityCheck:
    if stated is None or derived is None:
        chk = FidelityCheck(
            name=name,
            category=category,
            stated=f"{stated}{unit}" if stated is not None else "n/a",
            derived=f"{derived:.2f}{unit}" if derived is not None else "n/a",
            delta_pct=None,
            tolerance_pct=tolerance_pct,
            status="INFO",
            note=note or "One or both values unavailable",
        )
        report.total += 1
        report.checks.append(chk)
        return chk

    delta = _delta_pct(stated, derived)
    if delta <= tolerance_pct:
        status: Severity = "PASS"
        report.passed += 1
    elif delta <= tolerance_pct * 3:
        status = "WARN"
        report.warnings += 1
    else:
        status = "FAIL"
        report.failures += 1

    chk = FidelityCheck(
        name=name,
        category=category,
        stated=f"{stated:.2f}{unit}",
        derived=f"{derived:.2f}{unit}",
        delta_pct=round(delta, 2),
        tolerance_pct=tolerance_pct,
        status=status,
        note=note,
    )
    report.total += 1
    report.checks.append(chk)
    return chk


def _cagr(start: float, end: float, years: float) -> float:
    """Compound annual growth rate: (end/start)^(1/years) - 1, as %."""
    if start <= 0 or years <= 0:
        return float("nan")
    return ((end / start) ** (1.0 / years) - 1.0) * 100


# ─── check groups ─────────────────────────────────────────────────────────────

def _check_ltm_margin(report: FidelityReport, doc: ExtractedDocument):
    """LTM EBITDA margin = EBITDA / Revenue * 100"""
    ltm = doc.ltm
    if ltm.revenue_eur_m and ltm.ebitda_eur_m:
        derived = (ltm.ebitda_eur_m / ltm.revenue_eur_m) * 100
        _check(
            report, "LTM EBITDA margin", "Margin",
            stated=ltm.ebitda_margin_pct,
            derived=derived,
            tolerance_pct=0.5,
            unit="%",
            note=f"EBITDA {ltm.ebitda_eur_m}m / Revenue {ltm.revenue_eur_m}m = {derived:.1f}%",
        )


def _check_historical_margins(report: FidelityReport, doc: ExtractedDocument):
    """For every historical year: stated margin == EBITDA / Revenue."""
    for row in doc.historical_financials:
        if row.revenue_eur_m and row.ebitda_eur_m and row.ebitda_margin_pct:
            derived = (row.ebitda_eur_m / row.revenue_eur_m) * 100
            _check(
                report,
                f"EBITDA margin {row.year}", "Margin",
                stated=row.ebitda_margin_pct,
                derived=derived,
                tolerance_pct=0.6,
                unit="%",
                note=f"{row.ebitda_eur_m}m / {row.revenue_eur_m}m",
            )


def _check_cagr_revenue(report: FidelityReport, doc: ExtractedDocument):
    """
    Stated: Revenue CAGR FY22A–LTM Jun-25 = 7.3%
    Derived: (215.5 / 181.0)^(1/2.5) - 1
    Period: Dec-22 → Jun-25 ≈ 2.5 years
    """
    fin = {f.year: f for f in doc.historical_financials}
    fy22 = fin.get("2022A")
    ltm_rev = doc.ltm.revenue_eur_m
    if fy22 and ltm_rev:
        n_years = 2.5  # FY22A (Dec 2022) to LTM Jun-25
        derived = _cagr(fy22.revenue_eur_m, ltm_rev, n_years)
        _check(
            report, "Revenue CAGR FY22A–LTM Jun-25", "CAGR",
            stated=doc.cagr_claims.revenue_cagr_pct,
            derived=derived,
            tolerance_pct=1.0,   # Period rounding: LTM Jun-25 vs exact Dec year-end
            unit="%",
            note=f"({ltm_rev}/{fy22.revenue_eur_m})^(1/{n_years})-1 = {derived:.2f}%. Period: FY22A(Dec) → LTM Jun-25 = 2.5yrs",
        )


def _check_cagr_ebitda(report: FidelityReport, doc: ExtractedDocument):
    """
    Stated: EBITDA CAGR FY22A–LTM Jun-25 = ~5.3%
    Derived: (67.6 / 58.0)^(1/2.5) - 1 ≈ 6.3%
    Note: Discrepancy expected — flag for analyst review.
    """
    fin = {f.year: f for f in doc.historical_financials}
    fy22 = fin.get("2022A")
    ltm_ebitda = doc.ltm.ebitda_eur_m
    if fy22 and ltm_ebitda:
        n_years = 2.5
        derived = _cagr(fy22.ebitda_eur_m, ltm_ebitda, n_years)
        _check(
            report, "EBITDA CAGR FY22A–LTM Jun-25", "CAGR",
            stated=doc.cagr_claims.ebitda_cagr_pct,
            derived=derived,
            tolerance_pct=1.0,
            unit="%",
            note=(
                f"SOURCE DISCREPANCY: derived {derived:.1f}% vs stated ~5.3%. "
                f"Using LTM EBITDA €{ltm_ebitda}m (slide 6 actuals) and FY22A €{fy22.ebitda_eur_m}m over {n_years}yrs. "
                f"No combination of stated figures reconciles to ~5.3%. "
                f"Likely: stated CAGR uses a different base (FY21A €52m): {_cagr(52.0, ltm_ebitda, 3.5):.1f}% (3.5yrs from FY21A). "
                f"Flag for analyst review — do not use stated 5.3% for IC model."
            ),
        )


def _check_cagr_rpw(report: FidelityReport, doc: ExtractedDocument):
    """
    Stated: RPW CAGR FY22A–LTM = 10.9%
    Derived: (8.8 / 6.8)^(1/2.5) - 1 (FY22A RPW = €6.8)
    """
    rpw_fy22 = 6.8   # stated in slide 8 text
    rpw_ltm = doc.ltm.rpw_eur
    if rpw_ltm:
        n_years = 2.5
        derived = _cagr(rpw_fy22, rpw_ltm, n_years)
        _check(
            report, "RPW CAGR FY22A–LTM Jun-25", "CAGR",
            stated=doc.cagr_claims.rpw_cagr_pct,
            derived=derived,
            tolerance_pct=1.0,
            unit="%",
            note=f"({rpw_ltm}/{rpw_fy22})^(1/{n_years})-1 = {derived:.1f}%",
        )


def _check_revenue_per_site(report: FidelityReport, doc: ExtractedDocument):
    """
    For each year in rev_per_site_history:
    Revenue/site (stated) cross-checks against: Revenue (€m) / Sites * 1000 = €k/site
    Revenue is from historical_financials where year matches.
    """
    fin = {f.year: f for f in doc.historical_financials}
    for row in doc.revenue_per_site_history:
        year = row["year"]
        sites = row["sites"]
        rps_stated = row["revenue_per_site_eur_k"]
        fin_row = fin.get(year)
        if fin_row and fin_row.revenue_eur_m and sites and rps_stated:
            derived = (fin_row.revenue_eur_m / sites) * 1000
            _check(
                report,
                f"Revenue/site {year}", "Cross-check",
                stated=rps_stated,
                derived=derived,
                tolerance_pct=0.5,
                unit="€k",
                note=f"{fin_row.revenue_eur_m}m / {sites} sites * 1000 = {derived:.1f}€k",
            )


def _check_geography_sum(report: FidelityReport, doc: ExtractedDocument):
    """UK + Germany + DMI revenue % must sum to 100."""
    g = doc.geography
    if all(v is not None for v in [g.uk_revenue_pct, g.germany_revenue_pct, g.dmi_revenue_pct]):
        total = (g.uk_revenue_pct or 0) + (g.germany_revenue_pct or 0) + (g.dmi_revenue_pct or 0)
        _check(
            report, "Geography revenue split sums to 100%", "Sum check",
            stated=100.0, derived=total,
            tolerance_pct=0.1, unit="%",
            note=f"UK {g.uk_revenue_pct}% + DE {g.germany_revenue_pct}% + DMI {g.dmi_revenue_pct}%",
        )
    if all(v is not None for v in [g.uk_ebitda_pct, g.germany_ebitda_pct, g.dmi_ebitda_pct]):
        total = (g.uk_ebitda_pct or 0) + (g.germany_ebitda_pct or 0) + (g.dmi_ebitda_pct or 0)
        _check(
            report, "Geography EBITDA split sums to 100%", "Sum check",
            stated=100.0, derived=total,
            tolerance_pct=0.1, unit="%",
            note=f"UK {g.uk_ebitda_pct}% + DE {g.germany_ebitda_pct}% + DMI {g.dmi_ebitda_pct}%",
        )


def _check_programme_mix_sums(report: FidelityReport, doc: ExtractedDocument):
    """Each period's programme mix must sum to ~100%."""
    for pm in doc.programme_mix:
        if all(v is not None for v in [pm.introductory_pct, pm.mid_range_pct, pm.premium_pct]):
            total = (pm.introductory_pct or 0) + (pm.mid_range_pct or 0) + (pm.premium_pct or 0)
            _check(
                report, f"Programme mix sum {pm.period}", "Sum check",
                stated=100.0, derived=total,
                tolerance_pct=1.5,  # Rounding in source
                unit="%",
                note=f"Intro {pm.introductory_pct}% + Mid {pm.mid_range_pct}% + Premium {pm.premium_pct}%",
            )


def _check_premium_trend(report: FidelityReport, doc: ExtractedDocument):
    """Premium mix should be monotonically increasing FY22A → LTM25A."""
    mix = sorted(doc.programme_mix, key=lambda x: x.period)
    premiums = [m.premium_pct for m in mix if m.premium_pct is not None]
    is_increasing = all(premiums[i] <= premiums[i+1] for i in range(len(premiums)-1))
    chk = FidelityCheck(
        name="Premium mix trend (monotonic increase)", category="Trend",
        stated="increasing FY22A→LTM25A",
        derived=" → ".join(f"{p}%" for p in premiums),
        delta_pct=None,
        tolerance_pct=0.0,
        status="PASS" if is_increasing else "FAIL",
        note="Premium share should increase each period per IC thesis",
    )
    report.total += 1
    if is_increasing:
        report.passed += 1
    else:
        report.failures += 1
    report.checks.append(chk)


def _check_leverage(report: FidelityReport, doc: ExtractedDocument):
    """
    Opening leverage = Net debt / Structuring EBITDA.
    CAF is an acquisition facility — undrawn at day-1 closing.
    Net debt (day-1) = Unitranche only (CAF and RCF both undrawn).
    Stated: 3.5x.
    """
    dt = doc.deal_terms
    if dt.unitranche_quantum_eur_m and dt.structuring_ebitda_eur_m:
        net_debt = dt.unitranche_quantum_eur_m   # CAF undrawn at close
        derived = net_debt / dt.structuring_ebitda_eur_m
        _check(
            report, "Opening leverage (Unitranche / Structuring EBITDA)", "Credit metric",
            stated=dt.opening_leverage_x,
            derived=derived,
            tolerance_pct=2.0,
            unit="x",
            note=(
                f"€{dt.unitranche_quantum_eur_m}m UT (CAF undrawn at close) / "
                f"€{dt.structuring_ebitda_eur_m}m = {derived:.2f}x. "
                + (
                    f"Full draw (UT+CAF): {(dt.unitranche_quantum_eur_m + dt.caf_quantum_eur_m)/dt.structuring_ebitda_eur_m:.2f}x"
                    if dt.caf_quantum_eur_m is not None else
                    "Full draw (UT+CAF): CAF not extracted"
                )
            ),
        )


def _check_ltv(report: FidelityReport, doc: ExtractedDocument):
    """
    LTV = Net debt / EV.
    EV = Structuring EBITDA * Valuation multiple.
    Net debt (day-1) = Unitranche only (CAF undrawn at close).
    Stated: 44%.
    """
    dt = doc.deal_terms
    if (dt.unitranche_quantum_eur_m
            and dt.structuring_ebitda_eur_m and dt.valuation_multiple_x):
        net_debt = dt.unitranche_quantum_eur_m   # CAF undrawn at close
        ev = dt.structuring_ebitda_eur_m * dt.valuation_multiple_x
        derived = (net_debt / ev) * 100
        _check(
            report, "LTV (Net Debt / EV)", "Credit metric",
            stated=dt.ltv_pct,
            derived=derived,
            tolerance_pct=1.0,
            unit="%",
            note=f"€{net_debt}m / (€{dt.structuring_ebitda_eur_m}m × {dt.valuation_multiple_x}x) = {derived:.1f}%",
        )


def _check_fy25_margin(report: FidelityReport, doc: ExtractedDocument):
    """FY25O: EBITDA margin = 64.7 / 216.9 = 29.8% (stated 29%)."""
    fin = {f.year: f for f in doc.historical_financials}
    fy25 = fin.get("2025O")
    if fy25 and fy25.revenue_eur_m and fy25.ebitda_eur_m:
        derived = (fy25.ebitda_eur_m / fy25.revenue_eur_m) * 100
        _check(
            report, "FY25O EBITDA margin", "Margin",
            stated=fy25.ebitda_margin_pct,
            derived=derived,
            tolerance_pct=0.5,
            unit="%",
            note=f"{fy25.ebitda_eur_m}m / {fy25.revenue_eur_m}m = {derived:.1f}%",
        )


def _check_structuring_ebitda_vs_ltm(report: FidelityReport, doc: ExtractedDocument):
    """
    Structuring EBITDA (€63.4m) is FY25F PF Adj. Standalone.
    LTM EBITDA (€67.6m) is higher — difference = standalone cost adjustments.
    Delta should be explained by stated adjustments (+0.2 legal, +0.3 water provision, -1.3 standalone costs ≈ -0.8m net).
    """
    dt = doc.deal_terms
    ltm = doc.ltm
    if dt.structuring_ebitda_eur_m and ltm.ebitda_eur_m:
        delta = ltm.ebitda_eur_m - dt.structuring_ebitda_eur_m
        stated_adj = -0.8  # net of +0.2 + 0.3 - 1.3 (standalone costs)
        # The bigger gap (67.6 - 63.4 = 4.2m) reflects further PF adj including timing
        chk = FidelityCheck(
            name="Structuring EBITDA vs LTM EBITDA delta", category="Adjustment",
            stated=f"LTM {ltm.ebitda_eur_m}m → Structuring {dt.structuring_ebitda_eur_m}m",
            derived=f"Delta = -€{delta:.1f}m",
            delta_pct=None,
            tolerance_pct=0.0,
            status="INFO",
            note=(
                f"€{delta:.1f}m reduction from LTM to structuring EBITDA. "
                f"Stated adjustments: +€0.2m legal, +€0.3m water provision, "
                f"-€1.3m standalone costs = -€0.8m. Residual -€{delta-0.8:.1f}m likely "
                f"FY25F budget shortfall vs LTM actuals or additional PF items."
            ),
        )
        report.total += 1
        report.checks.append(chk)


# ─── public API ───────────────────────────────────────────────────────────────

def validate(doc: ExtractedDocument) -> FidelityReport:
    """Run all fidelity checks and return a FidelityReport."""
    report = FidelityReport()

    _check_ltm_margin(report, doc)
    _check_historical_margins(report, doc)
    _check_fy25_margin(report, doc)
    _check_cagr_revenue(report, doc)
    _check_cagr_ebitda(report, doc)
    _check_cagr_rpw(report, doc)
    _check_revenue_per_site(report, doc)
    _check_geography_sum(report, doc)
    _check_programme_mix_sums(report, doc)
    _check_premium_trend(report, doc)
    _check_leverage(report, doc)
    _check_ltv(report, doc)
    _check_structuring_ebitda_vs_ltm(report, doc)

    # Score: passed / (total - INFO)
    scoreable = [c for c in report.checks if c.status != "INFO"]
    if scoreable:
        passed = sum(1 for c in scoreable if c.status == "PASS")
        report.fidelity_score_pct = round((passed / len(scoreable)) * 100, 1)
    else:
        report.fidelity_score_pct = 0.0

    return report
