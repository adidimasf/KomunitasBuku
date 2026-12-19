import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')
const OUTPUT_DIR = path.join(ROOT_DIR, 'tutorial-videos')
const TEMP_VIDEO_DIR = path.join(OUTPUT_DIR, '.tmp')
const VIEWPORT = { width: 1280, height: 720 }

/**
 * Load key=value pairs from .env.tutorial (if present) without overriding existing process.env.
 */
function loadOptionalEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eqIndex = line.indexOf('=')
    if (eqIndex === -1) continue
    const key = line.slice(0, eqIndex).trim()
    let val = line.slice(eqIndex + 1).trim()
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    if (key && !process.env[key]) {
      process.env[key] = val
    }
  }
}

loadOptionalEnvFile(path.join(ROOT_DIR, '.env.tutorial'))

const BASE_URL = (
  process.env.TUTORIAL_BASE_URL || 'https://solace-chapter-club.pages.dev'
).replace(/\/+$/, '')

const HEADLESS = process.env.TUTORIAL_HEADLESS !== 'false'

const CREDENTIALS = {
  admin: {
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
    envNames: ['ADMIN_EMAIL', 'ADMIN_PASSWORD'],
  },
  moderator: {
    email: process.env.MODERATOR_EMAIL,
    password: process.env.MODERATOR_PASSWORD,
    envNames: ['MODERATOR_EMAIL', 'MODERATOR_PASSWORD'],
  },
  member: {
    email: process.env.MEMBER_EMAIL,
    password: process.env.MEMBER_PASSWORD,
    envNames: ['MEMBER_EMAIL', 'MEMBER_PASSWORD'],
  },
}

// ============================================================================
// UI Overlay, Natural Timing & Motion Helpers
// ============================================================================

async function pause(page, ms = 1500) {
  await page.waitForTimeout(ms)
}

async function waitForPageReady(page) {
  await page.waitForLoadState('domcontentloaded')
  try {
    await page.waitForLoadState('networkidle', { timeout: 6000 })
  } catch {
    // Supabase realtime/polling may keep connections open; safe to proceed.
  }
  await pause(page, 600)
}

/**
 * Injects a sleek branded caption bar at the bottom of the viewport via page.evaluate.
 */
async function showCaption(page, badge, text, holdMs = 1500) {
  await page.evaluate(
    ({ badgeText, bodyText }) => {
      const ID = 'scc-tutorial-caption'
      let container = document.getElementById(ID)
      if (!container) {
        container = document.createElement('div')
        container.id = ID
        Object.assign(container.style, {
          position: 'fixed',
          left: '50%',
          bottom: '22px',
          transform: 'translateX(-50%)',
          zIndex: '999999',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          maxWidth: '920px',
          width: 'max-content',
          padding: '12px 20px',
          borderRadius: '10px',
          background: 'rgba(31, 42, 95, 0.94)',
          border: '1px solid rgba(254, 205, 113, 0.55)',
          boxShadow: '0 10px 30px rgba(15, 22, 54, 0.35)',
          color: '#FFFDF8',
          fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
          fontSize: '15px',
          lineHeight: '1.4',
          pointerEvents: 'none',
          transition: 'opacity 220ms ease',
        })
        document.body.appendChild(container)
      }

      container.innerHTML = ''

      if (badgeText) {
        const pill = document.createElement('span')
        pill.textContent = badgeText
        Object.assign(pill.style, {
          display: 'inline-block',
          padding: '4px 10px',
          borderRadius: '6px',
          background: '#FECD71',
          color: '#1F2A5F',
          fontWeight: '700',
          fontSize: '12px',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
        })
        container.appendChild(pill)
      }

      const msg = document.createElement('span')
      msg.textContent = bodyText
      msg.style.fontWeight = '500'
      container.appendChild(msg)
      container.style.opacity = '1'
    },
    { badgeText: badge, bodyText: text }
  )

  if (holdMs > 0) {
    await pause(page, holdMs)
  }
}

async function smoothScroll(page, totalY = 500, steps = 10, stepDelayMs = 110) {
  const delta = totalY / steps
  for (let i = 0; i < steps; i += 1) {
    await page.evaluate((y) => window.scrollBy(0, y), delta)
    await page.waitForTimeout(stepDelayMs)
  }
}

async function scrollToTop(page) {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
  await pause(page, 700)
}

