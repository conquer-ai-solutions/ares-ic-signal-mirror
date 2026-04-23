import { sectorConfig } from '../data/seed'
import { Card } from '../components/primitives'

export default function ConfigPage() {
  const cfg = sectorConfig
  const total = Object.values(cfg.weights).reduce((a, b) => a + b, 0)

  return (
    <div className="ares-page ares-page--narrow">
      <div className="ares-page__head">
        <div>
          <h1 className="ares-page__title">Sector Configuration</h1>
          <p className="ares-page__subtitle">Editable by investment team — no vendor required</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Version</span>
          <span className="ares-config-version" style={{ marginLeft: 0 }}>{cfg.version}</span>
        </div>
      </div>

      <Card title="Pillar Weights">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {Object.entries(cfg.weights).map(([key, val]) => (
            <div key={key} className="ares-weight-row">
              <span className="ares-weight-row__lbl">{
                key === 'esg' ? 'ESG' :
                key === 'ai_risk' ? 'AI Risk' :
                key.charAt(0).toUpperCase() + key.slice(1)
              }</span>
              <div className="ares-weight-row__bar">
                <div className="ares-weight-row__fill" style={{ width: `${val}%` }} />
              </div>
              <span className="ares-weight-row__val">{val}%</span>
            </div>
          ))}
          <div style={{
            display: 'flex', justifyContent: 'space-between',
            paddingTop: 8, borderTop: '1px solid var(--border)', fontSize: 11,
          }}>
            <span style={{ color: 'var(--text-faint)' }}>Total</span>
            <span style={{ color: total === 100 ? 'var(--strong)' : 'var(--risk)', fontWeight: 600 }}>
              {total}% {total === 100 ? '✓' : '⚠'}
            </span>
          </div>
        </div>
      </Card>

      <Card title="Thresholds">
        {Object.entries(cfg.thresholds).map(([key, val]) => {
          const label = key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
          const unit = key.includes('_x') ? 'x' : '%'
          return (
            <div key={key} className="ares-threshold-row">
              <span className="ares-threshold-row__lbl">{label}</span>
              <span className="ares-threshold-row__val">{val}{unit}</span>
            </div>
          )
        })}
      </Card>

      <Card title="Benchmarks">
        {Object.entries(cfg.benchmarks).map(([key, val]) => {
          const label = key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
          return (
            <div key={key} className="ares-threshold-row">
              <span className="ares-threshold-row__lbl">{label}</span>
              <span className="ares-threshold-row__val">{val}%</span>
            </div>
          )
        })}
      </Card>

      <div className="ares-config-footer">
        <span>Last edited: Dale Parr · 24 Mar 2026</span>
        <span>·</span>
        <span>Sector: {cfg.sector}</span>
      </div>
    </div>
  )
}
