import { Eyebrow } from '../../components/primitives'

const risks = [
  {
    area: 'Revenue Quality',
    risk: 'Project NEW generates 69% of revenue from installation projects vs 31% maintenance. This creates lumpiness in the revenue profile compared to peers (BMSI: 50/50 split). Future performance is more dependent on winning new contracts than retaining recurring work.',
    mitigant: 'Strong end-client route to market (47%) with blue-chip customer base limits exposure to subcontract margin compression. End-market diversification across 7 sectors reduces project concentration risk.',
    severity: 'medium',
  },
  {
    area: 'Customer Concentration',
    risk: 'Top 5 customers represent 35% of revenue; Top 10 represent 50%. While within the Hard FM sector hard floor threshold (<60% top 5), this is elevated relative to BMSI (Top 5: 26%). Loss of a single top-3 customer would have material revenue impact.',
    mitigant: "No detail on average relationship tenure available (vs BMSI >5yr, Oak 11yr). Customer examples and GRR/NRR data needed from Megan's DD pack to assess retention quality.",
    severity: 'medium',
  },
  {
    area: 'EBITDA Margin Pressure',
    risk: 'EBITDA margin of 14% (adjusted) sits near the sector threshold of 12%. Hard FM is a labour-intensive sector; margin is sensitive to wage inflation, subcontractor cost increases, and pricing pressure from FM aggregators. Central overheads at 18% of revenue limit further compression headroom.',
    mitigant: '100% Hard FM revenue mix (no soft services cross-subsidisation), BMS specialism (63% of services) commands premium pricing relative to pure electrical/mechanical plays.',
    severity: 'medium',
  },
  {
    area: 'OCF / FCF Not Extracted',
    risk: 'Cash flow data is not yet available in the current dataset. OCF and FCF quality are critical for assessing true debt serviceability — EBITDA-to-cash conversion can vary significantly in installation-heavy businesses (working capital absorbed by large project cycles).',
    mitigant: 'Awaiting full DD pack from Megan. This is flagged as a required input before IC submission.',
    severity: 'high',
  },
  {
    area: 'AI & Automation Risk',
    risk: 'Building management systems (BMS, 63% of revenue) are increasingly software-defined. Commoditisation risk exists if BMS platforms vertically integrate field service capabilities. Assessment pending formal AI Risk pillar scoring.',
    mitigant: 'Pending — AI Risk pillar not yet scored. Specialist technical workforce and long-tenure client relationships provide near-term insulation.',
    severity: 'low',
  },
]

export default function DiligencePage() {
  return (
    <div className="ares-page">
      <div className="ares-page__head">
        <div>
          <h2 className="ares-page__title">Key Diligence Areas</h2>
          <p className="ares-page__subtitle">Hard FM · Project NEW · Sector-specific risk identification</p>
        </div>
        <div className="ares-legend">
          <span className="ares-legend__item"><span className="ares-legend__dot ares-legend__dot--risk" /> High</span>
          <span className="ares-legend__item"><span className="ares-legend__dot ares-legend__dot--warn" /> Medium</span>
          <span className="ares-legend__item"><span className="ares-legend__dot ares-legend__dot--neutral" /> Low</span>
        </div>
      </div>

      {risks.map((risk, i) => (
        <div key={i} className="ares-risk-card">
          <div className="ares-risk-card__head">
            <span className={`ares-risk-card__dot ares-risk-card__dot--${risk.severity}`} />
            <span className="ares-risk-card__area">{risk.area}</span>
            <span className="ares-risk-card__sev">{risk.severity}</span>
          </div>
          <div className="ares-risk-card__body">
            <div className="ares-risk-card__col">
              <div className="ares-risk-card__col-lbl"><Eyebrow>Risk</Eyebrow></div>
              <p className="ares-risk-card__col-text">{risk.risk}</p>
            </div>
            <div className="ares-risk-card__col ares-risk-card__col--mitigant">
              <div className="ares-risk-card__col-lbl"><Eyebrow>Mitigant</Eyebrow></div>
              <p className="ares-risk-card__col-text">{risk.mitigant}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
