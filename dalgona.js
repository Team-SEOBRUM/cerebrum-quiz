/* Cerebrum Quiz — mode "🍯 Tantangan Dalgona" (permen gula ukir).
 * Tiap pemain mendapat permen gula bercetak bentuk. Jawaban benar = garis bentuk makin terukir,
 * jawaban salah / tidak menjawab = permen makin retak. 3 retak = permen pecah (ukiran hilang, ganti permen baru).
 */
(() => {
  "use strict";
  const C = window.CQ;
  if (!C) return;
  const { Host, Player, render, esc, avHtml, Sfx, Music, toast, confetti, answerButtons, shuffle, explainOf, explainHtml, readThenCountdown, hostQDecor, fx, MEDALS } = C;

  const SEG = 8;       // bagian garis yang harus diukir sampai permen lepas utuh
  const MAX_CRACK = 3; // retak ke-3 = pecah
  const SHAPES = {
    star: { name: "Bintang", icon: "⭐", d: "M50 14 L59.4 37 L84 38.8 L65.2 54.6 L71.2 78.6 L50 65.4 L28.8 78.6 L34.8 54.6 L16 38.8 L40.6 37 Z" },
    heart: { name: "Hati", icon: "❤️", d: "M50 80 C26 64 16 50 18 37 C20 25 34 19 44 26 C47 28 49 31 50 33 C51 31 53 28 56 26 C66 19 80 25 82 37 C84 50 74 64 50 80 Z" },
    circle: { name: "Lingkaran", icon: "⚪", d: "M50 18 A32 32 0 1 1 49.9 18 Z" },
    triangle: { name: "Segitiga", icon: "🔺", d: "M50 16 L83 76 L17 76 Z" },
    moon: { name: "Bulan", icon: "🌙", d: "M60 16 A34 34 0 1 0 82 66 A27 27 0 1 1 60 16 Z" },
    leaf: { name: "Daun", icon: "🍃", d: "M22 78 C20 46 40 22 80 20 C80 56 58 80 22 78 Z M22 78 L64 36" },
  };
  const SHAPE_KEYS = Object.keys(SHAPES);
  // retakan: garis zig-zag dari tepi permen ke arah tengah
  const CRACKS = [
    "M8 46 L20 49 L27 44 L36 50 L44 47",
    "M70 90 L66 79 L71 71 L64 62 L67 55",
    "M88 30 L78 36 L80 43 L70 46 L63 53 L52 51",
  ];

  // ---------- Gambar permen ----------
  function candyHtml(c, { size = "", anim = "" } = {}) {
    const s = SHAPES[c.sh] || SHAPES.star, cut = Math.max(0, Math.min(SEG, c.cut || 0)), cr = Math.max(0, Math.min(MAX_CRACK, c.cr || 0));
    const done = cut >= SEG;
    return `<div class="dg-candy ${size} ${anim}${done ? " done" : ""}">
      <svg viewBox="0 0 100 100" aria-label="Permen ${s.name}">
        <defs><radialGradient id="dgG" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f6c77a"/><stop offset=".7" stop-color="#d9973f"/><stop offset="1" stop-color="#a8651f"/></radialGradient></defs>
        <g class="dg-disc"><circle cx="50" cy="50" r="46" fill="url(#dgG)"/><circle cx="50" cy="50" r="46" fill="none" stroke="#7a4512" stroke-width="2"/>
          <circle cx="34" cy="30" r="2" fill="#fff3" /><circle cx="66" cy="70" r="1.6" fill="#0002" /><circle cx="72" cy="26" r="1.4" fill="#0002" />
          <path d="${s.d}" fill="none" stroke="#a8651f" stroke-width="2.2" stroke-dasharray="3 2.4" />
          <path d="${s.d}" pathLength="${SEG}" fill="none" stroke="#4a2608" stroke-width="3.6" stroke-linecap="round" stroke-dasharray="${cut} ${SEG}" class="dg-cut"/>
          ${CRACKS.slice(0, cr).map((d, i) => `<path d="${d}" fill="none" stroke="#3a1a04" stroke-width="1.8" stroke-linejoin="round" class="dg-crack c${i}"/>`).join("")}
        </g>
        ${done ? `<path d="${s.d}" fill="#f2b75c" stroke="#4a2608" stroke-width="2" class="dg-pop"/>` : ""}
      </svg></div>`;
  }
  const meterHtml = (c) => `<div class="dg-meter">
    <span title="Ukiran">🪡 ${Math.min(SEG, c.cut || 0)}/${SEG}</span>
    <span class="dg-crk">${Array.from({ length: MAX_CRACK }, (_, i) => `<i class="${i < (c.cr || 0) ? "on" : ""}"></i>`).join("")}</span>
    <span title="Permen utuh">🍯 ${c.done || 0}</span></div>`;

  const rulesHtml = () => `<ul class="rules dg-rules">
    <li>🍯 Setiap pemain dapat <b>permen gula</b> bercetak bentuk (⭐ ❤️ ⚪ 🔺 🌙 🍃). Ukir garisnya sampai bentuknya lepas utuh!</li>
    <li>✅ <b>Benar</b> = garis terukir <b>+1 bagian</b>. ⚡ <b>3 penjawab benar tercepat</b> dapat <b>+1 bagian</b> lagi. Ukir <b>${SEG} bagian</b> = permen utuh 🍯 → dapat permen baru.</li>
    <li>❌ <b>Salah</b> atau tidak menjawab = permen <b>retak 1</b>. Retak ke-${MAX_CRACK} = <b>PECAH</b> 💥: ukiran permen itu hilang, ganti permen baru.</li>
    <li>🔥 <b>Benar 3× beruntun</b> = 1 retakan tertambal (lem gula 🩹).</li>
    <li>🏆 Peringkat: permen utuh terbanyak → ukiran permen sekarang → paling sedikit pecah.</li>
  </ul>`;

  function buildDeck(src, n) {
    let pool = window.QUESTIONS || [];
    if (src && src.pool) pool = src.pool;
    else if (src && window.APP_BANK && src.types) pool = window.APP_BANK.q.filter((q) => src.types.includes(q.cat));
    pool = C.safeDeck(pool, "dalgona");
    const opts = (q) => { if (q.a.length < 4) return { ...q }; const o = shuffle(q.a.map((_, i) => i)); return { ...q, a: o.map((i) => q.a[i]), c: o.indexOf(q.c) }; };
    return shuffle(pool).slice(0, n).map(opts);
  }
  const cOf = (p) => (p.dg = p.dg || { sh: SHAPE_KEYS[Math.floor(Math.random() * SHAPE_KEYS.length)], cut: 0, cr: 0, done: 0, broke: 0, run: 0 });
  const newCandy = (c) => { const left = SHAPE_KEYS.filter((k) => k !== c.sh); c.sh = left[Math.floor(Math.random() * left.length)]; c.cut = 0; c.cr = 0; };

  // =========================================================
  //  HOST
  // =========================================================
  Host.dgSetup = function () {
    const go = () => this.dgSettings();
    if (this.pickSource) this.pickSource("🍯 Tantangan Dalgona", go, () => this.chooseMode()); else go();
  };
  Host.dgSettings = function () {
    let n = 15, t = 15;
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="kicker">🍯 Tantangan Dalgona</div>
        <h1 class="logo" style="font-size:clamp(28px,4vw,46px)">Ukir permenmu, <span class="hl">jangan sampai pecah!</span></h1>
        <div class="dg-row">${SHAPE_KEYS.slice(0, 4).map((k, i) => candyHtml({ sh: k, cut: [3, 8, 5, 1][i], cr: [0, 0, 1, 2][i] }, { size: "md" })).join("")}</div>
        <div class="card" style="max-width:760px;width:100%">
          <b>📜 Aturan</b>${rulesHtml()}
          <b>Jumlah soal</b>
          <div class="chips" id="cnt">${[10, 15, 20, 30].map((c) => `<button class="chip${c === n ? " on" : ""}" data-v="${c}">${c} soal</button>`).join("")}</div>
          <b>Waktu per soal</b>
          <div class="chips" id="tm">${[10, 15, 20].map((s) => `<button class="chip${s === t ? " on" : ""}" data-v="${s}">${s} detik</button>`).join("")}</div>
          <p class="muted" style="margin:0">📚 Soal: <b>${this.src ? esc(this.src.label) : "Soal bawaan (Product Knowledge, UTBK, CPNS, SEO)"}</b></p>
          <button class="btn green" id="go">Buat Room →</button>
        </div>
        <button class="btn ghost" id="back">← Pilih mode lain</button>
      </div>`);
    const chips = (id, set) => document.querySelectorAll(`#${id} .chip`).forEach((b) => b.onclick = () => {
      document.querySelectorAll(`#${id} .chip`).forEach((x) => x.classList.remove("on")); b.classList.add("on"); set(+b.dataset.v); Sfx.tick();
    });
    chips("cnt", (v) => n = v); chips("tm", (v) => t = v);
    document.getElementById("go").onclick = (e) => { e.target.disabled = true; this.mode = "dalgona"; this.time = t; this.nQ = n; this.open(); };
    document.getElementById("back").onclick = () => this.chooseMode();
  };

  const rankOf = (H) => [...H.players.values()].map((p) => ({ p, c: cOf(p) }))
    .sort((a, b) => b.c.done - a.c.done || b.c.cut - a.c.cut || a.c.broke - b.c.broke || a.c.cr - b.c.cr || b.p.score - a.p.score);
  const rowsOf = (H) => rankOf(H).map(({ p, c }, i) => ({ r: i + 1, n: p.name, av: p.av, c: { sh: c.sh, cut: c.cut, cr: c.cr, done: c.done, broke: c.broke } }));

  Host.dgStart = function () {
    const d = buildDeck(this.src, this.nQ);
    this.deck = C.safeDeck(d, "dalgona");
    if (!this.deck.length) { toast("⚠️ Tidak ada soal valid untuk sumber ini. Pilih sumber soal lain."); return this.lobby(); }
    for (const p of this.players.values()) if (!p.online) this.players.delete(p.key);
    for (const p of this.players.values()) { p.score = 0; p.streak = 0; p.dg = null; cOf(p); }
    this.nQ = this.deck.length; this.qi = -1;
    Music.start("quiz");
    this.onlinePlayers().forEach((p) => this.send(p, { t: "getready", mode: "dalgona", total: this.deck.length, c: p.dg }));
    this.phase = "intro";
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:20px">
        <div class="kicker">🍯 Tantangan Dalgona · ${this.deck.length} soal</div>
        <div class="title-pill">Permen dibagikan!</div>
        <div class="dg-grid">${[...this.players.values()].map((p) => `<div class="dg-cell">${candyHtml(p.dg, { size: "sm" })}<span>${avHtml(p.av)} ${esc(p.name)}</span></div>`).join("")}</div>
        <div class="card" style="max-width:760px;width:100%">${rulesHtml()}</div>
        <div class="big-emoji" id="cd" style="font-size:44px">🍯</div>
      </div>
      <div class="host-actions"><button class="btn green" id="nextBtn">Mulai Mengukir →</button></div>`);
    Sfx.go();
    const btn = document.getElementById("nextBtn");
    btn.onclick = () => {
      btn.disabled = true; this.phase = "countdown";
      const cd = document.getElementById("cd"); let n = 3; cd.style.fontSize = "120px"; cd.textContent = n; Sfx.tickLow();
      const id = setInterval(() => { n--; if (n > 0) { cd.textContent = n; Sfx.tickLow(); } else { clearInterval(id); this.dgNext(); } }, 1000);
    };
    this.autoNext("dgintro", 12);
  };

  Host.dgQuestionMsg = function (p) {
    const q = this.deck[this.qi];
    return { t: "question", dg: true, qi: this.qi, total: this.deck.length, q: q.q, a: q.a, time: this.time, read: 0,
      left: Math.max(1, Math.round(this.time - Math.max(0, (Date.now() - this.qStart) / 1000))), c: cOf(p) };
  };

  Host.dgNext = function () {
    this.qi++;
    if (this.qi >= this.deck.length) return this.dgFinish();
    const q = this.deck[this.qi];
    this.phase = "question"; this.answers = new Map(); this.qStart = Date.now(); this.dcUpdate();
    render(`
      <div class="q-head">${esc(q.q)}</div>
      <div class="q-mid">
        <div class="timer" id="timer">${this.time}</div>
        <div class="dg-mini">${rankOf(this).slice(0, 5).map(({ p, c }) => `<div class="dg-cell">${candyHtml(c, { size: "xs" })}<span>${esc(p.name)}</span></div>`).join("")}</div>
        <div class="ans-count"><b id="ansNum">0</b>Jawaban</div>
      </div>
      <div class="answered" id="answered"></div>
      ${answerButtons(q)}
      <div class="q-progress">🍯 Tantangan Dalgona · Soal ${this.qi + 1}/${this.deck.length} · PIN ${this.pin}</div>
      <div class="host-actions"><button class="btn white" id="nextBtn">Lewati ⏭</button></div>`);
    document.getElementById("nextBtn").onclick = () => this.dgReveal();
    hostQDecor && hostQDecor(this.qi, this.qi + 1, this.deck.length, q.q);
    this.drawAnswered();
    this.onlinePlayers().forEach((p) => this.send(p, this.dgQuestionMsg(p)));
    Sfx.go();
    this.stopTimer = readThenCountdown(0, this.time, () => {}, (left) => {
      const t = document.getElementById("timer"); if (!t) return;
      t.textContent = left; t.classList.toggle("low", left <= 5); Sfx.countdownTick(left);
    }, () => this.dgReveal());
  };

  Host.dgReveal = function () {
    if (this.phase !== "question") return;
    this.phase = "reveal"; this.stopTimer && this.stopTimer();
    const q = this.deck[this.qi];
    const okList = [...this.players.values()].filter((p) => { const a = this.answers.get(p.key); return a && a.choice === q.c; })
      .sort((a, b) => this.answers.get(a.key).elapsed - this.answers.get(b.key).elapsed);
    const fast = new Set(okList.slice(0, 3).map((p) => p.key));
    const ev = new Map(); // key -> kejadian untuk animasi
    for (const p of this.players.values()) {
      const c = cOf(p), a = this.answers.get(p.key), ok = !!a && a.choice === q.c, before = { ...c };
      const e = { ok, answered: !!a, add: 0, fast: false, crack: false, broke: false, done: false, patch: false, before };
      if (!p.online && !a) { ev.set(p.key, e); continue; } // pemain terputus tidak dihukum
      if (ok) {
        e.add = 1 + (fast.has(p.key) ? 1 : 0); e.fast = fast.has(p.key);
        c.cut += e.add; c.run = (c.run || 0) + 1; p.score += 100 * e.add;
        if (c.run % 3 === 0 && c.cr > 0) { c.cr--; e.patch = true; }
        if (c.cut >= SEG) { e.done = true; e.doneSh = c.sh; c.done++; p.score += 500; }
      } else {
        c.run = 0; c.cr++; e.crack = true;
        if (c.cr >= MAX_CRACK) { e.broke = true; e.brokeSh = c.sh; c.broke++; }
      }
      e.after = { ...c };
      ev.set(p.key, e);
    }
    // ganti permen setelah selesai / pecah (dicatat dulu agar animasi menampilkan kondisi akhir permen lama)
    for (const p of this.players.values()) { const e = ev.get(p.key); if (e && (e.done || e.broke)) newCandy(p.dg); if (e) e.next = { ...p.dg }; }
    const rows = rowsOf(this);
    const who = this.whoAns(q);
    for (const p of this.players.values()) {
      const e = ev.get(p.key) || {}, me = rows.find((r) => r.n === p.name);
      this.send(p, { t: "dgres", ...e, right: q.a[q.c], exp: explainOf(q), rank: me ? me.r : null, n: rows.length, rows: rows.slice(0, 5), qn: this.qi + 1, nq: this.deck.length });
    }
    const tag = (e) => e.done ? `<b class="dg-tag ok">🍯 UTUH!</b>` : e.broke ? `<b class="dg-tag bad">💥 PECAH</b>` : e.ok ? `<b class="dg-tag ok">🪡 +${e.add}${e.fast ? " ⚡" : ""}${e.patch ? " 🩹" : ""}</b>` : e.crack ? `<b class="dg-tag warn">⚠️ retak</b>` : "";
    render(`
      <div class="q-head">${esc(q.q)}</div>
      <div class="dg-ans">✅ ${esc(q.a[q.c])}</div>
      <div class="dg-grid">${rankOf(this).map(({ p }) => { const e = ev.get(p.key) || {}, show = e.after || p.dg;
        return `<div class="dg-cell${e.ok ? " ok" : e.crack ? " bad" : ""}">${candyHtml(show, { size: "sm", anim: e.broke ? "shatter" : e.done ? "lift" : e.crack ? "shake" : e.ok ? "carve" : "" })}<span>${avHtml(p.av)} ${esc(p.name)}</span>${tag(e)}</div>`; }).join("")}</div>
      ${explainHtml(q.a[q.c], explainOf(q), "host")}
      ${C.whoHtml ? C.whoHtml(who, null, "host") : ""}
      <div class="host-actions"><button class="btn white" id="nextBtn">${this.qi + 1 >= this.deck.length ? "Lihat Juara 🏆" : "Soal berikutnya ▶"}</button></div>`);
    Sfx.gong();
    if ([...ev.values()].some((e) => e.broke)) setTimeout(() => Sfx.wrong(), 500);
    document.getElementById("nextBtn").onclick = () => this.dgNext();
    this.autoNext("dgrev:" + this.qi, 10);
  };

  Host.dgFinish = function () {
    this.phase = "end"; this.stopTimer && this.stopTimer(); Music.stop(); this.dcUpdate();
    const rk = rankOf(this), rows = rowsOf(this);
    for (const p of this.players.values()) { const r = rows.find((x) => x.n === p.name); this.send(p, { t: "end", mode: "dalgona", rank: r ? r.r : null, n: rows.length, c: p.dg, rows: rows.slice(0, 3) }); }
    const top = rk.slice(0, 3);
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="title-pill">🏆 Juara Tantangan Dalgona</div>
        <div class="dg-podium">${[1, 0, 2].map((i) => top[i] ? `<div class="dg-pod p${i + 1}">${candyHtml(top[i].c, { size: "md" })}<div class="dg-pn">${MEDALS ? MEDALS[i] : i + 1} ${avHtml(top[i].p.av)} <b>${esc(top[i].p.name)}</b></div><small>🍯 ${top[i].c.done} utuh · 🪡 ${top[i].c.cut}/${SEG} · 💥 ${top[i].c.broke} pecah</small><div class="dg-step"></div></div>` : "").join("")}</div>
        <table class="st" style="max-width:760px;width:100%"><tbody>${rk.map(({ p, c }, i) => `<tr><td>${i + 1}</td><td class="nm">${avHtml(p.av)} ${esc(p.name)}</td><td>🍯 ${c.done}</td><td>🪡 ${c.cut}/${SEG}</td><td>💥 ${c.broke}</td></tr>`).join("")}</tbody></table>
        <div class="row">
          <button class="btn green" id="againBtn">🔁 Main lagi</button>
          <button class="btn ghost" id="homeBtn">Selesai</button>
        </div>
      </div>`);
    setTimeout(() => { Sfx.fanfare(); confetti(4500); }, 900);
    setTimeout(() => { if (this.phase === "end") Music.start("end"); }, 3200);
    document.getElementById("againBtn").onclick = () => {
      for (const p of this.players.values()) { this.send(p, { t: "lobby" }); p.dg = null; }
      [...this.players.values()].filter((p) => !p.online).forEach((p) => this.players.delete(p.key));
      this.deck = []; this.lobby();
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
    modes.insertAdjacentHTML("beforeend", `<button class="mode-card dalgona" id="mDalgona">
      <span class="mode-tag">BARU</span>
      <span class="mode-ico">🍯</span><b>Tantangan Dalgona</b>
      <small>Ukir permen gula! Jawaban benar = garis makin terukir, salah = permen makin retak. 3 retak = pecah!</small>
    </button>`);
    document.getElementById("mDalgona").onclick = () => { Sfx.tick(); this.dgSetup(); };
  };

  // =========================================================
  //  PLAYER (HP)
  // =========================================================
  const origM = Player.mOnMsg;
  Player.mOnMsg = function (m) {
    if (this.dgOnMsg(m)) return true;
    return origM ? origM.call(this, m) : false;
  };
  Player.dgOnMsg = function (m) {
    switch (m.t) {
      case "getready":
        if (m.mode !== "dalgona") { if (this.mode === "dalgona") this.mode = "classic"; return false; }
        this.mode = "dalgona"; this.dgC = m.c;
        render(`<div class="p-top"><span>🍯 Tantangan Dalgona</span><span>${m.total} soal</span></div>
          <div class="p-board">
            <h2 style="text-align:center;margin:4px 0">Permenmu: ${SHAPES[m.c.sh].icon} ${SHAPES[m.c.sh].name}</h2>
            ${candyHtml(m.c, { size: "lg" })}
            ${rulesHtml()}
            <p class="foot" style="text-align:center">Tunggu host memulai…</p>
          </div>
          <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name)}</span><span class="score-tag">🍯 0</span></div>`);
        Sfx.go(); return true;
      case "question":
        if (!m.dg) return false;
        this.mode = "dalgona"; this.dgC = m.c; this.dgQuestion(m); return true;
      case "dgres": this.dgResult(m); return true;
      case "end":
        if (m.mode !== "dalgona") return false;
        this.dgEnd(m); return true;
      case "lobby":
        if (this.mode === "dalgona") this.mode = "classic";
        return false;
    }
    return false;
  };

  Player.dgQuestion = function (m) {
    this.stopTimer && this.stopTimer();
    render(`<div class="p-top"><span>🍯 ${SHAPES[m.c.sh].icon} ${SHAPES[m.c.sh].name}</span><span id="pt">⏱ ${m.left}</span></div>
      <div class="dg-phead">${candyHtml(m.c, { size: "md" })}${meterHtml(m.c)}</div>
      <div class="p-q">${esc(m.q)}</div>
      ${answerButtons({ a: m.a }, { clickable: true, cls: "p-answers" })}
      <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name)}</span><span class="score-tag">Soal ${m.qi + 1}/${m.total}</span></div>`);
    let sent = false;
    document.querySelectorAll(".p-answers .ans").forEach((b) => b.onclick = () => {
      if (sent || b.disabled) return; sent = true;
      try { navigator.vibrate && navigator.vibrate(40); } catch {}
      Sfx.tick();
      this.conn.send({ t: "answer", qi: m.qi, choice: +b.dataset.i });
      b.classList.add("picked"); document.querySelectorAll(".p-answers .ans").forEach((x) => { if (x !== b) x.classList.add("dim"); });
    });
    this.stopTimer = readThenCountdown(0, m.left, () => {}, (l) => { const el = document.getElementById("pt"); if (el) el.textContent = `⏱ ${l}`; }, () => {
      if (!sent) this.waiting("Waktu habis! ⌛", "Hati-hati, permenmu bisa retak…", "⌛");
    });
  };

  Player.dgResult = function (m) {
    this.stopTimer && this.stopTimer();
    const after = m.after || m.before || this.dgC;
    const title = m.done ? "Permen UTUH! 🍯" : m.broke ? "PECAH! 💥" : m.ok ? "Benar! Garis terukir 🪡" : m.answered ? "Salah… permen retak ⚠️" : "Tidak menjawab… permen retak ⚠️";
    const sub = m.done ? `Bentuk ${SHAPES[m.doneSh].name} lepas sempurna! Ini permen barumu: ${SHAPES[m.next.sh].icon} ${SHAPES[m.next.sh].name}.`
      : m.broke ? `Permen ${SHAPES[m.brokeSh].name} pecah, ukirannya hilang. Ganti permen baru: ${SHAPES[m.next.sh].icon} ${SHAPES[m.next.sh].name}.`
      : m.ok ? `+${m.add} bagian${m.fast ? " (⚡ 3 tercepat!)" : ""}${m.patch ? " · 🩹 1 retakan tertambal (3× benar beruntun)" : ""}`
      : `Retak ${after.cr}/${MAX_CRACK}. ${after.cr >= MAX_CRACK - 1 ? "Satu salah lagi, permenmu PECAH! 😱" : "Hati-hati!"}`;
    render(`<div class="p-top"><span>🍯 Soal ${m.qn}/${m.nq}</span><span>Peringkat ${m.rank || "-"}/${m.n}</span></div>
      <div class="result-screen ${m.ok ? "ok" : "bad"} dg-res">
        <div id="dgBig">${candyHtml(m.before || after, { size: "lg" })}</div>
        <h2 class="result-title">${title}</h2>
        <div class="dg-sub">${sub}</div>
        ${meterHtml(m.next || after)}
      </div>
      ${explainHtml(m.right, m.exp || "", "phone")}
      <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name)}</span><span class="score-tag">🍯 ${(m.next || after).done || 0}</span></div>`);
    // animasi: dari kondisi sebelum → sesudah (terukir / retak / pecah / lepas utuh)
    setTimeout(() => { const el = document.getElementById("dgBig"); if (el) el.innerHTML = candyHtml(after, { size: "lg", anim: m.broke ? "shatter" : m.done ? "lift" : m.crack ? "shake" : m.ok ? "carve" : "" }); }, 500);
    if (m.done || m.broke) setTimeout(() => { const el = document.getElementById("dgBig"); if (el && m.next) el.innerHTML = candyHtml(m.next, { size: "lg", anim: "fresh" }); }, 2300);
    if (m.broke) { Sfx.wrong(); try { navigator.vibrate && navigator.vibrate([250, 80, 250]); } catch {} }
    else if (m.done) { Sfx.fanfare(); confetti(1800); }
    else m.ok ? Sfx.correct() : Sfx.wrong();
    this.dgC = m.next || after;
  };

  Player.dgEnd = function (m) {
    this._ended = true;
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:18px">
        <div class="big-emoji">${m.rank <= 3 ? ["🥇", "🥈", "🥉"][m.rank - 1] : "🍯"}</div>
        <div class="title-pill">Peringkat ${m.rank}/${m.n}</div>
        ${candyHtml(m.c, { size: "lg" })}
        <div class="points-pill">🍯 ${m.c.done} utuh · 🪡 ${m.c.cut}/${SEG} · 💥 ${m.c.broke} pecah</div>
        <div class="sq-mvps">${(m.rows || []).map((r) => `<span>${["🥇", "🥈", "🥉"][r.r - 1]} <b>${esc(r.n)}</b> · 🍯 ${r.c.done}</span>`).join("")}</div>
        <p class="foot">Terima kasih sudah ikut Tantangan Dalgona! 🙌</p>
      </div>`);
    if (m.rank <= 3) { Sfx.fanfare(); confetti(3000); }
  };

  window.DALGONA = { SHAPES, SEG, MAX_CRACK, candyHtml };
})();
