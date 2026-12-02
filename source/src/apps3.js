/* ================= Mail ================= */
const ACC = { perso: "lucas@lucasball.te4", pro: "pro@lucasball.te4" };
let MLU = LS.get("mlu", {});
function allMails() {
  return D.mails.map(m => Object.assign({}, m, { k: kOf(m.date, m.heure), lu: m.lu || MLU[m.id] }))
    .concat(S.dbMails.map(m => Object.assign({}, m, { bal: "envoyes", lu: true, k: kOf(m.date, m.heure), de: "Moi" })));
}
function MailHome() {
  const c = b => allMails().filter(m => m.bal === b && !m.lu && visible(m)).length;
  const row = (ic, l, b, n) => h("button", { class: "li", onclick: () => go(MailBox, b) }, h("span", { class: "acc" }, svg(ic)), h("div", { class: "grow" }, l), n ? h("span", { class: "mute" }, n) : null, h("span", { class: "chev" }, "›"));
  return h("div", { class: "view ml" }, h("div", { class: "scroll top" }, h("div", { class: "row", style: "padding:0 16px;justify-content:flex-end" }, h("span", { class: "acc" }, "Modifier")), h("div", { class: "big" }, "Boîtes aux lettres"),
    h("div", { class: "list" }, row("mail", "Toutes les boîtes", "all", c("perso") + c("pro"))),
    h("div", { class: "sec" }, "iCloud — " + ACC.perso), h("div", { class: "list" }, row("mail", "Réception", "perso", c("perso")), row("star", "VIP", "vip"), row("plane", "Envoyés", "envoyes")),
    h("div", { class: "sec" }, "iCloud — " + ACC.pro), h("div", { class: "list" }, row("mail", "Réception", "pro", c("pro"))),
    h("div", { class: "tiny mute", style: "padding:8px 18px" }, "La boîte pro est partagée avec Sofia Markovic.")),
    h("div", { class: "tb" }, h("span"), h("span", { class: "tiny", style: "color:#8e8e93" }, "Mis à jour à " + now().heure), h("button", { onclick: () => go(MailCompose, {}) }, svg("compose"))));
}
function MailBox(b, top) {
  const titles = { all: "Toutes les boîtes", perso: "Réception", pro: "Réception", envoyes: "Envoyés", vip: "VIP" };
  let l = allMails().filter(m => visible(m) && (b === "all" ? m.bal !== "envoyes" : b === "vip" ? m.de === "Ken Ball" : m.bal === b)).sort((x, y) => y.k - x.k);
  top.update = () => { saveScroll(); render({ noanim: true }); };
  return h("div", { class: "view ml" }, h("div", { class: "top" }), navbar("", { color: "#0a84ff", backLabel: "Boîtes" }),
    h("div", { class: "scroll" }, h("div", { class: "big", style: "padding-bottom:0" }, titles[b]), b === "pro" || b === "perso" ? h("div", { class: "small mute", style: "padding:0 16px 8px" }, ACC[b]) : null,
      h("div", { class: "search" }, svg("search"), "Rechercher"),
      l.length ? l.map(m => h("button", { class: "mrow", onclick: () => go(MailRead, m.id) }, !m.lu ? h("span", { class: "dot" }) : null, h("div", { class: "row" }, h("div", { class: "de grow ell" }, b === "envoyes" ? "À : " + (m.to || "") : m.de), h("span", { class: "small mute" }, shortWhen(m.date, m.heure) + " ›")), h("div", { class: "ob ell" }, m.obj), h("div", { class: "pv" }, m.txt))) : h("div", { class: "mute", style: "padding:40px;text-align:center" }, "Aucun message")),
    h("div", { class: "tb" }, svg("list"), h("span", { class: "tiny", style: "color:#8e8e93" }, l.filter(m => !m.lu).length ? l.filter(m => !m.lu).length + " non lus" : "Mis à jour à " + now().heure), h("button", { onclick: () => go(MailCompose, {}) }, svg("compose"))));
}
function MailRead(id) {
  const m = allMails().find(x => x.id === id); if (!m) return MailHome();
  if (!m.lu && !String(id).startsWith("db")) { MLU[id] = 1; LS.set("mlu", MLU); }
  return h("div", { class: "view ml" }, h("div", { class: "top" }), navbar("", { color: "#0a84ff", backLabel: "Réception" }),
    h("div", { class: "scroll" }, h("div", { class: "row", style: "padding:6px 16px" }, avatar(m.de, 42, m.de), h("div", { class: "grow" }, h("div", { style: "font-weight:600" }, m.de), h("div", { class: "small mute" }, "À : " + (m.bal === "envoyes" ? m.to : m.bal === "pro" ? ACC.pro : ACC.perso))), h("span", { class: "small mute" }, shortWhen(m.date, m.heure))),
      h("div", { style: "font-size:20px;font-weight:700;padding:10px 16px 0" }, m.obj), h("div", { class: "body" }, m.txt)),
    h("div", { class: "tb" }, svg("trash"), svg("folder"), h("button", { onclick: () => go(MailCompose, { to: m.de, obj: "Re: " + m.obj, from: m.bal === "pro" ? "pro" : "perso" }) }, svg("reply")), h("button", { onclick: () => go(MailCompose, {}) }, svg("compose"))));
}
function MailCompose(pre, top) {
  top.static = true;
  let from = pre.from || "perso";
  const to = h("input", { value: pre.to || "" }), ob = h("input", { value: pre.obj || "" }), tx = h("textarea", { rows: 12, style: "padding:12px 16px" });
  const fromB = h("button", { class: "acc", onclick: () => { from = from === "perso" ? "pro" : "perso"; fromB.textContent = ACC[from]; } }, ACC[from]);
  const line = (l, el) => h("div", { class: "row", style: "padding:10px 16px;border-bottom:.5px solid #38383a" }, h("span", { class: "mute" }, l), el);
  const send = () => {
    if (!to.value.trim() || !tx.value.trim()) return toast("Destinataire et message, stp");
    if (!S.db) return toast("Le carnet n'est pas connecté");
    const n = now();
    S.db.collection("mails").add({ from, to: to.value.trim().slice(0, 200), obj: ob.value.trim().slice(0, 200) || "(Sans objet)", txt: tx.value.slice(0, 5000), date: n.date, heure: n.heure, c: Date.now() }).then(() => { toast("Envoyé"); back(); }).catch(() => toast("Pas envoyé"));
  };
  return h("div", { class: "view ml", style: "background:#1c1c1e" }, h("div", { class: "top" }), h("div", { class: "row", style: "padding:8px 16px" }, h("button", { class: "acc", onclick: back }, "Annuler"), h("div", { class: "grow", style: "text-align:center;font-weight:600" }, ob.value || "Nouveau message"), h("button", { onclick: send, style: "width:34px;height:34px;border-radius:50%;background:#0a84ff;display:grid;place-items:center", svg: '<svg viewBox="0 0 24 24" style="width:16px;fill:none;stroke:#fff;stroke-width:2.5"><path d="M12 19V5M6 11l6-6 6 6"/></svg>' })),
    h("div", { class: "scroll", style: "background:#000" }, line("À :", to), line("Cc/Cci, De :", fromB), line("Objet :", ob), tx));
}

