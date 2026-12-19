import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Mail, Lock, User, AtSign, ArrowLeft } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function LoginPage() {
  const { user, signInWithEmail, signUpWithEmail, signInWithGoogle } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from || '/profile'

  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [oauthLoading, setOauthLoading] = useState(false)

  if (user) {
    return <Navigate to={redirectTo} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (mode === 'login') {
        await signInWithEmail({ email, password })
        toast.success('Selamat datang kembali di Solace & Chapter Club!')
        navigate(redirectTo, { replace: true })
      } else {
        const res = await signUpWithEmail({ email, password, fullName, username })
        if (res.session) {
          toast.success('Akun berhasil dibuat. Selamat bergabung!')
          navigate(redirectTo, { replace: true })
        } else {
          toast.info(
            'Pendaftaran berhasil! Silakan cek kotak masuk email kamu untuk verifikasi akun.'
          )
          setMode('login')
        }
      }
    } catch (err) {
      toast.error(err.message || 'Autentikasi gagal. Periksa kembali data kamu.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogleLogin = async () => {
    setOauthLoading(true)
    try {
      await signInWithGoogle()
    } catch (err) {
      toast.error(err.message || 'Gagal masuk dengan Google.')
      setOauthLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F6EED8] px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/75 hover:text-[#6396D8] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Beranda
        </Link>

        <div className="zine-card mt-5 rounded-md p-6 sm:p-8 shadow-xs">
          <div className="text-center">
            <img
              src="/logo.png"
              alt="Solace & Chapter Club"
              className="mx-auto h-12 w-auto object-contain"
            />
            <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A5C9C]">
              Ruang Anggota
            </p>
            <h1 className="mt-1 font-display text-2xl text-[#1F2A5F]">
              {mode === 'login' ? 'Masuk ke Ruang Baca' : 'Bergabung Bersama Kami'}
            </h1>
            <p className="mt-1.5 text-sm text-[#1F2A5F]/75">
              {mode === 'login' ? (
                <>
                  Catat rak bacamu, tulis ulasan jujur, dan ikuti{' '}
                  <span className="font-display text-[#1F2A5F]">
                    Lembar Berkelana
                  </span>{' '}
                  terdekat.
                </>
              ) : (
                'Buat akun untuk mulai menyusun rak buku dan berbagi catatan bacaan.'
              )}
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="mt-6 grid grid-cols-2 rounded-md border border-[#1F2A5F]/15 bg-[#F6EED8]/70 p-1">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`rounded-sm py-2 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#1F2A5F] text-white shadow-xs'
                  : 'text-[#1F2A5F]/75 hover:text-[#1F2A5F]'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`rounded-sm py-2 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#1F2A5F] text-white shadow-xs'
                  : 'text-[#1F2A5F]/75 hover:text-[#1F2A5F]'
              }`}
            >
              Daftar
            </button>
          </div>

          {/* Google OAuth Button */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={oauthLoading || submitting}
            className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-md border border-[#1F2A5F]/20 bg-white px-4 py-2.5 text-sm font-medium text-[#1F2A5F] hover:border-[#6396D8] hover:bg-[#6396D8]/5 transition-colors cursor-pointer disabled:opacity-60"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.65z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.88-3c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.93H1.3v3.09A12 12 0 0 0 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.3 14.31A7.21 7.21 0 0 1 4.92 12c0-.8.14-1.58.38-2.31V6.6H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.4l4-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.76c1.76 0 3.34.6 4.59 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.6l4 3.09c.94-2.83 3.58-4.93 6.7-4.93z"
              />
            </svg>
            {oauthLoading ? 'Mengarahkan ke Google...' : 'Lanjutkan dengan Google'}
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-[1px] flex-1 bg-[#1F2A5F]/15" />
            <span className="text-[11px] font-medium uppercase tracking-widest text-[#1F2A5F]/55">
              atau email
            </span>
            <div className="h-[1px] flex-1 bg-[#1F2A5F]/15" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80"
                  >
                    Nama Lengkap
                  </label>
                  <div className="relative mt-1.5">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A5C9C]" />
                    <input
                      id="auth-fullname"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Contoh: Nadia Prameswari"
                      className="w-full rounded-md border border-[#1F2A5F]/20 bg-white py-2.5 pl-9 pr-3.5 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-username"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80"
                  >
                    Username
                  </label>
                  <div className="relative mt-1.5">
                    <AtSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A5C9C]" />
                    <input
                      id="auth-username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ''))}
                      placeholder="nadiabaca"
                      className="w-full rounded-md border border-[#1F2A5F]/20 bg-white py-2.5 pl-9 pr-3.5 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80"
              >
                Email
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A5C9C]" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="kamu@email.com"
                  className="w-full rounded-md border border-[#1F2A5F]/20 bg-white py-2.5 pl-9 pr-3.5 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#1F2A5F]/80"
              >
                Kata Sandi
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A5C9C]" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-md border border-[#1F2A5F]/20 bg-white py-2.5 pl-9 pr-3.5 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || oauthLoading}
              className="w-full rounded-md bg-[#1F2A5F] py-2.5 text-sm font-semibold text-white hover:bg-[#161F47] transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? 'Memproses...'
                : mode === 'login'
                  ? 'Masuk'
                  : 'Buat Akun Anggota'}
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-[#1F2A5F]/65">
          Solace &amp; Chapter Club — Ruang baca bersama yang hangat dan terbuka.
        </p>
      </div>
    </div>
  )
}
