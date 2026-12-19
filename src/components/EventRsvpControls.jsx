import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Check, HelpCircle, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getEventRsvpSummary, toggleEventRsvp } from '../services/eventRsvps'

export default function EventRsvpControls({
  eventId,
  summary = { going: 0, maybe: 0, userStatus: null },
  onChange,
  compact = false,
}) {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [busyStatus, setBusyStatus] = useState(null)

  const goingCount = summary?.going || 0
  const maybeCount = summary?.maybe || 0
  const userStatus = summary?.userStatus || null

  const handleToggle = async (targetStatus) => {
    if (!user) {
      toast.info('Silakan masuk terlebih dahulu untuk konfirmasi kehadiran Lembar Berkelana.')
      navigate('/login', { state: { from: location.pathname } })
      return
    }

    setBusyStatus(targetStatus)
    try {
      const result = await toggleEventRsvp({
        event_id: eventId,
        user_id: user.id,
        status: targetStatus,
        currentStatus: userStatus,
      })

      const refreshed = await getEventRsvpSummary(eventId, user.id)
      onChange?.(eventId, refreshed)

      if (!result?.status) {
        toast.info('Status kehadiranmu dibatalkan.')
      } else if (result.status === 'going') {
        toast.success('Sip! Kamu tercatat ikut Lembar Berkelana.')
      } else {
        toast.info('Statusmu diperbarui menjadi “Mungkin”.')
      }
    } catch (err) {
      toast.error(err.message || 'Gagal memperbarui RSVP.')
    } finally {
      setBusyStatus(null)
    }
  }

  return (
    <div className={compact ? 'mt-3 border-t border-[#1F2A5F]/10 pt-3' : 'mt-4 border-t border-[#1F2A5F]/12 pt-3.5'}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#1F2A5F]/75">
        <span className="inline-flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5 text-[#6396D8]" />
          <span>
            <strong className="text-[#1F2A5F]">{goingCount}</strong> Aku Ikut
          </span>
          <span className="text-[#1F2A5F]/35">·</span>
          <span>
            <strong className="text-[#7A5C9C]">{maybeCount}</strong> Mungkin
          </span>
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={Boolean(busyStatus)}
          onClick={() => handleToggle('going')}
          aria-pressed={userStatus === 'going'}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
            userStatus === 'going'
              ? 'border-[#1F2A5F] bg-[#1F2A5F] text-[#F6EED8]'
              : 'border-[#1F2A5F]/25 bg-[#FFFDF8] text-[#1F2A5F] hover:border-[#1F2A5F] hover:bg-[#1F2A5F]/5'
          }`}
        >
          <Check
            className={`h-3.5 w-3.5 ${
              userStatus === 'going' ? 'text-[#FECD71]' : 'text-[#6396D8]'
            }`}
          />
          {busyStatus === 'going' ? 'Menyimpan...' : 'Aku Ikut!'}
        </button>

        <button
          type="button"
          disabled={Boolean(busyStatus)}
          onClick={() => handleToggle('maybe')}
          aria-pressed={userStatus === 'maybe'}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
            userStatus === 'maybe'
              ? 'border-[#7A5C9C] bg-[#7A5C9C] text-white'
              : 'border-[#7A5C9C]/35 bg-[#FFFDF8] text-[#7A5C9C] hover:border-[#7A5C9C] hover:bg-[#7A5C9C]/10'
          }`}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          {busyStatus === 'maybe' ? 'Menyimpan...' : 'Mungkin'}
        </button>
      </div>
    </div>
  )
}
