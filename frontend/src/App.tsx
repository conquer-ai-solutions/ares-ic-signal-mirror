import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import AppShell from './components/AppShell'
import DealsPage from './pages/DealsPage'
import DealDetailPage from './pages/DealDetailPage'
import OverviewPage from './pages/deal/OverviewPage'
import PLPage from './pages/deal/PLPage'
import CreditPage from './pages/deal/CreditPage'
import BenchmarkingPage from './pages/deal/BenchmarkingPage'
import DiligencePage from './pages/deal/DiligencePage'
import TracePage from './pages/deal/TracePage'
import ConfigPage from './pages/ConfigPage'
import { UploadProvider } from './context/UploadContext'
import { DealsProvider } from './context/DealsContext'

/** Full navigation so `public/welcome.html` loads (not an in-app route). */
function WelcomeFirstRedirect() {
  useEffect(() => {
    window.location.replace(`${window.location.origin}/welcome.html`)
  }, [])
  return null
}

export default function App() {
  return (
    <DealsProvider>
    <UploadProvider>
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<WelcomeFirstRedirect />} />
          <Route path="/deals" element={<DealsPage />} />
          <Route path="/deals/:id" element={<DealDetailPage />}>
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="overview" element={<OverviewPage />} />
            <Route path="pl" element={<PLPage />} />
            <Route path="credit" element={<CreditPage />} />
            <Route path="benchmarking" element={<BenchmarkingPage />} />
            <Route path="diligence" element={<DiligencePage />} />
            <Route path="trace" element={<TracePage />} />
          </Route>
          <Route path="/config" element={<ConfigPage />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
    </UploadProvider>
    </DealsProvider>
  )
}
