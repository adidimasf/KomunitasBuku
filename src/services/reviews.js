import { supabase, assertSupabaseConfigured } from '../lib/supabase'
import { getProfilesMapByIds } from './profiles'

export async function getReviewsByBookId(bookId) {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('reviews')
    .select('id, user_id, book_id, rating, content, created_at')
    .eq('book_id', bookId)
    .order('created_at', { ascending: false })

  if (error) throw error
  const rows = data || []
  const profilesMap = await getProfilesMapByIds(rows.map((r) => r.user_id))

  return rows.map((row) => ({
    ...row,
    profile: profilesMap[row.user_id] || null,
  }))
}

export async function getUserBookReview(userId, bookId) {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('reviews')
    .select('id, user_id, book_id, rating, content, created_at')
    .eq('user_id', userId)
    .eq('book_id', bookId)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function upsertReview({ user_id, book_id, rating, content }) {
  assertSupabaseConfigured()
  const numericRating = Number(rating)
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    throw new Error('Rating harus antara 1 sampai 5 bintang.')
  }

  const { data, error } = await supabase
    .from('reviews')
    .upsert(
      {
        user_id,
        book_id,
        rating: numericRating,
        content: content?.trim() || '',
      },
      {
        onConflict: 'user_id,book_id',
      }
    )
    .select('id, user_id, book_id, rating, content, created_at')
    .single()

  if (error) throw error
  return data
}

export async function deleteReview(reviewId) {
  assertSupabaseConfigured()
  const { error } = await supabase.from('reviews').delete().eq('id', reviewId)
  if (error) throw error
}

export async function getRecentReviews(limit = 10) {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('reviews')
    .select('id, user_id, book_id, rating, content, created_at, books(id, title, author, cover_url, genre)')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  const rows = data || []
  const profilesMap = await getProfilesMapByIds(rows.map((r) => r.user_id))

  return rows.map((row) => ({
    ...row,
    profile: profilesMap[row.user_id] || null,
  }))
}