async function humanType(locator, text, delay = 40) {
  await locator.click()
  await locator.fill('')
  await locator.pressSequentially(text, { delay })
}

function getFutureDatetimeLocal(daysAhead = 7, hour = 15, minute = 0) {
  const d = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000)
  d.setHours(hour, minute, 0, 0)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// ============================================================================
// Video Conversion & Context Lifecycle
// ============================================================================

function hasFfmpeg() {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

async function createRecordedSession(browser) {
  fs.mkdirSync(TEMP_VIDEO_DIR, { recursive: true })
  const context = await browser.newContext({
    viewport: VIEWPORT,
    recordVideo: {
      dir: TEMP_VIDEO_DIR,
      size: VIEWPORT,
    },
  })
  const page = await context.newPage()
  page.on('dialog', (dialog) => dialog.accept())
  return { context, page }
}

async function finalizeVideo(context, page, baseFileName) {
  const video = page.video()
  await context.close()
  if (!video) return null

  const recordedPath = await video.path()
  const webmTarget = path.join(OUTPUT_DIR, `${baseFileName}.webm`)

  if (fs.existsSync(webmTarget)) fs.unlinkSync(webmTarget)
  fs.renameSync(recordedPath, webmTarget)

  if (hasFfmpeg()) {
    const mp4Target = path.join(OUTPUT_DIR, `${baseFileName}.mp4`)
    try {
      execFileSync(
        'ffmpeg',
        [
          '-y',
          '-i',
          webmTarget,
          '-c:v',
          'libx264',
          '-preset',
          'medium',
          '-crf',
          '21',
          '-pix_fmt',
          'yuv420p',
          '-movflags',
          '+faststart',
          mp4Target,
        ],
        { stdio: 'ignore' }
      )
      fs.unlinkSync(webmTarget)
      return mp4Target
    } catch {
      console.warn(`⚠️  Konversi ffmpeg gagal untuk ${baseFileName}, menyimpan versi .webm.`)
    }
  }

  return webmTarget
}

// ============================================================================
// Shared Flows (Login & Cleanup)
// ============================================================================

async function loginAs(page, roleLabel, email, password, { showOverlay = true } = {}) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' })
  await waitForPageReady(page)

  if (showOverlay) {
    await showCaption(
      page,
      `Login ${roleLabel}`,
      `Masuk ke Solace & Chapter Club menggunakan akun ${roleLabel}.`,
      1200
    )
  }

  await humanType(page.locator('#auth-email'), email, showOverlay ? 35 : 5)
  await pause(page, showOverlay ? 400 : 100)
  await humanType(page.locator('#auth-password'), password, showOverlay ? 35 : 5)
  await pause(page, showOverlay ? 600 : 100)

  await page.locator('button[type="submit"]').click()
  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 15000 })
  await waitForPageReady(page)
}

/**
 * Silent non-recorded cleanup pass so dummy [DEMO] data is always removed cleanly
 * without interrupting the closing scene of the recorded tutorial video.
 */
