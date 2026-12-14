/* Cerebrum Quiz — pilih sumber soal per aplikasi (JadiASN, JadiBUMN, TOEFL Academy, …).
 * Bank soal (questions-apps.js) dibangun dari Product Knowledge & dimuat hanya saat host membutuhkannya.
 * Dipakai oleh Quiz Interaktif & Balapan Peta.
 */
(() => {
  "use strict";
  const C = window.CQ;
  if (!C) return;
  const { Host, render, esc, Sfx, toast, setSessions, settingsCard } = C;

  let loading = null;
  const loadBank = () => window.APP_BANK ? Promise.resolve(window.APP_BANK) : (loading = loading || new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = "questions-apps.js?v=2"; s.onload = () => res(window.APP_BANK); s.onerror = () => { loading = null; rej(new Error("gagal memuat")); };
    document.head.appendChild(s);
  }));

  const proLoad = {};
  const loadPro = (file, g) => window[g] ? Promise.resolve(window[g]) : (proLoad[g] = proLoad[g] || new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = file; s.onload = () => res(window[g]); s.onerror = () => { proLoad[g] = null; rej(new Error("gagal memuat")); };
    document.head.appendChild(s);
  }));
  const loadSeo = () => loadPro("questions-seo.js?v=2", "SEO_BANK");
  const loadCorp = () => loadPro("questions-corp.js?v=2", "CORP_BANK");
  const loadPk15 = () => loadPro("questions-pk15.js?v=1", "PK15_BANK");
  const LV_MULT = { easy: 1, normal: 1.25, hard: 1.5, master: 2 };

  // Langkah: pilih aplikasi → pilih jenis soal → lanjut
  Host.pickSource = async function (modeLabel, onDone, onBack) {
    render(`<div class="center"><div class="spinner"></div><p>Memuat bank soal…</p></div>`);
    let bank, seo = null, corp = null, pk15 = null;
    try { [bank, seo, corp, pk15] = await Promise.all([loadBank(), loadSeo().catch(() => null), loadCorp().catch(() => null), loadPk15().catch(() => null)]); } catch { toast("Bank soal aplikasi gagal dimuat — memakai soal bawaan."); this.src = null; return onDone(); }
    const seoN = seo ? seo.q.length : 0;
    const apps = bank.apps.filter((a) => a.types.length);
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="kicker">${modeLabel} · pilih soal</div>
        <h1 class="logo" style="font-size:clamp(28px,4vw,46px)">Soal dari <span class="hl">aplikasi</span> apa?</h1>
        <div class="appgrid">
          <button class="appcard seo-pro" data-s="seo-pro"><span class="app-logo def">🔎</span><b>SEO Mastery</b><small>${seoN} soal · ${seo ? seo.topics.length : 0} topik SEO · level Easy, Normal, Hard, Master</small></button>
          <button class="appcard seo-pro corp-pro" data-s="corp-pro"><span class="app-logo def">🧠</span><b>PT Cerebrum Edukanesia Nusantara</b><small>${corp ? corp.q.length : 0} soal · profil, visi-misi, IMPACT, 14 aplikasi, budaya · Easy–Master</small></button>
          <button class="appcard seo-pro corp-pro" data-s="pk15-pro"><span class="app-logo def">📦</span><b>Product Knowledge 15 Aplikasi</b><small>${pk15 ? pk15.q.length : 0} soal · ${pk15 ? pk15.topics.length - 1 : 0} aplikasi + fitur bersama · Easy–Master</small></button>
          <button class="appcard def" data-s=""><span class="app-logo def">⭐</span><b>Soal bawaan</b><small>Product Knowledge, UTBK, CPNS, SEO${modeLabel.includes("Peta") ? " + HOTS dengan clue" : ""}</small></button>
          ${apps.map((a) => `<button class="appcard" data-s="${a.slug}"><img class="app-logo" src="${a.logo}" alt="" loading="lazy"><b>${esc(a.nama)}</b><small>${a.types.reduce((n, t) => n + t.n, 0)} soal · ${a.types.map((t) => esc(t.nama)).join(", ")}</small></button>`).join("")}
        </div>
        <button class="btn ghost" id="back">← Kembali</button>
      </div>`);
    document.querySelectorAll(".appcard").forEach((b) => b.onclick = () => {
      Sfx.tick();
      if (!b.dataset.s) { this.src = null; return onDone(); }
      if (b.dataset.s === "corp-pro") { if (!corp) { toast("Soal Cerebrum Corp gagal dimuat, coba lagi."); return; } return this.pickSeo(corp, modeLabel, onDone, () => this.pickSource(modeLabel, onDone, onBack)); }
      if (b.dataset.s === "pk15-pro") { if (!pk15) { toast("Soal Product Knowledge gagal dimuat, coba lagi."); return; } return this.pickSeo(pk15, modeLabel, onDone, () => this.pickSource(modeLabel, onDone, onBack)); }
      if (b.dataset.s === "seo-pro") { if (!seo) { toast("Soal SEO gagal dimuat, coba lagi."); return; } return this.pickSeo(seo, modeLabel, onDone, () => this.pickSource(modeLabel, onDone, onBack)); }
      this.pickTypes(apps.find((a) => a.slug === b.dataset.s), modeLabel, onDone, () => this.pickSource(modeLabel, onDone, onBack));
    });
    document.getElementById("back").onclick = () => onBack ? onBack() : this.chooseMode();
  };

  Host.pickTypes = function (app, modeLabel, onDone, onBack) {
    const on = new Set(app.types.map((t) => t.k));
    const draw = () => {
      const n = app.types.filter((t) => on.has(t.k)).reduce((a, t) => a + t.n, 0);
      document.getElementById("tsum").innerHTML = on.size ? `${on.size} jenis dipilih · <b>${n} soal</b> tersedia${modeLabel.includes("Quiz") ? ` · tiap jenis jadi 1 sesi` : ""}` : "Pilih minimal 1 jenis soal";
      document.getElementById("tgo").disabled = !on.size;
    };
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="kicker">${modeLabel} · ${esc(app.nama)}</div>
        <img class="app-logo big" src="${app.logo}" alt="">
        <h1 class="logo" style="font-size:clamp(26px,3.6vw,42px)">Pilih <span class="hl">jenis soal</span></h1>
        <p class="foot" style="margin:0;max-width:560px;text-align:center">${esc(app.desc || "")}</p>
        <div class="card" style="max-width:560px;width:100%">
          <div class="typelist">${app.types.map((t) => `<button class="typechip on" data-k="${t.k}"><span>${t.pk ? "📦" : "📘"} ${esc(t.nama)}</span><small>${t.n} soal</small></button>`).join("")}</div>
          <div class="muted" id="tsum"></div>
          <button class="btn green" id="tgo">Lanjut →</button>
        </div>
        <button class="btn ghost" id="back">← Pilih aplikasi lain</button>
      </div>`);
    document.querySelectorAll(".typechip").forEach((b) => b.onclick = () => {
      Sfx.tick(); const k = b.dataset.k;
      on.has(k) ? on.delete(k) : on.add(k); b.classList.toggle("on", on.has(k)); draw();
    });
    document.getElementById("tgo").onclick = () => {
      const types = app.types.filter((t) => on.has(t.k));
      this.src = { app: app.slug, appName: app.nama, types: types.map((t) => t.k), typeObjs: types, label: `${app.nama} — ${types.map((t) => t.nama).join(", ")}` };
      onDone();
    };
    document.getElementById("back").onclick = onBack;
    draw();
  };

  // SEO Mastery: pilih topik (boleh dikombinasikan) + level kesulitan
  Host.pickSeo = function (seo, modeLabel, onDone, onBack) {
    const B = seo.id === "corp" ? { name: "PT Cerebrum Edukanesia Nusantara", short: "Cerebrum Corp", tag: "Cerebrum" } : seo.id === "pk15" ? { name: "Product Knowledge 15 Aplikasi", short: "Product Knowledge", tag: "PK" } : { name: "SEO Mastery", short: "SEO", tag: "SEO" };
    const onT = new Set(seo.topics.map((t) => t.k)), onL = new Set(seo.levels.map((l) => l.k));
    const pool = () => seo.q.filter((q) => onT.has(q.cat) && onL.has(q.lv));
    const isQuiz = modeLabel.includes("Quiz");
    const draw = () => {
      const n = pool().length;
      document.getElementById("tsum").innerHTML = !onT.size || !onL.size ? "Pilih minimal 1 topik dan 1 level"
        : `${onT.size} topik × ${onL.size} level · <b>${n} soal</b> tersedia${isQuiz ? ` · tiap level jadi 1 sesi (Easy → Master, poin makin besar)` : ""}`;
      document.getElementById("tgo").disabled = !onT.size || !onL.size || !n;
      seo.levels.forEach((l) => { const el = document.querySelector(`.lvchip[data-k="${l.k}"] small`); if (el) el.textContent = `${seo.q.filter((q) => onT.has(q.cat) && q.lv === l.k).length} soal`; });
    };
    render(`
      <div class="center" style="justify-content:flex-start;padding-top:24px">
        <div class="kicker">${modeLabel} · ${esc(B.name)}</div>
        <h1 class="logo" style="font-size:clamp(26px,3.6vw,42px)">Soal <span class="hl">${esc(B.short)}</span></h1>
        <p class="foot" style="margin:0;max-width:560px;text-align:center">Gabungkan topik sesukamu, lalu pilih level kesulitannya.</p>
        <div class="card" style="max-width:560px;width:100%">
          <b>Topik</b>
          <div class="typelist">${seo.topics.map((t) => `<button class="typechip on" data-k="${t.k}"><span>${t.icon} ${esc(t.nama)}</span><small>${seo.q.filter((q) => q.cat === t.k).length} soal</small></button>`).join("")}</div>
          <b>Level</b>
          <div class="lvlist">${seo.levels.map((l) => `<button class="typechip lvchip on lv-${l.k}" data-k="${l.k}"><span>${l.icon} ${l.nama}</span><small></small></button>`).join("")}</div>
          <div class="muted" id="tsum"></div>
          <button class="btn green" id="tgo">Lanjut →</button>
        </div>
        <button class="btn ghost" id="back">← Pilih soal lain</button>
      </div>`);
    document.querySelectorAll(".typechip").forEach((b) => b.onclick = () => {
      Sfx.tick(); const set = b.classList.contains("lvchip") ? onL : onT, k = b.dataset.k;
      set.has(k) ? set.delete(k) : set.add(k); b.classList.toggle("on", set.has(k)); draw();
    });
    document.getElementById("tgo").onclick = () => {
      const topics = seo.topics.filter((t) => onT.has(t.k)), levels = seo.levels.filter((l) => onL.has(l.k));
      this.src = { app: "seo-pro", pro: B, appName: B.name, types: topics.map((t) => t.k), typeObjs: topics, levels, pool: pool(),
        label: `${B.name} — ${topics.map((t) => t.nama).join(", ")} · ${levels.map((l) => l.nama).join("/")}` };
      onDone();
    };
    document.getElementById("back").onclick = onBack;
    draw();
  };

  // Quiz Interaktif: pilih soal dulu; soal aplikasi → setiap jenis soal = 1 sesi
  const origClassic = Host.classicSetup;
  Host.classicSetup = function () {
    this.pickSource("🏆 Quiz Interaktif", () => {
      if (!this.src) return origClassic.call(this);
      if (this.src.app === "seo-pro") {
        const topics = this.src.typeObjs.map((t) => t.nama).join(", ");
        const list = this.src.levels.map((l) => ({ cat: "lv:" + l.k, name: `Level ${l.nama}`, emoji: l.icon, mult: LV_MULT[l.k] || 1, desc: `${this.src.pro.tag} · ${topics}` }));
        const pool = this.src.pool.map((q) => ({ ...q, cat: "lv:" + q.lv }));
        this.mode = "classic"; setSessions(list, () => pool);
        return settingsCard(`${esc(this.src.pro.short)} <span class="hl">Quiz</span>`, "Buat Room →", (n, t) => { this.perSess = n; this.nQ = n * list.length; this.time = t; this.open(); }, { sessions: true });
      }
      const MULT = [1, 1.25, 1.5, 2];
      const list = this.src.typeObjs.slice(0, 4).map((t, i) => ({ cat: t.k, name: t.nama, emoji: t.pk ? "📦" : ["📘", "📗", "📙", "📕"][i], mult: MULT[i], desc: `${this.src.appName} · ${t.nama}` }));
      this.mode = "classic"; setSessions(list, () => window.APP_BANK.q);
      settingsCard(`${esc(this.src.appName)} <span class="hl">Quiz</span>`, "Buat Room →", (n, t) => { this.perSess = n; this.nQ = n * list.length; this.time = t; this.open(); }, { sessions: true });
    }, () => this.chooseMode());
  };
})();
