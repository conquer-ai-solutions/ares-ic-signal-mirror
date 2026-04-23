import { NavLink, useLocation } from 'react-router-dom'
import { BarChart3, Settings, ChevronRight } from 'lucide-react'

const navItems = [
  { to: '/deals',  icon: BarChart3, label: 'Deals' },
  { to: '/config', icon: Settings,  label: 'Config' },
]

export default function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const onConfig = location.pathname.startsWith('/config')
  const dealMatch = location.pathname.match(/^\/deals\/([^/]+)/)
  const dealId = dealMatch?.[1]

  return (
    <div className="ares-root">
      <div className="ares-shell">
        <nav className="ares-nav">
          <div className="ares-nav__logo">A</div>
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `ares-nav__item ${isActive ? 'active' : ''}`}
            >
              <Icon className="ares-nav__icon" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="ares-main">
          <header className="ares-topbar">
            <span className="ares-topbar__brand">ARES</span>
            <span className="ares-topbar__sep">
              <ChevronRight size={12} style={{ display: 'inline', verticalAlign: 'middle' }} />
            </span>
            <span className="ares-topbar__crumb">{onConfig ? 'Config' : 'Deals'}</span>
            {dealId && (
              <>
                <span className="ares-topbar__sep">
                  <ChevronRight size={12} style={{ display: 'inline', verticalAlign: 'middle' }} />
                </span>
                <span className="ares-topbar__crumb" style={{ color: '#fff' }}>
                  {dealId.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                </span>
              </>
            )}
            <div className="ares-topbar__me">MD</div>
          </header>

          <main style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}
