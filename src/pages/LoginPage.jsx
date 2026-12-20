import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Mail, Lock, User, AtSign, ArrowLeft } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function LoginPage() {
  const { user, signInWithEmail, signUpWithEmail } = useAuth()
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

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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

            <div className="pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-md bg-[#1F2A5F] py-2.5 text-sm font-semibold text-white hover:bg-[#161F47] transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting
                  ? 'Memproses...'
                  : mode === 'login'
                    ? 'Masuk'
                    : 'Buat Akun Anggota'}
              </button>
            </div>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-[#1F2A5F]/65">
          Solace &amp; Chapter Club — Ruang baca bersama yang hangat dan terbuka.
        </p>
      </div>
    </div>
  )
}