/* ================= Calendrier ================= */
const EVC = { match: "#ff453a", lena: "#bf5af2", team: "#30d158", council: "#ffd60a", perso: "#ff9f0a", info: "#64d2ff" };
function evColor(c) { return EVC[c] || "#8e8e93"; }
function evOn(e, d) { return e.f && e.f.length === 10 ? d >= e.d && d <= e.f : e.d === d; }
function CalMain(tab, top) {
  const n = now(); const sel = top.sel || n.date;
  const seg = h("div", { class: "seg", style: "justify-content:center" }, [["semaine", "Jour"], ["liste", "Liste"], ["saison", "Saison"]].map(([k, l]) => h("button", { class: k === tab ? "on" : "", onclick: () => replace(CalMain, k, { sel }) }, l)));
  const v = h("div", { class: "view cal" }, h("div", { class: "top" }));
  if (tab === "semaine") {
    const d = parseD(sel), dow = (d.getUTCDay() + 6) % 7, mon = addDays(sel, -dow);
    const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
    const evs = allEvents().filter(e => evOn(e, sel)).sort((a, b) => (a.j ? 0 : 1) - (b.j ? 0 : 1) || String(a.h).localeCompare(String(b.h)));
    add(v, h("div", { class: "row", style: "padding:0 16px;justify-content:space-between" }, h("button", { class: "red", onclick: () => go(CalMonth, sel) }, "‹ " + cap(MOIS[d.getUTCMonth()])), h("span", { class: "row red", style: "gap:18px" }, h("button", { onclick: () => replace(CalMain, "liste") }, svg("search")), h("button", { onclick: () => go(EvNew, sel) }, svg("plus")))),
      h("div", { style: "font-size:30px;font-weight:700;padding:4px 16px" }, cap(MOIS[d.getUTCMonth()]) + " " + d.getUTCFullYear()), seg,
      h("div", { class: "wk" }, ["L", "M", "M", "J", "V", "S", "D"].map(x => h("div", { class: "dn" }, x)), days.map(x => h("button", { class: (x === sel ? "sel " : "") + (x === n.date ? "today" : ""), onclick: () => replace(CalMain, "semaine", { sel: x }) }, h("span", null, parseD(x).getUTCDate())))),
      h("div", { class: "row", style: "justify-content:space-between;padding:4px 18px" }, h("button", { class: "red small", onclick: () => replace(CalMain, "semaine", { sel: addDays(sel, -7) }) }, "‹ Semaine d'avant"), h("button", { class: "red small", onclick: () => replace(CalMain, "semaine", { sel: addDays(sel, 7) }) }, "Semaine d'après ›")),
      h("div", { style: "font-weight:600;padding:10px 16px 4px;border-top:.5px solid #2c2c2e" }, cap(jourLong(sel))),
      h("div", { class: "scroll" }, evs.length ? evs.map(e => h("div", { class: "ev" }, h("div", { class: "h" }, e.j ? "journée" : e.h, e.f && e.f.length === 5 ? h("div", null, e.f) : null), h("div", { class: "bar", style: "background:" + evColor(e.c) }), h("div", { class: "grow" }, h("div", { style: "font-weight:600" }, e.t), e.r ? h("div", { class: "small mute" }, "Score : " + e.r) : null))) : h("div", { class: "mute", style: "padding:30px;text-align:center" }, "Aucun évènement")));
  } else if (tab === "liste") {
    const evs = allEvents().slice().sort((a, b) => kOf(a.d, a.h || "00:00") - kOf(b.d, b.h || "00:00"));
    let day = null;
    add(v, h("div", { style: "font-size:30px;font-weight:700;padding:4px 16px" }, "À venir"), seg, h("div", { class: "scroll" }, evs.map(e => { const out = []; if (e.d !== day) { day = e.d; out.push(h("div", { class: "sec", style: e.d < n.date ? "opacity:.5" : "" }, cap(jourLong(e.d)) + (e.d === n.date ? " · aujourd'hui" : ""))); } out.push(h("div", { class: "ev", style: e.d < n.date ? "opacity:.5" : "" }, h("div", { class: "h" }, e.j ? "journée" : e.h), h("div", { class: "bar", style: "background:" + evColor(e.c) }), h("div", { class: "grow" }, h("div", null, e.t), e.f && e.f.length === 10 ? h("div", { class: "small mute" }, "jusqu'au " + jourLong(e.f)) : null))); return out; })));
  } else {
    const cur = D.season.find(w => { const p = w.du.split(" "); return false; });
    const wkDate = w => { const m = w.du.match(/(\d+)(?:er)? (\S+) (\d{4})/); return m ? m[3] + "-" + pad(MOIS.indexOf(m[2]) + 1) + "-" + pad(m[1]) : ""; };
    const nowD = n.date;
    const sc = h("div", { class: "scroll" }, h("div", { class: "small mute", style: "padding:0 16px 8px" }, "Le calendrier ATP et WTA 2027 de ta partie."),
      D.season.map(w => { const s = wkDate(w), e = addDays(s, 6), isCur = nowD >= s && nowD <= e, past = e < nowD; const titles = { 10: "🏆", 19: "🏆" };
        return h("div", { class: "wkrow" + (isCur ? " cur" : ""), id: isCur ? "curwk" : null, style: past ? "opacity:.45" : "" }, h("div", { class: "row" }, h("b", { class: "grow" }, "S" + w.s + " · " + w.du), isCur ? h("span", { class: "red small" }, "cette semaine") : null),
          h("div", { class: "tr", style: "margin-top:4px" }, w.atp.map(x => h("div", null, x))), w.wta.length && w.wta[0].length < 120 ? h("div", { class: "tr mute", style: "margin-top:4px" }, w.wta.filter(x => x.length < 120).map(x => h("div", null, x))) : null); }));
    add(v, h("div", { style: "font-size:30px;font-weight:700;padding:4px 16px" }, "Saison 2027"), seg, sc);
    top.after = () => { const c = sc.querySelector("#curwk"); if (c) sc.scrollTop = c.getBoundingClientRect().top - sc.getBoundingClientRect().top - 4; };
  }
  return v;
}

