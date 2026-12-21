import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import LoadingState from './LoadingState'

export function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <LoadingState label="Memeriksa sesi masuk..." />
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  return children
}

export function RequireModerator({ children }) {
  const { user, canModerate, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <LoadingState label="Memeriksa hak akses..." />
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (!canModerate) {
    return <Navigate to="/beranda" replace />
  }

  return children
}
