export const READING_STATUS_LABELS = {
  tbr: 'TBR (To Be Read)',
  reading: 'Lagi Dibaca',
  finished: 'Selesai',
}

export const READING_STATUS_SHORT = {
  tbr: 'TBR',
  reading: 'Lagi Dibaca',
  finished: 'Selesai',
}

export const ROLE_LABELS = {
  admin: 'Admin',
  moderator: 'Moderator',
  member: 'Anggota',
}

export function getRoleBadgeClass(role) {
  if (role === 'admin') {
    return 'bg-[#FECD71] text-[#1F2A5F] border border-[#1F2A5F]/15'
  }
  if (role === 'moderator') {
    return 'bg-[#7A5C9C] text-white border border-[#7A5C9C]'
  }
  return 'bg-[#1F2A5F]/10 text-[#1F2A5F] border border-[#1F2A5F]/15'
}

export function getStatusBadgeClass(status) {
  if (status === 'tbr') {
    return 'bg-[#7A5C9C] text-white border border-[#7A5C9C]'
  }
  if (status === 'reading') {
    return 'bg-[#6396D8]/20 text-[#1F2A5F] border border-[#6396D8]'
  }
  if (status === 'finished') {
    return 'bg-[#1F2A5F] text-[#F6EED8] border border-[#1F2A5F]'
  }
  return 'bg-[#1F2A5F]/10 text-[#1F2A5F] border border-[#1F2A5F]/15'
}

export const DEFAULT_GENRES = [
  'Fiksi Sastra',
  'Novel',
  'Nonfiksi',
  'Esai & Memoar',
  'Filsafat',
  'Sejarah',
  'Puisi',
  'Pengembangan Diri',
  'Fantasi & Sci-Fi',
  'Misteri & Thriller',
  'Biografi',
  'Seni & Budaya',
]

export function formatIndonesianDate(dateInput, { includeTime = false } = {}) {
  if (!dateInput) return '-'
  const date = new Date(dateInput)
  if (Number.isNaN(date.getTime())) return '-'

  const options = {
    weekday: includeTime ? 'long' : undefined,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(includeTime
      ? {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }
      : {}),
  }

  const formatted = new Intl.DateTimeFormat('id-ID', options).format(date)
  return includeTime ? `${formatted} WIB` : formatted
}

export function formatRelativeTime(dateInput) {
  if (!dateInput) return ''
  const date = new Date(dateInput)
  if (Number.isNaN(date.getTime())) return ''

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSeconds < 60) return 'Baru saja'
  const diffMinutes = Math.floor(diffSeconds / 60)
  if (diffMinutes < 60) return `${diffMinutes} menit lalu`
  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours} jam lalu`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays} hari lalu`
  return formatIndonesianDate(dateInput)
}

export function getDisplayName(profile) {
  if (!profile) return 'Anggota Komunitas'
  return profile.full_name || (profile.username ? `@${profile.username}` : 'Anggota Komunitas')
}

export function getInitials(profile) {
  const name = profile?.full_name || profile?.username || 'SC'
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')
}

export const USERNAME_PATTERN = /^[a-z0-9_]+$/
export const USERNAME_MIN_LENGTH = 3
export const USERNAME_MAX_LENGTH = 30

export function normalizeUsername(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
}

export function validateUsername(value, { required = true } = {}) {
  const normalized = normalizeUsername(value)

  if (!normalized) {
    if (required) {
      return {
        valid: false,
        value: '',
        error: 'Username wajib diisi.',
      }
    }
    return {
      valid: true,
      value: null,
      error: null,
    }
  }

  if (!USERNAME_PATTERN.test(normalized)) {
    return {
      valid: false,
      value: normalized,
      error: 'Username hanya boleh berisi huruf kecil, angka, dan underscore (_).',
    }
  }

  if (normalized.length < USERNAME_MIN_LENGTH) {
    return {
      valid: false,
      value: normalized,
      error: `Username minimal ${USERNAME_MIN_LENGTH} karakter.`,
    }
  }

  if (normalized.length > USERNAME_MAX_LENGTH) {
    return {
      valid: false,
      value: normalized,
      error: `Username maksimal ${USERNAME_MAX_LENGTH} karakter.`,
    }
  }

  return {
    valid: true,
    value: normalized,
    error: null,
  }
}

export function normalizeExternalUrl(url) {
  if (!url) return ''
  const trimmed = url.trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

export function toDatetimeLocalValue(isoString) {
  if (!isoString) return ''
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function getReadingProgressPercent(currentPage, totalPages) {
  const current = Number(currentPage) || 0
  const total = Number(totalPages) || 0
  if (total <= 0) return 0
  return Math.min(100, Math.max(0, Math.round((current / total) * 100)))
}

export function formatReadingProgress(currentPage, totalPages) {
  const current = Number(currentPage) || 0
  const total = Number(totalPages) || 0
  if (total > 0) {
    return `hal. ${current} / ${total}`
  }
  if (current > 0) {
    return `hal. ${current}`
  }
  return ''
}
