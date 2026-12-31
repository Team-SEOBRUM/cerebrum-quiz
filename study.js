/* Cerebrum Quiz — fitur belajar:
 * 1) 📥 Rangkuman akhir: semua soal yang keluar + jawaban benar + pembahasan (+ jawaban peserta) bisa diunduh.
 * 2) 📝 Kisi-kisi: arah materi (topik, porsi, level, pokok bahasan — tanpa soal/kunci) otomatis tampil di HP peserta di ruang tunggu.
 * Bekerja untuk semua mode (merekam lewat Host.send "question" & pesan "answer").
 */
(() => {
  "use strict";
  const C = window.CQ;
  if (!C) return;
  const { Host, Player, esc, toast, shuffle, explainOf, Sfx } = C;
  const CHUNK = 20, MAX_LOG = 150;
  const keyOf = (q) => q.q + "|" + q.a[q.c];
  const item = (q) => ({ q: String(q.q || ""), a: q.a.map(String), c: q.c, exp: String(explainOf(q) || "") });
  const okItem = (it) => it && typeof it.q === "string" && Array.isArray(it.a) && it.a.length >= 2 && Number.isInteger(it.c) && it.c >= 0 && it.c < it.a.length;
  const L = "ABCD";
  const stamp = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const modeName = (m) => (C.modes && C.modes[m] && C.modes[m].name) || ({ chase: "Kejar-Kejaran", duo: "Piala Duo", race: "Balap Kilat", artikel: "Studio Artikel", dalgona: "Tantangan Dalgona", squad: "Tim Squad", map: "Balapan Peta", writer: "Duel Penulis", seo: "SEO Squad" })[m] || "Quiz Interaktif";

  // ---------- File unduhan (HTML siap cetak / simpan PDF) ----------
  function docHtml({ title, sub, note, items, mine, keyAtEnd }) {
    const right = items.filter((it) => it.me === it.c).length, answered = items.filter((it) => Number.isInteger(it.me)).length;
    const rows = items.map((it, i) => {
      const me = Number.isInteger(it.me) ? it.me : null;
      const st = !mine ? "" : me === null ? `<span class="st no">— tidak dijawab</span>` : me === it.c ? `<span class="st ok">✅ jawabanmu benar</span>` : `<span class="st bad">❌ jawabanmu: ${L[me] || ""}. ${esc(it.a[me] || "")}</span>`;
      return `<section><h3>${i + 1}. ${esc(it.q)}</h3>${it.topic ? `<div class="tp">${esc(it.topic)}</div>` : ""}
        <ol type="A">${it.a.map((a, j) => `<li class="${!keyAtEnd && j === it.c ? "c" : ""}${mine && j === me && j !== it.c ? " w" : ""}">${esc(a)}</li>`).join("")}</ol>
        ${keyAtEnd ? "" : `<p class="k">✔ Jawaban benar: <b>${L[it.c]}. ${esc(it.a[it.c])}</b></p>${it.exp ? `<p class="e">💡 ${esc(it.exp)}</p>` : ""}`}
        ${it.pct != null ? `<p class="e">📊 ${it.pct}% peserta menjawab benar</p>` : ""}${st}</section>`;
    }).join("");
    const key = keyAtEnd ? `<h2>🔑 Kunci jawaban & pembahasan</h2>${items.map((it, i) => `<p class="ke"><b>${i + 1}. ${L[it.c]}. ${esc(it.a[it.c])}</b>${it.exp ? `<br><span>💡 ${esc(it.exp)}</span>` : ""}</p>`).join("")}` : "";
    return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<style>body{font:15px/1.5 system-ui,sans-serif;max-width:820px;margin:0 auto;padding:20px;color:#111;background:#fff}h1{margin:0 0 4px}.sub{color:#555;margin:0 0 12px}
.note{background:#fff7d6;border-left:4px solid #f5b400;padding:8px 12px;margin:10px 0;white-space:pre-wrap}.sum{background:#eef6ff;padding:8px 12px;border-radius:8px}
section{border:1px solid #ddd;border-radius:10px;padding:10px 14px;margin:12px 0;break-inside:avoid}h3{margin:0 0 6px;font-size:16px}.tp{font-size:12px;color:#666;margin:-2px 0 4px}
ol{margin:4px 0 6px;padding-left:22px}li.c{font-weight:700;color:#0a7a32}li.w{color:#b3262e;text-decoration:line-through}.k{margin:4px 0}.e{margin:4px 0;color:#333}.ke{margin:6px 0}.ke span{color:#333}
.st{display:inline-block;margin-top:4px;padding:2px 8px;border-radius:6px;font-size:13px}.ok{background:#d9f7e3}.bad{background:#fde0e0}.no{background:#eee}
.pr{position:fixed;right:14px;bottom:14px;padding:10px 16px;border:0;border-radius:10px;background:#111;color:#fff;font-weight:700}@media print{.pr{display:none}}</style></head><body>
<h1>${esc(title)}</h1><p class="sub">${esc(sub)}</p>${note ? `<div class="note">📌 ${esc(note)}</div>` : ""}
${mine ? `<p class="sum">Skor belajar: <b>${right}/${items.length}</b> benar (${answered} dijawab). Pelajari lagi yang ❌ ya!</p>` : `<p class="sum">${items.length} soal</p>`}
${rows}${key}<button class="pr" onclick="print()">🖨️ Cetak / Simpan PDF</button></body></html>`;
  }
  function download(name, html) {
    try {
      const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
      const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click();
      setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
      toast("📥 File diunduh — buka untuk belajar / cetak");
    } catch { toast("⚠️ Gagal mengunduh di perangkat ini"); }
  }
  // Tampilan baca di layar (overlay) — mode latihan: kunci disembunyikan sampai diketuk
  function viewer({ title, note, items, mine, practice, onDl }) {
    document.getElementById("stView")?.remove();
    const ov = document.createElement("div"); ov.id = "stView"; ov.className = "st-view";
    ov.innerHTML = `<div class="st-card"><div class="st-head"><b>${esc(title)}</b><button class="st-x" aria-label="Tutup">✕</button></div>
      ${note ? `<div class="st-note">📌 ${esc(note)}</div>` : ""}
      ${practice ? `<p class="st-tip">Mode latihan: pikirkan jawabannya dulu, lalu ketuk <b>Lihat jawaban</b>.</p>` : ""}
      <div class="st-list">${items.map((it, i) => {
        const me = Number.isInteger(it.me) ? it.me : null;
        return `<div class="st-it"><div class="st-q">${i + 1}. ${esc(it.q)}</div>${it.topic ? `<small class="st-tp">${esc(it.topic)}</small>` : ""}
          <ul>${it.a.map((a, j) => `<li data-j="${j}" class="${!practice && j === it.c ? "c" : ""}${mine && me === j && j !== it.c ? " w" : ""}">${L[j]}. ${esc(a)}</li>`).join("")}</ul>
          ${mine ? `<div class="st-me ${me === it.c ? "ok" : "bad"}">${me === null ? "— tidak dijawab" : me === it.c ? "✅ Kamu benar" : "❌ Kamu salah"}</div>` : ""}
          ${practice ? `<button class="st-rv" data-i="${i}">👀 Lihat jawaban</button>` : ""}
          <div class="st-exp"${practice ? " hidden" : ""}>✔ <b>${L[it.c]}. ${esc(it.a[it.c])}</b>${it.exp ? `<br>💡 ${esc(it.exp)}` : ""}</div></div>`;
      }).join("")}</div>
      <div class="st-foot"><button class="btn green" id="stDl">📥 Unduh file</button></div></div>`;
    document.body.appendChild(ov);
    ov.querySelector(".st-x").onclick = () => ov.remove();
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    ov.querySelectorAll(".st-rv").forEach((b) => b.onclick = () => {
      const box = b.parentElement; box.querySelector(".st-exp").hidden = false; b.remove();
      box.querySelector(`li[data-j="${items[+b.dataset.i].c}"]`)?.classList.add("c");
    });
    ov.querySelector("#stDl").onclick = onDl;
  }
  function fab(id, html, onClick) {
    let b = document.getElementById(id);
    if (!b) { b = document.createElement("button"); b.id = id; b.className = "st-fab"; document.body.appendChild(b); }
    b.innerHTML = html; b.onclick = onClick; b.hidden = false; return b;
  }
  const unfab = (id) => document.getElementById(id)?.remove();

  // ---------- Kisi-kisi (cetak biru materi) ----------
  const STOP = new Set("yang dan atau di ke dari untuk pada adalah ini itu dengan dalam sebagai oleh agar saat jika bila tidak lebih paling apa berikut manakah mana berapa siapa bagaimana mengapa kapan disebut termasuk sebuah suatu para setiap sering harus akan bisa dapat juga menurut contoh tahap pertama terakhir urutan kombinasi pernyataan salah benar fitur aplikasi soal bukan permanen gratis hp pt pk cerebrum tentang posts wi daftar the a an of to in is".split(" "));
  // Pokok bahasan diambil dari kalimat soal (istilah/akronim/frasa kapital), bukan dari jawaban → kunci tidak bocor
  function keywords(stems, n = 8) {
    const cnt = new Map();
    const add = (k) => { k = k.replace(/\s+/g, " ").trim(); const key = k.toLowerCase(); if (k.length < 2 || k.length > 30 || STOP.has(key)) return; const o = cnt.get(key) || { k, n: 0 }; o.n++; cnt.set(key, o); };
    for (const s0 of stems) {
      const s = String(s0).replace(/…|\.\.\./g, " ");
      (s.match(/\b[A-Z][A-Z0-9]{1,7}(?:-[A-Z0-9]+)?\b/g) || []).forEach(add);
      (s.match(/"([^"]{3,28})"/g) || []).forEach((x) => add(x.slice(1, -1)));
      s.split(/(?<=[.?!:])\s+/).forEach((sent) => (sent.slice(1).match(/\b[A-Z][a-z]+[A-Za-z]*(?:\s+(?:&\s+)?[A-Z][A-Za-z]+)*/g) || []).forEach(add));
    }
    // kata tunggal biasa (bukan akronim/frasa) baru dipakai bila sering muncul (≥3) & tidak tercakup frasa lain
    const all = [...cnt.values()].sort((a, b) => b.n - a.n), top = all.map((x) => x.k);
    return all.filter(({ k, n: c }) => /[A-Z]{2}/.test(k) || (k.includes(" ") && k.split(" ").length <= 4) || (c >= 3 && !top.some((o) => o !== k && o.includes(" ") && o.toLowerCase().includes(k.toLowerCase())))).map((x) => x.k).slice(0, n);
  }
  const str = (v, n) => String(v == null ? "" : v).slice(0, n);
  function cleanBp(m) {
    if (!m || !m.bp || !Array.isArray(m.topics)) return null;
    const topics = m.topics.slice(0, 40).map((t) => ({ n: str(t && t.n, 60), c: Math.max(0, +(t && t.c) || 0), pct: Math.max(0, Math.min(100, +(t && t.pct) || 0)),
      lv: (Array.isArray(t && t.lv) ? t.lv : []).slice(0, 6).map((x) => [str(x && x[0], 20), Math.max(0, +(x && x[1]) || 0)]),
      kw: (Array.isArray(t && t.kw) ? t.kw : []).slice(0, 10).map((x) => str(x, 30)).filter(Boolean) })).filter((t) => t.n && t.c);
    return topics.length ? { id: str(m.id, 20), title: str(m.title, 120) || "Kisi-kisi", note: str(m.note, 300), total: Math.max(0, +m.total || 0), topics } : null;
  }
  const bpHtml = (bp) => `<div class="kb-sum">📚 <b>${bp.topics.length} topik</b> · bank ${bp.total} soal — soal quiz diambil acak dari materi ini</div>
    <div class="kb-list">${bp.topics.map((t, i) => `<div class="kb-it"><div class="kb-h"><b>${i + 1}. ${esc(t.n)}</b><span>±${t.pct}%</span></div>
      <div class="kb-bar"><i style="width:${t.pct}%"></i></div>
      ${t.lv.length ? `<div class="kb-lv">${t.lv.map(([n, c]) => `<span>${esc(n)} · ${c}</span>`).join("")}</div>` : ""}
      ${t.kw.length ? `<div class="kb-kw"><small>Pokok bahasan:</small>${t.kw.map((k) => `<span>${esc(k)}</span>`).join("")}</div>` : ""}</div>`).join("")}</div>`;
  function bpView(bp) {
    document.getElementById("stView")?.remove();
    const ov = document.createElement("div"); ov.id = "stView"; ov.className = "st-view";
    ov.innerHTML = `<div class="st-card"><div class="st-head"><b>📝 ${esc(bp.title)}</b><button class="st-x" aria-label="Tutup">✕</button></div>
      ${bp.note ? `<div class="st-note">📌 ${esc(bp.note)}</div>` : ""}
      <p class="st-tip">Ini <b>arah soal</b> quiz nanti: topik, porsinya, dan pokok bahasan yang perlu kamu pelajari.</p>
      ${(window.CQ_KISI_EXTRA && window.CQ_KISI_EXTRA(bp)) || ""}
      ${bpHtml(bp)}<button class="btn green" id="kbOk">Siap belajar! ✓</button></div>`;
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.querySelector(".st-x").onclick = close; ov.querySelector("#kbOk").onclick = close;
    ov.onclick = (e) => { if (e.target === ov) close(); };
  }

  // =========================================================
  //  HOST — rekam soal & jawaban
  // =========================================================
  const H0 = { send: Host.send, onMsg: Host.onMsg, lobby: Host.lobby };
  Host.rcReset = function () { this.rcLog = []; this.rcSeen = new Set(); this.rcEnded = false; for (const p of this.players.values()) p.rcAns = {}; unfab("rcHost"); };
  Host.rcLogQ = function (q) {
    if (!q || !Array.isArray(q.a) || !C.validQ(q)) return;
    if (!this.rcLog || this.rcEnded) this.rcReset();
    const k = keyOf(q); if (this.rcSeen.has(k) || this.rcLog.length >= MAX_LOG) return;
    this.rcSeen.add(k); this.rcLog.push({ ...item(q), k });
  };
  Host.rcAnswer = function (p, q, choice) { if (p && q && Number.isInteger(choice)) (p.rcAns = p.rcAns || {})[keyOf(q)] = choice; };
  Host.send = function (p, msg) {
    if (msg && msg.t === "question" && Array.isArray(msg.a) && this.deck && msg.qi === this.qi && this.deck[this.qi]) this.rcLogQ(this.deck[this.qi]);
    const r = H0.send.call(this, p, msg);
    if (msg && msg.t === "end") this.rcSendEnd(p);
    return r;
  };
  Host.onMsg = function (conn, msg) {
    const was = msg && msg.t === "answer" && this.answers ? new Set(this.answers.keys()) : null;
    const r = H0.onMsg.call(this, conn, msg);
    if (!msg) return r;
    const p = [...this.players.values()].find((x) => x.conn === conn);
    if (was && p && this.answers.has(p.key) && !was.has(p.key) && this.deck) this.rcAnswer(p, this.deck[this.qi], this.answers.get(p.key).choice);
    if (msg.t === "join" && p && this.phase === "lobby" && this.kisi) this.kisiSend(p);
    return r;
  };
  Host.lobby = function () {
    const r = H0.lobby.apply(this, arguments);
    this.rcReset();
    this.kisiAuto();
    const mid = document.querySelector(".lobby-mid #nextBtn");
    if (mid) {
      mid.insertAdjacentHTML("afterend", `<button class="btn white st-kbtn" id="kisiBtn">📝 Kisi-kisi${this.kisi ? ` <small>✓ ${this.kisi.auto ? "otomatis" : "terkirim"}</small>` : ""}</button>`);
      document.getElementById("kisiBtn").onclick = () => { Sfx.tick(); this.kisiPanel(); };
    }
    return r;
  };

  Host.rcItems = function (p) {
    const ps = [...this.players.values()];
    return (this.rcLog || []).map(({ k, ...it }) => {
      const out = { ...it };
      if (p) { const me = p.rcAns && p.rcAns[k]; if (Number.isInteger(me)) out.me = me; }
      else { const ans = ps.filter((x) => x.rcAns && Number.isInteger(x.rcAns[k])); out.pct = ans.length ? Math.round((ans.filter((x) => x.rcAns[k] === it.c).length / ans.length) * 100) : null; }
      return out;
    });
  };
  Host.rcSendEnd = function (p) {
    if (!this.rcLog || !this.rcLog.length) return;
    this.rcEnded = true;
    const items = this.rcItems(p), id = Date.now().toString(36), of = Math.ceil(items.length / CHUNK), title = `Rangkuman ${modeName(this.mode)}`;
    setTimeout(() => {
      for (let i = 0; i < of; i++) try { H0.send.call(this, p, { t: "recap", id, part: i, of, title, items: items.slice(i * CHUNK, (i + 1) * CHUNK) }); } catch {}
    }, 700);
    clearTimeout(this._rcFab);
    this._rcFab = setTimeout(() => {
      if (this.phase !== "end") return;
      fab("rcHost", "📥 Rangkuman soal", () => {
        const it = this.rcItems(null), t = `Rangkuman ${modeName(this.mode)} — PIN ${this.pin}`;
        viewer({ title: t, items: it, onDl: () => download(`rangkuman-quiz-${stamp()}.html`, docHtml({ title: t, sub: `${it.length} soal · ${stamp()} · jawaban benar & pembahasan`, items: it })) });
      });
    }, 900);
  };

  // =========================================================
  //  HOST — kisi-kisi / PR
  // =========================================================
  Host.kisiPanel = function () {
    const bp = this.kisiBuild();
    if (!bp) { toast("⚠️ Bank soal sumber ini kosong."); return; }
    document.getElementById("stView")?.remove();
    const ov = document.createElement("div"); ov.id = "stView"; ov.className = "st-view";
    ov.innerHTML = `<div class="st-card"><div class="st-head"><b>📝 Kisi-kisi untuk peserta</b><button class="st-x" aria-label="Tutup">✕</button></div>
      <p class="st-tip">Kisi-kisi hanya berisi <b>arah materi</b> (topik, porsi, level & pokok bahasan) — <b>tanpa soal & kunci jawaban</b>. Otomatis tampil di HP peserta di ruang tunggu.</p>
      ${bpHtml(bp)}
      <b>Pesan untuk peserta <small class="muted">(opsional)</small></b><textarea id="kNote" maxlength="300" rows="2" placeholder="Contoh: Fokus pelajari tahapan seleksi ya!">${esc(bp.note || "")}</textarea>
      <div class="st-foot"><button class="btn green" id="kSend">📤 Kirim ulang ke HP peserta</button></div></div>`;
    document.body.appendChild(ov);
    ov.querySelector(".st-x").onclick = () => ov.remove();
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    ov.querySelector("#kSend").onclick = () => {
      const note = ov.querySelector("#kNote").value.trim().slice(0, 300);
      this.kisi = { ...bp, id: Date.now().toString(36), note, auto: false, custom: true };
      const on = this.onlinePlayers(); on.forEach((p) => this.kisiSend(p));
      ov.remove(); toast(`📤 Kisi-kisi dikirim ke ${on.length} peserta`); Sfx.go();
      const b = document.getElementById("kisiBtn"); if (b) b.innerHTML = `📝 Kisi-kisi <small>✓ terkirim</small>`;
    };
  };
  // Kisi-kisi = cetak biru materi dari bank soal quiz: topik, porsi, level & pokok bahasan (BUKAN soal/kunci).
  // mode khusus (Studio Artikel, Arena Baca, …) memasang kisiBuild sendiri sebelum file ini dimuat → dirantai, bukan ditimpa
  const kisiMode = Host.kisiBuild;
  Host.kisiBuild = function () {
    if (kisiMode) { try { const r = kisiMode.call(this); if (r) return r; } catch (e) { console.warn("kisi mode", e); } }
    let pool = [];
    try { pool = C.safeDeck(C.srcPool(this), "kisi"); } catch { pool = []; }
    if (!pool.length) return null;
    const lvName = {}; ((this.src && this.src.levels) || []).forEach((l) => (lvName[l.k] = `${l.icon || ""} ${l.nama}`.trim()));
    const cats = [...new Set(pool.map((q) => q.cat))];
    const topics = cats.map((c) => {
      const qs = pool.filter((q) => q.cat === c);
      const lv = Object.entries(qs.reduce((o, q) => (lvName[q.lv] ? ((o[lvName[q.lv]] = (o[lvName[q.lv]] || 0) + 1), o) : o), {}));
      return { n: String(C.catName(this, c)).slice(0, 60), c: qs.length, pct: Math.max(1, Math.round((qs.length / pool.length) * 100)), lv, kw: keywords(qs.map((q) => q.q)) };
    }).sort((a, b) => b.c - a.c).slice(0, 40);
    const title = `Kisi-kisi ${modeName(this.mode)}${this.src ? ` — ${this.src.appName || this.src.label || ""}` : ""}`;
    return { title, total: pool.length, topics, note: (this.kisi && this.kisi.note) || "", sig: `${this.mode}|${title}|${pool.length}` };
  };
  // Otomatis untuk setiap quiz di ruang tunggu; kisi yang dikirim host (pesan khusus) tidak ditimpa
  Host.kisiAuto = function () {
    if (this.kisi && this.kisi.custom) return;
    const bp = this.kisiBuild();
    if (!bp) { this.kisi = null; return; }
    if (this.kisi && this.kisi.sig === bp.sig) return;
    this.kisi = { ...bp, id: Date.now().toString(36), auto: true, note: bp.note || "Pelajari materi ini dulu sebelum quiz dimulai! 💪" };
    this.onlinePlayers().forEach((p) => this.kisiSend(p));
  };
  Host.kisiSend = function (p) {
    const k = this.kisi; if (!k || !p || !p.online) return;
    H0.send.call(this, p, { t: "kisi", bp: 1, id: k.id, auto: k.auto ? 1 : 0, title: k.title, note: k.note, total: k.total, topics: k.topics });
  };

  // =========================================================
  //  PLAYER
  // =========================================================
  const P0 = Player.mOnMsg;
  const collect = (st, m) => {
    if (!st || st.id !== m.id) st = { id: m.id, of: Math.max(1, Math.min(50, +m.of || 1)), parts: {} };
    const items = (Array.isArray(m.items) ? m.items : []).filter(okItem);
    st.parts[+m.part || 0] = items; st.title = String(m.title || ""); st.note = String(m.note || ""); st.practice = !!m.practice;
    st.done = Object.keys(st.parts).length >= st.of;
    st.items = Object.keys(st.parts).sort((a, b) => a - b).flatMap((k) => st.parts[k]);
    return st;
  };
  Player.mOnMsg = function (m) {
    if (m.t === "kisi") {
      const bp = cleanBp(m); if (!bp) return true;
      const fresh = !this.kisiSt || this.kisiSt.id !== bp.id;
      this.kisiSt = bp; this.kisiFab();
      if (fresh) {
        toast(`📝 Kisi-kisi quiz sudah ada — ${bp.topics.length} topik. Ketuk 📝 untuk melihat arah soal`);
        try { navigator.vibrate && navigator.vibrate(60); } catch {}
        if (!document.getElementById("wbView") && !document.getElementById("stView")) bpView(bp);
      }
      return true;
    }
    if (m.t === "recap") {
      this.rcSt = collect(this.rcSt, m);
      if (this.rcSt.done) {
        const st = this.rcSt, t = st.title || "Rangkuman Quiz", name = this.name || "peserta";
        const open = () => viewer({ title: t, items: st.items, mine: true, onDl: () => download(`rangkuman-${String(name).replace(/[^\w-]+/g, "_")}-${stamp()}.html`, docHtml({ title: `${t} — ${name}`, sub: `${st.items.length} soal · ${stamp()} · jawaban benar, jawabanmu & pembahasan`, items: st.items, mine: true })) });
        fab("rcFab", "📥 Rangkuman jawaban", open);
        const box = document.querySelector("#app .center");
        if (box && !document.getElementById("rcIn")) {
          box.insertAdjacentHTML("beforeend", `<div class="st-endbox" id="rcIn"><b>📚 Pelajari lagi soal tadi</b><small>${st.items.length} soal + jawaban benar + pembahasan</small><button class="btn green" id="rcOpen">📥 Lihat & unduh rangkuman</button></div>`);
          document.getElementById("rcOpen").onclick = open;
        }
      }
      return true;
    }
    if (m.t === "getready" || m.t === "question") { unfab("rcFab"); const k = document.getElementById("kisiFab"); if (k) k.hidden = true; }
    if (m.t === "lobby") { unfab("rcFab"); this.rcSt = null; if (this.kisiSt) this.kisiFab(); }
    if (m.t === "end" && this.kisiSt) setTimeout(() => this.kisiFab(), 50);
    return P0 ? P0.call(this, m) : false;
  };
  Player.kisiFab = function () {
    const st = this.kisiSt; if (!st) return;
    fab("kisiFab", `📝 Kisi-kisi <small>${st.topics.length} topik</small>`, () => bpView(st));
  };

  // mode Kejar-Kejaran memakai soal per pemain (bukan deck[qi])
  window.CQ.recap = { log: (H, q) => Host.rcLogQ.call(H, q), ans: (H, p, q, ch) => Host.rcAnswer.call(H, p, q, ch) };
})();
