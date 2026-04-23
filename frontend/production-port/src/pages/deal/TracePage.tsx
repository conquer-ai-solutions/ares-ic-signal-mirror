/**
 * TracePage — Extraction Reasoning Trace
 * Shows the full audit log: regex patterns, match status, extracted values,
 * bps mathematics, fidelity score, and all warnings.
 */
import { useParams } from 'react-router-dom'
import { CheckCircle2, AlertTriangle, BarChart2, Clock, FileText, Hash } from 'lucide-react'
import { useDeals } from '../../context/DealsContext'
import type { UploadData } from '../../context/UploadContext'

type FieldStatus = 'extracted' | 'warned' | 'chart-only'

interface FieldRow {
  label: string
  field: string
  pattern: string
  fallback?: string
  rawValue: number | null
  displayValue: string
  status: FieldStatus
  math?: string
  note?: string
}

function statusOf(value: number | null, chartOnly = false): FieldStatus {
  if (chartOnly) return 'chart-only'
  return value !== null ? 'extracted' : 'warned'
}
function fmt(value: number | null, suffix = ''): string {
  if (value === null) return '—'
  return `${value}${suffix}`
}

function StatusIcon({ status }: { status: FieldStatus }) {
  if (status === 'extracted') return <CheckCircle2 size={13} />
  if (status === 'warned')    return <AlertTriangle size={13} />
  return <BarChart2 size={13} />
}

function rowClass(status: FieldStatus) {
  if (status === 'extracted') return 'is-extracted'
  if (status === 'warned')    return 'is-warned'
  return 'is-chart'
}

