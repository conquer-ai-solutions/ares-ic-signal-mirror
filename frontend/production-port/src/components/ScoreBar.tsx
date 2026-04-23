export default function ScoreBar({ score, max = 100 }: { score: number | null; max?: number }) {
  if (score == null) {
    return <div className="ares-scorebar ares-scorebar--empty"><span>Pending</span></div>
  }
  const pct = Math.min(100, Math.max(0, (score / max) * 100))
  const tone =
    score >= 75 ? 'strong' :
    score >= 60 ? 'ok' :
    score >= 40 ? 'warn' :
    'risk'
  return (
    <div className="ares-scorebar">
      <div className="ares-scorebar__track">
        <div className={`ares-scorebar__fill ares-scorebar__fill--${tone}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="ares-scorebar__val">{score}</span>
    </div>
  )
}
