import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  Trash2,
  Save,
  ExternalLink,
  Feather,
  Camera,
  Loader2,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { removeAvatar, updateOwnProfile, uploadAvatar } from '../services/profiles'
import {
  deleteReadingLogById,
  getUserReadingLogs,
  updateReadingProgress,
  upsertReadingLog,
} from '../services/readingLogs'
import Avatar from '../components/Avatar'
import AvatarCropModal from '../components/AvatarCropModal'
import BookCover from '../components/BookCover'
import EmptyState from '../components/EmptyState'
import LoadingState from '../components/LoadingState'
import ReadingProgressEditor from '../components/ReadingProgressEditor'
import { validateAvatarFile } from '../utils/image'
import {
  formatRelativeTime,
  getDisplayName,
  getRoleBadgeClass,
  getStatusBadgeClass,
  normalizeExternalUrl,
  READING_STATUS_LABELS,
  READING_STATUS_SHORT,
  ROLE_LABELS,
  validateUsername,
} from '../utils/format'

const SHELF_TABS = [
  {
    key: 'tbr',
    label: 'TBR (To Be Read)',
    icon: Bookmark,
    activeTabClass: 'border-[#7A5C9C] bg-[#7A5C9C] text-white',
    activeCountClass: 'bg-white/20 text-white',
  },
  {
    key: 'reading',
    label: 'Lagi Dibaca',
    icon: BookOpen,
    activeTabClass: 'border-[#6396D8] bg-[#6396D8] text-[#1F2A5F] font-semibold',
    activeCountClass: 'bg-[#1F2A5F]/15 text-[#1F2A5F]',
  },
  {
    key: 'finished',
    label: 'Selesai',
    icon: CheckCircle2,
    activeTabClass: 'border-[#1F2A5F] bg-[#1F2A5F] text-[#F6EED8]',
    activeCountClass: 'bg-[#F6EED8]/20 text-[#F6EED8]',
  },
]

