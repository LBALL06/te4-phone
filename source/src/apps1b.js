/* ---------- WhatsApp : réactions, pièces jointes, recherche ---------- */
function pressable(el, fn) {
  let t = null, x = 0, y = 0;
  el.addEventListener("pointerdown", e => { x = e.clientX; y = e.clientY; t = setTimeout(() => { t = null; fn(); }, 430); });
  el.addEventListener("pointermove", e => { if (t && (Math.abs(e.clientX - x) > 8 || Math.abs(e.clientY - y) > 8)) { clearTimeout(t); t = null; } });
  ["pointerup", "pointercancel", "pointerleave"].forEach(ev => el.addEventListener(ev, () => { if (t) { clearTimeout(t); t = null; } }));
  el.addEventListener("contextmenu", e => { e.preventDefault(); fn(); });
  el.addEventListener("dblclick", e => { e.preventDefault(); fn(); });
}
function phoneY(el) { const p = $("#phone").getBoundingClientRect(), r = el.getBoundingClientRect(), f = 390 / p.width; return (r.top - p.top) * f; }
function reactBar(b, m) {
  document.querySelectorAll(".rxbar,.rxshade").forEach(x => x.remove());
  const cur = (docGet("save/reacts").r || {})[m.id];
  const set = e => { shade.remove(); bar.remove(); docSet("save/reacts", d => { d.r = d.r || {}; if (d.r[m.id] === e) delete d.r[m.id]; else d.r[m.id] = e; }); refresh(); };
  const shade = h("div", { class: "rxshade", style: "position:absolute;inset:0;z-index:89;background:rgba(0,0,0,.35)", onclick: () => { shade.remove(); bar.remove(); } });
  const bar = h("div", { class: "rxbar", style: "top:" + Math.max(60, phoneY(b) - 62) + "px" },
    ["❤️", "👍", "😂", "😮", "😢", "🙏"].map(e => h("button", { class: e === cur ? "on" : "", onclick: () => set(e) }, e)),
    h("button", { style: "font-size:20px;background:#3b4a54", onclick: () => { shade.remove(); bar.remove(); sheet("Réagir", ["🔥", "💀", "😭", "🫢", "😘", "🎾", "🏆", "👏"].map(e => ({ l: e, f: () => set(e) }))); } }, "+"));
  $("#phone").append(shade, bar);
}
function myPhotos() {
  const base = D.photos.filter(p => p.real).map(p => ({ key: p.k, src: IMG[p.k], vid: false, d: p.d, h: p.h, lieu: p.lieu }));
  return S.dbPhotos.slice().sort((a, b) => (b.c || 0) - (a.c || 0)).map(p => ({ id: p.id, src: p.url, vid: p.type === "video", d: p.date, h: p.heure, lieu: p.lieu || "", nom: p.nom, up: 1 })).concat(base);
}
function photoPicker(title, cb) {
  const list = myPhotos();
  const ov = h("div", { class: "camv" }, h("div", { class: "row", style: "padding:56px 16px 10px;justify-content:space-between" }, h("button", { style: "color:#0a84ff", onclick: () => ov.remove() }, "Annuler"), h("b", null, title), h("span", { style: "width:60px" })),
    h("div", { class: "scroll" }, h("div", { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:2px" }, list.map(p => h("button", { style: "aspect-ratio:1;overflow:hidden;position:relative", onclick: () => { ov.remove(); cb(p); } }, p.vid ? h("video", { src: p.src, muted: true, style: "width:100%;height:100%;object-fit:cover" }) : h("img", { src: p.src, style: "width:100%;height:100%;object-fit:cover" }), p.vid ? h("span", { style: "position:absolute;right:4px;bottom:3px;font-size:11px" }, "▶︎") : null))),
      h("div", { class: "tiny mute", style: "padding:14px 16px" }, "Tes photos et tes vidéos importées dans l'appli Photos.")));
  $("#phone").append(ov);
}
function mediaFields(p) { return p.key ? { imgk: p.key } : { img: p.src, vid: p.vid ? 1 : null }; }
function attachSheet(conv) {
  const send = extra => { if (!S.db) return toast("Le carnet n'est pas connecté"); const n = now(); S.db.collection("msgs").add(Object.assign({ conv, de: "Lucas", texte: "", date: n.date, heure: n.heure, c: Date.now() }, extra)).catch(() => toast("Pas envoyé")); };
  sheet(null, [
    { l: "Photos et vidéos", f: () => photoPicker("Envoyer", p => send(Object.assign(mediaFields(p)))) },
    { l: "Appareil photo", f: cameraView },
    { l: "Position", f: () => send({ texte: "📍 Position : " + PV("position", "—") }) },
    { l: "Contact", f: () => sheet("Partager un contact", PV("partage", []).filter(c => CT[c]).map(c => ({ l: CT[c].full, f: () => send({ texte: "👤 " + CT[c].full + " · " + CT[c].tel }) }))) },
    { l: "Document", f: () => toast("Pas de document à envoyer dans la démo") },
    { l: "Sondage", f: () => toast("Sondage : pas dans la démo") }]);
}
function WaSearch(a, top) {
  top.static = true;
  const q = h("input", { placeholder: "Rechercher", oninput: () => fill() });
  const box = h("div");
  const fill = () => {
    const s = q.value.trim().toLowerCase(); if (!s) { box.replaceChildren(h("div", { class: "pv", style: "padding:30px;text-align:center" }, "Cherche une discussion ou un message.")); return; }
    const chats = waConvs().filter(r => (GR[r.id] ? GR[r.id].nom : nameOf(r.id) + " " + (CT[r.id] ? CT[r.id].full : "")).toLowerCase().includes(s));
    const msgs = allMsgs().filter(m => (m.app || "wa") === "wa" && visible(m) && String(m.texte || "").toLowerCase().includes(s)).sort((x, y) => y.k - x.k).slice(0, 30);
    box.replaceChildren(chats.length ? h("div", { class: "sec" }, "Discussions") : null, ...chats.map(r => waRow(r.id, r.last)), msgs.length ? h("div", { class: "sec" }, "Messages") : null,
      ...msgs.map(m => h("button", { class: "li cl", onclick: () => openChat(m.conv) }, avatar(m.conv, 44), h("div", { class: "grow" }, h("div", { class: "row" }, h("div", { class: "nm grow ell", style: "font-size:15px" }, GR[m.conv] ? GR[m.conv].nom : nameOf(m.conv)), h("span", { class: "tm" }, shortWhen(m.date, m.heure))), h("div", { class: "pv" }, (m.de === "Lucas" ? "Toi : " : "") + m.texte)))));
  };
  fill(); setTimeout(() => q.focus(), 60);
  return h("div", { class: "view wa" }, h("div", { class: "top" }), h("div", { class: "row", style: "padding:4px 12px" }, h("div", { class: "search grow", style: "margin:0" }, svg("search"), q), h("button", { class: "acc", onclick: back }, "Annuler")), h("div", { class: "scroll" }, box));
}
function WaStarred() { return h("div", { class: "view wa" }, h("div", { class: "top" }), navbar("Messages importants", { color: "#21c063" }), h("div", { class: "pv", style: "padding:40px 30px;text-align:center" }, "Aucun message important. Appuie longtemps sur un message pour réagir.")); }

/* ---------- Téléphone : boutons ---------- */
const _Tel = Tel;
Tel = function (tab, top) {
  if (tab === "contacts") return TelContacts(top);
  const v = _Tel(tab, top);
  v.querySelectorAll(".acc").forEach(b => {
    if (b.textContent === "Listes") b.onclick = () => sheet("Listes", ["Tous"].concat(CATS).map(c => ({ l: c, f: () => replace(Tel, "contacts", { cat: c }) })));
    else if (!b.onclick && b.closest(".row")) b.onclick = () => toast("Nouveau contact : pas dans la démo");
  });
  return v;
};
function callScreen(id, video) {
  const t0 = Date.now(); let tm = null;
  const st = h("div", { class: "mute" }, video ? "FaceTime…" : "appel…");
  const end = () => { clearInterval(tm); ov.remove(); };
  const tog = (ic, lb) => { const sp = h("span", { style: "width:72px;height:72px;border-radius:50%;background:rgba(255,255,255,.18);display:grid;place-items:center;transition:background .2s" }, svg(ic, "f")); return h("button", { style: "display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px", onclick: () => { const on = sp.dataset.on !== "1"; sp.dataset.on = on ? "1" : "0"; sp.style.background = on ? "#fff" : "rgba(255,255,255,.18)"; sp.style.color = on ? "#000" : "#fff"; } }, sp, lb); };
  const btn = (ic, lb, bg, f) => h("button", { style: "display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px", onclick: f }, h("span", { style: `width:72px;height:72px;border-radius:50%;background:${bg};display:grid;place-items:center` }, svg(ic, "f")), lb);
  const name = CT[id] ? nameOf(id) : String(id || "Inconnu");
  const ov = h("div", { class: "callv" }, avatar(id || "?", 96, name), h("div", { style: "font-size:30px;font-weight:500;margin-top:14px" }, name), st, h("div", { style: "flex:1" }),
    h("div", { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:26px 34px;margin-bottom:40px" }, tog("sound", "haut-parleur"), btn("video", "FaceTime", "rgba(255,255,255,.18)", () => { st.textContent = "FaceTime…"; }), tog("mic", "silence"), btn("people", "ajouter", "rgba(255,255,255,.18)", () => toast("Appel à plusieurs : pas dans la démo")), btn("x", "raccrocher", "#ff3b30", end), btn("keypad", "clavier", "rgba(255,255,255,.18)", () => toast("Clavier"))),
    h("div", { class: "tiny mute", style: "margin-bottom:46px;padding:0 30px;text-align:center" }, "Dans la vraie version, l'appel part dans le récit et la personne décroche (ou pas)."));
  $("#phone").append(ov);
  setTimeout(() => { if (!ov.isConnected) return; tm = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000) - 2; st.textContent = s < 0 ? (video ? "FaceTime…" : "appel…") : pad(Math.floor(s / 60)) + ":" + pad(s % 60); }, 500); }, 600);
}
const _CC = ContactCard;
ContactCard = function (id) {
  const v = _CC(id);
  v.querySelectorAll(".acc").forEach(b => { if (b.textContent === "Modifier") b.onclick = () => toast("Modifier le contact : pas dans la démo"); });
  const li = v.querySelector(".list.np .li"); if (li) li.onclick = () => callScreen(id);
  return v;
};

function TelContacts(top) {
  top.static = true;
  const q = h("input", { placeholder: "Rechercher", oninput: () => fill() });
  const box = h("div");
  const chips = ["Tous"].concat(CATS).map(c => h("button", { class: c === (top.cat || "Tous") ? "on" : "", onclick: e => { top.cat = c; chips.forEach(x => x.classList.toggle("on", x === e.currentTarget)); fill(); } }, c));
  const fill = () => {
    const f = top.cat || "Tous", s = q.value.trim().toLowerCase();
    const l = D.contacts.filter(c => (f === "Tous" || c.cat === f) && (!s || (c.nom + " " + c.full + " " + c.note).toLowerCase().includes(s))).sort((a, b) => a.full.localeCompare(b.full, "fr"));
    const groups = {}; l.forEach(c => { const L = c.nom[0].toUpperCase(); (groups[L] = groups[L] || []).push(c); });
    box.replaceChildren(f === "Tous" && !s ? h("button", { class: "li", style: "padding:12px 16px", onclick: () => toast("Ta fiche : " + PV("joueur", "Moi")) }, h("div", { class: "av", style: "width:60px;height:60px;font-size:22px;background:#636366" }, "LB"), h("div", null, h("div", { style: "font-size:20px;font-weight:600" }, PV("joueur", "Moi")), h("div", { class: "small mute" }, "Ma fiche"))) : null,
      ...Object.keys(groups).sort((a, b) => a.localeCompare(b, "fr")).map(L => h("div", null, h("div", { class: "tiny mute", style: "padding:6px 16px 2px;font-weight:600" }, L), groups[L].map(c => h("button", { class: "li", style: "padding:9px 16px;border-bottom:.5px solid #2c2c2e", onclick: () => go(ContactCard, c.id) }, h("div", { class: "grow" }, h("span", null, c.nom), c.nom !== c.full ? h("span", { class: "mute small" }, "  " + c.full) : null))))),
      l.length ? null : h("div", { class: "mute", style: "padding:30px;text-align:center" }, "Aucun contact"));
  };
  const seg = h("div", { class: "seg" }, chips);
  fill();
  const t = (k, ic, lb) => h("button", { class: k === "contacts" ? "on" : "", style: k === "contacts" ? "color:#0a84ff" : "", onclick: () => replace(Tel, k) }, svg(ic), lb);
  return h("div", { class: "view tel" }, h("div", { class: "top" }),
    h("div", { class: "row", style: "padding:0 16px;justify-content:space-between" }, h("button", { class: "acc", onclick: () => sheet("Listes", ["Tous"].concat(CATS).map(c => ({ l: c, f: () => { const ch = chips.find(x => x.textContent === c); ch && ch.click(); } }))) }, "Listes"), h("button", { class: "acc", onclick: () => toast("Nouveau contact : pas dans la démo") }, svg("plus"))),
    h("div", { class: "big" }, "Contacts"), h("div", { class: "search" }, svg("search"), q), seg,
    h("div", { class: "scroll" }, box),
    h("div", { class: "tabbar" }, t("favoris", "star", "Favoris"), t("recents", "clock", "Récents"), t("contacts", "user", "Contacts"), t("clavier", "keypad", "Clavier")));
}
