/* Cerebrum Quiz — mode "🕵️ Editor Jeli" (sunting kalimat ala editor).
 * Tiap kalimat memuat SATU kesalahan berbahasa (kata baku, huruf kapital, tanda baca, penulisan kata, kalimat efektif).
 * Langkah 1: ketuk kata yang salah di HP. Langkah 2: pilih perbaikannya. Lanjut ke kalimat berikutnya tanpa menunggu.
 * Combo 🔥 untuk jawaban sempurna beruntun. Akhir game: daftar kesalahanmu + pembahasan aturan.
 * Pokayoke: host memegang kunci (HP tidak pernah menerima letak kesalahan sebelum menjawab), urutan kalimat diacak
 * per pemain (tidak bisa mencontek tetangga), ketukan < 1 detik ditolak, sekali ketuk terkunci, semua skor dihitung host.
 */
(() => {
  "use strict";
  const C = window.CQ;
  if (!C || !C.modes || !window.EDITOR_BANK) return;
  const { Host, Player, render, esc, avHtml, Sfx, Music, toast, confetti, shuffle } = C;
  const CATS = window.EDITOR_CATS || {};
  const READ_MS = 1000, FB_MS = 2300;
  const P_FIND = 40, P_FIX = 60, P_SPEED = 30, P_COMBO = 10, COMBO_MAX = 5;
  const MEDAL = ["🥇", "🥈", "🥉"];
  const fmt = (n) => Math.round(n).toLocaleString("id-ID");
  const catN = (k) => `${(CATS[k] || {}).i || "📝"} ${(CATS[k] || {}).n || k}`;
  const optTxt = (o) => (o === "" ? "🗑️ Hapus bagian ini" : o);

  // kalimat → kepingan per kata; bagian [salah] dipecah per kata juga (agar tidak ketahuan dari bentuk kepingan)
  function prep([cat, s, fix, dist, e], id) {
    const toks = [], span = [];
    for (const m of s.match(/\[[^\]]+\]\S*|\S+/g) || []) {
      if (m[0] !== "[") { toks.push(m); continue; }
      const j = m.indexOf("]"), inner = m.slice(1, j).split(/\s+/), trail = m.slice(j + 1);
      inner.forEach((w, x) => { span.push(toks.length); toks.push(w + (x === inner.length - 1 ? trail : "")); });
    }
    const wrong = s.match(/\[([^\]]+)\]/)[1], trail = (s.match(/\[[^\]]+\](\S*)/) || [])[1] || "";
    const opts = shuffle([fix, ...dist]);
    // kalimat setelah diperbaiki
    const fixed = s.replace(/\[[^\]]+\](\S*)/, (_, t) => (fix === "" ? "\u0000" + t : fix + t)).replace(/\s*\u0000/, "").replace(/\s+/g, " ").trim();
    return { id, cat, toks, span, wrong, trail, fix, opts, c: opts.indexOf(fix), e, plain: s.replace(/[[\]]/g, ""), fixed };
  }
  const BANK = window.EDITOR_BANK.map(prep);

  const rulesHtml = (n, t) => `<ul class="rules ej-rules">
    <li>🕵️ Ada <b>${n} kalimat</b>, masing-masing punya <b>tepat 1 kesalahan</b> berbahasa.</li>
    <li>👆 <b>Langkah 1:</b> ketuk kata yang salah (+${P_FIND}). <b>Langkah 2:</b> pilih perbaikannya (+${P_FIX} & bonus cepat ≤${P_SPEED}).</li>
    <li>🔥 Sempurna beruntun = combo +${P_COMBO} s.d. +${P_COMBO * COMBO_MAX}. Salah ketuk = combo putus.</li>
    <li>⚡ Tanpa menunggu: tiap pemain jalan dengan temponya sendiri, ${t} detik per kalimat. Urutan kalimat tiap pemain berbeda.</li>
    <li>📚 Setelah menjawab, aturan bahasanya langsung dijelaskan. Daftar kesalahanmu tampil di akhir.</li>
  </ul>`;
  const howHtml = () => `<div class="ej-how"><b>🕵️ Cara main Editor Jeli</b>
    <ol><li>Baca kalimat, lalu <b>ketuk kata yang salah</b>.</li><li>Pilih <b>perbaikan yang benar</b> (bisa juga "hapus bagian ini").</li><li>Baca penjelasan aturannya, lanjut kalimat berikutnya!</li></ol>
    <div class="bc-tips">${Object.entries(CATS).map(([k, c]) => `<span><b>${catN(k)}</b> — ${esc(c.tip)}</span>`).join("")}</div></div>`;

  // =========================================================
  //  HOST
  // =========================================================
  Host.ejSetup = function () {
    let n = 15, cat = "campur", t = 25;
    const cnt = () => (cat === "campur" ? BANK.length : BANK.filter((b) => b.cat === cat).length);
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="kicker">🕵️ Editor Jeli</div>
        <h1 class="logo" style="font-size:clamp(28px,4vw,46px)">Temukan <span class="hl">salahnya</span>, perbaiki <span class="hl">kalimatnya</span></h1>
        <div class="card" style="max-width:780px;width:100%">
          <b>📜 Aturan</b><div id="ejRules">${rulesHtml(n, t)}</div>
          <b>Jumlah kalimat</b>
          <div class="chips" id="ejN">${[10, 15, 20].map((c) => `<button class="chip${c === n ? " on" : ""}" data-v="${c}">${c} kalimat</button>`).join("")}</div>
          <b>Materi</b>
          <div class="chips" id="ejC"><button class="chip on" data-v="campur">🎲 Campur semua</button>${Object.keys(CATS).map((k) => `<button class="chip" data-v="${k}">${catN(k)}</button>`).join("")}</div>
          <b>Waktu per kalimat</b>
          <div class="chips" id="ejT">${[20, 25, 35].map((s) => `<button class="chip${s === t ? " on" : ""}" data-v="${s}">${s} detik</button>`).join("")}</div>
          <p class="muted" style="margin:0" id="ejInfo"></p>
          <button class="btn green" id="go">Buat Room →</button>
        </div>
        <button class="btn ghost" id="back">← Pilih mode lain</button>
      </div>`);
    const info = () => { const k = cnt(); document.getElementById("ejInfo").innerHTML = `📚 Bank: <b>${BANK.length} kalimat</b> orisinal (PUEBI & KBBI) — materi ini: <b>${k} kalimat</b>${k < n ? ` <span class="bc-warn">(dipakai ${k} kalimat)</span>` : ""}.<br>👥 Minimal 1 pemain, bisa puluhan pemain.`; };
    const chips = (id, set) => document.querySelectorAll(`#${id} .chip`).forEach((b) => b.onclick = () => {
      document.querySelectorAll(`#${id} .chip`).forEach((x) => x.classList.remove("on")); b.classList.add("on"); set(b.dataset.v); Sfx.tick();
      document.getElementById("ejRules").innerHTML = rulesHtml(Math.min(n, cnt()), t); info();
    });
    chips("ejN", (v) => n = +v); chips("ejC", (v) => cat = v); chips("ejT", (v) => t = +v);
    info();
    document.getElementById("go").onclick = (e) => { e.target.disabled = true; Object.assign(this, { mode: "editor", ejN: n, ejCat: cat, time: t, nQ: n, src: null }); this.open(); };
    document.getElementById("back").onclick = () => this.chooseMode();
  };

  const kisi0 = Host.kisiBuild;
  Host.kisiBuild = function () {
    if (this.mode !== "editor") return kisi0 ? kisi0.call(this) : null;
    const pool = this.ejCat === "campur" ? BANK : BANK.filter((b) => b.cat === this.ejCat);
    const ks = [...new Set(pool.map((b) => b.cat))];
    const topics = ks.map((k) => ({ n: catN(k), c: pool.filter((b) => b.cat === k).length, pct: Math.round((pool.filter((b) => b.cat === k).length / pool.length) * 100), lv: [], kw: [] }));
    return { title: "Kisi-kisi Editor Jeli", total: pool.length, topics, note: `${Math.min(this.ejN, pool.length)} kalimat · ${this.time} detik/kalimat · acuan PUEBI & KBBI`, sig: `editor|${this.ejCat}|${this.ejN}|${this.time}` };
  };
  const extra0 = window.CQ_KISI_EXTRA;
  window.CQ_KISI_EXTRA = (bp) => (bp && /Editor Jeli/.test(bp.title) ? howHtml() : extra0 ? extra0(bp) : "");

  const newEj = (n) => ({ order: shuffle([...Array(n).keys()]), i: 0, st: "find", at: 0, end: 0, pts: 0, ok: 0, find: 0, n: 0, streak: 0, best: 0, cat: {}, log: [], tap: -1 });
  Host.ejPlayers = function () { return [...this.players.values()].filter((p) => p.ej); };
  Host.ejBoard = function () { return this.ejPlayers().sort((a, b) => b.ej.pts - a.ej.pts || b.ej.ok - a.ej.ok || a.ej.doneAt - b.ej.doneAt); };

  Host.ejStart = function () {
    if (this.onlinePlayers().length < 1) { toast("⚠️ Belum ada peserta online."); return this.lobby(); }
    const pool = this.ejCat === "campur" ? BANK : BANK.filter((b) => b.cat === this.ejCat);
    // variasikan kategori
    const by = new Map(); shuffle(pool).forEach((b) => { if (!by.has(b.cat)) by.set(b.cat, []); by.get(b.cat).push(b); });
    const ks = shuffle([...by.keys()]), deck = [];
    while (deck.length < this.ejN && ks.some((k) => by.get(k).length)) for (const k of ks) { const l = by.get(k); if (l.length && deck.length < this.ejN) deck.push(l.pop()); }
    if (!deck.length) { toast("⚠️ Bank kalimat kosong."); return this.lobby(); }
    this.deck = deck; this.ejLen = deck.length;
    for (const p of this.players.values()) { p.ej = newEj(deck.length); p.score = 0; }
    this.phase = "ejplay"; this.ejT0 = Date.now(); this.ejEnd = this.ejT0 + (deck.length * (this.time + FB_MS / 1000) + 10) * 1000;
    if (C.recap) deck.forEach((b) => C.recap.log(this, this.ejRq(b)));
    Music.start("quiz");
    render(`
      <div class="center ej-host" style="justify-content:flex-start;padding-top:22px">
        <div class="kicker">🕵️ Editor Jeli · ${deck.length} kalimat · ${this.time} dtk/kalimat</div>
        <h2 style="margin:0">Temukan & perbaiki kesalahannya di HP kalian! ✍️</h2>
        <div class="row" style="align-items:center"><div class="timer" id="ejT">${Math.ceil((this.ejEnd - Date.now()) / 1000)}</div><div class="ans-count"><b id="ejCnt">0</b>Selesai</div></div>
        <div class="ej-board" id="ejBoard"></div>
        <div class="ej-feed" id="ejFeed"></div>
      </div>
      <div class="host-actions"><button class="btn white" id="nextBtn">Akhiri game ⏭</button></div>`);
    Sfx.go();
    document.getElementById("nextBtn").onclick = () => this.ejFinish();
    for (const p of this.ejPlayers()) this.ejServe(p);
    this.ejDraw();
    clearInterval(this._ejTick); let k = 0;
    this._ejTick = setInterval(() => {
      if (this.phase !== "ejplay") return clearInterval(this._ejTick);
      if (document.getElementById("dcWait")) { this.ejEnd += 250; for (const p of this.ejPlayers()) p.ej.end += 250; return; }
      const now = Date.now();
      for (const p of this.ejPlayers()) { const s = p.ej; if ((s.st === "find" || s.st === "fix") && s.end && now > s.end) this.ejResolve(p, "time"); }
      const l = Math.max(0, Math.ceil((this.ejEnd - now) / 1000)), el = document.getElementById("ejT");
      if (el) { el.textContent = l; el.classList.toggle("low", l <= 10); }
      if (++k % 4 === 0) this.ejDraw();
      const on = this.ejPlayers().filter((p) => p.online);
      if (l <= 0 || (on.length && on.every((p) => p.ej.st === "done"))) this.ejFinish();
    }, 250);
  };
  Host.ejRq = function (b) { return { cat: `Editor Jeli — ${(CATS[b.cat] || {}).n || b.cat}`, q: `Perbaiki: "${b.plain}" (bagian salah: "${b.wrong}")`, a: [optTxt(b.fix), ...b.opts.filter((o) => o !== b.fix).map(optTxt)], c: 0, e: `${b.e} → ${b.fixed}` }; };
  Host.ejCur = function (p) { const s = p.ej; return this.deck[s.order[s.i]]; };
  Host.ejServe = function (p) {
    const s = p.ej;
    if (s.i >= this.ejLen) { s.st = "done"; s.doneAt = s.doneAt || Date.now(); if (p.online) this.send(p, this.ejDoneMsg(p)); return; }
    const b = this.ejCur(p), now = Date.now();
    s.st = "find"; s.at = now; s.end = Math.min(now + this.time * 1000, Math.max(now + 5000, this.ejEnd)); s.tap = -1;
    if (p.online) this.send(p, this.ejSMsg(p));
  };
  Host.ejSMsg = function (p) {
    const s = p.ej, b = this.ejCur(p);
    const m = { t: "ejs", i: s.i, n: this.ejLen, cat: catN(b.cat), toks: b.toks, rd: Math.max(0, READ_MS - (Date.now() - s.at)), left: Math.max(1, Math.ceil((s.end - Date.now()) / 1000)), pts: s.pts, streak: s.streak };
    if (s.st === "fix") { m.tap = s.tap; m.opts = b.opts.map(optTxt); }
    return m;
  };
  Host.ejDoneMsg = function (p) {
    const s = p.ej, board = this.ejBoard();
    return { t: "ejdone", pts: s.pts, ok: s.ok, n: s.n, best: s.best, pos: board.indexOf(p) + 1, of: board.length };
  };
  Host.ejMsg = function (p, m) {
    if (!p || !p.ej || this.phase !== "ejplay") return;
    const s = p.ej; if (m.i !== s.i || s.st === "done" || s.st === "fb") return;
    const b = this.ejCur(p), now = Date.now();
    if (m.t === "ejtap") {
      if (s.st !== "find") return;
      const k = Math.floor(Number(m.k)); if (!(k >= 0 && k < b.toks.length)) return;
      if (now - s.at < READ_MS - 150) { this.send(p, { t: "eje" }); return; }
      s.tap = k;
      if (!b.span.includes(k)) return this.ejResolve(p, "find");
      s.st = "fix"; s.find++;
      this.send(p, { t: "ejf", i: s.i, tap: k, span: b.span, opts: b.opts.map(optTxt) });
      return;
    }
    if (m.t === "ejfix") {
      if (s.st !== "fix") return;
      const o = Math.floor(Number(m.o)); if (!(o >= 0 && o < b.opts.length)) return;
      if (C.recap) { const q = this.ejRq(b), txt = optTxt(b.opts[o]); C.recap.ans(this, p, q, Math.max(0, q.a.indexOf(txt))); }
      return this.ejResolve(p, o === b.c ? "ok" : "fix");
    }
  };
  // kind: ok | find (salah ketuk) | fix (perbaikan salah) | time
  Host.ejResolve = function (p, kind) {
    const s = p.ej, b = this.ejCur(p), found = kind === "ok" || kind === "fix" || (kind === "time" && s.st === "fix");
    let pts = found ? P_FIND : 0, combo = 0;
    if (kind === "ok") {
      s.streak++; s.ok++; s.best = Math.max(s.best, s.streak);
      const sp = Math.max(0, 1 - (Date.now() - s.at) / (this.time * 1000));
      combo = Math.min(s.streak - 1, COMBO_MAX) * P_COMBO;
      pts += P_FIX + Math.round(P_SPEED * sp) + combo;
    } else s.streak = 0;
    s.pts += pts; s.n++; p.score = s.pts;
    (s.cat[b.cat] = s.cat[b.cat] || [0, 0])[1]++; if (kind === "ok") s.cat[b.cat][0]++;
    if (kind !== "ok") s.log.push(b.id);
    (b.stat = b.stat || { ok: 0, n: 0 }).n++; if (kind === "ok") b.stat.ok++;
    s.st = "fb";
    if (p.online) this.send(p, { t: "ejx", i: s.i, kind, pts, combo, streak: s.streak, tot: s.pts, span: b.span, tap: s.tap, wrong: b.wrong, fix: optTxt(b.fix), fixed: b.fixed, e: b.e });
    const f = document.getElementById("ejFeed");
    if (f && kind === "ok" && s.streak >= 3) { f.insertAdjacentHTML("afterbegin", `<span>🔥 <b>${esc(p.name)}</b> combo ${s.streak}×!</span>`); while (f.children.length > 5) f.lastChild.remove(); }
    setTimeout(() => { if (this.phase === "ejplay" && s.st === "fb") { s.i++; this.ejServe(p); this.ejDraw(); } }, FB_MS);
    this.ejDraw();
  };
  Host.ejDraw = function () {
    const g = document.getElementById("ejBoard"); if (!g) return;
    const board = this.ejBoard().filter((p) => p.online || p.ej.n);
    g.innerHTML = board.slice(0, 20).map((p, i) => { const s = p.ej, pc = Math.round((Math.min(s.i, this.ejLen) / this.ejLen) * 100);
      return `<div class="ej-row${s.st === "done" ? " done" : ""}"><span class="ej-r">${i < 3 ? MEDAL[i] : i + 1}</span>${avHtml(p.av)}<b>${esc(p.name)}</b>
        <div class="ej-bar"><i style="width:${pc}%"></i><small>${Math.min(s.i + (s.st === "fb" ? 1 : 0), this.ejLen)}/${this.ejLen}</small></div>
        <span class="ej-st">${s.streak >= 2 ? `🔥${s.streak}` : ""}</span><span class="ej-pts">${fmt(s.pts)}</span></div>`; }).join("");
    const el = document.getElementById("ejCnt"); if (el) el.textContent = board.filter((p) => p.ej.st === "done").length;
  };
  Host.ejJoin = function (p) {
    if (!this.ejLen || this.phase !== "ejplay") return;
    if (!p.ej) { p.ej = newEj(this.ejLen); p.score = 0; return this.ejServe(p); }
    const s = p.ej;
    if (s.st === "done") this.send(p, this.ejDoneMsg(p));
    else if (s.st === "find" || s.st === "fix") this.send(p, this.ejSMsg(p));
  };

  // ---- Akhir ----
  Host.ejFinish = function () {
    if (this.phase !== "ejplay") return;
    this.phase = "end"; clearInterval(this._ejTick); Music.stop(); this.dcUpdate && this.dcUpdate();
    const rk = this.ejBoard();
    const prof = (s) => { const cs = Object.entries(s.cat).map(([k, [ok, n]]) => ({ k, ok, n, p: ok / n }));
      const w = cs.slice().sort((a, b) => a.p - b.p || b.n - a.n)[0]; return { cats: cs.map((x) => ({ n: catN(x.k), ok: x.ok, t: x.n })), worst: w && w.p < 1 ? catN(w.k) : "", tip: w && w.p < 1 ? (CATS[w.k] || {}).tip || "" : "" }; };
    const byId = new Map(this.deck.map((b) => [b.id, b]));
    rk.forEach((p, i) => { const s = p.ej, pr = prof(s);
      this.send(p, { t: "end", mode: "editor", rank: i + 1, n: rk.length, pts: s.pts, ok: s.ok, done: s.n, tot: this.ejLen, best: s.best, acc: s.n ? Math.round((s.ok / s.n) * 100) : 0, ...pr,
        miss: s.log.slice(0, 12).map((id) => { const b = byId.get(id); return { s: b.plain, w: b.wrong, f: optTxt(b.fix), x: b.fixed, e: b.e }; }),
        top: rk.slice(0, 3).map((q, j) => ({ r: j + 1, n: q.name, s: q.ej.pts })) }); });
    const hard = this.deck.filter((b) => b.stat && b.stat.n).sort((a, b) => a.stat.ok / a.stat.n - b.stat.ok / b.stat.n).slice(0, 5);
    const top = rk.slice(0, 3);
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="title-pill">🏆 Juara Editor Jeli</div>
        <div class="dg-podium">${[1, 0, 2].map((i) => top[i] ? `<div class="dg-pod p${i + 1}"><div class="big-emoji" style="font-size:56px">${avHtml(top[i].av, "lg")}</div><div class="dg-pn">${MEDAL[i]} <b>${esc(top[i].name)}</b></div><small>${fmt(top[i].ej.pts)} poin · ✅ ${top[i].ej.ok}/${top[i].ej.n}</small><div class="dg-step"></div></div>` : "").join("")}</div>
        <table class="st" style="max-width:860px;width:100%"><thead><tr><th>#</th><th>Pemain</th><th>Poin</th><th>✅ Sempurna</th><th>🎯 Akurasi</th><th>🔥 Combo terbaik</th></tr></thead>
        <tbody>${rk.map((p, i) => `<tr class="${i < 3 ? "top" + (i + 1) : ""}"><td>${i + 1}</td><td class="nm">${avHtml(p.av)} ${esc(p.name)}</td><td class="tot">${fmt(p.ej.pts)}</td><td>${p.ej.ok}/${p.ej.n}</td><td>${p.ej.n ? Math.round((p.ej.ok / p.ej.n) * 100) : 0}%</td><td>${p.ej.best}×</td></tr>`).join("")}</tbody></table>
        ${hard.length ? `<div class="ej-hard"><h3>🧐 Kalimat paling menjebak</h3>${hard.map((b) => `<div class="ej-hc"><div class="ej-hh"><span class="bc-ty">${catN(b.cat)}</span><span class="bc-pct ${b.stat.ok / b.stat.n < .4 ? "lo" : ""}">${Math.round((b.stat.ok / b.stat.n) * 100)}% benar</span></div>
          <div>❌ ${hlWrong(b)}</div><div class="bc-ok">✔ ${esc(b.fixed)}</div><small>💡 ${esc(b.e)}</small></div>`).join("")}</div>` : ""}
        <div class="row"><button class="btn green" id="againBtn">🔁 Main lagi</button><button class="btn ghost" id="homeBtn">Selesai</button></div>
      </div>`);
    setTimeout(() => { Sfx.fanfare(); confetti(4500); }, 600);
    setTimeout(() => { if (this.phase === "end") Music.start("end"); }, 3000);
    document.getElementById("againBtn").onclick = () => {
      for (const p of this.players.values()) { this.send(p, { t: "lobby" }); p.ej = null; }
      [...this.players.values()].filter((p) => !p.online).forEach((p) => this.players.delete(p.key));
      this.ejLen = 0; this.deck = []; BANK.forEach((b) => delete b.stat); this.lobby();
    };
    document.getElementById("homeBtn").onclick = () => {
      if (!confirm("Tutup room ini? Semua pemain akan terputus.")) return;
      try { this.peer.destroy(); } catch {}
      this.players.clear(); location.href = location.pathname;
    };
  };
  const hlWrong = (b) => b.toks.map((t, i) => (b.span.includes(i) ? `<mark>${esc(t)}</mark>` : esc(t))).join(" ");

  C.modes.editor = {
    name: "Editor Jeli",
    start() { return this.ejStart(); },
    join(p) { return this.ejJoin(p); },
    msgs: ["ejtap", "ejfix"],
    msg(p, m) { return this.ejMsg(p, m); },
    label() { return `🕵️ Editor Jeli · ${this.ejN} kalimat · ${this.ejCat === "campur" ? "semua materi" : catN(this.ejCat)} · ${this.time} detik/kalimat`; },
  };

  const origChoose = Host.chooseMode;
  if (origChoose) Host.chooseMode = function () {
    origChoose.call(this);
    const modes = document.querySelector(".modes"); if (!modes) return;
    modes.insertAdjacentHTML("beforeend", `<button class="mode-card editor" id="mEditor">
      <span class="mode-tag">BARU</span>
      <span class="mode-ico">🕵️</span><b>Editor Jeli</b>
      <small>Ketuk kata yang salah, lalu pilih perbaikannya: kata baku, huruf kapital, tanda baca & kalimat efektif. Adu cepat tanpa menunggu, combo 🔥!</small>
    </button>`);
    document.getElementById("mEditor").onclick = () => { Sfx.tick(); this.ejSetup(); };
  };

  // =========================================================
  //  PLAYER (HP)
  // =========================================================
  const origM = Player.mOnMsg;
  Player.mOnMsg = function (m) {
    if (this.ejOnMsg(m)) return true;
    return origM ? origM.call(this, m) : false;
  };
  Player.ejOnMsg = function (m) {
    switch (m.t) {
      case "ejs": this.mode = "editor"; this.ejS(m); return true;
      case "eje": { if (this.mode !== "editor") return true; toast("📖 Baca kalimatnya dulu, jangan asal ketuk!"); const box = document.getElementById("ejQ"); if (box && box._reset) box._reset(); return true; }
      case "ejf": { if (this.mode !== "editor") return true; this.ejFix(m); return true; }
      case "ejx": { if (this.mode !== "editor") return true; this.ejFb(m); return true; }
      case "ejdone": this.mode = "editor"; this.ejDone(m); return true;
      case "end": if (m.mode !== "editor") return false; this.ejEndScr(m); return true;
      case "lobby": if (this.mode === "editor") this.mode = "classic"; return false;
    }
    return false;
  };
  Player.ejS = function (m) {
    clearInterval(this._ejT);
    render(`<div class="p-top"><span>🕵️ ${m.i + 1}/${m.n}</span><span id="ejTl">⏱ ${m.left}</span><span>⭐ ${fmt(m.pts)}${m.streak >= 2 ? ` 🔥${m.streak}` : ""}</span></div>
      <div class="ej-phone" id="ejQ">
        <span class="bc-ty">${esc(m.cat)}</span>
        <p class="ej-ask" id="ejAsk">👆 Ketuk kata yang <b>salah</b>:</p>
        <div class="ej-sent">${m.toks.map((t, i) => `<button class="ej-tok" data-k="${i}">${esc(t)}</button>`).join("")}</div>
        <div class="ej-opts" id="ejOpts"></div>
        <div class="ej-fb" id="ejFb"></div>
      </div>`);
    let left = m.left; const t0 = Date.now();
    this._ejT = setInterval(() => { const el = document.getElementById("ejTl"); if (!el) return clearInterval(this._ejT); left = Math.max(0, m.left - Math.floor((Date.now() - t0) / 1000)); el.textContent = `⏱ ${left}`; el.classList.toggle("low", left <= 5); }, 500);
    const box = document.getElementById("ejQ"), ts = box.querySelectorAll(".ej-tok");
    let sent = false; const openAt = Date.now() + (m.rd || 0);
    box._reset = () => { sent = false; ts.forEach((x) => x.classList.remove("picked")); };
    if (m.rd) { box.classList.add("wait"); setTimeout(() => box.classList.remove("wait"), m.rd); }
    ts.forEach((b) => b.onclick = () => {
      if (sent || box.dataset.lock) return;
      if (Date.now() < openAt) { toast("📖 Baca kalimatnya dulu!"); return; }
      sent = true; Sfx.tick(); b.classList.add("picked");
      this.conn.send({ t: "ejtap", i: m.i, k: +b.dataset.k });
    });
    if (m.opts) this.ejFix({ i: m.i, tap: m.tap, span: [m.tap], opts: m.opts });
  };
  Player.ejFix = function (m) {
    const box = document.getElementById("ejQ"); if (!box) return;
    box.dataset.lock = "1";
    box.querySelectorAll(".ej-tok").forEach((x) => x.classList.toggle("found", (m.span || []).includes(+x.dataset.k)));
    const ask = document.getElementById("ejAsk"); if (ask) ask.innerHTML = "✅ Tepat! Sekarang pilih <b>perbaikannya</b>:";
    const o = document.getElementById("ejOpts");
    o.innerHTML = m.opts.map((t, i) => `<button class="ej-opt" data-o="${i}">${esc(t)}</button>`).join("");
    let sent = false;
    o.querySelectorAll(".ej-opt").forEach((b) => b.onclick = () => {
      if (sent) return; sent = true; Sfx.tick(); b.classList.add("picked");
      o.querySelectorAll(".ej-opt").forEach((x) => { if (x !== b) x.classList.add("dim"); });
      this.conn.send({ t: "ejfix", i: m.i, o: +b.dataset.o });
    });
    Sfx.correct && Sfx.correct();
  };
  Player.ejFb = function (m) {
    clearInterval(this._ejT);
    const box = document.getElementById("ejQ"); if (!box) return;
    box.dataset.lock = "1";
    box.querySelectorAll(".ej-tok").forEach((x) => { const k = +x.dataset.k; x.classList.toggle("found", m.span.includes(k)); x.classList.toggle("miss", k === m.tap && !m.span.includes(k)); });
    box.querySelectorAll(".ej-opt").forEach((x) => { x.disabled = true; x.classList.toggle("right", x.textContent === m.fix); });
    const msg = { ok: `✅ Sempurna! +${fmt(m.pts)}${m.combo ? ` (🔥 combo +${m.combo})` : ""}`, find: "❌ Bukan kata itu", fix: `🟡 Letaknya benar (+${m.pts}), perbaikannya kurang tepat`, time: m.pts ? `⌛ Waktu habis (+${m.pts})` : "⌛ Waktu habis" }[m.kind];
    document.getElementById("ejFb").innerHTML = `<div class="ej-res ${m.kind === "ok" ? "ok" : m.kind === "fix" ? "mid" : "bad"}"><b>${msg}</b>
      ${m.kind === "ok" ? "" : `<div>Salah: <mark>${esc(m.wrong)}</mark> → <b class="bc-ok">${esc(m.fix)}</b></div>`}
      <div class="ej-fixed">✔ ${esc(m.fixed)}</div><small>💡 ${esc(m.e)}</small></div>`;
    if (m.kind === "ok") { Sfx.correct(); if (m.streak >= 5) confetti(900); } else Sfx.wrong();
  };
  Player.ejDone = function (m) {
    clearInterval(this._ejT);
    render(`<div class="center" style="padding-top:28px">
      <div class="big-emoji">🕵️</div>
      <div class="title-pill">Selesai! ✅ ${m.ok}/${m.n} sempurna</div>
      <div class="points-pill">${fmt(m.pts)} poin</div>
      <div class="cs-stats"><span>🔥 combo terbaik ${m.best}×</span><span>📊 posisi sementara #${m.pos}/${m.of}</span></div>
      <p class="foot">Menunggu peserta lain menyelesaikan kalimatnya… 👀</p></div>`);
  };
  Player.ejEndScr = function (m) {
    this._ended = true; clearInterval(this._ejT);
    render(`<div class="center" style="justify-content:flex-start;padding-top:18px">
      <div class="big-emoji">${m.rank <= 3 ? MEDAL[m.rank - 1] : "🕵️"}</div>
      <div class="title-pill">Peringkat ${m.rank}/${m.n}</div>
      <div class="points-pill">${fmt(m.pts)} poin</div>
      <div class="cs-stats"><span>✅ ${m.ok}/${m.done}${m.done < m.tot ? ` (dari ${m.tot})` : ""}</span><span>🎯 ${m.acc}%</span><span>🔥 ${m.best}×</span></div>
      <div class="bc-prof"><h4>🪪 Rapor editormu</h4>
        <div class="bc-tys">${(m.cats || []).map((x) => `<div><span>${esc(x.n)}</span><i><b style="width:${Math.round((x.ok / x.t) * 100)}%"></b></i><small>${x.ok}/${x.t}</small></div>`).join("")}</div>
        ${m.worst ? `<p>📌 Perlu dilatih: <b>${esc(m.worst)}</b></p><p class="bc-tip">💡 ${esc(m.tip)}</p>` : `<p>🎉 Semua materi kamu kuasai!</p>`}</div>
      ${m.miss && m.miss.length ? `<div class="ej-miss"><h4>📝 Kesalahanmu (${m.miss.length})</h4>${m.miss.map((x) => `<div class="bc-pr bad"><div>❌ ${esc(x.s)}</div><div>Salah: <mark>${esc(x.w)}</mark> → <b class="bc-ok">${esc(x.f)}</b></div><div class="ej-fixed">✔ ${esc(x.x)}</div><small>💡 ${esc(x.e)}</small></div>`).join("")}</div>` : ""}
      <div class="sq-mvps">${(m.top || []).map((x) => `<span>${MEDAL[x.r - 1]} <b>${esc(x.n)}</b> · ${fmt(x.s)}</span>`).join("")}</div>
      <p class="foot">Terima kasih sudah ikut Editor Jeli! 🕵️</p></div>`);
    if (m.rank <= 3) { Sfx.fanfare(); confetti(3000); }
  };
})();
