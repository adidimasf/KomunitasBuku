import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  Calendar,
  MapPin,
  ExternalLink,
  Instagram,
  Feather,
  Sparkles,
  MessageSquareQuote,
  MessageCircle,
  Footprints,
  Trees,
  Users,
  Camera,
  Globe,
  Mail,
  CheckCircle2,
  ChevronDown,
  Handshake,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getCurrentlyReadingFeed } from '../services/readingLogs'
import { getRecentReviews } from '../services/reviews'
import { getUpcomingEvents } from '../services/events'
import { getEventRsvpsMap } from '../services/eventRsvps'
import { getMembersWithSubstack } from '../services/profiles'
import {
  COMMUNITY_INFO,
  ABOUT_DATA,
  ACTIVITIES,
  GALLERY_ITEMS,
  COLLAB_INFO,
  FAQ_ITEMS,
} from '../data/community'
import Avatar from '../components/Avatar'
import BookCover from '../components/BookCover'
import StarRating from '../components/StarRating'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'
import EventRsvpControls from '../components/EventRsvpControls'
import MemberLink from '../components/MemberLink'
import { ReadingProgressBar } from '../components/ReadingProgressEditor'
import {
  formatIndonesianDate,
  formatReadingProgress,
  formatRelativeTime,
  getDisplayName,
  getStatusBadgeClass,
  normalizeExternalUrl,
} from '../utils/format'

const ICON_MAP = {
  BookOpen,
  MessageCircle,
  Footprints,
  Trees,
  Users,
}

const ACCENT_STYLES = {
  havelock: {
    iconBg: 'bg-[#6396D8]/18 text-[#1F2A5F]',
    borderTop: 'border-t-[#6396D8]',
    badge: 'bg-[#6396D8]/15 text-[#1F2A5F]',
    placeholderBg: 'bg-[#6396D8]/12',
  },
  lavender: {
    iconBg: 'bg-[#7A5C9C]/15 text-[#7A5C9C]',
    borderTop: 'border-t-[#7A5C9C]',
    badge: 'bg-[#7A5C9C]/15 text-[#7A5C9C]',
    placeholderBg: 'bg-[#7A5C9C]/12',
  },
  mustard: {
    iconBg: 'bg-[#FECD71]/70 text-[#1F2A5F]',
    borderTop: 'border-t-[#FECD71]',
    badge: 'bg-[#FECD71]/60 text-[#1F2A5F]',
    placeholderBg: 'bg-[#FECD71]/25',
  },
}

