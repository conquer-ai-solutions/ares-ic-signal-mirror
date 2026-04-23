#!/usr/bin/env python3
"""
Full content extraction from PPTX file.
Dumps every slide, shape, text frame, table, and chart reference.
"""

import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.shapes import MSO_SHAPE_TYPE
import traceback

PPTX_PATH = "/Volumes/Expansion/ares/docs/IMO Car Wash - Early Read_vDRAFT.pptx"

def safe_str(val):
    try:
        return str(val) if val is not None else ""
    except Exception:
        return "<unreadable>"

def extract_table(table, indent="    "):
    lines = []
    for row_idx, row in enumerate(table.rows):
        cells = []
        for cell in row.cells:
            cell_text = cell.text.strip().replace("\n", " | ")
            cells.append(cell_text)
        lines.append(f"{indent}Row {row_idx}: {' || '.join(cells)}")
    return lines

def extract_text_frame(tf, indent="    "):
    lines = []
    for para_idx, para in enumerate(tf.paragraphs):
        runs_text = []
        for run in para.runs:
            if run.text:
                runs_text.append(run.text)
        full_para = "".join(runs_text)
        if full_para.strip() or para.text.strip():
            # Use para.text as fallback (catches text not in explicit runs)
            display = para.text if para.text.strip() else full_para
            lines.append(f"{indent}Para[{para_idx}]: {display}")
    return lines

def extract_chart(chart, indent="    "):
    lines = []
    try:
        lines.append(f"{indent}Chart type: {chart.chart_type}")
        lines.append(f"{indent}Has title: {chart.has_title}")
        if chart.has_title:
            lines.append(f"{indent}Chart title: {chart.chart_title.text_frame.text}")
        for series_idx, series in enumerate(chart.series):
            lines.append(f"{indent}  Series[{series_idx}]: name={safe_str(series.name)}")
            try:
                values = [safe_str(v) for v in series.values]
                lines.append(f"{indent}    Values: {values}")
            except Exception as e:
                lines.append(f"{indent}    Values: <error reading: {e}>")
            try:
                # Try to get category labels
                cats = chart.plots[0].series[series_idx] if series_idx < len(chart.plots[0].series) else None
            except Exception:
                pass
        # Try to extract category axis labels
        try:
            plot = chart.plots[0]
            cats = plot.series[0]
            # Category labels from XML
            from pptx.oxml.ns import qn
            xVals = chart._element.findall('.//' + qn('c:cat'))
            if not xVals:
                xVals = chart._element.findall('.//' + qn('c:xVal'))
            for xv in xVals:
                refs = xv.findall('.//' + qn('c:v'))
                if refs:
                    cat_labels = [r.text for r in refs]
                    lines.append(f"{indent}  Category labels: {cat_labels}")
                    break
        except Exception:
            pass
    except Exception as e:
        lines.append(f"{indent}<chart extraction error: {e}>")
    return lines

def process_shape(shape, slide_num, shape_idx):
    lines = []
    shape_name = safe_str(shape.name)
    shape_type = safe_str(shape.shape_type)

    lines.append(f"  Shape[{shape_idx}]: name='{shape_name}' type={shape_type}")

    # Text frame
    if shape.has_text_frame:
        tf = shape.text_frame
        full_text = tf.text.strip()
        if full_text:
            lines.append(f"    [TextFrame] full_text: {full_text}")
        tf_lines = extract_text_frame(tf, indent="    ")
        lines.extend(tf_lines)

    # Table
    if shape.has_table:
        lines.append(f"    [Table] {len(shape.table.rows)} rows x {len(shape.table.columns)} cols")
        table_lines = extract_table(shape.table, indent="      ")
        lines.extend(table_lines)

    # Chart
    if shape.has_chart:
        lines.append(f"    [Chart]")
        chart_lines = extract_chart(shape.chart, indent="      ")
        lines.extend(chart_lines)

    # Group shapes — recurse
    try:
        if shape.shape_type == MSO_SHAPE_TYPE.GROUP:
            lines.append(f"    [Group shape — iterating children]")
            for child_idx, child in enumerate(shape.shapes):
                child_lines = process_shape(child, slide_num, f"{shape_idx}.{child_idx}")
                lines.extend(["  " + l for l in child_lines])
    except Exception as e:
        lines.append(f"    <group iteration error: {e}>")

    return lines

def main():
    print(f"Loading: {PPTX_PATH}")
    print("=" * 80)

    try:
        prs = Presentation(PPTX_PATH)
    except Exception as e:
        print(f"FATAL: Could not open presentation: {e}")
        traceback.print_exc()
        sys.exit(1)

    print(f"Total slides: {len(prs.slides)}")
    print(f"Slide width:  {prs.slide_width.inches:.2f} inches")
    print(f"Slide height: {prs.slide_height.inches:.2f} inches")
    print("=" * 80)

    for slide_num, slide in enumerate(prs.slides, start=1):
        print(f"\n{'=' * 80}")
        print(f"SLIDE {slide_num}")
        print(f"{'=' * 80}")

        # Slide layout name
        try:
            layout_name = slide.slide_layout.name
        except Exception:
            layout_name = "<unknown>"
        print(f"  Layout: {layout_name}")

        # Slide notes
        try:
            notes = slide.notes_slide.notes_text_frame.text.strip()
            if notes:
                print(f"  [NOTES]: {notes}")
        except Exception:
            pass

        print(f"  Shapes on slide: {len(slide.shapes)}")

        for shape_idx, shape in enumerate(slide.shapes):
            try:
                shape_lines = process_shape(shape, slide_num, shape_idx)
                for line in shape_lines:
                    print(line)
            except Exception as e:
                print(f"  Shape[{shape_idx}]: <ERROR processing shape: {e}>")
                traceback.print_exc()

    print(f"\n{'=' * 80}")
    print("EXTRACTION COMPLETE")
    print(f"{'=' * 80}")

if __name__ == "__main__":
    main()