function buildRows(d: UploadData['data']): { ltm: FieldRow[]; cagr: FieldRow[]; terms: FieldRow[] } {
  const ltm = d.ltm, cagr = d.cagr_claims, terms = d.deal_terms

  const ltmRows: FieldRow[] = [
    { label: 'LTM Revenue', field: 'ltm.revenue_eur_m',
      pattern: '/reaching\\s*€([\\d.]+)m/i',
      fallback: '/(?:increased|grew)\\s+to\\s*€([\\d.]+)m/i',
      rawValue: ltm.revenue_eur_m, displayValue: fmt(ltm.revenue_eur_m, 'm'),
      status: statusOf(ltm.revenue_eur_m) },
    { label: 'LTM EBITDA', field: 'ltm.ebitda_eur_m',
      pattern: 'n/a — value in chart image only (slide 6/13)',
      rawValue: null, displayValue: '—', status: 'chart-only',
      note: 'Embedded chart; DrawingML <a:t> nodes contain no numeric text for this field.' },
    { label: 'LTM EBITDA Margin', field: 'ltm.ebitda_margin_pct',
      pattern: 'derived from ebitda_eur_m ÷ revenue_eur_m × 100',
      rawValue: null, displayValue: '—', status: 'chart-only',
      note: 'Cannot derive without EBITDA — set to null per GOV-03.' },
    { label: 'Gross Margin', field: 'ltm.gross_margin_pct',
      pattern: '/gross\\s+margin\\s+of\\s+~?([\\d.]+)%/i',
      rawValue: ltm.gross_margin_pct, displayValue: fmt(ltm.gross_margin_pct, '%'),
      status: statusOf(ltm.gross_margin_pct) },
    { label: 'RPW (€/wash)', field: 'ltm.rpw_eur',
      pattern: '/RPW[^.]*?to\\s*€([\\d.]+)\\s+per\\s+wash/i',
      fallback: '/to\\s*€([\\d.]+)\\s*\\(LTM\\s+Jun/i',
      rawValue: ltm.rpw_eur, displayValue: ltm.rpw_eur != null ? `€${ltm.rpw_eur}` : '—',
      status: statusOf(ltm.rpw_eur),
      note: 'RPW = Revenue Per Wash. Null for FM businesses — expected.' },
    { label: 'Site Count', field: 'ltm.sites',
      pattern: '/(\\d+)\\s+sites?\\s+across/i',
      rawValue: ltm.sites, displayValue: ltm.sites != null ? `${ltm.sites} sites` : '—',
      status: statusOf(ltm.sites) },
  ]

  const cagrRows: FieldRow[] = [
    { label: 'Revenue CAGR', field: 'cagr_claims.revenue_cagr_pct',
      pattern: '/[Rr]evenue.*?[+]?([\\d.]+)%\\s*CAGR\\s*\\(?FY\\d+[A-Z]?[-–]LTM[^)]*/i',
      rawValue: cagr.revenue_cagr_pct,
      displayValue: cagr.revenue_cagr_pct != null ? `+${cagr.revenue_cagr_pct}% (${cagr.revenue_cagr_period ?? ''})` : '—',
      status: statusOf(cagr.revenue_cagr_pct) },
    { label: 'EBITDA CAGR', field: 'cagr_claims.ebitda_cagr_pct',
      pattern: 'n/a — value in chart image only',
      rawValue: null, displayValue: '—', status: 'chart-only',
      note: 'Embedded chart; no text form available.' },
    { label: 'RPW CAGR', field: 'cagr_claims.rpw_cagr_pct',
      pattern: '/RPW[^.]*?(\\d{1,2}\\.\\d)%\\s*CAGR/i',
      fallback: '/(\\d{1,2}\\.\\d)%\\s*CAGR\\s+(?:in\\s+)?RPW/i',
      rawValue: cagr.rpw_cagr_pct, displayValue: fmt(cagr.rpw_cagr_pct, '%'),
      status: statusOf(cagr.rpw_cagr_pct),
      note: 'Fallback pattern used when RPW CAGR follows rather than precedes the figure.' },
    { label: 'Revenue / Site CAGR', field: 'cagr_claims.revenue_per_site_cagr_pct',
      pattern: '/revenue\\s+per\\s+site\\s+by\\s+\\+?([\\d.]+)%\\s+CAGR/i',
      fallback: '/revenue[\\s/]+site.*?([\\d.]+)%\\s*CAGR/i',
      rawValue: cagr.revenue_per_site_cagr_pct, displayValue: fmt(cagr.revenue_per_site_cagr_pct, '%'),
      status: statusOf(cagr.revenue_per_site_cagr_pct) },
  ]

  const termsRows: FieldRow[] = [
    { label: 'Unitranche Quantum', field: 'deal_terms.unitranche_quantum_eur_m',
      pattern: '/€([\\d.]+)m\\s+Unitranche/i',
      rawValue: terms.unitranche_quantum_eur_m, displayValue: fmt(terms.unitranche_quantum_eur_m, 'm'),
      status: statusOf(terms.unitranche_quantum_eur_m) },
    { label: 'CAF Quantum', field: 'deal_terms.caf_quantum_eur_m',
      pattern: '/€\\[?([\\d.]+)\\]?m\\s*CAF/i',
      rawValue: terms.caf_quantum_eur_m, displayValue: fmt(terms.caf_quantum_eur_m, 'm'),
      status: statusOf(terms.caf_quantum_eur_m),
      note: 'Square brackets in source indicate indicative amount.' },
    { label: 'RCF Quantum', field: 'deal_terms.rcf_quantum_eur_m',
      pattern: '/€([\\d.]+)m\\s+(?:SS\\s+)?RCF/i',
      rawValue: terms.rcf_quantum_eur_m, displayValue: fmt(terms.rcf_quantum_eur_m, 'm'),
      status: statusOf(terms.rcf_quantum_eur_m) },
    { label: 'Margin (bps)', field: 'deal_terms.unitranche_margin_bps',
      pattern: '/EURIBOR\\s*\\+\\s*([\\d.]+)%/i',
      rawValue: terms.unitranche_margin_bps,
      displayValue: terms.unitranche_margin_bps != null ? `${terms.unitranche_margin_bps} bps` : '—',
      status: statusOf(terms.unitranche_margin_bps),
      math: terms.unitranche_margin_bps != null
        ? `${(terms.unitranche_margin_bps / 100).toFixed(2)}% × 100 = ${terms.unitranche_margin_bps} bps`
        : undefined },
    { label: 'Floor (bps)', field: 'deal_terms.floor_bps',
      pattern: '/\\(([\\d.]+)%\\s+floor\\)/i',
      rawValue: terms.floor_bps,
      displayValue: terms.floor_bps != null ? `${terms.floor_bps} bps` : '—',
      status: statusOf(terms.floor_bps),
      math: terms.floor_bps != null
        ? `${(terms.floor_bps / 100).toFixed(2)}% × 100 = ${terms.floor_bps} bps`
        : undefined },
    { label: 'Upfront Fee', field: 'deal_terms.upfront_fee_pct',
      pattern: '/([\\d.]+)%\\s+(?:fees|upfront)/i',
      rawValue: terms.upfront_fee_pct, displayValue: fmt(terms.upfront_fee_pct, '%'),
      status: statusOf(terms.upfront_fee_pct) },
    { label: 'Tenor', field: 'deal_terms.tenor_years',
      pattern: '/(\\d+(?:\\.\\d+)?)-year\\s+tenor/i',
      rawValue: terms.tenor_years,
      displayValue: terms.tenor_years != null ? `${terms.tenor_years} years` : '—',
      status: statusOf(terms.tenor_years) },
    { label: 'Opening Leverage', field: 'deal_terms.opening_leverage_x',
      pattern: '/Opening\\s+at\\s+([\\d.]+)x/i',
      fallback: '/([\\d.]+)x\\s+opening\\s+(?:net\\s+)?leverage/i',
      rawValue: terms.opening_leverage_x, displayValue: fmt(terms.opening_leverage_x, 'x'),
      status: statusOf(terms.opening_leverage_x) },
    { label: 'Structuring EBITDA', field: 'deal_terms.structuring_ebitda_eur_m',
      pattern: '/Structuring\\s+EBITDA[:\\s]+€?([\\d.]+)m/i',
      rawValue: terms.structuring_ebitda_eur_m, displayValue: fmt(terms.structuring_ebitda_eur_m, 'm'),
      status: statusOf(terms.structuring_ebitda_eur_m),
      math: (terms.opening_leverage_x != null && terms.structuring_ebitda_eur_m != null &&
             terms.unitranche_quantum_eur_m != null)
        ? `Verify: €${terms.unitranche_quantum_eur_m}m ÷ €${terms.structuring_ebitda_eur_m}m = ${(terms.unitranche_quantum_eur_m / terms.structuring_ebitda_eur_m).toFixed(1)}x (vs stated ${terms.opening_leverage_x}x)`
        : undefined },
    { label: 'LTV', field: 'deal_terms.ltv_pct',
      pattern: '/LTV\\s+of\\s+([\\d.]+)%/i',
      rawValue: terms.ltv_pct, displayValue: fmt(terms.ltv_pct, '%'),
      status: statusOf(terms.ltv_pct) },
    { label: 'Valuation Multiple', field: 'deal_terms.valuation_multiple_x',
      pattern: '/valuation\\s+of\\s+([\\d.]+)x/i',
      fallback: '/at\\s+([\\d.]+)x\\s+valuation/i',
      rawValue: terms.valuation_multiple_x, displayValue: fmt(terms.valuation_multiple_x, 'x'),
      status: statusOf(terms.valuation_multiple_x),
      math: (terms.structuring_ebitda_eur_m != null && terms.valuation_multiple_x != null)
        ? `EV = €${terms.structuring_ebitda_eur_m}m × ${terms.valuation_multiple_x}x = €${(terms.structuring_ebitda_eur_m * terms.valuation_multiple_x).toFixed(0)}m`
        : undefined },
  ]

  return { ltm: ltmRows, cagr: cagrRows, terms: termsRows }
}

