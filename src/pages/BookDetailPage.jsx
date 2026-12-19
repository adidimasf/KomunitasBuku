import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Trash2,
  MessageSquare,
  ExternalLink,
  Quote,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getBookById } from '../services/books'
import {
  deleteUserBookLog,
  getUserBookLog,
  updateReadingProgress,
  upsertReadingLog,
} from '../services/readingLogs'
import {
  deleteReview,
  getReviewsByBookId,
  getUserBookReview,
  upsertReview,
} from '../services/reviews'
import {
  createBookQuote,
  deleteBookQuote,
  getQuotesByBookId,
} from '../services/bookQuotes'
import Avatar from '../components/Avatar'
import BookCover from '../components/BookCover'
import StarRating from '../components/StarRating'
import LoadingState from '../components/LoadingState'
import EmptyState from '../components/EmptyState'
import ReadingProgressEditor from '../components/ReadingProgressEditor'
import MemberLink from '../components/MemberLink'
import {
  formatIndonesianDate,
  normalizeExternalUrl,
  READING_STATUS_SHORT,
} from '../utils/format'

const STATUS_OPTIONS = [
  {
    key: 'tbr',
    label: 'TBR',
    icon: Bookmark,
    activeClass: 'border-[#7A5C9C] bg-[#7A5C9C] text-white',
    inactiveClass:
      'border-[#7A5C9C]/35 bg-[#FFFDF8] text-[#7A5C9C] hover:bg-[#7A5C9C]/10',
  },
  {
    key: 'reading',
    label: 'Lagi Dibaca',
    icon: BookOpen,
    activeClass: 'border-[#6396D8] bg-[#6396D8] text-[#1F2A5F] font-semibold',
    inactiveClass:
      'border-[#6396D8]/50 bg-[#FFFDF8] text-[#1F2A5F] hover:bg-[#6396D8]/15',
  },
  {
    key: 'finished',
    label: 'Selesai',
    icon: CheckCircle2,
    activeClass: 'border-[#1F2A5F] bg-[#1F2A5F] text-[#F6EED8]',
    inactiveClass:
      'border-[#1F2A5F]/25 bg-[#FFFDF8] text-[#1F2A5F] hover:bg-[#1F2A5F]/10',
  },
]

