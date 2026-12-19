import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { DEFAULT_GENRES } from '../utils/format'

export default function BookFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  submitting = false,
}) {
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [genre, setGenre] = useState('Fiksi Sastra')
  const [coverUrl, setCoverUrl] = useState('')

  useEffect(() => {
    if (isOpen) {
      setTitle(initialData?.title || '')
      setAuthor(initialData?.author || '')
      setGenre(initialData?.genre || 'Fiksi Sastra')
      setCoverUrl(initialData?.cover_url || '')
    }
  }, [isOpen, initialData])

  if (!isOpen) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!title.trim() || !author.trim()) return
    await onSubmit({
      title: title.trim(),
      author: author.trim(),
      genre: genre.trim() || 'Fiksi Sastra',
      cover_url: coverUrl.trim() || null,
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2A5F]/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="w-full max-w-lg rounded-md border border-[#1F2A5F]/20 bg-[#FFFDF8] shadow-xl">
        <div className="flex items-center justify-between border-b border-[#1F2A5F]/15 px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C9C]">
              Katalog Komunitas
            </p>
            <h2
              id="book-modal-title"
              className="mt-0.5 font-display text-lg text-[#1F2A5F]"
            >
              {initialData ? 'Sunting Data Buku' : 'Tambah Buku Baru'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#1F2A5F]/70 hover:bg-[#1F2A5F]/10 hover:text-[#1F2A5F] cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label
              htmlFor="book-title"
              className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80"
            >
              Judul Buku *
            </label>
            <input
              id="book-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Laut Bercerita"
              className="mt-1.5 w-full rounded-md border border-[#1F2A5F]/20 bg-white px-3.5 py-2.5 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="book-author"
              className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80"
            >
              Penulis *
            </label>
            <input
              id="book-author"
              type="text"
              required
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Contoh: Leila S. Chudori"
              className="mt-1.5 w-full rounded-md border border-[#1F2A5F]/20 bg-white px-3.5 py-2.5 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="book-genre"
              className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80"
            >
              Genre
            </label>
            <input
              id="book-genre"
              type="text"
              list="genre-suggestions"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              placeholder="Pilih atau ketik genre..."
              className="mt-1.5 w-full rounded-md border border-[#1F2A5F]/20 bg-white px-3.5 py-2.5 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
            />
            <datalist id="genre-suggestions">
              {DEFAULT_GENRES.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="book-cover"
              className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80"
            >
              URL Sampul Buku (Opsional)
            </label>
            <input
              id="book-cover"
              type="url"
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              placeholder="https://images.example.com/sampul.jpg"
              className="mt-1.5 w-full rounded-md border border-[#1F2A5F]/20 bg-white px-3.5 py-2.5 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
            />
            <p className="mt-1 text-xs text-[#1F2A5F]/65">
              Jika kosong, sampul komunitas akan dibuat otomatis.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#1F2A5F]/15 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-md border border-[#1F2A5F]/20 px-4 py-2 text-sm font-medium text-[#1F2A5F] hover:bg-[#1F2A5F]/5 cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-[#1F2A5F] px-5 py-2 text-sm font-medium text-white hover:bg-[#161F47] cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? 'Menyimpan...'
                : initialData
                  ? 'Simpan Perubahan'
                  : 'Tambahkan ke Katalog'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
