import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured, assertSupabaseConfigured } from '../lib/supabase'
import { ensureProfile, getProfileById } from '../services/profiles'
import { validateUsername } from '../utils/format'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  const syncProfile = useCallback(async (authUser) => {
    if (!authUser || !isSupabaseConfigured) {
      setProfile(null)
      return null
    }
    try {
      const prof = await ensureProfile(authUser)
      setProfile(prof)
      return prof
    } catch (err) {
      console.error('Gagal memuat profil pengguna:', err)
      try {
        const fallback = await getProfileById(authUser.id)
        setProfile(fallback)
        return fallback
      } catch {
        setProfile(null)
        return null
      }
    }
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!user) return null
    const prof = await getProfileById(user.id)
    setProfile(prof)
    return prof
  }, [user])

  useEffect(() => {
    let mounted = true

    async function initAuth() {
      if (!isSupabaseConfigured) {
        setLoading(false)
        return
      }

      try {
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession()

        if (!mounted) return
        setSession(currentSession)
        setUser(currentSession?.user ?? null)

        if (currentSession?.user) {
          await syncProfile(currentSession.user)
        }
      } catch (err) {
        console.error('Auth init error:', err)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    initAuth()

    if (!isSupabaseConfigured) return () => {}

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!mounted) return
      setSession(nextSession)
      setUser(nextSession?.user ?? null)

      if (nextSession?.user) {
        await syncProfile(nextSession.user)
      } else {
        setProfile(null)
      }
      setLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [syncProfile])

  const signInWithEmail = async ({ email, password }) => {
    assertSupabaseConfigured()
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) throw error
    if (data.user) {
      await syncProfile(data.user)
    }
    return data
  }

  const signUpWithEmail = async ({ email, password, fullName, username }) => {
    assertSupabaseConfigured()
    const usernameCheck = validateUsername(username, { required: true })
    if (!usernameCheck.valid) {
      const validationError = new Error(usernameCheck.error)
      validationError.code = 'invalid_username'
      throw validationError
    }

    const cleanFullName = fullName?.trim() || ''
    const cleanUsername = usernameCheck.value

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: cleanFullName,
          username: cleanUsername,
        },
      },
    })
    if (error) throw error

    // If email confirmation is off and session exists immediately, ensure profile with chosen name/username
    if (data.session?.user) {
      await syncProfile(data.session.user)
    }
    return data
  }

  const signOut = async () => {
    if (!isSupabaseConfigured) return
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    setSession(null)
    setUser(null)
    setProfile(null)
  }

  const role = profile?.role || (user ? 'member' : null)
  const isAdmin = role === 'admin'
  const isModerator = role === 'moderator'
  const canModerate = isAdmin || isModerator

  const value = {
    session,
    user,
    profile,
    role,
    isAdmin,
    isModerator,
    canModerate,
    loading,
    isSupabaseConfigured,
    refreshProfile,
    signInWithEmail,
    signUpWithEmail,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider')
  }
  return ctx
}
