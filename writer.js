/* Cerebrum Quiz — mode "Duel Penulis": quiz penulisan artikel + skill.
 * Quiz berpoin (mesin sesi app.js, 1 sesi) dengan skill yang didapat dari 3x benar beruntun
 * atau benar di "⭐ Soal Bintang" (tiap soal ke-5). Tas maksimal 3 skill:
 *   ✌️ Poin Ganda · ✂️ Hapus 2 · 🧱 Writer's Block · 🧲 Magnet Poin (curi 100+50×nomor soal) · 🛡️ Perisai
 *   🔥 Penjaga Streak · 💎 Bonus Kilat · 🖋️ Tinta Tumpah · 🏹 Panah Robin (curi dari #1) · 🔀 Tukar Skor
 */
(() => {
  "use strict";
  const C = window.CQ;
  if (!C) return;
  const { Host, Player, esc, avHtml, Sfx, toast, shuffle, settingsCard, setSessions, readThenCountdown, answerButtons, render, fx } = C;

  const MAX_INV = 3, STAR_EVERY = 5, BONUS = 500;
  // Poin yang bisa dicuri makin besar seiring jalannya soal: soal 1 = 150, soal 5 = 350, soal 15 = 850 …
  const stealAt = (qi) => 100 + 50 * (Math.max(0, qi) + 1);
  const robinAt = (qi) => Math.round(stealAt(qi) * 1.5 / 10) * 10;
  // target: "pick" = pilih lawan, "auto" = otomatis (pemimpin / pemain di atasmu), false = untuk diri sendiri
  const SK = {
    dbl: { icon: "✌️", name: "Poin Ganda", desc: "Jawaban benar berikutnya dapat poin 2×", target: false, w: 14 },
    cut: { icon: "✂️", name: "Hapus 2", desc: "2 jawaban salah dihapus di soal berikutnya", target: false, w: 13 },
    block: { icon: "🧱", name: "Writer's Block", desc: "Lawan tidak bisa menjawab soal berikutnya", target: "pick", w: 12 },
    magnet: { icon: "🧲", name: "Magnet Poin", desc: "Curi poin lawan — makin besar di soal berikutnya", target: "pick", w: 12 },
    shield: { icon: "🛡️", name: "Perisai", desc: "Menahan 1 serangan lawan", target: false, w: 10 },
    streak: { icon: "🔥", name: "Penjaga Streak", desc: "Salah 1x tidak memutus beruntunmu", target: false, w: 10 },
    bonus: { icon: "💎", name: "Bonus Kilat", desc: `+${BONUS} poin di jawaban benar berikutnya`, target: false, w: 11 },
    ink: { icon: "🖋️", name: "Tinta Tumpah", desc: "Jawaban lawan tertutup tinta di soal berikutnya", target: "pick", w: 10 },
    robin: { icon: "🏹", name: "Panah Robin", desc: "Curi poin besar dari pemain #1", target: "auto", w: 5 },
    swap: { icon: "🔀", name: "Tukar Skor", desc: "Tukar skor dengan pemain tepat di atasmu", target: "auto", w: 3 },
  };

  const randSkill = () => { let r = Math.random() * Object.values(SK).reduce((a, s) => a + s.w, 0); for (const [k, s] of Object.entries(SK)) if ((r -= s.w) < 0) return k; return "dbl"; };

  // =========================================================
  //  BANK SOAL: penulisan artikel (semua dengan penjelasan)
  // =========================================================
  window.WRITER_QUESTIONS = [
    { img: { t: "doc", h: "cta" }, q: "Bagian penutup artikel yang ditandai sebaiknya berisi…", a: ["Ringkasan & ajakan bertindak (CTA)", "Materi baru yang belum dibahas", "Daftar semua keyword yang dipakai", "Dibiarkan kosong tanpa isi apa pun"], c: 0, e: "Penutup merangkum inti artikel lalu mengajak pembaca bertindak, misalnya coba tryout gratis. Jangan membuka topik baru di penutup." },
    { q: "Kalimat pembuka (hook) yang paling efektif adalah…", a: ["Fakta atau pertanyaan yang relevan", "Salam panjang & perkenalan penulis", "Definisi kamus yang kaku dan formal", "Daftar keyword yang diulang-ulang"], c: 0, e: "Hook yang baik langsung menyentuh masalah pembaca, misalnya \"Tinggal 30 hari lagi menuju SKD?\". Pembaca jadi penasaran dan lanjut membaca." },
    { q: "Rumus 5W1H dalam menulis adalah What, Who, When, Where, Why, dan…", a: ["How", "Which", "Whose", "Whom"], c: 0, e: "5W1H = apa, siapa, kapan, di mana, mengapa, dan bagaimana (How). Rumus ini memastikan informasi penting tidak terlewat." },
    { q: "Struktur \"piramida terbalik\" berarti informasi…", a: ["Paling penting ditulis di awal", "Paling penting ditulis di akhir", "Disusun acak", "Disusun dari yang paling lucu"], c: 0, e: "Piramida terbalik menaruh inti informasi di awal, lalu detail pendukung. Pembaca yang hanya membaca sekilas tetap dapat poin utamanya." },
    { q: "Mana kalimat yang BENAR (tidak berlebihan/pleonasme)?", a: ["Para siswa mengikuti tryout.", "Para siswa-siswa mengikuti tryout.", "Para siswa-siswi semua mengikuti tryout.", "Banyak siswa-siswa mengikuti tryout."], c: 0, e: "\"Para\" sudah bermakna jamak, jadi tidak perlu diulang menjadi \"siswa-siswa\". Cukup \"para siswa\"." },
    { q: "Ungkapan \"agar supaya\" dan \"sangat … sekali\" termasuk kesalahan…", a: ["Pleonasme", "Ambiguitas makna", "Salah ketik (typo)", "Kalimat pasif"], c: 0, e: "Pleonasme adalah pemakaian kata yang maknanya sama secara berlebihan. Pilih salah satu saja: \"agar\" atau \"supaya\", \"sangat\" atau \"sekali\"." },
    { q: "Penulisan \"di\" yang BENAR terdapat pada…", a: ["Soal itu dibahas di kelas.", "Soal itu di bahas dikelas.", "Soal itu dibahas dikelas.", "Soal itu di bahas di kelas."], c: 0, e: "\"di\" sebagai kata depan (tempat) ditulis terpisah: \"di kelas\". \"di-\" sebagai awalan kata kerja ditulis serangkai: \"dibahas\"." },
    { q: "Manakah kata yang BAKU?", a: ["Praktik", "Praktek", "Resiko", "Jadual"], c: 0, e: "Bentuk baku menurut KBBI: praktik, risiko, dan jadwal. Penulisan yang tepat membuat artikel terlihat profesional dan tepercaya." },
    { q: "Penulisan nama bulan yang benar dalam kalimat adalah…", a: ["Pendaftaran dibuka pada bulan Agustus.", "Pendaftaran dibuka pada Bulan agustus.", "Pendaftaran dibuka pada bulan agustus.", "Pendaftaran dibuka pada BULAN Agustus."], c: 0, e: "Nama bulan, hari, dan hari raya diawali huruf kapital (Agustus, Senin), sedangkan kata \"bulan\" atau \"hari\" sebelumnya ditulis kecil." },
    { q: "Tanda koma yang tepat ada pada kalimat…", a: ["Soalnya sulit, tetapi Rani tetap tenang.", "Soalnya sulit tetapi, Rani tetap tenang.", "Soalnya, sulit tetapi Rani tetap tenang.", "Soalnya sulit tetapi Rani, tetap tenang."], c: 0, e: "Koma dipakai sebelum kata penghubung pertentangan seperti \"tetapi\", \"melainkan\", dan \"sedangkan\"." },
    { q: "Judul artikel yang paling baik adalah…", a: ["7 Tips Lolos SKD CPNS 2026", "Artikel Tentang CPNS Terbaru", "WAJIB BACA!!! RAHASIA CPNS!!!", "Tips dan Trik Seputar Ujian"], c: 0, e: "Judul yang baik itu jelas, memuat keyword, menjanjikan manfaat, dan jujur. Angka (\"7 Tips\") juga membuat judul lebih menarik diklik." },
    { q: "Judul \"clickbait\" yang tidak sesuai isi berdampak…", a: ["Pembaca kecewa, kepercayaan turun", "Ranking artikel pasti langsung naik", "Isi artikel jadi lebih akurat", "Tidak ada dampak apa pun sama sekali"], c: 0, e: "Clickbait mungkin menaikkan klik sesaat, tapi pembaca merasa tertipu dan cepat menutup halaman. Kepercayaan (trust) adalah hal terpenting." },
    { q: "Satu paragraf idealnya berisi…", a: ["Satu gagasan utama", "Semua ide sekaligus", "Hanya satu kata", "Minimal 15 kalimat"], c: 0, e: "Satu paragraf = satu gagasan utama dengan beberapa kalimat penjelas. Artikel jadi runtut dan mudah diikuti." },
    { q: "Paragraf deduktif meletakkan kalimat utama di…", a: ["Awal paragraf", "Akhir paragraf", "Tengah paragraf", "Judul artikel"], c: 0, e: "Paragraf deduktif dimulai dari ide utama lalu dijelaskan. Gaya ini cocok untuk artikel web karena pembaca cepat menangkap intinya." },
    { q: "Kata seperti \"selain itu\", \"oleh karena itu\", \"namun\" berfungsi sebagai…", a: ["Kata transisi (penghubung)", "Keyword utama artikel", "Judul subbab (heading)", "Tanda baca pemisah"], c: 0, e: "Kata transisi menghubungkan kalimat dan paragraf, sehingga tulisan mengalir enak dibaca. Yoast juga menilai pemakaian kata transisi." },
    { q: "Agar mudah dibaca, satu kalimat dalam artikel web sebaiknya…", a: ["Tidak lebih dari ±20 kata", "Minimal 50 kata", "Tanpa titik sama sekali", "Selalu berbentuk pertanyaan"], c: 0, e: "Kalimat pendek (sekitar 20 kata atau kurang) lebih mudah dicerna, apalagi di layar HP. Pecah kalimat yang terlalu panjang." },
    { q: "Kalimat aktif dari \"Soal tryout dikerjakan oleh peserta\" adalah…", a: ["Peserta mengerjakan soal tryout.", "Soal tryout peserta dikerjakan.", "Dikerjakan peserta soal tryout.", "Peserta dikerjakan soal tryout."], c: 0, e: "Kalimat aktif menaruh pelaku di depan: \"Peserta mengerjakan…\". Kalimat aktif terasa lebih tegas dan mudah dibaca." },
    { img: { t: "doc", h: "h2" }, q: "Sebelum mulai menulis, hal yang sebaiknya dibuat lebih dulu adalah…", a: ["Outline (kerangka H2/H3)", "Daftar pustaka lengkap", "Desain logo dan banner", "Balasan komentar pembaca"], c: 0, e: "Outline adalah kerangka artikel: subjudul dan poin penting. Menulis jadi lebih cepat, terarah, dan tidak ada bagian yang terlewat." },
    { q: "Keyword \"cara menghitung nilai SKD\" paling cocok dijawab dengan format…", a: ["Panduan langkah demi langkah", "Halaman jualan produk bimbel", "Berita singkat dua kalimat saja", "Puisi atau cerita pendek"], c: 0, e: "Intent-nya informasional: pembaca ingin tahu caranya. Format panduan bertahap (langkah 1, 2, 3…) paling pas menjawabnya." },
    { q: "Gaya bahasa (tone) yang cocok untuk artikel bagi siswa SMA adalah…", a: ["Santai tapi tetap sopan & jelas", "Sangat kaku seperti surat dinas", "Penuh bahasa gaul berlebihan", "Bahasa asing sepenuhnya"], c: 0, e: "Sesuaikan tone dengan pembaca. Untuk siswa, bahasa santai yang sopan dan jelas membuat mereka merasa diajak bicara, bukan diceramahi." },
    { q: "Menyalin tulisan orang lain tanpa menyebut sumber disebut…", a: ["Plagiarisme", "Parafrase", "Kutipan langsung", "Ringkasan"], c: 0, e: "Plagiarisme melanggar etika dan bisa membuat situs dinilai buruk oleh Google. Kutip dengan menyebut sumber, atau tulis ulang dengan kata-kata sendiri." },
    { q: "Menulis ulang informasi dengan kata-kata sendiri tanpa mengubah maknanya disebut…", a: ["Parafrase", "Plagiat", "Copy-paste", "Keyword stuffing"], c: 0, e: "Parafrase menyampaikan ide yang sama dengan susunan kata sendiri. Tetap cantumkan sumber bila datanya berasal dari pihak lain." },
    { q: "Artikel draf buatan AI sebaiknya…", a: ["Dicek fakta & diedit dulu", "Langsung terbit tanpa dibaca", "Diterbitkan berulang kali", "Disembunyikan dari pembaca"], c: 0, e: "AI bisa membantu, tapi bisa salah data. Cek fakta, tambahkan pengalaman nyata, dan sunting agar artikel akurat serta bermanfaat (E-E-A-T)." },
    { q: "Cara efektif menemukan salah ketik saat proofreading adalah…", a: ["Baca ulang pelan, bila perlu bersuara", "Langsung terbit tanpa membaca lagi", "Hanya membaca judul dan penutupnya", "Menghapus semua tanda baca yang ada"], c: 0, e: "Membaca ulang perlahan (apalagi bersuara) membuat mata dan telinga menangkap typo serta kalimat yang janggal. Beri jeda sebelum membaca ulang." },
    { img: { t: "doc", h: "img" }, q: "Gambar utama (featured image) yang baik untuk artikel adalah…", a: ["Relevan, ringan, ada alt text", "Sebesar mungkin, puluhan MB", "Tidak berhubungan dengan isi", "Berisi seluruh teks artikel"], c: 0, e: "Gambar yang relevan menarik perhatian, ukuran ringan membuat halaman cepat, dan alt text membantu Google serta pembaca tunanetra." },
    { img: { t: "serp", h: "desc" }, q: "Meta description yang baik berisi…", a: ["Ringkasan isi + ajakan, ±155 karakter", "Daftar keyword yang dipisah koma", "Satu kata saja agar singkat", "Seluruh isi artikel disalin penuh"], c: 0, e: "Meta description adalah \"iklan mini\" di hasil pencarian. Tulis ringkas, sertakan keyword, dan beri alasan orang mau mengklik." },
    { img: { t: "graph", kind: "internal" }, q: "Fungsi utama internal link di dalam artikel adalah…", a: ["Menghubungkan artikel terkait", "Menambah jumlah kata artikel", "Menyembunyikan konten dari Google", "Mempercepat kinerja server"], c: 0, e: "Internal link membuat pembaca betah membaca artikel lain dan membantu Google memahami hubungan antar-halaman." },
    { q: "CTA yang baik di artikel bimbel adalah…", a: ["Relevan, mis. \"Coba tryout gratis\"", "Muncul di setiap kalimat artikel", "Tidak berhubungan dengan topik", "Hanya tombol tanpa tulisan apa pun"], c: 0, e: "CTA yang relevan terasa seperti solusi lanjutan bagi pembaca, bukan paksaan jualan. Letakkan di tempat yang wajar, misalnya setelah pembahasan inti." },
    { q: "Artikel \"Cara Menghitung Nilai SKD\" yang tetap relevan bertahun-tahun disebut konten…", a: ["Evergreen", "Musiman", "Viral sesaat", "Berita harian"], c: 0, e: "Konten evergreen tetap dicari dalam waktu lama. Cukup diperbarui sesekali bila aturannya berubah." },
    { q: "Saat aturan CPNS berubah, artikel lama sebaiknya…", a: ["Diperbarui data & tanggalnya", "Dibiarkan saja apa adanya", "Dihapus tanpa redirect apa pun", "Diganti judulnya saja"], c: 0, e: "Perbarui data, tambahkan informasi terbaru, dan cantumkan tanggal pembaruan. Pembaca dan Google menyukai konten yang akurat dan segar." },
    { q: "Cara terbaik menempatkan keyword di artikel adalah…", a: ["Alami di judul, pembuka, subjudul & isi", "Diulang di setiap kalimat", "Ditulis warna putih agar tak terlihat", "Hanya di footer"], c: 0, e: "Tulis keyword secara natural di tempat penting. Mengulangnya berlebihan (keyword stuffing) membuat tulisan tidak enak dibaca dan bisa merugikan ranking." },
    { img: { t: "serp", h: "paa" }, q: "Subjudul berbentuk pertanyaan (mis. \"Berapa passing grade SKD?\") membantu artikel…", a: ["Berpeluang tampil di PAA/snippet", "Halaman jadi tidak terindeks", "Halaman lebih lambat dimuat", "Kehilangan banyak pembaca setia"], c: 0, e: "Google suka jawaban yang jelas untuk pertanyaan yang jelas. Subjudul pertanyaan + jawaban singkat di bawahnya memperbesar peluang tampil di fitur SERP." },
    { img: { t: "doc", h: "list" }, q: "Untuk menulis langkah-langkah pendaftaran, format yang paling tepat adalah…", a: ["Daftar bernomor (1, 2, 3…)", "Satu paragraf yang sangat panjang", "Tabel kosong tanpa isi", "Semua tulisan dibuat miring"], c: 0, e: "Langkah yang berurutan paling mudah diikuti dalam daftar bernomor, dan format ini sering diambil Google untuk featured snippet." },
    { q: "Artikel panjang sebaiknya dilengkapi daftar isi agar…", a: ["Pembaca mudah lompat ke bagian", "Artikel terlihat jadi lebih pendek", "Gambar di artikel tidak muncul", "Jumlah keyword jadi berkurang"], c: 0, e: "Daftar isi memudahkan navigasi di artikel panjang. Pembaca bisa langsung menuju bagian yang mereka butuhkan." },
  ].map((q) => ({ cat: "artikel", ...q }));

  const W_SESS = [{ cat: "artikel", name: "Penulisan Artikel", emoji: "✍️", mult: 1, desc: "Duel penulis! Benar 3x beruntun atau benar ⭐ Soal Bintang = dapat skill (maks 3)." }];

  // =========================================================
  //  HOST (hook ke mesin sesi app.js)
  // =========================================================
  const targetsOf = (h, me) => [...h.players.values()].filter((x) => x !== me && !(h.isPrevWinner && h.isPrevWinner(x)))
    .sort((a, b) => b.score - a.score)
    .map((x) => ({ k: x.key, n: x.name, av: x.av, sc: x.score, sh: !!x.shield, inv: x.inv || [] }));
  const invIcons = (inv) => (inv || []).map((k) => SK[k] ? SK[k].icon : "").join(" ");
  const feedPush = (h, text) => {
    h.wFeed = [text, ...(h.wFeed || [])].slice(0, 6);
    const el = document.getElementById("wfeed"); if (el) el.innerHTML = h.wFeed.map((t, i) => `<div class="fd${i === 0 ? " new" : ""}">${esc(t)}</div>`).join("");
    if (h.phase !== "leaderboard") toast(text, 3500);
  };
  const HOOKS = {
    start(h) {
      h.wFeed = [];
      for (const p of h.players.values()) Object.assign(p, { inv: [], dbl: false, cutNext: false, blockNext: false, blockBy: null, frozen: false, shield: false, hide: null, saveStreak: false, bonusNext: false, inkNext: false, ink: false, inkBy: null });
    },
    question(h, q) {
      h.wStar = h.qi % STAR_EVERY === STAR_EVERY - 1;
      for (const p of h.players.values()) {
        p.inv = p.inv || []; p._earned = []; p._full = false; p._dblUsed = false; p._saved = false; p._bonusUsed = false;
        p.ink = !!p.inkNext; p.inkNext = false; if (!p.ink) p.inkBy = null;
        p.frozen = !!p.blockNext; p.blockNext = false; if (!p.frozen) p.blockBy = null;
        p.hide = null;
        if (p.cutNext && q.a.length >= 4) { p.cutNext = false; p.hide = shuffle(q.a.map((_, i) => i).filter((i) => i !== q.c)).slice(0, 2); }
      }
    },
    questionExtra(h, p) { return { wmode: true, frozen: !!p.frozen, blockBy: p.blockBy, hide: p.hide || [], dbl: !!p.dbl, star: !!h.wStar, ink: !!p.ink, inkBy: p.inkBy, bonus: !!p.bonusNext, save: !!p.saveStreak }; },
    keepStreak(h, p) {
      if (p.frozen) return true;
      if (p.saveStreak) { p.saveStreak = false; p._saved = true; return true; }
      return false;
    },
    score(h, p, pts) {
      if (p.dbl) { p.dbl = false; p._dblUsed = true; pts *= 2; }
      if (p.bonusNext) { p.bonusNext = false; p._bonusUsed = true; pts += BONUS; }
      const give = (why) => { if (p.inv.length < MAX_INV) { const k = randSkill(); p.inv.push(k); p._earned.push({ k, why }); } else p._full = true; };
      if (p.streak % 3 === 0) give("streak");
      if (h.wStar) give("star");
      if (p._earned.length) feedPush(h, `🎁 ${p.name} dapat ${p._earned.map((e) => `${SK[e.k].icon} ${SK[e.k].name}`).join(" & ")}`);
      return pts;
    },
    resultExtra(h, p) { return { wmode: true, inv: p.inv || [], earned: p._earned || [], full: !!p._full, dblUsed: !!p._dblUsed, saved: !!p._saved, bonusUsed: !!p._bonusUsed, frozen: !!p.frozen, star: !!h.wStar, shield: !!p.shield, dbl: !!p.dbl, targets: targetsOf(h, p), steal: stealAt(h.qi), robin: robinAt(h.qi) }; },
    boardExtra(h, p) { return { wmode: true, inv: p.inv || [], shield: !!p.shield, dbl: !!p.dbl, cutNext: !!p.cutNext, blockNext: !!p.blockNext, targets: targetsOf(h, p), steal: stealAt(h.qi), robin: robinAt(h.qi) }; },
    boardHtml(h) {
      const bags = [...h.players.values()].filter((p) => (p.inv || []).length || p.shield).sort((a, b) => b.score - a.score).slice(0, 10)
        .map((p) => `<span class="bag">${avHtml(p.av)} ${esc(p.name)} <b>${invIcons(p.inv)}${p.shield ? " 🛡️" : ""}</b></span>`).join("");
      return `${bags ? `<div class="wfeed-wrap"><div class="lb-sub">🎒 Skill yang dipegang pemain</div><div class="bags">${bags}</div></div>` : ""}<div class="wfeed-wrap"><div class="lb-sub">⚔️ Kejadian skill · curi poin sekarang ${stealAt(h.qi)}</div><div class="feed" id="wfeed">${(h.wFeed || []).map((t, i) => `<div class="fd${i === 0 ? " new" : ""}">${esc(t)}</div>`).join("") || `<div class="fd muted">Belum ada skill dipakai. Benar 3x beruntun / benar ⭐ Soal Bintang = dapat skill!</div>`}</div></div>`;
    },
    skill(h, p, msg) {
      if (!["reveal", "leaderboard", "intro", "countdown", "question"].includes(h.phase)) return;
      const i = +msg.i, k = (p.inv || [])[i];
      if (!k || k !== msg.k || !SK[k]) return;
      const sk = SK[k], cur = h.sess();
      let t = null;
      if (sk.target === "pick") { t = h.players.get(String(msg.target || "")); if (!t || t === p) return; }
      if (k === "robin") t = h.rankOf().sorted.find((x) => x !== p && x.score > 0) || null;
      if (k === "swap") { const srt = h.rankOf().sorted, ix = srt.indexOf(p); t = ix > 0 ? srt[ix - 1] : null; }
      if (sk.target === "auto" && !t) { h.send(p, { t: "winv", inv: p.inv, note: k === "swap" ? "Kamu sudah di peringkat #1 — Tukar Skor disimpan dulu." : "Belum ada target dengan poin — skill disimpan dulu." }); return; }
      p.inv.splice(i, 1);
      let text, kind = "buff", rerender = false;
      const announce = (title, sub) => fx({ icon: sk.icon, title, sub, kind });
      if (k === "dbl") { p.dbl = true; text = `✌️ ${p.name} menyiapkan Poin Ganda!`; }
      else if (k === "cut") { p.cutNext = true; text = `✂️ ${p.name} memakai Hapus 2 untuk soal berikutnya.`; }
      else if (k === "shield") { p.shield = true; kind = "shield"; text = `🛡️ ${p.name} memasang Perisai.`; }
      else if (k === "streak") { p.saveStreak = true; text = `🔥 ${p.name} menjaga streak-nya!`; }
      else if (k === "bonus") { p.bonusNext = true; text = `💎 ${p.name} menyiapkan Bonus Kilat +${BONUS}!`; }
      else if (t.shield) {
        t.shield = false; kind = "blocked"; text = `🛡️ Perisai ${t.name} menahan ${sk.icon} ${sk.name} dari ${p.name}!`;
        h.send(t, { t: "whit", kind: "blocked", by: p.name, skill: k });
      } else if (k === "block") {
        t.blockNext = true; t.blockBy = p.name; kind = "block"; text = `🧱 ${p.name} memberi Writer's Block ke ${t.name}! Tidak bisa menjawab soal berikutnya.`;
        h.send(t, { t: "whit", kind: "block", by: p.name });
      } else if (k === "ink") {
        t.inkNext = true; t.inkBy = p.name; kind = "ink"; text = `🖋️ ${p.name} menumpahkan tinta ke jawaban ${t.name}!`;
        h.send(t, { t: "whit", kind: "ink", by: p.name });
      } else if (k === "magnet" || k === "robin") {
        const amt = Math.min(k === "robin" ? robinAt(h.qi) : stealAt(h.qi), Math.max(0, t.score));
        t.score -= amt; p.score += amt; t.sess[cur] -= amt; p.sess[cur] += amt;
        kind = k; rerender = true;
        text = k === "robin" ? `🏹 ${p.name} memanah pemimpin ${t.name} dan mencuri ${amt} poin!` : `🧲 ${p.name} mencuri ${amt} poin dari ${t.name}!`;
        h.send(t, { t: "whit", kind: k, by: p.name, amt, score: t.score });
      } else if (k === "swap") {
        [p.score, t.score] = [t.score, p.score]; [p.sess[cur], t.sess[cur]] = [t.sess[cur], p.sess[cur]];
        kind = "swap"; rerender = true; text = `🔀 ${p.name} menukar skor dengan ${t.name}!`;
        h.send(t, { t: "whit", kind: "swap", by: p.name, score: t.score });
      }
      announce(t && kind !== "buff" && kind !== "shield" ? `${p.name} ➜ ${t.name}` : p.name, `${sk.icon} ${sk.name}${kind === "blocked" ? " — ditahan Perisai!" : ""}`);
      h.send(p, { t: "winv", inv: p.inv, used: k, target: t ? t.name : null, blocked: kind === "blocked", shield: p.shield, dbl: p.dbl, cutNext: p.cutNext, score: p.score });
      feedPush(h, text);
      h.logSkill(p, sk, t ? t.name : null, text, kind === "blocked");
      if (rerender && h.phase === "leaderboard") { for (const x of h.players.values()) x.move = 0; h.lastPrev = null; h.leaderboard(); }
    },
  };

  Host.wSetup = function () {
    this.mode = "writer";
    setSessions(W_SESS, () => window.WRITER_QUESTIONS, { hooks: HOOKS });
    settingsCard("Duel <span class=\"hl\">Penulis</span>", "Buat Room →", (n, t) => {
      this.perSess = n; this.nQ = n; this.time = t; this.open();
    }, { sessions: true, def: 15, only: [10, 15, 20] });
  };

  // =========================================================
  //  PEMAIN (HP)
  // =========================================================
  const origM = Player.mOnMsg;
  Player.mOnMsg = function (m) {
    if (m.t === "winv") {
      this.wInv = m.inv || []; this.wShield = m.shield; this.wDbl = m.dbl; this.wCut = m.cutNext; if (m.score != null) this.score = m.score;
      if (m.note) toast(m.note, 3500);
      const sk = SK[m.used];
      if (sk) fx({ icon: sk.icon, title: m.target ? `${sk.name} ➜ ${m.target}` : `${sk.name} aktif!`, sub: m.blocked ? "Ditahan Perisai lawan 🛡️" : m.target ? "Terkirim!" : "", kind: m.target ? (m.blocked ? "blocked" : "launch") : "buff", ms: 1500 });
      const st = document.querySelector(".p-bottom .score-tag"); if (st && m.score != null) st.textContent = this.score;
      this.wRefresh(); return true;
    }
    if (m.t === "whit") {
      const by = m.by || "Lawan";
      const T = {
        block: ["🧱", "Writer's Block!", `dari ${by} — kamu tidak bisa menjawab soal berikutnya`],
        magnet: ["🧲", `−${m.amt} poin!`, `${by} menarik poinmu dengan Magnet`],
        robin: ["🏹", `−${m.amt} poin!`, `${by} memanah sang pemimpin (kamu!)`],
        ink: ["🖋️", "Tinta tumpah!", `${by} menumpahkan tinta ke jawabanmu di soal berikutnya`],
        swap: ["🔀", "Skor ditukar!", `${by} menukar skornya denganmu`],
        blocked: ["🛡️", "Serangan ditahan!", `Perisaimu menahan serangan ${by}`],
      }[m.kind] || ["⚡", "Kena skill!", by];
      fx({ icon: T[0], title: T[1], sub: T[2], kind: m.kind, ms: 2300 });
      if (m.kind === "blocked") this.wShield = false;
      if (m.score != null) { this.score = m.score; const st = document.querySelector(".p-bottom .score-tag"); if (st) st.textContent = this.score; }
      try { navigator.vibrate && navigator.vibrate(m.kind === "blocked" ? 60 : [200, 80, 200]); } catch {}
      const a = document.querySelector(".res-char .avt, .big-emoji .avt"); if (a && C.react) C.react(a, m.kind === "blocked" ? "happy" : "sad");
      return true;
    }
    return origM ? origM.call(this, m) : false;
  };

  // Soal: tampilan kena Writer's Block
  Player.qHook = function (m) {
    if (!m.wmode || !m.frozen) return false;
    render(`
      <div class="p-top"><span>Soal ${m.qs + 1}/${m.per}</span><span id="pt">${(m.read || 0) > 0 ? `📖 ${m.read}` : `⏱ ${m.left}`}</span></div>
      <div class="center frozen wblock">
        <div class="big-emoji">🧱</div>
        <h2 style="margin:0">Writer's Block!</h2>
        <p>${esc(m.blockBy || "Lawan")} membuatmu buntu — kamu tidak bisa menjawab soal ini.</p>
        <div class="p-q" style="opacity:.7">${esc(m.q)}</div>
      </div>
      <div class="p-bottom"><span>${avHtml(this.av, "sad")} ${esc(this.name)}</span><span class="score-tag">${this.score}</span></div>`);
    Sfx.wrong();
    this.stopTimer && this.stopTimer();
    this.stopTimer = readThenCountdown(m.read || 0, m.left, (r) => { const el = document.getElementById("pt"); if (el) el.textContent = r > 0 ? `📖 ${r}` : `⏱ ${m.left}`; },
      (l) => { const el = document.getElementById("pt"); if (el) el.textContent = `⏱ ${l}`; }, () => {});
    return true;
  };
  // Soal: Hapus 2, Poin Ganda, Soal Bintang
  Player.qAfter = function (m) {
    if (!m.wmode) return;
    (m.hide || []).forEach((i) => { const b = document.querySelector(`.p-answers .ans[data-i="${i}"]`); if (b) { b.classList.add("gone"); b.disabled = true; } });
    const tags = [m.star ? `<span class="wtag star">⭐ Soal Bintang — benar = dapat skill!</span>` : "", m.dbl ? `<span class="wtag dbl">✌️ Poin Ganda aktif</span>` : "", m.bonus ? `<span class="wtag dbl">💎 Bonus +${BONUS} aktif</span>` : "", m.save ? `<span class="wtag cut">🔥 Streak terjaga</span>` : "", (m.hide || []).length ? `<span class="wtag cut">✂️ 2 jawaban salah dihapus</span>` : ""].filter(Boolean).join("");
    if (m.ink) {
      const box = document.querySelector(".p-answers");
      if (box) {
        box.classList.add("inked");
        box.insertAdjacentHTML("beforeend", `<div class="ink-cover" id="ink"><b>🖋️ Tinta dari ${esc(m.inkBy || "lawan")}!</b><span>Ketuk 3x untuk membersihkan</span></div>`);
        const ink = document.getElementById("ink"); let taps = 0;
        const clear = () => { ink.classList.add("gone"); setTimeout(() => ink.remove(), 400); };
        ink.onclick = () => { taps++; Sfx.tick(); ink.style.opacity = String(1 - taps * .3); if (taps >= 3) clear(); };
        setTimeout(clear, ((m.read || 0) + 4) * 1000);
      }
    }
    if (tags) { const q = document.querySelector(".p-q"); if (q) q.insertAdjacentHTML("afterend", `<div class="wtags">${tags}</div>`); }
  };

  Player.wInvHtml = function () {
    const inv = this.wInv || [];
    const slots = [0, 1, 2].map((i) => {
      const k = inv[i];
      if (!k || !SK[k]) return `<div class="slot empty"><span class="si">＋</span><small>Slot kosong</small></div>`;
      const s = SK[k];
      const d = k === "magnet" && this.wSteal ? `Curi ${this.wSteal} poin dari lawan (naik tiap soal)` : k === "robin" && this.wRobin ? `Curi ${this.wRobin} poin dari pemain #1` : s.desc;
      return `<button class="slot" data-i="${i}"><span class="si">${s.icon}</span><b>${s.name}</b><small>${d}</small><span class="use">PAKAI</span></button>`;
    }).join("");
    const status = [this.wShield ? "🛡️ Perisai aktif" : "", this.wDbl ? "✌️ Poin Ganda siap" : "", this.wCut ? "✂️ Hapus 2 siap" : ""].filter(Boolean).join(" · ");
    const opp = (this.wTargets || []).filter((r) => (r.inv || []).length || r.sh);
    const spy = `<div class="spy"><h4>🕵️ Skill lawan</h4>${opp.length ? opp.slice(0, 8).map((r) => `<div class="spy-row">${avHtml(r.av)} <span class="pkn">${esc(r.n)}</span><span class="spy-sk">${(r.inv || []).map((x) => SK[x] ? `<i title="${esc(SK[x].name)}">${SK[x].icon}</i>` : "").join("")}${r.sh ? `<i title="Perisai aktif">🛡️</i>` : ""}</span></div>`).join("") : `<div class="muted" style="font-size:13px">Belum ada lawan yang memegang skill.</div>`}</div>`;
    return `<div class="inv" id="winv"><h3>🎒 Skill Penulis <small>${inv.length}/${MAX_INV}</small></h3>${status ? `<div class="inv-status">${status}</div>` : ""}<div class="slots">${slots}</div>
      ${inv.length ? "" : `<p class="foot" style="margin:6px 0 0">Benar 3x beruntun atau benar ⭐ Soal Bintang untuk dapat skill.</p>`}${spy}</div>`;
  };
  Player.wBind = function () {
    document.querySelectorAll("#winv .slot[data-i]").forEach((b) => b.onclick = () => this.wUse(+b.dataset.i));
  };
  Player.wRefresh = function () { const el = document.getElementById("winv"); if (el) { el.outerHTML = this.wInvHtml(); this.wBind(); } };
  Player.wUse = function (i) {
    const k = (this.wInv || [])[i], s = SK[k]; if (!s) return;
    if (s.target !== "pick") { try { this.conn.send({ t: "skill", i, k }); } catch {} return; }
    const others = this.wTargets || [];
    if (!others.length) { toast("Belum ada lawan untuk diserang"); return; }
    const old = document.getElementById("picker"); if (old) old.remove();
    const ov = document.createElement("div"); ov.className = "picker"; ov.id = "picker";
    ov.innerHTML = `<div class="picker-card"><h3>${s.icon} ${s.name}: pilih lawan</h3><p class="muted">${s.desc}</p>
      <div class="picker-list">${others.map((r) => `<button class="pk" data-k="${esc(r.k)}">${avHtml(r.av)} <span class="pkn">${esc(r.n)}</span><small>${r.sh ? "🛡️ " : ""}${r.sc} poin${(r.inv || []).length ? ` · 🎒 ${invIcons(r.inv)}` : ""}</small></button>`).join("")}</div>
      <button class="btn ghost" id="pkCancel">Batal</button></div>`;
    document.body.appendChild(ov);
    ov.querySelectorAll(".pk").forEach((b) => b.onclick = () => { try { this.conn.send({ t: "skill", i, k, target: b.dataset.k }); } catch {} Sfx.tick(); ov.remove(); });
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    document.getElementById("pkCancel").onclick = () => ov.remove();
  };
  const absorb = function (m) {
    this.wInv = m.inv || []; this.wShield = m.shield; this.wDbl = m.dbl; this.wCut = m.cutNext; this.wTargets = m.targets || []; this.wSteal = m.steal; this.wRobin = m.robin;
  };
  // Hasil & papan peringkat: tampilkan skill yang didapat + tas skill
  Player.rHook = function (m) {
    if (!m.wmode) return;
    absorb.call(this, m);
    const notes = [
      m.frozen ? `<div class="earned full">🧱 Kamu kena Writer's Block di soal ini.</div>` : "",
      m.dblUsed ? `<div class="earned">✌️ Poin Ganda terpakai — poinmu dobel!</div>` : "",
      m.bonusUsed ? `<div class="earned">💎 Bonus Kilat +${BONUS} poin!</div>` : "",
      m.saved ? `<div class="earned">🔥 Penjaga Streak menyelamatkan beruntunmu!</div>` : "",
      m.earned && m.earned.length ? `<div class="earned">🎁 Dapat ${m.earned.map((e) => `${SK[e.k].icon} <b>${SK[e.k].name}</b>`).join(" & ")}${m.earned.some((e) => e.why === "star") ? " (⭐ Soal Bintang)" : " (3x beruntun)"}!</div>` : "",
      m.full ? `<div class="earned full">🎒 Tas penuh (maks ${MAX_INV}) — pakai skill dulu!</div>` : "",
    ].join("");
    const bottom = document.querySelector(".p-bottom");
    if (bottom) bottom.insertAdjacentHTML("beforebegin", `<div class="wbox">${notes}${this.wInvHtml()}</div>`);
    this.wBind();
    if (m.earned && m.earned.length) Sfx.fanfare();
  };
  Player.bHook = function (m) {
    if (!m.wmode) return;
    absorb.call(this, m);
    const bottom = document.querySelector(".p-bottom");
    if (bottom) bottom.insertAdjacentHTML("beforebegin", `<div class="wbox">${this.wInvHtml()}<p class="foot" style="text-align:center;margin:4px auto 0">Pakai skill sebelum soal berikutnya! ⚔️</p></div>`);
    this.wBind();
  };
  // =========================================================
  //  ONBOARDING "Cara main" — host (setelan, layar pembuka) & HP peserta
  // =========================================================
  const boardHtml = () => `<div class="wb">
    <div class="wb-hero"><span class="wb-ico">✍️</span><div><b>Apa itu Duel Penulis?</b>
      <p>Quiz <b>penulisan artikel &amp; SEO</b> yang seru karena pemain bisa saling serang pakai <b>skill</b>. Jawab benar &amp; cepat, kumpulkan skill, lalu jegal lawanmu!</p></div></div>
    <ol class="wb-steps">
      <li><span>1</span><div><b>Jawab soal</b><small>Benar &amp; makin cepat = poin makin besar.</small></div></li>
      <li><span>2</span><div><b>Dapat skill</b><small>Benar 3× beruntun, atau benar di ⭐ Soal Bintang (tiap soal ke-${STAR_EVERY}). Tas maks ${MAX_INV} skill.</small></div></li>
      <li><span>3</span><div><b>Pakai skill</b><small>Setelah soal, buka 🎒 Skill Penulis di HP lalu ketuk <b>PAKAI</b> — sebelum soal berikutnya.</small></div></li>
      <li><span>4</span><div><b>Jadi juara</b><small>Poin tertinggi di akhir = Juara 1-2-3 🏆</small></div></li>
    </ol>
    <div class="wb-sub">🎒 Daftar skill</div>
    <div class="wb-sk">${Object.values(SK).map((x) => `<div><i>${x.icon}</i><span><b>${esc(x.name)}</b><small>${esc(x.desc)}</small></span></div>`).join("")}</div>
  </div>`;

  // Host: kartu "Cara main" di layar setelan
  const wSetup0 = Host.wSetup;
  Host.wSetup = function () {
    const r = wSetup0.apply(this, arguments);
    const back = document.getElementById("back");
    if (back && !document.querySelector(".wb-card")) back.insertAdjacentHTML("beforebegin", `<div class="card wb-card"><b>📖 Cara main</b>${boardHtml()}</div>`);
    return r;
  };
  // Host: layar boarding sebelum game dimulai (juga dikirim ke HP)
  const start0 = Host.start;
  Host.start = function () {
    if (this.mode !== "writer" || this.wBoarding) { this.wBoarding = false; return start0.apply(this, arguments); }
    if (!this.onlinePlayers().length) return start0.apply(this, arguments);
    this.wBoarding = true; this.phase = "wboard";
    try { this.peer && this.peer.broadcast({ t: "wboard", go: 1 }); } catch {}
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:20px">
        <div class="kicker">✍️ Duel Penulis · ${this.perSess} soal · ${this.time} detik/soal</div>
        <h1 class="logo" style="font-size:clamp(28px,4vw,46px)">Cara main <span class="hl">Duel Penulis</span></h1>
        <div class="card wb-card wb-big">${boardHtml()}</div>
      </div>
      <div class="host-actions"><button class="btn green" id="nextBtn">Mengerti, mulai! ▶</button></div>`);
    Sfx.go();
    const btn = document.getElementById("nextBtn");
    btn.onclick = () => { btn.disabled = true; this.start(); };
    this.autoNext("wboard", 25);
  };
  // Host: pemain yang masuk saat lobby/boarding ikut melihat cara main
  const onMsg0 = Host.onMsg;
  Host.onMsg = function (conn, msg) {
    const r = onMsg0.apply(this, arguments);
    if (msg && msg.t === "join" && this.mode === "writer" && (this.phase === "lobby" || this.phase === "wboard")) {
      const p = [...this.players.values()].find((x) => x.conn === conn);
      if (p) this.send(p, { t: "wboard", go: this.phase === "wboard" ? 1 : 0 });
    }
    return r;
  };
  const lobby0 = Host.lobby;
  Host.lobby = function () { this.wBoarding = false; return lobby0.apply(this, arguments); };

  // HP: overlay cara main
  const wbClose = () => { const v = document.getElementById("wbView"); if (v) v.remove(); };
  const pMsg0 = Player.mOnMsg;
  Player.mOnMsg = function (m) {
    if (m && m.t === "wboard") {
      wbClose();
      document.body.insertAdjacentHTML("beforeend", `<div class="st-view" id="wbView"><div class="st-card">
        <div class="st-head"><b>📖 Cara main Duel Penulis</b><button class="st-x" id="wbX" aria-label="Tutup">✕</button></div>
        ${boardHtml()}
        <p class="foot" style="text-align:center;margin:0">${m.go ? "Game segera dimulai — baca dulu ya! 👀" : "Tunggu host memulai game."}</p>
        <button class="btn green" id="wbOk">Siap! ✓</button></div></div>`);
      document.getElementById("wbX").onclick = document.getElementById("wbOk").onclick = () => { Sfx.tick(); wbClose(); };
      if (m.go) Sfx.go();
      return true;
    }
    if (m && ["session", "question", "end", "getready"].includes(m.t) && !(m.t === "getready" && m.mode)) wbClose();
    return pMsg0 ? pMsg0.call(this, m) : false;
  };
})();
