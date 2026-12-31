/* Cerebrum Quiz — Ekosistem pemain: profil permanen di HP (tanpa server, disimpan di perangkat).
 * • XP & level (gelar naik tiap jenjang) dari SEMUA mode: peringkat, juara, podium, main harian, hari beruntun, prestasi khusus mode.
 * • Lencana (achievement) dengan ikon SVG, riwayat 15 game terakhir, statistik per mode.
 * • Host: level tiap pemain tampil di ruang tunggu; ikon SVG seragam untuk kartu mode.
 * Pokayoke: XP dihitung dari pesan "end" milik host & diberi ID game (gid) → tidak bisa dobel walau halaman dimuat ulang;
 *           data profil divalidasi saat dibaca (rusak → aman kembali ke nol); level kiriman HP dibatasi 1–99 di host.
 */
(() => {
  "use strict";
  const C = window.CQ;
  if (!C) return;
  const { Host, Player, esc, avHtml, Sfx, toast, confetti } = C;
  const ico = (k, c) => (window.CQ_ICON ? window.CQ_ICON(k, c) : "");
  const KEY = "cq-prof-v1";
  const MODE_N = { classic: "Quiz Interaktif", map: "Balapan Peta", writer: "Duel Penulis", seo: "SEO Squad", squad: "Tarik Tambang", dalgona: "Tantangan Dalgona",
    chase: "Kejar-Kejaran", duo: "Piala Duo", race: "Balap Kilat", artikel: "Studio Artikel", bomb: "Bom Waktu", bet: "Taruhan Pintar", baca: "Arena Baca", editor: "Editor Jeli", web: "Juragan Website" };
  const N_MODES = Object.keys(MODE_N).length;
  const modeName = (m) => MODE_N[m] || (C.modes && C.modes[m] && C.modes[m].name) || m;

  // ---------- level ----------
  const xpFor = (L) => 50 * L * (L - 1);              // Lv2 = 100, Lv3 = 300, Lv5 = 1.000, Lv10 = 4.500
  const levelOf = (xp) => { let L = 1; while (L < 99 && xpFor(L + 1) <= xp) L++; return L; };
  const TITLES = [[1, "Pemula"], [3, "Pelajar"], [5, "Penjelajah"], [8, "Cendekia"], [12, "Ahli"], [16, "Master"], [20, "Grandmaster"], [25, "Legenda"]];
  const titleOf = (L) => TITLES.filter(([l]) => L >= l).pop()[1];
  const fmt = (n) => Math.round(n).toLocaleString("id-ID");
  const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return today(d); };

  // ---------- lencana ----------
  const BADGES = [
    ["first", "star", "Langkah Pertama", "Selesaikan 1 game", (p) => p.games >= 1],
    ["g10", "layers", "Rajin Main", "Selesaikan 10 game", (p) => p.games >= 10],
    ["g30", "rocket", "Veteran", "Selesaikan 30 game", (p) => p.games >= 30],
    ["win1", "crown", "Juara Perdana", "Juara 1 pertama kali", (p) => p.wins >= 1],
    ["win5", "trophy", "Langganan Juara", "Juara 1 sebanyak 5×", (p) => p.wins >= 5],
    ["pod5", "podium", "Naik Podium", "Masuk 3 besar 5×", (p) => p.pods >= 5],
    ["exp5", "compass", "Penjelajah", "Coba 5 mode berbeda", (p) => Object.keys(p.modes).length >= 5],
    ["exp10", "globe", "Serba Bisa", "Coba 10 mode berbeda", (p) => Object.keys(p.modes).length >= 10],
    ["d3", "flame", "Membara", "Main 3 hari beruntun", (p) => p.maxDay >= 3],
    ["d7", "calendar", "Seminggu Penuh", "Main 7 hari beruntun", (p) => p.maxDay >= 7],
    ["lv5", "bolt", "Level 5", "Capai level 5", (p) => levelOf(p.xp) >= 5],
    ["lv10", "medal", "Level 10", "Capai level 10", (p) => levelOf(p.xp) >= 10],
    ["reader", "eye", "Pembaca Elang", "Arena Baca: akurasi ≥80% & ≥200 kata/menit", (p, x) => x && x.mode === "baca" && x.me && x.me.acc >= 80 && x.me.wpm >= 200],
    ["editor", "target", "Editor Sempurna", "Editor Jeli: 100% benar (min. 10 kalimat)", (p, x) => x && x.mode === "editor" && x.acc === 100 && x.done >= 10],
    ["jitu", "brain", "Kalibrasi Jitu", "Taruhan Pintar: kalibrasi Jitu", (p, x) => x && x.mode === "bet" && x.me && /Jitu/.test(x.me.cal || "")],
    ["survivor", "shield", "Tak Tersentuh", "Bom Waktu: bertahan sampai juara", (p, x) => x && x.mode === "bomb" && x.rank === 1 && x.n > 1],
    ["team", "handshake", "Kompak", "Menang bersama tim (Tarik Tambang / Piala Duo)", (p, x) => x && x.teamWin],
    ["juragan", "web", "Juragan Website", "Juara 1 Juragan Website", (p, x) => x && x.mode === "web" && x.rank === 1 && x.n > 1],
    ["collab", "handshake", "Kolaborator", "Juragan Website: 3× Guest Post saling pilih", (p, x) => x && x.mode === "web" && x.me && x.me.gp >= 3],
  ];

  // ---------- penyimpanan (divalidasi) ----------
  const blank = () => ({ v: 1, xp: 0, games: 0, wins: 0, pods: 0, modes: {}, best: {}, day: "", dayRun: 0, maxDay: 0, badges: {}, hist: [], gids: [] });
  const num = (v, max = 1e9) => Math.max(0, Math.min(max, Math.floor(+v || 0)));
  function load() {
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || "null"); if (!o || o.v !== 1) return blank();
      const p = blank();
      Object.assign(p, { xp: num(o.xp), games: num(o.games), wins: num(o.wins), pods: num(o.pods), day: String(o.day || "").slice(0, 10), dayRun: num(o.dayRun, 3650), maxDay: num(o.maxDay, 3650) });
      for (const [k, v] of Object.entries(o.modes || {})) if (MODE_N[k] || /^[a-z]{2,12}$/.test(k)) p.modes[k] = num(v);
      for (const [k, v] of Object.entries(o.best || {})) if (p.modes[k] != null) p.best[k] = num(v, 999);
      for (const [k, v] of Object.entries(o.badges || {})) if (BADGES.some((b) => b[0] === k)) p.badges[k] = num(v, 9e15);
      p.hist = (Array.isArray(o.hist) ? o.hist : []).slice(0, 15).map((h) => ({ m: String(h.m || "").slice(0, 12), r: num(h.r, 999), n: num(h.n, 999), xp: num(h.xp, 999), d: String(h.d || "").slice(0, 10) }));
      p.gids = (Array.isArray(o.gids) ? o.gids : []).slice(-80).map((g) => String(g).slice(0, 40));
      return p;
    } catch { return blank(); }
  }
  const save = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} };
  window.CQ_PROFILE = { load, levelOf, titleOf, xpFor };

  // ---------- normalisasi pesan "end" dari berbagai mode ----------
  function norm(m) {
    const mode = m.mode || "classic";
    let rank = num(m.rank, 999) || null, n = num(m.n || m.total, 999) || null, teamWin = false;
    if (mode === "duo") { rank = m.place >= 0 ? m.place + 1 : null; n = null; teamWin = m.place === 0; }
    if (mode === "squad") { teamWin = m.win != null && m.win === m.team; rank = teamWin ? 1 : 2; n = 2; }
    return { ...m, mode, rank, n, teamWin };
  }
  function award(raw, pin) {
    const x = norm(raw), p = load();
    const gid = raw.gid ? `g:${raw.gid}` : `k:${pin}|${x.mode}|${x.rank}|${Math.floor(Date.now() / 120000)}`;
    if (p.gids.includes(gid)) return null;
    const lv0 = levelOf(p.xp), parts = [];
    parts.push(["Ikut bermain", 30]);
    if (x.rank && x.n > 1) {
      const sc = Math.round((50 * (x.n - x.rank)) / (x.n - 1)); if (sc) parts.push([`Peringkat ${x.rank}/${x.n}`, sc]);
      if (x.rank === 1) parts.push(["🥇 Juara 1", 40]); else if (x.rank <= 3) parts.push(["🏅 Podium", 15]);
    } else if (x.n === 1) parts.push(["Main solo", 20]);
    if (x.teamWin && x.mode === "duo") parts.push(["🏆 Juara bersama tim", 40]);
    const t = today();
    let first = false;
    if (p.day !== t) { first = true; p.dayRun = p.day === yesterday() ? p.dayRun + 1 : 1; p.day = t; p.maxDay = Math.max(p.maxDay, p.dayRun); }
    if (first) parts.push(["☀️ Game pertama hari ini", 25]);
    if (first && p.dayRun > 1) parts.push([`🔥 ${p.dayRun} hari beruntun`, 5 * Math.min(p.dayRun, 6)]);
    if (x.mode === "baca" && x.me && x.me.acc >= 80) parts.push(["📖 Pemahaman tinggi", 15]);
    if (x.mode === "editor" && x.acc >= 90) parts.push(["🕵️ Editor teliti", 15]);
    if (x.mode === "bet" && x.me && /Jitu/.test(x.me.cal || "")) parts.push(["🧠 Kalibrasi jitu", 15]);
    const gain = Math.min(260, parts.reduce((s, [, v]) => s + v, 0));
    p.xp += gain; p.games++; p.modes[x.mode] = (p.modes[x.mode] || 0) + 1;
    if (x.rank === 1 && (x.n > 1 || x.teamWin)) p.wins++;
    if (x.rank && x.rank <= 3 && (x.n == null || x.n > 1)) p.pods++;
    if (x.rank) p.best[x.mode] = Math.min(p.best[x.mode] || 999, x.rank);
    p.hist.unshift({ m: x.mode, r: x.rank || 0, n: x.n || 0, xp: gain, d: t }); p.hist = p.hist.slice(0, 15);
    p.gids.push(gid); p.gids = p.gids.slice(-80);
    const fresh = [];
    for (const [id, , , , ok] of BADGES) if (!p.badges[id] && ok(p, x)) { p.badges[id] = Date.now(); fresh.push(id); }
    save(p);
    return { gain, parts, lv0, lv1: levelOf(p.xp), xp: p.xp, fresh, p };
  }

  // ---------- UI bersama ----------
  const lvBar = (xp) => { const L = levelOf(xp), a = xpFor(L), b = xpFor(L + 1); return { L, pct: Math.round(((xp - a) / (b - a)) * 100), need: b - xp }; };
  const badgeHtml = (id, on) => { const b = BADGES.find((x) => x[0] === id); if (!b) return "";
    return `<div class="pf-bd${on ? " on" : ""}" title="${esc(b[3])}"><span class="pf-bi">${ico(on ? b[1] : "lock")}</span><b>${esc(b[2])}</b><small>${esc(b[3])}</small></div>`; };
  function profileView(name, av) {
    const p = load(), lb = lvBar(p.xp), got = Object.keys(p.badges).length;
    document.getElementById("pfView")?.remove();
    const ov = document.createElement("div"); ov.id = "pfView"; ov.className = "st-view pf-view";
    ov.innerHTML = `<div class="st-card pf-card"><div class="st-head"><b>${ico("user")} Profil pemain</b><button class="st-x" aria-label="Tutup">✕</button></div>
      <div class="pf-hero"><div class="pf-ring" style="--p:${lb.pct}">${av ? avHtml(av, "lg") : ico("user")}<span class="pf-lvl">Lv ${lb.L}</span></div>
        <div><h3>${esc(name || "Pemain")}</h3><div class="pf-title">${esc(titleOf(lb.L))}</div>
        <div class="pf-xpbar"><i style="width:${lb.pct}%"></i></div><small>${fmt(p.xp)} XP · ${fmt(lb.need)} XP lagi ke Lv ${lb.L + 1}</small></div></div>
      <div class="pf-stats">
        <div>${ico("history")}<b>${p.games}</b><small>Game</small></div><div>${ico("crown")}<b>${p.wins}</b><small>Juara 1</small></div>
        <div>${ico("podium")}<b>${p.pods}</b><small>Podium</small></div><div>${ico("flame")}<b>${p.dayRun}</b><small>Hari beruntun (rekor ${p.maxDay})</small></div>
        <div>${ico("compass")}<b>${Object.keys(p.modes).length}/${N_MODES}</b><small>Mode dicoba</small></div><div>${ico("medal")}<b>${got}/${BADGES.length}</b><small>Lencana</small></div></div>
      <h4>🎖️ Lencana</h4><div class="pf-bds">${BADGES.map(([id]) => badgeHtml(id, !!p.badges[id])).join("")}</div>
      ${Object.keys(p.modes).length ? `<h4>🎮 Mode favorit</h4><div class="pf-modes">${Object.entries(p.modes).sort((a, b) => b[1] - a[1]).map(([m, c]) => `<span style="--mc:${window.CQ_ICON_COLOR ? CQ_ICON_COLOR(m) : "#d4ff3a"}">${ico(m)}<b>${esc(modeName(m))}</b><small>${c}× · terbaik #${p.best[m] || "-"}</small></span>`).join("")}</div>` : ""}
      <h4>🕘 Riwayat</h4>${p.hist.length ? `<div class="pf-hist">${p.hist.map((h) => `<div>${ico(h.m)}<b>${esc(modeName(h.m))}</b><span>${h.r ? `#${h.r}${h.n ? "/" + h.n : ""}` : "-"}</span><em>+${h.xp} XP</em><small>${esc(h.d)}</small></div>`).join("")}</div>` : `<p class="muted">Belum ada game. Ayo main! 🎮</p>`}
      <p class="muted pf-note">💾 Profil tersimpan di perangkat ini. Gunakan HP/browser yang sama agar XP terus bertambah.</p>
      <button class="btn green" id="pfOk">Tutup</button></div>`;
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.querySelector(".st-x").onclick = close; ov.querySelector("#pfOk").onclick = close;
    ov.onclick = (e) => { if (e.target === ov) close(); };
  }
  window.CQ_PROFILE.view = profileView;
  const chipHtml = () => { const p = load(), L = levelOf(p.xp); return `${ico("user")} Profil · Lv ${L}${p.games ? ` · ${Object.keys(p.badges).length} 🎖️` : ""}`; };

  // =========================================================
  //  PLAYER
  // =========================================================
  const P0 = { onMsg: Player.onMsg, waiting: Player.waiting, roomScreen: Player.roomScreen };
  Player.pfSend = function () {
    const p = load(), L = levelOf(p.xp);
    try { this.conn && this.conn.send({ t: "prof", lv: L, bd: Object.keys(p.badges).length, g: p.games }); } catch {}
  };
  Player.pfBtn = function () {
    const host = document.getElementById("editChar"); if (!host || document.getElementById("pfBtn")) return;
    host.insertAdjacentHTML("afterend", `<button class="btn outline pf-btn" id="pfBtn">${chipHtml()}</button>`);
    document.getElementById("pfBtn").onclick = () => { Sfx.tick(); profileView(this.name, this.av); };
  };
  if (P0.waiting) Player.waiting = function (...a) { const r = P0.waiting.apply(this, a); this.pfBtn(); return r; };
  if (P0.roomScreen) Player.roomScreen = function (...a) { const r = P0.roomScreen.apply(this, a); this.pfBtn(); return r; };
  Player.onMsg = function (msg) {
    const r = P0.onMsg.call(this, msg);
    if (!msg || typeof msg !== "object") return r;
    if (msg.t === "joined" && msg.ok) setTimeout(() => this.pfSend(), 300);
    if (msg.t === "end") {
      const res = award(msg, this.pin);
      if (res) setTimeout(() => this.pfGain(res), 120);
    }
    return r;
  };
  Player.pfGain = function (res) {
    document.getElementById("pfGain")?.remove();
    const root = document.querySelector("#app .center") || document.querySelector("#app"); if (!root) return;
    const L0 = res.lv0, b0 = lvBar(res.xp - res.gain), b1 = lvBar(res.xp), up = res.lv1 > L0;
    const el = document.createElement("div"); el.id = "pfGain"; el.className = "pf-gain";
    el.innerHTML = `<div class="pf-gh"><b>+${res.gain} XP</b><span>Lv ${res.lv1} · ${esc(titleOf(res.lv1))}</span></div>
      ${up ? `<div class="pf-up">${ico("rocket")} NAIK LEVEL! Lv ${L0} → Lv ${res.lv1}${titleOf(res.lv1) !== titleOf(L0) ? ` · gelar baru: <b>${esc(titleOf(res.lv1))}</b>` : ""}</div>` : ""}
      <div class="pf-xpbar"><i style="width:${up ? 0 : b0.pct}%"></i></div>
      <div class="pf-parts">${res.parts.map(([t, v]) => `<span>${esc(t)} <b>+${v}</b></span>`).join("")}</div>
      ${res.fresh.length ? `<div class="pf-new"><small>🎖️ Lencana baru!</small>${res.fresh.map((id) => badgeHtml(id, true)).join("")}</div>` : ""}
      <button class="btn outline pf-btn" id="pfOpen">${chipHtml()}</button>`;
    const pill = root.querySelector(".points-pill") || root.querySelector(".title-pill");
    if (pill) pill.insertAdjacentElement("afterend", el); else root.prepend(el);
    requestAnimationFrame(() => setTimeout(() => { const i = el.querySelector(".pf-xpbar i"); if (i) i.style.width = b1.pct + "%"; }, 250));
    el.querySelector("#pfOpen").onclick = () => { Sfx.tick(); profileView(this.name, this.av); };
    if (up || res.fresh.length) setTimeout(() => { Sfx.fanfare && Sfx.fanfare(); confetti(1800); }, 900);
  };

  // tombol profil di beranda (kalau perangkat ini sudah pernah main)
  const app = document.getElementById("app");
  if (app && window.MutationObserver) new MutationObserver(() => {
    const f = document.getElementById("pinForm");
    if (!f || document.getElementById("pfHome") || !load().games) return;
    f.insertAdjacentHTML("afterend", `<button class="btn outline pf-btn" id="pfHome">${chipHtml()}</button>`);
    document.getElementById("pfHome").onclick = () => { Sfx.tick(); profileView("Profil saya", null); };
  }).observe(app, { childList: true });

  // =========================================================
  //  HOST
  // =========================================================
  const H0 = { start: Host.start, send: Host.send, onMsg: Host.onMsg, drawPlayers: Host.drawPlayers, chooseMode: Host.chooseMode };
  if (H0.start) Host.start = function (...a) { this.gameId = Date.now().toString(36) + Math.random().toString(36).slice(2, 7); return H0.start.apply(this, a); };
  if (H0.send) Host.send = function (p, msg) {
    if (msg && msg.t === "end") { if (!this.gameId) this.gameId = Date.now().toString(36); msg = { ...msg, gid: this.gameId }; }
    return H0.send.call(this, p, msg);
  };
  if (H0.onMsg) Host.onMsg = function (conn, msg) {
    if (msg && msg.t === "prof") {
      const p = [...this.players.values()].find((x) => x.conn === conn); if (!p) return;
      p.lv = Math.max(1, Math.min(99, Math.floor(+msg.lv || 1))); p.bd = Math.max(0, Math.min(99, Math.floor(+msg.bd || 0)));
      if (this.phase === "lobby") this.drawPlayers();
      return;
    }
    return H0.onMsg.call(this, conn, msg);
  };
  if (H0.drawPlayers) Host.drawPlayers = function (...a) {
    const r = H0.drawPlayers.apply(this, a);
    document.querySelectorAll("#players .player-chip").forEach((el) => {
      const p = this.players.get(el.dataset.k); if (!p || !p.lv || el.querySelector(".pf-lv")) return;
      el.insertAdjacentHTML("beforeend", `<b class="pf-lv" title="${esc(titleOf(p.lv))}">Lv ${p.lv}</b>`);
    });
    return r;
  };
  // ikon SVG seragam untuk kartu mode
  const IDS = { mClassic: "classic", mMap: "map", mWriter: "writer", mSeo: "seo", mSquad: "squad", mDalgona: "dalgona", mChase: "chase", mDuo: "duo", mRace: "race",
    mArtikel: "artikel", mBomb: "bomb", mBet: "bet", mBaca: "baca", mEditor: "editor", mWeb: "web" };
  if (H0.chooseMode) Host.chooseMode = function (...a) {
    const r = H0.chooseMode.apply(this, a);
    if (window.CQ_ICON) for (const [id, k] of Object.entries(IDS)) {
      const card = document.getElementById(id), box = card && card.querySelector(".mode-ico"); if (!box) continue;
      card.style.setProperty("--mc", window.CQ_ICON_COLOR(k)); box.innerHTML = ico(k); box.classList.add("svg");
    }
    return r;
  };
})();
