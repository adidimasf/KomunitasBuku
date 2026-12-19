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
  Coffee,
  Sparkles,
  MessageSquareQuote,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getCurrentlyReadingFeed } from '../services/readingLogs'
import { getRecentReviews } from '../services/reviews'
import { getUpcomingEvents } from '../services/events'
import { getEventRsvpsMap } from '../services/eventRsvps'
import { getMembersWithSubstack } from '../services/profiles'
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

export default function HomePage() {
  const { user, isSupabaseConfigured } = useAuth()
  const [loading, setLoading] = useState(true)
  const [currentlyReading, setCurrentlyReading] = useState([])
  const [recentReviews, setRecentReviews] = useState([])
  const [upcomingEvents, setUpcomingEvents] = useState([])
  const [eventRsvps, setEventRsvps] = useState({})
  const [substackWriters, setSubstackWriters] = useState([])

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

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Brand Hero */}
      <section className="border-b border-[#1F2A5F]/15 pb-10 sm:pb-14">
        <div className="grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#7A5C9C]/25 bg-[#7A5C9C]/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#7A5C9C]">
              <Sparkles className="h-3.5 w-3.5" />
              Solace &amp; Chapter Club · Komunitas Baca
            </p>
            <h1 className="mt-4 font-display text-3xl leading-[1.2] text-[#1F2A5F] sm:text-4xl lg:text-[2.85rem]">
              Ruang tenang untuk membaca bersama, mencatat kesan, dan merayakan cerita.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#1F2A5F]/80 sm:text-lg">
              Dari buku yang sedang terbuka di meja malam hingga obrolan hangat di{' '}
              <span className="font-display text-[#1F2A5F]">
                Lembar Berkelana
              </span>{' '}
              akhir pekan—temukan rekomendasi anggota, bangun rak bacamu sendiri, dan bertukar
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

          {/* Next Lembar Berkelana Highlight Card (Light Mustard Accent) */}
          <div className="lg:col-span-4">
            <div className="overflow-hidden rounded-md border border-[#1F2A5F]/20 bg-[#FFFDF8] shadow-xs">
              <div className="flex items-center justify-between border-b border-[#1F2A5F]/15 bg-[#FECD71] px-5 py-3">
                <span className="font-display text-xs tracking-wide text-[#1F2A5F]">
                  Jadwal Lembar Berkelana Berikutnya
                </span>
                <Calendar className="h-4 w-4 text-[#1F2A5F]" />
              </div>

              <div className="p-5 sm:p-6">
                {loading ? (
                  <LoadingState label="Memuat jadwal..." compact />
                ) : nextEvent ? (
                  <div>
                    <h2 className="text-lg font-bold leading-snug text-[#1F2A5F]">
                      {nextEvent.title}
                    </h2>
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
                      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[#1F2A5F]/75">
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
                    <p className="mt-1 text-xs leading-relaxed text-[#1F2A5F]/70">
                      Pantau terus halaman ini atau Instagram kami untuk pengumuman temu baca
                      berikutnya.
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
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C9C]">
                  Agenda Mendatang
                </p>
                <h2 className="mt-0.5 font-display text-lg text-[#1F2A5F] sm:text-xl">
                  Jadwal Lembar Berkelana Lainnya
                </h2>
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {otherUpcomingEvents.map((ev) => (
                <article
                  key={ev.id}
                  className="zine-card flex flex-col justify-between rounded-md p-4"
                >
                  <div>
                    <h3 className="text-base font-bold leading-snug text-[#1F2A5F]">
                      {ev.title}
                    </h3>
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

      {/* Activity Feed: Lagi Dibaca Sekarang + Ulasan Terbaru */}
      <section className="py-10 sm:py-14">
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

      {/* Ekosistem Komunitas */}
      <section className="border-t border-[#1F2A5F]/15 pt-10 sm:pt-14">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A5C9C]">
            Ekosistem Komunitas
          </p>
          <h2 className="mt-1 font-display text-2xl text-[#1F2A5F] sm:text-3xl">
            Terhubung di Luar Halaman Buku
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#1F2A5F]/80">
            Solace &amp; Chapter Club tumbuh lewat tulisan esai anggota, dokumentasi{' '}
            <span className="font-display text-[#1F2A5F]">
              Lembar Berkelana
            </span>
            , dan dukungan kolaboratif lintas ruang baca.
          </p>
        </div>

        <div className="mt-7 grid gap-5 md:grid-cols-3">
          {/* Instagram */}
          <div className="zine-card flex flex-col justify-between rounded-md p-6">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#6396D8]/20 text-[#1F2A5F]">
                <Instagram className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#1F2A5F]">Instagram Komunitas</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#1F2A5F]/75">
                Arsip foto{' '}
                <span className="font-display text-[#1F2A5F]">
                  Lembar Berkelana
                </span>
                , rekomendasi bacaan bulanan, kutipan favorit, serta pengumuman sesi baca sunyi
                (silent reading).
              </p>
            </div>
            <a
              href="https://instagram.com/solacechaptersclub"
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1F2A5F] underline decoration-[#6396D8] decoration-2 underline-offset-4 hover:text-[#6396D8] transition-colors"
            >
              @solacechaptersclub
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
                Baca esai panjang, catatan reflektif, dan resensi mendalam yang ditulis langsung
                oleh anggota komunitas.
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

          {/* Tip Jar & Kolaborasi */}
          <div className="zine-card flex flex-col justify-between rounded-md p-6">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#FECD71]/70 text-[#1F2A5F]">
                <Coffee className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#1F2A5F]">
                Tip Jar &amp; Kolaborasi
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#1F2A5F]/75">
                Dukung operasional ruang baca mandiri atau ajak kami berkolaborasi untuk bincang
                buku, toko buku independen, penerbit, maupun kafe lokal.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <a
                href="mailto:halo@solaceandchapter.club?subject=Kolaborasi%20Solace%20%26%20Chapter%20Club"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#1F2A5F] px-3 py-1.5 text-xs font-semibold text-[#1F2A5F] hover:bg-[#1F2A5F] hover:text-white transition-colors"
              >
                Ajukan Kolaborasi
              </a>
              <span className="inline-flex items-center rounded-md bg-[#FECD71]/60 px-3 py-1.5 text-xs font-semibold text-[#1F2A5F]">
                Tip Jar · Segera Hadir
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
