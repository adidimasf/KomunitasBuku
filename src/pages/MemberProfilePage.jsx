import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Feather,
  UserX,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getProfileByUsername } from '../services/profiles'
import { getUserReadingLogs } from '../services/readingLogs'
import Avatar from '../components/Avatar'
import BookCover from '../components/BookCover'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'
import { ReadingProgressBar } from '../components/ReadingProgressEditor'
import {
  formatIndonesianDate,
  formatRelativeTime,
  getDisplayName,
  getRoleBadgeClass,
  getStatusBadgeClass,
  normalizeExternalUrl,
  READING_STATUS_LABELS,
  READING_STATUS_SHORT,
  ROLE_LABELS,
} from '../utils/format'

const SHELF_TABS = [
  {
    key: 'reading',
    label: 'Lagi Dibaca',
    icon: BookOpen,
    activeTabClass: 'border-[#6396D8] bg-[#6396D8] text-[#1F2A5F] font-semibold',
    activeCountClass: 'bg-[#1F2A5F]/15 text-[#1F2A5F]',
  },
  {
    key: 'tbr',
    label: 'TBR (To Be Read)',
    icon: Bookmark,
    activeTabClass: 'border-[#7A5C9C] bg-[#7A5C9C] text-white',
    activeCountClass: 'bg-white/20 text-white',
  },
  {
    key: 'finished',
    label: 'Selesai',
    icon: CheckCircle2,
    activeTabClass: 'border-[#1F2A5F] bg-[#1F2A5F] text-[#F6EED8]',
    activeCountClass: 'bg-[#F6EED8]/20 text-[#F6EED8]',
  },
]

