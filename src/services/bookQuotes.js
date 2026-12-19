import { supabase, assertSupabaseConfigured } from '../lib/supabase'
import { getProfilesMapByIds } from './profiles'

export async function getQuotesByBookId(bookId, { isAuthenticated = false } = {}) {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('book_quotes')
    .select('id, book_id, user_id, quote_text, page_number, created_at')
    .eq('book_id', bookId)
    .order('created_at', { ascending: false })

  if (error) {
    if (error.code === '42501' && !isAuthenticated) {
      return []
    }
    throw error
  }

  const rows = data || []
  const profilesMap = await getProfilesMapByIds(rows.map((r) => r.user_id))

  return rows.map((row) => ({
    ...row,
    profile: profilesMap[row.user_id] || null,
  }))
}

export async function createBookQuote({ book_id, user_id, quote_text, page_number = null }) {
  assertSupabaseConfigured()
  const cleanedQuote = quote_text?.trim() || ''
  if (!cleanedQuote) {
    throw new Error('Isi kutipan tidak boleh kosong.')
  }

  let parsedPage = null
  if (page_number !== null && page_number !== undefined && String(page_number).trim() !== '') {
    const num = Number(page_number)
    if (!Number.isInteger(num) || num < 1) {
      throw new Error('Nomor halaman harus berupa angka bulat positif.')
    }
    parsedPage = num
  }

  const { data, error } = await supabase
    .from('book_quotes')
    .insert({
      book_id,
      user_id,
      quote_text: cleanedQuote,
      page_number: parsedPage,
    })
    .select('id, book_id, user_id, quote_text, page_number, created_at')
    .single()

  if (error) throw error
  return data
}

export async function deleteBookQuote(quoteId) {
  assertSupabaseConfigured()
  const { error } = await supabase.from('book_quotes').delete().eq('id', quoteId)
  if (error) throw error
}
