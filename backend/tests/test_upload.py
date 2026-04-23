"""
Ares PPTX Ingestion — test suite
Phase 2 (US2): TC-07–TC-10  Remove hardcoded IMO fallbacks
Phase 3 (US1): TC-01–TC-06  POST /api/upload endpoint
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

import pytest
from pptx import Presentation
from pptx.util import Inches

BACKEND_DIR = Path(__file__).parent.parent
PIPELINE_DIR = BACKEND_DIR / "pipeline"
IMO_PPTX = Path("/Volumes/Expansion/ares/docs/IMO Car Wash - Early Read_vDRAFT.pptx")


# ─── helpers ──────────────────────────────────────────────────────────────────

def _make_empty_pptx(path: Path) -> None:
    """Create a minimal PPTX containing no financial data."""
    prs = Presentation()
    slide = prs.slides.add_slide(prs.slide_layouts[5])  # blank layout
    txBox = slide.shapes.add_textbox(Inches(1), Inches(1), Inches(5), Inches(1))
    txBox.text_frame.text = "Sample presentation with no financial tables or figures."
    prs.save(str(path))


# ─── Phase 2: Fallback removal (US2) ─────────────────────────────────────────

class TestTC07_NoHardcodedFallbacks:
    """
    TC-07: Hardcoded IMO scalar fallback values must not appear as direct
    assignments in extract.py (satisfies GOV-02, GOV-03, AR-02).
    """

    def _source(self) -> str:
        return (PIPELINE_DIR / "extract.py").read_text()

    def test_ltm_revenue_not_hardcoded(self):
        assert not re.search(r"\bltm\.\w+\s*=\s*215\.5\b", self._source()), \
            "LTM revenue 215.5 is hardcoded in extract.py — must be removed"

    def test_ltm_ebitda_not_hardcoded(self):
        assert not re.search(r"\bltm\.\w+\s*=\s*67\.6\b", self._source()), \
            "LTM EBITDA 67.6 is hardcoded in extract.py — must be removed"

    def test_rpw_not_hardcoded(self):
        assert not re.search(r"\bltm\.\w+\s*=\s*8\.8\b", self._source()), \
            "RPW 8.8 is hardcoded in extract.py — must be removed"

    def test_sites_not_hardcoded(self):
        assert not re.search(r"\bltm\.sites\s*=\s*720\b", self._source()), \
            "Sites 720 is hardcoded in extract.py — must be removed"


class TestTC08_IMORevenueSurvivesRemoval:
    """
    TC-08: After fallback removal the IMO gold-set still extracts a correct
    non-null LTM revenue figure via regex (GOV-02).
    """

    @pytest.mark.skipif(not IMO_PPTX.exists(), reason="IMO PPTX not present")
    def test_ltm_revenue_non_null(self):
        from pipeline.ingest import ingest
        from pipeline.extract import extract

        raw = ingest(str(IMO_PPTX))
        ext = extract(raw)

        assert ext.ltm.revenue_eur_m is not None, \
            "ltm.revenue_eur_m must be non-null for IMO gold set after fallback removal"
        assert abs(ext.ltm.revenue_eur_m - 215.5) < 0.5, \
            f"Expected ~215.5 m, got {ext.ltm.revenue_eur_m}"

    @pytest.mark.skipif(not IMO_PPTX.exists(), reason="IMO PPTX not present")
    def test_extraction_warnings_always_present(self):
        from pipeline.ingest import ingest
        from pipeline.extract import extract

        raw = ingest(str(IMO_PPTX))
        ext = extract(raw)

        assert isinstance(ext.extraction_warnings, list), \
            "extraction_warnings must be a list (AR-05)"


class TestTC09_EmptyDeckReturnsNullsWithWarnings:
    """
    TC-09: A synthetic PPTX with no financial data must return null for
    unmatched fields and a non-empty warnings list (GOV-02, GOV-03, AR-05).
    """

    def test_null_fields_with_warnings(self, tmp_path):
        from pipeline.ingest import ingest
        from pipeline.extract import extract

        pptx_path = tmp_path / "empty.pptx"
        _make_empty_pptx(pptx_path)

        raw = ingest(str(pptx_path))
        ext = extract(raw)

        assert ext.ltm.revenue_eur_m is None, \
            "Empty deck: ltm.revenue_eur_m must be null (no 'reaching €Xm' found)"
        assert ext.ltm.ebitda_eur_m is None, \
            "Empty deck: ltm.ebitda_eur_m must be null"
        assert ext.ltm.rpw_eur is None, \
            "Empty deck: ltm.rpw_eur must be null"

        assert len(ext.extraction_warnings) > 0, \
            "Empty deck must produce at least one extraction warning"
        for w in ext.extraction_warnings:
            assert isinstance(w, str) and len(w) > 10, \
                f"Warning string too short or wrong type: {w!r}"


class TestTC10_IMOFidelityAfterRemoval:
    """
    TC-10: IMO fidelity_score_pct must remain >= 80 after fallback removal
    (BD4 offline eval target).
    """

    @pytest.mark.skipif(not IMO_PPTX.exists(), reason="IMO PPTX not present")
    def test_fidelity_score_gte_80(self):
        from pipeline.ingest import ingest
        from pipeline.extract import extract
        from pipeline.validate import validate

        raw = ingest(str(IMO_PPTX))
        ext = extract(raw)
        rep = validate(ext)

        assert rep.fidelity_score_pct >= 80, (
            f"Fidelity score {rep.fidelity_score_pct}% is below 80% after fallback removal. "
            f"Checks: {[(c.name, c.status) for c in rep.checks if c.status != 'INFO']}"
        )


# ─── Phase 3: Upload endpoint (US1) — TC-01–TC-06 ────────────────────────────
# These tests are written here to satisfy GOV-04 (test-first).
# They will FAIL until POST /api/upload is implemented in api.py.

@pytest.fixture(scope="module")
def client():
    """FastAPI TestClient — only usable once POST /api/upload exists."""
    from fastapi.testclient import TestClient
    from api import app
    return TestClient(app)


class TestTC01_UploadReturns200:
    """TC-01: POST /api/upload with valid PPTX returns 200."""

    @pytest.mark.skipif(not IMO_PPTX.exists(), reason="IMO PPTX not present")
    def test_valid_pptx_returns_200(self, client):
        with open(IMO_PPTX, "rb") as f:
            resp = client.post(
                "/api/upload",
                files={"file": ("IMO Car Wash.pptx", f, "application/vnd.openxmlformats-officedocument.presentationml.presentation")},
            )
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"


class TestTC02_ResponseShape:
    """TC-02: Response always contains upload_id, meta, data keys."""

    @pytest.mark.skipif(not IMO_PPTX.exists(), reason="IMO PPTX not present")
    def test_response_keys(self, client):
        with open(IMO_PPTX, "rb") as f:
            resp = client.post(
                "/api/upload",
                files={"file": ("IMO Car Wash.pptx", f, "application/vnd.openxmlformats-officedocument.presentationml.presentation")},
            )
        body = resp.json()
        assert "upload_id" in body
        assert "meta" in body
        assert "data" in body


class TestTC03_ExtractionWarningsAlwaysPresent:
    """TC-03: meta.extraction_warnings[] always present even when empty."""

    @pytest.mark.skipif(not IMO_PPTX.exists(), reason="IMO PPTX not present")
    def test_extraction_warnings_present(self, client):
        with open(IMO_PPTX, "rb") as f:
            resp = client.post(
                "/api/upload",
                files={"file": ("IMO Car Wash.pptx", f, "application/vnd.openxmlformats-officedocument.presentationml.presentation")},
            )
        body = resp.json()
        assert "extraction_warnings" in body["meta"], \
            "meta.extraction_warnings must always be present (AR-05)"
        assert isinstance(body["meta"]["extraction_warnings"], list)


class TestTC04_TempFileDeleted:
    """TC-04: Temp file must be deleted from filesystem after upload."""

    @pytest.mark.skipif(not IMO_PPTX.exists(), reason="IMO PPTX not present")
    def test_no_temp_pptx_after_upload(self, client, tmp_path):
        import glob
        with open(IMO_PPTX, "rb") as f:
            client.post(
                "/api/upload",
                files={"file": ("IMO Car Wash.pptx", f, "application/vnd.openxmlformats-officedocument.presentationml.presentation")},
            )
        leftover = glob.glob("/tmp/*.pptx")
        assert len(leftover) == 0, \
            f"Temp PPTX files remain after upload: {leftover} (AR-01)"


class TestTC05_NonPptxReturns422:
    """TC-05: Non-PPTX file upload returns 422 (AR-03)."""

    def test_txt_file_returns_422(self, client, tmp_path):
        fake = tmp_path / "document.txt"
        fake.write_text("not a pptx")
        with open(fake, "rb") as f:
            resp = client.post(
                "/api/upload",
                files={"file": ("document.txt", f, "text/plain")},
            )
        assert resp.status_code == 422, \
            f"Expected 422 for non-PPTX, got {resp.status_code}"


class TestTC06_OversizedFileReturns413:
    """TC-06: File > 50 MB returns 413 (AR-04)."""

    def test_large_file_returns_413(self, client, tmp_path):
        big = tmp_path / "big.pptx"
        big.write_bytes(b"\x00" * (51 * 1024 * 1024))  # 51 MB
        with open(big, "rb") as f:
            resp = client.post(
                "/api/upload",
                files={"file": ("big.pptx", f, "application/vnd.openxmlformats-officedocument.presentationml.presentation")},
            )
        assert resp.status_code == 413, \
            f"Expected 413 for > 50 MB file, got {resp.status_code}"
