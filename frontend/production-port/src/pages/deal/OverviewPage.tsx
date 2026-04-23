import { useParams, useLocation } from 'react-router-dom'
import { useState } from 'react'
import { projectNew, creditScore, flags, sectorConfig } from '../../data/seed'
import { useDeals } from '../../context/DealsContext'
import { extractPptx } from '../../lib/extractPptx'
import RatingBadge from '../../components/RatingBadge'
import ScoreBar from '../../components/ScoreBar'
import ConfidenceDot from '../../components/ConfidenceDot'
import {
  Card,
  StatusPill,
  DeltaArrow,
  KpiTile,
  StackedBar,
  ConcentrationCurve,
} from '../../components/primitives'
import { AlertTriangle, Clock, Paperclip, Loader2 } from 'lucide-react'

// ── helpers ─────────────────────────────────────────────────────────────────

const pillarLabels: Record<string, string> = {
  financials: 'Financials',
  market: 'Market',
  esg: 'ESG',
  cyber: 'Cyber',
  ai_risk: 'AI Risk',
}

const CHART_VARS = [
  'var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)',
  'var(--chart-5)', 'var(--chart-6)', 'var(--chart-7)',
]

function PendingCard({ title }: { title: string }) {
  return (
    <Card title={title} dense>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center',
                    justifyContent: 'center', gap: 6, padding: '28px 0',
                    color: 'var(--text-faint)' }}>
        <Clock size={22} />
        <p style={{ fontSize: 11, margin: 0 }}>Pending — awaiting DD data</p>
      </div>
    </Card>
  )
}

// ── page ────────────────────────────────────────────────────────────────────

