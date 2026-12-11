/* Cerebrum Quiz — mode "👥 Tim Squad: Tarik Tambang".
 * Dua tim saling tarik tambang di atas dua panggung. Jawaban benar = tenaga tarikan.
 * Tim bisa diacak sistem saat mulai (🎲 Acak) atau dipilih sendiri oleh peserta (🙋 Pilih sendiri).
 * Memakai helper dari app.js lewat window.CQ.
 */
(() => {
  "use strict";
  const C = window.CQ;
  if (!C) return;
  const { Host, Player, render, esc, avHtml, Sfx, Music, toast, confetti, answerButtons, shuffle, explainOf, explainHtml, readThenCountdown, hostQDecor, fx } = C;

  const WIN = 8;          // tali ditarik 8 langkah ke satu sisi = tim lawan jatuh
  const MAX_SHIFT = 3;    // pergeseran maksimal per soal
  const SUDDEN_MAX = 5;   // soal tambahan bila tali tepat di tengah saat soal habis
  const TEAMS = [
    { k: 0, name: "Tim Merah", icon: "🔴", short: "Merah", col: "#ff3b5c" },
    { k: 1, name: "Tim Biru", icon: "🔵", short: "Biru", col: "#2f8bff" },
  ];
  const tName = (t) => `${TEAMS[t].icon} ${TEAMS[t].name}`;

  // ---------- Aturan (ditampilkan di host & HP) ----------
  const rulesHtml = (compact = false) => `<ul class="rules sq-rules${compact ? " compact" : ""}">
    <li>🪢 Tali mulai di <b>garis tengah</b>. Tarik tali <b>${WIN} langkah</b> ke sisimu → tim lawan terseret jatuh dari panggung = <b>timmu menang</b>.</li>
    <li>✅ Setiap jawaban benar = <b>1 tarikan</b>. Tenaga tim = <b>% anggota yang benar</b> (jadi tim yang anggotanya lebih sedikit tetap adil).</li>
    <li>📏 Setiap selisih <b>25%</b> tenaga = tali bergeser <b>1 langkah</b> ke tim yang lebih kuat.</li>
    <li>⚡ <b>Tarikan Kilat</b>: tim dari penjawab benar <b>tercepat</b> dapat +1 langkah.</li>
    <li>🤝 <b>Tarikan Serempak</b>: kalau <b>semua</b> anggota tim menjawab benar, +1 langkah.</li>
    <li>📐 Tali bergeser maksimal <b>${MAX_SHIFT} langkah</b> per soal. Salah / tidak menjawab tidak mengurangi, tapi timmu kehilangan tenaga.</li>
    <li>⏱️ Soal habis & belum ada yang jatuh? Tim yang talinya ada di sisinya menang. Tali tepat di tengah → <b>🔥 Sudden Death</b> (soal tambahan sampai tali bergeser).</li>
    <li>🏅 <b>MVP</b> tiap tim = paling banyak menyumbang tarikan (benar + tercepat).</li>
  </ul>`;

  // ---------- Gambar arena (orisinal: dua panggung baja malam hari, jurang bercahaya di tengah) ----------
  // pos < 0 = tali tertarik ke Merah (kiri), pos > 0 = ke Biru (kanan)
  function arenaHtml(teams, pos, { fall = null, phone = false, me = null } = {}) {
    const step = 2.3, s = pos * step;
    const side = (t) => {
      const list = teams[t] || [], n = Math.max(1, list.length), gapIn = 40, span = 34;
      const sp = Math.min(6, span / n);
      return list.map((p, i) => {
        const base = t === 0 ? gapIn - i * sp : 100 - gapIn + i * sp;
        const x = base + s;
        const cls = ["sq-p", t === 0 ? "red" : "blue", fall === t ? "fall" : "", p.n === me ? "me" : ""].filter(Boolean).join(" ");
        return `<div class="${cls}" style="left:${x.toFixed(2)}%;--d:${(i * 0.08).toFixed(2)}s">${avHtml(p.av)}${phone ? "" : `<span>${esc(p.n)}</span>`}</div>`;
      }).join("");
    };
    const lx = Math.min(...[0, 1].map((t) => (t === 0 ? 40 - Math.max(0, (teams[0] || []).length - 1) * Math.min(6, 34 / Math.max(1, (teams[0] || []).length)) : 100))) + s - 2;
    const rx = 100 - (40 - Math.max(0, (teams[1] || []).length - 1) * Math.min(6, 34 / Math.max(1, (teams[1] || []).length))) + s + 2;
    const ticks = Array.from({ length: WIN * 2 + 1 }, (_, i) => i - WIN).map((v) => `<i style="left:${50 + v * step}%" class="${v === 0 ? "mid" : Math.abs(v) === WIN ? "end" : ""}"></i>`).join("");
    return `<div class="sq-arena${phone ? " phone" : ""}">
      <div class="sq-sky"></div>
      <div class="sq-pit"><div class="sq-glow"></div></div>
      <div class="sq-plat left"><b>${TEAMS[0].icon} ${TEAMS[0].short}</b></div>
      <div class="sq-plat right"><b>${TEAMS[1].icon} ${TEAMS[1].short}</b></div>
      <div class="sq-tower left"></div><div class="sq-tower right"></div>
      <div class="sq-ticks">${ticks}</div>
      <div class="sq-rope" style="left:${Math.max(0, lx)}%;right:${Math.max(0, 100 - rx)}%"></div>
      <div class="sq-flag" style="left:${50 + s}%"></div>
      ${side(0)}${side(1)}
    </div>`;
  }
  // Bilah tali mini untuk HP
  const ropeBar = (pos, myTeam) => {
    const pct = 50 + (pos / WIN) * 50;
    return `<div class="sq-bar"><span class="l">${TEAMS[0].icon} ${TEAMS[0].short}</span><div class="sq-track"><i class="mid"></i><b style="left:${pct}%"></b></div><span class="r">${TEAMS[1].short} ${TEAMS[1].icon}</span></div>
      <div class="sq-bar-sub">${pos === 0 ? "Tali di tengah" : `Tali ${Math.abs(pos)} langkah ke ${TEAMS[pos < 0 ? 0 : 1].short}${myTeam != null ? (pos < 0) === (myTeam === 0) ? " — timmu unggul! 💪" : " — ayo tarik balik! 😤" : ""}`}</div>`;
  };

  // ---------- Deck ----------
  function buildDeck(src, n) {
    let pool = window.QUESTIONS || [];
    if (src && src.pool) pool = src.pool;
    else if (src && window.APP_BANK && src.types) pool = window.APP_BANK.q.filter((q) => src.types.includes(q.cat));
    pool = C.safeDeck(pool, "squad");
    const opts = (q) => { if (q.a.length < 4) return { ...q }; const o = shuffle(q.a.map((_, i) => i)); return { ...q, a: o.map((i) => q.a[i]), c: o.indexOf(q.c) }; };
    const picked = shuffle(pool).slice(0, n + SUDDEN_MAX).map(opts);
    return { main: picked.slice(0, n), extra: picked.slice(n) };
  }

  // =========================================================
  //  HOST
  // =========================================================
  Host.sqSetup = function () {
    const go = () => this.sqSettings();
    if (this.pickSource) this.pickSource("👥 Tim Squad", go, () => this.chooseMode()); else go();
  };
  Host.sqSettings = function () {
    let assign = this.sqAssign || "random", n = 15, t = 15;
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="kicker">👥 Tim Squad · Tarik Tambang</div>
        <h1 class="logo" style="font-size:clamp(28px,4vw,46px)">2 Tim, <span class="hl">1 Tali</span></h1>
        <div class="card" style="max-width:760px;width:100%">
          <b>Cara membagi tim</b>
          <div class="sq-assign" id="asg">
            <button class="typechip${assign === "random" ? " on" : ""}" data-v="random"><span>🎲 Tag Time (acak)</span><small>Sistem mengacak & menyeimbangkan anggota tim saat game dimulai.</small></button>
            <button class="typechip${assign === "own" ? " on" : ""}" data-v="own"><span>🙋 Choose by Own</span><small>Peserta memilih sendiri mau masuk ${tName(0)} atau ${tName(1)} di ruang tunggu.</small></button>
          </div>
          <b>Jumlah soal</b>
          <div class="chips" id="cnt">${[10, 15, 20].map((c) => `<button class="chip${c === n ? " on" : ""}" data-v="${c}">${c} soal</button>`).join("")}</div>
          <b>Waktu per soal</b>
          <div class="chips" id="tm">${[10, 15, 20].map((s) => `<button class="chip${s === t ? " on" : ""}" data-v="${s}">${s} detik</button>`).join("")}</div>
          <p class="muted" style="margin:0">📚 Soal: <b>${this.src ? esc(this.src.label) : "Soal bawaan (Product Knowledge, UTBK, CPNS, SEO)"}</b></p>
          <details class="sq-det" open><summary><b>📜 Aturan Tim Squad</b></summary>${rulesHtml(true)}</details>
          <button class="btn green" id="go">Buat Room →</button>
        </div>
        <button class="btn ghost" id="back">← Pilih mode lain</button>
      </div>`);
    document.querySelectorAll("#asg .typechip").forEach((b) => b.onclick = () => {
      Sfx.tick(); assign = b.dataset.v; document.querySelectorAll("#asg .typechip").forEach((x) => x.classList.toggle("on", x === b));
    });
    const chips = (id, set) => document.querySelectorAll(`#${id} .chip`).forEach((b) => b.onclick = () => {
      document.querySelectorAll(`#${id} .chip`).forEach((x) => x.classList.remove("on")); b.classList.add("on"); set(+b.dataset.v); Sfx.tick();
    });
    chips("cnt", (v) => n = v); chips("tm", (v) => t = v);
    document.getElementById("go").onclick = (e) => {
      e.target.disabled = true; this.mode = "squad"; this.sqAssign = assign; this.time = t; this.nQ = n;
      for (const p of this.players.values()) p.team = null;
      this.open();
    };
    document.getElementById("back").onclick = () => this.chooseMode();
  };

  const teamCount = (H, t) => H.onlinePlayers().filter((p) => p.team === t).length;
  const smaller = (H) => teamCount(H, 0) <= teamCount(H, 1) ? 0 : 1;

  // Lobby: kolom tim (pilih sendiri) atau info acak
  const origDraw = Host.drawPlayers;
  Host.drawPlayers = function () {
    origDraw.call(this);
    if (this.mode !== "squad" || this.phase !== "lobby") return;
    const box = document.getElementById("players"); if (!box) return;
    const list = this.onlinePlayers(), own = this.sqAssign === "own";
    const chip = (p) => `<div class="player-chip" data-k="${esc(p.key)}" title="Keluarkan">${avHtml(p.av)} ${esc(p.name)}</div>`;
    if (own) {
      const col = (t) => `<div class="sq-col t${t}"><h3>${tName(t)} <small>${teamCount(this, t)}</small></h3><div class="players">${list.filter((p) => p.team === t).map(chip).join("") || `<span class="muted">Belum ada anggota</span>`}</div></div>`;
      const none = list.filter((p) => p.team == null);
      box.innerHTML = `<div class="sq-cols">${col(0)}<div class="sq-vs">VS</div>${col(1)}</div>
        ${none.length ? `<div class="sq-none"><b>Belum memilih tim (${none.length})</b> — nanti dimasukkan ke tim yang lebih sedikit: <div class="players">${none.map(chip).join("")}</div></div>` : ""}`;
    } else if (list.length) {
      box.insertAdjacentHTML("afterbegin", `<div class="sq-none">🎲 <b>Tag Time:</b> tim diacak & diseimbangkan otomatis saat tombol <b>Mulai</b> ditekan.</div>`);
    }
    box.querySelectorAll(".player-chip").forEach((el) => el.onclick = () => {
      const p = this.players.get(el.dataset.k); if (!p) return;
      this.send(p, { t: "kicked" }); setTimeout(() => { try { p.conn && p.conn.close(); } catch {} }, 200);
      this.players.delete(p.key); this.drawPlayers();
    });
    const nb = document.getElementById("nextBtn"); if (nb) nb.disabled = list.length < 2;
    this.sqBroadcastTeams();
  };
  Host.sqBroadcastTeams = function () {
    const tm = {}; for (const p of this.onlinePlayers()) if (p.team != null) tm[p.key] = p.team;
    try { this.peer && this.peer.broadcast({ t: "sqteams", own: this.sqAssign === "own", tm, n: [teamCount(this, 0), teamCount(this, 1)] }); } catch {}
  };
  Host.sqTeamMsg = function (p, msg) {
    if (this.mode !== "squad" || this.phase !== "lobby" || this.sqAssign !== "own" || !p) return;
    const t = +msg.team; if (t !== 0 && t !== 1) return;
    p.team = t; Sfx.join(); this.drawPlayers();
  };

  Host.sqTeams = function () {
    const teams = [[], []];
    for (const p of this.players.values()) if (p.team === 0 || p.team === 1) teams[p.team].push({ n: p.name, av: p.av, k: p.key, on: p.online });
    return teams;
  };

  Host.sqStart = function () {
    Music.start("quiz");
    const online = this.onlinePlayers();
    if (online.length < 2) { toast("⚠️ Tim Squad butuh minimal 2 pemain online."); return this.lobby(); }
    for (const p of this.players.values()) if (!p.online) this.players.delete(p.key);
    if (this.sqAssign === "own") {
      for (const p of shuffle(online.filter((x) => x.team == null))) p.team = smaller(this);
    } else {
      shuffle(online).forEach((p, i) => p.team = i % 2);
    }
    // pastikan tidak ada tim kosong
    if (!teamCount(this, 0) || !teamCount(this, 1)) { const big = teamCount(this, 0) ? 0 : 1, mv = online.filter((p) => p.team === big); mv.slice(0, Math.floor(mv.length / 2)).forEach((p) => p.team = 1 - big); }
    for (const p of this.players.values()) { p.score = 0; p.pulls = 0; p.correct = 0; p.fast = 0; p.streak = 0; }
    const d = buildDeck(this.src, this.nQ);
    this.deck = C.safeDeck(d.main, "squad"); this.sqExtra = C.safeDeck(d.extra, "squad");
    if (!this.deck.length) { toast("⚠️ Tidak ada soal valid untuk sumber ini. Pilih sumber soal lain."); return this.lobby(); }
    this.nQ = this.deck.length; this.qi = -1; this.sqPos = 0; this.sqSudden = 0; this.sqLog = []; this.winner = null;
    const teams = this.sqTeams();
    this.onlinePlayers().forEach((p) => this.send(p, { t: "getready", mode: "squad", team: p.team, teams, total: this.deck.length, win: WIN, assign: this.sqAssign }));
    this.phase = "intro";
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:20px">
        <div class="kicker">👥 Tim Squad · ${this.sqAssign === "own" ? "🙋 tim dipilih sendiri" : "🎲 Tag Time — tim diacak!"}</div>
        <div class="title-pill">Pembagian Tim</div>
        <div class="sq-cols reveal">${[0, 1].map((t) => `<div class="sq-col t${t}"><h3>${tName(t)} <small>${teams[t].length}</small></h3><div class="players">${teams[t].map((p, i) => `<div class="player-chip" style="animation-delay:${(i * 0.12).toFixed(2)}s">${avHtml(p.av)} ${esc(p.n)}</div>`).join("")}</div></div>`).join(`<div class="sq-vs">VS</div>`)}</div>
        ${arenaHtml(teams, 0)}
        <details class="sq-det"><summary><b>📜 Aturan</b></summary>${rulesHtml(true)}</details>
        <div class="big-emoji" id="cd" style="font-size:44px">🪢</div>
      </div>
      <div class="host-actions"><button class="btn green" id="nextBtn">Mulai Tarik Tambang →</button></div>`);
    Sfx.go();
    const btn = document.getElementById("nextBtn");
    btn.onclick = () => {
      btn.disabled = true; this.phase = "countdown";
      const cd = document.getElementById("cd"); let n = 3; cd.style.fontSize = "120px"; cd.textContent = n; Sfx.tickLow();
      const id = setInterval(() => { n--; if (n > 0) { cd.textContent = n; Sfx.tickLow(); } else { clearInterval(id); this.sqNext(); } }, 1000);
    };
    this.autoNext("sqintro", 12);
  };

  Host.sqQuestionMsg = function (p) {
    if (p.team == null) p.team = smaller(this); // pemain telat: masuk tim yang lebih sedikit
    const q = this.deck[this.qi];
    return {
      t: "question", sq: true, qi: this.qi, total: this.deck.length, q: q.q, a: q.a, time: this.time,
      left: Math.max(1, Math.round(this.time - Math.max(0, (Date.now() - this.qStart) / 1000))), read: 0,
      team: p.team, pos: this.sqPos, sudden: this.sqSudden > 0, teams: this.sqTeams(),
    };
  };

  Host.sqNext = function () {
    this.qi++;
    if (this.winner != null) return this.sqFinish();
    if (this.qi >= this.deck.length) {
      if (this.sqPos !== 0 || this.sqSudden >= SUDDEN_MAX || !(this.sqExtra || []).length) { this.winner = this.sqPos < 0 ? 0 : this.sqPos > 0 ? 1 : -1; return this.sqFinish(); }
      this.sqSudden++; this.deck.push(this.sqExtra.shift());
      toast("🔥 SUDDEN DEATH! Tali masih di tengah — soal tambahan!", 3500);
    }
    const q = this.deck[this.qi];
    this.phase = "question"; this.answers = new Map(); this.qStart = Date.now(); this.dcUpdate();
    const teams = this.sqTeams();
    render(`
      <div class="q-head">${this.sqSudden ? `<span class="hots-tag">🔥 SUDDEN DEATH</span> ` : ""}${esc(q.q)}</div>
      <div class="q-mid">
        <div class="timer" id="timer">${this.time}</div>
        <div class="sq-mini">${arenaHtml(teams, this.sqPos)}</div>
        <div class="ans-count"><b id="ansNum">0</b>Jawaban</div>
      </div>
      <div class="answered" id="answered"></div>
      ${answerButtons(q)}
      <div class="q-progress">👥 Tim Squad · Soal ${this.qi + 1}/${this.deck.length} · Tali ${this.sqPos === 0 ? "di tengah" : `${Math.abs(this.sqPos)} langkah ke ${TEAMS[this.sqPos < 0 ? 0 : 1].short}`} · PIN ${this.pin}</div>
      <div class="host-actions"><button class="btn white" id="nextBtn">Lewati ⏭</button></div>`);
    document.getElementById("nextBtn").onclick = () => this.sqReveal();
    hostQDecor && hostQDecor(this.qi, this.qi + 1, this.deck.length, q.q);
    this.drawAnswered();
    this.onlinePlayers().forEach((p) => this.send(p, this.sqQuestionMsg(p)));
    Sfx.go();
    this.stopTimer = readThenCountdown(0, this.time, () => {}, (left) => {
      const t = document.getElementById("timer"); if (!t) return;
      t.textContent = left; t.classList.toggle("low", left <= 5); Sfx.countdownTick(left);
    }, () => this.sqReveal());
  };

  Host.sqReveal = function () {
    if (this.phase !== "question") return;
    this.phase = "reveal"; this.stopTimer && this.stopTimer();
    const q = this.deck[this.qi];
    const stats = [0, 1].map((t) => {
      const mem = [...this.players.values()].filter((p) => p.team === t && (p.online || this.answers.has(p.key)));
      const ok = mem.filter((p) => { const a = this.answers.get(p.key); return a && a.choice === q.c; });
      return { t, mem, ok, tot: mem.length, pct: mem.length ? Math.round((ok.length / mem.length) * 100) : 0, bonus: [] };
    });
    // penjawab benar tercepat
    let fastest = null;
    for (const s of stats) for (const p of s.ok) { const e = this.answers.get(p.key).elapsed; if (!fastest || e < this.answers.get(fastest.key).elapsed) fastest = p; }
    if (fastest) { stats[fastest.team].bonus.push("⚡ Tarikan Kilat"); fastest.fast++; }
    for (const s of stats) if (s.tot && s.ok.length === s.tot) s.bonus.push("🤝 Tarikan Serempak");
    const power = stats.map((s) => Math.floor(s.pct / 25) + s.bonus.length);
    // selisih tenaga dasar dihitung per 25% + bonus
    const diffPct = stats[1].pct - stats[0].pct;
    let shift = Math.trunc(diffPct / 25) + (stats[1].bonus.length - stats[0].bonus.length);
    shift = Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, shift));
    const before = this.sqPos;
    this.sqPos = Math.max(-WIN, Math.min(WIN, this.sqPos + shift));
    if (Math.abs(this.sqPos) >= WIN) this.winner = this.sqPos < 0 ? 0 : 1;
    for (const s of stats) for (const p of s.ok) { p.correct++; p.pulls++; p.score += 100 + (p === fastest ? 50 : 0); }
    if (fastest) fastest.pulls++;
    const pullTo = shift < 0 ? 0 : shift > 0 ? 1 : null;
    const headline = pullTo == null ? "🤜🤛 Imbang! Tali tegang, tidak bergeser." : `💪 ${tName(pullTo)} menarik ${Math.abs(this.sqPos - before) || Math.abs(shift)} langkah!`;
    this.sqLog.unshift({ q: this.qi + 1, shift, pos: this.sqPos });
    const st = stats.map((s) => ({ t: s.t, ok: s.ok.length, tot: s.tot, pct: s.pct, bonus: s.bonus, pw: power[s.t] }));
    const who = this.whoAns(q);
    const teams = this.sqTeams();
    for (const p of this.players.values()) {
      const a = this.answers.get(p.key), ok = !!a && a.choice === q.c;
      const mine = stats[p.team] || { mem: [] };
      const tw = { ok: [], bad: [], none: [] };
      for (const m of mine.mem) { const x = this.answers.get(m.key); (x ? (x.choice === q.c ? tw.ok : tw.bad) : tw.none).push(m.name); }
      this.send(p, {
        t: "sqres", answered: !!a, correct: ok, fastest: p === fastest, right: q.a[q.c], exp: explainOf(q), team: p.team, pos: this.sqPos, before, shift,
        stats: st, who: tw, head: headline, pulls: p.pulls, qn: this.qi + 1, nq: this.deck.length, win: this.winner, teams,
      });
    }
    const counts = q.a.map((_, i) => [...this.answers.values()].filter((x) => x.choice === i).length);
    render(`
      <div class="q-head">${esc(q.q)}</div>
      <div class="sq-reveal">
        <div class="sq-stats">${st.map((s) => `
          <div class="sq-st t${s.t}"><h3>${tName(s.t)}</h3><div class="sq-pct"><b>${s.pct}%</b><small>${s.ok}/${s.tot} benar</small></div>
            <div class="sq-pbar"><i style="width:${s.pct}%"></i></div>${s.bonus.map((b) => `<span class="sq-bonus">${b} +1</span>`).join("")}</div>`).join(`<div class="sq-head-mid"><div class="sq-headline">${headline}</div><div class="sq-ans">✅ ${esc(q.a[q.c])}</div></div>`)}
        </div>
        <div id="sqArena">${arenaHtml(teams, before)}</div>
      </div>
      ${explainHtml(q.a[q.c], explainOf(q), "host")}
      ${C.whoHtml ? C.whoHtml(who, null, "host") : ""}
      <div class="host-actions"><button class="btn ${this.winner != null ? "green" : "white"}" id="nextBtn">${this.winner != null ? "Lihat Pemenang 🏆" : "Soal berikutnya ▶"}</button></div>`);
    // animasi tali bergeser
    setTimeout(() => { const ar = document.getElementById("sqArena"); if (ar) ar.innerHTML = arenaHtml(teams, this.sqPos, { fall: this.winner != null ? 1 - this.winner : null }); if (shift) Sfx.correct(); }, 900);
    Sfx.gong();
    document.getElementById("nextBtn").onclick = () => this.sqNext();
    this.autoNext("sqrev:" + this.qi, this.winner != null ? 6 : 11);
    void counts;
  };

  Host.sqFinish = function () {
    this.phase = "end"; this.stopTimer && this.stopTimer(); Music.stop(); this.dcUpdate();
    const w = this.winner == null ? -1 : this.winner, teams = this.sqTeams();
    const mvp = [0, 1].map((t) => [...this.players.values()].filter((p) => p.team === t).sort((a, b) => b.pulls - a.pulls || b.fast - a.fast || b.score - a.score)[0] || null).map((m) => m && m.pulls ? m : null);
    for (const p of this.players.values()) this.send(p, { t: "end", mode: "squad", win: w, team: p.team, pos: this.sqPos, pulls: p.pulls, correct: p.correct, nq: Math.min(this.deck.length, this.qi), mvp: mvp.map((m) => m ? m.name : null), teams });
    const members = (t) => [...this.players.values()].filter((p) => p.team === t).sort((a, b) => b.pulls - a.pulls);
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="title-pill">${w < 0 ? "🤝 Seri!" : `🏆 ${tName(w)} MENANG!`}</div>
        <p class="foot" style="margin:0">${w < 0 ? "Tali tetap di tengah sampai akhir." : Math.abs(this.sqPos) >= WIN ? `${tName(1 - w)} terseret jatuh dari panggung!` : `Soal habis — tali ${Math.abs(this.sqPos)} langkah di sisi ${TEAMS[w].short}.`}</p>
        ${arenaHtml(teams, this.sqPos, { fall: w < 0 ? null : 1 - w })}
        <div class="sq-cols">${[0, 1].map((t) => `<div class="sq-col t${t}${w === t ? " win" : ""}"><h3>${w === t ? "👑 " : ""}${tName(t)}</h3>
          ${mvp[t] && mvp[t].pulls ? `<div class="sq-mvp">🏅 MVP: ${avHtml(mvp[t].av)} <b>${esc(mvp[t].name)}</b> · ${mvp[t].pulls} tarikan</div>` : ""}
          <table class="st"><tbody>${members(t).map((p) => `<tr><td class="nm">${avHtml(p.av)} ${esc(p.name)}</td><td>${p.correct}/${Math.min(this.deck.length, this.qi)} benar</td><td class="tot">${p.pulls} 🪢</td></tr>`).join("")}</tbody></table></div>`).join(`<div class="sq-vs">VS</div>`)}</div>
        <div class="row">
          <button class="btn green" id="againBtn">🔁 Main lagi</button>
          <button class="btn ghost" id="homeBtn">Selesai</button>
        </div>
      </div>`);
    setTimeout(() => { Sfx.fanfare(); confetti(4500); }, 1200);
    setTimeout(() => { if (this.phase === "end") Music.start("end"); }, 3200);
    document.getElementById("againBtn").onclick = () => {
      for (const p of this.players.values()) { this.send(p, { t: "lobby" }); if (this.sqAssign !== "own") p.team = null; }
      [...this.players.values()].filter((p) => !p.online).forEach((p) => this.players.delete(p.key));
      this.deck = []; this.winner = null; this.lobby();
    };
    document.getElementById("homeBtn").onclick = () => {
      if (!confirm("Tutup room ini? Semua pemain akan terputus.")) return;
      try { this.peer.destroy(); } catch {}
      this.players.clear(); location.href = location.pathname;
    };
  };

  // Kartu mode di layar "Pilih mode game"
  const origChoose = Host.chooseMode;
  if (origChoose) Host.chooseMode = function () {
    origChoose.call(this);
    const modes = document.querySelector(".modes"); if (!modes) return;
    modes.insertAdjacentHTML("beforeend", `<button class="mode-card squad" id="mSquad">
      <span class="mode-tag">2 TIM</span>
      <span class="mode-ico">🪢</span><b>Tim Squad: Tarik Tambang</b>
      <small>2 tim saling tarik tali di atas panggung. Jawaban benar = tenaga tarikan. Tim diacak (Tag Time) atau dipilih sendiri.</small>
    </button>`);
    document.getElementById("mSquad").onclick = () => { Sfx.tick(); this.sqSetup(); };
  };

  // =========================================================
  //  PLAYER (HP)
  // =========================================================
  Player.sqTeamsMsg = function (m) {
    this.sqL = m;
    const me = (this.name || "").trim().toLowerCase();
    this.team = m.tm && m.tm[me] != null ? m.tm[me] : null;
    this.sqPickDraw();
  };
  Player.sqPickDraw = function () {
    const m = this.sqL, wait = document.getElementById("pWait");
    const old = document.getElementById("sqPick"); if (old) old.remove();
    if (!m || !wait || !this.roomOn) return;
    const html = m.own
      ? `<div class="sq-pick" id="sqPick"><b>🪢 Tim Squad — pilih timmu!</b><div class="sq-pick-btns">${[0, 1].map((t) => `<button class="btn sq-tb t${t}${this.team === t ? " on" : ""}" data-t="${t}">${TEAMS[t].icon} ${TEAMS[t].name}<small>${(m.n || [0, 0])[t]} anggota${this.team === t ? " · kamu ✓" : ""}</small></button>`).join("")}</div></div>`
      : `<div class="sq-pick" id="sqPick"><b>🎲 Tim Squad · Tag Time</b><small>Timmu diacak otomatis saat game dimulai. Siap-siap tarik tambang! 🪢</small></div>`;
    wait.insertAdjacentHTML("afterbegin", html);
    document.querySelectorAll("#sqPick .sq-tb").forEach((b) => b.onclick = () => {
      Sfx.tick(); this.team = +b.dataset.t;
      try { this.conn && this.conn.send({ t: "sqteam", team: this.team }); } catch {}
      this.sqPickDraw();
    });
  };
  const origRoom = Player.roomScreen;
  Player.roomScreen = function (title, sub) { origRoom.call(this, title, sub); this.sqPickDraw(); };

  const origM = Player.mOnMsg;
  Player.mOnMsg = function (m) {
    if (this.sqOnMsg(m)) return true;
    return origM ? origM.call(this, m) : false;
  };
  Player.sqOnMsg = function (m) {
    switch (m.t) {
      case "getready":
        if (m.mode !== "squad") { if (this.mode === "squad") this.mode = "classic"; return false; }
        this.mode = "squad"; this.team = m.team; this.sqPos = 0; this.score = 0; this.sqWin = m.win;
        render(`<div class="p-top"><span>🪢 Tim Squad</span><span>${m.total} soal</span></div>
          <div class="p-board">
            <div class="sq-myteam t${m.team}">Kamu masuk <b>${tName(m.team)}</b>!</div>
            <div class="sq-teamlist">${(m.teams[m.team] || []).map((p) => `<span>${avHtml(p.av)} ${esc(p.n)}</span>`).join("")}</div>
            ${arenaHtml(m.teams, 0, { phone: true, me: this.name })}
            <h3>📜 Aturan</h3>${rulesHtml(true)}
            <p class="foot" style="text-align:center">Tunggu host memulai tarik tambang…</p>
          </div>
          <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name)}</span><span class="score-tag">${TEAMS[m.team].icon}</span></div>`);
        Sfx.go(); return true;
      case "question":
        if (!m.sq) return false;
        this.mode = "squad"; this.team = m.team; this.sqPos = m.pos; this.sqQuestion(m); return true;
      case "sqres": this.sqResult(m); return true;
      case "end":
        if (m.mode !== "squad") return false;
        this.sqEnd(m); return true;
      case "lobby":
        if (this.mode === "squad") this.mode = "classic";
        return false;
    }
    return false;
  };

  Player.sqTop = function (right) {
    const t = this.team != null ? TEAMS[this.team] : null;
    return `<div class="p-top sq-top"${t ? ` style="--tc:${t.col}"` : ""}><span>${t ? `${t.icon} ${t.name}` : "🪢 Tim Squad"}</span>${right}</div>`;
  };

  Player.sqQuestion = function (m) {
    this.stopTimer && this.stopTimer();
    render(`${this.sqTop(`<span id="pt">⏱ ${m.left}</span>`)}
      ${m.teams ? `<div class="sq-pq">${arenaHtml(m.teams, m.pos, { phone: true, me: this.name })}</div>` : ""}
      ${ropeBar(m.pos, m.team)}
      <div class="p-q">${m.sudden ? `<span class="hots-tag">🔥 SUDDEN DEATH</span><br>` : ""}${esc(m.q)}</div>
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
      if (!sent) this.waiting("Waktu habis! ⌛", "Timmu kehilangan satu tarikan… tunggu hasilnya.", "⌛");
    });
  };

  Player.sqResult = function (m) {
    this.stopTimer && this.stopTimer();
    this.team = m.team; this.sqPos = m.pos;
    const ok = m.correct, mineUp = m.shift !== 0 && ((m.shift < 0) === (m.team === 0));
    const st = (m.stats || []).map((s) => `<div class="sq-st t${s.t}${s.t === m.team ? " mine" : ""}"><b>${TEAMS[s.t].icon} ${s.pct}%</b><small>${s.ok}/${s.tot} benar${s.bonus.length ? " · " + s.bonus.join(" · ") : ""}</small></div>`).join("");
    render(`${this.sqTop(`<span>Soal ${m.qn}/${m.nq}</span>`)}
      <div class="result-screen ${ok ? "ok" : "bad"}">
        <div class="res-char">${avHtml(this.av, "xl " + (ok ? "happy" : "sad"))}<span class="res-badge">${ok ? "💪" : m.answered ? "❌" : "😴"}</span></div>
        <h2 class="result-title">${ok ? "Benar! Kamu ikut menarik!" : m.answered ? "Salah — tenagamu hilang" : "Tidak menjawab"}</h2>
        ${m.fastest ? `<div class="points-pill">⚡ Tarikan Kilat! +1 langkah untuk timmu</div>` : ok ? `<div class="points-pill">🪢 +1 tarikan</div>` : ""}
        <div class="sq-headline">${esc(m.head)}${m.shift ? mineUp ? " 🎉" : " 😱" : ""}</div>
      </div>
      ${m.teams ? `<div class="sq-pq" id="sqPA">${arenaHtml(m.teams, m.before, { phone: true, me: this.name })}</div>` : ""}
      ${ropeBar(m.pos, m.team)}
      <div class="sq-stats phone">${st}</div>
      ${m.win != null ? `<div class="earned">${m.win === m.team ? "🏆 Timmu menarik lawan sampai jatuh!" : "😵 Timmu terseret jatuh…"}</div>` : ""}
      ${explainHtml(m.right, m.exp || "", "phone")}
      ${C.whoHtml ? C.whoHtml(m.who, this.name, "phone").replace("Jawaban semua pemain", `Jawaban ${TEAMS[m.team].name}`) : ""}
      <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name)}</span><span class="score-tag">🪢 ${m.pulls}</span></div>`);
    ok ? Sfx.correct() : Sfx.wrong();
    // animasi tali bergeser di HP, sama seperti layar host
    if (m.teams) setTimeout(() => { const el = document.getElementById("sqPA"); if (el) el.innerHTML = arenaHtml(m.teams, m.pos, { phone: true, me: this.name, fall: m.win != null ? 1 - m.win : null }); }, 900);
    if (m.shift) setTimeout(() => fx && fx({ icon: "🪢", title: mineUp ? "Tarik terus!" : "Tahan, tarik balik!", sub: esc(m.head), kind: mineUp ? "buff" : "bomb", ms: 1500 }), 300);
  };

  Player.sqEnd = function (m) {
    this._ended = true;
    const won = m.win === m.team, draw = m.win < 0;
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:18px">
        <div class="big-emoji">${draw ? "🤝" : won ? "🏆" : "😵"}</div>
        <div class="title-pill">${draw ? "Seri!" : won ? "TIMMU MENANG!" : `${tName(m.win)} menang`}</div>
        ${arenaHtml(m.teams, m.pos, { phone: true, me: this.name, fall: draw ? null : 1 - m.win })}
        <div class="points-pill">🪢 ${m.pulls} tarikan · ✅ ${m.correct}/${m.nq} benar</div>
        <div class="sq-mvps">${[0, 1].map((t) => m.mvp[t] ? `<span>🏅 MVP ${TEAMS[t].icon}: <b>${esc(m.mvp[t])}</b>${m.mvp[t] === this.name ? " (kamu!)" : ""}</span>` : "").join("")}</div>
        <p class="foot">Terima kasih sudah ikut tarik tambang! 🙌</p>
      </div>`);
    if (won) { Sfx.fanfare(); confetti(3500); } else Sfx.wrong();
  };

  window.SQUAD = { WIN, TEAMS, arenaHtml };
})();
