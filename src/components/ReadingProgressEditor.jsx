import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { formatReadingProgress, getReadingProgressPercent } from '../utils/format'

export function ReadingProgressBar({ currentPage, totalPages, showLabel = true, className = '' }) {
  const current = Number(currentPage) || 0
  const total = Number(totalPages) || 0
  const percent = getReadingProgressPercent(current, total)
  const label = formatReadingProgress(current, total)

  if (!label && total <= 0) return null

  return (
    <div className={className}>
      {showLabel && (
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#1F2A5F]/75">
          <span>{label}</span>
          {total > 0 && <span className="font-semibold text-[#1F2A5F]">{percent}%</span>}
        </div>
      )}
      {total > 0 && (
        <div
          className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#1F2A5F]/10"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-[#6396D8] transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  )
}

export default function ReadingProgressEditor({
  currentPage = 0,
  totalPages = 0,
  onSave,
  saving = false,
  compact = false,
}) {
  const [currentInput, setCurrentInput] = useState(
    currentPage !== null && currentPage !== undefined && currentPage !== 0 ? String(currentPage) : ''
  )
  const [totalInput, setTotalInput] = useState(
    totalPages !== null && totalPages !== undefined && totalPages !== 0 ? String(totalPages) : ''
  )

  useEffect(() => {
    setCurrentInput(
      currentPage !== null && currentPage !== undefined && currentPage !== 0
        ? String(currentPage)
        : ''
    )
    setTotalInput(
      totalPages !== null && totalPages !== undefined && totalPages !== 0 ? String(totalPages) : ''
    )
  }, [currentPage, totalPages])

  const previewCurrent = Number(currentInput) || 0
  const previewTotal = Number(totalInput) || 0
  const percent = getReadingProgressPercent(previewCurrent, previewTotal)
  const label = formatReadingProgress(previewCurrent, previewTotal)

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave?.({
      current_page: currentInput === '' ? 0 : Number(currentInput),
      total_pages: totalInput === '' ? 0 : Number(totalInput),
    })
  }

  return (
    <div
      className={`rounded-md border border-[#6396D8]/35 bg-[#6396D8]/8 ${
        compact ? 'mt-3 p-3' : 'mt-4 p-3.5'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#1F2A5F]">
        <span className="uppercase tracking-wider text-[#1F2A5F]/75">Progres Halaman</span>
        <span className="text-[#1F2A5F]">
          {label ? (
            <>
              {label}
              {previewTotal > 0 ? ` (${percent}%)` : ''}
            </>
          ) : (
            <span className="font-normal text-[#1F2A5F]/55">Belum diisi</span>
          )}
        </span>
      </div>

      {/* Thin Havelock Blue progress bar */}
      <div
        className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1F2A5F]/12"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-[#6396D8] transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>

      <form onSubmit={handleSubmit} className="mt-2.5 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5">
          <label className="text-[11px] font-medium text-[#1F2A5F]/75">Hal.</label>
          <input
            type="number"
            min={0}
            step={1}
            value={currentInput}
            onChange={(e) => setCurrentInput(e.target.value)}
            placeholder="0"
            aria-label="Halaman saat ini"
            className="w-20 rounded-md border border-[#1F2A5F]/20 bg-white px-2 py-1 text-xs font-medium text-[#1F2A5F] placeholder:text-[#1F2A5F]/35 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
          />
          <span className="text-xs text-[#1F2A5F]/55">/</span>
          <input
            type="number"
            min={0}
            step={1}
            value={totalInput}
            onChange={(e) => setTotalInput(e.target.value)}
            placeholder="Total"
            aria-label="Total halaman"
            className="w-20 rounded-md border border-[#1F2A5F]/20 bg-white px-2 py-1 text-xs font-medium text-[#1F2A5F] placeholder:text-[#1F2A5F]/35 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1 rounded-md bg-[#1F2A5F] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#161F47] transition-colors cursor-pointer disabled:opacity-60"
        >
          <Check className="h-3 w-3 text-[#FECD71]" />
          {saving ? 'Menyimpan...' : 'Simpan'}
        </button>
      </form>
    </div>
  )
}
