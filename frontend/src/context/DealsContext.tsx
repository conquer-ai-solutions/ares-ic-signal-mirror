import { createContext, useContext, useState, useEffect } from 'react'
import { deals as seedDeals } from '../data/seed'
import type { UploadData } from './UploadContext'

export interface Deal {
  id: string
  name: string
  sector: string
  ev: string
  rating: string | null
  status: string
  owner: string
  updated: string
}

interface DealsContextValue {
  deals: Deal[]
  addDeal: (deal: Deal) => void
  getDealUpload: (id: string) => UploadData | null
  setDealUpload: (id: string, data: UploadData) => void
}

const DealsContext = createContext<DealsContextValue>({
  deals: seedDeals,
  addDeal: () => {},
  getDealUpload: () => null,
  setDealUpload: () => {},
})

const DEALS_KEY   = 'ares_deals_v1'
const UPLOADS_KEY = 'ares_deal_uploads_v1'

export function DealsProvider({ children }: { children: React.ReactNode }) {
  const [deals, setDeals] = useState<Deal[]>(() => {
    try {
      const s = localStorage.getItem(DEALS_KEY)
      if (s) return JSON.parse(s) as Deal[]
    } catch { /* ignore */ }
    return seedDeals
  })

  const [dealUploads, setDealUploads] = useState<Record<string, UploadData>>(() => {
    try {
      const s = localStorage.getItem(UPLOADS_KEY)
      if (s) return JSON.parse(s) as Record<string, UploadData>
    } catch { /* ignore */ }
    return {}
  })

  useEffect(() => {
    try { localStorage.setItem(DEALS_KEY, JSON.stringify(deals)) } catch { /* ignore */ }
  }, [deals])

  useEffect(() => {
    try { localStorage.setItem(UPLOADS_KEY, JSON.stringify(dealUploads)) } catch { /* ignore */ }
  }, [dealUploads])

  function addDeal(deal: Deal) {
    setDeals(prev => [deal, ...prev])
  }

  function getDealUpload(id: string): UploadData | null {
    return dealUploads[id] ?? null
  }

  function setDealUpload(id: string, data: UploadData) {
    setDealUploads(prev => ({ ...prev, [id]: data }))
  }

  return (
    <DealsContext.Provider value={{ deals, addDeal, getDealUpload, setDealUpload }}>
      {children}
    </DealsContext.Provider>
  )
}

export function useDeals() {
  return useContext(DealsContext)
}
