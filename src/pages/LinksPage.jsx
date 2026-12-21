import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  ExternalLink,
  Link2,
  LogIn,
  MapPin,
  ShieldCheck,
  User,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getActiveLinks } from '../services/links'
import { getNextEvent } from '../services/events'
import { formatIndonesianDate } from '../utils/format'
import { getLinkIcon, isInternalLinkUrl, resolveLinkHref } from '../utils/linkIcons'

export default function LinksPage() {
  const { user, canModerate, isSupabaseConfigured } = useAuth()
  const [links, setLinks] = useState([])
  const [nextEvent, setNextEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let active = true

    async function loadLinksPageData() {
      if (!isSupabaseConfigured) {
        setLoading(false)
        return
      }

      setLoading(true)
      setErrorMessage('')

      try {
        const [linksRes, eventRes] = await Promise.allSettled([
          getActiveLinks(),
          getNextEvent(),
        ])

        if (!active) return

        if (linksRes.status === 'fulfilled') {
          setLinks(linksRes.value || [])
        } else {
          setErrorMessage('Tautan komunitas belum dapat dimuat saat ini.')
        }

        if (eventRes.status === 'fulfilled') {
          setNextEvent(eventRes.value || null)
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadLinksPageData()
    return () => {
      active = false
    }
  }, [isSupabaseConfigured])

  return (
    <div className="relative flex min-h-screen flex-col bg-[#F6EED8] text-[#1F2A5F]">
      {/* Subtle Logo Watermark Background */}
      <div
        className="fixed inset-0 z-0 flex items-center justify-center overflow-hidden pointer-events-none"
        aria-hidden="true"
      >
        <img
          src="/logo.png"
          alt=""
          draggable={false}
          className="w-[420px] sm:w-[520px] max-w-none translate-y-12 sm:translate-y-14 opacity-[0.08] mix-blend-multiply select-none"
        />
      </div>

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-10 pb-8 sm:pt-14 sm:pb-10">
        {/* Compact Brand Header */}
        <header className="flex flex-col items-center text-center">
          <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-[#1F2A5F]/15 bg-[#FFFDF8] p-2.5 shadow-xs">
            <img
              src="/logo.png"
              alt="Solace & Chapter Club"
              className="h-full w-full rounded-full object-contain"
            />
          </div>

          <h1 className="mt-4 font-display text-2xl tracking-tight text-[#1F2A5F] sm:text-[1.7rem]">
            Solace &amp; Chapter Club
          </h1>

          <p className="mt-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#7A5C9C]">
            Read. Walk. Gather.
          </p>

          <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#1F2A5F]/80">
            Ruang baca komunal untuk berbagi katalog buku, ulasan jujur, dan temu hangat{' '}
            <span className="font-display text-[#1F2A5F]">Lembar Berkelana</span>.
          </p>
        </header>

        {/* Optional Dynamic Next Lembar Berkelana Mini Card */}
        {!loading && nextEvent && (
          <section className="mt-6" aria-label="Jadwal Lembar Berkelana terdekat">
            <Link
              to="/beranda"
              className="group block overflow-hidden rounded-xl border border-[#1F2A5F]/18 bg-[#FFFDF8]/90 backdrop-blur-[2px] shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#6396D8] hover:shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-[#1F2A5F]/12 bg-[#FECD71] px-4 py-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#1F2A5F]">
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    <span className="font-display font-normal">Lembar Berkelana</span> Terdekat
                  </span>
                </span>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#1F2A5F]/80 transition-transform group-hover:translate-x-0.5">
                  Detail
                  <ArrowRight className="h-3 w-3" />
                </span>
              </div>

              <div className="px-4 py-3.5">
                <p className="text-sm font-bold leading-snug text-[#1F2A5F] group-hover:text-[#6396D8] transition-colors">
                  {nextEvent.title}
                </p>
                <div className="mt-2 space-y-1 text-xs text-[#1F2A5F]/75">
                  <p className="flex items-start gap-1.5">
                    <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6396D8]" />
                    <span>{formatIndonesianDate(nextEvent.event_date, { includeTime: true })}</span>
                  </p>
                  <p className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7A5C9C]" />
                    <span className="line-clamp-1">{nextEvent.location}</span>
                  </p>
                </div>
              </div>
            </Link>
          </section>
        )}

        {/* Dynamic Community Links List */}
        <section className="mt-6 flex-1" aria-label="Tautan cepat komunitas">
          {loading ? (
            <div className="space-y-3" role="status" aria-label="Memuat tautan komunitas">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3.5 rounded-xl border border-[#1F2A5F]/12 bg-[#FFFDF8]/80 px-4 py-3.5 animate-pulse"
                >
                  <div className="h-10 w-10 shrink-0 rounded-lg bg-[#1F2A5F]/10" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-2/3 rounded bg-[#1F2A5F]/12" />
                    <div className="h-2.5 w-1/2 rounded bg-[#1F2A5F]/8" />
                  </div>
                </div>
              ))}
              <p className="pt-1 text-center text-[11px] font-medium uppercase tracking-[0.16em] text-[#1F2A5F]/60">
                Memuat tautan...
              </p>
            </div>
          ) : links.length === 0 ? (
            <div className="zine-card rounded-xl px-5 py-8 text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#7A5C9C]/25 bg-[#7A5C9C]/10 text-[#7A5C9C]">
                <Link2 className="h-5 w-5" />
              </div>
              <h2 className="text-sm font-semibold text-[#1F2A5F]">
                {errorMessage || 'Belum ada tautan aktif'}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#1F2A5F]/75">
                Sementara itu, kamu tetap bisa menjelajahi katalog buku, ulasan anggota, dan agenda
                komunitas di halaman beranda.
              </p>
              <Link
                to="/beranda"
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[#1F2A5F] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#161F47] transition-colors"
              >
                Buka Beranda Komunitas
                <ArrowRight className="h-3.5 w-3.5 text-[#FECD71]" />
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {links.map((item) => {
                const Icon = getLinkIcon(item.icon)
                const isInternal = isInternalLinkUrl(item.url)
                const highlighted = Boolean(item.is_highlighted)

                const cardClass = highlighted
                  ? 'group flex w-full items-center gap-3.5 rounded-xl border border-[#1F2A5F]/20 bg-[#FECD71] px-4 py-3.5 text-[#1F2A5F] shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#1F2A5F]/35 hover:bg-[#F7C25B] hover:shadow-sm'
                  : 'group flex w-full items-center gap-3.5 rounded-xl border border-[#1F2A5F]/14 bg-[#FFFDF8]/90 backdrop-blur-[2px] px-4 py-3.5 text-[#1F2A5F] shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#6396D8] hover:shadow-sm'

                const iconWrapClass = highlighted
                  ? 'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1F2A5F]/12 text-[#1F2A5F]'
                  : 'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#6396D8]/14 text-[#1F2A5F] transition-colors group-hover:bg-[#6396D8]/22'

                const subtitleClass = highlighted
                  ? 'mt-0.5 text-xs leading-snug text-[#1F2A5F]/80'
                  : 'mt-0.5 text-xs leading-snug text-[#1F2A5F]/65'

                const innerContent = (
                  <>
                    <span className={iconWrapClass} aria-hidden="true">
                      <Icon className="h-5 w-5" />
                    </span>

                    <span className="min-w-0 flex-1 text-left">
                      <span className="block text-sm font-semibold leading-snug text-[#1F2A5F]">
                        {item.title}
                      </span>
                      {item.subtitle && (
                        <span className={`block ${subtitleClass}`}>{item.subtitle}</span>
                      )}
                    </span>

                    <span
                      className={`shrink-0 transition-transform group-hover:translate-x-0.5 ${
                        highlighted
                          ? 'text-[#1F2A5F]/75'
                          : 'text-[#1F2A5F]/45 group-hover:text-[#6396D8]'
                      }`}
                      aria-hidden="true"
                    >
                      {isInternal ? (
                        <ChevronRight className="h-4 w-4" />
                      ) : (
                        <ExternalLink className="h-4 w-4" />
                      )}
                    </span>
                  </>
                )

                return (
                  <li key={item.id}>
                    {isInternal ? (
                      <Link to={item.url.trim()} className={cardClass}>
                        {innerContent}
                      </Link>
                    ) : (
                      <a
                        href={resolveLinkHref(item.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cardClass}
                      >
                        {innerContent}
                      </a>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* Mini Footer */}
        <footer className="mt-10 border-t border-[#1F2A5F]/12 pt-5 text-center">
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs">
            <Link
              to="/beranda"
              className="font-medium text-[#1F2A5F]/75 hover:text-[#6396D8] transition-colors"
            >
              Beranda Komunitas
            </Link>
            <span className="text-[#1F2A5F]/30" aria-hidden="true">
              ·
            </span>
            {canModerate ? (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1 font-semibold text-[#7A5C9C] hover:text-[#1F2A5F] transition-colors"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Panel Moderasi
              </Link>
            ) : user ? (
              <Link
                to="/profile"
                className="inline-flex items-center gap-1 font-semibold text-[#1F2A5F]/80 hover:text-[#6396D8] transition-colors"
              >
                <User className="h-3.5 w-3.5" />
                Rak Buku Saya
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1 font-semibold text-[#1F2A5F]/80 hover:text-[#6396D8] transition-colors"
              >
                <LogIn className="h-3.5 w-3.5" />
                Masuk / Daftar Anggota
              </Link>
            )}
          </div>
          <p className="mt-2.5 text-[11px] text-[#1F2A5F]/55">
            © {new Date().getFullYear()} Solace &amp; Chapter Club
          </p>
        </footer>
      </main>
    </div>
  )
}
