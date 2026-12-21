import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  Bookmark,
  Menu,
  X,
  ShieldCheck,
  LogOut,
  LogIn,
  AlertTriangle,
  Link2,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import Avatar from './Avatar'
import {
  getDisplayName,
  getRoleBadgeClass,
  ROLE_LABELS,
} from '../utils/format'

export default function Layout() {
  const { user, profile, role, canModerate, signOut, isSupabaseConfigured } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleLogout = async () => {
    try {
      await signOut()
      setMobileMenuOpen(false)
      toast.info('Kamu telah keluar dari akun.')
      navigate('/beranda')
    } catch (err) {
      toast.error(err.message || 'Gagal keluar dari akun.')
    }
  }

  const navLinkClass = ({ isActive }) =>
    `text-sm transition-colors ${
      isActive
        ? 'font-semibold text-[#1F2A5F] underline decoration-[#6396D8] decoration-2 underline-offset-8'
        : 'font-medium text-[#1F2A5F]/75 hover:text-[#6396D8]'
    }`

  const mobileLinkClass = ({ isActive }) =>
    `flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm ${
      isActive
        ? 'bg-[#1F2A5F]/10 font-semibold text-[#1F2A5F]'
        : 'text-[#1F2A5F]/85 hover:bg-[#1F2A5F]/5'
    }`

  return (
    <div className="flex min-h-screen flex-col bg-[#F6EED8] text-[#1F2A5F]">
      {!isSupabaseConfigured && (
        <div className="border-b border-[#1F2A5F]/15 bg-[#FECD71]/55 px-4 py-2.5 text-xs text-[#1F2A5F]">
          <div className="mx-auto flex max-w-6xl items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#1F2A5F]" />
            <span>
              <strong>Mode Pratinjau:</strong> Salin{' '}
              <code className="rounded bg-[#FFFDF8] px-1.5 py-0.5 font-mono text-[11px]">
                .env.example
              </code>{' '}
              ke{' '}
              <code className="rounded bg-[#FFFDF8] px-1.5 py-0.5 font-mono text-[11px]">
                .env
              </code>{' '}
              dan isi{' '}
              <code className="rounded bg-[#FFFDF8] px-1.5 py-0.5 font-mono text-[11px]">
                VITE_SUPABASE_URL
              </code>{' '}
              serta{' '}
              <code className="rounded bg-[#FFFDF8] px-1.5 py-0.5 font-mono text-[11px]">
                VITE_SUPABASE_ANON_KEY
              </code>{' '}
              untuk menghubungkan database.
            </span>
          </div>
        </div>
      )}

      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#1F2A5F]/15 bg-[#F6EED8]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            to="/beranda"
            className="flex items-center gap-3 group"
            onClick={() => setMobileMenuOpen(false)}
          >
            <img
              src="/logo.png"
              alt="Solace & Chapter Club"
              className="h-9 w-auto object-contain sm:h-10"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-7 md:flex" aria-label="Navigasi utama">
            <NavLink to="/beranda" end className={navLinkClass}>
              Beranda
            </NavLink>
            <NavLink to="/books" className={navLinkClass}>
              Katalog Buku
            </NavLink>
            {user && (
              <NavLink to="/profile" className={navLinkClass}>
                Rak Buku Saya
              </NavLink>
            )}
            {canModerate && (
              <NavLink to="/admin" className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#7A5C9C]" />
                  Moderasi
                </span>
              </NavLink>
            )}
            <NavLink
              to="/"
              end
              className="inline-flex items-center gap-1 rounded-full border border-[#1F2A5F]/15 bg-[#FFFDF8] px-2.5 py-1 text-xs font-medium text-[#1F2A5F]/80 hover:border-[#6396D8] hover:text-[#6396D8] transition-colors"
            >
              <Link2 className="h-3 w-3 text-[#6396D8]" />
              Halaman Link
            </NavLink>
          </nav>

          {/* Desktop Auth Controls */}
          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                <Link
                  to="/profile"
                  className="flex items-center gap-2.5 rounded-md border border-[#1F2A5F]/15 bg-[#FFFDF8] px-3 py-1.5 hover:border-[#6396D8] transition-colors"
                >
                  <Avatar profile={profile} size="sm" />
                  <div className="flex items-center gap-2 leading-tight">
                    <span className="block max-w-[130px] truncate text-xs font-semibold text-[#1F2A5F]">
                      {getDisplayName(profile)}
                    </span>
                    {role && role !== 'member' && (
                      <span
                        className={`rounded-sm px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getRoleBadgeClass(role)}`}
                      >
                        {ROLE_LABELS[role]}
                      </span>
                    )}
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#1F2A5F]/20 bg-[#FFFDF8] px-3 py-2 text-xs font-medium text-[#1F2A5F] hover:border-[#7A5C9C] hover:text-[#7A5C9C] transition-colors cursor-pointer"
                  title="Keluar"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Keluar
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#1F2A5F] px-4 py-2 text-xs font-semibold tracking-wide text-white hover:bg-[#161F47] transition-colors"
              >
                <LogIn className="h-3.5 w-3.5" />
                Masuk / Gabung
              </Link>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-md border border-[#1F2A5F]/20 bg-[#FFFDF8] p-2 text-[#1F2A5F] md:hidden cursor-pointer"
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#1F2A5F]/15 bg-[#FFFDF8] px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-1">
              <NavLink
                to="/beranda"
                end
                className={mobileLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                Beranda
              </NavLink>
              <NavLink
                to="/books"
                className={mobileLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                <BookOpen className="h-4 w-4 text-[#6396D8]" />
                Katalog Buku
              </NavLink>
              {user && (
                <NavLink
                  to="/profile"
                  className={mobileLinkClass}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Bookmark className="h-4 w-4 text-[#7A5C9C]" />
                  Rak Buku Saya
                </NavLink>
              )}
              {canModerate && (
                <NavLink
                  to="/admin"
                  className={mobileLinkClass}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <ShieldCheck className="h-4 w-4 text-[#7A5C9C]" />
                  Panel Moderasi
                </NavLink>
              )}
              <NavLink
                to="/"
                end
                className={mobileLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                <Link2 className="h-4 w-4 text-[#6396D8]" />
                Halaman Link
              </NavLink>
            </nav>

            <div className="mt-4 border-t border-[#1F2A5F]/15 pt-3">
              {user ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs">
                    <Avatar profile={profile} size="sm" />
                    <p className="font-semibold text-[#1F2A5F]">{getDisplayName(profile)}</p>
                    <span
                      className={`rounded-sm px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getRoleBadgeClass(role)}`}
                    >
                      {ROLE_LABELS[role] || 'Anggota'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#1F2A5F]/20 px-3 py-1.5 text-xs font-medium text-[#1F2A5F]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Keluar
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-[#1F2A5F] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  <LogIn className="h-4 w-4" />
                  Masuk / Gabung Komunitas
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Brand Footer */}
      <footer className="mt-16 border-t border-[#1F2A5F]/15 bg-[#EFE6CE]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-8 md:grid-cols-12">
            <div className="md:col-span-6">
              <Link to="/beranda" className="inline-block">
                <img
                  src="/logo.png"
                  alt="Solace & Chapter Club"
                  className="h-10 w-auto object-contain"
                />
              </Link>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-[#1F2A5F]/80">
                <strong className="font-semibold text-[#1F2A5F]">
                  Solace &amp; Chapter Club
                </strong>{' '}
                adalah ruang baca komunal untuk merawat kebiasaan membaca, mendokumentasikan jejak
                bacaan, menulis ulasan jujur, dan bertemu hangat dalam{' '}
                <span className="font-display text-[#1F2A5F]">
                  Lembar Berkelana
                </span>
                .
              </p>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#7A5C9C]">
                Navigasi
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[#1F2A5F]/80">
                <li>
                  <Link to="/beranda" className="hover:text-[#6396D8] transition-colors">
                    Beranda
                  </Link>
                </li>
                <li>
                  <Link to="/" className="hover:text-[#6396D8] transition-colors">
                    Halaman Link
                  </Link>
                </li>
                <li>
                  <Link to="/books" className="hover:text-[#6396D8] transition-colors">
                    Katalog Buku
                  </Link>
                </li>
                <li>
                  <Link to="/profile" className="hover:text-[#6396D8] transition-colors">
                    Rak Buku Saya
                  </Link>
                </li>
                {canModerate && (
                  <li>
                    <Link to="/admin" className="hover:text-[#6396D8] transition-colors">
                      Panel Moderasi
                    </Link>
                  </li>
                )}
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#7A5C9C]">
                Ekosistem
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[#1F2A5F]/80">
                <li>
                  <a
                    href="https://instagram.com/solacechapterclub"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#6396D8] transition-colors"
                  >
                    Instagram Komunitas
                  </a>
                </li>
                <li>
                  <a
                    href="https://substack.com"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#6396D8] transition-colors"
                  >
                    Substack &amp; Esai Anggota
                  </a>
                </li>
                <li>
                  <a
                    href="mailto:halo@solaceandchapter.club"
                    className="hover:text-[#6396D8] transition-colors"
                  >
                    Kolaborasi &amp; Tip Jar
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[#1F2A5F]/15 pt-6 text-xs text-[#1F2A5F]/70 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} Solace &amp; Chapter Club. Disusun dengan tenang untuk teman solace.</p>
            <p className="italic font-medium text-[#7A5C9C]">“Satu bab tenang, seribu percakapan.”</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
