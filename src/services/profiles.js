import { supabase, assertSupabaseConfigured } from '../lib/supabase'

export async function getProfileById(userId) {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, full_name, avatar_url, role, substack_url, created_at')
    .eq('id', userId)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function ensureProfile(user) {
  assertSupabaseConfigured()
  if (!user?.id) return null

  const existing = await getProfileById(user.id)
  if (existing) return existing

  const metadata = user.user_metadata || {}
  const fallbackName =
    metadata.full_name ||
    metadata.name ||
    (user.email ? user.email.split('@')[0] : 'Anggota Baru')

  const baseUsername = (
    metadata.preferred_username ||
    metadata.user_name ||
    (user.email ? user.email.split('@')[0] : 'pembaca')
  )
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20)

  const uniqueUsername = `${baseUsername || 'pembaca'}_${user.id.slice(0, 4)}`

  const { data, error } = await supabase
    .from('profiles')
    .insert({
      id: user.id,
      full_name: fallbackName,
      username: uniqueUsername,
      avatar_url: metadata.avatar_url || metadata.picture || null,
      role: 'member',
    })
    .select('id, username, full_name, avatar_url, role, substack_url, created_at')
    .single()

  if (error) {
    // Handle race condition if trigger created profile simultaneously
    const retry = await getProfileById(user.id)
    if (retry) return retry
    throw error
  }

  return data
}

export async function updateOwnProfile(userId, { full_name, username, substack_url }) {
  assertSupabaseConfigured()
  const cleanSubstack = substack_url?.trim() || null
  const cleanUsername = username?.trim().toLowerCase() || null

  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: full_name?.trim() || null,
      username: cleanUsername,
      substack_url: cleanSubstack,
    })
    .eq('id', userId)
    .select('id, username, full_name, avatar_url, role, substack_url, created_at')
    .single()

  if (error) throw error
  return data
}

export async function getAllProfiles() {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, full_name, avatar_url, role, substack_url, created_at')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function updateUserRole(userId, role) {
  assertSupabaseConfigured()
  const validRoles = ['member', 'moderator', 'admin']
  if (!validRoles.includes(role)) {
    throw new Error('Role tidak valid.')
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', userId)
    .select('id, username, full_name, avatar_url, role, substack_url, created_at')
    .single()

  if (error) throw error
  return data
}

export async function getMembersWithSubstack(limit = 6) {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, full_name, avatar_url, substack_url')
    .not('substack_url', 'is', null)
    .neq('substack_url', '')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return data || []
}

export async function getProfilesMapByIds(ids = []) {
  assertSupabaseConfigured()
  const uniqueIds = [...new Set(ids.filter(Boolean))]
  if (uniqueIds.length === 0) return {}

  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, full_name, avatar_url, role, substack_url')
    .in('id', uniqueIds)

  if (error) throw error

  return (data || []).reduce((acc, profile) => {
    acc[profile.id] = profile
    return acc
  }, {})
}
