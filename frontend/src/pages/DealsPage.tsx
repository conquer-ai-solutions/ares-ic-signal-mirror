import { useNavigate } from 'react-router-dom'
import { useRef, useState } from 'react'
import { Paperclip, X, Loader2 } from 'lucide-react'
import RatingBadge from '../components/RatingBadge'
import { useDeals, type Deal } from '../context/DealsContext'
import { extractPptx } from '../lib/extractPptx'
import type { UploadData } from '../context/UploadContext'

const statusColour: Record<string, string> = {
  'IC Prep': 'bg-amber-100 text-amber-800',
  'IC Ready': 'bg-green-100 text-green-800',
  'DD':       'bg-slate-100 text-slate-600',
  'Closed':   'bg-navy-900 text-white',
}

const SECTORS = [
  'Hard FM', 'Auto Services', 'Tech', 'Healthcare',
  'Consumer', 'Industrials', 'Logistics', 'Retail', 'Real Estate',
]

// ─── New Deal Modal ────────────────────────────────────────────────────────────

type ExtractState =
  | { phase: 'idle' }
  | { phase: 'extracting' }
  | { phase: 'done';  data: UploadData; filename: string }
  | { phase: 'error'; message: string }

function NewDealModal({ onClose }: { onClose: () => void }) {
  const navigate                     = useNavigate()
  const { addDeal, setDealUpload }   = useDeals()
  const fileRef                      = useRef<HTMLInputElement>(null)

  const [name,   setName]   = useState('')
  const [sector, setSector] = useState(SECTORS[0])
  const [owner,  setOwner]  = useState('')
  const [extract, setExtract] = useState<ExtractState>({ phase: 'idle' })

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!fileRef.current) return
    fileRef.current.value = ''           // reset so same file can be reselected
    if (!file) return

    if (!file.name.toLowerCase().endsWith('.pptx')) {
      setExtract({ phase: 'error', message: 'Only .pptx files are supported' })
      return
    }
    if (file.size > 50 * 1024 * 1024) {
      setExtract({ phase: 'error', message: 'File exceeds 50 MB limit' })
      return
    }

    setExtract({ phase: 'extracting' })
    try {
      const data = await extractPptx(file)
      setExtract({ phase: 'done', data, filename: file.name })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[extractPptx]', err)
      setExtract({ phase: 'error', message: msg })
    }
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return

    const id      = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const today   = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    const deal: Deal = {
      id,
      name:    name.trim(),
      sector,
      ev:      'TBD',
      rating:  null,
      status:  'IC Prep',
      owner:   owner.trim() || 'Unassigned',
      updated: today,
    }

    addDeal(deal)

    if (extract.phase === 'done') {
      setDealUpload(id, extract.data)
    }

    onClose()
    navigate(`/deals/${id}/overview`, { state: { dealName: deal.name, sector: deal.sector } })
  }

  const canCreate = name.trim().length > 0 && extract.phase !== 'extracting'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />

      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-navy-900">New deal</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleCreate} className="px-6 py-5 space-y-4">
          {/* Deal name */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Deal name <span className="text-red-400">*</span>
            </label>
            <input
              autoFocus
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Project Atlas"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm
                         focus:outline-none focus:ring-2 focus:ring-navy-400 focus:border-transparent"
            />
          </div>

          {/* Sector + Owner side by side */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Sector</label>
              <select
                value={sector}
                onChange={e => setSector(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm
                           focus:outline-none focus:ring-2 focus:ring-navy-400 focus:border-transparent"
              >
                {SECTORS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Deal owner</label>
              <input
                value={owner}
                onChange={e => setOwner(e.target.value)}
                placeholder="e.g. M. de Jager"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm
                           focus:outline-none focus:ring-2 focus:ring-navy-400 focus:border-transparent"
              />
            </div>
          </div>

          {/* IC Pack upload */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">IC Pack</label>

            <input
              ref={fileRef}
              type="file"
              accept=".pptx"
              className="hidden"
              onChange={onFileChange}
            />

            {extract.phase === 'idle' || extract.phase === 'error' ? (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 border border-dashed border-slate-300
                           rounded-lg px-4 py-3 text-sm text-slate-500 hover:border-navy-400 hover:text-navy-700
                           hover:bg-slate-50 transition-colors"
              >
                <Paperclip size={14} />
                Attach IC pack (.pptx)
              </button>
            ) : extract.phase === 'extracting' ? (
              <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-4 py-3 bg-slate-50">
                <Loader2 size={14} className="text-navy-600 animate-spin" />
                <span className="text-sm text-slate-600">Extracting…</span>
              </div>
            ) : (
              /* done */
              <div className="flex items-center justify-between border border-green-200 rounded-lg
                              px-4 py-3 bg-green-50">
                <div className="flex items-center gap-2 min-w-0">
                  <Paperclip size={14} className="text-green-600 shrink-0" />
                  <span className="text-sm text-green-800 truncate">{extract.filename}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setExtract({ phase: 'idle' })}
                  className="text-green-500 hover:text-green-700 ml-2 shrink-0 transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            {extract.phase === 'error' && (
              <p className="text-xs text-red-600 mt-1">{extract.message}</p>
            )}

            <p className="text-xs text-slate-400 mt-1">
              Optional — attach now or upload later from the deal page
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={!canCreate}
              className="flex-1 py-2 bg-navy-900 text-white text-sm font-medium rounded-lg
                         hover:bg-navy-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Create deal
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-sm text-slate-600 border border-slate-300 rounded-lg
                         hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function DealsPage() {
  const navigate          = useNavigate()
  const { deals }         = useDeals()
  const [showModal, setShowModal] = useState(false)

  return (
    <div className="p-6">
      {showModal && <NewDealModal onClose={() => setShowModal(false)} />}

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-lg font-semibold text-navy-900">Deal Pipeline</h1>
          <p className="text-sm text-slate-500 mt-0.5">{deals.length} active deal{deals.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-3 py-1.5 bg-navy-900 text-white text-sm font-medium rounded-lg
                     hover:bg-navy-700 transition-colors"
        >
          + New Deal
        </button>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Deal</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Sector</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">EV</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Rating</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Owner</th>
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Updated</th>
            </tr>
          </thead>
          <tbody>
            {deals.map((deal, i) => (
              <tr
                key={deal.id}
                onClick={() => navigate(`/deals/${deal.id}/overview`, {
                  state: { dealName: deal.name, sector: deal.sector },
                })}
                className={`cursor-pointer hover:bg-slate-50 transition-colors ${i > 0 ? 'border-t border-slate-100' : ''}`}
              >
                <td className="px-4 py-3 font-medium text-navy-900">{deal.name}</td>
                <td className="px-4 py-3 text-slate-600">{deal.sector}</td>
                <td className="px-4 py-3 tabular text-slate-700">{deal.ev}</td>
                <td className="px-4 py-3"><RatingBadge rating={deal.rating} /></td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium
                    ${statusColour[deal.status] ?? 'bg-slate-100 text-slate-600'}`}>
                    {deal.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">{deal.owner}</td>
                <td className="px-4 py-3 text-slate-500 text-xs">{deal.updated}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
