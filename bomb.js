/* Cerebrum Quiz — mode "💣 Bom Waktu" (lempar bom, real-time).
 * Bom berpindah tangan: pemegang bom harus menjawab BENAR untuk bisa melemparnya ke pemain lain.
 * Sumbu bom rahasia & acak — saat meledak, pemegangnya kehilangan 1 nyawa. Pemain lain menjawab
 * "soal perisai" agar tidak bisa dilempari bom. Bertahan paling akhir = juara.
 * Host = wasit: sumbu, nyawa, perisai & poin dihitung di host (HP tidak bisa memalsukan).
 */
(() => {
  "use strict";
  const C = window.CQ;
  if (!C || !C.modes) return;
  const { Host, Player, render, esc, avHtml, Sfx, Music, toast, confetti, answerButtons, shuffle } = C;

  const READ_MS = 1000;          // jawaban sebelum 1 detik ditolak (anti tebak asal)
  const FUSE = [16, 32];         // sumbu acak 16–32 detik (rahasia)
  const WRONG_MS = 2000;         // salah = terkunci 2 detik
  const PICK_MS = 5000;          // waktu memilih target, lewat = dilempar acak
  const SHIELD_MS = 9000;        // perisai aktif 9 detik
  const SHIELD_CD = 3000;        // salah soal perisai = tunggu 3 detik
  const RESPAWN_MS = 3500;       // jeda sebelum bom baru muncul
  const IN_RATE = 6;             // maks pesan per detik per pemain
  const PTS = { pass: 100, fast: 50, shield: 30, boom: 0 };
  const MEDAL = ["🥇", "🥈", "🥉"];
  const nBombs = (alive) => Math.max(1, Math.min(4, 1 + Math.floor((alive - 1) / 6), alive - 1));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hearts = (n, max) => "❤️".repeat(Math.max(0, n)) + "🖤".repeat(Math.max(0, max - n));

  const rulesHtml = (lives, dur) => `<ul class="rules bm-rules">
    <li>💣 Pemegang bom harus <b>menjawab benar</b> lalu <b>memilih</b> siapa yang dilempari bom (${PICK_MS / 1000} detik, lewat = acak).</li>
    <li>⏳ Sumbu bom <b>rahasia & acak</b>. Meledak di tanganmu = <b>−1 nyawa</b> (${lives} nyawa). Nyawa habis = tersingkir 💀.</li>
    <li>❌ Salah jawab = terkunci ${WRONG_MS / 1000} detik, bom tetap di tanganmu. Bom tidak bisa langsung dilempar balik ke pelempar.</li>
    <li>🛡️ Tidak pegang bom? Jawab <b>soal perisai</b>: benar = kebal dilempari bom ${SHIELD_MS / 1000} detik.</li>
    <li>👥 Makin banyak pemain, makin banyak bom (1 bom tiap 6 pemain, maks 4). Batas waktu ${dur / 60} menit.</li>
    <li>🏆 Bertahan paling akhir = juara. Poin: lempar bom +${PTS.pass} (+bonus cepat), perisai +${PTS.shield}.</li>
  </ul>`;

  function buildDeck(src) {
    let pool = window.QUESTIONS || [];
    if (src && src.pool) pool = src.pool;
    else if (src && window.APP_BANK && src.types) pool = window.APP_BANK.q.filter((q) => src.types.includes(q.cat));
    pool = C.safeDeck(pool, "bomb");
    const opts = (q) => { if (q.a.length < 4) return { ...q }; const o = shuffle(q.a.map((_, i) => i)); return { ...q, a: o.map((i) => q.a[i]), c: o.indexOf(q.c) }; };
    return shuffle(pool).map(opts);
  }
  const newBm = (lives, n) => ({ lives, alive: true, out: 0, outAt: 0, passes: 0, ok: 0, bad: 0, booms: 0, shields: 0,
    qi: Math.floor(Math.random() * n), qid: 0, kind: "", qAt: 0, lock: true, waitUntil: 0, shieldUntil: 0, inWin: 0, inN: 0 });

  // =========================================================
  //  HOST
  // =========================================================
  Host.bmSetup = function () {
    const go = () => this.bmSettings();
    if (this.pickSource) this.pickSource("💣 Bom Waktu", go, () => this.chooseMode()); else go();
  };
  Host.bmSettings = function () {
    let lives = 2, dur = 300;
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="kicker">💣 Bom Waktu</div>
        <h1 class="logo" style="font-size:clamp(28px,4vw,46px)">Jawab benar, <span class="hl">lempar bomnya!</span></h1>
        <div class="card" style="max-width:760px;width:100%">
          <b>📜 Aturan</b><div id="bmRules">${rulesHtml(lives, dur)}</div>
          <b>Nyawa tiap pemain</b>
          <div class="chips" id="bmL">${[1, 2, 3].map((c) => `<button class="chip${c === lives ? " on" : ""}" data-v="${c}">${"❤️".repeat(c)} ${c} nyawa</button>`).join("")}</div>
          <b>Batas waktu</b>
          <div class="chips" id="bmD">${[180, 300, 480].map((s) => `<button class="chip${s === dur ? " on" : ""}" data-v="${s}">${s / 60} menit</button>`).join("")}</div>
          <p class="muted" style="margin:0">👥 Minimal 3 pemain, cocok sampai puluhan pemain.<br>📚 Soal: <b>${this.src ? esc(this.src.label) : "Soal bawaan (Product Knowledge, UTBK, CPNS, SEO)"}</b></p>
          <button class="btn green" id="go">Buat Room →</button>
        </div>
        <button class="btn ghost" id="back">← Pilih mode lain</button>
      </div>`);
    const chips = (id, set) => document.querySelectorAll(`#${id} .chip`).forEach((b) => b.onclick = () => {
      document.querySelectorAll(`#${id} .chip`).forEach((x) => x.classList.remove("on")); b.classList.add("on"); set(+b.dataset.v); Sfx.tick();
      document.getElementById("bmRules").innerHTML = rulesHtml(lives, dur);
    });
    chips("bmL", (v) => lives = v); chips("bmD", (v) => dur = v);
    document.getElementById("go").onclick = (e) => { e.target.disabled = true; Object.assign(this, { mode: "bomb", bmLives: lives, bmDur: dur, nQ: 0, time: dur }); this.open(); };
    document.getElementById("back").onclick = () => this.chooseMode();
  };

  Host.bmPlayers = function () { return (this.bmRoster || []).map((k) => this.players.get(k)).filter((p) => p && p.bm); };
  Host.bmAlive = function () { return this.bmPlayers().filter((p) => p.bm.alive); };
  Host.bmHolderOf = function (p) { return (this.bmBombs || []).find((b) => b.holder === p.key); };

  Host.bmStart = function () {
    if (this.onlinePlayers().length < 3) { toast("⚠️ Bom Waktu butuh minimal 3 pemain online."); return this.lobby(); }
    this.deck = buildDeck(this.src);
    if (!this.deck.length) { toast("⚠️ Tidak ada soal valid untuk sumber ini. Pilih sumber soal lain."); return this.lobby(); }
    for (const p of this.players.values()) if (!p.online) this.players.delete(p.key);
    const ps = [...this.players.values()];
    ps.forEach((p) => { p.score = 0; p.streak = 0; p.bm = newBm(this.bmLives, this.deck.length); });
    this.bmRoster = ps.map((p) => p.key); this.bmBombs = []; this.bmOutN = 0; this.bmBid = 0; this.bmFeedL = []; this.bmNextSpawn = 0;
    Music.start("quiz");
    try { this.peer.broadcast({ t: "bmready", lives: this.bmLives, dur: this.bmDur, live: 0 }); } catch {}
    this.phase = "bintro";
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:20px">
        <div class="kicker">💣 Bom Waktu · ${ps.length} pemain · ${this.bmLives} nyawa · ${this.bmDur / 60} menit</div>
        <div class="title-pill">Siap-siap, bom akan muncul!</div>
        <div class="card" style="max-width:760px;width:100%">${rulesHtml(this.bmLives, this.bmDur)}</div>
        <div class="big-emoji" id="cd" style="font-size:64px">💣</div>
      </div>
      <div class="host-actions"><button class="btn green" id="nextBtn">Nyalakan sumbu 🔥</button></div>`);
    Sfx.go();
    const btn = document.getElementById("nextBtn");
    btn.onclick = () => {
      if (this.phase !== "bintro") return; // anti klik ganda
      btn.disabled = true; this.phase = "bcount";
      const cd = document.getElementById("cd"); let n = 3; cd.style.fontSize = "120px"; cd.textContent = n; Sfx.tickLow();
      try { this.peer.broadcast({ t: "bmcd", n: 3 }); } catch {}
      const id = setInterval(() => { n--; if (n > 0) { cd.textContent = n; Sfx.tickLow(); } else { clearInterval(id); this.bmGo(); } }, 1000);
    };
    this.autoNext("bmintro", 20);
  };

  Host.bmGo = function () {
    if (this.phase !== "bcount") return;
    this.phase = "bomb"; this.dcUpdate && this.dcUpdate();
    this.bmEnd = Date.now() + this.bmDur * 1000;
    render(`
      <div class="bm-host">
        <div class="bm-arena" id="bmArena"></div>
        <aside class="cs-side bm-side">
          <div class="timer" id="bmTl">${this.bmDur}</div>
          <div class="bm-count" id="bmCnt"></div>
          <b>📣 Kejadian</b><div id="bmFeed" class="cs-feed"></div>
          <button class="btn white" id="bmStop">⏹ Akhiri sekarang</button>
        </aside>
      </div>
      <div class="q-progress">💣 Bom Waktu · PIN ${this.pin}</div>`);
    document.getElementById("bmStop").onclick = () => { if (confirm("Akhiri permainan sekarang?")) this.bmFinish(); };
    Sfx.go();
    this.bmSpawnAll();
    for (const p of this.bmPlayers()) this.bmFeedQ(p);
    this.bmDraw();
    let last = 0, lastL = -1;
    clearInterval(this._bmTick);
    this._bmTick = setInterval(() => {
      if (this.phase !== "bomb") { clearInterval(this._bmTick); return; }
      const t = Date.now();
      if (document.getElementById("dcWait")) { // jeda koneksi: semua waktu ikut berhenti
        const d = t - (this._bmLast || t); this.bmEnd += d; this.bmBombs.forEach((b) => { b.fuseEnd += d; if (b.pickUntil) b.pickUntil += d; }); this._bmLast = t; return;
      }
      this._bmLast = t;
      this.bmStep(t);
      if (this.phase !== "bomb") return;
      if (t - last >= 500) { last = t; this.bmSync(t); }
      const tl = Math.max(0, Math.ceil((this.bmEnd - t) / 1000));
      if (tl !== lastL) { lastL = tl; const el = document.getElementById("bmTl"); if (el) { el.textContent = tl; el.classList.toggle("low", tl <= 10); } }
      if (t >= this.bmEnd || this.bmAlive().length <= 1) this.bmFinish();
    }, 100);
  };

  // Logika tiap 100 ms: sumbu, batas memilih, pemegang offline, bom baru
  Host.bmStep = function (now) {
    for (const b of this.bmBombs.slice()) {
      const h = this.players.get(b.holder);
      if (!h || !h.bm || !h.bm.alive) { this.bmBombs.splice(this.bmBombs.indexOf(b), 1); continue; }
      if (now >= b.fuseEnd) { this.bmBoom(b, h); continue; }
      if (b.pickUntil && now >= b.pickUntil) this.bmPass(b, null);
      else if (!h.online && !b.pickUntil) this.bmPass(b, null, true); // pemegang keluar → bom dilempar acak
    }
    const need = nBombs(this.bmAlive().length);
    if (this.bmBombs.length < need && now >= this.bmNextSpawn) this.bmSpawn();
    this.bmFlushDraw && this.bmFlushDraw();
  };
  Host.bmSpawnAll = function () { const n = nBombs(this.bmAlive().length); for (let i = 0; i < n; i++) this.bmSpawn(); };
  Host.bmSpawn = function () {
    const free = this.bmAlive().filter((p) => p.online && !this.bmHolderOf(p));
    if (!free.length) return;
    const h = free[Math.floor(Math.random() * free.length)];
    const b = { id: ++this.bmBid, holder: h.key, from: null, fuseEnd: Date.now() + rnd(FUSE[0], FUSE[1]) * 1000, fuseLen: 0, pickUntil: 0, born: Date.now() };
    b.fuseLen = b.fuseEnd - b.born;
    this.bmBombs.push(b);
    h.bm.shieldUntil = 0;
    this.bmLog(`💣 Bom muncul di tangan <b>${esc(h.name)}</b>!`);
    this.bmFeedQ(h); this.bmDirty = true;
  };
  // tingkat panas sumbu (0–3) — ditampilkan tanpa membocorkan detik pastinya
  const heat = (b, now) => { const r = (b.fuseEnd - now) / b.fuseLen; return r > 0.6 ? 1 : r > 0.3 ? 2 : 3; };

  // Kirim soal yang sesuai peran: pemegang bom = soal bom, lainnya = soal perisai
  Host.bmFeedQ = function (p, same = false) {
    if (this.phase !== "bomb" || !p.bm || !p.bm.alive || !p.online) return;
    const c = p.bm, now = Date.now(), b = this.bmHolderOf(p);
    if (b && b.pickUntil) return; // sedang memilih target
    const kind = b ? "b" : "s";
    if (kind === "s" && now < c.shieldUntil) return; // perisai masih aktif
    if (now < c.waitUntil) { clearTimeout(c._t); c._t = setTimeout(() => this.bmFeedQ(p), c.waitUntil - now + 20); return; }
    if (same && c.kind === kind && !c.lock) return; // soal yang sama masih terbuka
    c.qi++; c.qid++; c.kind = kind; c.lock = false; c.qAt = now;
    const q = this.deck[c.qi % this.deck.length];
    if (C.recap) C.recap.log(this, q);
    const from = b && b.from ? (this.players.get(b.from) || {}).name : "";
    this.send(p, { t: "bmq", id: c.qid, kind, q: q.q, a: q.a, rd: READ_MS, from, heat: b ? heat(b, now) : 0 });
  };

  Host.bmMsg = function (p, m) {
    if (!p || !p.bm || this.phase !== "bomb") return;
    const c = p.bm, now = Date.now();
    if (now - c.inWin > 1000) { c.inWin = now; c.inN = 0; }
    if (++c.inN > IN_RATE || !c.alive) return;
    if (m.t === "bmto") {
      const b = this.bmHolderOf(p);
      if (!b || !b.pickUntil || b.id !== m.bid) return;
      const tgt = this.players.get(String(m.k || ""));
      return this.bmPass(b, tgt);
    }
    if (m.t !== "bmans" || m.id !== c.qid || c.lock || now < c.waitUntil) return;
    const q = this.deck[c.qi % this.deck.length], ch = Math.floor(Number(m.choice));
    if (!(ch >= 0 && ch < q.a.length)) return;
    if (now - c.qAt < READ_MS - 150) { this.send(p, { t: "bmqe" }); return; }
    c.lock = true;
    const ok = ch === q.c, b = this.bmHolderOf(p);
    if (C.recap) C.recap.ans(this, p, q, ch);
    if (ok) c.ok++; else c.bad++;
    if (c.kind === "b" && b) {
      if (ok) {
        const list = this.bmTargets(b, p);
        if (!list.length) { this.send(p, { t: "bmqr", ok, kind: "b", right: q.a[q.c], none: 1 }); c.waitUntil = now + 600; return this.bmFeedQ(p); }
        b.pickUntil = now + PICK_MS; b.fastPts = Math.round(PTS.fast * Math.max(0, 1 - (now - c.qAt) / 10000));
        this.send(p, { t: "bmqr", ok, kind: "b", right: q.a[q.c] });
        this.send(p, { t: "bmpick", bid: b.id, ms: PICK_MS, list: list.map((x) => [x.key, x.name, x.av, x.bm.lives]) });
      } else {
        c.waitUntil = now + WRONG_MS;
        this.send(p, { t: "bmqr", ok, kind: "b", right: q.a[q.c], lock: WRONG_MS });
        this.bmFeedQ(p);
      }
    } else if (c.kind === "s" && !b) {
      if (ok) { c.shieldUntil = now + SHIELD_MS; c.shields++; p.score += PTS.shield; this.bmDirty = true; }
      else c.waitUntil = now + SHIELD_CD;
      this.send(p, { t: "bmqr", ok, kind: "s", right: q.a[q.c], shield: ok ? SHIELD_MS : 0, lock: ok ? 0 : SHIELD_CD, pts: ok ? PTS.shield : 0 });
      clearTimeout(c._t); c._t = setTimeout(() => this.bmFeedQ(p), (ok ? SHIELD_MS : SHIELD_CD) + 50);
    } else this.bmFeedQ(p); // peran berubah saat menjawab (mis. baru dilempari bom)
  };

  // Target sah: hidup, online, tidak pegang bom, tidak berperisai, bukan pelempar sebelumnya
  Host.bmTargets = function (b, holder) {
    const now = Date.now();
    const base = this.bmAlive().filter((x) => x !== holder && x.online && !this.bmHolderOf(x));
    let l = base.filter((x) => now >= x.bm.shieldUntil && x.key !== b.from);
    if (!l.length) l = base.filter((x) => now >= x.bm.shieldUntil);
    if (!l.length) l = base.filter((x) => x.key !== b.from);
    if (!l.length) l = base;
    return l;
  };
  Host.bmPass = function (b, tgt, auto = false) {
    const h = this.players.get(b.holder); if (!h) return;
    const list = this.bmTargets(b, h);
    if (!tgt || !list.includes(tgt)) tgt = list[Math.floor(Math.random() * list.length)];
    if (!tgt) { b.pickUntil = 0; return this.bmFeedQ(h); }
    const picked = !!b.pickUntil && !auto;
    if (picked) { h.bm.passes++; h.score += PTS.pass + (b.fastPts || 0); }
    b.from = h.key; b.holder = tgt.key; b.pickUntil = 0; b.fastPts = 0;
    tgt.bm.shieldUntil = 0;
    this.send(h, { t: "bmsent", to: tgt.name, pts: picked ? PTS.pass : 0 });
    this.bmLog(`🔁 <b>${esc(h.name)}</b> melempar bom ke <b>${esc(tgt.name)}</b>`);
    Sfx.tick && Sfx.tick();
    h.bm.waitUntil = Date.now() + 400; this.bmFeedQ(h); this.bmFeedQ(tgt);
    this.bmDirty = true;
  };
  Host.bmBoom = function (b, h) {
    this.bmBombs.splice(this.bmBombs.indexOf(b), 1);
    const c = h.bm; c.lives--; c.booms++; c.lock = true; c.qid++;
    if (c.lives <= 0) { c.alive = false; c.out = ++this.bmOutN; c.outAt = Date.now(); }
    this.bmLog(c.alive ? `💥 BOOM! <b>${esc(h.name)}</b> kehilangan 1 nyawa (${c.lives} tersisa)` : `💀 <b>${esc(h.name)}</b> tersingkir!`);
    try { this.peer.broadcast({ t: "bmx", n: h.name, k: h.key, lives: c.lives, out: c.alive ? 0 : 1 }); } catch {}
    Sfx.wrong && Sfx.wrong(); Sfx.gong && Sfx.gong();
    const el = document.querySelector(`.bm-tile[data-k="${CSS.escape(h.key)}"]`); if (el) { el.classList.remove("boom"); void el.offsetWidth; el.classList.add("boom"); }
    this.bmNextSpawn = Date.now() + RESPAWN_MS;
    const ri = c.qid; setTimeout(() => { if (h.bm && h.bm.qid === ri) { h.bm.waitUntil = 0; this.bmFeedQ(h); } }, RESPAWN_MS - 500);
    this.bmDirty = true;
  };

  Host.bmDraw = function () {
    const ar = document.getElementById("bmArena"); if (!ar) return;
    const now = Date.now(), ps = this.bmPlayers();
    ar.className = `bm-arena${ps.length > 16 ? " crowd" : ""}${ps.length > 32 ? " huge" : ""}`;
    ar.innerHTML = ps.map((p) => {
      const b = this.bmHolderOf(p), sh = p.bm.alive && now < p.bm.shieldUntil;
      return `<div class="bm-tile${b ? " hold h" + heat(b, now) : ""}${sh ? " shield" : ""}${p.bm.alive ? "" : " out"}${p.online ? "" : " off"}" data-k="${esc(p.key)}">
        <div class="bm-av">${avHtml(p.av)}${b ? `<span class="bm-bomb">💣</span>` : ""}${sh ? `<span class="bm-sh">🛡️</span>` : ""}</div>
        <b>${esc(p.name)}</b><small>${p.bm.alive ? hearts(p.bm.lives, this.bmLives) : "💀 tersingkir"}</small>${b && b.pickUntil ? `<i class="bm-aim">🎯 memilih…</i>` : ""}</div>`;
    }).join("");
    const al = this.bmAlive().length, cnt = document.getElementById("bmCnt");
    if (cnt) cnt.innerHTML = `<span>🧍 <b>${al}</b> bertahan</span><span>💣 <b>${this.bmBombs.length}</b> bom</span>`;
  };
  Host.bmFlushDraw = function () { if (this.bmDirty) { this.bmDirty = false; this.bmDraw(); } };
  Host.bmLog = function (html) {
    this.bmFeedL.unshift(html); this.bmFeedL.length = Math.min(this.bmFeedL.length, 7);
    const f = document.getElementById("bmFeed"); if (f) f.innerHTML = this.bmFeedL.map((x) => `<div>${x}</div>`).join("");
  };
  Host.bmSync = function (now) {
    this.bmDraw(); // panas sumbu & perisai berubah seiring waktu
    const tl = Math.max(0, Math.ceil((this.bmEnd - now) / 1000)), al = this.bmAlive();
    const holders = this.bmBombs.map((b) => (this.players.get(b.holder) || {}).name).filter(Boolean);
    for (const p of this.bmPlayers()) {
      if (!p.online) continue;
      const b = this.bmHolderOf(p);
      this.send(p, { t: "bmst", tl, al: al.length, n: this.bmRoster.length, hs: holders, lives: p.bm.lives, max: this.bmLives, alive: p.bm.alive ? 1 : 0,
        hold: b ? 1 : 0, heat: b ? heat(b, now) : 0, sh: Math.max(0, p.bm.shieldUntil - now), sc: Math.round(p.score) });
    }
  };

  Host.bmJoin = function (p) {
    if (!this.bmRoster) return;
    if (!["bintro", "bcount", "bomb"].includes(this.phase)) return;
    if (!p.bm) { p.score = p.score || 0; p.bm = newBm(this.bmLives, this.deck.length); }
    if (!this.bmRoster.includes(p.key)) this.bmRoster.push(p.key);
    this.send(p, { t: "bmready", lives: this.bmLives, dur: this.bmDur, live: this.phase === "bomb" ? 1 : 0 });
    if (this.phase === "bomb") { p.bm.lock = true; p.bm.kind = ""; this.bmFeedQ(p); const b = this.bmHolderOf(p); if (b && b.pickUntil) b.pickUntil = Date.now(); this.bmDirty = true; }
  };

  Host.bmRank = function () {
    return this.bmPlayers().sort((a, b) => (b.bm.alive - a.bm.alive) || (b.bm.lives - a.bm.lives) || (b.bm.out - a.bm.out) || (b.score - a.score));
  };
  Host.bmFinish = function () {
    if (this.phase === "end") return;
    this.phase = "end"; clearInterval(this._bmTick); Music.stop(); this.dcUpdate && this.dcUpdate();
    for (const p of this.bmPlayers()) clearTimeout(p.bm._t);
    const rk = this.bmRank();
    const row = (p, i) => ({ r: i + 1, n: p.name, s: Math.round(p.score), lives: p.bm.lives, alive: p.bm.alive, passes: p.bm.passes, booms: p.bm.booms, shields: p.bm.shields,
      acc: p.bm.ok + p.bm.bad ? Math.round((p.bm.ok / (p.bm.ok + p.bm.bad)) * 100) : 0 });
    const rows = rk.map(row);
    rk.forEach((p, i) => this.send(p, { t: "end", mode: "bomb", rank: i + 1, n: rk.length, me: rows[i], top: rows.slice(0, 3), max: this.bmLives }));
    const top = rk.slice(0, 3);
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="title-pill">🏆 Penyintas Bom Waktu</div>
        <div class="dg-podium">${[1, 0, 2].map((i) => top[i] ? `<div class="dg-pod p${i + 1}"><div class="big-emoji" style="font-size:56px">${avHtml(top[i].av, "lg")}</div><div class="dg-pn">${MEDAL[i]} <b>${esc(top[i].name)}</b></div><small>${rows[i].alive ? hearts(rows[i].lives, this.bmLives) : "💀"} · 🔁 ${rows[i].passes} lempar</small><div class="dg-step"></div></div>` : "").join("")}</div>
        <table class="st" style="max-width:860px;width:100%"><thead><tr><th>#</th><th>Pemain</th><th>Nyawa</th><th>Poin</th><th>🔁 Lempar</th><th>💥 Meledak</th><th>🛡️ Perisai</th><th>🎯 Akurasi</th></tr></thead>
        <tbody>${rk.map((p, i) => `<tr><td>${i + 1}</td><td class="nm">${avHtml(p.av)} ${esc(p.name)}</td><td>${rows[i].alive ? hearts(rows[i].lives, this.bmLives) : "💀"}</td><td>${rows[i].s}</td><td>${rows[i].passes}</td><td>${rows[i].booms}</td><td>${rows[i].shields}</td><td>${rows[i].acc}%</td></tr>`).join("")}</tbody></table>
        <div class="row"><button class="btn green" id="againBtn">🔁 Main lagi</button><button class="btn ghost" id="homeBtn">Selesai</button></div>
      </div>`);
    setTimeout(() => { Sfx.fanfare(); confetti(4500); }, 600);
    setTimeout(() => { if (this.phase === "end") Music.start("end"); }, 3000);
    document.getElementById("againBtn").onclick = () => {
      for (const p of this.players.values()) { this.send(p, { t: "lobby" }); p.bm = null; }
      [...this.players.values()].filter((p) => !p.online).forEach((p) => this.players.delete(p.key));
      this.bmRoster = null; this.bmBombs = []; this.deck = []; this.lobby();
    };
    document.getElementById("homeBtn").onclick = () => {
      if (!confirm("Tutup room ini? Semua pemain akan terputus.")) return;
      try { this.peer.destroy(); } catch {}
      this.players.clear(); location.href = location.pathname;
    };
  };

  C.modes.bomb = {
    name: "Bom Waktu",
    start() { return this.bmStart(); },
    join(p) { return this.bmJoin(p); },
    msgs: ["bmans", "bmto"],
    msg(p, m) { return this.bmMsg(p, m); },
    label() { return `💣 Bom Waktu · ${this.bmLives} nyawa · ${this.bmDur / 60} menit · minimal 3 pemain`; },
  };

  const origChoose = Host.chooseMode;
  if (origChoose) Host.chooseMode = function () {
    origChoose.call(this);
    const modes = document.querySelector(".modes"); if (!modes) return;
    modes.insertAdjacentHTML("beforeend", `<button class="mode-card bomb" id="mBomb">
      <span class="mode-tag">BARU</span>
      <span class="mode-ico">💣</span><b>Bom Waktu</b>
      <small>Bom berpindah tangan! Jawab benar untuk melempar bom ke teman sebelum sumbu rahasianya habis. Jawab soal perisai agar kebal.</small>
    </button>`);
    document.getElementById("mBomb").onclick = () => { Sfx.tick(); this.bmSetup(); };
  };

  // =========================================================
  //  PLAYER (HP)
  // =========================================================
  const origM = Player.mOnMsg;
  Player.mOnMsg = function (m) {
    if (this.bmOnMsg(m)) return true;
    return origM ? origM.call(this, m) : false;
  };
  Player.bmOnMsg = function (m) {
    switch (m.t) {
      case "bmready":
        this.mode = "bomb"; this.bm = { lives: m.lives, max: m.lives, alive: 1, hold: 0, sc: 0 };
        if (m.live) { this.bmGame(); return true; }
        render(`<div class="p-top"><span>💣 Bom Waktu</span><span>${hearts(m.lives, m.lives)}</span></div>
          <div class="p-board"><div class="big-emoji">💣</div>
            <h2 style="text-align:center;margin:4px 0">Jangan sampai bom <span class="hl">meledak di tanganmu!</span></h2>
            ${rulesHtml(m.lives, m.dur)}
            <p class="foot" style="text-align:center" id="bmWait">Tunggu host menyalakan sumbu…</p></div>
          <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name)}</span><span class="score-tag">💯 0</span></div>`);
        Sfx.go(); return true;
      case "bmcd": { if (this.mode !== "bomb") return true; const w = document.getElementById("bmWait"); if (w) w.innerHTML = `<b style="font-size:48px">🔥 ${m.n}…</b>`; return true; }
      case "bmq":
        if (this.mode !== "bomb" || !this.bm) return true;
        if (!document.getElementById("bmQ")) this.bmGame();
        this.bm.hold = m.kind === "b" ? 1 : 0; if (m.kind === "b") { this.bm.heat = m.heat; this.bm.sh = 0; }
        this.bmBar(); this.bmQ(m); return true;
      case "bmqe": { if (this.mode !== "bomb") return true; toast("📖 Baca soalnya dulu, jangan asal tebak!"); const box = document.getElementById("bmQ"); if (box && box._reset) box._reset(); return true; }
      case "bmqr": if (this.mode === "bomb") this.bmQr(m); return true;
      case "bmpick": if (this.mode === "bomb") this.bmPick(m); return true;
      case "bmsent": {
        if (this.mode !== "bomb") return true;
        this.bm.hold = 0; this.bmBar();
        const box = document.getElementById("bmQ"); if (box) box.innerHTML = `<div class="cs-qr ok">🔁 Bom dilempar ke <b>${esc(m.to)}</b>!${m.pts ? ` +${m.pts}` : ""}</div>`;
        Sfx.correct(); return true;
      }
      case "bmst":
        if (this.mode !== "bomb" || !this.bm) return true;
        Object.assign(this.bm, { tl: m.tl, al: m.al, n: m.n, hs: m.hs, lives: m.lives, max: m.max, alive: m.alive, hold: m.hold, heat: m.heat, sh: m.sh, sc: m.sc });
        if (!document.getElementById("bmQ")) this.bmGame();
        this.bmBar(); return true;
      case "bmx":
        if (this.mode !== "bomb") return true;
        if (m.n === this.name && this.bm) {
          this.bm.hold = 0; this.bm.lives = m.lives; this.bm.alive = m.out ? 0 : 1; this.bmBar();
          const box = document.getElementById("bmQ");
          if (box) box.innerHTML = `<div class="cs-qr bad bm-boom">💥 BOOM!<br><small>${m.out ? "Nyawamu habis — kamu tersingkir. Tetap tonton sampai akhir ya!" : `Kamu kehilangan 1 nyawa. Sisa ${hearts(m.lives, this.bm.max)}`}</small></div>`;
          document.body.classList.remove("bm-shake"); void document.body.offsetWidth; document.body.classList.add("bm-shake");
          try { navigator.vibrate && navigator.vibrate([300, 100, 300]); } catch {}
          Sfx.wrong();
        } else toast(m.out ? `💀 ${m.n} tersingkir!` : `💥 Bom meledak di tangan ${m.n}!`);
        return true;
      case "end": if (m.mode !== "bomb") return false; this.bmEndScr(m); return true;
      case "lobby": if (this.mode === "bomb") { this.mode = "classic"; this.bm = null; document.body.classList.remove("bm-hot"); } return false;
    }
    return false;
  };
  Player.bmGame = function () {
    render(`<div class="p-top"><span id="bmLv">❤️</span><span id="bmTl">⏱ …</span><span id="bmSc">💯 ${(this.bm && this.bm.sc) || 0}</span></div>
      <div class="bm-status" id="bmStat"></div>
      <div class="cs-q bm-q" id="bmQ"><p class="muted">Menunggu soal…</p></div>`);
    this.bmBar();
  };
  Player.bmBar = function () {
    const r = this.bm; if (!r) return;
    const lv = document.getElementById("bmLv"); if (!lv) return;
    lv.textContent = r.alive ? hearts(r.lives, r.max) : "💀";
    if (r.tl != null) { const t = document.getElementById("bmTl"); t.textContent = `⏱ ${r.tl}`; t.classList.toggle("low", r.tl <= 10); }
    document.getElementById("bmSc").textContent = `💯 ${r.sc || 0}`;
    const st = document.getElementById("bmStat");
    const H = ["", "🔥", "🔥🔥", "🔥🔥🔥"];
    st.className = `bm-status${r.hold ? " hold h" + (r.heat || 1) : ""}${r.sh > 0 ? " shield" : ""}${r.alive ? "" : " out"}`;
    st.innerHTML = !r.alive ? `💀 Kamu tersingkir · 🧍 ${r.al || "?"} pemain bertahan`
      : r.hold ? `<b>💣 BOM DI TANGANMU!</b><small>Sumbu: ${H[r.heat || 1]} — jawab benar lalu lempar!</small>`
      : r.sh > 0 ? `<b>🛡️ Perisai aktif ${Math.ceil(r.sh / 1000)} dtk</b><small>Kamu kebal dilempari bom</small>`
      : `<b>😰 Awas, kamu bisa dilempari bom!</b><small>Jawab soal perisai agar kebal${r.hs && r.hs.length ? ` · 💣 di tangan: ${r.hs.map(esc).join(", ")}` : ""}</small>`;
    document.body.classList.toggle("bm-hot", !!r.hold);
  };
  Player.bmQ = function (m) {
    const box = document.getElementById("bmQ"); if (!box) return;
    box.innerHTML = `<div class="bm-qk ${m.kind === "b" ? "b" : "s"}">${m.kind === "b" ? `💣 Soal BOM${m.from ? ` · dilempar oleh <b>${esc(m.from)}</b>` : ""}` : "🛡️ Soal perisai"}</div>
      <div class="cs-qt">${esc(m.q)}</div>${answerButtons({ a: m.a }, { clickable: true, cls: "p-answers cs-ans" })}`;
    let sent = false; const openAt = Date.now() + (m.rd || 0);
    const bs = box.querySelectorAll(".ans");
    box._reset = () => { sent = false; bs.forEach((x) => { x.classList.remove("picked"); x.classList.toggle("dim", Date.now() < openAt); }); };
    if (m.rd) { bs.forEach((b) => b.classList.add("dim")); setTimeout(() => { if (!sent) bs.forEach((b) => b.classList.remove("dim")); }, m.rd); }
    bs.forEach((b) => b.onclick = () => {
      if (sent || Date.now() < openAt) return; sent = true; Sfx.tick();
      b.classList.add("picked"); bs.forEach((x) => { if (x !== b) x.classList.add("dim"); });
      this.conn.send({ t: "bmans", id: m.id, choice: +b.dataset.i });
    });
    if (m.kind === "b") { Sfx.go && Sfx.go(); try { navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch {} }
  };
  Player.bmQr = function (m) {
    const box = document.getElementById("bmQ"); if (!box) return;
    if (m.ok && m.kind === "b") { box.innerHTML = m.none ? `<div class="cs-qr">✅ Benar, tapi belum ada target. Jawab lagi!</div>` : `<div class="cs-qr ok">✅ Benar! Pilih target…</div>`; Sfx.correct(); return; }
    if (m.ok) { this.bm.sh = m.shield; this.bmBar(); box.innerHTML = `<div class="cs-qr ok">🛡️ Perisai aktif ${m.shield / 1000} detik! +${m.pts}</div>`; Sfx.correct(); return; }
    box.innerHTML = `<div class="cs-qr bad">❌ Salah — tunggu <b>${m.lock / 1000}</b> detik<br><small>Jawaban: ${esc(m.right)}</small></div>`; Sfx.wrong();
    try { navigator.vibrate && navigator.vibrate([80, 40, 80]); } catch {}
  };
  Player.bmPick = function (m) {
    const box = document.getElementById("bmQ"); if (!box) return;
    box.innerHTML = `<div class="bm-pick"><div class="bm-pick-h"><b>🎯 Lempar bom ke siapa?</b><span>⏱ <i id="bmPt">${m.ms / 1000}</i></span></div><div class="bm-plist">${m.list.map((x) => `<button class="bm-pb" data-k="${esc(x[0])}">${avHtml(x[2])}<span>${esc(x[1])}</span><small>${"❤️".repeat(Math.max(0, x[3]))}</small></button>`).join("")}</div>
      <small class="muted">Tidak memilih = dilempar acak.</small></div>`;
    let s = m.ms / 1000, done = false;
    const id = setInterval(() => { s--; const el = document.getElementById("bmPt"); if (!el || s <= 0 || done) return clearInterval(id); el.textContent = s; }, 1000);
    box.querySelectorAll(".bm-pb").forEach((b) => b.onclick = () => {
      if (done) return; done = true; Sfx.tick();
      box.querySelectorAll(".bm-pb").forEach((x) => x.disabled = true); b.classList.add("on");
      this.conn.send({ t: "bmto", bid: m.bid, k: b.dataset.k });
    });
  };
  Player.bmEndScr = function (m) {
    this._ended = true; document.body.classList.remove("bm-hot");
    const r = m.me || {};
    render(`<div class="center" style="justify-content:flex-start;padding-top:18px">
      <div class="big-emoji">${m.rank <= 3 ? MEDAL[m.rank - 1] : r.alive ? "🧍" : "💀"}</div>
      <div class="title-pill">Peringkat ${m.rank}/${m.n}</div>
      <div class="points-pill">💯 ${r.s} poin</div>
      <div class="cs-stats"><span>${r.alive ? hearts(r.lives, m.max) : "💀 tersingkir"}</span><span>🔁 ${r.passes} lempar</span><span>💥 ${r.booms} meledak</span><span>🛡️ ${r.shields} perisai</span><span>🎯 ${r.acc}%</span></div>
      <div class="sq-mvps">${(m.top || []).map((x) => `<span>${MEDAL[x.r - 1]} <b>${esc(x.n)}</b> · ${x.alive ? "❤️".repeat(x.lives) : "💀"}</span>`).join("")}</div>
      <p class="foot">Terima kasih sudah ikut Bom Waktu! 💣</p></div>`);
    if (m.rank <= 3) { Sfx.fanfare(); confetti(3000); }
  };
})();
