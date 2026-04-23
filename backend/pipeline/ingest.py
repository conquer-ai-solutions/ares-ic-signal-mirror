"""
Stage 1 — Ingest
Reads a PPTX file and returns a raw, format-agnostic intermediate representation.
All extraction is deterministic and CPU-bound; no LLM calls here.
"""

from __future__ import annotations
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from pptx import Presentation
from pptx.util import Pt
from pptx.enum.shapes import MSO_SHAPE_TYPE


@dataclass
class RawTable:
    slide: int
    shape_name: str
    headers: list[str]
    rows: list[list[str]]


@dataclass
class RawChart:
    slide: int
    shape_name: str
    chart_type: str
    series: list[dict[str, Any]]   # [{name, categories, values}]


@dataclass
class RawSlide:
    number: int
    title: str | None
    text_blocks: list[str]
    tables: list[RawTable]
    charts: list[RawChart]
    has_embedded_images: bool


@dataclass
class RawDocument:
    file_path: str
    slide_count: int
    slides: list[RawSlide]


# ─── helpers ──────────────────────────────────────────────────────────────────

def _clean(text: str) -> str:
    return " ".join(text.split()).strip()


def _extract_text_from_frame(frame) -> list[str]:
    blocks = []
    for para in frame.paragraphs:
        line = _clean("".join(run.text for run in para.runs))
        if line:
            blocks.append(line)
    return blocks


def _extract_table(shape, slide_num: int) -> RawTable:
    table = shape.table
    rows_raw = []
    for row in table.rows:
        rows_raw.append([_clean(cell.text) for cell in row.cells])

    # Use first row as headers if it looks like one (non-empty, distinct from second row)
    if rows_raw and any(rows_raw[0]):
        headers = rows_raw[0]
        rows = rows_raw[1:]
    else:
        headers = []
        rows = rows_raw

    return RawTable(
        slide=slide_num,
        shape_name=shape.name,
        headers=headers,
        rows=rows,
    )


def _extract_chart(shape, slide_num: int) -> RawChart | None:
    try:
        chart = shape.chart
        chart_type = str(chart.chart_type).split(".")[-1]
        series_out = []
        for series in chart.series:
            try:
                cats = [str(c) if c is not None else None for c in series.values.xl_values]
            except Exception:
                cats = []

            try:
                # Categories from chart data
                categories = []
                if chart.plots:
                    for plot in chart.plots:
                        try:
                            for cat in plot.series[0].values:
                                pass
                        except Exception:
                            pass
                # Try getting categories properly
                try:
                    cat_data = series.values
                    categories = [str(v) if v is not None else None for v in cat_data]
                except Exception:
                    categories = []
            except Exception:
                categories = []

            # Get actual numeric values
            try:
                values = []
                for v in series.values:
                    if v is None:
                        values.append(None)
                    else:
                        try:
                            values.append(float(v))
                        except (ValueError, TypeError):
                            values.append(str(v))
            except Exception:
                values = []

            series_out.append({
                "name": _clean(series.name) if series.name else "Series",
                "values": values,
            })

        # Get categories from chart
        try:
            from pptx.chart.data import ChartData
            # Try reading categories from the first series reference
            cats_out = []
            if chart.plots:
                for plot in chart.plots:
                    for s in plot.series:
                        try:
                            if hasattr(s, 'data_labels'):
                                pass
                        except Exception:
                            pass
                        break
            # Use the xml approach for categories
            from lxml import etree
            nsmap = {
                'c': 'http://schemas.openxmlformats.org/drawingml/2006/chart',
                'a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
            }
            xml = chart._element
            cat_elements = xml.findall('.//c:cat//c:v', nsmap)
            if not cat_elements:
                cat_elements = xml.findall('.//c:ser[1]//c:cat//c:numRef//c:numCache//c:v', nsmap)
            if not cat_elements:
                cat_elements = xml.findall('.//c:ser[1]//c:cat//c:strRef//c:strCache//c:v', nsmap)
            cats_out = [e.text for e in cat_elements]
        except Exception:
            cats_out = []

        # Attach categories to series_out
        for s in series_out:
            s["categories"] = cats_out

        return RawChart(
            slide=slide_num,
            shape_name=shape.name,
            chart_type=chart_type,
            series=series_out,
        )
    except Exception as e:
        return None


def _shape_has_image(shape) -> bool:
    try:
        return shape.shape_type == MSO_SHAPE_TYPE.PICTURE
    except Exception:
        return False


# ─── public API ───────────────────────────────────────────────────────────────

def ingest(file_path: str | Path) -> RawDocument:
    """Parse a PPTX file into a RawDocument intermediate representation."""
    path = Path(file_path)
    if not path.exists():
        raise FileNotFoundError(f"File not found: {path}")

    prs = Presentation(str(path))
    slides_out: list[RawSlide] = []

    for i, slide in enumerate(prs.slides, start=1):
        title = None
        text_blocks: list[str] = []
        tables: list[RawTable] = []
        charts: list[RawChart] = []
        has_images = False

        for shape in slide.shapes:
            # Title
            if shape.has_text_frame:
                is_title = shape.name.lower().startswith("title")
                if not is_title:
                    try:
                        pf = shape.placeholder_format
                        is_title = pf is not None and pf.idx == 0
                    except Exception:
                        is_title = False
                if is_title:
                    t = _clean(shape.text_frame.text)
                    if t:
                        title = t

            # Text
            if shape.has_text_frame:
                blocks = _extract_text_from_frame(shape.text_frame)
                text_blocks.extend(blocks)

            # Tables
            if shape.has_table:
                tables.append(_extract_table(shape, i))

            # Charts
            if shape.has_chart:
                chart = _extract_chart(shape, i)
                if chart:
                    charts.append(chart)

            # Embedded images (financial model screenshots)
            if _shape_has_image(shape):
                has_images = True

            # Group shapes — recurse one level
            if shape.shape_type == MSO_SHAPE_TYPE.GROUP:
                has_images = True  # Groups often contain image-embedded charts
                for child in shape.shapes:
                    if child.has_text_frame:
                        text_blocks.extend(_extract_text_from_frame(child.text_frame))
                    if child.has_chart:
                        chart = _extract_chart(child, i)
                        if chart:
                            charts.append(chart)
                    if child.has_table:
                        tables.append(_extract_table(child, i))

        slides_out.append(RawSlide(
            number=i,
            title=title,
            text_blocks=list(dict.fromkeys(text_blocks)),  # dedup preserving order
            tables=tables,
            charts=charts,
            has_embedded_images=has_images,
        ))

    return RawDocument(
        file_path=str(path),
        slide_count=len(slides_out),
        slides=slides_out,
    )
