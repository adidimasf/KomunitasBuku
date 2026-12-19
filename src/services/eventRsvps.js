import { supabase, assertSupabaseConfigured } from '../lib/supabase'

function summarizeRsvps(rows = [], currentUserId = null) {
  let going = 0
  let maybe = 0
  let userStatus = null

  for (const row of rows) {
    if (row.status === 'going') going += 1
    if (row.status === 'maybe') maybe += 1
    if (currentUserId && row.user_id === currentUserId) {
      userStatus = row.status
    }
  }

  return {
    going,
    maybe,
    total: going + maybe,
    userStatus,
  }
}

export async function getEventRsvpsMap(eventIds = [], currentUserId = null) {
  assertSupabaseConfigured()
  const uniqueIds = [...new Set(eventIds.filter(Boolean))]
  const emptyMap = uniqueIds.reduce((acc, eventId) => {
    acc[eventId] = summarizeRsvps([], currentUserId)
    return acc
  }, {})

  if (uniqueIds.length === 0) return emptyMap

  const { data, error } = await supabase
    .from('event_rsvps')
    .select('id, event_id, user_id, status, created_at')
    .in('event_id', uniqueIds)

  if (error) {
    // Gracefully fall back if anon role doesn't yet have SELECT grant on event_rsvps
    if (error.code === '42501' && !currentUserId) {
      return emptyMap
    }
    throw error
  }

  const grouped = (data || []).reduce((acc, row) => {
    if (!acc[row.event_id]) acc[row.event_id] = []
    acc[row.event_id].push(row)
    return acc
  }, {})

  for (const eventId of uniqueIds) {
    emptyMap[eventId] = summarizeRsvps(grouped[eventId] || [], currentUserId)
  }

  return emptyMap
}

export async function getEventRsvpSummary(eventId, currentUserId = null) {
  const map = await getEventRsvpsMap([eventId], currentUserId)
  return map[eventId] || summarizeRsvps([], currentUserId)
}

export async function toggleEventRsvp({ event_id, user_id, status, currentStatus = null }) {
  assertSupabaseConfigured()
  const validStatuses = ['going', 'maybe']
  if (!validStatuses.includes(status)) {
    throw new Error('Status RSVP tidak valid.')
  }

  if (currentStatus === status) {
    const { error } = await supabase
      .from('event_rsvps')
      .delete()
      .eq('event_id', event_id)
      .eq('user_id', user_id)

    if (error) throw error
    return { status: null }
  }

  const { data, error } = await supabase
    .from('event_rsvps')
    .upsert(
      {
        event_id,
        user_id,
        status,
      },
      {
        onConflict: 'event_id,user_id',
      }
    )
    .select('id, event_id, user_id, status, created_at')
    .single()

  if (error) throw error
  return data
}
