import {
  MessageCircle,
  BookOpen,
  FileText,
  Instagram,
  Mail,
  Globe,
  Calendar,
  Sparkles,
  Link2,
} from 'lucide-react'

export const LINK_ICON_MAP = {
  'message-circle': MessageCircle,
  'book-open': BookOpen,
  'file-text': FileText,
  instagram: Instagram,
  mail: Mail,
  globe: Globe,
  calendar: Calendar,
  sparkles: Sparkles,
  link: Link2,
}

export const LINK_ICON_OPTIONS = [
  { value: 'message-circle', label: 'Obrolan / WhatsApp (message-circle)' },
  { value: 'book-open', label: 'Buku / Katalog (book-open)' },
  { value: 'file-text', label: 'Artikel / Formulir (file-text)' },
  { value: 'instagram', label: 'Instagram (instagram)' },
  { value: 'mail', label: 'Email / Kontak (mail)' },
  { value: 'globe', label: 'Website / Web (globe)' },
  { value: 'calendar', label: 'Jadwal / Acara (calendar)' },
  { value: 'sparkles', label: 'Sorotan / Spesial (sparkles)' },
  { value: 'link', label: 'Tautan Umum (link)' },
]

export function getLinkIcon(iconName) {
  return LINK_ICON_MAP[iconName] || Link2
}

export function isInternalLinkUrl(url) {
  if (!url) return false
  return url.trim().startsWith('/')
}

export function resolveLinkHref(url) {
  if (!url) return '#'
  const trimmed = url.trim()
  if (!trimmed) return '#'
  if (trimmed.startsWith('/')) return trimmed
  if (/^(https?:\/\/|mailto:)/i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}
