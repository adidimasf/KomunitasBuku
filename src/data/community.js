/**
 * Konten statis halaman Beranda Solace & Chapter Club.
 * Pengurus dapat mengubah teks, daftar kegiatan, galeri, informasi kolaborasi,
 * dan FAQ langsung dari file ini tanpa menyentuh logika halaman.
 */

export const COMMUNITY_INFO = {
  name: 'Solace & Chapter Club',
  tagline: 'Read. Walk. Gather.',
  eyebrow: 'Komunitas Baca & Jalan Kota',
  heroHeadline:
    'Ruang tenang untuk membaca bersama, menyusuri kota, dan merayakan cerita.',
  heroDescription:
    'Dari buku yang sedang terbuka di meja malam hingga kopdar hangat di Lembar Berkelana akhir pekan—temukan teman baca, susun rak bukumu sendiri, dan bertukar ulasan tanpa tergesa.',
  instagramHandle: '@solaceandchapterclub',
  instagramUrl: 'https://instagram.com/solaceandchapterclub',
  snapshots: [
    {
      value: 'Jabodetabek',
      label: 'Kota Aktif',
      hint: 'Kafe lokal, museum & taman kota',
    },
    {
      value: '2× / Bulan',
      label: 'Ritme Kopdar',
      hint: 'Sesi akhir pekan yang santai',
    },
    {
      value: 'Gratis',
      label: 'Akses Terbuka',
      hint: 'Tanpa iuran keanggotaan',
    },
  ],
}

export const ABOUT_DATA = {
  eyebrow: 'Mengenal Komunitas',
  title: 'Tentang Solace & Chapter Club',
  lead: 'Solace & Chapter Club adalah komunitas baca mandiri yang mempertemukan pembaca lintas genre untuk menikmati jeda yang tenang sekaligus hangat.',
  story: [
    {
      label: 'Apa Kami',
      text: 'Ruang temu bagi pembaca kasual maupun kutu buku—menggabungkan sesi baca sunyi (silent reading), obrolan buku santai, dan jelajah sudut kota dalam satu ritme yang akrab.',
    },
    {
      label: 'Kapan Dimulai',
      text: 'Berawal dari keinginan sederhana mengumpulkan beberapa teman membaca di akhir pekan, kini tumbuh menjadi agenda rutin dwi-mingguan dan katalog ulasan bersama.',
    },
    {
      label: 'Kenapa Hadir',
      text: 'Membaca tak harus selalu sendirian, dan berkumpul tak harus selalu bising. Kami ingin menjaga ruang aman di mana semua orang bebas membaca dengan temponya masing-masing.',
    },
  ],
  differentiators: [
    {
      title: 'Bebas Bawa Buku Apa Saja',
      description:
        'Tidak ada kewajiban membaca satu judul yang sama. Fiksi, nonfiksi, komik, esai, hingga e-book semuanya disambut hangat.',
      accent: 'havelock',
    },
    {
      title: 'Baca, Lalu Jelajah Kota',
      description:
        'Selain duduk membaca di kafe pilihan, kami merangkai pertemuan dengan jalan kaki tematik, kunjungan museum, dan piknik taman.',
      accent: 'lavender',
    },
    {
      title: 'Ramah Introvert & Tanpa Tekanan',
      description:
        'Boleh menikmati sesi baca dalam diam, lalu bergabung dalam obrolan ringan sesuai kenyamananmu—tanpa target halaman atau kesan kaku.',
      accent: 'mustard',
    },
  ],
  taglineMeanings: [
    {
      word: 'Read',
      subtitle: 'Hadir Penuh di Tiap Lembar',
      description:
        'Meluangkan jeda sejenak dari layar dan kesibukan untuk menuntaskan bab demi bab buku pilihanmu sendiri.',
      icon: 'BookOpen',
      accent: 'havelock',
    },
    {
      word: 'Walk',
      subtitle: 'Menyusuri Ruang & Cerita Kota',
      description:
        'Berpindah dari kedai kopi lokal, toko buku independen, galeri seni, hingga taman kota sebagai latar pengalaman membaca.',
      icon: 'Footprints',
      accent: 'lavender',
    },
    {
      word: 'Gather',
      subtitle: 'Bertemu & Bertukar Kesan',
      description:
        'Menutup sesi dengan obrolan hangat, saling merekomendasikan bacaan, dan mendokumentasikan ulasan di ruang bersama.',
      icon: 'Users',
      accent: 'mustard',
    },
  ],
}

