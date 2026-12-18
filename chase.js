/* Cerebrum Quiz — mode "🏃 Kejar-Kejaran" (real-time).
 * Peserta menggerakkan karakternya dengan joystick di HP. Pemburu mengejar, pelari kabur.
 * Tersentuh pemburu = peran bertukar. Sambil lari, peserta menjawab soal di HP:
 * benar = energi ⚡ lari kencang, salah = melambat. Host = wasit (posisi dihitung di host).
 */
(() => {
  "use strict";
  const C = window.CQ;
  if (!C) return;
  const { Host, Player, render, esc, avHtml, Sfx, Music, toast, confetti, answerButtons, shuffle, MEDALS } = C;

  // ---------- Konstanta (satuan lapangan: 100 × 62) ----------
  const W = 100, H = 62, R = 2.6, TAGD = 5.2;
  const SP_R = 16, SP_H = 17.5, DASH_X = 1.9, SLOW_X = 0.55;
  const DASH_MS = 1500, SLOW_MS = 2500, SHIELD_MS = 3000, STUN_MS = 2000, GRACE_MS = 2500;
  const SURV = 10, TAG = 150, COIN = 40, Q_OK = 50, MAX_E = 3, N_COIN = 3, MAX_COIN = 8;
  // Fair play / anti-curang
  const NO_TAGBACK_MS = 8000;   // yang baru tertangkap tidak boleh langsung menangkap balik penangkapnya
  const REPEAT_MS = 30000;      // menangkap orang yang sama lagi dalam 30 detik = tanpa poin (anti "titip tangkap")
  const HUNT_PTS = 3;           // pemburu yang aktif mengejar tetap dapat poin/detik
  const AFK_MS = 6000;          // tidak bergerak 6 detik = tidak dapat poin bertahan
  const RAGE_AFTER = 8000, RAGE_MAX = 0.35; // pemburu yang lama tidak menangkap makin cepat (maks +35%)
  const READ_MS = 1200;         // jawaban sebelum 1,2 detik setelah soal muncul ditolak (anti tebak asal)
  const IN_RATE = 15;           // maks pesan gerak per detik per pemain
  const nCoins = (n) => clamp(3 + Math.floor(n / 6), N_COIN, MAX_COIN);
  const OBS = [
    { x: 28, y: 18, r: 5.5, e: "🌳" }, { x: 72, y: 44, r: 5.5, e: "🌳" }, { x: 50, y: 31, r: 4, e: "🪨" },
    { x: 20, y: 47, r: 3.6, e: "📦" }, { x: 80, y: 15, r: 3.6, e: "📦" },
  ];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const F = { H: 1, DASH: 2, SLOW: 4, SHIELD: 8, STUN: 16, OFF: 32, AFK: 64, RAGE: 128 };
  const paused = () => !!document.getElementById("dcWait");
  const num = (v) => (Number.isFinite(+v) ? +v : 0);

  const rulesHtml = () => `<ul class="rules cs-rules">
    <li>🎯 <b>Pemburu</b> (lingkar merah) mengejar, 🏃 <b>pelari</b> (lingkar hijau) kabur. Tersentuh = <b>peran bertukar</b>: yang tertangkap jadi Pemburu (diam ${STUN_MS / 1000} detik dulu), pemburu tadi jadi pelari & kebal ${GRACE_MS / 1000} detik.</li>
    <li>🕹️ Gerak pakai <b>joystick</b> di HP (atau tombol panah / WASD).</li>
    <li>🧠 Jawab soal di HP sambil lari: <b>benar</b> = +1 ⚡ energi (maks ${MAX_E}) & +${Q_OK} poin, <b>salah</b> = 🐌 melambat ${SLOW_MS / 1000} detik. Benar 3× beruntun = 🛡️ perisai ${SHIELD_MS / 1000} detik.</li>
    <li>⚡ Tekan <b>LARI</b> = ngebut ${DASH_MS / 1000} detik (pakai 1 energi).</li>
    <li>💯 Pelari +${SURV} poin/detik selama bertahan · menangkap +${TAG} · ambil ⭐ +${COIN}.</li>
    <li>⚖️ <b>Fair play:</b> tidak boleh langsung tangkap balik (${NO_TAGBACK_MS / 1000} detik) · menangkap orang yang sama lagi dalam ${REPEAT_MS / 1000} detik = 0 poin · diam ${AFK_MS / 1000} detik = poin bertahan berhenti 💤 · pemburu +${HUNT_PTS}/detik saat mengejar & makin cepat 🔥 bila lama tak menangkap · jawab terlalu cepat sebelum membaca ditolak.</li>
    <li>🏆 Poin terbanyak saat waktu habis = juara.</li>
  </ul>`;

  // ---------- Lapangan (dipakai host & HP) ----------
  const pct = (x, y) => `left:${(x / W) * 100}%;top:${(y / H) * 100}%`;
  const fieldHtml = (id) => `<div class="cs-field" id="${id}">${OBS.map((o) => `<div class="cs-ob" style="${pct(o.x, o.y)};width:${(o.r * 200) / W}%">${o.e}</div>`).join("")}</div>`;
  function fieldPlayers(fid, roster, meIdx = -1) {
    const f = document.getElementById(fid); if (!f) return;
    f.querySelectorAll(".cs-p,.cs-coin").forEach((e) => e.remove());
    f.classList.toggle("crowd", roster.length > 14); f.classList.toggle("huge", roster.length > 28);
    f.insertAdjacentHTML("beforeend", roster.map((r, i) => `<div class="cs-p${i === meIdx ? " me" : ""}" data-i="${i}" style="${pct(-20, -20)}"><div class="cs-ring"></div>${avHtml(r[1])}<span class="cs-nm">${i === meIdx ? "KAMU" : esc(r[0])}</span></div>`).join("")
      + Array.from({ length: MAX_COIN }, (_, i) => `<div class="cs-coin" data-c="${i}" style="${pct(-20, -20)}">⭐</div>`).join(""));
  }
  function fieldUpdate(fid, d, coins) {
    const f = document.getElementById(fid); if (!f) return;
    f.querySelectorAll(".cs-p").forEach((el) => {
      const i = +el.dataset.i, b = i * 4; if (b + 2 >= d.length) return;
      const fl = d[b + 2];
      el.style.left = `${(d[b] / 10 / W) * 100}%`; el.style.top = `${(d[b + 1] / 10 / H) * 100}%`;
      el.classList.toggle("h", !!(fl & F.H)); el.classList.toggle("dash", !!(fl & F.DASH)); el.classList.toggle("slow", !!(fl & F.SLOW));
      el.classList.toggle("shield", !!(fl & F.SHIELD)); el.classList.toggle("stun", !!(fl & F.STUN)); el.classList.toggle("off", !!(fl & F.OFF));
      el.classList.toggle("afk", !!(fl & F.AFK)); el.classList.toggle("rage", !!(fl & F.RAGE));
    });
    f.querySelectorAll(".cs-coin").forEach((el) => {
      const i = +el.dataset.c; if (!coins || i * 2 + 1 >= coins.length) { el.style.display = "none"; return; }
      el.style.display = "";
      el.style.left = `${(coins[i * 2] / 10 / W) * 100}%`; el.style.top = `${(coins[i * 2 + 1] / 10 / H) * 100}%`;
    });
  }

  function buildDeck(src) {
    let pool = window.QUESTIONS || [];
    if (src && src.pool) pool = src.pool;
    else if (src && window.APP_BANK && src.types) pool = window.APP_BANK.q.filter((q) => src.types.includes(q.cat));
    pool = C.safeDeck(pool, "chase");
    const opts = (q) => { if (q.a.length < 4) return { ...q }; const o = shuffle(q.a.map((_, i) => i)); return { ...q, a: o.map((i) => q.a[i]), c: o.indexOf(q.c) }; };
    return shuffle(pool).map(opts);
  }
  const freeAt = (x, y, pad = 0) => x > R && x < W - R && y > R && y < H - R && OBS.every((o) => Math.hypot(x - o.x, y - o.y) > o.r + R + pad);
  function spawn(avoid = []) { // titik kosong, sejauh mungkin dari para pemburu
    let best = { x: W / 2, y: 6 }, bd = -1;
    for (let t = 0; t < 40; t++) {
      const x = R + 2 + Math.random() * (W - 2 * R - 4), y = R + 2 + Math.random() * (H - 2 * R - 4);
      if (!freeAt(x, y, 1)) continue;
      const d = avoid.length ? Math.min(...avoid.map((a) => Math.hypot(a.x - x, a.y - y))) : 50;
      if (d > bd) { bd = d; best = { x, y }; }
      if (!avoid.length) break;
    }
    return best;
  }
  const newCs = (role, pos) => ({ role, x: pos.x, y: pos.y, dx: 0, dy: 0, e: 1, dashUntil: 0, slowUntil: 0, shieldUntil: 0, stunUntil: role === "h" ? Date.now() + 1500 : 0, graceUntil: 0, tags: 0, caught: 0, coins: 0, sv: 0, ok: 0, run: 0, qi: 0, qid: 0, qLock: true,
    moveAt: Date.now(), huntSince: Date.now(), noTag: null, victims: {}, qAt: 0, inWin: 0, inN: 0, early: 0 });

  const rage = (c, now) => c.role === "h" ? clamp((now - c.huntSince - RAGE_AFTER) / 1000 * 0.02, 0, RAGE_MAX) : 0;

  // =========================================================
  //  HOST
  // =========================================================
  Host.csSetup = function () {
    const go = () => this.csSettings();
    if (this.pickSource) this.pickSource("🏃 Kejar-Kejaran", go, () => this.chooseMode()); else go();
  };
  Host.csSettings = function () {
    let dur = 90;
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="kicker">🏃 Kejar-Kejaran</div>
        <h1 class="logo" style="font-size:clamp(28px,4vw,46px)">Kabur, kejar, <span class="hl">jawab sambil lari!</span></h1>
        <div class="card" style="max-width:760px;width:100%">
          <b>📜 Aturan</b>${rulesHtml()}
          <b>Lama permainan</b>
          <div class="chips" id="dur">${[60, 90, 120, 180].map((s) => `<button class="chip${s === dur ? " on" : ""}" data-v="${s}">${s >= 120 ? s / 60 + " menit" : s + " detik"}</button>`).join("")}</div>
          <p class="muted" style="margin:0">👥 Minimal 2 pemain. Pemburu otomatis ±1 tiap 4 pemain.<br>📚 Soal: <b>${this.src ? esc(this.src.label) : "Soal bawaan (Product Knowledge, UTBK, CPNS, SEO)"}</b></p>
          <button class="btn green" id="go">Buat Room →</button>
        </div>
        <button class="btn ghost" id="back">← Pilih mode lain</button>
      </div>`);
    document.querySelectorAll("#dur .chip").forEach((b) => b.onclick = () => {
      document.querySelectorAll("#dur .chip").forEach((x) => x.classList.remove("on")); b.classList.add("on"); dur = +b.dataset.v; Sfx.tick();
    });
    document.getElementById("go").onclick = (e) => { e.target.disabled = true; this.mode = "chase"; this.csDur = dur; this.nQ = 0; this.time = dur; this.open(); };
    document.getElementById("back").onclick = () => this.chooseMode();
  };

  Host.csRosterList = function () { return this.csRoster.map((k) => { const p = this.players.get(k); return [p ? p.name : "?", p ? p.av : null]; }); };
  Host.csReady = function (p, live) {
    const i = this.csRoster.indexOf(p.key);
    this.send(p, { t: "getready", mode: "chase", live, dur: this.csDur, role: p.cs.role, roster: this.csRosterList(), me: i, e: p.cs.e });
  };

  Host.csStart = function () {
    if (this.onlinePlayers().length < 2) { toast("⚠️ Kejar-Kejaran butuh minimal 2 pemain online."); return this.lobby(); }
    this.deck = buildDeck(this.src);
    if (!this.deck.length) { toast("⚠️ Tidak ada soal valid untuk sumber ini. Pilih sumber soal lain."); return this.lobby(); }
    for (const p of this.players.values()) if (!p.online) this.players.delete(p.key);
    const ps = shuffle([...this.players.values()]), nh = clamp(Math.round(ps.length / 4), 1, ps.length - 1);
    const hs = [], all = [];
    ps.forEach((p, i) => {
      p.score = 0; p.streak = 0;
      const role = i < nh ? "h" : "r", pos = spawn(role === "r" ? hs.concat(all) : all);
      p.cs = newCs(role, pos); p.cs.qi = Math.floor(Math.random() * this.deck.length);
      if (role === "h") hs.push(pos); all.push(pos);
    });
    this.csRoster = ps.map((p) => p.key);
    this.csCoins = Array.from({ length: nCoins(ps.length) }, () => spawn());
    this.csFeed = [];
    Music.start("quiz");
    ps.forEach((p) => this.csReady(p, false));
    this.phase = "intro";
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:20px">
        <div class="kicker">🏃 Kejar-Kejaran · ${this.csDur} detik</div>
        <div class="title-pill">Peran dibagikan!</div>
        <div class="cs-roles">
          <div><b>🎯 Pemburu</b>${ps.filter((p) => p.cs.role === "h").map((p) => `<span>${avHtml(p.av)} ${esc(p.name)}</span>`).join("")}</div>
          <div><b>🏃 Pelari</b>${ps.filter((p) => p.cs.role === "r").map((p) => `<span>${avHtml(p.av)} ${esc(p.name)}</span>`).join("")}</div>
        </div>
        <div class="card" style="max-width:760px;width:100%">${rulesHtml()}</div>
        <div class="big-emoji" id="cd" style="font-size:44px">🏃</div>
      </div>
      <div class="host-actions"><button class="btn green" id="nextBtn">Mulai Kejar-Kejaran →</button></div>`);
    Sfx.go();
    const btn = document.getElementById("nextBtn");
    btn.onclick = () => {
      btn.disabled = true; this.phase = "countdown";
      const cd = document.getElementById("cd"); let n = 3; cd.style.fontSize = "120px"; cd.textContent = n; Sfx.tickLow();
      const id = setInterval(() => { n--; if (n > 0) { cd.textContent = n; Sfx.tickLow(); } else { clearInterval(id); this.csGo(); } }, 1000);
    };
    this.autoNext("csintro", 15);
  };

  Host.csGo = function () {
    this.phase = "chase"; this.dcUpdate();
    const now = Date.now();
    this.csEnd = now + this.csDur * 1000;
    for (const p of this.players.values()) if (p.cs) { if (p.cs.role === "h") p.cs.stunUntil = now + 1500; p.cs.moveAt = now; p.cs.huntSince = now; this.csAsk(p); }
    render(`
      <div class="cs-host">
        <div class="cs-main">${fieldHtml("csH")}</div>
        <aside class="cs-side">
          <div class="timer" id="csT">${this.csDur}</div>
          <b>🏆 Poin</b><div id="csLb" class="cs-lb"></div>
          <b>📣 Kejadian</b><div id="csFeed" class="cs-feed"></div>
          <button class="btn white" id="csStop">⏹ Akhiri sekarang</button>
        </aside>
      </div>
      <div class="q-progress">🏃 Kejar-Kejaran · PIN ${this.pin}</div>`);
    fieldPlayers("csH", this.csRosterList());
    document.getElementById("csStop").onclick = () => { if (confirm("Akhiri permainan sekarang?")) this.csFinish(); };
    Sfx.go();
    let last = Date.now(), lastSend = 0, lastSide = 0;
    clearInterval(this._csTick);
    this._csTick = setInterval(() => {
      if (this.phase !== "chase") { clearInterval(this._csTick); return; }
      const t = Date.now(), dt = Math.min(0.1, (t - last) / 1000); last = t;
      if (paused()) { this.csEnd += t - (this._csLast || t); this._csLast = t; return; }
      this._csLast = t;
      this.csStep(dt, t);
      if (t - lastSend >= 200) { lastSend = t; this.csSync(t); }
      if (t - lastSide >= 500) { lastSide = t; this.csSide(t); }
      if (t >= this.csEnd) this.csFinish();
    }, 33);
  };

  Host.csStep = function (dt, now) {
    const live = this.csRoster.map((k) => this.players.get(k)).filter((p) => p && p.online && p.cs);
    for (const p of live) {
      const c = p.cs;
      let sp = c.role === "h" ? SP_H * (1 + rage(c, now)) : SP_R;
      if (now < c.stunUntil) sp = 0;
      if (now < c.dashUntil) sp *= DASH_X;
      if (now < c.slowUntil) sp *= SLOW_X;
      c.x = clamp(c.x + c.dx * sp * dt, R, W - R); c.y = clamp(c.y + c.dy * sp * dt, R, H - R);
      for (const o of OBS) { // dorong keluar dari rintangan
        const ddx = c.x - o.x, ddy = c.y - o.y, d = Math.hypot(ddx, ddy) || 0.01, min = o.r + R;
        if (d < min) { c.x = o.x + (ddx / d) * min; c.y = o.y + (ddy / d) * min; }
      }
      const active = now - c.moveAt < AFK_MS;
      if (c.role === "r" && active) { c.sv += dt; p.score += SURV * dt; }
      if (c.role === "h" && active && now >= c.stunUntil) p.score += HUNT_PTS * dt;
      this.csCoins.forEach((k, i) => {
        if (Math.hypot(k.x - c.x, k.y - c.y) < R + 2) {
          p.score += COIN; c.coins++; this.csCoins[i] = spawn([{ x: c.x, y: c.y }]);
          this.send(p, { t: "cev", coin: 1 });
        }
      });
    }
    // tangkap: pemburu menyentuh pelari → peran bertukar
    for (const h of live) {
      if (h.cs.role !== "h" || now < h.cs.stunUntil) continue;
      const blocked = (x) => h.cs.noTag && h.cs.noTag.key === x.key && now < h.cs.noTag.until; // anti tangkap balik
      const r = live.find((x) => x.cs.role === "r" && now >= x.cs.graceUntil && now >= x.cs.shieldUntil && !blocked(x) && Math.hypot(x.cs.x - h.cs.x, x.cs.y - h.cs.y) < TAGD);
      if (!r) continue;
      const repeat = now - (h.cs.victims[r.key] || -1e9) < REPEAT_MS; // anti "titip tangkap" berulang
      h.cs.victims[r.key] = now;
      h.cs.role = "r"; h.cs.graceUntil = now + GRACE_MS; h.cs.tags++; if (!repeat) h.score += TAG; h.cs.noTag = null; h.cs.moveAt = now;
      r.cs.role = "h"; r.cs.stunUntil = now + STUN_MS; r.cs.dashUntil = 0; r.cs.caught++; r.cs.huntSince = now + STUN_MS;
      r.cs.noTag = { key: h.key, until: now + NO_TAGBACK_MS };
      this.csLog(`🎯 <b>${esc(h.name)}</b> menangkap <b>${esc(r.name)}</b>!${repeat ? " <small>(orang yang sama &lt;30 dtk: 0 poin)</small>" : ""}`);
      try { this.peer.broadcast({ t: "cev", a: h.name, b: r.name }); } catch {}
      Sfx.gong();
    }
    // selalu ada pemburu yang online (misal pemburu keluar & dilewati host)
    const on = live.filter((p) => p.cs.role === "h");
    const runners = live.filter((p) => p.cs.role === "r");
    if (!on.length && runners.length >= 2) {
      const p = runners[Math.floor(Math.random() * runners.length)];
      p.cs.role = "h"; p.cs.stunUntil = now + 1500; p.cs.huntSince = now + 1500;
      this.csLog(`🔁 <b>${esc(p.name)}</b> menjadi Pemburu baru`);
      try { this.peer.broadcast({ t: "cev", a: "", b: p.name }); } catch {}
    }
  };

  Host.csSync = function (now) {
    const d = [];
    for (const k of this.csRoster) {
      const p = this.players.get(k), c = p && p.cs;
      if (!c) { d.push(-200, -200, F.OFF, 0); continue; }
      const f = (c.role === "h" ? F.H : 0) | (now < c.dashUntil ? F.DASH : 0) | (now < c.slowUntil ? F.SLOW : 0)
        | (now < c.shieldUntil || now < c.graceUntil ? F.SHIELD : 0) | (now < c.stunUntil ? F.STUN : 0) | (p.online ? 0 : F.OFF)
        | (now - c.moveAt >= AFK_MS ? F.AFK : 0) | (c.role === "h" && rage(c, now) > 0.05 ? F.RAGE : 0);
      d.push(Math.round(c.x * 10), Math.round(c.y * 10), f, Math.floor(p.score));
    }
    const coins = this.csCoins.flatMap((k) => [Math.round(k.x * 10), Math.round(k.y * 10)]);
    const tl = Math.max(0, Math.ceil((this.csEnd - now) / 1000));
    fieldUpdate("csH", d, coins);
    try { this.peer.broadcast({ t: "cpos", d, c: coins, tl }); } catch {}
  };

  Host.csSide = function (now) {
    const tl = Math.max(0, Math.ceil((this.csEnd - now) / 1000));
    const t = document.getElementById("csT"); if (t) { t.textContent = tl; t.classList.toggle("low", tl <= 10); }
    if (tl <= 5 && tl > 0 && tl !== this._csBeep) { this._csBeep = tl; Sfx.countdownTick && Sfx.countdownTick(tl); }
    const lb = document.getElementById("csLb");
    if (lb) lb.innerHTML = this.csRank().slice(0, 8).map((p, i) => `<div class="${p.cs.role === "h" ? "h" : ""}"><span>${i + 1}. ${p.cs.role === "h" ? "🎯" : "🏃"} ${esc(p.name)}</span><b>${Math.floor(p.score)}</b></div>`).join("");
  };
  Host.csLog = function (html) {
    this.csFeed.unshift(html); this.csFeed.length = Math.min(this.csFeed.length, 6);
    const f = document.getElementById("csFeed"); if (f) f.innerHTML = this.csFeed.map((x) => `<div>${x}</div>`).join("");
  };
  Host.csRank = function () { return [...this.players.values()].filter((p) => p.cs).sort((a, b) => b.score - a.score || b.cs.tags - a.cs.tags || a.cs.caught - b.cs.caught); };

  Host.csAsk = function (p, same = false) {
    if (this.phase !== "chase" || !p.cs || !p.online) return;
    const c = p.cs;
    if (!same || c.qLock) { c.qi++; c.qid++; }
    c.qLock = false;
    const q = this.deck[c.qi % this.deck.length];
    if (C.recap) C.recap.log(this, q);
    c.qAt = Date.now();
    this.send(p, { t: "cq", id: c.qid, q: q.q, a: q.a, e: c.e, rd: READ_MS });
  };

  Host.csMsg = function (p, m) {
    if (!p || !p.cs || this.phase !== "chase") return;
    const c = p.cs, now = Date.now();
    if (now - c.inWin > 1000) { c.inWin = now; c.inN = 0; }
    if (++c.inN > IN_RATE) return; // banjir pesan (bot / skrip) diabaikan
    if (m.t === "cin") {
      let x = clamp(num(m.x), -1, 1), y = clamp(num(m.y), -1, 1);
      const l = Math.hypot(x, y);
      if (l < 0.2) { x = 0; y = 0; } else if (l > 1) { x /= l; y /= l; }
      c.dx = x; c.dy = y; if (x || y) c.moveAt = now;
    } else if (m.t === "cdash") {
      if (c.e > 0 && now >= c.dashUntil && now >= c.stunUntil) { c.e--; c.dashUntil = now + DASH_MS; this.send(p, { t: "cme", e: c.e, dash: 1 }); }
      else this.send(p, { t: "cme", e: c.e });
    } else if (m.t === "cans") {
      if (m.id !== c.qid || c.qLock) return;
      const q = this.deck[c.qi % this.deck.length], ch = Math.floor(num(m.choice));
      if (!(ch >= 0 && ch < q.a.length)) return;
      if (now - c.qAt < READ_MS - 150) { c.early++; this.send(p, { t: "cqe" }); return; } // terlalu cepat = belum membaca
      c.qLock = true;
      const ok = ch === q.c;
      if (C.recap) C.recap.ans(this, p, q, ch);
      let shield = false;
      if (ok) {
        c.e = Math.min(MAX_E, c.e + 1); p.score += Q_OK; c.ok++; c.run++;
        if (c.run % 3 === 0) { c.shieldUntil = now + SHIELD_MS; shield = true; }
      } else { c.run = 0; c.slowUntil = now + SLOW_MS; }
      this.send(p, { t: "cqr", ok, right: q.a[q.c], e: c.e, run: c.run, shield });
      setTimeout(() => this.csAsk(p), ok ? 900 : 1800);
    }
  };

  // pemain baru / kembali saat permainan berjalan
  Host.csJoin = function (p) {
    if (!this.csRoster) return;
    if (!p.cs) {
      const hs = this.csRoster.map((k) => this.players.get(k)).filter((x) => x && x.cs && x.cs.role === "h").map((x) => x.cs);
      p.score = p.score || 0; p.cs = newCs("r", spawn(hs)); p.cs.qi = Math.floor(Math.random() * this.deck.length); p.cs.graceUntil = Date.now() + GRACE_MS;
    }
    if (!this.csRoster.includes(p.key)) {
      this.csRoster.push(p.key);
      const list = this.csRosterList();
      while (this.csCoins.length < nCoins(list.length)) this.csCoins.push(spawn());
      fieldPlayers("csH", list);
      for (const x of this.players.values()) if (x !== p && x.online) this.send(x, { t: "croster", roster: list, me: this.csRoster.indexOf(x.key) });
    }
    this.csReady(p, this.phase === "chase");
    if (this.phase === "chase") this.csAsk(p, true);
  };

  Host.csFinish = function () {
    if (this.phase === "end") return;
    this.phase = "end"; clearInterval(this._csTick); Music.stop(); this.dcUpdate();
    const rk = this.csRank();
    const row = (p, i) => ({ r: i + 1, n: p.name, s: Math.floor(p.score), tags: p.cs.tags, caught: p.cs.caught, sv: Math.round(p.cs.sv), ok: p.cs.ok, coins: p.cs.coins });
    const rows = rk.map(row);
    rk.forEach((p, i) => this.send(p, { t: "end", mode: "chase", rank: i + 1, n: rk.length, me: rows[i], top: rows.slice(0, 3) }));
    const top = rk.slice(0, 3);
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="title-pill">🏆 Juara Kejar-Kejaran</div>
        <div class="dg-podium">${[1, 0, 2].map((i) => top[i] ? `<div class="dg-pod p${i + 1}"><div class="big-emoji" style="font-size:56px">${avHtml(top[i].av, "lg")}</div><div class="dg-pn">${MEDALS ? MEDALS[i] : i + 1} <b>${esc(top[i].name)}</b></div><small>💯 ${rows[i].s} · 🎯 ${rows[i].tags} tangkap · ⏱ ${rows[i].sv}s kabur</small><div class="dg-step"></div></div>` : "").join("")}</div>
        <table class="st" style="max-width:760px;width:100%"><thead><tr><th>#</th><th>Pemain</th><th>Poin</th><th>🎯 Tangkap</th><th>😱 Tertangkap</th><th>⏱ Kabur</th><th>✅ Benar</th><th>⭐</th></tr></thead>
        <tbody>${rk.map((p, i) => `<tr><td>${i + 1}</td><td class="nm">${avHtml(p.av)} ${esc(p.name)}</td><td>${rows[i].s}</td><td>${rows[i].tags}</td><td>${rows[i].caught}</td><td>${rows[i].sv}s</td><td>${rows[i].ok}</td><td>${rows[i].coins}</td></tr>`).join("")}</tbody></table>
        <div class="row">
          <button class="btn green" id="againBtn">🔁 Main lagi</button>
          <button class="btn ghost" id="homeBtn">Selesai</button>
        </div>
      </div>`);
    setTimeout(() => { Sfx.fanfare(); confetti(4500); }, 600);
    setTimeout(() => { if (this.phase === "end") Music.start("end"); }, 3000);
    document.getElementById("againBtn").onclick = () => {
      for (const p of this.players.values()) { this.send(p, { t: "lobby" }); p.cs = null; }
      [...this.players.values()].filter((p) => !p.online).forEach((p) => this.players.delete(p.key));
      this.csRoster = null; this.deck = []; this.lobby();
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
    modes.insertAdjacentHTML("beforeend", `<button class="mode-card chase" id="mChase">
      <span class="mode-tag">BARU</span>
      <span class="mode-ico">🏃</span><b>Kejar-Kejaran</b>
      <small>Gerakkan karaktermu pakai joystick HP! Pemburu mengejar, pelari kabur. Jawab benar = energi lari ⚡, salah = melambat 🐌.</small>
    </button>`);
    document.getElementById("mChase").onclick = () => { Sfx.tick(); this.csSetup(); };
  };

  // =========================================================
  //  PLAYER (HP)
  // =========================================================
  const origM = Player.mOnMsg;
  Player.mOnMsg = function (m) {
    if (this.csOnMsg(m)) return true;
    return origM ? origM.call(this, m) : false;
  };
  Player.csStop = function () {
    clearInterval(this._csIn); this._csIn = null;
    if (this._csKey) { window.removeEventListener("keydown", this._csKey); window.removeEventListener("keyup", this._csKey); this._csKey = null; }
  };
  Player.csOnMsg = function (m) {
    switch (m.t) {
      case "getready":
        if (m.mode !== "chase") { if (this.mode === "chase") { this.mode = "classic"; this.csStop(); } return false; }
        this.mode = "chase"; this.cs = { roster: m.roster, me: m.me, role: m.role, e: m.e || 0, score: 0 };
        if (m.live) { this.csGame(); return true; }
        render(`<div class="p-top"><span>🏃 Kejar-Kejaran</span><span>${m.dur} detik</span></div>
          <div class="p-board">
            <div class="big-emoji">${m.role === "h" ? "🎯" : "🏃"}</div>
            <h2 style="text-align:center;margin:4px 0">Kamu mulai sebagai <span class="hl">${m.role === "h" ? "PEMBURU" : "PELARI"}</span></h2>
            ${rulesHtml()}
            <p class="foot" style="text-align:center">Tunggu host memulai…</p>
          </div>
          <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name)}</span><span class="score-tag">💯 0</span></div>`);
        Sfx.go(); return true;
      case "croster":
        if (this.mode !== "chase" || !this.cs) return true;
        this.cs.roster = m.roster; this.cs.me = Number.isInteger(m.me) ? m.me : m.roster.findIndex((r) => r[0] === this.name);
        fieldPlayers("csF", m.roster, this.cs.me); return true;
      case "cq":
        if (this.mode !== "chase" || !this.cs) return true;
        if (!document.getElementById("csF")) this.csGame();
        this.cs.e = m.e; this.csEnergy(); this.csQ(m); return true;
      case "cpos": if (this.mode === "chase") this.csPos(m); return true;
      case "cqe": {
        if (this.mode !== "chase") return true;
        const box = document.getElementById("csQ"); toast("📖 Baca soalnya dulu, jangan asal tebak!");
        if (box) { box.querySelectorAll(".ans").forEach((x) => x.classList.remove("picked", "dim")); box._reset && box._reset(); }
        return true;
      }
      case "cqr": if (this.mode === "chase") this.csQr(m); return true;
      case "cme":
        if (this.mode !== "chase" || !this.cs) return true;
        this.cs.e = m.e; this.csEnergy();
        if (m.dash) { Sfx.go(); try { navigator.vibrate && navigator.vibrate(30); } catch {} }
        return true;
      case "cev": if (this.mode === "chase") this.csEv(m); return true;
      case "end":
        if (m.mode !== "chase") return false;
        this.csStop(); this.csEndScr(m); return true;
      case "lobby":
        if (this.mode === "chase") { this.mode = "classic"; this.csStop(); this.cs = null; }
        return false;
    }
    return false;
  };

  Player.csGame = function () {
    this.csStop();
    render(`<div class="p-top"><span id="csRole">${this.cs.role === "h" ? "🎯 PEMBURU" : "🏃 PELARI"}</span><span id="csTl">⏱ …</span><span id="csSc">💯 0</span></div>
      <div class="cs-wrap">${fieldHtml("csF")}</div>
      <div class="cs-ctl">
        <div class="cs-pad" id="csPad"><div class="cs-knob" id="csKnob"></div></div>
        <div class="cs-msg" id="csMsg">Geser joystick untuk bergerak</div>
        <button class="cs-dash" id="csDash">⚡ LARI<span id="csE"></span></button>
      </div>
      <div class="cs-q" id="csQ"><p class="muted">Soal sedang dikirim…</p></div>`);
    fieldPlayers("csF", this.cs.roster, this.cs.me);
    this.csEnergy();
    const v = { x: 0, y: 0 }, sent = { x: 9, y: 9, t: 0 }, keys = new Set();
    const pad = document.getElementById("csPad"), knob = document.getElementById("csKnob");
    const setV = (x, y) => {
      const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      v.x = Math.round(x * 10) / 10; v.y = Math.round(y * 10) / 10;
      knob.style.transform = `translate(${v.x * 34}px,${v.y * 34}px)`;
    };
    const fromPt = (e) => { const r = pad.getBoundingClientRect(); setV((e.clientX - r.left - r.width / 2) / (r.width / 2.4), (e.clientY - r.top - r.height / 2) / (r.height / 2.4)); };
    let drag = false;
    pad.onpointerdown = (e) => { drag = true; try { pad.setPointerCapture(e.pointerId); } catch {} fromPt(e); };
    pad.onpointermove = (e) => { if (drag) fromPt(e); };
    pad.onpointerup = pad.onpointercancel = () => { drag = false; setV(0, 0); };
    const KM = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
    this._csKey = (e) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (e.key === " " && e.type === "keydown") { e.preventDefault(); document.getElementById("csDash")?.click(); return; }
      if (!KM[k]) return; e.preventDefault();
      e.type === "keydown" ? keys.add(k) : keys.delete(k);
      let x = 0, y = 0; keys.forEach((kk) => { x += KM[kk][0]; y += KM[kk][1]; }); setV(x, y);
    };
    window.addEventListener("keydown", this._csKey); window.addEventListener("keyup", this._csKey);
    let lastDash = 0;
    document.getElementById("csDash").onclick = () => {
      if (Date.now() - lastDash < 400) return; lastDash = Date.now();
      if (!(this.cs.e > 0)) { toast("⚡ Energi habis — jawab soal dengan benar dulu!"); return; }
      this.conn.send({ t: "cdash" });
    };
    // kirim arah hanya saat berubah (+ pengingat tiap 1,5 detik) agar hemat pesan
    this._csIn = setInterval(() => {
      const t = Date.now();
      if (v.x !== sent.x || v.y !== sent.y || t - sent.t > 1500) { sent.x = v.x; sent.y = v.y; sent.t = t; this.conn.send({ t: "cin", x: v.x, y: v.y }); }
    }, 100);
  };

  Player.csEnergy = function () {
    const el = document.getElementById("csE"); if (!el || !this.cs) return;
    el.innerHTML = Array.from({ length: MAX_E }, (_, i) => `<i class="${i < this.cs.e ? "on" : ""}"></i>`).join("");
    document.getElementById("csDash").classList.toggle("empty", !(this.cs.e > 0));
  };

  Player.csQ = function (m) {
    const box = document.getElementById("csQ"); if (!box) return;
    box.innerHTML = `<div class="cs-qt">${esc(m.q)}</div>${answerButtons({ a: m.a }, { clickable: true, cls: "p-answers cs-ans" })}`;
    let sent = false; const openAt = Date.now() + (m.rd || 0);
    box._reset = () => { sent = false; };
    const bs = box.querySelectorAll(".ans");
    if (m.rd) { bs.forEach((b) => b.classList.add("dim")); setTimeout(() => bs.forEach((b) => b.classList.remove("dim")), m.rd); }
    bs.forEach((b) => b.onclick = () => {
      if (sent || Date.now() < openAt) return; sent = true; Sfx.tick();
      b.classList.add("picked"); box.querySelectorAll(".ans").forEach((x) => { if (x !== b) x.classList.add("dim"); });
      this.conn.send({ t: "cans", id: m.id, choice: +b.dataset.i });
    });
  };
  Player.csQr = function (m) {
    if (!this.cs) return;
    this.cs.e = m.e; this.csEnergy();
    const box = document.getElementById("csQ");
    if (box) box.innerHTML = `<div class="cs-qr ${m.ok ? "ok" : "bad"}">${m.ok ? `✅ Benar! +1 ⚡${m.shield ? " · 🛡️ Perisai 3 detik!" : m.run >= 2 ? ` · 🔥 ${m.run}× beruntun` : ""}` : `❌ Salah — 🐌 melambat!<br><small>Jawaban: ${esc(m.right)}</small>`}</div>`;
    m.ok ? Sfx.correct() : Sfx.wrong();
    try { navigator.vibrate && navigator.vibrate(m.ok ? 30 : [80, 40, 80]); } catch {}
  };
  Player.csPos = function (m) {
    if (!this.cs) return;
    if (!document.getElementById("csF")) return;
    fieldUpdate("csF", m.d, m.c);
    const b = this.cs.me * 4;
    if (b >= 0 && b + 3 < m.d.length) {
      const fl = m.d[b + 2], role = fl & F.H ? "h" : "r";
      if (role !== this.cs.role) this.cs.role = role;
      const r = document.getElementById("csRole");
      if (r) { r.textContent = (role === "h" ? "🎯 PEMBURU" : "🏃 PELARI") + (fl & F.STUN ? " 💫" : fl & F.SHIELD ? " 🛡️" : fl & F.DASH ? " ⚡" : fl & F.SLOW ? " 🐌" : ""); r.className = role === "h" ? "cs-rh" : "cs-rr"; }
      const s = document.getElementById("csSc"); if (s) s.textContent = `💯 ${m.d[b + 3]}`;
      const msg = document.getElementById("csMsg");
      if (msg) msg.textContent = fl & F.STUN ? "Bersiap… sebentar lagi mengejar!" : fl & F.AFK ? "💤 Kamu diam — gerak agar poin jalan!" : role === "h" ? (fl & F.RAGE ? "🔥 Makin cepat! Kejar pelari!" : "Kejar & sentuh pelari!") : "Kabur dari lingkar merah!";
    }
    const tl = document.getElementById("csTl"); if (tl) { tl.textContent = `⏱ ${m.tl}`; tl.classList.toggle("low", m.tl <= 10); }
  };
  Player.csEv = function (m) {
    if (m.coin) { Sfx.correct(); toast(`⭐ +${COIN} poin!`); return; }
    if (m.b === this.name && m.a) { toast("😱 Kamu tertangkap! Sekarang kamu PEMBURU — kejar yang lain!"); Sfx.wrong(); try { navigator.vibrate && navigator.vibrate([200, 60, 200]); } catch {} }
    else if (m.a === this.name) { toast(`🎯 Kamu menangkap ${m.b}! +${TAG} — sekarang KABUR!`); Sfx.fanfare(); }
    else if (m.b === this.name) toast("🔁 Kamu jadi Pemburu baru!");
  };
  Player.csEndScr = function (m) {
    this._ended = true;
    const r = m.me || {};
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:18px">
        <div class="big-emoji">${m.rank <= 3 ? ["🥇", "🥈", "🥉"][m.rank - 1] : "🏃"}</div>
        <div class="title-pill">Peringkat ${m.rank}/${m.n}</div>
        <div class="points-pill">💯 ${r.s} poin</div>
        <div class="cs-stats"><span>🎯 ${r.tags} tangkap</span><span>😱 ${r.caught} tertangkap</span><span>⏱ ${r.sv}s kabur</span><span>✅ ${r.ok} benar</span><span>⭐ ${r.coins}</span></div>
        <div class="sq-mvps">${(m.top || []).map((x) => `<span>${["🥇", "🥈", "🥉"][x.r - 1]} <b>${esc(x.n)}</b> · ${x.s}</span>`).join("")}</div>
        <p class="foot">Terima kasih sudah ikut Kejar-Kejaran! 🙌</p>
      </div>`);
    if (m.rank <= 3) { Sfx.fanfare(); confetti(3000); }
  };

  window.CHASE = { W, H, OBS, fieldHtml };
})();