async function cleanupDemoData(browser, { roleKey, bookTitle, eventTitle, reviewMarker }) {
  const cred = CREDENTIALS[roleKey]
  if (!cred?.email || !cred?.password) return

  const context = await browser.newContext({ viewport: VIEWPORT })
  const page = await context.newPage()
  page.on('dialog', (dialog) => dialog.accept())

  try {
    console.log(`🧹 Membersihkan data dummy [DEMO] untuk sesi ${roleKey}...`)
    await loginAs(page, roleKey, cred.email, cred.password, { showOverlay: false })

    // 1. Delete demo review (either from /admin if staff, or directly on book detail for member)
    if (reviewMarker) {
      if (roleKey === 'admin' || roleKey === 'moderator') {
        await page.goto(`${BASE_URL}/admin`, { waitUntil: 'domcontentloaded' })
        await waitForPageReady(page)
        await page.getByRole('button', { name: /Moderasi Ulasan/i }).click()
        await pause(page, 800)
        const reviewCard = page.locator('article', { hasText: reviewMarker }).first()
        if ((await reviewCard.count()) > 0) {
          await reviewCard.getByRole('button', { name: /Hapus Ulasan/i }).click()
          await pause(page, 1000)
        }
      } else {
        await page.goto(`${BASE_URL}/books`, { waitUntil: 'domcontentloaded' })
        await waitForPageReady(page)
        if (bookTitle) {
          const targetLink = page.locator('a', { hasText: bookTitle }).first()
          if ((await targetLink.count()) > 0) {
            await targetLink.click()
            await waitForPageReady(page)
            const reviewCard = page.locator('article', { hasText: reviewMarker }).first()
            if ((await reviewCard.count()) > 0) {
              await reviewCard.getByRole('button', { name: 'Hapus ulasan' }).click()
              await pause(page, 1000)
            }
          }
        }
      }
    }

    // 2. Remove demo book from own shelf first (safe even if reading_logs FK has no ON DELETE CASCADE)
    if ((roleKey === 'admin' || roleKey === 'moderator') && bookTitle) {
      await page.goto(`${BASE_URL}/profile`, { waitUntil: 'domcontentloaded' })
      await waitForPageReady(page)
      const shelfCards = page.locator('article', { hasText: bookTitle })
      while ((await shelfCards.count()) > 0) {
        await shelfCards.first().getByRole('button', { name: /Hapus dari rak/i }).click()
        await pause(page, 900)
      }
    }

    // 3. Delete demo book & demo Lembar Berkelana event (for admin / moderator)
    if ((roleKey === 'admin' || roleKey === 'moderator') && (bookTitle || eventTitle)) {
      await page.goto(`${BASE_URL}/admin`, { waitUntil: 'domcontentloaded' })
      await waitForPageReady(page)

      if (bookTitle) {
        const searchInput = page.locator('input[type="search"]').first()
        if ((await searchInput.count()) > 0) {
          await searchInput.fill('[DEMO]')
          await pause(page, 600)
        }
        const rows = page.locator('tbody tr', { hasText: bookTitle })
        while ((await rows.count()) > 0) {
          await rows.first().getByRole('button', { name: /^Hapus$/i }).click()
          await pause(page, 1000)
        }
      }

      if (eventTitle) {
        await page.getByRole('button', { name: /Jadwal.*Lembar Berkelana/i }).click()
        await pause(page, 800)
        const cards = page.locator('article', { hasText: eventTitle })
        while ((await cards.count()) > 0) {
          await cards.first().getByRole('button', { name: 'Hapus Lembar Berkelana' }).click()
          await pause(page, 1000)
        }
      }
    }

    console.log(`✅ Data dummy [DEMO] sesi ${roleKey} bersih.`)
  } catch (err) {
    console.warn(`⚠️  Sebagian pembersihan otomatis sesi ${roleKey} gagal:`, err.message)
  } finally {
    await context.close()
  }
}

// ============================================================================
// Tutorial 1: ADMIN
// ============================================================================

