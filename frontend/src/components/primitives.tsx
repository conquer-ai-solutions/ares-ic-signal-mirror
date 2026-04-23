// New shared primitives for the ARES design system. Add to src/components/.

export function Card({
  title,
  action,
  children,
  dense = false,
  accent = false,
  className = '',
}: {
  title?: React.ReactNode
  action?: React.ReactNode
  children: React.ReactNode
  dense?: boolean
  accent?: boolean
  className?: string
}) {
  return (
    <section
      className={`ares-card ${accent ? 'ares-card--accent' : ''} ${className}`}
      style={{ padding: dense ? '14px 16px' : '20px' }}
    >
      {title && (
        <header className="ares-card__header">
          <p className="ares-eyebrow">{title}</p>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="ares-eyebrow">{children}</p>
}

export function StatusPill({ status }: { status: 'PASS' | 'FAIL' | 'N/A' | string }) {
  const tone =
    status === 'PASS' ? 'strong' :
    status === 'FAIL' ? 'risk' :
    'neutral'
  return <span className={`ares-pill ares-pill--${tone}`}>{status}</span>
}

export function DeltaArrow({ delta }: { delta: 'up' | 'down' | 'neutral' | 'missing' }) {
  const glyph = delta === 'up' ? '▲' : delta === 'down' ? '▼' : delta === 'missing' ? '○' : '–'
  return <span className={`ares-delta ares-delta--${delta}`}>{glyph}</span>
}

// KPI tile with optional threshold meter
export function KpiTile({
  label,
  value,
  sub,
  conf,
  actual,
  threshold,
  unit = 'pp',
}: {
  label: string
  value: string
  sub?: string
  conf?: string
  actual?: number
  threshold?: number
  unit?: string
}) {
  const hasMeter = typeof actual === 'number' && typeof threshold === 'number'
  const over = hasMeter ? actual! >= threshold! : false

  let actualPct = 0
  let thresholdPct = 0
  if (hasMeter) {
    const ratio = Math.max(0.3, Math.min(1.7, actual! / threshold!))
    actualPct = (ratio / 1.7) * 100
    thresholdPct = (1 / 1.7) * 100
  }

  return (
    <div className="ares-kpi">
      <div className="ares-kpi__label">{label}</div>
      <div className="ares-kpi__val-row">
        <div className="ares-kpi__val">{value}</div>
        {conf && <ConfDot level={conf} />}
      </div>
      {hasMeter && (
        <div className="ares-kpi__meter">
          <div className="ares-kpi__meter-track" />
          <div className="ares-kpi__meter-threshold" style={{ left: `${thresholdPct}%` }} />
          <div
            className={`ares-kpi__meter-dot ares-kpi__meter-dot--${over ? 'over' : 'under'}`}
            style={{ left: `${actualPct}%` }}
          />
        </div>
      )}
      <div className="ares-kpi__sub">
        <span>{sub}</span>
        {hasMeter && (
          <span className={`ares-kpi__diff ares-kpi__diff--${over ? 'over' : 'under'}`}>
            {over ? '+' : ''}{(actual! - threshold!).toFixed(1)}{unit}
          </span>
        )}
      </div>
    </div>
  )
}

// Local ConfDot to avoid a circular import
function ConfDot({ level }: { level: string }) {
  return <span className={`ares-conf ares-conf--${level}`} />
}

// Stacked bar with legend (for revenue mix, end-market split, etc.)
export function StackedBar({
  segments,
}: {
  segments: { name: string; pct: number; color: string }[]
}) {
  const total = segments.reduce((s, x) => s + x.pct, 0)
  return (
    <div className="ares-stack">
      <div className="ares-stack__bar">
        {segments.map((seg, i) => (
          <div
            key={i}
            className="ares-stack__seg"
            style={{ width: `${(seg.pct / total) * 100}%`, background: seg.color }}
            title={`${seg.name} — ${seg.pct}%`}
          />
        ))}
      </div>
      <div className="ares-stack__legend">
        {segments.map((seg, i) => (
          <div key={i} className="ares-stack__legend-item">
            <span className="ares-stack__swatch" style={{ background: seg.color }} />
            <span className="ares-stack__name">{seg.name}</span>
            <span className="ares-stack__pct">{seg.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// Top-N customer concentration chart
export function ConcentrationCurve({
  top1,
  top5,
  top10,
}: {
  top1?: number | null
  top5?: number | null
  top10?: number | null
}) {
  const rows: { label: string; pct: number | null | undefined; tone: 'low' | 'mid' | 'hi' }[] = [
    { label: 'Top 1', pct: top1, tone: 'low' },
    { label: 'Top 5', pct: top5, tone: 'mid' },
    { label: 'Top 10', pct: top10, tone: 'hi' },
  ]
  return (
    <div className="ares-conc">
      {rows.map((r) => (
        <div key={r.label} className="ares-conc__row">
          <span className="ares-conc__label">{r.label}</span>
          <div className="ares-conc__track">
            {r.pct != null && (
              <div className={`ares-conc__fill ares-conc__fill--${r.tone}`} style={{ width: `${r.pct}%` }} />
            )}
          </div>
          <span className="ares-conc__val">{r.pct != null ? `${r.pct}%` : '—'}</span>
        </div>
      ))}
    </div>
  )
}
