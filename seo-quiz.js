/* Cerebrum Quiz — mode "SEO Squad": quiz khusus Team SEOBRUM.
 * 3 ronde (Bikin Artikel · Tools SEO · Teknis & Strategi), tiap ronde punya juara 1-2-3.
 * Setiap soal punya gambar ilustrasi (SVG orisinal, digambar di sini — bukan logo/tangkapan layar
 * tool asli). Banyak soal menunjuk bagian gambar yang DITANDAI (kotak lime + tanda "?").
 * Memakai mesin sesi dari app.js lewat window.CQ.
 */
(() => {
  "use strict";

  // =========================================================
  //  GAMBAR (SVG)
  // =========================================================
  const HL = "#d4ff3a";
  const X = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const wrap = (body, bg = "#1b1b2b") =>
    `<svg viewBox="0 0 400 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ilustrasi soal" font-family="Archivo, system-ui, sans-serif">
      <rect width="400" height="240" rx="14" fill="${bg}"/>${body}</svg>`;
  // kotak sorot + tanda tanya
  const mark = (x, y, w, h) => `
    <rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="6" fill="${HL}" fill-opacity=".12" stroke="${HL}" stroke-width="3" stroke-dasharray="7 4">
      <animate attributeName="stroke-dashoffset" from="0" to="22" dur="1.2s" repeatCount="indefinite"/></rect>
    <g transform="translate(${Math.min(x + w - 6, 366)},${Math.max(y - 18, 2)})"><circle cx="13" cy="13" r="13" fill="${HL}" stroke="#111" stroke-width="2"/>
      <text x="13" y="19" text-anchor="middle" font-size="17" font-weight="900" fill="#111">?</text></g>`;
  const bar = (x, y, w, h = 6, c = "#d6d6dc") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${c}"/>`;
  const txt = (x, y, s, size = 11, c = "#222", w = 600, anchor = "start") =>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill="${c}" text-anchor="${anchor}">${X(s)}</text>`;
  const emo = (x, y, e, size = 28) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle">${e}</text>`;

  // Halaman hasil pencarian (generik)
  function serp(o) {
    const q = o.q || "cara daftar cpns 2026";
    let b = `<rect x="10" y="10" width="380" height="220" rx="10" fill="#fff"/>
      <rect x="24" y="20" width="300" height="24" rx="12" fill="#fff" stroke="#dadce0"/>${txt(40, 36, q, 11, "#333", 500)}
      <circle cx="306" cy="31" r="5" fill="none" stroke="#6b7cff" stroke-width="2"/><line x1="310" y1="35" x2="314" y2="39" stroke="#6b7cff" stroke-width="2"/>`;
    let y = 58; let m = "";
    const result = (yy, i) => {
      const r = { url: [40, yy, 120, 10], title: [40, yy + 8, 260, 14], desc: [40, yy + 26, 300, 16] };
      b += (o.h === "rank" ? `<circle cx="28" cy="${yy + 14}" r="9" fill="#eef"/>${txt(28, yy + 18, String(i + 1), 10, "#335", 800, "middle")}` : "") +
        `${txt(40, yy + 7, i === 0 ? "jadiasn.id › blog › cpns" : ["situs-lain.com › artikel", "contoh.co.id › info"][i - 1] || "web.id", 8.5, "#4d5156", 500)}
         ${txt(40, yy + 20, i === 0 ? "Cara Daftar CPNS 2026: Syarat & Jadwal Lengkap" : "Panduan Lengkap Pendaftaran CPNS Terbaru", 12.5, "#1a0dab", 700)}
         ${i === 0 && o.h === "rich" ? txt(40, yy + 33, "★★★★★ 4,8 · 1.204 ulasan", 9, "#e8a400", 700) : ""}
         ${bar(40, yy + (i === 0 && o.h === "rich" ? 38 : 28), 300, 5)}${bar(40, yy + (i === 0 && o.h === "rich" ? 46 : 36), 230, 5)}`;
      return r;
    };
    if (o.h === "snippet" || o.h === "ai") {
      const isAi = o.h === "ai";
      b += `<rect x="24" y="${y}" width="352" height="60" rx="8" fill="${isAi ? "#f3efff" : "#f1f3f4"}"/>
        ${txt(34, y + 16, isAi ? "✨ Ringkasan AI" : "Syarat daftar CPNS 2026:", 10.5, isAi ? "#5b3cc4" : "#202124", 800)}
        ${bar(34, y + 24, 320, 5, "#c9c9d6")}${bar(34, y + 33, 290, 5, "#c9c9d6")}${bar(34, y + 42, 250, 5, "#c9c9d6")}`;
      m = mark(24, y, 352, 60); y += 72;
    }
    const r0 = result(y, 0); y += o.h === "rich" ? 58 : 50;
    if (o.h === "paa") {
      b += `${txt(24, y + 4, "Pertanyaan terkait", 11, "#202124", 800)}`;
      ["Kapan pendaftaran CPNS dibuka?", "Berapa passing grade SKD?"].forEach((t, i) => {
        b += `<line x1="24" x2="376" y1="${y + 12 + i * 20}" y2="${y + 12 + i * 20}" stroke="#e5e5e5"/>${txt(28, y + 26 + i * 20, t, 10, "#333", 500)}${txt(368, y + 26 + i * 20, "⌄", 12, "#555", 700, "end")}`;
      });
      m = mark(22, y - 8, 356, 56); y += 58;
    }
    if (y < 190) result(y, 1);
    if (o.h === "title") m = mark(...r0.title);
    if (o.h === "desc") m = mark(...r0.desc);
    if (o.h === "url") m = mark(...r0.url);
    if (o.h === "rich") m = mark(38, r0.title[1] + 14, 140, 12);
    if (o.h === "rank") m = mark(17, r0.url[1] + 3, 22, 22);
    return wrap(b + m, "#e8eaf6");
  }

  // Jendela kode / file
  function code(o) {
    const lines = o.lines || [];
    let b = `<rect x="10" y="10" width="380" height="220" rx="10" fill="#0f1020"/>
      <rect x="10" y="10" width="380" height="26" rx="10" fill="#1d1f38"/><rect x="10" y="26" width="380" height="10" fill="#1d1f38"/>
      <circle cx="28" cy="23" r="5" fill="#ff5f57"/><circle cx="44" cy="23" r="5" fill="#febc2e"/><circle cx="60" cy="23" r="5" fill="#28c840"/>
      ${txt(200, 27, o.title || "index.html", 10.5, "#a5a8d6", 600, "middle")}`;
    const step = Math.min(24, 170 / Math.max(1, lines.length));
    lines.forEach((l, i) => {
      const y = 58 + i * step;
      b += `<text x="22" y="${y}" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="${l.length > 46 ? 9.5 : 11}" fill="${i === o.hl ? "#fff" : "#c7cbe8"}" font-weight="${i === o.hl ? 700 : 500}">${X(l)}</text>`;
    });
    const m = o.hl != null && o.hl >= 0 ? mark(18, 58 + o.hl * step - 13, 360, 18) : "";
    return wrap(b + m);
  }

  // Kerangka artikel
  function doc(o) {
    let b = `<rect x="70" y="10" width="260" height="220" rx="8" fill="#fff"/>`;
    const L = (y, t) => `<rect x="34" y="${y - 9}" width="28" height="13" rx="3" fill="#2c2c44"/>${txt(48, y + 1, t, 8.5, "#d4ff3a", 800, "middle")}`;
    const parts = {
      h1: [86, 22, 220, 14], intro: [86, 44, 228, 22], h2: [86, 74, 170, 10], img: [86, 92, 110, 50],
      para: [204, 92, 112, 50], h3: [86, 152, 130, 8], list: [86, 166, 160, 26], cta: [86, 200, 120, 20],
    };
    b += `${L(31, "H1")}${bar(86, 22, 220, 14, "#22223a")}${txt(86, 50, "Penulis · 6 menit baca", 7, "#999", 600)}
      ${bar(86, 55, 228, 4)}${bar(86, 62, 200, 4)}
      ${L(80, "H2")}${bar(86, 74, 170, 10, "#3a3a5c")}
      <rect x="86" y="92" width="110" height="50" rx="4" fill="#e6e8ff"/>${emo(141, 124, "🖼️", 22)}
      <rect x="150" y="96" width="40" height="12" rx="3" fill="#fff"/>${txt(170, 105, 'alt=""', 7.5, "#c0392b", 800, "middle")}
      ${bar(204, 94, 110, 4)}${bar(204, 101, 104, 4)}${bar(204, 108, 110, 4)}${bar(204, 115, 98, 4)}${bar(204, 122, 108, 4)}${bar(204, 129, 90, 4)}${bar(204, 136, 104, 4)}
      ${L(157, "H3")}${bar(86, 152, 130, 8, "#55557a")}
      ${[0, 1, 2].map((i) => `<circle cx="90" cy="${170 + i * 9}" r="2" fill="#555"/>${bar(96, 168 + i * 9, 120 - i * 18, 4)}`).join("")}
      <rect x="86" y="200" width="120" height="20" rx="4" fill="${HL}"/>${txt(146, 214, "Coba Tryout Gratis →", 8.5, "#111", 800, "middle")}`;
    const m = o.h && parts[o.h] ? mark(...parts[o.h]) : "";
    return wrap(b + m);
  }

  // Grafik garis / batang
  function chart(o) {
    const k = o.kind || "up";
    let b = `<rect x="10" y="10" width="380" height="220" rx="10" fill="#14142a"/>${txt(24, 34, o.label || "Klik organik", 12, "#e5e7ff", 800)}
      <line x1="40" y1="200" x2="372" y2="200" stroke="#3a3a5c"/><line x1="40" y1="50" x2="40" y2="200" stroke="#3a3a5c"/>`;
    const pts = {
      up: [[40, 185], [90, 178], [140, 170], [190, 150], [240, 130], [290, 100], [340, 80], [372, 62]],
      down: [[40, 90], [90, 86], [140, 92], [190, 88], [230, 95], [250, 160], [300, 170], [372, 172]],
      season: [[40, 170], [70, 120], [100, 175], [140, 178], [175, 70], [205, 165], [250, 175], [285, 60], [320, 160], [372, 172]],
    };
    if (k === "bars") {
      (o.vals || [60, 110, 40, 140, 90]).forEach((v, i) => {
        const x = 62 + i * 62;
        b += `<rect x="${x}" y="${200 - v}" width="36" height="${v}" rx="4" fill="${i === o.hl ? HL : "#6b6bff"}"/>${txt(x + 18, 214, (o.names || [])[i] || "", 8, "#aab", 700, "middle")}`;
      });
    } else {
      const p = pts[k];
      b += `<polyline points="${p.map((q) => q.join(",")).join(" ")}" fill="none" stroke="${HL}" stroke-width="3.5" stroke-linejoin="round"/>
        <polygon points="${p.map((q) => q.join(",")).join(" ")} 372,200 40,200" fill="${HL}" fill-opacity=".1"/>`;
      if (k === "down") b += `${emo(246, 128, "⚡", 26)}${txt(262, 120, o.note || "?", 11, "#ffb4a8", 800)}`;
      if (k === "season") b += `${txt(175, 62, "100", 10, HL, 800, "middle")}${txt(285, 52, "100", 10, HL, 800, "middle")}`;
    }
    return wrap(b);
  }

  // Meteran skor 0–100
  function gauge(o) {
    const v = Math.max(0, Math.min(100, o.v ?? 50)); const a = Math.PI * (1 - v / 100);
    const cx = 200, cy = 170, r = 100;
    const arc = (from, to, c) => {
      const p = (t) => [cx + r * Math.cos(Math.PI * (1 - t)), cy - r * Math.sin(Math.PI * (1 - t))];
      const [x1, y1] = p(from), [x2, y2] = p(to);
      return `<path d="M${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2}" stroke="${c}" stroke-width="18" fill="none"/>`;
    };
    const zones = o.invert ? [["#2ecc71", 0, .33], ["#f5a623", .33, .66], ["#ff5a47", .66, 1]] : [["#ff5a47", 0, .5], ["#f5a623", .5, .9], ["#2ecc71", .9, 1]];
    let b = `<rect x="10" y="10" width="380" height="220" rx="10" fill="#14142a"/>${txt(200, 36, o.title || "", 12, "#e5e7ff", 800, "middle")}
      ${zones.map(([c, f, t]) => arc(f, t, c)).join("")}
      <line x1="${cx}" y1="${cy}" x2="${cx + 80 * Math.cos(a)}" y2="${cy - 80 * Math.sin(a)}" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="8" fill="#fff"/>${txt(cx, 212, o.label || String(v), 22, "#fff", 900, "middle")}`;
    if (o.sub) b += txt(cx, 228, o.sub, 9.5, "#aab", 600, "middle");
    return wrap(b);
  }

  // Kartu metrik (gaya dasbor)
  function metrics(o) {
    const cards = o.cards || [];
    let b = `<rect x="10" y="10" width="380" height="220" rx="10" fill="#f4f5fb"/>${txt(24, 34, o.title || "Performa", 12, "#222", 800)}`;
    const cols = ["#4f6bff", "#7c3aed", "#0ea5a4", "#f08a24"];
    cards.forEach((c, i) => {
      const x = 22 + (i % 2) * 182, y = 48 + Math.floor(i / 2) * 86;
      b += `<rect x="${x}" y="${y}" width="174" height="76" rx="8" fill="${cols[i % 4]}"/>${txt(x + 12, y + 22, c.l, 10.5, "#fff", 700)}${txt(x + 12, y + 56, c.v, 24, "#fff", 900)}`;
      if (i === o.hl) b += mark(x, y, 174, 76);
    });
    return wrap(b);
  }

  // Indikator lampu (gaya plugin SEO)
  function lights(o) {
    let b = `<rect x="40" y="16" width="320" height="208" rx="10" fill="#fff"/>${txt(58, 42, o.title || "Analisis", 13, "#222", 800)}`;
    (o.rows || []).forEach((r, i) => {
      const y = 70 + i * 34; const col = { g: "#2ecc71", o: "#f5a623", r: "#ff5a47" }[r.c] || "#ccc";
      b += `<circle cx="66" cy="${y - 4}" r="9" fill="${col}"/>${txt(84, y, r.t, 11, "#333", 600)}`;
    });
    return wrap(b);
  }

  // Diagram tautan
  function graph(o) {
    const node = (x, y, label, e, big) => `<circle cx="${x}" cy="${y}" r="${big ? 34 : 24}" fill="${big ? HL : "#2a2a48"}" stroke="${big ? "#111" : "#6b6bff"}" stroke-width="2"/>
      ${emo(x, y + (big ? 9 : 7), e, big ? 24 : 18)}${txt(x, y + (big ? 50 : 38), label, 9.5, "#e5e7ff", 700, "middle")}`;
    const arrow = (x1, y1, x2, y2, dash) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#9aa0ff" stroke-width="2.5" ${dash ? 'stroke-dasharray="6 5"' : ""} marker-end="url(#ah)"/>`;
    let b = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#9aa0ff"/></marker></defs>`;
    const k = o.kind;
    if (k === "backlink") {
      b += node(70, 42, "situs lain", "🌐") + node(120, 118, "media berita", "📰") + node(70, 190, "kampus", "🎓") + node(300, 118, "situsmu", "🏠", true);
      b += arrow(96, 50, 262, 108) + arrow(146, 118, 262, 118) + arrow(96, 182, 262, 128);
    } else if (k === "internal") {
      b += `<rect x="30" y="20" width="340" height="196" rx="16" fill="none" stroke="#6b6bff" stroke-dasharray="6 6"/>${txt(46, 40, "situsmu.id", 10, "#9aa0ff", 800)}`;
      b += node(110, 90, "artikel A", "📄") + node(290, 90, "artikel B", "📄") + node(200, 168, "artikel C", "📄");
      b += arrow(136, 90, 262, 90) + arrow(280, 114, 222, 150) + arrow(180, 150, 120, 114);
    } else if (k === "cluster") {
      const c = [200, 120]; b += node(...c, "pillar", "🏛️", true);
      [[70, 50], [330, 50], [60, 160], [340, 160], [200, 30], [200, 212]].forEach(([x, y], i) => {
        b += `<line x1="${c[0]}" y1="${c[1]}" x2="${x}" y2="${y}" stroke="#6b6bff" stroke-width="2"/>`;
        b += `<circle cx="${x}" cy="${y}" r="17" fill="#2a2a48" stroke="#9aa0ff" stroke-width="2"/>${emo(x, y + 6, "📄", 14)}`;
      });
      b = b.replace(node(...c, "pillar", "🏛️", true), "") + node(...c, "pillar", "🏛️", true);
    } else if (k === "cannib") {
      b += node(80, 70, "artikel 1", "📄") + node(80, 175, "artikel 2", "📄") + node(300, 120, "keyword sama", "🎯", true);
      b += arrow(106, 78, 262, 110) + arrow(106, 168, 262, 130) + emo(190, 132, "⚔️", 26);
    }
    return wrap(b);
  }

  // Desktop vs ponsel
  function devices(o) {
    let b = `<rect x="40" y="40" width="200" height="130" rx="8" fill="#2a2a48" stroke="#6b6bff" stroke-width="3"/><rect x="120" y="170" width="40" height="18" fill="#3a3a5c"/><rect x="95" y="186" width="90" height="8" rx="4" fill="#3a3a5c"/>
      ${bar(56, 58, 120, 10, "#9aa0ff")}${bar(56, 76, 168, 5, "#55557a")}${bar(56, 86, 150, 5, "#55557a")}${bar(56, 96, 160, 5, "#55557a")}${txt(140, 162, "desktop", 10, "#aab", 700, "middle")}
      <rect x="282" y="48" width="78" height="150" rx="12" fill="#2a2a48" stroke="${HL}" stroke-width="3"/>${bar(294, 66, 54, 8, "#9aa0ff")}${bar(294, 82, 54, 5, "#55557a")}${bar(294, 92, 46, 5, "#55557a")}${txt(321, 188, "mobile", 10, HL, 800, "middle")}`;
    if (o.h === "mobile") b += mark(282, 48, 78, 150);
    return wrap(b);
  }

  // Robot perayap (crawler)
  function bot(o) {
    let b = "";
    [[60, 60], [150, 40], [250, 60], [330, 110], [90, 170], [210, 180]].forEach(([x, y], i) => {
      b += `<rect x="${x - 20}" y="${y - 24}" width="40" height="48" rx="4" fill="${o.bad && o.bad.includes(i) ? "#4a2430" : "#2a2a48"}" stroke="#6b6bff"/>${bar(x - 12, y - 14, 24, 4, "#9aa0ff")}${bar(x - 12, y - 6, 20, 3, "#55557a")}${bar(x - 12, y, 22, 3, "#55557a")}`;
      if (o.bad && o.bad.includes(i)) b += emo(x, y + 16, "⚠️", 14);
    });
    b += emo(200, 128, "🤖", 52) + `<path d="M60 60 Q 130 110 150 40 T 250 60 T 330 110" stroke="${HL}" stroke-width="2" stroke-dasharray="5 6" fill="none"/>`;
    if (o.sign) b += `<rect x="262" y="176" width="116" height="36" rx="6" fill="${HL}"/>${txt(320, 199, o.sign, 11, "#111", 800, "middle")}`;
    return wrap(b);
  }

  // Deretan ikon + label
  function icons(o) {
    const items = o.items || []; const w = 380 / items.length;
    let b = items.map((it, i) => {
      const cx = 10 + w * i + w / 2;
      return `<rect x="${10 + w * i + 6}" y="40" width="${w - 12}" height="150" rx="12" fill="#24243e" stroke="${i === o.hl ? HL : "#3a3a5c"}" stroke-width="${i === o.hl ? 3 : 1.5}"/>
        ${emo(cx, 118, it.e, 46)}${txt(cx, 168, it.t, items.length > 3 ? 10.5 : 12, "#e5e7ff", 800, "middle")}`;
    }).join("");
    if (o.title) b += txt(200, 28, o.title, 12, "#e5e7ff", 800, "middle");
    if (o.hl != null) b += `<g transform="translate(${10 + w * o.hl + w - 20},26)"><circle cx="13" cy="13" r="13" fill="${HL}" stroke="#111" stroke-width="2"/><text x="13" y="19" text-anchor="middle" font-size="17" font-weight="900" fill="#111">?</text></g>`;
    return wrap(b);
  }

  // Bilah alamat browser
  function url(o) {
    const parts = o.parts || ["https://", "jadiasn.id", "/blog/", "cara-daftar-cpns-2026"];
    let b = `<rect x="16" y="70" width="368" height="64" rx="12" fill="#fff"/>${emo(40, 110, "🔒", 18)}`;
    let x = 58; const pos = [];
    parts.forEach((p, i) => {
      const w = p.length * 7.1;
      b += `<text x="${x}" y="108" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="12" font-weight="${i === o.hl ? 800 : 500}" fill="${i === o.hl ? "#111" : "#555"}">${X(p)}</text>`;
      pos.push([x, w]); x += w;
    });
    if (o.hl != null) b += mark(pos[o.hl][0] - 2, 94, pos[o.hl][1] + 4, 20);
    if (o.caption) b += txt(200, 170, o.caption, 12, "#e5e7ff", 700, "middle");
    return wrap(b);
  }

  // Diagram Venn (gap konten)
  function venn(o) {
    const b = `<circle cx="160" cy="125" r="80" fill="#6b6bff" fill-opacity=".35" stroke="#9aa0ff" stroke-width="2"/>
      <circle cx="245" cy="125" r="80" fill="${HL}" fill-opacity=".22" stroke="${HL}" stroke-width="2"/>
      ${txt(125, 120, o.a || "Situsmu", 12, "#fff", 800, "middle")}${txt(285, 120, o.b || "Kompetitor", 12, "#fff", 800, "middle")}
      ${txt(285, 138, "keyword", 9.5, "#e5e7ff", 600, "middle")}${txt(125, 138, "keyword", 9.5, "#e5e7ff", 600, "middle")}${mark(258, 150, 60, 30)}`;
    return wrap(b);
  }

  const T = { serp, code, doc, chart, gauge, metrics, lights, graph, devices, bot, icons, url, venn };
  window.seoImg = (spec) => { try { return (T[spec && spec.t] || (() => ""))(spec || {}); } catch (e) { console.warn(e); return ""; } };

  // =========================================================
  //  SOAL (3 ronde)
  // =========================================================
  const SEO_SESS = [
    { cat: "tulis", name: "Bikin Artikel", emoji: "✍️", mult: 1, desc: "Struktur, judul, keyword & CTA — artikel yang disukai pembaca & Google." },
    { cat: "tools", name: "Tools SEO", emoji: "🧰", mult: 1, desc: "Ahrefs, Search Console, Yoast, Trends, PageSpeed & kawan-kawan." },
    { cat: "teknis", name: "Teknis & Strategi", emoji: "⚙️", mult: 1, desc: "robots, canonical, Core Web Vitals, pillar & cluster." },
  ];

  window.SEO_QUESTIONS = [
    // ---------------- RONDE 1 · BIKIN ARTIKEL ----------------
    { cat: "tulis", img: { t: "doc", h: "h1" }, q: "Elemen judul utama yang ditandai sebaiknya dipakai berapa kali dalam satu halaman?", e: "Satu halaman cukup punya satu H1 berisi topik utama/keyword, seperti judul buku. Subjudul lainnya pakai H2 dan H3.", a: ["Satu kali", "Tiga kali", "Di setiap paragraf", "Tidak perlu dipakai"], c: 0, f: "Satu H1 per halaman, berisi topik utama/keyword." },
    { cat: "tulis", img: { t: "doc", h: "h2" }, q: "Subjudul utama yang ditandai idealnya memakai tag…", e: "Subjudul utama memakai H2, dan bagian di bawahnya memakai H3. Urutan heading yang rapi memudahkan pembaca dan Google memahami struktur artikel.", a: ["H2", "H1", "H5", "<p>"], c: 0, f: "H2 untuk subjudul utama, H3 untuk sub-subjudul." },
    { cat: "tulis", img: { t: "doc", h: "img" }, q: "Agar gambar yang ditandai bisa dipahami mesin pencari & pembaca tunanetra, isi atribut…", e: "Atribut alt menjelaskan isi gambar dengan kata-kata. Google bisa 'membaca' gambar, dan pembaca tunanetra bisa mendengarnya lewat screen reader.", a: ["alt", "title tag", "class", "style"], c: 0, f: "Alt text singkat yang menjelaskan isi gambar (boleh memuat keyword secara wajar)." },
    { cat: "tulis", img: { t: "doc", h: "intro" }, q: "Selain di judul, fokus keyword sebaiknya muncul pertama kali di bagian yang ditandai, yaitu…", e: "Sebutkan fokus keyword di paragraf pembuka, supaya pembaca dan Google langsung tahu artikel ini membahas apa.", a: ["Paragraf pembuka", "Footer", "Daftar pustaka", "Komentar pembaca"], c: 0 },
    { cat: "tulis", img: { t: "doc", h: "cta" }, q: "Tombol yang ditandai di akhir artikel berfungsi sebagai…", e: "CTA (Call to Action) mengajak pembaca melakukan langkah berikutnya, misalnya coba tryout gratis atau unduh aplikasi JadiASN.", a: ["CTA: ajakan untuk bertindak", "Hiasan agar artikel terlihat penuh", "Tempat menaruh keyword tambahan", "Penanda posisi iklan banner"], c: 0, f: "Mis. mengarahkan ke tryout gratis atau unduh aplikasi JadiASN." },
    { cat: "tulis", img: { t: "doc", h: "para" }, q: "Paragraf yang ditandai terlalu panjang. Agar keterbacaan baik, satu paragraf idealnya…", e: "Paragraf yang terlalu panjang melelahkan, apalagi di HP. Usahakan maksimal ±150 kata, idealnya 2–4 kalimat per paragraf.", a: ["Maksimal ±150 kata", "Minimal 500 kata", "Satu halaman penuh", "Tanpa batas"], c: 0, f: "Paragraf pendek (2–4 kalimat) lebih mudah dibaca di HP." },
    { cat: "tulis", img: { t: "doc", h: "list" }, q: "Format daftar poin seperti yang ditandai membantu artikel…", e: "Daftar poin membuat artikel mudah dipindai sekilas, dan Google sering mengambil format seperti ini untuk featured snippet.", a: ["Mudah dipindai & bisa jadi snippet", "Halaman menjadi lebih lambat dimuat", "Artikel jadi tidak terindeks Google", "Situs terkena penalti dari Google"], c: 0 },
    { cat: "tulis", img: { t: "serp", h: "title" }, q: "Teks biru yang ditandai di hasil pencarian umumnya diambil dari…", e: "Judul biru di hasil pencarian umumnya diambil dari tag <title> (SEO title), jadi buat judul yang jelas, memuat keyword, dan menarik diklik.", a: ["SEO title / tag <title>", "Nama file gambar utama", "Paragraf terakhir artikel", "Nama penulis artikel"], c: 0 },
    { cat: "tulis", img: { t: "serp", h: "desc" }, q: "Cuplikan teks yang ditandai biasanya berasal dari…", e: "Cuplikan di bawah judul biasanya diambil dari meta description. Tulis ringkasan yang menggoda, karena ini 'iklan mini' artikelmu.", a: ["Meta description", "Alt text gambar", "Slug URL artikel", "File robots.txt"], c: 0, f: "Google kadang menulis ulang cuplikan jika meta description kurang relevan." },
    { cat: "tulis", img: { t: "code", title: "<head>", lines: ["<head>", "  <title>Cara Daftar CPNS 2026: Syarat & Jadwal</title>", '  <meta name="description" content="...">', "</head>"], hl: 1 }, q: "Panjang judul SEO yang ditandai agar tidak terpotong di Google kira-kira…", e: "Judul sekitar 50–60 karakter biasanya tampil utuh. Kalau terlalu panjang, ujung judul terpotong menjadi '…'.", a: ["50–60 karakter", "10–15 karakter", "150–200 karakter", "300 karakter"], c: 0 },
    { cat: "tulis", img: { t: "url", hl: 3 }, q: "Bagian URL yang ditandai (slug) yang baik itu…", e: "Slug yang baik itu pendek, memakai tanda hubung, dan memuat keyword, misalnya /cara-daftar-cpns-2026. Mudah dibaca manusia dan Google.", a: ["Pendek, pakai tanda hubung, ada keyword", "Panjang dengan angka acak di akhirnya", "Memakai spasi & huruf kapital semua", "Berisi tanggal & jam terbit lengkap"], c: 0 },
    { cat: "tulis", img: { t: "icons", title: "Search intent", items: [{ e: "ℹ️", t: "Informasional" }, { e: "🧭", t: "Navigasional" }, { e: "🔍", t: "Komersial" }, { e: "🛒", t: "Transaksional" }] }, q: "Keyword \"cara daftar CPNS 2026\" termasuk search intent…", e: "'Cara daftar…' berarti orang sedang mencari informasi atau panduan, jadi intent-nya informasional. Jawab dengan artikel langkah demi langkah.", a: ["Informasional", "Navigasional", "Komersial", "Transaksional"], c: 0 },
    { cat: "tulis", img: { t: "serp", q: "syarat daftar cpns 2026", h: "rank" }, q: "Sebelum menulis, langkah terbaik untuk menyusun outline artikel adalah…", e: "Riset keyword dan lihat artikel yang sudah ranking di halaman 1. Dari situ kita tahu apa yang dicari pembaca dan apa yang bisa dibuat lebih baik.", a: ["Riset keyword & cek SERP", "Langsung menulis sepanjang mungkin", "Menyalin artikel kompetitor", "Menunggu ide datang sendiri"], c: 0 },
    { cat: "tulis", img: { t: "graph", kind: "internal" }, q: "Anchor text internal link yang paling baik adalah…", e: "Anchor text yang deskriptif ('syarat daftar CPNS') memberi tahu pembaca dan Google isi halaman tujuan. 'Klik di sini' tidak menjelaskan apa-apa.", a: ["Deskriptif: \"syarat daftar CPNS\"", "\"klik di sini\" agar singkat", "\"baca ini\" atau \"selengkapnya\"", "URL mentah tanpa teks penjelas"], c: 0 },
    { cat: "tulis", img: { t: "icons", title: "E-E-A-T", items: [{ e: "🧪", t: "Experience" }, { e: "🎓", t: "Expertise" }, { e: "🏛️", t: "Authority" }, { e: "🔒", t: "Trust" }] }, q: "Menurut Google, unsur E-E-A-T yang PALING penting adalah…", e: "Google menyebut Trust (kepercayaan) sebagai unsur paling penting dari E-E-A-T. Konten yang akurat dan jujur adalah fondasinya.", a: ["Trustworthiness", "Experience (pengalaman)", "Expertise (keahlian)", "Authoritativeness"], c: 0 },
    { cat: "tulis", img: { t: "icons", title: "Sumber data artikel CPNS", items: [{ e: "🏛️", t: "Situs resmi" }, { e: "💬", t: "Grup chat" }, { e: "📱", t: "Postingan viral" }, { e: "🤷", t: "Kata teman" }] }, q: "Data seperti passing grade SKD sebaiknya dikutip dari…", e: "Data resmi seperti passing grade harus dikutip dari sumber resmi (BKN/KemenPANRB) agar akurat dan dipercaya pembaca maupun Google.", a: ["Situs resmi BKN / KemenPANRB", "Grup chat alumni dan teman", "Postingan viral di media sosial", "Kata teman yang sudah lolos"], c: 0 },
    { cat: "tulis", img: { t: "chart", kind: "down", label: "Klik artikel lama", note: "trafik turun" }, q: "Artikel lama yang trafiknya turun terus sebaiknya…", e: "Perbarui artikelnya (data, tanggal, isi yang kurang), lalu minta Google mengindeks ulang lewat Search Console. Konten segar bisa naik lagi.", a: ["Diperbarui lalu minta indeks ulang", "Dihapus tanpa redirect apa pun", "Dibiarkan saja tanpa perubahan", "Judulnya diganti setiap hari"], c: 0 },
    { cat: "tulis", img: { t: "serp", h: "rich" }, q: "Bintang ulasan yang ditandai di hasil pencarian disebut…", e: "Bintang ulasan itu disebut rich result/rich snippet. Muncul dari structured data dan membuat hasil pencarian lebih menonjol.", a: ["Rich result", "Meta keyword", "Backlink dofollow", "Breadcrumb"], c: 0, f: "Muncul dari structured data yang sesuai pedoman Google." },

    // ---------------- RONDE 2 · TOOLS SEO ----------------
    { cat: "tools", img: { t: "lights", title: "Analisis SEO", rows: [{ c: "g", t: "Frasa kunci ada di judul SEO" }, { c: "o", t: "Meta description agak pendek" }, { c: "r", t: "Belum ada internal link" }, { c: "g", t: "Frasa kunci di paragraf pertama" }] }, q: "Plugin WordPress yang menilai SEO & keterbacaan dengan indikator lampu seperti ini adalah…", e: "Yoast SEO memakai lampu merah–oranye–hijau untuk menilai SEO dan keterbacaan. Target tim: semua lampu hijau.", a: ["Yoast SEO", "Elementor", "WooCommerce", "Akismet"], c: 0, f: "Target tim: semua lampu hijau 🟢." },
    { cat: "tools", img: { t: "lights", title: "Keterbacaan", rows: [{ c: "g", t: "Kata transisi cukup" }, { c: "r", t: "Kalimat terlalu panjang" }, { c: "o", t: "Kalimat pasif agak banyak" }] }, q: "Di Yoast, lampu MERAH berarti…", e: "Lampu merah artinya ada masalah yang perlu diperbaiki, oranye cukup tapi bisa ditingkatkan, dan hijau sudah baik.", a: ["Ada masalah yang perlu dibenahi", "Artikel sudah sempurna 100%", "Plugin Yoast sedang error", "Artikel sudah terindeks Google"], c: 0 },
    { cat: "tools", img: { t: "gauge", title: "Keyword Difficulty", v: 72, label: "KD 72", invert: true, sub: "skala 0–100" }, q: "Nilai KD 72 di Ahrefs menunjukkan keyword tersebut…", e: "KD (Keyword Difficulty) berskala 0–100. Angka 72 berarti persaingannya tinggi: perlu konten bagus dan banyak backlink untuk menembus halaman 1.", a: ["Sulit ranking (persaingan tinggi)", "Volume pencariannya sebanyak 72", "Sangat mudah untuk ranking", "Sudah ranking di posisi ke-72"], c: 0 },
    { cat: "tools", img: { t: "venn", a: "Situsmu", b: "Kompetitor" }, q: "Fitur Ahrefs untuk menemukan keyword milik kompetitor yang belum kita miliki (bagian ditandai) adalah…", e: "Content Gap membandingkan keyword kita dengan kompetitor dan menunjukkan keyword yang mereka punya tapi kita belum. Itu ide konten baru!", a: ["Content Gap", "Site Audit", "Rank Tracker", "Alerts"], c: 0 },
    { cat: "tools", img: { t: "metrics", title: "Ringkasan domain", cards: [{ l: "Domain Rating", v: "58" }, { l: "Backlinks", v: "12,4K" }, { l: "Referring domains", v: "1,1K" }, { l: "Organic traffic", v: "85K" }] }, q: "Fitur Ahrefs untuk menganalisis backlink & keyword organik sebuah domain adalah…", e: "Site Explorer dipakai untuk 'membedah' sebuah domain: backlink, referring domains, keyword organik, dan perkiraan trafiknya.", a: ["Site Explorer", "Keywords Explorer", "Content Explorer", "Web Explorer"], c: 0 },
    { cat: "tools", img: { t: "chart", kind: "bars", label: "Volume pencarian / bulan", vals: [60, 140, 40, 110, 80], names: ["kw 1", "kw 2", "kw 3", "kw 4", "kw 5"], hl: 1 }, q: "Untuk riset volume & tingkat kesulitan sebuah keyword di Ahrefs, gunakan…", e: "Keywords Explorer menampilkan volume pencarian, tingkat kesulitan (KD), dan ide keyword turunan.", a: ["Keywords Explorer", "Site Explorer Pro", "Site Audit Crawl", "Batch Analysis"], c: 0 },
    { cat: "tools", img: { t: "metrics", title: "Performa penelusuran", cards: [{ l: "Total klik", v: "8,2K" }, { l: "Total tayangan", v: "210K" }, { l: "CTR rata-rata", v: "3,9%" }, { l: "Posisi rata-rata", v: "12,4" }], hl: 2 }, q: "Metrik yang ditandai di Google Search Console dihitung dari…", e: "CTR = klik ÷ tayangan. Misalnya 39 klik dari 1.000 tayangan menghasilkan CTR 3,9%.", a: ["Klik ÷ tayangan", "Tayangan ÷ klik", "Klik × posisi", "Backlink ÷ halaman"], c: 0 },
    { cat: "tools", img: { t: "metrics", title: "Performa penelusuran", cards: [{ l: "Total klik", v: "8,2K" }, { l: "Total tayangan", v: "210K" }, { l: "CTR rata-rata", v: "3,9%" }, { l: "Posisi rata-rata", v: "3,2" }], hl: 3 }, q: "\"Posisi rata-rata 3,2\" di Search Console artinya…", e: "Posisi rata-rata 3,2 berarti halaman kita rata-rata muncul di sekitar urutan ke-3 hasil pencarian.", a: ["Rata-rata tampil di urutan ke-3", "Ada 3,2 ribu klik bulan ini", "Halaman sudah berumur 3 tahun", "Rasio klik (CTR) sebesar 3,2%"], c: 0 },
    { cat: "tools", img: { t: "url", parts: ["https://", "jadisekdin.id", "/blog/", "artikel-baru"], caption: "Artikel baru terbit — ingin cepat diindeks?" }, q: "Agar artikel baru cepat diindeks, di Google Search Console gunakan…", e: "Tempel URL di Inspeksi URL, lalu klik 'Minta pengindeksan' agar Google segera merayapi artikel baru.", a: ["Inspeksi URL → Minta pengindeksan", "Hapus sitemap lalu kirim ulang", "Buka laporan Tautan saja", "Pengaturan → Hapus properti"], c: 0 },
    { cat: "tools", img: { t: "code", title: "sitemap_index.xml", lines: ['<?xml version="1.0" encoding="UTF-8"?>', "<sitemapindex>", "  <sitemap>", "    <loc>/post-sitemap.xml</loc>", "  </sitemap>", "  <sitemap>", "    <loc>/page-sitemap.xml</loc>", "  </sitemap>", "</sitemapindex>"] }, q: "File seperti ini dikirim ke Google lewat laporan Search Console bernama…", e: "Sitemap.xml dikirim lewat laporan Sitemaps di Search Console, supaya Google tahu daftar halaman yang perlu diindeks.", a: ["Sitemaps", "Core Web Vitals", "Tautan", "Penghapusan"], c: 0 },
    { cat: "tools", img: { t: "chart", kind: "season", label: "Minat penelusuran: \"pendaftaran cpns\"" }, q: "Grafik minat musiman seperti ini (nilai puncak = 100) dilihat di…", e: "Google Trends menampilkan minat pencarian dari waktu ke waktu. Nilai 100 adalah titik paling populer di periode itu, berguna untuk mengatur waktu publikasi.", a: ["Google Trends", "Google Docs", "Google Maps", "Google Ads Editor"], c: 0, f: "Nilai 100 = puncak popularitas relatif pada periode itu." },
    { cat: "tools", img: { t: "gauge", title: "Skor performa (mobile)", v: 92, label: "92", sub: "LCP · INP · CLS" }, q: "Tools gratis Google untuk mengukur skor kecepatan & Core Web Vitals sebuah halaman adalah…", e: "PageSpeed Insights (gratis dari Google) memberi skor kecepatan 0–100 dan data Core Web Vitals (LCP, INP, CLS).", a: ["PageSpeed Insights", "Google Trends Explore", "Google Forms Survey", "Looker Studio Report"], c: 0 },
    { cat: "tools", img: { t: "bot", bad: [2, 4], sign: "SEO Spider" }, q: "Tool \"SEO Spider\" yang meng-crawl situs untuk menemukan broken link & masalah teknis adalah…", e: "Screaming Frog SEO Spider meng-crawl situs seperti robot Google untuk menemukan broken link, judul ganda, redirect, dan lain-lain. Versi gratisnya sampai 500 URL.", a: ["Screaming Frog", "Canva Pro Design", "Grammarly Premium", "Trello Board"], c: 0, f: "Versi gratisnya bisa meng-crawl hingga 500 URL." },
    { cat: "tools", img: { t: "metrics", title: "Ringkasan GA4", cards: [{ l: "Pengguna aktif", v: "12K" }, { l: "Sesi", v: "19K" }, { l: "Engagement rate", v: "61%" }, { l: "Durasi rata-rata", v: "1m 48d" }], hl: 2 }, q: "Metrik yang ditandai di GA4 adalah kebalikan dari…", e: "Engagement rate adalah kebalikan dari bounce rate: makin banyak pengunjung yang benar-benar berinteraksi, makin kecil bounce rate-nya.", a: ["Bounce rate", "Click-through rate", "Conversion rate", "Domain Rating"], c: 0 },
    { cat: "tools", img: { t: "lights", title: "Plugin SEO WordPress", rows: [{ c: "g", t: "Yoast SEO" }, { c: "g", t: "? (alternatif populer)" }, { c: "o", t: "All in One SEO" }] }, q: "Plugin SEO WordPress populer selain Yoast yang juga memberi skor per artikel adalah…", e: "Rank Math adalah plugin SEO WordPress populer selain Yoast, yang juga memberi skor dan saran per artikel.", a: ["Rank Math", "Jetpack Boost", "Contact Form 7", "WPForms"], c: 0 },
    { cat: "tools", img: { t: "code", title: "Pengaturan → Permalink", lines: ["( ) Biasa       /?p=123", "( ) Hari & nama  /2026/12/03/contoh/", "( ) Numerik     /arsip/123", "(•) Nama pos    /contoh-artikel/"], hl: 3 }, q: "Struktur permalink WordPress yang paling SEO-friendly adalah…", e: "Permalink 'Nama pos' membuat URL berisi judul artikel (/contoh-artikel/): pendek, jelas, dan memuat keyword.", a: ["Nama pos (/%postname%/)", "Biasa (?p=123)", "Numerik", "Hari & nama dengan tanggal lengkap"], c: 0 },
    { cat: "tools", img: { t: "icons", title: "Format gambar untuk web", items: [{ e: "🖼️", t: "WebP" }, { e: "🗂️", t: "BMP" }, { e: "🧱", t: "TIFF" }, { e: "📄", t: "PDF" }] }, q: "Format gambar modern yang ukurannya lebih kecil & direkomendasikan untuk artikel adalah…", e: "WebP adalah format gambar modern yang ukurannya jauh lebih kecil dengan kualitas tetap bagus, sehingga halaman lebih cepat dimuat.", a: ["WebP", "BMP", "TIFF", "PDF"], c: 0 },
    { cat: "tools", img: { t: "chart", kind: "up", label: "Data performa Search Console" }, q: "Google Search Console menyimpan data performa hingga…", e: "Search Console menyimpan data performa (klik, tayangan, CTR, posisi) hingga 16 bulan ke belakang.", a: ["16 bulan", "7 hari", "30 hari", "10 tahun"], c: 0 },

    // ---------------- RONDE 3 · TEKNIS & STRATEGI ----------------
    { cat: "teknis", img: { t: "code", title: "robots.txt", lines: ["User-agent: *", "Disallow: /wp-admin/", "Allow: /wp-admin/admin-ajax.php", "Sitemap: https://jadiasn.id/sitemap_index.xml"], hl: 1 }, q: "Baris yang ditandai di robots.txt artinya…", e: "'Disallow: /wp-admin/' melarang crawler masuk ke folder admin WordPress. Folder itu memang tidak perlu muncul di Google.", a: ["Crawler dilarang masuk /wp-admin/", "Folder /wp-admin/ wajib diindeks", "Seluruh situs diblokir total", "Sitemap berada di /wp-admin/"], c: 0 },
    { cat: "teknis", img: { t: "code", title: "<head>", lines: ["<head>", '  <link rel="canonical" href="https://jadiasn.id/blog/cpns/">', "  <title>...</title>", "</head>"], hl: 1 }, q: "Tag yang ditandai memberi tahu Google…", e: "Tag canonical menunjuk versi utama sebuah halaman, sehingga halaman yang mirip/duplikat tidak saling bersaing.", a: ["Versi utama dari halaman", "Bahasa yang dipakai halaman", "Halaman jangan diindeks", "Lokasi gambar di server"], c: 0 },
    { cat: "teknis", img: { t: "code", title: "<head>", lines: ["<head>", '  <meta name="robots" content="noindex, follow">', "</head>"], hl: 1 }, q: "Akibat meta tag yang ditandai, halaman ini…", e: "'noindex' membuat halaman tidak ditampilkan di hasil pencarian, walaupun tetap bisa dibuka pengunjung.", a: ["Tidak tampil di hasil pencarian", "Halaman pasti ranking #1 Google", "Tidak bisa dibuka pengunjung", "Link di halaman tak bisa diklik"], c: 0 },
    { cat: "teknis", img: { t: "code", title: "Respons server", lines: ["GET /cpns-2025 HTTP/1.1", "HTTP/1.1 301 Moved Permanently", "Location: https://jadiasn.id/cpns-2026/"], hl: 1 }, q: "Kode status yang ditandai berarti…", e: "301 artinya pindah permanen: pengunjung dan Google diarahkan ke URL baru, dan 'nilai' SEO-nya ikut dipindahkan.", a: ["Pindah permanen, sinyal SEO ikut", "Halaman tidak ditemukan (error)", "Server sedang mengalami error", "Halaman pindah sementara saja"], c: 0 },
    { cat: "teknis", img: { t: "code", title: "artikel.html", lines: ['<p>Promo bimbel di', '  <a href="https://mitra.id/promo" rel="sponsored">sini</a>', "</p>"], hl: 1 }, q: "Atribut rel yang ditandai digunakan untuk link…", e: "rel=\"sponsored\" menandai link berbayar/iklan/sponsor. Untuk link dari komentar/forum pakai rel=\"ugc\".", a: ["Berbayar / iklan / sponsor", "Buatan pengguna (komentar)", "Internal antar-artikel", "Menuju sitemap"], c: 0, f: "Link dari komentar/forum memakai rel=\"ugc\"." },
    { cat: "teknis", img: { t: "code", title: "<head>", lines: ["<head>", '  <link rel="alternate" hreflang="en" href="/en/">', '  <link rel="alternate" hreflang="id" href="/">', "</head>"], hl: 1 }, q: "Tag hreflang yang ditandai berfungsi untuk…", e: "hreflang memberi tahu Google ada versi bahasa/wilayah lain dari halaman ini, misalnya versi bahasa Inggris dan Indonesia.", a: ["Versi bahasa/wilayah lain", "Mempercepat loading halaman", "Menyembunyikan halaman dari Google", "Menambah jumlah backlink situs"], c: 0 },
    { cat: "teknis", img: { t: "code", title: "structured data", lines: ['<script type="application/ld+json">', '{ "@context": "https://schema.org",', '  "@type": "BreadcrumbList", ... }', "</script>"], hl: 0 }, q: "Format penulisan structured data seperti ini yang direkomendasikan Google adalah…", e: "JSON-LD adalah format structured data yang direkomendasikan Google, ditulis di dalam <script type=\"application/ld+json\">.", a: ["JSON-LD", "CSV", "Markdown", "YAML"], c: 0 },
    { cat: "teknis", img: { t: "gauge", title: "Largest Contentful Paint", v: 25, label: "LCP ?", invert: true, sub: "baik · perlu perbaikan · buruk" }, q: "Batas LCP yang tergolong \"baik\" menurut Core Web Vitals adalah…", e: "LCP dianggap baik jika ≤ 2,5 detik. Artinya konten utama halaman sudah tampil dalam 2,5 detik.", a: ["≤ 2,5 detik", "≤ 10 detik", "≤ 0,1 detik", "≤ 30 detik"], c: 0 },
    { cat: "teknis", img: { t: "gauge", title: "Interaction to Next Paint", v: 25, label: "INP ?", invert: true, sub: "baik · perlu perbaikan · buruk" }, q: "Batas INP yang tergolong \"baik\" adalah…", e: "INP dianggap baik jika ≤ 200 milidetik: halaman cepat merespons saat pengguna mengetuk atau mengklik.", a: ["≤ 200 milidetik", "≤ 2 detik", "≤ 5 detik", "≤ 20 milidetik"], c: 0 },
    { cat: "teknis", img: { t: "devices", h: "mobile" }, q: "Karena mobile-first indexing, konten yang HANYA ada di versi desktop…", e: "Google menilai versi mobile. Kalau ada konten yang hanya muncul di desktop, konten itu bisa tidak terhitung.", a: ["Berisiko tidak terindeks", "Mendapat bonus ranking otomatis", "Otomatis disalin ke versi mobile", "Tidak berpengaruh apa pun"], c: 0 },
    { cat: "teknis", img: { t: "graph", kind: "cluster" }, q: "Struktur satu artikel induk lengkap yang menautkan banyak artikel turunan disebut…", e: "Pillar page adalah artikel induk yang lengkap, ditautkan dengan banyak artikel turunan (cluster). Ini membangun otoritas topik di mata Google.", a: ["Pillar page & topic cluster", "Link farm antar-situs", "Doorway page berulang", "Keyword stuffing di isi"], c: 0 },
    { cat: "teknis", img: { t: "graph", kind: "cannib" }, q: "Dua artikel di situs yang sama bersaing untuk keyword yang sama disebut…", e: "Keyword cannibalization terjadi ketika artikel kita sendiri saling berebut keyword. Solusinya gabungkan artikel lalu redirect 301, atau bedakan fokusnya.", a: ["Keyword cannibalization", "Topical authority situs", "Link building outreach", "Crawl budget website"], c: 0, f: "Solusi: gabungkan artikel lalu redirect 301, atau bedakan fokusnya." },
    { cat: "teknis", img: { t: "serp", h: "snippet" }, q: "Cara paling efektif merebut kotak yang ditandai adalah…", e: "Untuk merebut featured snippet, beri jawaban singkat & langsung (±40–60 kata), daftar, atau tabel tepat di bawah subjudul berbentuk pertanyaan.", a: ["Jawaban ringkas ±40–60 kata/daftar", "Menulis 10.000 kata tanpa subjudul", "Membeli iklan di halaman pencarian", "Mengulang keyword sebanyak mungkin"], c: 0 },
    { cat: "teknis", img: { t: "serp", h: "paa" }, q: "Kumpulan pertanyaan yang ditandai di hasil pencarian disebut…", e: "People Also Ask berisi pertanyaan terkait yang juga dicari orang. Pertanyaan ini bagus dijadikan subjudul H2/H3 di artikel.", a: ["People Also Ask", "Sitelinks", "Knowledge Panel", "Top Stories"], c: 0, f: "Pertanyaan-pertanyaan ini bagus dijadikan subjudul H2/H3." },
    { cat: "teknis", img: { t: "serp", h: "ai" }, q: "Ringkasan jawaban buatan AI yang ditandai di bagian atas Google disebut…", e: "AI Overview adalah ringkasan jawaban buatan AI di bagian atas Google. Konten yang jelas dan tepercaya berpeluang dikutip di sana.", a: ["AI Overview", "Featured image", "Meta description", "Sitelinks"], c: 0 },
    { cat: "teknis", img: { t: "graph", kind: "backlink" }, q: "Backlink yang paling bernilai biasanya berasal dari…", e: "Backlink terbaik datang dari situs yang relevan dan tepercaya. Satu link berkualitas lebih bernilai daripada ratusan link spam.", a: ["Situs relevan & tepercaya", "Ribuan situs spam", "Kolom komentar acak", "Situs yang menjual link murah"], c: 0 },
    { cat: "teknis", img: { t: "bot", bad: [0, 3, 5], sign: "robots.txt" }, q: "Terlalu banyak halaman tipis & duplikat bisa membuang jatah crawl Google yang disebut…", e: "Crawl budget adalah jatah crawl Google untuk sebuah situs. Halaman tipis/duplikat menghabiskan jatah itu, sehingga halaman penting jadi lambat dirayapi.", a: ["Crawl budget", "Domain Rating", "Link juice", "Bounce rate"], c: 0 },
    { cat: "teknis", img: { t: "url", parts: ["https://", "jadiasn.id", "/blog/", "cpns-2023-lama"], caption: "Artikel dihapus & ada pengganti yang relevan" }, q: "Artikel yang dihapus tapi punya halaman pengganti yang relevan sebaiknya…", e: "Gunakan redirect 301 ke halaman pengganti yang relevan, supaya pengunjung tidak menemukan halaman 404 dan nilai SEO-nya tidak hilang.", a: ["Redirect 301 ke pengganti", "Dibiarkan 404 selamanya", "Diberi noindex selamanya", "Diganti 302 bertahun-tahun"], c: 0 },
  ];

  // =========================================================
  //  MODE
  // =========================================================
  const C = window.CQ;
  if (!C) return;
  const { Host, settingsCard, setSessions } = C;
  Host.seoSetup = function () {
    this.mode = "seo";
    // 1 game = 45 soal (3 sesi × 15). Juara 1 tiap sesi dapat Mango Sago, lalu jadi penonton di sesi berikutnya
    // (tidak ikut menjawab) — jadi 1 game selalu punya 3 pemenang berbeda.
    setSessions(SEO_SESS, () => window.SEO_QUESTIONS, { prize: "🥭 Mango Sago" });
    settingsCard("SEO <span class=\"hl\">Squad</span>", "Buat Room →", (n, t) => {
      this.perSess = n; this.nQ = n * SEO_SESS.length; this.time = t; this.open();
    }, { sessions: true, def: 15, only: [15] });
  };
})();
