/* ---------- gestes : retour, accueil, centre de contrôle, centre de notifications ---------- */
function controlCenter() {
  if ($("#cc")) return;
  const tile = (ic, on, f, lb) => { const e = h("button", { class: "cct" + (on ? " on" : ""), "aria-label": lb, onclick: () => { const nv = f(); e.classList.toggle("on", !!nv); } }, svg(ic)); return e; };
  const sw = k => () => { const v = !LS.get(k, k === "wifi" || k === "bt" || k === "cell"); LS.set(k, v); return v; };
  const s = D.songs[Player.i];
  const close = () => { ov.classList.add("out"); setTimeout(() => ov.remove(), 220); };
  const ov = h("div", { id: "cc", onclick: e => { if (e.target === ov) close(); } },
    h("div", { class: "ccgrid" },
      h("div", { class: "ccbox", style: "grid-column:span 2;grid-row:span 2;display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px" },
        tile("airplane", LS.get("avion", false), sw("avion"), "Mode Avion"), tile("bars", LS.get("cell", true), sw("cell"), "Données"),
        tile("wifi", LS.get("wifi", true), sw("wifi"), "Wi-Fi"), tile("bt", LS.get("bt", true), sw("bt"), "Bluetooth")),
      h("div", { class: "ccbox", style: "grid-column:span 2;grid-row:span 2;padding:12px;display:flex;flex-direction:column;gap:6px" },
        h("div", { class: "row", style: "gap:8px" }, h("div", { class: "ai", style: "width:34px;height:34px;border-radius:6px;" + songArt(Player.i) }), h("div", { class: "grow", style: "min-width:0" }, h("div", { class: "small ell", style: "font-weight:600" }, s[0]), h("div", { class: "tiny ell mute" }, s[1]))),
        h("div", { class: "grow" }),
        h("div", { class: "row", style: "justify-content:space-around" }, h("button", { onclick: () => playSong((Player.i + D.songs.length - 1) % D.songs.length) }, svg("prev", "f")), h("button", { onclick: () => { togglePlay(); close(); controlCenter(); } }, svg(Player.on ? "pause" : "play", "f")), h("button", { onclick: () => { playSong((Player.i + 1) % D.songs.length); close(); controlCenter(); } }, svg("next", "f")))),
      h("button", { class: "ccbox ccw" + (LS.get("focus", false) ? " on" : ""), style: "grid-column:span 2", onclick: e => { const v = !LS.get("focus", false); LS.set("focus", v); e.currentTarget.classList.toggle("on", v); refresh(); } }, svg("moon"), h("span", { class: "small", style: "font-weight:600" }, "Concentration : Match")),
      h("div", { class: "ccbox ccsl", style: "grid-row:span 2" }, h("i", { style: "height:70%" }), h("span", null, "☀︎")),
      h("div", { class: "ccbox ccsl", style: "grid-row:span 2" }, h("i", { style: "height:45%" }), h("span", null, "🔊")),
      tile("bolt", torch, () => { toggleTorch(); return torch; }, "Lampe torche"), tile("clock", false, () => { close(); go(GameClock); }, "Heure de la partie"),
      tile("cam", false, () => { close(); cameraView(); }, "Appareil photo"), tile("gear", false, () => { close(); openApp("reglages"); }, "Réglages")),
    h("button", { class: "ccpow", "aria-label": "Éteindre", onclick: () => { close(); powerMenu(); }, svg: '<svg viewBox="0 0 24 24" style="width:22px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round"><path d="M12 3v8M6.3 6.3a8 8 0 1 0 11.4 0"/></svg>' }),
    h("div", { class: "tiny", style: "position:absolute;bottom:40px;width:100%;text-align:center;opacity:.6" }, "Glisse vers le haut ou touche à côté pour fermer"));
  $("#phone").append(ov);
}
(function gestures() {
  const ph = $("#phone");
  let st = null;
  const rel = (x, y) => { const r = ph.getBoundingClientRect(); return { x: (x - r.left) / r.width, y: (y - r.top) / r.height, w: r.width, hgt: r.height }; };
  const start = (x, y, target) => { const p = rel(x, y); st = { x0: x, y0: y, p, t: Date.now(), target }; };
  const end = (x, y) => {
    if (!st) return; const dx = x - st.x0, dy = y - st.y0, p = st.p; const s = st; st = null;
    if (S.off) return;
    const cc = $("#cc");
    if (cc) { if (dy < -50) { cc.classList.add("out"); setTimeout(() => cc.remove(), 220); } return; }
    if (document.querySelector(".powv,.callv,.camv,.shov")) return;
    const top = stack[stack.length - 1];
    if (p.y < 0.07 && dy > 50) { if (p.x > 0.62) controlCenter(); else if (top.view !== Lock) go(Lock, null, { nc: 1 }); return; }
    if (p.y > 0.88 && dy < -50 && Math.abs(dx) < 120) { if (top.view === Lock) { if (top.nc) back(); else goHome(); } else goHome(); return; }
    if (top.view === Lock && dy < -80) { if (top.nc) back(); else goHome(); return; }
    if (p.x < 0.07 && dx > 70 && Math.abs(dy) < 70 && stack.length > 1 && top.view !== Lock) { back(); return; }
    if (top.view === PhotoView && Math.abs(dx) > 70 && Math.abs(dy) < 60) { const i = top.arg.i + (dx < 0 ? 1 : -1); const L = (stack[stack.length - 2] && stack[stack.length - 2].list) || myPhotos(); if (i >= 0 && i < L.length) replace(PhotoView, { i }); }
  };
  ph.addEventListener("touchstart", e => { if (e.touches.length === 1) start(e.touches[0].clientX, e.touches[0].clientY, e.target); }, { passive: true });
  ph.addEventListener("touchend", e => { const t = e.changedTouches[0]; if (t) end(t.clientX, t.clientY); }, { passive: true });
  ph.addEventListener("pointerdown", e => { if (e.pointerType === "mouse") start(e.clientX, e.clientY, e.target); });
  ph.addEventListener("pointerup", e => { if (e.pointerType === "mouse") end(e.clientX, e.clientY); });
})();
