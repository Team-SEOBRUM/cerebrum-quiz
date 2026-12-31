/* Cerebrum Quiz — game quiz ala kuis live dengan kode PIN.
 * Host (layar besar) jadi "server" lewat PeerJS (WebRTC), pemain gabung pakai PIN 6 digit.
 * Tidak butuh backend: cukup hosting statis (Vercel).
 */
(() => {
  "use strict";

  // ---------- Konstanta ----------
  const PREFIX = "cbrquiz-v1-";
  const SHAPES = ["A", "B", "C", "D"];
  // ---------- Karakter (avatar) yang bisa dikustom tiap pemain ----------
  const EMOJIS = ["🦊", "🐼", "🐯", "🐸", "🐵", "🦁", "🐧", "🐙", "🦄", "🐨", "🐶", "🐱", "🐰", "🐻", "🐮", "🐷",
    "🐔", "🦉", "🐳", "🦖", "🐲", "🦋", "🐝", "🐢", "😎", "🤓", "🥳", "😺", "🤖", "👻", "👽", "🧠",
    "🧑‍🚀", "🧙", "🥷", "🦸", "🍕", "🍩", "⚽", "🎮"];
  const ACCS = [
    { e: "", n: "Tanpa" }, { e: "👑", p: "top" }, { e: "🎩", p: "top" }, { e: "🧢", p: "top" }, { e: "🎓", p: "top" },
    { e: "🎀", p: "top" }, { e: "🎧", p: "top" }, { e: "🕶️", p: "mid" }, { e: "⭐", p: "badge" }, { e: "🔥", p: "badge" },
    { e: "💎", p: "badge" }, { e: "⚡", p: "badge" },
  ];
  const AV_COLORS = ["#d4ff3a", "#ffffff", "#ff5a47", "#3a8bff", "#ffb703", "#9b5cff", "#2ec4b6", "#3a3a3a"];
  const EMOJI_RE = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
  function firstGrapheme(str) {
    try { const it = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(str)[Symbol.iterator]().next(); return it.done ? "" : it.value.segment; }
    catch { return [...str][0] || ""; }
  }
  // Validasi avatar dari siapa pun (dipakai host & saat menggambar): { e: emoji, x: aksesori, b: warna }
  function cleanAv(a) {
    if (a && a.v === 2 && window.CHR) return window.CHR.clean(a);
    if (typeof a === "string") a = { e: a };
    if (!a || typeof a !== "object") a = {};
    let e = firstGrapheme(String(a.e || "").trim()).slice(0, 16);
    if (!EMOJI_RE.test(e)) e = "🙂";
    const x = ACCS.some((c) => c.e && c.e === a.x) ? a.x : "";
    const b = Number.isInteger(a.b) && a.b >= 0 && a.b < AV_COLORS.length ? a.b : 0;
    return { e, x, b };
  }
  const randomAv = () => window.CHR ? window.CHR.random() : ({ e: pick(EMOJIS), x: Math.random() < .5 ? "" : pick(ACCS.slice(1)).e, b: Math.floor(Math.random() * AV_COLORS.length) });
  function avHtml(av, cls = "") {
    const a = cleanAv(av);
    if (a.v === 2) return `<span class="avt chr ${cls}" style="--avb:${AV_COLORS[a.b] || AV_COLORS[0]}"><span class="avbg"></span>${window.CHR.svg(a, /\b(lg|xl|full)\b/.test(cls))}</span>`;
    const acc = a.x ? ACCS.find((c) => c.e === a.x) : null;
    return `<span class="avt ${cls}" style="--avb:${AV_COLORS[a.b]}"><span class="avbg"></span><span class="ave">${esc(a.e)}</span>${acc ? `<span class="avx ${acc.p}">${acc.e}</span>` : ""}</span>`;
  }
  // Animasi skill layar penuh: ikon besar + teks, dengan suara. kind menentukan gaya animasi.
  function fx({ icon = "✨", title = "", sub = "", kind = "buff", ms = 1900 } = {}) {
    let el = document.getElementById("fx");
    if (!el) { el = document.createElement("div"); el.id = "fx"; document.body.appendChild(el); }
    el.className = "fx fx-" + kind;
    el.innerHTML = `<div class="fx-burst"></div><div class="fx-icon">${icon}</div><div class="fx-title">${esc(title)}</div>${sub ? `<div class="fx-sub">${esc(sub)}</div>` : ""}
      ${kind === "freeze" ? `<div class="fx-frost"></div>` : ""}${kind === "ink" ? `<div class="fx-ink"></div>` : ""}${kind === "magnet" || kind === "robin" ? `<div class="fx-coins">${"🪙".repeat(6).split("").filter(Boolean).map((c, i) => `<span style="--i:${i}">🪙</span>`).join("")}</div>` : ""}`;
    void el.offsetWidth; el.classList.add("show");
    Sfx.skill(kind);
    if (["bomb", "blackhole", "block"].includes(kind)) { document.body.classList.remove("shake"); void document.body.offsetWidth; document.body.classList.add("shake"); setTimeout(() => document.body.classList.remove("shake"), 700); }
    clearTimeout(fx._t); fx._t = setTimeout(() => el.classList.remove("show"), ms);
  }
  // Reaksi karakter (melambai/senang/sedih) pada elemen yang berisi .avt
  function react(el, kind = "wave", ms = 1800) {
    const a = el && (el.classList && el.classList.contains("avt") ? el : el.querySelector(".avt")); if (!a) return;
    a.classList.remove("happy", "sad", "wave"); void a.offsetWidth; a.classList.add(kind);
    clearTimeout(a._rt); a._rt = setTimeout(() => a.classList.remove(kind), ms);
  }
  // ===== Ruang tunggu interaktif: karakter bisa jalan-jalan (tap/klik), kirim emote & sapa pemain lain =====
  // Obrolan bebas: dibersihkan & disaring kata kasar ringan
  const BADW = /(anjing|anjg|bangsat|babi|kontol|memek|ngentot|tolol|goblok|goblog|bego|kampret|jancok|jancuk|asu|bajingan|fuck|shit|bitch)/gi;
  const cleanChat = (t) => String(t || "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 60).replace(BADW, (w) => w[0] + "*".repeat(w.length - 1));
  const MAP_EMOTES = ["🔥 Semangat!", "😂", "😱 Waduh!", "😤 Awas kamu!", "🏃 Kejar aku!", "👏 Keren!", "🙏 Ampun!", "😎 Santai aja", "💪 Ayo!", "🤣 Kena deh!"];
  // Gelembung komentar melayang (host & HP)
  const mcBubble = (n, av, x, mine = false) => {
    let lay = document.getElementById("mcLay");
    if (!lay) { lay = document.createElement("div"); lay.id = "mcLay"; lay.className = "mc-lay"; document.body.appendChild(lay); }
    const d = document.createElement("div"); d.className = "mcb" + (mine ? " me" : "");
    d.innerHTML = `${avHtml(av || "")}<span><b>${esc(n)}</b> ${esc(x)}</span>`;
    lay.appendChild(d); while (lay.children.length > 4) lay.firstChild.remove();
    setTimeout(() => { d.classList.add("out"); setTimeout(() => d.remove(), 450); }, 4500);
  };
  const ROOM_ACTS = { wave: "👋 Sapa", hit: "👊 Pukul", kick: "🦵 Tendang", five: "🙌 Tos" };
  const DANCES = [["goyang", "💃 Goyang"], ["disko", "🕺 Disko"], ["robot", "🤖 Robot"], ["putar", "🌀 Putar"], ["lompat", "🦘 Lompat"], ["ombak", "🌊 Ombak"]];
  const EMOTES = ["👋 Halo!", "🔥 Semangat!", "😂", "😎 Siap menang!", "💃", "❤️", "🤝 Ayo kerja sama!", "😴"];
  const Room = {
    state: new Map(), // key -> {n, av, x, y}
    box: null, me: null,
    clampX: (x) => Math.max(5, Math.min(95, +x || 50)),
    clampY: (y) => Math.max(18, Math.min(94, +y || 60)),
    html(cls = "") {
      return `<div class="room ${cls}" id="room"><div class="room-deco"><span style="left:4%;top:8%">🪴</span><span style="right:5%;top:7%">🪴</span><span style="left:42%;top:4%">🖼️</span><span style="left:20%;top:6%">🛋️</span><span style="right:24%;top:5%">📚</span><span style="left:50%;top:52%" class="rug"></span></div><div class="room-hint">${cls.includes("host") ? "Ruang tunggu — pemain bisa jalan-jalan dari HP-nya 👣" : "Tap lantai untuk jalan · 👊🦵 tombol Pukul/Tendang kena semua yang di dekatmu · tap teman: sapa/tos"}</div></div>`;
    },
    mount(box, me, { onTap, onPoke } = {}) {
      this.box = box; this.me = me;
      if (!box) return;
      box.querySelectorAll(".rp").forEach((e) => e.remove());
      for (const [k, s] of this.state) this.place(k, s, true);
      box.onclick = (ev) => {
        const who = ev.target.closest(".rp");
        if (who) { if (who.dataset.k !== this.me && onPoke) onPoke(who.dataset.k); return; }
        if (!onTap) return;
        const r = box.getBoundingClientRect();
        onTap(this.clampX((ev.clientX - r.left) / r.width * 100), this.clampY((ev.clientY - r.top) / r.height * 100));
      };
    },
    el(k) { return this.box && this.box.querySelector(`.rp[data-k="${CSS.escape(k)}"]`); },
    place(k, s, instant) {
      if (!this.box || !this.box.isConnected) return;
      let e = this.el(k);
      if (!e) {
        e = document.createElement("div"); e.className = "rp" + (k === this.me ? " me" : ""); e.dataset.k = k;
        e.innerHTML = `<div class="rp-bub"></div><div class="rp-body">${avHtml(s.av)}</div><div class="rp-name">${esc(s.n)}</div>`;
        e.style.left = s.x + "%"; e.style.top = s.y + "%"; e.style.zIndex = Math.round(s.y);
        this.box.appendChild(e); return;
      }
      e.querySelector(".rp-body").innerHTML = avHtml(s.av); e.querySelector(".rp-name").textContent = s.n;
      if (instant) { e.style.left = s.x + "%"; e.style.top = s.y + "%"; }
    },
    roster(list) {
      const keys = new Set();
      for (const r of list || []) {
        keys.add(r.k);
        const old = this.state.get(r.k);
        const s = { n: r.n, av: r.av, x: old ? old.x : this.clampX(r.x), y: old ? old.y : this.clampY(r.y) };
        this.state.set(r.k, s); this.place(r.k, s, !old);
      }
      for (const k of [...this.state.keys()]) if (!keys.has(k)) { this.state.delete(k); const e = this.el(k); if (e) { e.classList.add("bye"); setTimeout(() => e.remove(), 400); } }
    },
    walk(k, x, y) {
      const s = this.state.get(k); if (!s) return;
      x = this.clampX(x); y = this.clampY(y);
      const dx = x - s.x, dist = Math.hypot(dx, (y - s.y) * .7);
      s.x = x; s.y = y;
      const e = this.el(k); if (!e) return;
      const ms = Math.max(350, Math.min(2600, dist * 30));
      e.style.transition = `left ${ms}ms linear, top ${ms}ms linear`;
      if (Math.abs(dx) > .5) e.classList.toggle("left", dx < 0);
      e.classList.add("walking"); e.style.left = x + "%"; e.style.top = y + "%"; e.style.zIndex = Math.round(y);
      clearTimeout(e._wt); e._wt = setTimeout(() => e.classList.remove("walking"), ms);
    },
    say(k, text, ms = 2600, chat = false) {
      const e = this.el(k); if (!e) return;
      const b = e.querySelector(".rp-bub"); b.textContent = text; b.classList.toggle("chat", chat);
      b.classList.remove("show"); void b.offsetWidth; b.classList.add("show");
      clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove("show"), ms);
      react(e, "happy", 1200);
    },
    chat(k, text) {
      this.say(k, text, 4500, true);
      const log = document.getElementById("rlog"), s = this.state.get(k);
      if (log && s) {
        const d = document.createElement("div"); d.className = "rl" + (k === this.me ? " me" : "");
        d.innerHTML = `<b>${esc(s.n)}</b> ${esc(text)}`; log.appendChild(d);
        while (log.children.length > 30) log.firstChild.remove();
        log.scrollTop = log.scrollHeight;
      }
    },
    // Gerakan memukul / menendang (tanpa perlu target)
    swing(k, act, tn = "") {
      const e1 = this.el(k), kick = act === "kick", cls = kick ? "kickp" : "punch";
      this.say(k, kick ? `🦵 Hiyaa${tn ? ", " + tn : ""}!` : `👊 Rasakan${tn ? ", " + tn : ""}!`, 1600);
      if (e1) { e1.classList.remove(cls); void e1.offsetWidth; e1.classList.add(cls); setTimeout(() => e1.classList.remove(cls), 600); }
    },
    // Pemain "to" terkena pukulan/tendangan "k" → terpental
    hitBy(k, to, act) {
      const e1 = this.el(k), e2 = this.el(to), kick = act === "kick", fly = kick ? "flyb" : "fly"; if (!e2) return;
      setTimeout(() => {
        this.say(to, pick(kick ? ["Terbaaang! 😵‍💫", "Waaa! 🚀", "Pental! 💫"] : ["Aduh! 😵", "Auw! 🤕", "Eh?! 😤", "Sakit tau! 😣"]), 1800);
        const left = (parseFloat(e2.style.left) || 50) < (parseFloat((e1 || e2).style.left) || 50);
        e2.style.setProperty("--fd", left ? "-1" : "1");
        e2.classList.remove("fly", "flyb"); void e2.offsetWidth; e2.classList.add(fly); setTimeout(() => e2.classList.remove(fly), 900);
        const b = document.createElement("div"); b.className = "rp-boom"; b.textContent = kick ? "💥" : "💢"; e2.appendChild(b); setTimeout(() => b.remove(), 700);
      }, 220);
    },
    dance(k, d) {
      const e = this.el(k), x = DANCES.find((v) => v[0] === d); if (!e || !x) return;
      this.say(k, x[1], 2600);
      DANCES.forEach((v) => e.classList.remove("dn-" + v[0])); void e.offsetWidth; e.classList.add("dn-" + d);
      clearTimeout(e._dn); e._dn = setTimeout(() => e.classList.remove("dn-" + d), 3000);
    },
    poke(k, to, act = "wave") {
      const a = this.state.get(k), e1 = this.el(k), e2 = this.el(to), tn = (this.state.get(to) || {}).n || ""; if (!a) return;
      if (act === "hit" || act === "kick") {
        this.swing(k, act, tn);
        if (e2) this.hitBy(k, to, act);
      } else if (act === "five") {
        this.say(k, `🙌 Tos, ${tn}!`, 1800); if (e2) setTimeout(() => this.say(to, "🙌 Tos!", 1800), 250);
      } else {
        this.say(k, `👋 Hai ${tn}!`);
        if (e2) react(e2, "wave", 1600);
      }
    },
  };
  const keep = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} },
  };
  const CHEERS_OK = ["Mantap! 🔥", "Keren banget! 😎", "Jenius! 🧠", "Gaspol! 🚀", "Sempurna! ✨"];
  const CHEERS_BAD = ["Yahh, hampir! 😅", "Gapapa, next! 💪", "Oops! 🙈", "Semangat lagi! ✊"];
  // 4 sesi bertopik. Tiap sesi punya juara 1-2-3 sendiri (dari poin sesi itu).
  // Pengali poin hanya memengaruhi klasemen umum, jadi yang tertinggal masih bisa menyalip.
  const CLASSIC_SESS = [
    { cat: "pk", name: "Product Knowledge", emoji: "🧠", mult: 1, desc: "Seberapa kenal kamu dengan Cerebrum & ekosistemnya?" },
    { cat: "utbk", name: "UTBK", emoji: "🎓", mult: 1.25, desc: "Seputar UTBK SNBT 2026: subtes, tipe soal & aturan." },
    { cat: "cpns", name: "CPNS", emoji: "🏛️", mult: 1.5, desc: "SKD, SKB & seleksi CASN bersama JadiASN." },
    { cat: "seo", name: "SEO", emoji: "🔎", mult: 2, desc: "Pengetahuan SEO ala Team SEOBRUM — poin DOBEL!" },
  ];
  // Sesi & bank soal aktif (bisa diganti mode lain, mis. SEO Squad di seo-quiz.js)
  let SESS = CLASSIC_SESS;
  let BANK = () => window.QUESTIONS;
  // RULES.prize: tiap sesi hanya 1 pemenang yang mendapat hadiah; pemenang sesi sebelumnya tidak bisa menang lagi
  let RULES = {};
  const setSessions = (list, bank, rules = {}) => { SESS = list; BANK = bank; RULES = rules; };
  const MEDALS = ["🥇", "🥈", "🥉"];

  const $app = document.getElementById("app");
  const render = (html) => {
    $app.innerHTML = html; window.scrollTo(0, 0);
    document.body.classList.toggle("on-lobby", !!document.getElementById("pinBig"));
    if (!$app.querySelector(".q-head, .p-q")) delete document.body.dataset.qbg;
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch {} },
    del(k) { try { sessionStorage.removeItem(k); } catch {} },
  };

  function toast(msg, ms = 2600) {
    const t = document.getElementById("toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), ms);
  }

  // Siapkan soal: acak urutan soal & opsi (kecuali soal Benar/Salah)
  // Soal ditandai "en: true" (bahasa Inggris) selalu ikut; sisanya diambil acak, lalu semuanya diacak lagi
  function buildDeck(n) {
    const all = window.QUESTIONS;
    const must = shuffle(all.filter((q) => q.en)).slice(0, n);
    const rest = shuffle(all.filter((q) => !q.en)).slice(0, Math.max(0, n - must.length));
    return shuffle(must.concat(rest)).map((q) => {
      if (q.a.length < 4) return { ...q };
      const order = shuffle(q.a.map((_, i) => i));
      return { ...q, a: order.map((i) => q.a[i]), c: order.indexOf(q.c) };
    });
  }
  // Deck Quiz Interaktif: per sesi ambil n soal dari kategorinya (soal bahasa Inggris selalu ikut), urut sesi 1→4
  const catCount = (cat) => BANK().filter((q) => q.cat === cat).length;
  function buildSessionDeck(n) {
    return SESS.flatMap((sx) => {
      const pool = BANK().filter((q) => q.cat === sx.cat);
      const must = shuffle(pool.filter((q) => q.en)).slice(0, n);
      const rest = shuffle(pool.filter((q) => !q.en)).slice(0, Math.max(0, n - must.length));
      return shuffle(must.concat(rest)).map((q) => {
        if (q.a.length < 4) return { ...q };
        const order = shuffle(q.a.map((_, i) => i));
        return { ...q, a: order.map((i) => q.a[i]), c: order.indexOf(q.c) };
      });
    });
  }
  const calcPoints = (elapsed, total) => Math.round(1000 * (1 - Math.min(elapsed / total, 1) / 2));

  // ---------- Suara (WebAudio, tanpa file) ----------
  let muted = false;
  try { muted = localStorage.getItem("cq-muted") === "1"; } catch {}
  const muteBtn = document.getElementById("muteBtn");
  const syncMute = () => { muteBtn.textContent = muted ? "🔇" : "🔊"; };
  syncMute();
  muteBtn.onclick = () => { muted = !muted; try { localStorage.setItem("cq-muted", muted ? "1" : "0"); } catch {} syncMute(); if (muted) Music.halt(); else Music.resume(); };

  let ac = null;
  function audio() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }
  document.addEventListener("pointerdown", () => audio(), { once: true });
  function tone(freq, dur = 0.12, type = "square", when = 0, vol = 0.08) {
    if (muted) return; const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  // nada yang meluncur naik/turun (untuk efek skill)
  function sweep(f1, f2, dur = .4, type = "sawtooth", when = 0, vol = .07) {
    if (muted) return; const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .02);
  }
  const Sfx = {
    join() { tone(660, .08, "triangle"); tone(990, .12, "triangle", .08); },
    tick() { tone(880, .05, "square", 0, .04); },
    tickLow() { tone(440, .08, "square", 0, .07); },
    go() { [523, 659, 784, 1046].forEach((f, i) => tone(f, .14, "triangle", i * .09, .1)); },
    correct() { [784, 988, 1318].forEach((f, i) => tone(f, .16, "triangle", i * .1, .1)); },
    wrong() { tone(220, .25, "sawtooth", 0, .07); tone(160, .35, "sawtooth", .2, .07); },
    gong() { tone(196, .6, "triangle", 0, .12); tone(294, .6, "triangle", 0, .08); },
    fanfare() { [523, 523, 523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(f, .2, "triangle", i * .14, .1)); },
    // hitung mundur 5 detik terakhir: "tut" pendek tiap detik, lalu "tuuut" panjang saat waktu habis
    beep() { tone(880, .14, "square", 0, .11); },
    beepLong() { tone(880, .7, "square", 0, .12); tone(440, .7, "square", 0, .05); },
    // efek suara skill
    whoosh() { sweep(300, 1400, .35, "triangle", 0, .08); },
    zap() { sweep(1800, 200, .35, "sawtooth", 0, .07); sweep(900, 120, .4, "square", .05, .04); },
    boom() { sweep(220, 40, .6, "sawtooth", 0, .12); sweep(120, 30, .7, "square", .05, .08); },
    freeze() { [1568, 1319, 1175, 988, 880].forEach((f, i) => tone(f, .18, "sine", i * .06, .07)); },
    sparkle() { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, .14, "triangle", i * .07, .07)); },
    coins() { [988, 1319, 988, 1319, 1568].forEach((f, i) => tone(f, .09, "square", i * .07, .05)); },
    splat() { sweep(500, 80, .3, "square", 0, .08); tone(90, .25, "sawtooth", .12, .06); },
    skill(kind) { (this[{ block: "zap", freeze: "freeze", bomb: "boom", blackhole: "boom", magnet: "coins", robin: "coins", ink: "splat", swap: "whoosh", launch: "whoosh", shield: "sparkle", blocked: "sparkle", buff: "sparkle" }[kind] || "sparkle"] || this.sparkle).call(this); },
    countdownTick(left) { if (left <= 5 && left > 0) this.beep(); else if (left === 0) this.beepLong(); },
  };
  // Musik lobby sederhana (looping arpeggio)
  // Musik latar (dibuat dengan WebAudio, tanpa file): "lobby" ceria, "quiz" lebih tegang & bersemangat
  const Music = {
    id: null, kind: null, step: 0,
    SONGS: {
      lobby: {
        ms: 230, vol: .035,
        // C – Am – F – G, arpeggio + bass
        bass: [131, 0, 0, 0, 110, 0, 0, 0, 87, 0, 0, 0, 98, 0, 0, 0],
        arp: [262, 330, 392, 523, 220, 262, 330, 440, 175, 220, 262, 349, 196, 247, 294, 392],
      },
      quiz: {
        ms: 175, vol: .03,
        // ostinato A minor yang mendorong + tik-tik ritmis
        bass: [110, 110, 0, 110, 131, 0, 110, 0, 98, 98, 0, 98, 117, 0, 98, 0],
        arp: [440, 0, 523, 0, 659, 0, 523, 0, 392, 0, 494, 0, 587, 0, 494, 0],
        hat: true,
      },
      end: {
        ms: 200, vol: .034,
        // lagu kemenangan ceria (C – F – G – C)
        bass: [131, 0, 131, 0, 175, 0, 175, 0, 196, 0, 196, 0, 131, 0, 196, 0],
        arp: [523, 659, 784, 659, 698, 880, 1047, 880, 784, 988, 1175, 988, 1047, 784, 659, 523],
      },
    },
    gain: 1,
    start(kind = "lobby") {
      this.kind = kind;
      if (this.id && this.playing === kind) return;
      this.halt();
      if (muted) return;
      const sg = this.SONGS[kind]; if (!sg) return;
      this.playing = kind; this.step = 0;
      this.id = setInterval(() => {
        if (muted) return;
        const i = this.step++ % sg.arp.length;
        const v = sg.vol * this.gain;
        if (sg.bass[i]) tone(sg.bass[i], sg.ms / 1000 * 1.6, "triangle", 0, v * 1.6);
        if (sg.arp[i]) tone(sg.arp[i], sg.ms / 1000 * .8, "triangle", 0, v);
        if (sg.hat && i % 2 === 1) tone(6200, .025, "square", 0, v * .35);
      }, sg.ms);
    },
    halt() { clearInterval(this.id); this.id = null; this.playing = null; },
    stop() { this.halt(); this.kind = null; },
    resume() { if (this.kind && !this.id) this.start(this.kind); },
  };
