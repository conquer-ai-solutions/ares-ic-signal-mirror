import { useParams } from 'react-router-dom'
import { creditScore, sectorConfig } from '../../data/seed'
import { useDeals } from '../../context/DealsContext'
import type { UploadData } from '../../context/UploadContext'
import RatingBadge from '../../components/RatingBadge'
import ScoreBar from '../../components/ScoreBar'
import ConfidenceDot from '../../components/ConfidenceDot'
import { Eyebrow } from '../../components/primitives'
import { CheckCircle, XCircle, MinusCircle, ChevronDown, ChevronRight, Clock } from 'lucide-react'
import { useState } from 'react'

const pillarLabels: Record<string, string> = {
  financials: 'Financials', market: 'Market',
  esg: 'ESG', cyber: 'Cyber', ai_risk: 'AI Risk',
}

const deltaIcon: Record<string, React.ReactNode> = {
  up:      <span className="ares-delta ares-delta--up">▲</span>,
  down:    <span className="ares-delta ares-delta--down">▼</span>,
  neutral: <span className="ares-delta ares-delta--neutral">═</span>,
}

function SignalTable({ signals }: { signals: any[] }) {
  return (
    <table className="ares-table">
      <thead>
        <tr>
          <th>Metric</th>
          <th>Value</th>
          <th>Benchmark</th>
          <th style={{ width: 42 }}>Δ</th>
          <th style={{ width: 60 }}>Score</th>
          <th style={{ width: 60 }}>Conf.</th>
        </tr>
      </thead>
      <tbody>
        {signals.map((sig, i) => (
          <tr key={i} style={sig.score == null ? { opacity: 0.5 } : undefined}>
            <td>{sig.metric}</td>
            <td>{sig.value}</td>
            <td style={{ color: 'var(--text-faint)' }}>{sig.benchmark}</td>
            <td style={{ textAlign: 'center' }}>
              {sig.score != null ? deltaIcon[sig.delta] : <span style={{ color: 'var(--text-faint)' }}>—</span>}
            </td>
            <td style={{ fontWeight: 600 }}>
              {sig.score != null ? sig.score : <span style={{ color: 'var(--text-faint)' }}>—</span>}
            </td>
            <td style={{ textAlign: 'center' }}><ConfidenceDot level={sig.confidence} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function PillarCard({ name, pillar }: { name: string; pillar: any }) {
  const [open, setOpen] = useState(true)
  if (pillar.stub) {
    return (
      <div className="ares-pillar-card ares-pillar-card--stub">
        <div className="ares-pillar-card__head" style={{ cursor: 'default' }}>
          <span className="ares-pillar-card__name">{pillarLabels[name]}</span>
          <span className="ares-pillar-card__stub-lbl">Pending assessment</span>
          <span className="ares-pillar-card__weight">Weight: {(pillar.weight * 100).toFixed(0)}%</span>
        </div>
      </div>
    )
  }
  return (
    <div className="ares-pillar-card">
      <button className="ares-pillar-card__head" onClick={() => setOpen(o => !o)}>
        {open ? <ChevronDown size={14} style={{ color: 'var(--text-faint)' }} />
              : <ChevronRight size={14} style={{ color: 'var(--text-faint)' }} />}
        <span className="ares-pillar-card__name">{pillarLabels[name]}</span>
        <div className="ares-pillar-card__score-slot"><ScoreBar score={pillar.score} /></div>
        <span className="ares-pillar-card__weight">Weight: {(pillar.weight * 100).toFixed(0)}%</span>
      </button>
      {open && <div className="ares-pillar-card__body"><SignalTable signals={pillar.signals} /></div>}
    </div>
  )
}

// ── Extracted financial signals for new deals ─────────────────────────────────

function signalRow(
  metric: string, value: number | null, unit: string, benchmark: string,
  higherIsBetter: boolean, threshold: number | null, conf: string,
) {
  const display = value != null ? `${value}${unit}` : '—'
  let delta: string = 'neutral', score: number | null = null
  if (value != null && threshold != null) {
    const passes = higherIsBetter ? value >= threshold : value <= threshold
    delta = passes ? 'up' : 'down'
    score = passes ? 80 : 35
  }
  return { metric, value: display, benchmark, delta, score, confidence: conf }
}

function ExtractedFinancialsCard({ uploadData }: { uploadData: UploadData }) {
  const [open, setOpen] = useState(true)
  const cfg = sectorConfig
  const ltm = uploadData.data.ltm
  const cagr = uploadData.data.cagr_claims
  const dt = uploadData.data.deal_terms
  const signals = [
    signalRow('Revenue CAGR',     cagr.revenue_cagr_pct,  '%', `≥${cfg.thresholds.min_revenue_cagr_pct}%`,  true,  cfg.thresholds.min_revenue_cagr_pct,  cagr.revenue_cagr_pct  != null ? 'high' : 'low'),
    signalRow('Gross margin',     ltm.gross_margin_pct,   '%', `≥${cfg.thresholds.min_gross_margin_pct}%`,  true,  cfg.thresholds.min_gross_margin_pct,  ltm.gross_margin_pct   != null ? 'high' : 'low'),
    signalRow('EBITDA margin',    ltm.ebitda_margin_pct,  '%', `≥${cfg.thresholds.min_ebitda_margin_pct}%`, true,  cfg.thresholds.min_ebitda_margin_pct, ltm.ebitda_margin_pct  != null ? 'high' : 'low'),
    signalRow('Opening leverage', dt.opening_leverage_x,  'x', `≤${cfg.thresholds.max_leverage_x}x`,        false, cfg.thresholds.max_leverage_x,        dt.opening_leverage_x  != null ? 'high' : 'low'),
    signalRow('LTV',              dt.ltv_pct,             '%', `≤${cfg.thresholds.max_ltv_pct ?? 55}%`,     false, cfg.thresholds.max_ltv_pct ?? 55,     dt.ltv_pct             != null ? 'high' : 'low'),
  ]
  const scored = signals.filter(s => s.score != null)
  const partialScore = scored.length > 0 ? Math.round(scored.reduce((s, x) => s + (x.score ?? 0), 0) / scored.length) : null

  return (
    <div className="ares-pillar-card">
      <button className="ares-pillar-card__head" onClick={() => setOpen(o => !o)}>
        {open ? <ChevronDown size={14} style={{ color: 'var(--text-faint)' }} />
              : <ChevronRight size={14} style={{ color: 'var(--text-faint)' }} />}
        <span className="ares-pillar-card__name">Financials</span>
        {partialScore != null && (
          <div className="ares-pillar-card__score-slot"><ScoreBar score={partialScore} /></div>
        )}
        <span className="ares-pillar-card__weight">Weight: {sectorConfig.weights.financials}% · partial</span>
      </button>
      {open && <div className="ares-pillar-card__body"><SignalTable signals={signals} /></div>}
    </div>
  )
}

function ConfigGrid() {
  const c = sectorConfig
  const rows: [string, string][] = [
    ['Financials weight',        `${c.weights.financials}%`],
    ['Min EBITDA margin',        `${c.thresholds.min_ebitda_margin_pct}%`],
    ['Market weight',            `${c.weights.market}%`],
    ['Max customer conc. (Top 5)', `${c.thresholds.max_customer_concentration_top5_pct}%`],
    ['ESG / Cyber / AI',         `${c.weights.esg}% each`],
    ['Min revenue CAGR',         `${c.thresholds.min_revenue_cagr_pct}%`],
    ['Market growth benchmark',  `${c.benchmarks.market_growth_rate_pct}%`],
    ['Max leverage',             `${c.thresholds.max_leverage_x}x`],
  ]
  return (
    <div className="ares-config-grid">
      {rows.map(([k, v]) => (
        <div key={k} className="ares-config-grid__row">
          <span className="ares-config-grid__key">{k}</span>
          <span className="ares-config-grid__val">{v}</span>
        </div>
      ))}
    </div>
  )
}

export default function CreditPage() {
  const { id }            = useParams()
  const { getDealUpload } = useDeals()
  const uploadData        = getDealUpload(id ?? '')
  const isProjectNew      = id === 'project-new'

  if (isProjectNew) {
    const score = creditScore
    return (
      <div className="ares-page">
        <div className="ares-credit-head">
          <div className="ares-credit-rating-card">
            <div className="ares-credit-rating-card__lbl"><Eyebrow>Overall Rating</Eyebrow></div>
            <div className="ares-credit-rating-card__main">
              <RatingBadge rating={score.overall_rating} size="lg" />
              <div className="ares-credit-rating-card__num">
                {score.overall_score}
                <span className="ares-credit-rating-card__num-unit"> / 100</span>
              </div>
            </div>
            <div className="ares-credit-rating-card__bar"><ScoreBar score={score.overall_score} /></div>
          </div>
          <div className="ares-credit-rating-card">
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
              <Eyebrow>Sector Config</Eyebrow>
              <span className="ares-config-version">{sectorConfig.version}</span>
            </div>
            <ConfigGrid />
          </div>
        </div>

        <div className="ares-credit-rating-card" style={{ padding: '14px 18px' }}>
          <div style={{ marginBottom: 10 }}><Eyebrow>Hard Floor Checks</Eyebrow></div>
          <div className="ares-floor-list">
            {score.hard_floor_checks.map((check, i) => {
              const Icon = check.status === 'PASS' ? CheckCircle : check.status === 'N/A' ? MinusCircle : XCircle
              const tone = check.status === 'PASS' ? 'pass' : check.status === 'N/A' ? 'na' : 'fail'
              return (
                <div key={i} className="ares-floor-row">
                  <Icon size={14} className={`ares-floor-row__icon--${tone}`} />
                  <span className="ares-floor-row__metric">{check.metric}</span>
                  <span className="ares-floor-row__val">{check.value}</span>
                  <span className="ares-floor-row__threshold">{check.threshold}</span>
                  <span className={`ares-pill ares-pill--${tone === 'pass' ? 'strong' : tone === 'fail' ? 'risk' : 'neutral'}`}>
                    {check.status}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {Object.entries(score.pillars).map(([name, pillar]) => (
            <PillarCard key={name} name={name} pillar={pillar} />
          ))}
        </div>
      </div>
    )
  }

  // New deal — show what we can extract
  return (
    <div className="ares-page">
      <div className="ares-credit-head">
        <div className="ares-credit-rating-card">
          <div style={{ marginBottom: 10 }}><Eyebrow>Overall Rating</Eyebrow></div>
          <div className="ares-credit-rating-card__pending">
            <Clock size={28} style={{ color: 'var(--text-faint)' }} />
            Full assessment pending<br />DD data required
          </div>
        </div>
        <div className="ares-credit-rating-card">
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
            <Eyebrow>Sector Config</Eyebrow>
            <span className="ares-config-version">{sectorConfig.version}</span>
          </div>
          <ConfigGrid />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {uploadData ? (
          <>
            <ExtractedFinancialsCard uploadData={uploadData} />
            {(['market', 'esg', 'cyber', 'ai_risk'] as const).map(name => (
              <div key={name} className="ares-pillar-card ares-pillar-card--stub">
                <div className="ares-pillar-card__head" style={{ cursor: 'default' }}>
                  <span className="ares-pillar-card__name">{pillarLabels[name]}</span>
                  <span className="ares-pillar-card__stub-lbl">Pending assessment</span>
                  <span className="ares-pillar-card__weight">
                    Weight: {sectorConfig.weights[name === 'ai_risk' ? 'ai_risk' : name] ?? sectorConfig.weights.esg}%
                  </span>
                </div>
              </div>
            ))}
          </>
        ) : (
          <div className="ares-credit-rating-card" style={{ textAlign: 'center', padding: '32px' }}>
            <Clock size={32} style={{ color: 'var(--border-strong)', margin: '0 auto 12px' }} />
            <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-faint)', margin: 0 }}>
              No IC pack attached
            </p>
            <p style={{ fontSize: 11.5, color: 'var(--text-faint)', marginTop: 4, opacity: 0.7 }}>
              Attach an IC pack from the deal pipeline to begin the financial assessment
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
