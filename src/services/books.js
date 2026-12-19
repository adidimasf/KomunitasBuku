import { supabase, assertSupabaseConfigured } from '../lib/supabase'
import { getProfilesMapByIds } from './profiles'

function computeBookStats(book, reviews = [], readingLogs = []) {
  const bookReviews = reviews.filter((r) => r.book_id === book.id)
  const bookLogs = readingLogs.filter((l) => l.book_id === book.id)

  const reviewCount = bookReviews.length
  const avgRating =
    reviewCount > 0
      ? Number(
          (
            bookReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviewCount
          ).toFixed(1)
        )
      : 0

  const readingCount = bookLogs.filter((l) => l.status === 'reading').length
  const finishedCount = bookLogs.filter((l) => l.status === 'finished').length
  const tbrCount = bookLogs.filter((l) => l.status === 'tbr').length

  return {
    ...book,
    avgRating,
    reviewCount,
    readingCount,
    finishedCount,
    tbrCount,
    activeReadersCount: readingCount + finishedCount,
  }
}

export function sortBooks(books = [], sortBy = 'newest') {
  const list = [...books]

  if (sortBy === 'highest_rating') {
    return list.sort((a, b) => {
      if ((b.avgRating || 0) !== (a.avgRating || 0)) {
        return (b.avgRating || 0) - (a.avgRating || 0)
      }
      if ((b.reviewCount || 0) !== (a.reviewCount || 0)) {
        return (b.reviewCount || 0) - (a.reviewCount || 0)
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
  }

  if (sortBy === 'most_read') {
    return list.sort((a, b) => {
      if ((b.activeReadersCount || 0) !== (a.activeReadersCount || 0)) {
        return (b.activeReadersCount || 0) - (a.activeReadersCount || 0)
      }
      if ((b.readingCount || 0) !== (a.readingCount || 0)) {
        return (b.readingCount || 0) - (a.readingCount || 0)
      }
      if ((b.reviewCount || 0) !== (a.reviewCount || 0)) {
        return (b.reviewCount || 0) - (a.reviewCount || 0)
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    })
  }

  return list.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )
}

export async function getBooks({ search = '', genre = '', sortBy = 'newest' } = {}) {
  assertSupabaseConfigured()

  let query = supabase
    .from('books')
    .select('id, title, author, cover_url, genre, added_by, created_at')
    .order('created_at', { ascending: false })

  if (genre && genre !== 'Semua') {
    query = query.eq('genre', genre)
  }

  const trimmed = search.trim()
  if (trimmed) {
    query = query.or(`title.ilike.%${trimmed}%,author.ilike.%${trimmed}%`)
  }

  const { data: books, error: booksError } = await query
  if (booksError) throw booksError
  if (!books || books.length === 0) return []

  const bookIds = books.map((b) => b.id)

  const [{ data: reviews, error: revErr }, { data: logs, error: logErr }] = await Promise.all([
    supabase.from('reviews').select('book_id, rating').in('book_id', bookIds),
    supabase.from('reading_logs').select('book_id, status').in('book_id', bookIds),
  ])

  if (revErr) throw revErr
  if (logErr) throw logErr

  const withStats = books.map((book) => computeBookStats(book, reviews || [], logs || []))
  return sortBooks(withStats, sortBy)
}

export async function getBookById(bookId) {
  assertSupabaseConfigured()

  const { data: book, error } = await supabase
    .from('books')
    .select('id, title, author, cover_url, genre, added_by, created_at')
    .eq('id', bookId)
    .maybeSingle()

  if (error) throw error
  if (!book) return null

  const [{ data: reviews, error: revErr }, { data: logs, error: logErr }, profilesMap] =
    await Promise.all([
      supabase.from('reviews').select('book_id, rating').eq('book_id', bookId),
      supabase.from('reading_logs').select('book_id, status').eq('book_id', bookId),
      book.added_by ? getProfilesMapByIds([book.added_by]) : Promise.resolve({}),
    ])

  if (revErr) throw revErr
  if (logErr) throw logErr

  return {
    ...computeBookStats(book, reviews || [], logs || []),
    addedByProfile: book.added_by ? profilesMap[book.added_by] || null : null,
  }
}

export async function getBookGenres() {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('books')
    .select('genre')
    .not('genre', 'is', null)
    .neq('genre', '')

  if (error) throw error
  const uniqueGenres = [...new Set((data || []).map((row) => row.genre.trim()).filter(Boolean))]
  return uniqueGenres.sort((a, b) => a.localeCompare(b, 'id'))
}

export async function createBook({ title, author, cover_url, genre, added_by }) {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('books')
    .insert({
      title: title.trim(),
      author: author.trim(),
      cover_url: cover_url?.trim() || null,
      genre: genre?.trim() || 'Fiksi',
      added_by,
    })
    .select('id, title, author, cover_url, genre, added_by, created_at')
    .single()

  if (error) throw error
  return data
}

export async function updateBook(bookId, { title, author, cover_url, genre }) {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('books')
    .update({
      title: title.trim(),
      author: author.trim(),
      cover_url: cover_url?.trim() || null,
      genre: genre?.trim() || 'Fiksi',
    })
    .eq('id', bookId)
    .select('id, title, author, cover_url, genre, added_by, created_at')
    .single()

  if (error) throw error
  return data
}

export async function deleteBook(bookId) {
  assertSupabaseConfigured()
  const { error } = await supabase.from('books').delete().eq('id', bookId)
  if (error) throw error
}