export const ACTIVITIES = [
  {
    id: 'lembar-berkelana',
    title: 'Lembar Berkelana',
    isBrandProgram: true,
    frequency: 'Agenda Utama',
    description:
      'Sesi baca sunyi (silent reading) yang berpindah dari satu kafe atau ruang kreatif ke ruang lain, ditutup obrolan santai seputar bacaan masing-masing.',
    icon: 'BookOpen',
    accent: 'mustard',
  },
  {
    id: 'baca-diskusi',
    title: 'Baca & Diskusi',
    isBrandProgram: false,
    frequency: 'Tematik',
    description:
      'Bincang hangat membahas tema cerita, kutipan berkesan, hingga rekomendasi buku lintas genre secara cair tanpa suasana seminar yang kaku.',
    icon: 'MessageCircle',
    accent: 'havelock',
  },
  {
    id: 'walking-tour-museum',
    title: 'Walking Tour & Museum',
    isBrandProgram: false,
    frequency: 'Bulanan',
    description:
      'Jalan kaki tematik menyusuri kawasan bersejarah, toko buku independen, galeri seni, dan museum sambil mengaitkannya dengan kisah dari buku.',
    icon: 'Footprints',
    accent: 'lavender',
  },
  {
    id: 'piknik-taman',
    title: 'Piknik Taman',
    isBrandProgram: false,
    frequency: 'Akhir Pekan',
    description:
      'Gelar tikar di ruang terbuka hijau, membaca ditemani angin sore, camilan ringan, dan percakapan santai bersama teman baca baru.',
    icon: 'Trees',
    accent: 'havelock',
  },
]

export const GALLERY_ITEMS = [
  {
    id: 'galeri-1',
    caption: 'Sesi baca sunyi pagi ditemani kopi hangat dan tumpukan novel favorit.',
    location: 'Kafe Lokal · Jakarta Selatan',
    tag: 'Lembar Berkelana',
    image_url: null,
    accent: 'mustard',
  },
  {
    id: 'galeri-2',
    caption: 'Berbagi kesan singkat setelah 45 menit membaca tanpa distraksi.',
    location: 'Ruang Kreatif · Jakarta Pusat',
    tag: 'Baca & Diskusi',
    image_url: null,
    accent: 'havelock',
  },
  {
    id: 'galeri-3',
    caption: 'Menyusuri ruang pamer dan sudut kota dalam rute jalan kaki tematik.',
    location: 'Kawasan Museum · Kota Tua',
    tag: 'Walking Tour',
    image_url: null,
    accent: 'lavender',
  },
  {
    id: 'galeri-4',
    caption: 'Gelar tikar sore hari, bertukar rekomendasi bacaan di bawah teduh pohon.',
    location: 'Taman Kota · Akhir Pekan',
    tag: 'Piknik Taman',
    image_url: null,
    accent: 'havelock',
  },
]

export const COLLAB_INFO = {
  eyebrow: 'Terbuka Untuk Kolaborasi',
  title: 'Ajak Solace & Chapter Club Singgah di Ruangmu',
  description:
    'Kami senang berkolaborasi dengan kafe lokal, penerbit & toko buku independen, galeri, maupun pengelola ruang publik untuk menghadirkan sesi baca dan bincang buku yang hangat.',
  partners: [
    'Kafe & Kedai Kopi Lokal',
    'Penerbit & Toko Buku Indie',
    'Ruang Publik, Museum & Galeri',
  ],
  benefits: [
    'Eksposur dokumentasi & rekap kegiatan di Instagram @solaceandchapterclub',
    'Ulasan ruang, katalog buku, dan esai reflektif anggota di Substack',
    'Kunjungan komunitas pembaca yang terkurasi, tertib, dan mendukung usaha lokal',
  ],
  email: 'solaceandchapters@gmail.com',
  emailSubject: 'Kolaborasi Solace & Chapter Club',
}

export const FAQ_ITEMS = [
  {
    id: 'faq-biaya',
    question: 'Apakah ada biaya untuk bergabung dan ikut kegiatan?',
    answer:
      'Keanggotaan Solace & Chapter Club dan partisipasi kopdar sepenuhnya gratis serta terbuka untuk umum. Jika sesi berlangsung di kafe atau museum, peserta cukup menanggung pesanan makanan/minuman atau tiket masuk masing-masing.',
  },
  {
    id: 'faq-buku',
    question: 'Apakah ada aturan buku tertentu yang wajib dibawa?',
    answer:
      'Tidak ada buku wajib. Kamu bebas membawa buku fisik, e-reader, komik, majalah, maupun buku yang sudah lama tertunda di rak. Di sini setiap orang membaca sesuai selera dan temponya sendiri.',
  },
  {
    id: 'faq-kopdar',
    question: 'Bagaimana cara ikut kopdar Lembar Berkelana?',
    answer:
      'Cukup cek bagian Kegiatan & Jadwal di halaman ini atau pantau pengumuman terbaru di Instagram @solaceandchapterclub. Kamu bisa langsung klik tombol RSVP setelah masuk akun (atau isi tautan pendaftaran bila tersedia) agar kami bisa menyiapkan kursi yang nyaman.',
  },
]
