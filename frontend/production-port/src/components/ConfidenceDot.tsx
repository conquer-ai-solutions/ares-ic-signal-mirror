export default function ConfidenceDot({ level }: { level: string }) {
  if (level === 'na') return <span className="ares-delta ares-delta--missing">—</span>
  const labels: Record<string, string> = {
    high: 'High confidence — extracted from structured table',
    medium: 'Medium confidence — extracted from narrative text',
    low: 'Low confidence — inferred or source data pending',
  }
  return (
    <span
      className={`ares-conf ares-conf--${level}`}
      title={labels[level] ?? `Confidence: ${level}`}
    />
  )
}