async function recordAdminTutorial(browser) {
  const { email, password } = CREDENTIALS.admin
  const demoBookTitle = '[DEMO] Catatan Senja di Perpustakaan'
  const editedBookTitle = '[DEMO] Catatan Senja di Perpustakaan (Edisi Revisi)'
  const demoEventTitle = '[DEMO] Lembar Berkelana: Membaca Pelan di Akhir Pekan'
  const editedEventTitle = '[DEMO] Lembar Berkelana: Membaca Pelan & Diskusi Sastra'

  const { context, page } = await createRecordedSession(browser)
  let savedFile = null

  try {
    console.log('🎬 Merekam 01-admin-tutorial...')

    // 1. Login Admin
    await loginAs(page, 'Admin', email, password)

    // 2. Beranda
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' })
    await waitForPageReady(page)
    await showCaption(
      page,
      'Admin · Beranda',
      'Meninjau Beranda komunitas, jadwal Lembar Berkelana, dan aktivitas baca anggota.',
      1800
    )
    await smoothScroll(page, 550, 10, 120)
    await pause(page, 1200)
    await scrollToTop(page)

    // 3. Katalog Buku -> Tambah Buku Baru
    await page.getByRole('link', { name: 'Katalog Buku' }).first().click()
    await waitForPageReady(page)
    await showCaption(
      page,
      'Admin · Katalog Buku',
      'Membuka Katalog Buku untuk menambahkan judul buku baru ke perpustakaan komunitas.',
      1600
    )

    await page.getByRole('button', { name: /Tambah Buku/i }).click()
    await pause(page, 900)
    await showCaption(
      page,
      'Tambah Buku',
      'Mengisi judul, penulis, dan genre buku contoh bertanda [DEMO].',
      1000
    )

    await humanType(page.locator('#book-title'), demoBookTitle, 32)
    await humanType(page.locator('#book-author'), '[DEMO] Kirana Larasati', 32)
    await humanType(page.locator('#book-genre'), 'Fiksi Sastra', 32)
    await pause(page, 900)

    await page.getByRole('button', { name: /Tambahkan ke Katalog/i }).click()
    await pause(page, 1800)

    // 4. Cari buku baru -> Buka Detail -> Tandai "Lagi Dibaca"
    await humanType(page.locator('input[type="search"]'), '[DEMO] Catatan Senja', 35)
    await pause(page, 1200)
    await showCaption(
      page,
      'Detail & Status Baca',
      'Membuka detail buku lalu menandai status baca menjadi "Lagi Dibaca".',
      1400
    )

    await page.locator('a', { hasText: demoBookTitle }).first().click()
    await waitForPageReady(page)
    await pause(page, 1000)

    await page.getByRole('button', { name: /Lagi Dibaca/i }).click()
    await pause(page, 1600)

    // 5. Buka Panel Moderasi (/admin) -> Edit Buku
    await page.getByRole('link', { name: /Moderasi/i }).first().click()
    await waitForPageReady(page)
    await showCaption(
      page,
      'Panel Moderasi · Buku',
      'Masuk ke Panel Moderasi Admin untuk menyunting data buku di katalog.',
      1700
    )

    await humanType(page.locator('input[type="search"]').first(), '[DEMO] Catatan Senja', 35)
    await pause(page, 1000)
    const bookRow = page.locator('tbody tr', { hasText: demoBookTitle }).first()
    await bookRow.getByRole('button', { name: /^Edit$/i }).click()
    await pause(page, 900)

    await humanType(page.locator('#book-title'), editedBookTitle, 28)
    await pause(page, 800)
    await page.getByRole('button', { name: /Simpan Perubahan/i }).click()
    await pause(page, 1600)

    // 6. Tab Jadwal Lembar Berkelana -> Tambah & Edit Jadwal
    await page.getByRole('button', { name: /Jadwal.*Lembar Berkelana/i }).click()
    await pause(page, 1100)
    await showCaption(
      page,
      'Panel Moderasi · Acara',
      'Menambahkan dan memperbarui jadwal Lembar Berkelana baru untuk anggota.',
      1600
    )

    await page.getByRole('button', { name: /Tambah.*Lembar Berkelana/i }).click()
    await pause(page, 900)

    const dialog = page.locator('[role="dialog"]')
    await humanType(dialog.locator('input[placeholder*="Silent Reading"]'), demoEventTitle, 28)
    await dialog.locator('input[type="datetime-local"]').fill(getFutureDatetimeLocal(10, 15, 0))
    await humanType(dialog.locator('input[placeholder*="Kafe Aksara"]'), '[DEMO] Kedai Buku Menteng', 30)
    await humanType(
      dialog.locator('textarea'),
      '[DEMO] Sesi membaca tenang selama 45 menit dilanjutkan bincang santai buku pilihan.',
      20
    )
    await pause(page, 900)

    await dialog.getByRole('button', { name: /Terbitkan Jadwal/i }).click()
    await pause(page, 1600)

    // Edit jadwal yang baru dibuat
    const eventCard = page.locator('article', { hasText: demoEventTitle }).first()
    await eventCard.getByRole('button', { name: 'Edit Lembar Berkelana' }).click()
    await pause(page, 900)
    await humanType(dialog.locator('input[placeholder*="Silent Reading"]'), editedEventTitle, 24)
    await pause(page, 800)
    await dialog.getByRole('button', { name: /Simpan Perubahan/i }).click()
    await pause(page, 1600)

    // 7. Tab Moderasi Ulasan
    await page.getByRole('button', { name: /Moderasi Ulasan/i }).click()
    await pause(page, 1200)
    await showCaption(
      page,
      'Moderasi Ulasan',
      'Meninjau daftar ulasan terbaru anggota dan menghapus ulasan jika melanggar pedoman.',
      1800
    )
    await smoothScroll(page, 320, 8, 120)
    await pause(page, 1000)
    await scrollToTop(page)

    // 8. Tab Kelola Anggota (Khusus Admin)
    await page.getByRole('button', { name: /Kelola Anggota/i }).click()
    await pause(page, 1200)
    await showCaption(
      page,
      'Manajemen Peran',
      'Khusus Admin: mengelola peran anggota (Member, Moderator, dan Admin) secara langsung.',
      2000
    )
    await smoothScroll(page, 300, 8, 120)
    await pause(page, 1200)
    await scrollToTop(page)

    // 9. Tutup di halaman Profil (/profile)
    await page.getByRole('link', { name: 'Rak Buku Saya' }).first().click()
    await waitForPageReady(page)
    await showCaption(
      page,
      'Profil Admin',
      'Halaman Rak Buku Saya & Profil: buku yang ditandai "Lagi Dibaca" langsung tersimpan di rak.',
      2200
    )
    await smoothScroll(page, 260, 8, 120)
    await pause(page, 1400)

    savedFile = await finalizeVideo(context, page, '01-admin-tutorial')
    console.log(`✅ Video Admin tersimpan: ${savedFile}`)
  } catch (err) {
    await context.close().catch(() => {})
    throw err
  } finally {
    await cleanupDemoData(browser, {
      roleKey: 'admin',
      bookTitle: '[DEMO] Catatan Senja',
      eventTitle: '[DEMO] Lembar Berkelana',
    })
  }
}

