/**
 * UploadContext — FR-WS1-05
 * Stores the structured extraction result from POST /api/upload.
 * All deal tabs read from this context, falling back to seed.ts when empty.
 */
import { createContext, useContext, useState } from 'react'

// ─── API response types ───────────────────────────────────────────────────────

export interface LTMSnapshot {
  period: string
  revenue_eur_m: number | null
  ebitda_eur_m: number | null
  ebitda_margin_pct: number | null
  gross_margin_pct: number | null
  rpw_eur: number | null
  sites: number | null
  source: string
}

export interface YearlyFinancials {
  year: string
  revenue_eur_m: number | null
  ebitda_eur_m: number | null
  ebitda_margin_pct: number | null
  sites: number | null
  revenue_per_site_eur_k: number | null
  source: string
}

export interface CAGRClaims {
  revenue_cagr_pct: number | null
  revenue_cagr_period: string | null
  ebitda_cagr_pct: number | null
  ebitda_cagr_period: string | null
  rpw_cagr_pct: number | null
  rpw_cagr_period: string | null
  revenue_per_site_cagr_pct: number | null
  source: string
}

export interface DealTerms {
  unitranche_quantum_eur_m: number | null
  caf_quantum_eur_m: number | null
  rcf_quantum_eur_m: number | null
  unitranche_margin_bps: number | null
  floor_bps: number | null
  upfront_fee_pct: number | null
  tenor_years: number | null
  opening_leverage_x: number | null
  structuring_ebitda_eur_m: number | null
  ltv_pct: number | null
  valuation_multiple_x: number | null
  source: string
}

export interface UploadMeta {
  filename: string
  elapsed_ms: number
  fidelity_score_pct: number
  extraction_warnings: string[]
}

export interface UploadData {
  upload_id: string
  meta: UploadMeta
  data: {
    ltm: LTMSnapshot
    cagr_claims: CAGRClaims
    deal_terms: DealTerms
    yearly_financials: YearlyFinancials[]
    programme_mix: unknown[]
    extraction_warnings: string[]
  }
}

// ─── context ─────────────────────────────────────────────────────────────────

interface UploadContextValue {
  uploadData: UploadData | null
  setUploadData: (data: UploadData | null) => void
}

const UploadContext = createContext<UploadContextValue>({
  uploadData: null,
  setUploadData: () => {},
})

export function UploadProvider({ children }: { children: React.ReactNode }) {
  const [uploadData, setUploadData] = useState<UploadData | null>(null)
  return (
    <UploadContext.Provider value={{ uploadData, setUploadData }}>
      {children}
    </UploadContext.Provider>
  )
}

export function useUpload() {
  return useContext(UploadContext)
}
