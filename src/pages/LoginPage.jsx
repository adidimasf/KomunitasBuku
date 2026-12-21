import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import {
  Mail,
  Lock,
  User,
  AtSign,
  ArrowLeft,
  MailWarning,
  MailCheck,
  RefreshCw,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { supabase, assertSupabaseConfigured } from '../lib/supabase'
import { validateUsername } from '../utils/format'

const RESEND_COOLDOWN_SECONDS = 60

function translateAuthError(err) {
  const rawMessage = err?.message || ''
  const msg = rawMessage.toLowerCase()
  const code = (err?.code || '').toLowerCase()

  if (msg.includes('email not confirmed') || code === 'email_not_confirmed') {
    return {
      type: 'unconfirmed_email',
      message:
        'Akunmu sudah terdaftar, tapi email belum dikonfirmasi. Cek kotak masuk (atau folder Spam) untuk mengaktifkannya.',
    }
  }

  if (
    msg.includes('invalid login credentials') ||
    code === 'invalid_credentials'
  ) {
    return {
      type: 'error',
      message: 'Email atau kata sandi belum cocok. Coba periksa lagi, ya.',
    }
  }

  if (
    msg.includes('user already registered') ||
    msg.includes('already been registered') ||
    code === 'user_already_exists'
  ) {
    return {
      type: 'error',
      message: 'Email ini sudah terdaftar. Silakan masuk lewat tab Masuk.',
    }
  }

  if (
    err?.status === 429 ||
    msg.includes('rate limit') ||
    msg.includes('too many requests') ||
    msg.includes('for security purposes') ||
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit'
  ) {
    return {
      type: 'error',
      message:
        'Terlalu banyak percobaan dalam waktu singkat. Mohon tunggu sebentar sebelum mencoba lagi, ya.',
    }
  }

  if (
    msg.includes('password should be at least') ||
    code === 'weak_password'
  ) {
    return {
      type: 'error',
      message:
        'Kata sandi minimal 6 karakter. Coba gunakan kombinasi yang lebih kuat, ya.',
    }
  }

  if (
    msg.includes('invalid email') ||
    msg.includes('unable to validate email') ||
    code === 'validation_failed'
  ) {
    return {
      type: 'error',
      message:
        'Format email belum valid. Coba periksa kembali alamat email kamu, ya.',
    }
  }

  if (msg.includes('failed to fetch') || msg.includes('network')) {
    return {
      type: 'error',
      message:
        'Koneksi sedang terganggu. Periksa jaringan internetmu lalu coba lagi, ya.',
    }
  }

  if (code === 'invalid_username') {
    return {
      type: 'error',
      message: rawMessage,
    }
  }

  if (rawMessage.startsWith('Konfigurasi Supabase')) {
    return {
      type: 'error',
      message: rawMessage,
    }
  }

  return {
    type: 'error',
    message:
      'Autentikasi belum berhasil. Coba periksa kembali data kamu atau ulangi beberapa saat lagi, ya.',
  }
}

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
  const [usernameError, setUsernameError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [unconfirmedEmail, setUnconfirmedEmail] = useState('')
  const [registeredEmail, setRegisteredEmail] = useState('')
  const [resending, setResending] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)

  useEffect(() => {
    if (resendCooldown <= 0) return undefined
    const timer = setTimeout(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => clearTimeout(timer)
  }, [resendCooldown])

  if (user) {
    return <Navigate to={redirectTo} replace />
  }

  const handleSwitchMode = (nextMode) => {
    setMode(nextMode)
    setUsernameError('')
    if (nextMode === 'register') {
      setUnconfirmedEmail('')
    } else {
      setRegisteredEmail('')
    }
  }

  const handleResendConfirmation = async (targetEmail) => {
    const cleanEmail = (targetEmail || email).trim()
    if (!cleanEmail || resending || resendCooldown > 0) return

    setResending(true)
    try {
      assertSupabaseConfigured()
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: cleanEmail,
      })
      if (error) throw error
      setResendCooldown(RESEND_COOLDOWN_SECONDS)
      toast.success(
        'Email konfirmasi sudah dikirim ulang. Cek kotak masuk atau folder Spam kamu, ya.'
      )
    } catch (err) {
      const translated = translateAuthError(err)
      toast.error(translated.message)
    } finally {
      setResending(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    let normalizedUsername = ''
    if (mode === 'register') {
      if (!fullName.trim()) {
        toast.error('Nama lengkap wajib diisi.')
        return
      }
      const usernameCheck = validateUsername(username, { required: true })
      if (!usernameCheck.valid) {
        setUsernameError(usernameCheck.error)
        toast.error(usernameCheck.error)
        return
      }
      normalizedUsername = usernameCheck.value
      setUsername(normalizedUsername)
      setUsernameError('')
    }

    setSubmitting(true)
    setUnconfirmedEmail('')
    try {
      if (mode === 'login') {
        await signInWithEmail({ email, password })
        toast.success('Selamat datang kembali di Solace & Chapter Club!')
        navigate(redirectTo, { replace: true })
      } else {
        const res = await signUpWithEmail({
          email,
          password,
          fullName: fullName.trim(),
          username: normalizedUsername,
        })
        if (res.session) {
          toast.success('Akun berhasil dibuat. Selamat bergabung!')
          navigate(redirectTo, { replace: true })
        } else {
          setRegisteredEmail(email.trim())
          setPassword('')
          toast.success(
            'Pendaftaran berhasil! Silakan cek email kamu untuk konfirmasi akun.'
          )
        }
      }
    } catch (err) {
      const translated = translateAuthError(err)
      if (translated.type === 'unconfirmed_email') {
        setUnconfirmedEmail(email.trim())
      } else {
        toast.error(translated.message)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F6EED8] px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-md">
        <Link
          to="/beranda"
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
              onClick={() => handleSwitchMode('login')}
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
              onClick={() => handleSwitchMode('register')}
              className={`rounded-sm py-2 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#1F2A5F] text-white shadow-xs'
                  : 'text-[#1F2A5F]/75 hover:text-[#1F2A5F]'
              }`}
            >
              Daftar
            </button>
          </div>

          {mode === 'register' && registeredEmail ? (
            <div
              role="status"
              className="mt-6 rounded-md border border-[#E8B54F]/60 bg-[#FECD71]/20 p-5 text-[#1F2A5F]"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#1F2A5F]/15 bg-[#FFFDF8] text-[#1F2A5F]">
                  <MailCheck className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-semibold text-[#1F2A5F]">
                    Satu langkah lagi — cek email kamu
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#1F2A5F]/85">
                    Kami sudah mengirim tautan konfirmasi ke{' '}
                    <span className="font-semibold text-[#1F2A5F] break-all">
                      {registeredEmail}
                    </span>
                    . Buka kotak masuk (atau folder Spam) lalu klik tautan tersebut
                    untuk mengaktifkan akun Solace &amp; Chapter Club kamu.
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => handleResendConfirmation(registeredEmail)}
                  disabled={resending || resendCooldown > 0}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-[#1F2A5F]/25 bg-[#FFFDF8] px-3 py-2 text-xs font-semibold text-[#1F2A5F] hover:border-[#6396D8] hover:text-[#6396D8] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`}
                  />
                  {resending
                    ? 'Mengirim ulang...'
                    : resendCooldown > 0
                      ? `Kirim ulang (${resendCooldown} dtk)`
                      : 'Kirim ulang'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(registeredEmail)
                    setPassword('')
                    setRegisteredEmail('')
                    setMode('login')
                  }}
                  className="inline-flex flex-1 items-center justify-center rounded-md bg-[#1F2A5F] px-3 py-2 text-xs font-semibold text-white hover:bg-[#161F47] transition-colors cursor-pointer"
                >
                  Lanjut ke Masuk
                </button>
              </div>
            </div>
          ) : (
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
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        value={username}
                        onChange={(e) => {
                          const nextValue = e.target.value
                            .replace(/\s+/g, '')
                            .toLowerCase()
                          setUsername(nextValue)
                          if (usernameError) {
                            const check = validateUsername(nextValue, {
                              required: true,
                            })
                            setUsernameError(check.valid ? '' : check.error)
                          }
                        }}
                        aria-invalid={Boolean(usernameError)}
                        aria-describedby={
                          usernameError
                            ? 'auth-username-error'
                            : 'auth-username-hint'
                        }
                        placeholder="nadiabaca"
                        className={`w-full rounded-md border bg-white py-2.5 pl-9 pr-3.5 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:ring-2 focus:outline-none ${
                          usernameError
                            ? 'border-[#9E2A3B] focus:border-[#9E2A3B] focus:ring-[#9E2A3B]/20'
                            : 'border-[#1F2A5F]/20 focus:border-[#6396D8] focus:ring-[#6396D8]/25'
                        }`}
                      />
                    </div>
                    {usernameError ? (
                      <p
                        id="auth-username-error"
                        role="alert"
                        className="mt-1 text-xs text-[#9E2A3B]"
                      >
                        {usernameError}
                      </p>
                    ) : (
                      <p
                        id="auth-username-hint"
                        className="mt-1 text-[11px] text-[#1F2A5F]/60"
                      >
                        Gunakan 3–30 karakter: huruf kecil, angka, atau underscore (_).
                      </p>
                    )}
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
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (unconfirmedEmail) {
                        setUnconfirmedEmail('')
                      }
                    }}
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

              {mode === 'login' && unconfirmedEmail && (
                <div
                  role="status"
                  className="rounded-md border border-[#E8B54F]/60 bg-[#FECD71]/20 p-3.5 text-[#1F2A5F]"
                >
                  <div className="flex items-start gap-2.5">
                    <MailWarning className="mt-0.5 h-4 w-4 shrink-0 text-[#1F2A5F]" />
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <p className="text-xs leading-relaxed text-[#1F2A5F]">
                        Akunmu sudah terdaftar, tapi email belum dikonfirmasi. Cek
                        kotak masuk (atau folder Spam) untuk mengaktifkannya.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleResendConfirmation(unconfirmedEmail)}
                        disabled={resending || resendCooldown > 0}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#1F2A5F]/25 bg-[#FFFDF8] px-3 py-1.5 text-xs font-semibold text-[#1F2A5F] hover:border-[#6396D8] hover:text-[#6396D8] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 ${resending ? 'animate-spin' : ''}`}
                        />
                        {resending
                          ? 'Mengirim ulang...'
                          : resendCooldown > 0
                            ? `Kirim ulang dalam ${resendCooldown} dtk`
                            : 'Kirim ulang email konfirmasi'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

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
          )}
        </div>

        <p className="mt-5 text-center text-xs text-[#1F2A5F]/65">
          Solace &amp; Chapter Club — Ruang baca bersama yang hangat dan terbuka.
        </p>
      </div>
    </div>
  )
}
