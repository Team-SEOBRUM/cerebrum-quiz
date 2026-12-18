/* Cerebrum Quiz — mode "✍️ Studio Artikel" (studi kasus penulisan artikel).
 * Tiap sesi = 1 studi kasus dari 15 platform: peserta menulis JUDUL, META DESCRIPTION, SUB BAB (H2)
 * atau ALT TEXT gambar. Sistem menilai otomatis (0–100) dengan rubrik SEO yang transparan,
 * lalu tampil pembahasan + contoh jawaban ideal di setiap sesi. Host = penilai (HP tidak bisa memalsukan skor).
 */
(() => {
  "use strict";

  // =========================================================
  //  PENILAIAN OTOMATIS (murni, bisa dites tanpa browser)
  // =========================================================
  const norm = (s) => " " + String(s || "").toLowerCase().replace(/[^a-z0-9à-ÿ]+/g, " ").trim() + " ";
  const words = (s) => norm(s).trim().split(" ").filter(Boolean);
  const hasPhrase = (t, k) => norm(t).includes(norm(k));
  const countPhrase = (t, k) => { const a = norm(t), b = norm(k).trim(); if (!b) return 0; let n = 0, i = 0; while ((i = a.indexOf(" " + b + " ", i)) >= 0) { n++; i += b.length; } return n; };
  const tokens = (k) => words(k).filter((w) => w.length > 2);
  const allTokens = (t, k) => { const w = new Set(words(t)); const tk = tokens(k); return tk.length > 0 && tk.every((x) => w.has(x)); };
  const kwLevel = (t, k) => (hasPhrase(t, k) ? 2 : allTokens(t, k) ? 1 : 0);
  const POWER = ["lengkap", "terbaru", "mudah", "cepat", "ampuh", "rahasia", "panduan", "tips", "cara", "strategi", "terbukti", "gratis", "wajib", "jitu", "praktis", "contoh", "daftar", "kunci", "efektif", "pasti", "lolos", "terlengkap", "rahasia", "langkah", "trik"];
  const CTA = ["pelajari", "simak", "cek", "coba", "latihan", "daftar", "mulai", "temukan", "baca", "yuk", "ikuti", "persiapkan", "kuasai", "pahami", "kenali", "unduh", "gabung", "dapatkan", "siapkan", "ukur", "naikkan", "tingkatkan"];
  const QW = ["apa", "bagaimana", "mengapa", "kenapa", "berapa", "siapa", "kapan", "di mana", "dimana", "seperti apa"];
  const BAD_ALT = /^\s*(gambar|foto|image|picture|ilustrasi gambar)\s+(dari|of|tentang)?/i;
  const lazy = (s) => { const t = words(s); if (/(.)\1{5,}/.test(s.toLowerCase())) return true; if (t.length < 3) return false; return new Set(t).size / t.length < 0.4; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const len = (s) => String(s || "").trim().length;
  const band = (n, lo, hi, lo2, hi2) => (n >= lo && n <= hi ? 1 : n >= lo2 && n <= hi2 ? 0.5 : 0);
  const crit = (n, s, m, tip) => ({ n, s: Math.round(clamp(s, 0, m)), m, tip });

  const TASKS = {
    judul: { k: "judul", i: "🏷️", n: "Judul artikel (SEO title)", short: "Judul", sec: 45, multi: false, max: 100, range: "40–60 karakter",
      ins: "Tulis 1 judul artikel yang menarik diklik DAN ramah SEO.",
      rubric: ["Panjang ideal 40–60 karakter", "Memuat keyword utama, sebaiknya di awal", "Ada angka/tahun & kata kuat (tips, cara, lengkap…)", "Struktur jelas (pakai : atau –), tidak lebay"] },
    meta: { k: "meta", i: "🔎", n: "Meta description", short: "Meta", sec: 60, multi: false, max: 220, range: "120–155 karakter",
      ins: "Tulis meta description yang muncul di bawah judul hasil pencarian Google.",
      rubric: ["Panjang ideal 120–155 karakter", "Keyword utama di awal + keyword turunan", "Ada ajakan (CTA): pelajari, simak, yuk coba…", "Sebut platform, kalimat lengkap, tidak spam"] },
    subbab: { k: "subbab", i: "🧱", n: "Sub bab (H2) artikel", short: "Sub bab", sec: 60, multi: true, max: 700, range: "3–6 sub bab, 1 per baris",
      ins: "Tulis kerangka 3–6 sub bab (H2), satu sub bab per baris, urut dari pengenalan sampai tips.",
      rubric: ["3–6 sub bab, tiap baris 15–70 karakter", "Keyword utama muncul (tidak di semua baris)", "Mencakup keyword turunan", "Ada sub bab pertanyaan (Apa/Bagaimana…?) & tidak berulang"] },
    alt: { k: "alt", i: "🖼️", n: "Alt text / deskripsi gambar", short: "Alt gambar", sec: 60, multi: false, max: 200, range: "50–125 karakter",
      ins: "Tulis alt text untuk gambar di artikel: jelaskan isi gambar untuk pembaca tunanetra & mesin pencari.",
      rubric: ["Panjang ideal 50–125 karakter", "Menyebut objek penting di gambar", "Memuat keyword secara alami (1×)", "Tanpa awalan \"gambar/foto dari\", tanpa #hashtag"] },
    paragraf: { k: "paragraf", i: "📄", n: "Paragraf pembuka (4 kalimat)", short: "Paragraf", sec: 120, multi: false, max: 900, range: "tepat 4 kalimat, 50–100 kata",
      ins: "Tulis 1 paragraf pembuka artikel berisi tepat 4 kalimat: kenalkan topik, jelaskan, beri alasan penting, lalu tutup dengan ajakan.",
      rubric: ["Tepat 4 kalimat, total 50–100 kata", "Keyword utama di kalimat pertama", "Memuat keyword turunan", "Kalimat ringkas (≤25 kata) & ditutup ajakan/sebut platform"] },
  };
  const sentences = (t) => String(t || "").replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter((x) => words(x).length >= 3);

  function scoreTitle(t, cs) {
    const L = len(t), kl = kwLevel(t, cs.kw), pos = norm(t).indexOf(norm(cs.kw).trim());
    return [
      crit("Panjang 40–60 karakter", 20 * band(L, 40, 60, 30, 70), 20, L < 40 ? "Terlalu pendek — tambahkan manfaat/angka." : L > 60 ? "Terlalu panjang — judul terpotong di Google (>60)." : "Pas, tidak terpotong di Google."),
      crit("Keyword utama", kl === 2 ? 25 : kl ? 15 : 0, 25, kl === 2 ? "Keyword utama ada utuh." : kl ? "Kata keyword ada tapi tidak utuh/berurutan." : `Masukkan keyword "${cs.kw}".`),
      crit("Keyword di awal judul", kl === 2 && pos >= 0 && pos <= Math.max(25, L * 0.45) ? 10 : 0, 10, "Keyword di awal judul lebih kuat untuk SEO."),
      crit("Angka / tahun", /\d/.test(t) ? 10 : 0, 10, "Angka (7 tips, 2026) membuat judul lebih spesifik & menarik diklik."),
      crit("Kata kuat (menarik)", POWER.some((w) => norm(t).includes(" " + w + " ")) ? 10 : 0, 10, "Pakai kata kuat: tips, cara, lengkap, terbaru, ampuh, panduan…"),
      crit("Struktur jelas", /[:\-–—|?]/.test(t) ? 10 : 0, 10, "Pemisah (:, –) atau bentuk pertanyaan memperjelas isi."),
      crit("Penulisan rapi", t.trim() && t !== t.toUpperCase() && /^[A-Z0-9]/.test(t.trim()) ? 5 : 0, 5, "Awali huruf kapital, hindari HURUF BESAR semua."),
      crit("Tidak lebay / spam", !/[!?]{2,}/.test(t) && countPhrase(t, cs.kw) <= 1 && (t.match(/[\u{1F300}-\u{1FAFF}]/gu) || []).length === 0 ? 10 : 0, 10, "Tanpa !!!, emoji, atau keyword diulang-ulang."),
    ];
  }
  function scoreMeta(t, cs, app) {
    const L = len(t), kl = kwLevel(t, cs.kw), pos = norm(t).indexOf(norm(cs.kw).trim());
    const rel = cs.rel.filter((r) => kwLevel(t, r) > 0).length;
    return [
      crit("Panjang 120–155 karakter", 25 * band(L, 120, 155, 100, 170), 25, L < 120 ? "Terlalu pendek — tambahkan manfaat & CTA." : L > 155 ? "Terlalu panjang — terpotong di hasil Google." : "Pas untuk tampilan Google."),
      crit("Keyword utama", kl === 2 ? 25 : kl ? 15 : 0, 25, kl ? "Keyword muncul — Google menebalkannya di hasil pencarian." : `Masukkan keyword "${cs.kw}".`),
      crit("Keyword di awal", kl === 2 && pos >= 0 && pos <= 80 ? 5 : 0, 5, "Letakkan keyword di kalimat pertama."),
      crit("Ajakan (CTA)", CTA.some((w) => norm(t).includes(" " + w + " ")) ? 15 : 0, 15, "Tambahkan ajakan: pelajari, simak, cek, yuk coba…"),
      crit("Keyword turunan", rel >= 2 ? 15 : rel === 1 ? 8 : 0, 15, `Sebut keyword turunan: ${cs.rel.slice(0, 3).join(", ")}.`),
      crit("Menyebut platform", app && hasPhrase(t, app.n.replace(".id", "")) ? 5 : 0, 5, `Sebut ${app ? app.n : "platform"} agar pembaca tahu sumbernya.`),
      crit("Kalimat lengkap", /[.!?]\s*$/.test(t.trim()) ? 5 : 0, 5, "Akhiri dengan tanda baca — meta adalah kalimat, bukan daftar kata."),
      crit("Tidak spam keyword", countPhrase(t, cs.kw) <= 2 && words(t).length >= 12 ? 5 : 0, 5, "Keyword maks 2×, minimal 12 kata."),
    ];
  }
  const cleanLines = (t) => String(t || "").split(/\n+/).map((l) => l.replace(/^\s*(h2\s*[:\-.]?|[-*•–]|\d+[.)])\s*/i, "").trim()).filter((l) => l.length > 0);
  function scoreSub(t, cs) {
    const ls = cleanLines(t), n = ls.length;
    const okLen = ls.filter((l) => l.length >= 15 && l.length <= 70).length;
    const kwIn = ls.filter((l) => kwLevel(l, cs.kw) > 0).length, kwFull = ls.some((l) => kwLevel(l, cs.kw) === 2);
    const rel = cs.rel.filter((r) => ls.some((l) => kwLevel(l, r) > 0)).length;
    const q = ls.some((l) => /\?\s*$/.test(l) || QW.some((w) => norm(l).startsWith(" " + w + " ")));
    const uniq = new Set(ls.map((l) => norm(l))).size, first = new Set(ls.map((l) => words(l)[0] || "")).size;
    return [
      crit("Jumlah 3–6 sub bab", 20 * band(n, 3, 6, 2, 8), 20, n < 3 ? "Kurang — artikel butuh minimal 3 sub bab." : n > 6 ? "Terlalu banyak untuk satu artikel ringkas." : "Jumlah sub bab pas."),
      crit("Panjang tiap sub bab", n ? (15 * okLen) / n : 0, 15, "Tiap sub bab ideal 15–70 karakter: jelas tapi ringkas."),
      crit("Keyword utama", kwFull ? 15 : kwIn ? 8 : 0, 15, `Pakai keyword "${cs.kw}" minimal di satu sub bab.`),
      crit("Keyword turunan", rel >= 2 ? 20 : rel === 1 ? 10 : 0, 20, `Bahas topik turunan: ${cs.rel.slice(0, 4).join(", ")}.`),
      crit("Sub bab pertanyaan", q ? 10 : 0, 10, "Sub bab \"Apa itu…?\" / \"Bagaimana…?\" berpeluang muncul di Google (featured snippet/PAA)."),
      crit("Variasi & tidak berulang", n && uniq === n && first / n >= 0.7 ? 10 : n && uniq === n ? 5 : 0, 10, "Hindari sub bab kembar & awalan kata yang sama terus."),
      crit("Tidak keyword stuffing", n && kwIn / n <= 0.6 ? 10 : 0, 10, "Keyword jangan dipaksakan di semua sub bab."),
    ];
  }
  function scoreAlt(t, cs) {
    const L = len(t), kl = kwLevel(t, cs.kw), obj = (cs.iw || []).filter((w) => norm(t).includes(" " + w + " ")).length;
    return [
      crit("Panjang 50–125 karakter", 20 * band(L, 50, 125, 30, 160), 20, L < 50 ? "Terlalu singkat — jelaskan isi gambar." : L > 125 ? "Terlalu panjang — pembaca layar jadi bertele-tele." : "Panjang pas."),
      crit("Objek di gambar", obj >= 3 ? 30 : obj === 2 ? 20 : obj === 1 ? 10 : 0, 30, `Sebut apa yang terlihat: ${(cs.iw || []).slice(0, 4).join(", ")}.`),
      crit("Keyword alami", kl === 2 ? 20 : kl ? 10 : 0, 20, `Sisipkan keyword "${cs.kw}" secara alami.`),
      crit("Tanpa \"gambar/foto dari\"", BAD_ALT.test(t) ? 0 : 15, 15, "Pembaca layar sudah menyebut \"gambar\" — langsung deskripsikan isinya."),
      crit("Tidak spam", countPhrase(t, cs.kw) <= 1 && !/#\w/.test(t) ? 10 : 0, 10, "Keyword cukup 1×, tanpa hashtag."),
      crit("Kalimat deskriptif", words(t).length >= 6 ? 5 : 0, 5, "Tulis frasa deskriptif, bukan daftar kata kunci."),
    ];
  }
  function scorePara(t, cs, app) {
    const ss = sentences(t), n = ss.length, W = words(t).length, kl = kwLevel(t, cs.kw);
    const rel = cs.rel.filter((r) => kwLevel(t, r) > 0).length, last = ss[n - 1] || "";
    const shortOk = n ? ss.filter((x) => words(x).length <= 25).length / n : 0;
    const closing = CTA.some((w) => norm(last).includes(" " + w + " ")) || (app && hasPhrase(last, app.n.replace(".id", "")));
    const starts = new Set(ss.map((x) => words(x)[0] || "")).size;
    return [
      crit("Tepat 4 kalimat", n === 4 ? 20 : n === 3 || n === 5 ? 10 : 0, 20, n < 4 ? `Baru ${n} kalimat — tugasnya tepat 4 kalimat.` : n > 4 ? `Ada ${n} kalimat — ringkas jadi 4.` : "Jumlah kalimat pas."),
      crit("Panjang 50–100 kata", 15 * band(W, 50, 100, 40, 120), 15, W < 50 ? "Terlalu singkat — kembangkan penjelasannya." : W > 100 ? "Terlalu panjang untuk paragraf pembuka." : "Panjang pas."),
      crit("Keyword utama", kl === 2 ? 15 : kl ? 8 : 0, 15, `Masukkan keyword "${cs.kw}".`),
      crit("Keyword di kalimat pertama", ss[0] && kwLevel(ss[0], cs.kw) > 0 ? 10 : 0, 10, "Sebut keyword di kalimat pertama agar topik langsung jelas."),
      crit("Keyword turunan", rel >= 2 ? 15 : rel === 1 ? 8 : 0, 15, `Sisipkan keyword turunan: ${cs.rel.slice(0, 3).join(", ")}.`),
      crit("Kalimat ringkas (≤25 kata)", 10 * shortOk, 10, "Pecah kalimat yang terlalu panjang agar mudah dibaca."),
      crit("Penutup ajakan / platform", closing ? 10 : 0, 10, `Tutup dengan ajakan (yuk, pelajari, coba…) atau sebut ${app ? app.n : "platform"}.`),
      crit("Tidak spam & bervariasi", countPhrase(t, cs.kw) <= 2 && (!n || starts / n >= 0.75) ? 5 : 0, 5, "Keyword maks 2×, awali kalimat dengan kata berbeda."),
    ];
  }
  /** Skor 0–100 + rincian. ctx: { others: [teks peserta lain yang sudah masuk] } */
  function score(task, text, cs, app, ctx = {}) {
    const t = String(text || "").replace(/\r/g, "").trim();
    if (!t) return { score: 0, parts: [], flags: ["Tidak menjawab"] };
    const parts = task === "judul" ? scoreTitle(t, cs) : task === "meta" ? scoreMeta(t, cs, app) : task === "subbab" ? scoreSub(t, cs) : task === "paragraf" ? scorePara(t, cs, app) : scoreAlt(t, cs);
    let s = parts.reduce((a, p) => a + p.s, 0);
    const flags = [];
    if (lazy(t)) { s *= 0.3; flags.push("🌀 Kata diulang-ulang / asal"); }
    const nt = norm(t);
    if (nt === norm(cs.ctx) || nt === norm(cs.t) || nt === norm(cs.kw)) { s *= 0.3; flags.push("📋 Menyalin soal mentah"); }
    else if (task === "alt" && nt === norm(cs.img)) { s *= 0.7; flags.push("📋 Menyalin deskripsi gambar mentah"); }
    if (task === "subbab") { const ls = cleanLines(t); if (ls.length >= 3 && ls.filter((l) => kwLevel(l, cs.kw) > 0).length / ls.length > 0.6) { s *= 0.7; flags.push("🧂 Keyword stuffing di sub bab"); } }
    if ((ctx.others || []).some((o) => norm(o) === nt)) { s *= 0.5; flags.push("👯 Sama persis dengan jawaban peserta lain"); }
    return { score: Math.round(clamp(s, 0, 100)), parts, flags };
  }
  const exampleOf = (task, cs) => (task === "subbab" ? cs.ex.h.join("\n") : task === "judul" ? cs.ex.t : task === "meta" ? cs.ex.m
    : task === "paragraf" ? (cs.ex.p || (window.ARTIKEL_PARA || {})[cs.t] || "") : cs.ex.a);
  const TEMPO = { cepat: 0.75, normal: 1, santai: 1.5 };
  const secOf = (task, tempo) => Math.round((TASKS[task].sec * (TEMPO[tempo] || 1)) / 5) * 5;
  window.ARTIKEL_SCORE = { score, TASKS, exampleOf, cleanLines, sentences, secOf };

  // =========================================================
  //  GAME
  // =========================================================
  const C = window.CQ;
  if (!C || !window.ARTIKEL_CASES) return;
  const { Host, Player, render, esc, avHtml, Sfx, Music, toast, confetti, shuffle } = C;
  const APPS = window.ARTIKEL_APPS, CASES = window.ARTIKEL_CASES;
  const appOf = (k) => APPS.find((a) => a.k === k);
  const MEDAL = ["🥇", "🥈", "🥉"];
  const caseView = (c) => ({ app: c.app, t: c.t, kw: c.kw, rel: c.rel, ctx: c.ctx, img: c.img });

  function caseCard(cv, task, { phone = false } = {}) {
    const a = appOf(cv.app) || { n: cv.app, i: "📱", d: "" }, T = TASKS[task];
    return `<div class="ar-case${phone ? " phone" : ""}">
      <div class="ar-app"><span>${a.i}</span><div><b>${esc(a.n)}</b><small>${esc(a.d)}</small></div></div>
      <div class="ar-topic">📰 ${esc(cv.t)}</div>
      <p class="ar-ctx">${esc(cv.ctx)}</p>
      <div class="ar-kw">🎯 Keyword utama: <b>${esc(cv.kw)}</b></div>
      <div class="ar-rel">🔗 Keyword turunan: ${cv.rel.map((r) => `<span>${esc(r)}</span>`).join("")}</div>
      ${task === "alt" ? `<div class="ar-img">🖼️ <b>Gambar:</b> ${esc(cv.img)}</div>` : ""}
      <div class="ar-task">${T.i} <b>Tugas: ${esc(T.n)}</b> <small>(${T.range})</small><br>${esc(T.ins)}</div>
      <ul class="ar-rub">${T.rubric.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
    </div>`;
  }
  const partsHtml = (parts) => `<div class="ar-parts">${parts.map((p) => `<div class="ar-pt${p.s >= p.m ? " full" : p.s === 0 ? " zero" : ""}"><span>${esc(p.n)}</span><i style="--w:${Math.round((p.s / p.m) * 100)}%"></i><b>${p.s}/${p.m}</b>${p.s < p.m ? `<small>💡 ${esc(p.tip)}</small>` : ""}</div>`).join("")}</div>`;
  const textHtml = (task, t) => (task === "subbab" ? `<ol class="ar-h2">${window.ARTIKEL_SCORE.cleanLines(t).map((l) => `<li>${esc(l)}</li>`).join("")}</ol>` : `<div class="ar-txt">${esc(t)}</div>`);

  // ---------- Onboarding "Cara jawab" (kisi-kisi ruang tunggu, layar pembuka host & HP) ----------
  const howtoHtml = () => `<div class="ar-how">
    <div class="ar-how-h">📖 <b>Cara jawab Studio Artikel</b></div>
    <ol class="ar-how-steps">
      <li><span>1</span><div><b>Baca studi kasus</b><small>Lihat platform, topik artikel, <b>keyword utama</b> 🎯 dan <b>keyword turunan</b> 🔗.</small></div></li>
      <li><span>2</span><div><b>Cek tugas &amp; target</b><small>Tiap sesi 1 tugas menulis dengan target panjang tertentu (lihat tabel di bawah).</small></div></li>
      <li><span>3</span><div><b>Ketik jawabanmu</b><small>Penghitung di bawah kotak membantu: karakter, jumlah sub bab, atau kalimat.</small></div></li>
      <li><span>4</span><div><b>Tekan Kirim ✈️</b><small>Hanya 1× kirim. <b>Waktu habis?</b> Tulisan yang sudah diketik terkirim otomatis.</small></div></li>
      <li><span>5</span><div><b>Lihat pembahasan</b><small>Skor 0–100 + rincian, contoh jawaban ideal, dan 🏅 klasemen sementara.</small></div></li>
    </ol>
    <table class="ar-how-t"><thead><tr><th>Tugas</th><th>Target</th><th>Cara tulis</th></tr></thead><tbody>
      <tr><td>🏷️ Judul</td><td>40–60 karakter</td><td>Keyword di awal + angka/kata kuat. <i>Contoh: Materi SKD CPNS Lengkap: 3 Subtes &amp; Tips Lolos</i></td></tr>
      <tr><td>🔎 Meta</td><td>120–155 karakter</td><td>1–2 kalimat: keyword + manfaat + ajakan (yuk, pelajari, cek…) + nama platform.</td></tr>
      <tr><td>🧱 Sub bab</td><td>3–6 baris</td><td><b>Satu sub bab per baris</b> (tekan Enter). Sertakan 1 sub bab pertanyaan: <i>Apa Itu …?</i></td></tr>
      <tr><td>🖼️ Alt gambar</td><td>50–125 karakter</td><td>Deskripsikan isi gambar + keyword 1×. Jangan diawali "gambar/foto dari".</td></tr>
      <tr><td>📄 Paragraf</td><td>4 kalimat, 50–100 kata</td><td>Kalimat 1 sebut keyword → jelaskan → alasan penting → tutup dengan ajakan.</td></tr>
    </tbody></table>
    <div class="ar-how-warn">⚠️ Nilai dipotong jika: menyalin soal, sama persis dengan jawaban teman, asal ketik/kata diulang, atau keyword dijejalkan.</div>
  </div>`;
  window.CQ_KISI_EXTRA = (bp) => (bp && /Studio Artikel/.test(bp.title) ? howtoHtml() : "");

  // ---------- Host: pengaturan ----------
  Host.arSetup = function () {
    let app = "acak", task = "campur", n = 4, tempo = "normal";
    const chips = (id, list, cur) => `<div class="chips ar-chips" id="${id}">${list.map(([v, l]) => `<button class="chip${v === cur ? " on" : ""}" data-v="${v}">${l}</button>`).join("")}</div>`;
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="kicker">✍️ Studio Artikel · Studi Kasus</div>
        <h1 class="logo" style="font-size:clamp(28px,4vw,46px)">Tulis, <span class="hl">dinilai sistem</span>, langsung dibahas!</h1>
        <div class="card" style="max-width:900px;width:100%">
          <b>📱 Studi kasus dari platform</b>
          ${chips("arApp", [["acak", "🎲 Acak semua"], ...APPS.map((a) => [a.k, `${a.i} ${a.n}`])], app)}
          <b>📝 Jenis tugas menulis</b>
          ${chips("arTask", [["campur", "🔀 Campur bergiliran"], ...Object.values(TASKS).map((t) => [t.k, `${t.i} ${t.short}`])], task)}
          <b>Jumlah sesi</b>${chips("arN", [[3, "3 sesi"], [4, "4 sesi"], [6, "6 sesi"], [8, "8 sesi"]], n)}
          <b>⏱️ Tempo menulis</b>${chips("arTempo", [["cepat", "⚡ Cepat"], ["normal", "⏱️ Normal"], ["santai", "🐢 Santai"]], tempo)}
          <div class="ar-secs" id="arSecs"></div>
          <ul class="rules"><li>🤖 Skor 0–100 dinilai otomatis dengan rubrik SEO (panjang, keyword, CTA, struktur, keterbacaan).</li>
            <li>📚 Setiap sesi ada <b>pembahasan</b>: rincian skor, contoh jawaban ideal, dan jawaban terbaik peserta.</li>
            <li>⏳ Waktu menyesuaikan tingkat kesulitan tugas. Waktu habis → tulisan yang sudah diketik <b>terkirim otomatis</b>.</li>
            <li>🏅 Klasemen sementara tampil di HP peserta setiap selesai pembahasan.</li>
            <li>⚖️ Anti curang: jawaban kembar / menyalin soal / asal ketik dipotong nilainya; 1 kiriman per sesi.</li></ul>
          <button class="btn green" id="go">Buat Room →</button>
        </div>
        <button class="btn ghost" id="back">← Pilih mode lain</button>
      </div>`);
    const bind = (id, set) => document.querySelectorAll(`#${id} .chip`).forEach((b) => b.onclick = () => {
      document.querySelectorAll(`#${id} .chip`).forEach((x) => x.classList.remove("on")); b.classList.add("on"); set(b.dataset.v); Sfx.tick();
    });
    bind("arApp", (v) => app = v); bind("arTask", (v) => task = v); bind("arN", (v) => n = +v); bind("arTempo", (v) => { tempo = v; secs(); });
    const secs = () => { document.getElementById("arSecs").innerHTML = Object.values(TASKS).map((t) => `<span>${t.i} ${t.short} <b>${secOf(t.k, tempo)} dtk</b></span>`).join(""); };
    secs();
    document.getElementById("go").onclick = (e) => {
      e.target.disabled = true;
      Object.assign(this, { mode: "artikel", arApp: app, arTask: task, arN: n, arTempo: tempo, time: secOf(task === "campur" ? "meta" : task, tempo), nQ: n, src: null });
      this.open();
    };
    document.getElementById("back").onclick = () => this.chooseMode();
  };

  // kisi-kisi ruang tunggu untuk mode ini = rubrik penilaian (bukan contoh jawaban)
  const kisi0 = Host.kisiBuild;
  Host.kisiBuild = function () {
    if (this.mode !== "artikel") return kisi0 ? kisi0.call(this) : null;
    const tasks = this.arTask === "campur" ? Object.keys(TASKS) : [this.arTask];
    const apps = this.arApp === "acak" ? APPS : APPS.filter((a) => a.k === this.arApp);
    const topics = tasks.map((k) => ({ n: `${TASKS[k].i} ${TASKS[k].n}`, c: 1, pct: Math.round(100 / tasks.length), lv: [], kw: TASKS[k].rubric }));
    topics.push({ n: "📱 Platform studi kasus", c: apps.length, pct: 0, lv: [], kw: apps.map((a) => a.n) });
    const title = "Kisi-kisi Studio Artikel";
    const note = "⏱️ Waktu menulis: " + tasks.map((k) => `${TASKS[k].short} ${secOf(k, this.arTempo)} dtk`).join(" · ");
    return { title, total: CASES.length, topics, note, sig: `artikel|${this.arApp}|${this.arTask}|${this.arTempo}` };
  };

  Host.arPlan = function () {
    let pool = this.arApp === "acak" ? CASES.slice() : CASES.filter((c) => c.app === this.arApp);
    if (!pool.length) pool = CASES.slice();
    const order = Object.keys(TASKS), plan = [], off = Math.floor(Math.random() * order.length);
    let deck = shuffle(pool.slice());
    for (let i = 0; i < this.arN; i++) {
      if (!deck.length) deck = shuffle(pool.slice());
      const task = this.arTask === "campur" ? order[(i + off) % order.length] : this.arTask;
      plan.push({ cs: deck.pop(), task });
    }
    return plan;
  };

  Host.arStart = function () {
    if (this.onlinePlayers().length < 1) { toast("⚠️ Belum ada peserta online."); return this.lobby(); }
    if (!this.arBoarded) {
      this.arBoarded = true; this.phase = "arboard";
      try { this.peer && this.peer.broadcast({ t: "arboard" }); } catch {}
      render(`<div class="center" style="justify-content:flex-start;padding-top:20px">
          <div class="kicker">✍️ Studio Artikel · ${this.arN} sesi</div>
          <h1 class="logo" style="font-size:clamp(28px,4vw,46px)">Cara jawab <span class="hl">Studio Artikel</span></h1>
          <div class="card ar-how-card">${howtoHtml()}</div>
        </div>
        <div class="host-actions"><button class="btn green" id="nextBtn">Mengerti, mulai! ▶</button></div>`);
      Sfx.go();
      const btn = document.getElementById("nextBtn");
      btn.onclick = () => { btn.disabled = true; this.arStart(); };
      this.autoNext("arboard", 25);
      return;
    }
    this.arBoarded = false;
    for (const p of this.players.values()) { p.score = 0; p.ar = { sum: 0, best: 0, n: 0 }; p.arPos = 0; }
    this.arRounds = this.arPlan(); this.arRi = -1; this.arHist = [];
    Music.start("quiz");
    this.arNext();
  };
  Host.arQMsg = function (p) {
    const R = this.arRounds[this.arRi];
    return { t: "aq", ri: this.arRi, n: this.arRounds.length, task: R.task, cs: caseView(R.cs), time: this.arSec, closing: !!this.arClosing,
      left: Math.max(1, Math.round((this.arEnd - Date.now()) / 1000)), done: this.arSubs.has(p.key) ? this.arSubs.get(p.key).text : null };
  };
  Host.arNext = function () {
    if (this.phase === "write") return;
    this.arRi++;
    if (this.arRi >= this.arRounds.length) return this.arFinish();
    const R = this.arRounds[this.arRi];
    this.arSec = secOf(R.task, this.arTempo);
    this.phase = "write"; this.arSubs = new Map(); this.arClosing = false; this.arEnd = Date.now() + this.arSec * 1000;
    this.onlinePlayers().forEach((p) => this.send(p, this.arQMsg(p)));
    render(`
      <div class="ar-host">
        <div class="ar-top"><span class="kicker">✍️ Sesi ${this.arRi + 1}/${this.arRounds.length}</span><div class="timer" id="arT">${this.arSec}</div><div class="ans-count"><b id="arCnt">0</b>Terkirim</div></div>
        ${caseCard(caseView(R.cs), R.task)}
        <div class="answered" id="arWho"></div>
      </div>
      <div class="host-actions"><button class="btn white" id="nextBtn">Nilai sekarang ⏭</button></div>`);
    Sfx.go();
    document.getElementById("nextBtn").onclick = () => this.arClose();
    clearInterval(this._arTick);
    this._arTick = setInterval(() => {
      if (this.phase !== "write") return clearInterval(this._arTick);
      if (document.getElementById("dcWait")) { this.arEnd += 1000; return; }
      const l = Math.max(0, Math.ceil((this.arEnd - Date.now()) / 1000)), el = document.getElementById("arT");
      if (el) { el.textContent = l; el.classList.toggle("low", l <= 10); }
      if (l <= 5 && l > 0) Sfx.countdownTick && Sfx.countdownTick(l);
      if (l <= 0) this.arClose();
    }, 1000);
  };
  // Waktu habis: minta semua HP mengirim draf yang sudah diketik, tunggu sebentar, lalu nilai.
  const GRACE_MS = 3000;
  Host.arClose = function () {
    if (this.phase !== "write" || this.arClosing) return;
    this.arClosing = true; this.arEnd = Math.min(this.arEnd, Date.now());
    const el = document.getElementById("arT"); if (el) { el.textContent = "⏰"; el.classList.add("low"); }
    const b = document.getElementById("nextBtn"); if (b) { b.disabled = true; b.textContent = "Mengumpulkan jawaban…"; }
    const on = this.onlinePlayers(), wait = on.filter((p) => !this.arSubs.has(p.key));
    wait.forEach((p) => this.send(p, { t: "atime", ri: this.arRi }));
    if (!wait.length) return this.arReveal();
    const ri = this.arRi;
    setTimeout(() => { if (this.phase === "write" && this.arRi === ri) this.arReveal(); }, GRACE_MS);
  };
  Host.arDrawWho = function () {
    const c = document.getElementById("arCnt"); if (c) c.textContent = this.arSubs.size;
    const w = document.getElementById("arWho");
    if (w) w.innerHTML = this.onlinePlayers().map((p) => `<span class="${this.arSubs.has(p.key) ? "ok" : ""}">${avHtml(p.av)} ${esc(p.name)}${this.arSubs.has(p.key) ? " ✓" : ""}</span>`).join("");
  };
  Host.arMsg = function (p, m) {
    if (!p || this.phase !== "write" || m.t !== "asub" || m.ri !== this.arRi || this.arSubs.has(p.key)) return;
    const R = this.arRounds[this.arRi], T = TASKS[R.task];
    let text = String(m.text == null ? "" : m.text).replace(/\r/g, "").slice(0, T.max);
    if (!T.multi) text = text.replace(/\s*\n\s*/g, " ");
    text = text.trim();
    if (!text) return this.send(p, { t: "aok", ok: false, msg: "Jawaban kosong." });
    if (!this.arClosing && Date.now() > this.arEnd + GRACE_MS) return this.send(p, { t: "aok", ok: false, msg: "Waktu habis." });
    const others = [...this.arSubs.values()].map((s) => s.text);
    const res = score(R.task, text, R.cs, appOf(R.cs.app), { others });
    this.arSubs.set(p.key, { text, at: Math.min(Date.now(), this.arEnd), res, auto: !!m.auto });
    this.send(p, { t: "aok", ok: true });
    Sfx.tick && Sfx.tick(); this.arDrawWho();
    const on = this.onlinePlayers();
    if (on.length && on.every((x) => this.arSubs.has(x.key))) setTimeout(() => this.arReveal(), this.arClosing ? 300 : 800);
  };
  Host.arJoin = function (p) {
    if (this.phase === "arboard") return this.send(p, { t: "arboard" });
    if (!this.arRounds) return;
    if (!p.ar) { p.ar = { sum: 0, best: 0, n: 0 }; p.score = p.score || 0; }
    if (this.phase === "write") this.send(p, this.arQMsg(p));
    else if (this.phase === "review" && this.arLast) this.send(p, this.arLast.get(p.key) || this.arLast.get("_"));
  };

  Host.arReveal = function () {
    if (this.phase !== "write") return;
    this.phase = "review"; clearInterval(this._arTick);
    const R = this.arRounds[this.arRi], T = TASKS[R.task], ex = exampleOf(R.task, R.cs), exRes = score(R.task, ex, R.cs, appOf(R.cs.app));
    const rows = [...this.arSubs.entries()].map(([k, s]) => ({ p: this.players.get(k), ...s })).filter((r) => r.p)
      .sort((a, b) => b.res.score - a.res.score || a.at - b.at);
    const span = this.arSec * 1000;
    rows.forEach((r, i) => {
      const speed = r.res.score >= 60 ? Math.round(100 * clamp((this.arEnd - r.at) / span, 0, 1)) : 0;
      r.pts = r.res.score * 10 + speed; r.rank = i + 1;
      const a = r.p.ar; a.sum += r.res.score; a.n++; a.best = Math.max(a.best, r.res.score); r.p.score += r.pts;
    });
    // kriteria yang paling sering gagal → bahan pembahasan
    const miss = {};
    rows.forEach((r) => r.res.parts.forEach((pt) => { if (pt.s < pt.m * 0.5) miss[pt.n] = (miss[pt.n] || 0) + 1; }));
    const topMiss = Object.entries(miss).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const avg = rows.length ? Math.round(rows.reduce((s, r) => s + r.res.score, 0) / rows.length) : 0;
    this.arHist.push({ ri: this.arRi, task: R.task, cs: R.cs.t, app: R.cs.app, avg, best: rows[0] ? rows[0].p.name : "-", top: rows[0] ? rows[0].res.score : 0 });
    const board = [...this.players.values()].filter((p) => p.ar).sort((a, b) => b.score - a.score || b.ar.best - a.ar.best);
    const lb = board.map((p, i) => { const prev = p.arPos || 0; p.arPos = i + 1; return { k: p.key, n: p.name, av: p.av, s: Math.round(p.score), d: prev ? prev - (i + 1) : 0, on: !!p.online }; });
    const top3 = rows.slice(0, 3).map((r) => ({ n: r.p.name, s: r.res.score, t: r.text }));
    const base = { t: "ares", ri: this.arRi, n: this.arRounds.length, task: R.task, cs: caseView(R.cs), ex, exParts: exRes.parts, exScore: exRes.score, top3, miss: topMiss, avg };
    this.arLast = new Map([["_", { ...base, mine: null }]]);
    for (const p of this.players.values()) {
      const r = rows.find((x) => x.p === p);
      const pos = board.indexOf(p) + 1;
      const msg = { ...base, mine: r ? { text: r.text, score: r.res.score, parts: r.res.parts, flags: r.res.flags, pts: r.pts, rank: r.rank, of: rows.length, auto: r.auto } : null,
        total: Math.round(p.score), pos, of: board.length, last: this.arRi + 1 >= this.arRounds.length,
        lb: lb.slice(0, 10).map((x, i) => ({ r: i + 1, n: x.n, av: x.av, s: x.s, d: x.d, me: x.k === p.key })),
        meRow: pos > 10 ? { r: pos, n: p.name, av: p.av, s: Math.round(p.score), d: lb[pos - 1].d, me: true } : null };
      this.arLast.set(p.key, msg);
      if (p.online) this.send(p, msg);
    }
    const last = this.arRi + 1 >= this.arRounds.length;
    render(`
      <div class="ar-rev">
        <div class="ar-top"><span class="kicker">📚 Pembahasan sesi ${this.arRi + 1}/${this.arRounds.length} · ${T.i} ${esc(T.n)}</span><span class="ar-avg">Rata-rata skor: <b>${avg}</b></span></div>
        <div class="ar-cols">
          <div class="ar-col">
            <h3>🏆 Jawaban terbaik peserta</h3>
            ${rows.slice(0, 3).map((r, i) => `<div class="ar-best"><div class="ar-bh">${MEDAL[i]} ${avHtml(r.p.av)} <b>${esc(r.p.name)}</b><span class="ar-sc">${r.res.score}</span></div>${textHtml(R.task, r.text)}${r.res.flags.length ? `<small class="ar-flag">${r.res.flags.map(esc).join(" · ")}</small>` : ""}</div>`).join("") || `<p class="muted">Belum ada yang mengirim jawaban.</p>`}
            ${rows.length > 3 ? `<div class="ar-rest">${rows.slice(3, 15).map((r) => `<span>${r.rank}. ${esc(r.p.name)} <b>${r.res.score}</b></span>`).join("")}</div>` : ""}
          </div>
          <div class="ar-col">
            <h3>✅ Contoh jawaban ideal <span class="ar-sc">${exRes.score}</span></h3>
            ${textHtml(R.task, ex)}
            ${partsHtml(exRes.parts)}
            ${topMiss.length ? `<div class="ar-miss"><b>⚠️ Paling sering terlewat:</b>${topMiss.map(([n, c]) => `<span>${esc(n)} <small>(${c} peserta)</small></span>`).join("")}</div>` : ""}
          </div>
        </div>
      </div>
      <div class="host-actions"><button class="btn ${last ? "green" : "white"}" id="nextBtn">${last ? "Lihat juara 🏆" : "Sesi berikutnya ▶"}</button></div>`);
    Sfx.gong();
    document.getElementById("nextBtn").onclick = () => { if (this.phase === "review") this.arNext(); };
    this.autoNext("arrev:" + this.arRi, 25);
  };

  Host.arFinish = function () {
    if (this.phase === "end") return;
    this.phase = "end"; clearInterval(this._arTick); Music.stop(); this.dcUpdate && this.dcUpdate();
    const rk = [...this.players.values()].filter((p) => p.ar).sort((a, b) => b.score - a.score || b.ar.best - a.ar.best);
    const row = (p, i) => ({ r: i + 1, n: p.name, s: Math.round(p.score), avg: p.ar.n ? Math.round(p.ar.sum / p.ar.n) : 0, best: p.ar.best, ss: p.ar.n });
    const rows = rk.map(row);
    rk.forEach((p, i) => this.send(p, { t: "end", mode: "artikel", rank: i + 1, n: rk.length, me: rows[i], top: rows.slice(0, 3), hist: this.arHist }));
    const top = rk.slice(0, 3);
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="title-pill">🏆 Penulis Terbaik Studio Artikel</div>
        <div class="dg-podium">${[1, 0, 2].map((i) => top[i] ? `<div class="dg-pod p${i + 1}"><div class="big-emoji" style="font-size:56px">${avHtml(top[i].av, "lg")}</div><div class="dg-pn">${MEDAL[i]} <b>${esc(top[i].name)}</b></div><small>💯 ${rows[i].s} · rata-rata skor ${rows[i].avg}</small><div class="dg-step"></div></div>` : "").join("")}</div>
        <table class="st" style="max-width:820px;width:100%"><thead><tr><th>#</th><th>Penulis</th><th>Poin</th><th>Rata-rata skor</th><th>Skor terbaik</th><th>Sesi diikuti</th></tr></thead>
        <tbody>${rk.map((p, i) => `<tr><td>${i + 1}</td><td class="nm">${avHtml(p.av)} ${esc(p.name)}</td><td>${rows[i].s}</td><td>${rows[i].avg}</td><td>${rows[i].best}</td><td>${rows[i].ss}/${this.arRounds.length}</td></tr>`).join("")}</tbody></table>
        <table class="st" style="max-width:820px;width:100%"><thead><tr><th>Sesi</th><th>Studi kasus</th><th>Tugas</th><th>Rata-rata</th><th>Terbaik</th></tr></thead>
        <tbody>${this.arHist.map((h) => `<tr><td>${h.ri + 1}</td><td>${(appOf(h.app) || {}).i || ""} ${esc(h.cs)}</td><td>${TASKS[h.task].i} ${TASKS[h.task].short}</td><td>${h.avg}</td><td>${esc(h.best)} (${h.top})</td></tr>`).join("")}</tbody></table>
        <div class="row"><button class="btn green" id="againBtn">🔁 Main lagi</button><button class="btn ghost" id="homeBtn">Selesai</button></div>
      </div>`);
    setTimeout(() => { Sfx.fanfare(); confetti(4500); }, 600);
    setTimeout(() => { if (this.phase === "end") Music.start("end"); }, 3000);
    document.getElementById("againBtn").onclick = () => {
      for (const p of this.players.values()) { this.send(p, { t: "lobby" }); p.ar = null; }
      [...this.players.values()].filter((p) => !p.online).forEach((p) => this.players.delete(p.key));
      this.arRounds = null; this.lobby();
    };
    document.getElementById("homeBtn").onclick = () => {
      if (!confirm("Tutup room ini? Semua pemain akan terputus.")) return;
      try { this.peer.destroy(); } catch {}
      this.players.clear(); location.href = location.pathname;
    };
  };

  const origChoose = Host.chooseMode;
  if (origChoose) Host.chooseMode = function () {
    origChoose.call(this);
    const modes = document.querySelector(".modes"); if (!modes) return;
    modes.insertAdjacentHTML("beforeend", `<button class="mode-card artikel" id="mArtikel">
      <span class="mode-tag">BARU</span>
      <span class="mode-ico">✍️</span><b>Studio Artikel</b>
      <small>Studi kasus 15 platform: tulis judul, meta, sub bab, atau alt gambar. Dinilai otomatis oleh sistem + pembahasan tiap sesi.</small>
    </button>`);
    document.getElementById("mArtikel").onclick = () => { Sfx.tick(); this.arSetup(); };
  };

  // =========================================================
  //  PLAYER (HP)
  // =========================================================
  const origM = Player.mOnMsg;
  Player.mOnMsg = function (m) {
    if (this.arOnMsg(m)) return true;
    return origM ? origM.call(this, m) : false;
  };
  Player.arOnMsg = function (m) {
    switch (m.t) {
      case "aq": this.mode = "artikel"; document.getElementById("arHow")?.remove(); this.arQ(m); return true;
      case "aok":
        if (this.mode !== "artikel") return true;
        if (m.ok) { const b = document.getElementById("arSend"); if (b) { b.textContent = "✓ Terkirim — menunggu penilaian…"; b.disabled = true; } }
        else { toast("⚠️ " + (m.msg || "Gagal terkirim")); this._arSent = false; const b = document.getElementById("arSend"); if (b) { b.disabled = false; b.textContent = "Kirim jawaban ✈️"; } }
        return true;
      case "arboard":
        this.mode = "artikel"; document.getElementById("stView")?.remove(); document.getElementById("arHow")?.remove();
        document.body.insertAdjacentHTML("beforeend", `<div class="st-view" id="arHow"><div class="st-card">
          <div class="st-head"><b>📖 Cara jawab Studio Artikel</b><button class="st-x" id="arHowX" aria-label="Tutup">✕</button></div>
          ${howtoHtml()}<p class="foot" style="text-align:center;margin:0">Game segera dimulai — baca dulu ya! 👀</p>
          <button class="btn green" id="arHowOk">Siap menulis! ✓</button></div></div>`);
        document.getElementById("arHowX").onclick = document.getElementById("arHowOk").onclick = () => { Sfx.tick(); document.getElementById("arHow")?.remove(); };
        Sfx.go(); return true;
      case "atime": if (this.mode === "artikel") this.arTimeUp(m.ri); return true;
      case "ares": this.mode = "artikel"; this.arPopClose(); this.arRes(m); return true;
      case "end": if (m.mode !== "artikel") return false; this.arEndScr(m); return true;
      case "lobby": if (this.mode === "artikel") this.mode = "classic"; return false;
    }
    return false;
  };
  Player.arQ = function (m) {
    clearInterval(this._arT);
    const T = TASKS[m.task]; if (!T) return;
    const key = `ar${m.ri}`, draft = (this._arDraft && this._arDraft.k === key) ? this._arDraft.v : "";
    this._arSent = !!m.done; this._arRi = m.ri; this._arTask = m.task; this._arTimedUp = false; this.arPopClose();
    render(`<div class="p-top"><span>✍️ Sesi ${m.ri + 1}/${m.n}</span><span id="arTl" class="">⏱ ${m.left}</span></div>
      <div class="ar-phone">
        ${caseCard(m.cs, m.task, { phone: true })}
        ${m.done ? `<div class="ar-done">✓ Jawabanmu sudah terkirim:</div>${textHtml(m.task, m.done)}` : `
        <${T.multi || m.task === "paragraf" ? "textarea rows=\"6\"" : "textarea rows=\"3\""} id="arIn" maxlength="${T.max}" placeholder="${T.multi ? "Contoh:\\nApa Itu …?\\n…" : "Tulis di sini…"}">${esc(draft)}</textarea>
        <div class="ar-cnt" id="arCnt"></div>
        <button class="btn green ar-send" id="arSend">Kirim jawaban ✈️</button>
        <p class="foot">Hanya 1× kirim per sesi. Nilai muncul saat pembahasan.</p>`}
      </div>`);
    let left = m.left;
    this._arT = setInterval(() => { left--; const el = document.getElementById("arTl"); if (!el) return clearInterval(this._arT); el.textContent = `⏱ ${Math.max(0, left)}`; el.classList.toggle("low", left <= 10);
      // cadangan bila pesan "atime" dari host telat: kirim otomatis 1 detik setelah waktu lokal habis
      if (left <= -3) { clearInterval(this._arT); this.arTimeUp(m.ri); } }, 1000);
    if (m.done) return;
    if (m.closing) return this.arTimeUp(m.ri);
    const inp = document.getElementById("arIn"), cnt = document.getElementById("arCnt");
    const upd = () => {
      const v = inp.value; this._arDraft = { k: key, v };
      cnt.textContent = m.task === "paragraf" ? `${window.ARTIKEL_SCORE.sentences(v).length} kalimat · ${v.trim() ? v.trim().split(/\s+/).length : 0} kata · target ${T.range}` : T.multi ? `${window.ARTIKEL_SCORE.cleanLines(v).length} sub bab · target ${T.range}` : `${v.trim().length} karakter · target ${T.range}`;
    };
    inp.oninput = upd; upd();
    if (!T.multi) inp.onkeydown = (e) => { if (e.key === "Enter") e.preventDefault(); };
    document.getElementById("arSend").onclick = () => {
      if (this._arSent) return;
      const v = inp.value.trim();
      if (!v) { toast("✍️ Tulis jawabanmu dulu."); return; }
      if (v.length < 10) { toast("✍️ Terlalu pendek untuk dinilai."); return; }
      if (!confirm("Kirim jawaban? Setelah dikirim tidak bisa diubah.")) return;
      this._arSent = true; inp.disabled = true;
      const b = document.getElementById("arSend"); b.disabled = true; b.textContent = "Mengirim…";
      this.conn.send({ t: "asub", ri: m.ri, text: v.slice(0, T.max) });
      Sfx.tick();
    };
  };
  // Waktu habis → kirim otomatis apa pun yang sudah diketik + pop up pemberitahuan
  Player.arTimeUp = function (ri) {
    if (this._arRi !== ri || this._arTimedUp) return;
    this._arTimedUp = true; clearInterval(this._arT);
    const inp = document.getElementById("arIn"), T = TASKS[this._arTask];
    const v = (inp ? inp.value : (this._arDraft && this._arDraft.k === `ar${ri}` ? this._arDraft.v : "")).trim();
    if (inp) inp.disabled = true;
    const b = document.getElementById("arSend"); if (b) b.disabled = true;
    const tl = document.getElementById("arTl"); if (tl) { tl.textContent = "⏰ 0"; tl.classList.add("low"); }
    let body;
    if (this._arSent) body = `<p>Jawabanmu sudah terkirim sebelumnya. Tunggu pembahasan ya!</p>`;
    else if (v) {
      this._arSent = true;
      this.conn.send({ t: "asub", ri, text: v.slice(0, T ? T.max : 900), auto: true });
      if (b) b.textContent = "✓ Terkirim otomatis";
      body = `<p>Tulisan yang sudah kamu ketik <b>dikirim otomatis</b> untuk dinilai:</p>${textHtml(this._arTask, v)}`;
    } else body = `<p>Kamu belum menulis apa pun, jadi tidak ada jawaban yang dikirim di sesi ini.</p>`;
    this.arPopClose();
    document.body.insertAdjacentHTML("beforeend", `<div class="ar-pop" id="arPop"><div class="ar-pop-box"><div class="ar-pop-ic">⏰</div><h3>Waktu habis!</h3>${body}<button class="btn green" id="arPopOk">Oke, tunggu pembahasan</button></div></div>`);
    document.getElementById("arPopOk").onclick = () => this.arPopClose();
    Sfx.gong && Sfx.gong();
  };
  Player.arPopClose = function () { document.getElementById("arPop")?.remove(); };
  const lbHtml = (m) => !m.lb || !m.lb.length ? "" : `<div class="ar-lb"><h4>🏅 Klasemen sementara</h4>
    ${[...m.lb, ...(m.meRow ? [m.meRow] : [])].map((x) => `<div class="ar-lbr${x.me ? " me" : ""}${x.r <= 3 ? " top" : ""}">
      <span class="ar-lbn">${x.r <= 3 ? MEDAL[x.r - 1] : x.r}</span>${avHtml(x.av)}<b>${esc(x.n)}${x.me ? " (kamu)" : ""}</b>
      <i class="${x.d > 0 ? "up" : x.d < 0 ? "dn" : ""}">${x.d > 0 ? "▲" + x.d : x.d < 0 ? "▼" + -x.d : ""}</i><span class="ar-lbs">${x.s}</span></div>`).join("")}
    <small class="muted">${m.last ? "🏁 Ini sesi terakhir — sebentar lagi juara diumumkan!" : "⏭ Sesi berikutnya segera dimulai oleh host…"}</small></div>`;
  Player.arRes = function (m) {
    clearInterval(this._arT);
    const T = TASKS[m.task], me = m.mine;
    render(`<div class="p-top"><span>📚 Pembahasan ${m.ri + 1}/${m.n}</span><span>${m.pos ? `#${m.pos}/${m.of}` : ""}</span></div>
      <div class="ar-phone">
        ${me ? `<div class="ar-score"><b>${me.score}</b><small>/100 · peringkat sesi ${me.rank}/${me.of} · +${me.pts} poin</small></div>
          ${me.flags.length ? `<div class="ar-flag">${me.flags.map(esc).join(" · ")}</div>` : ""}
          ${lbHtml(m)}
          <h4>✍️ Jawabanmu${me.auto ? ' <small class="muted">(terkirim otomatis saat waktu habis)</small>' : ""}</h4>${textHtml(m.task, me.text)}${partsHtml(me.parts)}` : `<div class="ar-score none"><b>–</b><small>Kamu belum mengirim jawaban di sesi ini</small></div>${lbHtml(m)}`}
        <h4>✅ Contoh jawaban ideal (${m.exScore})</h4>${textHtml(m.task, m.ex)}
        ${m.top3.length ? `<h4>🏆 Terbaik sesi ini</h4>${m.top3.map((x, i) => `<div class="ar-best"><div class="ar-bh">${MEDAL[i]} <b>${esc(x.n)}</b><span class="ar-sc">${x.s}</span></div>${textHtml(m.task, x.t)}</div>`).join("")}` : ""}
        <p class="foot">${T.i} ${esc(T.n)} · Total poinmu ${m.total || 0}</p>
      </div>`);
    if (me) { me.score >= 80 ? (Sfx.correct(), confetti(1500)) : me.score >= 60 ? Sfx.correct() : Sfx.wrong(); }
  };
  Player.arEndScr = function (m) {
    this._ended = true; clearInterval(this._arT);
    const r = m.me || {};
    render(`<div class="center" style="justify-content:flex-start;padding-top:18px">
      <div class="big-emoji">${m.rank <= 3 ? MEDAL[m.rank - 1] : "✍️"}</div>
      <div class="title-pill">Peringkat ${m.rank}/${m.n}</div>
      <div class="points-pill">💯 ${r.s} poin</div>
      <div class="cs-stats"><span>📊 Rata-rata ${r.avg}</span><span>⭐ Terbaik ${r.best}</span><span>📝 ${r.ss} sesi</span></div>
      <div class="sq-mvps">${(m.top || []).map((x) => `<span>${MEDAL[x.r - 1]} <b>${esc(x.n)}</b> · ${x.s}</span>`).join("")}</div>
      <p class="foot">Terima kasih sudah ikut Studio Artikel! ✍️</p></div>`);
    if (m.rank <= 3) { Sfx.fanfare(); confetti(3000); }
  };
})();
