import { Link } from 'react-router-dom'
import { getDisplayName } from '../utils/format'

export default function MemberLink({ profile, className = '', children }) {
  const label = children ?? getDisplayName(profile)
  const username = profile?.username?.trim()

  if (!username) {
    return <span className={className}>{label}</span>
  }

  return (
    <Link
      to={`/member/${encodeURIComponent(username)}`}
      className={`hover:text-[#6396D8] hover:underline decoration-[#6396D8] underline-offset-2 transition-colors ${className}`}
    >
      {label}
    </Link>
  )
}