function SectionTable({ title, rows }: { title: string; rows: FieldRow[] }) {
  const extracted = rows.filter(r => r.status === 'extracted').length
  const total = rows.filter(r => r.status !== 'chart-only').length
  return (
    <div className="ares-trace-section">
      <div className="ares-trace-section__head">
        <h3 className="ares-trace-section__title">{title}</h3>
        <span className="ares-trace-section__count">{extracted}/{total} text fields extracted</span>
      </div>
      <div className="ares-trace-table-wrap">
        <table className="ares-trace-table">
          <thead>
            <tr>
              <th style={{ width: 170 }}>Field</th>
              <th>Regex Pattern</th>
              <th style={{ width: 150 }}>Extracted Value</th>
              <th style={{ width: 100 }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.field} className={rowClass(row.status)}>
                <td>
                  <div className="ares-trace-table__field-name">{row.label}</div>
                  <div className="ares-trace-table__field-key">{row.field}</div>
                </td>
                <td>
                  <div className="ares-trace-table__pattern">{row.pattern}</div>
                  {row.fallback && (
                    <div className="ares-trace-table__fallback">↳ fallback: {row.fallback}</div>
                  )}
                  {row.note && <div className="ares-trace-table__note">{row.note}</div>}
                  {row.math && <div className="ares-trace-table__math">{row.math}</div>}
                </td>
                <td><span className="ares-trace-table__value">{row.displayValue}</span></td>
                <td>
                  <span className={`ares-trace-status ares-trace-status--${row.status}`}>
                    <StatusIcon status={row.status} />
                    {row.status === 'extracted' ? 'Extracted' :
                     row.status === 'warned'    ? 'Warning'   : 'Chart only'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function FidelityBar({ extracted, total }: { extracted: number; total: number }) {
  const pct = total > 0 ? Math.round((extracted / total) * 100) : 0
  const tone = pct >= 90 ? 'strong' : pct >= 70 ? 'warn' : 'risk'
  return (
    <div className="ares-fidelity">
      <div className="ares-fidelity__track">
        <div className={`ares-fidelity__fill ares-fidelity__fill--${tone}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="ares-fidelity__val">{pct}%</span>
    </div>
  )
}

export default function TracePage() {
  const { id }            = useParams()
  const { getDealUpload } = useDeals()
  const uploadData        = getDealUpload(id ?? '')

  if (!uploadData) {
    return (
      <div className="ares-page" style={{ alignItems: 'center', justifyContent: 'center',
                                           textAlign: 'center', minHeight: 256 }}>
        <FileText size={40} style={{ color: 'var(--border-strong)', marginBottom: 10 }} />
        <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-faint)', margin: 0 }}>
          No IC pack uploaded yet
        </p>
        <p style={{ fontSize: 11.5, color: 'var(--text-faint)', marginTop: 4 }}>
          Upload a .pptx from the Deals page to see the full extraction trace.
        </p>
      </div>
    )
  }

  const { meta, data } = uploadData
  const { ltm, cagr, terms } = buildRows(data)
  const allRows = [...ltm, ...cagr, ...terms]
  const textRows = allRows.filter(r => r.status !== 'chart-only')
  const extractedN = textRows.filter(r => r.status === 'extracted').length
  const warnedN    = textRows.filter(r => r.status === 'warned').length
  const chartOnlyN = allRows.filter(r => r.status === 'chart-only').length
  const warnings   = data.extraction_warnings

  const metaItems = [
    { icon: FileText,    lbl: 'File',          val: meta.filename },
    { icon: Clock,       lbl: 'Pipeline time', val: `${meta.elapsed_ms} ms` },
    { icon: Hash,        lbl: 'Fields',        val: `${extractedN} extracted · ${warnedN} warned · ${chartOnlyN} chart-only` },
    { icon: CheckCircle2,lbl: 'Text fidelity', val: `${extractedN}/${textRows.length} textual fields` },
  ]

  const pipeline = [
    { step: '1', lbl: 'ArrayBuffer read', detail: 'file.arrayBuffer()' },
    { step: '2', lbl: 'ZIP parse',        detail: 'DataView + EOCD scan' },
    { step: '3', lbl: 'DEFLATE inflate',  detail: 'DecompressionStream' },
    { step: '4', lbl: 'XML parse',        detail: 'DOMParser + <a:t>' },
    { step: '5', lbl: 'Text concat',      detail: 'All slides joined' },
    { step: '6', lbl: 'Regex extract',    detail: '18 patterns' },
  ]

  return (
    <div className="ares-page" style={{ maxWidth: 1100 }}>
      <div className="ares-trace-head">
        <div className="ares-trace-head__title-row">
          <div>
            <h2 className="ares-page__title" style={{ fontSize: 15 }}>Extraction Reasoning Trace</h2>
            <p className="ares-page__subtitle">Browser-native PPTX ingestion · Zero LLM · Regex-only pipeline</p>
          </div>
          <span className="ares-trace-id">{uploadData.upload_id}</span>
        </div>
        <div className="ares-trace-meta">
          {metaItems.map(({ icon: Icon, lbl, val }) => (
            <div key={lbl} className="ares-trace-meta__item">
              <Icon size={14} className="ares-trace-meta__icon" />
              <div style={{ minWidth: 0 }}>
                <div className="ares-trace-meta__lbl">{lbl}</div>
                <div className="ares-trace-meta__val" style={{ overflow: 'hidden',
                                                                textOverflow: 'ellipsis',
                                                                maxWidth: 160,
                                                                whiteSpace: 'nowrap' }}
                     title={String(val)}>
                  {val}
                </div>
              </div>
            </div>
          ))}
        </div>
        <FidelityBar extracted={extractedN} total={textRows.length} />
      </div>

      <div className="ares-pipeline">
        <div style={{ marginBottom: 10 }}>
          <span className="ares-trace-section__title" style={{ margin: 0 }}>Pipeline Steps</span>
        </div>
        <div className="ares-pipeline__steps">
          {pipeline.map((s, i) => (
            <>
              <div key={s.step} className="ares-pipeline__step">
                <div className="ares-pipeline__num">{s.step}</div>
                <div className="ares-pipeline__lbl">{s.lbl}</div>
                <div className="ares-pipeline__detail">{s.detail}</div>
              </div>
              {i < pipeline.length - 1 && <div key={`arrow-${i}`} className="ares-pipeline__arrow" />}
            </>
          ))}
        </div>
      </div>

      <SectionTable title="LTM Snapshot" rows={ltm} />
      <SectionTable title="CAGR Claims" rows={cagr} />
      <SectionTable title="Deal Terms" rows={terms} />

      <div>
        <div className="ares-trace-section__head">
          <h3 className="ares-trace-section__title">Extraction Warnings ({warnings.length})</h3>
          {warnedN === 0 && (
            <span className="ares-trace-section__count" style={{ color: 'var(--strong)' }}>
              All textual fields extracted
            </span>
          )}
        </div>
        {warnings.length === 0 ? (
          <div style={{
            background: 'var(--strong-soft)', border: '1px solid var(--strong)',
            borderRadius: 'var(--radius)', padding: '10px 14px',
            fontSize: 12, color: 'var(--strong)',
          }}>
            No warnings — all extractable fields matched their patterns.
          </div>
        ) : (
          <div className="ares-warn-list">
            {warnings.map((w, i) => (
              <div key={i} className="ares-warn-list__item">
                <AlertTriangle size={12} className="ares-warn-list__icon" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="ares-gov-note">
        <strong>GOV-03</strong> — The pipeline returns <code>null</code> with an explicit warning for any
        field it cannot extract with confidence. A null is always preferred over a plausible-but-wrong
        number. Fields marked <span style={{ color: 'var(--warn)', fontWeight: 500 }}>chart-only</span> are
        embedded in slide image/chart XML and are not readable from DrawingML{' '}
        <code>&lt;a:t&gt;</code> text nodes. <strong>No LLM is involved</strong> at any stage.
      </div>
    </div>
  )
}