export default function BookDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, canModerate, isSupabaseConfigured } = useAuth()
  const toast = useToast()

  const [book, setBook] = useState(null)
  const [reviews, setReviews] = useState([])
  const [quotes, setQuotes] = useState([])
  const [userLog, setUserLog] = useState(null)
  const [loading, setLoading] = useState(true)

  // Review form state
  const [rating, setRating] = useState(0)
  const [content, setContent] = useState('')
  const [hasOwnReview, setHasOwnReview] = useState(false)
  const [savingStatus, setSavingStatus] = useState(false)
  const [savingProgress, setSavingProgress] = useState(false)
  const [savingReview, setSavingReview] = useState(false)
  const [deletingReviewId, setDeletingReviewId] = useState(null)

  // Quote form state
  const [quoteText, setQuoteText] = useState('')
  const [quotePage, setQuotePage] = useState('')
  const [savingQuote, setSavingQuote] = useState(false)
  const [deletingQuoteId, setDeletingQuoteId] = useState(null)

  const loadBookDetail = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const [bookData, reviewsData, quotesData, logData, ownReviewData] = await Promise.all([
        getBookById(id),
        getReviewsByBookId(id),
        getQuotesByBookId(id, { isAuthenticated: Boolean(user) }),
        user ? getUserBookLog(user.id, id) : Promise.resolve(null),
        user ? getUserBookReview(user.id, id) : Promise.resolve(null),
      ])

      setBook(bookData)
      setReviews(reviewsData)
      setQuotes(quotesData)
      setUserLog(logData)

      if (ownReviewData) {
        setHasOwnReview(true)
        setRating(ownReviewData.rating)
        setContent(ownReviewData.content || '')
      } else {
        setHasOwnReview(false)
        setRating(0)
        setContent('')
      }
    } catch (err) {
      toast.error(err.message || 'Gagal memuat detail buku.')
    } finally {
      setLoading(false)
    }
  }, [id, user, isSupabaseConfigured, toast])

  useEffect(() => {
    loadBookDetail()
  }, [loadBookDetail])

  const handleStatusChange = async (status) => {
    if (!user) {
      toast.info('Silakan masuk untuk menyimpan buku ke rak pribadimu.')
      navigate('/login', { state: { from: `/books/${id}` } })
      return
    }

    setSavingStatus(true)
    try {
      const updated = await upsertReadingLog({
        user_id: user.id,
        book_id: id,
        status,
      })
      setUserLog(updated)
      const refreshedBook = await getBookById(id)
      setBook(refreshedBook)
      toast.success(`Status buku diubah menjadi “${READING_STATUS_SHORT[status]}”.`)
    } catch (err) {
      toast.error(err.message || 'Gagal memperbarui rak buku.')
    } finally {
      setSavingStatus(false)
    }
  }

  const handleRemoveFromShelf = async () => {
    if (!user || !userLog) return
    setSavingStatus(true)
    try {
      await deleteUserBookLog(user.id, id)
      setUserLog(null)
      const refreshedBook = await getBookById(id)
      setBook(refreshedBook)
      toast.info('Buku dihapus dari rak pribadimu.')
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus buku dari rak.')
    } finally {
      setSavingStatus(false)
    }
  }

  const handleSaveProgress = async ({ current_page, total_pages }) => {
    if (!user) return
    setSavingProgress(true)
    try {
      const updated = await updateReadingProgress({
        user_id: user.id,
        book_id: id,
        current_page,
        total_pages,
      })
      setUserLog(updated)
      toast.success('Progres halaman berhasil disimpan.')
    } catch (err) {
      toast.error(err.message || 'Gagal menyimpan progres halaman.')
    } finally {
      setSavingProgress(false)
    }
  }

  const handleSubmitQuote = async (e) => {
    e.preventDefault()
    if (!user) {
      toast.info('Silakan masuk untuk menambahkan kutipan favorit.')
      navigate('/login', { state: { from: `/books/${id}` } })
      return
    }
    if (!quoteText.trim()) {
      toast.error('Tulis isi kutipan terlebih dahulu.')
      return
    }

    setSavingQuote(true)
    try {
      await createBookQuote({
        book_id: id,
        user_id: user.id,
        quote_text: quoteText,
        page_number: quotePage,
      })
      setQuoteText('')
      setQuotePage('')
      const refreshedQuotes = await getQuotesByBookId(id, { isAuthenticated: true })
      setQuotes(refreshedQuotes)
      toast.success('Kutipan favorit berhasil ditambahkan.')
    } catch (err) {
      toast.error(err.message || 'Gagal menyimpan kutipan favorit.')
    } finally {
      setSavingQuote(false)
    }
  }

  const handleDeleteQuote = async (quoteId) => {
    if (!window.confirm('Hapus kutipan favorit ini?')) return
    setDeletingQuoteId(quoteId)
    try {
      await deleteBookQuote(quoteId)
      setQuotes((prev) => prev.filter((q) => q.id !== quoteId))
      toast.success('Kutipan berhasil dihapus.')
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus kutipan.')
    } finally {
      setDeletingQuoteId(null)
    }
  }

  const handleSubmitReview = async (e) => {
    e.preventDefault()
    if (!user) {
      toast.info('Silakan masuk untuk menulis ulasan.')
      navigate('/login', { state: { from: `/books/${id}` } })
      return
    }
    if (rating < 1 || rating > 5) {
      toast.error('Pilih rating bintang 1 sampai 5 terlebih dahulu.')
      return
    }

    setSavingReview(true)
    try {
      await upsertReview({
        user_id: user.id,
        book_id: id,
        rating,
        content,
      })
      toast.success(
        hasOwnReview
          ? 'Ulasanmu berhasil diperbarui.'
          : 'Terima kasih! Ulasanmu telah diterbitkan.'
      )
      await loadBookDetail()
    } catch (err) {
      toast.error(err.message || 'Gagal menyimpan ulasan.')
    } finally {
      setSavingReview(false)
    }
  }

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Hapus ulasan ini secara permanen?')) return
    setDeletingReviewId(reviewId)
    try {
      await deleteReview(reviewId)
      toast.success('Ulasan berhasil dihapus.')
      await loadBookDetail()
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus ulasan.')
    } finally {
      setDeletingReviewId(null)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <LoadingState label="Membuka lembar detail buku..." />
      </div>
    )
  }

  if (!book) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <EmptyState
          icon={BookOpen}
          title="Buku tidak ditemukan"
          description="Judul buku yang kamu cari mungkin sudah dihapus atau tautannya tidak valid."
          action={
            <Link
              to="/books"
              className="rounded-md bg-[#1F2A5F] px-4 py-2 text-xs font-semibold text-white"
            >
              Kembali ke Katalog
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        to="/books"
        className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/75 hover:text-[#6396D8] transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Kembali ke Katalog Buku
      </Link>

      {/* Book Hero Section */}
      <section className="zine-card mt-5 rounded-md p-6 sm:p-8">
        <div className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-4 lg:col-span-3">
            <BookCover
              coverUrl={book.cover_url}
              title={book.title}
              author={book.author}
              size="lg"
              className="mx-auto aspect-[2/3] w-48 md:w-full"
            />
          </div>

          <div className="flex flex-col justify-between md:col-span-8 lg:col-span-9">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {book.genre && (
                  <span className="rounded-full bg-[#7A5C9C]/12 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#7A5C9C]">
                    {book.genre}
                  </span>
                )}
                <span className="text-xs text-[#1F2A5F]/65">
                  Ditambahkan {formatIndonesianDate(book.created_at)}
                  {book.addedByProfile ? (
                    <>
                      {' '}oleh{' '}
                      <MemberLink
                        profile={book.addedByProfile}
                        className="font-semibold text-[#1F2A5F]"
                      />
                    </>
                  ) : (
                    ''
                  )}
                </span>
              </div>

              <h1 className="mt-3 font-display text-2xl leading-tight text-[#1F2A5F] sm:text-3xl">
                {book.title}
              </h1>
              <p className="mt-1.5 text-base font-medium text-[#1F2A5F]/75">
                oleh {book.author}
              </p>

              {/* Community Stats */}
              <div className="mt-5 flex flex-wrap items-center gap-6 border-y border-[#1F2A5F]/12 py-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1F2A5F]/60">
                    Rating Komunitas
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <StarRating value={book.avgRating} />
                    <span className="text-sm font-bold text-[#1F2A5F]">
                      {book.reviewCount > 0 ? `${book.avgRating.toFixed(1)} / 5` : 'Belum ada'}
                    </span>
                    <span className="text-xs text-[#1F2A5F]/65">({book.reviewCount} ulasan)</span>
                  </div>
                </div>

                <div className="flex items-center gap-5 text-xs">
                  <div>
                    <span className="block text-lg font-bold text-[#1F2A5F]">
                      {book.readingCount}
                    </span>
                    <span className="font-medium text-[#1F2A5F]/70">Lagi Dibaca</span>
                  </div>
                  <div>
                    <span className="block text-lg font-bold text-[#1F2A5F]">
                      {book.finishedCount}
                    </span>
                    <span className="font-medium text-[#1F2A5F]/70">Selesai</span>
                  </div>
                  <div>
                    <span className="block text-lg font-bold text-[#7A5C9C]">
                      {book.tbrCount}
                    </span>
                    <span className="font-medium text-[#1F2A5F]/70">TBR</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Shelf Actions */}
            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#7A5C9C]">
                Rak Buku Pribadi
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {STATUS_OPTIONS.map(({ key, label, icon: Icon, activeClass, inactiveClass }) => {
                  const isSelected = userLog?.status === key
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={savingStatus}
                      onClick={() => handleStatusChange(key)}
                      className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 ${
                        isSelected ? activeClass : inactiveClass
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  )
                })}

                {userLog && (
                  <button
                    type="button"
                    disabled={savingStatus}
                    onClick={handleRemoveFromShelf}
                    className="inline-flex items-center gap-1.5 rounded-md border border-transparent px-3 py-2 text-xs font-semibold text-[#9E2A3B] hover:bg-[#9E2A3B]/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus dari Rak
                  </button>
                )}
              </div>

              {userLog?.status === 'reading' && (
                <ReadingProgressEditor
                  currentPage={userLog.current_page}
                  totalPages={userLog.total_pages}
                  onSave={handleSaveProgress}
                  saving={savingProgress}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Kutipan Favorit / Book Quotes */}
      <section className="mt-10 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="zine-card rounded-md p-5 sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C9C]">
              Baris Berkesan
            </p>
            <h2 className="mt-1 font-display text-lg text-[#1F2A5F]">
              Tambah Kutipan Favorit
            </h2>

            {user ? (
              <form onSubmit={handleSubmitQuote} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="quote-text"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80"
                  >
                    Kutipan Singkat *
                  </label>
                  <textarea
                    id="quote-text"
                    rows={4}
                    required
                    value={quoteText}
                    onChange={(e) => setQuoteText(e.target.value)}
                    placeholder="Catat kalimat atau paragraf pendek yang paling menempel di ingatanmu..."
                    className="mt-1.5 w-full rounded-md border border-[#1F2A5F]/20 bg-white p-3 text-sm leading-relaxed text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="quote-page"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80"
                  >
                    Nomor Halaman (Opsional)
                  </label>
                  <input
                    id="quote-page"
                    type="number"
                    min={1}
                    step={1}
                    value={quotePage}
                    onChange={(e) => setQuotePage(e.target.value)}
                    placeholder="Contoh: 85"
                    className="mt-1.5 w-full rounded-md border border-[#1F2A5F]/20 bg-white px-3 py-2 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingQuote}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#7A5C9C] py-2.5 text-sm font-semibold text-white hover:bg-[#634882] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Quote className="h-4 w-4" />
                  {savingQuote ? 'Menyimpan...' : 'Simpan Kutipan'}
                </button>
              </form>
            ) : (
              <div className="mt-4 rounded-md border border-[#1F2A5F]/15 bg-[#F6EED8]/60 p-4 text-sm text-[#1F2A5F]/80">
                <p>Masuk sebagai anggota untuk mencatat kutipan favoritmu dari buku ini.</p>
                <Link
                  to="/login"
                  state={{ from: `/books/${id}` }}
                  className="mt-3 inline-block rounded-md bg-[#1F2A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#161F47]"
                >
                  Masuk / Daftar
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="flex items-baseline justify-between border-b border-[#1F2A5F]/15 pb-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C9C]">
                Kliping Pembaca
              </p>
              <h2 className="mt-1 font-display text-xl text-[#1F2A5F] sm:text-2xl">
                Kutipan Favorit ({quotes.length})
              </h2>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {quotes.length === 0 ? (
              <EmptyState
                icon={Quote}
                title="Belum ada kutipan favorit"
                description="Bagikan satu kalimat berkesan dari buku ini agar tersimpan rapi di kliping komunitas."
              />
            ) : (
              quotes.map((quote) => {
                const isOwner = user && quote.user_id === user.id
                const canDelete = isOwner || canModerate
                return (
                  <article
                    key={quote.id}
                    className="zine-card rounded-md border-l-4 border-l-[#7A5C9C] p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <blockquote className="text-sm italic leading-relaxed text-[#1F2A5F] sm:text-[15px]">
                        “{quote.quote_text}”
                      </blockquote>
                      {canDelete && (
                        <button
                          type="button"
                          disabled={deletingQuoteId === quote.id}
                          onClick={() => handleDeleteQuote(quote.id)}
                          className="shrink-0 rounded-md p-1.5 text-[#9E2A3B] hover:bg-[#9E2A3B]/10 transition-colors cursor-pointer disabled:opacity-50"
                          title={isOwner ? 'Hapus kutipan saya' : 'Hapus kutipan (Moderasi)'}
                          aria-label="Hapus kutipan"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1F2A5F]/10 pt-3 text-xs text-[#1F2A5F]/70">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5">
                          <Avatar profile={quote.profile} size="xs" variant="havelock" />
                          <span>
                            Dicatat oleh{' '}
                            <MemberLink
                              profile={quote.profile}
                              className="font-semibold text-[#1F2A5F]"
                            />
                          </span>
                        </span>
                        {quote.page_number && (
                          <span className="rounded-full bg-[#7A5C9C]/12 px-2 py-0.5 text-[10px] font-semibold text-[#7A5C9C]">
                            hal. {quote.page_number}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-[#1F2A5F]/55">
                        {formatIndonesianDate(quote.created_at)}
                      </span>
                    </div>
                  </article>
                )
              })
            )}
          </div>
        </div>
      </section>

      {/* Review Form & List */}
      <section className="mt-10 grid gap-8 lg:grid-cols-12">
        {/* Form Ulasan */}
        <div className="lg:col-span-5">
          <div className="zine-card rounded-md p-5 sm:p-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C9C]">
              Catatan Pribadi
            </p>
            <h2 className="mt-1 font-display text-lg text-[#1F2A5F]">
              {hasOwnReview ? 'Perbarui Ulasanmu' : 'Tulis Ulasan & Rating'}
            </h2>

            {user ? (
              <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80">
                    Penilaian Bintang (1–5) *
                  </label>
                  <div className="mt-2 flex items-center gap-3">
                    <StarRating value={rating} onChange={setRating} interactive size="lg" />
                    <span className="text-xs font-semibold text-[#7A5C9C]">
                      {rating > 0 ? `${rating} dari 5` : 'Pilih bintang'}
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="review-content"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80"
                  >
                    Ulasan Singkat
                  </label>
                  <textarea
                    id="review-content"
                    rows={5}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Bagikan kesan, kutipan berkesan, atau hal yang membuat buku ini layak dibaca..."
                    className="mt-1.5 w-full rounded-md border border-[#1F2A5F]/20 bg-white p-3 text-sm leading-relaxed text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingReview}
                  className="w-full rounded-md bg-[#1F2A5F] py-2.5 text-sm font-semibold text-white hover:bg-[#161F47] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {savingReview
                    ? 'Menyimpan...'
                    : hasOwnReview
                      ? 'Simpan Perubahan Ulasan'
                      : 'Terbitkan Ulasan'}
                </button>
              </form>
            ) : (
              <div className="mt-4 rounded-md border border-[#1F2A5F]/15 bg-[#F6EED8]/60 p-4 text-sm text-[#1F2A5F]/80">
                <p>Masuk sebagai anggota untuk memberikan rating bintang dan menulis ulasan.</p>
                <Link
                  to="/login"
                  state={{ from: `/books/${id}` }}
                  className="mt-3 inline-block rounded-md bg-[#1F2A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#161F47]"
                >
                  Masuk / Daftar
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Daftar Ulasan Anggota */}
        <div className="lg:col-span-7">
          <div className="flex items-baseline justify-between border-b border-[#1F2A5F]/15 pb-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C9C]">
                Suara Pembaca
              </p>
              <h2 className="mt-1 font-display text-xl text-[#1F2A5F] sm:text-2xl">
                Ulasan Anggota ({reviews.length})
              </h2>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {reviews.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="Belum ada ulasan untuk buku ini"
                description="Bagikan pendapat pertamamu agar pembaca lain mendapat gambaran sebelum membuka halaman pertama."
              />
            ) : (
              reviews.map((review) => {
                const isOwner = user && review.user_id === user.id
                const canDelete = isOwner || canModerate
                return (
                  <article key={review.id} className="zine-card rounded-md p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Avatar profile={review.profile} size="md" variant="havelock" />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-[#1F2A5F]">
                              <MemberLink profile={review.profile} />
                            </p>
                            {review.profile?.substack_url && (
                              <a
                                href={normalizeExternalUrl(review.profile.substack_url)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7A5C9C] hover:text-[#6396D8] hover:underline"
                              >
                                Substack
                                <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                          </div>
                          <p className="text-xs text-[#1F2A5F]/60">
                            {formatIndonesianDate(review.created_at)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <StarRating value={review.rating} size="sm" />
                        {canDelete && (
                          <button
                            type="button"
                            disabled={deletingReviewId === review.id}
                            onClick={() => handleDeleteReview(review.id)}
                            className="rounded-md p-1.5 text-[#9E2A3B] hover:bg-[#9E2A3B]/10 transition-colors cursor-pointer disabled:opacity-50"
                            title={
                              isOwner ? 'Hapus ulasan saya' : 'Hapus ulasan (Moderasi)'
                            }
                            aria-label="Hapus ulasan"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {review.content && (
                      <p className="mt-3.5 whitespace-pre-line text-sm leading-relaxed text-[#1F2A5F]/85">
                        {review.content}
                      </p>
                    )}
                  </article>
                )
              })
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
