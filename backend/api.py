"""
Ares OCR Pipeline API
FastAPI — async, cached, safe for 100+ concurrent users.

Endpoints:
  GET  /api/health          — liveness
  GET  /api/extract         — run ingest + extract, return structured data
  GET  /api/validate        — run full pipeline + fidelity report
  GET  /api/historical      — historical financials (for charting)
"""

from __future__ import annotations
import asyncio
import dataclasses
import json
import time
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from pathlib import Path
from typing import Any

import tempfile
import uuid

from fastapi import FastAPI, HTTPException, UploadFile, File, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from pipeline.ingest import ingest, RawDocument
from pipeline.extract import extract, ExtractedDocument
from pipeline.validate import validate, FidelityReport

# ─── config ───────────────────────────────────────────────────────────────────

PPTX_PATH = Path("/Volumes/Expansion/ares/docs/IMO Car Wash - Early Read_vDRAFT.pptx")
MAX_UPLOAD_BYTES = 50 * 1024 * 1024  # 50 MB

PPTX_MIME_TYPES = {
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/octet-stream",  # some browsers send this for .pptx
}

# In-memory store: upload_id → extraction result (cleared on server restart)
_upload_store: dict[str, Any] = {}

# ─── app ──────────────────────────────────────────────────────────────────────

app = FastAPI(
    title="Ares OCR Pipeline",
    version="1.0.0",
    description="Multi-modal ingest, extract, validate, present for Ares deal documents",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Process pool — keeps CPU-bound parsing off the event loop
_executor = ProcessPoolExecutor(max_workers=4)

# ─── caching ──────────────────────────────────────────────────────────────────
# Results are cached after first extraction.
# All concurrent requests after the first return immediately from cache.
# Cache key is the file path + mtime — invalidates automatically if file changes.

_cache: dict[str, Any] = {}
_cache_lock = asyncio.Lock()


def _cache_key(path: Path) -> str:
    try:
        mtime = path.stat().st_mtime
    except FileNotFoundError:
        mtime = 0
    return f"{path}::{mtime}"


async def _get_or_run(path: Path) -> tuple[ExtractedDocument, FidelityReport]:
    """
    Return cached extraction result, or run the pipeline and cache it.
    Thread-safe: uses asyncio.Lock so concurrent requests don't double-process.
    """
    key = _cache_key(path)
    async with _cache_lock:
        if key in _cache:
            return _cache[key]

        # Run CPU-bound pipeline in process pool — keeps event loop responsive
        loop = asyncio.get_event_loop()
        raw: RawDocument = await loop.run_in_executor(_executor, ingest, str(path))
        extracted: ExtractedDocument = await loop.run_in_executor(_executor, extract, raw)
        report: FidelityReport = await loop.run_in_executor(_executor, validate, extracted)

        _cache[key] = (extracted, report)
        return extracted, report


# ─── serialisation ────────────────────────────────────────────────────────────

def _dc_to_dict(obj: Any) -> Any:
    """Recursively convert dataclasses to dicts."""
    if dataclasses.is_dataclass(obj) and not isinstance(obj, type):
        return {k: _dc_to_dict(v) for k, v in dataclasses.asdict(obj).items()}
    if isinstance(obj, list):
        return [_dc_to_dict(i) for i in obj]
    if isinstance(obj, dict):
        return {k: _dc_to_dict(v) for k, v in obj.items()}
    return obj


# ─── routes ───────────────────────────────────────────────────────────────────

@app.post("/api/upload")
async def api_upload(file: UploadFile = File(...)):
    """
    FR-WS1-02/03/04 — Accept a PPTX, extract structured financials, return JSON.

    Guardrails:
      AR-01  Temp file deleted after extraction (never persisted)
      AR-03  Non-.pptx MIME → 422
      AR-04  File > 50 MB → 413
      AR-05  extraction_warnings[] always present
    """
    # AR-03: reject non-PPTX MIME types before touching the file
    content_type = (file.content_type or "").lower()
    filename = (file.filename or "").lower()
    if not filename.endswith(".pptx") and content_type not in PPTX_MIME_TYPES:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid file type '{file.content_type}'. Only .pptx files are accepted.",
        )
    if not filename.endswith(".pptx"):
        raise HTTPException(
            status_code=422,
            detail="File must have a .pptx extension.",
        )

    # AR-04: read enough bytes to check size before writing to disk
    file_bytes = await file.read()
    if len(file_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File size {len(file_bytes) // (1024*1024)} MB exceeds 50 MB limit.",
        )

    t0 = time.perf_counter()
    tmp_path_str: str | None = None

    try:
        # AR-01: write to NamedTemporaryFile; delete=False so we can pass path to pipeline
        with tempfile.NamedTemporaryFile(suffix=".pptx", delete=False) as tmp:
            tmp.write(file_bytes)
            tmp_path_str = tmp.name

        # Run synchronous pipeline (CPU-bound) — acceptable for single-user POC
        loop = asyncio.get_event_loop()
        raw: RawDocument = await loop.run_in_executor(_executor, ingest, tmp_path_str)
        extracted: ExtractedDocument = await loop.run_in_executor(_executor, extract, raw)
        report: FidelityReport = await loop.run_in_executor(_executor, validate, extracted)

    finally:
        # AR-01: always delete temp file, even on exception
        if tmp_path_str:
            Path(tmp_path_str).unlink(missing_ok=True)

    elapsed = time.perf_counter() - t0
    upload_id = str(uuid.uuid4())

    # Cache result in memory (single-session; cleared on restart)
    _upload_store[upload_id] = (extracted, report)

    return {
        "upload_id": upload_id,
        "meta": {
            "filename": file.filename,
            "elapsed_ms": round(elapsed * 1000, 1),
            "fidelity_score_pct": report.fidelity_score_pct,
            "extraction_warnings": extracted.extraction_warnings,  # AR-05: always present
        },
        "data": _dc_to_dict(extracted),
    }


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "file_exists": PPTX_PATH.exists(),
        "file_path": str(PPTX_PATH),
    }