/* ================= Plans ================= */
function Maps(arg, top) {
  const B = { lon0: 2.276, lat0: 48.859, k: 5200 };
  const pr = (lon, lat) => [195 + (lon - B.lon0) * B.k * Math.cos(48.86 * Math.PI / 180), 430 - (lat - B.lat0) * B.k];
  const path = (pts, close) => pts.map((p, i) => (i ? "L" : "M") + pr(p[0], p[1]).map(x => x.toFixed(1)).join(",")).join("") + (close ? "Z" : "");
  const seine = [[2.415, 48.818], [2.398, 48.824], [2.383, 48.829], [2.366, 48.843], [2.355, 48.849], [2.347, 48.854], [2.335, 48.858], [2.321, 48.863], [2.301, 48.864], [2.290, 48.861], [2.287, 48.855], [2.278, 48.849], [2.275, 48.846], [2.270, 48.838], [2.262, 48.833], [2.255, 48.826], [2.240, 48.826], [2.226, 48.835], [2.222, 48.852], [2.225, 48.870], [2.240, 48.880], [2.262, 48.888], [2.290, 48.905], [2.320, 48.918]];
  const peri = [[2.282, 48.878], [2.297, 48.886], [2.313, 48.894], [2.336, 48.899], [2.359, 48.898], [2.386, 48.897], [2.398, 48.885], [2.409, 48.864], [2.411, 48.847], [2.405, 48.836], [2.392, 48.829], [2.376, 48.822], [2.358, 48.818], [2.342, 48.819], [2.326, 48.823], [2.305, 48.828], [2.288, 48.832], [2.272, 48.836], [2.262, 48.840], [2.255, 48.848], [2.262, 48.857], [2.270, 48.866], [2.276, 48.872]];
  const bois = [[2.255, 48.848], [2.249, 48.843], [2.236, 48.853], [2.232, 48.865], [2.243, 48.879], [2.263, 48.880], [2.272, 48.874], [2.266, 48.860], [2.258, 48.852]];
  const vinc = [[2.411, 48.842], [2.419, 48.829], [2.448, 48.822], [2.470, 48.828], [2.465, 48.842], [2.440, 48.846]];
  const route = [[2.2934, 48.8706], [2.2905, 48.8668], [2.2876, 48.8629], [2.2800, 48.8590], [2.2700, 48.8580], [2.2640, 48.8540], [2.2560, 48.8480], [2.2520, 48.8470], [2.2493, 48.8466]];
  const roads = [[[2.2950, 48.8738], [2.2765, 48.8715]], [[2.2950, 48.8738], [2.2860, 48.8665], [2.2740, 48.8630]], [[2.2700, 48.8580], [2.2620, 48.8470], [2.2580, 48.8380]], [[2.2876, 48.8629], [2.2780, 48.8560], [2.2680, 48.8455]], [[2.2945, 48.8584], [2.3060, 48.8510], [2.3200, 48.8420]], [[2.3212, 48.8656], [2.2950, 48.8738]], [[2.2950, 48.8738], [2.2826, 48.8780]], [[2.2950, 48.8738], [2.2876, 48.8629]], [[2.2950, 48.8738], [2.3086, 48.8784]], [[2.2876, 48.8629], [2.2945, 48.8584]], [[2.3212, 48.8656], [2.3376, 48.8606], [2.3610, 48.8530]], [[2.2950, 48.8738], [2.2880, 48.8835]]];
  const showRoute = !!top.route;
  let tx = 0, ty = 0, sc = 1;
  const pin = (lon, lat, col, lab, big) => { const [x, y] = pr(lon, lat); return `<g transform="translate(${x},${y})"><circle r="${big ? 15 : 12}" fill="${col}" stroke="#fff" stroke-width="2.5"/><text y="4.5" text-anchor="middle" font-size="${big ? 14 : 11}" fill="#fff">${big ? "🎾" : "●"}</text><text y="${big ? 32 : 28}" text-anchor="middle" font-size="12" font-weight="600" fill="#f2f2f7" stroke="#1a1d21" stroke-width="3" paint-order="stroke">${lab}</text></g>`; };
  const lab = (lon, lat, t, s, c) => { const [x, y] = pr(lon, lat); return `<text x="${x}" y="${y}" text-anchor="middle" font-size="${s || 11}" fill="${c || "#8e8e93"}" font-weight="600" stroke="#1a1d21" stroke-width="3" paint-order="stroke">${t}</text>`; };
  const [mx, my] = pr(2.2934, 48.8706);
  const g = `<g id="mg">
<rect x="-2000" y="-2000" width="4400" height="4800" fill="#1f2227"/>
<path d="${path(vinc, 1)}" fill="#1f3326"/><path d="${path(bois, 1)}" fill="#1f3326"/>
<path d="${path(peri, 1)}" fill="#24272d" stroke="#3d424b" stroke-width="5"/>
<path d="${path(seine)}" fill="none" stroke="#28405e" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
${roads.map(r => `<path d="${path(r)}" fill="none" stroke="#3a3f48" stroke-width="3" stroke-linecap="round"/>`).join("")}
${showRoute ? `<path d="${path(route)}" fill="none" stroke="#0a84ff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/>` : ""}
${lab(2.247, 48.866, "Bois de Boulogne", 12, "#5f8f6b")}${lab(2.300, 48.8665, "Seine", 10, "#5a7fae")}${lab(2.342, 48.8595, "PARIS", 18, "#9a9aa0")}
${lab(2.2945, 48.8578, "Tour Eiffel", 11)}${lab(2.2950, 48.8758, "Arc de Triomphe", 11)}${lab(2.2876, 48.8618, "Trocadéro", 10)}${lab(2.2530, 48.8405, "Parc des Princes", 10)}${lab(2.276, 48.852, "16e", 13, "#6c6c72")}${lab(2.2680, 48.8590, "La Muette", 10)}${lab(2.2560, 48.8500, "Porte d'Auteuil", 10)}${lab(2.2830, 48.8560, "Passy", 10)}${lab(2.3150, 48.8560, "7e", 13, "#6c6c72")}${lab(2.3050, 48.8750, "8e", 13, "#6c6c72")}${lab(2.2420, 48.8330, "Boulogne-Billancourt", 10)}${lab(2.2700, 48.8850, "Neuilly-sur-Seine", 10)}
${pin(2.2493, 48.8466, "#ff6a2a", "Stade Roland-Garros", 1)}
<g transform="translate(${mx},${my})"><circle r="26" fill="#0a84ff" opacity=".18"><animate attributeName="r" values="12;30;12" dur="2.4s" repeatCount="indefinite"/></circle><circle r="9" fill="#0a84ff" stroke="#fff" stroke-width="3"/><text y="26" text-anchor="middle" font-size="12" font-weight="600" fill="#f2f2f7" stroke="#1a1d21" stroke-width="3" paint-order="stroke">The Peninsula</text></g>
</g>`;
  const map = h("div", { style: "position:absolute;inset:0", svg: `<svg class="map" viewBox="0 0 390 844">${g}</svg>` });
  const apply = () => { const mg = map.querySelector("#mg"); mg.setAttribute("transform", `translate(${tx},${ty}) translate(195,430) scale(${sc}) translate(-195,-430)`); };
  let drag = null;
  map.addEventListener("pointerdown", e => { drag = [e.clientX, e.clientY, tx, ty]; map.setPointerCapture(e.pointerId); });
  map.addEventListener("pointermove", e => { if (!drag) return; const r = map.getBoundingClientRect(), f = 390 / r.width; tx = drag[2] + (e.clientX - drag[0]) * f; ty = drag[3] + (e.clientY - drag[1]) * f; apply(); });
  map.addEventListener("pointerup", () => drag = null);
  const fav = (ic, col, l, sub, f) => h("button", { style: "display:flex;flex-direction:column;align-items:center;gap:5px;width:76px;font-size:12px", onclick: f }, h("span", { style: `width:56px;height:56px;border-radius:50%;background:${col};display:grid;place-items:center` }, svg(ic)), h("span", { class: "ell", style: "width:76px;text-align:center" }, l), h("span", { class: "tiny mute ell", style: "width:76px;text-align:center" }, sub));
  const P2 = D.places;
  const info = top.place ? P2.find(p => p.id === top.place) : null;
  const sheet = h("div", { class: "sheet" }, h("div", { class: "grab" }),
    info ? h("div", null, h("div", { class: "row" }, h("div", { class: "grow" }, h("div", { style: "font-size:22px;font-weight:700" }, info.nom), h("div", { class: "small mute" }, info.adr)), h("button", { onclick: () => replace(Maps, null, {}) }, svg("x"))),
      info.far ? h("div", { class: "small mute", style: "margin-top:10px" }, info.far + " — hors de la carte") : h("div", { class: "row", style: "gap:8px;margin-top:12px" }, h("button", { style: "flex:1;background:#0a84ff;border-radius:12px;padding:10px;text-align:center;font-weight:600", onclick: () => replace(Maps, null, { place: info.id, route: info.id === "rg" }) }, info.id === "rg" ? "🚗  17 min" : "Ici"), h("button", { style: "flex:1;background:#2c2c2e;border-radius:12px;padding:10px;text-align:center", onclick: () => toast(info.id === "rg" ? "Standard du stade : pas dans la démo" : "Pas de numéro") }, "Appeler")),
      showRoute ? h("div", { class: "small", style: "margin-top:10px" }, "Depuis The Peninsula · environ 6 km par l'avenue Kléber et la porte d'Auteuil (temps estimé, sans trafic).") : null)
      : h("div", null, h("button", { class: "search", style: "margin:0 0 12px;width:100%", onclick: mapSearch }, svg("search"), "Rechercher dans Plans"),
        h("div", { style: "font-weight:700;margin-bottom:8px" }, "Favoris"),
        h("div", { class: "row", style: "gap:4px;align-items:flex-start" }, fav("home", "#0a84ff", "Maison", "680 km", () => replace(Maps, null, { place: "villa" })), fav("people", "#ff9f0a", "Papa et Maman", "680 km", () => replace(Maps, null, { place: "parents" })), fav("star", "#ff6a2a", "Roland-Garros", "4,5 km", () => replace(Maps, null, { place: "rg" })), fav("loc", "#30d158", "Hôtel", "Ici", () => replace(Maps, null, { place: "me" }))),
        h("div", { class: "small mute", style: "margin-top:12px" }, "📍 Ta position : The Peninsula Paris, 19 avenue Kléber")));
  top.static = true;
  const v = h("div", { class: "view mp" }, map, h("div", { class: "mbtn" }, h("button", { onclick: () => { sc = Math.min(4, sc * 1.4); apply(); } }, "+"), h("button", { onclick: () => { sc = Math.max(.5, sc / 1.4); apply(); } }, "−"), h("button", { onclick: () => { tx = ty = 0; sc = 1; apply(); } }, "➤")), sheet);
  return v;
}

/* ================= Spotify ================= */
const Player = { on: false, i: 0, t: 0, tm: null, shuffle: false };
function songDur(i) { return 150 + (i * 37) % 90; }
function songArt(i) { const hh = (i * 47 + 12) % 360; return `background:linear-gradient(135deg,hsl(${hh} 55% 42%),hsl(${(hh + 50) % 360} 60% 20%));`; }
function playSong(i) { Player.i = i; Player.t = 0; Player.on = true; tick(); refresh(); }
function tick() { clearInterval(Player.tm); if (!Player.on) return; Player.tm = setInterval(() => { Player.t++; if (Player.t >= songDur(Player.i)) { Player.i = (Player.i + 1) % D.songs.length; Player.t = 0; refresh(); } const b = document.querySelectorAll(".pbar"); b.forEach(x => x.style.width = (100 * Player.t / songDur(Player.i)) + "%"); const e = $("#pel"); if (e) e.textContent = Math.floor(Player.t / 60) + ":" + pad(Player.t % 60); }, 1000); }
function togglePlay() { Player.on = !Player.on; tick(); refresh(); }
function spMini() {
  const s = D.songs[Player.i];
  return h("div", { class: "mini", style: songArt(Player.i).replace("background", "background") + "filter:saturate(.8)" }, h("button", { class: "row grow", style: "gap:10px;min-width:0", onclick: () => go(Spotify, "now") }, h("div", { class: "ai", style: "width:40px;height:40px;border-radius:4px;" + songArt(Player.i) }, "♪"), h("div", { class: "grow" }, h("div", { class: "ell", style: "font-weight:600;font-size:14px" }, s[0]), h("div", { class: "ell small", style: "opacity:.75" }, s[1] + " · AirPods Pro de Lucas"))), h("button", { onclick: togglePlay }, svg(Player.on ? "pause" : "play", "f")), h("div", { class: "pr" }, h("i", { class: "pbar", style: "width:" + (100 * Player.t / songDur(Player.i)) + "%" })));
}
function Spotify(tab, top) {
  const v = h("div", { class: "view sp" });
  if (tab === "now") {
    const s = D.songs[Player.i];
    v.style.background = "linear-gradient(#5a3a28,#121212 70%)";
    add(v, h("div", { class: "top" }), h("div", { class: "row", style: "padding:6px 18px" }, h("button", { onclick: back, style: "font-size:22px" }, "⌄"), h("div", { class: "grow", style: "text-align:center" }, h("div", { class: "tiny", style: "opacity:.7" }, "LECTURE DEPUIS LA PLAYLIST"), h("b", { class: "small" }, "Jul")), h("button", { onclick: () => sheet(D.songs[Player.i][0], [{ l: "Partager", f: () => shareSheet(D.songs[Player.i][0] + " — " + D.songs[Player.i][1]) }, { l: "Minuteur de veille", f: () => toast("Minuteur : 30 min") }]) }, svg("more"))),
      h("div", { style: "margin:34px 28px;aspect-ratio:1;border-radius:8px;display:grid;place-items:center;font-size:90px;font-weight:900;color:rgba(255,255,255,.85);box-shadow:0 20px 50px rgba(0,0,0,.5);" + songArt(Player.i) }, "♪"),
      h("div", { class: "row", style: "padding:0 28px" }, h("div", { class: "grow" }, h("div", { style: "font-size:22px;font-weight:700" }, s[0]), h("div", { style: "opacity:.7" }, s[1])), h("button", { class: "grn", onclick: () => toast("Dans tes Titres likés") }, svg("check"))),
      h("div", { style: "padding:20px 28px 0" }, h("div", { class: "bar" }, h("i", { class: "pbar", style: "width:" + (100 * Player.t / songDur(Player.i)) + "%" })), h("div", { class: "row tiny", style: "justify-content:space-between;opacity:.7;margin-top:6px" }, h("span", { id: "pel" }, Math.floor(Player.t / 60) + ":" + pad(Player.t % 60)), h("span", null, ""))),
      h("div", { class: "row", style: "justify-content:space-around;padding:18px 20px" }, h("button", { class: Player.shuffle ? "grn" : "", onclick: () => { Player.shuffle = !Player.shuffle; refresh(); } }, svg("shuffle")), h("button", { onclick: () => playSong((Player.i + D.songs.length - 1) % D.songs.length) }, svg("prev", "f")), h("button", { style: "width:66px;height:66px;border-radius:50%;background:#fff;color:#000;display:grid;place-items:center", onclick: togglePlay }, svg(Player.on ? "pause" : "play", "f")), h("button", { onclick: () => playSong(Player.shuffle ? Math.floor(Math.random() * D.songs.length) : (Player.i + 1) % D.songs.length) }, svg("next", "f")), h("button", { onclick: e => { const b = e.currentTarget; b.classList.toggle("grn"); toast(b.classList.contains("grn") ? "Répétition activée" : "Répétition désactivée"); } }, svg("repost"))),
      h("div", { class: "row small grn", style: "padding:0 28px;gap:8px" }, svg("sound"), "AirPods Pro de Lucas"));
    return v;
  }
  const sc = h("div", { class: "scroll top" });
  if (tab === "home") {
    const q = (l, art, f) => h("button", { class: "row", style: "background:#2a2a2a;border-radius:4px;overflow:hidden;gap:8px;height:56px", onclick: f }, h("div", { class: "ai", style: "width:56px;height:56px;" + art }, ""), h("div", { class: "small", style: "font-weight:700;line-height:1.2" }, l));
    add(sc, h("div", { class: "row", style: "padding:4px 16px 10px;gap:10px" }, h("div", { class: "av", style: "width:32px;height:32px;background:#5b6b7a;font-size:13px" }, "LB"), ["Tout", "Musique", "Podcasts"].map((x, i) => h("span", { style: `padding:6px 13px;border-radius:16px;font-size:13px;background:${i ? "#2a2a2a" : "#1ed760"};color:${i ? "#fff" : "#000"}` }, x))),
      h("div", { style: "display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 16px" }, q("Jul", songArt(3), () => go(Spotify, "jul")), q("Titres likés", "background:linear-gradient(135deg,#4a1fd6,#a8c4e6);", () => go(Spotify, "jul")), q("Daily Mix 1", songArt(7), () => go(Spotify, "jul")), q("Rap FR", songArt(9), () => go(Spotify, "jul")), q("Session muscu", songArt(11), () => go(Spotify, "jul")), q("Ta Radio de l'été", songArt(5), () => go(Spotify, "jul"))),
      h("div", { style: "font-size:22px;font-weight:700;padding:22px 16px 10px" }, "Écoutés récemment"),
      h("div", { class: "row", style: "gap:14px;padding:0 16px;overflow-x:auto;align-items:flex-start" }, D.songs.slice(0, 6).map((s, i) => h("button", { style: "width:130px;flex:none", onclick: () => playSong(i) }, h("div", { class: "ai", style: "width:130px;height:130px;border-radius:4px;font-size:40px;" + songArt(i) }, "♪"), h("div", { class: "small ell", style: "font-weight:600;margin-top:6px" }, s[0]), h("div", { class: "tiny mute ell" }, s[1])))),
      h("div", { class: "tiny mute", style: "padding:18px 16px" }, "Démo : pas de son. Les titres sont de vrais titres de Jul."));
  } else {
    sc.style.background = "linear-gradient(#6b3b22,#121212 320px)";
    add(sc, h("button", { onclick: back, style: "padding:0 16px;font-size:22px" }, "‹"), h("div", { style: "display:grid;place-items:center;padding:10px" }, h("div", { class: "ai", style: "width:220px;height:220px;font-size:68px;font-weight:900;letter-spacing:-2px;box-shadow:0 14px 40px rgba(0,0,0,.5);background:linear-gradient(135deg,#f2c14e,#c2410c 55%,#3b0a0a)" }, "JuL")),
      h("div", { style: "padding:4px 16px" }, h("div", { style: "font-size:24px;font-weight:800" }, "Jul"), h("div", { class: "row small", style: "gap:6px;margin-top:6px" }, h("div", { class: "av", style: "width:22px;height:22px;background:#5b6b7a;font-size:9px" }, "LB"), h("b", null, "Lucas Ball")), h("div", { class: "tiny mute", style: "margin-top:4px" }, "🌐 " + D.songs.length + " titres")),
      h("div", { class: "row", style: "padding:6px 16px;gap:18px" }, h("button", { onclick: () => toast("Déjà dans ta bibliothèque") }, svg("plus")), h("button", { onclick: () => sheet("Jul", [{ l: "Partager", f: () => shareSheet("Ma playlist Jul sur Spotify") }, { l: "Télécharger", f: () => toast("Téléchargée") }, { l: "Modifier la playlist", f: () => toast("Pas dans la démo") }]) }, svg("more")), h("div", { class: "grow" }), h("button", { class: Player.shuffle ? "grn" : "", onclick: () => { Player.shuffle = !Player.shuffle; refresh(); } }, svg("shuffle")), h("button", { class: "play", onclick: () => Player.on ? togglePlay() : playSong(Player.i) }, svg(Player.on ? "pause" : "play", "f"))),
      D.songs.map((s, i) => h("button", { class: "trk row", onclick: () => playSong(i) }, h("div", { class: "ai", style: "width:48px;height:48px;border-radius:3px;" + songArt(i) }, "♪"), h("div", { class: "grow" }, h("div", { class: "ell", style: "font-weight:500;color:" + (Player.i === i && Player.on ? "#1ed760" : "#fff") }, s[0]), h("div", { class: "small mute ell" }, s[1])), h("span", { onclick: e => { e.stopPropagation(); sheet(s[0], [{ l: "Ajouter à la file d'attente", f: () => toast("Ajouté à la file") }, { l: "Partager", f: () => shareSheet(s[0] + " — " + s[1]) }, { l: "Voir l'artiste", f: () => toast(s[1]) }]); } }, svg("more")))), h("div", { style: "height:20px" }));
  }
  add(v, sc, spMini(), h("div", { class: "tabbar", style: "background:linear-gradient(transparent,#000 40%);border:0" }, [["home", "home", "Accueil"], ["search", "search", "Rechercher"], ["jul", "list", "Bibliothèque"]].map(([k, ic, l]) => h("button", { class: tab === k ? "on" : "", onclick: () => replace(Spotify, k === "search" ? "home" : k) }, svg(ic), l))));
  return v;
}

/* ================= Photos ================= */
function scene(k) {
  const W = 300, H = 300, sky = (a, b) => `<defs><linearGradient id="s${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#s${k})"/>`;
  const court = (y, col) => `<polygon points="60,${y} 240,${y} 300,300 0,300" fill="${col || "#c4632f"}"/><polygon points="85,${y + 6} 215,${y + 6} 262,296 38,296" fill="none" stroke="#fff" stroke-width="2"/><line x1="44" y1="${(y + 300) / 2}" x2="256" y2="${(y + 300) / 2}" stroke="#ddd" stroke-width="3"/><line x1="150" y1="${y + 6}" x2="150" y2="296" stroke="#fff" stroke-width="1.5"/>`;
  const crowd = (y1, y2, c) => { let s = ""; for (let y = y1; y < y2; y += 6) for (let x = (y % 12 ? 0 : 3); x < W; x += 6) s += `<circle cx="${x}" cy="${y}" r="1.8" fill="hsl(${(x * 7 + y * 13) % 360} 30% ${c || 45}%)"/>`; return s; };
  const eiffel = (x, y, s, glow) => `<g transform="translate(${x},${y}) scale(${s})" fill="${glow ? "#f3b33d" : "#1a1a22"}"><polygon points="0,-120 4,-120 22,0 30,40 18,40 2,-40 -2,-40 -18,40 -30,40 -22,0 -4,-120"/><rect x="-24" y="-2" width="48" height="5"/><rect x="-13" y="-62" width="26" height="4"/></g>${glow ? `<circle cx="${x}" cy="${y - 120 * s}" r="${5 * s}" fill="#fff"/>` : ""}`;
  const pine = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})" fill="#11201a"><rect x="-2" y="-40" width="4" height="40"/><ellipse cx="0" cy="-48" rx="28" ry="12"/><ellipse cx="-10" cy="-56" rx="16" ry="8"/></g>`;
  const S2 = {
    chatrier: sky("#8ec5ff", "#d7ecff") + crowd(40, 140) + `<rect y="138" width="300" height="10" fill="#1f5c3a"/>` + court(148),
    lenglen: sky("#f6c58a", "#ffe9cc") + crowd(30, 150, 40) + `<rect y="148" width="300" height="8" fill="#1f5c3a"/>` + court(156) + `<text x="150" y="146" font-size="8" fill="#fff" text-anchor="middle" font-family="system-ui">COURT SUZANNE-LENGLEN</text>`,
    paris_night: sky("#0b1530", "#2c3b6b") + `<circle cx="240" cy="60" r="16" fill="#f1eedc"/>` + eiffel(110, 250, 1.4, 1) + `<path d="M0 260 L30 240 L60 250 L80 232 L120 246 L160 236 L200 252 L240 238 L300 250 V300 H0Z" fill="#0d0f18"/>` + Array.from({ length: 30 }, (_, i) => `<rect x="${(i * 41) % 290}" y="${262 + (i * 17) % 30}" width="3" height="4" fill="#f5c76b" opacity=".8"/>`).join(""),
    rooftop: sky("#ff9f6b", "#6a4a8c") + `<path d="M0 200 L40 180 L80 190 L90 170 L130 185 L170 165 L220 182 L260 168 L300 180 V300 H0Z" fill="#3c4152"/><path d="M0 240 L60 220 L120 236 L180 214 L240 232 L300 222 V300 H0Z" fill="#2a2d39"/>` + [50, 95, 140, 200, 250].map(x => `<rect x="${x}" y="${150 + (x % 30)}" width="6" height="20" fill="#2a2d39"/>`).join(""),
    court13: sky("#9cd0ff", "#e7f4ff") + `<rect y="90" width="300" height="70" fill="#2f6b44"/><text x="150" y="132" font-size="16" font-weight="700" fill="#fff" text-anchor="middle" font-family="system-ui">COURT 13</text>` + court(160),
    food: `<rect width="300" height="300" fill="#3a2a1e"/><circle cx="150" cy="150" r="110" fill="#f4f1ea"/><circle cx="150" cy="150" r="92" fill="#fff"/><ellipse cx="120" cy="130" rx="42" ry="30" fill="#f7f3e6"/><ellipse cx="180" cy="160" rx="38" ry="22" fill="#b8742f"/><circle cx="130" cy="190" r="12" fill="#3c8a3e"/><circle cx="150" cy="198" r="10" fill="#4fa04a"/><circle cx="112" cy="178" r="9" fill="#e07b39"/>`,
    balls: `<rect width="300" height="300" fill="#c4632f"/>` + [[80, 120], [150, 160], [210, 110], [120, 220], [200, 220]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="26" fill="#dff24a"/><path d="M${x - 24} ${y - 8} Q${x} ${y + 6} ${x + 24} ${y - 8}" stroke="#fff" stroke-width="3" fill="none"/>`).join(""),
    eiffel: sky("#05081a", "#1c2550") + eiffel(150, 270, 2, 1) + Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 53) % 300}" cy="${(i * 31) % 160}" r="${i % 3 ? .6 : 1.1}" fill="#fff"/>`).join(""),
    sea: sky("#ffb36b", "#e25d6a") + `<circle cx="150" cy="150" r="30" fill="#ffd9a0"/><rect y="160" width="300" height="140" fill="#20385e"/><path d="M0 200 Q150 186 300 200" stroke="#ffcf9c" stroke-width="2" fill="none" opacity=".5"/><path d="M0 162 L60 150 L110 158 L150 148 L200 160 V162Z" fill="#4a3a5c"/>` + pine(40, 300, 2) + pine(270, 300, 1.6),
    pool: sky("#7cc7ff", "#d9f0ff") + `<rect y="150" width="300" height="150" fill="#e9e2d3"/><rect x="40" y="175" width="220" height="100" fill="#3ec1e8"/><path d="M50 200 Q90 192 130 200 T210 200 T250 196" stroke="#bff0ff" stroke-width="3" fill="none"/>` + pine(20, 160, 1.5) + pine(280, 160, 1.3),
    rome: sky("#ffcf8a", "#ffeacc") + pine(40, 140, 1.8) + pine(260, 140, 1.6) + pine(150, 120, 1.2) + `<rect y="135" width="300" height="12" fill="#e8dcc8"/>` + court(147),
    trophy: `<rect width="300" height="300" fill="#1c140e"/><path d="M110 70 H190 V120 A40 40 0 0 1 110 120Z" fill="#e8c35a"/><rect x="142" y="160" width="16" height="40" fill="#d2ab45"/><rect x="115" y="200" width="70" height="16" rx="3" fill="#8a5a2b"/><path d="M110 82 H85 A22 22 0 0 0 112 120 M190 82 H215 A22 22 0 0 1 188 120" stroke="#e8c35a" stroke-width="6" fill="none"/>`,
    desert: sky("#ff9d5c", "#ffd9a0") + `<path d="M0 170 L60 110 L120 160 L180 100 L240 150 L300 120 V200 H0Z" fill="#8a5a8c"/><rect y="200" width="300" height="100" fill="#3b6fb6"/>` + court(205, "#3b6fb6"),
  };
  return `<svg class="scene" viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice">${S2[k] || ""}</svg>`;
}
function photoEl(p) { if (p.real) return h("img", { src: IMG[p.k], style: "width:100%;height:100%;object-fit:cover;display:block", alt: "" }); return h("div", { style: "width:100%;height:100%", svg: scene(p.k) }); }
function Photos(tab, top) {
  const L = D.photos.slice().sort((a, b) => kOf(b.d, b.h) - kOf(a.d, a.h));
  const v = h("div", { class: "view pho" });
  const sc = h("div", { class: "scroll top" });
  if (tab === "albums") {
    const al = (t, list) => h("button", { style: "text-align:left", onclick: () => replace(Photos, "recents") }, h("div", { style: "aspect-ratio:1;border-radius:8px;overflow:hidden" }, photoEl(list[0])), h("div", { class: "small", style: "margin-top:4px" }, t), h("div", { class: "tiny mute" }, list.length));
    add(sc, h("div", { class: "big" }, "Albums"), h("div", { style: "display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:0 16px" }, al("Récents", L), al("Roland-Garros 2027", L.filter(p => /Roland|Lenglen|Peninsula|Paris/.test(p.lieu))), al("Antibes", L.filter(p => /Antibes/.test(p.lieu))), al("Titres 🏆", L.filter(p => /Rome|Indian/.test(p.lieu)))));
  } else {
    let day = null; const grid = [];
    add(sc, h("div", { class: "big" }, "Photothèque"), h("div", { class: "small mute", style: "padding:0 16px 8px" }, L.length + " photos"));
    const g = h("div", { class: "pg" }); L.forEach((p, i) => g.append(h("button", { onclick: () => go(PhotoView, i) }, photoEl(p), p.real ? h("span", { class: "tiny", style: "position:absolute;left:4px;bottom:3px;text-shadow:0 1px 2px #000" }, "📷") : null)));
    add(sc, g, h("div", { class: "tiny mute", style: "padding:14px 16px 30px" }, "Les deux photos 📷 sont les tiennes (les stats du quart contre Félix). Les autres sont des illustrations de démo."));
  }
  add(v, sc, h("div", { class: "tabbar" }, [["recents", "photo", "Photothèque"], ["albums", "folder", "Albums"]].map(([k, ic, l]) => h("button", { class: tab === k ? "on" : "", style: tab === k ? "color:#0a84ff" : "", onclick: () => replace(Photos, k) }, svg(ic), l))));
  return v;
}
function PhotoView(i, top) {
  const L = D.photos.slice().sort((a, b) => kOf(b.d, b.h) - kOf(a.d, a.h)); const p = L[i];
  return h("div", { class: "view pho" }, h("div", { class: "top" }), h("div", { class: "row", style: "padding:4px 14px" }, h("button", { onclick: back, style: "color:#0a84ff" }, "‹ Retour"), h("div", { class: "grow", style: "text-align:center" }, h("div", { class: "small", style: "font-weight:600" }, p.lieu), h("div", { class: "tiny mute" }, cap(jourLong(p.d)) + " · " + p.h)), h("span", { style: "width:60px" })),
    h("div", { style: "flex:1;display:grid;place-items:center;overflow:hidden" }, h("div", { style: "width:100%;" + (p.real ? "height:100%" : "aspect-ratio:1") }, p.real ? h("img", { src: IMG[p.k], style: "width:100%;height:100%;object-fit:contain" }) : photoEl(p))),
    h("div", { class: "row", style: "justify-content:space-between;padding:10px 24px 34px;color:#0a84ff" }, h("button", { onclick: () => i > 0 && replace(PhotoView, i - 1) }, "‹"), svg("share"), svg("heart"), svg("info"), svg("trash"), h("button", { onclick: () => i < L.length - 1 && replace(PhotoView, i + 1) }, "›")));
}

