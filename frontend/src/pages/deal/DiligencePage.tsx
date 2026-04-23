import { useParams } from 'react-router-dom'
import { useDeals } from '../../context/DealsContext'
import { sectorConfig } from '../../data/seed'
import type { UploadData } from '../../context/UploadContext'
import { Eyebrow } from '../../components/primitives'
import { Clock } from 'lucide-react'

// ── Seed risks (project-new only) ────────────────────────────────────────────

const seedRisks = [
  {
    area: 'Revenue Quality',
    risk: 'Project NEW generates 69% of revenue from installation projects vs 31% maintenance. This creates lumpiness in the revenue profile compared to peers (BMSI: 50/50 split). Future performance is more dependent on winning new contracts than retaining recurring work.',
    mitigant: 'Strong end-client route to market (47%) with blue-chip customer base limits exposure to subcontract margin compression. End-market diversification across 7 sectors reduces project concentration risk.',
    severity: 'medium',
  },
  {
    area: 'Customer Concentration',
    risk: 'Top 5 customers represent 35% of revenue; Top 10 represent 50%. While within the Hard FM sector hard floor threshold (<60% top 5), this is elevated relative to BMSI (Top 5: 26%). Loss of a single top-3 customer would have material revenue impact.',
    mitigant: "No detail on average relationship tenure available (vs BMSI >5yr, Oak 11yr). Customer examples and GRR/NRR data needed from the DD pack to assess retention quality.",
    severity: 'medium',
  },
  {
    area: 'EBITDA Margin Pressure',
    risk: 'EBITDA margin of 14% (adjusted) sits near the sector threshold of 12%. Hard FM is a labour-intensive sector; margin is sensitive to wage inflation, subcontractor cost increases, and pricing pressure from FM aggregators.',
    mitigant: '100% Hard FM revenue mix (no soft services cross-subsidisation), BMS specialism (63% of services) commands premium pricing relative to pure electrical/mechanical plays.',
    severity: 'medium',
  },
  {
    area: 'OCF / FCF Not Extracted',
    risk: 'Cash flow data is not yet available in the current dataset. OCF and FCF quality are critical for assessing true debt serviceability — EBITDA-to-cash conversion can vary significantly in installation-heavy businesses.',
    mitigant: 'Awaiting full DD pack. This is flagged as a required input before IC submission.',
    severity: 'high',
  },
  {
    area: 'AI & Automation Risk',
    risk: 'Building management systems (BMS, 63% of revenue) are increasingly software-defined. Commoditisation risk exists if BMS platforms vertically integrate field service capabilities.',
    mitigant: 'Pending — AI Risk pillar not yet scored. Specialist technical workforce and long-tenure client relationships provide near-term insulation.',
    severity: 'low',
  },
]

// ── Dynamic risks derived from extracted upload data ─────────────────────────

type RiskItem = { area: string; risk: string; mitigant: string; severity: 'high' | 'medium' | 'low' }

