/* Cerebrum Quiz — karakter kustom (kepala, badan, aksesori) yang interaktif.
 * Karakter digambar sebagai SVG berlapis; bagian tubuh punya kelas sendiri sehingga
 * bisa beranimasi lewat CSS: kepala bergoyang (.ch), mata berkedip (.eyes),
 * tangan melambai/terangkat (.al / .ar). Status: .happy, .sad, .wave pada wadah .avt.
 * Data karakter: { v: 2, hd, sk, fc, hr, hc, ot, oc, it, b }  (semua indeks angka)
 */
(() => {
  "use strict";

  const P = {
    head: [{ id: "bulat", n: "Bulat" }, { id: "oval", n: "Oval" }, { id: "kotak", n: "Kotak" }, { id: "robot", n: "Robot" }],
    skin: ["#ffdbb4", "#f1c27d", "#d39a6a", "#8d5524", "#5c3a21", "#9be564", "#8ec5ff", "#c9b8ff"],
    face: [{ id: "senang", n: "Senang" }, { id: "keren", n: "Keren" }, { id: "kaget", n: "Kaget" }, { id: "kedip", n: "Kedip" },
      { id: "semangat", n: "Semangat" }, { id: "ngantuk", n: "Ngantuk" }, { id: "ninja", n: "Ninja" }, { id: "lucu", n: "Lucu" }],
    hair: [{ id: "botak", n: "Botak" }, { id: "pendek", n: "Pendek" }, { id: "panjang", n: "Panjang" }, { id: "jambul", n: "Jambul" },
      { id: "cepol", n: "Cepol" }, { id: "topi", n: "Topi" }, { id: "mahkota", n: "Mahkota" }, { id: "kucing", n: "Kuping kucing" },
      { id: "antena", n: "Antena" }, { id: "helm", n: "Helm astronot" }, { id: "headphone", n: "Headphone" }, { id: "ikat", n: "Ikat kepala" }],
    hairc: ["#2b1d14", "#6b4226", "#d9a066", "#f5e663", "#e94b3c", "#6b6bff", "#2ec4b6", "#f4f4f4"],
    outfit: [{ id: "kaos", n: "Kaos" }, { id: "hoodie", n: "Hoodie" }, { id: "jas", n: "Jas" }, { id: "jersey", n: "Jersey" }, { id: "jaket", n: "Jaket" }, { id: "batik", n: "Batik" }],
    outc: ["#3a8bff", "#ff5a47", "#2ecc71", "#ffb703", "#9b5cff", "#222233", "#f4f4f4", "#ec4899"],
    item: [{ id: "", n: "Kosong" }, { id: "🔍", n: "Kaca pembesar" }, { id: "🏆", n: "Piala" }, { id: "💻", n: "Laptop" }, { id: "📚", n: "Buku" },
      { id: "🎤", n: "Mikrofon" }, { id: "🚀", n: "Roket" }, { id: "⚡", n: "Petir" }, { id: "🥭", n: "Mangga" }],
    bg: 8,
  };
  const KEYS = { hd: P.head.length, sk: P.skin.length, fc: P.face.length, hr: P.hair.length, hc: P.hairc.length, ot: P.outfit.length, oc: P.outc.length, it: P.item.length, b: P.bg };
  const rnd = (n) => Math.floor(Math.random() * n);
  const shade = (hex, f) => {
    const n = parseInt(hex.slice(1), 16); const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
    return "#" + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join("");
  };

  function clean(a) {
    if (!a || typeof a !== "object" || a.v !== 2) return null;
    const o = { v: 2 };
    for (const [k, n] of Object.entries(KEYS)) o[k] = Number.isInteger(a[k]) && a[k] >= 0 && a[k] < n ? a[k] : 0;
    return o;
  }
  const random = () => { const o = { v: 2 }; for (const [k, n] of Object.entries(KEYS)) o[k] = rnd(n); if (o.fc === 6) o.hr = rnd(2) ? 11 : 0; return o; };

  // Karakter unik siap pakai
  const PRESETS = [
    { n: "Robot", a: { v: 2, hd: 3, sk: 6, fc: 0, hr: 8, hc: 7, ot: 4, oc: 5, it: 7, b: 3 } },
    { n: "Alien", a: { v: 2, hd: 1, sk: 5, fc: 2, hr: 8, hc: 6, ot: 0, oc: 4, it: 6, b: 4 } },
    { n: "Astronot", a: { v: 2, hd: 0, sk: 1, fc: 0, hr: 9, hc: 7, ot: 4, oc: 6, it: 6, b: 5 } },
    { n: "Ninja", a: { v: 2, hd: 0, sk: 2, fc: 6, hr: 11, hc: 4, ot: 1, oc: 5, it: 7, b: 2 } },
    { n: "Kucing", a: { v: 2, hd: 0, sk: 3, fc: 7, hr: 7, hc: 2, ot: 0, oc: 3, it: 8, b: 6 } },
    { n: "Master SEO", a: { v: 2, hd: 2, sk: 1, fc: 1, hr: 3, hc: 0, ot: 2, oc: 5, it: 1, b: 0 } },
  ];

  // ---------- Gambar ----------
  function svg(a, full = true) {
    a = clean(a) || random();
    const skin = P.skin[a.sk], hc = P.hairc[a.hc], oc = P.outc[a.oc];
    const head = P.head[a.hd].id, face = P.face[a.fc].id, hair = P.hair[a.hr].id, outfit = P.outfit[a.ot].id, item = P.item[a.it].id;
    const dark = shade(oc, .72), skinD = shade(skin, .85);
    const ink = "#1d1d2b";
    let back = "", body = "", headS = "", faceS = "", top = "", front = "";

    // rambut belakang / tudung
    if (hair === "panjang") back += `<path d="M23 40 Q22 80 30 84 L70 84 Q78 80 77 40 Z" fill="${hc}"/>`;
    if (outfit === "hoodie") back += `<ellipse cx="50" cy="70" rx="25" ry="11" fill="${dark}"/>`;

    // badan + pakaian
    body += `<rect x="26" y="70" width="48" height="50" rx="15" fill="${oc}"/>`;
    if (outfit === "kaos") body += `<path d="M41 70 Q50 81 59 70 Z" fill="${skin}"/>`;
    if (outfit === "hoodie") body += `<rect x="37" y="98" width="26" height="12" rx="5" fill="${dark}"/><line x1="45" y1="72" x2="44" y2="88" stroke="#fff" stroke-width="1.6"/><line x1="55" y1="72" x2="56" y2="88" stroke="#fff" stroke-width="1.6"/>`;
    if (outfit === "jas") body += `<path d="M42 70 L50 92 L58 70 Z" fill="#fff"/><path d="M48 76 L52 76 L53 92 L50 96 L47 92 Z" fill="#e94b3c"/><path d="M38 70 L50 96 L44 70 Z M62 70 L50 96 L56 70 Z" fill="${dark}"/>`;
    if (outfit === "jersey") body += `<rect x="26" y="78" width="48" height="5" fill="#fff" opacity=".85"/><text x="50" y="108" font-size="18" font-weight="900" text-anchor="middle" fill="#fff" font-family="Archivo, system-ui, sans-serif">1</text>`;
    if (outfit === "jaket") body += `<line x1="50" y1="72" x2="50" y2="120" stroke="${dark}" stroke-width="2.5"/><path d="M40 70 L50 80 L60 70" fill="none" stroke="${dark}" stroke-width="3"/><rect x="31" y="96" width="10" height="7" rx="2" fill="${dark}"/><rect x="59" y="96" width="10" height="7" rx="2" fill="${dark}"/>`;
    if (outfit === "batik") body += `<path d="M41 70 Q50 79 59 70 Z" fill="${skin}"/>${[[34, 86], [50, 92], [66, 86], [40, 106], [60, 106], [50, 112]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="none" stroke="${dark}" stroke-width="1.6"/><circle cx="${x}" cy="${y}" r="1.4" fill="${dark}"/>`).join("")}`;

    // tangan (bisa beranimasi)
    const arm = (cls, x, hx) => `<g class="arm ${cls}"><rect x="${x}" y="72" width="11" height="32" rx="5.5" fill="${oc}"/><circle cx="${hx}" cy="106" r="5.8" fill="${skin}"/>${cls === "ar" && item ? `<text x="${hx + 3}" y="112" font-size="15" text-anchor="middle">${item}</text>` : ""}</g>`;
    body += arm("al", 16, 21.5) + arm("ar", 73, 78.5);

    // kepala
    headS += `<rect x="44" y="60" width="12" height="12" fill="${skinD}"/>`;
    if (head !== "robot") headS += `<circle cx="26" cy="44" r="5" fill="${skinD}"/><circle cx="74" cy="44" r="5" fill="${skinD}"/>`;
    if (head === "bulat") headS += `<circle cx="50" cy="42" r="24" fill="${skin}"/>`;
    if (head === "oval") headS += `<ellipse cx="50" cy="41" rx="21" ry="26" fill="${skin}"/>`;
    if (head === "kotak") headS += `<rect x="27" y="19" width="46" height="46" rx="12" fill="${skin}"/>`;
    if (head === "robot") headS += `<rect x="27" y="19" width="46" height="44" rx="6" fill="${skin}" stroke="${shade(skin, .7)}" stroke-width="2"/><rect x="21" y="36" width="6" height="12" rx="2" fill="${shade(skin, .7)}"/><rect x="73" y="36" width="6" height="12" rx="2" fill="${shade(skin, .7)}"/><circle cx="31" cy="23" r="1.5" fill="${shade(skin, .6)}"/><circle cx="69" cy="23" r="1.5" fill="${shade(skin, .6)}"/>`;

    // wajah
    const blush = face !== "ninja" && head !== "robot" ? `<circle cx="36" cy="49" r="3.5" fill="#ff7b9c" opacity=".35"/><circle cx="64" cy="49" r="3.5" fill="#ff7b9c" opacity=".35"/>` : "";
    const smile = `<path d="M42 50 Q50 58 58 50" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>`;
    if (face === "senang") faceS = `<g class="eyes"><circle cx="41" cy="40" r="3.2" fill="${ink}"/><circle cx="59" cy="40" r="3.2" fill="${ink}"/></g>${smile}`;
    if (face === "keren") faceS = `<rect x="32" y="35" width="15" height="9" rx="3" fill="${ink}"/><rect x="53" y="35" width="15" height="9" rx="3" fill="${ink}"/><rect x="46" y="37" width="8" height="2.5" fill="${ink}"/><rect x="34" y="36" width="5" height="2" fill="#fff" opacity=".6"/><path d="M44 52 Q52 56 58 50" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>`;
    if (face === "kaget") faceS = `<g class="eyes"><circle cx="41" cy="40" r="5" fill="#fff" stroke="${ink}" stroke-width="1.5"/><circle cx="59" cy="40" r="5" fill="#fff" stroke="${ink}" stroke-width="1.5"/><circle cx="41" cy="40.5" r="2.4" fill="${ink}"/><circle cx="59" cy="40.5" r="2.4" fill="${ink}"/></g><ellipse cx="50" cy="53" rx="3.6" ry="4.4" fill="${ink}"/>`;
    if (face === "kedip") faceS = `<path d="M37 41 Q41 37 45 41" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/><g class="eyes"><circle cx="59" cy="40" r="3.2" fill="${ink}"/></g><path d="M42 50 Q50 58 58 50" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/><path d="M52 53 Q55 59 58 53" fill="#ff6b81"/>`;
    if (face === "semangat") faceS = `<path d="M36 34 L46 36 M64 34 L54 36" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/><g class="eyes"><circle cx="41" cy="40" r="3" fill="${ink}"/><circle cx="59" cy="40" r="3" fill="${ink}"/></g><path d="M40 49 Q50 61 60 49 Z" fill="${ink}"/><path d="M42 50 L58 50 L56 53 L44 53 Z" fill="#fff"/>`;
    if (face === "ngantuk") faceS = `<path d="M37 41 L45 41 M55 41 L63 41" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="50" cy="53" rx="3" ry="2" fill="${ink}"/><text x="68" y="26" font-size="10" font-weight="900" fill="#6b6bff" font-family="Archivo, system-ui, sans-serif">z</text>`;
    if (face === "ninja") faceS = `<rect x="${head === "oval" ? 29 : 26}" y="33" width="${head === "oval" ? 42 : 48}" height="14" rx="4" fill="${ink}"/><g class="eyes"><path d="M36 40 Q41 37 46 40 Q41 42 36 40 Z" fill="#fff"/><path d="M54 40 Q59 37 64 40 Q59 42 54 40 Z" fill="#fff"/></g><path d="M45 54 L55 54" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`;
    if (face === "lucu") faceS = `<g class="eyes"><circle cx="41" cy="40" r="3.4" fill="${ink}"/><circle cx="59" cy="40" r="3.4" fill="${ink}"/><circle cx="42" cy="39" r="1.1" fill="#fff"/><circle cx="60" cy="39" r="1.1" fill="#fff"/></g><path d="M43 50 Q50 55 57 50" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/><path d="M47 52 Q50 60 53 52 Z" fill="#ff6b81"/>`;
    if (head === "robot" && (face === "senang" || face === "lucu")) faceS = `<g class="eyes"><rect x="35" y="35" width="11" height="9" rx="2" fill="#38e1ff"/><rect x="54" y="35" width="11" height="9" rx="2" fill="#38e1ff"/></g><rect x="40" y="50" width="20" height="5" rx="2" fill="${ink}"/><path d="M42 51 h2 m3 0 h2 m3 0 h2 m3 0 h2" stroke="#38e1ff" stroke-width="2"/>`;

    // rambut depan / topi
    const fringe = `<path d="M26 40 Q25 14 50 14 Q75 14 74 40 Q67 25 50 26 Q33 25 26 40 Z" fill="${hc}"/>`;
    if (hair === "pendek" || hair === "panjang") top += fringe;
    if (hair === "jambul") top += `<path d="M27 36 L30 18 L38 26 L42 10 L50 22 L56 8 L60 22 L68 14 L68 28 L74 36 Q66 26 50 27 Q34 26 27 36 Z" fill="${hc}"/>`;
    if (hair === "cepol") top += fringe + `<circle cx="50" cy="12" r="9" fill="${hc}"/>`;
    if (hair === "topi") top += `<path d="M26 32 Q26 12 50 12 Q74 12 74 32 Z" fill="${hc}"/><rect x="50" y="28" width="32" height="6" rx="3" fill="${shade(hc, .7)}"/><circle cx="50" cy="13" r="2.5" fill="${shade(hc, .7)}"/>`;
    if (hair === "mahkota") top += `<path d="M32 24 L34 8 L42 17 L50 4 L58 17 L66 8 L68 24 Z" fill="#ffc83d" stroke="#d99a00" stroke-width="1.5"/><circle cx="50" cy="16" r="2.6" fill="#e94b3c"/>`;
    if (hair === "kucing") top += `<path d="M29 26 L32 4 L46 20 Z M71 26 L68 4 L54 20 Z" fill="${hc}"/><path d="M32 22 L33 10 L41 19 Z M68 22 L67 10 L59 19 Z" fill="#ff9fb3"/>`;
    if (hair === "antena") top += `<line x1="40" y1="20" x2="33" y2="5" stroke="${shade(skin, .6)}" stroke-width="2.5"/><line x1="60" y1="20" x2="67" y2="5" stroke="${shade(skin, .6)}" stroke-width="2.5"/><circle cx="33" cy="5" r="4" fill="${hc}"/><circle cx="67" cy="5" r="4" fill="${hc}"/>`;
    if (hair === "headphone") top += `<path d="M24 44 Q24 12 50 12 Q76 12 76 44" fill="none" stroke="${hc}" stroke-width="5"/><rect x="18" y="36" width="10" height="18" rx="4" fill="${shade(hc, .7)}"/><rect x="72" y="36" width="10" height="18" rx="4" fill="${shade(hc, .7)}"/>`;
    if (hair === "ikat") top += `<rect x="25" y="25" width="50" height="8" rx="3" fill="${hc}"/><path d="M74 28 L86 22 L84 32 Z" fill="${hc}"/>`;
    if (hair === "helm") front += `<circle cx="50" cy="42" r="31" fill="#bfe6ff" fill-opacity=".22" stroke="#e8f4ff" stroke-width="3"/><path d="M31 26 Q38 18 47 17" stroke="#fff" stroke-width="3" fill="none" opacity=".8"/><rect x="34" y="66" width="32" height="7" rx="3" fill="#e8f4ff"/>`;

    const vb = full ? "0 0 100 122" : "6 0 88 88";
    return `<svg class="chr-svg" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${back}<g class="cb">${body}</g><g class="ch">${headS}${blush}${faceS}${top}${front}</g></svg>`;
  }

  window.CHR = { P, KEYS, PRESETS, clean, random, svg };
})();
