import { supabase, assertSupabaseConfigured } from '../lib/supabase'

export async function getUpcomingEvents(limit = 5) {
  assertSupabaseConfigured()
  const nowIso = new Date().toISOString()

  const { data, error } = await supabase
    .from('events')
    .select('id, title, location, event_date, description, registration_url, created_by, created_at')
    .gte('event_date', nowIso)
    .order('event_date', { ascending: true })
    .limit(limit)

  if (error) throw error
  return data || []
}

export async function getNextEvent() {
  const upcoming = await getUpcomingEvents(1)
  return upcoming[0] || null
}

export async function getAllEvents() {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('events')
    .select('id, title, location, event_date, description, registration_url, created_by, created_at')
    .order('event_date', { ascending: false })

  if (error) throw error
  return data || []
}

export async function createEvent({
  title,
  location,
  event_date,
  description,
  registration_url,
  created_by,
}) {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('events')
    .insert({
      title: title.trim(),
      location: location.trim(),
      event_date,
      description: description?.trim() || null,
      registration_url: registration_url?.trim() || null,
      created_by,
    })
    .select('id, title, location, event_date, description, registration_url, created_by, created_at')
    .single()

  if (error) throw error
  return data
}

export async function updateEvent(
  eventId,
  { title, location, event_date, description, registration_url }
) {
  assertSupabaseConfigured()
  const { data, error } = await supabase
    .from('events')
    .update({
      title: title.trim(),
      location: location.trim(),
      event_date,
      description: description?.trim() || null,
      registration_url: registration_url?.trim() || null,
    })
    .eq('id', eventId)
    .select('id, title, location, event_date, description, registration_url, created_by, created_at')
    .single()

  if (error) throw error
  return data
}

export async function deleteEvent(eventId) {
  assertSupabaseConfigured()
  const { error } = await supabase.from('events').delete().eq('id', eventId)
  if (error) throw error
}
