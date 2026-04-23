import { Outlet, useParams, useLocation } from 'react-router-dom'
import DealTabs from '../components/DealTabs'
import { deals as seedDeals } from '../data/seed'
import { useDeals } from '../context/DealsContext'

export default function DealDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const { deals } = useDeals()
  const onOverview = location.pathname.endsWith('/overview') || location.pathname === `/deals/${id}`

  const fromState  = location.state as { dealName?: string; sector?: string } | null
  const seedMatch  = seedDeals.find(d => d.id === id)
  const liveMatch  = deals.find(d => d.id === id)
  const dealName   = fromState?.dealName ?? liveMatch?.name   ?? seedMatch?.name   ?? id ?? 'Deal'
  const dealSector = fromState?.sector   ?? liveMatch?.sector ?? seedMatch?.sector ?? '—'
  const dealStatus = liveMatch?.status   ?? seedMatch?.status ?? 'IC Prep'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {!onOverview && (
        <div className="ares-deal-header">
          <div className="ares-deal-header__row">
            <h1 className="ares-deal-header__title">{dealName}</h1>
            <span className="ares-deal-header__sector">{dealSector}</span>
            <span className="ares-deal-header__status">{dealStatus}</span>
          </div>
        </div>
      )}
      <DealTabs />
      <div style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
        <Outlet />
      </div>
    </div>
  )
}