/* ================= Notes ================= */
function allNotes() {
  const m = {}; D.notes.forEach(n => m[n.id] = Object.assign({}, n));
  Object.entries(S.dbNotes).forEach(([id, n]) => m[id] = Object.assign({ id }, m[id] || {}, n));
  return Object.values(m).filter(n => !n.del).sort((a, b) => (b.c || 0) - (a.c || 0) || String(b.d).localeCompare(String(a.d)));
}
function NotesList(a, top) {
  top.update = () => { saveScroll(); render({ noanim: true }); };
  const ns = allNotes();
  return h("div", { class: "view nt" }, h("div", { class: "scroll top" }, h("div", { class: "row", style: "padding:0 16px" }, h("button", { class: "acc", onclick: () => toast("Un seul dossier : Notes (iCloud)") }, "‹ Dossiers"), h("div", { class: "grow" }), h("button", { class: "acc", onclick: () => sheet(null, [{ l: "Afficher en galerie", f: () => toast("Pas dans la démo") }, { l: "Trier par date", f: () => toast("Déjà trié par date") }]) }, svg("more"))), h("div", { class: "big" }, "Notes"),
    h("button", { class: "search", style: "width:calc(100% - 32px)", onclick: () => toast("Tape le début du titre : pas de recherche dans la démo") }, svg("search"), "Rechercher"), h("div", { class: "sec" }, "iCloud"),
    h("div", { class: "list np" }, ns.map(n => { const lines = n.txt.split("\n").filter(Boolean); return h("button", { class: "li", style: "display:block;text-align:left", onclick: () => go(NoteEdit, n.id) }, h("div", { style: "font-weight:600" }, lines[0] || "Nouvelle note"), h("div", { class: "small mute ell" }, (n.d ? shortWhen(n.d, "00:00") + "  " : "") + (lines[1] || "Aucun texte supplémentaire"))); }))),
    h("div", { class: "row", style: "padding:10px 20px 32px;justify-content:space-between" }, h("span"), h("span", { class: "tiny mute" }, ns.length + " notes"), h("button", { class: "acc", onclick: () => go(NoteEdit, "n" + Date.now().toString(36)) }, svg("compose"))));
}
function NoteEdit(id, top) {
  top.static = true;
  const n = allNotes().find(x => x.id === id) || { id, txt: "" };
  const ta = h("textarea", { value: n.txt, placeholder: "Note" });
  let tmr = null, last = n.txt;
  const save = () => { clearTimeout(tmr); if (ta.value === last || !S.db) return; last = ta.value; const nn = now(); S.db.doc("notes/" + id).set({ txt: ta.value.slice(0, 20000), d: nn.date, c: Date.now() }).catch(() => toast("Note pas enregistrée")); };
  ta.addEventListener("input", () => { clearTimeout(tmr); tmr = setTimeout(save, 1200); });
  const del = () => { if (!S.db) return toast("Le carnet n'est pas connecté"); S.db.doc("notes/" + id).set({ del: true, c: Date.now() }).then(back); };
  setTimeout(() => ta.focus(), 50);
  return h("div", { class: "view nt" }, h("div", { class: "top" }), h("div", { class: "row", style: "padding:6px 16px" }, h("button", { class: "acc", onclick: () => { save(); back(); } }, "‹ Notes"), h("div", { class: "grow" }), h("button", { class: "acc", onclick: del }, svg("trash")), h("button", { class: "acc", style: "font-weight:600;margin-left:16px", onclick: () => { save(); back(); } }, "OK")),
    h("div", { class: "tiny mute", style: "text-align:center" }, n.d ? cap(jourLong(n.d)) : "Nouvelle note"), ta);
}

