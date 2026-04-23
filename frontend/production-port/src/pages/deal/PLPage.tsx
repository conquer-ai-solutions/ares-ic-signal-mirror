import { useParams } from 'react-router-dom'
import { projectNew } from '../../data/seed'
import ConfidenceDot from '../../components/ConfidenceDot'
import { useDeals } from '../../context/DealsContext'
import { AlertTriangle } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const periods = ['2023', '2024', '2025', 'ltm'] as const
type Period = typeof periods[number]
const periodLabels: Record<Period, string> = { '2023': 'FY23A', '2024': 'FY24A', '2025': 'FY25A', ltm: 'LTM' }

function fmtCell(v: number | null, derived: boolean) {
  if (v == null) return <span style={{ color: 'var(--text-faint)' }}>—</span>
  if (derived) return <span style={{ color: 'var(--text-faint)', fontStyle: 'italic' }}>{v}%</span>
  return <>{v.toFixed(1)}</>
}

export default function PLPage() {
  const { id }          = useParams()
  const { getDealUpload } = useDeals()
  const uploadData = getDealUpload(id ?? '')
  const isProjectNew = id === 'project-new'
  const d = projectNew
  const fin = d.financials
  const drv = d.derived

  const warnings = uploadData?.meta.extraction_warnings ?? []

  const revenueByPeriod = (p: Period): number | null => {
    if (uploadData) {
      if (p === 'ltm') return uploadData.data.ltm.revenue_eur_m
      const yr = uploadData.data.yearly_financials.find(y => y.year.includes(p))
      return yr?.revenue_eur_m ?? null
    }
    return isProjectNew ? fin[p].revenue : null
  }
  const ebitdaByPeriod = (p: Period): number | null => {
    if (uploadData) {
      if (p === 'ltm') return uploadData.data.ltm.ebitda_eur_m
      const yr = uploadData.data.yearly_financials.find(y => y.year.includes(p))
      return yr?.ebitda_eur_m ?? null
    }
    return isProjectNew ? fin[p].ebitda : null
  }
  const ebitdaMarginByPeriod = (p: Period): number | null => {
    if (uploadData) {
      if (p === 'ltm') return uploadData.data.ltm.ebitda_margin_pct
      const yr = uploadData.data.yearly_financials.find(y => y.year.includes(p))
      return yr?.ebitda_margin_pct ?? null
    }
    return isProjectNew ? drv.ebitda_margin_pct[p] : null
  }
  const grossMarginByPeriod = (p: Period): number | null => {
    if (uploadData) return p === 'ltm' ? uploadData.data.ltm.gross_margin_pct : null
    return isProjectNew ? drv.gross_margin_pct[p] : null
  }

  const revCagrPct    = uploadData ? uploadData.data.cagr_claims.revenue_cagr_pct  : (isProjectNew ? d.derived.revenue_cagr_pct  : null)
  const ebitdaCagrPct = uploadData ? uploadData.data.cagr_claims.ebitda_cagr_pct : (isProjectNew ? d.derived.ebitda_cagr_pct : null)

  const ebitdaConf     = (uploadData && warnings.some(w => w.includes('ebitda_eur_m'))) ? 'low' : 'high'
  const ebitdaCagrConf = (uploadData && warnings.some(w => w.includes('ebitda_cagr_pct'))) ? 'low' : 'high'
  const revCagrConf    = (uploadData && revCagrPct == null) ? 'low' : 'high'
  const currency       = (uploadData || !isProjectNew) ? '€' : '£'

  const chartData = periods
    .map(p => ({ period: periodLabels[p], Revenue: revenueByPeriod(p), EBITDA: ebitdaByPeriod(p) }))
    .filter(row => row.Revenue != null)

  const rows: { label: string; derived?: boolean; conf?: string; values: (number | null)[] }[] = [
    { label: 'Revenue',            conf: 'high',                         values: periods.map(revenueByPeriod) },
    { label: 'Gross Profit',       conf: (uploadData || !isProjectNew) ? 'low' : 'high', values: periods.map(p => (uploadData || !isProjectNew) ? null : fin[p].gross_profit) },
    { label: 'Gross Margin %',     derived: true,                        values: periods.map(grossMarginByPeriod) },
    { label: 'Central Overheads',  conf: (uploadData || !isProjectNew) ? 'low' : 'high', values: periods.map(p => (uploadData || !isProjectNew) ? null : fin[p].central_overheads) },
    { label: 'Overheads % Rev',    derived: true,                        values: periods.map(p => (uploadData || !isProjectNew) ? null : drv.central_overheads_pct[p]) },
    { label: 'EBITDA',             conf: ebitdaConf,                     values: periods.map(ebitdaByPeriod) },
    { label: 'EBITDA Margin %',    derived: true,                        values: periods.map(ebitdaMarginByPeriod) },
    { label: 'Capex',              conf: (uploadData || !isProjectNew) ? 'low' : 'high', values: periods.map(p => (uploadData || !isProjectNew) ? null : fin[p].capex) },
    { label: 'OCF',                conf: 'low',                          values: periods.map(() => null) },
    { label: 'FCF',                conf: 'low',                          values: periods.map(() => null) },
  ]

  return (
    <div className="ares-page">
      {warnings.length > 0 && (
        <div className="ares-warn-banner">
          <div className="ares-warn-banner__head">
            <AlertTriangle size={13} style={{ color: 'var(--warn)' }} />
            <p className="ares-warn-banner__title">Extraction warnings</p>
          </div>
          <ul className="ares-warn-banner__list">
            {warnings.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        </div>
      )}

      <div className="ares-table-wrap">
        <div className="ares-table-wrap__head">
          <p className="ares-table-wrap__title">
            P&amp;L Summary
            <span className="ares-table-wrap__title-sub">{currency}m</span>
          </p>
          <div className="ares-legend">
            <span className="ares-legend__item"><span className="ares-legend__dot ares-legend__dot--strong" /> High</span>
            <span className="ares-legend__item"><span className="ares-legend__dot ares-legend__dot--warn" /> Medium</span>
            <span className="ares-legend__item"><span className="ares-legend__dot ares-legend__dot--risk" /> Low</span>
          </div>
        </div>
        <table className="ares-table">
          <thead>
            <tr>
              <th style={{ width: '48%' }}>Line item</th>
              {periods.map(p => <th key={p}>{periodLabels[p]}</th>)}
              <th style={{ width: 48 }}>Conf.</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className={row.derived ? 'is-derived' : ''}>
                <td>{row.label}</td>
                {row.values.map((v, j) => <td key={j}>{fmtCell(v, !!row.derived)}</td>)}
                <td style={{ textAlign: 'center' }}>
                  {!row.derived && row.conf && <ConfidenceDot level={row.conf} />}
                </td>
              </tr>
            ))}
            <tr className="is-total">
              <td>Revenue CAGR (FY23–25A)</td>
              <td colSpan={3} />
              <td>{revCagrPct != null ? `${revCagrPct}%` : <span style={{ color: 'var(--text-faint)' }}>—</span>}</td>
              <td style={{ textAlign: 'center' }}><ConfidenceDot level={revCagrConf} /></td>
            </tr>
            <tr className="is-total">
              <td>EBITDA CAGR (FY23–25A)</td>
              <td colSpan={3} />
              <td>{ebitdaCagrPct != null ? `${ebitdaCagrPct}%` : <span style={{ color: 'var(--text-faint)' }}>—</span>}</td>
              <td style={{ textAlign: 'center' }}><ConfidenceDot level={ebitdaCagrConf} /></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="ares-table-wrap" style={{ padding: '16px 18px' }}>
        <p className="ares-table-wrap__title" style={{ marginBottom: 12 }}>
          Revenue &amp; EBITDA
          <span className="ares-table-wrap__title-sub">{currency}m</span>
        </p>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={chartData} barGap={4}>
              <XAxis dataKey="period" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={35} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: '1px solid var(--border)' }}
                       formatter={(v) => [`${currency}${Number(v)}m`]} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Revenue" fill="var(--chart-1)" radius={[3, 3, 0, 0]} />
              <Bar dataKey="EBITDA"  fill="var(--accent)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: 'var(--text-faint)', fontSize: 13 }}>
            No financial data extracted yet
          </div>
        )}
      </div>
    </div>
  )
}