export default function ProfilePage() {
  const { user, profile, role, refreshProfile, isSupabaseConfigured } = useAuth()
  const toast = useToast()

  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [usernameError, setUsernameError] = useState('')
  const [substackUrl, setSubstackUrl] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [removingAvatar, setRemovingAvatar] = useState(false)
  const [confirmingRemoveAvatar, setConfirmingRemoveAvatar] = useState(false)
  const [cropFile, setCropFile] = useState(null)
  const [cropImageUrl, setCropImageUrl] = useState(null)
  const fileInputRef = useRef(null)

  const avatarBusy = uploadingAvatar || removingAvatar

  useEffect(() => {
    return () => {
      if (cropImageUrl) URL.revokeObjectURL(cropImageUrl)
    }
  }, [cropImageUrl])

  const [logs, setLogs] = useState([])
  const [loadingLogs, setLoadingLogs] = useState(true)
  const [activeTab, setActiveTab] = useState('reading')
  const [busyLogId, setBusyLogId] = useState(null)
  const [savingProgressId, setSavingProgressId] = useState(null)

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '')
      setUsername(profile.username || '')
      setUsernameError('')
      setSubstackUrl(profile.substack_url || '')
    }
  }, [profile])

  const loadLogs = useCallback(async () => {
    if (!user || !isSupabaseConfigured) {
      setLoadingLogs(false)
      return
    }
    setLoadingLogs(true)
    try {
      const data = await getUserReadingLogs(user.id)
      setLogs(data)
    } catch (err) {
      toast.error(err.message || 'Gagal memuat rak buku.')
    } finally {
      setLoadingLogs(false)
    }
  }, [user, isSupabaseConfigured, toast])

  useEffect(() => {
    loadLogs()
  }, [loadLogs])

  const counts = useMemo(() => {
    return {
      tbr: logs.filter((l) => l.status === 'tbr').length,
      reading: logs.filter((l) => l.status === 'reading').length,
      finished: logs.filter((l) => l.status === 'finished').length,
    }
  }, [logs])

  const currentTabLogs = useMemo(
    () => logs.filter((l) => l.status === activeTab),
    [logs, activeTab]
  )

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (!user) return

    const usernameCheck = validateUsername(username, { required: false })
    if (!usernameCheck.valid) {
      setUsernameError(usernameCheck.error)
      toast.error(usernameCheck.error)
      return
    }
    setUsername(usernameCheck.value || '')
    setUsernameError('')

    setSavingProfile(true)
    try {
      await updateOwnProfile(user.id, {
        full_name: fullName,
        username: usernameCheck.value,
        substack_url: substackUrl,
      })
      await refreshProfile()
      toast.success('Profil anggota berhasil diperbarui.')
    } catch (err) {
      toast.error(err.message || 'Gagal memperbarui profil.')
    } finally {
      setSavingProfile(false)
    }
  }

  const handleCloseCropModal = useCallback(() => {
    if (cropImageUrl) {
      URL.revokeObjectURL(cropImageUrl)
    }
    setCropImageUrl(null)
    setCropFile(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [cropImageUrl])

  const handleAvatarFileChange = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !user) return

    try {
      validateAvatarFile(file)
    } catch (err) {
      toast.error(err.message || 'Format foto tidak didukung.')
      return
    }

    if (cropImageUrl) {
      URL.revokeObjectURL(cropImageUrl)
    }

    const preview = URL.createObjectURL(file)
    setConfirmingRemoveAvatar(false)
    setCropFile(file)
    setCropImageUrl(preview)
  }

  const handleCropImageError = useCallback(() => {
    setUploadingAvatar(false)
    handleCloseCropModal()
    toast.error('Foto ini belum bisa dibaca. Coba pilih foto lain (JPG atau PNG).')
  }, [handleCloseCropModal, toast])

  const handleConfirmAvatarCrop = async (cropArea) => {
    if (!user || !cropFile) return
    setUploadingAvatar(true)
    try {
      await uploadAvatar(user.id, cropFile, cropArea, profile?.avatar_url)
      await refreshProfile()
      handleCloseCropModal()
      toast.success('Foto profil berhasil diperbarui.')
    } catch (err) {
      toast.error(err.message || 'Gagal mengunggah foto profil.')
    } finally {
      setUploadingAvatar(false)
    }
  }

  const handleRemoveAvatar = async () => {
    if (!user || !profile?.avatar_url) return
    setRemovingAvatar(true)
    try {
      await removeAvatar(user.id, profile.avatar_url)
      await refreshProfile()
      setConfirmingRemoveAvatar(false)
      toast.success('Foto profil berhasil dihapus.')
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus foto profil.')
    } finally {
      setRemovingAvatar(false)
    }
  }

  const handleQuickStatusChange = async (log, nextStatus) => {
    if (log.status === nextStatus) return
    setBusyLogId(log.id)
    try {
      await upsertReadingLog({
        user_id: user.id,
        book_id: log.book_id,
        status: nextStatus,
      })
      setLogs((prev) =>
        prev.map((item) =>
          item.id === log.id
            ? { ...item, status: nextStatus, updated_at: new Date().toISOString() }
            : item
        )
      )
      toast.success(`Dipindahkan ke rak “${READING_STATUS_LABELS[nextStatus]}”.`)
    } catch (err) {
      toast.error(err.message || 'Gagal mengubah status buku.')
    } finally {
      setBusyLogId(null)
    }
  }

  const handleRemoveFromShelf = async (log) => {
    setBusyLogId(log.id)
    try {
      await deleteReadingLogById(log.id)
      setLogs((prev) => prev.filter((item) => item.id !== log.id))
      toast.info('Buku dihapus dari rakmu.')
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus buku dari rak.')
    } finally {
      setBusyLogId(null)
    }
  }

  const handleSaveProgress = async (log, { current_page, total_pages }) => {
    if (!user) return
    setSavingProgressId(log.id)
    try {
      const updated = await updateReadingProgress({
        user_id: user.id,
        book_id: log.book_id,
        current_page,
        total_pages,
      })
      setLogs((prev) =>
        prev.map((item) =>
          item.id === log.id
            ? {
                ...item,
                current_page: updated.current_page,
                total_pages: updated.total_pages,
                updated_at: updated.updated_at,
              }
            : item
        )
      )
      toast.success('Progres halaman berhasil disimpan.')
    } catch (err) {
      toast.error(err.message || 'Gagal menyimpan progres halaman.')
    } finally {
      setSavingProgressId(null)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="border-b border-[#1F2A5F]/15 pb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A5C9C]">
          Perpustakaan Pribadi
        </p>
        <h1 className="mt-1 font-display text-3xl text-[#1F2A5F] sm:text-4xl">
          Rak Buku Saya
        </h1>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Profile Sidebar */}
        <aside className="lg:col-span-4">
          <div className="zine-card rounded-md p-5 sm:p-6">
            <div className="flex items-center gap-3.5 border-b border-[#1F2A5F]/12 pb-5">
              <Avatar
                profile={profile}
                name={getDisplayName(profile)}
                size="lg"
                previewable={!avatarBusy}
              />
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold text-[#1F2A5F]">
                  {getDisplayName(profile)}
                </h2>
                <p className="truncate text-xs text-[#1F2A5F]/65">
                  {profile?.username ? `@${profile.username}` : user?.email}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-block rounded-sm px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getRoleBadgeClass(role)}`}
                  >
                    {ROLE_LABELS[role] || 'Anggota'}
                  </span>
                  {profile?.username && (
                    <Link
                      to={`/member/${encodeURIComponent(profile.username)}`}
                      className="text-[11px] font-semibold text-[#6396D8] hover:underline"
                    >
                      Lihat profil publik →
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {/* Reading Summary */}
            <div className="grid grid-cols-3 divide-x divide-[#1F2A5F]/12 border-b border-[#1F2A5F]/12 py-4 text-center">
              <div>
                <span className="block text-xl font-bold text-[#7A5C9C]">{counts.tbr}</span>
                <span className="text-[11px] font-medium text-[#1F2A5F]/70">TBR</span>
              </div>
              <div>
                <span className="block text-xl font-bold text-[#1F2A5F]">
                  {counts.reading}
                </span>
                <span className="text-[11px] font-medium text-[#1F2A5F]/70">Dibaca</span>
              </div>
              <div>
                <span className="block text-xl font-bold text-[#1F2A5F]">
                  {counts.finished}
                </span>
                <span className="text-[11px] font-medium text-[#1F2A5F]/70">Selesai</span>
              </div>
            </div>

            {/* Edit Profile Form */}
            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#7A5C9C]">
                Edit Profil Anggota
              </h3>

              {/* Avatar Preview & Upload */}
              <div className="flex items-center gap-4 py-1">
                <div className="relative shrink-0">
                  <Avatar
                    profile={profile}
                    name={getDisplayName(profile)}
                    size="xl"
                    previewable={!avatarBusy}
                    className={avatarBusy ? 'opacity-70 transition-opacity' : ''}
                  />

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarFileChange}
                    className="sr-only"
                    aria-label="Pilih foto profil"
                  />

                  <button
                    type="button"
                    disabled={avatarBusy}
                    onClick={() => fileInputRef.current?.click()}
                    title="Ganti foto profil"
                    aria-label="Ganti foto profil"
                    className="absolute bottom-0 right-0 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#1F2A5F] text-[#F6EED8] ring-2 ring-[#FFFDF8] shadow-xs transition-colors hover:bg-[#6396D8] hover:text-[#FFFDF8] focus:outline-none focus:ring-2 focus:ring-[#6396D8] cursor-pointer disabled:cursor-not-allowed disabled:opacity-75"
                  >
                    {uploadingAvatar ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Camera className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs leading-relaxed text-[#1F2A5F]/70">
                    Pilih foto favoritmu.
                  </p>

                  {profile?.avatar_url && (
                    confirmingRemoveAvatar || removingAvatar ? (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-[#1F2A5F]/75">Yakin hapus?</span>
                        <button
                          type="button"
                          disabled={avatarBusy}
                          onClick={handleRemoveAvatar}
                          className="inline-flex items-center gap-1 font-semibold text-[#9E2A3B] hover:underline cursor-pointer disabled:opacity-50"
                        >
                          {removingAvatar ? (
                            <>
                              <Loader2 className="h-3 w-3 animate-spin" />
                              Menghapus...
                            </>
                          ) : (
                            'Ya'
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={avatarBusy}
                          onClick={() => setConfirmingRemoveAvatar(false)}
                          className="font-medium text-[#4A5480] hover:text-[#1F2A5F] cursor-pointer disabled:opacity-50"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={avatarBusy}
                        onClick={() => setConfirmingRemoveAvatar(true)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#4A5480] transition-colors hover:text-[#9E2A3B] cursor-pointer disabled:opacity-50"
                      >
                        Hapus foto
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-fullname"
                  className="block text-xs font-semibold text-[#1F2A5F]/80"
                >
                  Nama Lengkap
                </label>
                <input
                  id="profile-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama tampilanmu"
                  className="mt-1 w-full rounded-md border border-[#1F2A5F]/20 bg-white px-3 py-2 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-username"
                  className="block text-xs font-semibold text-[#1F2A5F]/80"
                >
                  Username
                </label>
                <input
                  id="profile-username"
                  type="text"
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
                        required: false,
                      })
                      setUsernameError(check.valid ? '' : check.error)
                    }
                  }}
                  aria-invalid={Boolean(usernameError)}
                  aria-describedby={
                    usernameError
                      ? 'profile-username-error'
                      : 'profile-username-hint'
                  }
                  placeholder="username_kamu"
                  className={`mt-1 w-full rounded-md border bg-white px-3 py-2 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:ring-2 focus:outline-none ${
                    usernameError
                      ? 'border-[#9E2A3B] focus:border-[#9E2A3B] focus:ring-[#9E2A3B]/20'
                      : 'border-[#1F2A5F]/20 focus:border-[#6396D8] focus:ring-[#6396D8]/25'
                  }`}
                />
                {usernameError ? (
                  <p
                    id="profile-username-error"
                    role="alert"
                    className="mt-1 text-xs text-[#9E2A3B]"
                  >
                    {usernameError}
                  </p>
                ) : (
                  <p
                    id="profile-username-hint"
                    className="mt-1 text-[11px] text-[#1F2A5F]/60"
                  >
                    Gunakan 3–30 karakter: huruf kecil, angka, atau underscore (_).
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="profile-substack"
                  className="block text-xs font-semibold text-[#1F2A5F]/80"
                >
                  Tautan Substack (Opsional)
                </label>
                <div className="relative mt-1">
                  <Feather className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7A5C9C]" />
                  <input
                    id="profile-substack"
                    type="url"
                    value={substackUrl}
                    onChange={(e) => setSubstackUrl(e.target.value)}
                    placeholder="https://namamu.substack.com"
                    className="w-full rounded-md border border-[#1F2A5F]/20 bg-white py-2 pl-8 pr-3 text-sm text-[#1F2A5F] placeholder:text-[#1F2A5F]/40 focus:border-[#6396D8] focus:ring-2 focus:ring-[#6396D8]/25 focus:outline-none"
                  />
                </div>
                {profile?.substack_url && (
                  <a
                    href={normalizeExternalUrl(profile.substack_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#1F2A5F] underline decoration-[#6396D8] underline-offset-2 hover:text-[#6396D8]"
                  >
                    Buka Substack saya
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1F2A5F] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#161F47] transition-colors cursor-pointer disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5 text-[#FECD71]" />
                {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
              </button>
            </form>
          </div>
        </aside>

        {/* Bookshelf Tabs & List */}
        <section className="lg:col-span-8">
          <div className="flex flex-wrap gap-2 border-b border-[#1F2A5F]/15 pb-3">
            {SHELF_TABS.map(({ key, label, icon: Icon, activeTabClass, activeCountClass }) => {
              const active = activeTab === key
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? activeTabClass
                      : 'border-[#1F2A5F]/15 bg-[#FFFDF8] text-[#1F2A5F]/80 hover:border-[#6396D8] hover:text-[#1F2A5F]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? activeCountClass : 'bg-[#1F2A5F]/10 text-[#1F2A5F]'
                    }`}
                  >
                    {counts[key]}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="mt-5">
            {loadingLogs ? (
              <LoadingState label="Menyiapkan rak bukumu..." />
            ) : currentTabLogs.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title={`Belum ada buku di rak ${READING_STATUS_LABELS[activeTab]}`}
                description="Jelajahi katalog buku komunitas lalu tandai buku yang ingin kamu baca, sedang dibaca, atau sudah selesai."
                action={
                  <Link
                    to="/books"
                    className="rounded-md bg-[#1F2A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#161F47]"
                  >
                    Jelajahi Katalog Buku
                  </Link>
                }
              />
            ) : (
              <div className="space-y-4">
                {currentTabLogs.map((log) => {
                  const book = log.books
                  if (!book) return null
                  const isBusy = busyLogId === log.id

                  return (
                    <article
                      key={log.id}
                      className="zine-card rounded-md p-4 hover:border-[#6396D8]/70 transition-colors"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                        <Link
                          to={`/books/${book.id}`}
                          className="flex flex-1 items-start gap-4 min-w-0"
                        >
                          <BookCover
                            coverUrl={book.cover_url}
                            title={book.title}
                            author={book.author}
                            size="sm"
                            className="h-24 w-16"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {book.genre && (
                                <span className="inline-block rounded-full bg-[#7A5C9C]/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#7A5C9C]">
                                  {book.genre}
                                </span>
                              )}
                              <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${getStatusBadgeClass(log.status)}`}
                              >
                                {READING_STATUS_SHORT[log.status]}
                              </span>
                            </div>
                            <h3 className="mt-1.5 text-base font-bold text-[#1F2A5F] hover:text-[#6396D8] line-clamp-2 transition-colors">
                              {book.title}
                            </h3>
                            <p className="text-xs text-[#1F2A5F]/70">{book.author}</p>
                            <p className="mt-1.5 text-[11px] text-[#1F2A5F]/55">
                              Diperbarui {formatRelativeTime(log.updated_at)}
                            </p>
                          </div>
                        </Link>

                        {/* Quick status switch & delete */}
                        <div className="flex flex-wrap items-center gap-2 border-t border-[#1F2A5F]/10 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                          <div className="flex flex-wrap gap-1.5">
                            {SHELF_TABS.filter((t) => t.key !== log.status).map((tab) => (
                              <button
                                key={tab.key}
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleQuickStatusChange(log, tab.key)}
                                className="rounded-md border border-[#1F2A5F]/20 bg-[#F6EED8]/60 px-2.5 py-1.5 text-[11px] font-semibold text-[#1F2A5F] hover:border-[#6396D8] hover:bg-[#6396D8]/15 transition-colors cursor-pointer disabled:opacity-50"
                              >
                                → {tab.key === 'tbr' ? 'TBR' : tab.label}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRemoveFromShelf(log)}
                            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-[#9E2A3B] hover:bg-[#9E2A3B]/10 cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Hapus dari rak
                          </button>
                        </div>
                      </div>

                      {log.status === 'reading' && (
                        <ReadingProgressEditor
                          currentPage={log.current_page}
                          totalPages={log.total_pages}
                          onSave={(payload) => handleSaveProgress(log, payload)}
                          saving={savingProgressId === log.id}
                          compact
                        />
                      )}
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      <AvatarCropModal
        isOpen={Boolean(cropImageUrl)}
        imageUrl={cropImageUrl}
        onClose={handleCloseCropModal}
        onConfirm={handleConfirmAvatarCrop}
        onImageError={handleCropImageError}
        saving={uploadingAvatar}
      />
    </div>
  )
}