/* ================= Réglages ================= */
function Settings(a, top) {
  const r = (ic, bg, l, val, f, sw) => h(f ? "button" : "div", { class: "li", onclick: f }, h("span", { class: "sq", style: "background:" + bg }, h("span", { svg: '<svg viewBox="0 0 24 24" style="width:18px;height:18px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round">' + P[ic] + "</svg>" })), h("div", { class: "grow" }, l), sw != null ? sw : [val ? h("span", { class: "mute" }, val) : null, f ? h("span", { class: "chev" }, "›") : null]);
  const swEl = (k, def) => { const on = LS.get(k, def); const e = h("button", { class: "sw" + (on ? " on" : ""), onclick: ev => { ev.stopPropagation(); const nv = !LS.get(k, def); LS.set(k, nv); e.classList.toggle("on", nv); } }); return e; };
  return h("div", { class: "view st" }, h("div", { class: "scroll top" }, h("div", { class: "big" }, "Réglages"), h("div", { class: "search" }, svg("search"), "Rechercher"),
    h("div", { class: "list" }, h("div", { class: "li" }, h("div", { class: "av", style: "width:60px;height:60px;background:#5b6b7a;font-size:22px" }, "LB"), h("div", { class: "grow" }, h("div", { style: "font-size:20px" }, "Lucas Ball"), h("div", { class: "small mute" }, "Compte Apple, iCloud et plus")), h("span", { class: "chev" }, "›"))),
    h("div", { class: "sec" }, ""), h("div", { class: "list" }, r("airplane", "#ff9500", "Mode Avion", null, null, swEl("avion", false)), r("wifi", "#0a84ff", "Wi-Fi", "The Peninsula Paris", () => { }), r("bt", "#0a84ff", "Bluetooth", "AirPods Pro de Lucas", () => { }), r("bars", "#30d158", "Réseau cellulaire", null, () => { })),
    h("div", { class: "sec" }, ""), h("div", { class: "list" }, r("bell", "#ff3b30", "Notifications", null, () => { }), r("sound", "#ff2d55", "Sons et vibrations", null, () => { }), r("moon", "#5e5ce6", "Concentration", LS.get("focus", false) ? "Match" : "", () => go(Focus)), r("hourglass", "#5e5ce6", "Temps d'écran", null, () => { })),
    h("div", { class: "sec" }, ""), h("div", { class: "list" }, r("gear", "#8e8e93", "Général", null, () => go(About)), r("photo", "#32ade6", "Fond d'écran", null, () => go(Wallpaper)), r("battery", "#30d158", "Batterie", "64 %", () => { }), r("hand", "#0a84ff", "Confidentialité et sécurité", null, () => { })),
    h("div", { class: "sec" }, "TE4"), h("div", { class: "list" }, r("clock", "#c2410c", "Heure de la partie", now().heure, () => go(GameClock)), r("info", "#c2410c", "À propos de cette démo", null, () => go(DemoInfo))), h("div", { style: "height:40px" })));
}
function Focus() {
  const on = LS.get("focus", false);
  const sw = h("button", { class: "sw" + (on ? " on" : ""), onclick: () => { LS.set("focus", !LS.get("focus", false)); replace(Focus); } });
  return h("div", { class: "view st" }, h("div", { class: "top" }), navbar("Concentration", { color: "#0a84ff", backLabel: "Réglages" }), h("div", { class: "scroll" },
    h("div", { class: "list", style: "margin-top:10px" }, h("div", { class: "li" }, h("span", { class: "sq", style: "background:#c2410c" }, "🎾"), h("div", { class: "grow" }, "Match"), sw), h("div", { class: "li" }, h("span", { class: "sq", style: "background:#5e5ce6" }, "☾"), h("div", { class: "grow" }, "Sommeil"), h("span", { class: "mute" }, "23:00–07:30"))),
    h("div", { class: "tiny mute", style: "padding:10px 20px" }, "« Match » coupe les notifications sur l'écran verrouillé. Dans la vraie version, pendant un match, le téléphone reste au vestiaire : rien n'arrive avant la fin.")));
}
function Wallpaper() {
  const mini = (cls, kids) => h("div", { style: "width:150px;height:325px;border-radius:22px;overflow:hidden;position:relative;background:#000 url(" + IMG.wall + ") center/cover" }, kids);
  return h("div", { class: "view st" }, h("div", { class: "top" }), navbar("Fond d'écran", { color: "#0a84ff", backLabel: "Réglages" }), h("div", { class: "scroll" },
    h("div", { class: "row", style: "justify-content:center;gap:16px;padding:20px" }, mini("", h("div", { style: "position:absolute;top:30px;width:100%;text-align:center;font-size:40px;font-weight:700" }, now().heure)), mini("", h("div", { style: "position:absolute;inset:0;background:rgba(0,0,0,.2)" }))),
    h("div", { class: "tiny mute", style: "padding:0 24px;text-align:center" }, "La Terre de nuit, vue de l'espace : l'Europe éclairée, le Groenland sous la lune. Dessinée pour la démo à partir de vraies positions de villes (ce n'est pas l'image d'Apple).")));
}
function GameClock() {
  const n = now();
  const b = (l, f) => h("button", { style: "flex:1;background:#2c2c2e;border-radius:12px;padding:12px;text-align:center;font-weight:600", onclick: f }, l);
  const shift = m => { S.offset += m; S.ver++; checkNew(); replace(GameClock); };
  return h("div", { class: "view st" }, h("div", { class: "top" }), navbar("Heure de la partie", { color: "#0a84ff", backLabel: "Réglages" }), h("div", { class: "scroll" },
    h("div", { style: "text-align:center;padding:20px 0 4px;font-size:64px;font-weight:700" }, n.heure), h("div", { class: "mute", style: "text-align:center" }, cap(jourLong(n.date)) + " 2027 · " + S.state.lieu),
    h("div", { class: "small", style: "text-align:center;margin-top:6px;color:" + (S.offset ? "#ff9f0a" : "#30d158") }, S.offset ? "Aperçu local : +" + S.offset + " min par rapport au carnet" : "Heure du carnet (c'est le narrateur qui l'avance)"),
    h("div", { class: "row", style: "gap:10px;padding:20px 16px 8px" }, b("+10 min", () => shift(10)), b("+1 h", () => shift(60)), b("+8 h", () => shift(480))),
    h("div", { class: "row", style: "padding:0 16px" }, b("Revenir à l'heure du carnet", () => { S.offset = 0; S.ver++; replace(GameClock); })),
    h("div", { class: "tiny mute", style: "padding:16px 20px;line-height:1.5" }, "Chaque message porte l'heure de la partie à laquelle il arrive. Il reste caché tant que l'horloge ne l'a pas atteinte : c'est ce qui donne des réponses « en temps réaliste ». Ici, tu peux avancer l'horloge sur ton écran seulement (le carnet ne bouge pas) : deux messages de mercredi matin attendent déjà.")));
}
function About() {
  return h("div", { class: "view st" }, h("div", { class: "top" }), navbar("Informations", { color: "#0a84ff", backLabel: "Réglages" }), h("div", { class: "scroll" }, h("div", { class: "list np", style: "margin-top:10px" }, [["Nom", "iPhone de Lucas"], ["Version", "TE4 Phone · démo 2"], ["Contacts", String(D.contacts.length)], ["Photos", String(D.photos.length)], ["Titres", String(D.songs.length)]].map(([k, v]) => h("div", { class: "li" }, h("div", { class: "grow" }, k), h("span", { class: "mute" }, v))))));
}
function DemoInfo() {
  const p = (t, l) => [h("div", { class: "sec" }, t), h("div", { class: "list np" }, l.map(x => h("div", { class: "li small", style: "line-height:1.4" }, x)))];
  return h("div", { class: "view st" }, h("div", { class: "top" }), navbar("Cette démo", { color: "#0a84ff", backLabel: "Réglages" }), h("div", { class: "scroll" },
    p("Tiré de ta partie", ["Messages de Julien, Thomas et Matteo (chat 12), le groupe du Council du 24 et du 30 mai, les deux rapports de mai.", "Les posts X de la soirée du 1er juin, avec leurs réponses ; les tendances et l'actu viennent de ta fiche PÉRIODE.", "Classements ATP (24 mai), Race, WTA (17 mai), les tournois 2027 de l'archive (ton parcours, celui d'Elena, les vainqueurs), Roland-Garros tour par tour, le calendrier.", "Ton compte @LBall et ses 11,4 M d'abonnés, les posts Nike du 6 avril et du 29 mai, la Corse, Moscou, le 17 juin, la consultation de Jessica.", "Tes deux photos des stats du quart."]),
    p("Inventé pour remplir la démo", ["Les groupes Les Balls et My Famille, les DM Instagram (fans compris), les commentaires, les légendes des posts de joueurs, les mails, quelques messages (Lena, Anna, Irina, Moynet, PHM, Amélie, Sofia, Julien).", "Les chiffres (abonnés, J'aime, vues) sauf tes 11,4 M. Les pseudos Instagram des joueurs, sauf quelques vrais (Sinner, Alcaraz, Zverev, Félix, Sabalenka, Gauff).", "Ce n'est pas canon : rien de tout ça ne va dans tes sources."]),
    p("Ce qui marche vraiment", ["Ce que tu fais (messages, réactions, posts, commentaires, tweets, abonnements, mails supprimés, notes, photos importées, évènements) est gardé dans le carnet de la démo. Le carnet de la démo n'est relié ni à ChatGPT ni à ta simulation.", "Les messages qui arrivent dans le carnet s'affichent en bannière, à l'heure de la partie."]),
    h("div", { style: "height:40px" })));
}
/* ================= ATP · WTA Live ================= */
function AtpMain(tab, top) {
  const seg = h("div", { class: "seg" }, [["atp", "ATP"], ["race", "Race ATP"], ["wta", "WTA"], ["wrace", "Race WTA"], ["scores", "Roland-Garros"]].map(([k, l]) => h("button", { class: k === tab ? "on" : "", style: k === tab ? "background:#c6f432;color:#0a1626" : "background:#12233a", onclick: () => replace(AtpMain, k) }, l)));
  const v = h("div", { class: "view atp" }, h("div", { class: "top" }), h("div", { class: "row", style: "padding:2px 16px 8px" }, h("div", { class: "grow", style: "font-size:26px;font-weight:800" }, "Live", h("span", { class: "acc" }, " ●")), h("span", { class: "small", style: "color:#8aa0bd" }, "Roland-Garros · 2e semaine")), seg);
  const sc = h("div", { class: "scroll" });
  if (tab === "scores") {
    const g = top.g || "m";
    add(sc, h("div", { class: "row", style: "gap:8px;padding:0 14px 6px" }, [["m", "Simple messieurs"], ["w", "Simple dames"]].map(([k, l]) => h("button", { style: `flex:1;padding:8px;border-radius:10px;text-align:center;font-weight:600;background:${g === k ? "#1d3557" : "transparent"};border:1px solid #1d3557`, onclick: () => replace(AtpMain, "scores", { g: k }) }, l))),
      D.rg[g].map(([t, ms]) => h("div", { class: "card" }, h("div", { class: "small", style: "color:#8aa0bd;font-weight:700;margin-bottom:4px" }, t), ms.map(([a, b, s]) => { const me = /Ball|Rybakina/.test(a + b); return h("div", { class: "m", style: me ? "color:#c6f432" : "" }, h("div", { class: "grow" }, h("div", { style: s ? "font-weight:700" : "" }, a), h("div", { style: "opacity:" + (s ? .55 : 1) }, b)), h("div", { style: "font-variant-numeric:tabular-nums;text-align:right;" + (s ? "" : "color:#8aa0bd") }, s || "à venir")); }))));
  } else {
    const list = D.rank[tab], mine = n => n === "Lucas Ball" || n === "Elena Rybakina";
    const note = { atp: "Classement du 24 mai 2027. Pas de classement pendant le Grand Chelem : le prochain sort le lundi 7 juin.", race: "Race 2027 au 24 mai.", wta: "Classement WTA du 17 mai 2027 (le dernier reçu).", wrace: "Race WTA au 17 mai." }[tab];
    add(sc, h("div", { class: "tiny", style: "color:#8aa0bd;padding:0 16px 8px" }, note),
      list.map(p => h("button", { class: "rk" + (mine(p.n) ? " me" : ""), onclick: () => go(AtpPlayer, Object.assign({ tab }, p)) }, h("span", { class: "n" }, p.r), p.c ? h("span", { class: "c" }, p.c) : null, h("div", { class: "grow ell", style: mine(p.n) ? "color:#c6f432;font-weight:700" : "" }, p.n, p.a ? h("span", { class: "tiny", style: "color:#8aa0bd" }, "  " + p.a + " ans") : null), h("span", { class: "p" }, p.p.toLocaleString("fr-FR")))));
    top.after = () => { const m = sc.querySelector(".rk.me"); if (m && tab !== "race" && tab !== "wrace" && top.scroll == null) sc.scrollTop = Math.max(0, m.offsetTop - 220); };
  }
  add(v, sc, h("div", { style: "height:24px" }));
  return v;
}
function AtpPlayer(p) {
  const isL = p.n === "Lucas Ball", isE = p.n === "Elena Rybakina";
  const extra = isL ? ["Race 2027 : 3e, 3 335 points", "Bilan 2027 au 31 mai : 30 victoires, 4 défaites", "Titres 2027 : Indian Wells, Rome", "Roland-Garros : 19 victoires en 19 matchs", "Demi-finale vendredi 4 juin contre Alexander Zverev"] : isE ? ["Race : 8e", "Dernier titre : Stuttgart (18 avril)", "Quart mercredi 2 juin contre Liudmila Samsonova (13h)"] : [];
  return h("div", { class: "view atp" }, h("div", { class: "top" }), navbar("", { color: "#c6f432" }), h("div", { class: "scroll" },
    h("div", { style: "display:grid;place-items:center;gap:6px;padding:10px 0 16px" }, avatar(p.n, 92, p.n), h("div", { style: "font-size:24px;font-weight:800" }, p.n), h("div", { style: "color:#8aa0bd" }, [p.c, p.a ? p.a + " ans" : null].filter(Boolean).join(" · "))),
    h("div", { class: "row", style: "gap:10px;padding:0 14px" }, h("div", { class: "card grow", style: "margin:0;text-align:center" }, h("div", { class: "tiny", style: "color:#8aa0bd" }, p.tab.includes("race") ? "RACE" : "CLASSEMENT"), h("div", { style: "font-size:34px;font-weight:800" }, p.r)), h("div", { class: "card grow", style: "margin:0;text-align:center" }, h("div", { class: "tiny", style: "color:#8aa0bd" }, "POINTS"), h("div", { style: "font-size:34px;font-weight:800" }, p.p.toLocaleString("fr-FR")))),
    extra.length ? h("div", { class: "card" }, extra.map(x => h("div", { class: "m" }, x))) : null));
}
