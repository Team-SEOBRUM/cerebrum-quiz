/* Cerebrum Quiz — ruang tunggu yang bisa diatur host + item yang bisa diambil peserta.
 * Host: 🎨 Atur ruang tunggu → tema, pengumuman, item on/off, frekuensi, "Hujan item".
 * Peserta: jalan ke item untuk mengambilnya (🪙 ⭐ 🍩 💎 🎁, awas 💣). Poin koleksi terpisah dari skor quiz.
 * Poka-yoke: host yang menentukan item & poin (otoritatif), semua input divalidasi/dibatasi, tema dari daftar putih.
 */
(() => {
  "use strict";
  const C = window.CQ;
  if (!C || !C.Room) return;
  const { Host, Player, Room, esc, toast, Sfx } = C;

  const THEMES = {
    kafe: { n: "☕ Kafe Kayu", deco: [["🪴", 4, 8], ["🪴", 92, 7], ["🖼️", 42, 4], ["🛋️", 20, 6], ["📚", 74, 5]] },
    taman: { n: "🌳 Taman", deco: [["🌳", 4, 6], ["🌷", 30, 8], ["🌻", 60, 7], ["🌳", 90, 6], ["🦋", 46, 4]] },
    pantai: { n: "🏖️ Pantai", deco: [["🌴", 4, 5], ["⛱️", 28, 8], ["🐚", 58, 9], ["🦀", 76, 9], ["🌴", 92, 5]] },
    angkasa: { n: "🚀 Luar Angkasa", deco: [["🪐", 6, 6], ["⭐", 30, 4], ["🌙", 52, 5], ["🛸", 72, 7], ["✨", 90, 4]] },
    kelas: { n: "🏫 Ruang Kelas", deco: [["📋", 8, 5], ["🕒", 30, 4], ["🌍", 52, 6], ["📐", 72, 5], ["🎒", 90, 7]] },
    neon: { n: "🌃 Malam Neon", deco: [["🎧", 6, 6], ["🎵", 28, 4], ["🪩", 50, 5], ["🎶", 72, 4], ["🔊", 90, 6]] },
  };
  // e=emoji, p=poin (gift = acak 1–10), w=bobot muncul
  const ITEMS = { coin: { e: "🪙", n: "Koin", p: 1, w: 46 }, star: { e: "⭐", n: "Bintang", p: 3, w: 22 }, donut: { e: "🍩", n: "Donat", p: 2, w: 14 },
    gem: { e: "💎", n: "Berlian", p: 5, w: 8 }, gift: { e: "🎁", n: "Kado misteri", p: 0, w: 6 }, bomb: { e: "💣", n: "Bom", p: -2, w: 6 } };
  const RATES = { off: 0, jarang: 7000, normal: 4000, sering: 2000 };
  const MAX_ON_FLOOR = 7, GRAB_R = 8;
  const DEF = { th: "kafe", msg: "", rate: "normal" };
  const store = { get() { try { return JSON.parse(localStorage.getItem("cq-room") || "null"); } catch { return null; } }, set(v) { try { localStorage.setItem("cq-room", JSON.stringify(v)); } catch {} } };
  const cleanMsg = (t) => String(t || "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);
  const cleanCfg = (c) => ({ th: THEMES[c && c.th] ? c.th : DEF.th, msg: cleanMsg(c && c.msg), rate: RATES[c && c.rate] != null ? c.rate : DEF.rate });

  // ---------- tampilan bersama (host & HP) ----------
  function applyTheme(cfg) {
    const box = document.getElementById("room"); if (!box) return;
    Object.keys(THEMES).forEach((k) => box.classList.remove("th-" + k));
    box.classList.add("th-" + cfg.th);
    const deco = box.querySelector(".room-deco");
    if (deco) deco.innerHTML = THEMES[cfg.th].deco.map(([e, x, y]) => `<span style="left:${x}%;top:${y}%">${e}</span>`).join("") + `<span style="left:50%;top:52%" class="rug"></span>`;
    let ban = box.querySelector(".room-ban");
    if (cfg.msg) { if (!ban) { ban = document.createElement("div"); ban.className = "room-ban"; box.appendChild(ban); } ban.textContent = "📢 " + cfg.msg; }
    else if (ban) ban.remove();
  }
  function drawItems(list) {
    const box = document.getElementById("room"); if (!box) return;
    const ids = new Set(list.map((it) => String(it.i)));
    box.querySelectorAll(".ri").forEach((e) => { if (!ids.has(e.dataset.i)) e.remove(); });
    for (const it of list) {
      if (box.querySelector(`.ri[data-i="${it.i}"]`)) continue;
      const d = document.createElement("div"); d.className = "ri" + (it.t === "bomb" ? " bomb" : ""); d.dataset.i = it.i;
      d.textContent = ITEMS[it.t].e; d.style.left = it.x + "%"; d.style.top = it.y + "%";
      box.appendChild(d);
    }
  }
  function drawTop(top) {
    const box = document.getElementById("room"); if (!box) return;
    let el = box.querySelector(".room-top");
    if (!top || !top.length) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement("div"); el.className = "room-top"; box.appendChild(el); }
    el.innerHTML = `<b>🏅 Kolektor</b>` + top.map(([n, s], i) => `<span>${["🥇", "🥈", "🥉"][i] || "•"} ${esc(n)} <b>${s}</b></span>`).join("");
  }
  function grabFx(k, it, pts) {
    const box = document.getElementById("room"); if (!box) return;
    const e = box.querySelector(`.ri[data-i="${it}"]`); if (e) { e.classList.add("got"); setTimeout(() => e.remove(), 450); }
    const p = Room.el(k); if (!p) return;
    const f = document.createElement("div"); f.className = "ri-pop" + (pts < 0 ? " neg" : ""); f.textContent = (pts > 0 ? "+" : "") + pts;
    p.appendChild(f); setTimeout(() => f.remove(), 900);
  }

  // =========================================================
  //  HOST
  // =========================================================
  const H0 = { lobby: Host.lobby, roomRoster: Host.roomRoster, roomMsg: Host.roomMsg };
  Host.rcfg = function () { if (!this._rcfg) this._rcfg = cleanCfg(store.get() || DEF); return this._rcfg; };
  Host.rBroadcast = function (what) {
    try {
      if (what !== "items") this.peer && this.peer.broadcast({ t: "rth", ...this.rcfg() });
      if (what !== "theme") this.peer && this.peer.broadcast({ t: "rit", it: this.rItems || [], top: this.rTop() });
    } catch {}
  };
  Host.rTop = function () {
    return this.onlinePlayers().filter((p) => p.rPts > 0).sort((a, b) => b.rPts - a.rPts).slice(0, 3).map((p) => [p.name, p.rPts]);
  };
  Host.rSpawn = function (n = 1) {
    if (this.phase !== "lobby") return;
    this.rItems = this.rItems || [];
    const tot = Object.values(ITEMS).reduce((s, x) => s + x.w, 0);
    for (let j = 0; j < n && this.rItems.length < MAX_ON_FLOOR + (n > 1 ? 6 : 0); j++) {
      let r = Math.random() * tot, t = "coin";
      for (const [k, x] of Object.entries(ITEMS)) { r -= x.w; if (r <= 0) { t = k; break; } }
      this.rSeq = (this.rSeq || 0) + 1;
      this.rItems.push({ i: this.rSeq, t, x: Math.round(8 + Math.random() * 84), y: Math.round(26 + Math.random() * 64) });
    }
    drawItems(this.rItems); this.rBroadcast("items");
  };
  Host.rLoop = function () {
    clearInterval(this._rLoop);
    const ms = RATES[this.rcfg().rate];
    if (!ms) return;
    this._rLoop = setInterval(() => {
      if (this.phase !== "lobby" || !document.getElementById("room")) { clearInterval(this._rLoop); return; }
      if (this.onlinePlayers().length) this.rSpawn(1);
    }, ms);
  };
  Host.rCheck = function (p) {
    if (!p || this.phase !== "lobby" || !this.rItems || !this.rItems.length) return;
    const near = this.rItems.find((it) => Math.hypot(it.x - p.rx, (it.y - p.ry) * .8) <= GRAB_R);
    if (!near) return;
    this.rItems = this.rItems.filter((x) => x !== near);
    const def = ITEMS[near.t], pts = near.t === "gift" ? 1 + Math.floor(Math.random() * 10) : def.p;
    p.rPts = Math.max(0, (p.rPts || 0) + pts);
    grabFx(p.key, near.i, pts);
    Room.say(p.key, `${def.e} ${pts > 0 ? "+" + pts : pts}`, 1400);
    try { this.peer.broadcast({ t: "rg", k: p.key, i: near.i, e: def.e, n: def.n, pts, tot: p.rPts }); } catch {}
    if (near.t === "bomb") { // bom: terpental sedikit
      p.rx = Room.clampX(p.rx + (Math.random() < .5 ? -12 : 12));
      setTimeout(() => { Room.walk(p.key, p.rx, p.ry); try { this.peer.broadcast({ t: "rw", k: p.key, x: Math.round(p.rx), y: Math.round(p.ry) }); } catch {} }, 300);
    }
    drawTop(this.rTop()); this.rBroadcast("items");
  };
  Host.roomMsg = function (p, msg) {
    const ox = p && p.rx, oy = p && p.ry;
    const r = H0.roomMsg.apply(this, arguments);
    if (p && msg && msg.t === "walk" && this.phase === "lobby" && (p.rx !== ox || p.ry !== oy)) {
      // ambil saat karakter tiba (perkiraan waktu jalan sama dengan animasi Room.walk) — host otoritatif
      const ms = ox == null ? 400 : Math.max(350, Math.min(2600, Math.hypot(p.rx - ox, (p.ry - oy) * .7) * 30));
      const at = Date.now(); p._rGo = at;
      setTimeout(() => { if (p._rGo === at) this.rCheck(p); }, ms);
    }
    return r;
  };
  Host.roomRoster = function () {
    const r = H0.roomRoster.apply(this, arguments);
    if (this.phase === "lobby") { applyTheme(this.rcfg()); this.rBroadcast(); }
    return r;
  };
  Host.lobby = function () {
    const r = H0.lobby.apply(this, arguments);
    this.rItems = []; for (const p of this.players.values()) p.rPts = 0;
    applyTheme(this.rcfg()); drawItems([]); drawTop([]);
    const anchor = document.getElementById("kisiBtn") || document.querySelector(".lobby-mid #nextBtn");
    if (anchor) {
      anchor.insertAdjacentHTML("afterend", `<button class="btn white st-kbtn" id="roomBtn">🎨 Atur ruang tunggu</button>`);
      document.getElementById("roomBtn").onclick = () => { Sfx.tick(); this.roomPanel(); };
    }
    this.rLoop();
    return r;
  };
  Host.roomPanel = function () {
    const cfg = { ...this.rcfg() };
    document.getElementById("stView")?.remove();
    const ov = document.createElement("div"); ov.id = "stView"; ov.className = "st-view";
    ov.innerHTML = `<div class="st-card"><div class="st-head"><b>🎨 Atur ruang tunggu peserta</b><button class="st-x" aria-label="Tutup">✕</button></div>
      <b>Tema ruangan</b><div class="chips" id="rTh">${Object.entries(THEMES).map(([k, t]) => `<button class="chip${k === cfg.th ? " on" : ""}" data-v="${k}">${t.n}</button>`).join("")}</div>
      <b>Pengumuman di ruang tunggu <small class="muted">(opsional, maks 80 huruf)</small></b>
      <input id="rMsg" maxlength="80" value="${esc(cfg.msg)}" placeholder="Contoh: Quiz mulai jam 10.00 — ambil koin sebanyak-banyaknya!">
      <b>Item untuk diambil peserta</b><div class="chips" id="rRate">${[["off", "🚫 Mati"], ["jarang", "🐢 Jarang"], ["normal", "🙂 Normal"], ["sering", "⚡ Sering"]].map(([k, t]) => `<button class="chip${k === cfg.rate ? " on" : ""}" data-v="${k}">${t}</button>`).join("")}</div>
      <p class="st-tip">${Object.values(ITEMS).map((x) => `${x.e} ${x.n} ${x.p ? (x.p > 0 ? "+" + x.p : x.p) : "+1~10"}`).join(" · ")}. Peserta jalan ke item untuk mengambilnya. Poin koleksi tidak memengaruhi skor quiz.</p>
      <div class="st-foot"><button class="btn green" id="rSave">✅ Terapkan</button><button class="btn white" id="rRain">🎁 Hujan item sekarang</button></div></div>`;
    document.body.appendChild(ov);
    const chips = (id, key) => ov.querySelectorAll(`#${id} .chip`).forEach((b) => b.onclick = () => { ov.querySelectorAll(`#${id} .chip`).forEach((x) => x.classList.remove("on")); b.classList.add("on"); cfg[key] = b.dataset.v; Sfx.tick(); });
    chips("rTh", "th"); chips("rRate", "rate");
    ov.querySelector(".st-x").onclick = () => ov.remove();
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    ov.querySelector("#rSave").onclick = () => {
      cfg.msg = ov.querySelector("#rMsg").value;
      this._rcfg = cleanCfg(cfg); store.set(this._rcfg);
      if (this._rcfg.rate === "off") { this.rItems = []; drawItems([]); }
      applyTheme(this._rcfg); this.rBroadcast(); this.rLoop();
      ov.remove(); toast("🎨 Ruang tunggu diperbarui di semua HP"); Sfx.go();
    };
    ov.querySelector("#rRain").onclick = () => {
      if (!this.onlinePlayers().length) { toast("Belum ada peserta di ruang tunggu."); return; }
      this.rSpawn(8); ov.remove(); toast("🎁 Hujan item!"); Sfx.go();
      try { this.peer.broadcast({ t: "rth", ...this.rcfg(), rain: 1 }); } catch {}
    };
  };

  // =========================================================
  //  PESERTA (HP)
  // =========================================================
  const P0 = { roomOnMsg: Player.roomOnMsg, roomScreen: Player.roomScreen };
  Player.roomOnMsg = function (msg) {
    if (msg.t === "rth") {
      this.rCfg = cleanCfg(msg); applyTheme(this.rCfg);
      if (msg.rain && document.getElementById("room")) { toast("🎁 Hujan item! Cepat ambil!"); Sfx.go(); }
      return;
    }
    if (msg.t === "rit") {
      this.rIt = (Array.isArray(msg.it) ? msg.it : []).slice(0, 20).filter((x) => x && ITEMS[x.t] && Number.isFinite(+x.i))
        .map((x) => ({ i: +x.i, t: x.t, x: Room.clampX(x.x), y: Room.clampY(x.y) }));
      this.rTopL = (Array.isArray(msg.top) ? msg.top : []).slice(0, 3).map((x) => [String((x && x[0]) || "").slice(0, 20), Math.max(0, +(x && x[1]) || 0)]);
      drawItems(this.rIt); drawTop(this.rTopL); return;
    }
    if (msg.t === "rg") {
      const pts = Math.max(-10, Math.min(10, +msg.pts || 0)), me = (this.name || "").trim().toLowerCase();
      grabFx(String(msg.k || ""), +msg.i, pts);
      if (String(msg.k) === me) {
        this.rPts = Math.max(0, +msg.tot || 0); this.rMine();
        Sfx[pts < 0 ? "wrong" : "tick"] && Sfx[pts < 0 ? "wrong" : "tick"]();
        toast(`${String(msg.e || "").slice(0, 4)} ${String(msg.n || "Item").slice(0, 20)} ${pts > 0 ? "+" + pts : pts} · koleksimu ${this.rPts}`, 1600);
        try { navigator.vibrate && navigator.vibrate(pts < 0 ? [120, 60, 120] : 40); } catch {}
      }
      return;
    }
    return P0.roomOnMsg.call(this, msg);
  };
  Player.rMine = function () {
    const t = document.querySelector("#pWait .room-title");
    if (!t) return;
    let el = document.getElementById("rMine");
    if (!el) { t.insertAdjacentHTML("beforeend", `<span class="r-mine" id="rMine"></span>`); el = document.getElementById("rMine"); }
    el.innerHTML = `🎒 Koleksimu: <b>${this.rPts || 0}</b> poin · jalan ke item 🪙⭐💎 untuk mengambil (awas 💣)`;
  };
  Player.roomScreen = function () {
    const r = P0.roomScreen.apply(this, arguments);
    if (this.rCfg) applyTheme(this.rCfg);
    drawItems(this.rIt || []); drawTop(this.rTopL || []); this.rMine();
    return r;
  };
  const M0 = Player.mOnMsg;
  Player.mOnMsg = function (m) {
    if (m && m.t === "lobby") { this.rPts = 0; this.rIt = []; this.rTopL = []; }
    return M0 ? M0.call(this, m) : false;
  };
})();
