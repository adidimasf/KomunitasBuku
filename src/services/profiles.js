import { supabase, assertSupabaseConfigured } from '../lib/supabase'
import { compressAvatarImage } from '../utils/image'
import { validateUsername } from '../utils/format'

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

export async function getProfileByUsername(username) {
  assertSupabaseConfigured()
  const cleanUsername = username?.trim()
  if (!cleanUsername) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, full_name, avatar_url, role, substack_url, created_at')
    .ilike('username', cleanUsername)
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
    metadata.username ||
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
  const usernameCheck = validateUsername(username, { required: false })
  if (!usernameCheck.valid) {
    throw new Error(usernameCheck.error)
  }
  const cleanUsername = usernameCheck.value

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

export async function uploadAvatar(userId, file, cropArea = null, oldAvatarUrl = null) {
  assertSupabaseConfigured()
  if (!userId) {
    throw new Error('Sesi pengguna tidak ditemukan. Silakan masuk kembali.')
  }

  const { blob, ext, contentType } = await compressAvatarImage(file, cropArea)
  const filePath = `${userId}/avatar-${Date.now()}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, blob, {
      contentType,
      cacheControl: '3600',
      upsert: false,
    })

  if (uploadError) throw uploadError

  const {
    data: { publicUrl },
  } = supabase.storage.from('avatars').getPublicUrl(filePath)

  const { data, error: updateError } = await supabase
    .from('profiles')
    .update({ avatar_url: publicUrl })
    .eq('id', userId)
    .select('id, username, full_name, avatar_url, role, substack_url, created_at')
    .single()

  if (updateError) throw updateError

  // Best-effort cleanup of previous avatar stored in the Supabase 'avatars' bucket
  const oldStoragePath = extractAvatarStoragePath(oldAvatarUrl)
  if (oldStoragePath && oldStoragePath !== filePath) {
    try {
      await supabase.storage.from('avatars').remove([oldStoragePath])
    } catch {
      // Silently ignore cleanup failure so the successful upload is never affected
    }
  }

  return data
}

function extractAvatarStoragePath(avatarUrl) {
  if (!avatarUrl || typeof avatarUrl !== 'string') return null
  try {
    const parsed = new URL(avatarUrl)
    const marker = '/object/public/avatars/'
    const idx = parsed.pathname.indexOf(marker)
    if (idx === -1) return null
    const rawPath = parsed.pathname.slice(idx + marker.length)
    return rawPath ? decodeURIComponent(rawPath) : null
  } catch {
    return null
  }
}

export async function removeAvatar(userId, avatarUrl = null) {
  assertSupabaseConfigured()
  if (!userId) {
    throw new Error('Sesi pengguna tidak ditemukan. Silakan masuk kembali.')
  }

  const storagePath = extractAvatarStoragePath(avatarUrl)
  if (storagePath) {
    try {
      await supabase.storage.from('avatars').remove([storagePath])
    } catch {
      // Ignore storage removal errors (e.g., external OAuth URL or bucket policy)
      // and proceed to clear avatar_url on the profile.
    }
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({ avatar_url: null })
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
