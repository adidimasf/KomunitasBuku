import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  MessageSquare,
  Calendar,
  Users,
  Pencil,
  Trash2,
  Plus,
  Search,
  MapPin,
  ExternalLink,
  ShieldCheck,
  X,
  Link2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { deleteBook, getBooks, updateBook } from '../services/books'
import { deleteReview, getRecentReviews } from '../services/reviews'
import { createEvent, deleteEvent, getAllEvents, updateEvent } from '../services/events'
import { getEventRsvpsMap } from '../services/eventRsvps'
import { getAllProfiles, updateUserRole } from '../services/profiles'
import {
  createLink,
  deleteLink,
  getAllLinks,
  reorderLinks,
  updateLink,
} from '../services/links'
import {
  getLinkIcon,
  isInternalLinkUrl,
  LINK_ICON_OPTIONS,
} from '../utils/linkIcons'
import Avatar from '../components/Avatar'
import BookFormModal from '../components/BookFormModal'
import StarRating from '../components/StarRating'
import LoadingState from '../components/LoadingState'
import EmptyState from '../components/EmptyState'
import EventRsvpControls from '../components/EventRsvpControls'
import MemberLink from '../components/MemberLink'
import {
  formatIndonesianDate,
  getDisplayName,
  getRoleBadgeClass,
  normalizeExternalUrl,
  ROLE_LABELS,
  toDatetimeLocalValue,
} from '../utils/format'

const EMPTY_EVENT_FORM = {
  title: '',
  location: '',
  event_date: '',
  description: '',
  registration_url: '',
}

const EMPTY_LINK_FORM = {
  title: '',
  subtitle: '',
  url: '',
  icon: 'link',
  is_highlighted: false,
  is_active: true,
}

