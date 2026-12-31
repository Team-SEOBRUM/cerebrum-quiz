/* Set ikon SVG orisinal Cerebrum Quiz — garis 24×24, seragam di semua perangkat (pengganti emoji yang tampil beda-beda).
 * Pakai: CQ_ICON("baca") → <svg …>. Kartu mode memakai warna --mc masing-masing.
 * Ringan: satu file, tanpa request gambar tambahan; currentColor mengikuti warna teks.
 */
(() => {
  "use strict";
  const P = {
    // ---------- mode ----------
    classic: '<path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/><path d="M12 13v4M8 20h8M9.5 17h5"/>',
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/><circle cx="12" cy="10" r="1.6" class="f"/>',
    writer: '<path d="M14 4l6 6-9 9H5v-6z"/><path d="M12 6l6 6"/><path d="M5 19l4-4"/>',
    seo: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/><path d="M8 12.5v-2M10.5 12.5V8.5M13 12.5v-3"/>',
    squad: '<circle cx="6" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><path d="M6 8v5l-2 6M18 8v5l2 6"/><path d="M3 12h18" stroke-dasharray="2 2"/>',
    dalgona: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5l1.4 2.9 3.1.4-2.3 2.2.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.2 3.1-.4z"/>',
    chase: '<circle cx="15" cy="4.5" r="2"/><path d="M8 21l3-6 3 2v5"/><path d="M6 12l3-3h4l3 3 3 1"/><path d="M11 9l-1 6"/><path d="M2 9h3M1 13h3"/>',
    duo: '<circle cx="8" cy="6" r="2.2"/><circle cx="16" cy="6" r="2.2"/><path d="M4 20v-5a4 4 0 0 1 8 0M12 15a4 4 0 0 1 8 0v5"/><circle cx="12" cy="19" r="2" class="f"/>',
    race: '<path d="M3 15l2-5h11l3 5v3H3z"/><circle cx="7" cy="18" r="1.8" class="f"/><circle cx="16" cy="18" r="1.8" class="f"/><path d="M8 10l1-3h5l2 3"/><path d="M20 4v6M20 4h3v3h-3"/>',
    artikel: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 11h7M9 14h7M9 17h4"/>',
    bomb: '<circle cx="11" cy="14" r="7"/><path d="M15.5 8.5l2-2"/><path d="M18 5c1-1 2.5-1 3 .5" /><path d="M8 13a3 3 0 0 1 3-3"/><path d="M20 2l.5 1.5M22.5 4.5l-1.5.3" />',
    bet: '<ellipse cx="9" cy="7" rx="6" ry="2.5"/><path d="M3 7v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V7"/><path d="M3 11v4c0 1.4 2.7 2.5 6 2.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><circle cx="15.5" cy="15.5" r=".9" class="f"/><circle cx="18.5" cy="18.5" r=".9" class="f"/>',
    baca: '<path d="M2 5c3-1 6-1 10 1v14c-4-2-7-2-10-1z"/><path d="M22 5c-3-1-6-1-10 1v14c4-2 7-2 10-1z"/><path d="M5 9h4M5 12h4M15 9h4M15 12h4"/>',
    editor: '<path d="M4 6h10M4 10h7M4 14h5"/><circle cx="15.5" cy="14.5" r="4"/><path d="M18.5 17.5L21 20"/><path d="M13.8 14.6l1.2 1.2 2.4-2.6"/>',
    web: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 8h20"/><circle cx="5" cy="6" r=".7" class="f"/><circle cx="7.5" cy="6" r=".7" class="f"/><path d="M6 16l3-4 3 2 4-5 2 2"/>',
    // ---------- lencana & profil ----------
    star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
    crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/><path d="M5 19h14"/>',
    medal: '<path d="M8 3l4 6 4-6"/><circle cx="12" cy="15" r="5.5"/><path d="M12 12.5v5M10.5 13.5l1.5-1"/>',
    podium: '<path d="M2 20h20M4 20v-6h5v6M9 20V9h6v11M15 20v-4h5v4"/><path d="M12 3l.9 1.8 2 .3-1.5 1.4.4 2L12 7.5l-1.8 1 .4-2-1.5-1.4 2-.3z"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12l9 5 9-5M3 16l9 5 9-5"/>',
    flame: '<path d="M12 21c-4 0-7-2.7-7-6.5 0-3 2-5 3.5-6.5.3 2 1.5 3 2.5 3.5C11 8 12 5.5 14.5 3c.3 3 4.5 5.5 4.5 11.5 0 3.8-3 6.5-7 6.5z"/><path d="M12 21c-1.7 0-3-1.2-3-3 0-1.5 1.5-2.7 3-4 1.5 1.3 3 2.5 3 4 0 1.8-1.3 3-3 3z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 15l2.5 2.5L16 13"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    rocket: '<path d="M12 3c4 2 6 6 5 11l-2.5 2.5h-5L7 14C6 9 8 5 12 3z"/><circle cx="12" cy="10" r="1.8"/><path d="M7 14l-3 2 1 4 3-2M17 14l3 2-1 4-3-2"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" class="f"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    handshake: '<path d="M2 11l4-4 3 1 3-2 3 1 4-1 3 4"/><path d="M5 10l5 6c1 1 2 1 3 0l5-5"/><path d="M9 13l2 2M11 11l2.5 2.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 3 3h0V4z"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-3 3h0V4z"/><path d="M9 9h1.5M13.5 13H15"/>',
    trophy: '<path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/><path d="M12 13v4M8 20h8"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  };
  const COLORS = { classic: "#d4ff3a", map: "#4ad6a0", writer: "#ffb347", seo: "#5ad1ff", squad: "#ff7a3c", dalgona: "#f5c542", chase: "#ff5a8a",
    duo: "#7ab8ff", race: "#ff5a47", artikel: "#c49bff", bomb: "#ff6b3c", bet: "#f5c542", baca: "#5ad1ff", editor: "#ff8ad8", web: "#3ce0c4" };
  window.CQ_ICON = (k, cls = "") => P[k] ? `<svg class="cqi ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P[k]}</svg>` : "";
  window.CQ_ICON_COLOR = (k) => COLORS[k] || "#d4ff3a";
  window.CQ_ICON_KEYS = Object.keys(P);
})();
