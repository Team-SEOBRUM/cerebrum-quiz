/* Cerebrum Quiz — mode "⚽ Piala Duo": turnamen gugur tim 2 orang (terinspirasi piala dunia, desain orisinal).
 * - Peserta diacak jadi tim berisi 2 orang (jumlah ganjil → 1 tim bertiga), tiap tim dapat bendera negara acak.
 * - Bagan gugur dua sisi: Babak 32/16 Besar → Perempat Final → Semifinal → Final + Perebutan Juara 3.
 * - Semua laga dalam satu babak dimainkan bersamaan dengan soal yang sama. Tim kalah tersingkir (jadi penonton).
 * - Poin tim per soal = rata-rata poin anggota yang hadir × 2 (adil untuk tim bertiga). Seri → jumlah benar → kecepatan → 🎲 adu penalti.
 * Poka-yoke: host otoritatif, jawaban penonton/tersingkir ditolak (isPrevWinner), minimal 4 pemain, bagan dihitung ulang dari data, bukan dari input.
 */
(() => {
  "use strict";
  const C = window.CQ;
  if (!C) return;
  const { Host, Player, render, esc, avHtml, Sfx, Music, toast, confetti, answerButtons, shuffle, explainOf, explainHtml, readThenCountdown, hostQDecor } = C;

  const NATIONS = [["🇧🇷", "Brasil"], ["🇦🇷", "Argentina"], ["🇫🇷", "Prancis"], ["🇩🇪", "Jerman"], ["🇪🇸", "Spanyol"], ["🇵🇹", "Portugal"], ["🇳🇱", "Belanda"], ["🇮🇹", "Italia"],
    ["🇯🇵", "Jepang"], ["🇰🇷", "Korea"], ["🇮🇩", "Indonesia"], ["🇲🇽", "Meksiko"], ["🇨🇦", "Kanada"], ["🇺🇸", "Amerika"], ["🇺🇾", "Uruguay"], ["🇨🇴", "Kolombia"],
    ["🇲🇦", "Maroko"], ["🇸🇳", "Senegal"], ["🇳🇬", "Nigeria"], ["🇬🇭", "Ghana"], ["🇪🇬", "Mesir"], ["🇸🇦", "Arab Saudi"], ["🇦🇺", "Australia"], ["🇧🇪", "Belgia"],
    ["🇭🇷", "Kroasia"], ["🇨🇭", "Swiss"], ["🇳🇴", "Norwegia"], ["🇸🇪", "Swedia"], ["🇩🇰", "Denmark"], ["🇵🇱", "Polandia"], ["🇹🇷", "Turki"], ["🇲🇾", "Malaysia"],
    ["🇹🇭", "Thailand"], ["🇻🇳", "Vietnam"], ["🇨🇱", "Cile"], ["🇵🇪", "Peru"], ["🇪🇨", "Ekuador"], ["🇨🇲", "Kamerun"], ["🇨🇮", "Pantai Gading"], ["🇮🇷", "Iran"]];
  const MIN_PLAYERS = 4;
  const roundName = (m, bronze) => (m === 1 ? (bronze ? "Final & Perebutan Juara 3" : "Final") : m === 2 ? "Semifinal" : m === 4 ? "Perempat Final" : `Babak ${m * 2} Besar`);
  const tLabel = (t) => (t ? `${t.flag} ${esc(t.name)}` : "❔ TBD");

  const rulesHtml = (compact = false) => `<ul class="rules pd-rules${compact ? " compact" : ""}">
    <li>🎲 Peserta <b>diacak jadi tim berisi 2 orang</b> (kalau ganjil, 1 tim bertiga). Tiap tim dapat bendera negara acak.</li>
    <li>🏟️ Tim diundi ke <b>bagan gugur</b>. Setiap babak: semua laga main <b>bersamaan</b> dengan soal yang sama.</li>
    <li>✅ Benar = <b>100 poin + bonus cepat (maks 50)</b>. Poin tim tiap soal = rata-rata anggota × 2 — kompak itu kunci!</li>
    <li>❌ Tim dengan poin lebih kecil di akhir babak <b>tersingkir</b> dan jadi penonton. Pemenang lanjut ke babak berikutnya.</li>
    <li>🤝 Seri? Ditentukan dari <b>jumlah jawaban benar</b> → <b>kecepatan</b> → <b>🎲 adu penalti</b>.</li>
    <li>🥉 Kalah di semifinal? Masih ada <b>Perebutan Juara 3</b> bersamaan dengan Final. 🏆 Juara = pemenang Final!</li>
  </ul>`;

  // ---------- Bagan dua sisi (orisinal) ----------
  function bracketHtml(B, { cur = -1, me = null, phone = false } = {}) {
    if (!B || !B.rounds.length) return "";
    const R = B.rounds.length, box = (m, ri) => {
      if (!m) return `<div class="pd-m empty"><div class="pd-t">❔</div><div class="pd-t">❔</div></div>`;
      const row = (t, s, w) => `<div class="pd-t${w === true ? " win" : w === false ? " lose" : ""}${t && me != null && t.id === me ? " me" : ""}"><span class="pd-f">${t ? t.flag : "❔"}</span><span class="pd-n">${t ? esc(t.name) : "?"}</span>${s != null ? `<b>${s}</b>` : ""}</div>`;
      const done = m.w != null;
      return `<div class="pd-m${ri === cur ? " live" : ""}${m.bye ? " bye" : ""}">${row(m.a, m.bye ? null : m.sa, done ? m.w === m.a : null)}${m.bye ? `<div class="pd-t bye">— lolos otomatis</div>` : row(m.b, m.sb, done ? m.w === m.b : null)}</div>`;
    };
    const col = (ri, side) => {
      const ms = B.rounds[ri].matches, half = Math.ceil(ms.length / 2);
      const list = ms.length === 1 ? [] : side === "L" ? ms.slice(0, half) : ms.slice(half);
      return `<div class="pd-col">${list.map((m) => box(m, ri)).join("")}</div>`;
    };
    const finalR = B.rounds[R - 1], fin = finalR && finalR.matches.length === 1 ? finalR.matches[0] : null;
    const left = [], right = [];
    for (let ri = 0; ri < (fin ? R - 1 : R); ri++) { left.push(col(ri, "L")); right.unshift(col(ri, "R")); }
    const champ = fin && fin.w ? fin.w : null;
    return `<div class="pd-bracket${phone ? " phone" : ""}">
      <div class="pd-side">${left.join("")}${placeholders(B, "L")}</div>
      <div class="pd-center">
        <div class="pd-champ">${champ ? `<span class="pd-cup">🏆</span><b>${tLabel(champ)}</b><small>JUARA</small>` : `<span class="pd-cup">🏆</span><small>JUARA</small><b>?</b>`}</div>
        ${fin ? box(fin, R - 1) : `<div class="pd-m empty"><div class="pd-t">❔</div><div class="pd-t">❔</div></div>`}
        ${B.bronze ? `<div class="pd-bz"><small>🥉 Perebutan Juara 3</small>${box(B.bronze, R - 1)}</div>` : ""}
      </div>
      <div class="pd-side r">${placeholders(B, "R")}${right.join("")}</div>
    </div>`;
  }
  // kolom kosong untuk babak yang belum dimainkan (selain final)
  function placeholders(B, side) {
    const out = [];
    let m = B.rounds[B.rounds.length - 1].matches.length / 2;
    if (B.rounds[B.rounds.length - 1].matches.length === 1) return "";
    for (; m >= 1; m /= 2) {
      if (m === 1) break; // final ada di tengah
      const n = Math.max(1, m / 2);
      out.push(`<div class="pd-col">${Array.from({ length: n }, () => `<div class="pd-m empty"><div class="pd-t">❔</div><div class="pd-t">❔</div></div>`).join("")}</div>`);
    }
    return side === "L" ? out.join("") : out.reverse().join("");
  }

  // ---------- Deck ----------
  function poolOf(src) {
    let pool = window.QUESTIONS || [];
    if (src && src.pool) pool = src.pool;
    else if (src && window.APP_BANK && src.types) pool = window.APP_BANK.q.filter((q) => src.types.includes(q.cat));
    return C.safeDeck(pool, "duo");
  }
  const opts = (q) => { if (q.a.length < 4) return { ...q }; const o = shuffle(q.a.map((_, i) => i)); return { ...q, a: o.map((i) => q.a[i]), c: o.indexOf(q.c) }; };

  // =========================================================
  //  HOST
  // =========================================================
  Host.pdSetup = function () {
    const go = () => this.pdSettings();
    if (this.pickSource) this.pickSource("⚽ Piala Duo", go, () => this.chooseMode()); else go();
  };
  Host.pdSettings = function () {
    let n = 3, t = 15;
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="kicker">⚽ Piala Duo · Turnamen Gugur</div>
        <h1 class="logo" style="font-size:clamp(28px,4vw,46px)">Berdua, <span class="hl">rebut piala!</span></h1>
        <div class="card" style="max-width:760px;width:100%">
          <b>Soal per babak</b>
          <div class="chips" id="cnt">${[3, 5, 7].map((c) => `<button class="chip${c === n ? " on" : ""}" data-v="${c}">${c} soal</button>`).join("")}</div>
          <b>Waktu per soal</b>
          <div class="chips" id="tm">${[10, 15, 20].map((s) => `<button class="chip${s === t ? " on" : ""}" data-v="${s}">${s} detik</button>`).join("")}</div>
          <p class="muted" style="margin:0">📚 Soal: <b>${this.src ? esc(this.src.label) : "Soal bawaan (Product Knowledge, UTBK, CPNS, SEO)"}</b> · minimal ${MIN_PLAYERS} pemain</p>
          <details class="sq-det" open><summary><b>📜 Aturan Piala Duo</b></summary>${rulesHtml(true)}</details>
          <button class="btn green" id="go">Buat Room →</button>
        </div>
        <button class="btn ghost" id="back">← Pilih mode lain</button>
      </div>`);
    const chips = (id, set) => document.querySelectorAll(`#${id} .chip`).forEach((b) => b.onclick = () => {
      document.querySelectorAll(`#${id} .chip`).forEach((x) => x.classList.remove("on")); b.classList.add("on"); set(+b.dataset.v); Sfx.tick();
    });
    chips("cnt", (v) => n = v); chips("tm", (v) => t = v);
    document.getElementById("go").onclick = (e) => { e.target.disabled = true; this.mode = "duo"; this.pdPer = n; this.time = t; this.nQ = n; this.open(); };
    document.getElementById("back").onclick = () => this.chooseMode();
  };

  const teamOf = (H, p) => p && H.pd && H.pd.teams.find((t) => t.members.includes(p.key));
  // Penonton (tersingkir / tidak punya tim / timnya tidak sedang main) tidak boleh menjawab
  const prevW = Host.isPrevWinner;
  Host.isPrevWinner = function (p) {
    if (this.mode === "duo" && this.pd) { const t = teamOf(this, p); return !t || !this.pd.live.has(t.id); }
    return prevW ? prevW.call(this, p) : false;
  };

  Host.pdStart = function () {
    const online = this.onlinePlayers();
    if (online.length < MIN_PLAYERS) { toast(`⚠️ Piala Duo butuh minimal ${MIN_PLAYERS} pemain online (2 tim).`); return this.lobby(); }
    for (const p of this.players.values()) if (!p.online) this.players.delete(p.key);
    const pool = poolOf(this.src);
    if (!pool.length) { toast("⚠️ Tidak ada soal valid untuk sumber ini. Pilih sumber soal lain."); return this.lobby(); }
    Music.start("quiz");
    // tim acak isi 2 (ganjil → tim terakhir bertiga)
    const ps = shuffle(online), teams = [], nat = shuffle(NATIONS);
    for (let i = 0; i + 1 < ps.length; i += 2) teams.push({ id: teams.length, flag: nat[teams.length % nat.length][0], name: nat[teams.length % nat.length][1], members: [ps[i].key, ps[i + 1].key] });
    if (ps.length % 2) teams[teams.length - 1].members.push(ps[ps.length - 1].key);
    // bagan: ukuran pangkat 2, bye untuk tim teratas
    let size = 2; while (size < teams.length) size *= 2;
    const order = shuffle(teams), matches = [];
    for (let i = 0; i < size / 2; i++) {
      const a = order[i] || null, b = order[size - 1 - i] || null;
      matches.push(b ? { a, b, sa: 0, sb: 0, ok: [0, 0], tm: [0, 0], w: null } : { a, b: null, bye: true, w: a });
    }
    // susun ulang agar bye tersebar kiri-kanan
    const lm = [], rm = []; matches.forEach((m, i) => (i % 2 ? rm : lm).push(m));
    this.pd = { teams, size, rounds: [{ matches: [...lm, ...rm], final: size === 2 }], bronze: null, ri: 0, qn: 0, live: new Set(), pool: shuffle(pool), pi: 0, champ: null, third: null, runner: null };
    for (const p of this.players.values()) { p.score = 0; p.pdOk = 0; p.pdPts = 0; p.streak = 0; }
    this.deck = []; this.qi = -1;
    this.phase = "draw";
    const tt = (t) => ({ id: t.id, flag: t.flag, name: t.name, mem: t.members.map((k) => { const p = this.players.get(k); return p ? { n: p.name, av: p.av } : null; }).filter(Boolean) });
    this.onlinePlayers().forEach((p) => { const t = teamOf(this, p); this.send(p, { t: "getready", mode: "duo", team: t ? tt(t) : null, nt: teams.length, per: this.pdPer, br: this.pdBr() }); });
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:18px">
        <div class="kicker">⚽ Piala Duo · ${teams.length} tim · ${this.pdPer} soal per babak</div>
        <div class="title-pill">🎲 Undian Tim</div>
        <div class="pd-teams">${teams.map((t, i) => `<div class="pd-tc" style="animation-delay:${(i * 0.12).toFixed(2)}s"><span class="pd-big">${t.flag}</span><b>${esc(t.name)}</b><small>${t.members.map((k) => { const p = this.players.get(k); return p ? `${avHtml(p.av)} ${esc(p.name)}` : ""; }).join(" · ")}</small></div>`).join("")}</div>
        ${bracketHtml(this.pd)}
        <details class="sq-det"><summary><b>📜 Aturan</b></summary>${rulesHtml(true)}</details>
      </div>
      <div class="host-actions"><button class="btn green" id="nextBtn">Kick-off ${roundName(this.pd.rounds[0].matches.length)} ⚽</button></div>`);
    Sfx.go(); confetti(1500);
    document.getElementById("nextBtn").onclick = () => { if (this.phase === "draw") this.pdRoundIntro(); };
    this.autoNext("pdintro", 15);
  };
  // bagan ringkas untuk HP (tanpa data pemain)
  Host.pdBr = function () {
    const tm = (t) => (t ? { id: t.id, flag: t.flag, name: t.name } : null);
    const mm = (m) => m && { a: tm(m.a), b: tm(m.b), sa: m.sa, sb: m.sb, w: m.w ? tm(m.w) : null, bye: !!m.bye };
    return { size: this.pd.size, rounds: this.pd.rounds.map((r) => ({ matches: r.matches.map(mm), final: !!r.final })), bronze: this.pd.bronze ? mm(this.pd.bronze) : null, ri: this.pd.ri };
  };
  const relink = (br) => { // samakan objek tim agar perbandingan pemenang (===) bekerja di HP
    const ids = new Map(); const fix = (t) => { if (!t) return null; if (!ids.has(t.id)) ids.set(t.id, t); return ids.get(t.id); };
    const fm = (m) => { if (!m) return m; m.a = fix(m.a); m.b = fix(m.b); m.w = m.w ? fix(m.w) : null; return m; };
    br.rounds.forEach((r) => r.matches.forEach(fm)); if (br.bronze) fm(br.bronze); return br;
  };
  Host.pdLiveMatches = function () { const r = this.pd.rounds[this.pd.ri]; return [...r.matches.filter((m) => !m.bye), ...(this.pd.bronze && r.final ? [this.pd.bronze] : [])]; };
  Host.pdMatchOf = function (t) { return t && this.pdLiveMatches().find((m) => m.a === t || m.b === t); };

  Host.pdRoundIntro = function () {
    const pd = this.pd, r = pd.rounds[pd.ri], live = this.pdLiveMatches();
    pd.live = new Set(live.flatMap((m) => [m.a.id, m.b.id])); pd.qn = 0;
    live.forEach((m) => { m.sa = 0; m.sb = 0; m.ok = [0, 0]; m.tm = [0, 0]; m.w = null; });
    const name = roundName(r.matches.length, !!(r.final && pd.bronze));
    this.phase = "intro";
    for (const p of this.players.values()) {
      const t = teamOf(this, p), m = this.pdMatchOf(t);
      this.send(p, { t: "pdround", stage: "intro", name, br: this.pdBr(), team: t ? t.id : null, live: !!m, vs: m ? (m.a === t ? m.b : m.a) && { flag: (m.a === t ? m.b : m.a).flag, name: (m.a === t ? m.b : m.a).name } : null, bronze: !!(m && m === pd.bronze), per: this.pdPer });
    }
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:18px">
        <div class="kicker">⚽ Piala Duo · ${this.pdPer} soal</div>
        <div class="title-pill">${name}</div>
        <div class="pd-vslist">${live.map((m) => `<div class="pd-vs${m === pd.bronze ? " bz" : ""}">${m === pd.bronze ? "<small>🥉 Juara 3</small>" : r.final ? "<small>🏆 FINAL</small>" : ""}<span>${tLabel(m.a)}</span><b>VS</b><span>${tLabel(m.b)}</span></div>`).join("")}</div>
        ${r.matches.some((m) => m.bye) ? `<p class="foot">Lolos otomatis (bye): ${r.matches.filter((m) => m.bye).map((m) => tLabel(m.a)).join(", ")}</p>` : ""}
        ${bracketHtml(pd, { cur: pd.ri })}
        <div class="big-emoji" id="cd" style="font-size:44px">⚽</div>
      </div>
      <div class="host-actions"><button class="btn green" id="nextBtn">Mulai ${name} ▶</button></div>`);
    Sfx.gong();
    const btn = document.getElementById("nextBtn");
    btn.onclick = () => {
      if (this.phase !== "intro") return;
      btn.disabled = true; this.phase = "countdown";
      const cd = document.getElementById("cd"); let n = 3; cd.style.fontSize = "120px"; cd.textContent = n; Sfx.tickLow();
      const id = setInterval(() => { n--; if (n > 0) { cd.textContent = n; Sfx.tickLow(); } else { clearInterval(id); this.pdNext(); } }, 1000);
    };
    this.autoNext("pdround:" + pd.ri, 12);
  };

  const scoreLine = (m) => `${m.a.flag} <b>${m.sa}</b> – <b>${m.sb}</b> ${m.b.flag}`;
  Host.pdQuestionMsg = function (p) {
    const q = this.deck[this.qi], t = teamOf(this, p), m = this.pdMatchOf(t), r = this.pd.rounds[this.pd.ri];
    return { t: "question", pd: true, qi: this.qi, q: q.q, a: q.a, time: this.time, left: Math.max(1, Math.round(this.time - Math.max(0, (Date.now() - this.qStart) / 1000))), read: 0,
      qn: this.pd.qn, per: this.pdPer, round: roundName(r.matches.length, !!(r.final && this.pd.bronze)), spect: !m,
      mt: m ? { a: { flag: m.a.flag, name: m.a.name }, b: { flag: m.b.flag, name: m.b.name }, sa: m.sa, sb: m.sb, mine: m.a === t ? "a" : "b" } : null };
  };
  Host.pdNext = function () {
    const pd = this.pd;
    if (!pd || (this.phase !== "countdown" && this.phase !== "reveal")) return;
    if (pd.qn >= this.pdPer) return this.pdRoundEnd();
    if (pd.pi >= pd.pool.length) { pd.pool = shuffle(pd.pool); pd.pi = 0; }
    this.deck.push(opts(pd.pool[pd.pi++])); this.qi = this.deck.length - 1; pd.qn++;
    const q = this.deck[this.qi], live = this.pdLiveMatches(), r = pd.rounds[pd.ri];
    this.phase = "question"; this.answers = new Map(); this.qStart = Date.now(); this.dcUpdate && this.dcUpdate();
    render(`
      <div class="q-head">${esc(q.q)}</div>
      <div class="q-mid">
        <div class="timer" id="timer">${this.time}</div>
        <div class="pd-live">${live.map((m) => `<span class="pd-sc${m === pd.bronze ? " bz" : ""}">${scoreLine(m)}</span>`).join("")}</div>
        <div class="ans-count"><b id="ansNum">0</b>Jawaban</div>
      </div>
      <div class="answered" id="answered"></div>
      ${answerButtons(q)}
      <div class="q-progress">⚽ ${roundName(r.matches.length, !!(r.final && pd.bronze))} · Soal ${pd.qn}/${this.pdPer} · PIN ${this.pin}</div>
      <div class="host-actions"><button class="btn white" id="nextBtn">Lewati ⏭</button></div>`);
    document.getElementById("nextBtn").onclick = () => this.pdReveal();
    hostQDecor && hostQDecor(this.qi, pd.qn, this.pdPer, q.q);
    this.drawAnswered();
    this.onlinePlayers().forEach((p) => this.send(p, this.pdQuestionMsg(p)));
    Sfx.go();
    this.stopTimer = readThenCountdown(0, this.time, () => {}, (left) => {
      const t = document.getElementById("timer"); if (!t) return;
      t.textContent = left; t.classList.toggle("low", left <= 5); Sfx.countdownTick(left);
    }, () => this.pdReveal());
  };
  Host.pdReveal = function () {
    if (this.phase !== "question") return;
    this.phase = "reveal"; this.stopTimer && this.stopTimer();
    const pd = this.pd, q = this.deck[this.qi], live = this.pdLiveMatches();
    const ptsOf = (p) => { const a = this.answers.get(p.key); if (!a || a.choice !== q.c) return 0; return 100 + Math.round(50 * Math.max(0, 1 - a.elapsed / this.time)); };
    const res = new Map();
    for (const m of live) [m.a, m.b].forEach((t, side) => {
      const mem = t.members.map((k) => this.players.get(k)).filter((p) => p && (p.online || this.answers.has(p.key)));
      let sum = 0, ok = 0, tm = 0;
      for (const p of mem) { const v = ptsOf(p); sum += v; if (v) { ok++; tm += this.answers.get(p.key).elapsed; p.pdOk++; } p.pdPts += v; p.score += v; res.set(p.key, v); }
      const add = mem.length ? Math.round((sum / mem.length) * 2) : 0;
      if (side === 0) m.sa += add; else m.sb += add;
      m.ok[side] += ok; m.tm[side] += tm;
      t._last = add;
    });
    const last = pd.qn >= this.pdPer;
    for (const p of this.players.values()) {
      const a = this.answers.get(p.key), t = teamOf(this, p), m = this.pdMatchOf(t);
      this.send(p, { t: "pdres", answered: !!a, correct: !!a && a.choice === q.c, pts: res.get(p.key) || 0, right: q.a[q.c], exp: explainOf(q), spect: !m,
        mt: m ? { a: { flag: m.a.flag, name: m.a.name }, b: { flag: m.b.flag, name: m.b.name }, sa: m.sa, sb: m.sb, mine: m.a === t ? "a" : "b", add: t._last } : null, qn: pd.qn, per: this.pdPer });
    }
    render(`
      <div class="q-head">${esc(q.q)}</div>
      <div class="pd-reveal">
        <div class="sq-ans">✅ ${esc(q.a[q.c])}</div>
        <div class="pd-vslist">${live.map((m) => `<div class="pd-vs score${m === pd.bronze ? " bz" : ""}"><span>${tLabel(m.a)} <small>+${m.a._last}</small></span><b>${m.sa} – ${m.sb}</b><span><small>+${m.b._last}</small> ${tLabel(m.b)}</span></div>`).join("")}</div>
      </div>
      ${explainHtml(q.a[q.c], explainOf(q), "host")}
      <div class="host-actions"><button class="btn ${last ? "green" : "white"}" id="nextBtn">${last ? "Lihat hasil babak 🏁" : "Soal berikutnya ▶"}</button></div>`);
    Sfx.gong();
    document.getElementById("nextBtn").onclick = () => this.pdNext();
    this.autoNext("pdrev:" + this.qi, last ? 7 : 9);
  };
  // Pemenang laga: poin → jumlah benar → total waktu benar lebih kecil → adu penalti acak
  const decide = (m) => {
    if (m.sa !== m.sb) return { w: m.sa > m.sb ? m.a : m.b, how: "" };
    if (m.ok[0] !== m.ok[1]) return { w: m.ok[0] > m.ok[1] ? m.a : m.b, how: "lebih banyak jawaban benar" };
    if (m.tm[0] !== m.tm[1] && m.ok[0] > 0) return { w: m.tm[0] < m.tm[1] ? m.a : m.b, how: "lebih cepat menjawab" };
    return { w: Math.random() < 0.5 ? m.a : m.b, how: "🎲 adu penalti" };
  };
  Host.pdRoundEnd = function () {
    if (this.phase !== "reveal") return;
    const pd = this.pd, r = pd.rounds[pd.ri], live = this.pdLiveMatches(), notes = [];
    const losers = [];
    for (const m of live) { const d = decide(m); m.w = d.w; m.how = d.how; const l = m.w === m.a ? m.b : m.a; if (m !== pd.bronze) losers.push(l); if (d.how) notes.push(`${tLabel(m.w)} menang karena ${d.how}`); }
    let done = false;
    if (r.final) {
      const f = r.matches[0]; pd.champ = f.w; pd.runner = f.w === f.a ? f.b : f.a; pd.third = pd.bronze ? pd.bronze.w : null; done = true;
    } else {
      const win = r.matches.map((m) => m.w), next = [];
      for (let i = 0; i < win.length; i += 2) next.push({ a: win[i], b: win[i + 1], sa: 0, sb: 0, ok: [0, 0], tm: [0, 0], w: null });
      const nr = { matches: next };
      if (next.length === 1) { nr.final = true; if (r.matches.length === 2) { const L = r.matches.map((m) => (m.w === m.a ? m.b : m.a)); pd.bronze = { a: L[0], b: L[1], sa: 0, sb: 0, ok: [0, 0], tm: [0, 0], w: null }; } }
      pd.rounds.push(nr);
    }
    const semiLosers = !r.final && r.matches.length === 2;
    const nextName = done ? "" : roundName(pd.rounds[pd.ri + 1].matches.length, !!(pd.rounds[pd.ri + 1].final && pd.bronze));
    this.phase = "roundend";
    for (const p of this.players.values()) {
      const t = teamOf(this, p), m = live.find((x) => x.a === t || x.b === t);
      let st = "spect";
      if (m) st = m.w === t ? (done ? (m === pd.bronze ? "third" : "champ") : "adv") : (done ? (m === pd.bronze ? "fourth" : "runner") : semiLosers ? "bronze" : "out");
      this.send(p, { t: "pdround", stage: "end", st, next: nextName, br: this.pdBr(), team: t ? t.id : null, how: m && m.how ? m.how : "" });
    }
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:18px">
        <div class="title-pill">🏁 Hasil ${roundName(r.matches.length, !!(r.final && pd.bronze))}</div>
        <div class="pd-vslist">${live.map((m) => `<div class="pd-vs score done${m === pd.bronze ? " bz" : ""}"><span class="${m.w === m.a ? "w" : "l"}">${tLabel(m.a)}</span><b>${m.sa} – ${m.sb}</b><span class="${m.w === m.b ? "w" : "l"}">${tLabel(m.b)}</span></div>`).join("")}</div>
        ${notes.length ? `<p class="foot">🤝 ${notes.join(" · ")}</p>` : ""}
        ${losers.length && !done ? `<p class="foot">${semiLosers ? "🥉 Lanjut ke Perebutan Juara 3" : "❌ Tersingkir"}: ${losers.map(tLabel).join(", ")}</p>` : ""}
        ${bracketHtml(pd, { cur: pd.ri })}
      </div>
      <div class="host-actions"><button class="btn green" id="nextBtn">${done ? "🏆 Upacara Juara" : `Lanjut ke ${nextName} ▶`}</button></div>`);
    Sfx.fanfare && Sfx.fanfare();
    document.getElementById("nextBtn").onclick = () => { if (this.phase !== "roundend") return; if (done) this.pdFinish(); else { pd.ri++; this.pdRoundIntro(); } };
    this.autoNext("pdend:" + pd.ri, 12);
  };
  Host.pdFinish = function () {
    this.phase = "end"; this.stopTimer && this.stopTimer(); Music.stop(); this.dcUpdate && this.dcUpdate();
    const pd = this.pd, pod = [[pd.champ, "🥇", "Juara"], [pd.runner, "🥈", "Runner-up"], [pd.third, "🥉", "Juara 3"]].filter((x) => x[0]);
    const mem = (t) => t.members.map((k) => this.players.get(k)).filter(Boolean);
    const mvp = [...this.players.values()].sort((a, b) => b.pdPts - a.pdPts || b.pdOk - a.pdOk)[0];
    for (const p of this.players.values()) {
      const t = teamOf(this, p), place = pod.findIndex((x) => x[0] === t);
      this.send(p, { t: "end", mode: "duo", place, champ: pd.champ && { flag: pd.champ.flag, name: pd.champ.name, mem: mem(pd.champ).map((x) => x.name) }, pts: p.pdPts, ok: p.pdOk, mvp: mvp ? mvp.name : null, br: this.pdBr() });
    }
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:18px">
        <div class="pd-trophy">🏆</div>
        <div class="title-pill">${pd.champ.flag} ${esc(pd.champ.name)} JUARA PIALA DUO!</div>
        <div class="pd-podium">${pod.map(([t, md, lb], i) => `<div class="pd-pod p${i}"><span class="pd-md">${md}</span><span class="pd-big">${t.flag}</span><b>${esc(t.name)}</b><small>${lb}</small><div>${mem(t).map((p) => `${avHtml(p.av)} ${esc(p.name)}`).join("<br>")}</div></div>`).join("")}</div>
        ${mvp && mvp.pdPts ? `<div class="sq-mvp">⭐ Pemain terbaik turnamen: ${avHtml(mvp.av)} <b>${esc(mvp.name)}</b> · ${mvp.pdOk} benar · ${mvp.pdPts} poin</div>` : ""}
        ${bracketHtml(pd)}
        <div class="row">
          <button class="btn green" id="againBtn">🔁 Main lagi</button>
          <button class="btn ghost" id="homeBtn">Selesai</button>
        </div>
      </div>`);
    setTimeout(() => { Sfx.fanfare(); confetti(5000); }, 600);
    setTimeout(() => { if (this.phase === "end") Music.start("end"); }, 3200);
    document.getElementById("againBtn").onclick = () => {
      for (const p of this.players.values()) this.send(p, { t: "lobby" });
      [...this.players.values()].filter((p) => !p.online).forEach((p) => this.players.delete(p.key));
      this.deck = []; this.pd = null; this.lobby();
    };
    document.getElementById("homeBtn").onclick = () => {
      if (!confirm("Tutup room ini? Semua pemain akan terputus.")) return;
      try { this.peer.destroy(); } catch {}
      this.players.clear(); location.href = location.pathname;
    };
  };

  // Kartu mode
  const origChoose = Host.chooseMode;
  if (origChoose) Host.chooseMode = function () {
    origChoose.call(this);
    const modes = document.querySelector(".modes"); if (!modes) return;
    modes.insertAdjacentHTML("beforeend", `<button class="mode-card duo" id="mDuo">
      <span class="mode-tag">TIM 2 ORANG</span>
      <span class="mode-ico">⚽</span><b>Piala Duo: Turnamen Gugur</b>
      <small>Peserta diacak jadi tim berdua dengan bendera negara. Menang lanjut, kalah tersingkir — sampai Final & Juara 3!</small>
    </button>`);
    document.getElementById("mDuo").onclick = () => { Sfx.tick(); this.pdSetup(); };
  };

  // =========================================================
  //  PEMAIN (HP)
  // =========================================================
  const top = (left, right) => `<div class="p-top"><span>${left}</span><span>${right}</span></div>`;
  const bottom = (P, right) => `<div class="p-bottom"><span>${avHtml(P.av)} ${esc(P.name)}</span><span class="score-tag">${right}</span></div>`;
  const mtHtml = (mt) => mt ? `<div class="pd-mt"><span class="${mt.mine === "a" ? "me" : ""}">${mt.a.flag} ${esc(mt.a.name)}</span><b>${mt.sa} – ${mt.sb}</b><span class="${mt.mine === "b" ? "me" : ""}">${esc(mt.b.name)} ${mt.b.flag}</span></div>` : "";
  const origM = Player.mOnMsg;
  Player.mOnMsg = function (m) {
    if (this.pdOnMsg(m)) return true;
    return origM ? origM.call(this, m) : false;
  };
  Player.pdOnMsg = function (m) {
    switch (m.t) {
      case "getready":
        if (m.mode !== "duo") { if (this.mode === "duo") this.mode = "classic"; return false; }
        this.mode = "duo"; this.pdTeam = m.team; this.score = 0;
        render(`${top("⚽ Piala Duo", `${m.nt} tim`)}
          <div class="p-board">
            ${m.team ? `<div class="pd-my"><span class="pd-big">${m.team.flag}</span><div>Kamu di tim <b>${esc(m.team.name)}</b>!<small>Rekan setim: ${m.team.mem.filter((x) => x.n !== this.name).map((x) => `${avHtml(x.av)} <b>${esc(x.n)}</b>`).join(", ") || "-"}</small></div></div>` : `<div class="pd-my">👀 Kamu menonton turnamen ini.</div>`}
            ${bracketHtml(relink(m.br), { me: m.team ? m.team.id : null, phone: true })}
            <h3>📜 Aturan</h3>${rulesHtml(true)}
            <p class="foot" style="text-align:center">Tunggu kick-off dari host…</p>
          </div>${bottom(this, m.team ? m.team.flag : "👀")}`);
        Sfx.go(); return true;
      case "pdround": {
        if (this.mode !== "duo") return false;
        const br = relink(m.br), me = m.team;
        if (m.stage === "intro") {
          render(`${top("⚽ Piala Duo", esc(m.name))}
            <div class="p-board">
              <div class="title-pill">${esc(m.name)}</div>
              ${m.live ? `<div class="pd-my big">${m.bronze ? "🥉 Perebutan Juara 3 melawan" : "Lawanmu:"}<b>${m.vs ? `${m.vs.flag} ${esc(m.vs.name)}` : "?"}</b><small>${m.per} soal — jawab cepat & kompak!</small></div>` : `<div class="pd-my">👀 Timmu tidak bermain di babak ini — tonton & dukung!</div>`}
              ${bracketHtml(br, { me, phone: true, cur: br.ri })}
            </div>${bottom(this, "⚽")}`);
          Sfx.gong(); return true;
        }
        const T = { adv: ["🎉", `LOLOS ke ${esc(m.next)}!`, "happy"], out: ["😢", "Timmu tersingkir…", "sad"], bronze: ["🥉", "Kalah di semifinal — main di Perebutan Juara 3!", "sad"],
          champ: ["🏆", "JUARA PIALA DUO!", "happy"], runner: ["🥈", "Runner-up! Hebat sampai final!", "happy"], third: ["🥉", "JUARA 3!", "happy"], fourth: ["🎖️", "Peringkat 4 — perjuangan luar biasa!", "sad"], spect: ["👀", "Babak selesai", ""] }[m.st] || ["⚽", "Babak selesai", ""];
        render(`${top("⚽ Piala Duo", "Hasil babak")}
          <div class="p-board">
            <div class="big-emoji">${T[0]}</div><h2 style="text-align:center;margin:0">${T[1]}</h2>
            ${m.how ? `<p class="foot" style="text-align:center">Ditentukan karena ${esc(m.how)}</p>` : ""}
            ${m.st === "out" ? `<p class="foot" style="text-align:center">Kamu tetap bisa menonton & ikut menebak sampai final 👀</p>` : ""}
            ${bracketHtml(br, { me, phone: true, cur: br.ri })}
          </div>${bottom(this, T[0])}`);
        ["adv", "champ", "third", "runner"].includes(m.st) ? (Sfx.fanfare && Sfx.fanfare(), m.st === "champ" && confetti(3000)) : m.st !== "spect" && Sfx.wrong();
        return true;
      }
      case "question":
        if (!m.pd) return false;
        this.mode = "duo"; this.pdQuestion(m); return true;
      case "pdres": this.pdResult(m); return true;
      case "end":
        if (m.mode !== "duo") return false;
        this.pdEnd(m); return true;
      case "lobby": if (this.mode === "duo") this.mode = "classic"; return false;
    }
    return false;
  };
  Player.pdQuestion = function (m) {
    this.stopTimer && this.stopTimer();
    render(`${top(`⚽ ${esc(m.round)}`, `<span id="pt">⏱ ${m.left}</span>`)}
      ${mtHtml(m.mt)}
      <div class="p-q">${m.spect ? `<span class="hots-tag">👀 MENONTON</span><br>` : ""}${esc(m.q)}</div>
      ${m.spect ? `<p class="foot" style="text-align:center">Timmu tidak bermain di laga ini — tebak dalam hati ya!</p>${answerButtons({ a: m.a })}` : answerButtons({ a: m.a }, { clickable: true, cls: "p-answers" })}
      ${bottom(this, `Soal ${m.qn}/${m.per}`)}`);
    let sent = false;
    if (!m.spect) document.querySelectorAll(".p-answers .ans").forEach((b) => b.onclick = () => {
      if (sent || b.disabled) return; sent = true;
      try { navigator.vibrate && navigator.vibrate(40); } catch {}
      Sfx.tick(); this.conn.send({ t: "answer", qi: m.qi, choice: +b.dataset.i });
      b.classList.add("picked"); document.querySelectorAll(".p-answers .ans").forEach((x) => { if (x !== b) x.classList.add("dim"); });
    });
    this.stopTimer = readThenCountdown(0, m.left, () => {}, (l) => { const el = document.getElementById("pt"); if (el) el.textContent = `⏱ ${l}`; }, () => {
      if (!sent && !m.spect) this.waiting("Waktu habis! ⌛", "Semoga rekan setimmu menjawab…", "⌛");
    });
  };
  Player.pdResult = function (m) {
    this.stopTimer && this.stopTimer();
    const ok = m.correct;
    render(`${top("⚽ Piala Duo", `Soal ${m.qn}/${m.per}`)}
      <div class="result-screen ${m.spect ? "" : ok ? "ok" : "bad"}">
        <div class="res-char">${avHtml(this.av, "xl " + (m.spect ? "" : ok ? "happy" : "sad"))}<span class="res-badge">${m.spect ? "👀" : ok ? "⚽" : m.answered ? "❌" : "😴"}</span></div>
        <h2 class="result-title">${m.spect ? "Kamu menonton" : ok ? `GOOL! +${m.pts}` : m.answered ? "Meleset!" : "Tidak menjawab"}</h2>
        ${m.mt ? `<div class="points-pill">Timmu +${m.mt.add} poin soal ini</div>` : ""}
      </div>
      ${mtHtml(m.mt)}
      ${explainHtml(m.right, m.exp || "", "phone")}
      ${bottom(this, `${this.score = (this.score || 0) + (m.pts || 0)}`)}`);
    if (!m.spect) ok ? Sfx.correct() : Sfx.wrong();
  };
  Player.pdEnd = function (m) {
    this._ended = true;
    const P = ["🥇 JUARA!", "🥈 Runner-up!", "🥉 Juara 3!"][m.place];
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:18px">
        <div class="pd-trophy">${m.place === 0 ? "🏆" : m.place > 0 ? ["", "🥈", "🥉"][m.place] : "⚽"}</div>
        <div class="title-pill">${P || "Turnamen selesai!"}</div>
        ${m.champ ? `<p style="text-align:center;margin:0">Juara: <b>${m.champ.flag} ${esc(m.champ.name)}</b><br><small>${m.champ.mem.map(esc).join(" & ")}</small></p>` : ""}
        <div class="points-pill">✅ ${m.ok} benar · ${m.pts} poin${m.mvp === this.name ? " · ⭐ Pemain terbaik!" : ""}</div>
        ${bracketHtml(relink(m.br), { phone: true })}
        <p class="foot">Terima kasih sudah ikut Piala Duo! 🙌</p>
      </div>`);
    if (m.place === 0) { Sfx.fanfare(); confetti(3500); } else if (m.place > 0) Sfx.fanfare(); else Sfx.wrong();
  };
})();