function deriveRisks(uploadData: UploadData): RiskItem[] {
  const cfg  = sectorConfig
  const ltm  = uploadData.data.ltm
  const cagr = uploadData.data.cagr_claims
  const dt   = uploadData.data.deal_terms
  const risks: RiskItem[] = []

  // Revenue CAGR
  const cagrVal = cagr.revenue_cagr_pct
  const cagrThr = cfg.thresholds.min_revenue_cagr_pct
  if (cagrVal == null || cagrVal < cagrThr) {
    risks.push({
      area: 'Revenue Growth',
      risk: cagrVal == null
        ? 'Revenue CAGR not extracted from the IC pack. Growth trajectory cannot be assessed without this data.'
        : `Extracted CAGR of ${cagrVal}% falls below the sector threshold of ${cagrThr}%. This may indicate slower-than-benchmark growth.`,
      mitigant: 'Verify CAGR claims against underlying revenue schedules in the full DD pack.',
      severity: cagrVal == null ? 'high' : 'medium',
    })
  }

  // EBITDA margin
  const ebitdaVal = ltm.ebitda_margin_pct
  const ebitdaThr = cfg.thresholds.min_ebitda_margin_pct
  if (ebitdaVal == null || ebitdaVal < ebitdaThr) {
    risks.push({
      area: 'EBITDA Margin',
      risk: ebitdaVal == null
        ? 'EBITDA margin not extracted. Profitability and margin headroom cannot be assessed.'
        : `EBITDA margin of ${ebitdaVal}% is below the sector floor of ${ebitdaThr}%. Margin compression risk is elevated in a labour-intensive business.`,
      mitigant: 'Assess management accounts and cost structure. Understand normalisation adjustments.',
      severity: ebitdaVal == null ? 'high' : 'medium',
    })
  }

  // Gross margin
  const gmVal = ltm.gross_margin_pct
  const gmThr = cfg.thresholds.min_gross_margin_pct
  if (gmVal == null || gmVal < gmThr) {
    risks.push({
      area: 'Gross Margin',
      risk: gmVal == null
        ? 'Gross margin not extracted. Direct cost efficiency cannot be assessed.'
        : `Gross margin of ${gmVal}% is below the sector threshold of ${gmThr}%. This limits headroom to absorb overhead cost increases.`,
      mitigant: 'Review direct cost breakdown. Assess pricing power and subcontractor dependency.',
      severity: gmVal == null ? 'high' : 'medium',
    })
  }

  // Opening leverage
  const levVal = dt.opening_leverage_x
  const levThr = cfg.thresholds.max_leverage_x
  if (levVal == null || levVal > levThr) {
    risks.push({
      area: 'Opening Leverage',
      risk: levVal == null
        ? 'Opening leverage not extracted. Debt serviceability cannot be assessed.'
        : `Opening leverage of ${levVal}x exceeds the sector threshold of ${levThr}x. Downside scenarios may threaten covenant compliance.`,
      mitigant: 'Review debt schedule, covenant package, and cash flow projections in the full DD pack.',
      severity: levVal == null ? 'high' : levVal > levThr + 1 ? 'high' : 'medium',
    })
  }

  // OCF / FCF — always flagged
  risks.push({
    area: 'OCF / FCF Not Extracted',
    risk: 'Cash flow data is not available in the current dataset. OCF and FCF quality are critical for assessing true debt serviceability — EBITDA-to-cash conversion varies significantly with working capital cycles.',
    mitigant: 'Obtain full DD pack to extract cash flow statements. Required before IC submission.',
    severity: 'high',
  })

  return risks
}

// ── Styling helpers ───────────────────────────────────────────────────────────

const SEV_DOT: Record<string, string> = {
  high: 'ares-risk-card__dot--high',
  medium: 'ares-risk-card__dot--medium',
  low: 'ares-risk-card__dot--low',
}

function RiskList({ risks }: { risks: RiskItem[] }) {
  return (
    <>
      {risks.map((risk, i) => (
        <div key={i} className="ares-risk-card">
          <div className="ares-risk-card__head">
            <span className={`ares-risk-card__dot ${SEV_DOT[risk.severity]}`} />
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
    </>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function DiligencePage() {
  const { id }            = useParams()
  const { getDealUpload } = useDeals()
  const uploadData        = getDealUpload(id ?? '')
  const isProjectNew      = id === 'project-new'

  const risks: RiskItem[] = isProjectNew
    ? seedRisks
    : uploadData
      ? deriveRisks(uploadData)
      : []

  return (
    <div className="ares-page">
      <div className="ares-page__head">
        <div>
          <h2 className="ares-page__title">Key Diligence Areas</h2>
          <p className="ares-page__subtitle">
            {isProjectNew
              ? 'Hard FM · Project NEW · Sector-specific risk identification'
              : uploadData
                ? 'Signals derived from extracted IC pack data'
                : 'Attach an IC pack to generate diligence signals'}
          </p>
        </div>
        {risks.length > 0 && (
          <div className="ares-legend">
            <span className="ares-legend__item"><span className="ares-legend__dot ares-legend__dot--risk" /> High</span>
            <span className="ares-legend__item"><span className="ares-legend__dot ares-legend__dot--warn" /> Medium</span>
            <span className="ares-legend__item"><span className="ares-legend__dot ares-legend__dot--neutral" /> Low</span>
          </div>
        )}
      </div>

      {risks.length > 0 ? (
        <RiskList risks={risks} />
      ) : (
        <div className="ares-credit-rating-card" style={{ textAlign: 'center', padding: '32px' }}>
          <Clock size={32} style={{ color: 'var(--border-strong)', margin: '0 auto 12px' }} />
          <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-faint)', margin: 0 }}>
            No IC pack attached
          </p>
          <p style={{ fontSize: 11.5, color: 'var(--text-faint)', marginTop: 4, opacity: 0.7 }}>
            Attach an IC pack from the deal pipeline to begin diligence signal extraction
          </p>
        </div>
      )}
    </div>
  )
}
