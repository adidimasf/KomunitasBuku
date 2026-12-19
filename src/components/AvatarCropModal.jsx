import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Loader2, Move, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react'

const STAGE_SIZE = 280
const CROP_DIAMETER = 232
const MIN_ZOOM = 1
const MAX_ZOOM = 3

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function getDistance(p1, p2) {
  return Math.hypot(p2.x - p1.x, p2.y - p1.y)
}

export default function AvatarCropModal({
  isOpen,
  imageUrl,
  onClose,
  onConfirm,
  onImageError,
  saving = false,
}) {
  const stageRef = useRef(null)
  const pointersRef = useRef(new Map())
  const dragStartRef = useRef(null)
  const pinchStartRef = useRef(null)

  const [naturalSize, setNaturalSize] = useState(null)
  const [imageError, setImageError] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })

  // Reset crop state whenever a new image opens
  useEffect(() => {
    if (!isOpen) return
    setNaturalSize(null)
    setImageError(false)
    setZoom(1)
    setOffset({ x: 0, y: 0 })
    pointersRef.current.clear()
    dragStartRef.current = null
    pinchStartRef.current = null
  }, [isOpen, imageUrl])

  // Close on Escape and lock body scroll while open
  useEffect(() => {
    if (!isOpen) return undefined

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) {
        onClose?.()
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, saving, onClose])

  const getScaleAndBounds = useCallback(
    (nextZoom, size = naturalSize) => {
      if (!size || !size.width || !size.height) {
        return { scale: 1, displayW: CROP_DIAMETER, displayH: CROP_DIAMETER, maxX: 0, maxY: 0 }
      }
      const baseScale = Math.max(CROP_DIAMETER / size.width, CROP_DIAMETER / size.height)
      const scale = baseScale * nextZoom
      const displayW = size.width * scale
      const displayH = size.height * scale
      const maxX = Math.max(0, (displayW - CROP_DIAMETER) / 2)
      const maxY = Math.max(0, (displayH - CROP_DIAMETER) / 2)
      return { scale, displayW, displayH, maxX, maxY }
    },
    [naturalSize]
  )

  const updateZoomKeepingFocus = useCallback(
    (nextZoomRaw) => {
      const nextZoom = clamp(Number(nextZoomRaw) || MIN_ZOOM, MIN_ZOOM, MAX_ZOOM)
      setZoom((prevZoom) => {
        if (!naturalSize) return nextZoom
        const ratio = nextZoom / prevZoom
        const { maxX, maxY } = getScaleAndBounds(nextZoom)
        setOffset((prevOffset) => ({
          x: clamp(prevOffset.x * ratio, -maxX, maxX),
          y: clamp(prevOffset.y * ratio, -maxY, maxY),
        }))
        return nextZoom
      })
    },
    [naturalSize, getScaleAndBounds]
  )

  // Attach non-passive wheel listener for smooth desktop zoom without page scroll
  useEffect(() => {
    const stageEl = stageRef.current
    if (!isOpen || !stageEl) return undefined

    const handleWheel = (e) => {
      e.preventDefault()
      if (saving || !naturalSize) return
      const delta = -e.deltaY * 0.0022
      updateZoomKeepingFocus(zoom + delta)
    }

    stageEl.addEventListener('wheel', handleWheel, { passive: false })
    return () => {
      stageEl.removeEventListener('wheel', handleWheel)
    }
  }, [isOpen, saving, naturalSize, zoom, updateZoomKeepingFocus])

  if (!isOpen || !imageUrl || typeof document === 'undefined') {
    return null
  }

  const { scale, displayW, displayH, maxX, maxY } = getScaleAndBounds(zoom)
  const isModified = zoom > 1.001 || Math.abs(offset.x) > 0.5 || Math.abs(offset.y) > 0.5

  const handlePointerDown = (e) => {
    if (saving || !naturalSize) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    const active = Array.from(pointersRef.current.values())
    if (active.length === 1) {
      dragStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        offsetX: offset.x,
        offsetY: offset.y,
      }
      pinchStartRef.current = null
    } else if (active.length === 2) {
      pinchStartRef.current = {
        distance: getDistance(active[0], active[1]),
        zoom,
      }
      dragStartRef.current = null
    }
  }

  const handlePointerMove = (e) => {
    if (!pointersRef.current.has(e.pointerId) || saving || !naturalSize) return
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

    const active = Array.from(pointersRef.current.values())
    if (active.length === 2 && pinchStartRef.current) {
      const dist = getDistance(active[0], active[1])
      if (pinchStartRef.current.distance > 0) {
        const nextZoom = clamp(
          pinchStartRef.current.zoom * (dist / pinchStartRef.current.distance),
          MIN_ZOOM,
          MAX_ZOOM
        )
        const bounds = getScaleAndBounds(nextZoom)
        const ratio = nextZoom / zoom
        setZoom(nextZoom)
        setOffset((prev) => ({
          x: clamp(prev.x * ratio, -bounds.maxX, bounds.maxX),
          y: clamp(prev.y * ratio, -bounds.maxY, bounds.maxY),
        }))
      }
      return
    }

    if (active.length === 1 && dragStartRef.current) {
      const dx = e.clientX - dragStartRef.current.clientX
      const dy = e.clientY - dragStartRef.current.clientY
      setOffset({
        x: clamp(dragStartRef.current.offsetX + dx, -maxX, maxX),
        y: clamp(dragStartRef.current.offsetY + dy, -maxY, maxY),
      })
    }
  }

  const handlePointerUpOrCancel = (e) => {
    pointersRef.current.delete(e.pointerId)
    const remaining = Array.from(pointersRef.current.values())
    if (remaining.length === 1) {
      dragStartRef.current = {
        clientX: remaining[0].x,
        clientY: remaining[0].y,
        offsetX: offset.x,
        offsetY: offset.y,
      }
      pinchStartRef.current = null
    } else {
      dragStartRef.current = null
      pinchStartRef.current = null
    }
  }

  const handleReset = () => {
    setZoom(1)
    setOffset({ x: 0, y: 0 })
  }

  const handleConfirm = () => {
    if (!naturalSize || saving) return

    const dx = (displayW - CROP_DIAMETER) / 2 - offset.x
    const dy = (displayH - CROP_DIAMETER) / 2 - offset.y

    const cropArea = {
      x: dx / scale,
      y: dy / scale,
      width: CROP_DIAMETER / scale,
      height: CROP_DIAMETER / scale,
    }

    onConfirm?.(cropArea)
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-crop-title"
      onClick={() => {
        if (!saving) onClose?.()
      }}
      className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-[#1F2A5F]/75 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-lg border border-[#1F2A5F]/20 bg-[#FFFDF8] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1F2A5F]/12 bg-[#F6EED8]/55 px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C9C]">
              Foto Profil
            </p>
            <h2 id="avatar-crop-title" className="mt-0.5 font-display text-lg text-[#1F2A5F]">
              Atur Foto Profil
            </h2>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => onClose?.()}
            aria-label="Tutup modal"
            className="rounded-full p-1.5 text-[#1F2A5F]/70 transition-colors hover:bg-[#1F2A5F]/10 hover:text-[#1F2A5F] cursor-pointer disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Crop Workspace */}
        <div className="px-5 pt-5 pb-4">
          <div className="flex flex-col items-center">
            <div
              ref={stageRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUpOrCancel}
              onPointerCancel={handlePointerUpOrCancel}
              style={{ width: STAGE_SIZE, height: STAGE_SIZE, touchAction: 'none' }}
              className={`relative overflow-hidden rounded-lg border border-[#1F2A5F]/15 bg-[#F6EED8] touch-none select-none ${
                saving ? 'cursor-wait' : 'cursor-grab active:cursor-grabbing'
              }`}
            >
              {!naturalSize && !imageError && (
                <div className="absolute inset-0 flex items-center justify-center text-[#1F2A5F]/65">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              )}

              {imageError ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-xs text-[#9E2A3B]">
                  <p className="font-semibold">Gambar tidak dapat ditampilkan.</p>
                  <p className="mt-1 text-[#1F2A5F]/65">
                    Pilih file JPG, PNG, atau WebP lain yang valid.
                  </p>
                </div>
              ) : (
                <img
                  src={imageUrl}
                  alt="Pratinjau potong foto profil"
                  draggable={false}
                  onLoad={(e) => {
                    const img = e.currentTarget
                    const w = img.naturalWidth || img.width
                    const h = img.naturalHeight || img.height
                    if (!w || !h) {
                      setImageError(true)
                      onImageError?.()
                      return
                    }
                    setNaturalSize({ width: w, height: h })
                  }}
                  onError={() => {
                    setImageError(true)
                    onImageError?.()
                  }}
                  style={
                    naturalSize
                      ? {
                          width: `${displayW}px`,
                          height: `${displayH}px`,
                          transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                        }
                      : { opacity: 0 }
                  }
                  className="pointer-events-none absolute top-1/2 left-1/2 max-w-none select-none"
                />
              )}

              {/* Circular Cutout Mask */}
              {naturalSize && !imageError && (
                <div
                  style={{ width: CROP_DIAMETER, height: CROP_DIAMETER }}
                  className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#FFFDF8] shadow-[0_0_0_9999px_rgba(31,42,95,0.58)]"
                />
              )}
            </div>

            <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] text-[#1F2A5F]/65">
              <Move className="h-3 w-3 text-[#6396D8]" />
              Geser foto atau atur zoom agar pas di dalam lingkaran.
            </p>
          </div>

          {/* Zoom Controls */}
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#1F2A5F]/80">
                Perbesar ({zoom.toFixed(1)}×)
              </span>
              {isModified && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6396D8] hover:text-[#1F2A5F] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="h-3 w-3" />
                  Atur ulang
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={saving || zoom <= MIN_ZOOM}
                onClick={() => updateZoomKeepingFocus(zoom - 0.15)}
                aria-label="Perkecil"
                className="rounded-md p-1 text-[#1F2A5F]/75 hover:bg-[#1F2A5F]/8 hover:text-[#1F2A5F] cursor-pointer disabled:opacity-35"
              >
                <ZoomOut className="h-4 w-4" />
              </button>

              <input
                type="range"
                min={MIN_ZOOM}
                max={MAX_ZOOM}
                step={0.01}
                value={zoom}
                disabled={saving || !naturalSize}
                onChange={(e) => updateZoomKeepingFocus(Number(e.target.value))}
                aria-label="Atur zoom foto profil"
                className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-[#1F2A5F]/15 accent-[#6396D8] disabled:opacity-50"
              />

              <button
                type="button"
                disabled={saving || zoom >= MAX_ZOOM}
                onClick={() => updateZoomKeepingFocus(zoom + 0.15)}
                aria-label="Perbesar"
                className="rounded-md p-1 text-[#1F2A5F]/75 hover:bg-[#1F2A5F]/8 hover:text-[#1F2A5F] cursor-pointer disabled:opacity-35"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[#1F2A5F]/12 bg-[#F6EED8]/35 px-5 py-3.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => onClose?.()}
            className="rounded-md border border-[#1F2A5F]/20 bg-[#FFFDF8] px-4 py-2 text-xs font-semibold text-[#1F2A5F] transition-colors hover:border-[#1F2A5F]/40 hover:bg-[#F6EED8]/60 cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>

          <button
            type="button"
            disabled={saving || !naturalSize || imageError}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1F2A5F] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#161F47] cursor-pointer disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FECD71]" />
                Menyimpan...
              </>
            ) : (
              <>
                <Check className="h-3.5 w-3.5 text-[#FECD71]" />
                Simpan Foto
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
