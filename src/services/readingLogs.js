import { supabase, assertSupabaseConfigured } from '../lib/supabase'
import { getProfilesMapByIds } from './profiles'

export async function getUserReadingLogs(userId) {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('reading_logs')
    .select(
      'id, user_id, book_id, status, current_page, total_pages, updated_at, books(id, title, author, cover_url, genre)'
    )
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function getUserBookLog(userId, bookId) {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('reading_logs')
    .select('id, user_id, book_id, status, current_page, total_pages, updated_at')
    .eq('user_id', userId)
    .eq('book_id', bookId)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function upsertReadingLog({ user_id, book_id, status, current_page, total_pages }) {
  assertSupabaseConfigured()
  const validStatuses = ['tbr', 'reading', 'finished']
  if (!validStatuses.includes(status)) {
    throw new Error('Status bacaan tidak valid.')
  }

  const payload = {
    user_id,
    book_id,
    status,
    updated_at: new Date().toISOString(),
  }

  if (current_page !== undefined) payload.current_page = current_page
  if (total_pages !== undefined) payload.total_pages = total_pages

  const { data, error } = await supabase
    .from('reading_logs')
    .upsert(payload, {
      onConflict: 'user_id,book_id',
    })
    .select('id, user_id, book_id, status, current_page, total_pages, updated_at')
    .single()

  if (error) throw error
  return data
}

export async function updateReadingProgress({ user_id, book_id, current_page, total_pages }) {
  assertSupabaseConfigured()

  const parseOptionalInt = (val, label) => {
    if (val === '' || val === null || val === undefined) return 0
    const num = Number(val)
    if (!Number.isInteger(num) || num < 0) {
      throw new Error(`${label} harus berupa angka bulat 0 atau lebih.`)
    }
    return num
  }

  const currentPage = parseOptionalInt(current_page, 'Halaman saat ini')
  const totalPages = parseOptionalInt(total_pages, 'Total halaman')

  if (totalPages > 0 && currentPage > totalPages) {
    throw new Error('Halaman saat ini tidak boleh melebihi total halaman.')
  }

  const { data, error } = await supabase
    .from('reading_logs')
    .update({
      current_page: currentPage,
      total_pages: totalPages,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', user_id)
    .eq('book_id', book_id)
    .select('id, user_id, book_id, status, current_page, total_pages, updated_at')
    .single()

  if (error) throw error
  return data
}

export async function deleteReadingLogById(logId) {
  assertSupabaseConfigured()
  const { error } = await supabase.from('reading_logs').delete().eq('id', logId)
  if (error) throw error
}

export async function deleteUserBookLog(userId, bookId) {
  assertSupabaseConfigured()
  const { error } = await supabase
    .from('reading_logs')
    .delete()
    .eq('user_id', userId)
    .eq('book_id', bookId)
  if (error) throw error
}

export async function getCurrentlyReadingFeed(limit = 6) {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('reading_logs')
    .select(
      'id, user_id, book_id, status, current_page, total_pages, updated_at, books(id, title, author, cover_url, genre)'
    )
    .eq('status', 'reading')
    .order('updated_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  const rows = data || []
  const profilesMap = await getProfilesMapByIds(rows.map((r) => r.user_id))

  return rows.map((row) => ({
    ...row,
    profile: profilesMap[row.user_id] || null,
  }))
}
