# Cerebrum Quiz 🧠

Game quiz seru ala kuis live (pakai **kode PIN**) untuk menguji pemahaman tentang aplikasi **Cerebrum**.
Materi soal diambil dari [Product Knowledge Center — Team SEOBRUM](https://product-knowledge-center.netlify.app/).

## Cara main
1. **Host** buka website di laptop/proyektor → klik **🎤 Jadi Host** → pilih jumlah soal & waktu → **Buat Room**.
2. Layar host menampilkan **PIN 6 digit** + QR code.
3. **Pemain** buka website yang sama di HP → masukkan PIN (atau scan QR) → isi nama & pilih avatar.
4. Host klik **Mulai**. Game dibagi **3 sesi** (Pemanasan ×1, Kejar-kejaran ×1.5, Penentuan ×2 poin) jadi yang tertinggal masih bisa menyalip. Jawab secepat mungkin — makin cepat makin besar poinnya, jawab benar beruntun dapat bonus 🔥.
5. Setelah tiap soal muncul **papan peringkat** di layar host **dan di HP setiap peserta** beranimasi (naik ▲ / turun ▼ dan selisih poin), di akhir tiap sesi ada klasemen + Bintang Sesi ⭐, dan di akhir muncul podium juara 🥇🥈🥉.

Ada juga **🎯 Main Solo** untuk latihan sendiri tanpa PIN.

## Mode game
Saat klik **Jadi Host**, pilih salah satu:
- **🏆 Quiz Interaktif** — 4 sesi bertopik × 15 soal (bisa 5/10/15), tiap sesi soal baru & juara 1-2-3 sendiri, lalu juara umum:
  1. 🧠 Product Knowledge · 2. 🎓 UTBK · 3. 🏛️ CPNS · 4. 🔎 SEO. Soal diatur lewat field `cat` di `questions.js` (pk/utbk/cpns/seo).
- **🪢 Tim Squad: Tarik Tambang** — 2 tim (🔴 Merah vs 🔵 Biru) saling tarik tali di atas dua panggung. Pembagian tim:
  **🎲 Tag Time** (diacak & diseimbangkan sistem saat Mulai) atau **🙋 Choose by Own** (peserta memilih tim sendiri di ruang tunggu;
  yang belum memilih masuk tim yang lebih sedikit). Aturan:
  - Tali mulai di tengah; tarik **8 langkah** ke sisimu → tim lawan jatuh = menang.
  - Tenaga tim = **% anggota yang menjawab benar** (adil walau jumlah anggota beda). Tiap selisih **25%** = 1 langkah.
  - **⚡ Tarikan Kilat** +1 untuk tim penjawab benar tercepat; **🤝 Tarikan Serempak** +1 bila semua anggota tim benar.
  - Maksimal 3 langkah per soal. Soal habis → tim yang talinya di sisinya menang; tepat di tengah → **🔥 Sudden Death** (maks 5 soal tambahan).
  - Arena tarik tambang tampil juga di HP peserta (saat soal & hasil, dengan animasi tali bergeser dan penanda KAMU).
  - **🏅 MVP** tiap tim = tarikan terbanyak. Pemain yang keluar-masuk tetap di timnya; pemain telat masuk tim yang lebih sedikit.
- **🍯 Tantangan Dalgona** — tiap pemain dapat permen gula bercetak bentuk (⭐ ❤️ ⚪ 🔺 🌙 🍃) dan harus mengukirnya:
  - ✅ Benar = garis terukir +1 bagian; ⚡ 3 penjawab benar tercepat +1 bagian lagi. 8 bagian = permen **utuh** 🍯 → dapat permen baru.
  - ❌ Salah / tidak menjawab = permen **retak** 1. Retak ke-3 = **PECAH** 💥 (ukiran hilang, ganti permen baru).
  - 🔥 Benar 3× beruntun = 1 retakan tertambal. Pemain yang terputus tidak dihukum.
  - Peringkat: permen utuh terbanyak → ukiran sekarang → paling sedikit pecah. Host melihat semua permen; HP melihat permennya sendiri beranimasi (terukir/retak/pecah/lepas).
- **🏃 Kejar-Kejaran** (real-time, `chase.js`) — peserta menggerakkan karakternya di lapangan pakai **joystick HP** (atau panah/WASD):
  - 🎯 Pemburu (±1 tiap 4 pemain) mengejar 🏃 pelari. Tersentuh = **peran bertukar** (pemburu baru diam 2 detik, pemburu lama kebal 2,5 detik).
  - 🧠 Soal muncul terus di HP sambil lari: benar = +1 ⚡ energi (maks 3) & +50, salah = 🐌 melambat 2,5 detik, benar 3× beruntun = 🛡️ perisai 3 detik.
  - ⚡ Tombol LARI = ngebut 1,5 detik. Poin: pelari +10/detik, menangkap +150, ⭐ di lapangan +40. Durasi 60–180 detik, minimal 2 pemain.
  - Host = wasit (posisi dihitung di host, dikirim 5×/detik); input HP hanya dikirim saat arah berubah. Pemain telat/kembali langsung masuk sebagai pelari.
  - ⚖️ Fair play: tidak bisa tangkap balik 8 detik, menangkap orang yang sama lagi <30 detik = 0 poin (anti titip tangkap), diam 6 detik = 💤 poin bertahan berhenti,
    pemburu dapat +3/detik saat mengejar & makin cepat 🔥 (maks +35%) bila lama tak menangkap, jawaban <1,2 detik ditolak, pesan gerak dibatasi 15/detik.
    Banyak pemain: bintang ⭐ bertambah (maks 8), ikon mengecil otomatis, spawn menjauhi pemain lain, posisi "KAMU" tetap benar walau nama kembar.
- **🏎️ Balap Kilat** (`race.js`) — **tanpa menunggu**: tiap pemain dapat aliran soal sendiri. Benar = mobil maju 1 langkah & soal berikutnya langsung muncul,
  3× benar beruntun = 🔥 nitro (+1), salah = 🛠️ mesin mogok 2 detik. Lintasan 10–30 langkah, batas 2–5 menit; setelah juara 1 finis sisa waktu maks 30 detik.
  Anti curang: host menghitung posisi/poin, jawaban <0,8 detik ditolak, 1 jawaban per soal, banjir pesan dibatasi. Bisa puluhan pemain (lajur menyesuaikan).
- **💣 Bom Waktu** (`bomb.js`) — lempar bom real-time: pemegang bom harus **menjawab benar** lalu memilih teman yang dilempari bom
  (5 detik, lewat = acak). Sumbu rahasia & acak 16–32 detik; meledak = −1 nyawa (1–3 nyawa), nyawa habis = tersingkir.
  Pemain lain menjawab **soal perisai** (benar = kebal 9 detik). 1 bom tiap 6 pemain (maks 4). Tidak bisa lempar balik ke pelempar,
  jawaban <1 detik ditolak, salah = terkunci 2 detik. Bertahan paling akhir = juara. Minimal 3 pemain.
- **🎰 Taruhan Pintar** (`bet.js`) — topik soal diumumkan dulu, lalu peserta memasang taruhan dari saldo 1.000 koin
  (10% · 25% · 50% · ALL IN). Benar = +taruhan (+bonus cepat ≤25%), salah = −taruhan; ronde terakhir **RONDE FINAL ×2**.
  Bangkrut dapat dana darurat 300 koin (maks 2×). Akhir game menampilkan **kalibrasi** keyakinan (🧠 Jitu · 👍 Baik · 🙈 Nekat · 🐢 Terlalu ragu).
- **📖 Arena Baca** (`baca.js` + bank `bacaan.js`) — latihan pemahaman bacaan. Peserta membaca teks orisinal di HP
  (kecepatan baca dihitung dalam kata/menit), lalu langsung menjawab 4 soal: ide pokok, informasi tersurat, makna kata,
  simpulan, tujuan & judul — dengan tempo masing-masing. Host memilih jumlah teks, tema (6 tema), tingkat kesulitan, dan
  apakah teks ditutup saat menjawab (poin ×1,25). Pembahasan menandai **kutipan bukti** di teks; akhir game menampilkan
  profil membaca (terkuat / perlu dilatih + tips). Pokayoke: "selesai membaca" di atas 450 kata/menit ditolak, jawaban
  < 1,5 detik ditolak, bonus baca cepat hanya bila ≥3/4 benar. Bank: 30 teks × 4 soal = 120 soal; tambah teks baru di
  `bacaan.js` (jawaban benar ditulis pertama + kutipan bukti yang persis ada di teks).
- **🕵️ Editor Jeli** (`editor.js` + bank `editor-bank.js`) — latihan menyunting kalimat (PUEBI & KBBI). Tiap kalimat
  memuat tepat 1 kesalahan: peserta mengetuk kata yang salah di HP (+40), lalu memilih perbaikannya (+60, bonus cepat
  ≤30, combo 🔥 beruntun ≤+50). Tanpa menunggu: tiap pemain jalan dengan tempo sendiri dan urutan kalimat diacak per
  pemain. Materi: kata baku, huruf kapital, tanda baca, penulisan kata, kalimat efektif (80 kalimat). Host melihat
  papan balapan langsung; akhir game menampilkan "kalimat paling menjebak", rapor per materi & daftar kesalahan tiap
  peserta. Pokayoke: letak kesalahan tidak pernah dikirim ke HP sebelum menjawab, ketukan < 1 detik ditolak, sekali
  ketuk terkunci. Tambah kalimat di `editor-bank.js`: tandai bagian salah dengan `[ ]`, perbaikan `""` = dihapus.
- **🌐 Juragan Website** (`web.js`) — game strategi + quiz. Tiap peserta punya website. Tiap ronde: soal (benar = 3 ⚡
  +1 cepat +1 beruntun, salah = 1 ⚡) → event algoritma diumumkan (Core Update, Tren Viral, Serangan Spam, Mobile-First,
  Musim Kolaborasi, Diskon Iklan, Konten Segar, Pembersihan Iklan) → peserta membelanjakan energi: ✍️ Artikel, 🔧 Optimasi,
  🔗 Backlink, 📣 Iklan, 🛡️ Perisai, 🤝 Guest Post (saling pilih = bonus otoritas untuk keduanya) → trafik dihitung host.
  Ronde final ×2. Akhir game: podium, penghargaan (Raja Konten, Raja Backlink, Kolaborator Ulung, …) & grafik trafik.

### Ekosistem pemain & ikon
- **🪪 Profil pemain** (`profile.js`) — tersimpan di perangkat (localStorage `cq-prof-v1`). Semua mode memberi XP saat game
  selesai (ikut main, peringkat, juara/podium, game pertama hari ini, hari beruntun, prestasi khusus mode). Level 1–99 dengan
  gelar (Pemula → Legenda), 19 lencana, riwayat 15 game, mode favorit. Kartu "+XP / naik level / lencana baru" muncul
  otomatis di layar akhir HP; tombol Profil ada di ruang tunggu & beranda; level pemain tampil di lobby host.
  Pokayoke: tiap game punya ID (`gid`) sehingga XP tidak dobel, data divalidasi saat dibaca, level dari HP dibatasi di host.
- **🎨 Ikon SVG** (`icons.js`) — set ikon garis orisinal & seragam untuk kartu mode, ticker beranda, lencana & profil
  (`CQ_ICON(key)`, warna per mode `CQ_ICON_COLOR(key)`). Mode baru: tambahkan path di `icons.js` + id kartu di `profile.js`.
- Mode baru mendaftar lewat registry `window.CQ.modes[mode] = { name, start, join, msgs, msg, label }` (tanpa menambah kode di app.js).
- **✍️ Studio Artikel** (`artikel.js`, `artikel-cases.js`) — studi kasus penulisan dari **15 platform** (30 topik): peserta menulis **judul SEO, meta description,
  sub bab (H2), alt text gambar, atau paragraf pembuka 4 kalimat**. Host memilih platform tertentu atau 🎲 acak, jenis tugas (atau bergiliran), 3–8 sesi,
  dan tempo (⚡ cepat / ⏱️ normal / 🐢 santai). Waktu per tugas sesuai tingkat kesulitan (normal: judul 45 dtk, meta 60, sub bab 60, alt 60, paragraf 120).
  Waktu habis → tulisan yang sudah diketik **terkirim otomatis** (pop up di HP). Klasemen sementara tampil di HP setelah tiap pembahasan.
  Onboarding "Cara jawab" muncul di kisi-kisi ruang tunggu dan di layar pembuka sebelum sesi 1.
  Skor 0–100 **dinilai otomatis** dengan rubrik (panjang, keyword utama & turunan, CTA, angka/kata kuat, struktur, pertanyaan H2, objek gambar).
  Tiap sesi ada **pembahasan**: rincian skor + tips, contoh jawaban ideal (skor 90–100), 3 jawaban terbaik, dan kriteria yang paling sering terlewat.
  Anti curang: 1 kiriman per sesi, jawaban kembar dengan peserta lain ×0,5, menyalin soal ×0,3, asal ketik ×0,3, keyword stuffing ×0,7.
- **⚽ Piala Duo** (turnamen gugur, `duo.js`) — tim **2 orang diacak** otomatis (jumlah ganjil → 1 tim bertiga), tiap tim dapat bendera negara.
  - Bagan dua sisi ala turnamen: babak 16 besar → perempat final → semifinal → **final** di tengah + **perebutan juara 3**. Jumlah tim bukan pangkat 2 → ada *bye* (lolos otomatis).
  - Tiap babak 3/5/7 soal (10–20 detik). Poin pemain 100 + bonus cepat ≤50; poin tim = rata-rata anggota ×2. Seri → jumlah benar → lebih cepat → 🎲 adu penalti.
  - Tim kalah **tereliminasi**: anggotanya jadi penonton (tidak bisa menjawab) tapi tetap melihat bagan. Akhir: podium 🥇🥈🥉 + ⭐ pemain terbaik. Minimal 4 pemain.
  - Poka-yoke: tiap tombol/auto-lanjut hanya berlaku di fasenya (klik ganda tidak melompati soal), jawaban penonton ditolak host.
- **📚 Fitur belajar** (`study.js`, berlaku di semua mode):
  - 📥 **Rangkuman akhir** — setelah game selesai, HP peserta mendapat tombol *Lihat & unduh rangkuman*: semua soal yang keluar,
    jawaban benar, pembahasan, dan jawaban peserta sendiri (✅/❌). Host mendapat rangkuman + % peserta yang benar per soal.
    File diunduh sebagai HTML siap cetak / simpan PDF.
  - 📝 **Kisi-kisi otomatis di ruang tunggu** — setiap quiz/mode otomatis menampilkan kisi-kisi di pop-up HP peserta saat masuk lobby (dan lewat tombol 📝):
    hanya **arah materi** — topik, porsi (%), sebaran level, dan pokok bahasan (istilah yang diambil dari kalimat soal) — **tanpa soal, kunci jawaban, atau unduhan**.
    Host bisa melihat pratinjau & menambah pesan lewat tombol *📝 Kisi-kisi*. Ganti sumber soal → kisi-kisi ikut diperbarui.
  - 🎨 **Atur ruang tunggu** (host, di lobby) — 6 tema (Kafe, Taman, Pantai, Luar Angkasa, Kelas, Neon), pengumuman berjalan (≤80 huruf),
    item on/off & frekuensi, serta tombol *🎁 Hujan item*. Pengaturan tersimpan di perangkat host.
  - ⚔️ **Item senjata & seru-seruan di ruang tunggu** — peserta jalan ke item untuk mengambilnya (tas maks 3), lalu ketuk itemnya di HP:
    🍅 Tomat (lempar ke teman terdekat) · 🔨 Palu Jumbo (gepeng & terpental) · 🧊 Bom Es (beku 4 detik, tak bisa jalan) ·
    💣 Bom (meledak 1,5 detik, semua di sekitar terpental) · 🍌 Kulit Pisang (jebakan, yang lewat terpeleset) ·
    🎉 Konfeti (semua di sekitar ikut joget) · 🎈 Balon (melayang) · 🛡️ Perisai (tahan 1 serangan). Papan 🎯 Jagoan = serangan yang kena terbanyak.
    Host otoritatif: item, target terdekat, efek & status beku diputuskan host; slot divalidasi & ada jeda pakai. Tidak memengaruhi skor quiz.
    dengan quiz, kunci ditampilkan atau mode latihan (ketuk untuk lihat jawaban), plus pesan opsional. Bisa dikirim ke HP peserta
    (peserta yang masuk belakangan ikut menerima) atau diunduh sebagai file untuk dibagikan via WA.
- **🗺️ Balapan Peta** — maks 30 soal. Pemain berjalan di peta 30 petak. Sampai di 🏁 **belum langsung menang**: pemain di garis finish
  masih bisa diserang & dimundurkan selama waktu pakai skill; pemenang dikunci saat waktu skill habis (yang paling awal sampai & masih bertahan).
  Benar +1 petak · soal HOTS/sulit +1 · penjawab benar tercepat +1. Host **memilih peta**; tiap peta punya gambar, skill,
  cara dapat skill & petak spesial sendiri (`mapart.js`). Sebelum mulai, layar host & HP menjelaskan setiap skill + contohnya.
  | Peta | Cara dapat skill | Skill | Petak spesial |
  |---|---|---|---|
  | 🏙️ Kota Balap | 3 penjawab benar tercepat tiap soal | 🚦 Lampu Merah · 🚧 Palang Jalan · 🚓 Tilang (curi skill) · 🏎️ Nitro · 🚕 Salip! · 🛞 Ban Cadangan · 🧭 GPS | ➡️ +1 · ↩️ −1 · 🛑 STOP |
  | 🏴‍☠️ Pulau Harta Karun | berhenti di petak 💰 / benar HOTS | 💥 Meriam · 🐙 Kraken · 🦜 Beo Pencuri · 🌀 Pusaran Laut · ⛵ Angin Buritan · ⚓ Jangkar · 🔭 Teropong | 💰 harta · 🌀 −2 |
  | 🌋 Kepulauan Ajaib | lewati bendera 🚩 pulau / 2x beruntun | 🌋 Letusan (semua lawan −1) · 🌨️ Badai Salju · 🌊 Ombak · 🪨 Longsor · 🌸 Sakura · 🌈 Pelangi · 🐢 Cangkang · 🔮 Bola Ramal | 🚩 · 🔥 −1 · 🌈 +2 |
  | 🍵 Kebun Teh | kumpulkan 3 🍃 daun teh (benar +1, tercepat +1, HOTS +1, petak 🌿 +2) | 🍵 Teh Hangat (langkah 2×) · 🐛 Ulat Daun (sedot 2 petak) · 🌧️ Hujan Deras (lawan maks maju 1 selama 2 soal) · 👒 Caping Pantul (pantulkan serangan) · 🚂 Lori Teh (susul pemain di depan) · 🫖 Poci Ajaib (salin skill terakhir lawan) · 🌱 Tunas Teh (2 soal lagi maju 4) | 🌿 +2 daun · 🌫️ −1 · 🛤️ +2 |
  | 🦄 Start-Up Edutech | benar saat posisimu di separuh bawah klasemen (pendanaan untuk yang mengejar) / petak 🤝 Investor / benar HOTS | 🤝 Akuisisi (ambil 1 skill lawan, sisanya bubar) · 🐞 Bug Kiriman (benar berikutnya tidak maju) · 🔌 Server Down (3 teratas −1) · 🧑‍🏫 Mentor (salah tetap maju 1) · 🔄 Pivot (maju sebanyak lawan di depan, maks 4) · 💸 Seed Funding (maju 1 + skill acak) · 📜 Kontrak NDA (tahan serangan, penyerang dibekukan) | 🤝 Investor (skill) · 🐞 Bug Server (−2) · 📈 Viral (+2) · 😵 Burnout (beku 1 soal) |
  | 🚀 Galaksi Zathura | 3x beruntun / benar HOTS | ❄️ Freeze · 💣 Bom · 🕳️ Lubang Hitam · 🌀 Tukar Posisi · 🚀 Roket · ⭐ Bintang Jatuh · 🛡️ Perisai · 💡 Bocoran | 🌌 +2 · ☄️ −1 |
  Host bisa **mematikan skill tertentu** di pengaturan peta (semua mati = balapan murni). Di HP, ketuk slot skill untuk melihat
  penjelasan + contoh sebelum memakainya, dan tombol **📖 Semua skill** menampilkan panduan lengkap peta itu.
  Di papan peta HP ada **⚔️ Riwayat serangan**: siapa yang paling sering menyerangmu & siapa yang kamu serang.
  Tombol **💬 Chat** di HP mengirim emote/komentar yang muncul sebagai gelembung di layar host & semua HP.
  Soal HOTS bawaan didahului layar **clue** (`questions-hots.js`). Skill lawan terlihat di peta & daftar posisi.

- **✍️ Duel Penulis** — quiz penulisan artikel (34 soal di `writer.js`, pilih 10/15/20 soal) dengan skill.
  📖 **Onboarding "Cara main"**: kartu cara main di layar setelan host, layar boarding di awal game (lanjut otomatis 25 detik), dan overlay di HP peserta saat masuk lobby & saat game dimulai (tertutup otomatis begitu soal muncul).
  Skill didapat dari 3x benar beruntun atau benar ⭐ Soal Bintang (tiap soal ke-5); tas maks 3:
  ✌️ Poin Ganda · ✂️ Hapus 2 · 🧱 Writer's Block · 🧲 Magnet Poin (curi 100 + 50 × nomor soal) · 🛡️ Perisai ·
  🔥 Penjaga Streak · 💎 Bonus Kilat (+500) · 🖋️ Tinta Tumpah (tutup jawaban lawan) · 🏹 Panah Robin (curi dari #1) · 🔀 Tukar Skor.
- **🔎 SEO Squad** — quiz bergambar khusus Team SEO. 1 game = **45 soal** (3 sesi × 15):
  ✍️ Bikin Artikel · 🧰 Tools SEO · ⚙️ Teknis & Strategi. **Juara 1 tiap sesi dapat 🥭 Mango Sago**;
  pemenang lalu jadi penonton (tidak ikut menjawab) di sesi berikutnya, jadi 1 game selalu punya 3 pemenang berbeda. Poin dihitung per sesi.
  Setiap soal punya ilustrasi SVG; soal & gambar ada di `seo-quiz.js` (`window.SEO_QUESTIONS`, field `img`).

## Soal SEO Mastery
Pilihan **🔎 SEO Mastery** di layar pilih soal (Quiz Interaktif & Balapan Peta) berisi **420 soal SEO** (`questions-seo.js`, dimuat saat dibutuhkan):
- **8 topik** yang bisa dikombinasikan: ✍️ Penulisan Artikel · 🖥️ Website & Landing Page · ⚙️ SEO Technical · 🧰 Tools SEO · 🔗 SEO On-Page & Off-Page ·
  🔍 Riset Keyword · 📍 Local SEO · 🤖 AI Search & E-E-A-T (AI Overviews, GEO, konten AI, YMYL).
- **4 level**: 🟢 Easy · 🔵 Normal · 🟠 Hard · 🔴 Master (15 soal per topik per level untuk 5 topik awal, 10 untuk 3 topik baru).
- Poka-yoke saat menambah soal: format 6 kolom dicek, 4 opsi unik ≤140 karakter, tidak boleh duplikat dengan soal lama,
  lolos `validQ`, dan bias "jawaban benar = opsi terpanjang" diukur (saat ini ±8% untuk soal baru).
- Quiz Interaktif: tiap level yang dipilih menjadi 1 sesi berurutan (Easy ×1 → Normal ×1,25 → Hard ×1,5 → Master ×2).
- Balapan Peta: soal makin sulit seiring permainan; soal Hard/Master menjadi soal 🔥 HOTS.
- Setiap soal punya penjelasan, dan panjang pilihan jawaban diseimbangkan (jawaban terpanjang tidak selalu benar).

## Soal PT Cerebrum Edukanesia Nusantara
Pilihan **🧠 PT Cerebrum Edukanesia Nusantara** (`questions-corp.js`, 80 soal) dibuat dari penelusuran seluruh cerebrumcorp.id (beranda, About Us, halaman lowongan kerja, blog):
🏢 Profil & Sejarah · 🎯 Visi, Misi & Goals · 💎 Core Values IMPACT · 📱 Produk & 14 Aplikasi · 🤝 Budaya & Karier,
masing-masing 4 level (Easy, Normal, Hard, Master). Cara pilih topik & level sama dengan SEO Mastery.

## Soal Product Knowledge 15 Aplikasi
Pilihan **📦 Product Knowledge 15 Aplikasi** (`questions-pk15.js`, 321 soal) dibangun dari Product Knowledge Center + data produk:
1 topik per aplikasi (JadiASN, JadiPPPK, JadiPPG, JadiPrajurit, JadiPolisi, JadiSekdin, JadiBUMN, JagoTPA, JadiBeasiswa, Cerebrum,
JadiPCPM, TOEFL Academy, JadiOJK, PsikotesKerja.id, JagoUKP) + ✨ Fitur Bersama, masing-masing level Easy–Master
(fokus aplikasi, tes & penyelenggara, jumlah pengguna/soal, tahapan seleksi, fitur & manfaat).
**JagoUKP** diperbarui dari jagoukp.id (+25 soal: UKP PMK 55/2026 & BPPK, tingkat A/B/C, CAT online + proctoring, passing grade 60, paket tryout/latihan, cara beli); juga +25 di jenis 📦 Product Knowledge JagoUKP dan +6 di soal bawaan.
Poka-yoke generator: tepat 15 aplikasi, 4 opsi unik ≤140 karakter, pembahasan wajib, soal duplikat dibuang,
angka pengecoh tidak boleh setara (mis. "5 tahun" vs "5+ tahun"), jawaban benar = opsi terpanjang hanya ±19%.

## Soal per aplikasi
Setelah memilih **Quiz Interaktif** atau **Balapan Peta**, host memilih sumber soal: **soal bawaan** atau salah satu aplikasi
(Cerebrum, JadiASN, JadiPPPK, JadiBUMN, JadiSekdin, JadiOJK, JadiPCPM, JadiPrajurit, JagoTPA, TOEFL Academy, JagoUKP, JadiPPG, Psikotes Kerja),
lalu jenis soalnya (mis. UTBK-SNBT, TKA, SKD, 📦 Product Knowledge). Di Quiz Interaktif, tiap jenis soal menjadi 1 sesi.
Bank soal `questions-apps.js` (+ logo `assets/apps/`) dibangun otomatis dari ekspor Product Knowledge. Isinya **pengetahuan seleksi**,
bukan latihan soal ujian: tujuannya melatih pemahaman tim tentang tiap aplikasi dan tiap jenis seleksi.
- **Model seleksi**: jumlah tahap, urutan tahap (tahap ke-N, tahap setelah X), tahap online/offline, tahap yang BUKAN bagian seleksi.
- **Subtes yang diujikan**: subtes tiap tahap, subtes yang BUKAN bagian tahap itu, jumlah soal & waktu tiap subtes.
- **Syarat administrasi**: butir persyaratan/dokumen, batas usia, IPK minimal.
- **📦 Product Knowledge**: aplikasi untuk seleksi apa, penyelenggara, kategori seleksi.

### Pengaman soal (poka-yoke)
- Saat bank dibangun: tiap soal wajib 4 opsi unik, opsi ≤140 karakter, kunci jawaban ada di opsi, tanpa duplikat. Pengecoh syarat
  hanya diambil dari seleksi lain **berbeda kategori**, dan syarat umum (WNI, sehat, usia, ijazah, dll.) tidak pernah jadi pengecoh
  agar tidak ada soal dengan dua jawaban benar.
- Saat game dimulai: semua deck (Quiz, Peta, Tim Squad) dicek `safeDeck()` → soal rusak/duplikat dibuang; kalau tidak ada soal valid,
  game tidak dimulai dan host diminta memilih sumber lain. Tim Squad tidak bisa dimulai dengan kurang dari 2 pemain.

## Fitur di semua mode
- Ruang tunggu: tombol **👊 Pukul sekitar** / **🦵 Tendang sekitar** — sekali klik, semua pemain di dekatmu kena & **terpental** menjauh (tendangan jangkauannya lebih luas & lebih jauh). Ketuk teman → 👋 Sapa / 👊 Pukul / 🦵 Tendang / 🙌 Tos untuk satu orang. Tombol **emote**: 💃 Goyang, 🕺 Disko, 🤖 Robot, 🌀 Putar, 🦘 Lompat, 🌊 Ombak.
- Pop-up "menunggu pemain tersambung kembali" menampilkan **PIN room** agar pemain mudah masuk lagi.
- Balapan Peta: sidebar host menampilkan **daftar skill peta & keterangannya**.
- 🛋️ **Ruang tunggu interaktif**: setelah peserta klik "Oke, gas! 🚀", mereka masuk ruang tunggu bersama. Tap/klik lantai untuk
  menggerakkan karakter (jalan-jalan), tap karakter teman untuk menyapa (👋 muncul notifikasi di HP teman), dan kirim emote/sapaan cepat.
  Ketuk teman untuk memilih **👋 Sapa / 👊 Pukul (teman terpental + "Aduh!") / 🙌 Tos**, dan ketik **obrolan bebas** (maks 60 huruf,
  kata kasar disensor) yang muncul sebagai gelembung di atas karakter dan di log obrolan.
  Ruangan yang sama tampil di layar host. Gerakan dikirim lewat satu topik siaran (`/all`) agar ringan untuk banyak pemain.
- ⏩ **Lanjut otomatis**: penjelasan, papan peringkat/peta, dan pergantian sesi berlanjut sendiri dengan hitung mundur di tombol host
  (host tetap bisa klik lebih cepat atau tekan **⏸ Jeda**). Di Balapan Peta & Duel Penulis ada **waktu pakai skill 15 detik** sebelum
  soal berikutnya, dengan bilah hitung mundur di HP peserta.
- 📜 **Riwayat skill lawan**: di HP, tombol 🏆 punya tab **Riwayat skill** (siapa memakai skill apa ke siapa, di soal ke berapa).
  Tanda merah menunjukkan jumlah skill baru yang dipakai lawan; skill yang mengenai kamu disorot.
- 👥 **Siapa benar & salah**: setelah tiap soal, layar host & HP semua peserta menampilkan daftar pemain yang menjawab benar
  (urut tercepat), salah, tidak menjawab, atau dibekukan.
- 📶 **Tunggu pemain terputus**: kalau ada peserta terputus di tengah game, permainan otomatis dijeda (timer soal & lanjut otomatis berhenti,
  muncul layar "Menunggu … tersambung kembali" di host & HP). Begitu dia masuk lagi, game lanjut; host juga bisa pilih **Lanjut tanpa mereka**.
- 🔢 **Nomor soal** ("SOAL n / total") di layar host & HP, latar berbeda tiap soal, dan stiker meme lucu (orisinal) di setiap soal.
- 🔀 **Urutan pilihan A/B/C/D diacak berbeda untuk setiap peserta**; panjang pilihan diseimbangkan agar "jawaban terpanjang pasti benar" tidak berlaku.
- 🏆 **Papan peringkat di HP**: tombol Peringkat melayang (tersembunyi saat menjawab) + peringkat setelah tiap soal.
- 💥 **Animasi & suara skill**: pemakai, target, dan layar host melihat animasi saat skill dipakai.
- ⚡ **Tanpa waktu baca**: begitu soal muncul, jawaban langsung bisa dipilih (waktu baca bisa diaktifkan lagi lewat `READ_SECS` di app.js).
- 💡 **Penjelasan jawaban**: setelah waktu habis, layar host & HP menampilkan jawaban benar + penjelasan singkat (field `e` di bank soal).
- 🧑‍🎨 **Karakter kustom & interaktif** (`chars.js`): kepala (bentuk, kulit, wajah, rambut/topi), badan (baju, warna, pegangan), karakter unik, latar.
  Karakter berkedip, melambai saat diketuk, lompat saat benar, dan lesu saat salah.
- 🎵 **Musik latar** di setiap mode (lobby, selama quiz, lagu kemenangan di akhir; host & HP dengan volume lebih kecil, juga mode Solo), plus bunyi "tut-tut" di 5 detik terakhir dan "tuuut" saat waktu habis. Bisa dimatikan dengan tombol 🔊.

- 📌 **PIN room selalu terlihat** di pojok kiri atas layar host selama permainan (bukan hanya di lobby), agar peserta telat tetap bisa masuk.
- 🔄 **Login kembali**: peserta yang terputus/menutup browser cukup masukkan PIN + **nama yang sama** → skor, skill & posisi tetap tersimpan.
  Nama yang sedang dipakai pemain aktif tidak bisa diambil orang lain.

## Teknologi
- HTML + CSS + JavaScript murni (tanpa build).
- Koneksi realtime host ↔ pemain lewat broker MQTT publik di WebSocket aman port 443 (`wss://public.cloud.shiftr.io`, cadangan EMQX & HiveMQ) — `net.js` + `assets/mqtt.min.js` (mqtt.js, MIT). Jalan di data seluler maupun Wi-Fi kantor, **tidak butuh server/database**. Host berperan sebagai "server" — **tab host harus tetap terbuka** selama game.
- Bisa di-hosting statis (Vercel).

## Ubah / tambah soal
Edit `questions.js`. Format:
```js
{ q: "Pertanyaan?", a: ["Opsi A", "Opsi B", "Opsi C", "Opsi D"], c: 1, f: "Fun fact (opsional)" }
```
`c` = indeks jawaban benar (mulai dari 0). Untuk soal Benar/Salah cukup 2 opsi.

## Jalankan di komputer
Klik kanan `server/serve.ps1` → *Run with PowerShell*, lalu buka http://localhost:5510/
