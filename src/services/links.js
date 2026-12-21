import { supabase, assertSupabaseConfigured } from '../lib/supabase'

export async function getActiveLinks() {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('community_links')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })

  if (error) throw error
  return data || []
}

export async function getAllLinks() {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('community_links')
    .select('*')
    .order('sort_order', { ascending: true })

  if (error) throw error
  return data || []
}

export async function createLink(payload) {
  assertSupabaseConfigured()
  const row = {
    title: payload.title.trim(),
    subtitle: payload.subtitle?.trim() || null,
    url: payload.url.trim(),
    icon: payload.icon || 'link',
    is_highlighted: Boolean(payload.is_highlighted),
    is_active: payload.is_active !== undefined ? Boolean(payload.is_active) : true,
    sort_order: Number.isFinite(Number(payload.sort_order)) ? Number(payload.sort_order) : 0,
  }

  const { data, error } = await supabase
    .from('community_links')
    .insert(row)
    .select('*')
    .single()

  if (error) throw error
  return data
}

export async function updateLink(id, payload) {
  assertSupabaseConfigured()
  const updates = {}

  if (payload.title !== undefined) {
    updates.title = payload.title.trim()
  }
  if (payload.subtitle !== undefined) {
    updates.subtitle = payload.subtitle?.trim() || null
  }
  if (payload.url !== undefined) {
    updates.url = payload.url.trim()
  }
  if (payload.icon !== undefined) {
    updates.icon = payload.icon || 'link'
  }
  if (payload.is_highlighted !== undefined) {
    updates.is_highlighted = Boolean(payload.is_highlighted)
  }
  if (payload.is_active !== undefined) {
    updates.is_active = Boolean(payload.is_active)
  }
  if (payload.sort_order !== undefined) {
    updates.sort_order = Number(payload.sort_order)
  }

  const { data, error } = await supabase
    .from('community_links')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single()

  if (error) throw error
  return data
}

export async function deleteLink(id) {
  assertSupabaseConfigured()
  const { error } = await supabase.from('community_links').delete().eq('id', id)
  if (error) throw error
}

export async function reorderLinks(items) {
  assertSupabaseConfigured()
  if (!Array.isArray(items) || items.length === 0) return []

  const results = await Promise.all(
    items.map((item, index) => {
      const nextOrder = Number.isFinite(Number(item.sort_order))
        ? Number(item.sort_order)
        : index
      return supabase
        .from('community_links')
        .update({ sort_order: nextOrder })
        .eq('id', item.id)
        .select('*')
        .single()
    })
  )

  const failed = results.find((res) => res.error)
  if (failed) throw failed.error

  return results.map((res) => res.data).sort((a, b) => a.sort_order - b.sort_order)
}
