import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { getDisplayName, getInitials } from '../utils/format'

const SIZE_CLASSES = {
  xs: 'h-5 w-5 text-[9px]',
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-20 w-20 text-2xl',
}

const FALLBACK_PALETTE = [
  'bg-[#1F2A5F] text-[#F6EED8] ring-1 ring-[#1F2A5F]/15',
  'bg-[#6396D8] text-[#FFFDF8] ring-1 ring-[#6396D8]/30',
  'bg-[#7A5C9C] text-[#FFFDF8] ring-1 ring-[#7A5C9C]/30',
  'bg-[#FECD71] text-[#1F2A5F] ring-1 ring-[#1F2A5F]/15',
]

function getFallbackColorClass(seed = '') {
  const normalized = String(seed).trim().toLowerCase()
  if (!normalized) return FALLBACK_PALETTE[0]

  let hash = 0
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0
  }
  return FALLBACK_PALETTE[hash % FALLBACK_PALETTE.length]
}

export default function Avatar({
  profile,
  src,
  alt,
  name,
  size = 'md',
  previewable = false,
  className = '',
}) {
  const avatarUrl = src ?? profile?.avatar_url ?? ''
  const [failed, setFailed] = useState(false)
  const [lightboxOpen, setLightboxOpen] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [avatarUrl])

  useEffect(() => {
    if (!lightboxOpen) return undefined

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false)
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [lightboxOpen])

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md
  const label = alt || name || getDisplayName(profile)
  const initials = getInitials(profile)
  const canShowImage = Boolean(avatarUrl && !failed)
  const canPreview = Boolean(previewable && canShowImage)
  const captionName = name ?? profile?.full_name ?? ''

  const colorSeed = profile?.full_name || profile?.username || name || initials
  const surfaceClass = canShowImage
    ? 'bg-[#F6EED8] ring-1 ring-[#1F2A5F]/15'
    : getFallbackColorClass(colorSeed)

  const avatarContent = canShowImage ? (
    <img
      src={avatarUrl}
      alt={label}
      loading="lazy"
      onError={() => {
        setFailed(true)
        setLightboxOpen(false)
      }}
      className="h-full w-full object-cover"
    />
  ) : (
    <span>{initials}</span>
  )

  const baseClass = `inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold select-none ${sizeClass} ${surfaceClass} ${className}`

  return (
    <>
      {canPreview ? (
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          title="Lihat foto profil"
          aria-label={`Lihat foto profil ${label}`}
          className={`${baseClass} cursor-pointer transition-all hover:ring-2 hover:ring-[#6396D8] focus:outline-none focus:ring-2 focus:ring-[#6396D8]`}
        >
          {avatarContent}
        </button>
      ) : (
        <span className={baseClass} aria-label={label}>
          {avatarContent}
        </span>
      )}

      {lightboxOpen &&
        canShowImage &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={captionName ? `Foto profil ${captionName}` : 'Pratinjau foto profil'}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2A5F]/75 p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex w-full max-w-md flex-col items-center"
            >
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Tutup pratinjau foto"
                className="absolute -top-3 -right-2 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#1F2A5F]/15 bg-[#FFFDF8] text-[#1F2A5F] shadow-md transition-colors hover:bg-[#FECD71] cursor-pointer sm:-right-3"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="w-full overflow-hidden rounded-lg border border-[#F6EED8]/25 bg-[#FFFDF8] p-2 shadow-2xl">
                <img
                  src={avatarUrl}
                  alt={label}
                  className="mx-auto max-h-[80vh] w-full rounded-md object-contain"
                />
              </div>

              {captionName && (
                <p className="mt-3 max-w-full truncate rounded-full border border-[#F6EED8]/20 bg-[#1F2A5F]/85 px-4 py-1.5 text-sm font-semibold text-[#F6EED8] shadow-sm">
                  {captionName}
                </p>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  )
}
