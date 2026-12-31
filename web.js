/* Cerebrum Quiz — mode "🌐 Juragan Website" (strategi + quiz).
 * Tiap peserta punya website sendiri. Tiap ronde:
 *   1) SOAL  — jawab benar = ⚡ energi lebih banyak (3 + bonus cepat + bonus beruntun), salah = 1 ⚡.
 *   2) BANGUN — event algoritma ronde ini diumumkan dulu, lalu peserta membelanjakan energi:
 *               ✍️ Artikel · 🔧 Optimasi · 🔗 Backlink · 📣 Iklan · 🛡️ Perisai · 🤝 Guest Post (kolaborasi dua arah).
 *   3) TRAFIK — pengunjung dihitung dari artikel × kualitas × otoritas × efek event. Ronde final ×2.
 * Pengunjung total terbanyak = Juragan Website. Melatih pengetahuan + strategi + kerja sama.
 * Pokayoke: host memegang semua angka (biaya, energi, rumus trafik); aksi tanpa energi/di luar fase ditolak;
 * guest post hanya ke pemain lain yang ada & sekali per ronde; jawaban < 1,2 detik ditolak.
 */
(() => {
  "use strict";
  const C = window.CQ;
  if (!C || !C.modes) return;
  const { Host, Player, render, esc, avHtml, Sfx, Music, toast, confetti, answerButtons, shuffle } = C;
  const ico = (k, c) => (window.CQ_ICON ? window.CQ_ICON(k, c) : "");

  const READ_MS = 1200, ACT_MS = 16000, E_MAX = 14;
  const MEDAL = ["🥇", "🥈", "🥉"];
  const fmt = (n) => Math.round(n).toLocaleString("id-ID");
  const ACTS = {
    art: { n: "Tulis Artikel", i: "✍️", c: 2, d: "+1 artikel (sumber utama trafik)" },
    opt: { n: "Optimasi On-Page", i: "🔧", c: 3, d: "+1 kualitas (maks 5) → trafik +20%/level" },
    bl: { n: "Bangun Backlink", i: "🔗", c: 3, d: "+1 otoritas (maks 10) → trafik +8%/poin" },
    ads: { n: "Iklan Kilat", i: "📣", c: 2, d: "+150 pengunjung ronde ini saja (maks 2×)" },
    shd: { n: "Perisai Algoritma", i: "🛡️", c: 2, d: "Menangkal 1 event buruk (maks 1)" },
    gp: { n: "Guest Post", i: "🤝", c: 2, d: "Pilih partner. Saling pilih = keduanya +2 otoritas; sepihak = kamu +1" },
  };
  const EVENTS = {
    calm: { n: "Hari Tenang", i: "☀️", d: "Tidak ada perubahan algoritma. Bangun websitemu!", bad: 0 },
    core: { n: "Core Update", i: "📉", d: "Website dengan kualitas < 3 kehilangan 40% trafik artikel. 🛡️ Perisai melindungi.", bad: 1 },
    viral: { n: "Tren Viral", i: "🔥", d: "Trafik artikel semua website ×1,5!", bad: 0 },
    spam: { n: "Serangan Spam", i: "🕷️", d: "Otoritas semua website −2 setelah ronde ini. 🛡️ Perisai melindungi.", bad: 1 },
    mobile: { n: "Mobile-First", i: "📱", d: "Bonus kualitas dobel: +40% per level ronde ini.", bad: 0 },
    collab: { n: "Musim Kolaborasi", i: "🤝", d: "Guest Post saling pilih = +3 otoritas masing-masing. Backlink cuma 2 ⚡.", bad: 0 },
    adsale: { n: "Diskon Iklan", i: "💸", d: "Iklan Kilat cuma 1 ⚡ dan +200 pengunjung.", bad: 0 },
    fresh: { n: "Konten Segar", i: "🆕", d: "Artikel yang ditulis ronde ini dihitung ×2.", bad: 0 },
    penalty: { n: "Pembersihan Iklan", i: "🚫", d: "Website yang memasang iklan > 1× ronde ini kena −25% trafik artikel. 🛡️ melindungi.", bad: 1 },
  };
  const cost = (a, ev) => (a === "bl" && ev === "collab" ? 2 : a === "ads" && ev === "adsale" ? 1 : ACTS[a].c);

  // rumus trafik ronde (satu-satunya sumber kebenaran — dipakai juga untuk prakiraan di HP)
  function traffic(s, ev, final) {
    const qMul = 1 + (ev === "mobile" ? 0.4 : 0.2) * s.q, aMul = 1 + 0.08 * s.auth;
    const arts = s.art + (ev === "fresh" ? s.newArt : 0);
    let base = arts * 40 * qMul * aMul, notes = [];
    if (ev === "viral") { base *= 1.5; notes.push("🔥 ×1,5"); }
    if (ev === "core" && s.q < 3) { if (s.shUse) notes.push("🛡️ selamat dari Core Update"); else { base *= 0.6; notes.push("📉 −40% (kualitas < 3)"); } }
    if (ev === "penalty" && s.adsN > 1) { if (s.shUse) notes.push("🛡️ selamat"); else { base *= 0.75; notes.push("🚫 −25% (iklan berlebihan)"); } }
    const ads = s.adsN * (ev === "adsale" ? 200 : 150);
    let tot = base + ads;
    if (final) { tot *= 2; notes.push("🏁 final ×2"); }
    return { base: Math.round(base), ads, tot: Math.round(tot), notes };
  }

  function buildDeck(src, n) {
    let pool = window.QUESTIONS || [];
    if (src && src.pool) pool = src.pool;
    else if (src && window.APP_BANK && src.types) pool = window.APP_BANK.q.filter((q) => src.types.includes(q.cat));
    pool = C.safeDeck(pool, "web");
    const opts = (q) => { if (q.a.length < 4) return { ...q }; const o = shuffle(q.a.map((_, i) => i)); return { ...q, a: o.map((i) => q.a[i]), c: o.indexOf(q.c) }; };
    const byCat = new Map(); shuffle(pool).forEach((q) => { const k = q.cat || "_"; if (!byCat.has(k)) byCat.set(k, []); byCat.get(k).push(q); });
    const cats = shuffle([...byCat.keys()]), out = [];
    while (out.length < n && cats.some((k) => byCat.get(k).length)) for (const k of cats) { const l = byCat.get(k); if (l.length && out.length < n) out.push(opts(l.pop())); }
    return out;
  }
  function eventPlan(n) {
    const pool = ["core", "viral", "spam", "mobile", "collab", "adsale", "fresh", "penalty"], out = ["calm"];
    let bag = [];
    while (out.length < n) { if (!bag.length) bag = shuffle(pool.slice()); const e = bag.pop(); if (EVENTS[e].bad && EVENTS[out[out.length - 1]].bad) { bag.unshift(e); if (bag.every((x) => EVENTS[x].bad)) bag = shuffle(pool.slice()); continue; } out.push(e); }
    return out;
  }

  const rulesHtml = (n, t) => `<ul class="rules jw-rules">
    <li>🌐 Tiap peserta punya <b>website sendiri</b>. Ada <b>${n} ronde</b>, tiap ronde: <b>soal → bangun → trafik</b>.</li>
    <li>⚡ Jawab benar = <b>3 energi</b> (+1 cepat, +1 beruntun 3×). Salah/tidak menjawab = 1 energi. ${t} detik per soal.</li>
    <li>🏗️ Belanjakan energi: ✍️ Artikel 2 · 🔧 Optimasi 3 · 🔗 Backlink 3 · 📣 Iklan 2 · 🛡️ Perisai 2 · 🤝 Guest Post 2. Sisa energi disimpan (maks ${E_MAX}).</li>
    <li>📰 <b>Event algoritma</b> diumumkan sebelum membangun — atur strategimu! 🤝 Guest Post <b>saling pilih</b> = bonus otoritas untuk keduanya.</li>
    <li>👥 Pengunjung = artikel × kualitas × otoritas × event. 🏁 Ronde terakhir ×2. Pengunjung total terbanyak = <b>Juragan Website</b>.</li>
  </ul>`;

  // =========================================================
  //  HOST
  // =========================================================
  Host.jwSetup = function () {
    const go = () => this.jwSettings();
    if (this.pickSource) this.pickSource("🌐 Juragan Website", go, () => this.chooseMode()); else go();
  };
  Host.jwSettings = function () {
    let n = 8, t = 20;
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="kicker">🌐 Juragan Website</div>
        <h1 class="logo" style="font-size:clamp(28px,4vw,46px)">Bangun <span class="hl">website</span>, rebut <span class="hl">trafik</span></h1>
        <div class="card" style="max-width:800px;width:100%">
          <b>📜 Aturan</b><div id="jwRules">${rulesHtml(n, t)}</div>
          <b>Jumlah ronde</b>
          <div class="chips" id="jwN">${[6, 8, 10].map((c) => `<button class="chip${c === n ? " on" : ""}" data-v="${c}">${c} ronde · ±${Math.round(c * 1.1)} menit</button>`).join("")}</div>
          <b>Waktu menjawab</b>
          <div class="chips" id="jwT">${[15, 20, 30].map((s) => `<button class="chip${s === t ? " on" : ""}" data-v="${s}">${s} detik</button>`).join("")}</div>
          <p class="muted" style="margin:0">👥 Minimal 1 pemain — makin ramai makin seru (Guest Post butuh partner).<br>📚 Soal: <b>${this.src ? esc(this.src.label) : "Soal bawaan"}</b></p>
          <button class="btn green" id="go">Buat Room →</button>
        </div>
        <button class="btn ghost" id="back">← Pilih mode lain</button>
      </div>`);
    const chips = (id, set) => document.querySelectorAll(`#${id} .chip`).forEach((b) => b.onclick = () => {
      document.querySelectorAll(`#${id} .chip`).forEach((x) => x.classList.remove("on")); b.classList.add("on"); set(+b.dataset.v); Sfx.tick();
      document.getElementById("jwRules").innerHTML = rulesHtml(n, t);
    });
    chips("jwN", (v) => n = v); chips("jwT", (v) => t = v);
    document.getElementById("go").onclick = (e) => { e.target.disabled = true; Object.assign(this, { mode: "web", jwN: n, time: t, nQ: n }); this.open(); };
    document.getElementById("back").onclick = () => this.chooseMode();
  };

  const newJw = () => ({ e: 2, art: 1, q: 0, auth: 0, sh: 0, vis: 0, last: 0, ok: 0, bad: 0, streak: 0, gpOk: 0, spent: 0, hist: [],
    ans: null, at: 0, gain: 0, newArt: 0, adsN: 0, gp: null, acts: [], done: 0, shUse: 0 });
  Host.jwPlayers = function () { return [...this.players.values()].filter((p) => p.jw); };
  Host.jwBoard = function () { return this.jwPlayers().sort((a, b) => b.jw.vis - a.jw.vis || b.jw.ok - a.jw.ok); };
  Host.jwFinal = function () { return this.jwRi === this.jwRounds - 1; };
  Host.jwState = function (p) {
    const s = p.jw, ev = this.jwEv && this.jwEv[this.jwRi];
    return { e: s.e, art: s.art, q: s.q, auth: s.auth, sh: s.sh, vis: s.vis, adsN: s.adsN, gp: s.gp, acts: s.acts, done: s.done,
      proj: ev ? traffic({ ...s, shUse: s.sh && EVENTS[ev].bad ? 1 : 0 }, ev, this.jwFinal()).tot : 0,
      costs: Object.fromEntries(Object.keys(ACTS).map((k) => [k, cost(k, ev)])) };
  };

  Host.jwStart = function () {
    if (this.onlinePlayers().length < 1) { toast("⚠️ Belum ada peserta online."); return this.lobby(); }
    this.deck = buildDeck(this.src, this.jwN);
    if (!this.deck.length) { toast("⚠️ Tidak ada soal valid untuk sumber ini. Pilih sumber soal lain."); return this.lobby(); }
    this.jwRounds = this.deck.length; this.jwEv = eventPlan(this.jwRounds); this.jwRi = -1;
    for (const p of this.players.values()) { p.jw = newJw(); p.score = 0; }
    Music.start("quiz");
    this.jwNext();
  };

  // ---- 1) Soal ----
  Host.jwQMsg = function (p) {
    const q = this.deck[this.jwRi];
    return { t: "jwq", ri: this.jwRi, n: this.jwRounds, q: q.q, a: q.a, time: this.time, rd: READ_MS, left: Math.max(1, Math.ceil((this.jwEnd - Date.now()) / 1000)),
      done: p.jw.ans != null ? 1 : 0, st: this.jwState(p), cat: C.catName ? C.catName(this, q.cat) : q.cat || "Umum", final: this.jwFinal() ? 1 : 0 };
  };
  Host.jwNext = function () {
    if (["jwq", "jwact"].includes(this.phase)) return;
    this.jwRi++;
    if (this.jwRi >= this.jwRounds) return this.jwFinish();
    for (const p of this.jwPlayers()) Object.assign(p.jw, { ans: null, at: 0, gain: 0, newArt: 0, adsN: 0, gp: null, acts: [], done: 0, shUse: 0 });
    const q = this.deck[this.jwRi];
    if (C.recap) C.recap.log(this, q);
    this.phase = "jwq"; this.jwQAt = Date.now(); this.jwEnd = this.jwQAt + this.time * 1000;
    this.jwPlayers().forEach((p) => p.online && this.send(p, this.jwQMsg(p)));
    render(`
      <div class="center jw-host" style="justify-content:flex-start;padding-top:22px">
        <div class="kicker">🌐 Ronde ${this.jwRi + 1}/${this.jwRounds} · soal untuk energi ⚡${this.jwFinal() ? " · 🏁 RONDE FINAL" : ""}</div>
        <div class="tb-qt">${esc(q.q)}</div>
        ${answerButtons({ a: q.a }, { cls: "answers tb-ans" })}
        <div class="row" style="align-items:center"><div class="timer" id="jwT">${this.time}</div><div class="ans-count"><b id="jwCnt">0</b>Menjawab</div></div>
        <div class="answered" id="jwWho"></div>
      </div>
      <div class="host-actions"><button class="btn white" id="nextBtn">Lanjut ke Bangun ⏭</button></div>`);
    Sfx.go(); this.jwDrawWho();
    document.getElementById("nextBtn").onclick = () => this.jwAct();
    clearInterval(this._jwTick);
    this._jwTick = setInterval(() => {
      if (this.phase !== "jwq") return clearInterval(this._jwTick);
      if (document.getElementById("dcWait")) { this.jwEnd += 250; return; }
      const l = Math.max(0, Math.ceil((this.jwEnd - Date.now()) / 1000)), el = document.getElementById("jwT");
      if (el) { el.textContent = l; el.classList.toggle("low", l <= 5); }
      if (l <= 0) this.jwAct();
    }, 250);
  };
  Host.jwDrawWho = function () {
    const w = document.getElementById("jwWho"); if (!w) return;
    const act = this.phase === "jwact";
    w.innerHTML = this.jwPlayers().filter((p) => p.online).map((p) => { const on = act ? p.jw.done : p.jw.ans != null;
      return `<span class="${on ? "ok" : ""}">${avHtml(p.av)} ${esc(p.name)}${on ? " ✓" : ""}</span>`; }).join("");
    const c = document.getElementById("jwCnt"); if (c) c.textContent = this.jwPlayers().filter((p) => (act ? p.jw.done : p.jw.ans != null)).length;
  };

  // ---- 2) Bangun ----
  Host.jwActMsg = function (p) {
    const q = this.deck[this.jwRi], s = p.jw, ev = this.jwEv[this.jwRi];
    return { t: "jwa", ri: this.jwRi, n: this.jwRounds, ev: { k: ev, ...EVENTS[ev] }, final: this.jwFinal() ? 1 : 0,
      res: { ok: s.ans === q.c ? 1 : 0, none: s.ans == null ? 1 : 0, gain: s.gain, right: q.a[q.c], exp: C.explainOf ? C.explainOf(q) : q.e || "" },
      st: this.jwState(p), left: Math.max(1, Math.ceil((this.jwActEnd - Date.now()) / 1000)),
      mates: this.jwPlayers().filter((x) => x !== p).map((x) => ({ k: x.key, n: x.name, av: x.av, auth: x.jw.auth })).slice(0, 40) };
  };
  Host.jwAct = function () {
    if (this.phase !== "jwq") return;
    clearInterval(this._jwTick);
    const q = this.deck[this.jwRi], span = this.time * 1000;
    for (const p of this.jwPlayers()) {
      const s = p.jw, ok = s.ans === q.c;
      if (ok) { s.ok++; s.streak++; s.gain = 3 + (s.at - this.jwQAt < span / 2 ? 1 : 0) + (s.streak >= 3 ? 1 : 0); }
      else { if (s.ans != null) s.bad++; s.streak = 0; s.gain = 1; }
      s.e = Math.min(E_MAX, s.e + s.gain);
    }
    this.phase = "jwact"; this.jwActEnd = Date.now() + ACT_MS;
    const ev = this.jwEv[this.jwRi], E = EVENTS[ev];
    this.jwPlayers().forEach((p) => p.online && this.send(p, this.jwActMsg(p)));
    render(`
      <div class="center jw-host" style="justify-content:flex-start;padding-top:22px">
        <div class="kicker">🌐 Ronde ${this.jwRi + 1}/${this.jwRounds} · fase BANGUN ${this.jwFinal() ? "· 🏁 FINAL ×2" : ""}</div>
        <div class="jw-right">✔ Jawaban benar: <b>${esc(q.a[q.c])}</b></div>
        <div class="jw-ev ${E.bad ? "bad" : ""}"><span class="jw-evi">${E.i}</span><div><small>Event algoritma ronde ini</small><b>${E.n}</b><p>${esc(E.d)}</p></div></div>
        <div class="row" style="align-items:center"><div class="timer" id="jwT">${ACT_MS / 1000}</div><div class="ans-count"><b id="jwCnt">0</b>Selesai</div></div>
        <div class="jw-sites" id="jwSites"></div>
      </div>
      <div class="host-actions"><button class="btn white" id="nextBtn">Hitung trafik ⏭</button></div>`);
    Sfx.go(); this.jwDrawSites(); this.jwDrawWho();
    document.getElementById("nextBtn").onclick = () => this.jwReveal();
    let k = 0;
    this._jwTick = setInterval(() => {
      if (this.phase !== "jwact") return clearInterval(this._jwTick);
      if (document.getElementById("dcWait")) { this.jwActEnd += 250; return; }
      const l = Math.max(0, Math.ceil((this.jwActEnd - Date.now()) / 1000)), el = document.getElementById("jwT");
      if (el) { el.textContent = l; el.classList.toggle("low", l <= 5); }
      if (++k % 3 === 0) this.jwDrawSites();
      const on = this.jwPlayers().filter((p) => p.online);
      if (l <= 0 || (on.length && on.every((p) => p.jw.done))) this.jwReveal();
    }, 250);
  };
  const siteHtml = (p, extra = "") => { const s = p.jw;
    return `<div class="jw-site${s.done ? " done" : ""}"><div class="jw-bar"><i></i><i></i><i></i><span>${esc(p.name.toLowerCase().replace(/\s+/g, ""))}.id</span></div>
      <div class="jw-sb">${avHtml(p.av)}<div class="jw-stats"><span title="Artikel">✍️ ${s.art}</span><span title="Kualitas">🔧 ${s.q}/5</span><span title="Otoritas">🔗 ${s.auth}</span>${s.sh ? `<span title="Perisai">🛡️</span>` : ""}<span title="Energi">⚡ ${s.e}</span></div></div>
      <div class="jw-acts">${s.acts.map((a) => `<i>${ACTS[a].i}</i>`).join("")}</div>${extra}</div>`; };
  Host.jwDrawSites = function () {
    const g = document.getElementById("jwSites"); if (!g) return;
    g.innerHTML = this.jwBoard().filter((p) => p.online || p.jw.vis).slice(0, 24).map((p) => siteHtml(p)).join("");
  };

  Host.jwMsg = function (p, m) {
    if (!p || !p.jw) return;
    const s = p.jw, now = Date.now();
    if (m.t === "jwans") {
      if (this.phase !== "jwq" || m.ri !== this.jwRi || s.ans != null) return;
      const q = this.deck[this.jwRi], ch = Math.floor(Number(m.choice));
      if (!(ch >= 0 && ch < q.a.length)) return;
      if (now - this.jwQAt < READ_MS - 150) { this.send(p, { t: "jwqe" }); return; }
      if (now > this.jwEnd + 1000) return;
      s.ans = ch; s.at = now;
      if (C.recap) C.recap.ans(this, p, q, ch);
      this.send(p, { t: "jwaok" });
      this.jwDrawWho();
      const on = this.jwPlayers().filter((x) => x.online);
      if (on.length && on.every((x) => x.jw.ans != null)) setTimeout(() => this.jwAct(), 600);
      return;
    }
    if (m.t !== "jwdo" || this.phase !== "jwact" || m.ri !== this.jwRi || s.done) return;
    const ev = this.jwEv[this.jwRi], a = String(m.a || "");
    const no = (why) => this.send(p, { t: "jwno", why, st: this.jwState(p) });
    if (a === "done") { s.done = 1; this.send(p, { t: "jwst", st: this.jwState(p) }); this.jwDrawWho(); return; }
    if (!ACTS[a]) return;
    const c = cost(a, ev);
    if (s.e < c) return no("⚡ Energi tidak cukup");
    if (a === "opt" && s.q >= 5) return no("🔧 Kualitas sudah maksimal");
    if (a === "bl" && s.auth >= 10) return no("🔗 Otoritas sudah maksimal");
    if (a === "ads" && s.adsN >= 2) return no("📣 Iklan maksimal 2× per ronde");
    if (a === "shd" && s.sh) return no("🛡️ Kamu sudah punya perisai");
    if (a === "gp") {
      if (s.gp) return no("🤝 Guest Post hanya sekali per ronde");
      const t = this.players.get(String(m.to || "")); if (!t || t === p || !t.jw) return no("🤝 Partner tidak ditemukan");
      s.gp = t.key;
    }
    s.e -= c; s.spent += c; s.acts.push(a);
    if (a === "art") { s.art++; s.newArt++; }
    if (a === "opt") s.q++;
    if (a === "bl") s.auth = Math.min(10, s.auth + 1);
    if (a === "ads") s.adsN++;
    if (a === "shd") s.sh = 1;
    this.send(p, { t: "jwst", st: this.jwState(p), did: a });
  };

  // ---- 3) Trafik ----
  Host.jwReveal = function () {
    if (this.phase !== "jwact") return;
    this.phase = "jwrev"; clearInterval(this._jwTick);
    const ev = this.jwEv[this.jwRi], E = EVENTS[ev], fin = this.jwFinal(), ps = this.jwPlayers();
    const prev = new Map(this.jwBoard().map((p, i) => [p.key, i + 1]));
    // guest post: saling pilih?
    const collab = [];
    for (const p of ps) {
      const s = p.jw; if (!s.gp) continue;
      const t = this.players.get(s.gp), mutual = t && t.jw && t.jw.gp === p.key;
      if (mutual) { s.auth = Math.min(10, s.auth + (ev === "collab" ? 3 : 2)); s.gpOk++; if (p.key < t.key) collab.push([p.name, t.name]); s.gpRes = "mutual"; }
      else { s.auth = Math.min(10, s.auth + 1); s.gpRes = "one"; }
    }
    const res = ps.map((p) => {
      const s = p.jw;
      if (E.bad && s.sh && (ev !== "penalty" || s.adsN > 1) && (ev !== "core" || s.q < 3)) { s.shUse = 1; s.sh = 0; }
      const tr = traffic(s, ev, fin);
      s.vis += tr.tot; s.last = tr.tot; p.score = s.vis;
      if (ev === "spam") { if (s.shUse) tr.notes.push("🛡️ otoritas aman"); else if (s.auth > 0) { s.auth = Math.max(0, s.auth - 2); tr.notes.push("🕷️ otoritas −2"); } }
      if (s.gpRes === "mutual") tr.notes.push(`🤝 kolaborasi sukses +${ev === "collab" ? 3 : 2} otoritas`); else if (s.gpRes === "one") tr.notes.push("🤝 guest post sepihak +1 otoritas");
      s.hist.push({ ri: this.jwRi, ev, tot: tr.tot }); s.gpRes = null;
      return { p, tr };
    });
    const board = this.jwBoard(), maxR = Math.max(1, ...res.map((r) => r.tr.tot));
    const lb = board.map((p, i) => ({ k: p.key, r: i + 1, n: p.name, av: p.av, s: p.jw.vis, d: (prev.get(p.key) || i + 1) - (i + 1) }));
    const last = this.jwRi + 1 >= this.jwRounds;
    for (const r of res) {
      const p = r.p, pos = board.indexOf(p) + 1;
      if (p.online) this.send(p, { t: "jwr", ri: this.jwRi, n: this.jwRounds, ev: { i: E.i, n: E.n }, tr: r.tr, st: this.jwState(p), pos, of: board.length, last: last ? 1 : 0,
        lb: lb.slice(0, 10).map((x) => ({ ...x, me: x.k === p.key, k: undefined })), meRow: pos > 10 ? { ...lb[pos - 1], me: true, k: undefined } : null });
    }
    const sorted = res.slice().sort((a, b) => b.tr.tot - a.tr.tot);
    render(`
      <div class="center jw-host" style="justify-content:flex-start;padding-top:22px">
        <div class="kicker">🌐 Trafik ronde ${this.jwRi + 1}/${this.jwRounds} · ${E.i} ${esc(E.n)}${fin ? " · 🏁 ×2" : ""}</div>
        ${collab.length ? `<div class="jw-collab">🤝 Kolaborasi sukses: ${collab.map(([a, b]) => `<b>${esc(a)}</b> × <b>${esc(b)}</b>`).join(" · ")}</div>` : ""}
        <div class="jw-traf">${sorted.slice(0, 14).map((r) => `<div class="jw-tr"><span class="jw-tn">${avHtml(r.p.av)} ${esc(r.p.name)}</span>
          <div class="jw-tb"><i style="width:${Math.max(3, Math.round((r.tr.tot / maxR) * 100))}%"></i><b>+${fmt(r.tr.tot)}</b></div><small>${r.tr.notes.map(esc).join(" · ")}</small></div>`).join("")}</div>
        <table class="st" style="max-width:860px;width:100%"><thead><tr><th>#</th><th>Website</th><th>✍️</th><th>🔧</th><th>🔗</th><th>👥 Total pengunjung</th></tr></thead>
        <tbody>${board.slice(0, 12).map((p, i) => `<tr class="${i < 3 ? "top" + (i + 1) : ""}"><td>${i + 1}</td><td class="nm">${avHtml(p.av)} ${esc(p.name)}</td><td>${p.jw.art}</td><td>${p.jw.q}</td><td>${p.jw.auth}</td><td class="tot">${fmt(p.jw.vis)}</td></tr>`).join("")}</tbody></table>
      </div>
      <div class="host-actions"><button class="btn ${last ? "green" : "white"}" id="nextBtn">${last ? "Lihat Juragan 🏆" : "Ronde berikutnya ▶"}</button></div>`);
    Sfx.gong && Sfx.gong();
    document.getElementById("nextBtn").onclick = () => { if (this.phase === "jwrev") this.jwNext(); };
    this.autoNext("jwrev:" + this.jwRi, 14);
  };

  Host.jwJoin = function (p) {
    if (!this.jwRounds || !["jwq", "jwact", "jwrev"].includes(this.phase)) return;
    if (!p.jw) { p.jw = newJw(); p.score = 0; }
    if (this.phase === "jwq") this.send(p, this.jwQMsg(p));
    else if (this.phase === "jwact") this.send(p, this.jwActMsg(p));
  };

  Host.jwFinish = function () {
    if (this.phase === "end") return;
    this.phase = "end"; clearInterval(this._jwTick); Music.stop(); this.dcUpdate && this.dcUpdate();
    const rk = this.jwBoard();
    const best = (f) => rk.slice().sort((a, b) => f(b) - f(a))[0];
    const awards = rk.length ? [
      ["✍️", "Raja Konten", best((p) => p.jw.art), (p) => `${p.jw.art} artikel`],
      ["🔧", "Si Paling Optimasi", best((p) => p.jw.q * 100 + p.jw.vis / 1e6), (p) => `kualitas ${p.jw.q}/5`],
      ["🔗", "Raja Backlink", best((p) => p.jw.auth * 100 + p.jw.vis / 1e6), (p) => `otoritas ${p.jw.auth}`],
      ["🤝", "Kolaborator Ulung", best((p) => p.jw.gpOk * 100 + p.jw.vis / 1e6), (p) => `${p.jw.gpOk}× kolaborasi`],
      ["🧠", "Paling Pintar", best((p) => p.jw.ok * 100 + p.jw.vis / 1e6), (p) => `${p.jw.ok} benar`],
    ].filter((a) => a[2]) : [];
    const rows = rk.map((p, i) => ({ r: i + 1, n: p.name, s: p.jw.vis, art: p.jw.art, q: p.jw.q, auth: p.jw.auth, ok: p.jw.ok, gp: p.jw.gpOk, acc: this.jwRounds ? Math.round((p.jw.ok / this.jwRounds) * 100) : 0,
      aw: awards.filter((a) => a[2] === p).map((a) => `${a[0]} ${a[1]}`) }));
    rk.forEach((p, i) => this.send(p, { t: "end", mode: "web", rank: i + 1, n: rk.length, me: rows[i], top: rows.slice(0, 3).map((x) => ({ r: x.r, n: x.n, s: x.s })), hist: p.jw.hist.map((h) => h.tot) }));
    const top = rk.slice(0, 3);
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="title-pill">🏆 Juragan Website</div>
        <div class="dg-podium">${[1, 0, 2].map((i) => top[i] ? `<div class="dg-pod p${i + 1}"><div class="big-emoji" style="font-size:56px">${avHtml(top[i].av, "lg")}</div><div class="dg-pn">${MEDAL[i]} <b>${esc(top[i].name)}</b></div><small>👥 ${fmt(rows[i].s)} pengunjung</small><div class="dg-step"></div></div>` : "").join("")}</div>
        <div class="jw-awards">${awards.map(([i, n, p, f]) => `<div><span>${i}</span><b>${n}</b><small>${esc(p.name)} · ${f(p)}</small></div>`).join("")}</div>
        <table class="st" style="max-width:900px;width:100%"><thead><tr><th>#</th><th>Website</th><th>👥 Pengunjung</th><th>✍️ Artikel</th><th>🔧 Kualitas</th><th>🔗 Otoritas</th><th>🤝</th><th>✅ Benar</th></tr></thead>
        <tbody>${rows.map((x, i) => `<tr class="${i < 3 ? "top" + (i + 1) : ""}"><td>${x.r}</td><td class="nm">${avHtml(rk[i].av)} ${esc(x.n)}</td><td class="tot">${fmt(x.s)}</td><td>${x.art}</td><td>${x.q}/5</td><td>${x.auth}</td><td>${x.gp}</td><td>${x.ok}/${this.jwRounds}</td></tr>`).join("")}</tbody></table>
        <div class="row"><button class="btn green" id="againBtn">🔁 Main lagi</button><button class="btn ghost" id="homeBtn">Selesai</button></div>
      </div>`);
    setTimeout(() => { Sfx.fanfare(); confetti(4500); }, 600);
    setTimeout(() => { if (this.phase === "end") Music.start("end"); }, 3000);
    document.getElementById("againBtn").onclick = () => {
      for (const p of this.players.values()) { this.send(p, { t: "lobby" }); p.jw = null; }
      [...this.players.values()].filter((p) => !p.online).forEach((p) => this.players.delete(p.key));
      this.jwRounds = 0; this.deck = []; this.lobby();
    };
    document.getElementById("homeBtn").onclick = () => {
      if (!confirm("Tutup room ini? Semua pemain akan terputus.")) return;
      try { this.peer.destroy(); } catch {}
      this.players.clear(); location.href = location.pathname;
    };
  };

  C.modes.web = {
    name: "Juragan Website",
    start() { return this.jwStart(); },
    join(p) { return this.jwJoin(p); },
    msgs: ["jwans", "jwdo"],
    msg(p, m) { return this.jwMsg(p, m); },
    label() { return `🌐 Juragan Website · ${this.jwN} ronde · ${this.time} detik/soal · bangun website, rebut trafik`; },
  };

  const origChoose = Host.chooseMode;
  if (origChoose) Host.chooseMode = function () {
    origChoose.call(this);
    const modes = document.querySelector(".modes"); if (!modes) return;
    modes.insertAdjacentHTML("afterbegin", `<button class="mode-card web" id="mWeb">
      <span class="mode-tag">STRATEGI</span>
      <span class="mode-ico">🌐</span><b>Juragan Website</b>
      <small>Jawab soal untuk energi ⚡, bangun websitemu (artikel, optimasi, backlink, iklan), hadapi event algoritma & kolaborasi Guest Post. Trafik terbanyak menang!</small>
    </button>`);
    document.getElementById("mWeb").onclick = () => { Sfx.tick(); this.jwSetup(); };
  };

  // =========================================================
  //  PLAYER (HP)
  // =========================================================
  const origM = Player.mOnMsg;
  Player.mOnMsg = function (m) {
    if (this.jwOnMsg(m)) return true;
    return origM ? origM.call(this, m) : false;
  };
  const lbHtml = (m) => !m.lb || !m.lb.length ? "" : `<div class="ar-lb"><h4>🏅 Klasemen pengunjung</h4>
    ${[...m.lb, ...(m.meRow ? [m.meRow] : [])].map((x) => `<div class="ar-lbr${x.me ? " me" : ""}"><span class="ar-lbn">${x.r <= 3 ? MEDAL[x.r - 1] : x.r}</span>${avHtml(x.av)}<b>${esc(x.n)}${x.me ? " (kamu)" : ""}</b>
      <i class="${x.d > 0 ? "up" : x.d < 0 ? "dn" : ""}">${x.d > 0 ? "▲" + x.d : x.d < 0 ? "▼" + -x.d : ""}</i><span class="ar-lbs">👥 ${fmt(x.s)}</span></div>`).join("")}
    <small class="muted">${m.last ? "🏁 Ronde terakhir selesai — Juragan segera diumumkan!" : "⏭ Ronde berikutnya segera dimulai…"}</small></div>`;
  const myStats = (st) => `<div class="jw-me"><span>⚡ <b id="jwE">${st.e}</b></span><span>✍️ ${st.art}</span><span>🔧 ${st.q}/5</span><span>🔗 ${st.auth}</span>${st.sh ? "<span>🛡️</span>" : ""}</div>`;
  Player.jwOnMsg = function (m) {
    switch (m.t) {
      case "jwq": this.mode = "web"; this.jwQ(m); return true;
      case "jwqe": { if (this.mode !== "web") return true; toast("📖 Baca soalnya dulu, jangan asal tebak!"); const box = document.getElementById("jwQ"); if (box && box._reset) box._reset(); return true; }
      case "jwaok": { const s = document.getElementById("jwSt"); if (s) s.textContent = "✓ Jawaban terkunci — siapkan strategi bangunmu…"; return true; }
      case "jwa": this.mode = "web"; this.jwA(m); return true;
      case "jwst": if (this.mode !== "web") return true; this.jwUpd(m.st, m.did); return true;
      case "jwno": if (this.mode !== "web") return true; toast(m.why); this.jwUpd(m.st); return true;
      case "jwr": this.mode = "web"; this.jwR(m); return true;
      case "end": if (m.mode !== "web") return false; this.jwEndScr(m); return true;
      case "lobby": if (this.mode === "web") this.mode = "classic"; return false;
    }
    return false;
  };
  Player.jwTimer = function (left) {
    clearInterval(this._jwT); const t0 = Date.now();
    this._jwT = setInterval(() => { const el = document.getElementById("jwTl"); if (!el) return clearInterval(this._jwT); const l = Math.max(0, left - Math.floor((Date.now() - t0) / 1000)); el.textContent = `⏱ ${l}`; el.classList.toggle("low", l <= 5); }, 500);
  };
  Player.jwQ = function (m) {
    render(`<div class="p-top"><span>🌐 ${m.ri + 1}/${m.n}${m.final ? " · FINAL" : ""}</span><span id="jwTl">⏱ ${m.left}</span><span>👥 ${fmt(m.st.vis)}</span></div>
      <div class="tb-phone" id="jwQ">${myStats(m.st)}<span class="bc-ty">${esc(m.cat)}</span><div class="cs-qt tb-pq">${esc(m.q)}</div>
        ${m.done ? "" : answerButtons({ a: m.a }, { clickable: true, cls: "p-answers" })}
        <p class="foot" id="jwSt">${m.done ? "✓ Jawaban terkunci…" : "Benar = 3 ⚡ (+1 cepat, +1 beruntun). Salah = 1 ⚡."}</p></div>`);
    this.jwTimer(m.left);
    if (m.done) return;
    const box = document.getElementById("jwQ"), bs = box.querySelectorAll(".ans");
    let sent = false; const openAt = Date.now() + (m.rd || 0);
    box._reset = () => { sent = false; bs.forEach((x) => { x.classList.remove("picked"); x.classList.toggle("dim", Date.now() < openAt); }); };
    if (m.rd) { bs.forEach((b) => b.classList.add("dim")); setTimeout(() => { if (!sent) bs.forEach((b) => b.classList.remove("dim")); }, m.rd); }
    bs.forEach((b) => b.onclick = () => {
      if (sent || Date.now() < openAt) return; sent = true; Sfx.tick();
      b.classList.add("picked"); bs.forEach((x) => { if (x !== b) x.classList.add("dim"); });
      this.conn.send({ t: "jwans", ri: m.ri, choice: +b.dataset.i });
    });
  };
  Player.jwA = function (m) {
    this._jwRi = m.ri; this._jwMates = m.mates || [];
    const r = m.res;
    render(`<div class="p-top"><span>🏗️ Bangun ${m.ri + 1}/${m.n}</span><span id="jwTl">⏱ ${m.left}</span><span>👥 ${fmt(m.st.vis)}</span></div>
      <div class="tb-phone jw-phone">
        <div class="jw-res ${r.ok ? "ok" : "bad"}">${r.ok ? `✅ Benar! +${r.gain} ⚡` : r.none ? `⌛ Tidak menjawab · +1 ⚡` : `❌ Salah · +1 ⚡`}<small>Jawaban: <b>${esc(r.right)}</b></small></div>
        <div class="jw-ev ${m.ev.bad ? "bad" : ""}"><span class="jw-evi">${m.ev.i}</span><div><small>Event ronde ini${m.final ? " · 🏁 FINAL ×2" : ""}</small><b>${esc(m.ev.n)}</b><p>${esc(m.ev.d)}</p></div></div>
        <div id="jwMe"></div>
        <div class="jw-btns" id="jwBtns">${Object.entries(ACTS).map(([k, a]) => `<button class="jw-btn" data-a="${k}"><span class="jw-bi">${a.i}</span><b>${a.n}</b><small>${a.d}</small><em data-c="${k}">${a.c} ⚡</em></button>`).join("")}</div>
        <div class="jw-mates" id="jwMates" hidden></div>
        <button class="btn green" id="jwDone">✅ Selesai membangun</button>
      </div>`);
    this.jwTimer(m.left);
    this.jwUpd(m.st);
    document.querySelectorAll(".jw-btn").forEach((b) => b.onclick = () => {
      if (b.disabled) return;
      const a = b.dataset.a;
      if (a === "gp") return this.jwMates();
      Sfx.tick(); this.conn.send({ t: "jwdo", ri: m.ri, a });
    });
    document.getElementById("jwDone").onclick = (e) => { e.target.disabled = true; this.conn.send({ t: "jwdo", ri: m.ri, a: "done" }); };
    if (m.st.done) this.jwUpd(m.st);
  };
  Player.jwMates = function () {
    const box = document.getElementById("jwMates"); if (!box) return;
    if (!this._jwMates.length) { toast("🤝 Belum ada pemain lain untuk diajak kolaborasi."); return; }
    box.hidden = false;
    box.innerHTML = `<b>🤝 Pilih partner Guest Post</b><small>Bonus besar jika partnermu juga memilihmu — ajak dia langsung! 😉</small>
      <div>${this._jwMates.map((x) => `<button class="jw-mate" data-k="${esc(x.k)}">${avHtml(x.av)} ${esc(x.n)} <small>🔗${x.auth}</small></button>`).join("")}</div>`;
    box.querySelectorAll(".jw-mate").forEach((b) => b.onclick = () => { Sfx.tick(); box.hidden = true; this.conn.send({ t: "jwdo", ri: this._jwRi, a: "gp", to: b.dataset.k }); });
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  Player.jwUpd = function (st, did) {
    const me = document.getElementById("jwMe"); if (!me || !st) return;
    const gpName = st.gp && (this._jwMates.find((x) => x.k === st.gp) || {}).n;
    me.innerHTML = `${myStats(st)}<div class="jw-proj">📈 Prakiraan pengunjung ronde ini: <b>+${fmt(st.proj)}</b>${st.acts.length ? `<span>${st.acts.map((a) => ACTS[a].i).join(" ")}</span>` : ""}${gpName ? `<small>🤝 Guest Post ke <b>${esc(gpName)}</b></small>` : ""}</div>`;
    document.querySelectorAll(".jw-btn").forEach((b) => {
      const a = b.dataset.a, c = st.costs[a];
      const off = st.done || st.e < c || (a === "opt" && st.q >= 5) || (a === "bl" && st.auth >= 10) || (a === "ads" && st.adsN >= 2) || (a === "shd" && st.sh) || (a === "gp" && st.gp);
      b.disabled = !!off; b.querySelector("em").textContent = `${c} ⚡`;
    });
    if (did) { const b = document.querySelector(`.jw-btn[data-a="${did}"]`); if (b) { b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); } }
    if (st.done) { const d = document.getElementById("jwDone"); if (d) { d.disabled = true; d.textContent = "✓ Selesai — menunggu yang lain…"; } }
  };
  Player.jwR = function (m) {
    clearInterval(this._jwT);
    render(`<div class="p-top"><span>📊 Trafik ${m.ri + 1}/${m.n}</span><span>#${m.pos}/${m.of}</span><span>👥 ${fmt(m.st.vis)}</span></div>
      <div class="tb-phone">
        <div class="tb-res ok"><b>+${fmt(m.tr.tot)}</b><small>pengunjung ronde ini · ${m.ev.i} ${esc(m.ev.n)}</small></div>
        <div class="jw-break"><span>📰 dari artikel <b>${fmt(m.tr.base)}</b></span>${m.tr.ads ? `<span>📣 iklan <b>${fmt(m.tr.ads)}</b></span>` : ""}${m.tr.notes.map((x) => `<span>${esc(x)}</span>`).join("")}</div>
        ${myStats(m.st)}
        ${lbHtml(m)}
      </div>`);
    Sfx.correct && Sfx.correct();
  };
  Player.jwEndScr = function (m) {
    this._ended = true; clearInterval(this._jwT);
    const r = m.me || {}, h = m.hist || [], mx = Math.max(1, ...h);
    render(`<div class="center" style="justify-content:flex-start;padding-top:18px">
      <div class="big-emoji">${m.rank <= 3 ? MEDAL[m.rank - 1] : "🌐"}</div>
      <div class="title-pill">Peringkat ${m.rank}/${m.n}</div>
      <div class="points-pill">👥 ${fmt(r.s)} pengunjung</div>
      <div class="cs-stats"><span>✍️ ${r.art} artikel</span><span>🔧 ${r.q}/5</span><span>🔗 ${r.auth}</span><span>🤝 ${r.gp}×</span><span>✅ ${r.ok} benar</span></div>
      ${(r.aw || []).length ? `<div class="sq-mvps">${r.aw.map((a) => `<span>🎖️ <b>${esc(a)}</b></span>`).join("")}</div>` : ""}
      <div class="jw-hist"><small>📈 Trafik per ronde</small><div>${h.map((v, i) => `<i style="height:${Math.max(4, Math.round((v / mx) * 100))}%" title="Ronde ${i + 1}: ${fmt(v)}"></i>`).join("")}</div></div>
      <div class="sq-mvps">${(m.top || []).map((x) => `<span>${MEDAL[x.r - 1]} <b>${esc(x.n)}</b> · 👥 ${fmt(x.s)}</span>`).join("")}</div>
      <p class="foot">Terima kasih sudah main Juragan Website! 🌐</p></div>`);
    if (m.rank <= 3) { Sfx.fanfare(); confetti(3000); }
  };
})();
