import { useState } from 'react'

const COVER_TONES = [
  'bg-[#1F2A5F] text-[#F6EED8]',
  'bg-[#7A5C9C] text-[#FFFDF8]',
  'bg-[#3A65A3] text-[#FFFDF8]',
  'bg-[#2C3A78] text-[#F6EED8]',
  'bg-[#624885] text-[#FFFDF8]',
  'bg-[#263C6B] text-[#F6EED8]',
]

function getToneForTitle(title = '') {
  let hash = 0
  for (let i = 0; i < title.length; i += 1) {
    hash = (hash * 31 + title.charCodeAt(i)) % COVER_TONES.length
  }
  return COVER_TONES[Math.abs(hash) % COVER_TONES.length]
}

export default function BookCover({
  coverUrl,
  title = 'Tanpa Judul',
  author = '',
  className = 'aspect-[2/3] w-full',
  size = 'md',
}) {
  const [imgError, setImgError] = useState(false)
  const hasImage = Boolean(coverUrl && !imgError)
  const tone = getToneForTitle(title)

  const titleSizeClass =
    size === 'sm'
      ? 'text-[11px] leading-tight line-clamp-3'
      : size === 'lg'
        ? 'text-lg leading-snug line-clamp-4'
        : 'text-sm leading-snug line-clamp-4'

  return (
    <div
      className={`relative overflow-hidden rounded-sm border border-[#1F2A5F]/15 bg-[#F6EED8] shrink-0 ${className}`}
    >
      {hasImage ? (
        <img
          src={coverUrl}
          alt={`Sampul buku ${title}`}
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div
          className={`flex h-full w-full flex-col justify-between p-3 select-none ${tone}`}
        >
          <div className="border-t border-b border-current/25 py-1.5">
            <span className="block text-[9px] font-semibold uppercase tracking-[0.12em] text-[#FECD71]">
              Solace &amp; Chapter
            </span>
          </div>
          <div className="my-auto py-2">
            <p className={`font-sans font-semibold ${titleSizeClass}`}>{title}</p>
            {author && size !== 'sm' && (
              <p className="mt-1.5 text-[11px] opacity-85 line-clamp-2">{author}</p>
            )}
          </div>
          <div className="h-[2px] w-8 bg-[#FECD71]" />
        </div>
      )}
    </div>
  )
}
