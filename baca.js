/* Cerebrum Quiz — mode "📖 Arena Baca" (latihan pemahaman bacaan).
 * Tiap ronde = 1 teks bacaan. Peserta membaca di HP → tekan "Selesai membaca" (kecepatan baca dihitung, kata/menit)
 * → langsung menjawab 4 soal pemahaman (ide pokok, informasi tersurat, makna kata, simpulan, tujuan, judul)
 * dengan tempo masing-masing (tanpa menunggu pemain lain).
 * Pembahasan menampilkan KUTIPAN BUKTI dari teks + tips per jenis soal. Akhir game: profil membaca tiap peserta.
 * Pokayoke: host menghitung semua skor & waktu; "selesai membaca" terlalu cepat (> 450 kata/menit) ditolak;
 * jawaban sebelum 1,5 detik ditolak; bonus baca cepat HANYA diberikan bila ≥3 dari 4 soal benar (cepat + paham).
 */
(() => {
  "use strict";
  const C = window.CQ;
  if (!C || !C.modes || !window.BACAAN) return;
  const { Host, Player, render, esc, avHtml, Sfx, Music, toast, confetti, shuffle, answerButtons } = C;
  const BANK = window.BACAAN, CATS = window.BACAAN_CATS || [], TYPES = window.BACAAN_TYPES || {};

  const READ_MS = 1500;          // jawaban sebelum 1,5 dtk ditolak (anti asal tebak)
  const MAX_WPM = 450;           // lebih cepat dari ini = tidak membaca (pokayoke)
  const SLOW_WPM = 110;          // batas waktu baca dihitung dari kecepatan ini
  const PTS = 100, SPEED = 50, READ_BONUS = 100, HIDE_X = 1.25;
  const LV = { 1: "🟢 Mudah", 2: "🟡 Sedang", 3: "🔴 Sulit" };
  const TY_I = { ide: "🎯", detail: "🔍", kata: "📘", simpul: "🧩", tujuan: "🧭", judul: "🏷️" };
  const MEDAL = ["🥇", "🥈", "🥉"];
  const words = (t) => String(t).split(/\s+/).filter(Boolean).length;
  const catOf = (k) => CATS.find((c) => c.k === k) || { n: k, i: "📄" };
  const tyName = (t) => `${TY_I[t] || "❓"} ${(TYPES[t] && TYPES[t].n) || t}`;
  const limitOf = (w) => Math.ceil((w * 60) / SLOW_WPM / 5) * 5 + 10; // detik
  const minOf = (w) => Math.round((w * 60 * 1000) / MAX_WPM);           // ms
  const paras = (t) => String(t).split(/\n\n+/).map((x) => `<p>${esc(x)}</p>`).join("");
  const fmt = (n) => Math.round(n).toLocaleString("id-ID");

  // susun soal: acak urutan pilihan (kunci di bank selalu index 0)
  function prep(b) {
    const qs = b.q.map(([ty, q, a, ev]) => { const o = shuffle(a.map((_, i) => i)); return { ty, q, a: o.map((i) => a[i]), c: o.indexOf(0), ev }; });
    const w = words(b.p);
    return { ...b, qs, w, lim: limitOf(w), min: minOf(w) };
  }
  function buildDeck(cat, lv, n) {
    let pool = BANK.filter((b) => (cat === "acak" || b.cat === cat) && (lv === "campur" || b.lv === +lv));
    if (pool.length < n) pool = BANK.filter((b) => cat === "acak" || b.cat === cat); // pokayoke: level terlalu sempit → longgarkan
    if (!pool.length) pool = BANK.slice();
    // variasikan kategori antarronde
    const by = new Map(); shuffle(pool).forEach((b) => { if (!by.has(b.cat)) by.set(b.cat, []); by.get(b.cat).push(b); });
    const ks = shuffle([...by.keys()]), out = [];
    while (out.length < n && ks.some((k) => by.get(k).length)) for (const k of ks) { const l = by.get(k); if (l.length && out.length < n) out.push(prep(l.pop())); }
    return out;
  }
  // tandai kutipan bukti di teks (untuk pembahasan)
  function marked(b) {
    let h = paras(b.p);
    b.qs.forEach((q, i) => { const e = esc(q.ev); if (e && h.includes(e)) h = h.replace(e, `<mark data-n="${i + 1}">${e}</mark>`); });
    return h;
  }

  const rulesHtml = (n, hide) => `<ul class="rules bc-rules">
    <li>📖 Ada <b>${n} teks bacaan</b>. Baca di HP masing-masing, lalu tekan <b>✅ Selesai membaca</b> — kecepatan bacamu (kata/menit) tercatat.</li>
    <li>❓ Tiap teks punya <b>4 soal pemahaman</b>: ide pokok, informasi tersurat, makna kata, simpulan, tujuan & judul. Kerjakan dengan tempomu sendiri.</li>
    <li>${hide ? `🙈 <b>Teks ditutup</b> saat menjawab — andalkan pemahamanmu! Poin ×${String(HIDE_X).replace(".", ",")}.` : `👀 Teks <b>boleh dilihat lagi</b> saat menjawab — latih kemampuan mencari bukti.`}</li>
    <li>✅ Benar = ${PTS} poin + bonus cepat ≤${SPEED}. ⚡ <b>Bonus baca cepat ≤${READ_BONUS}</b> hanya jika ≥3 dari 4 soal benar (cepat <i>dan</i> paham).</li>
    <li>🚫 Menekan "selesai" terlalu cepat (tanpa membaca) akan ditolak. Pembahasan menampilkan <b>kutipan bukti</b> dari teks.</li>
  </ul>`;
  const howHtml = () => `<div class="bc-how"><b>📖 Cara main Arena Baca</b>
    <ol><li><b>Baca</b> teks di HP dengan teliti → tekan <b>✅ Selesai membaca</b>.</li>
    <li><b>Jawab 4 soal</b> tentang teks itu. Cari jawaban yang <b>didukung teks</b>, bukan pendapat pribadi.</li>
    <li><b>Pelajari pembahasan</b>: kalimat bukti ditandai 🟨 di teks.</li></ol>
    <div class="bc-tips">${Object.entries(TYPES).map(([k, t]) => `<span><b>${tyName(k)}</b> — ${esc(t.tip)}</span>`).join("")}</div></div>`;

  // =========================================================
  //  HOST
  // =========================================================
  Host.bcSetup = function () {
    let n = 5, cat = "acak", lv = "campur", hide = 0;
    const cnt = () => BANK.filter((b) => (cat === "acak" || b.cat === cat) && (lv === "campur" || b.lv === +lv)).length;
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="kicker">📖 Arena Baca</div>
        <h1 class="logo" style="font-size:clamp(28px,4vw,46px)">Baca <span class="hl">cepat</span>, paham <span class="hl">tepat</span></h1>
        <div class="card" style="max-width:780px;width:100%">
          <b>📜 Aturan</b><div id="bcRules">${rulesHtml(n, hide)}</div>
          <b>Jumlah teks bacaan</b>
          <div class="chips" id="bcN">${[3, 5, 8].map((c) => `<button class="chip${c === n ? " on" : ""}" data-v="${c}">${c} teks · ${c * 4} soal</button>`).join("")}</div>
          <b>Tema bacaan</b>
          <div class="chips" id="bcC"><button class="chip on" data-v="acak">🎲 Acak semua tema</button>${CATS.map((c) => `<button class="chip" data-v="${c.k}">${c.i} ${esc(c.n)}</button>`).join("")}</div>
          <b>Tingkat kesulitan</b>
          <div class="chips" id="bcL"><button class="chip on" data-v="campur">🎚️ Campur</button>${Object.entries(LV).map(([k, v]) => `<button class="chip" data-v="${k}">${v}</button>`).join("")}</div>
          <b>Saat menjawab soal</b>
          <div class="chips" id="bcH"><button class="chip on" data-v="0">👀 Teks boleh dilihat</button><button class="chip" data-v="1">🙈 Teks ditutup (×${String(HIDE_X).replace(".", ",")})</button></div>
          <p class="muted" style="margin:0" id="bcInfo"></p>
          <button class="btn green" id="go">Buat Room →</button>
        </div>
        <button class="btn ghost" id="back">← Pilih mode lain</button>
      </div>`);
    const info = () => { const k = cnt(); document.getElementById("bcInfo").innerHTML = `📚 Bank: <b>${BANK.length} teks · ${BANK.length * 4} soal</b> orisinal — cocok dengan pilihan: <b>${k} teks</b>${k < n ? ` <span class="bc-warn">(kurang dari ${n}, level akan dilonggarkan otomatis)</span>` : ""}.<br>👥 Minimal 1 pemain, bisa puluhan pemain.`; };
    const chips = (id, set) => document.querySelectorAll(`#${id} .chip`).forEach((b) => b.onclick = () => {
      document.querySelectorAll(`#${id} .chip`).forEach((x) => x.classList.remove("on")); b.classList.add("on"); set(b.dataset.v); Sfx.tick();
      document.getElementById("bcRules").innerHTML = rulesHtml(n, hide); info();
    });
    chips("bcN", (v) => n = +v); chips("bcC", (v) => cat = v); chips("bcL", (v) => lv = v); chips("bcH", (v) => hide = +v);
    info();
    document.getElementById("go").onclick = (e) => { e.target.disabled = true; Object.assign(this, { mode: "baca", bcN: n, bcCat: cat, bcLv: lv, bcHide: hide, nQ: n * 4, src: null }); this.open(); };
    document.getElementById("back").onclick = () => this.chooseMode();
  };

  // kisi-kisi ruang tunggu = jenis soal & tema (tanpa teks/soal/kunci)
  const kisi0 = Host.kisiBuild;
  Host.kisiBuild = function () {
    if (this.mode !== "baca") return kisi0 ? kisi0.call(this) : null;
    const pool = BANK.filter((b) => (this.bcCat === "acak" || b.cat === this.bcCat) && (this.bcLv === "campur" || b.lv === +this.bcLv));
    const src = pool.length ? pool : BANK, qs = src.flatMap((b) => b.q.map((q) => ({ ty: q[0], lv: b.lv })));
    const topics = Object.keys(TYPES).map((k) => { const l = qs.filter((q) => q.ty === k);
      return { n: tyName(k), c: l.length, pct: Math.max(1, Math.round((l.length / qs.length) * 100)), lv: Object.entries(LV).map(([v, nm]) => [nm, l.filter((q) => q.lv === +v).length]).filter((x) => x[1]), kw: [] };
    }).filter((t) => t.c).sort((a, b) => b.c - a.c);
    const cats = [...new Set(src.map((b) => b.cat))].map((k) => `${catOf(k).i} ${catOf(k).n}`);
    topics.push({ n: "🗂️ Tema bacaan", c: src.length, pct: 0, lv: [], kw: cats });
    topics.push({ n: "📝 Jenis teks", c: src.length, pct: 0, lv: [], kw: [...new Set(src.map((b) => b.j))] });
    return { title: "Kisi-kisi Arena Baca", total: qs.length, topics, note: `${this.bcN} teks × 4 soal · ${this.bcHide ? "🙈 teks ditutup saat menjawab" : "👀 teks boleh dilihat saat menjawab"}`, sig: `baca|${this.bcCat}|${this.bcLv}|${this.bcHide}|${this.bcN}` };
  };
  const extra0 = window.CQ_KISI_EXTRA;
  window.CQ_KISI_EXTRA = (bp) => (bp && /Arena Baca/.test(bp.title) ? howHtml() : extra0 ? extra0(bp) : "");

  const newBc = () => ({ pts: 0, ok: 0, n: 0, ty: {}, wpm: [], reads: 0, bonus: 0, rounds: [] });
  Host.bcPlayers = function () { return [...this.players.values()].filter((p) => p.bc); };
  Host.bcBoard = function () { return this.bcPlayers().sort((a, b) => b.bc.pts - a.bc.pts || b.bc.ok - a.bc.ok); };

  Host.bcStart = function () {
    if (this.onlinePlayers().length < 1) { toast("⚠️ Belum ada peserta online."); return this.lobby(); }
    this.deck = buildDeck(this.bcCat || "acak", this.bcLv || "campur", this.bcN || 5);
    if (!this.deck.length) { toast("⚠️ Bank bacaan kosong."); return this.lobby(); }
    this.bcRounds = this.deck.length;
    for (const p of this.players.values()) { p.bc = newBc(); p.score = 0; }
    this.bcRi = -1;
    Music.start("quiz");
    this.bcNext();
  };

  // ---- Ronde: baca → jawab (tempo masing-masing) ----
  Host.bcNext = function () {
    if (this.phase === "bcplay") return;
    this.bcRi++;
    if (this.bcRi >= this.bcRounds) return this.bcFinish();
    const b = this.deck[this.bcRi], qt = this.bcHide ? 25 : 35;
    this.bcQT = qt;
    this.phase = "bcplay"; this.bcT0 = Date.now();
    this.bcEnd = this.bcT0 + (b.lim + b.qs.length * qt + 8) * 1000;
    if (C.recap) b.qs.forEach((q) => C.recap.log(this, this.bcRq(b, q)));
    for (const p of this.bcPlayers()) this.bcBegin(p);
    const c = catOf(b.cat);
    render(`
      <div class="center bc-host" style="justify-content:flex-start;padding-top:22px">
        <div class="kicker">📖 Teks ${this.bcRi + 1}/${this.bcRounds} · ${c.i} ${esc(c.n)} · ${LV[b.lv]}</div>
        <h1 class="bc-title">${esc(b.t)}</h1>
        <div class="bc-meta"><span>📝 ${esc(b.j)}</span><span>🔤 ${b.w} kata</span><span>⏱ baca ≤ ${b.lim} dtk</span><span>❓ 4 soal · ${qt} dtk/soal</span><span>${this.bcHide ? "🙈 teks ditutup saat menjawab" : "👀 teks boleh dilihat"}</span></div>
        <p class="bc-sub">Baca teksnya di HP masing-masing — teks tidak ditampilkan di layar ini 😉</p>
        <div class="row" style="align-items:center"><div class="timer" id="bcT">${Math.ceil((this.bcEnd - Date.now()) / 1000)}</div><div class="ans-count"><b id="bcCnt">0</b>Selesai</div></div>
        <div class="bc-grid" id="bcGrid"></div>
      </div>
      <div class="host-actions"><button class="btn white" id="nextBtn">Akhiri & bahas ⏭</button></div>`);
    Sfx.go(); this.bcDraw();
    document.getElementById("nextBtn").onclick = () => this.bcReveal();
    clearInterval(this._bcTick);
    let k = 0;
    this._bcTick = setInterval(() => {
      if (this.phase !== "bcplay") return clearInterval(this._bcTick);
      if (document.getElementById("dcWait")) { // jeda saat host terputus: semua tenggat digeser
        this.bcEnd += 250; for (const p of this.bcPlayers()) { const s = p.bc.cur; if (s) { s.re += 250; s.qe += 250; } } return;
      }
      const now = Date.now();
      for (const p of this.bcPlayers()) {
        const s = p.bc.cur; if (!s || s.st === "done") continue;
        if (s.st === "read" && now > s.re) this.bcToQ(p, true);
        else if (s.st === "q" && now > s.qe) this.bcAnswer(p, null);
      }
      const l = Math.max(0, Math.ceil((this.bcEnd - now) / 1000)), el = document.getElementById("bcT");
      if (el) { el.textContent = l; el.classList.toggle("low", l <= 10); }
      if (++k % 4 === 0) this.bcDraw();
      const on = this.bcPlayers().filter((p) => p.online);
      if (l <= 0 || (on.length && on.every((p) => p.bc.cur && p.bc.cur.st === "done"))) this.bcReveal();
    }, 250);
  };
  Host.bcRq = function (b, q) { return { cat: `Arena Baca — ${catOf(b.cat).n}`, q: `[${b.t}] ${q.q}`, a: q.a, c: q.c, e: `Bukti di teks: "${q.ev}"` }; };
  Host.bcBegin = function (p) {
    const b = this.deck[this.bcRi], now = Date.now();
    const re = Math.min(now + b.lim * 1000, this.bcEnd - b.qs.length * 8000);
    p.bc.cur = { ri: this.bcRi, st: "read", rs: now, re: Math.max(now + 5000, re), rt: 0, qi: 0, qa: 0, qe: 0, res: [], pts: 0, bonus: 0 };
    if (p.online) this.send(p, this.bcReadMsg(p));
  };
  Host.bcReadMsg = function (p) {
    const b = this.deck[this.bcRi], s = p.bc.cur;
    return { t: "bcp", ri: this.bcRi, n: this.bcRounds, title: b.t, cat: `${catOf(b.cat).i} ${catOf(b.cat).n}`, lv: LV[b.lv], j: b.j, p: b.p, w: b.w,
      el: Date.now() - s.rs, left: Math.max(1, Math.ceil((s.re - Date.now()) / 1000)), min: Math.max(0, s.rs + b.min - Date.now()), hide: this.bcHide ? 1 : 0 };
  };
  Host.bcQMsg = function (p) {
    const b = this.deck[this.bcRi], s = p.bc.cur, q = b.qs[s.qi];
    return { t: "bcq", ri: this.bcRi, qi: s.qi, nq: b.qs.length, ty: q.ty, tyn: tyName(q.ty), q: q.q, a: q.a, rd: READ_MS,
      left: Math.max(1, Math.ceil((s.qe - Date.now()) / 1000)), title: b.t, p: this.bcHide ? "" : b.p, wpm: s.wpm || 0, pts: p.bc.pts };
  };
  Host.bcToQ = function (p, timeout) {
    const s = p.bc.cur, b = this.deck[this.bcRi]; if (!s || s.st !== "read") return;
    const now = Date.now();
    s.rt = Math.min(now, s.re) - s.rs; s.st = "q"; s.qi = 0;
    s.wpm = timeout ? 0 : Math.round(b.w / (s.rt / 60000)); s.rto = timeout ? 1 : 0;
    this.bcAskQ(p);
    this.bcDraw();
  };
  Host.bcAskQ = function (p) {
    const s = p.bc.cur, now = Date.now();
    s.qa = now; s.qe = Math.min(now + this.bcQT * 1000, Math.max(now + 6000, this.bcEnd - 500));
    if (p.online) this.send(p, this.bcQMsg(p));
  };
  Host.bcAnswer = function (p, ch) {
    const s = p.bc.cur, b = this.deck[this.bcRi]; if (!s || s.st !== "q") return;
    const q = b.qs[s.qi], ok = ch === q.c, now = Date.now();
    let pts = 0;
    if (ok) { const sp = Math.max(0, 1 - (now - s.qa) / (this.bcQT * 1000)); pts = Math.round((PTS + SPEED * sp) * (this.bcHide ? HIDE_X : 1)); }
    s.res.push({ ty: q.ty, ch, ok }); s.pts += pts;
    const c = p.bc; c.n++; if (ok) c.ok++; c.pts += pts; p.score = c.pts;
    (c.ty[q.ty] = c.ty[q.ty] || [0, 0])[1]++; if (ok) c.ty[q.ty][0]++;
    if (C.recap && ch != null) C.recap.ans(this, p, this.bcRq(b, q), ch);
    s.qi++;
    const last = s.qi >= b.qs.length;
    if (last) {
      s.st = "done";
      const right = s.res.filter((r) => r.ok).length;
      if (right >= 3 && !s.rto) { const span = b.lim * 1000 - b.min; s.bonus = Math.round(READ_BONUS * Math.max(0, Math.min(1, (b.lim * 1000 - s.rt) / span))); c.pts += s.bonus; c.bonus += s.bonus; s.pts += s.bonus; p.score = c.pts; }
      if (s.wpm) { c.wpm.push(s.wpm); c.reads++; }
      c.rounds.push({ ri: this.bcRi, right, wpm: s.wpm, pts: s.pts });
    }
    if (p.online) this.send(p, { t: "bcaok", qi: s.qi - 1, ok: ok ? 1 : 0, none: ch == null ? 1 : 0, pts, done: last ? 1 : 0, right: last ? s.res.filter((r) => r.ok).length : 0, bonus: last ? s.bonus : 0, tot: s.pts });
    if (!last) setTimeout(() => { if (this.phase === "bcplay" && p.bc.cur === s && s.st === "q") this.bcAskQ(p); }, 900);
    else if (p.online) this.send(p, { t: "bcwait", right: s.res.filter((r) => r.ok).length, wpm: s.wpm, bonus: s.bonus, tot: s.pts });
    this.bcDraw();
  };
  Host.bcMsg = function (p, m) {
    if (!p || !p.bc || this.phase !== "bcplay" || m.ri !== this.bcRi) return;
    const s = p.bc.cur, b = this.deck[this.bcRi]; if (!s) return;
    if (m.t === "bcdone") {
      if (s.st !== "read") return;
      if (Date.now() - s.rs < b.min - 300) { this.send(p, { t: "bcre", min: Math.max(1, Math.ceil((s.rs + b.min - Date.now()) / 1000)) }); return; }
      return this.bcToQ(p, false);
    }
    if (m.t !== "bcans" || s.st !== "q" || m.qi !== s.qi) return;
    const q = b.qs[s.qi], ch = Math.floor(Number(m.choice));
    if (!(ch >= 0 && ch < q.a.length)) return;
    if (Date.now() - s.qa < READ_MS - 150) { this.send(p, { t: "bcqe" }); return; }
    this.bcAnswer(p, ch);
  };
  Host.bcDraw = function () {
    const g = document.getElementById("bcGrid"); if (!g) return;
    const b = this.deck[this.bcRi], now = Date.now();
    const ps = this.bcPlayers().filter((p) => p.online || (p.bc.cur && p.bc.cur.st !== "read"));
    g.innerHTML = ps.map((p) => {
      const s = p.bc.cur || {}; let st, cls;
      if (s.st === "read") { st = `📖 membaca · ${Math.floor((now - s.rs) / 1000)} dtk`; cls = "rd"; }
      else if (s.st === "q") { st = `❓ soal ${s.qi + 1}/${b.qs.length}${s.wpm ? ` · ⚡${s.wpm} kpm` : ""}`; cls = "q"; }
      else { st = `✅ ${s.res.filter((r) => r.ok).length}/${b.qs.length} benar · +${fmt(s.pts)}`; cls = "ok"; }
      const dots = (s.res || []).map((r) => `<i class="${r.ok ? "y" : "n"}"></i>`).join("") + Array(Math.max(0, b.qs.length - (s.res || []).length)).fill("<i></i>").join("");
      return `<div class="bc-pl ${cls}">${avHtml(p.av)}<b>${esc(p.name)}</b><small>${st}</small><div class="bc-dots">${dots}</div></div>`;
    }).join("");
    const el = document.getElementById("bcCnt"); if (el) el.textContent = ps.filter((p) => p.bc.cur && p.bc.cur.st === "done").length;
  };

  // ---- Pembahasan ----
  Host.bcReveal = function () {
    if (this.phase !== "bcplay") return;
    clearInterval(this._bcTick);
    // pemain yang belum selesai: sisa soal dianggap tidak dijawab
    for (const p of this.bcPlayers()) {
      const s = p.bc.cur; if (!s) continue;
      if (s.st === "read") { s.st = "q"; s.rto = 1; s.wpm = 0; }
      let guard = 10; while (s.st === "q" && guard--) this.bcAnswer(p, null);
    }
    this.phase = "bcrev";
    const b = this.deck[this.bcRi], ps = this.bcPlayers().filter((p) => p.bc.cur), board = this.bcBoard();
    const pq = b.qs.map((q, i) => { const n = ps.length || 1, ok = ps.filter((p) => p.bc.cur.res[i] && p.bc.cur.res[i].ok).length; return Math.round((ok / n) * 100); });
    const wpms = ps.map((p) => p.bc.cur.wpm).filter(Boolean), avgW = wpms.length ? Math.round(wpms.reduce((a, x) => a + x, 0) / wpms.length) : 0;
    const prev = this.bcPrevRank || new Map();
    const lb = board.map((p, i) => ({ k: p.key, r: i + 1, n: p.name, av: p.av, s: p.bc.pts, d: (prev.get(p.key) || i + 1) - (i + 1) }));
    this.bcPrevRank = new Map(board.map((p, i) => [p.key, i + 1]));
    const last = this.bcRi + 1 >= this.bcRounds;
    const pemb = b.qs.map((q, i) => ({ n: i + 1, ty: tyName(q.ty), q: q.q, right: q.a[q.c], ev: q.ev, tip: (TYPES[q.ty] || {}).tip || "" }));
    for (const p of ps) {
      const s = p.bc.cur, pos = board.indexOf(p) + 1;
      if (p.online) this.send(p, { t: "bcr", ri: this.bcRi, n: this.bcRounds, title: b.t, hl: marked(b), me: s.res.map((r, i) => ({ ok: r.ok ? 1 : 0, mine: r.ch == null ? "" : b.qs[i].a[r.ch] })), pemb,
        wpm: s.wpm, avgW, bonus: s.bonus, tot: s.pts, all: p.bc.pts, pos, of: board.length, last: last ? 1 : 0,
        lb: lb.slice(0, 10).map((x) => ({ ...x, me: x.k === p.key, k: undefined })), meRow: pos > 10 ? { ...lb[pos - 1], me: true, k: undefined } : null });
    }
    render(`
      <div class="center bc-host" style="justify-content:flex-start;padding-top:18px">
        <div class="kicker">📖 Pembahasan teks ${this.bcRi + 1}/${this.bcRounds}${avgW ? ` · ⚡ rata-rata ${avgW} kata/menit` : ""}</div>
        <h2 class="bc-title" style="font-size:clamp(22px,3vw,34px)">${esc(b.t)}</h2>
        <div class="bc-rev">
          <div class="bc-text bc-hl">${marked(b)}</div>
          <div class="bc-qs">${pemb.map((x, i) => `<div class="bc-qr"><div class="bc-qh"><span class="bc-ty">${x.ty}</span><span class="bc-pct ${pq[i] >= 70 ? "hi" : pq[i] < 40 ? "lo" : ""}">${pq[i]}% benar</span></div>
            <b>${x.n}. ${esc(x.q)}</b><div class="bc-ok">✔ ${esc(x.right)}</div><small>🟨 Bukti ${x.n}: “${esc(x.ev)}”</small></div>`).join("")}</div>
        </div>
        <table class="st" style="max-width:820px;width:100%"><thead><tr><th>#</th><th>Pemain</th><th>Teks ini</th><th>⚡ Kata/menit</th><th>Total</th></tr></thead>
        <tbody>${board.slice(0, 12).map((p, i) => { const s = p.bc.cur || { res: [] }; return `<tr class="${i < 3 ? "top" + (i + 1) : ""}"><td>${i + 1}</td><td class="nm">${avHtml(p.av)} ${esc(p.name)}</td><td>${s.res.filter((r) => r.ok).length}/4${s.bonus ? ` · ⚡+${s.bonus}` : ""}</td><td>${s.wpm || "—"}</td><td class="tot">${fmt(p.bc.pts)}</td></tr>`; }).join("")}</tbody></table>
      </div>
      <div class="host-actions"><button class="btn ${last ? "green" : "white"}" id="nextBtn">${last ? "Lihat juara 🏆" : "Teks berikutnya ▶"}</button></div>`);
    Sfx.gong && Sfx.gong();
    document.getElementById("nextBtn").onclick = () => { if (this.phase === "bcrev") this.bcNext(); };
    this.autoNext("bcrev:" + this.bcRi, 40);
  };

  Host.bcJoin = function (p) {
    if (!this.bcRounds || !["bcplay", "bcrev"].includes(this.phase)) return;
    if (!p.bc) { p.bc = newBc(); p.score = 0; }
    if (this.phase !== "bcplay") return;
    const s = p.bc.cur;
    if (!s || s.ri !== this.bcRi) return this.bcBegin(p);
    if (s.st === "read") this.send(p, this.bcReadMsg(p));
    else if (s.st === "q") this.send(p, this.bcQMsg(p));
    else this.send(p, { t: "bcwait", right: s.res.filter((r) => r.ok).length, wpm: s.wpm, bonus: s.bonus, tot: s.pts });
  };

  // ---- Akhir: juara + profil membaca ----
  function profile(c) {
    const ty = Object.entries(c.ty).map(([k, [ok, n]]) => ({ k, ok, n, p: n ? ok / n : 0 }));
    const best = ty.slice().sort((a, b) => b.p - a.p || b.n - a.n)[0], worst = ty.slice().sort((a, b) => a.p - b.p || b.n - a.n)[0];
    const wpm = c.wpm.length ? Math.round(c.wpm.reduce((a, x) => a + x, 0) / c.wpm.length) : 0, acc = c.n ? Math.round((c.ok / c.n) * 100) : 0;
    const badge = acc >= 80 && wpm >= 200 ? "🦅 Pembaca Elang (cepat & paham)" : acc >= 80 ? "🦉 Pembaca Teliti" : wpm >= 220 ? "🐇 Cepat, tapi perlu lebih teliti" : acc >= 55 ? "📗 Pembaca Berkembang" : "🌱 Terus berlatih membaca";
    return { wpm, acc, badge, best: best && best.p > 0 ? tyName(best.k) : "-", worst: worst && worst.p < 1 ? tyName(worst.k) : "-", tip: worst && worst.p < 1 ? (TYPES[worst.k] || {}).tip || "" : "Semua jenis soal kamu kuasai — pertahankan! 🎉",
      ty: ty.map((x) => ({ n: tyName(x.k), ok: x.ok, t: x.n })) };
  }
  Host.bcFinish = function () {
    if (this.phase === "end") return;
    this.phase = "end"; clearInterval(this._bcTick); Music.stop(); this.dcUpdate && this.dcUpdate();
    const rk = this.bcBoard();
    const rows = rk.map((p, i) => ({ r: i + 1, n: p.name, s: p.bc.pts, ok: p.bc.ok, t: p.bc.n, bonus: p.bc.bonus, ...profile(p.bc) }));
    rk.forEach((p, i) => this.send(p, { t: "end", mode: "baca", rank: i + 1, n: rk.length, me: rows[i], top: rows.slice(0, 3).map((x) => ({ r: x.r, n: x.n, s: x.s })) }));
    const top = rk.slice(0, 3);
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="title-pill">🏆 Juara Arena Baca</div>
        <div class="dg-podium">${[1, 0, 2].map((i) => top[i] ? `<div class="dg-pod p${i + 1}"><div class="big-emoji" style="font-size:56px">${avHtml(top[i].av, "lg")}</div><div class="dg-pn">${MEDAL[i]} <b>${esc(top[i].name)}</b></div><small>${fmt(rows[i].s)} poin · 🎯 ${rows[i].acc}%</small><div class="dg-step"></div></div>` : "").join("")}</div>
        <table class="st" style="max-width:940px;width:100%"><thead><tr><th>#</th><th>Pemain</th><th>Poin</th><th>✅ Benar</th><th>🎯 Akurasi</th><th>⚡ Kata/menit</th><th>💪 Terkuat</th><th>📌 Perlu dilatih</th></tr></thead>
        <tbody>${rows.map((x, i) => `<tr class="${i < 3 ? "top" + (i + 1) : ""}"><td>${x.r}</td><td class="nm">${avHtml(rk[i].av)} ${esc(x.n)}</td><td class="tot">${fmt(x.s)}</td><td>${x.ok}/${x.t}</td><td>${x.acc}%</td><td>${x.wpm || "—"}</td><td>${x.best}</td><td>${x.worst}</td></tr>`).join("")}</tbody></table>
        <p class="muted" style="max-width:780px">⚡ Rata-rata orang dewasa membaca ±200–250 kata/menit. Yang penting <b>cepat dan paham</b> — bonus baca cepat hanya diberikan bila ≥3 dari 4 soal benar.</p>
        <div class="row"><button class="btn green" id="againBtn">🔁 Main lagi</button><button class="btn ghost" id="homeBtn">Selesai</button></div>
      </div>`);
    setTimeout(() => { Sfx.fanfare(); confetti(4500); }, 600);
    setTimeout(() => { if (this.phase === "end") Music.start("end"); }, 3000);
    document.getElementById("againBtn").onclick = () => {
      for (const p of this.players.values()) { this.send(p, { t: "lobby" }); p.bc = null; }
      [...this.players.values()].filter((p) => !p.online).forEach((p) => this.players.delete(p.key));
      this.bcRounds = 0; this.deck = []; this.bcPrevRank = null; this.lobby();
    };
    document.getElementById("homeBtn").onclick = () => {
      if (!confirm("Tutup room ini? Semua pemain akan terputus.")) return;
      try { this.peer.destroy(); } catch {}
      this.players.clear(); location.href = location.pathname;
    };
  };

  C.modes.baca = {
    name: "Arena Baca",
    start() { return this.bcStart(); },
    join(p) { return this.bcJoin(p); },
    msgs: ["bcdone", "bcans"],
    msg(p, m) { return this.bcMsg(p, m); },
    label() { return `📖 Arena Baca · ${this.bcN} teks × 4 soal · ${this.bcCat === "acak" ? "semua tema" : catOf(this.bcCat).n} · ${this.bcHide ? "🙈 teks ditutup" : "👀 teks boleh dilihat"}`; },
  };

  const origChoose = Host.chooseMode;
  if (origChoose) Host.chooseMode = function () {
    origChoose.call(this);
    const modes = document.querySelector(".modes"); if (!modes) return;
    modes.insertAdjacentHTML("beforeend", `<button class="mode-card baca" id="mBaca">
      <span class="mode-tag">BARU</span>
      <span class="mode-ico">📖</span><b>Arena Baca</b>
      <small>Latih pemahaman bacaan: baca teks, ukur kecepatan baca (kata/menit), jawab soal ide pokok, makna kata & simpulan. Pembahasan dengan kutipan bukti!</small>
    </button>`);
    document.getElementById("mBaca").onclick = () => { Sfx.tick(); this.bcSetup(); };
  };

  // =========================================================
  //  PLAYER (HP)
  // =========================================================
  const origM = Player.mOnMsg;
  Player.mOnMsg = function (m) {
    if (this.bcOnMsg(m)) return true;
    return origM ? origM.call(this, m) : false;
  };
  const lbHtml = (m) => !m.lb || !m.lb.length ? "" : `<div class="ar-lb bc-lb"><h4>🏅 Klasemen sementara</h4>
    ${[...m.lb, ...(m.meRow ? [m.meRow] : [])].map((x) => `<div class="ar-lbr${x.me ? " me" : ""}"><span class="ar-lbn">${x.r <= 3 ? MEDAL[x.r - 1] : x.r}</span>${avHtml(x.av)}<b>${esc(x.n)}${x.me ? " (kamu)" : ""}</b>
      <i class="${x.d > 0 ? "up" : x.d < 0 ? "dn" : ""}">${x.d > 0 ? "▲" + x.d : x.d < 0 ? "▼" + -x.d : ""}</i><span class="ar-lbs">${fmt(x.s)}</span></div>`).join("")}
    <small class="muted">${m.last ? "🏁 Teks terakhir selesai — juara segera diumumkan!" : "⏭ Teks berikutnya segera dimulai…"}</small></div>`;
  Player.bcOnMsg = function (m) {
    switch (m.t) {
      case "bcp": this.mode = "baca"; this.bcRead(m); return true;
      case "bcre": { if (this.mode !== "baca") return true; toast(`📖 Terlalu cepat! Baca teksnya dulu (±${m.min} dtk lagi).`); const b = document.getElementById("bcDone"); if (b) b.disabled = false; return true; }
      case "bcq": this.mode = "baca"; this.bcQ(m); return true;
      case "bcqe": { if (this.mode !== "baca") return true; toast("📖 Baca soalnya dulu, jangan asal tebak!"); const box = document.getElementById("bcQ"); if (box && box._reset) box._reset(); return true; }
      case "bcaok": { if (this.mode !== "baca") return true; this.bcFb(m); return true; }
      case "bcwait": this.mode = "baca"; this.bcWait(m); return true;
      case "bcr": this.mode = "baca"; this.bcRes(m); return true;
      case "end": if (m.mode !== "baca") return false; this.bcEndScr(m); return true;
      case "lobby": if (this.mode === "baca") this.mode = "classic"; return false;
    }
    return false;
  };
  Player.bcRead = function (m) {
    clearInterval(this._bcT);
    const t0 = Date.now() - (m.el || 0), minAt = Date.now() + (m.min || 0);
    render(`<div class="p-top"><span>📖 Teks ${m.ri + 1}/${m.n}</span><span id="bcTl">⏱ ${m.left}</span><span>🔤 ${m.w} kata</span></div>
      <div class="bc-phone">
        <div class="bc-pmeta"><span>${esc(m.cat)}</span><span>${esc(m.lv)}</span><span>📝 ${esc(m.j)}</span></div>
        <h2 class="bc-ptitle">${esc(m.title)}</h2>
        <div class="bc-text bc-read">${paras(m.p)}</div>
        <p class="foot">${m.hide ? "🙈 Teks akan <b>ditutup</b> saat menjawab — baca dengan teliti!" : "👀 Teks masih bisa dilihat saat menjawab."}</p>
        <button class="btn green bc-done" id="bcDone">✅ Selesai membaca</button>
      </div>`);
    let left = m.left; const btn = document.getElementById("bcDone");
    const upd = () => { const w = Date.now() < minAt; btn.classList.toggle("dim", w); btn.textContent = w ? `📖 Baca dulu… (${Math.ceil((minAt - Date.now()) / 1000)})` : `✅ Selesai membaca · ${Math.floor((Date.now() - t0) / 1000)} dtk`; };
    upd();
    this._bcT = setInterval(() => {
      const el = document.getElementById("bcTl"); if (!el) return clearInterval(this._bcT);
      left = Math.max(0, m.left - Math.floor((Date.now() - t0 - (m.el || 0)) / 1000)); el.textContent = `⏱ ${left}`; el.classList.toggle("low", left <= 10); upd();
    }, 500);
    btn.onclick = () => {
      if (btn.disabled) return;
      if (Date.now() < minAt) { toast("📖 Baca teksnya sampai habis dulu ya!"); return; }
      btn.disabled = true; Sfx.tick(); this.conn.send({ t: "bcdone", ri: m.ri });
    };
  };
  Player.bcQ = function (m) {
    clearInterval(this._bcT);
    render(`<div class="p-top"><span>📖 ${m.ri + 1} · soal ${m.qi + 1}/${m.nq}</span><span id="bcTl">⏱ ${m.left}</span><span>⭐ ${fmt(m.pts)}</span></div>
      <div class="bc-phone" id="bcQ">
        ${m.qi === 0 && m.wpm ? `<div class="bc-wpm">⚡ Kecepatan bacamu: <b>${m.wpm} kata/menit</b></div>` : ""}
        ${m.p ? `<details class="bc-peek"><summary>👀 Lihat teks: ${esc(m.title)}</summary><div class="bc-text">${paras(m.p)}</div></details>` : `<div class="bc-hid">🙈 Teks ditutup — jawab dari pemahamanmu</div>`}
        <span class="bc-ty">${esc(m.tyn)}</span>
        <div class="cs-qt bc-pq">${esc(m.q)}</div>
        ${answerButtons({ a: m.a }, { clickable: true, cls: "p-answers bc-ans" })}
        <p class="foot" id="bcSt">Pilih jawaban yang <b>didukung teks</b>.</p></div>`);
    let left = m.left; const t0 = Date.now();
    this._bcT = setInterval(() => { const el = document.getElementById("bcTl"); if (!el) return clearInterval(this._bcT); left = Math.max(0, m.left - Math.floor((Date.now() - t0) / 1000)); el.textContent = `⏱ ${left}`; el.classList.toggle("low", left <= 5); }, 500);
    const box = document.getElementById("bcQ"), bs = box.querySelectorAll(".ans");
    let sent = false; const openAt = Date.now() + (m.rd || 0);
    box._reset = () => { sent = false; bs.forEach((x) => { x.classList.remove("picked"); x.classList.toggle("dim", Date.now() < openAt); }); };
    if (m.rd) { bs.forEach((b) => b.classList.add("dim")); setTimeout(() => { if (!sent) bs.forEach((b) => b.classList.remove("dim")); }, m.rd); }
    bs.forEach((b) => b.onclick = () => {
      if (sent || Date.now() < openAt) return; sent = true; Sfx.tick();
      b.classList.add("picked"); bs.forEach((x) => { if (x !== b) x.classList.add("dim"); });
      this.conn.send({ t: "bcans", ri: m.ri, qi: m.qi, choice: +b.dataset.i });
    });
  };
  Player.bcFb = function (m) {
    const st = document.getElementById("bcSt");
    if (st) { st.innerHTML = m.ok ? `✅ Benar! +${fmt(m.pts)}` : m.none ? "⌛ Waktu habis" : "❌ Kurang tepat — cek pembahasan nanti"; st.className = "foot bc-fb " + (m.ok ? "ok" : "bad"); }
    if (m.ok) Sfx.correct(); else Sfx.wrong();
  };
  Player.bcWait = function (m) {
    clearInterval(this._bcT);
    render(`<div class="center" style="padding-top:28px">
      <div class="big-emoji">${m.right >= 3 ? "🦉" : "📖"}</div>
      <div class="title-pill">${m.right}/4 benar</div>
      <div class="points-pill">+${fmt(m.tot)} poin</div>
      <div class="cs-stats">${m.wpm ? `<span>⚡ ${m.wpm} kata/menit</span>` : `<span>⌛ waktu baca habis</span>`}${m.bonus ? `<span>🚀 bonus baca +${m.bonus}</span>` : m.wpm && m.right < 3 ? `<span>💡 bonus baca butuh ≥3 benar</span>` : ""}</div>
      <p class="foot">Menunggu peserta lain… pembahasan segera tampil 👀</p></div>`);
  };
  Player.bcRes = function (m) {
    clearInterval(this._bcT);
    render(`<div class="p-top"><span>📖 Pembahasan ${m.ri + 1}/${m.n}</span><span>#${m.pos}/${m.of}</span><span>⭐ ${fmt(m.all)}</span></div>
      <div class="bc-phone">
        <div class="cs-stats"><span>✅ ${m.me.filter((x) => x.ok).length}/4</span>${m.wpm ? `<span>⚡ ${m.wpm} kpm</span>` : ""}${m.avgW ? `<span>👥 rata-rata ${m.avgW} kpm</span>` : ""}${m.bonus ? `<span>🚀 +${m.bonus}</span>` : ""}</div>
        <details class="bc-peek"><summary>🟨 Teks + kalimat bukti: ${esc(m.title)}</summary><div class="bc-text bc-hl">${m.hl}</div></details>
        ${m.pemb.map((x, i) => { const me = m.me[i] || {}; return `<div class="bc-pr ${me.ok ? "ok" : "bad"}"><div class="bc-qh"><span class="bc-ty">${esc(x.ty)}</span><span>${me.ok ? "✅" : "❌"}</span></div>
          <b>${x.n}. ${esc(x.q)}</b>${!me.ok ? `<div class="bc-mine">Jawabanmu: ${me.mine ? esc(me.mine) : "— tidak dijawab"}</div>` : ""}<div class="bc-ok">✔ ${esc(x.right)}</div>
          <small>🟨 Bukti: “${esc(x.ev)}”</small>${!me.ok && x.tip ? `<small class="bc-tip">💡 ${esc(x.tip)}</small>` : ""}</div>`; }).join("")}
        ${lbHtml(m)}
      </div>`);
    Sfx.gong && Sfx.gong();
  };
  Player.bcEndScr = function (m) {
    this._ended = true; clearInterval(this._bcT);
    const r = m.me || {};
    render(`<div class="center" style="justify-content:flex-start;padding-top:18px">
      <div class="big-emoji">${m.rank <= 3 ? MEDAL[m.rank - 1] : "📖"}</div>
      <div class="title-pill">Peringkat ${m.rank}/${m.n}</div>
      <div class="points-pill">${fmt(r.s)} poin</div>
      <div class="bc-prof"><h4>🪪 Profil membacamu</h4><div class="bc-badge">${esc(r.badge || "")}</div>
        <div class="cs-stats"><span>🎯 ${r.acc}% (${r.ok}/${r.t})</span><span>⚡ ${r.wpm || "—"} kata/menit</span>${r.bonus ? `<span>🚀 bonus +${r.bonus}</span>` : ""}</div>
        <div class="bc-tys">${(r.ty || []).map((x) => `<div><span>${esc(x.n)}</span><i><b style="width:${x.t ? Math.round((x.ok / x.t) * 100) : 0}%"></b></i><small>${x.ok}/${x.t}</small></div>`).join("")}</div>
        <p>💪 Terkuat: <b>${esc(r.best || "-")}</b><br>📌 Perlu dilatih: <b>${esc(r.worst || "-")}</b></p>
        ${r.tip ? `<p class="bc-tip">💡 ${esc(r.tip)}</p>` : ""}</div>
      <div class="sq-mvps">${(m.top || []).map((x) => `<span>${MEDAL[x.r - 1]} <b>${esc(x.n)}</b> · ${fmt(x.s)}</span>`).join("")}</div>
      <p class="foot">Terima kasih sudah ikut Arena Baca! 📖</p></div>`);
    if (m.rank <= 3) { Sfx.fanfare(); confetti(3000); }
  };
})();