export default function AdminPage() {
  const { user, isAdmin, role, isSupabaseConfigured } = useAuth()
  const toast = useToast()

  const [activeTab, setActiveTab] = useState('books')
  const [loading, setLoading] = useState(true)

  // Data lists
  const [books, setBooks] = useState([])
  const [reviews, setReviews] = useState([])
  const [events, setEvents] = useState([])
  const [eventRsvps, setEventRsvps] = useState({})
  const [profiles, setProfiles] = useState([])
  const [links, setLinks] = useState([])

  // Search filter for books
  const [bookSearch, setBookSearch] = useState('')

  // Book edit modal
  const [editingBook, setEditingBook] = useState(null)
  const [savingBook, setSavingBook] = useState(false)

  // Event modal/form
  const [eventModalOpen, setEventModalOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [eventForm, setEventForm] = useState(EMPTY_EVENT_FORM)
  const [savingEvent, setSavingEvent] = useState(false)

  // Link modal/form
  const [linkModalOpen, setLinkModalOpen] = useState(false)
  const [editingLink, setEditingLink] = useState(null)
  const [linkForm, setLinkForm] = useState(EMPTY_LINK_FORM)
  const [savingLink, setSavingLink] = useState(false)
  const [reorderingLinks, setReorderingLinks] = useState(false)

  // Busy indicator for inline actions
  const [busyId, setBusyId] = useState(null)

  const loadModerationData = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const tasks = [
        getBooks(),
        getRecentReviews(40),
        getAllEvents(),
        getAllLinks().catch((err) => {
          toast.error(err.message || 'Gagal memuat daftar tautan komunitas.')
          return []
        }),
      ]
      if (isAdmin) {
        tasks.push(getAllProfiles())
      }
      const results = await Promise.all(tasks)
      const eventsList = results[2] || []
      setBooks(results[0] || [])
      setReviews(results[1] || [])
      setEvents(eventsList)
      setLinks(results[3] || [])
      if (isAdmin) {
        setProfiles(results[4] || [])
      }
      if (eventsList.length > 0) {
        try {
          const rsvpsMap = await getEventRsvpsMap(
            eventsList.map((e) => e.id),
            user?.id || null
          )
          setEventRsvps(rsvpsMap)
        } catch {
          // Non-fatal if RSVP table read fails
        }
      }
    } catch (err) {
      toast.error(err.message || 'Gagal memuat data panel moderasi.')
    } finally {
      setLoading(false)
    }
  }, [isAdmin, isSupabaseConfigured, toast, user?.id])

  const handleRsvpChange = (eventId, refreshedSummary) => {
    setEventRsvps((prev) => ({
      ...prev,
      [eventId]: refreshedSummary,
    }))
  }

  useEffect(() => {
    loadModerationData()
  }, [loadModerationData])

  const filteredBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase()
    if (!q) return books
    return books.filter(
      (b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)
    )
  }, [books, bookSearch])

  // Book actions
  const handleUpdateBook = async (payload) => {
    if (!editingBook) return
    setSavingBook(true)
    try {
      const updated = await updateBook(editingBook.id, payload)
      setBooks((prev) => prev.map((b) => (b.id === updated.id ? { ...b, ...updated } : b)))
      setEditingBook(null)
      toast.success('Data buku berhasil diperbarui.')
    } catch (err) {
      toast.error(err.message || 'Gagal memperbarui buku.')
    } finally {
      setSavingBook(false)
    }
  }

  const handleDeleteBook = async (book) => {
    if (
      !window.confirm(
        `Hapus buku “${book.title}”? Semua log baca dan ulasan terkait buku ini mungkin ikut terhapus.`
      )
    ) {
      return
    }
    setBusyId(book.id)
    try {
      await deleteBook(book.id)
      setBooks((prev) => prev.filter((b) => b.id !== book.id))
      toast.success(`Buku “${book.title}” berhasil dihapus.`)
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus buku.')
    } finally {
      setBusyId(null)
    }
  }

  // Review actions
  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Hapus ulasan ini karena melanggar pedoman komunitas?')) return
    setBusyId(reviewId)
    try {
      await deleteReview(reviewId)
      setReviews((prev) => prev.filter((r) => r.id !== reviewId))
      toast.success('Ulasan berhasil dihapus.')
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus ulasan.')
    } finally {
      setBusyId(null)
    }
  }

  // Event actions
  const openCreateEvent = () => {
    setEditingEvent(null)
    setEventForm(EMPTY_EVENT_FORM)
    setEventModalOpen(true)
  }

  const openEditEvent = (ev) => {
    setEditingEvent(ev)
    setEventForm({
      title: ev.title || '',
      location: ev.location || '',
      event_date: toDatetimeLocalValue(ev.event_date),
      description: ev.description || '',
      registration_url: ev.registration_url || '',
    })
    setEventModalOpen(true)
  }

  const handleSaveEvent = async (e) => {
    e.preventDefault()
    if (!eventForm.title.trim() || !eventForm.location.trim() || !eventForm.event_date) {
      toast.error('Judul, lokasi, dan tanggal Lembar Berkelana wajib diisi.')
      return
    }

    setSavingEvent(true)
    try {
      const isoDate = new Date(eventForm.event_date).toISOString()
      const payload = {
        title: eventForm.title,
        location: eventForm.location,
        event_date: isoDate,
        description: eventForm.description,
        registration_url: eventForm.registration_url,
      }

      if (editingEvent) {
        const updated = await updateEvent(editingEvent.id, payload)
        setEvents((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)))
        toast.success('Jadwal Lembar Berkelana berhasil diperbarui.')
      } else {
        const created = await createEvent({
          ...payload,
          created_by: user.id,
        })
        setEvents((prev) => [created, ...prev])
        toast.success('Jadwal Lembar Berkelana baru berhasil ditambahkan.')
      }
      setEventModalOpen(false)
    } catch (err) {
      toast.error(err.message || 'Gagal menyimpan jadwal Lembar Berkelana.')
    } finally {
      setSavingEvent(false)
    }
  }

  const handleDeleteEvent = async (ev) => {
    if (!window.confirm(`Hapus jadwal Lembar Berkelana “${ev.title}”?`)) return
    setBusyId(ev.id)
    try {
      await deleteEvent(ev.id)
      setEvents((prev) => prev.filter((item) => item.id !== ev.id))
      toast.success('Jadwal Lembar Berkelana berhasil dihapus.')
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus jadwal Lembar Berkelana.')
    } finally {
      setBusyId(null)
    }
  }

  // Community Link actions (Admin & Moderator)
  const openCreateLink = () => {
    setEditingLink(null)
    setLinkForm(EMPTY_LINK_FORM)
    setLinkModalOpen(true)
  }

  const openEditLink = (item) => {
    setEditingLink(item)
    setLinkForm({
      title: item.title || '',
      subtitle: item.subtitle || '',
      url: item.url || '',
      icon: item.icon || 'link',
      is_highlighted: Boolean(item.is_highlighted),
      is_active: item.is_active !== undefined ? Boolean(item.is_active) : true,
    })
    setLinkModalOpen(true)
  }

  const handleSaveLink = async (e) => {
    e.preventDefault()
    if (!linkForm.title.trim() || !linkForm.url.trim()) {
      toast.error('Judul dan URL tautan wajib diisi.')
      return
    }

    setSavingLink(true)
    try {
      const payload = {
        title: linkForm.title,
        subtitle: linkForm.subtitle,
        url: linkForm.url,
        icon: linkForm.icon || 'link',
        is_highlighted: Boolean(linkForm.is_highlighted),
        is_active: Boolean(linkForm.is_active),
      }

      if (editingLink) {
        const updated = await updateLink(editingLink.id, payload)
        setLinks((prev) =>
          prev
            .map((item) => (item.id === updated.id ? updated : item))
            .sort((a, b) => a.sort_order - b.sort_order)
        )
        toast.success('Tautan berhasil diperbarui.')
      } else {
        const nextSortOrder =
          links.length > 0
            ? Math.max(...links.map((item) => Number(item.sort_order) || 0)) + 1
            : 0
        const created = await createLink({
          ...payload,
          sort_order: nextSortOrder,
        })
        setLinks((prev) =>
          [...prev, created].sort((a, b) => a.sort_order - b.sort_order)
        )
        toast.success('Tautan baru berhasil ditambahkan.')
      }
      setLinkModalOpen(false)
    } catch (err) {
      toast.error(err.message || 'Gagal menyimpan tautan.')
    } finally {
      setSavingLink(false)
    }
  }

  const handleToggleLinkActive = async (item) => {
    setBusyId(item.id)
    try {
      const updated = await updateLink(item.id, { is_active: !item.is_active })
      setLinks((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
      toast.success(
        updated.is_active
          ? `Tautan “${updated.title}” diaktifkan.`
          : `Tautan “${updated.title}” disembunyikan.`
      )
    } catch (err) {
      toast.error(err.message || 'Gagal mengubah status tautan.')
    } finally {
      setBusyId(null)
    }
  }

  const handleMoveLink = async (index, direction) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= links.length) return

    const previousLinks = links
    const nextLinks = [...links]
    const [moved] = nextLinks.splice(index, 1)
    nextLinks.splice(targetIndex, 0, moved)

    const reindexed = nextLinks.map((item, idx) => ({
      ...item,
      sort_order: idx,
    }))

    setLinks(reindexed)
    setReorderingLinks(true)
    try {
      const saved = await reorderLinks(reindexed)
      setLinks(saved)
      toast.success('Urutan tautan berhasil diperbarui.')
    } catch (err) {
      setLinks(previousLinks)
      toast.error(err.message || 'Gagal mengubah urutan tautan.')
    } finally {
      setReorderingLinks(false)
    }
  }

  const handleDeleteLink = async (item) => {
    if (!window.confirm(`Hapus tautan “${item.title}” dari halaman link?`)) return
    setBusyId(item.id)
    try {
      await deleteLink(item.id)
      setLinks((prev) => prev.filter((l) => l.id !== item.id))
      toast.success(`Tautan “${item.title}” berhasil dihapus.`)
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus tautan.')
    } finally {
      setBusyId(null)
    }
  }

  // Member role actions (Admin only)
  const handleRoleChange = async (member, nextRole) => {
    if (member.role === nextRole) return
    if (member.id === user?.id && nextRole !== 'admin') {
      const ok = window.confirm(
        'Kamu akan menurunkan role akunmu sendiri dari Admin. Pastikan masih ada Admin lain. Lanjutkan?'
      )
      if (!ok) return
    }

    setBusyId(member.id)
    try {
      const updated = await updateUserRole(member.id, nextRole)
      setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
      toast.success(
        `Role ${getDisplayName(member)} diubah menjadi ${ROLE_LABELS[nextRole]}.`
      )
    } catch (err) {
      toast.error(err.message || 'Gagal mengubah role anggota.')
    } finally {
      setBusyId(null)
    }
  }

  const tabs = [
    { key: 'books', label: 'Kelola Buku', count: books.length, icon: BookOpen },
    { key: 'reviews', label: 'Moderasi Ulasan', count: reviews.length, icon: MessageSquare },
    {
      key: 'events',
      label: (
        <span>
          Jadwal <span className="font-display font-normal">Lembar Berkelana</span>
        </span>
      ),
      count: events.length,
      icon: Calendar,
    },
    { key: 'links', label: 'Kelola Tautan', count: links.length, icon: Link2 },
    ...(isAdmin
      ? [{ key: 'members', label: 'Kelola Anggota', count: profiles.length, icon: Users }]
      : []),
  ]

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-col justify-between gap-4 border-b border-[#1F2A5F]/15 pb-6 sm:flex-row sm:items-end">
        <div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] ${getRoleBadgeClass(role)}`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Akses {ROLE_LABELS[role]}
          </span>
          <h1 className="mt-2 font-display text-3xl text-[#1F2A5F] sm:text-4xl">
            Panel Moderasi
          </h1>
          <p className="mt-1.5 text-sm text-[#1F2A5F]/75">
            Jaga kerapian katalog buku, moderasi ulasan anggota, dan kelola agenda{' '}
            <span className="font-display text-[#1F2A5F]">
              Lembar Berkelana
            </span>{' '}
            Solace &amp; Chapter Club.
          </p>
        </div>

        {activeTab === 'events' && (
          <button
            type="button"
            onClick={openCreateEvent}
            className="inline-flex items-center gap-2 self-start rounded-md bg-[#1F2A5F] px-4 py-2.5 text-xs font-semibold tracking-wide text-white hover:bg-[#161F47] cursor-pointer sm:self-auto"
          >
            <Plus className="h-4 w-4 text-[#FECD71]" />
            <span>
              Tambah{' '}
              <span className="font-display font-normal">Lembar Berkelana</span>
            </span>
          </button>
        )}

        {activeTab === 'links' && (
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#1F2A5F]/20 bg-[#FFFDF8] px-3.5 py-2.5 text-xs font-semibold text-[#1F2A5F] hover:border-[#6396D8] hover:text-[#6396D8] transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Lihat Halaman Link
            </Link>
            <button
              type="button"
              onClick={openCreateLink}
              className="inline-flex items-center gap-2 rounded-md bg-[#1F2A5F] px-4 py-2.5 text-xs font-semibold tracking-wide text-white hover:bg-[#161F47] cursor-pointer"
            >
              <Plus className="h-4 w-4 text-[#FECD71]" />
              Tambah Tautan
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[#1F2A5F]/15 pb-3">
        {tabs.map(({ key, label, count, icon: Icon }) => {
          const active = activeTab === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-[#1F2A5F] bg-[#1F2A5F] text-white'
                  : 'border-[#1F2A5F]/15 bg-[#FFFDF8] text-[#1F2A5F]/80 hover:border-[#6396D8] hover:text-[#1F2A5F]'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#FECD71]' : 'text-[#7A5C9C]'}`} />
              <span>{label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  active ? 'bg-white/20 text-white' : 'bg-[#1F2A5F]/10 text-[#1F2A5F]'
                }`}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-6">
        {loading ? (
          <LoadingState label="Memuat data moderasi..." />
        ) : (
          <>
            {/* TAB 1: KELOLA BUKU */}
            {activeTab === 'books' && (
              <div>
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative w-full sm:max-w-sm">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1F2A5F]/50" />
                    <input
                      type="search"
                      value={bookSearch}
                      onChange={(e) => setBookSearch(e.target.value)}
                      placeholder="Cari buku duplikat atau penulis..."
                      className="w-full rounded-md border border-[#1F2A5F]/20 bg-[#FFFDF8] py-2 pl-9 pr-3 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/45 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                    />
                  </div>
                  <p className="text-xs font-medium text-[#1F2A5F]/70">
                    Total {filteredBooks.length} buku di katalog
                  </p>
                </div>

                {filteredBooks.length === 0 ? (
                  <EmptyState
                    icon={BookOpen}
                    title="Tidak ada buku ditemukan"
                    description="Belum ada data buku yang sesuai pencarian."
                  />
                ) : (
                  <div className="zine-card overflow-x-auto rounded-md">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#1F2A5F]/15 bg-[#F6EED8]/70 text-[11px] font-bold uppercase tracking-wider text-[#1F2A5F]">
                        <tr>
                          <th className="px-4 py-3">Judul &amp; Penulis</th>
                          <th className="px-4 py-3">Genre</th>
                          <th className="px-4 py-3">Statistik</th>
                          <th className="px-4 py-3 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1F2A5F]/10">
                        {filteredBooks.map((book) => (
                          <tr key={book.id} className="hover:bg-[#F6EED8]/40">
                            <td className="px-4 py-3">
                              <Link
                                to={`/books/${book.id}`}
                                className="font-semibold text-[#1F2A5F] hover:text-[#6396D8] transition-colors"
                              >
                                {book.title}
                              </Link>
                              <p className="text-xs text-[#1F2A5F]/70">{book.author}</p>
                            </td>
                            <td className="px-4 py-3">
                              {book.genre ? (
                                <span className="inline-block rounded-full bg-[#7A5C9C]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#7A5C9C]">
                                  {book.genre}
                                </span>
                              ) : (
                                <span className="text-xs text-[#1F2A5F]/50">-</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs font-medium text-[#1F2A5F]/75">
                              <span className="text-[#D19B2C]">★</span>{' '}
                              {book.avgRating > 0 ? book.avgRating.toFixed(1) : '-'} (
                              {book.reviewCount}) · {book.activeReadersCount} pembaca
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingBook(book)}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#1F2A5F]/20 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1F2A5F] hover:border-[#6396D8] hover:text-[#6396D8] cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === book.id}
                                  onClick={() => handleDeleteBook(book)}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#9E2A3B]/25 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#9E2A3B] hover:border-[#9E2A3B] hover:bg-[#9E2A3B]/5 cursor-pointer disabled:opacity-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Hapus
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: MODERASI ULASAN */}
            {activeTab === 'reviews' && (
              <div>
                {reviews.length === 0 ? (
                  <EmptyState
                    icon={MessageSquare}
                    title="Belum ada ulasan"
                    description="Ulasan terbaru dari anggota akan muncul di sini untuk ditinjau."
                  />
                ) : (
                  <div className="space-y-3">
                    {reviews.map((review) => (
                      <article
                        key={review.id}
                        className="zine-card flex flex-col justify-between gap-4 rounded-md p-4 sm:flex-row sm:items-start"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={review.books ? `/books/${review.books.id}` : '/books'}
                              className="text-base font-bold text-[#1F2A5F] hover:text-[#6396D8] transition-colors"
                            >
                              {review.books?.title || 'Buku tidak tersedia'}
                            </Link>
                            <StarRating value={review.rating} size="sm" />
                          </div>
                          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#1F2A5F]/65">
                            <Avatar profile={review.profile} size="xs" variant="havelock" />
                            <span>Oleh</span>
                            <MemberLink
                              profile={review.profile}
                              className="font-semibold text-[#1F2A5F]"
                            />
                            <span>· {formatIndonesianDate(review.created_at)}</span>
                          </p>
                          <p className="mt-2.5 text-sm leading-relaxed text-[#1F2A5F]/85">
                            {review.content || '(Tanpa teks ulasan)'}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={busyId === review.id}
                          onClick={() => handleDeleteReview(review.id)}
                          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-[#9E2A3B]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#9E2A3B] hover:border-[#9E2A3B] hover:bg-[#9E2A3B]/5 cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus Ulasan
                        </button>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: JADWAL LEMBAR BERKELANA */}
            {activeTab === 'events' && (
              <div>
                {events.length === 0 ? (
                  <EmptyState
                    icon={Calendar}
                    title={
                      <span>
                        Belum ada jadwal{' '}
                        <span className="font-display font-normal">Lembar Berkelana</span>
                      </span>
                    }
                    description="Tambahkan jadwal temu baca atau diskusi buku agar anggota bisa mendaftar dari halaman Beranda."
                    action={
                      <button
                        type="button"
                        onClick={openCreateEvent}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#1F2A5F] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5 text-[#FECD71]" />
                        Buat Jadwal Pertama
                      </button>
                    }
                  />
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {events.map((ev) => {
                      const isUpcoming = new Date(ev.event_date).getTime() >= Date.now()
                      return (
                        <article
                          key={ev.id}
                          className="zine-card flex flex-col justify-between rounded-md p-5"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`rounded-sm px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                  isUpcoming
                                    ? 'bg-[#FECD71] text-[#1F2A5F]'
                                    : 'bg-[#1F2A5F]/10 text-[#1F2A5F]/70'
                                }`}
                              >
                                {isUpcoming ? 'Akan Datang' : 'Selesai'}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditEvent(ev)}
                                  className="rounded-md p-1.5 text-[#1F2A5F] hover:bg-[#6396D8]/15 hover:text-[#6396D8] cursor-pointer"
                                  aria-label="Edit Lembar Berkelana"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === ev.id}
                                  onClick={() => handleDeleteEvent(ev)}
                                  className="rounded-md p-1.5 text-[#9E2A3B] hover:bg-[#9E2A3B]/10 cursor-pointer disabled:opacity-50"
                                  aria-label="Hapus Lembar Berkelana"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>

                            <h3 className="mt-2.5 text-lg font-bold text-[#1F2A5F]">
                              {ev.title}
                            </h3>
                            <div className="mt-2 space-y-1 text-xs text-[#1F2A5F]/75">
                              <p className="flex items-center gap-1.5">
                                <Calendar className="h-3.5 w-3.5 text-[#6396D8]" />
                                {formatIndonesianDate(ev.event_date, { includeTime: true })}
                              </p>
                              <p className="flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 text-[#7A5C9C]" />
                                {ev.location}
                              </p>
                            </div>
                            {ev.description && (
                              <p className="mt-3 text-sm leading-relaxed text-[#1F2A5F]/80">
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
                                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#1F2A5F] underline decoration-[#6396D8] underline-offset-4 hover:text-[#6396D8]"
                              >
                                Tautan Pendaftaran
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </article>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: KELOLA TAUTAN (ADMIN & MODERATOR) */}
            {activeTab === 'links' && (
              <div>
                {links.length === 0 ? (
                  <EmptyState
                    icon={Link2}
                    title="Belum ada tautan cepat"
                    description="Tambahkan tombol tautan untuk tampil di halaman depan (/) Solace & Chapter Club — bisa berupa link eksternal maupun path internal seperti /beranda atau /books."
                    action={
                      <button
                        type="button"
                        onClick={openCreateLink}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#1F2A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#161F47] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5 text-[#FECD71]" />
                        Tambah Tautan Pertama
                      </button>
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#1F2A5F]/70">
                      <p>
                        Menampilkan {links.filter((l) => l.is_active).length} aktif dari{' '}
                        {links.length} total tautan.
                      </p>
                      <p>Urutan di bawah ini sesuai dengan tampilan di halaman depan (/).</p>
                    </div>

                    {links.map((item, index) => {
                      const Icon = getLinkIcon(item.icon)
                      const isInternal = isInternalLinkUrl(item.url)
                      const isBusy = busyId === item.id || reorderingLinks

                      return (
                        <article
                          key={item.id}
                          className={`zine-card flex flex-col justify-between gap-4 rounded-md p-4 transition-opacity sm:flex-row sm:items-center ${
                            item.is_active ? '' : 'opacity-70'
                          }`}
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-3.5">
                            <div className="flex flex-col items-center gap-1 pt-0.5">
                              <span className="text-[10px] font-bold text-[#1F2A5F]/50">
                                #{index + 1}
                              </span>
                              <div
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border ${
                                  item.is_highlighted
                                    ? 'border-[#1F2A5F]/20 bg-[#FECD71] text-[#1F2A5F]'
                                    : 'border-[#1F2A5F]/15 bg-[#6396D8]/14 text-[#1F2A5F]'
                                }`}
                              >
                                <Icon className="h-5 w-5" />
                              </div>
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h3 className="text-sm font-bold text-[#1F2A5F]">{item.title}</h3>
                                {item.is_highlighted && (
                                  <span className="inline-flex items-center gap-1 rounded-sm bg-[#FECD71] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1F2A5F]">
                                    <Sparkles className="h-2.5 w-2.5" />
                                    Sorot
                                  </span>
                                )}
                                <span
                                  className={`rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                    item.is_active
                                      ? 'bg-[#6396D8]/20 text-[#1F2A5F]'
                                      : 'bg-[#1F2A5F]/10 text-[#1F2A5F]/65'
                                  }`}
                                >
                                  {item.is_active ? 'Aktif' : 'Nonaktif'}
                                </span>
                                <span className="rounded-sm bg-[#7A5C9C]/12 px-2 py-0.5 text-[10px] font-semibold text-[#7A5C9C]">
                                  {isInternal ? 'Internal' : 'Eksternal'}
                                </span>
                              </div>

                              {item.subtitle && (
                                <p className="mt-0.5 text-xs text-[#1F2A5F]/75">{item.subtitle}</p>
                              )}

                              <p className="mt-1 truncate font-mono text-[11px] text-[#1F2A5F]/60">
                                {item.url}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                            {/* Reorder Up/Down */}
                            <div className="inline-flex items-center rounded-md border border-[#1F2A5F]/15 bg-white">
                              <button
                                type="button"
                                disabled={index === 0 || isBusy}
                                onClick={() => handleMoveLink(index, -1)}
                                className="rounded-l-md p-1.5 text-[#1F2A5F] hover:bg-[#F6EED8] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                                title="Naikkan urutan"
                                aria-label={`Naikkan urutan ${item.title}`}
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={index === links.length - 1 || isBusy}
                                onClick={() => handleMoveLink(index, 1)}
                                className="rounded-r-md border-l border-[#1F2A5F]/15 p-1.5 text-[#1F2A5F] hover:bg-[#F6EED8] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                                title="Turunkan urutan"
                                aria-label={`Turunkan urutan ${item.title}`}
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {/* Toggle Active */}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleLinkActive(item)}
                              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                                item.is_active
                                  ? 'border-[#6396D8]/50 bg-[#6396D8]/12 text-[#1F2A5F] hover:bg-[#6396D8]/20'
                                  : 'border-[#1F2A5F]/20 bg-white text-[#1F2A5F]/75 hover:border-[#6396D8] hover:text-[#1F2A5F]'
                              }`}
                              title={item.is_active ? 'Nonaktifkan tautan' : 'Aktifkan tautan'}
                            >
                              {item.is_active ? (
                                <>
                                  <Eye className="h-3.5 w-3.5" />
                                  Aktif
                                </>
                              ) : (
                                <>
                                  <EyeOff className="h-3.5 w-3.5" />
                                  Nonaktif
                                </>
                              )}
                            </button>

                            {/* Edit */}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => openEditLink(item)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#1F2A5F]/20 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1F2A5F] hover:border-[#6396D8] hover:text-[#6396D8] cursor-pointer disabled:opacity-50"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </button>

                            {/* Delete */}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteLink(item)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#9E2A3B]/25 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#9E2A3B] hover:border-[#9E2A3B] hover:bg-[#9E2A3B]/5 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Hapus
                            </button>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: KELOLA ANGGOTA (KHUSUS ADMIN) */}
            {activeTab === 'members' && isAdmin && (
              <div>
                {profiles.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="Belum ada anggota terdaftar"
                    description="Daftar profil anggota komunitas akan muncul di sini."
                  />
                ) : (
                  <div className="zine-card overflow-x-auto rounded-md">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-[#1F2A5F]/15 bg-[#F6EED8]/70 text-[11px] font-bold uppercase tracking-wider text-[#1F2A5F]">
                        <tr>
                          <th className="px-4 py-3">Anggota</th>
                          <th className="px-4 py-3">Username</th>
                          <th className="px-4 py-3">Status Peran</th>
                          <th className="px-4 py-3">Bergabung</th>
                          <th className="px-4 py-3 text-right">Ubah Role</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1F2A5F]/10">
                        {profiles.map((member) => {
                          const memberRole = member.role || 'member'
                          return (
                            <tr key={member.id} className="hover:bg-[#F6EED8]/40">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                  <Avatar profile={member} size="sm" />
                                  <div>
                                    <p className="font-semibold text-[#1F2A5F]">
                                      <MemberLink profile={member} />
                                      {member.id === user?.id && (
                                        <span className="ml-2 rounded-sm bg-[#6396D8]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#1F2A5F]">
                                          Kamu
                                        </span>
                                      )}
                                    </p>
                                    {member.substack_url && (
                                      <a
                                        href={normalizeExternalUrl(member.substack_url)}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-xs font-medium text-[#7A5C9C] hover:text-[#6396D8] hover:underline"
                                      >
                                        Substack
                                      </a>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs text-[#1F2A5F]/75">
                                {member.username ? `@${member.username}` : '-'}
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`inline-block rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getRoleBadgeClass(memberRole)}`}
                                >
                                  {ROLE_LABELS[memberRole] || 'Anggota'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-xs text-[#1F2A5F]/65">
                                {formatIndonesianDate(member.created_at)}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <select
                                  aria-label={`Ubah role untuk ${getDisplayName(member)}`}
                                  value={memberRole}
                                  disabled={busyId === member.id}
                                  onChange={(e) => handleRoleChange(member, e.target.value)}
                                  className="rounded-md border border-[#1F2A5F]/20 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1F2A5F] focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none cursor-pointer disabled:opacity-50"
                                >
                                  <option value="member">Member</option>
                                  <option value="moderator">Moderator</option>
                                  <option value="admin">Admin</option>
                                </select>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Edit Book Modal */}
      <BookFormModal
        isOpen={Boolean(editingBook)}
        onClose={() => setEditingBook(null)}
        onSubmit={handleUpdateBook}
        initialData={editingBook}
        submitting={savingBook}
      />

      {/* Link Form Modal */}
      {linkModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2A5F]/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-md border border-[#1F2A5F]/20 bg-[#FFFDF8] shadow-xl">
            <div className="flex items-center justify-between border-b border-[#1F2A5F]/15 px-5 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C9C]">
                  Halaman Tautan Cepat (/)
                </p>
                <h2 className="mt-0.5 font-display text-lg text-[#1F2A5F]">
                  {editingLink ? 'Sunting Tautan Komunitas' : 'Tambah Tautan Baru'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setLinkModalOpen(false)}
                className="rounded-md p-1.5 text-[#1F2A5F]/70 hover:bg-[#1F2A5F]/10 cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLink} className="space-y-4 p-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80">
                  Judul Tautan *
                </label>
                <input
                  type="text"
                  required
                  value={linkForm.title}
                  onChange={(e) => setLinkForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Contoh: Jelajahi Katalog Buku Komunitas"
                  className="mt-1.5 w-full rounded-md border border-[#1F2A5F]/20 bg-white px-3.5 py-2 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80">
                  Subjudul (Opsional)
                </label>
                <input
                  type="text"
                  value={linkForm.subtitle}
                  onChange={(e) => setLinkForm((f) => ({ ...f, subtitle: e.target.value }))}
                  placeholder="Contoh: Lihat rekomendasi bacaan & ulasan anggota"
                  className="mt-1.5 w-full rounded-md border border-[#1F2A5F]/20 bg-white px-3.5 py-2 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80">
                  URL / Path Tujuan *
                </label>
                <input
                  type="text"
                  required
                  value={linkForm.url}
                  onChange={(e) => setLinkForm((f) => ({ ...f, url: e.target.value }))}
                  placeholder="https://... atau /beranda atau /books"
                  className="mt-1.5 w-full rounded-md border border-[#1F2A5F]/20 bg-white px-3.5 py-2 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                />
                <p className="mt-1 text-[11px] leading-relaxed text-[#1F2A5F]/65">
                  Bisa isi URL luar (seperti{' '}
                  <code className="rounded bg-[#F6EED8] px-1 py-0.5 font-mono">https://...</code>{' '}
                  atau{' '}
                  <code className="rounded bg-[#F6EED8] px-1 py-0.5 font-mono">mailto:...</code>)
                  maupun path internal seperti{' '}
                  <code className="rounded bg-[#F6EED8] px-1 py-0.5 font-mono">/beranda</code> dan{' '}
                  <code className="rounded bg-[#F6EED8] px-1 py-0.5 font-mono">/books</code>.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80">
                  Pilihan Ikon
                </label>
                <select
                  value={linkForm.icon}
                  onChange={(e) => setLinkForm((f) => ({ ...f, icon: e.target.value }))}
                  className="mt-1.5 w-full rounded-md border border-[#1F2A5F]/20 bg-white px-3 py-2 text-sm text-[#1F2A5F] focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none cursor-pointer"
                >
                  {LINK_ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2.5 rounded-md border border-[#1F2A5F]/12 bg-[#F6EED8]/60 p-3.5">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={linkForm.is_highlighted}
                    onChange={(e) =>
                      setLinkForm((f) => ({ ...f, is_highlighted: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-[#1F2A5F]/30 accent-[#1F2A5F] cursor-pointer"
                  />
                  <span className="text-xs leading-snug text-[#1F2A5F]">
                    <strong className="font-semibold">Sorot tombol (kuning)</strong>
                    <span className="block text-[11px] text-[#1F2A5F]/70">
                      Tampilkan tombol dengan latar Light Mustard (#FECD71) agar lebih menonjol.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={linkForm.is_active}
                    onChange={(e) => setLinkForm((f) => ({ ...f, is_active: e.target.checked }))}
                    className="mt-0.5 h-4 w-4 rounded border-[#1F2A5F]/30 accent-[#1F2A5F] cursor-pointer"
                  />
                  <span className="text-xs leading-snug text-[#1F2A5F]">
                    <strong className="font-semibold">Aktif / Tampilkan</strong>
                    <span className="block text-[11px] text-[#1F2A5F]/70">
                      Jika dinonaktifkan, tautan tetap tersimpan di panel ini namun tidak tampil di
                      halaman depan.
                    </span>
                  </span>
                </label>
              </div>

              {/* Mini Preview */}
              {(() => {
                const PreviewIcon = getLinkIcon(linkForm.icon)
                return (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1F2A5F]/65">
                      Pratinjau Tombol
                    </p>
                    <div
                      className={`mt-1.5 flex items-center gap-3 rounded-xl border px-3.5 py-2.5 ${
                        linkForm.is_highlighted
                          ? 'border-[#1F2A5F]/20 bg-[#FECD71] text-[#1F2A5F]'
                          : 'border-[#1F2A5F]/15 bg-white text-[#1F2A5F]'
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          linkForm.is_highlighted
                            ? 'bg-[#1F2A5F]/12 text-[#1F2A5F]'
                            : 'bg-[#6396D8]/14 text-[#1F2A5F]'
                        }`}
                      >
                        <PreviewIcon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#1F2A5F]">
                          {linkForm.title.trim() || 'Judul Tautan'}
                        </p>
                        {linkForm.subtitle.trim() && (
                          <p className="truncate text-xs text-[#1F2A5F]/75">
                            {linkForm.subtitle.trim()}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })()}

              <div className="flex items-center justify-end gap-2.5 border-t border-[#1F2A5F]/15 pt-4">
                <button
                  type="button"
                  onClick={() => setLinkModalOpen(false)}
                  disabled={savingLink}
                  className="rounded-md border border-[#1F2A5F]/20 px-4 py-2 text-sm font-medium text-[#1F2A5F] hover:bg-[#1F2A5F]/5 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingLink}
                  className="rounded-md bg-[#1F2A5F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#161F47] cursor-pointer disabled:opacity-60"
                >
                  {savingLink
                    ? 'Menyimpan...'
                    : editingLink
                      ? 'Simpan Perubahan'
                      : 'Tambahkan Tautan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Event Form Modal */}
      {eventModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2A5F]/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-md border border-[#1F2A5F]/20 bg-[#FFFDF8] shadow-xl">
            <div className="flex items-center justify-between border-b border-[#1F2A5F]/15 px-5 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C9C]">
                  Agenda Komunitas
                </p>
                <h2 className="mt-0.5 font-display text-lg text-[#1F2A5F]">
                  {editingEvent ? 'Sunting Jadwal Lembar Berkelana' : 'Tambah Jadwal Lembar Berkelana'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                className="rounded-md p-1.5 text-[#1F2A5F]/70 hover:bg-[#1F2A5F]/10 cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="space-y-4 p-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80">
                  Nama Acara / Tema{' '}
                  <span className="font-display normal-case font-normal text-xs">
                    Lembar Berkelana
                  </span>{' '}
                  *
                </label>
                <input
                  type="text"
                  required
                  value={eventForm.title}
                  onChange={(e) => setEventForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Contoh: Silent Reading & Bincang Sastra Asia"
                  className="mt-1.5 w-full rounded-md border border-[#1F2A5F]/20 bg-white px-3.5 py-2 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80">
                    Tanggal &amp; Jam *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={eventForm.event_date}
                    onChange={(e) =>
                      setEventForm((f) => ({ ...f, event_date: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-md border border-[#1F2A5F]/20 bg-white px-3 py-2 text-sm text-[#1F2A5F] focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80">
                    Lokasi *
                  </label>
                  <input
                    type="text"
                    required
                    value={eventForm.location}
                    onChange={(e) =>
                      setEventForm((f) => ({ ...f, location: e.target.value }))
                    }
                    placeholder="Contoh: Kafe Aksara, Jakarta Selatan"
                    className="mt-1.5 w-full rounded-md border border-[#1F2A5F]/20 bg-white px-3 py-2 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={3}
                  value={eventForm.description}
                  onChange={(e) =>
                    setEventForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Detail agenda, buku yang dibahas, atau catatan untuk peserta..."
                  className="mt-1.5 w-full rounded-md border border-[#1F2A5F]/20 bg-white p-3 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80">
                  URL Pendaftaran (Opsional)
                </label>
                <input
                  type="url"
                  value={eventForm.registration_url}
                  onChange={(e) =>
                    setEventForm((f) => ({ ...f, registration_url: e.target.value }))
                  }
                  placeholder="https://lu.ma/solace-chapter"
                  className="mt-1.5 w-full rounded-md border border-[#1F2A5F]/20 bg-white px-3.5 py-2 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[#1F2A5F]/15 pt-4">
                <button
                  type="button"
                  onClick={() => setEventModalOpen(false)}
                  disabled={savingEvent}
                  className="rounded-md border border-[#1F2A5F]/20 px-4 py-2 text-sm font-medium text-[#1F2A5F] hover:bg-[#1F2A5F]/5 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEvent}
                  className="rounded-md bg-[#1F2A5F] px-5 py-2 text-sm font-semibold text-white hover:bg-[#161F47] cursor-pointer disabled:opacity-60"
                >
                  {savingEvent
                    ? 'Menyimpan...'
                    : editingEvent
                      ? 'Simpan Perubahan'
                      : 'Terbitkan Jadwal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
