/* Cerebrum Quiz — mode "Balapan Peta"
 * Pemain berjalan di peta 30 petak. Siapa yang pertama mencapai 🏁 menang.
 *  - Benar +1 petak, soal HOTS +1 lagi, penjawab benar tercepat +1 lagi.
 *  - Senjata/skill didapat dari 3x benar beruntun & tiap benar soal HOTS. Maks 3 di tas.
 *  - Soal HOTS selalu didahului layar clue.
 * Memakai helper dari app.js lewat window.CQ.
 */
(() => {
  "use strict";
  const C = window.CQ;
  if (!C) return;
  const { Host, Player, render, esc, avHtml, Sfx, Music, toast, confetti, countdown, answerButtons, shuffle, calcPoints, MEDALS, READ_SECS, readThenCountdown, explainOf, explainHtml, fx, hostQDecor } = C;

  const GOAL = 30;      // petak tujuan (maks 30 soal: pemain dominan butuh ±15 soal)
  const NQ = 30;        // jumlah soal
  const NHOTS = 8;      // soal HOTS per game
  const MAX_INV = 3;    // kapasitas tas senjata/skill
  const COLS = 9;       // lebar papan (ular)
  const CLUE_SECS = 6;

  const ART = window.MAPART, THEMES = ART.THEMES, TILE_FX = ART.TILE_FX;
  const SKILLS = ART.SKILLS;
  const themeOf = (k) => THEMES[k] || THEMES.space;
  // Skill yang diizinkan host (bisa dimatikan sebagian di pengaturan)
  const allowedOf = (theme) => themeOf(theme).skills.filter((k) => !(Host.mOff && Host.mOff.has(k)));
  const randSkill = (theme) => {
    const ks = allowedOf(theme);
    if (!ks.length) return null;
    let r = Math.random() * ks.reduce((a, k) => a + SKILLS[k].w, 0);
    for (const k of ks) if ((r -= SKILLS[k].w) < 0) return k;
    return ks[0];
  };
  const shuffleOpts = (q) => {
    if (q.a.length < 4) return { ...q };
    const o = shuffle(q.a.map((_, i) => i));
    return { ...q, a: o.map((i) => q.a[i]), c: o.indexOf(q.c) };
  };
  // Tema luar angkasa: hiasan planet/benda langit di petak tertentu (murni dekorasi)
  const spaceOn = (on, theme = "space") => {
    for (const k of Object.keys(THEMES)) document.body.classList.toggle("t-" + k, !!on && k === theme);
    document.body.classList.toggle("space", !!on && theme === "space");
    document.body.classList.toggle("mapmode", !!on);
  };
  // Papan bergambar + token pemain di atasnya
  const tokStack = (list, cls, tokHtml) => list.map((x, i) => `<span class="${cls}" style="--i:${i}">${tokHtml(x)}</span>`).join("");
  function artBoard(theme, rows, { me = null, phone = false, armed = false } = {}) {
    const occ = new Map();
    rows.forEach((r) => { const t = Math.max(0, Math.min(GOAL, r.pos || 0)); if (!occ.has(t)) occ.set(t, []); occ.get(t).push(r); });
    let layer = "";
    for (const [t, here] of occ) {
      const { l, t: tp } = ART.at(t);
      const mine = here.some((r) => r.n === me), foes = here.filter((r) => r.n !== me);
      const shown = here.slice(0, phone ? 3 : 5);
      const inner = tokStack(shown, "mtk", (r) => `<span class="mtk-a${r.n === me ? " me" : ""}${r.sh ? " sh" : ""}${r.hop ? " hop" : ""}">${avHtml(r.av)}</span>${phone ? "" : `<small>${esc(r.n)}</small>`}`) + (here.length > shown.length ? `<span class="mtk more">+${here.length - shown.length}</span>` : "");
      layer += phone
        ? `<button type="button" class="pt${mine ? " mine" : ""}${foes.length ? " foe" : ""}${foes.length && armed ? " armed" : ""}" data-t="${t}" style="left:${l}%;top:${tp}%">${inner}</button>`
        : `<div class="mtks" style="left:${l}%;top:${tp}%">${inner}</div>`;
    }
    return `<div class="mapart t-${theme}${phone ? " phone" : ""}">${ART.svg(theme)}<div class="mlayer">${layer}</div></div>`;
  }
  const ensure = (p) => {
    if (p.pos == null) Object.assign(p, { pos: 0, prevPos: 0, inv: [], shield: false, frozen: false, frozenNext: false, clueNext: false, correct: 0, score: p.score || 0, streak: 0, flags: 0, leaves: 0, dbl: false, mud: 0, seedAt: null, reflect: false, finAt: null, bug: false, mentor: false, nda: false });
    return p;
  };

  // 22 soal reguler + 8 HOTS yang disebar merata (± tiap 4 soal)
  function buildMapDeck(src) {
    let hotsPool = window.HOTS || [], regPool = window.QUESTIONS || [];
    const HARD = ["sulit", "hard", "master"], LVO = { easy: 0, mudah: 0, normal: 1, sedang: 1, hard: 2, sulit: 2, master: 3 };
    if (src && (src.pool || window.APP_BANK)) {
      const pool = src.pool || window.APP_BANK.q.filter((q) => src.types.includes(q.cat));
      hotsPool = pool.filter((q) => HARD.includes(q.lv)); regPool = pool.filter((q) => !HARD.includes(q.lv));
      if (!regPool.length) { regPool = hotsPool; hotsPool = []; }
    }
    const hots = shuffle(hotsPool).slice(0, NHOTS).map((q) => ({ ...shuffleOpts(q), hots: true }));
    let reg = shuffle(regPool).slice(0, NQ - hots.length);
    if (src && src.levels) reg.sort((a, b) => (LVO[a.lv] ?? 1) - (LVO[b.lv] ?? 1)); // SEO: makin lama makin sulit
    reg = reg.map(shuffleOpts);
    if (src && src.levels) hots.sort((a, b) => (LVO[a.lv] ?? 2) - (LVO[b.lv] ?? 2));
    const gap = NQ / Math.max(1, hots.length);
    const slots = new Set(hots.map((_, i) => Math.min(NQ - 1, Math.round(gap * i + gap - 1))));
    const deck = [];
    for (let i = 0, h = 0, r = 0; i < NQ; i++) {
      const q = slots.has(i) && h < hots.length ? hots[h++] : reg[r++] || hots[h++];
      if (q) deck.push(q);
      else break;
    }
    return deck;
  }

  // =========================================================
  //  HOST
  // =========================================================
  Host.chooseMode = function () {
    render(`
      <div class="center">
        <div class="kicker">Pilih mode game</div>
        <h1 class="logo">Mau main <span class="hl">apa?</span></h1>
        <div class="modes">
          <button class="mode-card" id="mClassic">
            <span class="mode-ico">🏆</span><b>Quiz Interaktif</b>
            <small>4 sesi bertopik (Product Knowledge, UTBK, CPNS, SEO), juara 1-2-3 tiap sesi + juara umum.</small>
          </button>
          <button class="mode-card hot" id="mMap">
            <span class="mode-tag">BARU</span>
            <span class="mode-ico">🗺️</span><b>Balapan Peta</b>
            <small>${NQ} soal · pilih peta: 🏙️ Kota Balap · 🏴‍☠️ Pulau Harta Karun · 🌋 Kepulauan Ajaib · 🍵 Kebun Teh · 🦄 Start-Up Edutech · 🚀 Galaksi. Tiap peta punya skill & cara dapat skill sendiri.</small>
          </button>
          ${Host.wSetup ? `<button class="mode-card writer" id="mWriter">
            <span class="mode-tag">SKILL</span>
            <span class="mode-ico">✍️</span><b>Duel Penulis</b>
            <small>Quiz penulisan artikel + skill: ✌️ Poin Ganda, ✂️ Hapus 2, 🧱 Writer's Block, 🧲 Magnet Poin, 🛡️ Perisai.</small>
          </button>` : ""}
          ${Host.seoSetup ? `<button class="mode-card seo" id="mSeo">
            <span class="mode-tag">TIM SEO</span>
            <span class="mode-ico">🔎</span><b>SEO Squad</b>
            <small>Quiz bergambar khusus tim SEO: bikin artikel, tools SEO, teknis & strategi. 3 ronde, juara tiap ronde.</small>
          </button>` : ""}
        </div>
        <button class="btn ghost" id="back">← Kembali ke beranda</button>
      </div>`);
    document.getElementById("mClassic").onclick = () => { Sfx.tick(); this.classicSetup(); };
    document.getElementById("mMap").onclick = () => { Sfx.tick(); this.mSetup(); };
    const wBtn = document.getElementById("mWriter");
    if (wBtn) wBtn.onclick = () => { Sfx.tick(); this.wSetup(); };
    const seoBtn = document.getElementById("mSeo");
    if (seoBtn) seoBtn.onclick = () => { Sfx.tick(); this.seoSetup(); };
    document.getElementById("back").onclick = () => { history.replaceState(null, "", location.pathname); location.href = location.pathname; };
  };

  Host.mSetup = function () {
    this.mTheme = this.mTheme || "city";
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="kicker">Balapan Peta · langkah 1 dari 3</div>
        <h1 class="logo" style="font-size:clamp(28px,4vw,46px)">Pilih <span class="hl">peta</span></h1>
        <div class="mappick">${Object.values(THEMES).map((th) => `
          <button class="mapcard${th.key === this.mTheme ? " on" : ""}" data-k="${th.key}">
            <span class="mc-art">${ART.svg(th.key)}</span>
            <span class="mc-body"><b>${th.icon} ${th.name}</b> <span class="mode-tag">${th.tag}</span>
              <small>${th.blurb}</small>
              <span class="mc-sk">${th.skills.map((k) => SKILLS[k].icon).join(" ")}</span>
              <span class="mc-earn">🎁 ${th.earnShort}</span></span>
          </button>`).join("")}</div>
        <button class="btn ghost" id="back">← Pilih mode lain</button>
      </div>`);
    document.querySelectorAll(".mapcard").forEach((b) => b.onclick = () => {
      Sfx.tick(); this.mTheme = b.dataset.k;
      const go = () => this.mSettings();
      if (this.pickSource) this.pickSource("🗺️ Balapan Peta", go, () => this.mSetup()); else go();
    });
    document.getElementById("back").onclick = () => this.chooseMode();
  };
  Host.mSettings = function () {
    let t = 20; const th = themeOf(this.mTheme);
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="kicker">Balapan Peta · langkah 3 dari 3</div>
        <h1 class="logo" style="font-size:clamp(28px,4vw,46px)">${th.icon} ${th.name}</h1>
        <div class="card" style="max-width:760px;width:100%">
          <b>Aturan</b>
          <ul class="rules">
            <li>🏁 Sampai di <b>petak ${GOAL}</b> belum langsung menang — harus <b>bertahan</b> dari serangan sampai waktu skill habis (maks ${NQ} soal).</li>
            <li>✅ Benar <b>+1 petak</b> · 🔥 soal HOTS/sulit <b>+1</b> · ⚡ tercepat <b>+1</b>.</li>
            <li>📚 Soal: <b>${this.src ? esc(this.src.label) : "Soal bawaan (Product Knowledge, UTBK, CPNS, SEO + HOTS)"}</b></li>
          </ul>
          <b>Skill yang dipakai</b> <small class="muted">ketuk untuk mematikan / menyalakan</small>
          <div class="skilltog" id="skt">${th.skills.map((k) => `<button class="typechip sktog${this.mOff && this.mOff.has(k) ? "" : " on"}" data-k="${k}"><span>${SKILLS[k].icon} ${SKILLS[k].name}</span><small>${SKILLS[k].desc}</small></button>`).join("")}</div>
          <div class="muted" id="sksum"></div>
          ${ART.tutorialHtml(this.mTheme, true)}
          <b>Waktu per soal</b>
          <div class="chips" id="tm">${[15, 20, 30].map((s) => `<button class="chip${s === t ? " on" : ""}" data-v="${s}">${s} detik</button>`).join("")}</div>
          <button class="btn green" id="go">Buat Room →</button>
        </div>
        <button class="btn ghost" id="back">← Ganti peta</button>
      </div>`);
    document.querySelectorAll("#tm .chip").forEach((b) => b.onclick = () => {
      document.querySelectorAll("#tm .chip").forEach((x) => x.classList.remove("on")); b.classList.add("on"); t = +b.dataset.v; Sfx.tick();
    });
    if (!this.mOff || this.mOffTheme !== this.mTheme) { this.mOff = new Set(); this.mOffTheme = this.mTheme; }
    const skSum = () => { const n = th.skills.length - this.mOff.size; document.getElementById("sksum").textContent = n ? `${n} dari ${th.skills.length} skill aktif` : "Semua skill dimatikan — balapan murni tanpa skill."; };
    document.querySelectorAll("#skt .sktog").forEach((b) => { b.classList.toggle("on", !this.mOff.has(b.dataset.k)); b.onclick = () => {
      Sfx.tick(); const k = b.dataset.k; this.mOff.has(k) ? this.mOff.delete(k) : this.mOff.add(k); b.classList.toggle("on", !this.mOff.has(k)); skSum();
    }; });
    skSum();
    document.getElementById("go").onclick = (e) => { e.target.disabled = true; this.mode = "map"; this.time = t; this.nQ = NQ; this.open(); };
    document.getElementById("back").onclick = () => this.mSetup();
  };

  Host.mRows = function () {
    return [...this.players.values()].map(ensure)
      .sort((a, b) => (b === this.winner) - (a === this.winner) || b.pos - a.pos || b.score - a.score)
      .map((p) => ({ k: p.key, n: p.name, av: p.av, pos: p.pos, inv: p.inv.slice(), sh: p.shield, fz: p.frozenNext, rf: !!p.reflect, nda: !!p.nda, bug: !!p.bug, mud: p.mud || 0, on: p.online }));
  };

  Host.mStart = function () {
    const theme = this.mTheme || "space", th = themeOf(theme);
    spaceOn(true, theme);
    Music.start("quiz");
    this.deck = C.safeDeck(buildMapDeck(this.src), "peta");
    if (!this.deck.length) { toast("⚠️ Tidak ada soal valid untuk sumber ini. Pilih sumber soal lain."); return this.lobby(); }
    this.nQ = this.deck.length; this.qi = -1; this.feed = []; this.winner = null;
    for (const p of this.players.values()) { p.pos = null; p.score = 0; ensure(p); }
    this.onlinePlayers().forEach((p) => this.send(p, { t: "getready", mode: "map", total: this.deck.length, goal: GOAL, theme, skills: allowedOf(theme) }));
    this.phase = "intro";
    render(`
      <div class="center">
        <div class="kicker">Balapan Peta · ${th.icon} ${th.name}</div>
        <div class="title-pill">Kenali skill-nya dulu!</div>
        <div class="big-emoji" id="cd" style="font-size:54px">${th.start}</div>
        <div class="mini-top"><span>✅ Benar +1</span><span>🔥 HOTS +1</span><span>⚡ Tercepat +1</span><span>🏁 Finish di petak ${GOAL}</span></div>
        ${ART.tutorialHtml(theme, false, allowedOf(theme))}
      </div>
      <div class="host-actions"><button class="btn green" id="nextBtn">Mulai Balapan →</button></div>`);
    Sfx.go();
    const btn = document.getElementById("nextBtn");
    btn.onclick = () => {
      btn.disabled = true; this.phase = "countdown";
      const cd = document.getElementById("cd"); let n = 3;
      cd.style.fontSize = "140px"; cd.textContent = n; Sfx.tickLow();
      const id = setInterval(() => { n--; if (n > 0) { cd.textContent = n; Sfx.tickLow(); } else { clearInterval(id); Music.start("quiz"); this.mNext(); } }, 1000);
    };
  };

  Host.mNext = function () {
    this.qi++;
    // Pemenang baru dikunci saat papan selesai: yang masih bertahan di 🏁 (paling awal sampai) menang
    const fin = this.mFinishers();
    if (fin.length) { this.winner = fin[0]; return this.mFinish(); }
    if (this.qi >= this.deck.length) return this.mFinish();
    const q = this.deck[this.qi];
    if (q.hots && q.clue) this.mClue(q); else this.mAsk();
  };

  // Layar clue sebelum soal HOTS
  Host.mClue = function (q) {
    this.phase = "clue";
    render(`
      <div class="center">
        <div class="hots-badge">🔥 SOAL HOTS · ${this.qi + 1}/${this.deck.length}</div>
        <div class="title-pill">Clue dulu!</div>
        <div class="clue-box">💡 ${esc(q.clue)}</div>
        <p class="foot">Benar di soal HOTS = <b>+2 petak</b> & dapat <b>1 senjata</b> 🎁 · waktu menjawab 1,5×</p>
        <div class="big-emoji" id="cd">${CLUE_SECS}</div>
      </div>`);
    this.onlinePlayers().forEach((p) => this.send(p, { t: "clue", clue: q.clue, qi: this.qi, total: this.deck.length, secs: CLUE_SECS }));
    Sfx.gong();
    let n = CLUE_SECS;
    const id = setInterval(() => {
      n--; const el = document.getElementById("cd"); if (el) el.textContent = n;
      if (n <= 3 && n > 0) Sfx.tickLow();
      if (n <= 0) { clearInterval(id); this.mAsk(); }
    }, 1000);
  };

  Host.mQuestionMsg = function (p) {
    ensure(p);
    const q = this.deck[this.qi];
    return {
      t: "question", map: true, qi: this.qi, total: this.deck.length, q: q.q, a: q.a, time: this.qTime,
      left: Math.max(1, Math.round(this.qTime - Math.max(0, (Date.now() - this.qStart) / 1000))),
      read: Math.max(0, Math.ceil((this.qStart - Date.now()) / 1000)),
      hots: !!q.hots, frozen: !!p.frozen, hide: p.hide || [], pos: p.pos, goal: GOAL, inv: p.inv,
    };
  };

  Host.mAsk = function () {
    const q = this.deck[this.qi];
    this.phase = "question"; this.answers = new Map(); this.qStart = Date.now() + READ_SECS * 1000; this.dcUpdate();
    this.qTime = q.hots ? Math.round(this.time * 1.5) : this.time;
    for (const p of this.players.values()) {
      ensure(p);
      p.frozen = !!p.frozenNext; p.frozenNext = false; p.hide = null;
      if (p.clueNext && q.a.length >= 4) {
        p.clueNext = false;
        p.hide = shuffle(q.a.map((_, i) => i).filter((i) => i !== q.c)).slice(0, 2);
      }
    }
    render(`
      <div class="q-head">${q.hots ? `<span class="hots-tag">🔥 HOTS</span> ` : ""}${esc(q.q)}</div>
      <div class="q-mid">
        <div class="timer" id="timer">${this.qTime}</div>
        <div class="q-brain" aria-hidden="true"></div>
        <div class="ans-count"><b id="ansNum">0</b>Jawaban</div>
      </div>
      <div class="answered" id="answered"></div>
      ${answerButtons(q)}
      <div class="q-progress">🗺️ Soal ${this.qi + 1}/${this.deck.length}${q.hots ? " · HOTS +2 petak" : ""} · PIN ${this.pin}</div>
      <div class="host-actions"><button class="btn white" id="nextBtn">Lewati ⏭</button></div>`);
    document.getElementById("nextBtn").onclick = () => this.mReveal();
    hostQDecor(this.qi, this.qi + 1, this.deck.length, q.q);
    this.drawAnswered();
    this.onlinePlayers().forEach((p) => this.send(p, this.mQuestionMsg(p)));
    Sfx.go();
    const tm = document.getElementById("timer"); if (tm && READ_SECS) { tm.textContent = `📖${READ_SECS}`; tm.classList.add("reading"); }
    this.stopTimer = readThenCountdown(READ_SECS, this.qTime, (r) => {
      const t = document.getElementById("timer"); if (!t) return;
      if (r > 0) { t.textContent = `📖${r}`; t.classList.add("reading"); } else { t.classList.remove("reading"); t.textContent = this.qTime; Sfx.go(); }
    }, (left) => {
      const t = document.getElementById("timer"); if (!t) return;
      t.textContent = left; t.classList.toggle("low", left <= 5);
      Sfx.countdownTick(left);
    }, () => this.mReveal());
  };

  Host.mReveal = function () {
    if (this.phase !== "question") return;
    this.phase = "reveal"; this.stopTimer && this.stopTimer();
    const q = this.deck[this.qi];
    const counts = q.a.map(() => 0);
    const okList = [];
    for (const p of this.players.values()) {
      ensure(p);
      const a = this.answers.get(p.key);
      if (a) { counts[a.choice]++; if (a.choice === q.c) okList.push(p); }
    }
    okList.sort((x, y) => this.answers.get(x.key).elapsed - this.answers.get(y.key).elapsed);
    const fastest = okList[0] || null;
    const theme = this.mTheme || "space", th = themeOf(theme);
    const top3 = new Set(okList.slice(0, 3));
    // Start-Up Edutech: pemain di separuh bawah klasemen (sebelum soal ini) berhak dapat pendanaan
    const ranked = [...this.players.values()].map(ensure).sort((a, b) => b.pos - a.pos);
    const under = new Set(ranked.slice(Math.ceil(ranked.length / 2)).filter((x) => x.pos < ranked[0].pos));
    const reached = [];
    for (const p of this.players.values()) {
      const a = this.answers.get(p.key);
      const ok = !!a && a.choice === q.c;
      const earned = []; let full = false; let steps = 0;
      p.prevPos = p.pos; p._dbl = p._mud = p._seed = false;
      const give = (why) => {
        if (p.inv.length < MAX_INV) { const k = randSkill(theme); if (k) { p.inv.push(k); earned.push({ k, why }); } } else full = true;
      };
      if (ok) {
        p.streak++; p.correct++;
        steps = 1 + (q.hots ? 1 : 0) + (p === fastest ? 1 : 0);
        p.score += calcPoints(a.elapsed, this.qTime);
        if (th.earn === "streak" && p.streak % 3 === 0) give("streak");
        if (th.earn === "fast3" && top3.has(p)) give("fast");
        if (th.earn === "checkpoint" && p.streak % 2 === 0) give("streak2");
        if (q.hots && (th.earn === "streak" || th.earn === "treasure" || th.earn === "funding")) give("hots");
        if (th.earn === "funding" && under.has(p)) give("funding");
        if (th.earn === "leaf") p.leaves = (p.leaves || 0) + 1 + (p === fastest ? 1 : 0) + (q.hots ? 1 : 0);
      } else if (!p.frozen) p.streak = 0;
      p._bug = p._mentor = false;
      if (ok && p.bug) { steps = 0; p.bug = false; p._bug = true; }
      else if (!ok && !p.frozen && p.mentor) { steps = 1; p.mentor = false; p._mentor = true; }
      if (p.mud > 0) { if (steps > 1) { steps = 1; p._mud = true; } p.mud--; }
      else if (ok && p.dbl) { steps *= 2; p.dbl = false; p._dbl = true; } // Teh Hangat tetap disimpan kalau sedang becek
      if (p.seedAt != null && this.qi >= p.seedAt) { steps += p.seedN || 4; p.seedAt = null; p._seed = true; this.mFeed(`🌱 Tunas teh ${p.name} tumbuh! Meloncat maju ${p.seedN || 4} petak.`); }
      p.pos = Math.min(GOAL, p.pos + steps);
      // petak spesial: hanya kalau baru saja bergerak
      p._tile = null;
      if (steps > 0 && p.pos < GOAL) {
        if (th.earn === "checkpoint") for (let f = p.prevPos + 1; f <= p.pos; f++) if (th.tiles[f] === "flag" && f > (p.flags || 0)) { p.flags = f; give("flag"); }
        const tk = th.tiles[p.pos], tf = tk && TILE_FX[tk];
        if (tf && tk !== "flag") {
          p._tile = tk;
          if (tf.d) p.pos = Math.max(0, Math.min(GOAL, p.pos + tf.d));
          if (tf.freeze) { if (p.shield) { p.shield = false; p._tile = "stopShield"; } else p.frozenNext = true; }
          if (tf.skill) give("treasure");
          if (tf.leaves) p.leaves = (p.leaves || 0) + tf.leaves;
          this.mFeed(`${tf.icon} ${p.name} mendarat di ${tf.name}: ${tf.desc.toLowerCase()}${p._tile === "stopShield" ? " (ditahan perisai)" : ""}`);
        }
      }
      if (th.earn === "leaf") while ((p.leaves || 0) >= 3 && p.inv.length < MAX_INV) { p.leaves -= 3; give("leaf"); }
      if (th.earn === "leaf" && (p.leaves || 0) >= 3) { full = true; p.leaves = 3; }
      if (p.pos >= GOAL && p.finAt == null) reached.push(p);
      if (p.pos < GOAL) p.finAt = null;
      p._r = { bug: !!p._bug, mentor: !!p._mentor, leaves: p.leaves || 0, dbl: !!p._dbl, mud: !!p._mud, seed: !!p._seed, answered: !!a, correct: ok, steps, fastest: p === fastest, earned, full, frozen: !!p.frozen, tile: p._tile };
      if (earned.length) this.mFeed(`🎁 ${p.name} dapat ${earned.map((e) => `${SKILLS[e.k].icon} ${SKILLS[e.k].name}`).join(" & ")} (${earned.map((e) => ({ hots: "benar HOTS", fast: "3 tercepat", flag: "pulau baru 🚩", treasure: "peti harta 💰", streak2: "2x beruntun", leaf: "3 daun teh 🍃", funding: "pendanaan untuk yang mengejar 💸" }[e.why] || "3x beruntun")).join(", ")})`);
    }
    reached.sort((x, y) => (this.answers.get(x.key)?.elapsed ?? 99) - (this.answers.get(y.key)?.elapsed ?? 99));
    reached.forEach((x, j) => { x.finAt = this.qi * 1000 + j; this.mFeed(`🏁 ${x.name} sampai di garis finish! Bertahan sampai waktu skill habis untuk menang — lawan masih bisa menyerang!`); });
    const rows = this.mRows(), who = this.whoAns(q);
    for (const p of this.players.values()) {
      this.send(p, {
        t: "mresult", who, theme, ...p._r, st: stOf(p), right: q.a[q.c], exp: explainOf(q), hots: !!q.hots, pos: p.pos, goal: GOAL, streak: p.streak,
        rank: rows.findIndex((r) => r.k === p.key) + 1, total: rows.length, inv: p.inv, shield: p.shield, rows, score: p.score,
        qn: this.qi + 1, nq: this.deck.length,
      });
    }
    const max = Math.max(1, ...counts);
    render(`
      <div class="q-head">${q.hots ? `<span class="hots-tag">🔥 HOTS</span> ` : ""}${esc(q.q)}</div>
      <div class="chart">${q.a.map((_, i) => `
        <div class="bar-wrap">
          <div class="bar-num">${counts[i]}${i === q.c ? " ✔" : ""}</div>
          <div class="bar${i === q.c ? " ok" : ""}" data-h="${Math.round((counts[i] / max) * 100)}"></div>
          <div class="bar-foot${i === q.c ? " ok" : ""}">${"ABCD"[i]}</div>
        </div>`).join("")}
      </div>
      ${fastest ? `<div class="fact">⚡ Tercepat: <b>${esc(fastest.name)}</b> (${this.answers.get(fastest.key).elapsed.toFixed(1)} detik) · +1 petak bonus</div>` : ""}
      ${explainHtml(q.a[q.c], explainOf(q), "host")}
      ${C.whoHtml(who, null, "host")}
      ${answerButtons(q)}
      <div class="host-actions"><button class="btn green" id="nextBtn">Lihat Peta 🗺️</button></div>`);
    document.querySelectorAll(".answers .ans").forEach((el, i) => {
      if (i === q.c) { el.classList.add("right"); el.querySelector(".check").textContent = "✔"; }
      else { el.classList.add("dim"); el.querySelector(".check").textContent = "✖"; }
    });
    requestAnimationFrame(() => setTimeout(() => document.querySelectorAll(".bar").forEach((b) => b.style.height = `calc(${b.dataset.h}% - 70px)`), 50));
    Sfx.gong();
    document.getElementById("nextBtn").onclick = () => this.mBoard();
    this.autoNext("mrev:" + this.qi, 12);
  };

  Host.mFeed = function (text, loud = false) {
    this.feed = this.feed || [];
    this.feed.unshift(text);
    this.feed = this.feed.slice(0, 8);
    const el = document.getElementById("feed");
    if (el) el.innerHTML = this.mFeedHtml();
    if (loud && this.phase !== "board") toast(text, 3500);
  };
  Host.mFeedHtml = function () {
    return (this.feed || []).map((t, i) => `<div class="fd${i === 0 ? " new" : ""}">${esc(t)}</div>`).join("") || `<div class="fd muted">Belum ada kejadian. Senjata didapat dari 3x benar beruntun & benar soal HOTS.</div>`;
  };

  // Papan ular: petak 0 (START) sampai GOAL (🏁)
  Host.mBoardHtml = function () {
    const rows = [...this.players.values()].map(ensure).map((p) => ({ n: p.name, av: p.av, pos: p.pos, sh: p.shield, hop: p.prevPos !== p.pos }));
    return artBoard(this.mTheme || "space", rows);
  };

  Host.mBoardMsg = function (p, rows) {
    return {
      t: "mboard", theme: this.mTheme || "space", pos: p.pos, goal: GOAL, rank: rows.findIndex((r) => r.k === p.key) + 1, total: rows.length,
      inv: p.inv, shield: p.shield, frozenNext: p.frozenNext, clueNext: p.clueNext, st: stOf(p), rows, qn: this.qi + 1, nq: this.deck.length,
      winner: null, fin: this.mFinishers().map((x) => x.name),
    };
  };

  Host.mBoard = function () {
    this.phase = "board";
    const rows = this.mRows();
    const fin = this.mFinishers(), done = this.qi + 1 >= this.deck.length;
    render(`
      <div class="map-screen">
        <div class="map-head">
          <div class="title-pill">${themeOf(this.mTheme).icon} ${themeOf(this.mTheme).name}</div>
          <div class="lb-sub">Soal ${this.qi + 1}/${this.deck.length} · Tujuan petak ${GOAL} 🏁</div>
          ${fin.length ? `<div class="finwarn">🏁 <b>${fin.map((x) => esc(x.name)).join(", ")}</b> di garis finish! Serang dengan skill sebelum waktu habis — kalau bertahan, dia menang.</div>` : ""}
        </div>
        <div class="map-wrap">
          ${this.mBoardHtml()}
          <aside class="map-side">
            <h3>Posisi</h3>
            <div class="mrank">${rows.slice(0, 10).map((r, i) => `
              <div class="mrow${i === 0 ? " lead" : ""}"><span class="lb-rank">${i + 1}</span><span class="lb-name">${avHtml(r.av)} ${esc(r.n)}</span>
                <span class="mst">${r.sh ? "🛡️" : ""}${r.rf ? "👒" : ""}${r.nda ? "📜" : ""}${r.bug ? "🐞" : ""}${r.mud ? "🌧️" : ""}${r.fz ? "❄️" : ""}${(r.inv || []).length ? `<small>${r.inv.map((k) => (SKILLS[k] || {}).icon || "").join("")}</small>` : ""}</span><b>${r.pos}</b></div>`).join("")}
              ${rows.length > 10 ? `<div class="muted" style="text-align:center">+${rows.length - 10} pemain lain</div>` : ""}
            </div>
            <h3>Skill peta ini</h3>
            <div class="mskl">${allowedOf(this.mTheme).map((k) => SKILLS[k]).filter(Boolean).map((s) => `<div class="msk"><span>${s.icon}</span><div><b>${esc(s.name)}</b><small>${esc(s.desc)}</small></div></div>`).join("") || `<div class="muted">Skill dimatikan host</div>`}</div>
            <h3>Kejadian</h3>
            <div class="feed" id="feed">${this.mFeedHtml()}</div>
          </aside>
        </div>
      </div>
      <div class="host-actions"><button class="btn ${done || fin.length ? "green" : "white"}" id="nextBtn">${done || fin.length ? "Kunci Pemenang 🏆" : "Soal berikutnya ▶"}</button></div>`);
    for (const p of this.players.values()) p.prevPos = p.pos; // animasi lompat hanya sekali
    document.getElementById("nextBtn").onclick = () => this.mNext();
    for (const p of this.players.values()) this.send(p, this.mBoardMsg(p, rows));
    this.autoNext("mboard:" + this.qi, 15, true);
  };

  Host.mFinishers = function () {
    return [...this.players.values()].map(ensure).filter((x) => x.pos >= GOAL).sort((a, b) => (a.finAt ?? 1e9) - (b.finAt ?? 1e9));
  };
  const stOf = (p) => ({ bug: !!p.bug, mentor: !!p.mentor, nda: !!p.nda, lv: p.leaves || 0, dbl: !!p.dbl, mud: p.mud || 0, seed: p.seedAt != null, rf: !!p.reflect });
  Host.mSt = stOf;
  // Efek serangan yang bisa dipantulkan (src = penyerang, dst = korban)
  Host.mApplyAttack = function (sk, k, src, dst, move, finishCheck) {
    if (sk.eff === "drain") {
      move(dst, -sk.n); move(src, sk.n); finishCheck(src);
      this.send(dst, { t: "hit", kind: "drain", by: src.name, pos: dst.pos, back: sk.n, skill: k });
      return `${dst.name} mundur ${sk.n} petak (→ ${dst.pos}), ${src.name} maju ${sk.n} petak (→ ${src.pos}).`;
    }
    if (sk.eff === "mud") {
      dst.mud = sk.n; this.send(dst, { t: "hit", kind: "mud", by: src.name, n: sk.n, skill: k });
      return `Jalan ${dst.name} becek: ${sk.n} soal ke depan maksimal maju 1 petak.`;
    }
    if (sk.eff === "freeze") { dst.frozenNext = true; this.send(dst, { t: "hit", kind: "freeze", by: src.name, skill: k }); return `${dst.name} tidak bisa menjawab soal berikutnya.`; }
    if (sk.eff === "back") { move(dst, -sk.n); this.send(dst, { t: "hit", kind: "bomb", by: src.name, pos: dst.pos, back: sk.n, skill: k }); return `${dst.name} mundur ${sk.n} petak → petak ${dst.pos}.`; }
    if (sk.eff === "steal") {
      const j = Math.floor(Math.random() * dst.inv.length), got = dst.inv.splice(j, 1)[0];
      if (src.inv.length < MAX_INV) src.inv.push(got);
      this.send(dst, { t: "hit", kind: "steal", by: src.name, got, skill: k });
      this.send(dst, { t: "inv", inv: dst.inv, pos: dst.pos, shield: dst.shield, clueNext: dst.clueNext });
      this.send(src, { t: "inv", inv: src.inv, pos: src.pos, shield: src.shield, clueNext: src.clueNext });
      return `${src.name} mendapat ${SKILLS[got].icon} ${SKILLS[got].name} dari ${dst.name}.`;
    }
    if (sk.eff === "absorb") {
      const j = Math.floor(Math.random() * dst.inv.length), got = dst.inv[j], lost = dst.inv.length - 1;
      dst.inv = []; if (src.inv.length < MAX_INV) src.inv.push(got);
      this.send(dst, { t: "hit", kind: "absorb", by: src.name, got, n: lost, skill: k });
      this.send(dst, { t: "inv", inv: dst.inv, pos: dst.pos, shield: dst.shield, clueNext: dst.clueNext, st: stOf(dst) });
      this.send(src, { t: "inv", inv: src.inv, pos: src.pos, shield: src.shield, clueNext: src.clueNext, st: stOf(src) });
      return `${src.name} mengakuisisi ${dst.name}: dapat ${SKILLS[got].icon} ${SKILLS[got].name}${lost ? `, ${lost} skill lain bubar` : ""}.`;
    }
    if (sk.eff === "bug") { dst.bug = true; this.send(dst, { t: "hit", kind: "bug", by: src.name, skill: k }); return `Aplikasi ${dst.name} nge-bug: jawaban benar berikutnya tidak membuatnya maju.`; }
    return "";
  };

  // Pemain memakai senjata/skill
  Host.mUseSkill = function (p, msg) {
    if (this.mode !== "map" || !["clue", "question", "reveal", "board"].includes(this.phase)) return;
    ensure(p);
    const i = +msg.i, k = p.inv[i];
    if (!k || !SKILLS[k] || k !== msg.k) return;
    const sk = SKILLS[k];
    let t = null;
    if (sk.target === "pick") { t = this.players.get(String(msg.target || "")); if (!t || t === p) return; ensure(t); }
    if (sk.target === "auto") {
      const rows = [...this.players.values()].map(ensure).filter((x) => x !== p && x.pos > p.pos).sort((a, b) => a.pos - b.pos);
      t = rows[0] || null;
      if (!t) { this.send(p, { t: "inv", inv: p.inv, pos: p.pos, shield: p.shield, clueNext: p.clueNext, note: "Tidak ada pemain di depanmu — skill disimpan dulu." }); return; }
    }
    if (sk.eff === "copy") {
      const last = (this.mLastSkills || []).find((x) => x.by !== p.key && x.k !== "poci");
      if (!last) { this.send(p, { t: "inv", inv: p.inv, pos: p.pos, shield: p.shield, clueNext: p.clueNext, note: "Belum ada skill lawan yang bisa disalin — poci disimpan dulu." }); return; }
      p._copy = last.k;
    }
    if ((sk.eff === "steal" || sk.eff === "absorb") && !(t.inv || []).length && !t.shield && !t.reflect && !t.nda) { this.send(p, { t: "inv", inv: p.inv, pos: p.pos, shield: p.shield, clueNext: p.clueNext, note: `${t.name} belum punya skill untuk diambil.` }); return; }
    p.inv.splice(i, 1);
    let text, kind = sk.kind || "buff";
    const finishCheck = (x) => { if (x.pos >= GOAL && x.finAt == null) { x.finAt = this.qi * 1000 + 500 + (this._finSeq = (this._finSeq || 0) + 1); text += " 🏁 sampai finish — harus bertahan!"; } };
    const move = (x, d) => { x.prevPos = x.pos; x.pos = Math.max(0, Math.min(GOAL, x.pos + d)); if (x.pos < GOAL) x.finAt = null; };
    let src = p, dst = t, reflected = false;
    if (t && t.reflect && sk.target === "pick") {
      t.reflect = false; reflected = true; src = t; dst = p;
      this.send(t, { t: "hit", kind: "reflect", by: p.name, skill: k });
    }
    if (reflected && (sk.eff === "swap" || (sk.eff === "steal" || sk.eff === "absorb") && !(p.inv || []).length)) {
      kind = "blocked"; text = `👒 Caping ${t.name} memantulkan ${sk.icon} ${sk.name} dari ${p.name} — seranganmu gagal!`;
    } else if (reflected) {
      text = `👒 ${t.name} memantulkan ${sk.icon} ${sk.name} kembali ke ${p.name}! `;
      text += this.mApplyAttack(sk, k, src, dst, move, finishCheck) || "";
      kind = sk.kind || "bomb";
    } else if (t) {
      if (t.nda && sk.target === "pick") {
        t.nda = false; p.frozenNext = true; kind = "blocked";
        text = `📜 Kontrak NDA ${t.name} membatalkan ${sk.icon} ${sk.name} dari ${p.name} — ${p.name} kena denda, tidak bisa menjawab 1 soal!`;
        this.send(t, { t: "hit", kind: "nda", by: p.name, skill: k });
        this.send(p, { t: "hit", kind: "fined", by: t.name, skill: "nda" });
      } else if (t.shield && sk.target === "pick") {
        t.shield = false; kind = "blocked";
        text = `🛡️ Perisai ${t.name} menahan ${sk.icon} ${sk.name} dari ${p.name}!`;
        this.send(t, { t: "hit", kind: "blocked", by: p.name, skill: k });
      } else if (sk.eff === "freeze") {
        t.frozenNext = true;
        text = `${sk.icon} ${p.name} memakai ${sk.name} ke ${t.name}! Tidak bisa menjawab soal berikutnya.`;
        this.send(t, { t: "hit", kind: "freeze", by: p.name, skill: k });
      } else if (sk.eff === "back") {
        move(t, -sk.n);
        text = `${sk.icon} ${p.name} memakai ${sk.name} ke ${t.name}! Mundur ${sk.n} petak → petak ${t.pos}.`;
        this.send(t, { t: "hit", kind: kind === "blackhole" ? "blackhole" : "bomb", by: p.name, pos: t.pos, back: sk.n, skill: k });
      } else if (sk.eff === "swap" || sk.eff === "ahead") {
        p.prevPos = p.pos; t.prevPos = t.pos; [p.pos, t.pos] = [t.pos, p.pos]; kind = "swap";
        if (t.pos < GOAL) t.finAt = null; if (p.pos < GOAL) p.finAt = null;
        text = `${sk.icon} ${p.name} bertukar posisi dengan ${t.name}! (${p.name} → petak ${p.pos}, ${t.name} → petak ${t.pos})`;
        this.send(t, { t: "hit", kind: "swap", by: p.name, pos: t.pos, skill: k });
        finishCheck(p);
      } else if (sk.eff === "drain" || sk.eff === "mud" || sk.eff === "absorb" || sk.eff === "bug") {
        text = `${sk.icon} ${p.name} memakai ${sk.name} ke ${t.name}! ` + this.mApplyAttack(sk, k, p, t, move, finishCheck);
      } else if (sk.eff === "catch") {
        p.prevPos = p.pos; p.pos = t.pos; kind = "buff";
        text = `${sk.icon} ${p.name} naik ${sk.name} menyusul ${t.name} ke petak ${p.pos}!`; finishCheck(p);
      } else if (sk.eff === "steal") {
        const j = Math.floor(Math.random() * t.inv.length), got = t.inv.splice(j, 1)[0];
        if (p.inv.length < MAX_INV) p.inv.push(got);
        text = `${sk.icon} ${p.name} mengambil ${SKILLS[got].icon} ${SKILLS[got].name} dari ${t.name}!`;
        this.send(t, { t: "hit", kind: "steal", by: p.name, got, skill: k });
        this.send(t, { t: "inv", inv: t.inv, pos: t.pos, shield: t.shield, clueNext: t.clueNext });
      }
    } else if (sk.eff === "quake") {
      const hit = [], saved = [];
      for (const x of this.players.values()) { if (x === p) continue; ensure(x); if (x.shield) { x.shield = false; saved.push(x.name); this.send(x, { t: "hit", kind: "blocked", by: p.name, skill: k }); } else { move(x, -sk.n); hit.push(x.name); this.send(x, { t: "hit", kind: "quake", by: p.name, pos: x.pos, back: sk.n, skill: k }); } }
      text = `${sk.icon} ${p.name} memicu ${sk.name}! ${hit.length} lawan mundur ${sk.n} petak${saved.length ? ` (${saved.join(", ")} selamat berkat perisai)` : ""}.`;
    } else if (sk.eff === "topBack") {
      const top = [...this.players.values()].map(ensure).filter((x) => x !== p).sort((a, b) => b.pos - a.pos).slice(0, 3), hit = [], saved = [];
      for (const x of top) {
        if (x.shield || x.nda) { if (x.nda) x.nda = false; else x.shield = false; saved.push(x.name); this.send(x, { t: "hit", kind: "blocked", by: p.name, skill: k }); }
        else { move(x, -sk.n); hit.push(x.name); this.send(x, { t: "hit", kind: "quake", by: p.name, pos: x.pos, back: sk.n, skill: k }); }
      }
      kind = "bomb";
      text = `${sk.icon} ${p.name} bikin ${sk.name}! ${hit.length ? `${hit.join(", ")} mundur ${sk.n} petak` : "Tidak ada yang kena"}${saved.length ? ` (${saved.join(", ")} selamat)` : ""}.`;
    } else if (sk.eff === "pivot") {
      const n = Math.max(1, Math.min(4, [...this.players.values()].filter((x) => x !== p && (x.pos || 0) > p.pos).length));
      move(p, n); text = `${sk.icon} ${p.name} melakukan ${sk.name}! Maju ${n} petak → petak ${p.pos}.`; finishCheck(p);
    } else if (sk.eff === "fund") {
      move(p, 1); const nk = randSkill(this.mTheme); if (nk && p.inv.length < MAX_INV) p.inv.push(nk);
      text = `${sk.icon} ${p.name} dapat ${sk.name}! Maju 1 petak${nk ? ` + skill ${SKILLS[nk].icon} ${SKILLS[nk].name}` : ""}.`; finishCheck(p);
    } else if (sk.eff === "mentor") {
      p.mentor = true; text = `${sk.icon} ${p.name} punya ${sk.name}: kalau salah jawab berikutnya tetap maju 1 petak.`;
    } else if (sk.eff === "nda") {
      p.nda = true; kind = "shield"; text = `${sk.icon} ${p.name} menandatangani ${sk.name}: penyerang berikutnya akan kena denda!`;
    } else if (sk.eff === "fwd") {
      move(p, sk.n); text = `${sk.icon} ${p.name} pakai ${sk.name}! Maju ${sk.n} petak → petak ${p.pos}.`; finishCheck(p);
    } else if (sk.eff === "fwdShield") {
      move(p, sk.n); p.shield = true; text = `${sk.icon} ${p.name} pakai ${sk.name}! Maju ${sk.n} petak + Perisai.`; finishCheck(p);
    } else if (sk.eff === "shield") {
      p.shield = true; kind = "shield"; text = `${sk.icon} ${p.name} memasang ${sk.name} (perisai).`;
    } else if (sk.eff === "reflect") {
      p.reflect = true; kind = "shield"; text = `${sk.icon} ${p.name} memakai ${sk.name}: serangan berikutnya akan dipantulkan!`;
    } else if (sk.eff === "doubleNext") {
      p.dbl = true; text = `${sk.icon} ${p.name} minum ${sk.name}: langkah jawaban benar berikutnya 2× lipat!`;
    } else if (sk.eff === "seed") {
      p.seedAt = this.qi + (["board", "reveal"].includes(this.phase) ? 2 : 1); p.seedN = sk.n;
      text = `${sk.icon} ${p.name} menanam ${sk.name}: 2 soal lagi meloncat maju ${sk.n} petak.`;
    } else if (sk.eff === "copy") {
      const c = SKILLS[p._copy]; if (p.inv.length < MAX_INV) p.inv.push(p._copy);
      text = `${sk.icon} ${p.name} menuang ${sk.name} dan menyalin ${c.icon} ${c.name}!`; p._copy = null;
    } else {
      p.clueNext = true; text = `${sk.icon} ${p.name} menyiapkan ${sk.name}: 2 jawaban salah akan dihapus.`;
    }
    fx({ icon: sk.icon, title: t ? `${p.name} ➜ ${t.name}` : sk.eff === "quake" ? `${p.name} ➜ semua lawan` : sk.eff === "topBack" ? `${p.name} ➜ 3 teratas` : p.name, sub: `${sk.icon} ${sk.name}${kind === "blocked" ? " — ditahan Perisai!" : ""}`, kind });
    if (reflected || (t && t !== p)) this.send(t, { t: "inv", inv: t.inv, pos: t.pos, shield: t.shield, clueNext: t.clueNext, st: stOf(t) });
    this.send(p, { t: "inv", inv: p.inv, pos: p.pos, shield: p.shield, clueNext: p.clueNext, st: stOf(p), used: k, target: t ? t.name : sk.eff === "quake" ? "semua lawan" : sk.eff === "topBack" ? "3 teratas" : null, blocked: kind === "blocked" });
    this.mLastSkills = [{ k, by: p.key }, ...(this.mLastSkills || [])].slice(0, 10);
    this.mFeed(text, true);
    this.logSkill(p, sk, t ? t.name : sk.eff === "quake" ? "semua lawan" : sk.eff === "topBack" ? "3 teratas" : null, text, kind === "blocked");
    if (this.phase === "board") this.mBoard();
    else { const rows = this.mRows(); for (const x of this.players.values()) this.send(x, { t: "mrows", rows, pos: x.pos }); }
  };

  Host.mFinish = function () {
    this.phase = "end"; this.stopTimer && this.stopTimer(); Music.stop(); this.dcUpdate();
    const ps = [...this.players.values()].map(ensure)
      .sort((a, b) => (b === this.winner) - (a === this.winner) || b.pos - a.pos || b.score - a.score);
    ps.forEach((p, i) => this.send(p, { t: "end", mode: "map", rank: i + 1, total: ps.length, pos: p.pos, goal: GOAL, score: p.score, correct: p.correct, nq: this.deck.length }));
    const slot = (p, cls, medal) => p ? `
      <div class="pod ${cls}">
        <div class="pod-name">${avHtml(p.av, cls === "p1" ? "lg happy" : "lg")}<br>${esc(p.name)}</div>
        <div class="pod-block"><span class="medal">${medal}</span><span class="pts">Petak ${p.pos}</span></div>
      </div>` : `<div class="pod ${cls}"></div>`;
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:28px">
        <div class="title-pill">🏁 Pemenang Balapan Peta</div>
        <p class="foot" style="margin:0">${this.winner ? `${esc(this.winner.name)} bertahan di garis finish!` : `Soal habis — posisi terjauh yang menang.`}</p>
        <div class="podium">${slot(ps[1], "p2", "2")}${slot(ps[0], "p1", "1")}${slot(ps[2], "p3", "3")}</div>
        <div class="row">
          <button class="btn white" id="allBtn">📋 Klasemen akhir</button>
          <button class="btn green" id="againBtn">🔁 Main lagi</button>
          <button class="btn ghost" id="homeBtn">Selesai</button>
        </div>
        <div id="allLb" hidden style="width:100%;display:flex;justify-content:center"></div>
      </div>`);
    setTimeout(() => { Sfx.fanfare(); confetti(4500); }, 1900);
    setTimeout(() => { if (this.phase === "end") Music.start("end"); }, 3800);
    document.getElementById("allBtn").onclick = () => {
      const box = document.getElementById("allLb"); box.hidden = !box.hidden;
      box.innerHTML = `<div class="st-wrap"><table class="st"><thead><tr><th>#</th><th class="nm">Pemain</th><th>Petak</th><th>Benar</th><th>Poin</th></tr></thead><tbody>${ps.map((p, i) => `
        <tr${i < 3 ? ` class="top${i + 1}"` : ""}><td>${i + 1}</td><td class="nm">${avHtml(p.av)} ${esc(p.name)}</td><td class="tot">${p.pos}</td><td>${p.correct}/${this.deck.length}</td><td>${p.score}</td></tr>`).join("")}</tbody></table></div>`;
    };
    document.getElementById("againBtn").onclick = () => {
      for (const p of this.players.values()) { this.send(p, { t: "lobby" }); p.pos = null; }
      [...this.players.values()].filter((p) => !p.online).forEach((p) => this.players.delete(p.key));
      this.deck = []; this.winner = null; spaceOn(false); this.lobby();
    };
    document.getElementById("homeBtn").onclick = () => {
      if (!confirm("Tutup room ini? Semua pemain akan terputus.")) return;
      try { this.peer.destroy(); } catch {}
      this.players.clear(); location.href = location.pathname;
    };
  };

  // =========================================================
  //  PLAYER (HP)
  // =========================================================
  Player.mOnMsg = function (m) {
    switch (m.t) {
      case "getready":
        if (m.mode !== "map") { this.mode = "classic"; return false; }
        this.theme = m.theme || "space"; spaceOn(true, this.theme);
        this.allowed = m.skills || null;
        this.mode = "map"; this.inv = []; this.pos = 0; this.score = 0; this.goal = m.goal; this.mrows = [];
        { const th = themeOf(this.theme);
          render(`<div class="p-top"><span>${th.icon} ${th.name}</span><span>${m.total} soal</span></div>
            <div class="p-board"><div class="title-pill" style="font-size:20px;align-self:center">Kenali skill-nya! ${th.start}</div>
            <p class="foot" style="text-align:center;margin:0">Sampai di ${th.finish} petak ${m.goal} lalu bertahan dari serangan sampai waktu skill habis. ✅ Benar +1 · 🔥 HOTS +1 · ⚡ Tercepat +1</p>
            ${ART.tutorialHtml(this.theme, true, this.allowed)}
            <p class="foot" style="text-align:center">Tunggu host memulai balapan…</p></div>
            <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name)}</span><span class="score-tag">0</span></div>`); }
        Sfx.go(); return true;
      case "clue":
        this.mClosePicker(); this.stopTimer && this.stopTimer();
        render(`
          <div class="p-top"><span>🔥 Soal HOTS ${m.qi + 1}/${m.total}</span><span>Petak ${this.pos ?? 0}/${GOAL}</span></div>
          <div class="center">
            <div class="hots-badge">🔥 SOAL HOTS</div>
            <div class="title-pill" style="font-size:22px">Clue dulu!</div>
            <div class="clue-box">💡 ${esc(m.clue)}</div>
            <p class="foot">Benar = +2 petak & dapat 1 senjata 🎁</p>
          </div>
          <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name)}</span><span class="score-tag">${this.score}</span></div>`);
        Sfx.gong(); return true;
      case "question":
        if (!m.map) return false;
        spaceOn(true, this.theme || "space"); this.mode = "map"; this.mQuestion(m); return true;
      case "mresult": if (m.theme) { this.theme = m.theme; spaceOn(true, m.theme); } this.mResult(m); return true;
      case "mboard": if (m.theme) { this.theme = m.theme; spaceOn(true, m.theme); } this.mBoardView(m); return true;
      case "mrows": {
        this.mrows = m.rows || []; if (m.pos != null) this.pos = m.pos;
        const mp = document.getElementById("pmap");
        if (mp && !this._picking) { mp.outerHTML = this.mMapHtml(); this.mBindMap(); }
        return true;
      }
      case "inv":
        this.inv = m.inv || []; this.pos = m.pos; this.shield = m.shield; this.clueNext = m.clueNext; if (m.st) this.st = m.st;
        if (m.note) toast(m.note, 3500);
        if (m.used && SKILLS[m.used]) { const s = SKILLS[m.used]; fx({ icon: s.icon, title: m.target ? `${s.name} ➜ ${m.target}` : `${s.name} aktif!`, sub: m.blocked ? "Ditahan Perisai lawan 🛡️" : m.target ? "Terkirim!" : "", kind: m.target ? (m.blocked ? "blocked" : "launch") : "buff", ms: 1500 }); }
        this.mRefreshInv(); return true;
      case "hit": {
        const by = m.by || "Lawan";
        const T = {
          freeze: ["❄️", "Kamu dibekukan!", `${by} membekukanmu — tidak bisa menjawab soal berikutnya`, "freeze"],
          bomb: ["💣", "BOOM! Mundur 2 petak", `Bom dari ${by} — sekarang di petak ${m.pos}`, "bomb"],
          blackhole: ["🕳️", "Tersedot Lubang Hitam!", `${by} membuatmu mundur 4 petak → petak ${m.pos}`, "blackhole"],
          swap: ["🌀", "Posisi ditukar!", `${by} bertukar tempat denganmu → petak ${m.pos}`, "swap"],
          quake: ["🌋", `Mundur ${m.back} petak!`, `${by} memicu letusan → petak ${m.pos}`, "bomb"],
          steal: ["🦜", "Skillmu dicuri!", `${by} mengambil ${SKILLS[m.got] ? SKILLS[m.got].icon + " " + SKILLS[m.got].name : "1 skill"} dari tasmu`, "magnet"],
          blocked: ["🛡️", "Serangan ditahan!", `Perisaimu menahan serangan ${by}`, "blocked"],
          drain: ["🐛", `Disedot ${m.back} petak!`, `Ulat dari ${by} memakan langkahmu → petak ${m.pos}`, "magnet"],
          mud: ["🌧️", "Jalanmu becek!", `${by} menurunkan hujan: ${m.n} soal ke depan maksimal maju 1 petak`, "freeze"],
          reflect: ["👒", "Dipantulkan!", `Capingmu memantulkan serangan ${by} kembali kepadanya`, "blocked"],
          absorb: ["🤝", "Diakuisisi!", `${by} mengambil ${SKILLS[m.got] ? SKILLS[m.got].icon + " " + SKILLS[m.got].name : "1 skill"}${m.n ? ` dan ${m.n} skill lain bubar` : ""}`, "magnet"],
          bug: ["🐞", "Aplikasimu nge-bug!", `${by} mengirim bug: jawaban benar berikutnya tidak membuatmu maju`, "freeze"],
          nda: ["📜", "NDA bekerja!", `Serangan ${by} batal & dia kena denda 1 soal`, "blocked"],
          fined: ["📜", "Kena denda NDA!", `${by} punya Kontrak NDA — kamu tidak bisa menjawab soal berikutnya`, "freeze"],
        }[m.kind] || ["⚡", "Kena serangan!", by, "bomb"];
        const own = SKILLS[m.skill]; if (own && !["blocked", "steal", "quake", "reflect", "nda", "fined", "absorb"].includes(m.kind)) { T[0] = own.icon; T[1] = `${own.name}!`; }
        if (m.pos != null) this.pos = m.pos;
        if (m.kind === "blocked") this.shield = false;
        if (m.kind === "reflect" && this.st) this.st.rf = false;
        if (m.kind === "nda" && this.st) this.st.nda = false;
        if (m.kind === "bug") this.st = { ...(this.st || {}), bug: true };
        if (m.kind === "absorb") { this.inv = []; this.mRefreshInv(); }
        if (m.kind === "mud") this.st = { ...(this.st || {}), mud: m.n };
        fx({ icon: T[0], title: T[1], sub: T[2], kind: T[3], ms: 2300 });
        try { navigator.vibrate && navigator.vibrate(m.kind === "blocked" ? 60 : [200, 80, 200]); } catch {}
        return true;
      }
      case "end":
        if (m.mode !== "map") return false;
        this.mEnd(m); return true;
      case "lobby":
        spaceOn(false); this.mode = "classic"; this.inv = []; this.theme = null; this.mClosePicker(); return false;
    }
    return false;
  };

  Player.mTop = function (left) {
    return `<div class="p-top"><span>🗺️ Petak <b>${this.pos ?? 0}</b>/${GOAL}${this.shield ? " 🛡️" : ""}</span>${left}</div>`;
  };

  Player.mQuestion = function (m) {
    this.mClosePicker();
    this.qi = m.qi; this.pos = m.pos; if (m.inv) this.inv = m.inv;
    this.stopTimer && this.stopTimer();
    const reading = (m.read || 0) > 0;
    const top = this.mTop(`<span id="pt">${reading ? `📖 ${m.read}` : `⏱ ${m.left}`}</span>`);
    if (m.frozen) {
      render(`${top}
        <div class="center frozen">
          <div class="big-emoji">❄️</div>
          <h2 style="margin:0">Kamu dibekukan!</h2>
          <p>Kamu tidak bisa menjawab soal ini. Tunggu soal berikutnya…</p>
          <div class="p-q" style="opacity:.6">${esc(m.q)}</div>
        </div>
        <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name)}</span><span class="score-tag">${this.score}</span></div>`);
      Sfx.wrong();
      this.stopTimer = readThenCountdown(m.read || 0, m.left, (r) => { const el = document.getElementById("pt"); if (el) el.textContent = r > 0 ? `📖 ${r}` : `⏱ ${m.left}`; },
        (l) => { const el = document.getElementById("pt"); if (el) el.textContent = `⏱ ${l}`; }, () => {});
      return;
    }
    render(`${top}
      <div class="p-q">${m.hots ? `<span class="hots-tag">🔥 HOTS</span><br>` : ""}${esc(m.q)}</div>
      ${m.hide && m.hide.length ? `<div class="bocoran">💡 Bocoran aktif: 2 jawaban salah dihapus!</div>` : ""}
      ${reading ? `<div class="readbar" id="readbar">📖 Baca soalnya dulu… jawab dalam <b id="rb">${m.read}</b></div>` : ""}
      ${answerButtons({ a: m.a }, { clickable: true, cls: "p-answers" + (reading ? " locked" : "") })}
      <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name)}</span><span class="score-tag">Soal ${m.qi + 1}/${m.total}</span></div>`);
    (m.hide || []).forEach((i) => { const b = document.querySelector(`.p-answers .ans[data-i="${i}"]`); if (b) { b.classList.add("gone"); b.disabled = true; } });
    let sent = false, locked = reading;
    document.querySelectorAll(".p-answers .ans").forEach((b) => b.onclick = () => {
      if (sent || locked || b.disabled) return; sent = true;
      try { navigator.vibrate && navigator.vibrate(40); } catch {}
      Sfx.tick();
      this.conn.send({ t: "answer", qi: m.qi, choice: +b.dataset.i });
      b.classList.add("picked"); document.querySelectorAll(".p-answers .ans").forEach((x) => { if (x !== b) x.classList.add("dim"); });
    });
    this.stopTimer = readThenCountdown(m.read || 0, m.left, (r) => {
      const el = document.getElementById("pt"), rb = document.getElementById("rb");
      if (r > 0) { if (el) el.textContent = `📖 ${r}`; if (rb) rb.textContent = r; return; }
      locked = false; const bar = document.getElementById("readbar"); if (bar) { bar.classList.add("go"); bar.innerHTML = "✍️ Ayo jawab sekarang!"; }
      const box = document.querySelector(".p-answers"); if (box) box.classList.remove("locked");
      if (el) el.textContent = `⏱ ${m.left}`; Sfx.go();
    }, (l) => { const el = document.getElementById("pt"); if (el) el.textContent = `⏱ ${l}`; }, () => {
      if (!sent) this.waiting("Waktu habis! ⌛", "Tunggu hasilnya…", "⌛");
    });
  };

  Player.mProgress = function () {
    const pct = Math.round(((this.pos || 0) / GOAL) * 100);
    return `<div class="mprog"><div class="mbar"><span style="width:${pct}%"></span><i style="left:${pct}%">${avHtml(this.av)}</i></div><div class="mlbl"><span>START</span><span>Petak ${this.pos || 0}/${GOAL}</span><span>🏁</span></div></div>`;
  };

  // ----- Peta mini di HP: lihat posisi semua pemain & ketuk lawan untuk menyerang -----
  const isAttack = (k) => SKILLS[k] && SKILLS[k].target === "pick";
  Player.mHasAttack = function () { return (this.inv || []).some(isAttack); };
  Player.mMapHtml = function () {
    const armed = this.mHasAttack();
    const rows = (this.mrows || []).map((r) => ({ ...r }));
    return `<div class="pmap-wrap" id="pmap">
      <h3>🗺️ Peta <small>${armed ? "Ketuk lawan untuk menyerang ⚔️" : "Dapatkan skill serang untuk menyerang"}</small></h3>
      ${artBoard(this.theme || "space", rows, { me: this.name, phone: true, armed })}
    </div>`;
  };
  Player.mBindMap = function () {
    document.querySelectorAll("#pmap .pt.foe").forEach((b) => b.onclick = () => {
      const t = +b.dataset.t;
      this.mAttackSheet((this.mrows || []).filter((r) => r.n !== this.name && Math.max(0, Math.min(GOAL, r.pos || 0)) === t));
    });
    document.querySelectorAll("#pmap .pt.mine:not(.foe)").forEach((b) => b.onclick = () => toast(`Kamu di petak ${this.pos || 0}. ${GOAL - (this.pos || 0)} petak lagi ke 🏁`));
  };
  // Lembar serang: pilih lawan (kalau satu petak berisi beberapa) lalu pilih senjata
  Player.mAttackSheet = function (targets) {
    if (!targets.length) return;
    const weapons = (this.inv || []).map((k, i) => ({ k, i })).filter((w) => isAttack(w.k));
    this.mClosePicker();
    this._picking = true;
    const ov = document.createElement("div");
    ov.className = "picker"; ov.id = "picker";
    ov.innerHTML = `<div class="picker-card">
        <h3>⚔️ Serang lawan</h3>
        ${weapons.length ? `<p class="muted">Pilih senjata untuk menyerang. ${targets.some((r) => r.sh) ? "🛡️ = lawan punya perisai (seranganmu akan tertahan)." : ""}</p>`
          : `<p class="muted">Kamu belum punya skill serang. ${themeOf(this.theme).earnText}</p>`}
        <div class="picker-list">${targets.map((r) => `
          <div class="atk">
            <div class="atk-who">${avHtml(r.av)} <span class="pkn">${esc(r.n)}</span><small>${r.sh ? "🛡️ " : ""}${r.fz ? "❄️ " : ""}Petak ${r.pos}${(r.inv || []).length ? ` · 🎒 ${r.inv.map((k) => (SKILLS[k] || {}).icon || "").join("")}` : ""}</small></div>
            <div class="atk-btns">${weapons.map((w) => `<button class="btn ${SKILLS[w.k].eff === "back" ? "accent" : "white"} atk-go" data-k="${esc(r.k)}" data-i="${w.i}" data-w="${w.k}">${SKILLS[w.k].icon} ${SKILLS[w.k].name}</button>`).join("") || `<span class="muted">—</span>`}</div>
          </div>`).join("")}
        </div>
        <button class="btn ghost" id="pkCancel">Tutup</button>
      </div>`;
    document.body.appendChild(ov);
    ov.querySelectorAll(".atk-go").forEach((b) => b.onclick = () => {
      try { this.conn.send({ t: "skill", i: +b.dataset.i, k: b.dataset.w, target: b.dataset.k }); } catch {}
      Sfx.tick(); this.mClosePicker();
    });
    ov.onclick = (e) => { if (e.target === ov) this.mClosePicker(); };
    document.getElementById("pkCancel").onclick = () => this.mClosePicker();
  };

  Player.mInvHtml = function () {
    const inv = this.inv || [];
    const slots = [0, 1, 2].map((i) => {
      const k = inv[i];
      if (!k || !SKILLS[k]) return `<div class="slot empty"><span class="si">＋</span><small>Slot kosong</small></div>`;
      const s = SKILLS[k];
      return `<button class="slot" data-i="${i}"><span class="si">${s.icon}</span><b>${s.name}</b><small>${s.desc}</small><span class="use">PAKAI</span></button>`;
    }).join("");
    const st = this.st || {};
    const status = [(this.theme === "tea") ? `🍃 Daun teh <b>${Math.min(3, st.lv || 0)}/3</b>` : "", this.shield ? "🛡️ Perisai aktif" : "", this.clueNext ? "💡 Bocoran siap" : "",
      st.rf ? "👒 Caping siap memantul" : "", st.dbl ? "🍵 Langkah 2× siap" : "", st.mud ? `🌧️ Becek ${st.mud} soal` : "", st.seed ? "🌱 Tunas sedang tumbuh" : "", st.nda ? "📜 NDA aktif" : "", st.mentor ? "🧑‍🏫 Mentor siap" : "", st.bug ? "🐞 Aplikasimu nge-bug" : ""].filter(Boolean).join(" · ");
    return `<div class="inv" id="inv"><h3>🎒 Senjata & Skill <small>${inv.length}/${MAX_INV}</small><button class="sk-all" id="skAll" type="button">📖 Semua skill</button></h3>${status ? `<div class="inv-status">${status}</div>` : ""}<div class="slots">${slots}</div></div>`;
  };
  Player.mBindInv = function () {
    document.querySelectorAll("#inv .slot[data-i]").forEach((b) => b.onclick = () => this.mSkillInfo(+b.dataset.i));
    const all = document.getElementById("skAll"); if (all) all.onclick = () => this.mSkillGuide();
  };
  Player.mRefreshInv = function () {
    const el = document.getElementById("inv");
    if (el) { el.outerHTML = this.mInvHtml(); this.mBindInv(); }
    const mp = document.getElementById("pmap");
    if (mp) { mp.outerHTML = this.mMapHtml(); this.mBindMap(); }
  };

  // Ketuk slot = lihat penjelasan skill dulu (efek + contoh), lalu "Pakai"
  const tgtLabel = (s) => s.target === "pick" ? "⚔️ Serang 1 lawan (pilih target)" : s.target === "auto" ? "🎯 Otomatis ke pemain tepat di depanmu" : s.eff === "quake" ? "💥 Kena semua lawan" : s.eff === "topBack" ? "💥 Kena 3 pemain teratas" : "🙋 Untuk dirimu sendiri";
  Player.mSheet = function (html) {
    this.mClosePicker(); this._picking = true;
    const ov = document.createElement("div"); ov.className = "picker"; ov.id = "picker";
    ov.innerHTML = `<div class="picker-card">${html}</div>`;
    document.body.appendChild(ov);
    ov.onclick = (e) => { if (e.target === ov) this.mClosePicker(); };
    ov.querySelectorAll("[data-close]").forEach((b) => b.onclick = () => this.mClosePicker());
    return ov;
  };
  Player.mSkillInfo = function (i) {
    const k = (this.inv || [])[i], s = SKILLS[k]; if (!s) return;
    Sfx.tick();
    const ov = this.mSheet(`<div class="skinfo"><span class="ski-i">${s.icon}</span><h3>${s.name}</h3><span class="ski-t">${tgtLabel(s)}</span>
        <p class="ski-d">${s.desc}</p><p class="ski-ex">💬 Contoh: ${s.ex}</p></div>
      <button class="btn green" id="skUse">${s.icon} Pakai ${s.name}</button>
      <button class="btn ghost" data-close>Simpan dulu</button>`);
    ov.querySelector("#skUse").onclick = () => { this.mClosePicker(); this.mUse(i); };
  };
  Player.mSkillGuide = function () {
    Sfx.tick();
    this.mSheet(`<h3>📖 Semua skill di ${themeOf(this.theme).icon} ${themeOf(this.theme).name}</h3>
      <div class="sk-guide">${ART.tutorialHtml(this.theme || "space", true, this.allowed)}</div>
      <button class="btn ghost" data-close>Tutup</button>`);
  };

  Player.mUse = function (i) {
    const k = (this.inv || [])[i], s = SKILLS[k];
    if (!s) return;
    if (s.target !== "pick") { try { this.conn.send({ t: "skill", i, k }); } catch {} return; }
    const others = (this.mrows || []).filter((r) => r.n !== this.name);
    if (!others.length) { toast("Belum ada lawan untuk diserang"); return; }
    this.mClosePicker();
    this._picking = true;
    const ov = document.createElement("div");
    ov.className = "picker"; ov.id = "picker";
    ov.innerHTML = `<div class="picker-card">
        <h3>${s.icon} ${s.name}: pilih target</h3><p class="muted">${s.desc}</p>
        <div class="picker-list">${others.map((r) => `<button class="pk" data-k="${esc(r.k)}">${avHtml(r.av)} <span class="pkn">${esc(r.n)}</span><small>${r.sh ? "🛡️ " : ""}${r.rf ? "👒 memantul · " : ""}Petak ${r.pos}${(r.inv || []).length ? ` · 🎒 ${r.inv.map((k) => (SKILLS[k] || {}).icon || "").join("")}` : ""}</small></button>`).join("")}</div>
        <button class="btn ghost" id="pkCancel">Batal</button>
      </div>`;
    document.body.appendChild(ov);
    ov.querySelectorAll(".pk").forEach((b) => b.onclick = () => {
      try { this.conn.send({ t: "skill", i, k, target: b.dataset.k }); } catch {}
      Sfx.tick(); this.mClosePicker();
    });
    document.getElementById("pkCancel").onclick = () => this.mClosePicker();
  };
  Player.mClosePicker = function () {
    const ov = document.getElementById("picker"); if (ov) ov.remove();
    if (this._picking) {
      this._picking = false;
      const pend = this._pendingBoard; this._pendingBoard = null;
      if (pend) this.mBoardView(pend);
    }
  };

  // Riwayat serangan: siapa menyerangku & siapa yang kuserang (dari riwayat skill yang disiarkan host)
  Player.mAtkHtml = function () {
    const me = this.name, h = (this.skHist || []).filter((e) => e.to && e.to !== "semua lawan" ? (e.to === me || e.n === me) : (e.to === "semua lawan" && e.n !== me));
    const cnt = (arr) => { const m = {}; arr.forEach((x) => m[x] = (m[x] || 0) + 1); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
    const byMe = cnt(h.filter((e) => e.n === me && e.to !== "semua lawan").map((e) => e.to)), atMe = cnt(h.filter((e) => e.n !== me).map((e) => e.n));
    const rows = h.slice(0, 12).map((e) => {
      const mine = e.n === me;
      return `<div class="ah ${mine ? "out" : "in"}"><span class="ah-i">${e.i}</span><span class="ah-t">${mine ? "<b>Kamu</b>" : `<b>${esc(e.n)}</b>`} ➜ ${e.to === me ? "<b>kamu</b>" : e.to === "semua lawan" ? "semua (termasuk kamu)" : `<b>${esc(e.to)}</b>`} <small>${esc(e.s)}${e.b ? " · 🛡️ ditahan" : ""}</small></span><span class="ah-q">Soal ${e.q}</span></div>`;
    }).join("");
    return `<div class="atkbox" id="atkHist"><h3>⚔️ Riwayat serangan</h3>
      ${h.length ? `<div class="atk-sum">${atMe.length ? `<span>😠 Paling sering menyerangmu: <b>${esc(atMe[0][0])}</b> ${atMe[0][1]}×</span>` : `<span>😇 Belum ada yang menyerangmu</span>`}${byMe.length ? `<span>🎯 Paling sering kamu serang: <b>${esc(byMe[0][0])}</b> ${byMe[0][1]}×</span>` : ""}</div>${rows}`
        : `<p class="muted" style="margin:0">Belum ada serangan. Siapa yang menyerangmu & siapa yang kamu serang akan tercatat di sini.</p>`}
    </div>`;
  };

  Player.mRankList = function (rows) {
    const me = rows.findIndex((r) => r.n === this.name);
    const show = rows.slice(0, 5);
    if (me >= 5) show.push(rows[me]);
    return `<div class="lb">${show.map((r) => {
      const i = rows.indexOf(r);
      return `<div class="lb-row${r.n === this.name ? " me" : ""}"${r.n === this.name ? "" : ` data-k="${esc(r.k)}" role="button"`}><span class="lb-rank">${i + 1}</span><span class="lb-name">${avHtml(r.av)} ${esc(r.n)}${r.n === this.name ? " · kamu" : ""}</span><span class="mv same">${r.sh ? "🛡️" : ""}${r.fz ? "❄️" : ""}${r.n !== this.name ? (r.inv || []).map((k) => (SKILLS[k] || {}).icon || "").join("") : ""}</span><span class="lb-right"><span class="lb-score">${r.pos}</span><small class="lb-gap">petak</small></span></div>`;
    }).join("")}</div>`;
  };

  Player.mResult = function (m) {
    this.stopTimer && this.stopTimer();
    this.pos = m.pos; this.inv = m.inv || []; this.shield = m.shield; this.score = m.score; this.mrows = m.rows || []; if (m.st) this.st = m.st;
    const ok = m.correct;
    const head = m.frozen ? { cls: "bad", emo: "❄️", title: "Beku", sub: "Kamu dibekukan lawan di soal ini." }
      : !m.answered ? { cls: "bad", emo: "😴", title: "Lewat", sub: "Kamu tidak menjawab." }
      : ok ? { cls: "ok", emo: "✅", title: "Benar!", sub: "" } : { cls: "bad", emo: "❌", title: "Salah", sub: "" };
    const chips = ok ? [`✓ Benar +1`, m.hots ? `🔥 HOTS +1` : "", m.fastest ? `⚡ Tercepat +1` : ""].filter(Boolean) : [];
    const nextBonus = 3 - (m.streak % 3);
    render(`
      ${this.mTop(`<span>#${m.rank} dari ${m.total}</span>`)}
      <div class="result-screen ${head.cls}">
        <div class="res-char">${avHtml(this.av, "xl " + (head.cls === "ok" ? "happy" : "sad"))}<span class="res-badge">${head.emo}</span></div>
        <h2 class="result-title">${head.title}</h2>
        ${head.sub ? `<div>${head.sub}</div>` : ""}
        ${ok ? `<div class="points-pill">+${m.steps} petak</div><div class="mini-top">${chips.map((c) => `<span>${c}</span>`).join("")}</div>` : ""}
        ${m.tile && TILE_FX[m.tile] ? `<div class="earned${TILE_FX[m.tile].d < 0 || TILE_FX[m.tile].freeze ? " full" : ""}">${TILE_FX[m.tile].icon} ${TILE_FX[m.tile].name}: ${TILE_FX[m.tile].desc}</div>` : m.tile === "stopShield" ? `<div class="earned">🛑 STOP ditahan perisaimu!</div>` : ""}
        ${m.dbl ? `<div class="earned">🍵 Teh Hangat: langkahmu 2× lipat!</div>` : ""}
        ${m.mud ? `<div class="earned full">🌧️ Jalan becek: hanya maju 1 petak</div>` : ""}
        ${m.seed ? `<div class="earned">🌱 Tunasmu tumbuh: meloncat maju!</div>` : ""}
        ${m.bug ? `<div class="earned full">🐞 Bug: jawabanmu benar tapi tidak maju</div>` : ""}
        ${m.mentor ? `<div class="earned">🧑‍🏫 Mentor mendorongmu maju 1 petak walau salah</div>` : ""}
        ${(this.theme === "tea") && !(m.earned && m.earned.length) ? `<div class="leafbar">${[0, 1, 2].map((i) => `<span class="${i < Math.min(3, m.leaves || 0) ? "on" : ""}">🍃</span>`).join("")}<small>${Math.min(3, m.leaves || 0)}/3 daun · 3 daun = 1 skill</small></div>` : ""}
        ${m.earned && m.earned.length ? `<div class="earned">🎁 Dapat ${m.earned.map((e) => `${SKILLS[e.k].icon} <b>${SKILLS[e.k].name}</b>`).join(" & ")}!</div>` : ""}
        ${m.full ? `<div class="earned full">🎒 Tas penuh (maks ${MAX_INV}) — pakai senjatamu dulu!</div>` : ""}
        ${ok && !(m.earned && m.earned.length) && m.streak > 0 ? `<div>🔥 Beruntun ${m.streak}x${(this.theme || "space") === "space" ? ` · ${nextBonus} benar lagi dapat senjata` : ""}</div>` : ""}
      </div>
      ${explainHtml(m.right, m.exp || "", "phone")}
      ${C.whoHtml(m.who, this.name, "phone")}
      ${this.mProgress()}
      ${this.mInvHtml()}
      ${this.mMapHtml()}
      <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name)}</span><span class="score-tag">Soal ${m.qn}/${m.nq}</span></div>`);
    this.mBindInv(); this.mBindMap();
    if (m.earned && m.earned.length) { Sfx.fanfare(); try { navigator.vibrate && navigator.vibrate([60, 40, 60, 40, 60]); } catch {} }
    else ok ? Sfx.correct() : Sfx.wrong();
  };

  Player.mBoardView = function (m) {
    this.mrows = m.rows || [];
    if (this._picking) { this._pendingBoard = m; return; }
    this.pos = m.pos; this.inv = m.inv || []; this.shield = m.shield; this.clueNext = m.clueNext; if (m.st) this.st = m.st;
    render(`
      ${this.mTop(`<span>#${m.rank} dari ${m.total}</span>`)}
      <div class="p-board">
        <div class="title-pill" style="font-size:20px;align-self:center">${themeOf(this.theme).icon} ${themeOf(this.theme).name}</div>
        ${(m.fin || []).length ? `<div class="earned">🏁 ${m.fin.map(esc).join(", ")} di garis finish — ${m.fin.includes(this.name) ? "bertahan sampai waktu habis untuk menang!" : "serang sekarang sebelum dia menang!"}</div>` : ""}
        ${m.frozenNext ? `<div class="earned full">❄️ Kamu akan dibekukan di soal berikutnya!</div>` : ""}
        ${this.mInvHtml()}
        ${this.mMapHtml()}
        <h3>Posisi <small>Soal ${m.qn}/${m.nq}</small></h3>
        ${this.mRankList(this.mrows)}
        ${this.mAtkHtml()}
        <p class="foot" style="text-align:center;margin:6px auto 0">Ketuk lawan di peta atau di daftar untuk menyerang ⚔️</p>
      </div>
      <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name)}</span><span class="score-tag">${this.score}</span></div>`);
    this.mBindInv(); this.mBindMap();
    document.querySelectorAll(".p-board .lb-row[data-k]").forEach((el) => el.onclick = () => this.mAttackSheet((this.mrows || []).filter((r) => r.k === el.dataset.k)));
  };

  Player.mEnd = function (m) {
    this._ended = true; this.mClosePicker();
    const medal = MEDALS[m.rank - 1];
    const msg = m.rank === 1 ? "JUARA BALAPAN! 🏁👑" : m.rank <= 3 ? "Naik podium! Keren! 🎉" : "Terima kasih sudah ikut balapan! 🙌";
    render(`
      <div class="center">
        <div class="big-emoji">${medal || "🏁"}</div>
        <div class="title-pill">Peringkat #${m.rank} dari ${m.total}</div>
        <h2 style="margin:0">${msg}</h2>
        <div class="points-pill">Petak ${m.pos}/${m.goal}</div>
        <div class="mini-top"><span>✅ Benar ${m.correct}/${m.nq}</span><span>⭐ ${m.score} poin</span></div>
        <p class="foot">Lihat podium di layar host 👀</p>
      </div>`);
    if (m.rank <= 3) { Sfx.fanfare(); confetti(); }
  };
})();
