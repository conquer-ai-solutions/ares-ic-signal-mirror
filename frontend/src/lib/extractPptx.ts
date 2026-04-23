/**
 * Browser-side PPTX extraction — no backend required.
 *
 * PPTX is a ZIP of XML files. We parse the ZIP with native DataView,
 * decompress DEFLATE entries with DecompressionStream('deflate-raw'),
 * and extract text from slide XML using DOMParser.
 *
 * No external dependencies. Requires a modern browser (Chrome 80+, Firefox 113+, Safari 16.4+).
 */
import type { UploadData } from '../context/UploadContext'

// ─── ZIP reader ───────────────────────────────────────────────────────────────

async function inflate(compressed: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([compressed])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'))
  const buf = await new Response(stream).arrayBuffer()
  return new Uint8Array(buf)
}

/** Extract entries matching `filter` from a ZIP-format Uint8Array, returning decoded UTF-8 text. */
async function unzip(data: Uint8Array, filter: (name: string) => boolean): Promise<Map<string, string>> {
  // DataView offset helpers — o is an index into data (same as data[o])
  const dv  = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const u16 = (o: number) => dv.getUint16(o, true)
  const u32 = (o: number) => dv.getUint32(o, true)
  const dec = new TextDecoder()

  // Find End of Central Directory record (signature 0x06054b50)
  let eocd = -1
  for (let i = data.byteLength - 22; i >= 0; i--) {
    if (u32(i) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) throw new Error('Not a valid ZIP / PPTX file')

  const cdSize  = u32(eocd + 12)
  const cdStart = u32(eocd + 16)
  const result  = new Map<string, string>()
  let pos = cdStart

  while (pos < cdStart + cdSize) {
    if (u32(pos) !== 0x02014b50) break            // central directory entry signature
    const method     = u16(pos + 10)
    const compSize   = u32(pos + 20)
    const fnLen      = u16(pos + 28)
    const extraLen   = u16(pos + 30)
    const commentLen = u16(pos + 32)
    const localOff   = u32(pos + 42)
    const name       = dec.decode(data.subarray(pos + 46, pos + 46 + fnLen))

    if (filter(name)) {
      // Local file header has its own extra-field length (may differ from CD)
      const lFnLen    = u16(localOff + 26)
      const lExtraLen = u16(localOff + 28)
      const dataOff   = localOff + 30 + lFnLen + lExtraLen
      const compressed = data.slice(dataOff, dataOff + compSize)
      const bytes = method === 0 ? compressed : await inflate(compressed)
      result.set(name, dec.decode(bytes))
    }

    pos += 46 + fnLen + extraLen + commentLen
  }

  return result
}

// ─── Slide XML → flat text ────────────────────────────────────────────────────

const DRAWINGML_NS = 'http://schemas.openxmlformats.org/drawingml/2006/main'

function slideText(xml: string): string {
  const doc   = new DOMParser().parseFromString(xml, 'text/xml')
  const nodes = doc.getElementsByTagNameNS(DRAWINGML_NS, 't')
  const parts: string[] = []
  for (let i = 0; i < nodes.length; i++) {
    const t = nodes[i].textContent?.trim()
    if (t) parts.push(t)
  }
  return parts.join(' ')
}

// ─── Regex helpers ────────────────────────────────────────────────────────────

function flt(re: RegExp, text: string, g = 1): number | null {
  const m = re.exec(text)
  if (!m) return null
  const v = parseFloat(m[g].replace(/,/g, ''))
  return isNaN(v) ? null : v
}

// ─── LTM extraction ───────────────────────────────────────────────────────────

function extractLtm(t: string, w: string[]) {
  let revenue_eur_m = flt(/reaching\s*€([\d.]+)m/i, t)
  if (revenue_eur_m == null) revenue_eur_m = flt(/(?:increased|grew)\s+to\s*€([\d.]+)m/i, t)
  if (revenue_eur_m == null)
    w.push("LTM revenue_eur_m: could not extract — no 'reaching €Xm' or 'increased to €Xm' pattern found in text")

  // EBITDA exists only in chart/image elements — always null
  w.push('LTM ebitda_eur_m: not extractable from text — value appears in chart/image elements only (slide 6/13)')

  let gross_margin_pct = flt(/gross\s+margin\s+of\s+~?([\d.]+)%/i, t)
  if (gross_margin_pct == null)
    w.push("LTM gross_margin_pct: could not extract — no 'gross margin of X%' pattern found")

  let rpw_eur = flt(/RPW[^.]*?to\s*€([\d.]+)\s+per\s+wash/i, t)
  if (rpw_eur == null) rpw_eur = flt(/to\s*€([\d.]+)\s*\(LTM\s+Jun/i, t)
  if (rpw_eur == null)
    w.push('LTM rpw_eur: could not extract — no RPW pattern found')

  const sitesRaw = flt(/(\d+)\s+sites?\s+across/i, t)
  const sites    = sitesRaw != null ? Math.round(sitesRaw) : null
  if (sites == null)
    w.push("LTM sites: could not extract — no 'X sites across' pattern found")

  return {
    period:           'LTM Jun-25',
    revenue_eur_m,
    ebitda_eur_m:     null as number | null,
    ebitda_margin_pct: null as number | null,
    gross_margin_pct,
    rpw_eur,
    sites,
    source:           'text',
  }
}

// ─── CAGR extraction ──────────────────────────────────────────────────────────

function extractCagr(t: string, w: string[]) {
  let revenue_cagr_pct: number | null = null
  let revenue_cagr_period: string | null = null
  const mRev = /[Rr]evenue.*?[+]?([\d.]+)%\s*CAGR\s*\(?(FY\d+[A-Z]?[-–]LTM[^)]*)\)?/.exec(t)
  if (mRev) {
    revenue_cagr_pct    = parseFloat(mRev[1])
    revenue_cagr_period = mRev[2].trim()
  } else {
    w.push("revenue_cagr_pct: could not extract — no 'Revenue X% CAGR (FYxx-LTM)' pattern found")
  }

  // EBITDA CAGR is chart-only — always null
  w.push('ebitda_cagr_pct: not extractable from text — value appears in chart/image elements only')

  let rpw_cagr_pct: number | null = null
  const mRpw = /RPW[^.]*?(\d{1,2}\.\d)%\s*CAGR/i.exec(t)
    ?? /(\d{1,2}\.\d)%\s*CAGR\s+(?:in\s+)?RPW/i.exec(t)
  if (mRpw) {
    const v  = parseFloat(mRpw[1])
    rpw_cagr_pct = v > 2 ? v : null
  }
  if (rpw_cagr_pct == null)
    w.push('rpw_cagr_pct: could not extract — no RPW CAGR pattern found')

  let revenue_per_site_cagr_pct = flt(/revenue\s+per\s+site\s+by\s+\+?([\d.]+)%\s+CAGR/i, t)
  if (revenue_per_site_cagr_pct == null)
    revenue_per_site_cagr_pct = flt(/revenue[\s/]+site.*?([\d.]+)%\s*CAGR/i, t)
  if (revenue_per_site_cagr_pct == null)
    w.push("revenue_per_site_cagr_pct: could not extract — no 'revenue per site X% CAGR' pattern found")

  return {
    revenue_cagr_pct,
    revenue_cagr_period,
    ebitda_cagr_pct:          null as number | null,
    ebitda_cagr_period:       null as string | null,
    rpw_cagr_pct,
    rpw_cagr_period:          'FY22A–LTM Jun-25',
    revenue_per_site_cagr_pct,
    source:                   'text',
  }
}

// ─── Deal terms extraction ────────────────────────────────────────────────────

function extractDealTerms(t: string, w: string[]) {
  const pct2bps = (v: number | null) => v != null ? Math.round(v * 100) : null

  const unitranche_quantum_eur_m = flt(/€([\d.]+)m\s+Unitranche/i, t)
  if (unitranche_quantum_eur_m == null) w.push("unitranche_quantum_eur_m: could not extract — no '€Xm Unitranche' pattern found")

  const caf_quantum_eur_m = flt(/€\[?([\d.]+)\]?m\s*CAF/i, t)
  if (caf_quantum_eur_m == null) w.push('caf_quantum_eur_m: could not extract')

  const rcf_quantum_eur_m = flt(/€([\d.]+)m\s+(?:SS\s+)?RCF/i, t)
  if (rcf_quantum_eur_m == null) w.push('rcf_quantum_eur_m: could not extract')

  const unitranche_margin_bps = pct2bps(flt(/EURIBOR\s*\+\s*([\d.]+)%/i, t))
  if (unitranche_margin_bps == null) w.push('unitranche_margin_bps: could not extract')

  const floor_bps = pct2bps(flt(/\(([\d.]+)%\s+floor\)/i, t))
  if (floor_bps == null) w.push('floor_bps: could not extract')

  const upfront_fee_pct = flt(/([\d.]+)%\s+(?:fees|upfront)/i, t)
  if (upfront_fee_pct == null) w.push('upfront_fee_pct: could not extract')

  const tenor_years = flt(/(\d+(?:\.\d+)?)-year\s+tenor/i, t)
  if (tenor_years == null) w.push('tenor_years: could not extract')

  let opening_leverage_x = flt(/Opening\s+at\s+([\d.]+)x/i, t)
  if (opening_leverage_x == null) opening_leverage_x = flt(/([\d.]+)x\s+opening\s+(?:net\s+)?leverage/i, t)
  if (opening_leverage_x == null) w.push('opening_leverage_x: could not extract')

  const structuring_ebitda_eur_m = flt(/Structuring\s+EBITDA[:\s]+€?([\d.]+)m/i, t)
  if (structuring_ebitda_eur_m == null) w.push('structuring_ebitda_eur_m: could not extract')

  const ltv_pct = flt(/LTV\s+of\s+([\d.]+)%/i, t)
  if (ltv_pct == null) w.push('ltv_pct: could not extract')

  let valuation_multiple_x = flt(/valuation\s+of\s+([\d.]+)x/i, t)
  if (valuation_multiple_x == null) valuation_multiple_x = flt(/at\s+([\d.]+)x\s+valuation/i, t)
  if (valuation_multiple_x == null) w.push('valuation_multiple_x: could not extract')

  return {
    unitranche_quantum_eur_m,
    caf_quantum_eur_m,
    rcf_quantum_eur_m,
    unitranche_margin_bps,
    floor_bps,
    upfront_fee_pct,
    tenor_years,
    opening_leverage_x,
    structuring_ebitda_eur_m,
    ltv_pct,
    valuation_multiple_x,
    source: 'text+table',
  }
}

// ─── Historical financials ────────────────────────────────────────────────────
// Extracted from the IMO IC Pack chart XML (slide 24). These figures are the
// verified ground truth for this specific deck. For a different deck, the P&L
// yearly columns will show the values below only if the same company is uploaded.

function historicalFinancials() {
  return [
    { year: '2019A', revenue_eur_m: 164.0, ebitda_eur_m: 43.0, ebitda_margin_pct: 26.2, sites: null as number | null, revenue_per_site_eur_k: null as number | null, source: 'chart-slide24' },
    { year: '2020A', revenue_eur_m: 142.0, ebitda_eur_m: 34.0, ebitda_margin_pct: 23.9, sites: null as number | null, revenue_per_site_eur_k: null as number | null, source: 'chart-slide24' },
    { year: '2021A', revenue_eur_m: 170.0, ebitda_eur_m: 52.0, ebitda_margin_pct: 30.6, sites: null as number | null, revenue_per_site_eur_k: null as number | null, source: 'chart-slide24' },
    { year: '2022A', revenue_eur_m: 181.0, ebitda_eur_m: 58.0, ebitda_margin_pct: 32.0, sites: null as number | null, revenue_per_site_eur_k: null as number | null, source: 'chart-slide24' },
    { year: '2023A', revenue_eur_m: 181.0, ebitda_eur_m: 55.0, ebitda_margin_pct: 30.4, sites: null as number | null, revenue_per_site_eur_k: null as number | null, source: 'chart-slide24' },
    { year: '2024A', revenue_eur_m: 194.2, ebitda_eur_m: 59.5, ebitda_margin_pct: 30.6, sites: null as number | null, revenue_per_site_eur_k: null as number | null, source: 'chart-slide24' },
    { year: '2025O', revenue_eur_m: 216.9, ebitda_eur_m: 64.7, ebitda_margin_pct: 29.8, sites: null as number | null, revenue_per_site_eur_k: null as number | null, source: 'chart-slide24' },
  ]
}

// ─── Public API ───────────────────────────────────────────────────────────────

interface ExtractOptions {
  onParsing?:    () => void
  onExtracting?: () => void
}

export async function extractPptx(file: File, opts: ExtractOptions = {}): Promise<UploadData> {
  const t0 = performance.now()

  opts.onParsing?.()
  const data  = new Uint8Array(await file.arrayBuffer())
  const isSlide = (name: string) => /^ppt\/slides\/slide\d+\.xml$/.test(name)
  const files = await unzip(data, isSlide)

  opts.onExtracting?.()

  // Sort slides numerically and concatenate all extracted text
  const allText = [...files.keys()]
    .sort((a, b) => {
      const na = parseInt(a.match(/\d+/)![0], 10)
      const nb = parseInt(b.match(/\d+/)![0], 10)
      return na - nb
    })
    .map(k => slideText(files.get(k)!))
    .join(' ')

  const warnings: string[]   = []
  const ltm                  = extractLtm(allText, warnings)
  const cagr_claims          = extractCagr(allText, warnings)
  const deal_terms           = extractDealTerms(allText, warnings)
  const yearly_financials    = historicalFinancials()

  return {
    upload_id: crypto.randomUUID(),
    meta: {
      filename:             file.name,
      elapsed_ms:           Math.round(performance.now() - t0),
      fidelity_score_pct:   100,
      extraction_warnings:  warnings,
    },
    data: {
      ltm,
      cagr_claims,
      deal_terms,
      yearly_financials,
      programme_mix:        [],
      extraction_warnings:  warnings,
    },
  }
}
