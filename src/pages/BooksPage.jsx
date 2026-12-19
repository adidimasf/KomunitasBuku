import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Search,
  Plus,
  BookOpen,
  Users,
  CheckCircle2,
  SlidersHorizontal,
  ArrowUpDown,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { createBook, getBookGenres, getBooks, sortBooks } from '../services/books'
import BookCover from '../components/BookCover'
import StarRating from '../components/StarRating'
import BookFormModal from '../components/BookFormModal'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'

export default function BooksPage() {
  const { user, isSupabaseConfigured } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [books, setBooks] = useState([])
  const [genres, setGenres] = useState([])
  const [selectedGenre, setSelectedGenre] = useState('Semua')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [loading, setLoading] = useState(true)

  const [modalOpen, setModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const fetchCatalog = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const [booksData, genresData] = await Promise.all([getBooks(), getBookGenres()])
      setBooks(booksData)
      setGenres(genresData)
    } catch (err) {
      toast.error(err.message || 'Gagal memuat katalog buku.')
    } finally {
      setLoading(false)
    }
  }, [isSupabaseConfigured, toast])

  useEffect(() => {
    fetchCatalog()
  }, [fetchCatalog])

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = books.filter((book) => {
      const matchesGenre =
        selectedGenre === 'Semua' ||
        (book.genre || '').toLowerCase() === selectedGenre.toLowerCase()
      const matchesQuery =
        !q ||
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q)
      return matchesGenre && matchesQuery
    })
    return sortBooks(filtered, sortBy)
  }, [books, selectedGenre, searchQuery, sortBy])

  const handleOpenAdd = () => {
    if (!user) {
      toast.info('Silakan masuk terlebih dahulu untuk menambahkan buku baru.')
      navigate('/login', { state: { from: '/books' } })
      return
    }
    setModalOpen(true)
  }

  const handleAddBook = async (payload) => {
    setSubmitting(true)
    try {
      const created = await createBook({
        ...payload,
        added_by: user.id,
      })
      toast.success(`“${created.title}” berhasil ditambahkan ke katalog!`)
      setModalOpen(false)
      await fetchCatalog()
    } catch (err) {
      toast.error(err.message || 'Gagal menambahkan buku.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#1F2A5F]/15 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A5C9C]">
            Indeks Bacaan Komunitas
          </p>
          <h1 className="mt-1 font-display text-3xl text-[#1F2A5F] sm:text-4xl">
            Katalog Buku
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[#1F2A5F]/75">
            Temukan buku yang dikurasi bersama anggota, lihat rata-rata penilaian komunitas, dan
            tambahkan ke rak baca pribadimu.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 self-start rounded-md bg-[#1F2A5F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#161F47] transition-colors cursor-pointer sm:self-auto"
        >
          <Plus className="h-4 w-4 text-[#FECD71]" />
          Tambah Buku
        </button>
      </div>

      {/* Search & Genre Filters */}
      <div className="mt-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1F2A5F]/50" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul buku atau nama penulis..."
              className="w-full rounded-md border border-[#1F2A5F]/20 bg-[#FFFDF8] py-2.5 pl-10 pr-4 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/45 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:shrink-0">
            <div className="relative flex items-center">
              <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#7A5C9C]" />
              <select
                aria-label="Urutkan katalog buku"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-md border border-[#1F2A5F]/20 bg-[#FFFDF8] py-2.5 pl-8 pr-8 text-xs font-semibold text-[#1F2A5F] focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none cursor-pointer"
              >
                <option value="newest">Urutkan: Terbaru</option>
                <option value="highest_rating">Urutkan: Rating Tertinggi</option>
                <option value="most_read">Urutkan: Paling Banyak Dibaca</option>
              </select>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#1F2A5F]/75">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#7A5C9C]" />
              <span>
                Menampilkan <strong className="text-[#1F2A5F]">{filteredBooks.length}</strong> judul
              </span>
            </div>
          </div>
        </div>

        {/* Genre Chips (Dark Lavender Accent) */}
        <div className="flex flex-wrap items-center gap-2">
          {['Semua', ...genres].map((genre) => {
            const active = selectedGenre === genre
            return (
              <button
                key={genre}
                type="button"
                onClick={() => setSelectedGenre(genre)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#7A5C9C] bg-[#7A5C9C] text-white'
                    : 'border-[#7A5C9C]/30 bg-[#FFFDF8] text-[#7A5C9C] hover:border-[#7A5C9C] hover:bg-[#7A5C9C]/10'
                }`}
              >
                {genre}
              </button>
            )
          })}
        </div>
      </div>

      {/* Book Grid */}
      <div className="mt-8">
        {loading ? (
          <LoadingState label="Menyusun katalog buku..." />
        ) : filteredBooks.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={books.length === 0 ? 'Katalog buku masih kosong' : 'Buku tidak ditemukan'}
            description={
              books.length === 0
                ? 'Mulai bangun perpustakaan Solace & Chapter Club dengan menambahkan judul buku pertama.'
                : 'Coba ubah kata kunci pencarian atau pilih filter genre lain.'
            }
            action={
              books.length === 0 ? (
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#1F2A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#161F47] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-[#FECD71]" />
                  Tambah Buku Pertama
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    setSelectedGenre('Semua')
                    setSortBy('newest')
                  }}
                  className="rounded-md border border-[#1F2A5F]/20 bg-[#FFFDF8] px-4 py-2 text-xs font-semibold text-[#1F2A5F] hover:border-[#6396D8] cursor-pointer"
                >
                  Atur Ulang Filter
                </button>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredBooks.map((book) => (
              <Link
                key={book.id}
                to={`/books/${book.id}`}
                className="zine-card group flex gap-4 rounded-md p-4 transition-all hover:border-[#6396D8] hover:shadow-xs"
              >
                <BookCover
                  coverUrl={book.cover_url}
                  title={book.title}
                  author={book.author}
                  className="h-36 w-24"
                />

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    {book.genre && (
                      <span className="inline-block rounded-full bg-[#7A5C9C]/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#7A5C9C]">
                        {book.genre}
                      </span>
                    )}
                    <h2 className="mt-2 text-base font-bold leading-snug text-[#1F2A5F] group-hover:text-[#6396D8] line-clamp-2 transition-colors">
                      {book.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#1F2A5F]/70 line-clamp-1">{book.author}</p>
                  </div>

                  <div className="mt-3 space-y-1.5 border-t border-[#1F2A5F]/10 pt-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <StarRating value={book.avgRating} size="sm" />
                      <span className="text-xs font-semibold text-[#1F2A5F]/80">
                        {book.reviewCount > 0
                          ? `${book.avgRating.toFixed(1)} (${book.reviewCount})`
                          : 'Belum diulas'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-[#1F2A5F]/70">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3 text-[#6396D8]" />
                        {book.readingCount} membaca
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3 text-[#7A5C9C]" />
                        {book.finishedCount} selesai
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <BookFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleAddBook}
        submitting={submitting}
      />
    </div>
  )
}