export default function HomePage() {
  const { user, isSupabaseConfigured } = useAuth()
  const [loading, setLoading] = useState(true)
  const [currentlyReading, setCurrentlyReading] = useState([])
  const [recentReviews, setRecentReviews] = useState([])
  const [upcomingEvents, setUpcomingEvents] = useState([])
  const [eventRsvps, setEventRsvps] = useState({})
  const [substackWriters, setSubstackWriters] = useState([])
  const [openFaqId, setOpenFaqId] = useState(FAQ_ITEMS[0]?.id || null)

  const nextEvent = upcomingEvents[0] || null
  const otherUpcomingEvents = upcomingEvents.slice(1)

  const handleRsvpChange = (eventId, refreshedSummary) => {
    setEventRsvps((prev) => ({
      ...prev,
      [eventId]: refreshedSummary,
    }))
  }

  useEffect(() => {
    let active = true

    async function loadHomeData() {
      if (!isSupabaseConfigured) {
        setLoading(false)
        return
      }
      setLoading(true)
      try {
        const [readingRes, reviewsRes, eventsRes, writersRes] = await Promise.allSettled([
          getCurrentlyReadingFeed(6),
          getRecentReviews(6),
          getUpcomingEvents(5),
          getMembersWithSubstack(4),
        ])

        if (!active) return
        if (readingRes.status === 'fulfilled') setCurrentlyReading(readingRes.value)
        if (reviewsRes.status === 'fulfilled') setRecentReviews(reviewsRes.value)
        if (writersRes.status === 'fulfilled') setSubstackWriters(writersRes.value)

        if (eventsRes.status === 'fulfilled') {
          const eventsList = eventsRes.value || []
          setUpcomingEvents(eventsList)
          if (eventsList.length > 0) {
            try {
              const rsvpsMap = await getEventRsvpsMap(
                eventsList.map((e) => e.id),
                user?.id || null
              )
              if (active) setEventRsvps(rsvpsMap)
            } catch {
              // Keep default empty RSVP map on read error
            }
          }
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadHomeData()
    return () => {
      active = false
    }
  }, [isSupabaseConfigured, user?.id])

  const collabMailto = `mailto:${COLLAB_INFO.email}?subject=${encodeURIComponent(COLLAB_INFO.emailSubject)}`

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {/* 1. Hero Section */}
      <section className="border-b border-[#1F2A5F]/15 pb-10 sm:pb-14">
        <div className="grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#7A5C9C]/25 bg-[#7A5C9C]/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#7A5C9C]">
                <Sparkles className="h-3.5 w-3.5" />
                {COMMUNITY_INFO.name}
              </span>
              <span className="inline-flex items-center rounded-full bg-[#FECD71] px-3 py-1 font-display text-xs tracking-wide text-[#1F2A5F]">
                {COMMUNITY_INFO.tagline}
              </span>
            </div>

            <h1 className="mt-4 font-display text-3xl leading-[1.2] text-[#1F2A5F] sm:text-4xl lg:text-[2.85rem]">
              {COMMUNITY_INFO.heroHeadline}
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#1F2A5F]/80 sm:text-lg">
              Dari buku yang sedang terbuka di meja malam hingga kopdar hangat di{' '}
              <span className="font-display text-[#1F2A5F]">Lembar Berkelana</span>{' '}
              akhir pekan—temukan teman baca, susun rak bukumu sendiri, dan bertukar
              ulasan tanpa tergesa.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/books"
                className="inline-flex items-center gap-2 rounded-md bg-[#1F2A5F] px-5 py-3 text-sm font-semibold text-white hover:bg-[#161F47] transition-colors"
              >
                <BookOpen className="h-4 w-4 text-[#FECD71]" />
                Jelajahi Katalog Buku
                <ArrowRight className="h-4 w-4" />
              </Link>
              {user ? (
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-2 rounded-md border border-[#7A5C9C] bg-[#FFFDF8] px-5 py-3 text-sm font-semibold text-[#7A5C9C] hover:bg-[#7A5C9C] hover:text-white transition-colors"
                >
                  Buka Rak Buku Saya
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-md border border-[#7A5C9C] bg-[#FFFDF8] px-5 py-3 text-sm font-semibold text-[#7A5C9C] hover:bg-[#7A5C9C] hover:text-white transition-colors"
                >
                  Gabung / Masuk Anggota
                </Link>
              )}
            </div>
          </div>

          {/* 3 Mini Snapshot Cards */}
          <div className="lg:col-span-4">
            <div className="zine-card rounded-md p-5 sm:p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C9C]">
                Sekilas Komunitas
              </p>
              <div className="mt-4 divide-y divide-[#1F2A5F]/10">
                {COMMUNITY_INFO.snapshots.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/70">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-xs text-[#1F2A5F]/65">{item.hint}</p>
                    </div>
                    <span className="shrink-0 font-display text-base text-[#1F2A5F] sm:text-lg">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Section "Tentang Solace & Chapter Club" */}
      <section className="border-b border-[#1F2A5F]/15 py-10 sm:py-14">
        <div className="max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A5C9C]">
            {ABOUT_DATA.eyebrow}
          </p>
          <h2 className="mt-1 font-display text-2xl text-[#1F2A5F] sm:text-3xl">
            {ABOUT_DATA.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#1F2A5F]/80 sm:text-base">
            {ABOUT_DATA.lead}
          </p>
        </div>

        {/* Apa, Kapan, Kenapa */}
        <div className="mt-7 grid gap-4 md:grid-cols-3">
          {ABOUT_DATA.story.map((item) => (
            <div key={item.label} className="zine-card rounded-md p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#6396D8]">
                {item.label}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#1F2A5F]/85">{item.text}</p>
            </div>
          ))}
        </div>

        {/* 3 Kartu Pembeda Utama */}
        <div className="mt-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1F2A5F]/70">
            Yang Membedakan Kami
          </p>
          <div className="mt-3.5 grid gap-4 md:grid-cols-3">
            {ABOUT_DATA.differentiators.map((diff, idx) => {
              const style = ACCENT_STYLES[diff.accent] || ACCENT_STYLES.havelock
              return (
                <div
                  key={diff.title}
                  className={`zine-card rounded-md border-t-[3px] ${style.borderTop} p-5`}
                >
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${style.badge}`}
                  >
                    {idx + 1}
                  </span>
                  <h3 className="mt-3 text-base font-bold text-[#1F2A5F]">{diff.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#1F2A5F]/75">
                    {diff.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>

        {/* 3 Kartu Makna Tagline: Read. Walk. Gather. */}
        <div className="mt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1F2A5F]/70">
              Makna di Balik Tagline
            </p>
            <span className="font-display text-xs text-[#7A5C9C]">
              {COMMUNITY_INFO.tagline}
            </span>
          </div>
          <div className="mt-3.5 grid gap-4 md:grid-cols-3">
            {ABOUT_DATA.taglineMeanings.map((item) => {
              const Icon = ICON_MAP[item.icon] || BookOpen
              const style = ACCENT_STYLES[item.accent] || ACCENT_STYLES.havelock
              return (
                <div key={item.word} className="zine-card rounded-md p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-display text-xl text-[#1F2A5F]">{item.word}</span>
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-md ${style.iconBg}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-[#7A5C9C]">
                    {item.subtitle}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#1F2A5F]/75">
                    {item.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 3. Section "Kegiatan & Jadwal" */}
      <section className="border-b border-[#1F2A5F]/15 py-10 sm:py-14">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A5C9C]">
            Ritme Pertemuan
          </p>
          <h2 className="mt-1 font-display text-2xl text-[#1F2A5F] sm:text-3xl">
            Kegiatan &amp; Jadwal
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#1F2A5F]/80">
            Empat format pertemuan yang merawat kebiasaan membaca sekaligus mengajakmu mengenal
            ruang kota bersama, lengkap dengan agenda{' '}
            <span className="font-display text-[#1F2A5F]">Lembar Berkelana</span> terdekat.
          </p>
        </div>

        <div className="mt-7 grid items-start gap-6 lg:grid-cols-12">
          {/* 4 Kartu Activities */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {ACTIVITIES.map((activity) => {
              const Icon = ICON_MAP[activity.icon] || BookOpen
              const style = ACCENT_STYLES[activity.accent] || ACCENT_STYLES.havelock
              return (
                <article
                  key={activity.id}
                  className="zine-card flex flex-col justify-between rounded-md p-5 hover:border-[#6396D8] transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-md ${style.iconBg}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${style.badge}`}
                      >
                        {activity.frequency}
                      </span>
                    </div>
                    <h3
                      className={`mt-4 text-base text-[#1F2A5F] ${
                        activity.isBrandProgram ? 'font-display' : 'font-bold'
                      }`}
                    >
                      {activity.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#1F2A5F]/75">
                      {activity.description}
                    </p>
                  </div>
                </article>
              )
            })}
          </div>

          {/* Live Card: Jadwal Lembar Berkelana Berikutnya + RSVP */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-md border border-[#1F2A5F]/20 bg-[#FFFDF8] shadow-xs">
              <div className="flex items-center justify-between border-b border-[#1F2A5F]/15 bg-[#FECD71] px-5 py-3.5">
                <span className="font-display text-xs tracking-wide text-[#1F2A5F] sm:text-sm">
                  Jadwal Lembar Berkelana Berikutnya
                </span>
                <Calendar className="h-4 w-4 shrink-0 text-[#1F2A5F]" />
              </div>

              <div className="p-5 sm:p-6">
                {loading ? (
                  <LoadingState label="Memuat jadwal..." compact />
                ) : nextEvent ? (
                  <div>
                    <h3 className="text-lg font-bold leading-snug text-[#1F2A5F]">
                      {nextEvent.title}
                    </h3>
                    <div className="mt-3 space-y-2 text-xs text-[#1F2A5F]/80">
                      <p className="flex items-start gap-2">
                        <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6396D8]" />
                        <span>
                          {formatIndonesianDate(nextEvent.event_date, { includeTime: true })}
                        </span>
                      </p>
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7A5C9C]" />
                        <span>{nextEvent.location}</span>
                      </p>
                    </div>
                    {nextEvent.description && (
                      <p className="mt-3 text-sm leading-relaxed text-[#1F2A5F]/75">
                        {nextEvent.description}
                      </p>
                    )}

                    <EventRsvpControls
                      eventId={nextEvent.id}
                      summary={eventRsvps[nextEvent.id]}
                      onChange={handleRsvpChange}
                    />

                    {nextEvent.registration_url && (
                      <a
                        href={normalizeExternalUrl(nextEvent.registration_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#FECD71] px-4 py-2.5 text-xs font-bold tracking-wide text-[#1F2A5F] hover:bg-[#F3BE56] transition-colors"
                      >
                        <span>
                          Daftar{' '}
                          <span className="font-display font-normal">
                            Lembar Berkelana
                          </span>
                        </span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="py-2 text-sm text-[#1F2A5F]/80">
                    <p className="font-semibold text-[#1F2A5F]">
                      Belum ada jadwal{' '}
                      <span className="font-display font-normal">Lembar Berkelana</span> terdekat.
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#1F2A5F]/70">
                      Pantau terus halaman ini atau Instagram {COMMUNITY_INFO.instagramHandle} untuk
                      pengumuman temu baca berikutnya.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Additional Upcoming Lembar Berkelana Events */}
        {!loading && otherUpcomingEvents.length > 0 && (
          <div className="mt-8 border-t border-[#1F2A5F]/12 pt-6">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C9C]">
                Agenda Mendatang
              </p>
              <h3 className="mt-0.5 font-display text-lg text-[#1F2A5F] sm:text-xl">
                Jadwal Lembar Berkelana Lainnya
              </h3>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {otherUpcomingEvents.map((ev) => (
                <article
                  key={ev.id}
                  className="zine-card flex flex-col justify-between rounded-md p-4"
                >
                  <div>
                    <h4 className="text-base font-bold leading-snug text-[#1F2A5F]">
                      {ev.title}
                    </h4>
                    <div className="mt-2 space-y-1 text-xs text-[#1F2A5F]/80">
                      <p className="flex items-start gap-2">
                        <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6396D8]" />
                        <span>{formatIndonesianDate(ev.event_date, { includeTime: true })}</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7A5C9C]" />
                        <span>{ev.location}</span>
                      </p>
                    </div>
                    {ev.description && (
                      <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#1F2A5F]/75">
                        {ev.description}
                      </p>
                    )}
                  </div>

                  <div>
                    <EventRsvpControls
                      eventId={ev.id}
                      summary={eventRsvps[ev.id]}
                      onChange={handleRsvpChange}
                      compact
                    />
                    {ev.registration_url && (
                      <a
                        href={normalizeExternalUrl(ev.registration_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#1F2A5F] underline decoration-[#6396D8] underline-offset-4 hover:text-[#6396D8]"
                      >
                        Tautan Pendaftaran
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 4. Section "Meja Baca & Ulasan Anggota" (Live Supabase Feeds) */}
      <section className="border-b border-[#1F2A5F]/15 py-10 sm:py-14">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Lagi Dibaca Sekarang */}
          <div className="lg:col-span-5">
            <div className="flex items-end justify-between border-b border-[#1F2A5F]/15 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C9C]">
                  Meja Baca Anggota
                </p>
                <h2 className="mt-1 font-display text-xl text-[#1F2A5F] sm:text-2xl">
                  Lagi Dibaca Sekarang
                </h2>
              </div>
              <Link
                to="/books"
                className="text-xs font-semibold text-[#1F2A5F] underline decoration-[#6396D8] decoration-2 underline-offset-4 hover:text-[#6396D8] transition-colors"
              >
                Lihat katalog →
              </Link>
            </div>

            <div className="mt-5">
              {loading ? (
                <LoadingState label="Memuat bacaan anggota..." compact />
              ) : currentlyReading.length === 0 ? (
                <EmptyState
                  icon={BookOpen}
                  title="Belum ada yang mencatat bacaan aktif"
                  description="Mulai tandai buku sebagai 'Lagi Dibaca' dari katalog agar teman-teman tahu apa yang sedang menemani harimu."
                  action={
                    <Link
                      to="/books"
                      className="rounded-md bg-[#1F2A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#161F47]"
                    >
                      Pilih Buku
                    </Link>
                  }
                />
              ) : (
                <div className="divide-y divide-[#1F2A5F]/10 zine-card rounded-md overflow-hidden">
                  {currentlyReading.map((item) => {
                    const book = item.books
                    if (!book) return null
                    const progressText = formatReadingProgress(
                      item.current_page,
                      item.total_pages
                    )
                    return (
                      <article
                        key={item.id}
                        className="flex items-start gap-3.5 p-4 hover:bg-[#F6EED8]/50 transition-colors"
                      >
                        <Link to={`/books/${book.id}`} className="shrink-0">
                          <BookCover
                            coverUrl={book.cover_url}
                            title={book.title}
                            author={book.author}
                            size="sm"
                            className="h-16 w-11"
                          />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F2A5F]/80">
                              <Avatar profile={item.profile} size="xs" variant="havelock" />
                              <MemberLink
                                profile={item.profile}
                                className="font-semibold text-[#1F2A5F]"
                              />
                            </p>
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${getStatusBadgeClass('reading')}`}
                            >
                              Lagi Dibaca
                            </span>
                            {progressText && (
                              <span className="inline-block rounded-full bg-[#6396D8]/15 px-2 py-0.5 text-[10px] font-semibold text-[#1F2A5F]">
                                {progressText}
                              </span>
                            )}
                          </div>
                          <Link
                            to={`/books/${book.id}`}
                            className="mt-1 block truncate text-sm font-semibold text-[#1F2A5F] hover:text-[#6396D8] transition-colors"
                          >
                            {book.title}
                          </Link>
                          <p className="truncate text-xs text-[#1F2A5F]/70">{book.author}</p>
                          {Number(item.total_pages) > 0 && (
                            <ReadingProgressBar
                              currentPage={item.current_page}
                              totalPages={item.total_pages}
                              showLabel={false}
                              className="mt-1.5 max-w-[200px]"
                            />
                          )}
                          <p className="mt-1 text-[11px] text-[#1F2A5F]/55">
                            {formatRelativeTime(item.updated_at)}
                          </p>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Ulasan & Rating Terbaru */}
          <div className="lg:col-span-7">
            <div className="flex items-end justify-between border-b border-[#1F2A5F]/15 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C9C]">
                  Catatan &amp; Kesan
                </p>
                <h2 className="mt-1 font-display text-xl text-[#1F2A5F] sm:text-2xl">
                  Ulasan Terbaru Komunitas
                </h2>
              </div>
              <Link
                to="/books"
                className="text-xs font-semibold text-[#1F2A5F] underline decoration-[#6396D8] decoration-2 underline-offset-4 hover:text-[#6396D8] transition-colors"
              >
                Tulis ulasan →
              </Link>
            </div>

            <div className="mt-5">
              {loading ? (
                <LoadingState label="Memuat ulasan terbaru..." compact />
              ) : recentReviews.length === 0 ? (
                <EmptyState
                  icon={MessageSquareQuote}
                  title="Belum ada ulasan buku"
                  description="Jadilah pembaca pertama yang meninggalkan rating dan catatan singkat tentang buku favoritmu."
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {recentReviews.map((review) => {
                    const book = review.books
                    return (
                      <article
                        key={review.id}
                        className="zine-card flex flex-col justify-between rounded-md p-4 hover:border-[#6396D8] transition-colors"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link
                                to={book ? `/books/${book.id}` : '/books'}
                                className="text-sm font-semibold text-[#1F2A5F] hover:text-[#6396D8] line-clamp-1 transition-colors"
                              >
                                {book?.title || 'Buku Komunitas'}
                              </Link>
                              {book?.author && (
                                <p className="text-xs text-[#1F2A5F]/65 line-clamp-1">
                                  {book.author}
                                </p>
                              )}
                            </div>
                            <StarRating value={review.rating} size="sm" />
                          </div>

                          <p className="mt-3 text-sm leading-relaxed text-[#1F2A5F]/85 line-clamp-3">
                            {review.content
                              ? `“${review.content}”`
                              : 'Memberikan penilaian bintang tanpa catatan tambahan.'}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#1F2A5F]/10 pt-3 text-xs text-[#1F2A5F]/65">
                          <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[#1F2A5F]/85">
                            <Avatar profile={review.profile} size="xs" />
                            <MemberLink profile={review.profile} className="truncate" />
                          </span>
                          <span className="shrink-0">{formatRelativeTime(review.created_at)}</span>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Section "Galeri Kegiatan" */}
      <section className="border-b border-[#1F2A5F]/15 py-10 sm:py-14">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A5C9C]">
              Arsip Kebersamaan
            </p>
            <h2 className="mt-1 font-display text-2xl text-[#1F2A5F] sm:text-3xl">
              Galeri Kegiatan
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#1F2A5F]/80">
              Potret singkat suasana membaca, berjalan kaki, dan berbincang di berbagai sudut kota.
            </p>
          </div>
          <a
            href={COMMUNITY_INFO.instagramUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F2A5F] underline decoration-[#6396D8] decoration-2 underline-offset-4 hover:text-[#6396D8] transition-colors"
          >
            Lihat arsip di Instagram
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {GALLERY_ITEMS.map((item) => {
            const style = ACCENT_STYLES[item.accent] || ACCENT_STYLES.havelock
            return (
              <figure
                key={item.id}
                className="zine-card flex flex-col overflow-hidden rounded-md"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#1F2A5F]/10">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.caption}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div
                      className={`flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center ${style.placeholderBg}`}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#1F2A5F]/15 bg-[#FFFDF8] text-[#1F2A5F]/75">
                        <Camera className="h-4 w-4" />
                      </div>
                      <span className="rounded-full bg-[#FFFDF8]/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#1F2A5F]/80">
                        {item.tag}
                      </span>
                    </div>
                  )}
                </div>
                <figcaption className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
                  <p className="text-xs leading-relaxed text-[#1F2A5F]/85 sm:text-sm">
                    {item.caption}
                  </p>
                  <p className="mt-3 flex items-center gap-1 text-[11px] font-medium text-[#1F2A5F]/65">
                    <MapPin className="h-3 w-3 shrink-0 text-[#7A5C9C]" />
                    <span className="truncate">{item.location}</span>
                  </p>
                </figcaption>
              </figure>
            )
          })}
        </div>
      </section>

      {/* 6. Section "Ekosistem & Kolaborasi" */}
      <section className="border-b border-[#1F2A5F]/15 py-10 sm:py-14">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A5C9C]">
            Ekosistem &amp; Kolaborasi
          </p>
          <h2 className="mt-1 font-display text-2xl text-[#1F2A5F] sm:text-3xl">
            Terhubung di Luar Halaman Buku
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#1F2A5F]/80">
            Solace &amp; Chapter Club hidup di lintas platform—dari arsip visual, esai panjang
            anggota, hingga katalog bacaan bersama dan kolaborasi ruang lokal.
          </p>
        </div>

        {/* 3 Platform Cards: Instagram, Substack, Website/Katalog */}
        <div className="mt-7 grid gap-5 md:grid-cols-3">
          {/* Instagram */}
          <div className="zine-card flex flex-col justify-between rounded-md p-6">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#6396D8]/20 text-[#1F2A5F]">
                <Instagram className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#1F2A5F]">Instagram Komunitas</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#1F2A5F]/75">
                Dokumentasi{' '}
                <span className="font-display text-[#1F2A5F]">Lembar Berkelana</span>, rekomendasi
                bacaan bulanan, kutipan favorit, serta pengumuman agenda terbaru.
              </p>
            </div>
            <a
              href={COMMUNITY_INFO.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1F2A5F] underline decoration-[#6396D8] decoration-2 underline-offset-4 hover:text-[#6396D8] transition-colors"
            >
              {COMMUNITY_INFO.instagramHandle}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {/* Substack Tulisan Anggota */}
          <div className="zine-card flex flex-col justify-between rounded-md p-6">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#7A5C9C]/15 text-[#7A5C9C]">
                <Feather className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#1F2A5F]">
                Substack Tulisan Anggota
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#1F2A5F]/75">
                Esai panjang, catatan reflektif, dan resensi mendalam yang ditulis langsung oleh
                anggota komunitas.
              </p>

              {substackWriters.length > 0 && (
                <ul className="mt-4 space-y-1.5 border-t border-[#1F2A5F]/10 pt-3">
                  {substackWriters.map((writer) => (
                    <li key={writer.id}>
                      <a
                        href={normalizeExternalUrl(writer.substack_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1F2A5F] hover:text-[#6396D8] transition-colors"
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <Avatar profile={writer} size="xs" />
                          <span className="truncate">{getDisplayName(writer)}</span>
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <Link
              to={user ? '/profile' : '/login'}
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#7A5C9C] hover:text-[#1F2A5F] transition-colors"
            >
              {user ? 'Tautkan Substack di Profil →' : 'Gabung & Tautkan Substack →'}
            </Link>
          </div>

          {/* Website & Katalog */}
          <div className="zine-card flex flex-col justify-between rounded-md p-6">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#FECD71]/70 text-[#1F2A5F]">
                <Globe className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#1F2A5F]">Website &amp; Katalog Buku</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#1F2A5F]/75">
                Rumah digital untuk mencatat progres bacaan, menyimpan daftar TBR, berbagi ulasan
                jujur, dan mengonfirmasi kehadiran kopdar.
              </p>
            </div>
            <Link
              to="/books"
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1F2A5F] underline decoration-[#6396D8] decoration-2 underline-offset-4 hover:text-[#6396D8] transition-colors"
            >
              Buka Katalog Buku
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Blok Ajakan Kolaborasi */}
        <div className="zine-card mt-6 rounded-md border-l-4 border-l-[#FECD71] p-6 sm:p-8">
          <div className="grid items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FECD71]/45 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#1F2A5F]">
                <Handshake className="h-3.5 w-3.5" />
                {COLLAB_INFO.eyebrow}
              </div>
              <h3 className="mt-3 font-display text-xl text-[#1F2A5F] sm:text-2xl">
                {COLLAB_INFO.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#1F2A5F]/80">
                {COLLAB_INFO.description}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {COLLAB_INFO.partners.map((partner) => (
                  <span
                    key={partner}
                    className="rounded-md border border-[#1F2A5F]/15 bg-[#F6EED8]/70 px-2.5 py-1 text-xs font-semibold text-[#1F2A5F]"
                  >
                    {partner}
                  </span>
                ))}
              </div>

              <ul className="mt-5 space-y-2">
                {COLLAB_INFO.benefits.map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-start gap-2 text-xs leading-relaxed text-[#1F2A5F]/85 sm:text-sm"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6396D8]" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col items-start gap-3 rounded-md border border-[#1F2A5F]/12 bg-[#FBF7EC] p-5 lg:col-span-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7A5C9C]">
                Hubungi Pengurus
              </p>
              <p className="text-sm leading-relaxed text-[#1F2A5F]/80">
                Punya ide sesi baca bersama, peluncuran buku, atau ruang yang ingin dikunjungi?
                Kirim pesan singkat ke email kami.
              </p>
              <a
                href={collabMailto}
                className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1F2A5F] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#161F47] transition-colors"
              >
                <Mail className="h-4 w-4 text-[#FECD71]" />
                Ajukan Kolaborasi
              </a>
              <span className="w-full text-center text-[11px] font-medium text-[#1F2A5F]/65 break-all">
                {COLLAB_INFO.email}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Section "Pertanyaan Umum (FAQ)" */}
      <section className="pt-10 sm:pt-14">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A5C9C]">
              Bantuan Singkat
            </p>
            <h2 className="mt-1 font-display text-2xl text-[#1F2A5F] sm:text-3xl">
              Pertanyaan Umum
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#1F2A5F]/80">
              Baru pertama kali mengenal Solace &amp; Chapter Club? Berikut beberapa hal yang paling
              sering ditanyakan teman baru.
            </p>
          </div>

          <div className="space-y-3 lg:col-span-8">
            {FAQ_ITEMS.map((faq) => {
              const isOpen = openFaqId === faq.id
              return (
                <div
                  key={faq.id}
                  className="zine-card overflow-hidden rounded-md transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer hover:bg-[#F6EED8]/45 transition-colors"
                  >
                    <span className="text-sm font-semibold text-[#1F2A5F] sm:text-base">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#7A5C9C] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#1F2A5F]/10 px-5 py-4 text-sm leading-relaxed text-[#1F2A5F]/80">
                      {faq.answer}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