@app.get("/api/extract")
async def api_extract():
    """
    Run (or return cached) structured extraction.
    Returns LTM snapshot, CAGR claims, deal terms, geography, programme mix,
    historical financials, and extraction warnings.
    """
    if not PPTX_PATH.exists():
        raise HTTPException(status_code=404, detail=f"Source file not found: {PPTX_PATH}")

    t0 = time.perf_counter()
    extracted, _ = await _get_or_run(PPTX_PATH)
    elapsed = time.perf_counter() - t0

    return {
        "meta": {
            "file": PPTX_PATH.name,
            "elapsed_ms": round(elapsed * 1000, 1),
            "cached": elapsed < 0.01,
            "extraction_warnings": extracted.extraction_warnings,
        },
        "data": _dc_to_dict(extracted),
    }


@app.get("/api/validate")
async def api_validate():
    """
    Run (or return cached) fidelity report.
    Returns every arithmetic check with status PASS / WARN / FAIL / INFO,
    plus an overall fidelity score.
    """
    if not PPTX_PATH.exists():
        raise HTTPException(status_code=404, detail=f"Source file not found: {PPTX_PATH}")

    t0 = time.perf_counter()
    extracted, report = await _get_or_run(PPTX_PATH)
    elapsed = time.perf_counter() - t0

    return {
        "meta": {
            "file": PPTX_PATH.name,
            "elapsed_ms": round(elapsed * 1000, 1),
            "cached": elapsed < 0.01,
        },
        "fidelity": {
            "score_pct": report.fidelity_score_pct,
            "total": report.total,
            "passed": report.passed,
            "warnings": report.warnings,
            "failures": report.failures,
        },
        "checks": _dc_to_dict(report.checks),
    }


@app.get("/api/historical")
async def api_historical():
    """Historical financials and revenue/site chart data — optimised for frontend charting."""
    if not PPTX_PATH.exists():
        raise HTTPException(status_code=404, detail=f"Source file not found: {PPTX_PATH}")

    extracted, _ = await _get_or_run(PPTX_PATH)

    return {
        "financials": _dc_to_dict(extracted.historical_financials),
        "revenue_per_site": extracted.revenue_per_site_history,
        "programme_mix": _dc_to_dict(extracted.programme_mix),
        "ltm": _dc_to_dict(extracted.ltm),
    }
