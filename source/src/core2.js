/* ---------- feuilles d'actions, documents d'état, appareil photo, recherche, alimentation ---------- */
function sheet(title, opts, extra) {
  const close = () => ov.remove();
  const ov = h("div", { class: "shov", onclick: e => { if (e.target === ov) close(); } },
    h("div", { class: "sh" }, h("div", { class: "shbox" }, title ? h("div", { class: "sht" }, title) : null, extra || null,
      opts.map(o => h("button", { class: "sho" + (o.red ? " red" : ""), onclick: () => { close(); o.f && o.f(); } }, o.l))),
      h("button", { class: "sho shc", onclick: close }, "Annuler")));
  $("#phone").append(ov);
  return close;
}
function shareSheet(what) {
  const people = ["elena", "matteo", "papa", "maman", "julien", "g_balls", "ugo"].map(id => h("button", { class: "shp", onclick: () => { close(); sendTo(id, what); } }, avatar(id, 52), h("span", { class: "tiny ell", style: "width:64px;text-align:center" }, GR[id] ? GR[id].nom : nameOf(id))));
  const close = sheet("Partager", [{ l: "Copier le lien", f: () => toast("Lien copié") }, { l: "Ajouter à ta story", f: () => toast("Pas de story dans la démo") }], h("div", { class: "row", style: "gap:6px;overflow-x:auto;padding:10px 8px" }, people));
}
function sendTo(conv, txt) {
  if (!S.db) return toast("Le carnet n'est pas connecté");
  const n = now();
  S.db.collection("msgs").add({ conv, de: "Lucas", texte: String(txt).slice(0, 1000), date: n.date, heure: n.heure, c: Date.now() }).then(() => toast("Envoyé à " + (GR[conv] ? GR[conv].nom : nameOf(conv)))).catch(() => toast("Pas envoyé"));
}
const DOCS = {};
let wq = Promise.resolve();
function docGet(p) { return DOCS[p] || (DOCS[p] = {}); }
function docSet(p, mut) {
  const d = JSON.parse(JSON.stringify(docGet(p))); mut(d); DOCS[p] = d;
  if (!S.db) { toast("Le carnet n'est pas connecté : rien n'est gardé"); return; }
  wq = wq.then(() => S.db.doc(p).set(d)).catch(() => toast("Pas enregistré"));
}
function flag(p, field, key) { return !!((docGet(p)[field] || {})[key]); }
function toggleFlag(p, field, key) { let on; docSet(p, d => { d[field] = d[field] || {}; on = !d[field][key]; if (on) d[field][key] = 1; else delete d[field][key]; }); return on; }
function notifOK(m) {
  const app = m.app || "wa";
  if (!LS.get("notif-" + (app === "ig" ? "instagram" : "whatsapp"), true)) return false;
  if (app === "ig") { const inv = D.ig.dm.invitations.some(t => t.id === m.conv) && !flag("save/ig", "accepted", m.conv); if (inv) return false; }
  return true;
}
function cameraView() {
  const ov = h("div", { class: "camv" }, h("div", { class: "row", style: "justify-content:space-between;padding:58px 20px 0" }, h("span", null, "⚡︎"), h("span", { class: "tiny" }, "PHOTO"), h("button", { onclick: () => ov.remove() }, svg("x"))),
    h("div", { style: "flex:1;margin:14px 0;background:#0d0d0f;display:grid;place-items:center;color:#8e8e93;font-size:13px;padding:30px;text-align:center" }, "L'appareil photo, c'est celui de ton vrai téléphone. Dans la démo, tu peux importer tes photos et vidéos dans Photos."),
    h("div", { class: "row", style: "justify-content:space-around;padding:6px 30px 44px" }, h("button", { style: "width:46px;height:46px;border-radius:8px;background:#333", onclick: () => { ov.remove(); openApp("photos"); } }), h("button", { style: "width:72px;height:72px;border-radius:50%;border:4px solid #fff;background:#fff;box-shadow:inset 0 0 0 3px #000", onclick: () => toast("Clic ! (rien n'est pris dans la démo)") }), h("button", { style: "width:46px;height:46px;border-radius:50%;background:#333", onclick: () => toast("Caméra avant") }, "⟲")));
  $("#phone").append(ov);
}
function spotlight() {
  const res = h("div", { class: "scroll", style: "padding:0 16px" });
  const q = h("input", { placeholder: "Rechercher", oninput: () => fill() });
  const fill = () => {
    const s = q.value.trim().toLowerCase();
    const apps = Object.keys(APPS).filter(a => !s || APPS[a].nom.toLowerCase().includes(s));
    const cts = s ? D.contacts.filter(c => (c.nom + " " + c.full).toLowerCase().includes(s)).slice(0, 8) : [];
    res.replaceChildren(h("div", { class: "sec", style: "padding-left:4px" }, "Applis"), h("div", { style: "display:grid;grid-template-columns:repeat(4,1fr);gap:14px" }, apps.map(a => h("button", { class: "app", onclick: () => { ov.remove(); openApp(a); } }, appIcon(a, 56), h("span", null, APPS[a].nom)))),
      cts.length ? h("div", { class: "sec", style: "padding-left:4px" }, "Contacts") : null, cts.map(c => h("button", { class: "li", onclick: () => { ov.remove(); stack = [{ view: Home }]; go(ContactCard, c.id); } }, avatar(c.id, 36), h("div", null, c.nom))));
  };
  const ov = h("div", { class: "camv", style: "background:rgba(10,10,14,.92);backdrop-filter:blur(30px)" }, h("div", { class: "row", style: "padding:56px 12px 8px" }, h("div", { class: "search grow", style: "margin:0" }, svg("search"), q), h("button", { onclick: () => ov.remove(), style: "color:#0a84ff" }, "Annuler")), res);
  $("#phone").append(ov); fill(); setTimeout(() => q.focus(), 50);
}
let torch = false;
function toggleTorch() { torch = !torch; let t = $("#torch"); if (!t) { t = h("div", { id: "torch" }); $("#phone").append(t); } t.style.opacity = torch ? 1 : 0; }
/* alimentation */
function sleepPhone() { S.off = true; let o = $("#offscr"); if (!o) { o = h("div", { id: "offscr", onclick: wakePhone }); $("#phone").append(o); } o.replaceChildren(); o.style.display = "block"; }
function wakePhone() { if (S.dead) return bootPhone(); S.off = false; const o = $("#offscr"); if (o) o.style.display = "none"; stack = [{ view: Lock }]; render(); }
function bootPhone() {
  const o = $("#offscr"); S.dead = false;
  o.replaceChildren(h("div", { style: "position:absolute;inset:0;display:grid;place-items:center" }, h("div", { class: "spin" })));
  setTimeout(() => { S.off = false; o.style.display = "none"; stack = [{ view: Lock }]; render(); }, 1600);
}
function powerMenu() {
  const knob = h("div", { class: "pknob", svg: '<svg viewBox="0 0 24 24" style="width:26px;fill:none;stroke:#ff3b30;stroke-width:2.4;stroke-linecap:round"><path d="M12 3v8M6.3 6.3a8 8 0 1 0 11.4 0"/></svg>' });
  const track = h("div", { class: "ptrack" }, knob, h("span", null, "faire glisser pour éteindre"));
  const ov = h("div", { class: "powv", onclick: e => { if (e.target === ov) ov.remove(); } }, track, h("button", { class: "pcancel", onclick: () => ov.remove() }, "✕", h("div", { class: "tiny" }, "Annuler")));
  let x0 = null, dx = 0;
  knob.addEventListener("pointerdown", e => { x0 = e.clientX; knob.setPointerCapture(e.pointerId); });
  knob.addEventListener("pointermove", e => { if (x0 == null) return; const r = track.getBoundingClientRect(), f = 390 / $("#phone").getBoundingClientRect().width; dx = Math.max(0, Math.min((e.clientX - x0) * f, 222)); knob.style.transform = `translateX(${dx}px)`; });
  knob.addEventListener("pointerup", () => { x0 = null; if (dx > 200) { ov.remove(); stopMedia(); Player.on = false; S.dead = true; sleepPhone(); } else { dx = 0; knob.style.transform = ""; } });
  knob.addEventListener("click", () => { if (dx < 5) { knob.style.transition = "transform .25s"; knob.style.transform = "translateX(40px)"; setTimeout(() => { knob.style.transform = ""; }, 260); } });
  $("#phone").append(ov);
}
let pT = null;
function powerDown() { pT = setTimeout(() => { pT = null; if (!S.off) powerMenu(); }, 650); }
function powerUp() { if (pT) { clearTimeout(pT); pT = null; if (S.off) wakePhone(); else sleepPhone(); } }