export default function MemberProfilePage() {
  const { username } = useParams()
  const { user, isSupabaseConfigured } = useAuth()
  const toast = useToast()

  const [memberProfile, setMemberProfile] = useState(null)
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('reading')

  useEffect(() => {
    let active = true

    async function loadMemberProfile() {
      if (!isSupabaseConfigured) {
        setLoading(false)
        return
      }
      setLoading(true)
      try {
        const decodedUsername = decodeURIComponent(username || '')
        const prof = await getProfileByUsername(decodedUsername)
        if (!active) return

        setMemberProfile(prof)
        if (prof?.id) {
          const readingLogs = await getUserReadingLogs(prof.id)
          if (!active) return
          setLogs(readingLogs)
        } else {
          setLogs([])
        }
      } catch (err) {
        if (active) {
          toast.error(err.message || 'Gagal memuat profil anggota.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadMemberProfile()
    return () => {
      active = false
    }
  }, [username, isSupabaseConfigured, toast])

  const counts = useMemo(
    () => ({
      tbr: logs.filter((l) => l.status === 'tbr').length,
      reading: logs.filter((l) => l.status === 'reading').length,
      finished: logs.filter((l) => l.status === 'finished').length,
    }),
    [logs]
  )

  const currentTabLogs = useMemo(
    () => logs.filter((l) => l.status === activeTab),
    [logs, activeTab]
  )

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <LoadingState label="Membuka profil anggota..." />
      </div>
    )
  }

  if (!memberProfile) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <EmptyState
          icon={UserX}
          title="Anggota tidak ditemukan"
          description={`Profil dengan username @${username} tidak ditemukan atau belum tersedia.`}
          action={
            <Link
              to="/beranda"
              className="rounded-md bg-[#1F2A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#161F47]"
            >
              Kembali ke Beranda
            </Link>
          }
        />
      </div>
    )
  }

  const isOwnProfile = Boolean(user && user.id === memberProfile.id)
  const memberRole = memberProfile.role || 'member'

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        to="/beranda"
        className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/75 hover:text-[#6396D8] transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Kembali ke Beranda
      </Link>

      <div className="mt-5 flex flex-col justify-between gap-4 border-b border-[#1F2A5F]/15 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A5C9C]">
            Profil Anggota Komunitas
          </p>
          <h1 className="mt-1 font-display text-3xl text-[#1F2A5F] sm:text-4xl">
            {getDisplayName(memberProfile)}
          </h1>
          <p className="mt-1 text-sm text-[#1F2A5F]/70">@{memberProfile.username}</p>
        </div>

        {isOwnProfile && (
          <Link
            to="/profile"
            className="inline-flex items-center justify-center self-start rounded-md border border-[#1F2A5F]/25 bg-[#FFFDF8] px-4 py-2 text-xs font-semibold text-[#1F2A5F] hover:border-[#6396D8] hover:text-[#6396D8] transition-colors sm:self-auto"
          >
            Kelola di Rak Buku Saya →
          </Link>
        )}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Public Profile Sidebar */}
        <aside className="lg:col-span-4">
          <div className="zine-card rounded-md p-5 sm:p-6">
            <div className="flex items-center gap-3.5 border-b border-[#1F2A5F]/12 pb-5">
              <Avatar
                profile={memberProfile}
                name={getDisplayName(memberProfile)}
                size="lg"
                previewable
              />
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold text-[#1F2A5F]">
                  {getDisplayName(memberProfile)}
                </h2>
                <p className="truncate text-xs text-[#1F2A5F]/65">@{memberProfile.username}</p>
                <span
                  className={`mt-1.5 inline-block rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getRoleBadgeClass(memberRole)}`}
                >
                  {ROLE_LABELS[memberRole] || 'Anggota'}
                </span>
              </div>
            </div>

            {/* Reading Summary */}
            <div className="grid grid-cols-3 divide-x divide-[#1F2A5F]/12 border-b border-[#1F2A5F]/12 py-4 text-center">
              <div>
                <span className="block text-xl font-bold text-[#1F2A5F]">{counts.reading}</span>
                <span className="text-[11px] font-medium text-[#1F2A5F]/70">Dibaca</span>
              </div>
              <div>
                <span className="block text-xl font-bold text-[#7A5C9C]">{counts.tbr}</span>
                <span className="text-[11px] font-medium text-[#1F2A5F]/70">TBR</span>
              </div>
              <div>
                <span className="block text-xl font-bold text-[#1F2A5F]">{counts.finished}</span>
                <span className="text-[11px] font-medium text-[#1F2A5F]/70">Selesai</span>
              </div>
            </div>

            <div className="mt-4 space-y-3 text-xs text-[#1F2A5F]/75">
              {memberProfile.created_at && (
                <p>
                  Bergabung sejak{' '}
                  <strong className="text-[#1F2A5F]">
                    {formatIndonesianDate(memberProfile.created_at)}
                  </strong>
                </p>
              )}

              {memberProfile.substack_url && (
                <a
                  href={normalizeExternalUrl(memberProfile.substack_url)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#7A5C9C] bg-[#7A5C9C]/10 px-4 py-2.5 text-xs font-semibold text-[#7A5C9C] hover:bg-[#7A5C9C] hover:text-white transition-colors"
                >
                  <Feather className="h-3.5 w-3.5" />
                  Kunjungi Substack
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        </aside>

        {/* Read-only Bookshelf Tabs */}
        <section className="lg:col-span-8">
          <div className="flex flex-wrap gap-2 border-b border-[#1F2A5F]/15 pb-3">
            {SHELF_TABS.map(({ key, label, icon: Icon, activeTabClass, activeCountClass }) => {
              const active = activeTab === key
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? activeTabClass
                      : 'border-[#1F2A5F]/15 bg-[#FFFDF8] text-[#1F2A5F]/80 hover:border-[#6396D8] hover:text-[#1F2A5F]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? activeCountClass : 'bg-[#1F2A5F]/10 text-[#1F2A5F]'
                    }`}
                  >
                    {counts[key]}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="mt-5">
            {currentTabLogs.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title={`Belum ada buku di rak ${READING_STATUS_LABELS[activeTab]}`}
                description={`${getDisplayName(memberProfile)} belum menambahkan buku ke rak ini.`}
              />
            ) : (
              <div className="space-y-4">
                {currentTabLogs.map((log) => {
                  const book = log.books
                  if (!book) return null
                  return (
                    <article
                      key={log.id}
                      className="zine-card rounded-md p-4 hover:border-[#6396D8]/70 transition-colors"
                    >
                      <Link
                        to={`/books/${book.id}`}
                        className="flex items-start gap-4 min-w-0"
                      >
                        <BookCover
                          coverUrl={book.cover_url}
                          title={book.title}
                          author={book.author}
                          size="sm"
                          className="h-24 w-16"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {book.genre && (
                              <span className="inline-block rounded-full bg-[#7A5C9C]/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#7A5C9C]">
                                {book.genre}
                              </span>
                            )}
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${getStatusBadgeClass(log.status)}`}
                            >
                              {READING_STATUS_SHORT[log.status]}
                            </span>
                          </div>
                          <h3 className="mt-1.5 text-base font-bold text-[#1F2A5F] hover:text-[#6396D8] line-clamp-2 transition-colors">
                            {book.title}
                          </h3>
                          <p className="text-xs text-[#1F2A5F]/70">{book.author}</p>

                          {log.status === 'reading' &&
                            (Number(log.current_page) > 0 || Number(log.total_pages) > 0) && (
                              <ReadingProgressBar
                                currentPage={log.current_page}
                                totalPages={log.total_pages}
                                className="mt-2.5 max-w-xs"
                              />
                            )}

                          <p className="mt-1.5 text-[11px] text-[#1F2A5F]/55">
                            Diperbarui {formatRelativeTime(log.updated_at)}
                          </p>
                        </div>
                      </Link>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
