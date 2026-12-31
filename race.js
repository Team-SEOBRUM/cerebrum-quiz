/* Cerebrum Quiz — mode "🏎️ Balap Kilat" (tanpa menunggu).
 * Tiap peserta punya aliran soalnya sendiri: jawab benar = mobil maju, langsung dapat soal berikutnya.
 * Salah = mesin mogok sebentar. Siapa cepat & tepat paling dulu menyentuh garis finis.
 * Host = wasit: posisi, poin dan urutan finis dihitung di host (HP tidak bisa memalsukan).
 */
(() => {
  "use strict";
  const C = window.CQ;
  if (!C) return;
  const { Host, Player, render, esc, avHtml, Sfx, Music, toast, confetti, answerButtons, shuffle } = C;

  const READ_MS = 800;       // jawaban sebelum 0,8 detik ditolak (anti tebak asal)
  const STALL_MS = 2000;     // salah = mesin mogok 2 detik
  const NEXT_OK_MS = 350;    // jeda singkat setelah benar
  const NITRO_EVERY = 3;     // 3 benar beruntun = nitro (+1 langkah ekstra)
  const AFTER_FIRST = 30;    // setelah juara 1 finis, sisa waktu maks 30 detik
  const IN_RATE = 6;         // maks pesan jawaban per detik per pemain
  const FIN_PTS = [500, 300, 200, 150, 100];
  const MEDAL = ["🥇", "🥈", "🥉"];

  const rulesHtml = (target) => `<ul class="rules rc-rules">
    <li>🏎️ Semua pemain balapan <b>bersamaan tanpa menunggu</b>: tiap orang dapat soalnya sendiri.</li>
    <li>✅ Jawab <b>benar</b> = mobil maju 1 langkah & soal berikutnya langsung muncul. ${NITRO_EVERY}× benar beruntun = 🔥 <b>NITRO</b> +1 langkah.</li>
    <li>❌ Jawab <b>salah</b> = 🛠️ mesin mogok ${STALL_MS / 1000} detik. Jadi jangan asal tebak!</li>
    <li>🏁 Pertama mencapai <b>${target} langkah</b> = juara. Setelah juara 1 finis, sisa waktu maksimal ${AFTER_FIRST} detik.</li>
    <li>💯 Poin: benar +100 (+bonus cepat ≤50), bonus finis 🥇500 · 🥈300 · 🥉200.</li>
  </ul>`;

  function buildDeck(src) {
    let pool = window.QUESTIONS || [];
    if (src && src.pool) pool = src.pool;
    else if (src && window.APP_BANK && src.types) pool = window.APP_BANK.q.filter((q) => src.types.includes(q.cat));
    pool = C.safeDeck(pool, "race");
    const opts = (q) => { if (q.a.length < 4) return { ...q }; const o = shuffle(q.a.map((_, i) => i)); return { ...q, a: o.map((i) => q.a[i]), c: o.indexOf(q.c) }; };
    return shuffle(pool).map(opts);
  }
  const hue = (i) => (i * 47) % 360;
  const newRc = (n) => ({ pos: 0, ok: 0, bad: 0, run: 0, nitro: 0, qi: Math.floor(Math.random() * n), qid: 0, qAt: 0, lock: true, stallUntil: 0, fin: 0, finT: 0, inWin: 0, inN: 0, early: 0 });

  // ---------- Lintasan (host) ----------
  function trackHtml(roster) {
    return `<div class="rc-track${roster.length > 12 ? " crowd" : ""}${roster.length > 24 ? " huge" : ""}" id="bkT">${roster.map((r, i) => `
      <div class="rc-lane" data-i="${i}"><span class="rc-nm">${avHtml(r[1])} ${esc(r[0])}</span>
        <div class="rc-road"><div class="rc-car" style="--h:${hue(i)}deg"><span class="rc-body">🏎️</span><span class="rc-fx"></span></div><span class="rc-flag">🏁</span></div>
        <b class="rc-pos">0</b></div>`).join("")}</div>`;
  }
  function trackUpdate(d, target) {
    document.querySelectorAll("#bkT .rc-lane").forEach((el) => {
      const i = +el.dataset.i, v = d[i]; if (!v) return;
      const car = el.querySelector(".rc-car");
      car.style.left = `${Math.min(100, (v.pos / target) * 100) * 0.92}%`;
      car.classList.toggle("stall", !!v.st); car.classList.toggle("nitro", !!v.ni); el.classList.toggle("fin", !!v.fin); el.classList.toggle("off", !!v.off);
      el.querySelector(".rc-pos").textContent = v.fin ? (MEDAL[v.fin - 1] || `#${v.fin}`) : `${v.pos}/${target}`;
    });
  }

  // =========================================================
  //  HOST
  // =========================================================
  Host.bkSetup = function () {
    const go = () => this.bkSettings();
    if (this.pickSource) this.pickSource("🏎️ Balap Kilat", go, () => this.chooseMode()); else go();
  };
  Host.bkSettings = function () {
    let target = 15, dur = 180;
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="kicker">🏎️ Balap Kilat</div>
        <h1 class="logo" style="font-size:clamp(28px,4vw,46px)">Jawab benar, <span class="hl">mobil langsung melaju!</span></h1>
        <div class="card" style="max-width:760px;width:100%">
          <b>📜 Aturan</b><div id="bkRules">${rulesHtml(target)}</div>
          <b>Panjang lintasan</b>
          <div class="chips" id="tg">${[10, 15, 20, 30].map((c) => `<button class="chip${c === target ? " on" : ""}" data-v="${c}">${c} langkah</button>`).join("")}</div>
          <b>Batas waktu</b>
          <div class="chips" id="du">${[120, 180, 300].map((s) => `<button class="chip${s === dur ? " on" : ""}" data-v="${s}">${s / 60} menit</button>`).join("")}</div>
          <p class="muted" style="margin:0">👥 Minimal 2 pemain, bisa puluhan pemain sekaligus.<br>📚 Soal: <b>${this.src ? esc(this.src.label) : "Soal bawaan (Product Knowledge, UTBK, CPNS, SEO)"}</b></p>
          <button class="btn green" id="go">Buat Room →</button>
        </div>
        <button class="btn ghost" id="back">← Pilih mode lain</button>
      </div>`);
    const chips = (id, set) => document.querySelectorAll(`#${id} .chip`).forEach((b) => b.onclick = () => {
      document.querySelectorAll(`#${id} .chip`).forEach((x) => x.classList.remove("on")); b.classList.add("on"); set(+b.dataset.v); Sfx.tick();
    });
    chips("tg", (v) => { target = v; document.getElementById("bkRules").innerHTML = rulesHtml(v); }); chips("du", (v) => dur = v);
    document.getElementById("go").onclick = (e) => { e.target.disabled = true; this.mode = "race"; this.bkTarget = target; this.bkDur = dur; this.nQ = 0; this.time = dur; this.open(); };
    document.getElementById("back").onclick = () => this.chooseMode();
  };

  Host.bkRosterList = function () { return this.bkRoster.map((k) => { const p = this.players.get(k); return [p ? p.name : "?", p ? p.av : null]; }); };
  Host.bkReady = function (p, live) {
    this.send(p, { t: "getready", mode: "race", live, target: this.bkTarget, dur: this.bkDur, me: this.bkRoster.indexOf(p.key), n: this.bkRoster.length });
  };

  Host.bkStart = function () {
    if (this.onlinePlayers().length < 2) { toast("⚠️ Balap Kilat butuh minimal 2 pemain online."); return this.lobby(); }
    this.deck = buildDeck(this.src);
    if (!this.deck.length) { toast("⚠️ Tidak ada soal valid untuk sumber ini. Pilih sumber soal lain."); return this.lobby(); }
    for (const p of this.players.values()) if (!p.online) this.players.delete(p.key);
    const ps = [...this.players.values()];
    ps.forEach((p) => { p.score = 0; p.streak = 0; p.bk = newRc(this.deck.length); });
    this.bkRoster = ps.map((p) => p.key); this.bkFinN = 0; this.bkFirstAt = 0;
    Music.start("quiz");
    ps.forEach((p) => this.bkReady(p, false));
    this.phase = "intro";
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:20px">
        <div class="kicker">🏎️ Balap Kilat · ${this.bkTarget} langkah · ${this.bkDur / 60} menit</div>
        <div class="title-pill">Mobil di garis start!</div>
        <div class="card rc-introtrack" style="max-width:980px;width:100%">${trackHtml(this.bkRosterList())}</div>
        <div class="card" style="max-width:760px;width:100%">${rulesHtml(this.bkTarget)}</div>
        <div class="big-emoji" id="cd" style="font-size:44px">🚦</div>
      </div>
      <div class="host-actions"><button class="btn green" id="nextBtn">Mulai balapan 🏁</button></div>`);
    Sfx.go();
    const btn = document.getElementById("nextBtn");
    btn.onclick = () => {
      if (this.phase !== "intro") return; // anti klik ganda
      btn.disabled = true; this.phase = "countdown";
      const cd = document.getElementById("cd"); let n = 3; cd.style.fontSize = "120px"; cd.textContent = n; Sfx.tickLow();
      try { this.peer.broadcast({ t: "rcd", n: 3 }); } catch {}
      const id = setInterval(() => { n--; if (n > 0) { cd.textContent = n; Sfx.tickLow(); } else { clearInterval(id); this.bkGo(); } }, 1000);
    };
    this.autoNext("rcintro", 15);
  };

  Host.bkGo = function () {
    if (this.phase !== "countdown") return;
    this.phase = "race"; this.dcUpdate && this.dcUpdate();
    const now = Date.now();
    this.bkEnd = now + this.bkDur * 1000;
    render(`
      <div class="rc-host">
        <div class="rc-main">${trackHtml(this.bkRosterList())}</div>
        <aside class="cs-side rc-side">
          <div class="timer" id="bkTl">${this.bkDur}</div>
          <b>🏆 Klasemen</b><div id="bkLb" class="cs-lb"></div>
          <b>📣 Kejadian</b><div id="bkFeed" class="cs-feed"></div>
          <button class="btn white" id="bkStop">⏹ Akhiri sekarang</button>
        </aside>
      </div>
      <div class="q-progress">🏎️ Balap Kilat · ${this.bkTarget} langkah · PIN ${this.pin}</div>`);
    this.bkFeed = [];
    document.getElementById("bkStop").onclick = () => { if (confirm("Akhiri balapan sekarang?")) this.bkFinish(); };
    Sfx.go();
    for (const p of this.players.values()) if (p.bk) this.bkAsk(p);
    let last = 0, lastL = -1;
    clearInterval(this._rcTick);
    this._rcTick = setInterval(() => {
      if (this.phase !== "race") { clearInterval(this._rcTick); return; }
      const t = Date.now();
      if (document.getElementById("dcWait")) { this.bkEnd += t - (this._rcLast || t); this._rcLast = t; return; }
      this._rcLast = t;
      if (t - last >= 400) { last = t; this.bkSync(t); }
      const tl = Math.max(0, Math.ceil((this.bkEnd - t) / 1000));
      if (tl !== lastL) { lastL = tl; const el = document.getElementById("bkTl"); if (el) { el.textContent = tl; el.classList.toggle("low", tl <= 10); } if (tl <= 5 && tl > 0) Sfx.countdownTick && Sfx.countdownTick(tl); }
      const racers = this.bkRoster.map((k) => this.players.get(k)).filter((p) => p && p.bk && p.online);
      if (t >= this.bkEnd || (racers.length && racers.every((p) => p.bk.fin))) this.bkFinish();
    }, 100);
  };

  Host.bkData = function (now) {
    return this.bkRoster.map((k) => { const p = this.players.get(k), c = p && p.bk; if (!c) return { pos: 0, off: 1 };
      return { pos: c.pos, st: now < c.stallUntil ? 1 : 0, ni: now < (c.nitroUntil || 0) ? 1 : 0, fin: c.fin, off: p.online ? 0 : 1 }; });
  };
  Host.bkRank = function () {
    return this.bkRoster.map((k) => this.players.get(k)).filter((p) => p && p.bk)
      .sort((a, b) => (a.bk.fin || 1e9) - (b.bk.fin || 1e9) || b.bk.pos - a.bk.pos || b.score - a.score || a.bk.bad - b.bk.bad);
  };
  Host.bkSync = function (now) {
    const d = this.bkData(now);
    trackUpdate(d, this.bkTarget);
    const rk = this.bkRank(), tl = Math.max(0, Math.ceil((this.bkEnd - now) / 1000));
    const lb = document.getElementById("bkLb");
    if (lb) lb.innerHTML = rk.slice(0, 10).map((p, i) => `<div><span>${MEDAL[i] || i + 1 + "."} ${esc(p.name)}</span><b>${p.bk.fin ? "🏁" : p.bk.pos}</b></div>`).join("");
    const top = rk.slice(0, 3).map((p) => [p.name, p.bk.pos, p.bk.fin]);
    rk.forEach((p, i) => { if (p.online) this.send(p, { t: "rpos", pos: p.bk.pos, rank: i + 1, n: rk.length, tl, top, sc: Math.round(p.score), st: now < p.bk.stallUntil ? 1 : 0 }); });
  };
  Host.bkLog = function (html) {
    this.bkFeed.unshift(html); this.bkFeed.length = Math.min(this.bkFeed.length, 6);
    const f = document.getElementById("bkFeed"); if (f) f.innerHTML = this.bkFeed.map((x) => `<div>${x}</div>`).join("");
  };

  Host.bkAsk = function (p, same = false) {
    if (this.phase !== "race" || !p.bk || !p.online || p.bk.fin) return;
    const c = p.bk;
    if (!same || c.lock) { c.qi++; c.qid++; }
    c.lock = false; c.qAt = Date.now();
    const q = this.deck[c.qi % this.deck.length];
    if (C.recap) C.recap.log(this, q);
    this.send(p, { t: "rq", id: c.qid, q: q.q, a: q.a, rd: READ_MS, pos: c.pos, target: this.bkTarget });
  };

  Host.bkMsg = function (p, m) {
    if (!p || !p.bk || this.phase !== "race" || m.t !== "rans") return;
    const c = p.bk, now = Date.now();
    if (now - c.inWin > 1000) { c.inWin = now; c.inN = 0; }
    if (++c.inN > IN_RATE) return;                 // banjir pesan diabaikan
    if (c.fin || m.id !== c.qid || c.lock) return; // soal lama / sudah dijawab
    if (now < c.stallUntil) return;                // masih mogok
    const q = this.deck[c.qi % this.deck.length], ch = Math.floor(Number(m.choice));
    if (!(ch >= 0 && ch < q.a.length)) return;
    if (now - c.qAt < READ_MS - 150) { c.early++; this.send(p, { t: "rqe" }); return; }
    c.lock = true;
    const ok = ch === q.c, el = (now - c.qAt) / 1000;
    if (C.recap) C.recap.ans(this, p, q, ch);
    let step = 0, nitro = false, pts = 0;
    if (ok) {
      c.ok++; c.run++; step = 1;
      if (c.run % NITRO_EVERY === 0) { step++; nitro = true; c.nitro++; c.nitroUntil = now + 1200; }
      pts = 100 + Math.round(50 * Math.max(0, 1 - el / 10));
      c.pos = Math.min(this.bkTarget, c.pos + step); p.score += pts;
    } else { c.bad++; c.run = 0; c.stallUntil = now + STALL_MS; }
    let fin = 0;
    if (c.pos >= this.bkTarget && !c.fin) {
      fin = c.fin = ++this.bkFinN; c.finT = now; p.score += FIN_PTS[fin - 1] || 50;
      this.bkLog(`🏁 <b>${esc(p.name)}</b> finis ${MEDAL[fin - 1] || "#" + fin}!`);
      try { this.peer.broadcast({ t: "rev", fin, n: p.name }); } catch {}
      Sfx.fanfare();
      if (fin === 1) { this.bkFirstAt = now; this.bkEnd = Math.min(this.bkEnd, now + AFTER_FIRST * 1000); }
    } else if (nitro) this.bkLog(`🔥 <b>${esc(p.name)}</b> NITRO!`);
    this.send(p, { t: "rqr", ok, right: q.a[q.c], pos: c.pos, run: c.run, nitro, pts, stall: ok ? 0 : STALL_MS, fin, sc: Math.round(p.score) });
    if (!fin) setTimeout(() => this.bkAsk(p), ok ? NEXT_OK_MS : STALL_MS);
  };

  Host.bkJoin = function (p) {
    if (!this.bkRoster) return;
    if (!p.bk) { p.score = p.score || 0; p.bk = newRc(this.deck.length); }
    if (!this.bkRoster.includes(p.key)) {
      this.bkRoster.push(p.key);
      if (this.phase === "race") { const m = document.querySelector(".rc-main"); if (m) m.innerHTML = trackHtml(this.bkRosterList()); }
    }
    this.bkReady(p, this.phase === "race");
    if (this.phase === "race") this.bkAsk(p, true);
  };

  Host.bkFinish = function () {
    if (this.phase === "end") return;
    this.phase = "end"; clearInterval(this._rcTick); Music.stop(); this.dcUpdate && this.dcUpdate();
    const rk = this.bkRank();
    const row = (p, i) => ({ r: i + 1, n: p.name, s: Math.round(p.score), pos: p.bk.pos, fin: p.bk.fin, ok: p.bk.ok, bad: p.bk.bad, ni: p.bk.nitro,
      acc: p.bk.ok + p.bk.bad ? Math.round((p.bk.ok / (p.bk.ok + p.bk.bad)) * 100) : 0 });
    const rows = rk.map(row);
    rk.forEach((p, i) => this.send(p, { t: "end", mode: "race", rank: i + 1, n: rk.length, me: rows[i], top: rows.slice(0, 3), target: this.bkTarget }));
    const top = rk.slice(0, 3);
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="title-pill">🏆 Juara Balap Kilat</div>
        <div class="dg-podium">${[1, 0, 2].map((i) => top[i] ? `<div class="dg-pod p${i + 1}"><div class="big-emoji" style="font-size:56px">${avHtml(top[i].av, "lg")}</div><div class="dg-pn">${MEDAL[i]} <b>${esc(top[i].name)}</b></div><small>${rows[i].fin ? "🏁 finis" : `📍 ${rows[i].pos}/${this.bkTarget}`} · ✅ ${rows[i].ok} · 🎯 ${rows[i].acc}%</small><div class="dg-step"></div></div>` : "").join("")}</div>
        <table class="st" style="max-width:820px;width:100%"><thead><tr><th>#</th><th>Pemain</th><th>Posisi</th><th>Poin</th><th>✅ Benar</th><th>❌ Salah</th><th>🎯 Akurasi</th><th>🔥 Nitro</th></tr></thead>
        <tbody>${rk.map((p, i) => `<tr><td>${i + 1}</td><td class="nm">${avHtml(p.av)} ${esc(p.name)}</td><td>${rows[i].fin ? "🏁 " + (MEDAL[rows[i].fin - 1] || "#" + rows[i].fin) : rows[i].pos + "/" + this.bkTarget}</td><td>${rows[i].s}</td><td>${rows[i].ok}</td><td>${rows[i].bad}</td><td>${rows[i].acc}%</td><td>${rows[i].ni}</td></tr>`).join("")}</tbody></table>
        <div class="row">
          <button class="btn green" id="againBtn">🔁 Main lagi</button>
          <button class="btn ghost" id="homeBtn">Selesai</button>
        </div>
      </div>`);
    setTimeout(() => { Sfx.fanfare(); confetti(4500); }, 600);
    setTimeout(() => { if (this.phase === "end") Music.start("end"); }, 3000);
    document.getElementById("againBtn").onclick = () => {
      for (const p of this.players.values()) { this.send(p, { t: "lobby" }); p.bk = null; }
      [...this.players.values()].filter((p) => !p.online).forEach((p) => this.players.delete(p.key));
      this.bkRoster = null; this.deck = []; this.lobby();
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
    modes.insertAdjacentHTML("beforeend", `<button class="mode-card race" id="mRace">
      <span class="mode-tag">BARU</span>
      <span class="mode-ico">🏎️</span><b>Balap Kilat</b>
      <small>Tanpa menunggu! Tiap pemain dapat soal sendiri: benar = mobil maju & soal berikutnya langsung muncul, salah = mogok 2 detik.</small>
    </button>`);
    document.getElementById("mRace").onclick = () => { Sfx.tick(); this.bkSetup(); };
  };

  // =========================================================
  //  PLAYER (HP)
  // =========================================================
  const origM = Player.mOnMsg;
  Player.mOnMsg = function (m) {
    if (this.bkOnMsg(m)) return true;
    return origM ? origM.call(this, m) : false;
  };
  Player.bkOnMsg = function (m) {
    switch (m.t) {
      case "getready":
        if (m.mode !== "race") { if (this.mode === "race") this.mode = "classic"; return false; }
        this.mode = "race"; this.bk = { target: m.target, pos: 0, rank: 0, n: m.n, sc: 0 };
        if (m.live) { this.bkGame(); return true; }
        render(`<div class="p-top"><span>🏎️ Balap Kilat</span><span>${m.target} langkah</span></div>
          <div class="p-board">
            <div class="big-emoji">🏎️</div>
            <h2 style="text-align:center;margin:4px 0">Mobilmu siap di <span class="hl">garis start!</span></h2>
            ${rulesHtml(m.target)}
            <p class="foot" style="text-align:center" id="bkWait">Tunggu host memulai…</p>
          </div>
          <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name)}</span><span class="score-tag">💯 0</span></div>`);
        Sfx.go(); return true;
      case "rcd": {
        if (this.mode !== "race") return true;
        const w = document.getElementById("bkWait"); if (w) w.innerHTML = `<b style="font-size:48px">🚦 ${m.n}…</b>`;
        return true;
      }
      case "rq":
        if (this.mode !== "race" || !this.bk) return true;
        if (!document.getElementById("bkQ")) this.bkGame();
        this.bk.pos = m.pos; this.bkBar(); this.bkQ(m); return true;
      case "rqe": {
        if (this.mode !== "race") return true;
        toast("📖 Baca soalnya dulu, jangan asal tebak!");
        const box = document.getElementById("bkQ"); if (box && box._reset) box._reset();
        return true;
      }
      case "rqr": if (this.mode === "race") this.bkQr(m); return true;
      case "rpos":
        if (this.mode !== "race" || !this.bk) return true;
        Object.assign(this.bk, { pos: m.pos, rank: m.rank, n: m.n, sc: m.sc, tl: m.tl, top: m.top }); this.bkBar(); return true;
      case "rev":
        if (this.mode === "race" && m.n !== this.name && m.fin <= 3) toast(`🏁 ${m.n} finis ${MEDAL[m.fin - 1]}!`);
        return true;
      case "end":
        if (m.mode !== "race") return false;
        this.bkEndScr(m); return true;
      case "lobby":
        if (this.mode === "race") { this.mode = "classic"; this.bk = null; }
        return false;
    }
    return false;
  };
  Player.bkGame = function () {
    render(`<div class="p-top"><span>🏎️ <b id="bkRank">–</b></span><span id="bkTl">⏱ …</span><span id="bkSc">💯 ${this.bk.sc || 0}</span></div>
      <div class="rc-mini"><div class="rc-mroad"><div class="rc-mcar" id="bkCar">🏎️</div><span class="rc-mflag">🏁</span></div>
        <div class="rc-mtxt"><span id="bkPos">0/${this.bk.target}</span><span id="bkTop"></span></div></div>
      <div class="cs-q rc-q" id="bkQ"><p class="muted">Soal sedang dikirim…</p></div>`);
    this.bkBar();
  };
  Player.bkBar = function () {
    const r = this.bk; if (!r) return;
    const car = document.getElementById("bkCar"); if (!car) return;
    car.style.left = `${Math.min(100, (r.pos / r.target) * 100) * 0.88}%`;
    document.getElementById("bkPos").textContent = `📍 ${r.pos}/${r.target} langkah`;
    if (r.rank) document.getElementById("bkRank").textContent = `#${r.rank}/${r.n}`;
    if (r.tl != null) { const t = document.getElementById("bkTl"); t.textContent = `⏱ ${r.tl}`; t.classList.toggle("low", r.tl <= 10); }
    document.getElementById("bkSc").textContent = `💯 ${r.sc || 0}`;
    if (r.top) document.getElementById("bkTop").textContent = r.top.map((x, i) => `${MEDAL[i]} ${x[0]} ${x[2] ? "🏁" : x[1]}`).join(" · ");
  };
  Player.bkQ = function (m) {
    const box = document.getElementById("bkQ"); if (!box) return;
    box.innerHTML = `<div class="cs-qt">${esc(m.q)}</div>${answerButtons({ a: m.a }, { clickable: true, cls: "p-answers cs-ans" })}`;
    let sent = false; const openAt = Date.now() + (m.rd || 0);
    const bs = box.querySelectorAll(".ans");
    box._reset = () => { sent = false; bs.forEach((x) => { x.classList.remove("picked"); x.classList.toggle("dim", Date.now() < openAt); }); };
    if (m.rd) { bs.forEach((b) => b.classList.add("dim")); setTimeout(() => { if (!sent) bs.forEach((b) => b.classList.remove("dim")); }, m.rd); }
    bs.forEach((b) => b.onclick = () => {
      if (sent || Date.now() < openAt) return; sent = true; Sfx.tick();
      b.classList.add("picked"); bs.forEach((x) => { if (x !== b) x.classList.add("dim"); });
      this.conn.send({ t: "rans", id: m.id, choice: +b.dataset.i });
    });
  };
  Player.bkQr = function (m) {
    if (!this.bk) return;
    this.bk.pos = m.pos; this.bk.sc = m.sc; this.bkBar();
    const car = document.getElementById("bkCar");
    if (car) { car.classList.remove("go", "stall"); void car.offsetWidth; car.classList.add(m.ok ? "go" : "stall"); }
    const box = document.getElementById("bkQ"); if (!box) return;
    if (m.fin) {
      box.innerHTML = `<div class="cs-qr ok rc-fin">🏁 FINIS ${MEDAL[m.fin - 1] || "#" + m.fin}!<br><small>Tunggu pemain lain menyelesaikan balapan…</small></div>`;
      Sfx.fanfare(); confetti(2500); return;
    }
    if (m.ok) { box.innerHTML = `<div class="cs-qr ok">✅ +${m.pts} · maju ${m.nitro ? "2 langkah 🔥 NITRO!" : "1 langkah"}</div>`; Sfx.correct(); }
    else {
      box.innerHTML = `<div class="cs-qr bad">❌ Salah — 🛠️ mesin mogok <b id="bkStall">${m.stall / 1000}</b> detik<br><small>Jawaban: ${esc(m.right)}</small></div>`; Sfx.wrong();
      let s = m.stall / 1000; const id = setInterval(() => { s--; const el = document.getElementById("bkStall"); if (!el || s <= 0) return clearInterval(id); el.textContent = s; }, 1000);
    }
    try { navigator.vibrate && navigator.vibrate(m.ok ? 25 : [80, 40, 80]); } catch {}
  };
  Player.bkEndScr = function (m) {
    this._ended = true;
    const r = m.me || {};
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:18px">
        <div class="big-emoji">${m.rank <= 3 ? MEDAL[m.rank - 1] : "🏎️"}</div>
        <div class="title-pill">Peringkat ${m.rank}/${m.n}</div>
        <div class="points-pill">💯 ${r.s} poin</div>
        <div class="cs-stats"><span>${r.fin ? "🏁 Finis" : `📍 ${r.pos}/${m.target}`}</span><span>✅ ${r.ok} benar</span><span>❌ ${r.bad} salah</span><span>🎯 ${r.acc}%</span><span>🔥 ${r.ni} nitro</span></div>
        <div class="sq-mvps">${(m.top || []).map((x) => `<span>${MEDAL[x.r - 1]} <b>${esc(x.n)}</b> · ${x.s}</span>`).join("")}</div>
        <p class="foot">Terima kasih sudah ikut Balap Kilat! 🙌</p>
      </div>`);
    if (m.rank <= 3) { Sfx.fanfare(); confetti(3000); }
  };
})();
