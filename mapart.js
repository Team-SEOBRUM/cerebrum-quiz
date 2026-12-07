/* Cerebrum Quiz — tema & gambar peta "Balapan Peta".
 * Setiap peta punya: gambar (SVG digambar kode), skill khas, cara khas mendapat skill, dan petak spesial.
 * Dipakai map.js lewat window.MAPTHEMES & window.MAPART.
 */
(() => {
  "use strict";
  const W = 1000, H = 760, GOAL = 30, COLS = 8;

  // ---------- Semua skill (id unik lintas peta) ----------
  // eff: freeze | back | fwd | swap | ahead (tukar dgn pemain tepat di depan) | shield | clue | steal (curi skill) | quake (semua lawan mundur) | fwdShield
  const SKILLS = {
    // Galaksi
    freeze: { icon: "❄️", name: "Freeze", eff: "freeze", target: "pick", w: 20, kind: "freeze", desc: "Lawan tidak bisa menjawab soal berikutnya", ex: "Budi memimpin? Bekukan dia, satu soal dia cuma bisa menonton." },
    bomb: { icon: "💣", name: "Bom", eff: "back", n: 2, target: "pick", w: 20, kind: "bomb", desc: "Lawan mundur 2 petak", ex: "Citra di petak 20 → kena bom → turun ke petak 18." },
    hole: { icon: "🕳️", name: "Lubang Hitam", eff: "back", n: 4, target: "pick", w: 8, kind: "blackhole", desc: "Lawan tersedot mundur 4 petak", ex: "Andi hampir finish di petak 27 → tersedot ke petak 23." },
    swap: { icon: "🌀", name: "Tukar Posisi", eff: "swap", target: "pick", w: 7, kind: "swap", desc: "Tukar posisimu dengan lawan", ex: "Kamu di petak 10, lawan di 25 → sekarang kamu di 25!" },
    rocket: { icon: "🚀", name: "Roket", eff: "fwd", n: 3, target: false, w: 15, kind: "buff", desc: "Kamu maju 3 petak", ex: "Dari petak 12 langsung meluncur ke petak 15." },
    star: { icon: "⭐", name: "Bintang Jatuh", eff: "fwdShield", n: 2, target: false, w: 8, kind: "buff", desc: "Maju 2 petak + dapat Perisai", ex: "Maju dari 8 ke 10, dan serangan berikutnya ke kamu tertahan." },
    shield: { icon: "🛡️", name: "Perisai", eff: "shield", target: false, w: 12, kind: "shield", desc: "Menahan 1 serangan lawan", ex: "Lawan melempar Bom ke kamu → BOOM ditahan, kamu tidak mundur." },
    clue: { icon: "💡", name: "Bocoran", eff: "clue", target: false, w: 12, kind: "buff", desc: "Hapus 2 jawaban salah di soal berikutnya", ex: "Soal berikutnya tinggal 2 pilihan: peluang benar 50%!" },
    // Kota Balap
    lampu: { icon: "🚦", name: "Lampu Merah", eff: "freeze", target: "pick", w: 18, kind: "freeze", desc: "Lawan berhenti: tidak bisa menjawab soal berikutnya", ex: "Mobil Budi kena lampu merah, dia diam satu soal." },
    palang: { icon: "🚧", name: "Palang Jalan", eff: "back", n: 2, target: "pick", w: 18, kind: "block", desc: "Lawan putar balik mundur 2 petak", ex: "Citra di petak 16 menabrak palang → kembali ke petak 14." },
    tilang: { icon: "🚓", name: "Tilang", eff: "steal", target: "pick", w: 10, kind: "magnet", desc: "Sita 1 skill milik lawan untukmu", ex: "Andi punya 🏎️ Nitro → kamu tilang → Nitro pindah ke tasmu." },
    nitro: { icon: "🏎️", name: "Nitro", eff: "fwd", n: 3, target: false, w: 16, kind: "buff", desc: "Ngebut maju 3 petak", ex: "Petak 20 → 23 dalam sekejap." },
    salip: { icon: "🚕", name: "Salip!", eff: "ahead", target: "auto", w: 10, kind: "swap", desc: "Tukar posisi dengan pemain tepat di depanmu", ex: "Kamu #3 di petak 18, #2 di petak 21 → kamu yang ke petak 21." },
    ban: { icon: "🛞", name: "Ban Cadangan", eff: "shield", target: false, w: 14, kind: "shield", desc: "Menahan 1 serangan lawan", ex: "Ada yang pasang 🚧 Palang? Ban cadangan menyelamatkanmu." },
    gps: { icon: "🧭", name: "GPS", eff: "clue", target: false, w: 14, kind: "buff", desc: "Hapus 2 jawaban salah di soal berikutnya", ex: "GPS menunjukkan jalan: 2 pilihan salah hilang." },
    // Pulau Harta Karun
    meriam: { icon: "💥", name: "Tembakan Meriam", eff: "back", n: 3, target: "pick", w: 16, kind: "bomb", desc: "Kapal lawan mundur 3 petak", ex: "Budi di petak 22 → DOR! → petak 19." },
    kraken: { icon: "🐙", name: "Kraken", eff: "freeze", target: "pick", w: 15, kind: "freeze", desc: "Lawan dililit gurita, tidak bisa menjawab 1 soal", ex: "Citra dililit Kraken, soal berikutnya tidak bisa dijawab." },
    beo: { icon: "🦜", name: "Beo Pencuri", eff: "steal", target: "pick", w: 12, kind: "magnet", desc: "Curi 1 skill dari tas lawan", ex: "Beo terbang mengambil ⚓ Jangkar milik Andi untukmu." },
    pusaran: { icon: "🌀", name: "Pusaran Laut", eff: "swap", target: "pick", w: 8, kind: "swap", desc: "Tukar posisimu dengan lawan", ex: "Kamu di 9, lawan di 24 → pusaran menukar kalian." },
    angin: { icon: "⛵", name: "Angin Buritan", eff: "fwd", n: 2, target: false, w: 18, kind: "buff", desc: "Layar terkembang, maju 2 petak", ex: "Petak 14 → 16 tertiup angin." },
    jangkar: { icon: "⚓", name: "Jangkar", eff: "shield", target: false, w: 14, kind: "shield", desc: "Menahan 1 serangan lawan", ex: "Meriam lawan meleset karena kapalmu berjangkar." },
    teropong: { icon: "🔭", name: "Teropong", eff: "clue", target: false, w: 12, kind: "buff", desc: "Hapus 2 jawaban salah di soal berikutnya", ex: "Dari kejauhan terlihat 2 jawaban yang jelas salah." },
    // Kepulauan Ajaib
    letusan: { icon: "🌋", name: "Letusan Gunung", eff: "quake", n: 1, target: false, w: 10, kind: "bomb", desc: "SEMUA lawan mundur 1 petak", ex: "5 lawan sekaligus mundur 1 petak (kecuali yang berperisai)." },
    badai: { icon: "🌨️", name: "Badai Salju", eff: "freeze", target: "pick", w: 16, kind: "freeze", desc: "Lawan membeku 1 soal", ex: "Badai salju menutup jalan Budi selama satu soal." },
    ombak: { icon: "🌊", name: "Ombak Besar", eff: "swap", target: "pick", w: 9, kind: "swap", desc: "Tukar posisimu dengan lawan", ex: "Ombak menyeret kamu ke petak lawan, dan lawan ke petakmu." },
    longsor: { icon: "🪨", name: "Batu Longsor", eff: "back", n: 2, target: "pick", w: 14, kind: "block", desc: "Lawan mundur 2 petak", ex: "Citra di 30 tertimpa longsor → petak 28." },
    sakura: { icon: "🌸", name: "Angin Sakura", eff: "fwd", n: 2, target: false, w: 16, kind: "buff", desc: "Terbang maju 2 petak", ex: "Kelopak sakura membawamu dari 11 ke 13." },
    pelangi: { icon: "🌈", name: "Jembatan Pelangi", eff: "fwdShield", n: 1, target: false, w: 10, kind: "buff", desc: "Maju 1 petak + dapat Perisai", ex: "Maju ke petak berikutnya sambil terlindungi." },
    kura: { icon: "🐢", name: "Cangkang Kura", eff: "shield", target: false, w: 12, kind: "shield", desc: "Menahan 1 serangan lawan", ex: "Batu longsor memantul dari cangkangmu." },
    ramal: { icon: "🔮", name: "Bola Ramal", eff: "clue", target: false, w: 13, kind: "buff", desc: "Hapus 2 jawaban salah di soal berikutnya", ex: "Bola ramal membisikkan 2 jawaban yang salah." },
    // Kebun Teh — semua skill baru dengan efek unik
    tehHangat: { icon: "🍵", name: "Teh Hangat", eff: "doubleNext", target: false, w: 15, kind: "buff", desc: "Jawaban benar berikutnya: langkahmu jadi 2× lipat", ex: "Biasanya maju 2 petak (benar + tercepat) → jadi 4 petak!" },
    ulat: { icon: "🐛", name: "Ulat Daun", eff: "drain", n: 2, target: "pick", w: 15, kind: "magnet", desc: "Sedot 2 petak dari lawan: lawan mundur 2, kamu maju 2", ex: "Kamu di 10, Budi di 18 → kamu ke 12, Budi turun ke 16." },
    hujan: { icon: "🌧️", name: "Hujan Deras", eff: "mud", n: 2, target: "pick", w: 15, kind: "freeze", desc: "Jalan lawan becek: 2 soal ke depan maksimal maju 1 petak", ex: "Citra menjawab benar & tercepat, tapi karena becek tetap cuma maju 1." },
    caping: { icon: "👒", name: "Caping Pantul", eff: "reflect", target: false, w: 12, kind: "shield", desc: "Memantulkan serangan berikutnya kembali ke penyerang", ex: "Andi melempar 🐛 Ulat ke kamu → justru Andi yang tersedot!" },
    lori: { icon: "🚂", name: "Lori Teh", eff: "catch", target: "auto", w: 11, kind: "buff", desc: "Naik lori menyusul ke petak pemain tepat di depanmu", ex: "Kamu di 9, pemain di depanmu di 15 → kamu ikut lori ke petak 15." },
    poci: { icon: "🫖", name: "Poci Ajaib", eff: "copy", target: false, w: 10, kind: "buff", desc: "Menyalin skill terakhir yang dipakai lawan ke tasmu", ex: "Budi baru saja pakai 🌧️ Hujan Deras → poci memberimu Hujan Deras juga." },
    tunas: { icon: "🌱", name: "Tunas Teh", eff: "seed", n: 4, target: false, w: 12, kind: "buff", desc: "Tanam tunas: 2 soal lagi kamu otomatis maju 4 petak", ex: "Ditanam di soal 5 → di soal 7 tunas tumbuh, kamu meloncat 4 petak." },
    // Start-Up Edutech — skill bertema dunia startup, efek baru semua
    akuisisi: { icon: "🤝", name: "Akuisisi", eff: "absorb", target: "pick", w: 10, kind: "magnet", desc: "Akuisisi startup lawan: ambil 1 skill lawan, sisa skillnya bubar", ex: "Budi punya 3 skill → kamu dapat 1, dua lainnya hilang dari tas Budi." },
    bugkirim: { icon: "🐞", name: "Bug Kiriman", eff: "bug", target: "pick", w: 15, kind: "freeze", desc: "Aplikasi lawan nge-bug: jawaban benar berikutnya tidak membuatnya maju", ex: "Citra menjawab benar di soal berikutnya, tapi tetap di petak yang sama." },
    serverdown: { icon: "🔌", name: "Server Down", eff: "topBack", n: 1, target: false, w: 11, kind: "bomb", desc: "3 pemain teratas (selain kamu) mundur 1 petak", ex: "Peringkat 1, 2, 3 servernya mati bareng → semua turun 1 petak." },
    mentor: { icon: "🧑‍🏫", name: "Mentor", eff: "mentor", target: false, w: 14, kind: "buff", desc: "Kalau jawabanmu salah berikutnya, mentor tetap mendorongmu maju 1 petak", ex: "Kamu salah jawab di soal 6 → tetap maju 1 petak berkat mentor." },
    pivot: { icon: "🔄", name: "Pivot", eff: "pivot", target: false, w: 12, kind: "buff", desc: "Ubah strategi: maju sebanyak jumlah lawan di depanmu (maks 4)", ex: "Ada 3 pemain di depanmu → kamu langsung maju 3 petak." },
    fund: { icon: "💸", name: "Seed Funding", eff: "fund", target: false, w: 14, kind: "buff", desc: "Dapat pendanaan: maju 1 petak + 1 skill acak baru", ex: "Petak 8 → 9, dan tasmu bertambah 1 skill." },
    nda: { icon: "📜", name: "Kontrak NDA", eff: "nda", target: false, w: 11, kind: "shield", desc: "Menahan 1 serangan & penyerangnya kena denda: tidak bisa menjawab 1 soal", ex: "Andi melempar 🐞 Bug ke kamu → serangan batal dan Andi dibekukan 1 soal." },
  };

  // ---------- Tema peta ----------
  const THEMES = {
    city: {
      key: "city", icon: "🏙️", name: "Kota Balap", tag: "NGEBUT",
      blurb: "Balapan mobil di jalan kota. Rambu lalu lintas di jalan bisa membantu atau menjebak!",
      skills: ["lampu", "palang", "tilang", "nitro", "salip", "ban", "gps"],
      earn: "fast3", earnText: "⚡ <b>3 penjawab benar TERCEPAT</b> di setiap soal langsung dapat 1 skill.",
      earnShort: "3 tercepat dapat skill",
      tiles: { 3: "arrow", 7: "stop", 10: "uturn", 13: "arrow", 17: "stop", 20: "arrow", 23: "uturn", 25: "arrow", 27: "stop", 29: "uturn" },
      start: "🚗", finish: "🏁", music: "quiz",
    },
    pirate: {
      key: "pirate", icon: "🏴‍☠️", name: "Pulau Harta Karun", tag: "HARTA",
      blurb: "Berlayar antarpulau mencari peti harta. Mendarat di koin emas = dapat harta!",
      skills: ["meriam", "kraken", "beo", "pusaran", "angin", "jangkar", "teropong"],
      earn: "treasure", earnText: "💰 <b>Berhenti tepat di petak harta</b> (koin emas besar) = dapat 1 skill. Benar soal HOTS juga dapat.",
      earnShort: "Mendarat di 💰 dapat skill",
      tiles: { 2: "treasure", 5: "treasure", 8: "treasure", 10: "whirl", 11: "treasure", 14: "treasure", 17: "treasure", 19: "whirl", 20: "treasure", 23: "treasure", 25: "whirl", 26: "treasure", 28: "treasure" },
      start: "⛵", finish: "💰", music: "quiz",
    },
    island: {
      key: "island", icon: "🌋", name: "Kepulauan Ajaib", tag: "JELAJAH",
      blurb: "Menjelajah pulau gunung api, salju, sakura & piramida. Setiap pulau baru memberi hadiah!",
      skills: ["letusan", "badai", "ombak", "longsor", "sakura", "pelangi", "kura", "ramal"],
      earn: "checkpoint", earnText: "🚩 <b>Setiap melewati bendera pulau</b> (petak 5, 10, 15, …) = dapat 1 skill. Benar 2x beruntun juga dapat!",
      earnShort: "Lewati 🚩 / 2x beruntun",
      tiles: { 5: "flag", 10: "flag", 15: "flag", 20: "flag", 25: "flag", 7: "lava", 18: "lava", 27: "lava", 12: "rainbow", 22: "rainbow" },
      start: "🛶", finish: "🏯", music: "quiz",
    },
    tea: {
      key: "tea", icon: "🍵", name: "Kebun Teh", tag: "PETIK",
      blurb: "Menyusuri perbukitan kebun teh berkabut. Petik daun teh sebanyak-banyaknya untuk membuka skill!",
      skills: ["tehHangat", "ulat", "hujan", "caping", "lori", "poci", "tunas"],
      earn: "leaf", earnText: "🍃 <b>Petik daun teh</b>: jawaban benar = 1 daun (tercepat +1, HOTS +1). <b>Terkumpul 3 daun = 1 skill</b>. Mendarat di 🌿 Pucuk Teh = +2 daun.",
      earnShort: "Kumpulkan 3 🍃 daun",
      tiles: { 3: "pucuk", 6: "kabut", 9: "lori", 12: "pucuk", 15: "kabut", 17: "pucuk", 20: "lori", 23: "kabut", 25: "pucuk", 28: "kabut" },
      start: "🧺", finish: "🏡", music: "quiz",
    },
    edutech: {
      key: "edutech", icon: "🦄", name: "Start-Up Edutech", tag: "STARTUP",
      blurb: "Bangun startup edutech dari garasi sampai jadi unicorn! Hindari bug server, kejar momen viral, dan rebut pendanaan investor.",
      skills: ["akuisisi", "bugkirim", "serverdown", "mentor", "pivot", "fund", "nda"],
      earn: "funding", earnText: "💸 <b>Pendanaan untuk yang mengejar</b>: jawab benar saat posisimu di <b>separuh bawah</b> klasemen = dapat 1 skill. Mendarat di 🤝 Investor juga dapat 1 skill. Benar soal HOTS = 1 skill.",
      earnShort: "Benar saat tertinggal / 🤝 Investor",
      tiles: { 4: "investor", 7: "bugtile", 10: "viral", 13: "investor", 16: "burnout", 19: "viral", 21: "investor", 24: "bugtile", 26: "viral", 28: "bugtile" },
      start: "🏠", finish: "🦄", music: "quiz",
    },
    space: {
      key: "space", icon: "🚀", name: "Galaksi Zathura", tag: "KLASIK",
      blurb: "Misi luar angkasa: terbang melewati planet dan meteor menuju pesawat induk.",
      skills: ["freeze", "bomb", "hole", "swap", "rocket", "star", "shield", "clue"],
      earn: "streak", earnText: "🔥 <b>3x benar beruntun</b> atau <b>benar soal HOTS</b> = dapat 1 skill.",
      earnShort: "3x beruntun / benar HOTS",
      tiles: { 6: "worm", 14: "meteor", 18: "worm", 24: "meteor", 28: "meteor" },
      start: "🚀", finish: "🛸", music: "quiz",
    },
  };
  // Petak spesial: efek saat MENDARAT setelah menjawab
  const TILE_FX = {
    arrow: { icon: "➡️", name: "Jalan Tol", desc: "Maju 1 petak lagi", d: 1 },
    uturn: { icon: "↩️", name: "Putar Balik", desc: "Mundur 1 petak", d: -1 },
    stop: { icon: "🛑", name: "STOP", desc: "Berhenti: tidak bisa menjawab soal berikutnya", freeze: true },
    treasure: { icon: "💰", name: "Peti Harta", desc: "Dapat 1 skill", skill: true },
    pucuk: { icon: "🌿", name: "Pucuk Teh", desc: "Dapat 2 daun teh", leaves: 2 },
    kabut: { icon: "🌫️", name: "Kabut Puncak", desc: "Tersesat di kabut, mundur 1 petak", d: -1 },
    lori: { icon: "🛤️", name: "Rel Lori", desc: "Menumpang lori, maju 2 petak", d: 2 },
    investor: { icon: "🤝", name: "Investor", desc: "Dapat pendanaan: 1 skill", skill: true },
    bugtile: { icon: "🐞", name: "Bug Server", desc: "Aplikasi error, mundur 2 petak", d: -2 },
    viral: { icon: "📈", name: "Viral!", desc: "Kontenmu viral, maju 2 petak", d: 2 },
    burnout: { icon: "😵", name: "Burnout", desc: "Kelelahan: tidak bisa menjawab soal berikutnya", freeze: true },
    whirl: { icon: "🌀", name: "Pusaran", desc: "Tersedot mundur 2 petak", d: -2 },
    flag: { icon: "🚩", name: "Pulau Baru", desc: "Dilewati = dapat 1 skill", pass: true },
    lava: { icon: "🔥", name: "Lava", desc: "Mundur 1 petak", d: -1 },
    rainbow: { icon: "🌈", name: "Pelangi", desc: "Maju 2 petak", d: 2 },
    worm: { icon: "🌌", name: "Lubang Cacing", desc: "Maju 2 petak", d: 2 },
    meteor: { icon: "☄️", name: "Hujan Meteor", desc: "Mundur 1 petak", d: -1 },
  };

  // ---------- Tata letak petak (ular berliku, START kiri bawah, FINISH atas) ----------
  const ROWS = Math.ceil((GOAL + 1) / COLS);
  const PTS = [];
  for (let t = 0; t <= GOAL; t++) {
    const r = Math.floor(t / COLS), ci = t % COLS, col = r % 2 === 0 ? ci : COLS - 1 - ci;
    const x = 95 + col * ((W - 190) / (COLS - 1));
    const y = H - 85 - r * ((H - 170) / (ROWS - 1)) + Math.sin(col * 1.1 + r) * 10;
    PTS.push([Math.round(x), Math.round(y)]);
  }
  // jalur halus: tambahkan titik bantu di tikungan agar membentuk huruf U
  function pathD() {
    const pts = [];
    PTS.forEach((p, t) => {
      pts.push(p);
      const next = PTS[t + 1];
      if (next && Math.floor(t / COLS) !== Math.floor((t + 1) / COLS)) {
        const right = p[0] > W / 2;
        pts.push([p[0] + (right ? 55 : -55), (p[1] + next[1]) / 2]);
      }
    });
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 2] || pts[i - 1], p1 = pts[i - 1], p2 = pts[i], p3 = pts[i + 1] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;
    }
    return d;
  }
  const D = pathD();
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  // titik dekorasi: di celah antarbaris & tepi, jauh dari jalan
  const DECOR_SPOTS = (() => {
    seed = 7; const out = [];
    for (let i = 0; i < 400 && out.length < 46; i++) {
      const x = 20 + rnd() * (W - 40), y = 20 + rnd() * (H - 40);
      if (PTS.some(([px, py]) => Math.hypot(px - x, py - y) < 62)) continue;
      if (out.some(([ox, oy]) => Math.hypot(ox - x, oy - y) < 52)) continue;
      out.push([Math.round(x), Math.round(y)]);
    }
    return out;
  })();
  const emo = (x, y, e, s = 34, extra = "") => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" dominant-baseline="central"${extra}>${e}</text>`;
  const rowY = (r) => PTS[Math.min(GOAL, r * COLS)][1];

  function blob(cx, cy, rx, ry, fill, n = 14, jag = 0.16) {
    seed = Math.round(cx * 7 + cy * 13);
    let d = "";
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, k = 1 + (rnd() - .5) * jag * 2;
      const x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k;
      d += (i ? " L" : "M") + x.toFixed(1) + "," + y.toFixed(1);
    }
    return `<path d="${d} Z" fill="${fill}" stroke-linejoin="round"/>`;
  }

  // ---------- Gambar per tema ----------
  function bgArt(theme) {
    let g = "";
    if (theme === "city") {
      g += `<rect width="${W}" height="${H}" fill="#86cf63"/>`;
      g += blob(80, 70, 170, 110, "#f1d79b") + blob(940, 700, 190, 120, "#f1d79b") + blob(960, 330, 90, 120, "#f1d79b");
      g += `<path d="M40,${H - 30} h80 M140,${H - 30} h80" stroke="#6fb84e" stroke-width="10" stroke-linecap="round"/>`;
      DECOR_SPOTS.forEach(([x, y], i) => {
        const k = i % 7;
        if (k === 0 || k === 3) g += `<g transform="translate(${x},${y})"><rect x="-16" y="-34" width="32" height="44" rx="2" fill="${i % 2 ? "#3d7fd6" : "#e8eef7"}" stroke="#2b4f8a" stroke-width="2"/>${[0, 1, 2].map((r) => `<rect x="-10" y="${-28 + r * 12}" width="7" height="7" fill="#bfe3ff"/><rect x="3" y="${-28 + r * 12}" width="7" height="7" fill="#bfe3ff"/>`).join("")}</g>`;
        else if (k === 5) g += emo(x, y, i % 2 ? "🚌" : "🚙", 30);
        else g += `<g transform="translate(${x},${y})"><rect x="-3" y="4" width="6" height="12" fill="#8a5a2b"/><circle cy="-6" r="${14 + (i % 3) * 2}" fill="#3fa34d"/><circle cx="-7" cy="-2" r="9" fill="#4cb85a"/></g>`;
      });
    } else if (theme === "pirate") {
      g += `<rect width="${W}" height="${H}" fill="#2fa6b3"/>`;
      seed = 3; for (let i = 0; i < 40; i++) { const x = rnd() * W, y = rnd() * H; g += `<path d="M${x},${y} q8,-6 16,0 q8,6 16,0" stroke="#7fd6df" stroke-width="3" fill="none" opacity=".7"/>`; }
      for (let r = 0; r < ROWS; r++) { const y = rowY(r); g += blob(W / 2, y, 470, 52, "#f3d48b", 22, .1) + blob(W / 2, y - 6, 430, 34, "#8ccf5c", 22, .14); }
      // jembatan kayu di tikungan
      for (let r = 0; r < ROWS - 1; r++) { const right = r % 2 === 0, x = right ? W - 50 : 50, y1 = rowY(r), y2 = rowY(r + 1); g += `<g stroke="#8a5a2b" stroke-width="5">${Array.from({ length: 6 }, (_, i) => { const y = y1 - (i + .5) * (y1 - y2) / 6; return `<line x1="${x - 20}" y1="${y}" x2="${x + 20}" y2="${y}"/>`; }).join("")}</g><line x1="${x - 22}" y1="${y1}" x2="${x - 22}" y2="${y2}" stroke="#5c3a1a" stroke-width="3"/><line x1="${x + 22}" y1="${y1}" x2="${x + 22}" y2="${y2}" stroke="#5c3a1a" stroke-width="3"/>`; }
      DECOR_SPOTS.forEach(([x, y], i) => { const set = ["🌴", "🐟", "⛵", "🌴", "🐙", "🐚", "🦈", "🌴", "🪸", "🐠"]; g += emo(x, y, set[i % set.length], 28); });
      g += emo(70, H - 40, "🏴‍☠️", 46) + emo(W - 70, 50, "🗝️", 34);
    } else if (theme === "island") {
      g += `<rect width="${W}" height="${H}" fill="#56c3dd"/>`;
      seed = 11; for (let i = 0; i < 30; i++) { const x = rnd() * W, y = rnd() * H; g += `<path d="M${x},${y} q10,-6 20,0" stroke="#a6e6f3" stroke-width="3" fill="none" opacity=".8"/>`; }
      const lands = ["#8fd16a", "#f5b8d6", "#eef6fb", "#e9c77b", "#9ad86f"], tops = ["#6dbb4b", "#e48dbb", "#cfe3ef", "#d4a955", "#79c552"];
      for (let r = 0; r < ROWS; r++) { const y = rowY(r); g += blob(W / 2, y, 480, 58, "#f8e6b5", 20, .08) + blob(W / 2, y, 455, 46, lands[r], 20, .12) + blob(W / 2 + 80, y - 10, 220, 18, tops[r], 12, .2); }
      const sets = [["🌴", "🛖", "🌋", "🦜"], ["🌸", "⛩️", "🗻", "🌸"], ["🐧", "❄️", "🏔️", "⛄"], ["🐫", "🗿", "🌵", "🏜️"], ["🍄", "🌲", "🦋", "🌳"]];
      DECOR_SPOTS.forEach(([x, y], i) => {
        let r = 0, best = 1e9; for (let k = 0; k < ROWS; k++) { const dd = Math.abs(rowY(k) - y); if (dd < best) { best = dd; r = k; } }
        g += best < 80 ? emo(x, y, sets[r][i % 4], 30) : emo(x, y, ["🐬", "⛵", "🐳", "🐠"][i % 4], 26);
      });
      g += emo(W - 60, 45, "🏯", 46);
    } else if (theme === "tea") {
      g += `<defs><linearGradient id="teaSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdeccf"/><stop offset="1" stop-color="#7fbf6a"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#teaSky)"/>`;
      // bukit-bukit di kejauhan
      g += `<path d="M0,120 Q160,30 330,110 T660,90 T1000,100 V0 H0 Z" fill="#e9f6ea"/><path d="M0,140 Q200,60 420,135 T1000,120 V160 H0 Z" fill="#a9d79a" opacity=".8"/>`;
      // barisan perdu teh melengkung (terasering)
      for (let r = 0; r < 26; r++) {
        const y = 150 + r * 24, amp = 14 + (r % 3) * 4, ph = (r % 2) * 60;
        g += `<path d="M-20,${y} Q${160 + ph},${y - amp} 340,${y} T700,${y} T1040,${y}" stroke="${r % 2 ? "#3f8f3a" : "#4fa646"}" stroke-width="15" fill="none" stroke-linecap="round" opacity=".95"/>`;
        g += `<path d="M-20,${y + 9} Q${160 + ph},${y + 9 - amp} 340,${y + 9} T700,${y + 9} T1040,${y + 9}" stroke="#6b4a2b" stroke-width="2" fill="none" opacity=".25"/>`;
      }
      // kabut tipis
      seed = 21; for (let i = 0; i < 7; i++) { const x = rnd() * W, y = 180 + rnd() * (H - 260); g += `<ellipse cx="${x}" cy="${y}" rx="${90 + rnd() * 80}" ry="16" fill="#fff" opacity=".35"/>`; }
      DECOR_SPOTS.forEach(([x, y], i) => { const set = ["🍃", "👒", "🌿", "🧺", "🍃", "🏡", "🌳", "🐦", "🌿", "🍂"]; if (i % 2 === 0) g += emo(x, y, set[(i / 2) % set.length], 26); });
      g += emo(80, 70, "⛰️", 54) + emo(900, 60, "🌄", 44) + emo(520, 52, "☁️", 38);
    } else if (theme === "edutech") {
      g += `<defs><linearGradient id="eduBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b2fb8"/><stop offset=".55" stop-color="#1e6fd9"/><stop offset="1" stop-color="#0fb5a6"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#eduBg)"/>`;
      // grid kantor / sirkuit
      for (let x = 0; x <= W; x += 50) g += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#fff" stroke-opacity=".06"/>`;
      for (let y = 0; y <= H; y += 50) g += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#fff" stroke-opacity=".06"/>`;
      seed = 31; for (let i = 0; i < 18; i++) { const x = Math.round(rnd() * W / 50) * 50, y = Math.round(rnd() * H / 50) * 50, l = 50 + Math.round(rnd() * 3) * 50; g += `<path d="M${x},${y} h${l} v50" stroke="#7ff0e0" stroke-opacity=".25" stroke-width="3" fill="none"/><circle cx="${x + l}" cy="${y + 50}" r="5" fill="#7ff0e0" fill-opacity=".45"/>`; }
      // grafik pertumbuhan di latar
      g += `<path d="M40,${H - 40} L220,${H - 120} L380,${H - 100} L560,${H - 260} L740,${H - 300} L960,${H - 560}" stroke="#d4ff3a" stroke-opacity=".22" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      DECOR_SPOTS.forEach(([x, y], i) => { const set = ["💻", "📚", "🎓", "💡", "📱", "☕", "🧑‍💻", "📊", "🚀", "✏️"]; if (i % 2 === 0) g += emo(x, y, set[(i / 2) % set.length], 28); });
      g += emo(70, H - 120, "🏢", 46) + emo(W - 80, 60, "🌈", 40);
    } else {
      g += `<defs><radialGradient id="neb" cx="30%" cy="30%" r="80%"><stop offset="0" stop-color="#3b1d6e"/><stop offset=".6" stop-color="#140a33"/><stop offset="1" stop-color="#05030f"/></radialGradient><filter id="glow"><feGaussianBlur stdDeviation="6"/></filter></defs><rect width="${W}" height="${H}" fill="url(#neb)"/>`;
      seed = 5; for (let i = 0; i < 140; i++) g += `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * H).toFixed(0)}" r="${(rnd() * 1.8 + .3).toFixed(1)}" fill="#fff" opacity="${(rnd() * .7 + .3).toFixed(2)}"/>`;
      DECOR_SPOTS.forEach(([x, y], i) => { const set = ["🪐", "🌕", "☄️", "🛰️", "🌑", "✨", "🌠", "👽"]; if (i % 2 === 0) g += emo(x, y, set[(i / 2) % set.length], 30); });
    }
    return g;
  }
  function roadArt(theme) {
    if (theme === "city") return `<path d="${D}" stroke="#fff" stroke-width="78" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${D}" stroke="#4b5059" stroke-width="66" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${D}" stroke="#f7f7f7" stroke-width="3" fill="none" stroke-dasharray="14 14"/>`;
    if (theme === "pirate") return `<path d="${D}" stroke="#c0392b" stroke-width="7" fill="none" stroke-dasharray="16 12" stroke-linecap="round"/>`;
    if (theme === "island") return `<path d="${D}" stroke="#c9a66b" stroke-width="50" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${D}" stroke="#f6e7c1" stroke-width="42" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (theme === "tea") return `<path d="${D}" stroke="#7a5230" stroke-width="46" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${D}" stroke="#c9a06a" stroke-width="38" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${D}" stroke="#e6c896" stroke-width="2" fill="none" stroke-dasharray="3 12"/>`;
    if (theme === "edutech") return `<path d="${D}" stroke="#0b1a3a" stroke-width="50" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/><path d="${D}" stroke="#16306b" stroke-width="40" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${D}" stroke="#5ef2df" stroke-width="3" fill="none" stroke-dasharray="10 10"/>`;
    return `<path d="${D}" stroke="#a855f7" stroke-width="40" fill="none" stroke-linecap="round" filter="url(#glow)" opacity=".8"/><path d="${D}" stroke="#2a1a55" stroke-width="30" fill="none" stroke-linecap="round"/><path d="${D}" stroke="#c4b5fd" stroke-width="2" fill="none" stroke-dasharray="4 10"/>`;
  }
  function tileArt(theme, t) {
    const [x, y] = PTS[t], th = THEMES[theme], sp = th.tiles[t], fxd = sp && TILE_FX[sp];
    const label = t === 0 ? "START" : t === GOAL ? "FINISH" : String(t);
    let shape = "", txtFill = "#fff";
    if (t === 0 || t === GOAL) {
      const c = t === 0 ? "#2f6fdb" : "#e0352b";
      return `<g class="tl-end"><rect x="${x - 48}" y="${y - 22}" width="96" height="44" rx="8" fill="${c}" stroke="#fff" stroke-width="4"/><text x="${x}" y="${y + 1}" font-size="17" font-weight="900" fill="#fff" text-anchor="middle" dominant-baseline="central" font-family="Archivo, sans-serif">${label}</text>${emo(x, y - 42, t === 0 ? th.start : th.finish, 34)}</g>`;
    }
    if (theme === "city") shape = `<rect x="${x - 25}" y="${y - 25}" width="50" height="50" rx="6" fill="#5b616b" stroke="#fff" stroke-width="3"/>`;
    else if (theme === "pirate") { const big = sp === "treasure"; shape = `<circle cx="${x}" cy="${y}" r="${big ? 27 : 21}" fill="${big ? "#ffd34d" : "#f7c948"}" stroke="${big ? "#a86b00" : "#b8860b"}" stroke-width="${big ? 5 : 3}"/><circle cx="${x}" cy="${y}" r="${big ? 19 : 14}" fill="none" stroke="#fff3" stroke-width="3"/>`; txtFill = "#5b3a00"; }
    else if (theme === "island") { shape = `<circle cx="${x}" cy="${y}" r="23" fill="#fffaf0" stroke="#b08a52" stroke-width="3"/>`; txtFill = "#6b4a1d"; }
    else if (theme === "tea") { const pk = sp === "pucuk"; shape = `<circle cx="${x}" cy="${y}" r="${pk ? 26 : 23}" fill="${pk ? "#d9f99d" : "#f4fbe9"}" stroke="${pk ? "#3f8f3a" : "#5b8f3a"}" stroke-width="${pk ? 5 : 3}"/>`; txtFill = "#2f5a1f"; }
    else if (theme === "edutech") { const inv = sp === "investor"; shape = `<rect x="${x - 24}" y="${y - 24}" width="48" height="48" rx="14" fill="${inv ? "#ffd34d" : "#ffffff"}" stroke="${inv ? "#a86b00" : "#2c4bd1"}" stroke-width="${inv ? 5 : 3}"/>`; txtFill = inv ? "#5b3a00" : "#1c2f8a"; }
    else shape = `<circle cx="${x}" cy="${y}" r="23" fill="#120a2a" stroke="#c4b5fd" stroke-width="3"/>`;
    const sign = fxd ? (theme === "city"
      ? `<g transform="translate(${x + 30},${y - 34})">${sp === "stop" ? `<polygon points="-11,-5 -5,-11 5,-11 11,-5 11,5 5,11 -5,11 -11,5" fill="#d93025" stroke="#fff" stroke-width="2"/><text y="1" font-size="6.5" font-weight="900" fill="#fff" text-anchor="middle" dominant-baseline="central">STOP</text>` : sp === "arrow" ? `<circle r="12" fill="#2f6fdb" stroke="#fff" stroke-width="2"/><path d="M-6,0 h10 M1,-5 l5,5 l-5,5" stroke="#fff" stroke-width="3" fill="none"/>` : `<rect x="-11" y="-11" width="22" height="22" rx="3" fill="#ffc928" stroke="#fff" stroke-width="2"/><path d="M3,6 v-8 a4,4 0 0 0 -8,0 v3 M-8,-1 l3,3 l3,-3" stroke="#222" stroke-width="2.4" fill="none"/>`}</g>`
      : emo(x + 24, y - 26, fxd.icon, sp === "treasure" ? 22 : 20)) : "";
    return `<g>${shape}<text x="${x}" y="${y + 1}" font-size="${t > 9 ? 17 : 19}" font-weight="900" fill="${txtFill}" text-anchor="middle" dominant-baseline="central" font-family="Archivo, sans-serif">${label}</text>${sign}</g>`;
  }
  const cache = {};
  function svg(theme) {
    if (!THEMES[theme]) theme = "space";
    if (!cache[theme]) cache[theme] = `<svg class="mapsvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${bgArt(theme)}${roadArt(theme)}${PTS.map((_, t) => tileArt(theme, t)).join("")}</svg>`;
    return cache[theme];
  }
  // posisi (persen) sebuah petak di atas gambar
  const at = (t) => { const [x, y] = PTS[Math.max(0, Math.min(GOAL, t))]; return { l: (x / W) * 100, t: (y / H) * 100 }; };

  // Penjelasan skill & cara dapat (untuk layar sebelum mulai)
  function tutorialHtml(theme, compact = false, allowed = null) {
    const th = THEMES[theme] || THEMES.space;
    const list = allowed ? th.skills.filter((k) => allowed.includes(k)) : th.skills;
    const tl = [...new Set(Object.values(th.tiles))].map((k) => TILE_FX[k]);
    return `<div class="tut ${compact ? "compact" : ""}">
      <div class="tut-earn"><span class="tut-h">🎁 Cara dapat skill</span><span>${th.earnText} Tas maks 3.</span></div>
      ${tl.length ? `<div class="tut-tiles"><span class="tut-h">🧩 Petak spesial</span>${tl.map((f) => `<span class="tt">${f.icon} <b>${f.name}</b> ${f.desc}</span>`).join("")}</div>` : ""}
      ${allowed && list.length < th.skills.length ? `<div class="tut-earn"><span class="tut-h">🚫 Dimatikan host</span><span>${th.skills.filter((k) => !list.includes(k)).map((k) => `${SKILLS[k].icon} ${SKILLS[k].name}`).join(", ") || "-"}${list.length ? "" : " — balapan tanpa skill!"}</span></div>` : ""}
      <div class="tut-skills">${list.map((k) => { const s = SKILLS[k]; return `<div class="tsk"><span class="tsk-i">${s.icon}</span><div><b>${s.name}</b>${s.target === "pick" ? ` <em>serang</em>` : s.target === "auto" ? ` <em>otomatis</em>` : s.eff === "quake" ? ` <em>semua lawan</em>` : s.eff === "topBack" ? ` <em>3 teratas</em>` : ` <em>diri sendiri</em>`}<small>${s.desc}</small><i>Contoh: ${s.ex}</i></div></div>`; }).join("")}</div>
    </div>`;
  }

  window.MAPTHEMES = THEMES;
  window.MAPART = { SKILLS, THEMES, TILE_FX, GOAL, COLS, svg, at, tutorialHtml, PTS };
})();