// ============================================================================
// Tutorial 2: MODERATOR
// ============================================================================

async function recordModeratorTutorial(browser) {
  const { email, password } = CREDENTIALS.moderator
  const demoBookTitle = '[DEMO] Surat dari Toko Buku Tua'
  const demoEventTitle = '[DEMO] Lembar Berkelana: Sesi Baca Sunyi Sore'

  const { context, page } = await createRecordedSession(browser)
  let savedFile = null

  try {
    console.log('🎬 Merekam 02-moderator-tutorial...')

    // 1. Login Moderator
    await loginAs(page, 'Moderator', email, password)

    // 2. Katalog Buku -> Tambah buku & filter
    await page.goto(`${BASE_URL}/books`, { waitUntil: 'domcontentloaded' })
    await waitForPageReady(page)
    await showCaption(
      page,
      'Moderator · Katalog',
      'Moderator dapat mengelola katalog buku komunitas dan menambahkan judul baru.',
      1700
    )

    await page.getByRole('button', { name: /Tambah Buku/i }).click()
    await pause(page, 800)
    await humanType(page.locator('#book-title'), demoBookTitle, 32)
    await humanType(page.locator('#book-author'), '[DEMO] Raka Mahendra', 32)
    await humanType(page.locator('#book-genre'), 'Esai & Memoar', 32)
    await pause(page, 800)
    await page.getByRole('button', { name: /Tambahkan ke Katalog/i }).click()
    await pause(page, 1700)

    // 3. Buka Detail Buku -> Atur status "Lagi Dibaca"
    await humanType(page.locator('input[type="search"]'), '[DEMO] Surat dari Toko', 35)
    await pause(page, 1100)
    await page.locator('a', { hasText: demoBookTitle }).first().click()
    await waitForPageReady(page)

    await showCaption(
      page,
      'Status Bacaan',
      'Menandai buku menjadi "Lagi Dibaca" agar muncul di feed Beranda dan Rak Buku Saya.',
      1500
    )
    await page.getByRole('button', { name: /Lagi Dibaca/i }).click()
    await pause(page, 1600)

    // 4. Panel Moderasi (/admin)
    await page.getByRole('link', { name: /Moderasi/i }).first().click()
    await waitForPageReady(page)
    await showCaption(
      page,
      'Panel Moderasi',
      'Moderator memiliki akses ke Kelola Buku, Moderasi Ulasan, dan Jadwal Lembar Berkelana.',
      1800
    )
    await pause(page, 1000)

    // 5. Kelola Jadwal Lembar Berkelana
    await page.getByRole('button', { name: /Jadwal.*Lembar Berkelana/i }).click()
    await pause(page, 1100)
    await showCaption(
      page,
      'Jadwal Lembar Berkelana',
      'Menambahkan agenda Lembar Berkelana terbaru untuk komunitas.',
      1500
    )

    await page.getByRole('button', { name: /Tambah.*Lembar Berkelana/i }).click()
    await pause(page, 900)
    const dialog = page.locator('[role="dialog"]')
    await humanType(dialog.locator('input[placeholder*="Silent Reading"]'), demoEventTitle, 28)
    await dialog.locator('input[type="datetime-local"]').fill(getFutureDatetimeLocal(14, 16, 0))
    await humanType(dialog.locator('input[placeholder*="Kafe Aksara"]'), '[DEMO] Taman Baca Kemang', 30)
    await humanType(
      dialog.locator('textarea'),
      '[DEMO] Membawa buku bacaan masing-masing dan berbagi kutipan favorit.',
      20
    )
    await pause(page, 900)
    await dialog.getByRole('button', { name: /Terbitkan Jadwal/i }).click()
    await pause(page, 1600)

    // 6. Moderasi Ulasan Anggota
    await page.getByRole('button', { name: /Moderasi Ulasan/i }).click()
    await pause(page, 1200)
    await showCaption(
      page,
      'Moderasi Ulasan',
      'Memantau ulasan terbaru dari anggota agar diskusi buku tetap hangat dan sehat.',
      1900
    )
    await smoothScroll(page, 320, 8, 120)
    await pause(page, 1000)
    await scrollToTop(page)

    // 7. Tutup di halaman Profil (/profile)
    await page.getByRole('link', { name: 'Rak Buku Saya' }).first().click()
    await waitForPageReady(page)
    await showCaption(
      page,
      'Profil Moderator',
      'Melihat rak bacaan pribadi dan pengaturan profil Moderator.',
      2200
    )
    await smoothScroll(page, 260, 8, 120)
    await pause(page, 1400)

    savedFile = await finalizeVideo(context, page, '02-moderator-tutorial')
    console.log(`✅ Video Moderator tersimpan: ${savedFile}`)
  } catch (err) {
    await context.close().catch(() => {})
    throw err
  } finally {
    await cleanupDemoData(browser, {
      roleKey: 'moderator',
      bookTitle: '[DEMO] Surat dari Toko',
      eventTitle: '[DEMO] Lembar Berkelana',
    })
  }
}

