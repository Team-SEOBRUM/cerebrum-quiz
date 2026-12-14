/* Cerebrum Quiz — fitur belajar:
 * 1) 📥 Rangkuman akhir: semua soal yang keluar + jawaban benar + pembahasan (+ jawaban peserta) bisa diunduh.
 * 2) 📝 Kisi-kisi / PR: host mengirim materi dari bank soal yang dipakai ke peserta di lobby untuk dipelajari dulu.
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
  const modeName = (m) => ({ chase: "Kejar-Kejaran", dalgona: "Tantangan Dalgona", squad: "Tim Squad", map: "Balapan Peta", writer: "Duel Penulis", seo: "SEO Squad" })[m] || "Quiz Interaktif";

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
      mid.insertAdjacentHTML("afterend", `<button class="btn white st-kbtn" id="kisiBtn">📝 Kisi-kisi / PR${this.kisi ? ` <small>✓ ${this.kisi.auto ? "otomatis" : "terkirim"} ${this.kisi.items.length}</small>` : ""}</button>`);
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
    const pool = C.safeDeck(C.srcPool(this), "kisi");
    if (!pool.length) { toast("⚠️ Bank soal sumber ini kosong."); return; }
    const cats = [...new Set(pool.map((q) => q.cat))];
    let n = Math.min(20, pool.length), key = "show";
    document.getElementById("stView")?.remove();
    const ov = document.createElement("div"); ov.id = "stView"; ov.className = "st-view";
    const counts = [10, 20, 30, 50].filter((x) => x < pool.length);
    ov.innerHTML = `<div class="st-card"><div class="st-head"><b>📝 Kisi-kisi / PR untuk peserta</b><button class="st-x" aria-label="Tutup">✕</button></div>
      <p class="st-tip">Materi diambil dari <b>bank soal yang sama</b> dengan quiz ini (${pool.length} soal, ${cats.length} topik). Pilih "Semua" agar seluruh soal quiz bisa dipelajari.</p>
      <div class="st-topics">${cats.slice(0, 12).map((c) => `<span>${esc(C.catName(this, c))} · ${pool.filter((q) => q.cat === c).length}</span>`).join("")}${cats.length > 12 ? `<span>+${cats.length - 12} topik</span>` : ""}</div>
      <b>Jumlah materi</b><div class="chips" id="kN">${counts.map((c) => `<button class="chip${c === n ? " on" : ""}" data-v="${c}">${c} soal</button>`).join("")}<button class="chip${n === pool.length ? " on" : ""}" data-v="${pool.length}">Semua (${pool.length})</button></div>
      <b>Kunci jawaban</b><div class="chips" id="kK"><button class="chip on" data-v="show">✅ Tampilkan + pembahasan</button><button class="chip" data-v="practice">🙈 Latihan (ketuk untuk lihat)</button></div>
      <b>Pesan untuk peserta <small class="muted">(opsional)</small></b><textarea id="kNote" maxlength="300" rows="2" placeholder="Contoh: Pelajari sebelum quiz dimulai jam 10.00 ya!">${esc(this.kisi ? this.kisi.note : "")}</textarea>
      <div class="st-foot"><button class="btn green" id="kSend">📤 Kirim ke HP peserta</button><button class="btn white" id="kDl">📥 Unduh file (bagikan via WA)</button></div></div>`;
    document.body.appendChild(ov);
    const chips = (id, set) => ov.querySelectorAll(`#${id} .chip`).forEach((b) => b.onclick = () => { ov.querySelectorAll(`#${id} .chip`).forEach((x) => x.classList.remove("on")); b.classList.add("on"); set(b.dataset.v); Sfx.tick(); });
    chips("kN", (v) => n = +v); chips("kK", (v) => key = v);
    ov.querySelector(".st-x").onclick = () => ov.remove();
    const build = () => {
      const pick = n >= pool.length ? pool : shuffle(pool).slice(0, n);
      const order = cats.flatMap((c) => pick.filter((q) => q.cat === c)); // dikelompokkan per topik
      return { id: Date.now().toString(36), title: `Kisi-kisi ${this.src ? this.src.label || this.src.appName : "Quiz Team SEOBRUM"}`, note: ov.querySelector("#kNote").value.trim().slice(0, 300),
        practice: key === "practice", items: order.map((q) => ({ ...item(q), topic: C.catName(this, q.cat) })) };
    };
    ov.querySelector("#kDl").onclick = () => { const k = build(); download(`kisi-kisi-${stamp()}.html`, docHtml({ title: k.title, sub: `${k.items.length} soal · PR sebelum quiz · ${stamp()}`, note: k.note, items: k.items, keyAtEnd: k.practice })); };
    ov.querySelector("#kSend").onclick = () => {
      this.kisi = build();
      const on = this.onlinePlayers(); on.forEach((p) => this.kisiSend(p));
      ov.remove(); toast(`📤 Kisi-kisi (${this.kisi.items.length} soal) dikirim ke ${on.length} peserta`); Sfx.go();
      const b = document.getElementById("kisiBtn"); if (b) b.innerHTML = `📝 Kisi-kisi / PR <small>✓ terkirim ${this.kisi.items.length}</small>`;
    };
  };
  // Kisi-kisi otomatis untuk setiap quiz: dibuat dari bank soal quiz yang dipilih & dikirim ke peserta di ruang tunggu.
  // Host tetap bisa menggantinya lewat tombol 📝 (kisi buatan host tidak ditimpa).
  const AUTO_N = 20;
  Host.kisiAuto = function () {
    if (this.kisi && !this.kisi.auto) return;
    let pool = [];
    try { pool = C.safeDeck(C.srcPool(this), "kisi"); } catch { pool = []; }
    if (!pool.length) { this.kisi = null; return; }
    const title = `Kisi-kisi ${modeName(this.mode)}${this.src ? ` — ${this.src.appName || this.src.label || ""}` : ""}`;
    const sig = `${this.mode}|${title}|${pool.length}`;
    if (this.kisi && this.kisi.sig === sig) return; // sumber sama → tidak dikirim ulang
    const cats = [...new Set(pool.map((q) => q.cat))];
    const pick = pool.length <= AUTO_N ? pool : shuffle(pool).slice(0, AUTO_N);
    const items = cats.flatMap((c) => pick.filter((q) => q.cat === c)).map((q) => ({ ...item(q), topic: C.catName(this, q.cat) }));
    this.kisi = { id: Date.now().toString(36), auto: true, sig, title, practice: true, items,
      note: "Pelajari dulu sebelum quiz dimulai! Ketuk tiap soal untuk melihat jawaban & pembahasannya." };
    this.onlinePlayers().forEach((p) => this.kisiSend(p));
  };
  Host.kisiSend = function (p) {
    const k = this.kisi; if (!k || !p || !p.online) return;
    const of = Math.ceil(k.items.length / CHUNK);
    for (let i = 0; i < of; i++) H0.send.call(this, p, { t: "kisi", id: k.id, auto: k.auto ? 1 : 0, part: i, of, title: k.title, note: k.note, practice: k.practice, items: k.items.slice(i * CHUNK, (i + 1) * CHUNK) });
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
      this.kisiSt = collect(this.kisiSt, m);
      if (this.kisiSt.done) { this.kisiFab(); toast(m.auto ? `📝 Ada kisi-kisi quiz ini (${this.kisiSt.items.length} soal) — ketuk tombol 📝 untuk belajar dulu` : `📝 Host mengirim kisi-kisi PR (${this.kisiSt.items.length} soal) — ketuk tombol 📝 untuk belajar`); try { navigator.vibrate && navigator.vibrate(60); } catch {} }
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
    if (m.t === "lobby") { unfab("rcFab"); this.rcSt = null; if (this.kisiSt && this.kisiSt.done) this.kisiFab(); }
    if (m.t === "end" && this.kisiSt && this.kisiSt.done) setTimeout(() => this.kisiFab(), 50);
    return P0 ? P0.call(this, m) : false;
  };
  Player.kisiFab = function () {
    const st = this.kisiSt; if (!st || !st.done) return;
    fab("kisiFab", `📝 Kisi-kisi <small>${st.items.length}</small>`, () => viewer({ title: st.title || "Kisi-kisi", note: st.note, items: st.items, practice: st.practice,
      onDl: () => download(`kisi-kisi-${stamp()}.html`, docHtml({ title: st.title || "Kisi-kisi", sub: `${st.items.length} soal · PR sebelum quiz`, note: st.note, items: st.items, keyAtEnd: st.practice })) }));
  };

  // mode Kejar-Kejaran memakai soal per pemain (bukan deck[qi])
  window.CQ.recap = { log: (H, q) => Host.rcLogQ.call(H, q), ans: (H, p, q, ch) => Host.rcAnswer.call(H, p, q, ch) };
})();
