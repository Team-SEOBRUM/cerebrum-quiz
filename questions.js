// Bank soal Cerebrum Quiz — set 5: 4 sesi bertopik (mode Quiz Interaktif) — semua soal berbahasa Indonesia
//   cat "pk"   = Sesi 1 · Product Knowledge   cat "utbk" = Sesi 2 · UTBK
//   cat "cpns" = Sesi 3 · CPNS                cat "seo"  = Sesi 4 · SEO
// Tiap sesi mengambil soal acak dari kategorinya. Mode Balapan Peta mengambil soal acak dari semua kategori.
// Sumber fakta Cerebrum/UTBK/CPNS: Product Knowledge Center — Team SEOBRUM (2026).
// Format: { cat, q: "pertanyaan", a: ["opsi1", ...], c: indexJawabanBenar, f: "fun fact (opsional)", e: "penjelasan jawaban benar" }

window.QUESTIONS = [
  // =================== SESI 1 · PRODUCT KNOWLEDGE (Cerebrum & ekosistem) ===================
  {
    cat: "pk",
    q: "PT Cerebrum Edukanesia Nusantara berdiri sejak tahun…",
    a: ["2018", "2012", "2021", "2015"],
    c: 0,
    f: "Perusahaan edutech Indonesia dengan rekam jejak sejak 2018.",
    e: "Cerebrum (PT Cerebrum Edukanesia Nusantara) berdiri tahun 2018 sebagai perusahaan edutech Indonesia, jadi sudah berpengalaman membantu persiapan seleksi."
  },
  {
    cat: "pk",
    q: "Cerebrum disebut telah mengakselerasi akses belajar bagi lebih dari … siswa.",
    a: ["3 juta", "300 ribu", "30 ribu", "30 juta"],
    c: 0,
    e: "Sejak berdiri, Cerebrum sudah menjangkau lebih dari 3 juta siswa di seluruh Indonesia lewat aplikasi bimbel online-nya."
  },
  {
    cat: "pk",
    q: "Siapa CEO PT Cerebrum Edukanesia Nusantara?",
    a: ["Aditya Pratama Ghifary", "Alif Hijriah Ramadhan", "Rizky Ananda Putra", "Dimas Prasetyo Wibowo"],
    c: 0,
    f: "Memimpin bersama founder Alif Hijriah.",
    e: "CEO Cerebrum adalah Aditya Pratama Ghifary, yang memimpin perusahaan bersama founder Alif Hijriah."
  },
  {
    cat: "pk",
    q: "Cerebrum menaungi sekitar berapa aplikasi bimbel online?",
    a: ["15", "5", "50", "150"],
    c: 0,
    e: "Cerebrum menaungi sekitar 15 aplikasi bimbel online — dari persiapan PTN, CPNS, TNI/Polri, BUMN, sampai beasiswa."
  },
  {
    cat: "pk",
    q: "Situs resmi perusahaan induk Cerebrum adalah…",
    a: ["cerebrumcorp.id", "cerebrum.go.id", "cerebrum.edu", "cerebrumapp.net"],
    c: 0,
    e: "cerebrumcorp.id adalah situs resmi perusahaan induk, tempat mengenal profil perusahaan dan ekosistem produknya."
  },
  {
    cat: "pk",
    q: "Lengkapi semangat Team SEOBRUM: From #MissionZEROPossible to…",
    a: ["#BeNumberONE", "#StayHome", "#JustDoIt", "#NeverGiveUp"],
    c: 0,
    e: "Semboyan Team SEOBRUM: dari #MissionZEROPossible menuju #BeNumberONE — mulai dari nol, targetnya jadi nomor satu."
  },
  {
    cat: "pk",
    q: "Platform di ekosistem Cerebrum untuk persiapan CPNS adalah…",
    a: ["JadiASN", "JadiBUMN", "JadiSekdin", "JadiOJK"],
    c: 0,
    e: "JadiASN adalah platform Cerebrum khusus persiapan seleksi ASN/CPNS, termasuk SKD (TWK, TIU, TKP) dan SKB."
  },
  {
    cat: "pk",
    q: "Persiapan rekrutmen TNI dilayani oleh…",
    a: ["JadiPrajurit", "JadiPolisiku", "JadiSekdinku", "JadiPCPMku"],
    c: 0,
    f: "Untuk Polri ada JadiPolisi.",
    e: "JadiPrajurit melayani persiapan rekrutmen TNI, sedangkan JadiPolisi untuk rekrutmen Polri."
  },
  {
    cat: "pk",
    q: "JadiPCPM menyiapkan peserta untuk seleksi PCPM di…",
    a: ["Bank Indonesia", "OJK", "Kementerian Keuangan", "BUMN"],
    c: 0,
    e: "PCPM adalah Pendidikan Calon Pegawai Muda milik Bank Indonesia, dan JadiPCPM menyiapkan peserta untuk seleksinya."
  },
  {
    cat: "pk",
    q: "JadiSekdin menyiapkan peserta untuk berapa instansi sekolah kedinasan?",
    a: ["9", "3", "15", "20"],
    c: 0,
    f: "Antara lain PKN STAN, IPDN, Polstat STIS, STMKG, STIN & Poltek SSN.",
    e: "JadiSekdin menyiapkan peserta untuk 9 sekolah kedinasan, seperti PKN STAN, IPDN, Polstat STIS, STMKG, STIN, dan Poltek SSN."
  },
  {
    cat: "pk",
    q: "Rekrutmen Bersama BUMN (RBB) disiapkan lewat platform…",
    a: ["JadiBUMN", "JadiASN", "JadiOJK", "JagoTPA"],
    c: 0,
    e: "Rekrutmen Bersama BUMN (RBB) disiapkan lewat JadiBUMN — materinya mengikuti tahapan tes RBB dari FHCI."
  },
  {
    cat: "pk",
    q: "JadiAffiliate dalam ekosistem Cerebrum adalah…",
    a: ["Program afiliasi produk Cerebrum", "Aplikasi bimbel khusus CPNS", "Kelas bahasa Inggris online", "Bank soal SNBT gratis"],
    c: 0,
    e: "JadiAffiliate bukan aplikasi belajar, melainkan program kemitraan: mitra mempromosikan produk Cerebrum dan mendapat komisi."
  },
  {
    cat: "pk",
    q: "Benar atau Salah: JadiNakes saat ini masih berupa aplikasi bimbel tenaga kesehatan.",
    a: ["Benar", "Salah"],
    c: 1,
    f: "JadiNakes kini menjadi situs web informasi kesehatan.",
    e: "Salah. JadiNakes sekarang berupa situs web informasi kesehatan, bukan lagi aplikasi bimbel."
  },
  {
    cat: "pk",
    q: "soalsnbt.com, soalcpnsterbaru.com & soalpppkterbaru.com berfungsi sebagai…",
    a: ["Situs bank soal pelengkap", "Situs pendaftaran resmi negara", "Akun media sosial Cerebrum", "Aplikasi kasir untuk toko"],
    c: 0,
    e: "Situs-situs itu adalah bank soal online yang melengkapi platform utamanya (Cerebrum, JadiASN, JadiPPPK)."
  },
  {
    cat: "pk",
    q: "Fitur Cerebrum yang membimbing belajar langkah demi langkah dari dasar sampai soal lanjut adalah…",
    a: ["Peta Belajar Terstruktur", "Live Class Mingguan Gratis", "Kalender Ujian Nasional", "Ranking Nasional Harian"],
    c: 0,
    e: "Peta Belajar Terstruktur menuntun belajar dari pengenalan materi, pemahaman konsep, sampai soal tingkat lanjut — jadi tidak bingung mulai dari mana."
  },
  {
    cat: "pk",
    q: "Tryout Cerebrum dirancang menyerupai ujian asli dengan sistem…",
    a: ["CAT dengan timer & nilai langsung", "Kertas & pensil di ruang kelas", "Lisan langsung dengan mentor", "Tanpa batas waktu pengerjaan"],
    c: 0,
    e: "Tryout Cerebrum memakai sistem CAT dengan timer otomatis dan penilaian real-time, supaya rasanya seperti ujian sungguhan."
  },
  {
    cat: "pk",
    q: "Latsol di Cerebrum adalah singkatan dari…",
    a: ["Latihan Soal (harian)", "Latihan Solusi Ujian", "Lanjutan Soal Harian", "Lapor Solusi Mingguan"],
    c: 0,
    e: "Latsol = Latihan Soal harian: soal singkat per materi yang bisa dikerjakan tiap hari agar belajar konsisten."
  },
  {
    cat: "pk",
    q: "Isi Pustaka Materi Cerebrum adalah video, PDF, e-book, dan…",
    a: ["Flashcard", "Game online", "Podcast musik", "Kuis TV"],
    c: 0,
    e: "Pustaka Materi berisi video, PDF, e-book, dan flashcard — flashcard membantu menghafal konsep & rumus penting dengan cepat."
  },
  {
    cat: "pk",
    q: "Live Class Cerebrum juga disebut…",
    a: ["Mentoring Interaktif", "Kelas Pasif Rekaman", "Webinar Tertutup Umum", "Kelas Offline Mingguan"],
    c: 0,
    f: "Bisa tanya langsung + ada rekaman kelas.",
    e: "Live Class disebut Mentoring Interaktif karena peserta bisa bertanya langsung ke mentor, dan ada rekamannya kalau berhalangan."
  },
  {
    cat: "pk",
    q: "Fitur untuk melihat posisimu dibanding peserta lain se-Indonesia adalah…",
    a: ["Ranking Nilai Nasional", "Tracking Belajar Harian", "Kalender Ujian Sekolah", "Flashcard Hafalan Materi"],
    c: 0,
    e: "Ranking Nilai Nasional menunjukkan posisimu dibanding peserta lain se-Indonesia, sehingga peluang lolos bisa diukur."
  },
  {
    cat: "pk",
    q: "Jadwal belajar, Live Class & Tryout dalam satu tampilan ada di fitur…",
    a: ["Kalender", "Latsol", "Materi", "Ranking"],
    c: 0,
    e: "Fitur Kalender menampilkan jadwal belajar, Live Class, dan Tryout dalam satu tampilan agar persiapan tetap teratur."
  },
  {
    cat: "pk",
    q: "Sistem resmi yang dirujuk kurikulum Program PPG di JadiPPG adalah…",
    a: ["SIMPKB", "SSCASN", "Portal SNPMB", "FHCI"],
    c: 0,
    e: "Kurikulum PPG merujuk ke SIMPKB (Sistem Informasi Manajemen Pengembangan Keprofesian Berkelanjutan), sistem resmi untuk guru."
  },
  {
    cat: "pk",
    q: "Platform di ekosistem Cerebrum untuk persiapan tes TOEFL adalah…",
    a: ["TOEFL Academy", "JadiBUMN", "JadiSekdin", "PsikotesKerja.id"],
    c: 0,
    e: "TOEFL Academy adalah platform ekosistem Cerebrum untuk persiapan tes bahasa Inggris TOEFL."
  },
  // =================== SESI 2 · UTBK / SNBT 2026 ===================
  {
    cat: "utbk",
    q: "UTBK SNBT 2026 terdiri dari dua kelompok tes, yaitu Tes Potensi Skolastik (TPS) dan…",
    a: ["Tes Literasi", "Tes Wawasan Kebangsaan", "Tes Kepribadian", "Tes Bakat Minat"],
    c: 0,
    f: "Literasi: Bahasa Indonesia, Bahasa Inggris & Penalaran Matematika.",
    e: "UTBK terdiri dari Tes Potensi Skolastik (TPS) dan Tes Literasi (Bahasa Indonesia, Bahasa Inggris, Penalaran Matematika)."
  },
  {
    cat: "utbk",
    q: "Subtes Pengetahuan Kuantitatif (PK) UTBK 2026 berisi…",
    a: ["20 soal dalam 20 menit", "30 soal dalam 30 menit", "20 soal dalam 42,5 menit", "15 soal dalam 15 menit"],
    c: 0,
    e: "Pengetahuan Kuantitatif berisi 20 soal dengan waktu 20 menit — rata-rata 1 menit per soal."
  },
  {
    cat: "utbk",
    q: "Berapa waktu pengerjaan subtes Pemahaman Bacaan dan Menulis (PBM)?",
    a: ["25 menit", "15 menit", "20 menit", "42,5 menit"],
    c: 0,
    f: "PBM: 20 soal dalam 25 menit.",
    e: "Pemahaman Bacaan dan Menulis (PBM) dikerjakan dalam 25 menit untuk 20 soal."
  },
  {
    cat: "utbk",
    q: "Literasi Bahasa Indonesia di UTBK 2026 terdiri dari berapa soal?",
    a: ["30 soal", "20 soal", "25 soal", "40 soal"],
    c: 0,
    f: "30 soal dalam 42,5 menit.",
    e: "Literasi Bahasa Indonesia punya 30 soal dengan waktu 42,5 menit, salah satu subtes terpanjang."
  },
  {
    cat: "utbk",
    q: "Penalaran Umum terbagi 3 komponen @10 soal: Penalaran Induktif, Penalaran Deduktif, dan…",
    a: ["Penalaran Kuantitatif", "Penalaran Figural Visual", "Penalaran Spasial Bangun", "Penalaran Verbal Bahasa"],
    c: 0,
    e: "Penalaran Umum punya 3 komponen @10 soal: induktif, deduktif, dan kuantitatif."
  },
  {
    cat: "utbk",
    q: "Silogisme, Modus Ponens & Modus Tollens termasuk komponen Penalaran…",
    a: ["Deduktif", "Induktif", "Kuantitatif", "Spasial"],
    c: 0,
    e: "Silogisme, modus ponens, dan modus tollens adalah cara menarik kesimpulan dari premis — itu ciri penalaran deduktif."
  },
  {
    cat: "utbk",
    q: "Materi \"Hukum KPTS\" dan teknik mengutip dipelajari di subtes…",
    a: ["Pemahaman Bacaan dan Menulis (PBM)", "Penalaran Matematika (PM)", "Pengetahuan Kuantitatif (PK)", "Literasi dalam Bahasa Inggris"],
    c: 0,
    e: "Hukum KPTS (aturan peluluhan huruf K, P, T, S) dan teknik mengutip termasuk materi menulis di subtes PBM."
  },
  {
    cat: "utbk",
    q: "Materi Algoritma (diagram alir) termasuk dalam subtes…",
    a: ["Pengetahuan Kuantitatif", "Literasi Bahasa Indonesia", "PPU", "PBM"],
    c: 0,
    e: "Algoritma/diagram alir termasuk materi Pengetahuan Kuantitatif, bersama bilangan, statistika, geometri, dan fungsi."
  },
  {
    cat: "utbk",
    q: "Peluang dan Kombinatorika diujikan pada subtes…",
    a: ["Penalaran Matematika", "Penalaran Umum", "PPU", "Literasi Bahasa Inggris"],
    c: 0,
    e: "Peluang dan kombinatorika diujikan di Penalaran Matematika, yang menguji matematika dalam konteks sehari-hari."
  },
  {
    cat: "utbk",
    q: "Tipe soal UTBK yang dipastikan ada di SEMUA subtes adalah…",
    a: ["Pilihan Ganda", "Majemuk Kompleks", "Isian Singkat", "Esai"],
    c: 0,
    e: "Pilihan ganda (5 opsi, A–E) pasti ada di semua subtes; tipe lain seperti majemuk kompleks hanya di subtes tertentu."
  },
  {
    cat: "utbk",
    q: "Soal Majemuk Kompleks di UTBK biasanya disajikan dalam bentuk…",
    a: ["Tabel pernyataan", "Gambar figural", "Rekaman audio", "Esai panjang"],
    c: 0,
    f: "Peserta bisa memilih lebih dari satu jawaban benar.",
    e: "Soal majemuk kompleks biasanya berbentuk tabel pernyataan, dan jawaban benarnya bisa lebih dari satu."
  },
  {
    cat: "utbk",
    q: "Benar atau Salah: Hasil UTBK 2026 bisa dipakai lagi untuk SNBT 2027.",
    a: ["Benar", "Salah"],
    c: 1,
    f: "Hasil UTBK 2026 hanya berlaku untuk SNBT & penerimaan PTN tahun 2026.",
    e: "Salah. Hasil UTBK 2026 hanya berlaku untuk SNBT dan penerimaan PTN tahun 2026 saja."
  },
  {
    cat: "utbk",
    q: "UTBK dirancang berbasis komputer agar penilaian…",
    a: ["Lebih objektif & seragam", "Bisa dikerjakan dari rumah", "Peserta tidak perlu belajar", "Hanya berlaku di kota besar"],
    c: 0,
    e: "Ujian berbasis komputer membuat penilaian lebih objektif, seragam di seluruh Indonesia, cepat, dan akurat."
  },
  {
    cat: "utbk",
    q: "Landasan hukum penyelenggaraan UTBK/SNBT adalah…",
    a: ["UU No. 20/2003 (Sisdiknas)", "UU No. 20 Tahun 2023 (ASN)", "UU No. 16 Tahun 2025 (BUMN)", "UU No. 34 Tahun 2004 (TNI)"],
    c: 0,
    e: "Penyelenggaraan UTBK/SNBT berlandaskan UU No. 20 Tahun 2003 tentang Sistem Pendidikan Nasional."
  },
  {
    cat: "utbk",
    q: "Jika peserta SNBT hanya memilih 2 program studi, ketentuannya…",
    a: ["Bebas memilih program apa pun", "Wajib 1 vokasi & 1 akademik", "Wajib 2 Diploma Tiga", "Tidak boleh memilih Sarjana"],
    c: 0,
    e: "Kalau hanya memilih 1–2 program studi, peserta bebas memilih program apa pun (Sarjana, D3, atau D4)."
  },
  {
    cat: "utbk",
    q: "Peserta SNBT berkebutuhan khusus tunanetra wajib mengunggah…",
    a: ["Surat Pernyataan Tuna Netra", "Portofolio seni dan desain", "Sertifikat TOEFL minimal 450", "Surat rekomendasi dari dosen"],
    c: 0,
    e: "Peserta tunanetra wajib mengunggah Surat Pernyataan Tuna Netra agar mendapat penyesuaian saat ujian."
  },
  {
    cat: "utbk",
    q: "Siswa kelas 12 yang belum punya ijazah saat UTBK harus membawa…",
    a: ["Surat keterangan kelas 12", "Fotokopi KTP orang tua", "Rapor kelas 10 semester 1", "Kartu pelajar yang masih aktif"],
    c: 0,
    f: "Lengkap dengan identitas, pas foto berwarna, tanda tangan kepala sekolah & cap sekolah.",
    e: "Siswa yang belum punya ijazah membawa surat keterangan kelas 12 dari sekolah, lengkap dengan identitas, pas foto, tanda tangan kepala sekolah, dan cap."
  },
  {
    cat: "utbk",
    q: "Di kelas Cerebrum, setelah guru menjelaskan materi, kegiatan berikutnya adalah…",
    a: ["Latihan & diskusi interaktif", "Salam sapa dan doa pembuka", "Perkenalan guru dan peserta", "Penyampaian agenda kelas"],
    c: 0,
    f: "Lalu tanya jawab, dan ditutup penugasan latihan soal di LMS.",
    e: "Alur kelas Cerebrum: guru menjelaskan materi → latihan & diskusi interaktif → tanya jawab → tugas latihan soal di LMS."
  },
  {
    cat: "utbk",
    q: "Evaluasi pengajar di program Cerebrum dilakukan melalui…",
    a: ["Kuesioner yang diisi peserta", "Ujian untuk guru", "Undian", "Jumlah like di media sosial"],
    c: 0,
    e: "Evaluasi pengajar dilakukan lewat kuesioner yang diisi peserta di akhir pembelajaran, untuk melihat kekuatan & kelemahan pengajar."
  },
  {
    cat: "utbk",
    q: "Peta Belajar Terstruktur Cerebrum membimbing belajar mulai dari…",
    a: ["Materi dasar sampai soal lanjut", "Langsung soal paling sulit dulu", "Tryout terus tanpa belajar materi", "Hanya menonton video rekaman"],
    c: 0,
    e: "Peta Belajar Terstruktur dimulai dari pengenalan materi, lalu pemahaman konsep, sampai soal tingkat lanjut."
  },
  {
    cat: "utbk",
    q: "Sistem ranking di Tryout Cerebrum membantu peserta mengetahui…",
    a: ["Peluang lolos dibanding peserta lain", "Jadwal libur sekolah tahun ini", "Rata-rata nilai rapor semester", "Perkiraan biaya kuliah per semester"],
    c: 0,
    e: "Sistem ranking membandingkan nilaimu dengan peserta lain, sehingga kamu bisa memperkirakan peluang lolos."
  },
  {
    cat: "utbk",
    q: "Selain dari nilai UTBK, sebagian PTN menyelenggarakan jalur masuk sendiri yang disebut…",
    a: ["Ujian Mandiri", "SKD CPNS", "Jalur SNBP", "Tes SKB"],
    c: 0,
    e: "Ujian Mandiri adalah jalur masuk yang diadakan masing-masing PTN; sebagian memakai nilai UTBK, sebagian membuat ujian sendiri."
  },
  {
    cat: "utbk",
    q: "Materi Sinonim, kata rumpang & makna kata termasuk subtes…",
    a: ["Pengetahuan dan Pemahaman Umum (PPU)", "Penalaran Matematika (PM)", "Pengetahuan Kuantitatif (PK)", "Penalaran Umum (PU) induktif"],
    c: 0,
    e: "Sinonim, kata rumpang, dan makna kata termasuk materi Pengetahuan dan Pemahaman Umum (PPU)."
  },
  {
    cat: "utbk",
    q: "Dalam subtes Literasi Bahasa Indonesia, peserta antara lain diminta…",
    a: ["Menilai koherensi argumen teks", "Menghitung integral dan turunan", "Menghafal tahun peristiwa sejarah", "Menerjemahkan teks bahasa Jepang"],
    c: 0,
    e: "Literasi Bahasa Indonesia menguji pemahaman bacaan, termasuk menilai apakah argumen dalam teks runtut dan masuk akal."
  },
  {
    cat: "utbk",
    q: "Penalaran Matematika menguji konsep matematika untuk masalah…",
    a: ["Kontekstual sehari-hari", "Teori murni tanpa konteks", "Fisika kuantum", "Akuntansi perusahaan"],
    c: 0,
    f: "Mis. aritmatika sosial: persentase, bunga, diskon, laba & rugi.",
    e: "Penalaran Matematika memakai soal kontekstual sehari-hari, misalnya diskon, bunga, atau laba-rugi."
  },
  {
    cat: "utbk",
    q: "Skimming, scanning, serta tone & attitude diujikan pada subtes UTBK…",
    a: ["Literasi Bahasa Inggris", "Pengetahuan Kuantitatif", "Penalaran Umum", "Penalaran Matematika"],
    c: 0,
    e: "Skimming, scanning, serta tone & attitude adalah keterampilan membaca teks bahasa Inggris — itu materi Literasi Bahasa Inggris."
  },
  {
    cat: "utbk",
    q: "UTBK adalah singkatan dari…",
    a: ["Ujian Tulis Berbasis Komputer", "Ujian Terpadu Bersama Kampus", "Uji Tingkat Bakat Kampus", "Ujian Teori Berbasis Kelas"],
    c: 0,
    e: "UTBK = Ujian Tulis Berbasis Komputer, bagian dari Seleksi Nasional Berdasarkan Tes (SNBT)."
  },
  // =================== SESI 3 · CPNS (JadiASN) ===================
  {
    cat: "cpns",
    q: "Dasar hukum Aparatur Sipil Negara (ASN) yang terbaru adalah…",
    a: ["UU No. 20 Tahun 2023", "UU No. 20 Tahun 2003", "UU No. 5 Tahun 2014", "UU No. 16 Tahun 2025"],
    c: 0,
    e: "Aturan ASN terbaru adalah UU No. 20 Tahun 2023 tentang Aparatur Sipil Negara."
  },
  {
    cat: "cpns",
    q: "Seleksi CASN mencakup dua jalur utama, yaitu…",
    a: ["PNS dan PPPK", "PNS dan BUMN", "TNI dan Polri", "PPPK dan Honorer"],
    c: 0,
    e: "Seleksi CASN punya dua jalur: PNS (pegawai tetap) dan PPPK (pegawai dengan perjanjian kerja)."
  },
  {
    cat: "cpns",
    q: "PPPK diangkat sebagai ASN berdasarkan…",
    a: ["Kontrak kerja berjangka waktu", "Status pegawai tetap seumur hidup", "Hasil undian nasional setiap tahun", "Rekomendasi kepala daerah saja"],
    c: 0,
    e: "PPPK diangkat berdasarkan perjanjian kerja untuk jangka waktu tertentu, sesuai kebutuhan instansi."
  },
  {
    cat: "cpns",
    q: "Benar atau Salah: Pelamar PPPK harus menjalani masa CPNS terlebih dahulu.",
    a: ["Benar", "Salah"],
    c: 1,
    f: "PPPK diangkat langsung berdasarkan kontrak kerja, tanpa masa CPNS.",
    e: "Salah. PPPK langsung diangkat lewat kontrak kerja tanpa masa CPNS — masa CPNS hanya untuk calon PNS."
  },
  {
    cat: "cpns",
    q: "Rentang usia pelamar CPNS umum adalah…",
    a: ["18–35 tahun", "17–30 tahun", "21–40 tahun", "18–45 tahun"],
    c: 0,
    e: "Pelamar CPNS umum harus berusia minimal 18 dan maksimal 35 tahun saat melamar."
  },
  {
    cat: "cpns",
    q: "Usia maksimal pelamar CPNS dosen/peneliti bergelar doktor adalah…",
    a: ["40 tahun", "35 tahun", "45 tahun", "50 tahun"],
    c: 0,
    e: "Untuk dosen/peneliti bergelar doktor (serta dokter spesialis), batas usia maksimalnya dilonggarkan menjadi 40 tahun."
  },
  {
    cat: "cpns",
    q: "Nilai ambang batas TWK (ketentuan umum) SKD CPNS adalah…",
    a: ["65", "80", "166", "75"],
    c: 0,
    e: "Ambang batas TWK untuk ketentuan umum adalah 65 — di bawah itu dinyatakan tidak lolos, walaupun total nilai tinggi."
  },
  {
    cat: "cpns",
    q: "Nilai ambang batas TIU (ketentuan umum) SKD CPNS adalah…",
    a: ["80", "65", "85", "60"],
    c: 0,
    e: "Ambang batas TIU ketentuan umum adalah 80."
  },
  {
    cat: "cpns",
    q: "Nilai ambang batas TKP (ketentuan umum) SKD CPNS adalah…",
    a: ["166", "150", "180", "126"],
    c: 0,
    e: "Ambang batas TKP ketentuan umum adalah 166."
  },
  {
    cat: "cpns",
    q: "Skor maksimal Tes Karakteristik Pribadi (TKP) adalah…",
    a: ["225", "175", "150", "250"],
    c: 0,
    f: "45 soal × maksimal 5 poin.",
    e: "TKP punya 45 soal dengan nilai maksimal 5 per soal, jadi skor tertingginya 45 × 5 = 225."
  },
  {
    cat: "cpns",
    q: "Pada TWK dan TIU, jawaban salah atau kosong bernilai…",
    a: ["0 poin", "−1 poin", "−5 poin", "1 poin"],
    c: 0,
    f: "Jawaban benar bernilai 5 poin.",
    e: "Di TWK dan TIU, jawaban salah atau kosong bernilai 0 (tidak dikurangi), sedangkan jawaban benar bernilai 5."
  },
  {
    cat: "cpns",
    q: "Setiap pilihan jawaban TKP bernilai…",
    a: ["Terendah 1, tertinggi 5", "Benar 5, salah tetap 0", "Selalu 3 untuk semua opsi", "Benar 4, salah dikurangi 1"],
    c: 0,
    e: "Di TKP tidak ada jawaban 'salah' — setiap pilihan bernilai 1 sampai 5, tergantung seberapa tepat sikapnya."
  },
  {
    cat: "cpns",
    q: "Waktu SKD untuk peserta disabilitas sensorik netra adalah…",
    a: ["130 menit", "100 menit", "120 menit", "150 menit"],
    c: 0,
    e: "Peserta disabilitas sensorik netra mendapat waktu 130 menit, lebih lama dari waktu umum 100 menit."
  },
  {
    cat: "cpns",
    q: "Urutan tahapan seleksi CPNS yang benar adalah…",
    a: ["Administrasi → SKD → SKB", "SKD → Administrasi → SKB", "SKB → SKD → Administrasi", "Administrasi → SKB → SKD"],
    c: 0,
    e: "Tahapannya: seleksi administrasi dulu, lalu SKD (kompetensi dasar), terakhir SKB (kompetensi bidang)."
  },
  {
    cat: "cpns",
    q: "Mana yang BUKAN termasuk bab Tes Wawasan Kebangsaan (TWK)?",
    a: ["Deret Angka", "Nasionalisme", "Bela Negara", "Pilar Negara"],
    c: 0,
    f: "5 bab TWK: Nasionalisme, Integritas, Bela Negara, Pilar Negara, Bahasa Negara.",
    e: "Deret angka adalah materi TIU (numerik). TWK berisi Nasionalisme, Integritas, Bela Negara, Pilar Negara, dan Bahasa Negara."
  },
  {
    cat: "cpns",
    q: "Deret angka & soal cerita jarak-kecepatan-waktu termasuk TIU kategori…",
    a: ["Numerik", "Verbal", "Figural", "Analitis"],
    c: 0,
    e: "Deret angka dan soal cerita jarak-kecepatan-waktu termasuk TIU kategori numerik (hitungan)."
  },
  {
    cat: "cpns",
    q: "Soal \"The Next Box\" dan Kotak 3×3 termasuk TIU kategori…",
    a: ["Figural", "Numerik", "Verbal", "Silogisme"],
    c: 0,
    e: "Soal 'The Next Box' dan kotak 3×3 memakai gambar/pola — itu TIU kategori figural."
  },
  {
    cat: "cpns",
    q: "Materi Anti Radikalisme dan Pelayanan Publik termasuk subtes…",
    a: ["TKP", "TWK", "TIU", "SKB"],
    c: 0,
    f: "Seluruh materi TKP mengacu pada nilai dasar ASN BerAKHLAK.",
    e: "Anti radikalisme dan pelayanan publik termasuk materi TKP, yang mengacu pada nilai dasar ASN BerAKHLAK."
  },
  {
    cat: "cpns",
    q: "Pedoman Computer Assisted Test (CAT) seleksi CASN diatur dalam…",
    a: ["Peraturan BKN No. 5 Tahun 2024", "Permendikbud No. 3 Tahun 2020", "UU No. 20 Tahun 2003", "Perpres No. 1 Tahun 2024"],
    c: 0,
    e: "Pedoman Computer Assisted Test (CAT) diatur dalam Peraturan BKN No. 5 Tahun 2024."
  },
  {
    cat: "cpns",
    q: "Mana yang BUKAN bentuk Seleksi Kompetensi Bidang (SKB) CPNS?",
    a: ["Tes UTBK", "Psikotes", "Tes praktik kerja", "Wawancara"],
    c: 0,
    e: "UTBK adalah ujian masuk PTN, bukan bagian seleksi CPNS. SKB bisa berupa psikotes, tes praktik kerja, wawancara, dll."
  },
  {
    cat: "cpns",
    q: "Pada instansi DAERAH, SKB tambahan TIDAK boleh berupa…",
    a: ["Tes wawancara", "Psikotes", "Tes praktik kerja", "Tes bahasa asing"],
    c: 0,
    e: "Di instansi daerah, SKB tambahan tidak boleh berupa tes wawancara."
  },
  {
    cat: "cpns",
    q: "Di instansi pusat, bobot tes wawancara (sebagai SKB tambahan) paling tinggi…",
    a: ["10% dari nilai SKB", "50% dari nilai SKB", "25% dari nilai SKB", "60% dari nilai SKB"],
    c: 0,
    e: "Di instansi pusat, jika wawancara dipakai sebagai SKB tambahan, bobotnya paling tinggi 10% dari nilai SKB."
  },
  {
    cat: "cpns",
    q: "Pelamar cumlaude & diaspora harus mencapai nilai kumulatif SKD minimal…",
    a: ["311", "286", "300", "350"],
    c: 0,
    f: "Plus nilai TIU minimal 85.",
    e: "Pelamar cumlaude & diaspora wajib mencapai nilai kumulatif SKD minimal 311 dan TIU minimal 85."
  },
  {
    cat: "cpns",
    q: "JadiASN dipercaya lebih dari … pengguna untuk persiapan seleksi ASN.",
    a: ["Satu juta", "Sepuluh ribu", "Seratus ribu", "Sepuluh juta"],
    c: 0,
    e: "JadiASN dipercaya lebih dari satu juta pengguna untuk mempersiapkan seleksi ASN."
  },
  {
    cat: "cpns",
    q: "Pembahasan soal JadiASN dilengkapi \"carcep\". Apa artinya?",
    a: ["Cara cepat", "Catatan cepat", "Cari cepat", "Cerdas cermat"],
    c: 0,
    f: "Plus konsep, kata kunci & pembahasan opsi yang salah.",
    e: "Carcep = cara cepat: trik mengerjakan soal lebih cepat, melengkapi pembahasan konsep dan kata kunci."
  },
  {
    cat: "cpns",
    q: "Pelamar CPNS tidak boleh pernah dipidana dengan ancaman penjara … atau lebih.",
    a: ["2 tahun", "6 bulan", "5 tahun", "10 tahun"],
    c: 0,
    e: "Pelamar tidak boleh pernah dipidana penjara karena tindak pidana dengan ancaman 2 tahun atau lebih."
  },
  {
    cat: "cpns",
    q: "Total jumlah soal SKD CPNS adalah…",
    a: ["110 soal", "100 soal", "90 soal", "150 soal"],
    c: 0,
    f: "TWK 30 + TIU 35 + TKP 45.",
    e: "SKD berisi 110 soal: TWK 30, TIU 35, dan TKP 45 soal, dikerjakan dalam 100 menit."
  },
  {
    cat: "cpns",
    q: "Satu jawaban benar pada subtes TIU bernilai…",
    a: ["5 poin", "1 poin", "3 poin", "10 poin"],
    c: 0,
    e: "Setiap jawaban benar di TIU (dan TWK) bernilai 5 poin; salah atau kosong bernilai 0."
  },
  // =================== SESI 4 · PENGETAHUAN SEO ===================
  {
    cat: "seo",
    q: "SEO adalah singkatan dari…",
    a: ["Search Engine Optimization", "Search Engine Operation", "Site Engine Optimization", "Search Easy Online"],
    c: 0,
    e: "SEO = Search Engine Optimization: cara mengoptimalkan website agar mudah ditemukan dan tampil tinggi di mesin pencari."
  },
  {
    cat: "seo",
    q: "Judul halaman yang tampil di hasil pencarian Google diatur lewat tag…",
    a: ["<title>", "<h6>", "<footer>", "<span>"],
    c: 0,
    f: "Sering disebut meta title / SEO title.",
    e: "Judul yang tampil di hasil pencarian diambil dari tag <title> (sering disebut SEO title / meta title)."
  },
  {
    cat: "seo",
    q: "Panjang meta description yang umum disarankan agar tidak terpotong di Google adalah sekitar…",
    a: ["150–160 karakter", "20–30 karakter", "500 karakter", "1.000 karakter"],
    c: 0,
    e: "Meta description sekitar 150–160 karakter supaya tidak terpotong dan tetap menarik untuk diklik."
  },
  {
    cat: "seo",
    q: "File yang memberi tahu crawler halaman mana yang boleh/tidak boleh di-crawl adalah…",
    a: ["robots.txt", "sitemap.xml", "index.html", "style.css"],
    c: 0,
    e: "robots.txt adalah file 'rambu lalu lintas' untuk crawler: bagian mana yang boleh dan tidak boleh di-crawl."
  },
  {
    cat: "seo",
    q: "File berisi daftar URL penting untuk membantu Google menemukan halaman disebut…",
    a: ["Sitemap XML", "robots.txt", ".htaccess", "favicon"],
    c: 0,
    e: "Sitemap XML berisi daftar URL penting agar Google lebih mudah menemukan semua halamanmu."
  },
  {
    cat: "seo",
    q: "Link dari website lain yang mengarah ke website kita disebut…",
    a: ["Backlink", "Internal link", "Broken link", "Anchor"],
    c: 0,
    e: "Backlink adalah link dari website lain ke website kita — seperti 'rekomendasi' yang menambah kepercayaan Google."
  },
  {
    cat: "seo",
    q: "Link antar-halaman di dalam satu website yang sama disebut…",
    a: ["Internal link", "Backlink", "Outbound link", "Redirect"],
    c: 0,
    e: "Internal link menghubungkan halaman di website yang sama, membantu pembaca dan Google menjelajah situs."
  },
  {
    cat: "seo",
    q: "Teks yang bisa diklik pada sebuah link disebut…",
    a: ["Anchor text", "Alt text gambar", "Meta tag title", "Slug URL"],
    c: 0,
    e: "Anchor text adalah teks yang bisa diklik pada link; teks yang deskriptif membantu Google memahami halaman tujuan."
  },
  {
    cat: "seo",
    q: "Teks alternatif yang menjelaskan isi gambar untuk mesin pencari disebut…",
    a: ["Alt text", "Anchor text", "Caption", "Title tag"],
    c: 0,
    e: "Alt text menjelaskan isi gambar untuk mesin pencari dan pembaca tunanetra (screen reader)."
  },
  {
    cat: "seo",
    q: "Kode status redirect PERMANEN yang meneruskan sinyal SEO ke URL baru adalah…",
    a: ["301", "302", "404", "500"],
    c: 0,
    e: "Redirect 301 artinya pindah permanen; nilai SEO halaman lama diteruskan ke URL baru."
  },
  {
    cat: "seo",
    q: "Tag untuk menandai versi utama dari halaman yang isinya mirip/duplikat adalah…",
    a: ["rel=\"canonical\"", "rel=\"nofollow\"", "noindex", "hreflang"],
    c: 0,
    e: "rel=\"canonical\" memberi tahu Google halaman mana versi utamanya, sehingga konten duplikat tidak saling bersaing."
  },
  {
    cat: "seo",
    q: "Agar sebuah halaman TIDAK muncul di hasil pencarian, gunakan meta robots…",
    a: ["noindex", "nofollow", "canonical", "index, follow"],
    c: 0,
    e: "Meta robots noindex membuat halaman tidak ditampilkan di hasil pencarian Google."
  },
  {
    cat: "seo",
    q: "Dalam E-E-A-T, huruf E pertama adalah…",
    a: ["Experience", "Engagement", "Efficiency", "Education"],
    c: 0,
    f: "Experience, Expertise, Authoritativeness, Trustworthiness.",
    e: "E-E-A-T = Experience, Expertise, Authoritativeness, Trustworthiness. Huruf E pertama adalah Experience (pengalaman)."
  },
  {
    cat: "seo",
    q: "Kata kunci panjang & spesifik dengan volume kecil tapi persaingan rendah disebut…",
    a: ["Long-tail keyword", "Head keyword umum", "Brand keyword utama", "Stop word bahasa"],
    c: 0,
    e: "Long-tail keyword lebih panjang & spesifik; volumenya kecil, tapi lebih mudah ranking dan niat pencarinya jelas."
  },
  {
    cat: "seo",
    q: "Tools GRATIS dari Google untuk memantau indexing & performa website di pencarian adalah…",
    a: ["Google Search Console", "Google Docs & Sheets", "Google Meet Premium", "Google Keep Notes"],
    c: 0,
    e: "Google Search Console gratis dan dipakai untuk memantau indexing, klik, tayangan, dan error website."
  },
  {
    cat: "seo",
    q: "Metrik Core Web Vitals yang mengukur kecepatan tampil konten terbesar adalah…",
    a: ["LCP", "CLS", "CTR", "DR"],
    c: 0,
    f: "Largest Contentful Paint.",
    e: "LCP (Largest Contentful Paint) mengukur seberapa cepat konten terbesar di halaman muncul."
  },
  {
    cat: "seo",
    q: "Metrik Core Web Vitals yang mengukur pergeseran tata letak (layout) halaman adalah…",
    a: ["CLS", "LCP", "INP", "TTL"],
    c: 0,
    f: "Cumulative Layout Shift.",
    e: "CLS (Cumulative Layout Shift) mengukur seberapa sering tampilan halaman 'loncat' atau bergeser saat dimuat."
  },
  {
    cat: "seo",
    q: "Sejak 2024, metrik Core Web Vitals INP menggantikan…",
    a: ["FID", "LCP", "CLS", "TTFB"],
    c: 0,
    f: "INP = Interaction to Next Paint.",
    e: "Sejak Maret 2024, INP (Interaction to Next Paint) menggantikan FID untuk mengukur responsivitas halaman."
  },
  {
    cat: "seo",
    q: "Google mengindeks website terutama berdasarkan versi…",
    a: ["Mobile", "Desktop", "Cetak (print)", "AMP saja"],
    c: 0,
    f: "Dikenal sebagai mobile-first indexing.",
    e: "Google memakai mobile-first indexing: versi HP dari website yang terutama dinilai dan diindeks."
  },
  {
    cat: "seo",
    q: "Pencarian \"beli laptop murah promo\" termasuk search intent…",
    a: ["Transaksional", "Informasional", "Navigasional", "Komersial investigasi"],
    c: 0,
    e: "Kata 'beli' dan 'promo' menunjukkan orang siap membeli — itu search intent transaksional."
  },
  {
    cat: "seo",
    q: "Kode terstruktur yang membantu tampil sebagai rich result (bintang ulasan, FAQ, dll.) disebut…",
    a: ["Schema markup", "Inline CSS style", "Meta keywords tag", "Cookie browser"],
    c: 0,
    e: "Schema markup (structured data) membantu Google memahami konten dan bisa memunculkan rich result seperti bintang ulasan."
  },
  {
    cat: "seo",
    q: "Kotak jawaban ringkas yang tampil di atas hasil organik Google disebut…",
    a: ["Featured snippet", "Breadcrumb menu", "Footer halaman", "Pop-up promosi"],
    c: 0,
    e: "Featured snippet adalah kotak jawaban ringkas di atas hasil organik — posisi yang sangat menarik klik."
  },
  {
    cat: "seo",
    q: "Mengulang-ulang kata kunci secara berlebihan agar ranking naik disebut…",
    a: ["Keyword stuffing", "Keyword research", "Keyword mapping", "Link building"],
    c: 0,
    f: "Praktik buruk yang bisa merugikan ranking.",
    e: "Keyword stuffing = menjejalkan keyword berlebihan. Ini praktik buruk yang membuat artikel tidak enak dibaca dan bisa merugikan ranking."
  },
  {
    cat: "seo",
    q: "Bagian URL setelah nama domain yang mendeskripsikan isi halaman disebut…",
    a: ["Slug", "Anchor", "Hostname", "Protocol"],
    c: 0,
    f: "Contoh: cerebrum.id/blog/tips-utbk → \"tips-utbk\".",
    e: "Slug adalah bagian URL setelah domain, mis. 'tips-utbk' di cerebrum.id/blog/tips-utbk. Sebaiknya pendek dan memuat keyword."
  },
  {
    cat: "seo",
    q: "Upaya SEO di luar website (backlink, mention, PR) disebut…",
    a: ["Off-page SEO", "On-page SEO", "Technical SEO", "Local SEO"],
    c: 0,
    e: "Off-page SEO adalah usaha di luar website, seperti mendapatkan backlink, mention, dan PR."
  },
  {
    cat: "seo",
    q: "Persentase orang yang mengklik hasil pencarian dibanding jumlah tayangan disebut…",
    a: ["CTR", "CPC", "DR", "LCP"],
    c: 0,
    f: "Click-Through Rate.",
    e: "CTR (Click-Through Rate) = klik ÷ tayangan. Misalnya 10 klik dari 100 tayangan = CTR 10%."
  },
  {
    cat: "seo",
    q: "Metrik Ahrefs yang menunjukkan kekuatan profil backlink sebuah domain adalah…",
    a: ["Domain Rating (DR)", "Page Speed Score", "Bounce Rate Situs", "Core Web Vitals"],
    c: 0,
    e: "Domain Rating (DR) di Ahrefs (skala 0–100) menunjukkan kekuatan profil backlink sebuah domain."
  },
  {
    cat: "seo",
    q: "SERP adalah singkatan dari…",
    a: ["Search Engine Results Page", "Search Engine Ranking Process", "Site Entry Response Page", "Search Engine Reach Plan"],
    c: 0,
    e: "SERP = Search Engine Results Page, yaitu halaman hasil pencarian yang muncul setelah kita mengetik keyword."
  },
  {
    cat: "seo",
    q: "Kode status HTTP yang berarti halaman tidak ditemukan adalah…",
    a: ["404", "301", "200", "503"],
    c: 0,
    e: "Kode 404 berarti halaman tidak ditemukan. Halaman yang dipindah sebaiknya di-redirect 301 agar tidak 404."
  }
];
/* Product Knowledge: JagoUKP (sumber jagoukp.id, Des 2026) */
window.QUESTIONS.push({"cat":"pk","q":"JagoUKP adalah bimbel online untuk persiapan…","a":["Uji Kompetensi Perpajakan (UKP) A, B, C","Ujian Kenaikan Pangkat PNS golongan III","Seleksi CPNS Ditjen Pajak & Bea Cukai","Ujian Akuntan Publik (CPA) tingkat dasar"],"c":0,"e":"Sumber: jagoukp.id. JagoUKP adalah bimbel online persiapan Uji Kompetensi Perpajakan (UKP) tingkat A, B, dan C: materi, latihan soal, dan tryout."},
  {"cat":"pk","q":"Kode promo yang tertera di website JagoUKP adalah…","a":["BIMBELUKP","JAGOPAJAK","UKPHEMAT","CEREBRUM15"],"c":0,"e":"Sumber: jagoukp.id. Kode promo BIMBELUKP dimasukkan di halaman pembayaran aplikasi JagoUKP agar harga paket lebih hemat."},
  {"cat":"pk","q":"JagoUKP berada di bawah perusahaan…","a":["PT Cerebrum Edukanesia Nusantara","PT Pajak Cerdas Indonesia","BPPK Kementerian Keuangan","Ikatan Konsultan Pajak Indonesia"],"c":0,"e":"Sumber: jagoukp.id. Footer jagoukp.id: © 2026 JagoUKP, PT Cerebrum Edukanesia Nusantara."},
  {"cat":"pk","q":"Setiap paket tryout UKP di JagoUKP berisi…","a":["100 soal dengan batas waktu","30 soal tanpa batas waktu","50 soal esai","200 soal per tingkat"],"c":0,"e":"Sumber: jagoukp.id. Tiap paket tryout berisi 100 soal dengan batas waktu agar terbiasa dengan sistem ujian sebelum hari H."},
  {"cat":"pk","q":"Peserta yang lulus UKP memperoleh…","a":["Surat Keterangan Kompetensi (SKK)","Izin praktik konsultan pajak resmi","NPWP khusus untuk konsultan","Ijazah D3 Perpajakan dari BPPK"],"c":0,"e":"Sumber: jagoukp.id. Peserta yang lulus memperoleh Surat Keterangan Kompetensi (SKK) sesuai tingkat ujiannya."},
  {"cat":"pk","q":"Apakah JagoUKP penyelenggara ujian UKP?","a":["Bukan, JagoUKP layanan bimbel","Ya, bersama BPPK Kementerian Keuangan","Ya, khusus untuk tingkat A saja","Ya, sekaligus menerbitkan SKK"],"c":0,"e":"Sumber: jagoukp.id. JagoUKP adalah layanan bimbingan belajar; ujian & sertifikat mengikuti ketentuan penyelenggara resmi."});