;

  // ---------- Confetti ----------
  function confetti(duration = 3500) {
    const c = document.getElementById("confetti"), ctx = c.getContext("2d");
    c.width = innerWidth; c.height = innerHeight;
    const colors = ["#d4ff3a", "#ffffff", "#d4ff3a", "#9b9b9b", "#ffffff"];
    const parts = Array.from({ length: 160 }, () => ({
      x: Math.random() * c.width, y: -20 - Math.random() * c.height * .5,
      w: 6 + Math.random() * 8, h: 8 + Math.random() * 10, vy: 2 + Math.random() * 4,
      vx: -2 + Math.random() * 4, r: Math.random() * 6, vr: -.2 + Math.random() * .4, col: pick(colors),
    }));
    const end = Date.now() + duration;
    (function frame() {
      ctx.clearRect(0, 0, c.width, c.height);
      parts.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.col;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      });
      if (Date.now() < end) requestAnimationFrame(frame); else ctx.clearRect(0, 0, c.width, c.height);
    })();
  }

  // ---------- Timer helper ----------
  // Jeda global saat ada pemain terputus: semua hitung mundur berhenti sampai dia kembali
  const PAUSE = { on: false, since: 0 };
  // Registry plugin mode: window.CQ.modes[mode] = { name, start(), join(p), msgs: [tipe pesan HP], msg(p, m), label() }
  const MODES = {};
  function countdown(seconds, onTick, onDone) {
    let endAt = Date.now() + seconds * 1000, last = null, lt = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      if (PAUSE.on) { endAt += now - lt; lt = now; return; }
      lt = now;
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      if (left !== last) { last = left; onTick(left); }
      if (left <= 0) { clearInterval(id); onDone(); }
    }, 100);
    return () => clearInterval(id);
  }

  // Waktu baca: soal tampil dulu READ_SECS detik (jawaban terkunci), baru timer menjawab berjalan
  const READ_SECS = 0; // tanpa waktu baca: jawaban langsung bisa dipilih
  function readThenCountdown(readSecs, secs, onRead, onTick, onDone) {
    let stop = () => {}; let cancelled = false;
    if (readSecs > 0) {
      onRead(readSecs);
      stop = countdown(readSecs, (l) => { if (l > 0) onRead(l); }, () => {
        if (cancelled) return;
        onRead(0);
        stop = countdown(secs, onTick, onDone);
      });
    } else { onRead(0); stop = countdown(secs, onTick, onDone); } // tanpa waktu baca: langsung buka jawaban
    return () => { cancelled = true; stop(); };
  }
  // Teks penjelasan jawaban benar (dipakai host & HP)
  const explainOf = (q) => q.e || q.f || "";
  // Siapa benar / salah / tidak menjawab di soal ini (terlihat oleh semua)
  const whoHtml = (w, me = null, cls = "") => {
    if (!w) return "";
    const nm = (n) => `<span class="wn${n === me ? " me" : ""}">${esc(n)}${n === me ? " (kamu)" : ""}</span>`;
    const grp = (ico, t, arr, c) => arr && arr.length ? `<div class="wg ${c}"><b>${ico} ${t} <small>${arr.length}</small></b><div class="wl">${arr.map(nm).join("")}</div></div>` : "";
    return `<div class="whoans ${cls}"><h3>👥 Jawaban semua pemain</h3>${grp("✅", "Benar", w.ok, "ok")}${grp("❌", "Salah", w.bad, "bad")}${grp("😴", "Tidak menjawab", w.none, "none")}${grp("❄️", "Dibekukan", w.fz, "none")}</div>`;
  };
  const explainHtml = (right, text, cls = "") => `<div class="explain ${cls}">
      <div class="ex-right"><span>✅ Jawaban benar</span><b>${esc(right)}</b></div>
      ${text ? `<div class="ex-text"><span>💡 Penjelasan</span>${esc(text)}</div>` : ""}
    </div>`;

  // Stiker "meme" orisinal (emoji + caption gaya meme) — dipilih dari teks soal, jadi host & HP sama
  const MEMES = [
    ["🧠💨", "OTAK:", "LOADING…"], ["😎☕", "SANTAI", "PASTI BISA"], ["🤯", "BACA SOALNYA", "OTAK LANGSUNG MELEDAK"],
    ["🐢⏱️", "JAWABNYA", "PELAN-PELAN AJA… EH WAKTUNYA!"], ["🕵️‍♂️", "MENCARI", "JAWABAN YANG BENAR"], ["🙏✨", "YA ALLAH", "SEMOGA BENAR"],
    ["😤📚", "BELAJAR SEMALAM", "DEMI SOAL INI"], ["🤔💭", "HMM…", "KAYAKNYA YANG ITU"], ["🐱‍💻", "KUCING AJA", "BISA JAWAB INI"],
    ["🎯", "FOKUS!", "JANGAN TERKECOH"], ["🍜😋", "MIKIR DULU", "BARU MAKAN"], ["🚀🔥", "GAS TERUS", "JANGAN KASIH KENDOR"],
    ["😱", "WAKTU TINGGAL", "SEDIKIT LAGI!"], ["🦉🤓", "MODE", "PROFESOR AKTIF"], ["🫠", "SOAL INI", "BIKIN MELELEH"],
    ["💪😼", "SEMUDAH ITU?", "YAKIN NIH?"], ["🐸☕", "TENANG", "MINUM TEH DULU"], ["🧐🔍", "CEK LAGI", "BARIS PER BARIS"],
    ["🏃‍♂️💨", "YANG CEPAT", "YANG DAPAT POIN"], ["🤝🍀", "PERCAYA", "SAMA FEELING PERTAMA"],
  ];
  const hashStr = (t) => { let h = 7; for (const ch of String(t || "")) h = (h * 31 + ch.codePointAt(0)) >>> 0; return h; };
  const memeHtml = (text, size = "") => {
    const [e, top, bot] = MEMES[hashStr(text) % MEMES.length];
    return `<div class="meme ${size}" aria-hidden="true"><span class="mm-t">${top}</span><span class="mm-e">${e}</span><span class="mm-b">${bot}</span></div>`;
  };
  const QBG = 8;
  const setQbg = (qi) => { document.body.dataset.qbg = String(((+qi || 0) % QBG + QBG) % QBG); };
  const qnoHtml = (n, tot) => `<div class="qno">SOAL <b>${n}</b>${tot ? ` / ${tot}` : ""}</div>`;
  // Host: pil nomor soal + stiker meme + latar soal
  function hostQDecor(qi, n, tot, text) {
    setQbg(qi);
    const head = document.querySelector(".q-head"); if (head && !document.querySelector(".qno")) head.insertAdjacentHTML("beforebegin", qnoHtml(n, tot));
    const brain = document.querySelector(".q-mid .q-brain"); if (brain) brain.outerHTML = memeHtml(text);
    else { const img = document.querySelector(".q-mid .q-img"); if (img && !document.querySelector(".q-mid .meme")) img.insertAdjacentHTML("afterend", memeHtml(text, "sm")); }
  }

  // POKA-YOKE: soal rusak (teks kosong, opsi dobel/kosong, kunci di luar opsi) tidak boleh masuk game
  function validQ(q) {
    if (!q || typeof q.q !== "string" || !q.q.trim() || !Array.isArray(q.a) || q.a.length < 2 || q.a.length > 4) return false;
    if (q.a.some((x) => typeof x !== "string" || !x.trim())) return false;
    if (new Set(q.a.map((x) => x.trim().toLowerCase())).size !== q.a.length) return false;
    return Number.isInteger(q.c) && q.c >= 0 && q.c < q.a.length;
  }
  function safeDeck(deck, label = "") {
    const seen = new Set(), out = (deck || []).filter((q) => { const k = validQ(q) && q.q.trim().toLowerCase(); if (!k || seen.has(k)) return false; seen.add(k); return true; });
    const bad = (deck || []).length - out.length;
    if (bad) { console.warn(`[poka-yoke] ${bad} soal ${label} dibuang (rusak/duplikat)`); }
    return out;
  }
  function answerButtons(q, { clickable = false, cls = "answers" } = {}) {
    return `<div class="${cls}${q.a.length === 2 ? " two" : ""}">${q.a.map((opt, i) =>
      `<${clickable ? "button" : "div"} class="ans c${i}" data-i="${i}">
        <span class="shape">${SHAPES[i]}</span><span>${esc(opt)}</span><span class="check"></span>
      </${clickable ? "button" : "div"}>`).join("")}</div>`;
  }

  // Papan peringkat ringkas untuk HP: top N + baris "kamu" kalau di luar top N
  function boardRows(sorted, me, n) {
    const row = (x, i) => ({ r: i + 1, n: x.name, av: x.av, sc: x.score, mv: x.move || 0, me: x === me, gap: i > 0 ? sorted[i - 1].score - x.score : null });
    const rows = sorted.slice(0, n).map(row);
    const idx = sorted.indexOf(me);
    if (idx >= n) rows.push(row(me, idx));
    return rows;
  }
  function boardHtml(rows) {
    let prev = 0, out = "";
    for (const x of rows || []) {
      if (x.r > prev + 1) out += `<div class="lb-sep">• • •</div>`;
      prev = x.r;
      const mv = x.mv > 0 ? `<span class="mv up">▲${x.mv}</span>` : x.mv < 0 ? `<span class="mv down">▼${-x.mv}</span>` : `<span class="mv same">•</span>`;
      const gap = x.gap == null ? `<small class="lb-gap lead">Memimpin</small>` : x.gap === 0 ? `<small class="lb-gap">Seri</small>` : `<small class="lb-gap">−${x.gap}</small>`;
      out += `<div class="lb-row${x.me ? " me" : ""}"><span class="lb-rank">${x.r}</span><span class="lb-name">${avHtml(x.av)} ${esc(x.n)}${x.me ? " · kamu" : ""}</span>${mv}<span class="lb-right"><span class="lb-score">${x.sc}</span>${gap}</span></div>`;
    }
    return `<div class="lb">${out}</div>`;
  }

  // =========================================================
  //  HOME
  // =========================================================
  const HOME_MODES = [["classic", "Quiz Interaktif"], ["web", "Juragan Website"], ["baca", "Arena Baca"], ["editor", "Editor Jeli"], ["bomb", "Bom Waktu"], ["bet", "Taruhan Pintar"], ["race", "Balap Kilat"], ["chase", "Kejar-Kejaran"], ["duo", "Piala Duo"], ["artikel", "Studio Artikel"], ["writer", "Duel Penulis"], ["dalgona", "Tantangan Dalgona"], ["map", "Balapan Peta"], ["squad", "Tarik Tambang"], ["seo", "SEO Squad"]];
  const hmIco = (k) => (window.CQ_ICON ? `<i style="color:${window.CQ_ICON_COLOR(k)}">${window.CQ_ICON(k)}</i>` : "");
  function greet() { const h = new Date().getHours(); return h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam"; }
  function home(prefillPin = "") {
    Music.stop(); document.getElementById("lbFab")?.remove();
    render(`
      <div class="center">
        <div class="hm-hello">${greet()} 👋 <b>Selamat datang!</b></div>
        <img class="brand" src="assets/seobrum-logo.png" alt="SEOBRUM" />
        <div class="kicker">Arena Quiz &amp; Game Interaktif</div>
        <h1 class="logo">Quiz Team <span class="hl">SEOBRUM</span><small>Belajar jadi seru — main bareng, adu cepat, adu pintar. Siap jadi juara?</small></h1>
        <form class="card" id="pinForm" autocomplete="off">
          <b>Masukkan PIN room</b>
          <input class="input" id="pinInput" inputmode="numeric" pattern="[0-9]*" maxlength="6" placeholder="000000" value="${esc(prefillPin)}" aria-label="PIN room" />
          <button class="btn" type="submit">Masuk →</button>
        </form>
        <div class="row">
          <button class="btn white" id="hostBtn">Jadi Host</button>
          <button class="btn outline" id="soloBtn">Main Solo</button>
        </div>
        <div class="hm-modes" aria-label="Pilihan mode permainan"><div class="hm-track">${[0, 1].map((k) => HOME_MODES.map(([ic, m]) => `<span${k ? ' aria-hidden="true"' : ""}>${hmIco(ic)}${m}</span>`).join("")).join("")}</div></div>
        <ol class="hm-steps">
          <li><i>1</i><span><b>Host</b> buka room di layar besar</span></li>
          <li><i>2</i><span><b>Pemain</b> masukkan PIN di HP</span></li>
          <li><i>3</i><span><b>Main</b>, kumpulkan poin, rebut podium!</span></li>
        </ol>
        <p class="foot">Quiz, game, dan studi kasus untuk belajar bareng — dibuat oleh Team SEOBRUM.</p>
      </div>`);
    const inp = document.getElementById("pinInput");
    inp.addEventListener("input", () => { inp.value = inp.value.replace(/\D/g, "").slice(0, 6); });
    if (!prefillPin) inp.focus();
    document.getElementById("pinForm").onsubmit = (e) => {
      e.preventDefault();
      const pin = inp.value.trim();
      if (!/^\d{6}$/.test(pin)) { toast("PIN harus 6 angka ya 🙂"); return; }
      Player.connect(pin);
    };
    document.getElementById("hostBtn").onclick = () => Host.setup();
    document.getElementById("soloBtn").onclick = () => Solo.setup();
  }

  // Pilihan pengaturan (dipakai host & solo)
  function settingsCard(title, btnLabel, onGo, { sessions = false, def = 15, only = null } = {}) {
    const total = window.QUESTIONS.length;
    let counts, n;
    if (sessions) {
      const minCat = Math.min(...SESS.map((sx) => catCount(sx.cat)));
      counts = (only || [5, 10, 15]).filter((c) => c <= minCat);
      if (!counts.length) counts = [Math.max(1, minCat)];
      n = counts.includes(def) ? def : counts[counts.length - 1];
    } else {
      counts = [10, 15, 20].filter((c) => c < total).concat([total]);
      n = counts[0];
    }
    let t = 20;
    const label = (c) => sessions ? `${c} soal` : c === total ? `Semua (${c})` : c;
    const sumText = () => `${SESS.length} sesi × ${n} soal = <b>${n * SESS.length} soal</b>, ${RULES.prize ? `tiap sesi 1 pemenang dapat ${RULES.prize} (pemenang tidak ikut sesi berikutnya)` : "tiap sesi ada juara 1-2-3"}.<br>${SESS.map((s, i) => `${i + 1}. ${s.emoji} ${s.name}`).join(" · ")}`;
    render(`
      <div class="center">
        <h1 class="logo">${title}</h1>
        <div class="card">
          <b>${sessions ? `Soal per sesi (${SESS.length} sesi)` : "Jumlah soal"}</b>
          <div class="chips" id="cnt">${counts.map((c) => `<button class="chip${c === n ? " on" : ""}" data-v="${c}">${label(c)}</button>`).join("")}</div>
          ${sessions ? `<div class="muted" id="sum">${sumText()}</div>` : ""}
          <b>Waktu per soal</b>
          <div class="chips" id="tm">${[10, 20, 30].map((s) => `<button class="chip${s === t ? " on" : ""}" data-v="${s}">${s} detik</button>`).join("")}</div>
          <button class="btn green" id="go">${btnLabel}</button>
        </div>
        <button class="btn ghost" id="back">← Kembali ke beranda</button>
      </div>`);
    const bindChips = (id, set) => document.querySelectorAll(`#${id} .chip`).forEach((b) => b.onclick = () => {
      document.querySelectorAll(`#${id} .chip`).forEach((x) => x.classList.remove("on"));
      b.classList.add("on"); set(+b.dataset.v); Sfx.tick();
    });
    bindChips("cnt", (v) => { n = v; const s = document.getElementById("sum"); if (s) s.innerHTML = sumText(); });
    bindChips("tm", (v) => t = v);
    document.getElementById("go").onclick = (e) => { e.target.disabled = true; onGo(n, t); };
    document.getElementById("back").onclick = () => { history.replaceState(null, "", location.pathname); home(); };
  }

  // =========================================================
  //  HOST
  // =========================================================
  const Host = {
    peer: null, pin: null, players: new Map(), deck: [], qi: -1, time: 20,
    phase: "lobby", answers: new Map(), qStart: 0, stopTimer: null, nQ: 15, perSess: 5, lastPrev: null,

    mode: "classic",
    setup() { if (this.chooseMode) this.chooseMode(); else this.classicSetup(); },
    classicSetup() {
      this.mode = "classic"; setSessions(CLASSIC_SESS, () => window.QUESTIONS);
      settingsCard("Buat <span class=\"hl\">Room</span>", "Buat Room →", (n, t) => { this.perSess = n; this.nQ = n * SESS.length; this.time = t; this.open(); }, { sessions: true });
    },
    sess(qi = this.qi) { return Math.min(SESS.length - 1, Math.floor(Math.max(0, qi) / this.perSess)); },

    open(attempt = 0) {
      this.pin = String(Math.floor(100000 + Math.random() * 900000));
      render(`<div class="center"><div class="spinner"></div><p>Membuat room…</p></div>`);
      const peer = new RoomPeer(PREFIX + this.pin);
      this.peer = peer;
      peer.on("open", () => { this.pinBadge(); this.lobby(); this.keepAwake(); });
      peer.on("connection", (conn) => this.onConn(conn));
      peer.on("disconnected", () => { try { peer.reconnect(); } catch {} });
      peer.on("error", (err) => {
        if (err.type === "unavailable-id" && attempt < 5) { peer.destroy(); this.open(attempt + 1); return; }
        if (err.type === "peer-unavailable") return;
        console.warn(err);
        if (this.phase === "lobby" && !document.getElementById("pinBig")) {
          render(`<div class="center"><h2>Gagal membuat room 😢</h2><p>Cek koneksi internet lalu coba lagi.</p><button class="btn white" onclick="location.reload()">Coba lagi</button></div>`);
        }
      });
      window.addEventListener("beforeunload", (e) => { if (this.players.size) { e.preventDefault(); e.returnValue = ""; } });
      document.addEventListener("keydown", (e) => {
        if ((e.code === "Space" || e.code === "Enter") && document.activeElement.tagName !== "INPUT") {
          const b = document.getElementById("nextBtn"); if (b && !b.disabled) { e.preventDefault(); b.click(); }
        }
      });
    },

    // PIN room selalu terlihat di layar host (pojok kiri atas) selama permainan, agar peserta telat tetap bisa masuk
    pinBadge() {
      let el = document.getElementById("pinBadge");
      if (!el) { el = document.createElement("div"); el.id = "pinBadge"; document.body.appendChild(el); }
      el.innerHTML = `<small>PIN ROOM</small><b>${this.pin.slice(0, 3)} ${this.pin.slice(3)}</b><span>${esc(location.host || "cerebrum-quiz")}</span>`;
      document.body.classList.add("hosting");
    },
    async keepAwake() { try { await navigator.wakeLock?.request("screen"); } catch {} },

    joinUrl() { return `${location.origin}${location.pathname}?pin=${this.pin}`; },

    // ---- Koneksi pemain ----
    onConn(conn) {
      conn.on("data", (msg) => this.onMsg(conn, msg));
      conn.on("close", () => this.onClose(conn));
      conn.on("error", () => this.onClose(conn));
    },
    send(p, msg) {
      if (msg && msg.t === "question" && Array.isArray(msg.a) && msg.qi === this.qi) msg = this.permQ(p, msg);
      try { if (p.conn && p.conn.open) p.conn.send(msg); } catch {}
    },
    // Urutan pilihan A/B/C/D diacak berbeda untuk setiap peserta (tetap sama kalau soal dikirim ulang)
    permQ(p, msg) {
      if (p._permQi !== this.qi || !p._perm || p._perm.length !== msg.a.length) { p._perm = shuffle(msg.a.map((_, i) => i)); p._permQi = this.qi; }
      const P = p._perm;
      return { ...msg, a: P.map((i) => msg.a[i]), hide: (msg.hide || []).map((o) => P.indexOf(o)).filter((i) => i >= 0) };
    },
    onClose(conn) {
      for (const p of this.players.values()) {
        if (p.conn === conn) {
          p.online = false; p.conn = null;
          if (this.phase === "lobby") { this.players.delete(p.key); this.drawPlayers(); }
          else { this.drawAnswered(); this.dcUpdate(); this.checkAllAnswered(); }
        }
      }
    },
    // Pemain terputus saat game berjalan → semua menunggu (timer & lanjut otomatis berhenti) sampai dia kembali
    dcUpdate() {
      const active = this.phase && !["lobby", "end"].includes(this.phase);
      const wait = active ? [...this.players.values()].filter((p) => !p.online && !p.skipDc) : [];
      const was = PAUSE.on;
      let ov = document.getElementById("dcWait");
      if (!wait.length) {
        if (ov) ov.remove();
        if (was) {
          PAUSE.on = false; clearInterval(this._dcId);
          if (this.phase === "question" && this.qStart) this.qStart += Date.now() - PAUSE.since; // waktu jeda tidak dihitung
          try { this.peer.broadcast({ t: "gpause", on: false }); } catch {}
          toast("▶ Permainan dilanjutkan");
          this.checkAllAnswered();
        }
        return;
      }
      if (!was) { PAUSE.on = true; PAUSE.since = Date.now(); }
      const names = wait.map((p) => p.name);
      try { this.peer.broadcast({ t: "gpause", on: true, names }); } catch {}
      if (!ov) { ov = document.createElement("div"); ov.id = "dcWait"; ov.className = "dc-wait"; document.body.appendChild(ov); }
      const draw = () => {
        const sec = Math.floor((Date.now() - PAUSE.since) / 1000);
        ov.innerHTML = `<div class="dc-card"><div class="dc-ico">📶</div><h2>Menunggu pemain tersambung kembali…</h2>
          <div class="dc-names">${wait.map((p) => `<span>${avHtml(p.av)} ${esc(p.name)}</span>`).join("")}</div>
          <div class="dc-pin">PIN ROOM <b>${esc(String(this.pin || "").replace(/(\d{3})(?=\d)/, "$1 "))}</b><small>${esc(location.host)}</small></div>
          <p>Timer & lanjut otomatis dijeda <b>${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}</b>. Minta mereka membuka link lalu masuk lagi dengan PIN & nama yang sama.</p>
          <button class="btn white" id="dcSkip">Lanjut tanpa mereka ▶</button></div>`;
        ov.querySelector("#dcSkip").onclick = () => { wait.forEach((p) => p.skipDc = true); this.dcUpdate(); };
      };
      draw(); clearInterval(this._dcId); this._dcId = setInterval(() => document.getElementById("dcWait") ? draw() : clearInterval(this._dcId), 1000);
    },
    onlinePlayers() { return [...this.players.values()].filter((p) => p.online); },

    onMsg(conn, msg) {
      if (!msg || typeof msg !== "object") return;
      if (msg.t === "hello") { conn.send({ t: "room", ok: true }); return; }
      if (msg.t === "join") {
        const name = String(msg.name || "").trim().slice(0, 15);
        const key = name.toLowerCase();
        if (!name) { conn.send({ t: "joined", ok: false, err: "Nama tidak boleh kosong" }); return; }
        const existing = this.players.get(key);
        // Nama yang sama boleh "login kembali" kalau: token perangkatnya sama, pemain lama sudah offline,
        // atau koneksi lamanya sudah tidak memberi kabar >10 detik (HP mati, tab tertutup, ganti HP).
        const quiet = existing && existing.conn && existing.conn.lastSeen && Date.now() - existing.conn.lastSeen > 10000;
        if (existing && existing.online && existing.conn !== conn && existing.tok !== msg.tok && !quiet) {
          conn.send({ t: "joined", ok: false, err: "Nama ini sedang dipakai pemain yang masih aktif. Kalau itu kamu, tunggu ±10 detik lalu masuk lagi dengan nama yang sama." }); return;
        }
        const rejoin = !!existing && this.phase !== "lobby";
        if (existing && existing.conn && existing.conn !== conn) { const old = existing.conn; existing.conn = null; try { old.close(); } catch {} }
        const av = cleanAv(msg.av);
        const p = existing || { key, name, av, score: 0, streak: 0, sess: SESS.map(() => 0), move: 0 };
        p.conn = conn; p.online = true; p.av = av; p.tok = msg.tok; p.skipDc = false;
        this.players.set(key, p); this._newKey = key;
        conn.send({ t: "joined", ok: true, name: p.name, av: p.av, score: p.score, started: this.phase !== "lobby", rejoin });
        if (rejoin) { toast(`🔄 ${p.name} kembali bergabung`); this.dcUpdate(); if (PAUSE.on) conn.send({ t: "gpause", on: true, names: [...this.players.values()].filter((x) => !x.online && !x.skipDc).map((x) => x.name) }); }
        if (rejoin && (this.skHist || []).length) conn.send({ t: "skhist", h: this.skHist });
        if (this.phase === "lobby") { Sfx.join(); this.drawPlayers(); }
        else if (this.phase === "question" && !this.answers.has(key)) { this.send(p, this.mode === "map" ? this.mQuestionMsg(p) : this.mode === "duo" && this.pdQuestionMsg ? this.pdQuestionMsg(p) : this.mode === "squad" ? this.sqQuestionMsg(p) : this.mode === "dalgona" ? this.dgQuestionMsg(p) : { ...this.questionMsg(), spectator: this.isPrevWinner(p), ...((RULES.hooks || {}).questionExtra ? (RULES.hooks || {}).questionExtra(this, p, this.deck[this.qi]) : {}) }); this.drawAnswered(); }
        else if (this.mode === "chase" && this.csRoster && this.csJoin && ["intro", "countdown", "chase"].includes(this.phase)) this.csJoin(p);
        else if (this.mode === "artikel" && (this.arRounds || this.phase === "arboard") && this.arJoin) this.arJoin(p);
        else if (MODES[this.mode] && MODES[this.mode].join) MODES[this.mode].join.call(this, p);
        else if (this.mode === "race" && this.bkRoster && this.bkJoin && ["intro", "countdown", "race"].includes(this.phase)) this.bkJoin(p);
        return;
      }
      if (msg.t === "avatar") {
        const p = [...this.players.values()].find((x) => x.conn === conn); if (!p) return;
        p.av = cleanAv(msg.av);
        conn.send({ t: "avatarOk", av: p.av });
        if (this.phase === "lobby") this.drawPlayers(); else this.drawAnswered();
        return;
      }
      { const M = MODES[this.mode]; if (M && M.msgs && M.msgs.includes(msg.t)) { if (M.msg) { try { M.msg.call(this, [...this.players.values()].find((x) => x.conn === conn), msg); } catch (e) { console.error(e); } } return; } }
      if (msg.t === "asub") { if (this.arMsg) this.arMsg([...this.players.values()].find((x) => x.conn === conn), msg); return; }
      if (msg.t === "rans") { if (this.bkMsg) this.bkMsg([...this.players.values()].find((x) => x.conn === conn), msg); return; }
      if (msg.t === "cin" || msg.t === "cdash" || msg.t === "cans") { if (this.csMsg) this.csMsg([...this.players.values()].find((x) => x.conn === conn), msg); return; }
      if (msg.t === "sqteam") { if (this.sqTeamMsg) this.sqTeamMsg([...this.players.values()].find((x) => x.conn === conn), msg); return; }
      if (msg.t === "mchat") {
        const p = [...this.players.values()].find((x) => x.conn === conn), now = Date.now();
        if (!p || this.phase === "lobby" || now - (p._mcT || 0) < 1200) return; p._mcT = now;
        const x = cleanChat(msg.x); if (!x) return;
        mcBubble(p.name, p.av, x);
        try { this.peer.broadcast({ t: "mc", n: p.name, av: p.av, x }); } catch {}
        return;
      }
      if (msg.t === "walk" || msg.t === "emote" || msg.t === "poke" || msg.t === "chat" || msg.t === "dance" || msg.t === "aoe") { this.roomMsg([...this.players.values()].find((x) => x.conn === conn), msg); return; }
      if (msg.t === "skill") {
        const p = [...this.players.values()].find((x) => x.conn === conn);
        if (p && (RULES.hooks || {}).skill) (RULES.hooks || {}).skill(this, p, msg);
        else if (p && this.mUseSkill) this.mUseSkill(p, msg);
        return;
      }
      if (msg.t === "answer") {
        const p = [...this.players.values()].find((x) => x.conn === conn);
        if (!p || p.frozen || this.phase !== "question" || msg.qi !== this.qi || this.answers.has(p.key)) return;
        let choice = +msg.choice;
        if (p._permQi === this.qi && p._perm) choice = p._perm[choice]; // kembalikan ke urutan asli
        if (!(choice >= 0 && choice < this.deck[this.qi].a.length)) return;
        if (Date.now() < this.qStart - 300) return; // masih waktu baca
        if (this.isPrevWinner && this.isPrevWinner(p)) return; // pemenang sesi sebelumnya = penonton
        this.answers.set(p.key, { choice, elapsed: Math.max(0, (Date.now() - this.qStart) / 1000) });
        this.send(p, { t: "ack" });
        Sfx.tick();
        const el = document.getElementById("ansNum"); if (el) el.textContent = this.answers.size;
        this.drawAnswered();
        this.checkAllAnswered();
      }
    },

    // ---- Lobby ----
    lobby() {
      this.phase = "lobby"; this.dcUpdate && this.dcUpdate();
      const host = location.host || "cerebrum-quiz";
      render(`
        <div class="topbar">
          <img class="brand" src="assets/seobrum-logo.png" alt="SEOBRUM" />
          <div class="pin-label"><b>Buka di HP</b>${esc(host)}</div>
          <div class="pin-label"><b>PIN Room</b><span class="pin-big" id="pinBig">${this.pin.slice(0, 3)} ${this.pin.slice(3)}</span></div>
          <div id="qr" title="Scan untuk gabung"></div>
        </div>
        <div class="lobby-mid">
          <div class="count-badge"><span id="pCount">0</span> pemain</div>
          <h1 class="logo" style="font-size:clamp(26px,4.4vw,46px)">Quiz Team <span class="hl">SEOBRUM</span></h1>
          <button class="btn green" id="nextBtn" disabled>Mulai →</button>
        </div>
        ${Room.html("host")}
        <div class="rlog host" id="rlog"></div>
        <div id="players"></div>
        <p class="foot" style="margin:auto auto 16px;text-align:center">Klik nama pemain untuk mengeluarkannya. ${MODES[this.mode] && MODES[this.mode].label ? MODES[this.mode].label.call(this) : this.mode === "artikel" ? `✍️ Studio Artikel · ${this.arN} sesi · tempo ${this.arTempo || "normal"} (judul ${window.ARTIKEL_SCORE.secOf("judul", this.arTempo)} dtk … paragraf ${window.ARTIKEL_SCORE.secOf("paragraf", this.arTempo)} dtk) · ${this.arApp === "acak" ? "🎲 platform acak" : "platform " + this.arApp} · ${this.arTask === "campur" ? "tugas bergiliran" : "tugas " + this.arTask}` : this.mode === "duo" ? `⚽ Piala Duo · tim 2 orang diacak · ${this.pdPer} soal per babak · ${this.time} detik/soal · minimal 4 pemain` : this.mode === "race" ? `🏎️ Balap Kilat · ${this.bkTarget} langkah · ${this.bkDur / 60} menit · tanpa menunggu · minimal 2 pemain` : this.mode === "chase" ? `🏃 Kejar-Kejaran · ${this.csDur} detik · minimal 2 pemain` : this.mode === "dalgona" ? `🍯 Tantangan Dalgona · ${this.nQ} soal · ${this.time} detik/soal` : this.mode === "squad" ? `🪢 Tim Squad: Tarik Tambang · ${this.sqAssign === "own" ? "🙋 pilih tim sendiri" : "🎲 tim diacak saat mulai"} · ${this.nQ} soal · ${this.time} detik/soal` : this.mode === "map" ? `🗺️ Balapan Peta · ${this.nQ} soal · ${this.time} detik/soal` : this.mode === "writer" ? `✍️ Duel Penulis · ${this.perSess} soal + skill · ${this.time} detik/soal` : this.mode === "seo" ? `🔎 SEO Squad · ${SESS.length} ronde × ${this.perSess} soal bergambar · ${this.time} detik/soal` : `🏆 Quiz Interaktif · ${SESS.length} sesi × ${this.perSess} soal · ${this.time} detik/soal`}</p>`);
      try { new QRCode(document.getElementById("qr"), { text: this.joinUrl(), width: 192, height: 192, correctLevel: QRCode.CorrectLevel.M }); } catch {}
      document.getElementById("nextBtn").onclick = () => this.start();
      if (this._auto) { clearInterval(this._auto.id); this._auto = null; }
      this.skHist = [];
      Room.state.clear(); Room.mount(document.getElementById("room"), null);
      this.drawPlayers();
      Music.start("lobby");
    },
    drawPlayers() {
      const box = document.getElementById("players"); if (!box) return;
      const list = this.onlinePlayers();
      document.getElementById("pCount").textContent = list.length;
      document.getElementById("nextBtn").disabled = list.length === 0;
      box.innerHTML = list.length
        ? `<div class="players">${list.map((p) => `<div class="player-chip" data-k="${esc(p.key)}" title="Keluarkan">${avHtml(p.av, p.key === this._newKey ? "wave" : "")} ${esc(p.name)}</div>`).join("")}</div>`
        : `<div class="waiting-text">Menunggu pemain bergabung… ⏳</div>`;
      box.querySelectorAll(".player-chip").forEach((el) => el.onclick = () => {
        const p = this.players.get(el.dataset.k); if (!p) return;
        this.send(p, { t: "kicked" }); setTimeout(() => { try { p.conn && p.conn.close(); } catch {} }, 200);
        this.players.delete(p.key); this.drawPlayers();
      });
      this.roomRoster();
    },
    // Riwayat skill: dicatat host & dikirim ke semua HP agar peserta bisa melihat skill yang dipakai lawan
    logSkill(p, sk, t, text, blocked = false) {
      this.skHist = this.skHist || [];
      this.skHist.unshift({ n: p.name, av: p.av, i: sk.icon, s: sk.name, to: t || null, q: this.qi + 1, x: text, b: !!blocked });
      this.skHist = this.skHist.slice(0, 40);
      try { this.peer && this.peer.broadcast({ t: "skhist", h: this.skHist }); } catch {}
    },
    // Lanjut otomatis: tombol #nextBtn diklik sendiri setelah hitung mundur (host tidak perlu menekan).
    // key sama -> hitungan tidak di-reset saat layar digambar ulang (mis. ada pemain memakai skill).
    // skill=true -> HP pemain diberi tahu: "waktu pakai skill N detik".
    autoNext(key, secs, skill = false) {
      const btn = document.getElementById("nextBtn"); if (!btn || this.autoOff) return;
      let A = this._auto;
      if (!A || A.key !== key) {
        if (A) clearInterval(A.id);
        A = this._auto = { key, end: Date.now() + secs * 1000, paused: false, left: secs };
        if (skill) try { this.peer && this.peer.broadcast({ t: "autonext", s: secs, k: key }); } catch {}
      }
      clearInterval(A.id);
      const label = btn.innerHTML;
      btn.insertAdjacentHTML("beforebegin", `<button class="btn ghost auto-pause" id="autoPause" title="Jeda lanjut otomatis">${A.paused ? "▶ Lanjutkan" : "⏸ Jeda"}</button>`);
      const pb = document.getElementById("autoPause");
      const tick = () => {
        if (this._auto !== A || !btn.isConnected) { clearInterval(A.id); return; }
        const nw = Date.now();
        if (PAUSE.on) { A.end += nw - (A.lt || nw); A.lt = nw; btn.innerHTML = label + ` <span class="autoc">⏸</span>`; return; }
        A.lt = nw;
        if (A.paused) { btn.innerHTML = label + ` <span class="autoc">⏸</span>`; return; }
        const left = Math.max(0, Math.ceil((A.end - Date.now()) / 1000));
        btn.innerHTML = label + ` <span class="autoc">${left}</span>`;
        if (left <= 0) { clearInterval(A.id); if (!btn.disabled) btn.click(); }
      };
      pb.onclick = () => {
        Sfx.tick(); A.paused = !A.paused;
        if (A.paused) A.left = Math.max(1, (A.end - Date.now()) / 1000); else A.end = Date.now() + A.left * 1000;
        pb.textContent = A.paused ? "▶ Lanjutkan" : "⏸ Jeda";
        try { this.peer && this.peer.broadcast({ t: "autonext", s: A.paused ? 0 : Math.ceil(A.left), k: key, paused: A.paused }); } catch {}
        tick();
      };
      A.id = setInterval(tick, 250); tick();
    },
    // Ruang tunggu: daftar karakter + posisi dikirim ke semua pemain (satu pesan siaran)
    roomRoster() {
      if (this.phase !== "lobby") return;
      const list = this.onlinePlayers().map((p) => {
        if (p.rx == null) { p.rx = 10 + Math.random() * 80; p.ry = 35 + Math.random() * 55; }
        return { k: p.key, n: p.name, av: p.av, x: Math.round(p.rx), y: Math.round(p.ry) };
      });
      Room.roster(list);
      try { this.peer && this.peer.broadcast({ t: "rroster", list }); } catch {}
    },
    roomMsg(p, msg) {
      if (this.phase !== "lobby" || !p) return;
      const now = Date.now();
      if (msg.t === "walk") {
        if (now - (p._rwT || 0) < 120) return; p._rwT = now;
        p.rx = Room.clampX(msg.x); p.ry = Room.clampY(msg.y);
        Room.walk(p.key, p.rx, p.ry);
        this.peer.broadcast({ t: "rw", k: p.key, x: Math.round(p.rx), y: Math.round(p.ry) });
      } else if (msg.t === "emote") {
        const e = +msg.e; if (!(e >= 0 && e < EMOTES.length) || now - (p._reT || 0) < 900) return; p._reT = now;
        Room.say(p.key, EMOTES[e]);
        this.peer.broadcast({ t: "re", k: p.key, e });
      } else if (msg.t === "dance") {
        const d = String(msg.d || ""); if (!DANCES.some((v) => v[0] === d) || now - (p._rdT || 0) < 1500) return; p._rdT = now;
        Room.dance(p.key, d); this.peer.broadcast({ t: "rd", k: p.key, d });
      } else if (msg.t === "aoe") { // pukul/tendang semua yang ada di sekitar, cukup 1 klik
        const a = msg.a === "kick" ? "kick" : "hit"; if (now - (p._raT || 0) < 1100) return; p._raT = now;
        const pos = (x) => { const s = Room.state.get(x.key) || {}; x.rx = x.rx ?? s.x ?? 50; x.ry = x.ry ?? s.y ?? 60; return x; };
        pos(p); this.onlinePlayers().forEach(pos);
        const px = p.rx, py = p.ry, R = a === "kick" ? 26 : 20;
        const hit = this.onlinePlayers().filter((x) => x !== p && Math.hypot((x.rx ?? 50) - px, ((x.ry ?? 60) - py) * .8) <= R);
        Room.swing(p.key, a); hit.forEach((x) => Room.hitBy(p.key, x.key, a));
        this.peer.broadcast({ t: "rs", k: p.key, a, to: hit.map((x) => x.key) });
        hit.forEach((x) => {
          const dx = (x.rx ?? 50) - px, dy = (x.ry ?? 60) - py, d = Math.hypot(dx, dy) || 1, f = a === "kick" ? 22 : 13;
          x.rx = Room.clampX((x.rx ?? 50) + (Math.abs(dx) < .5 ? (Math.random() < .5 ? -1 : 1) * f : dx / d * f)); x.ry = Room.clampY((x.ry ?? 60) + dy / d * f * .6);
          setTimeout(() => { Room.walk(x.key, x.rx, x.ry); try { this.peer.broadcast({ t: "rw", k: x.key, x: Math.round(x.rx), y: Math.round(x.ry) }); } catch {} }, 250);
        });
      } else if (msg.t === "poke") {
        const to = this.players.get(String(msg.to || "")); if (!to || !to.online || to === p || now - (p._rpT || 0) < 900) return; p._rpT = now;
        const a = ROOM_ACTS[msg.a] ? msg.a : "wave";
        Room.poke(p.key, to.key, a);
        this.peer.broadcast({ t: "rp", k: p.key, to: to.key, a });
        if (a === "hit" || a === "kick") { // terpental menjauh dari pemukul (tendangan lebih jauh)
          const dir = (to.rx ?? 50) >= (p.rx ?? 50) ? 1 : -1;
          to.rx = Room.clampX((to.rx ?? 50) + dir * (a === "kick" ? 22 : 13));
          setTimeout(() => { Room.walk(to.key, to.rx, to.ry ?? 60); try { this.peer.broadcast({ t: "rw", k: to.key, x: Math.round(to.rx), y: Math.round(to.ry ?? 60) }); } catch {} }, 250);
        }
      } else if (msg.t === "chat") {
        const x = cleanChat(msg.x); if (!x || now - (p._rcT || 0) < 1200) return; p._rcT = now;
        Room.chat(p.key, x);
        this.peer.broadcast({ t: "rc", k: p.key, x });
      }
    },

    // ---- Game ----
    start() {
      if (MODES[this.mode] && MODES[this.mode].start) return MODES[this.mode].start.call(this);
      if (this.mode === "map") return this.mStart();
      if (this.mode === "squad" && this.sqStart) return this.sqStart();
      if (this.mode === "dalgona" && this.dgStart) return this.dgStart();
      if (this.mode === "chase" && this.csStart) return this.csStart();
      if (this.mode === "race" && this.bkStart) return this.bkStart();
      if (this.mode === "artikel" && this.arStart) return this.arStart();
      if (this.mode === "duo" && this.pdStart) return this.pdStart();
      Music.stop();
      this.deck = safeDeck(buildSessionDeck(this.perSess), "kuis");
      if (!this.deck.length) { toast("⚠️ Tidak ada soal valid untuk sumber ini. Pilih sumber soal lain."); return this.lobby(); }
      this.nQ = this.deck.length; this.qi = -1; this.lastPrev = null; this.sessWinners = [];
      for (const p of this.players.values()) { p.score = 0; p.streak = 0; p.sess = SESS.map(() => 0); p.move = 0; }
      (RULES.hooks || {}).start && (RULES.hooks || {}).start(this);
      this.onlinePlayers().forEach((p) => this.send(p, { t: "getready", total: this.deck.length, sessions: SESS.length, per: this.perSess, list: SESS.map((x) => ({ name: x.name, emoji: x.emoji })) }));
      this.sessionIntro(0);
    },

    // Layar pembuka tiap sesi
    sessionIntro(s) {
      Music.start("quiz");
      if (RULES.prize) return this.prizeIntro(s);
      this.phase = "intro";
      const info = SESS[s];
      const { sorted, rank } = this.rankOf();
      const lead = sorted[0];
      this.onlinePlayers().forEach((p) => this.send(p, {
        t: "session", s, n: SESS.length, name: info.name, emoji: info.emoji, mult: info.mult, per: this.perSess,
        rank: s > 0 ? rank(p) : null, gapLead: s > 0 && lead ? lead.score - p.score : 0,
      }));
      const top = s > 0 ? sorted.slice(0, 3) : [];
      render(`
        <div class="center">
          ${this.sessSteps(s)}
          <div class="title-pill">Sesi ${s + 1}: ${info.name}</div>
          <div class="big-emoji" id="cd">${info.emoji}</div>
          <div class="mult-pill">Poin ×${info.mult}</div>
          <p style="font-size:clamp(18px,2.4vw,24px);margin:0">${info.desc}</p>
          ${top.length ? `<div class="mini-top">${top.map((p, i) => `<span>${MEDALS[i]} ${avHtml(p.av)} ${esc(p.name)} <b>${p.score}</b></span>`).join("")}</div>
            ${sorted.length > 1 ? `<p class="foot">Selisih #1 dan #2: <b>${sorted[0].score - sorted[1].score}</b> poin — dengan poin ×${info.mult}, satu jawaban cepat bisa membalik keadaan!</p>` : ""}` : ""}
        </div>
        <div class="host-actions"><button class="btn white" id="nextBtn">Mulai Sesi ${s + 1} ▶</button></div>`);
      if (s === 0) Sfx.go(); else Sfx.gong();
      setTimeout(() => this.autoNext("intro:" + s, 12), 0);
      const btn = document.getElementById("nextBtn");
      btn.onclick = () => {
        btn.disabled = true; this.phase = "countdown";
        const cd = document.getElementById("cd"); let n = 3;
        cd.style.fontSize = "140px"; cd.textContent = n; Sfx.tickLow();
        const id = setInterval(() => {
          n--; if (n > 0) { cd.textContent = n; Sfx.tickLow(); }
          else { clearInterval(id); this.next(); }
        }, 1000);
      };
    },
    isPrevWinner(p) { return !!(RULES.prize && (this.sessWinners || []).includes(p.key)); },
    prizeIntro(s) {
      Music.start("quiz");
      this.phase = "intro";
      const info = SESS[s];
      // Tiap sesi dihitung dari nol: papan peringkat selama sesi = poin sesi ini
      for (const p of this.players.values()) { p.score = 0; p.streak = 0; p.move = 0; }
      this.lastPrev = null;
      const prev = (this.sessWinners || []).slice(0, s).map((k, i) => ({ p: this.players.get(k), i })).filter((x) => x.p);
      this.onlinePlayers().forEach((p) => this.send(p, {
        t: "session", s, n: SESS.length, name: info.name, emoji: info.emoji, mult: info.mult, per: this.perSess, prize: RULES.prize,
        alreadyWon: this.isPrevWinner(p),
      }));
      render(`
        <div class="center">
          ${this.sessSteps(s)}
          <div class="title-pill">Sesi ${s + 1}: ${esc(info.name)}</div>
          <div class="big-emoji" id="cd">${info.emoji}</div>
          <div class="prize-tag big">Juara 1 sesi ini dapat ${esc(RULES.prize)}</div>
          <p style="font-size:clamp(18px,2.4vw,24px);margin:0">${info.desc} · ${this.perSess} soal</p>
          ${prev.length ? `<div class="mini-top">${prev.map(({ p, i }) => `<span>🏆 Sesi ${i + 1}: ${avHtml(p.av)} ${esc(p.name)}</span>`).join("")}</div>
            <p class="foot">Pemenang sesi sebelumnya jadi penonton — tidak ikut menjawab lagi.</p>` : ""}
        </div>
        <div class="host-actions"><button class="btn white" id="nextBtn">Mulai Sesi ${s + 1} ▶</button></div>`);
      if (s === 0) Sfx.go(); else Sfx.gong();
      setTimeout(() => this.autoNext("intro:" + s, 12), 0);
      const btn = document.getElementById("nextBtn");
      btn.onclick = () => {
        btn.disabled = true; this.phase = "countdown";
        const cd = document.getElementById("cd"); let n = 3;
        cd.style.fontSize = "140px"; cd.textContent = n; Sfx.tickLow();
        const id = setInterval(() => {
          n--; if (n > 0) { cd.textContent = n; Sfx.tickLow(); }
          else { clearInterval(id); this.next(); }
        }, 1000);
      };
    },
    sessSteps(s) {
      return `<div class="sess-steps">${SESS.map((x, i) => `<span class="sess-step${i < s ? " done" : i === s ? " on" : ""}">${i < s ? "✔ " : ""}${i + 1}. ${x.emoji} ${x.name}${RULES.prize ? "" : ` · ×${x.mult}`}</span>`).join("")}</div>`;
    },
    questionMsg() {
      const q = this.deck[this.qi]; const s = this.sess();
      return {
        t: "question", qi: this.qi, total: this.deck.length, q: q.q, a: q.a, time: this.time,
        left: Math.max(1, Math.round(this.time - Math.max(0, (Date.now() - this.qStart) / 1000))),
        read: Math.max(0, Math.ceil((this.qStart - Date.now()) / 1000)),
        s, qs: this.qi % this.perSess, per: this.perSess, mult: SESS[s].mult, img: q.img || null,
      };
    },
    next() {
      this.qi++;
      if (this.qi >= this.deck.length) return this.finish();
      const q = this.deck[this.qi]; const s = this.sess();
      this.phase = "question"; this.answers = new Map(); this.qStart = Date.now() + READ_SECS * 1000; this.dcUpdate();
      render(`
        <div class="q-head">${esc(q.q)}</div>
        <div class="q-mid">
          <div class="timer${READ_SECS ? " reading" : ""}" id="timer">${READ_SECS ? "📖" + READ_SECS : this.time}</div>
          ${q.img && window.seoImg ? `<div class="q-img">${window.seoImg(q.img)}</div>` : `<div class="q-brain" aria-hidden="true"></div>`}
          <div class="ans-count"><b id="ansNum">0</b>Jawaban</div>
        </div>
        <div class="answered" id="answered"></div>
        ${answerButtons(q)}
        <div class="q-progress">Sesi ${s + 1} · Soal ${(this.qi % this.perSess) + 1}/${this.perSess} · Poin ×${SESS[s].mult} · PIN ${this.pin}</div>
        <div class="host-actions"><button class="btn white" id="nextBtn">Lewati ⏭</button></div>`);
      document.getElementById("nextBtn").onclick = () => this.reveal();
      hostQDecor(this.qi, (this.qi % this.perSess) + 1, this.perSess, q.q);
      if ((RULES.hooks || {}).question) (RULES.hooks || {}).question(this, q);
      this.drawAnswered();
      this.onlinePlayers().forEach((p) => this.send(p, { ...this.questionMsg(), spectator: this.isPrevWinner(p), ...((RULES.hooks || {}).questionExtra ? (RULES.hooks || {}).questionExtra(this, p, q) : {}) }));
      Sfx.go();
      this.stopTimer = readThenCountdown(READ_SECS, this.time, (r) => {
        const t = document.getElementById("timer"); if (!t) return;
        if (r > 0) { t.textContent = `📖${r}`; t.classList.add("reading"); } else { t.classList.remove("reading"); t.textContent = this.time; Sfx.go(); }
      }, (left) => {
        const t = document.getElementById("timer"); if (!t) return;
        t.textContent = left; t.classList.toggle("low", left <= 5);
        Sfx.countdownTick(left);
      }, () => this.reveal());
    },
    // Panel host: siapa yang sudah menjawab (tanpa membocorkan jawabannya)
    drawAnswered() {
      const box = document.getElementById("answered"); if (!box || this.phase !== "question") return;
      const list = [...this.players.values()].filter((p) => (p.online || this.answers.has(p.key)) && !this.isPrevWinner(p));
      const done = list.filter((p) => this.answers.has(p.key))
        .sort((a, b) => this.answers.get(a.key).elapsed - this.answers.get(b.key).elapsed);
      const wait = list.filter((p) => !this.answers.has(p.key));
      box.innerHTML = `
        <div class="answered-head"><b>Sudah jawab ${done.length}/${list.length}</b><span>${wait.length ? `Menunggu ${wait.length} pemain…` : "Semua sudah jawab ✓"}</span></div>
        <div class="answered-list">${done.map((p, i) => `<span class="ap done" title="Sudah jawab">${i === 0 ? "⚡" : "✓"} ${avHtml(p.av)} ${esc(p.name)} <small>${this.answers.get(p.key).elapsed.toFixed(1)}s</small></span>`).join("")}${wait.map((p) => `<span class="ap${p.frozen ? " frz" : ""}" title="${p.frozen ? "Dibekukan" : "Belum jawab"}">${p.frozen ? "❄️ " : ""}${avHtml(p.av)} ${esc(p.name)}</span>`).join("")}</div>`;
    },
    checkAllAnswered() {
      if (this.phase !== "question") return;
      const online = this.onlinePlayers().filter((p) => !p.frozen && !this.isPrevWinner(p));
      if (PAUSE.on) return;
      if (online.length && online.every((p) => this.answers.has(p.key))) setTimeout(() => (this.mode === "map" ? this.mReveal() : this.mode === "duo" ? this.pdReveal() : this.mode === "squad" ? this.sqReveal() : this.mode === "dalgona" ? this.dgReveal() : this.reveal()), 400);
    },
    rankOf() {
      const sorted = [...this.players.values()].filter((p) => !this.isPrevWinner(p)).sort((a, b) => b.score - a.score);
      return { sorted, rank: (p) => sorted.indexOf(p) + 1 };
    },
    reveal() {
      if (this.phase !== "question") return;
      this.phase = "reveal"; this.stopTimer && this.stopTimer();
      const q = this.deck[this.qi]; const s = this.sess(); const mult = SESS[s].mult;
      // simpan posisi sebelum soal ini untuk animasi kejar-kejaran
      const before = this.rankOf().sorted;
      const hadScore = before.some((p) => p.score > 0);
      this.lastPrev = { rank: new Map(before.map((p, i) => [p.key, i + 1])), score: new Map(before.map((p) => [p.key, p.score])) };
      const counts = q.a.map(() => 0);
      const gained = new Map();
      for (const p of this.players.values()) {
        const ans = this.answers.get(p.key);
        if (ans) counts[ans.choice]++;
        if (ans && ans.choice === q.c) {
          p.streak++;
          let pts = Math.round((calcPoints(ans.elapsed, this.time) + Math.min(p.streak - 1, 5) * 100) * mult);
          if ((RULES.hooks || {}).score) pts = (RULES.hooks || {}).score(this, p, pts, q);
          p.score += pts; p.sess[s] += pts; gained.set(p.key, pts);
        } else {
          if (!((RULES.hooks || {}).keepStreak && (RULES.hooks || {}).keepStreak(this, p))) p.streak = 0;
          if ((RULES.hooks || {}).miss) (RULES.hooks || {}).miss(this, p, q);
        }
      }
      const { sorted, rank } = this.rankOf();
      const who = this.whoAns(q);
      for (const p of this.players.values()) {
        p.move = hadScore ? this.lastPrev.rank.get(p.key) - rank(p) : 0;
        const ans = this.answers.get(p.key);
        const idx = sorted.indexOf(p);
        const ahead = idx > 0 ? sorted[idx - 1] : null;
        const behindMe = sorted[idx + 1];
        this.send(p, {
          t: "result", answered: !!ans, correct: !!ans && ans.choice === q.c, gained: gained.get(p.key) || 0,
          score: p.score, rank: rank(p), total: sorted.length, streak: p.streak, move: p.move, mult, s,
          behind: ahead ? { name: ahead.name, gap: ahead.score - p.score } : null,
          chaser: idx === 0 && behindMe ? { name: behindMe.name, gap: p.score - behindMe.score } : null,
          right: q.a[q.c], exp: explainOf(q), who, board: boardRows(sorted, p, 5), qn: (this.qi % this.perSess) + 1, per: this.perSess,
          ...((RULES.hooks || {}).resultExtra ? (RULES.hooks || {}).resultExtra(this, p, q) : {}),
        });
      }
      const max = Math.max(1, ...counts);
      render(`
        <div class="q-head">${esc(q.q)}</div>
        <div class="chart">${q.a.map((_, i) => `
          <div class="bar-wrap">
            <div class="bar-num">${counts[i]}${i === q.c ? " ✔" : ""}</div>
            <div class="bar${i === q.c ? " ok" : ""}" data-h="${Math.round((counts[i] / max) * 100)}"></div>
            <div class="bar-foot${i === q.c ? " ok" : ""}">${SHAPES[i]}</div>
          </div>`).join("")}
        </div>
        ${explainHtml(q.a[q.c], explainOf(q), "host")}
        ${whoHtml(who, null, "host")}
        ${answerButtons(q)}
        <div class="host-actions"><button class="btn white" id="nextBtn">Papan Peringkat 🏆</button></div>`);
      document.querySelectorAll(".answers .ans").forEach((el, i) => {
        if (i === q.c) { el.classList.add("right"); el.querySelector(".check").textContent = "✔"; }
        else { el.classList.add("dim"); el.querySelector(".check").textContent = "✖"; }
      });
      requestAnimationFrame(() => setTimeout(() => document.querySelectorAll(".bar").forEach((b) => b.style.height = `calc(${b.dataset.h}% - 70px)`), 50));
      Sfx.gong();
      document.getElementById("nextBtn").onclick = () => this.leaderboard();
      this.autoNext("reveal:" + this.qi, this.mode === "writer" ? 10 : 12);
    },

    whoAns(q) {
      const ok = [], bad = [], none = [], fz = [];
      const list = [...this.players.values()].filter((p) => p.online || this.answers.has(p.key));
      list.filter((p) => this.answers.has(p.key)).sort((a, b) => this.answers.get(a.key).elapsed - this.answers.get(b.key).elapsed)
        .forEach((p) => (this.answers.get(p.key).choice === q.c ? ok : bad).push(p.name));
      list.filter((p) => !this.answers.has(p.key)).forEach((p) => (p.frozen ? fz : none).push(p.name));
      return { ok, bad, none, fz };
    },

    // Papan peringkat setelah tiap soal — baris bergeser naik/turun (kejar-kejaran)
    leaderboard() {
      this.phase = "leaderboard";
      const s = this.sess();
      const endOfSess = (this.qi + 1) % this.perSess === 0 || this.qi + 1 >= this.deck.length;
      const { sorted } = this.rankOf();
      const shown = sorted.slice(0, 8);
      const prev = this.lastPrev;
      const row = (p, i) => {
        const ahead = i > 0 ? sorted[i - 1] : null;
        const mv = p.move > 0 ? `<span class="mv up">▲${p.move}</span>` : p.move < 0 ? `<span class="mv down">▼${-p.move}</span>` : `<span class="mv same">•</span>`;
        const gap = !ahead ? `<small class="lb-gap lead">👑 Memimpin</small>`
          : ahead.score === p.score ? `<small class="lb-gap">Seri dengan #${i}</small>`
          : `<small class="lb-gap">−${ahead.score - p.score} dari #${i}</small>`;
        const from = prev ? prev.score.get(p.key) ?? 0 : p.score;
        return `<div class="lb-row flip${p.move > 0 ? " rising" : ""}" data-k="${esc(p.key)}">
            <span class="lb-rank">${i + 1}</span>
            <span class="lb-name">${avHtml(p.av, p.move > 0 ? "happy" : "")} ${esc(p.name)}${this.isPrevWinner(p) ? ` <small class="won-tag">sudah menang</small>` : ""}${p.streak >= 2 ? `<span class="streak">🔥${p.streak}</span>` : ""}</span>
            ${mv}
            <span class="lb-right"><span class="lb-score" data-from="${from}" data-to="${p.score}">${from}</span>${gap}</span>
          </div>`;
      };
      render(`
        <div class="center" style="justify-content:flex-start;padding-top:24px">
          ${this.sessSteps(s)}
          <div class="title-pill">🏆 Papan Peringkat</div>
          <div class="lb-sub">Sesi ${s + 1} · Soal ${(this.qi % this.perSess) + 1}/${this.perSess} · Poin ×${SESS[s].mult}</div>
          <div class="lb" id="lb">${shown.map(row).join("") || `<p>Belum ada pemain.</p>`}</div>
          ${sorted.length > shown.length ? `<p class="foot">+${sorted.length - shown.length} pemain lainnya — cek HP masing-masing untuk peringkatmu</p>` : ""}
          ${(RULES.hooks || {}).boardHtml ? (RULES.hooks || {}).boardHtml(this) : ""}
        </div>
        <div class="host-actions"><button class="btn ${endOfSess && SESS.length === 1 ? "green" : "white"}" id="nextBtn">${endOfSess ? (SESS.length === 1 ? "Lihat Juara 🏆" : `Hasil Sesi ${s + 1} 🏁`) : "Soal berikutnya ▶"}</button></div>`);
      this.animateLb(prev);
      for (const p of this.players.values()) {
        this.send(p, { t: "board", s, qn: (this.qi % this.perSess) + 1, per: this.perSess, mult: SESS[s].mult, rank: sorted.indexOf(p) + 1, total: sorted.length, score: p.score, rows: boardRows(sorted, p, 10), ...((RULES.hooks || {}).boardExtra ? (RULES.hooks || {}).boardExtra(this, p) : {}) });
      }
      document.getElementById("nextBtn").onclick = () => endOfSess ? (SESS.length === 1 ? this.finish() : this.sessionEnd(s)) : this.next();
      if (!(endOfSess && SESS.length === 1)) this.autoNext("lb:" + this.qi, this.mode === "writer" ? 15 : 8, this.mode === "writer");
    },
    animateLb(prev) {
      const rows = [...document.querySelectorAll("#lb .lb-row")];
      if (!rows.length) return;
      const h = rows[0].offsetHeight + 10;
      rows.forEach((r, i) => {
        const old = prev ? prev.rank.get(r.dataset.k) : null;
        const from = old ? Math.min(old, rows.length + 1) - 1 : i;
        r.style.transition = "none";
        r.style.transform = `translateY(${(from - i) * h}px)`;
      });
      void document.body.offsetHeight;
      setTimeout(() => {
        rows.forEach((r) => { r.style.transition = "transform .9s cubic-bezier(.3,1.2,.4,1)"; r.style.transform = "translateY(0)"; });
        if (rows.some((r) => r.classList.contains("rising"))) Sfx.join();
      }, 450);
      // hitung naik skor
      const els = [...document.querySelectorAll("#lb .lb-score")];
      const t0 = performance.now() + 300, dur = 1000;
      (function step(now) {
        const k = Math.max(0, Math.min(1, (now - t0) / dur));
        els.forEach((e) => { const a = +e.dataset.from, b = +e.dataset.to; e.textContent = Math.round(a + (b - a) * k); });
        if (k < 1 && document.body.contains(els[0])) requestAnimationFrame(step);
      })(performance.now());
    },
    standingsTable(sorted, upto) {
      const cols = SESS.slice(0, upto + 1);
      return `<div class="st-wrap"><table class="st">
        <thead><tr><th>#</th><th class="nm">Pemain</th>${cols.map((_, i) => `<th>Sesi ${i + 1}</th>`).join("")}<th>Total</th></tr></thead>
        <tbody>${sorted.map((p, i) => `<tr${i < 3 ? ` class="top${i + 1}"` : ""}>
          <td>${i + 1}</td><td class="nm">${avHtml(p.av)} ${esc(p.name)}</td>
          ${cols.map((_, j) => `<td>${p.sess[j] || 0}</td>`).join("")}<td class="tot">${p.score}</td></tr>`).join("")}</tbody>
      </table></div>`;
    },

    // Juara 1-2-3 sebuah sesi (berdasarkan poin di sesi itu; pemain tanpa poin tidak naik podium)
    sessionTop(s) {
      return [...this.players.values()].filter((p) => (p.sess[s] || 0) > 0).sort((a, b) => b.sess[s] - a.sess[s]).slice(0, 3);
    },
    podiumHtml(list, ptsOf) {
      const slot = (p, cls, medal) => p ? `
        <div class="pod ${cls}">
          <div class="pod-name">${avHtml(p.av, cls === "p1" ? "lg happy" : "lg")}<br>${esc(p.name)}</div>
          <div class="pod-block"><span class="medal">${medal}</span><span class="pts">${ptsOf(p)}</span></div>
        </div>` : `<div class="pod ${cls}"></div>`;
      return `<div class="podium">${slot(list[1], "p2", "2")}${slot(list[0], "p1", "1")}${slot(list[2], "p3", "3")}</div>`;
    },

    // Mode hadiah: pemenang sesi = poin sesi tertinggi di antara yang BELUM pernah menang
    prizeWinner(s) {
      const won = new Set((this.sessWinners || []).filter(Boolean));
      return [...this.players.values()].filter((p) => (p.sess[s] || 0) > 0 && !won.has(p.key)).sort((a, b) => b.sess[s] - a.sess[s])[0] || null;
    },
    prizeSessionEnd(s) {
      this.phase = "sessionEnd";
      const last = s + 1 >= SESS.length, info = SESS[s];
      this.sessWinners = this.sessWinners || [];
      if (this.sessWinners[s] === undefined) { const w = this.prizeWinner(s); this.sessWinners[s] = w ? w.key : null; }
      const win = this.players.get(this.sessWinners[s]) || null;
      const ranked = [...this.players.values()].sort((a, b) => b.sess[s] - a.sess[s]);
      const prevWinners = new Set(this.sessWinners.slice(0, s).filter(Boolean));
      for (const p of this.players.values()) {
        this.send(p, {
          t: "sessionEnd", prize: RULES.prize, s, n: SESS.length, topic: info.name, emoji: info.emoji,
          winner: win ? win.name : null, iWon: win === p, alreadyWon: prevWinners.has(p.key),
          sessPts: p.sess[s], sessRank: ranked.indexOf(p) + 1, total: ranked.length, score: p.score,
          next: last ? null : { name: SESS[s + 1].name, emoji: SESS[s + 1].emoji },
        });
      }
      render(`
        <div class="center" style="justify-content:flex-start;padding-top:24px">
          ${this.sessSteps(s + 1)}
          <div class="title-pill">🏆 Pemenang Sesi ${s + 1}: ${info.emoji} ${esc(info.name)}</div>
          ${win ? `<div class="prize-win">${avHtml(win.av, "xl happy")}<div class="prize-name">${esc(win.name)}</div>
              <div class="prize-pts">+${win.sess[s]} poin di sesi ini</div><div class="prize-tag">${esc(RULES.prize)}</div></div>`
            : `<p class="foot">Belum ada pemenang di sesi ini (tidak ada yang mencetak poin).</p>`}
          <div class="lb-sub">Poin sesi ${s + 1}</div>
          <div class="lb">${ranked.slice(0, 6).map((p, i) => `<div class="lb-row"><span class="lb-rank">${i + 1}</span><span class="lb-name">${avHtml(p.av)} ${esc(p.name)}${prevWinners.has(p.key) ? ` <small class="won-tag">sudah menang</small>` : ""}</span><span class="lb-right"><span class="lb-score">${p.sess[s]}</span></span></div>`).join("")}</div>
          <p class="foot">Pemenang sudah tidak ikut menjawab di sesi berikutnya — kesempatan untuk yang lain! ${last ? "" : `Berikutnya: <b>Sesi ${s + 2} — ${SESS[s + 1].emoji} ${SESS[s + 1].name}</b>.`}</p>
        </div>
        <div class="host-actions"><button class="btn ${last ? "green" : "white"}" id="nextBtn">${last ? "Lihat Semua Pemenang 🏆" : `Lanjut ke Sesi ${s + 2} ▶`}</button></div>`);
      setTimeout(() => { Sfx.fanfare(); if (win) confetti(3000); }, 600);
      document.getElementById("nextBtn").onclick = () => (last ? this.finish() : this.sessionIntro(s + 1));
      if (!last) this.autoNext("send:" + s, 15);
    },
    prizeFinish() {
      this.phase = "end"; this.stopTimer && this.stopTimer(); Music.stop(); this.dcUpdate();
      const wins = SESS.map((sx, s) => ({ sx, s, p: this.players.get((this.sessWinners || [])[s]) || null }));
      const { sorted, rank } = this.rankOf();
      for (const p of this.players.values()) {
        const w = wins.find((x) => x.p === p);
        this.send(p, { t: "end", prize: RULES.prize, wonSession: w ? w.s : null, wonTopic: w ? w.sx.name : null, rank: rank(p), score: p.score, total: sorted.length, sess: p.sess });
      }
      render(`
        <div class="center" style="justify-content:flex-start;padding-top:28px">
          <div class="title-pill">🏆 Pemenang ${esc(RULES.prize)}</div>
          <div class="prize-grid">${wins.map(({ sx, s, p }) => `
            <div class="prize-card${p ? "" : " empty"}"><div class="prize-sess">${sx.emoji} Sesi ${s + 1} · ${esc(sx.name)}</div>
              ${p ? `${avHtml(p.av, "xl happy")}<div class="prize-name">${esc(p.name)}</div><div class="prize-pts">+${p.sess[s]} poin</div><div class="prize-tag">${esc(RULES.prize)}</div>` : `<div class="muted">Tidak ada pemenang</div>`}
            </div>`).join("")}</div>
          <div class="row">
            <button class="btn white" id="allBtn">📋 Rekap poin</button>
            <button class="btn green" id="againBtn">🔁 Main lagi</button>
            <button class="btn ghost" id="homeBtn">Selesai</button>
          </div>
          <div id="allLb" hidden style="width:100%;display:flex;justify-content:center"></div>
        </div>`);
      setTimeout(() => { Sfx.fanfare(); confetti(4500); }, 700);
      setTimeout(() => { if (this.phase === "end") Music.start("end"); }, 2600);
      document.getElementById("allBtn").onclick = () => {
        const box = document.getElementById("allLb"); box.hidden = !box.hidden;
        box.innerHTML = this.standingsTable(sorted, SESS.length - 1);
      };
      document.getElementById("againBtn").onclick = () => {
        for (const p of this.players.values()) this.send(p, { t: "lobby" });
        [...this.players.values()].filter((p) => !p.online).forEach((p) => this.players.delete(p.key));
        this.deck = []; this.lobby();
      };
      document.getElementById("homeBtn").onclick = () => {
        if (!confirm("Tutup room ini? Semua pemain akan terputus.")) return;
        try { this.peer.destroy(); } catch {}
        this.players.clear(); location.href = location.pathname;
      };
    },

    // Akhir tiap sesi: podium juara 1-2-3 sesi itu + klasemen umum
    sessionEnd(s) {
      if (RULES.prize) return this.prizeSessionEnd(s);
      this.phase = "sessionEnd";
      const last = s + 1 >= SESS.length;
      const info = SESS[s];
      const { sorted, rank } = this.rankOf();
      const top = this.sessionTop(s);
      const bySess = [...this.players.values()].sort((a, b) => b.sess[s] - a.sess[s]);
      for (const p of this.players.values()) {
        const idx = sorted.indexOf(p); const ahead = idx > 0 ? sorted[idx - 1] : null;
        const podium = top.indexOf(p) + 1;
        this.send(p, {
          t: "sessionEnd", s, n: SESS.length, topic: info.name, emoji: info.emoji, rank: rank(p), total: sorted.length, sessPts: p.sess[s],
          sessRank: bySess.indexOf(p) + 1, podium, winners: top.map((x) => x.name),
          score: p.score, ahead: ahead ? { name: ahead.name, gap: ahead.score - p.score } : null,
          next: last ? null : { name: SESS[s + 1].name, emoji: SESS[s + 1].emoji, mult: SESS[s + 1].mult },
        });
      }
      render(`
        <div class="center" style="justify-content:flex-start;padding-top:24px">
          ${this.sessSteps(s + 1)}
          <div class="title-pill">🏆 Juara Sesi ${s + 1}: ${info.emoji} ${esc(info.name)}</div>
          ${top.length ? this.podiumHtml(top, (p) => `+${p.sess[s]} poin`) : `<p class="foot">Belum ada yang mencetak poin di sesi ini.</p>`}
          <div class="lb-sub">Klasemen umum</div>
          ${this.standingsTable(sorted, s)}
          ${last ? "" : `<p class="foot">Berikutnya: <b>Sesi ${s + 2} — ${SESS[s + 1].emoji} ${SESS[s + 1].name}</b>, soal baru · poin ×${SESS[s + 1].mult}.</p>`}
        </div>
        <div class="host-actions"><button class="btn ${last ? "green" : "white"}" id="nextBtn">${last ? "Lihat Juara Umum 🏆" : `Lanjut ke Sesi ${s + 2} ▶`}</button></div>`);
      setTimeout(() => { Sfx.fanfare(); if (top.length) confetti(2500); }, 1500);
      document.getElementById("nextBtn").onclick = () => (last ? this.finish() : this.sessionIntro(s + 1));
      if (!last) this.autoNext("send:" + s, 15);
    },
    finish() {
      if (RULES.prize) return this.prizeFinish();
      this.phase = "end"; this.stopTimer && this.stopTimer(); Music.stop(); this.dcUpdate();
      const { sorted, rank } = this.rankOf();
      for (const p of this.players.values()) this.send(p, { t: "end", rank: rank(p), score: p.score, total: sorted.length, sess: p.sess });
      const champs = SESS.map((sx, s) => {
        const top = this.sessionTop(s);
        return `<div class="champ"><b>${sx.emoji} Sesi ${s + 1} · ${esc(sx.name)}</b>${top.map((p, i) => `<span>${MEDALS[i]} ${avHtml(p.av)} ${esc(p.name)}</span>`).join("") || `<span class="muted">—</span>`}</div>`;
      }).join("");
      render(`
        <div class="center" style="justify-content:flex-start;padding-top:28px">
          <div class="title-pill">${this.mode === "seo" ? "Juara Umum SEO Squad 🔎" : "Juara Umum Quiz Team SEOBRUM"}</div>
          ${this.podiumHtml(sorted, (p) => p.score)}
          ${SESS.length > 1 ? `<div class="champs">${champs}</div>` : ""}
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
        box.innerHTML = this.standingsTable(sorted, SESS.length - 1);
      };
      document.getElementById("againBtn").onclick = () => {
        for (const p of this.players.values()) this.send(p, { t: "lobby" });
        [...this.players.values()].filter((p) => !p.online).forEach((p) => this.players.delete(p.key));
        this.deck = []; this.lobby();
      };
      document.getElementById("homeBtn").onclick = () => {
        if (!confirm("Tutup room ini? Semua pemain akan terputus.")) return;
        try { this.peer.destroy(); } catch {}
        this.players.clear(); location.href = location.pathname;
      };
    },
  };

  // =========================================================
  //  PLAYER
  // =========================================================
  const Player = {
    peer: null, conn: null, pin: null, name: null, av: null, score: 0, qi: -1, total: 0, stopTimer: null, retry: 0,

    connect(pin, auto = false) {
      this.pin = pin;
      render(`<div class="center"><div class="spinner"></div><p>Mencari room ${esc(pin)}…</p></div>`);
      try { this.peer && this.peer.destroy(); } catch {}
      const peer = new RoomPeer(); this.peer = peer;
      let done = false;
      const fail = (msg) => {
        if (done) return; done = true; clearTimeout(timer);
        try { peer.destroy(); } catch {}
        this._netRetry = false; toast(msg, 3500); home(pin);
      };
      const timer = setTimeout(() => fail("Room tidak ditemukan / koneksi lambat. Cek PIN lalu coba lagi."), 45000);
      peer.on("error", (err) => {
        if (err.type === "peer-unavailable") fail("PIN tidak ditemukan 🤔 Pastikan PIN benar & host masih membuka room.");
        else if (err.type === "network") {
          // Jaringan HP kadang sempat putus sebentar: coba sekali lagi otomatis sebelum menyerah
          if (!this._netRetry) { this._netRetry = true; done = true; clearTimeout(timer); try { peer.destroy(); } catch {} setTimeout(() => this.connect(pin, auto), 1500); return; }
          fail("Tidak bisa terhubung ke server game. Cek internet lalu coba lagi.");
        }
        else if (!this.conn || !this.conn.open) fail("Koneksi gagal. Coba lagi ya.");
      });
      peer.on("searching", () => { const t = document.querySelector("#app .center p"); if (t) t.textContent = `Mencari room ${pin} di server cadangan…`; });
      peer.on("open", () => {
        const conn = peer.connect(PREFIX + pin, { reliable: true }); this.conn = conn;
        conn.on("open", () => { conn.send({ t: "hello" }); });
        conn.on("data", (msg) => {
          if (msg && msg.t === "room") {
            done = true; clearTimeout(timer); this._netRetry = false;
            const saved = keep.get("cq-name-" + pin);
            if (auto && saved) { const s = JSON.parse(saved); this.join(s.name, s.av); }
            else this.nickname();
            return;
          }
          this.onMsg(msg);
        });
        conn.on("close", () => this.lost());
        conn.on("error", () => this.lost());
      });
    },

    lost() {
      if (this._kicked || this._ended) return;
      this.stopTimer && this.stopTimer();
      const saved = keep.get("cq-name-" + this.pin);
      render(`
        <div class="center">
          <div class="big-emoji">📡</div>
          <h2>Koneksi terputus</h2>
          <p>Tenang, skormu masih tersimpan di host.</p>
          <button class="btn white" id="rj">Sambungkan lagi</button>
          <button class="btn ghost" id="hm">Ke beranda</button>
        </div>`);
      document.getElementById("rj").onclick = () => this.connect(this.pin, !!saved);
      document.getElementById("hm").onclick = () => { location.href = location.pathname; };
    },

    // Pembuat karakter: kepala (bentuk, kulit, wajah, rambut), badan (baju, warna, pegangan), karakter unik, latar.
    // edit=true untuk mengubah setelah masuk room. Karakter bereaksi saat diketuk.
    nickname(edit = false) {
      const C = window.CHR;
      let av = C.clean(edit ? this.av : (() => { try { return JSON.parse(keep.get("cq-char")); } catch { return null; } })()) || C.random();
      const lastName = edit ? this.name : (keep.get("cq-lastname") || "");
      let tab = "kepala";
      const TALK = ["Halo! 👋", "Siap juara! 🏆", "Gas terus! 🚀", "Aku keren kan? 😎", "Ayo main! 🎮", "Semangat! 💪"];
      render(`
        <div class="center creator">
          <h1 class="logo" style="font-size:clamp(24px,7vw,34px)">${edit ? "Ubah" : "Buat"} <span class="hl">karaktermu</span></h1>
          <div class="char-stage">
            <div class="char-bubble" id="bub">Ketuk aku! 👋</div>
            <button type="button" class="char-tap" id="pv" aria-label="Ketuk karakter"></button>
            <div class="char-name" id="pvName"></div>
          </div>
          <form class="card char-card" id="nf" autocomplete="off">
            ${edit ? "" : `<b>Nama panggilan</b>
            <input class="input name-input" id="nm" maxlength="15" placeholder="Nama kamu" value="${esc(lastName)}" aria-label="Nama panggilan" />`}
            <div class="ctabs" id="tabs">${[["kepala", "🙂 Kepala"], ["badan", "👕 Badan"], ["unik", "✨ Unik"], ["latar", "🎨 Latar"]].map(([k, t]) => `<button type="button" class="ctab" data-t="${k}">${t}</button>`).join("")}</div>
            <div id="tabBody" class="tab-body"></div>
            <div class="char-actions">
              <button type="button" class="btn outline" id="rnd">🎲 Acak</button>
              <button class="btn" type="submit">${edit ? "Simpan ✓" : "Oke, gas! 🚀"}</button>
            </div>
            ${edit ? `<button type="button" class="btn ghost" id="cancel">Batal</button>` : ""}
          </form>
        </div>`);
      const nm = document.getElementById("nm");
      const pv = document.getElementById("pv"), bub = document.getElementById("bub");
      const say = (t, kind = "wave") => { bub.textContent = t; bub.classList.remove("show"); void bub.offsetWidth; bub.classList.add("show"); react(pv, kind); };
      const sync = () => {
        pv.innerHTML = avHtml(av, "xl");
        document.getElementById("pvName").textContent = (nm ? nm.value.trim() : this.name) || "Nama kamu";
      };
      const mini = (patch, full = false) => `<span class="cmini">${C.svg({ ...av, ...patch }, full)}</span>`;
      const opt = (key, i, label, inner) => `<button type="button" class="copt${av[key] === i ? " on" : ""}" data-k="${key}" data-i="${i}" title="${esc(label)}">${inner}<span>${esc(label)}</span></button>`;
      const sw = (key, colors) => `<div class="cswatches">${colors.map((c, i) => `<button type="button" class="sw${av[key] === i ? " on" : ""}" data-k="${key}" data-i="${i}" style="background:${c}" aria-label="Warna ${i + 1}"></button>`).join("")}</div>`;
      const sec = (title, html) => `<b class="csec">${title}</b>${html}`;
      const TABS = {
        kepala: () => sec("Bentuk kepala", `<div class="copts">${C.P.head.map((h, i) => opt("hd", i, h.n, mini({ hd: i }))).join("")}</div>`)
          + sec("Warna kulit", sw("sk", C.P.skin))
          + sec("Wajah", `<div class="copts">${C.P.face.map((f, i) => opt("fc", i, f.n, mini({ fc: i }))).join("")}</div>`)
          + sec("Rambut / topi", `<div class="copts">${C.P.hair.map((h, i) => opt("hr", i, h.n, mini({ hr: i }))).join("")}</div>`)
          + sec("Warna rambut / topi", sw("hc", C.P.hairc)),
        badan: () => sec("Baju", `<div class="copts">${C.P.outfit.map((o, i) => opt("ot", i, o.n, mini({ ot: i }, true))).join("")}</div>`)
          + sec("Warna baju", sw("oc", C.P.outc))
          + sec("Pegang", `<div class="copts items">${C.P.item.map((it, i) => opt("it", i, it.n, `<span class="cemo">${it.id || "✕"}</span>`)).join("")}</div>`)
          + sec("Punggung (jubah, sayap, jetpack)", `<div class="copts">${C.P.back.map((x, i) => opt("bk", i, x.n, mini({ bk: i }, true))).join("")}</div>`)
          + sec("Warna jubah", sw("kc", C.P.outc)),
        unik: () => [["pahlawan", "🦸 Pahlawan super"], ["cewek", "👩 Perempuan"], ["balok", "🧱 Mainan balok"], ["lain", "✨ Lainnya"]].map(([cat, title]) =>
          sec(title, `<div class="copts presets">${C.PRESETS.map((x, i) => x.cat === cat ? `<button type="button" class="copt preset" data-p="${i}"><span class="cmini">${C.svg(x.a, true)}</span><span>${esc(x.n)}</span></button>` : "").join("")}</div>`)).join("")
          + `<p class="muted" style="margin:6px 0 0">Pilih karakter unik, lalu ubah lagi detailnya di tab Kepala & Badan.</p>`,
        latar: () => sec("Warna latar", sw("b", AV_COLORS)),
      };
      const drawTab = () => {
        document.querySelectorAll("#tabs .ctab").forEach((x) => x.classList.toggle("on", x.dataset.t === tab));
        const body = document.getElementById("tabBody");
        body.innerHTML = TABS[tab]();
        body.querySelectorAll("[data-k]").forEach((x) => x.onclick = () => {
          av = { ...av, [x.dataset.k]: +x.dataset.i }; Sfx.tick(); sync(); drawTab();
          if (x.dataset.k === "fc" || x.dataset.k === "it") react(pv, "wave", 1200);
        });
        body.querySelectorAll("[data-p]").forEach((x) => x.onclick = () => {
          av = { ...C.PRESETS[+x.dataset.p].a }; Sfx.join(); sync(); drawTab(); say(`Aku ${C.PRESETS[+x.dataset.p].n}! ✨`, "happy");
        });
      };
      document.querySelectorAll("#tabs .ctab").forEach((x) => x.onclick = () => { tab = x.dataset.t; Sfx.tick(); drawTab(); });
      sync(); drawTab();
      setTimeout(() => say("Halo! Ketuk aku 👋"), 400);
      pv.onclick = () => { Sfx.join(); say(pick(TALK), pick(["wave", "happy"])); try { navigator.vibrate && navigator.vibrate(30); } catch {} };
      if (nm) { nm.addEventListener("input", sync); if (!lastName) nm.focus(); }
      document.getElementById("rnd").onclick = () => { av = C.random(); Sfx.join(); sync(); drawTab(); say("Gaya baru! 🎲", "happy"); };
      if (edit) document.getElementById("cancel").onclick = () => this.backToWaiting();
      document.getElementById("nf").onsubmit = (e) => {
        e.preventDefault();
        av = cleanAv(av);
        keep.set("cq-char", JSON.stringify(av));
        if (edit) {
          this.av = av;
          try { this.conn.send({ t: "avatar", av }); } catch {}
          keep.set("cq-name-" + this.pin, JSON.stringify({ name: this.name, av: this.av }));
          toast("Karakter diperbarui ✓");
          this.backToWaiting();
          return;
        }
        const name = nm.value.trim();
        if (!name) { toast("Isi nama dulu ya 🙂"); nm.focus(); return; }
        keep.set("cq-lastname", name);
        this.join(name, av);
      };
    },
    join(name, av) {
      this.name = name; this.av = cleanAv(av);
      let tok = keep.get("cq-tok");
      if (!tok) { tok = Math.random().toString(36).slice(2) + Date.now().toString(36); keep.set("cq-tok", tok); }
      try { this.conn.send({ t: "join", name, av: this.av, tok }); } catch { this.lost(); }
    },
    // edit=true: tampilkan tombol "Ubah karakter" (di layar tunggu antar-soal / lobby)
    waiting(title, sub, emoji = "⏳", edit = false) {
      this._wait = [title, sub, emoji, edit];
      if (edit && this.roomOn) return this.roomScreen(title, sub);
      render(`
        <div class="p-top"><span>${avHtml(this.av)} ${esc(this.name || "")}</span><span>PIN ${esc(this.pin)}</span></div>
        <div class="center"><div class="big-emoji">${emoji}</div><h2 style="margin:0">${title}</h2><p>${sub}</p>
          ${edit ? `<button class="btn outline" id="editChar">✏️ Ubah karakter</button>` : ""}</div>
        <div class="p-bottom"><span>${esc(this.name || "")}</span><span class="score-tag">${this.score}</span></div>`);
      if (edit) document.getElementById("editChar").onclick = () => { Sfx.tick(); this.nickname(true); };
      const big = document.querySelector(".big-emoji .avt");
      if (big) { setTimeout(() => react(big, "wave", 2000), 200); big.onclick = () => { Sfx.join(); react(big, pick(["wave", "happy"])); }; }
    },
    // Ruang tunggu interaktif di HP: tap lantai = jalan, tap teman = sapa, tombol emote
    roomScreen(title, sub) {
      const me = (this.name || "").trim().toLowerCase();
      render(`
        <div class="p-top"><span>${avHtml(this.av)} ${esc(this.name || "")}</span><span>PIN ${esc(this.pin)}</span></div>
        <div class="p-room" id="pWait">
          <div class="room-title"><b>${title}</b><small>${sub}</small></div>
          ${Room.html("phone")}
          <div class="emotes">${EMOTES.map((e, i) => `<button class="emo" data-e="${i}">${e}</button>`).join("")}</div>
          <div class="ratk"><button class="btn ratk-b hit" data-a="hit">👊 Pukul sekitar</button><button class="btn ratk-b kick" data-a="kick">🦵 Tendang sekitar</button></div>
          <div class="emotes dances"><b>Emote:</b>${DANCES.map(([k, t]) => `<button class="emo dnc" data-d="${k}">${t}</button>`).join("")}</div>
          <form class="rchat" id="rchat" autocomplete="off"><input id="rcIn" maxlength="60" placeholder="💬 Ketik pesan untuk semua…" enterkeyhint="send"><button class="btn green" type="submit">Kirim</button></form>
          <div class="rlog" id="rlog"></div>
          <button class="btn outline" id="editChar">✏️ Ubah karakter</button>
        </div>
        <div class="p-bottom"><span>${esc(this.name || "")}</span><span class="score-tag">${this.score}</span></div>`);
      document.getElementById("editChar").onclick = () => { Sfx.tick(); this.nickname(true); };
      const send = (m) => { try { this.conn && this.conn.open && this.conn.send(m); } catch {} };
      Room.mount(document.getElementById("room"), me, {
        onTap: (x, y) => {
          const now = Date.now(); if (now - (this._wT || 0) < 150) return; this._wT = now;
          Room.walk(me, x, y); send({ t: "walk", x: Math.round(x), y: Math.round(y) });
        },
        onPoke: (k) => this.roomActMenu(k, (a) => {
          const now = Date.now(); if (now - (this._pT || 0) < 1000) return; this._pT = now;
          Sfx.join(); Room.poke(me, k, a); send({ t: "poke", to: k, a });
        }),
      });
      document.getElementById("rchat").onsubmit = (ev) => {
        ev.preventDefault(); const inp = document.getElementById("rcIn"), x = cleanChat(inp.value);
        const now = Date.now(); if (!x || now - (this._cT || 0) < 1200) return; this._cT = now;
        inp.value = ""; Sfx.tick(); Room.chat(me, x); send({ t: "chat", x });
      };
      document.querySelectorAll(".emo").forEach((b) => b.onclick = () => {
        const now = Date.now(); if (now - (this._eT || 0) < 1000) return; this._eT = now;
        Sfx.tick(); Room.say(me, EMOTES[+b.dataset.e]); send({ t: "emote", e: +b.dataset.e });
      });
      document.querySelectorAll(".ratk-b").forEach((b) => b.onclick = () => {
        const now = Date.now(); if (now - (this._aT || 0) < 1100) return; this._aT = now;
        Sfx.tick(); Room.swing(me, b.dataset.a); send({ t: "aoe", a: b.dataset.a });
        b.classList.add("cd"); setTimeout(() => b.classList.remove("cd"), 1100);
      });
      document.querySelectorAll(".dnc").forEach((b) => b.onclick = () => {
        const now = Date.now(); if (now - (this._dT || 0) < 1500) return; this._dT = now;
        Sfx.tick(); Room.dance(me, b.dataset.d); send({ t: "dance", d: b.dataset.d });
      });
    },
    // Menu saat mengetuk teman di ruang tunggu: sapa / pukul / tos
    roomActMenu(k, go) {
      const box = document.getElementById("room"), e = Room.el(k); if (!box || !e) return;
      box.querySelectorAll(".rmenu").forEach((m) => m.remove());
      const m = document.createElement("div"); m.className = "rmenu";
      m.style.left = e.style.left; m.style.top = e.style.top;
      const lx = parseFloat(e.style.left) || 50; m.style.setProperty("--mx", lx > 62 ? "-92%" : lx < 38 ? "-8%" : "-50%");
      m.innerHTML = Object.entries(ROOM_ACTS).map(([a, t]) => `<button data-a="${a}">${t}</button>`).join("");
      box.appendChild(m);
      m.onclick = (ev) => { ev.stopPropagation(); const b = ev.target.closest("button"); m.remove(); if (b) go(b.dataset.a); };
      setTimeout(() => m.isConnected && m.remove(), 4000);
    },
    // Bilah hitung mundur "waktu pakai skill" sebelum soal berikutnya otomatis dimulai
    autoBar(msg) {
      let el = document.getElementById("autoBar");
      clearInterval(this._abId);
      if (!msg || (!msg.s && !msg.paused)) { if (el) el.remove(); return; }
      if (!el) { el = document.createElement("div"); el.id = "autoBar"; el.className = "auto-bar"; document.body.appendChild(el); }
      if (msg.paused) { el.innerHTML = `⏸ Host menjeda — masih bisa pakai skill`; return; }
      const end = Date.now() + msg.s * 1000, tot = msg.s;
      const tick = () => {
        const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        el.innerHTML = `<span>⚡ Waktu pakai skill <b>${left}</b> dtk · lalu soal berikutnya</span><i style="width:${(left / tot) * 100}%"></i>`;
        if (left <= 0) { clearInterval(this._abId); setTimeout(() => el.isConnected && el.remove(), 800); }
      };
      tick(); this._abId = setInterval(tick, 250);
    },
    roomOnMsg(msg) {
      const me = (this.name || "").trim().toLowerCase();
      if (msg.t === "rroster") {
        Room.roster(msg.list);
        if (this.roomOn && !document.getElementById("room") && document.getElementById("pWait") == null && this._wait && this._wait[3] && document.querySelector(".big-emoji")) this.backToWaiting();
      } else if (msg.t === "rw") { if (msg.k !== me) Room.walk(msg.k, msg.x, msg.y); }
      else if (msg.t === "re") { if (msg.k !== me && EMOTES[msg.e]) Room.say(msg.k, EMOTES[msg.e]); }
      else if (msg.t === "rs") {
        const to = Array.isArray(msg.to) ? msg.to : [], kick = msg.a === "kick";
        if (msg.k !== me) Room.swing(msg.k, msg.a);
        to.forEach((t) => Room.hitBy(msg.k, t, msg.a));
        if (msg.k === me) toast(to.length ? `${kick ? "🦵" : "👊"} Kena ${to.length} orang! 💥` : "💨 Meleset! Tidak ada yang di dekatmu — dekati teman dulu.");
        else if (to.includes(me)) {
          const n = (Room.state.get(msg.k) || {}).n || "Teman";
          Sfx.wrong(); try { navigator.vibrate && navigator.vibrate(kick ? [200, 60, 200] : [120, 60, 120]); } catch {}
          toast(kick ? `🦵 ${n} menendangmu sampai terpental! Balas?` : `👊 ${n} memukulmu sampai terpental! Balas?`);
        }
      }
      else if (msg.t === "rd") { if (msg.k !== me) Room.dance(msg.k, msg.d); }
      else if (msg.t === "rc") { if (msg.k !== me) Room.chat(msg.k, cleanChat(msg.x)); }
      else if (msg.t === "rp") {
        if (msg.k === me) return;
        const a = ROOM_ACTS[msg.a] ? msg.a : "wave";
        Room.poke(msg.k, msg.to, a);
        if (msg.to === me) {
          const n = (Room.state.get(msg.k) || {}).n || "Teman";
          if (a === "hit" || a === "kick") { Sfx.wrong(); try { navigator.vibrate && navigator.vibrate(a === "kick" ? [200, 60, 200] : [120, 60, 120]); } catch {} toast(a === "kick" ? `🦵 ${n} menendangmu sampai terpental! Balas?` : `👊 ${n} memukulmu sampai terpental! Balas?`); }
          else { Sfx.join(); toast(a === "five" ? `🙌 ${n} mengajakmu tos!` : `👋 ${n} menyapamu!`); }
        }
      }
    },
    backToWaiting() {
      const w = this._wait || ["Kamu sudah masuk! 🎉", "Tunggu host memulai game.", "✅", true];
      if (w[3]) w[2] = avHtml(this.av, "xl");
      this.waiting(...w);
    },

    onMsg(msg) {
      if (!msg || typeof msg !== "object") return;
      if (msg.t === "mc") { this.mcRecv(msg); return; }
      if (msg.t === "gpause") { this.gPause(msg); return; }
      if (/^r(roster|w|e|p|c|d|s|th|it|g|fx|v)$/.test(msg.t)) { this.roomOnMsg(msg); return; }
      if (msg.t === "autonext") { this.autoBar(msg); return; }
      if (msg.t === "sqteams") { if (this.sqTeamsMsg) this.sqTeamsMsg(msg); return; }
      if (msg.t === "skhist") { this.skHistUpd(msg.h); return; }
      if (msg.t === "getready" || msg.t === "lobby") this.skHistUpd([]);
      if (msg.t === "getready") this.gameMode = msg.mode || "";
      if (["question", "clue", "getready", "session", "end", "lobby", "mintro"].includes(msg.t)) this.autoBar(null);
      if (msg.t === "joined" && msg.ok) this.roomOn = !msg.started;
      else if (msg.t === "lobby") this.roomOn = true;
      else if (!["avatarOk", "ack", "kisi", "recap", "wboard"].includes(msg.t)) this.roomOn = false;
      const song = { joined: "lobby", lobby: "lobby", getready: "quiz", session: "quiz", question: "quiz", clue: "quiz", end: "end" }[msg.t];
      if (song && !(msg.t === "joined" && !msg.ok)) { Music.gain = .55; Music.start(song); }
      if (Array.isArray(msg.rows) || Array.isArray(msg.board)) { this.lbRows = msg.rows || msg.board; this.lbQ = msg.qn ? `Soal ${msg.qn}/${msg.per || msg.nq || "?"}` : ""; }
      if (msg.t === "joined" && msg.ok) this.lbFab();
      if (msg.t === "lobby") this.lbRows = null;
      if (this.mOnMsg && this.mOnMsg(msg)) { this.afterMsg(msg); return; }
      this.onMsgCore(msg); this.afterMsg(msg);
    },
    afterMsg(msg) {
      if (msg.t === "question" && document.querySelector(".p-q, .p-top")) {
        setQbg(msg.qi);
        if (!document.querySelector(".qno")) {
          const n = msg.qs != null ? msg.qs + 1 : msg.qi + 1, tot = msg.per || msg.total;
          const row = `<div class="qno-row">${qnoHtml(n, tot)}${memeHtml(msg.q, "sm")}</div>`;
          const q = document.querySelector(".p-q"), top = document.querySelector(".p-top");
          if (q) q.insertAdjacentHTML("beforebegin", row); else if (top) top.insertAdjacentHTML("afterend", row);
        }
      }
      const fab = document.getElementById("lbFab");
      if (fab) { fab.classList.toggle("has", !!(this.lbRows && this.lbRows.length)); if (msg.t === "question" || msg.t === "clue") fab.classList.add("qhide"); else if (["result", "mresult", "board", "mboard", "sessionEnd", "end", "lobby", "ack"].includes(msg.t)) fab.classList.remove("qhide"); }
    },
    // Tombol 🏆 melayang: peserta bisa membuka papan peringkat kapan saja
    lbFab() {
      if (document.getElementById("lbFab")) return;
      const b = document.createElement("button"); b.id = "lbFab"; b.className = "lb-fab"; b.innerHTML = "🏆<small>Peringkat</small>";
      b.onclick = () => this.lbOpen(); document.body.appendChild(b);
      const c = document.createElement("button"); c.id = "mcFab"; c.className = "mc-fab"; c.innerHTML = "💬<small>Chat</small>";
      c.onclick = () => this.mcOpen(); document.body.appendChild(c);
    },
    // Emote & komentar saat balapan peta (dikirim lewat host ke semua)
    mcOpen() {
      Sfx.tick();
      document.getElementById("picker")?.remove();
      const ov = document.createElement("div"); ov.className = "picker"; ov.id = "picker";
      ov.innerHTML = `<div class="picker-card"><h3>💬 Kirim emote / komentar</h3>
        <div class="emotes">${MAP_EMOTES.map((e, i) => `<button class="emo" data-e="${i}">${e}</button>`).join("")}</div>
        <form class="rchat" id="mcForm" autocomplete="off"><input id="mcIn" maxlength="60" placeholder="Tulis komentar…" enterkeyhint="send"><button class="btn green" type="submit">Kirim</button></form>
        <div class="rlog" id="mcLog">${(this.mcLog || []).map((m) => `<div class="rl${m.n === this.name ? " me" : ""}"><b>${esc(m.n)}</b> ${esc(m.x)}</div>`).join("")}</div>
        <button class="btn ghost" id="mcClose">Tutup</button></div>`;
      document.body.appendChild(ov);
      const close = () => ov.remove();
      ov.onclick = (e) => { if (e.target === ov) close(); };
      document.getElementById("mcClose").onclick = close;
      const send = (x) => {
        const now = Date.now(); if (!x || now - (this._mcT || 0) < 1500) { toast("Tunggu sebentar ya…"); return; } this._mcT = now;
        try { this.conn && this.conn.send({ t: "mchat", x }); } catch {}
        Sfx.tick(); close();
      };
      ov.querySelectorAll(".emo").forEach((b) => b.onclick = () => send(MAP_EMOTES[+b.dataset.e]));
      document.getElementById("mcForm").onsubmit = (ev) => { ev.preventDefault(); send(cleanChat(document.getElementById("mcIn").value)); };
      const lg = document.getElementById("mcLog"); lg.scrollTop = lg.scrollHeight;
    },
    gPause(m) {
      PAUSE.on = !!m.on; if (m.on) PAUSE.since = Date.now();
      let ov = document.getElementById("dcWait");
      if (!m.on) { if (ov) ov.remove(); toast("▶ Permainan dilanjutkan"); return; }
      if (!ov) { ov = document.createElement("div"); ov.id = "dcWait"; ov.className = "dc-wait"; document.body.appendChild(ov); }
      ov.innerHTML = `<div class="dc-card"><div class="dc-ico">📶</div><h2>Permainan dijeda</h2>${this.pin ? `<div class="dc-pin">PIN ROOM <b>${esc(String(this.pin).replace(/(\d{3})(?=\d)/, "$1 "))}</b></div>` : ""}<p>Menunggu <b>${(m.names || []).map(esc).join(", ")}</b> tersambung kembali… Timer ikut berhenti, tenang saja.</p></div>`;
    },
    mcRecv(m) {
      const x = cleanChat(m.x); if (!x) return;
      this.mcLog = [...(this.mcLog || []), { n: m.n, x }].slice(-20);
      const lg = document.getElementById("mcLog");
      if (lg) { lg.insertAdjacentHTML("beforeend", `<div class="rl${m.n === this.name ? " me" : ""}"><b>${esc(m.n)}</b> ${esc(x)}</div>`); lg.scrollTop = lg.scrollHeight; }
      mcBubble(m.n, m.av, x, m.n === this.name);
    },
    skHistUpd(h) {
      const prev = (this.skHist || []).length;
      this.skHist = Array.isArray(h) ? h : [];
      const mine = (e) => e.n === this.name;
      const fresh = this.skHist.slice(0, Math.max(0, this.skHist.length - prev)).filter((e) => !mine(e)).length;
      this.skUnseen = this.skHist.length ? (this.skUnseen || 0) + fresh : 0;
      const ah = document.getElementById("atkHist"); if (ah && this.mAtkHtml) ah.outerHTML = this.mAtkHtml();
      if (document.getElementById("skList")) { this.skUnseen = 0; document.getElementById("skList").innerHTML = this.skHistHtml(); }
      const f = document.getElementById("lbFab");
      if (f) { let d = f.querySelector(".fab-dot"); if (!d) { d = document.createElement("i"); d.className = "fab-dot"; f.appendChild(d); } d.textContent = this.skUnseen > 9 ? "9+" : this.skUnseen; d.hidden = !this.skUnseen; }
    },
    skHistHtml() {
      const h = this.skHist || [];
      if (!h.length) return `<p class="muted" style="text-align:center">Belum ada yang memakai skill. Riwayatnya akan muncul di sini 🕵️</p>`;
      return h.map((e) => {
        const me = e.n === this.name, toMe = e.to === this.name;
        return `<div class="skh${me ? " me" : ""}${toMe ? " tome" : ""}"><span class="skh-i">${e.i}</span><span class="skh-t"><b>${avHtml(e.av)} ${esc(e.n)}${me ? " (kamu)" : ""}</b> pakai <b>${esc(e.s)}</b>${e.to ? ` ➜ ${toMe ? "<u>kamu</u>" : esc(e.to)}` : ""}${e.b ? " · 🛡️ ditahan" : ""}<small>${esc(e.x || "")}</small></span><span class="skh-q">Soal ${e.q}</span></div>`;
      }).join("");
    },
    lbOpen(tab) {
      const rows = this.lbRows || [];
      const old = document.getElementById("lbSheet"); if (old) { old.remove(); if (!tab) return; }
      if (!tab) tab = this.skUnseen && !rows.length ? "sk" : "lb";
      const ov = document.createElement("div"); ov.className = "picker"; ov.id = "lbSheet";
      const isMap = rows.length && rows[0].pos != null && rows[0].sc == null;
      const list = !rows.length ? `<p class="muted" style="text-align:center">Peringkat muncul setelah soal pertama selesai 😉</p>`
        : isMap ? `<div class="lb">${rows.map((r, i) => `<div class="lb-row${r.n === this.name ? " me" : ""}"><span class="lb-rank">${i + 1}</span><span class="lb-name">${avHtml(r.av)} ${esc(r.n)}${r.n === this.name ? " · kamu" : ""}</span><span class="mv same">${r.sh ? "🛡️" : ""}${r.fz ? "❄️" : ""}</span><span class="lb-right"><span class="lb-score">${r.pos}</span><small class="lb-gap">petak</small></span></div>`).join("")}</div>`
        : boardHtml(rows);
      const hasSk = (this.skHist || []).length || this.gameMode === "map" || this.wInv !== undefined;
      if (tab === "sk") this.skUnseen = 0;
      const unseen = this.skUnseen || 0;
      ov.innerHTML = `<div class="picker-card">${hasSk ? `<div class="lbtabs"><button class="lbtab${tab === "lb" ? " on" : ""}" data-t="lb">🏆 Peringkat</button><button class="lbtab${tab === "sk" ? " on" : ""}" data-t="sk">📜 Riwayat skill${unseen ? ` <i class="fab-dot">${unseen}</i>` : ""}</button></div>` : ""}
        ${tab === "sk" ? `<h3>📜 Riwayat Skill <small>siapa memakai apa ke siapa</small></h3><div class="skhist" id="skList">${this.skHistHtml()}</div>` : `<h3>🏆 Papan Peringkat ${this.lbQ ? `<small>${esc(this.lbQ)}</small>` : ""}</h3>${list}`}
        <button class="btn ghost" id="lbClose">Tutup</button></div>`;
      document.body.appendChild(ov); Sfx.tick();
      if (tab === "sk") this.skHistUpd(this.skHist);
      ov.querySelectorAll(".lbtab").forEach((b) => b.onclick = () => this.lbOpen(b.dataset.t));
      ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
      document.getElementById("lbClose").onclick = () => ov.remove();
    },
    onMsgCore(msg) {
      switch (msg.t) {
        case "joined":
          if (!msg.ok) { toast(msg.err || "Gagal masuk"); this.nickname(); return; }
          this.name = msg.name; this.av = cleanAv(msg.av); this.score = msg.score || 0;
          keep.set("cq-name-" + this.pin, JSON.stringify({ name: this.name, av: this.av }));
          Sfx.join();
          if (msg.rejoin) toast(`Selamat datang kembali, ${this.name}! Skormu tersimpan: ${this.score} 🎉`, 4000);
          this.waiting(msg.rejoin ? "Kamu kembali! 🔄" : "Kamu sudah masuk! 🎉", msg.started ? `Game sedang berjalan${msg.rejoin ? ` · skormu ${this.score}` : ""}, tunggu soal berikutnya…` : "Lihat karaktermu di layar host 👀<br>Tunggu host memulai game.", avHtml(this.av, "xl"), true);
          break;
        case "getready":
          this.total = msg.total; this.score = 0;
          this.waiting("Siap-siap!", `${msg.sessions || SESS.length} sesi × ${msg.per || "?"} soal, tiap sesi ada juara 1-2-3 🏆<br>${(msg.list || SESS).map((x, i) => `${i + 1}. ${x.emoji} ${x.name}`).join(" · ")}`, "🚀");
          Sfx.go(); break;
        case "session": {
          if (msg.prize) {
            this.score = 0; this.spectator = !!msg.alreadyWon;
            this.waiting(`Sesi ${msg.s + 1}: ${esc(msg.name)}`, `${msg.per} soal · Juara 1 sesi ini dapat <b>${esc(msg.prize)}</b><br>${msg.alreadyWon ? "Kamu sudah menang 🏆 — sekarang jadi <b>penonton</b>. Tonton soalnya & pelajari penjelasannya ya 👀" : "Jawab cepat & benar untuk jadi pemenang! ⚡"}`, msg.alreadyWon ? "👀" : msg.emoji || "🎮", !msg.alreadyWon);
            Sfx.go(); break;
          }
          const info = msg.rank
            ? msg.rank === 1 ? `Kamu memimpin! 👑 Pertahankan posisimu.` : `Kamu di peringkat <b>#${msg.rank}</b>, ${msg.gapLead} poin di belakang pemimpin. Kejar! 🏃`
            : "Jawab cepat & benar untuk modal poin awal!";
          this.waiting(`Sesi ${msg.s + 1}: ${esc(msg.name)}`, `Poin ×${msg.mult} · ${msg.per} soal<br>${info}`, msg.emoji || "🎮", true);
          Sfx.go(); break;
        }
        case "sessionEnd": this.sessionEnd(msg); break;
        case "board": this.board(msg); break;
        case "question": this.question(msg); break;
        case "ack": this.waiting("Jawaban terkirim!", "Semoga benar… 🤞", pick(["🤞", "🙏", "😬", "🤔"])); break;
        case "result": this.result(msg); break;
        case "end": this.end(msg); break;
        case "lobby": this._ended = false; this.score = 0; this.waiting("Main lagi! 🔁", "Tunggu host memulai game baru.", avHtml(this.av, "xl"), true); break;
        case "avatarOk": this.av = cleanAv(msg.av); break;
        case "kicked":
          this._kicked = true; document.getElementById("lbFab")?.remove(); keep.del("cq-name-" + this.pin);
          render(`<div class="center"><div class="big-emoji">👋</div><h2>Kamu dikeluarkan dari room</h2><button class="btn white" onclick="location.href=location.pathname">Ke beranda</button></div>`);
          break;
      }
    },
    question(m) {
      this.qi = m.qi;
      this.spectator = !!m.spectator;
      if (m.spectator) {
        render(`
          <div class="p-top"><span>Sesi ${m.s + 1} · ${m.qs + 1}/${m.per} · 👀 Penonton</span><span id="pt">${(m.read || 0) > 0 ? `📖 ${m.read}` : `⏱ ${m.left}`}</span></div>
          <div class="p-q">${esc(m.q)}</div>
          ${m.img && window.seoImg ? `<div class="p-img">${window.seoImg(m.img)}</div>` : ""}
          <div class="readbar spect">🏆 Kamu sudah menang — mode penonton. Tebak dalam hati, jawabannya muncul nanti!</div>
          ${answerButtons({ a: m.a }, { cls: "p-answers locked" })}
          <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name)}</span><span class="score-tag">🏆</span></div>`);
        this.stopTimer && this.stopTimer();
        this.stopTimer = readThenCountdown(m.read || 0, m.left, (r) => { const el = document.getElementById("pt"); if (el) el.textContent = r > 0 ? `📖 ${r}` : `⏱ ${m.left}`; },
          (l) => { const el = document.getElementById("pt"); if (el) el.textContent = `⏱ ${l}`; }, () => {});
        return;
      }
      if (this.qHook && this.qHook(m)) return;
      const reading = (m.read || 0) > 0;
      render(`
        <div class="p-top"><span>${m.s != null ? `Sesi ${m.s + 1} · ${m.qs + 1}/${m.per} <span class="mult-tag">×${m.mult}</span>` : `${m.qi + 1} / ${m.total}`}</span><span id="pt">${reading ? `📖 ${m.read}` : `⏱ ${m.left}`}</span></div>
        <div class="p-q">${esc(m.q)}</div>
        ${m.img && window.seoImg ? `<div class="p-img">${window.seoImg(m.img)}</div>` : ""}
        ${reading ? `<div class="readbar" id="readbar">📖 Baca soalnya dulu… jawab dalam <b id="rb">${m.read}</b></div>` : ""}
        ${answerButtons({ a: m.a }, { clickable: true, cls: "p-answers" + (reading ? " locked" : "") })}
        <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name)}</span><span class="score-tag">${this.score}</span></div>`);
      let sent = false, locked = reading;
      document.querySelectorAll(".p-answers .ans").forEach((b) => b.onclick = () => {
        if (sent || locked) return; sent = true;
        try { navigator.vibrate && navigator.vibrate(40); } catch {}
        Sfx.tick();
        this.conn.send({ t: "answer", qi: m.qi, choice: +b.dataset.i });
        b.classList.add("picked"); document.querySelectorAll(".p-answers .ans").forEach((x) => { if (x !== b) x.classList.add("dim"); });
      });
      this.stopTimer && this.stopTimer();
      this.stopTimer = readThenCountdown(m.read || 0, m.left, (r) => {
        const el = document.getElementById("pt"), rb = document.getElementById("rb");
        if (r > 0) { if (el) el.textContent = `📖 ${r}`; if (rb) rb.textContent = r; return; }
        locked = false; const bar = document.getElementById("readbar"); if (bar) { bar.classList.add("go"); bar.innerHTML = "✍️ Ayo jawab sekarang!"; }
        const box = document.querySelector(".p-answers"); if (box) box.classList.remove("locked");
        if (el) el.textContent = `⏱ ${m.left}`; Sfx.go(); try { navigator.vibrate && navigator.vibrate(30); } catch {}
      }, (l) => { const el = document.getElementById("pt"); if (el) el.textContent = `⏱ ${l}`; }, () => {
        if (!sent) this.waiting("Waktu habis! ⌛", "Tunggu hasilnya…", "⌛");
      });
      if (this.qAfter) this.qAfter(m);
    },
    result(m) {
      this.stopTimer && this.stopTimer();
      if (this.spectator) {
        render(`
          <div class="p-top"><span>${avHtml(this.av)} ${esc(this.name)}</span><span>👀 Penonton</span></div>
          <div class="center" style="justify-content:flex-start;padding-top:20px;gap:10px">
            <div class="res-char">${avHtml(this.av, "xl")}<span class="res-badge">🏆</span></div>
            <div class="title-pill" style="font-size:20px">Mode penonton</div>
          </div>
          ${explainHtml(m.right, m.exp || "", "phone")}
          <div class="p-bottom"><span>${esc(this.name)}</span><span class="score-tag">🏆</span></div>`);
        return;
      }
      this.score = m.score;
      const ok = m.correct;
      const sub = m.frozen ? "Kamu tidak bisa menjawab soal ini." : !m.answered ? "Kamu tidak menjawab 😴" : ok ? pick(CHEERS_OK) : pick(CHEERS_BAD);
      render(`
        <div class="p-top"><span>${avHtml(this.av)} ${esc(this.name)}</span><span>PIN ${esc(this.pin)}</span></div>
        <div class="result-screen ${ok ? "ok" : "bad"}">
          <div class="res-char">${avHtml(this.av, "xl " + (ok ? "happy" : "sad"))}<span class="res-badge">${ok ? "✅" : "❌"}</span></div>
          <h2 class="result-title">${ok ? "Benar!" : m.frozen ? "Writer's Block 🧱" : m.answered ? "Salah" : "Waktu habis"}</h2>
          <div>${sub}</div>
          ${ok ? `<div class="points-pill">+${m.gained}${m.mult > 1 ? ` <small>(×${m.mult})</small>` : ""}</div>` : ""}
          ${m.streak >= 2 ? `<div>🔥 Beruntun ${m.streak}x!</div>` : ""}
          <div style="font-size:20px">Kamu di peringkat <b>#${m.rank}</b>${m.total ? ` dari ${m.total}` : ""}</div>
          ${m.move > 0 ? `<div class="mv-pill up">▲ Naik ${m.move} peringkat!</div>` : m.move < 0 ? `<div class="mv-pill down">▼ Turun ${-m.move} peringkat</div>` : ""}
          ${m.behind ? `<div>${m.behind.gap === 0 ? `Seri dengan ${esc(m.behind.name)}!` : `${m.behind.gap} poin lagi untuk menyalip ${esc(m.behind.name)} 🏃`}</div>`
            : m.rank === 1 ? `<div>👑 Kamu memimpin!${m.chaser ? ` ${esc(m.chaser.name)} mengejar, selisih ${m.chaser.gap} poin` : ""}</div>` : ""}
        </div>
        ${explainHtml(m.right, m.exp || "", "phone")}
        ${whoHtml(m.who, this.name, "phone")}
        ${m.board ? `<div class="p-board"><h3>Peringkat${m.s != null ? ` <small>Sesi ${m.s + 1} · Soal ${m.qn}/${m.per}</small>` : ""}</h3>${boardHtml(m.board)}</div>` : ""}
        <div class="p-bottom"><span>${esc(this.name)}</span><span class="score-tag">${this.score}</span></div>`);
      ok ? Sfx.correct() : Sfx.wrong();
      if (this.rHook) this.rHook(m);
      try { navigator.vibrate && navigator.vibrate(ok ? [60, 40, 60] : 300); } catch {}
    },
    end(m) {
      this._ended = true; this.score = m.score;
      if (m.prize) {
        const won = m.wonSession != null;
        render(`
          <div class="center">
            <div class="big-emoji">${won ? "🏆" : "🙌"}</div>
            <div class="title-pill">${won ? `Pemenang Sesi ${m.wonSession + 1}` : "Game selesai"}</div>
            <h2 style="margin:0">${won ? `Selamat! Kamu dapat ${esc(m.prize)} 🎉` : "Terima kasih sudah ikut main!"}</h2>
            ${won ? `<div class="prize-tag">${esc(m.wonTopic || "")} · ${esc(m.prize)}</div>` : ""}
            <div class="points-pill">${m.score} poin</div>
            <p class="foot">Lihat daftar pemenang di layar host 👀</p>
          </div>`);
        if (won) { Sfx.fanfare(); confetti(); }
        return;
      }
      const medal = ["🥇", "🥈", "🥉"][m.rank - 1];
      const msg = m.rank === 1 ? "JUARA 1! Kamu master Cerebrum! 👑" : m.rank <= 3 ? "Naik podium! Keren! 🎉" : m.rank <= 5 ? "Masuk 5 besar, mantap! 💪" : "Terima kasih sudah main! 🙌";
      render(`
        <div class="center">
          <div class="big-emoji">${medal || "🏁"}</div>
          <div class="title-pill">Peringkat #${m.rank} dari ${m.total}</div>
          <h2 style="margin:0">${msg}</h2>
          <div class="points-pill">${m.score} poin</div>
          ${Array.isArray(m.sess) ? `<div class="mini-top">${m.sess.map((v, i) => `<span>Sesi ${i + 1}: <b>${v}</b></span>`).join("")}</div>` : ""}
          <p class="foot">Lihat podium di layar host 👀</p>
        </div>`);
      if (m.rank <= 3) { Sfx.fanfare(); confetti(); }
    },
    board(m) {
      this.stopTimer && this.stopTimer();
      this.score = m.score;
      render(`
        <div class="p-top"><span>Sesi ${m.s + 1} · Soal ${m.qn}/${m.per}${this.spectator ? "" : ` <span class="mult-tag">×${m.mult}</span>`}</span><span>${this.spectator ? "👀 Penonton" : `#${m.rank} dari ${m.total}`}</span></div>
        <div class="p-board">
          <div class="title-pill" style="font-size:22px;align-self:center">Papan Peringkat</div>
          ${boardHtml(m.rows)}
          <p class="foot" style="text-align:center;margin:6px auto 0">Lihat layar host · soal berikutnya segera 🏃</p>
        </div>
        <div class="p-bottom"><span>${avHtml(this.av)} ${esc(this.name || "")}</span><span class="score-tag">${this.score}</span></div>`);
      if (this.bHook) this.bHook(m);
    },
    sessionEnd(m) {
      this.stopTimer && this.stopTimer();
      this.score = m.score;
      if (m.prize) {
        render(`
          <div class="p-top"><span>${avHtml(this.av)} ${esc(this.name)}</span><span>PIN ${esc(this.pin)}</span></div>
          <div class="center">
            <div class="big-emoji">${m.iWon ? "🏆" : m.emoji || "🏁"}</div>
            <div class="title-pill">Sesi ${m.s + 1} · ${esc(m.topic || "")} selesai</div>
            ${m.iWon ? `<h2 style="margin:0">Kamu pemenang Sesi ${m.s + 1}! 🎉</h2><div class="prize-tag">${esc(m.prize)}</div>`
              : m.winner ? `<div style="font-size:18px">Pemenang sesi ini: <b>${esc(m.winner)}</b> — ${esc(m.prize)}</div>` : `<div>Belum ada pemenang di sesi ini.</div>`}
            <div class="points-pill">+${m.sessPts} poin di sesi ini</div>
            <div style="opacity:.9">Peringkatmu di sesi ini: #${m.sessRank} dari ${m.total}</div>
            ${m.alreadyWon ? `<p class="foot">Kamu sudah menang di sesi sebelumnya, jadi tidak bisa menang lagi — tetap seru ikut main! 😉</p>` : ""}
            ${m.next ? `<p class="foot">Berikutnya Sesi ${m.s + 2}: ${m.next.emoji || ""} ${esc(m.next.name)}${m.iWon || m.alreadyWon ? "" : " — masih ada kesempatan menang!"}</p>` : `<p class="foot">Semua sesi selesai! Lihat daftar pemenang di layar host 👀</p>`}
          </div>
          <div class="p-bottom"><span>${esc(this.name)}</span><span class="score-tag">${this.score}</span></div>`);
        if (m.iWon) { Sfx.fanfare(); confetti(3500); } else Sfx.gong();
        return;
      }
      const won = m.podium >= 1 && m.podium <= 3;
      render(`
        <div class="p-top"><span>${avHtml(this.av)} ${esc(this.name)}</span><span>PIN ${esc(this.pin)}</span></div>
        <div class="center">
          <div class="big-emoji">${won ? MEDALS[m.podium - 1] : m.emoji || "🏁"}</div>
          <div class="title-pill">Sesi ${m.s + 1} · ${esc(m.topic || "")} selesai</div>
          ${won ? `<h2 style="margin:0">Juara ${m.podium} Sesi ${esc(m.topic || "")}! 🎉</h2>` : `<div style="opacity:.9">Peringkatmu di sesi ini: #${m.sessRank}</div>`}
          <div class="points-pill">+${m.sessPts} poin di sesi ini</div>
          ${m.winners && m.winners.length ? `<div class="mini-top">${m.winners.map((w, i) => `<span>${MEDALS[i]} ${esc(w)}</span>`).join("")}</div>` : ""}
          <div style="font-size:18px">Klasemen umum: <b>#${m.rank}</b> dari ${m.total}</div>
          ${m.next ? `<p class="foot">Berikutnya Sesi ${m.s + 2}: ${m.next.emoji || ""} ${esc(m.next.name)} — soal baru, poin ×${m.next.mult} 🏃</p>` : `<p class="foot">Semua sesi selesai! Tunggu pengumuman juara umum 🥁</p>`}
        </div>
        <div class="p-bottom"><span>${esc(this.name)}</span><span class="score-tag">${this.score}</span></div>`);
      if (won) { Sfx.fanfare(); confetti(2500); } else Sfx.gong();
    },

  };

  // =========================================================
  //  SOLO (latihan sendiri, tanpa PIN)
  // =========================================================
  const Solo = {
    setup() { settingsCard("Main <span class=\"hl\">Solo</span>", "Mulai →", (n, t) => this.start(n, t)); },
    start(n, t) {
      Music.gain = 1; Music.start("quiz"); this.deck = buildDeck(n); this.time = t; this.qi = -1; this.score = 0; this.streak = 0; this.right = 0;
      this.next();
    },
    next() {
      this.qi++;
      if (this.qi >= this.deck.length) return this.finish();
      const q = this.deck[this.qi]; let start = Date.now() + READ_SECS * 1000; let done = false, locked = true;
      render(`
        <div class="q-head">${esc(q.q)}</div>
        <div class="q-mid">
          <div class="timer${READ_SECS ? " reading" : ""}" id="timer">${READ_SECS ? "📖" + READ_SECS : this.time}</div>
          <div class="q-brain" aria-hidden="true"></div>
          <div class="ans-count"><b>${this.score}</b>Poin</div>
        </div>
        ${answerButtons(q, { clickable: true })}
        <div class="q-progress">${this.qi + 1} / ${this.deck.length}</div>`);
      Sfx.go();
      const finish = (choice) => {
        if (done) return; done = true; stop();
        const ok = choice === q.c;
        let gained = 0;
        if (ok) { this.streak++; this.right++; gained = calcPoints((Date.now() - start) / 1000, this.time) + Math.min(this.streak - 1, 5) * 100; this.score += gained; }
        else this.streak = 0;
        ok ? Sfx.correct() : Sfx.wrong();
        document.querySelectorAll(".answers .ans").forEach((el, i) => {
          el.disabled = true;
          if (i === q.c) { el.classList.add("right"); el.querySelector(".check").textContent = "✔"; }
          else { el.classList.add("dim"); if (i === choice) el.querySelector(".check").textContent = "✖"; }
        });
        document.querySelector(".q-mid").innerHTML = `
          <div class="timer" style="background:${ok ? "var(--green)" : "var(--red)"}">${ok ? "✔" : "✖"}</div>
          <div style="text-align:center;font-size:clamp(20px,3vw,30px);font-weight:600">${choice === -1 ? "Waktu habis! ⌛" : ok ? `${pick(CHEERS_OK)}<br>+${gained}` : pick(CHEERS_BAD)}${this.streak >= 2 ? `<br>🔥 ${this.streak}x beruntun` : ""}</div>
          <div class="ans-count"><b>${this.score}</b>Poin</div>`;
        document.querySelector(".q-mid").insertAdjacentHTML("afterend", explainHtml(q.a[q.c], explainOf(q), "host"));
        const act = document.createElement("div"); act.className = "host-actions";
        act.innerHTML = `<button class="btn white" id="nextBtn">${this.qi + 1 >= this.deck.length ? "Lihat hasil 🏁" : "Lanjut ▶"}</button>`;
        $app.appendChild(act);
        document.getElementById("nextBtn").onclick = () => this.next();
      };
      document.querySelector(".answers").classList.add("locked");
      document.querySelectorAll(".answers .ans").forEach((b) => b.onclick = () => { if (!locked) finish(+b.dataset.i); });
      const stop = readThenCountdown(READ_SECS, this.time, (r) => {
        const el = document.getElementById("timer"); if (!el || done) return;
        if (r > 0) { el.textContent = `📖${r}`; return; }
        locked = false; start = Date.now(); el.classList.remove("reading"); el.textContent = this.time;
        document.querySelector(".answers").classList.remove("locked"); Sfx.go();
      }, (left) => {
        const el = document.getElementById("timer"); if (!el || done) return;
        el.textContent = left; el.classList.toggle("low", left <= 5); Sfx.countdownTick(left);
      }, () => finish(-1));
    },
    finish() {
      const pct = this.right / this.deck.length;
      const [emoji, msg] = pct === 1 ? ["👑", "Sempurna! Kamu master Cerebrum!"] : pct >= .7 ? ["🎉", "Keren! Kamu paham banget soal Cerebrum."] : pct >= .4 ? ["💪", "Lumayan! Yuk main lagi biar makin paham."] : ["📚", "Belajar lagi yuk, lalu coba sekali lagi!"];
      render(`
        <div class="center">
          <div class="big-emoji">${emoji}</div>
          <div class="title-pill">${this.right} / ${this.deck.length} benar</div>
          <h2 style="margin:0">${msg}</h2>
          <div class="points-pill">${this.score} poin</div>
          <div class="row">
            <button class="btn green" id="again">🔁 Main lagi</button>
            <button class="btn white" id="hm">🏠 Beranda</button>
          </div>
        </div>`);
      if (pct >= .7) { Sfx.fanfare(); confetti(); }
      setTimeout(() => Music.start("end"), 1500);
      document.getElementById("again").onclick = () => this.start(this.deck.length, this.time);
      document.getElementById("hm").onclick = () => home();
    },
  };

  // Dipakai mode Balapan Peta (map.js)
  // Bank soal yang sedang dipakai host (sumber pilihan / sesi aktif) — dipakai kisi-kisi PR
  function srcPool(H) {
    const s = H && H.src;
    if (s && s.pool) return s.pool;
    if (s && s.types && window.APP_BANK) return window.APP_BANK.q.filter((q) => s.types.includes(q.cat));
    const b = BANK() || [], cats = SESS.map((x) => x.cat), f = b.filter((q) => cats.includes(q.cat));
    return f.length ? f : (b.length ? b : window.QUESTIONS || []);
  }
  function catName(H, cat) {
    const s = H && H.src, t = s && s.typeObjs && s.typeObjs.find((x) => x.k === cat), x = SESS.find((y) => y.cat === cat);
    return (t && (t.nama || t.name)) || (x && x.name) || String(cat || "Umum");
  }
  window.CQ = { modes: MODES, Room, srcPool, catName, validQ, safeDeck, Host, Player, render, esc, avHtml, cleanAv, Sfx, Music, toast, confetti, countdown, answerButtons, shuffle, pick, calcPoints, settingsCard, MEDALS, setSessions, READ_SECS, readThenCountdown, explainOf, explainHtml, whoHtml, react, fx, sweep , memeHtml, hostQDecor, setQbg, qnoHtml, boardHtml};

  // ---------- Start ---------- (tunggu semua script, termasuk map.js, selesai dimuat)
  const boot = () => {
  const params = new URLSearchParams(location.search);
  const pinParam = (params.get("pin") || "").replace(/\D/g, "").slice(0, 6);
  if (typeof RoomPeer === "undefined" || typeof mqtt === "undefined") toast("Gagal memuat modul koneksi. Mode Solo tetap bisa dimainkan.", 5000);
  if (params.has("host")) Host.setup();
  else if (pinParam.length === 6) {
    const saved = keep.get("cq-name-" + pinParam);
    if (saved) Player.connect(pinParam, true); else home(pinParam);
  } else home();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