// ============================================================================
// Tutorial 3: MEMBER
// ============================================================================

async function recordMemberTutorial(browser) {
  const { email, password } = CREDENTIALS.member
  const demoReviewText =
    '[DEMO] Buku yang sangat hangat dan reflektif—cocok dibaca pelan ditemani teh sore.'
  let reviewedBookTitle = null

  const { context, page } = await createRecordedSession(browser)
  let savedFile = null

  try {
    console.log('🎬 Merekam 03-member-tutorial...')

    // 1. Login Member
    await loginAs(page, 'Member', email, password)

    // 2. Jelajahi Beranda
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' })
    await waitForPageReady(page)
    await showCaption(
      page,
      'Member · Beranda',
      'Menjelajahi Beranda: melihat jadwal Lembar Berkelana terdekat, buku yang sedang dibaca, dan ulasan terbaru.',
      2000
    )
    await smoothScroll(page, 650, 12, 120)
    await pause(page, 1200)
    await smoothScroll(page, 500, 10, 120)
    await pause(page, 1000)
    await scrollToTop(page)

    // 3. Buka Katalog Buku (/books)
    await page.getByRole('link', { name: 'Katalog Buku' }).first().click()
    await waitForPageReady(page)
    await showCaption(
      page,
      'Katalog Buku',
      'Menjelajahi Katalog Buku komunitas berdasarkan pencarian maupun filter genre.',
      1800
    )
    await smoothScroll(page, 360, 8, 120)
    await pause(page, 1000)
    await scrollToTop(page)

    // 4. Klik detail salah satu buku
    const firstBookCard = page.locator('a[href^="/books/"]').first()
    if ((await firstBookCard.count()) === 0) {
      throw new Error(
        'Katalog buku kosong. Tambahkan minimal 1 buku di katalog sebelum merekam tutorial Member.'
      )
    }

    reviewedBookTitle = (await firstBookCard.locator('h2').first().textContent())?.trim() || null
    await showCaption(
      page,
      'Detail Buku',
      `Membuka detail buku${reviewedBookTitle ? ` “${reviewedBookTitle}”` : ''} untuk membaca ulasan anggota.`,
      1400
    )
    await firstBookCard.click()
    await waitForPageReady(page)
    await pause(page, 1100)

    // 5. Tulis & kirim satu ulasan contoh [DEMO]
    await smoothScroll(page, 380, 8, 110)
    await showCaption(
      page,
      'Tulis Ulasan',
      'Memberikan rating bintang 5 dan menuliskan ulasan singkat sebagai contoh.',
      1500
    )

    await page.getByRole('button', { name: 'Beri rating 5 bintang' }).click()
    await pause(page, 600)
    await humanType(page.locator('#review-content'), demoReviewText, 26)
    await pause(page, 900)

    await page.getByRole('button', { name: /Terbitkan Ulasan|Simpan Perubahan Ulasan/i }).click()
    await pause(page, 1800)

    // Scroll singkat agar ulasan yang baru terbit terlihat
    await smoothScroll(page, 220, 6, 100)
    await pause(page, 1200)
    await scrollToTop(page)

    // 6. Lihat jadwal Lembar Berkelana di Beranda
    await page.getByRole('link', { name: 'Beranda' }).first().click()
    await waitForPageReady(page)
    await showCaption(
      page,
      'Lembar Berkelana',
      'Melihat kartu Jadwal Lembar Berkelana Berikutnya untuk mengetahui waktu, lokasi, dan pendaftaran.',
      2100
    )
    await pause(page, 1200)

    // 7. Buka halaman Profil (/profile)
    await page.getByRole('link', { name: 'Rak Buku Saya' }).first().click()
    await waitForPageReady(page)
    await showCaption(
      page,
      'Profil & Rak Buku',
      'Mengelola profil anggota, tautan Substack, serta rak bacaan TBR, Lagi Dibaca, dan Selesai.',
      2000
    )

    // Tunjukkan perpindahan tab rak singkat
    await page.getByRole('button', { name: /TBR/i }).click()
    await pause(page, 1100)
    await page.getByRole('button', { name: /Selesai/i }).click()
    await pause(page, 1100)
    await page.getByRole('button', { name: /Lagi Dibaca/i }).click()
    await pause(page, 1400)

    savedFile = await finalizeVideo(context, page, '03-member-tutorial')
    console.log(`✅ Video Member tersimpan: ${savedFile}`)
  } catch (err) {
    await context.close().catch(() => {})
    throw err
  } finally {
    await cleanupDemoData(browser, {
      roleKey: 'member',
      bookTitle: reviewedBookTitle,
      reviewMarker: '[DEMO] Buku yang sangat hangat',
    })
  }
}

