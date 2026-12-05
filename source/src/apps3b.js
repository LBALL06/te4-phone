/* ================= Calendrier : mois, nouvel évènement ================= */
function allEvents() { return D.events.concat(S.dbEvents.map(e => ({ d: e.d, h: e.h || "", t: e.t, c: "perso", j: !e.h, mine: 1, id: e.id }))); }
function CalMonth(sel) {
  const d = parseD(sel), y = d.getUTCFullYear(), mo = d.getUTCMonth();
  const first = isoD(new Date(Date.UTC(y, mo, 1))), off = (new Date(Date.UTC(y, mo, 1)).getUTCDay() + 6) % 7, nd = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
  const ev = allEvents(), n = now().date;
  const cells = [];
  for (let i = 0; i < off; i++) cells.push(h("div"));
  for (let i = 1; i <= nd; i++) { const ds = addDays(first, i - 1); const has = ev.filter(e => evOn(e, ds)); cells.push(h("button", { style: "height:56px;display:flex;flex-direction:column;align-items:center;gap:3px;border-top:.5px solid #2c2c2e;padding-top:6px", onclick: () => { stack.pop(); replace(CalMain, "semaine", { sel: ds }); } }, h("span", { style: "width:30px;height:30px;border-radius:50%;display:grid;place-items:center;" + (ds === n ? "background:#ff453a;font-weight:700" : "") }, i), h("span", { class: "row", style: "gap:2px" }, has.slice(0, 3).map(e => h("i", { style: "width:5px;height:5px;border-radius:50%;background:" + evColor(e.c) }))))); }
  return h("div", { class: "view cal" }, h("div", { class: "top" }), h("div", { class: "row", style: "padding:0 16px;justify-content:space-between" }, h("button", { class: "red", onclick: back }, "‹ " + y), h("span", { class: "row red", style: "gap:18px" }, h("button", { onclick: () => replace(CalMonth, addDays(first, -1)) }, "‹"), h("button", { onclick: () => replace(CalMonth, addDays(first, nd)) }, "›"))),
    h("div", { style: "font-size:30px;font-weight:700;padding:4px 16px 10px" }, cap(MOIS[mo]) + " " + y),
    h("div", { class: "wk", style: "padding:0 8px" }, ["L", "M", "M", "J", "V", "S", "D"].map(x => h("div", { class: "dn" }, x))), h("div", { class: "scroll" }, h("div", { style: "display:grid;grid-template-columns:repeat(7,1fr);padding:0 8px" }, cells)));
}
function EvNew(sel, top) {
  top.static = true;
  const t = h("input", { placeholder: "Titre", style: "width:100%;background:none;border:0;outline:0;color:#fff;font-size:17px" });
  const dd = h("input", { type: "date", value: sel, style: "background:#2c2c2e;border:0;border-radius:8px;padding:6px 8px;color:#fff" });
  const hh = h("input", { type: "time", value: "", style: "background:#2c2c2e;border:0;border-radius:8px;padding:6px 8px;color:#fff" });
  const save = () => { if (!t.value.trim()) return toast("Donne un titre"); if (!S.db) return toast("Le carnet n'est pas connecté"); S.db.collection("events").add({ t: t.value.trim().slice(0, 120), d: dd.value || sel, h: hh.value || "", c: Date.now() }).then(() => { back(); }).catch(() => toast("Pas enregistré")); };
  return h("div", { class: "view cal", style: "background:#1c1c1e" }, h("div", { class: "top" }), h("div", { class: "row", style: "padding:8px 16px" }, h("button", { class: "red", onclick: back }, "Annuler"), h("b", { class: "grow", style: "text-align:center" }, "Nouvel évènement"), h("button", { class: "red", style: "font-weight:600", onclick: save }, "Ajouter")),
    h("div", { class: "scroll", style: "padding-top:10px" }, h("div", { class: "list np" }, h("div", { class: "li" }, t)), h("div", { class: "list np", style: "margin-top:16px" }, h("div", { class: "li" }, h("div", { class: "grow" }, "Date"), dd), h("div", { class: "li" }, h("div", { class: "grow" }, "Heure (vide = journée)"), hh))));
}
/* ================= Plans : recherche ================= */
function mapSearch() {
  const places = D.places.concat([{ id: "eiffel", nom: "Tour Eiffel", adr: "Champ-de-Mars, Paris" }, { id: "arc", nom: "Arc de Triomphe", adr: "Place Charles-de-Gaulle, Paris" }, { id: "pdp", nom: "Parc des Princes", adr: "24 rue du Commandant-Guilbaud, Paris" }]);
  sheet("Rechercher dans Plans", places.map(p => ({ l: p.nom, f: () => replace(Maps, null, D.places.some(x => x.id === p.id) ? { place: p.id, route: p.id === "rg" } : {}) })));
}
/* ================= Mail : supprimer, corbeille, archives ================= */
const MS = "save/mailstate";
function allMails() {
  const st = docGet(MS), del = st.del || {}, lu = st.lu || {}, arc = st.arc || {};
  return D.mails.map(m => Object.assign({}, m, { k: kOf(m.date, m.heure), lu: m.lu || lu[m.id] || MLU[m.id], del: del[m.id], arc: arc[m.id] }))
    .concat(S.dbMails.map(m => Object.assign({}, m, { bal: "envoyes", lu: true, k: kOf(m.date, m.heure), de: "Moi", del: del[m.id] })))
    .filter(m => m.del !== 2);
}
function MailHome(a, top) {
  top.update = () => render({ noanim: true });
  const all = allMails().filter(visible);
  const c = b => all.filter(m => m.bal === b && !m.lu && !m.del && !m.arc).length;
  const row = (ic, l, b, n) => h("button", { class: "li", onclick: () => go(MailBox, b) }, h("span", { class: "acc" }, svg(ic)), h("div", { class: "grow" }, l), n ? h("span", { class: "mute" }, n) : null, h("span", { class: "chev" }, "›"));
  return h("div", { class: "view ml" }, h("div", { class: "scroll top" }, h("div", { class: "row", style: "padding:0 16px;justify-content:flex-end" }, h("button", { class: "acc", onclick: () => toast("Rien à modifier") }, "Modifier")), h("div", { class: "big" }, "Boîtes aux lettres"),
    h("div", { class: "list" }, row("mail", "Toutes les boîtes", "all", c("perso") + c("pro"))),
    h("div", { class: "sec" }, "iCloud — " + ACC.perso), h("div", { class: "list" }, row("mail", "Réception", "perso", c("perso")), row("plane", "Envoyés", "envoyes"), row("folder", "Archives", "archives"), row("trash", "Corbeille", "corbeille")),
    h("div", { class: "sec" }, "iCloud — " + ACC.pro), h("div", { class: "list" }, row("mail", "Réception", "pro", c("pro"))),
    h("div", { class: "tiny mute", style: "padding:8px 18px" }, "La boîte pro est partagée avec " + PV("agent", "ton agente") + ".")),
    h("div", { class: "tb" }, h("span"), h("span", { class: "tiny", style: "color:#8e8e93" }, "Mis à jour à " + now().heure), h("button", { onclick: () => go(MailCompose, {}) }, svg("compose"))));
}
function MailBox(b, top) {
  const titles = { all: "Toutes les boîtes", perso: "Réception", pro: "Réception", envoyes: "Envoyés", corbeille: "Corbeille", archives: "Archives" };
  const l = allMails().filter(m => visible(m) && (b === "corbeille" ? m.del === 1 : !m.del) && (b === "archives" ? m.arc : b === "corbeille" ? true : !m.arc) && (b === "all" ? m.bal !== "envoyes" : b === "corbeille" || b === "archives" ? true : m.bal === b)).sort((x, y) => y.k - x.k);
  top.update = () => { saveScroll(); render({ noanim: true }); };
  const unreadN = l.filter(m => !m.lu).length;
  return h("div", { class: "view ml" }, h("div", { class: "top" }), navbar("", { color: "#0a84ff", backLabel: "Boîtes", right: b === "corbeille" && l.length ? h("button", { class: "acc", onclick: () => sheet("Vider la corbeille ? C'est définitif.", [{ l: "Tout supprimer", red: 1, f: () => docSet(MS, d => { d.del = d.del || {}; l.forEach(m => d.del[m.id] = 2); }) }]) }, "Vider") : null }),
    h("div", { class: "scroll" }, h("div", { class: "big", style: "padding-bottom:0" }, titles[b]), b === "pro" || b === "perso" ? h("div", { class: "small mute", style: "padding:0 16px 8px" }, ACC[b]) : null,
      h("button", { class: "search", style: "width:calc(100% - 32px)", onclick: () => toast("Recherche : pas dans la démo") }, svg("search"), "Rechercher"),
      l.length ? l.map(m => h("button", { class: "mrow", onclick: () => go(MailRead, m.id) }, !m.lu ? h("span", { class: "dot" }) : null, h("div", { class: "row" }, h("div", { class: "de grow ell" }, m.bal === "envoyes" ? "À : " + (m.to || "") : m.de), h("span", { class: "small mute" }, shortWhen(m.date, m.heure) + " ›")), h("div", { class: "ob ell" }, m.obj), h("div", { class: "pv" }, m.txt))) : h("div", { class: "mute", style: "padding:40px;text-align:center" }, "Aucun message")),
    h("div", { class: "tb" }, h("button", { onclick: () => sheet("Filtrer", [{ l: "Non lus", f: () => toast(unreadN + " non lus") }, { l: "Tout marquer comme lu", f: () => docSet(MS, d => { d.lu = d.lu || {}; l.forEach(m => d.lu[m.id] = 1); }) }]) }, svg("list")), h("span", { class: "tiny", style: "color:#8e8e93" }, unreadN ? unreadN + " non lus" : "Mis à jour à " + now().heure), h("button", { onclick: () => go(MailCompose, {}) }, svg("compose"))));
}
function MailRead(id) {
  const m = allMails().find(x => x.id === id); if (!m) return MailHome(null, stack[stack.length - 1]);
  if (!m.lu) setTimeout(() => docSet(MS, d => { d.lu = d.lu || {}; d.lu[id] = 1; if (d.nl) delete d.nl[id]; }), 0);
  const trash = () => { docSet(MS, d => { d.del = d.del || {}; d.del[id] = m.del ? 2 : 1; }); toast(m.del ? "Supprimé définitivement" : "Déplacé vers la corbeille"); back(); };
  const move = () => sheet("Déplacer vers…", [{ l: "Archives", f: () => { docSet(MS, d => { d.arc = d.arc || {}; d.arc[id] = 1; if (d.del) delete d.del[id]; }); toast("Archivé"); back(); } }, { l: "Réception", f: () => { docSet(MS, d => { if (d.arc) delete d.arc[id]; if (d.del) delete d.del[id]; }); toast("Remis dans la réception"); back(); } }]);
  return h("div", { class: "view ml" }, h("div", { class: "top" }), navbar("", { color: "#0a84ff", backLabel: "Retour" }),
    h("div", { class: "scroll" }, h("div", { class: "row", style: "padding:6px 16px" }, avatar(m.de, 42, m.de), h("div", { class: "grow" }, h("div", { style: "font-weight:600" }, m.de), h("div", { class: "small mute" }, "À : " + (m.bal === "envoyes" ? m.to : m.bal === "pro" ? ACC.pro : ACC.perso))), h("span", { class: "small mute" }, shortWhen(m.date, m.heure))),
      h("div", { style: "font-size:20px;font-weight:700;padding:10px 16px 0" }, m.obj), h("div", { class: "body" }, m.txt)),
    h("div", { class: "tb" }, h("button", { onclick: trash, "aria-label": "Supprimer" }, svg("trash")), h("button", { onclick: move, "aria-label": "Déplacer" }, svg("folder")), h("button", { onclick: () => sheet(null, [{ l: "Répondre", f: () => go(MailCompose, { to: m.de, obj: "Re: " + m.obj, from: m.bal === "pro" ? "pro" : "perso" }) }, { l: "Transférer", f: () => go(MailCompose, { obj: "Fwd: " + m.obj, from: m.bal === "pro" ? "pro" : "perso" }) }, { l: "Marquer comme non lu", f: () => { docSet(MS, d => { d.lu = d.lu || {}; delete d.lu[id]; d.nl = d.nl || {}; d.nl[id] = 1; }); back(); } }]) }, svg("reply")), h("button", { onclick: () => go(MailCompose, {}) }, svg("compose"))));
}
/* ================= Photos : les tiennes seulement, import ================= */
async function importMedia() {
  const assets = window.claude && window.claude.use ? await window.claude.use("assets").catch(() => null) : null;
  if (!assets) return toast("Import indisponible ici (il faut être le propriétaire de la page)");
  const inp = h("input", { type: "file", accept: "image/*,video/*", multiple: true, style: "display:none" });
  inp.addEventListener("change", async () => {
    const files = [...inp.files].slice(0, 10);
    for (const f of files) {
      if (f.size > 20 * 1024 * 1024) { toast(f.name + " : plus de 20 Mo"); continue; }
      toast("Import de " + f.name + "…");
      try { const r = await assets.upload(f); const n = now(); await S.db.collection("photos").add({ asset: r.id, url: r.url, type: f.type.startsWith("video") ? "video" : "image", nom: f.name.slice(0, 80), date: n.date, heure: n.heure, c: Date.now() }); toast("Importé"); }
      catch (e) { toast(e && e.code === "too_large" ? "Fichier trop gros" : "Import raté"); }
    }
    inp.remove();
  });
  document.body.append(inp); inp.click();
}
function Photos(tab, top) {
  top.update = () => { saveScroll(); render({ noanim: true }); };
  const L = myPhotos();
  const fav = p => flag("save/photos", "fav", p.id || p.key);
  const v = h("div", { class: "view pho" });
  const sc = h("div", { class: "scroll top" });
  const thumb = (p, i, list) => h("button", { onclick: () => go(PhotoView, { i, f: tab }) }, p.vid ? h("video", { src: p.src, muted: true, style: "width:100%;height:100%;object-fit:cover" }) : h("img", { src: p.src, style: "width:100%;height:100%;object-fit:cover;display:block", alt: "" }), p.vid ? h("span", { class: "tiny", style: "position:absolute;right:5px;bottom:3px;text-shadow:0 1px 2px #000" }, "▶︎") : null, fav(p) ? h("span", { class: "tiny", style: "position:absolute;left:5px;bottom:3px" }, "♥︎") : null);
  if (tab === "albums") {
    const al = (t, k, list) => h("button", { style: "text-align:left", onclick: () => replace(Photos, k) }, h("div", { style: "aspect-ratio:1;border-radius:8px;overflow:hidden;background:#1c1c1e;display:grid;place-items:center" }, list[0] ? (list[0].vid ? h("video", { src: list[0].src, muted: true, style: "width:100%;height:100%;object-fit:cover" }) : h("img", { src: list[0].src, style: "width:100%;height:100%;object-fit:cover" })) : h("span", { class: "mute" }, "—")), h("div", { class: "small", style: "margin-top:4px" }, t), h("div", { class: "tiny mute" }, list.length));
    add(sc, h("div", { class: "big" }, "Albums"), h("div", { style: "display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:0 16px" }, al("Récents", "recents", L), al("Favoris", "fav", L.filter(fav)), al("Vidéos", "videos", L.filter(p => p.vid)), al("Importées", "imports", L.filter(p => p.up))));
  } else {
    const list = tab === "fav" ? L.filter(fav) : tab === "videos" ? L.filter(p => p.vid) : tab === "imports" ? L.filter(p => p.up) : L;
    top.list = list;
    add(sc, h("div", { class: "row", style: "padding:0 16px 0 0" }, h("div", { class: "big grow" }, { fav: "Favoris", videos: "Vidéos", imports: "Importées" }[tab] || "Photothèque"), h("button", { style: "background:#0a84ff;border-radius:16px;padding:6px 14px;font-weight:600;font-size:14px", onclick: importMedia }, "＋ Importer")),
      h("div", { class: "small mute", style: "padding:0 16px 8px" }, list.length + " éléments"),
      h("div", { class: "pg" }, list.map((p, i) => thumb(p, i, list))),
      h("div", { class: "tiny mute", style: "padding:14px 16px 30px;line-height:1.5" }, "Tes deux photos des stats du quart, plus ce que tu importes (photos ou vidéos, 20 Mo au plus) : ça reste dans la démo."));
  }
  add(v, sc, h("div", { class: "tabbar" }, [["recents", "photo", "Photothèque"], ["albums", "folder", "Albums"]].map(([k, ic, l]) => h("button", { class: (tab === k || (k === "recents" && tab !== "albums")) ? "on" : "", style: (tab === k || (k === "recents" && tab !== "albums")) ? "color:#0a84ff" : "", onclick: () => replace(Photos, k) }, svg(ic), l))));
  return v;
}
function PhotoView(a, top) {
  const prev = stack[stack.length - 2]; const L = (prev && prev.list) || myPhotos(); const i = Math.min(a.i, L.length - 1); const p = L[i];
  if (!p) return Photos("recents", top);
  const key = p.id || p.key, fv = flag("save/photos", "fav", key);
  const del = () => sheet("Supprimer cette " + (p.vid ? "vidéo" : "photo") + " ? C'est définitif.", [{ l: "Supprimer", red: 1, f: async () => { try { await S.db.doc("photos/" + p.id).delete(); const as = window.claude && window.claude.use ? await window.claude.use("assets") : null; if (as) { const ph = S.dbPhotos.find(x => x.id === p.id); if (ph && ph.asset) await as.delete(ph.asset).catch(() => {}); } toast("Supprimé"); back(); } catch (e) { toast("Pas supprimé"); } } }]);
  return h("div", { class: "view pho" }, h("div", { class: "top" }), h("div", { class: "row", style: "padding:4px 14px" }, h("button", { onclick: back, style: "color:#0a84ff" }, "‹ Retour"), h("div", { class: "grow", style: "text-align:center" }, h("div", { class: "small", style: "font-weight:600" }, p.lieu || p.nom || "Photo"), h("div", { class: "tiny mute" }, p.d ? cap(jourLong(p.d)) + " · " + p.h : "")), h("span", { style: "width:60px" })),
    h("div", { style: "flex:1;display:grid;place-items:center;overflow:hidden" }, p.vid ? h("video", { src: p.src, controls: true, playsinline: true, style: "width:100%;max-height:100%" }) : h("img", { src: p.src, style: "width:100%;height:100%;object-fit:contain" })),
    h("div", { class: "row", style: "justify-content:space-between;padding:10px 24px 34px;color:#0a84ff" }, h("button", { onclick: () => i > 0 && replace(PhotoView, { i: i - 1 }) }, "‹"), h("button", { onclick: () => shareSheet(p.vid ? "🎬 Vidéo" : "📷 Photo") }, svg("share")), h("button", { style: fv ? "color:#ff375f" : "", onclick: () => { toggleFlag("save/photos", "fav", key); render({ noanim: true }); } }, svg("heart", fv ? "f" : "")), h("button", { onclick: () => sheet(p.nom || "Infos", [{ l: (p.d ? cap(jourLong(p.d)) + " · " + p.h : "Date inconnue") }, { l: p.lieu || "Lieu inconnu" }]) }, svg("info")), p.up ? h("button", { onclick: del }, svg("trash")) : h("button", { onclick: () => toast("Ces deux photos-là restent") }, svg("trash")), h("button", { onclick: () => i < L.length - 1 && replace(PhotoView, { i: i + 1 }) }, "›")));
}
/* ================= Réglages ================= */
function Settings(a, top) {
  const r = (ic, bg, l, val, f, sw) => h(f ? "button" : "div", { class: "li", onclick: f }, h("span", { class: "sq", style: "background:" + bg }, h("span", { svg: '<svg viewBox="0 0 24 24" style="width:18px;height:18px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round">' + P[ic] + "</svg>" })), h("div", { class: "grow" }, l), sw != null ? sw : [val ? h("span", { class: "mute" }, val) : null, f ? h("span", { class: "chev" }, "›") : null]);
  return h("div", { class: "view st" }, h("div", { class: "scroll top" }, h("div", { class: "big" }, "Réglages"), h("button", { class: "search", style: "width:calc(100% - 32px)", onclick: spotlight }, svg("search"), "Rechercher"),
    h("div", { class: "list" }, h("button", { class: "li", onclick: () => go(SetPage, "compte") }, h("div", { class: "av", style: "width:60px;height:60px;background:#5b6b7a;font-size:22px" }, "LB"), h("div", { class: "grow" }, h("div", { style: "font-size:20px" }, PV("joueur", "Moi")), h("div", { class: "small mute" }, "Compte Apple, iCloud et plus")), h("span", { class: "chev" }, "›"))),
    h("div", { class: "sec" }, ""), h("div", { class: "list" }, r("airplane", "#ff9500", "Mode Avion", null, null, swLS("avion", false)), r("wifi", "#0a84ff", "Wi-Fi", PV("wifi", "Wi-Fi"), () => go(SetPage, "wifi")), r("bt", "#0a84ff", "Bluetooth", "Activé", () => go(SetPage, "bt")), r("bars", "#30d158", "Réseau cellulaire", null, () => go(SetPage, "cell"))),
    h("div", { class: "sec" }, ""), h("div", { class: "list" }, r("bell", "#ff3b30", "Notifications", null, () => go(SetPage, "notif")), r("sound", "#ff2d55", "Sons et vibrations", null, () => go(SetPage, "sons")), r("moon", "#5e5ce6", "Concentration", LS.get("focus", false) ? "Match" : "", () => go(Focus)), r("hourglass", "#5e5ce6", "Temps d'écran", null, () => go(SetPage, "ecran"))),
    h("div", { class: "sec" }, ""), h("div", { class: "list" }, r("gear", "#8e8e93", "Général", null, () => go(SetPage, "general")), r("photo", "#32ade6", "Fond d'écran", null, () => go(Wallpaper)), r("battery", "#30d158", "Batterie", "64 %", () => go(SetPage, "batterie")), r("hand", "#0a84ff", "Confidentialité et sécurité", null, () => go(SetPage, "privacy"))),
    h("div", { class: "sec" }, "TE4"), h("div", { class: "list" }, r("clock", "#c2410c", "Heure de la partie", now().heure, () => go(GameClock)), r("info", "#c2410c", "À propos de cette démo", null, () => go(DemoInfo))), h("div", { style: "height:40px" })));
}
function swLS(k, def, after) { const on = LS.get(k, def); const e = h("button", { class: "sw" + (on ? " on" : ""), onclick: ev => { ev.stopPropagation(); const nv = !LS.get(k, def); LS.set(k, nv); e.classList.toggle("on", nv); after && after(nv); } }); return e; }
function SetPage(k) {
  const T = { compte: "Compte Apple", wifi: "Wi-Fi", bt: "Bluetooth", cell: "Réseau cellulaire", notif: "Notifications", sons: "Sons et vibrations", ecran: "Temps d'écran", general: "Général", batterie: "Batterie", privacy: "Confidentialité et sécurité" };
  const li = (l, right, f) => h(f ? "button" : "div", { class: "li", onclick: f }, h("div", { class: "grow" }, l), right != null ? (typeof right === "string" ? h("span", { class: "mute" }, right) : right) : null, f ? h("span", { class: "chev" }, "›") : null);
  let body;
  if (k === "compte") body = [h("div", { style: "display:grid;place-items:center;padding:16px 0;gap:6px" }, h("div", { class: "av", style: "width:90px;height:90px;background:#5b6b7a;font-size:32px" }, "LB"), h("div", { style: "font-size:24px;font-weight:600" }, PV("joueur", "Moi"))), h("div", { class: "list np" }, li("Informations personnelles", null, () => toast("Pas dans la démo")), li("iCloud", "2 To", () => toast("Presque plein")), li("Abonnements", null, () => toast("iCloud+, Spotify"))), h("div", { class: "list np", style: "margin-top:16px" }, h("div", { class: "li", style: "color:#0a84ff" }, "iPhone de Lucas"))];
  else if (k === "wifi") body = [h("div", { class: "list np", style: "margin-top:10px" }, li("Wi-Fi", swLS("wifi", true)), li("✓ " + PV("wifi", "Wi-Fi"), "🔒")), h("div", { class: "sec" }, "Autres réseaux"), h("div", { class: "list np" }, li("RG-Players", "🔒", () => toast("Mot de passe demandé")), li(PV("wifiInvite", "Invités"), "", () => toast("Déjà connecté au réseau de la suite")))];
  else if (k === "bt") body = [h("div", { class: "list np", style: "margin-top:10px" }, li("Bluetooth", swLS("bt", true))), h("div", { class: "sec" }, "Mes appareils"), h("div", { class: "list np" }, li("AirPods Pro de Lucas", "Connecté"), li("JBL de Lucas", "Non connecté"))];
  else if (k === "cell") body = [h("div", { class: "list np", style: "margin-top:10px" }, li("Données cellulaires", swLS("cell", true)), li("Itinérance des données", swLS("roam", false)), li("Partage de connexion", swLS("hotspot", false)))];
  else if (k === "notif") body = [h("div", { class: "tiny mute", style: "padding:10px 20px" }, "Ce qui s'affiche sur l'écran verrouillé et en bannière."), h("div", { class: "list" }, ["whatsapp", "instagram", "mail", "x"].map(app => h("div", { class: "li" }, appIcon(app, 29), h("div", { class: "grow" }, APPS[app].nom), swLS("notif-" + app, app !== "x"))))];
  else if (k === "sons") body = [h("div", { class: "list np", style: "margin-top:10px" }, li("Vibrer en mode silencieux", swLS("vib", true)), li("Sonnerie", "Réflexion", () => toast("♪")), li("Son des messages", "Note", () => toast("♪")))];
  else if (k === "ecran") body = [h("div", { class: "mute", style: "padding:30px 24px;text-align:center" }, "Pas de données de temps d'écran dans la démo.")];
  else if (k === "general") body = [h("div", { class: "list np", style: "margin-top:10px" }, li("Informations", null, () => go(About)), li("Mise à jour logicielle", null, () => toast("iOS est à jour"))), h("div", { class: "list np", style: "margin-top:16px" }, li("Date et heure", now().heure, () => go(GameClock)), li("Clavier", null, () => toast("Français, English"))), h("div", { class: "list np", style: "margin-top:16px" }, h("button", { class: "li", style: "color:#0a84ff", onclick: powerMenu }, "Éteindre"))];
  else if (k === "batterie") body = [h("div", { style: "padding:20px 24px" }, h("div", { style: "font-size:40px;font-weight:700" }, "64 %"), h("div", { class: "mute" }, "Dernière charge : cette nuit, 100 %")), h("div", { class: "list np" }, li("Mode économie d'énergie", swLS("eco", false)), li("État de la batterie", "92 %"))];
  else body = [h("div", { class: "list np", style: "margin-top:10px" }, li("Service de localisation", swLS("loc", true)), li("Suivi", null, () => toast("Aucune app ne peut te suivre")), li("Face ID et code", null, () => toast("Pas dans la démo")))];
  return h("div", { class: "view st" }, h("div", { class: "top" }), navbar(T[k], { color: "#0a84ff", backLabel: "Réglages" }), h("div", { class: "scroll" }, body, h("div", { style: "height:40px" })));
}
/* ================= ATP · WTA Live : classements et tournois ================= */
const WEEKS = D.season.map(w => { const m = w.du.match(/(\d+)(?:er)? (\S+) (\d{4})/); return m ? m[3] + "-" + pad(MOIS.indexOf(m[2]) + 1) + "-" + pad(m[1]) : ""; });
function curWeek() { const n = now().date; let s = 1; WEEKS.forEach((d, i) => { if (d && d <= n) s = i + 1; }); return s; }
function tStatus(t) { const c = curWeek(), a = t.s[0], b = t.s[t.s.length - 1]; return b < c ? "fini" : a <= c ? "live" : "avenir"; }
function seasonTournaments() {
  const out = [], byId = {};
  D.tourn.forEach(t => byId[t.s[0] + "|" + t.ville] = t);
  D.season.forEach(w => {
    [...w.atp.map(x => ["ATP", x]), ...w.wta.map(x => ["WTA", x])].forEach(([tour, line]) => {
      const p = line.replace(/^\S+\s+/, "").split(" — "); const cat = p[0], nom = p[1] || "", ville = (tour === "WTA" ? p[2] : p[1]) || "";
      if (out.some(o => o.nom === nom && o.cat === cat && o.s.includes(w.s))) return;
      const prev = out.find(o => o.nom === nom && o.cat === cat && o.s[o.s.length - 1] === w.s - 1); if (prev) { prev.s.push(w.s); return; }
      const known = D.tourn.find(t => t.s[0] === w.s && (t.ville.toLowerCase().includes((ville || nom).toLowerCase().slice(0, 4)) || nom.toLowerCase().includes(t.ville.toLowerCase().slice(0, 4)) || t.nom.toLowerCase().includes(nom.toLowerCase().slice(0, 6))));
      out.push(Object.assign({ tour, cat, nom, ville, s: [w.s] }, known ? { t: known } : {}));
    });
  });
  return out;
}
function AtpMain(tab, top) {
  const main = tab === "tournois" || tab === "tour" ? "tournois" : "classements";
  const v = h("div", { class: "view atp" }, h("div", { class: "top" }));
  if (main === "classements") {
    const sub = top.sub || (["atp", "race", "wta", "wrace"].includes(tab) ? tab : "atp");
    const seg = h("div", { class: "seg" }, [["atp", "ATP"], ["race", "Race ATP"], ["wta", "WTA"], ["wrace", "Race WTA"]].map(([k, l]) => h("button", { class: k === sub ? "on" : "", style: k === sub ? "background:#c6f432;color:#0a1626" : "background:#12233a", onclick: () => replace(AtpMain, "classements", { sub: k }) }, l)));
    const list = D.rank[sub], mine = n => !!n && (n === PV("joueur", "") || n === PV("partenaire", ""));
    const note = { atp: "Classement du 24 mai 2027. Pas de classement pendant le Grand Chelem : le prochain sort le lundi 7 juin.", race: "Race 2027 au 24 mai.", wta: "Classement WTA du 17 mai 2027 (le dernier reçu).", wrace: "Race WTA au 17 mai : seulement les 10 premières reçues." }[sub];
    const sc = h("div", { class: "scroll" }, h("div", { class: "tiny", style: "color:#8aa0bd;padding:0 16px 8px" }, note),
      list.map(p => h("button", { class: "rk" + (mine(p.n) ? " me" : ""), onclick: () => go(AtpPlayer, Object.assign({ tab: sub }, p)) }, h("span", { class: "n" }, p.r), p.c ? h("span", { class: "c" }, (flagOf(p.c) ? flagOf(p.c) + " " : "") + p.c) : null, h("div", { class: "grow ell", style: mine(p.n) ? "color:#c6f432;font-weight:700" : "" }, p.n, p.a ? h("span", { class: "tiny", style: "color:#8aa0bd" }, "  " + p.a + " ans") : null), h("span", { class: "p" }, p.p.toLocaleString("fr-FR")))));
    add(v, h("div", { class: "row", style: "padding:2px 16px 8px" }, h("div", { class: "grow", style: "font-size:26px;font-weight:800" }, "Classements"), h("span", { class: "small acc" }, "● Live")), seg, sc);
    top.after = () => { const m = sc.querySelector(".rk.me"); if (m && (sub === "atp" || sub === "wta") && top.scroll == null) sc.scrollTop = Math.max(0, m.getBoundingClientRect().top - sc.getBoundingClientRect().top - 160); };
  } else {
    const year = top.year || "2027";
    const ys = h("div", { class: "seg" }, ["2027", "2026", "2025", "2024", "2023"].map(y => h("button", { class: y === year ? "on" : "", style: y === year ? "background:#fff;color:#0a1626" : "background:#12233a", onclick: () => replace(AtpMain, "tournois", { year: y }) }, y)));
    const sc = h("div", { class: "scroll" });
    if (year !== "2027") {
      const l = D.past[year] || [];
      add(sc, h("div", { class: "card" }, h("div", { class: "small", style: "color:#8aa0bd;font-weight:700;margin-bottom:6px" }, "Ce que ta partie a gardé de " + year), l.length ? l.map(([t, w]) => h("div", { class: "m" }, h("div", { class: "grow" }, t), h("b", { style: MOI_RE().test(w) ? "color:#c6f432" : "" }, w))) : h("div", { class: "small mute" }, "Rien dans la démo pour cette année (ton univers commence en 2023).")), h("div", { class: "tiny", style: "color:#8aa0bd;padding:4px 16px" }, "Les tableaux complets des années passées ne sont pas dans la démo."));
    } else {
      const list = seasonTournaments(), cw = curWeek();
      let lastW = null;
      list.forEach(t => {
        if (t.s[0] !== lastW) { lastW = t.s[0]; sc.append(h("div", { class: "wkh" + (t.s.includes(cw) ? " cur" : ""), id: t.s.includes(cw) && !sc.querySelector("#curw") ? "curw" : null }, "S" + t.s[0] + " · semaine du " + D.season[t.s[0] - 1].du + (t.s.includes(cw) ? " · cette semaine" : ""))); }
        const st = t.t ? tStatus(t.t) : (t.s[t.s.length - 1] < cw ? "fini" : t.s[0] <= cw ? "live" : "avenir");
        const champ = t.t ? (t.tour === "WTA" ? t.t.wc : t.t.mc || t.t.wc) : null;
        sc.append(h("button", { class: "tn", onclick: () => go(AtpTourn, t) }, h("span", { class: "pill" + (st === "live" ? " live" : "") }, st === "live" ? "EN COURS" : t.cat.replace("GRAND CHELEM", "GC").replace("MASTERS ", "M").replace("ÉVÉNEMENT SPÉCIAL", "ÉVÉN.")), h("div", { class: "grow" }, h("div", { style: "font-weight:600" }, t.nom), h("div", { class: "tiny", style: "color:#8aa0bd" }, t.tour + (t.ville && t.ville !== t.nom ? " · " + t.ville : "") + (champ && st === "fini" ? " · 🏆 " + champ : ""))), h("span", { class: "chev" }, "›")));
      });
      top.after = () => { const c = sc.querySelector("#curw"); if (c && top.scroll == null) sc.scrollTop = c.getBoundingClientRect().top - sc.getBoundingClientRect().top - 4; };
    }
    add(v, h("div", { class: "row", style: "padding:2px 16px 8px" }, h("div", { class: "grow", style: "font-size:26px;font-weight:800" }, "Tournois")), ys, sc);
  }
  v.append(h("div", { class: "tabbar" }, h("button", { class: main === "classements" ? "on" : "", onclick: () => replace(AtpMain, "classements") }, svg("bars"), "Classements"), h("button", { class: main === "tournois" ? "on" : "", onclick: () => replace(AtpMain, "tournois") }, svg("trophy"), "Tournois")));
  return v;
}
function AtpTourn(t, top) {
  const T = t.t || null;
  const hasM = T && T.m.length, hasW = T && T.w.length;
  const g = top.g || (t.tour === "WTA" && hasW ? "w" : hasM ? "m" : hasW ? "w" : "m");
  const rounds = T ? T[g] : [];
  const ri = top.r != null ? top.r : Math.max(0, rounds.map(r => r[1].some(m => m[2] && m[2] !== "à venir")).lastIndexOf(true));
  const st = T ? tStatus(T) : "avenir";
  const champ = T ? (g === "m" ? T.mc : T.wc) : null;
  const body = h("div", { class: "scroll" });
  if (T && T.m.length + T.w.length) {
    if (hasM && hasW || t.cat.includes("GRAND CHELEM") || t.cat.includes("1000") && (hasM || hasW)) body.append(h("div", { class: "gtabs" }, h("button", { class: g === "m" ? "on" : "", onclick: () => replace(AtpTourn, t, { g: "m" }) }, "Simple messieurs"), h("button", { class: g === "w" ? "on" : "", onclick: () => replace(AtpTourn, t, { g: "w" }) }, "Simple dames")));
    if (rounds.length) {
      body.append(h("div", { class: "rtabs" }, rounds.map(([l], i) => h("button", { class: i === ri ? "on" : "", onclick: () => replace(AtpTourn, t, { g, r: i }) }, l))));
      const ms = rounds[ri][1];
      body.append(ms.length ? h("div", null, ms.map(([a, b, s]) => { const done = s && s !== "à venir", me = MOI_RE().test(a + b); return h("div", { class: "mt", style: me ? "box-shadow:inset 3px 0 0 #c6f432" : "" }, h("div", { class: "pl" }, h("span", { style: (done ? "font-weight:700;" : "") + (me && MOI_RE().test(a) ? "color:#c6f432" : "") }, a + (done ? " ✓" : "")), h("span", { style: "font-variant-numeric:tabular-nums" }, done ? s : "")), h("div", { class: "pl" }, h("span", { style: done ? "opacity:.55" : "" }, b), h("span", { class: "tiny", style: "color:#8aa0bd" }, done ? "" : s || "score pas reçu"))); })) : h("div", { class: "mute", style: "padding:30px;text-align:center" }, "À venir"));
      body.append(h("div", { class: "tiny", style: "color:#8aa0bd;padding:6px 16px 20px" }, "Seuls les matchs que ta partie a gardés sont là (souvent ton parcours ou celui " + PV("partenaireDe", "de ta partenaire") + ")."));
    } else body.append(h("div", { class: "mute", style: "padding:30px;text-align:center" }, champ ? "🏆 " + champ : "Tableau pas reçu."));
  } else body.append(h("div", { class: "card" }, h("div", { class: "small mute" }, st === "avenir" ? "Le tableau n'est pas encore tiré." : T && (T.mc || T.wc) ? "🏆 " + (T.mc || T.wc) + " · tableau complet pas reçu." : "Tableau pas reçu dans la démo.")));
  return h("div", { class: "view atp" }, h("div", { class: "top" }), navbar("", { color: "#c6f432" }),
    h("div", { style: "padding:0 16px 10px" }, h("div", { class: "tiny", style: "color:#8aa0bd;font-weight:700" }, t.cat + " · " + t.tour), h("div", { style: "font-size:24px;font-weight:800;line-height:1.15" }, t.nom), h("div", { class: "small", style: "color:#8aa0bd" }, (t.ville || "") + " · S" + t.s.join("–S") + (st === "live" ? " · en cours" : "")), champ && st === "fini" ? h("div", { style: "margin-top:6px;font-weight:700" }, "🏆 " + champ) : null),
    body);
}
/* tournoi : genre et tours changés sur place (la rangée des tours ne bouge plus) */
function AtpTourn(t, top) {
  top.static = true;
  const T = t.t || null;
  const hasM = !!(T && T.m.length), hasW = !!(T && T.w.length);
  const st = T ? tStatus(T) : "avenir";
  const wrap = h("div");
  const head = h("div", { style: "padding:0 16px 10px" });
  const mt = ([a, b, s]) => { const done = s && s !== "à venir", me = MOI_RE().test(a + b); return h("div", { class: "mt", style: me ? "box-shadow:inset 3px 0 0 #c6f432" : "" }, h("div", { class: "pl" }, h("span", { style: (done ? "font-weight:700;" : "") + (me && MOI_RE().test(a) ? "color:#c6f432" : "") }, a + (done ? " ✓" : "")), h("span", { style: "font-variant-numeric:tabular-nums" }, done ? s : "")), h("div", { class: "pl" }, h("span", { style: done ? "opacity:.55" : "" }, b), h("span", { class: "tiny", style: "color:#8aa0bd" }, done ? "" : s || "score pas reçu"))); };
  const drawHead = g => { const champ = T ? (g === "m" ? T.mc : T.wc) : null; head.replaceChildren(h("div", { class: "tiny", style: "color:#8aa0bd;font-weight:700" }, t.cat + " · " + t.tour), h("div", { style: "font-size:24px;font-weight:800;line-height:1.15" }, t.nom), h("div", { class: "small", style: "color:#8aa0bd" }, (t.ville || "") + " · S" + t.s.join("–S") + (st === "live" ? " · en cours" : "")), champ && st === "fini" ? h("div", { style: "margin-top:6px;font-weight:700" }, "🏆 " + champ) : null); };
  const draw = g => {
    top.g = g; drawHead(g);
    const rounds = T ? T[g] : [];
    const gt = hasM && hasW || (T && (t.cat.includes("GRAND CHELEM") || t.cat.includes("1000"))) ? h("div", { class: "gtabs" }, h("button", { class: g === "m" ? "on" : "", onclick: () => { if (top.g !== "m") { top.r = null; draw("m"); } } }, "Simple messieurs"), h("button", { class: g === "w" ? "on" : "", onclick: () => { if (top.g !== "w") { top.r = null; draw("w"); } } }, "Simple dames")) : null;
    if (!T || !rounds.length) { wrap.replaceChildren(gt, h("div", { class: "card" }, h("div", { class: "small mute" }, st === "avenir" ? "Le tableau n'est pas encore tiré." : T && (g === "m" ? T.mc : T.wc) ? "🏆 " + (g === "m" ? T.mc : T.wc) + " · tableau complet pas reçu." : "Tableau pas reçu dans la démo."))); return; }
    let ri = top.r != null ? top.r : Math.max(0, rounds.map(r => r[1].some(m => m[2] && m[2] !== "à venir")).lastIndexOf(true));
    const list = h("div");
    const fillList = () => { const ms = rounds[ri][1]; list.replaceChildren(ms.length ? h("div", null, ms.map(mt)) : h("div", { class: "mute", style: "padding:30px;text-align:center" }, "À venir")); };
    const btns = rounds.map(([l], i) => h("button", { class: i === ri ? "on" : "", onclick: () => { ri = i; top.r = i; btns.forEach((b, j) => b.classList.toggle("on", j === i)); fillList(); } }, l));
    const rt = h("div", { class: "rtabs" }, btns);
    fillList();
    wrap.replaceChildren(gt, rt, list, h("div", { class: "tiny", style: "color:#8aa0bd;padding:6px 16px 20px" }, "Seuls les matchs que ta partie a gardés sont là (souvent ton parcours ou celui " + PV("partenaireDe", "de ta partenaire") + ")."));
    requestAnimationFrame(() => { const on = rt.querySelector(".on"); if (on) rt.scrollLeft = Math.max(0, on.offsetLeft - rt.offsetLeft - (rt.clientWidth - on.clientWidth) / 2); });
  };
  draw(top.g || (t.tour === "WTA" && hasW ? "w" : hasM ? "m" : hasW ? "w" : "m"));
  return h("div", { class: "view atp" }, h("div", { class: "top" }), navbar("", { color: "#c6f432" }), head, h("div", { class: "scroll" }, wrap));
}
