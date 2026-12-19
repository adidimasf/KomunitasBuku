import { Star } from 'lucide-react'

export default function StarRating({
  value = 0,
  onChange,
  interactive = false,
  size = 'md',
  showValue = false,
}) {
  const sizeClass =
    size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-6 h-6' : 'w-4 h-4'

  return (
    <div className="inline-flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value)
        if (interactive) {
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange?.(star)}
              className="p-0.5 transition-transform hover:scale-110 cursor-pointer focus:outline-none"
              aria-label={`Beri rating ${star} bintang`}
            >
              <Star
                className={`${sizeClass} ${
                  star <= value
                    ? 'fill-[#FECD71] text-[#D19B2C]'
                    : 'fill-transparent text-[#1F2A5F]/25 hover:text-[#D19B2C]'
                }`}
              />
            </button>
          )
        }

        return (
          <Star
            key={star}
            className={`${sizeClass} ${
              filled
                ? 'fill-[#FECD71] text-[#D19B2C]'
                : 'fill-transparent text-[#1F2A5F]/20'
            }`}
          />
        )
      })}
      {showValue && (
        <span className="ml-1 text-xs font-medium text-[#1F2A5F]/75">
          {value > 0 ? value.toFixed(1) : 'Belum ada rating'}
        </span>
      )}
    </div>
  )
}
