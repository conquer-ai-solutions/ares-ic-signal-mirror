const ratingTone = (rating: string): 'strong' | 'ok' | 'warn' | 'risk' | 'neutral' => {
  if (rating.startsWith('A')) return 'strong'
  if (rating.startsWith('B')) return 'ok'
  if (rating.startsWith('C')) return 'warn'
  if (rating.startsWith('D')) return 'risk'
  return 'neutral'
}

export default function RatingBadge({
  rating,
  large,
  size,
}: {
  rating: string | null
  /** legacy prop — maps to size="lg" */
  large?: boolean
  size?: 'sm' | 'md' | 'lg'
}) {
  if (!rating) return <span className="ares-rating ares-rating--empty">—</span>
  const resolved = size ?? (large ? 'lg' : 'md')
  const tone = ratingTone(rating)
  return <span className={`ares-rating ares-rating--${resolved} ares-rating--${tone}`}>{rating}</span>
}