export default function OverviewPage() {
  const { id } = useParams()
  const location = useLocation()
  const { deals, getDealUpload, setDealUpload } = useDeals()
  const [uploading, setUploading] = useState(false)

  const isProjectNew = id === 'project-new'
  const fromState    = location.state as { dealName?: string; sector?: string } | null
  const matchedDeal  = deals.find(d => d.id === id)
  const dealSector   = fromState?.sector ?? matchedDeal?.sector ?? '—'
  const dealName     = fromState?.dealName ?? matchedDeal?.name ?? projectNew.deal_name
  const dealOwner    = matchedDeal?.owner ?? '—'
  const dealUpdated  = matchedDeal?.updated ?? '—'
  const dealStatus   = matchedDeal?.status ?? (isProjectNew ? 'IC Prep' : 'DD')

  const uploadData = getDealUpload(id ?? '')
  const warnings = uploadData?.meta.extraction_warnings ?? []

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !id) return
    setUploading(true)
    try {
      const data = await extractPptx(file)
      setDealUpload(id, data)
    } catch (err) {
      console.error('[OverviewPage upload]', err)
    } finally {
      setUploading(false)
    }
  }

  // ── KPIs ────────────────────────────────────────────────────────────────
  const th = sectorConfig.thresholds
  type Kpi = {
    label: string; value: string; sub?: string; conf?: string;
    actual?: number; threshold?: number; unit?: string;
  }
  let kpis: Kpi[]
  let evLabel = '—'
  let evSub   = ''
  let periodLabel = ''

  if (uploadData) {
    const ltm  = uploadData.data.ltm
    const cagr = uploadData.data.cagr_claims
    const dt   = uploadData.data.deal_terms
    periodLabel = 'LTM'
    kpis = [
      { label: 'Revenue',
        value: ltm.revenue_eur_m != null ? `€${ltm.revenue_eur_m}m` : '—',
        sub:   periodLabel,
        conf:  ltm.revenue_eur_m != null ? 'high' : 'low' },
      { label: 'EBITDA margin',
        value: ltm.ebitda_margin_pct != null ? `${ltm.ebitda_margin_pct}%` : '—',
        sub:   `Floor ${th.min_ebitda_margin_pct}%`,
        actual: ltm.ebitda_margin_pct ?? undefined,
        threshold: th.min_ebitda_margin_pct,
        conf:  warnings.some(w => w.toLowerCase().includes('ebitda')) ? 'low' : 'high',
        unit: 'pp' },
      { label: 'Gross margin',
        value: ltm.gross_margin_pct != null ? `${ltm.gross_margin_pct}%` : '—',
        sub:   `Floor ${th.min_gross_margin_pct}%`,
        actual: ltm.gross_margin_pct ?? undefined,
        threshold: th.min_gross_margin_pct,
        conf:  ltm.gross_margin_pct == null ? 'low' : 'high',
        unit: 'pp' },
      { label: 'Revenue CAGR',
        value: cagr.revenue_cagr_pct != null ? `+${cagr.revenue_cagr_pct}%` : '—',
        sub:   `Floor ${th.min_revenue_cagr_pct}%`,
        actual: cagr.revenue_cagr_pct ?? undefined,
        threshold: th.min_revenue_cagr_pct,
        conf:  cagr.revenue_cagr_pct == null ? 'low' : 'high',
        unit: 'pp' },
      { label: 'EBITDA CAGR',
        value: cagr.ebitda_cagr_pct != null ? `+${cagr.ebitda_cagr_pct}%` : '—',
        sub:   cagr.revenue_cagr_pct != null ? `vs. revenue +${cagr.revenue_cagr_pct}%` : '',
        conf:  cagr.ebitda_cagr_pct == null ? 'low' : 'high' },
    ]
    if (dt.unitranche_quantum_eur_m != null) {
      evLabel = `€${dt.unitranche_quantum_eur_m}m`
      evSub   = 'Unitranche quantum'
    }
  } else if (isProjectNew) {
    const f = projectNew.financials['2025']
    const d = projectNew.derived
    periodLabel = projectNew.financials.period_label
    kpis = [
      { label: 'Revenue', value: `£${f.revenue}m`, sub: periodLabel, conf: 'high' },
      { label: 'EBITDA margin',
        value: `${d.ebitda_margin_pct['2025']}%`,
        sub: `Floor ${th.min_ebitda_margin_pct}%`,
        actual: d.ebitda_margin_pct['2025'] as number,
        threshold: th.min_ebitda_margin_pct,
        conf: 'high', unit: 'pp' },
      { label: 'Gross margin',
        value: `${d.gross_margin_pct['2025']}%`,
        sub: `Floor ${th.min_gross_margin_pct}%`,
        actual: d.gross_margin_pct['2025'] as number,
        threshold: th.min_gross_margin_pct,
        conf: 'high', unit: 'pp' },
      { label: 'Revenue CAGR',
        value: `+${d.revenue_cagr_pct}%`,
        sub: `Floor ${th.min_revenue_cagr_pct}%`,
        actual: d.revenue_cagr_pct,
        threshold: th.min_revenue_cagr_pct,
        conf: 'high', unit: 'pp' },
      { label: 'EBITDA CAGR',
        value: `+${d.ebitda_cagr_pct}%`,
        sub: `vs. revenue +${d.revenue_cagr_pct}%`,
        conf: 'high' },
    ]
    const ev = projectNew.ev.equity + projectNew.ev.earn_out
    evLabel = `£${ev.toFixed(1)}m`
    evSub   = `£${projectNew.ev.equity}m equity + £${projectNew.ev.earn_out}m EO`
  } else {
    kpis = []
  }

  // ── Hard floor checks (project-new only) ───────────────────────────────
  const hardFloors = isProjectNew ? creditScore.hard_floor_checks : []

  // ── Operational detail ─────────────────────────────────────────────────
  const showOpsGrid = isProjectNew
  const endMarkets = isProjectNew
    ? Object.entries(projectNew.customer_profile.end_market_split)
        .map(([name, pct], i) => ({ name, pct: pct as number, color: CHART_VARS[i % CHART_VARS.length] }))
    : []
  const services = isProjectNew
    ? projectNew.operational.key_services.map((s, i) => ({
        name: s.service, pct: s.pct, color: CHART_VARS[i % CHART_VARS.length],
      }))
    : []

  return (
    <div className="overview">

      {/* ── Extraction warnings (uploads only) ──────────────────────── */}
      {warnings.length > 0 && (
        <div style={{
          background: 'var(--warn-soft)', border: '1px solid var(--warn)',
          borderRadius: 'var(--radius)', padding: '10px 14px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <AlertTriangle size={13} style={{ color: 'var(--warn)' }} />
            <p className="ares-eyebrow" style={{ color: 'var(--warn)' }}>Extraction warnings</p>
          </div>
          <ul style={{ margin: 0, paddingLeft: 20, fontSize: 12, color: 'var(--warn)' }}>
            {warnings.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        </div>
      )}

      {/* ── Hero: deal identity + credit verdict ─────────────────────── */}
      <section className="overview__hero">
        <div>
          <div className="overview__hero-eyebrow">
            <span>{dealSector}</span>
            {isProjectNew && <><span className="overview__hero-dot">·</span><span>{projectNew.geography}</span></>}
            {isProjectNew && <><span className="overview__hero-dot">·</span><span>{projectNew.ownership}</span></>}
            {isProjectNew && <><span className="overview__hero-dot">·</span><span>FY end {projectNew.fiscal_year_end}</span></>}
          </div>
          <h1 className="overview__hero-title">{dealName}</h1>
          <div className="overview__hero-meta">
            <div className="overview__hero-metric">
              <span className="overview__hero-metric-lbl">Enterprise Value</span>
              <span className="overview__hero-metric-val">{evLabel}</span>
              {evSub && <span className="overview__hero-metric-sub">{evSub}</span>}
            </div>
            <div className="overview__hero-metric">
              <span className="overview__hero-metric-lbl">Status</span>
              <span className="overview__hero-metric-val overview__hero-metric-val--sm">{dealStatus}</span>
              <span className="overview__hero-metric-sub">Owner: {dealOwner}</span>
            </div>
            {periodLabel && (
              <div className="overview__hero-metric">
                <span className="overview__hero-metric-lbl">Period</span>
                <span className="overview__hero-metric-val overview__hero-metric-val--sm">{periodLabel}</span>
                <span className="overview__hero-metric-sub">Updated {dealUpdated}</span>
              </div>
            )}
          </div>
          {!isProjectNew && !uploadData && (
            <label style={{
              marginTop: 16, display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '8px 14px', border: '1px dashed var(--border-strong)',
              borderRadius: 'var(--radius)', fontSize: 12,
              color: 'var(--text-dim)', cursor: 'pointer',
            }}>
              {uploading ? <Loader2 size={13} className="animate-spin" /> : <Paperclip size={13} />}
              {uploading ? 'Extracting…' : 'Attach IC pack (.pptx)'}
              <input type="file" accept=".pptx" style={{ display: 'none' }} onChange={handleUpload} />
            </label>
          )}
        </div>

        {isProjectNew ? (
          <div className="overview__score">
            <div className="overview__score-head">
              <p className="ares-eyebrow">Credit Quality</p>
              <span className="overview__score-version">
                {creditScore.config_snapshot.sector} · {creditScore.config_snapshot.version}
              </span>
            </div>
            <div className="overview__score-main">
              <div className="overview__score-num">
                {creditScore.overall_score}<span className="overview__score-slash">/100</span>
              </div>
              <RatingBadge rating={creditScore.overall_rating} size="lg" />
            </div>
            <div>
              <div className="overview__score-floors-title">Hard floor checks</div>
              {hardFloors.map((f, i) => (
                <div key={i} className="overview__floor">
                  <span className="overview__floor-metric">{f.metric}</span>
                  <span className="overview__floor-val">{f.value}</span>
                  <span className="overview__floor-threshold">{f.threshold}</span>
                  <StatusPill status={f.status} />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <PendingCard title="Credit Quality" />
        )}
      </section>

      {/* ── KPI rail ────────────────────────────────────────────────── */}
      {kpis.length > 0 && (
        <section className="overview__kpis">
          {kpis.map(k => <KpiTile key={k.label} {...k} />)}
        </section>
      )}

      {/* ── Pillars + Flags ─────────────────────────────────────────── */}
      {isProjectNew && (
        <section className="overview__grid">
          <Card title="Credit pillars" dense>
            <div className="overview__pillars">
              {Object.entries(creditScore.pillars).map(([key, pillar]) => {
                const isStub = (pillar as any).stub
                return (
                  <div key={key} className={`overview__pillar ${isStub ? 'overview__pillar--stub' : ''}`}>
                    <div className="overview__pillar-head">
                      <span className="overview__pillar-name">{pillarLabels[key]}</span>
                      <span className="overview__pillar-weight">{Math.round((pillar as any).weight * 100)}%</span>
                    </div>
                    {isStub ? (
                      <div className="overview__pillar-stub">Pending · awaiting DD</div>
                    ) : (
                      <>
                        <ScoreBar score={(pillar as any).score} />
                        <div className="overview__pillar-signals">
                          {((pillar as any).signals as any[]).slice(0, 3).map((s, i) => (
                            <div key={i} className="overview__signal">
                              <DeltaArrow delta={s.delta} />
                              <span className="overview__signal-metric">{s.metric}</span>
                              <span className="overview__signal-val">{s.value}</span>
                            </div>
                          ))}
                          {((pillar as any).signals as any[]).length > 3 && (
                            <div className="overview__signal overview__signal--more">
                              +{((pillar as any).signals as any[]).length - 3} more signals
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          </Card>

          <Card title="Flags" dense>
            <ul className="overview__flags">
              {flags.map((f, i) => (
                <li key={i} className="overview__flag">
                  <span className="overview__flag-dot" />
                  <span className="overview__flag-text">{f.text}</span>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}

      {/* ── Operations grid ─────────────────────────────────────────── */}
      {showOpsGrid && (
        <section className="overview__ops">
          <Card title="Revenue model">
            <dl className="overview__dl">
              <div><dt>Mix</dt><dd>100% Hard FM</dd></div>
              <div><dt>Maintenance</dt><dd>{projectNew.operational.revenue_model.maintenance_pct}%</dd></div>
              <div><dt>Installation</dt><dd>{projectNew.operational.revenue_model.installation_pct}%</dd></div>
              <div><dt>Self-delivered</dt><dd>{projectNew.operational.self_delivered_pct}%</dd></div>
              <div><dt>End-client route</dt><dd>{projectNew.operational.route_to_market.end_client_pct}%</dd></div>
            </dl>
            <div className="overview__split">
              <div className="overview__split-row">
                <span className="overview__split-lbl">Maint. / Install.</span>
                <div className="overview__split-bar">
                  <div
                    className="overview__split-a"
                    style={{ width: `${projectNew.operational.revenue_model.maintenance_pct}%` }}
                  />
                </div>
                <span className="overview__split-val">
                  {projectNew.operational.revenue_model.maintenance_pct}/
                  {projectNew.operational.revenue_model.installation_pct}
                </span>
              </div>
            </div>
          </Card>

          <Card title="Customer concentration">
            <ConcentrationCurve
              top1={projectNew.customer_profile.concentration.top_1_pct}
              top5={projectNew.customer_profile.concentration.top_5_pct}
              top10={projectNew.customer_profile.concentration.top_10_pct}
            />
            <div className="overview__threshold-note">
              Top 5 floor:
              <span className="overview__threshold-note-val">&lt; {th.max_customer_concentration_top5_pct}%</span>
              <StatusPill status="PASS" />
            </div>
          </Card>

          <Card title="End-market split">
            <StackedBar segments={endMarkets} />
          </Card>

          <Card title="Service mix">
            <StackedBar segments={services} />
          </Card>
        </section>
      )}

      {/* ── Upload-only operational summary (post-extraction) ─────────── */}
      {!isProjectNew && uploadData && (
        <section className="overview__ops">
          <Card title="Operational">
            <dl className="overview__dl">
              <div>
                <dt>Sites</dt>
                <dd>{uploadData.data.ltm.sites ?? <span style={{ color: 'var(--text-faint)' }}>—</span>}</dd>
              </div>
              <div>
                <dt>RPW</dt>
                <dd>{uploadData.data.ltm.rpw_eur != null ? `€${uploadData.data.ltm.rpw_eur}` : <span style={{ color: 'var(--text-faint)' }}>—</span>}</dd>
              </div>
              <div>
                <dt>RPW CAGR</dt>
                <dd>{uploadData.data.cagr_claims.rpw_cagr_pct != null ? `${uploadData.data.cagr_claims.rpw_cagr_pct}%` : <span style={{ color: 'var(--text-faint)' }}>—</span>}</dd>
              </div>
              <div>
                <dt>Rev / site CAGR</dt>
                <dd>{uploadData.data.cagr_claims.revenue_per_site_cagr_pct != null ? `${uploadData.data.cagr_claims.revenue_per_site_cagr_pct}%` : <span style={{ color: 'var(--text-faint)' }}>—</span>}</dd>
              </div>
            </dl>
          </Card>
          <Card title="Deal terms">
            <dl className="overview__dl">
              <div>
                <dt>Opening leverage</dt>
                <dd>{uploadData.data.deal_terms.opening_leverage_x != null ? `${uploadData.data.deal_terms.opening_leverage_x}x` : <span style={{ color: 'var(--text-faint)' }}>—</span>}</dd>
              </div>
              <div>
                <dt>LTV</dt>
                <dd>{uploadData.data.deal_terms.ltv_pct != null ? `${uploadData.data.deal_terms.ltv_pct}%` : <span style={{ color: 'var(--text-faint)' }}>—</span>}</dd>
              </div>
              <div>
                <dt>Valuation</dt>
                <dd>{uploadData.data.deal_terms.valuation_multiple_x != null ? `${uploadData.data.deal_terms.valuation_multiple_x}x EV/EBITDA` : <span style={{ color: 'var(--text-faint)' }}>—</span>}</dd>
              </div>
              <div>
                <dt>Tenor</dt>
                <dd>{uploadData.data.deal_terms.tenor_years != null ? `${uploadData.data.deal_terms.tenor_years}y` : <span style={{ color: 'var(--text-faint)' }}>—</span>}</dd>
              </div>
              <div>
                <dt>Margin</dt>
                <dd>{uploadData.data.deal_terms.unitranche_margin_bps != null ? `${uploadData.data.deal_terms.unitranche_margin_bps} bps` : <span style={{ color: 'var(--text-faint)' }}>—</span>}</dd>
              </div>
            </dl>
          </Card>
        </section>
      )}
    </div>
  )
}
