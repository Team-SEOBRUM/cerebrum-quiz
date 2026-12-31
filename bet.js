/* Cerebrum Quiz — mode "🎰 Taruhan Pintar" (pasang taruhan sesuai keyakinan).
 * Tiap ronde: topik soal diumumkan dulu → peserta memasang taruhan dari saldo koin →
 * soal muncul → benar = koin bertambah sebesar taruhan (+bonus cepat), salah = koin berkurang.
 * Ronde terakhir = 🎰 RONDE FINAL (hadiah ×2). Saldo terbanyak = juara.
 * Melatih kalibrasi: seberapa yakin kamu benar-benar paham materinya?
 * Host = bandar: saldo, taruhan & skor dihitung di host (HP tidak bisa memalsukan).
 */
(() => {
  "use strict";
  const C = window.CQ;
  if (!C || !C.modes) return;
  const { Host, Player, render, esc, avHtml, Sfx, Music, toast, confetti, answerButtons, shuffle } = C;

  const START = 1000;              // saldo awal
  const BET_MS = 9000;             // waktu memasang taruhan
  const READ_MS = 1200;            // jawaban sebelum 1,2 detik ditolak
  const STAKES = [[10, "10%"], [25, "25%"], [50, "50%"], [100, "ALL IN"]];
  const MIN_BET = 50;
  const RESCUE = 300, RESCUE_MAX = 2; // dana darurat bila bangkrut (maks 2×)
  const SPEED = 0.25;              // bonus cepat maks 25% dari taruhan
  const MEDAL = ["🥇", "🥈", "🥉"];
  const fmt = (n) => Math.round(n).toLocaleString("id-ID");
  const betOf = (bank, pct) => (bank <= MIN_BET ? bank : Math.max(MIN_BET, Math.round((bank * pct) / 100 / 10) * 10));

  const rulesHtml = (n, t) => `<ul class="rules tb-rules">
    <li>🪙 Semua mulai dengan <b>${fmt(START)} koin</b>. Tiap ronde, <b>topik soal diumumkan dulu</b>.</li>
    <li>🎲 Pasang taruhan dalam ${BET_MS / 1000} detik: <b>10% · 25% · 50% · ALL IN</b>. Tidak memilih = 10%.</li>
    <li>✅ Benar = koin <b>+taruhan</b> (+bonus cepat ≤${SPEED * 100}%). ❌ Salah / tidak menjawab = koin <b>−taruhan</b>.</li>
    <li>🎰 Ronde ke-${n} = <b>RONDE FINAL</b>: kemenangan ×2! ${t} detik per soal.</li>
    <li>🆘 Bangkrut? Dapat dana darurat ${RESCUE} koin (maks ${RESCUE_MAX}×). Saldo terbanyak = juara.</li>
  </ul>`;

  function buildDeck(src, n) {
    let pool = window.QUESTIONS || [];
    if (src && src.pool) pool = src.pool;
    else if (src && window.APP_BANK && src.types) pool = window.APP_BANK.q.filter((q) => src.types.includes(q.cat));
    pool = C.safeDeck(pool, "bet");
    const opts = (q) => { if (q.a.length < 4) return { ...q }; const o = shuffle(q.a.map((_, i) => i)); return { ...q, a: o.map((i) => q.a[i]), c: o.indexOf(q.c) }; };
    // variasikan topik antarronde
    const byCat = new Map(); shuffle(pool).forEach((q) => { const k = q.cat || "_"; if (!byCat.has(k)) byCat.set(k, []); byCat.get(k).push(q); });
    const cats = shuffle([...byCat.keys()]), out = [];
    while (out.length < n && cats.some((k) => byCat.get(k).length)) for (const k of cats) { const l = byCat.get(k); if (l.length && out.length < n) out.push(opts(l.pop())); }
    return out;
  }
  const levelOf = (q) => q.lv || q.level || q.d || "";

  // =========================================================
  //  HOST
  // =========================================================
  Host.tbSetup = function () {
    const go = () => this.tbSettings();
    if (this.pickSource) this.pickSource("🎰 Taruhan Pintar", go, () => this.chooseMode()); else go();
  };
  Host.tbSettings = function () {
    let n = 10, t = 20;
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="kicker">🎰 Taruhan Pintar</div>
        <h1 class="logo" style="font-size:clamp(28px,4vw,46px)">Seberapa <span class="hl">yakin</span> kamu?</h1>
        <div class="card" style="max-width:760px;width:100%">
          <b>📜 Aturan</b><div id="tbRules">${rulesHtml(n, t)}</div>
          <b>Jumlah ronde</b>
          <div class="chips" id="tbN">${[6, 10, 15].map((c) => `<button class="chip${c === n ? " on" : ""}" data-v="${c}">${c} ronde</button>`).join("")}</div>
          <b>Waktu menjawab</b>
          <div class="chips" id="tbT">${[15, 20, 30].map((s) => `<button class="chip${s === t ? " on" : ""}" data-v="${s}">${s} detik</button>`).join("")}</div>
          <p class="muted" style="margin:0">👥 Minimal 1 pemain, bisa puluhan pemain.<br>📚 Soal: <b>${this.src ? esc(this.src.label) : "Soal bawaan (Product Knowledge, UTBK, CPNS, SEO)"}</b></p>
          <button class="btn green" id="go">Buat Room →</button>
        </div>
        <button class="btn ghost" id="back">← Pilih mode lain</button>
      </div>`);
    const chips = (id, set) => document.querySelectorAll(`#${id} .chip`).forEach((b) => b.onclick = () => {
      document.querySelectorAll(`#${id} .chip`).forEach((x) => x.classList.remove("on")); b.classList.add("on"); set(+b.dataset.v); Sfx.tick();
      document.getElementById("tbRules").innerHTML = rulesHtml(n, t);
    });
    chips("tbN", (v) => n = v); chips("tbT", (v) => t = v);
    document.getElementById("go").onclick = (e) => { e.target.disabled = true; Object.assign(this, { mode: "bet", tbN: n, time: t, nQ: n }); this.open(); };
    document.getElementById("back").onclick = () => this.chooseMode();
  };

  const newTb = () => ({ bank: START, bet: 0, pct: 0, ans: null, at: 0, ok: 0, bad: 0, allin: 0, rescue: 0, best: 0, hist: [] });
  Host.tbPlayers = function () { return [...this.players.values()].filter((p) => p.tb); };
  Host.tbBoard = function () { return this.tbPlayers().sort((a, b) => b.tb.bank - a.tb.bank || b.tb.ok - a.tb.ok); };

  Host.tbStart = function () {
    if (this.onlinePlayers().length < 1) { toast("⚠️ Belum ada peserta online."); return this.lobby(); }
    this.deck = buildDeck(this.src, this.tbN);
    if (!this.deck.length) { toast("⚠️ Tidak ada soal valid untuk sumber ini. Pilih sumber soal lain."); return this.lobby(); }
    this.tbRounds = this.deck.length;
    for (const p of this.players.values()) { p.tb = newTb(); p.score = START; }
    this.tbRi = -1; this.tbRow = [];
    Music.start("quiz");
    this.tbNext();
  };
  Host.tbFinal = function () { return this.tbRi === this.tbRounds - 1; };

  // ---- Fase 1: pasang taruhan ----
  Host.tbBetMsg = function (p) {
    const q = this.deck[this.tbRi], c = p.tb;
    return { t: "tbb", ri: this.tbRi, n: this.tbRounds, cat: C.catName ? C.catName(this, q.cat) : q.cat || "Umum", lv: levelOf(q), bank: c.bank,
      opts: STAKES.map(([pct, l]) => [pct, l, betOf(c.bank, pct)]), left: Math.max(1, Math.ceil((this.tbBetEnd - Date.now()) / 1000)), final: this.tbFinal() ? 1 : 0,
      pick: c.pct || 0, rescue: c._resc || 0 };
  };
  Host.tbNext = function () {
    if (this.phase === "tbet" || this.phase === "tq") return;
    this.tbRi++;
    if (this.tbRi >= this.tbRounds) return this.tbFinish();
    const q = this.deck[this.tbRi];
    for (const p of this.tbPlayers()) {
      const c = p.tb; c.bet = 0; c.pct = 0; c.ans = null; c.at = 0; c._resc = 0;
      if (c.bank <= 0 && c.rescue < RESCUE_MAX) { c.rescue++; c.bank = RESCUE; c._resc = RESCUE; }
      p.score = c.bank;
    }
    this.phase = "tbet"; this.tbBetEnd = Date.now() + BET_MS;
    this.tbPlayers().forEach((p) => p.online && this.send(p, this.tbBetMsg(p)));
    const fin = this.tbFinal();
    render(`
      <div class="center tb-host" style="justify-content:flex-start;padding-top:22px">
        <div class="kicker">🎰 Ronde ${this.tbRi + 1}/${this.tbRounds}</div>
        ${fin ? `<div class="tb-final">🎰 RONDE FINAL · KEMENANGAN ×2 🎰</div>` : ""}
        <div class="tb-cat"><small>Topik soal berikutnya</small><b>${esc(C.catName ? C.catName(this, q.cat) : q.cat || "Umum")}</b>${levelOf(q) ? `<span>${esc(levelOf(q))}</span>` : ""}</div>
        <h2 style="margin:6px 0">Pasang taruhanmu sekarang! <span class="timer" id="tbT">${BET_MS / 1000}</span></h2>
        <div class="tb-chips">${STAKES.map(([, l]) => `<span>${l}</span>`).join("")}</div>
        <div class="answered" id="tbWho"></div>
      </div>
      <div class="host-actions"><button class="btn white" id="nextBtn">Tampilkan soal ⏭</button></div>`);
    Sfx.go();
    this.tbDrawWho();
    document.getElementById("nextBtn").onclick = () => this.tbAsk();
    clearInterval(this._tbTick);
    this._tbTick = setInterval(() => {
      if (this.phase !== "tbet") return clearInterval(this._tbTick);
      if (document.getElementById("dcWait")) { this.tbBetEnd += 250; return; }
      const l = Math.max(0, Math.ceil((this.tbBetEnd - Date.now()) / 1000)), el = document.getElementById("tbT"); if (el) el.textContent = l;
      if (l <= 0 || (this.tbPlayers().filter((p) => p.online).every((p) => p.tb.pct))) this.tbAsk();
    }, 250);
  };
  Host.tbDrawWho = function () {
    const w = document.getElementById("tbWho"); if (!w) return;
    const qPhase = this.phase === "tq";
    w.innerHTML = this.tbPlayers().filter((p) => p.online).map((p) => { const on = qPhase ? p.tb.ans != null : !!p.tb.pct;
      return `<span class="${on ? "ok" : ""}">${avHtml(p.av)} ${esc(p.name)}${on ? (qPhase ? " ✓" : p.tb.pct === 100 ? " 🔥" : " 🪙") : ""}</span>`; }).join("");
  };

  // ---- Fase 2: soal ----
  Host.tbQMsg = function (p) {
    const q = this.deck[this.tbRi];
    return { t: "tbq", ri: this.tbRi, n: this.tbRounds, q: q.q, a: q.a, time: this.time, rd: READ_MS, bet: p.tb.bet, bank: p.tb.bank, final: this.tbFinal() ? 1 : 0,
      left: Math.max(1, Math.ceil((this.tbEnd - Date.now()) / 1000)), done: p.tb.ans != null ? 1 : 0 };
  };
  Host.tbAsk = function () {
    if (this.phase !== "tbet") return;
    clearInterval(this._tbTick);
    for (const p of this.tbPlayers()) { const c = p.tb; if (!c.pct) { c.pct = 10; c.auto = 1; } else c.auto = 0; c.bet = Math.min(c.bank, betOf(c.bank, c.pct)); if (c.pct === 100) c.allin++; }
    const q = this.deck[this.tbRi];
    if (C.recap) C.recap.log(this, q);
    this.phase = "tq"; this.tbQAt = Date.now(); this.tbEnd = this.tbQAt + this.time * 1000;
    this.tbPlayers().forEach((p) => p.online && this.send(p, this.tbQMsg(p)));
    const fin = this.tbFinal(), pot = this.tbPlayers().reduce((s, p) => s + p.tb.bet, 0);
    render(`
      <div class="center tb-host" style="justify-content:flex-start;padding-top:22px">
        <div class="kicker">🎰 Ronde ${this.tbRi + 1}/${this.tbRounds}${fin ? " · RONDE FINAL ×2" : ""} · 🪙 total taruhan ${fmt(pot)}</div>
        <div class="tb-qt">${esc(q.q)}</div>
        ${answerButtons({ a: q.a }, { cls: "answers tb-ans" })}
        <div class="row" style="align-items:center"><div class="timer" id="tbT">${this.time}</div><div class="ans-count"><b id="tbCnt">0</b>Menjawab</div></div>
        <div class="answered" id="tbWho"></div>
      </div>
      <div class="host-actions"><button class="btn white" id="nextBtn">Buka jawaban ⏭</button></div>`);
    Sfx.go(); this.tbDrawWho();
    document.getElementById("nextBtn").onclick = () => this.tbReveal();
    this._tbTick = setInterval(() => {
      if (this.phase !== "tq") return clearInterval(this._tbTick);
      if (document.getElementById("dcWait")) { this.tbEnd += 250; return; }
      const l = Math.max(0, Math.ceil((this.tbEnd - Date.now()) / 1000)), el = document.getElementById("tbT");
      if (el) { el.textContent = l; el.classList.toggle("low", l <= 5); }
      if (l <= 0) this.tbReveal();
    }, 250);
  };
  Host.tbMsg = function (p, m) {
    if (!p || !p.tb) return;
    const c = p.tb, now = Date.now();
    if (m.t === "tbbet") {
      if (this.phase !== "tbet" || m.ri !== this.tbRi) return;
      const pct = STAKES.find((s) => s[0] === Math.floor(Number(m.pct)));
      if (!pct) return;
      c.pct = pct[0];
      this.send(p, { t: "tbok", pct: c.pct, bet: betOf(c.bank, c.pct) });
      this.tbDrawWho();
      return;
    }
    if (m.t !== "tbans" || this.phase !== "tq" || m.ri !== this.tbRi || c.ans != null) return;
    const q = this.deck[this.tbRi], ch = Math.floor(Number(m.choice));
    if (!(ch >= 0 && ch < q.a.length)) return;
    if (now - this.tbQAt < READ_MS - 150) { this.send(p, { t: "tbqe" }); return; }
    if (now > this.tbEnd + 1000) return;
    c.ans = ch; c.at = now;
    if (C.recap) C.recap.ans(this, p, q, ch);
    this.send(p, { t: "tbaok" });
    const n = this.tbPlayers().filter((x) => x.tb.ans != null).length, el = document.getElementById("tbCnt"); if (el) el.textContent = n;
    this.tbDrawWho();
    const on = this.tbPlayers().filter((x) => x.online);
    if (on.length && on.every((x) => x.tb.ans != null)) setTimeout(() => this.tbReveal(), 600);
  };

  // ---- Fase 3: buka jawaban ----
  Host.tbReveal = function () {
    if (this.phase !== "tq") return;
    this.phase = "trev"; clearInterval(this._tbTick);
    const q = this.deck[this.tbRi], fin = this.tbFinal(), span = this.time * 1000;
    const prev = new Map(this.tbBoard().map((p, i) => [p.key, i + 1]));
    const res = this.tbPlayers().map((p) => {
      const c = p.tb, ok = c.ans === q.c;
      let delta;
      if (ok) { const sp = Math.max(0, 1 - (c.at - this.tbQAt) / span); delta = Math.round(c.bet * (1 + SPEED * sp) * (fin ? 2 : 1)); c.ok++; }
      else { delta = -c.bet; c.bad++; }
      c.bank = Math.max(0, c.bank + delta); c.best = Math.max(c.best, delta); p.score = c.bank;
      c.hist.push({ ri: this.tbRi, pct: c.pct, bet: c.bet, ok, d: delta });
      return { p, ok, delta, ans: c.ans };
    });
    const board = this.tbBoard();
    const lb = board.map((p, i) => ({ k: p.key, r: i + 1, n: p.name, av: p.av, s: p.tb.bank, d: (prev.get(p.key) || i + 1) - (i + 1) }));
    const right = res.filter((r) => r.ok).length, big = res.filter((r) => r.ok).sort((a, b) => b.delta - a.delta)[0], loss = res.filter((r) => !r.ok).sort((a, b) => a.delta - b.delta)[0];
    this.tbRow.push({ ri: this.tbRi, cat: C.catName ? C.catName(this, q.cat) : q.cat, right, n: res.length });
    const last = this.tbRi + 1 >= this.tbRounds, exp = C.explainOf ? C.explainOf(q) : q.e || "";
    for (const r of res) {
      const p = r.p, pos = board.indexOf(p) + 1;
      if (p.online) this.send(p, { t: "tbr", ri: this.tbRi, n: this.tbRounds, ok: r.ok ? 1 : 0, none: r.ans == null ? 1 : 0, right: q.a[q.c], exp, delta: r.delta, bet: p.tb.bet,
        bank: p.tb.bank, pos, of: board.length, last: last ? 1 : 0, final: fin ? 1 : 0,
        lb: lb.slice(0, 10).map((x) => ({ ...x, me: x.k === p.key, k: undefined })), meRow: pos > 10 ? { ...lb[pos - 1], me: true, k: undefined } : null });
    }
    render(`
      <div class="center tb-host" style="justify-content:flex-start;padding-top:22px">
        <div class="kicker">🎰 Ronde ${this.tbRi + 1}/${this.tbRounds} · ✅ ${right}/${res.length} benar</div>
        <div class="tb-qt">${esc(q.q)}</div>
        ${answerButtons({ a: q.a }, { cls: "answers tb-ans" })}
        ${exp ? `<div class="tb-exp">💡 ${esc(exp)}</div>` : ""}
        <div class="tb-hl">${big ? `<span>🤑 Untung terbesar: <b>${esc(big.p.name)}</b> +${fmt(big.delta)}</span>` : ""}${loss && loss.delta < 0 ? `<span>😱 Rugi terbesar: <b>${esc(loss.p.name)}</b> ${fmt(loss.delta)}</span>` : ""}</div>
        <table class="st" style="max-width:760px;width:100%"><thead><tr><th>#</th><th>Pemain</th><th>Taruhan</th><th>Hasil</th><th>Saldo</th></tr></thead>
        <tbody>${board.slice(0, 12).map((p, i) => { const r = res.find((x) => x.p === p); return `<tr class="${i < 3 ? "top" + (i + 1) : ""}"><td>${i + 1}</td><td class="nm">${avHtml(p.av)} ${esc(p.name)}</td><td>${p.tb.pct === 100 ? "🔥 ALL IN" : p.tb.pct + "%"}</td><td>${r.ok ? "✅ +" : "❌ "}${fmt(r.delta)}</td><td class="tot">${fmt(p.tb.bank)}</td></tr>`; }).join("")}</tbody></table>
      </div>
      <div class="host-actions"><button class="btn ${last ? "green" : "white"}" id="nextBtn">${last ? "Lihat juara 🏆" : "Ronde berikutnya ▶"}</button></div>`);
    document.querySelectorAll(".tb-host .ans").forEach((el) => { const ok = +el.dataset.i === q.c; el.classList.toggle("dim", !ok); el.classList.toggle("tb-right-ans", ok); });
    Sfx.gong && Sfx.gong();
    document.getElementById("nextBtn").onclick = () => { if (this.phase === "trev") this.tbNext(); };
    this.autoNext("tbrev:" + this.tbRi, 15);
  };

  Host.tbJoin = function (p) {
    if (!this.tbRounds || !["tbet", "tq", "trev"].includes(this.phase)) return;
    if (!p.tb) { p.tb = newTb(); p.score = START; }
    if (this.phase === "tbet") this.send(p, this.tbBetMsg(p));
    else if (this.phase === "tq") { if (!p.tb.bet) { p.tb.pct = 10; p.tb.bet = betOf(p.tb.bank, 10); } this.send(p, this.tbQMsg(p)); }
  };

  Host.tbFinish = function () {
    if (this.phase === "end") return;
    this.phase = "end"; clearInterval(this._tbTick); Music.stop(); this.dcUpdate && this.dcUpdate();
    const rk = this.tbBoard();
    const row = (p, i) => ({ r: i + 1, n: p.name, s: p.tb.bank, ok: p.tb.ok, bad: p.tb.bad, allin: p.tb.allin, best: p.tb.best, rescue: p.tb.rescue,
      acc: p.tb.ok + p.tb.bad ? Math.round((p.tb.ok / (p.tb.ok + p.tb.bad)) * 100) : 0, cal: calib(p.tb.hist) });
    const rows = rk.map(row);
    rk.forEach((p, i) => this.send(p, { t: "end", mode: "bet", rank: i + 1, n: rk.length, me: rows[i], top: rows.slice(0, 3) }));
    const top = rk.slice(0, 3);
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="title-pill">🏆 Juara Taruhan Pintar</div>
        <div class="dg-podium">${[1, 0, 2].map((i) => top[i] ? `<div class="dg-pod p${i + 1}"><div class="big-emoji" style="font-size:56px">${avHtml(top[i].av, "lg")}</div><div class="dg-pn">${MEDAL[i]} <b>${esc(top[i].name)}</b></div><small>🪙 ${fmt(rows[i].s)} · 🎯 ${rows[i].acc}%</small><div class="dg-step"></div></div>` : "").join("")}</div>
        <table class="st" style="max-width:860px;width:100%"><thead><tr><th>#</th><th>Pemain</th><th>🪙 Saldo</th><th>✅ Benar</th><th>🎯 Akurasi</th><th>🔥 All in</th><th>🧠 Kalibrasi</th></tr></thead>
        <tbody>${rk.map((p, i) => `<tr class="${i < 3 ? "top" + (i + 1) : ""}"><td>${i + 1}</td><td class="nm">${avHtml(p.av)} ${esc(p.name)}</td><td class="tot">${fmt(rows[i].s)}</td><td>${rows[i].ok}/${rows[i].ok + rows[i].bad}</td><td>${rows[i].acc}%</td><td>${rows[i].allin}</td><td>${rows[i].cal}</td></tr>`).join("")}</tbody></table>
        <p class="muted" style="max-width:760px">🧠 <b>Kalibrasi</b> = seberapa tepat keyakinanmu: taruhan besar saat benar & kecil saat ragu. 🙈 Nekat = sering salah dengan taruhan besar · 🐢 Terlalu ragu = sering benar tapi bertaruh kecil.</p>
        <div class="row"><button class="btn green" id="againBtn">🔁 Main lagi</button><button class="btn ghost" id="homeBtn">Selesai</button></div>
      </div>`);
    setTimeout(() => { Sfx.fanfare(); confetti(4500); }, 600);
    setTimeout(() => { if (this.phase === "end") Music.start("end"); }, 3000);
    document.getElementById("againBtn").onclick = () => {
      for (const p of this.players.values()) { this.send(p, { t: "lobby" }); p.tb = null; }
      [...this.players.values()].filter((p) => !p.online).forEach((p) => this.players.delete(p.key));
      this.tbRounds = 0; this.deck = []; this.lobby();
    };
    document.getElementById("homeBtn").onclick = () => {
      if (!confirm("Tutup room ini? Semua pemain akan terputus.")) return;
      try { this.peer.destroy(); } catch {}
      this.players.clear(); location.href = location.pathname;
    };
  };
  // Kalibrasi: taruhan besar saat benar & kecil saat salah = jitu. Salah dengan taruhan besar = nekat, benar dengan taruhan kecil = terlalu ragu.
  function calib(h) {
    if (!h.length) return "-";
    const over = h.filter((x) => !x.ok).reduce((s, x) => s + x.pct, 0), under = h.filter((x) => x.ok).reduce((s, x) => s + (100 - x.pct), 0);
    const v = 100 - (over + under) / h.length;
    return v >= 75 ? "🧠 Jitu" : v >= 55 ? "👍 Baik" : over >= under ? "🙈 Nekat" : "🐢 Terlalu ragu";
  }

  C.modes.bet = {
    name: "Taruhan Pintar",
    start() { return this.tbStart(); },
    join(p) { return this.tbJoin(p); },
    msgs: ["tbbet", "tbans"],
    msg(p, m) { return this.tbMsg(p, m); },
    label() { return `🎰 Taruhan Pintar · ${this.tbN} ronde · ${this.time} detik/soal · saldo awal ${fmt(START)} koin`; },
  };

  const origChoose = Host.chooseMode;
  if (origChoose) Host.chooseMode = function () {
    origChoose.call(this);
    const modes = document.querySelector(".modes"); if (!modes) return;
    modes.insertAdjacentHTML("beforeend", `<button class="mode-card bet" id="mBet">
      <span class="mode-tag">BARU</span>
      <span class="mode-ico">🎰</span><b>Taruhan Pintar</b>
      <small>Topik diumumkan dulu, lalu pasang taruhan koin sesuai keyakinanmu. Benar = koin bertambah, salah = berkurang. Ronde final ×2!</small>
    </button>`);
    document.getElementById("mBet").onclick = () => { Sfx.tick(); this.tbSetup(); };
  };

  // =========================================================
  //  PLAYER (HP)
  // =========================================================
  const origM = Player.mOnMsg;
  Player.mOnMsg = function (m) {
    if (this.tbOnMsg(m)) return true;
    return origM ? origM.call(this, m) : false;
  };
  const lbHtml = (m) => !m.lb || !m.lb.length ? "" : `<div class="ar-lb tb-lb"><h4>🏅 Klasemen saldo</h4>
    ${[...m.lb, ...(m.meRow ? [m.meRow] : [])].map((x) => `<div class="ar-lbr${x.me ? " me" : ""}"><span class="ar-lbn">${x.r <= 3 ? MEDAL[x.r - 1] : x.r}</span>${avHtml(x.av)}<b>${esc(x.n)}${x.me ? " (kamu)" : ""}</b>
      <i class="${x.d > 0 ? "up" : x.d < 0 ? "dn" : ""}">${x.d > 0 ? "▲" + x.d : x.d < 0 ? "▼" + -x.d : ""}</i><span class="ar-lbs">🪙 ${fmt(x.s)}</span></div>`).join("")}
    <small class="muted">${m.last ? "🏁 Ronde terakhir selesai — juara segera diumumkan!" : "⏭ Ronde berikutnya segera dimulai…"}</small></div>`;
  Player.tbOnMsg = function (m) {
    switch (m.t) {
      case "tbb": this.mode = "bet"; this.tbBet(m); return true;
      case "tbok": {
        if (this.mode !== "bet") return true;
        document.querySelectorAll(".tb-stake").forEach((b) => b.classList.toggle("on", +b.dataset.p === m.pct));
        const s = document.getElementById("tbSel"); if (s) s.innerHTML = `✓ Taruhan terpasang: <b>🪙 ${fmt(m.bet)}</b> (boleh diganti sampai waktu habis)`;
        return true;
      }
      case "tbq": this.mode = "bet"; this.tbQ(m); return true;
      case "tbqe": { if (this.mode !== "bet") return true; toast("📖 Baca soalnya dulu, jangan asal tebak!"); const box = document.getElementById("tbQ"); if (box && box._reset) box._reset(); return true; }
      case "tbaok": { const s = document.getElementById("tbSt"); if (s) s.textContent = "✓ Jawaban terkunci — tunggu hasilnya…"; return true; }
      case "tbr": this.mode = "bet"; this.tbRes(m); return true;
      case "end": if (m.mode !== "bet") return false; this.tbEndScr(m); return true;
      case "lobby": if (this.mode === "bet") this.mode = "classic"; return false;
    }
    return false;
  };
  Player.tbBet = function (m) {
    clearInterval(this._tbT);
    render(`<div class="p-top"><span>🎰 Ronde ${m.ri + 1}/${m.n}</span><span id="tbTl">⏱ ${m.left}</span><span>🪙 ${fmt(m.bank)}</span></div>
      <div class="tb-phone">
        ${m.final ? `<div class="tb-final">🎰 RONDE FINAL · MENANG ×2</div>` : ""}
        ${m.rescue ? `<div class="tb-resc">🆘 Kamu bangkrut — dapat dana darurat 🪙 ${fmt(m.rescue)}</div>` : ""}
        <div class="tb-cat"><small>Topik soal</small><b>${esc(m.cat)}</b>${m.lv ? `<span>${esc(m.lv)}</span>` : ""}</div>
        <p class="tb-ask">Seberapa yakin kamu menguasai topik ini?</p>
        <div class="tb-stakes">${m.opts.map(([pct, l, amt]) => `<button class="tb-stake${pct === 100 ? " allin" : ""}${pct === m.pick ? " on" : ""}" data-p="${pct}"><b>${l}</b><small>🪙 ${fmt(amt)}</small></button>`).join("")}</div>
        <p class="foot" id="tbSel">Tidak memilih = otomatis 10%.</p>
      </div>`);
    let left = m.left;
    this._tbT = setInterval(() => { left--; const el = document.getElementById("tbTl"); if (!el || left < 0) return clearInterval(this._tbT); el.textContent = `⏱ ${left}`; }, 1000);
    document.querySelectorAll(".tb-stake").forEach((b) => b.onclick = () => { Sfx.tick(); this.conn.send({ t: "tbbet", ri: m.ri, pct: +b.dataset.p }); });
    Sfx.go && Sfx.go();
  };
  Player.tbQ = function (m) {
    clearInterval(this._tbT);
    render(`<div class="p-top"><span>🎰 ${m.ri + 1}/${m.n}${m.final ? " · FINAL ×2" : ""}</span><span id="tbTl">⏱ ${m.left}</span><span>🎲 ${fmt(m.bet)}</span></div>
      <div class="tb-phone" id="tbQ"><div class="cs-qt tb-pq">${esc(m.q)}</div>
        ${m.done ? "" : answerButtons({ a: m.a }, { clickable: true, cls: "p-answers" })}
        <p class="foot" id="tbSt">${m.done ? "✓ Jawaban terkunci — tunggu hasilnya…" : `Taruhanmu 🪙 ${fmt(m.bet)} dari saldo 🪙 ${fmt(m.bank)}`}</p></div>`);
    let left = m.left;
    this._tbT = setInterval(() => { left--; const el = document.getElementById("tbTl"); if (!el || left < 0) return clearInterval(this._tbT); el.textContent = `⏱ ${left}`; el.classList.toggle("low", left <= 5); }, 1000);
    if (m.done) return;
    const box = document.getElementById("tbQ"), bs = box.querySelectorAll(".ans");
    let sent = false; const openAt = Date.now() + (m.rd || 0);
    box._reset = () => { sent = false; bs.forEach((x) => { x.classList.remove("picked"); x.classList.toggle("dim", Date.now() < openAt); }); };
    if (m.rd) { bs.forEach((b) => b.classList.add("dim")); setTimeout(() => { if (!sent) bs.forEach((b) => b.classList.remove("dim")); }, m.rd); }
    bs.forEach((b) => b.onclick = () => {
      if (sent || Date.now() < openAt) return; sent = true; Sfx.tick();
      b.classList.add("picked"); bs.forEach((x) => { if (x !== b) x.classList.add("dim"); });
      this.conn.send({ t: "tbans", ri: m.ri, choice: +b.dataset.i });
    });
  };
  Player.tbRes = function (m) {
    clearInterval(this._tbT);
    render(`<div class="p-top"><span>🎰 Hasil ${m.ri + 1}/${m.n}</span><span>#${m.pos}/${m.of}</span></div>
      <div class="tb-phone">
        <div class="tb-res ${m.ok ? "ok" : "bad"}"><b>${m.ok ? "+" : ""}${fmt(m.delta)}</b><small>${m.ok ? `✅ Benar!${m.final ? " (×2 ronde final)" : ""}` : m.none ? "⌛ Tidak menjawab" : "❌ Salah"} · saldo 🪙 ${fmt(m.bank)}</small></div>
        <div class="tb-right">Jawaban benar: <b>${esc(m.right)}</b></div>
        ${m.exp ? `<div class="tb-exp">💡 ${esc(m.exp)}</div>` : ""}
        ${lbHtml(m)}
      </div>`);
    if (m.ok) { Sfx.correct(); if (m.delta >= 500) confetti(1500); } else Sfx.wrong();
  };
  Player.tbEndScr = function (m) {
    this._ended = true; clearInterval(this._tbT);
    const r = m.me || {};
    render(`<div class="center" style="justify-content:flex-start;padding-top:18px">
      <div class="big-emoji">${m.rank <= 3 ? MEDAL[m.rank - 1] : "🎰"}</div>
      <div class="title-pill">Peringkat ${m.rank}/${m.n}</div>
      <div class="points-pill">🪙 ${fmt(r.s)} koin</div>
      <div class="cs-stats"><span>✅ ${r.ok}/${r.ok + r.bad}</span><span>🎯 ${r.acc}%</span><span>🔥 ${r.allin}× all in</span><span>${r.cal}</span></div>
      <div class="sq-mvps">${(m.top || []).map((x) => `<span>${MEDAL[x.r - 1]} <b>${esc(x.n)}</b> · 🪙 ${fmt(x.s)}</span>`).join("")}</div>
      <p class="foot">Terima kasih sudah ikut Taruhan Pintar! 🎰</p></div>`);
    if (m.rank <= 3) { Sfx.fanfare(); confetti(3000); }
  };
})();
