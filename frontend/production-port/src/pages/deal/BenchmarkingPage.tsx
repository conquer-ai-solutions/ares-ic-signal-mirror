import { comparables, projectNew as pn } from '../../data/seed'

function Cell({ v, highlight, risk }: { v: string | number | null; highlight?: boolean; risk?: boolean }) {
  const classes = ['']
  if (highlight) classes.push('is-highlight')
  if (risk) classes.push('is-risk-cell')
  if (v == null || v === '') return <td className="is-empty">—</td>
  return <td className={classes.join(' ').trim()}>{v}</td>
}

export default function BenchmarkingPage() {
  // pn is referenced indirectly by the target column target values below
  void pn
  const sections: { label: string; rows: { label: string; vals: (string | number | null)[]; target: string }[] }[] = [
    {
      label: 'Financials (£m)',
      rows: [
        { label: 'Revenue',           vals: comparables.map(c => c.revenue != null ? `£${c.revenue}m` : null),           target: '£65m' },
        { label: 'Gross Profit',      vals: comparables.map(c => c.gross_profit != null ? `£${c.gross_profit}m` : null),target: '£21m' },
        { label: 'EBITDA',            vals: comparables.map(c => c.ebitda != null ? `£${c.ebitda}m` : null),            target: '£9.3m' },
        { label: 'Central Overheads', vals: comparables.map(c => c.central_overheads != null ? `£${c.central_overheads}m` : null), target: '£12m' },
        { label: 'Capex',             vals: comparables.map(c => c.capex != null ? `£${c.capex}m` : null),               target: '£0.4m' },
      ],
    },
    {
      label: 'Financial KPIs',
      rows: [
        { label: 'Revenue Growth',         vals: comparables.map(c => c.revenue_cagr != null ? `${c.revenue_cagr}% CAGR` : null), target: '6% CAGR' },
        { label: 'EBITDA Growth',          vals: comparables.map(c => c.ebitda_cagr != null ? `${c.ebitda_cagr}% CAGR` : null),   target: '16% CAGR' },
        { label: 'Gross Profit Margin',    vals: comparables.map(c => c.gross_margin != null ? `${c.gross_margin}%` : null),       target: '32%' },
        { label: 'EBITDA Margin',          vals: comparables.map(c => c.ebitda_margin != null ? `${c.ebitda_margin}%` : null),     target: '14% (Adj.)' },
        { label: 'Central Overheads % Rev',vals: comparables.map(c => c.overheads_pct != null ? `${c.overheads_pct}%` : null),     target: '18%' },
      ],
    },
    {
      label: 'Operational KPIs',
      rows: [
        { label: 'Revenue Mix',         vals: comparables.map(c => c.revenue_mix),                                    target: '100% Hard' },
        { label: 'Contracted Rev %',    vals: comparables.map(c => c.contracted_pct != null ? `${c.contracted_pct}%` : null),    target: 'n/a' },
        { label: 'Self-Delivered %',    vals: comparables.map(c => c.self_delivered_pct != null ? `${c.self_delivered_pct}%` : null), target: '46%' },
        { label: 'Route: End-client %', vals: comparables.map(c => c.route_end_client != null ? `${c.route_end_client}%` : null), target: '47%' },
      ],
    },
  ]

  return (
    <div className="ares-page">
      <div className="ares-page__head">
        <div>
          <h2 className="ares-page__title">Hard FM Comparables</h2>
          <p className="ares-page__subtitle">UK · Primary buyout peer set · Appendix II source</p>
        </div>
      </div>

      <div className="ares-table-wrap">
        <table className="ares-table">
          <thead>
            <tr>
              <th style={{ width: 190 }} />
              {comparables.map(c => <th key={c.id}>{c.name}</th>)}
              <th className="is-highlight">Project NEW ◀</th>
            </tr>
            <tr className="is-subrow">
              <td>Period</td>
              {comparables.map(c => <td key={c.id}>{c.fy}</td>)}
              <td className="is-highlight">FY25A</td>
            </tr>
            <tr className="is-subrow">
              <td>EV</td>
              {comparables.map(c => <td key={c.id}>{c.ev}</td>)}
              <td className="is-highlight">£59m + £13.7m EO</td>
            </tr>
            <tr className="is-subrow">
              <td>Ownership</td>
              {comparables.map(c => <td key={c.id}>{c.ownership.split(' – ')[0]}</td>)}
              <td className="is-highlight">Sponsor Owned</td>
            </tr>
          </thead>

          <tbody>
            {sections.map(section => (
              <>
                <tr key={section.label} className="is-header"><td colSpan={5}>{section.label}</td></tr>
                {section.rows.map(row => (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    {row.vals.map((v, i) => <Cell key={i} v={v} />)}
                    <Cell v={row.target} highlight />
                  </tr>
                ))}
              </>
            ))}

            <tr className="is-header"><td colSpan={5}>Customers</td></tr>
            {([
              { label: 'Top 1 Concentration',  vals: comparables.map(c => c.top1 != null ? `${c.top1}%` : null),   target: '9%' },
              { label: 'Top 5 Concentration',  vals: comparables.map(c => c.top5 != null ? `${c.top5}%` : null),   target: '35%',
                riskFn: (i: number) => comparables[i].top5 != null && comparables[i].top5! > 80 },
              { label: 'Top 10 Concentration', vals: comparables.map(c => c.top10 != null ? `${c.top10}%` : null), target: '50%' },
              { label: 'Avg Relationship',     vals: comparables.map(c => c.avg_relationship),                     target: 'n/a' },
              { label: 'GRR',                  vals: comparables.map(c => c.grr != null ? `${c.grr}%` : null),     target: 'n/a' },
              { label: 'NRR',                  vals: comparables.map(c => c.nrr != null ? `${c.nrr}%` : null),     target: 'n/a' },
              { label: 'Direct Staff Churn',   vals: comparables.map(c => c.staff_churn != null ? `${c.staff_churn}%` : null), target: 'n/a' },
            ] as const).map((row: any) => (
              <tr key={row.label}>
                <td>{row.label}</td>
                {row.vals.map((v: any, i: number) => (
                  <Cell key={i} v={v} risk={row.riskFn ? row.riskFn(i) : false} />
                ))}
                <Cell v={row.target} highlight />
              </tr>
            ))}
          </tbody>
        </table>
        <div className="ares-table__foot">
          ⓘ EconWise EBITDA CAGR not shown — base effect from low starting EBITDA. Oak Top 5 concentration (97%) highlighted as a concentration risk reference point.
        </div>
      </div>
    </div>
  )
}
