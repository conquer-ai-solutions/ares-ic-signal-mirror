import { NavLink, useParams } from 'react-router-dom'

const tabs = [
  { label: 'Overview',       path: 'overview' },
  { label: 'P&L',            path: 'pl' },
  { label: 'Credit Quality', path: 'credit' },
  { label: 'Benchmarking',   path: 'benchmarking' },
  { label: 'Diligence',      path: 'diligence' },
  { label: 'Trace',          path: 'trace' },
]

export default function DealTabs() {
  const { id } = useParams()
  return (
    <div className="ares-tabs">
      {tabs.map(tab => (
        <NavLink
          key={tab.path}
          to={`/deals/${id}/${tab.path}`}
          className={({ isActive }) => `ares-tab ${isActive ? 'active' : ''}`}
        >
          {tab.label}
        </NavLink>
      ))}
    </div>
  )
}