// ============================================================================
// Entrypoint
// ============================================================================

async function main() {
  const arg = (process.argv[2] || 'all').toLowerCase()
  const allowed = ['all', 'admin', 'moderator', 'member']
  if (!allowed.includes(arg)) {
    console.error(`Argumen tidak dikenal: "${arg}". Gunakan: all | admin | moderator | member`)
    process.exit(1)
  }

  const targets = arg === 'all' ? ['admin', 'moderator', 'member'] : [arg]

  // Validate required env vars without hardcoding credentials
  const missingVars = []
  for (const roleKey of targets) {
    const cfg = CREDENTIALS[roleKey]
    if (!cfg.email) missingVars.push(cfg.envNames[0])
    if (!cfg.password) missingVars.push(cfg.envNames[1])
  }

  if (missingVars.length > 0) {
    console.error('❌ Environment variable kredensial belum lengkap:')
    for (const v of missingVars) console.error(`   - ${v}`)
    console.error(
      '\nSalin .env.tutorial.example menjadi .env.tutorial lalu isi kredensialnya, atau set via terminal sebelum menjalankan skrip.'
    )
    process.exit(1)
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true })
  console.log(`🌐 Target URL : ${BASE_URL}`)
  console.log(`🎥 Output dir : ${OUTPUT_DIR}`)
  console.log(
    `🎞️  Format     : ${hasFfmpeg() ? 'MP4 (otomatis via ffmpeg)' : 'WebM (bawaan Playwright; pasang ffmpeg jika ingin otomatis konversi ke MP4)'}`
  )

  const browser = await chromium.launch({
    headless: HEADLESS,
  })

  try {
    if (targets.includes('admin')) await recordAdminTutorial(browser)
    if (targets.includes('moderator')) await recordModeratorTutorial(browser)
    if (targets.includes('member')) await recordMemberTutorial(browser)
  } finally {
    await browser.close()
    fs.rmSync(TEMP_VIDEO_DIR, { recursive: true, force: true })
  }

  console.log('\n🎉 Semua proses perekaman tutorial selesai!')
}

main().catch((err) => {
  console.error('❌ Terjadi kesalahan saat merekam tutorial:', err)
  process.exit(1)
})
