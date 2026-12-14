/* Cerebrum Quiz — ruang tunggu yang bisa diatur host + item SENJATA & seru-seruan.
 * Host: 🎨 Atur ruang tunggu → tema, pengumuman, item on/off & frekuensi, "Hujan item".
 * Peserta: jalan ke item untuk mengambilnya (tas maks 3), ketuk item di HP untuk memakai:
 *   🍅 Tomat · 🔨 Palu Jumbo · 🧊 Bom Es · 💣 Bom · 🍌 Kulit Pisang (jebakan) · 🎉 Konfeti · 🎈 Balon · 🛡️ Perisai
 * Poka-yoke: host otoritatif (spawn, ambil, target, efek, beku), slot & target divalidasi, jeda pakai, tema dari daftar putih.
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
  // e=emoji, n=nama, d=deskripsi, w=bobot muncul, tg: "near"=lawan terdekat, "self"=diri sendiri, "spot"=di posisimu
  const ITEMS = {
    tomat: { e: "🍅", n: "Tomat", d: "lempar ke teman terdekat — splat!", w: 26, tg: "near" },
    palu: { e: "🔨", n: "Palu Jumbo", d: "BONK! teman terdekat gepeng & terpental", w: 16, tg: "near" },
    es: { e: "🧊", n: "Bom Es", d: "bekukan teman terdekat 4 detik (tak bisa jalan)", w: 12, tg: "near" },
    bom: { e: "💣", n: "Bom", d: "ditaruh, meledak 1,5 detik — semua di sekitar terpental", w: 10, tg: "spot" },
    pisang: { e: "🍌", n: "Kulit Pisang", d: "jebakan di lantai — yang lewat terpeleset", w: 12, tg: "spot" },
    konfeti: { e: "🎉", n: "Konfeti", d: "pesta! semua di sekitarmu ikut joget", w: 10, tg: "self" },
    balon: { e: "🎈", n: "Balon", d: "melayang-layang 4 detik", w: 8, tg: "self" },
    perisai: { e: "🛡️", n: "Perisai", d: "menahan 1 serangan berikutnya", w: 8, tg: "self" },
  };
  const RATES = { off: 0, jarang: 7000, normal: 4000, sering: 2000 };
  const MAX_ON_FLOOR = 7, GRAB_R = 8, MAX_INV = 3, NEAR_R = 55, BOMB_R = 22, FREEZE_MS = 4000, USE_GAP = 900;
  const DEF = { th: "kafe", msg: "", rate: "normal" };
  const store = { get() { try { return JSON.parse(localStorage.getItem("cq-room") || "null"); } catch { return null; } }, set(v) { try { localStorage.setItem("cq-room", JSON.stringify(v)); } catch {} } };
  const cleanMsg = (t) => String(t || "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);
  const cleanCfg = (c) => ({ th: THEMES[c && c.th] ? c.th : DEF.th, msg: cleanMsg(c && c.msg), rate: RATES[c && c.rate] != null ? c.rate : DEF.rate });
  const nameOf = (k) => (Room.state.get(k) || {}).n || "Teman";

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
      const d = document.createElement("div"); d.className = "ri" + (it.trap ? " trap" : ""); d.dataset.i = it.i;
      d.textContent = ITEMS[it.t].e; d.style.left = it.x + "%"; d.style.top = it.y + "%";
      box.appendChild(d);
    }
  }
  function drawTop(top) {
    const box = document.getElementById("room"); if (!box) return;
    let el = box.querySelector(".room-top");
    if (!top || !top.length) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement("div"); el.className = "room-top"; box.appendChild(el); }
    el.innerHTML = `<b>🎯 Jagoan</b>` + top.map(([n, s], i) => `<span>${["🥇", "🥈", "🥉"][i] || "•"} ${esc(n)} <b>${s}</b></span>`).join("");
  }
  const pos = (k) => { const s = Room.state.get(k); return s ? { x: s.x, y: s.y } : null; };
  function spot(x, y, txt, cls, ms = 900) {
    const box = document.getElementById("room"); if (!box) return;
    const d = document.createElement("div"); d.className = "rfx " + cls; d.textContent = txt; d.style.left = x + "%"; d.style.top = y + "%";
    box.appendChild(d); setTimeout(() => d.remove(), ms);
  }
  function fly(from, to, txt, cb) {
    const box = document.getElementById("room"), a = pos(from), b = pos(to); if (!box || !a || !b) { cb && cb(); return; }
    const d = document.createElement("div"); d.className = "rfx fly"; d.textContent = txt;
    d.style.left = a.x + "%"; d.style.top = (a.y - 8) + "%"; box.appendChild(d);
    requestAnimationFrame(() => requestAnimationFrame(() => { d.style.left = b.x + "%"; d.style.top = (b.y - 8) + "%"; }));
    setTimeout(() => { d.remove(); cb && cb(); }, 430);
  }
  function mark(k, cls, ms) {
    const e = Room.el(k); if (!e) return;
    e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls);
    clearTimeout(e["_" + cls]); e["_" + cls] = setTimeout(() => e.classList.remove(cls), ms);
  }
  // Efek item (dijalankan sama persis di host & semua HP dari pesan "rfx")
  function playFx(m) {
    const k = m.k, to = Array.isArray(m.to) ? m.to : [], blk = Array.isArray(m.blk) ? m.blk : [];
    const hitAll = (fn) => to.forEach((t) => (blk.includes(t) ? (Room.say(t, "🛡️ Ditahan!", 1400), mark(t, "rshield-pop", 700)) : fn(t)));
    switch (m.kind) {
      case "tomat": Room.say(k, `🍅 Rasakan, ${nameOf(to[0])}!`, 1400); fly(k, to[0], "🍅", () => hitAll((t) => { mark(t, "rsplat", 2600); Room.say(t, "Ihh, tomat! 😖", 1600); })); break;
      case "palu": Room.say(k, "🔨 BONK!", 1200); fly(k, to[0], "🔨", () => hitAll((t) => { mark(t, "rbonk", 1400); const p = pos(t); if (p) spot(p.x, p.y - 12, "💫", "star", 1300); Room.say(t, "Aduh kepalaku! 😵", 1600); })); break;
      case "es": Room.say(k, "🧊 Membekulah!", 1400); fly(k, to[0], "🧊", () => hitAll((t) => { mark(t, "rfrozen", FREEZE_MS); Room.say(t, "Brrr… beku! 🥶", 1800); })); break;
      case "bom": spot(m.x, m.y, "💣", "bomb", 1500); setTimeout(() => { spot(m.x, m.y, "💥", "boom", 900); hitAll((t) => { mark(t, "rboomed", 900); Room.say(t, "DUAR! 😵‍💫", 1500); }); }, 1500); break;
      case "boomhit": hitAll((t) => { mark(t, "rboomed", 900); Room.say(t, "DUAR! 😵‍💫", 1500); }); break;
      case "pisang": Room.say(k, "🍌 Hati-hati licin…", 1400); break;
      case "slip": hitAll((t) => { mark(t, "rslip", 1100); Room.say(t, "Waaa! Kepeleset! 🍌", 1600); }); break;
      case "konfeti": Room.say(k, "🎉 PESTAAA!", 1800); { const p = pos(k); if (p) for (let i = 0; i < 8; i++) spot(p.x + (Math.random() * 30 - 15), p.y - 10 - Math.random() * 20, ["🎉", "🎊", "✨", "🥳"][i % 4], "confetti", 1400); } break;
      case "balon": Room.say(k, "🎈 Wiii terbang!", 1800); mark(k, "rfloat", 4000); break;
      case "perisai": Room.say(k, "🛡️ Perisai aktif!", 1600); mark(k, "rshield", 1800); break;
    }
  }

  // =========================================================
  //  HOST
  // =========================================================
  const H0 = { lobby: Host.lobby, roomRoster: Host.roomRoster, roomMsg: Host.roomMsg, onMsg: Host.onMsg };
  Host.rcfg = function () { if (!this._rcfg) this._rcfg = cleanCfg(store.get() || DEF); return this._rcfg; };
  Host.rBroadcast = function (what) {
    try {
      if (what !== "items") this.peer && this.peer.broadcast({ t: "rth", ...this.rcfg() });
      if (what !== "theme") this.peer && this.peer.broadcast({ t: "rit", it: [...(this.rItems || []), ...(this.rTraps || [])].map(({ i, t, x, y, trap }) => ({ i, t, x, y, trap: trap ? 1 : 0 })), top: this.rTop() });
    } catch {}
  };
  Host.rTop = function () {
    return this.onlinePlayers().filter((p) => p.rHits > 0).sort((a, b) => b.rHits - a.rHits).slice(0, 3).map((p) => [p.name, p.rHits]);
  };
  Host.rInvSend = function (p) {
    if (!p || !p.online) return;
    try { this.send(p, { t: "rv", inv: p.rInv || [], sh: p.rShield ? 1 : 0, fz: Math.max(0, (p.rFz || 0) - Date.now()) }); } catch {}
  };
  Host.rSpawn = function (n = 1) {
    if (this.phase !== "lobby") return;
    this.rItems = this.rItems || [];
    const tot = Object.values(ITEMS).reduce((s, x) => s + x.w, 0);
    for (let j = 0; j < n && this.rItems.length < MAX_ON_FLOOR + (n > 1 ? 6 : 0); j++) {
      let r = Math.random() * tot, t = "tomat";
      for (const [k, x] of Object.entries(ITEMS)) { r -= x.w; if (r <= 0) { t = k; break; } }
      this.rSeq = (this.rSeq || 0) + 1;
      this.rItems.push({ i: this.rSeq, t, x: Math.round(8 + Math.random() * 84), y: Math.round(26 + Math.random() * 64) });
    }
    drawItems([...this.rItems, ...(this.rTraps || [])]); this.rBroadcast("items");
  };
  Host.rLoop = function () {
    clearInterval(this._rLoop);
    const ms = RATES[this.rcfg().rate];
    if (!ms) return;
    this._rLoop = setInterval(() => {
      if (this.phase !== "lobby" || !document.getElementById("room")) { clearInterval(this._rLoop); return; }
      const now = Date.now(), n0 = (this.rTraps || []).length;
      this.rTraps = (this.rTraps || []).filter((x) => x.until > now);
      if (this.onlinePlayers().length) this.rSpawn(1); else if (n0 !== this.rTraps.length) this.rRedraw();
    }, ms);
  };
  Host.rRedraw = function () { drawItems([...(this.rItems || []), ...(this.rTraps || [])]); drawTop(this.rTop()); this.rBroadcast("items"); };
  Host.rFx = function (m) { playFx(m); try { this.peer.broadcast({ t: "rfx", ...m }); } catch {} };
  Host.rPos = function (p) { const s = Room.state.get(p.key) || {}; p.rx = p.rx ?? s.x ?? 50; p.ry = p.ry ?? s.y ?? 60; return p; };
  Host.rPush = function (p, dx, dy = 0) {
    p.rx = Room.clampX(p.rx + dx); p.ry = Room.clampY(p.ry + dy);
    setTimeout(() => { Room.walk(p.key, p.rx, p.ry); try { this.peer.broadcast({ t: "rw", k: p.key, x: Math.round(p.rx), y: Math.round(p.ry) }); } catch {} }, 300);
  };
  // Ambil item / injak jebakan saat karakter tiba
  Host.rCheck = function (p) {
    if (!p || this.phase !== "lobby") return;
    this.rPos(p);
    const now = Date.now();
    const trap = (this.rTraps || []).find((x) => x.until > now && x.by !== p.key && Math.hypot(x.x - p.rx, (x.y - p.ry) * .8) <= GRAB_R);
    if (trap) {
      this.rTraps = this.rTraps.filter((x) => x !== trap);
      const by = this.players.get(trap.by);
      if (p.rShield) { p.rShield = false; this.rInvSend(p); this.rFx({ kind: "slip", k: trap.by, to: [p.key], blk: [p.key] }); }
      else { this.rFx({ kind: "slip", k: trap.by, to: [p.key] }); this.rPush(p, Math.random() < .5 ? -14 : 14, 4); if (by) by.rHits = (by.rHits || 0) + 1; }
      this.rRedraw(); return;
    }
    const near = (this.rItems || []).find((it) => Math.hypot(it.x - p.rx, (it.y - p.ry) * .8) <= GRAB_R);
    if (!near) return;
    p.rInv = p.rInv || [];
    if (p.rInv.length >= MAX_INV) { if (now - (p._rFullT || 0) > 3000) { p._rFullT = now; try { this.send(p, { t: "rv", inv: p.rInv, sh: p.rShield ? 1 : 0, full: 1 }); } catch {} } return; }
    this.rItems = this.rItems.filter((x) => x !== near);
    p.rInv.push(near.t);
    Room.say(p.key, `${ITEMS[near.t].e} dapat ${ITEMS[near.t].n}!`, 1400);
    try { this.peer.broadcast({ t: "rg", k: p.key, i: near.i, e: ITEMS[near.t].e }); } catch {}
    this.rInvSend(p); this.rRedraw();
  };
  // Pakai item (slot di tas)
  Host.rUse = function (p, msg) {
    if (!p || this.phase !== "lobby") return;
    const now = Date.now(), inv = p.rInv || [], s = msg.s | 0;
    if (s < 0 || s >= inv.length || now - (p._rUseT || 0) < USE_GAP) return;
    if ((p.rFz || 0) > now) { try { this.send(p, { t: "rv", inv, sh: p.rShield ? 1 : 0, fz: p.rFz - now, note: "🥶 Kamu sedang beku!" }); } catch {} return; }
    const t = inv[s], def = ITEMS[t]; if (!def) return;
    this.rPos(p);
    let target = null;
    if (def.tg === "near") {
      target = this.onlinePlayers().filter((x) => x !== p).map((x) => this.rPos(x))
        .map((x) => ({ x, d: Math.hypot(x.rx - p.rx, (x.ry - p.ry) * .8) })).filter((o) => o.d <= NEAR_R).sort((a, b) => a.d - b.d)[0];
      if (!target) { try { this.send(p, { t: "rv", inv, sh: p.rShield ? 1 : 0, note: "Tidak ada teman di dekatmu — dekati dulu! 👣" }); } catch {} return; }
      target = target.x;
    }
    p._rUseT = now; inv.splice(s, 1); p.rInv = inv;
    const hit = (x) => { if (x.rShield) { x.rShield = false; this.rInvSend(x); return false; } p.rHits = (p.rHits || 0) + 1; return true; };
    if (t === "tomat" || t === "palu" || t === "es") {
      const ok = hit(target);
      this.rFx({ kind: t, k: p.key, to: [target.key], blk: ok ? [] : [target.key] });
      if (ok && t === "palu") this.rPush(target, (target.rx >= p.rx ? 1 : -1) * 16);
      if (ok && t === "es") { target.rFz = now + FREEZE_MS; this.rInvSend(target); }
      if (ok) try { this.send(target, { t: "rv", inv: target.rInv || [], sh: 0, fz: Math.max(0, (target.rFz || 0) - now), note: `${def.e} ${p.name} ${t === "tomat" ? "melemparmu tomat!" : t === "palu" ? "memukulmu dengan palu!" : "membekukanmu!"}` }); } catch {}
    } else if (t === "bom") {
      const bx = p.rx, by = p.ry;
      this.rFx({ kind: "bom", k: p.key, to: [], x: Math.round(bx), y: Math.round(by) });
      setTimeout(() => {
        if (this.phase !== "lobby") return;
        const vict = this.onlinePlayers().map((x) => this.rPos(x)).filter((x) => Math.hypot(x.rx - bx, (x.ry - by) * .8) <= BOMB_R);
        const blk = [], to = [];
        vict.forEach((x) => { to.push(x.key); if (x !== p && x.rShield) { x.rShield = false; blk.push(x.key); this.rInvSend(x); } else { if (x !== p) p.rHits = (p.rHits || 0) + 1; const dx = x.rx - bx, d = Math.hypot(dx, x.ry - by) || 1; this.rPush(x, (Math.abs(dx) < .5 ? (Math.random() < .5 ? -1 : 1) : dx / d) * 20, ((x.ry - by) / d) * 8); } });
        this.rFx({ kind: "boomhit", k: p.key, to, blk });
        drawTop(this.rTop()); this.rBroadcast("items");
      }, 1500);
    } else if (t === "pisang") {
      this.rSeq = (this.rSeq || 0) + 1;
      (this.rTraps = this.rTraps || []).push({ i: this.rSeq, t: "pisang", trap: 1, by: p.key, x: Math.round(p.rx + (p.rx > 50 ? -7 : 7)), y: Math.round(p.ry), until: now + 40000 });
      this.rFx({ kind: "pisang", k: p.key, to: [] });
    } else if (t === "konfeti") {
      this.rFx({ kind: "konfeti", k: p.key, to: [] });
      const dances = ["goyang", "disko", "robot", "lompat"];
      this.onlinePlayers().map((x) => this.rPos(x)).filter((x) => Math.hypot(x.rx - p.rx, (x.ry - p.ry) * .8) <= 30)
        .forEach((x, i) => setTimeout(() => { const d = dances[i % dances.length]; Room.dance(x.key, d); try { this.peer.broadcast({ t: "rd", k: x.key, d }); } catch {} }, 300 + i * 120));
    } else if (t === "balon") this.rFx({ kind: "balon", k: p.key, to: [] });
    else if (t === "perisai") { p.rShield = true; this.rFx({ kind: "perisai", k: p.key, to: [] }); }
    this.rInvSend(p); this.rRedraw();
  };
  Host.roomMsg = function (p, msg) {
    if (p && msg && msg.t === "walk" && (p.rFz || 0) > Date.now()) { // beku: tidak bisa jalan
      try { this.peer.broadcast({ t: "rw", k: p.key, x: Math.round(p.rx ?? 50), y: Math.round(p.ry ?? 60) }); } catch {}
      return;
    }
    const ox = p && p.rx, oy = p && p.ry;
    const r = H0.roomMsg.apply(this, arguments);
    if (p && msg && msg.t === "walk" && this.phase === "lobby" && (p.rx !== ox || p.ry !== oy)) {
      // cek saat karakter tiba (perkiraan waktu jalan sama dengan animasi Room.walk) — host otoritatif
      const ms = ox == null ? 400 : Math.max(350, Math.min(2600, Math.hypot(p.rx - ox, (p.ry - oy) * .7) * 30));
      const at = Date.now(); p._rGo = at;
      setTimeout(() => { if (p._rGo === at) this.rCheck(p); }, ms);
    }
    return r;
  };
  Host.onMsg = function (conn, msg) {
    if (msg && msg.t === "ruse") { this.rUse([...this.players.values()].find((x) => x.conn === conn), msg); return; }
    return H0.onMsg.apply(this, arguments);
  };
  Host.roomRoster = function () {
    const r = H0.roomRoster.apply(this, arguments);
    if (this.phase === "lobby") { applyTheme(this.rcfg()); this.rBroadcast(); for (const p of this.onlinePlayers()) if (!p._rvSent) { p._rvSent = 1; this.rInvSend(p); } }
    return r;
  };
  Host.lobby = function () {
    const r = H0.lobby.apply(this, arguments);
    this.rItems = []; this.rTraps = [];
    for (const p of this.players.values()) { p.rHits = 0; p.rInv = []; p.rShield = false; p.rFz = 0; p._rvSent = 0; }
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
      <input id="rMsg" maxlength="80" value="${esc(cfg.msg)}" placeholder="Contoh: Quiz mulai jam 10.00 — siapkan tomat & palumu!">
      <b>Item senjata & seru-seruan</b><div class="chips" id="rRate">${[["off", "🚫 Mati"], ["jarang", "🐢 Jarang"], ["normal", "🙂 Normal"], ["sering", "⚡ Sering"]].map(([k, t]) => `<button class="chip${k === cfg.rate ? " on" : ""}" data-v="${k}">${t}</button>`).join("")}</div>
      <p class="st-tip">${Object.values(ITEMS).map((x) => `${x.e} <b>${x.n}</b>: ${x.d}`).join("<br>")}<br>Peserta jalan ke item untuk mengambil (tas maks ${MAX_INV}), lalu ketuk itemnya di HP untuk dipakai.</p>
      <div class="st-foot"><button class="btn green" id="rSave">✅ Terapkan</button><button class="btn white" id="rRain">🎁 Hujan item sekarang</button></div></div>`;
    document.body.appendChild(ov);
    const chips = (id, key) => ov.querySelectorAll(`#${id} .chip`).forEach((b) => b.onclick = () => { ov.querySelectorAll(`#${id} .chip`).forEach((x) => x.classList.remove("on")); b.classList.add("on"); cfg[key] = b.dataset.v; Sfx.tick(); });
    chips("rTh", "th"); chips("rRate", "rate");
    ov.querySelector(".st-x").onclick = () => ov.remove();
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    ov.querySelector("#rSave").onclick = () => {
      cfg.msg = ov.querySelector("#rMsg").value;
      this._rcfg = cleanCfg(cfg); store.set(this._rcfg);
      if (this._rcfg.rate === "off") { this.rItems = []; this.rRedraw(); }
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
      if (msg.rain && document.getElementById("room")) { toast("🎁 Hujan item! Cepat ambil senjatamu!"); Sfx.go(); }
      return;
    }
    if (msg.t === "rit") {
      this.rIt = (Array.isArray(msg.it) ? msg.it : []).slice(0, 30).filter((x) => x && ITEMS[x.t] && Number.isFinite(+x.i))
        .map((x) => ({ i: +x.i, t: x.t, x: Room.clampX(x.x), y: Room.clampY(x.y), trap: !!x.trap }));
      this.rTopL = (Array.isArray(msg.top) ? msg.top : []).slice(0, 3).map((x) => [String((x && x[0]) || "").slice(0, 20), Math.max(0, +(x && x[1]) || 0)]);
      drawItems(this.rIt); drawTop(this.rTopL); return;
    }
    if (msg.t === "rg") { const e = document.querySelector(`#room .ri[data-i="${+msg.i}"]`); if (e) { e.classList.add("got"); setTimeout(() => e.remove(), 450); } return; }
    if (msg.t === "rfx") {
      const m = { kind: String(msg.kind || ""), k: String(msg.k || ""), to: (Array.isArray(msg.to) ? msg.to : []).slice(0, 30).map(String), blk: (Array.isArray(msg.blk) ? msg.blk : []).slice(0, 30).map(String), x: Room.clampX(msg.x), y: Room.clampY(msg.y) };
      playFx(m);
      return;
    }
    if (msg.t === "rv") {
      this.rInv = (Array.isArray(msg.inv) ? msg.inv : []).filter((t) => ITEMS[t]).slice(0, MAX_INV);
      this.rSh = !!msg.sh;
      const fz = Math.max(0, Math.min(FREEZE_MS, +msg.fz || 0)); if (fz) this.rFzUntil = Date.now() + fz;
      if (msg.full) toast(`🎒 Tas penuh (maks ${MAX_INV}) — pakai item dulu!`, 1800);
      if (msg.note) { toast(String(msg.note).slice(0, 80), 2200); try { navigator.vibrate && navigator.vibrate(fz ? [200, 80, 200] : 80); } catch {} }
      this.rBag(); return;
    }
    return P0.roomOnMsg.call(this, msg);
  };
  Player.rBag = function () {
    const room = document.getElementById("room"); if (!room || !document.getElementById("pWait")) return;
    let bag = document.getElementById("rBag");
    if (!bag) { room.insertAdjacentHTML("afterend", `<div class="rbag" id="rBag"></div>`); bag = document.getElementById("rBag"); }
    const inv = this.rInv || [], fz = (this.rFzUntil || 0) > Date.now();
    bag.innerHTML = `<div class="rbag-h">🎒 Tas item ${inv.length}/${MAX_INV}${this.rSh ? " · 🛡️ Perisai aktif" : ""}${fz ? " · 🥶 Beku!" : ""}</div><div class="rbag-s">${[0, 1, 2].map((i) => {
      const t = inv[i], d = ITEMS[t];
      return d ? `<button class="rslot" data-s="${i}"><i>${d.e}</i><b>${d.n}</b><small>${d.d}</small></button>` : `<div class="rslot empty"><i>＋</i><small>Jalan ke item di lantai untuk mengambil</small></div>`;
    }).join("")}</div>`;
    bag.querySelectorAll(".rslot[data-s]").forEach((b) => b.onclick = () => {
      if ((this.rFzUntil || 0) > Date.now()) { toast("🥶 Kamu beku, tunggu sebentar…"); return; }
      Sfx.tick(); try { this.conn && this.conn.open && this.conn.send({ t: "ruse", s: +b.dataset.s }); } catch {}
    });
    if (fz) { clearTimeout(this._rFzT); this._rFzT = setTimeout(() => this.rBag(), this.rFzUntil - Date.now() + 50); }
  };
  Player.roomScreen = function () {
    const r = P0.roomScreen.apply(this, arguments);
    if (this.rCfg) applyTheme(this.rCfg);
    drawItems(this.rIt || []); drawTop(this.rTopL || []); this.rBag();
    const room = document.getElementById("room");
    if (room) room.addEventListener("click", (ev) => { // beku: tap lantai tidak menggerakkan karakter
      if ((this.rFzUntil || 0) > Date.now()) { ev.stopImmediatePropagation(); toast("🥶 Kamu beku! Tunggu cair dulu…", 1200); }
    }, true);
    return r;
  };
  const M0 = Player.mOnMsg;
  Player.mOnMsg = function (m) {
    if (m && m.t === "lobby") { this.rInv = []; this.rIt = []; this.rTopL = []; this.rSh = false; this.rFzUntil = 0; }
    return M0 ? M0.call(this, m) : false;
  };
})();
