/* ================= Instagram ================= */
[...D.ig.dm.principal, ...D.ig.dm.invitations].forEach(t => t.msgs.forEach((x, i) => D.msgs.push({ id: "ig-" + t.id + "-" + i, conv: t.id, app: "ig", de: x[0] === "me" ? "Lucas" : t.nom, date: x[1], heure: x[2], texte: x[3] })));
const ISO = { FRA: "FR", ITA: "IT", ESP: "ES", USA: "US", GER: "DE", SRB: "RS", CAN: "CA", AUS: "AU", GBR: "GB", NOR: "NO", DEN: "DK", GRE: "GR", BUL: "BG", POL: "PL", CZE: "CZ", ARG: "AR", CHI: "CL", NED: "NL", BEL: "BE", SUI: "CH", AUT: "AT", KAZ: "KZ", CHN: "CN", JPN: "JP", POR: "PT", CRO: "HR", HUN: "HU", FIN: "FI", SWE: "SE", BRA: "BR", COL: "CO", PER: "PE", UKR: "UA", TPE: "TW", KOR: "KR", IND: "IN", RSA: "ZA", SVK: "SK", SLO: "SI", MON: "MC", LAT: "LV", LTU: "LT", EST: "EE", GEO: "GE", BOL: "BO", URU: "UY", ECU: "EC", MEX: "MX", PHI: "PH", NZL: "NZ", TUN: "TN", MAR: "MA", EGY: "EG", ISR: "IL", TUR: "TR", ROU: "RO", MDA: "MD", BIH: "BA", MNE: "ME", CYP: "CY", LUX: "LU", IRL: "IE", HKG: "HK", THA: "TH", INA: "ID" };
const flagOf = c => ISO[c] ? String.fromCodePoint(...[...ISO[c]].map(ch => 0x1f1a5 + ch.charCodeAt(0))) : "";
const slug = n => String(n).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
/* les vrais pseudos Instagram : ceux du code, plus ceux du contenu privé (D.ig.known, nom → pseudo) */
const KNOWN = Object.assign({ "Jannik Sinner": "janniksin", "Carlos Alcaraz": "carlitosalcarazz", "Alexander Zverev": "alexzverev123", "Félix Auger-Aliassime": "felixaliassime", "Aryna Sabalenka": "arynasabalenka", "Coco Gauff": "cocogauff" }, (D.ig && D.ig.known) || {});
const MEDIA_F = { rolandgarros: "4,2 M", atptour: "5,6 M", wta: "3,1 M", niketennis: "8,9 M", lequipe: "4,8 M", universtennis: "212 k", letweener: "96 k", tennistv: "1,9 M", eurosport_fr: "1,2 M", pvsportfr: "310 k", championsleague: "112 M" };
const MEDIA_B = { rolandgarros: "Official account of Roland-Garros 🎾", atptour: "The official account of the ATP Tour", wta: "The official account of the WTA", niketennis: "Nike Tennis", lequipe: "Le compte officiel de L'Équipe", universtennis: "Toute l'actu du tennis 🎾", letweener: "Le tennis, autrement", tennistv: "The official streaming service of the ATP Tour", eurosport_fr: "Eurosport France", pvsportfr: "Prime Video Sport France", championsleague: "The official account of the UEFA Champions League" };
const ACCS = (() => {
  const m = {};
  D.ig.acc.forEach(a => m[a.u] = { u: a.u, nom: a.nom, v: a.v, kind: MEDIA_B[a.u] ? "media" : "athlete" });
  D.rank.atp.forEach(p => { const u = KNOWN[p.n] || slug(p.n); m[u] = Object.assign(m[u] || {}, { u, nom: p.n, v: 1, kind: "athlete", c: p.c, r: p.r, tour: "ATP" }); });
  D.rank.wta.forEach(p => { const u = KNOWN[p.n] || slug(p.n); m[u] = Object.assign(m[u] || {}, { u, nom: p.n, v: 1, kind: "athlete", c: p.c, r: p.r, tour: "WTA" }); });
  D.contacts.forEach(c => { const u = KNOWN[c.full] || slug(c.full); if (!m[u]) m[u] = { u, nom: c.full, kind: c.cat === "Famille" || /^Team/.test(c.cat || "") ? "perso" : "public" }; });
  return m;
})();
function acc(u) { return ACCS[u] || { u, nom: u, kind: "fan" }; }
function fakeF(u, r) { let x = 0; for (const ch of u) x = (x * 31 + ch.charCodeAt(0)) >>> 0; const base = 4e6 / Math.pow(r || 150, 0.85) * (0.6 + (x % 80) / 100); return base >= 1e6 ? (base / 1e6).toFixed(1).replace(".", ",") + " M" : Math.round(base / 1e3) + " k"; }
/* les abonnés d'un compte Insta : les vrais chiffres connus (médias, D.ig.followers), sinon une estimation selon le classement ; ils grossissent un peu avec le temps de la partie */
function igFollowers(u, A) {
  const v = MEDIA_F[u] || ((D.ig && D.ig.followers) || {})[u] || (A && A.kind === "athlete" ? fakeF(u, A.r) : null);
  if (!v) return "312";
  try { const n = parseAb(v); if (n) { const j = Math.max(0, (parseD(now().date) - parseD("2027-06-01")) / 864e5); return fmtAb(Math.round(n * (1 + 0.0003 * j))); } } catch (e) { }
  return v;
}
function igThread(id) {
  const t = D.ig.dm.principal.concat(D.ig.dm.invitations).find(t => t.id === id);
  if (t) return t;
  if (String(id).startsWith("ig_u_")) { const a = acc(id.slice(5)); return { id, nom: a.nom, u: a.u, v: a.v, msgs: [] }; }
  return null;
}
function igUnread(id) { return unread(id, "ig") > 0; }
/* Les trois dossiers d'Instagram (7 déc. 2026, demande de Lucas) : Principale = les comptes que tu suis (ta liste et ceux suivis
   dans le téléphone), Général = les conversations acceptées avec des gens que tu ne suis pas, Invitations = les demandes.
   Tu peux ranger une conversation toi-même (appui long, ou « ··· » dans la conversation) : ton choix est gardé (save/ig « dossier »). */
const IG_DOSSIERS = ["principal", "general", "invitations"];
const IG_DOSSIER_NOM = { principal: "Principale", general: "Général", invitations: "Invitations" };
function igTous() {
  const base = D.ig.dm.principal.concat(D.ig.dm.invitations), ids = new Set(base.map(t => t.id));
  const extra = [...new Set(allMsgs().filter(m => m.app === "ig" && !ids.has(m.conv)).map(m => m.conv))].map(igThread).filter(Boolean);
  return base.concat(extra);
}
function igDossier(id) {
  const d = (docGet(IGD).dossier || {})[id]; if (IG_DOSSIERS.includes(d)) return d;
  const t = igThread(id); if (!t) return "principal";
  if (D.ig.dm.principal.some(x => x.id === id) || flag(IGD, "follows", t.u)) return "principal";
  const demande = D.ig.dm.invitations.some(x => x.id === id);
  if (demande && !flag(IGD, "accepted", id)) return "invitations";
  if (demande || flag(IGD, "accepted", id)) return "general";
  /* quelqu'un que tu ne suis pas t'écrit en premier : une demande, tant que tu n'as pas répondu */
  const l = allMsgs().filter(m => m.app === "ig" && m.conv === id);
  return l.length && !l.some(m => m.de === "Lucas") ? "invitations" : "general";
}
function igRanger(id, d) {
  docSet(IGD, x => { x.dossier = x.dossier || {}; x.dossier[id] = d; if (d !== "invitations") { x.accepted = x.accepted || {}; x.accepted[id] = 1; } });
  toast("Déplacée vers " + IG_DOSSIER_NOM[d]);
}
function igRangerSheet(id, apres) {
  const cur = igDossier(id);
  sheet(null, IG_DOSSIERS.filter(d => d !== cur).map(d => ({ l: "Déplacer vers " + IG_DOSSIER_NOM[d], f: () => { igRanger(id, d); if (apres) apres(); } })));
}
const igNonLus = () => igTous().filter(t => igDossier(t.id) !== "invitations" && igUnread(t.id)).length;
/* l'appui long (0,5 s) ; le toucher simple garde son action */
function appuiLong(el, f) {
  let tm = null, x0 = 0, y0 = 0, fait = false;
  el.addEventListener("pointerdown", e => { fait = false; x0 = e.clientX; y0 = e.clientY; tm = setTimeout(() => { tm = null; fait = true; f(); }, 500); });
  el.addEventListener("pointermove", e => { if (tm && (Math.abs(e.clientX - x0) > 8 || Math.abs(e.clientY - y0) > 8)) { clearTimeout(tm); tm = null; } });
  ["pointerup", "pointercancel", "pointerleave"].forEach(ev => el.addEventListener(ev, () => { if (tm) { clearTimeout(tm); tm = null; } }));
  el.addEventListener("click", e => { if (fait) { e.stopImmediatePropagation(); e.preventDefault(); fait = false; } }, true);
  el.addEventListener("contextmenu", e => e.preventDefault());
  return el;
}
function igMe() { const p = S.profile || {}; return { user: p.user || D.ig.me.user, nom: p.nom || D.ig.me.nom, bio: p.bio != null ? p.bio : D.ig.me.bio, pron: p.pron || "", lien: p.lien || "", genre: p.genre || "" }; }
const IGD = "save/ig";
const pkey = p => p.key || (p.u + "|" + p.d);
function myPosts() { return S.dbPosts.slice().sort((a, b) => (b.c || 0) - (a.c || 0)).map(p => ({ key: "me|" + p.id, me: 1, u: igMe().user, img: p.img || p.imgk ? { k: "media", src: p.img || IMG[p.imgk], vid: p.vid } : { k: p.style || "txt", l: (p.cap || "").slice(0, 40), bg: "#1a1a2e" }, cap: p.cap || "", lk: "0", com: "0", comments: [], t: shortWhen(p.date, p.heure), d: p.date + " " + p.heure, reel: p.vid ? 1 : 0 })); }
function allPosts() { return myPosts().concat(D.ig.feed); }
function postBy(key) { return allPosts().find(p => pkey(p) === key); }
const TILE_BG = { clay: "linear-gradient(160deg,#d0703c,#9c4a22)", rome: "linear-gradient(160deg,#c8643a,#5b2a1a)", iw: "linear-gradient(160deg,#e7b36a,#7a4a2a)", lena: "linear-gradient(160deg,#2b2f4a,#7a5a8a)", sea: "linear-gradient(#f6a35c,#e0656d 40%,#2b3d6b 41%,#13243f)", team: "linear-gradient(160deg,#1e4d3a,#0f2a20)" };
function igTile(sp, small) {
  sp = sp || {}; const fs = small ? .45 : 1;
  const t = h("div", { class: "tile" });
  if (sp.k === "media") { t.append(sp.vid ? h("video", { src: sp.src, muted: true, playsinline: true, loop: true, autoplay: !small }) : h("img", { src: sp.src, alt: "" })); }
  else if (sp.k === "photo") { t.style.background = `radial-gradient(circle at 30% 20%,${sp.bg || "#444"},#0d0d0d 90%)`; t.append(h("div", { class: "photo-ph", style: small ? "font-size:8px;padding:8%;gap:4px" : "" }, h("span", { style: `font-size:${small ? 16 : 30}px;font-style:normal;opacity:.6` }, "📷"), small ? null : h("span", null, sp.d))); }
  else if (sp.k === "txt") { t.style.background = sp.bg || "#111"; t.append(h("div", { style: `padding:12%;color:#fff;font-weight:800;font-size:${(sp.l.length < 6 ? 72 : sp.l.length < 30 ? 30 : 20) * fs}px;line-height:1.08;letter-spacing:-.5px;white-space:pre-line;font-family:Impact,"Arial Narrow Bold",system-ui` }, sp.l, sp.sub ? h("div", { style: `font:600 ${13 * fs}px system-ui;opacity:.8;margin-top:8px;letter-spacing:0` }, sp.sub) : null)); }
  else if (sp.k === "vs") { t.style.background = TILE_BG.clay; t.append(h("div", { style: `color:#fff;font-weight:800;font-size:${28 * fs}px;line-height:1.15;text-shadow:0 2px 10px rgba(0,0,0,.3)` }, sp.a, h("div", { style: `font-size:${14 * fs}px;opacity:.85;margin:4px 0` }, "VS"), sp.b, h("div", { style: `font:600 ${12 * fs}px system-ui;opacity:.85;margin-top:10px` }, sp.sub || ""))); }
  else if (sp.k === "court") { t.style.background = "#c4632f"; t.append(h("div", { style: "position:absolute;inset:14% 22%;border:2px solid rgba(255,255,255,.85)" }, h("div", { style: "position:absolute;left:0;right:0;top:50%;border-top:3px solid rgba(255,255,255,.9)" }), h("div", { style: "position:absolute;left:50%;top:22%;bottom:22%;border-left:2px solid rgba(255,255,255,.8)" }), h("div", { style: "position:absolute;left:0;right:0;top:22%;border-top:2px solid rgba(255,255,255,.8)" }), h("div", { style: "position:absolute;left:0;right:0;bottom:22%;border-top:2px solid rgba(255,255,255,.8)" })), sp.l ? h("div", { style: `position:absolute;bottom:8%;left:0;right:0;color:#fff;font-weight:800;font-size:${22 * fs}px;text-shadow:0 2px 8px rgba(0,0,0,.5)` }, sp.l) : null); }
  else { t.style.background = TILE_BG[sp.k] || "#222"; if (sp.l) t.append(h("div", { style: `color:#fff;font-weight:700;font-size:${16 * fs}px` }, sp.l)); }
  return t;
}
function igAv(u, size, ring) {
  const a = u === "me" ? avatar("me", size, PV("joueur", "Moi")) : avatar(u, size, acc(u).nom || u);
  a.style.border = "2px solid #000";
  if (u === "me") { a.textContent = "LB"; a.style.background = "#5b6b7a"; }
  return ring ? h("div", { class: "ring" + (ring === "seen" ? " seen" : ""), style: `width:${size + 8}px;height:${size + 8}px` }, h("div", { style: "border:0" }, a)) : a;
}
const igBack = () => h("button", { onclick: back, svg: '<svg viewBox="0 0 13 21" style="width:13px;height:21px;stroke:#fff;fill:none;stroke-width:2.6"><path d="M11 2 2 10.5 11 19"/></svg>' });
const openProfile = u => u === igMe().user || u === "me" ? go(IgMain, "profile") : go(IgProfile, u);
function igTabs(cur) {
  const b = (k, ic, f) => h("button", { class: k === cur ? "on" : "", onclick: f || (() => replace(IgMain, k)) }, svg(ic, k === cur ? "f" : ""));
  const me = igAv("me", 26); me.style.border = cur === "profile" ? "2px solid #fff" : "1px solid #555";
  return h("div", { class: "tabbar" }, b("home", "home"), b("search", "search"), b("new", "plusb", () => go(IgNew)), b("reels", "reels"), h("button", { onclick: () => replace(IgMain, "profile") }, me));
}
function postMenu(p) {
  const k = pkey(p), f = flag(IGD, "follows", p.u);
  sheet(null, [{ l: flag(IGD, "saved", k) ? "Retirer des enregistrements" : "Enregistrer", f: () => { toggleFlag(IGD, "saved", k); refresh(); } },
    p.me ? { l: "Supprimer la publication", red: 1, f: () => { if (S.db) S.db.doc("posts/" + k.slice(3)).delete().then(() => toast("Publication supprimée")); } } : { l: f ? "Ne plus suivre" : "Suivre", f: () => { toggleFlag(IGD, "follows", p.u); refresh(); } },
    { l: "Partager", f: () => shareSheet("Publication de @" + p.u + " : " + p.cap.slice(0, 80)) }, { l: "À propos de ce compte", f: () => openProfile(p.u) }, p.me ? null : { l: "Signaler", red: 1, f: () => toast("Merci de nous avoir signalé ce contenu") }].filter(Boolean));
}
function igPostEl(p) {
  const k = pkey(p), liked = flag(IGD, "likes", k), saved = flag(IGD, "saved", k);
  const ncom = (p.comments || []).length + S.dbComments.filter(c => c.post === k).length;
  const like = () => { toggleFlag(IGD, "likes", k); refresh(); };
  const tile = igTile(p.img); let lastTap = 0;
  tile.addEventListener("click", () => { const t = Date.now(); if (t - lastTap < 320 && !flag(IGD, "likes", k)) like(); lastTap = t; });
  return h("div", { class: "post" },
    h("div", { class: "ph" }, h("button", { onclick: () => openProfile(p.u) }, p.me ? igAv("me", 32) : igAv(p.u, 32, "ring"), h("span", null, h("b", null, p.u), p.v ? h("span", { class: "ver" }, "✓") : null, p.collab ? h("span", { class: "small" }, " et ", h("b", null, p.collab)) : null)), h("div", { class: "grow" }), h("button", { onclick: () => postMenu(p) }, svg("more"))),
    tile,
    h("div", { class: "acts" }, h("button", { style: liked ? "color:#ff3040" : "", onclick: like }, svg("heart", liked ? "f" : "")), h("button", { onclick: () => go(IgComments, k) }, svg("comment")), h("button", { onclick: () => shareSheet("Publication de @" + p.u) }, svg("plane")), h("div", { class: "grow" }), h("button", { onclick: () => { toggleFlag(IGD, "saved", k); refresh(); } }, svg("bookmark", saved ? "f" : ""))),
    h("div", { class: "cap" }, h("b", null, liked ? (p.lk === "0" ? "1 J'aime" : "Aimé par vous et " + p.lk + " personnes") : p.lk + " J'aime")),
    p.cap ? h("div", { class: "cap" }, h("button", { onclick: () => openProfile(p.u) }, h("b", null, p.u + " ")), p.cap) : null,
    ncom ? h("button", { class: "cap mute", onclick: () => go(IgComments, k) }, "Voir les " + (p.com !== "0" ? p.com : ncom) + " commentaires") : h("button", { class: "cap mute", onclick: () => go(IgComments, k) }, "Ajouter un commentaire…"),
    h("div", { class: "cap mute tiny" }, p.t));
}
function IgMain(tab, top) {
  const v = h("div", { class: "view ig" });
  stopMedia(); top.update = null;
  if (tab === "home") {
    const dmN = igNonLus();
    const sc = h("div", { class: "scroll" },
      h("div", { class: "igtop" }, h("div", { class: "lg" }, "Instagram"), h("button", { onclick: () => go(IgActivity) }, svg("heart")), h("button", { style: "position:relative", onclick: () => go(IgDM, "principal") }, svg("plane"), dmN ? h("span", { class: "badge", style: "position:absolute;top:-8px;right:-10px;background:#ff3040;color:#fff" }, dmN) : null)),
      h("div", { class: "stories" }, h("button", { class: "st", onclick: newStory }, h("div", { style: "position:relative" }, igAv("me", 64), h("span", { style: "position:absolute;right:-2px;bottom:-2px;width:22px;height:22px;border-radius:50%;background:#0095f6;border:2px solid #000;display:grid;place-items:center;font-weight:700" }, "+")), "Votre story"),
        (window.TE4_SON_COMPTE ? [] : ["rolandgarros", "alexzverev123", "niketennis", "atptour", "arynasabalenka", "universtennis", "letweener", "wta", "lequipe"]).map((u, i) => h("button", { class: "st", onclick: () => igStory(u) }, igAv(u, 60, flag(IGD, "seen", u) || i > 5 ? "seen" : "ring"), h("span", { class: "ell", style: "width:70px;text-align:center" }, u)))),
      allPosts().map(p => igPostEl(p)),
      h("div", { style: "text-align:center;padding:26px 20px 30px" }, h("div", { style: "font-size:34px" }, "✓"), h("div", { style: "font-weight:600" }, "Vous êtes à jour"), h("div", { class: "small mute" }, "Vous avez vu toutes les nouvelles publications de ces derniers jours.")));
    v.append(sc); top.update = () => { saveScroll(); render({ noanim: true }); };
  } else if (tab === "search") {
    const q = h("input", { placeholder: "Rechercher", value: top.q || "", oninput: () => { top.q = q.value; fill(); } });
    const box = h("div");
    const fill = () => {
      const s = q.value.trim().toLowerCase();
      if (!s) { box.replaceChildren(h("div", { class: "pgrid" }, allPosts().map(p => h("button", { style: "position:relative", onclick: () => go(IgPost, pkey(p)) }, igTile(p.img, true), p.reel ? h("span", { style: "position:absolute;top:5px;right:5px", svg: '<svg viewBox="0 0 24 24" style="width:16px;fill:none;stroke:#fff;stroke-width:2">' + P.reels + "</svg>" }) : null)))); return; }
      box.replaceChildren(...Object.values(ACCS).filter(a => (a.u + " " + a.nom).toLowerCase().includes(s)).slice(0, 50).map(a => h("button", { class: "li", onclick: () => openProfile(a.u) }, igAv(a.u, 44), h("div", { class: "grow" }, h("div", { style: "font-weight:600" }, a.u, a.v ? h("span", { class: "ver" }, "✓") : null), h("div", { class: "small mute ell" }, a.nom + (a.r ? " · " + a.tour + " n°" + a.r : ""), flag(IGD, "follows", a.u) ? " · Suivi(e)" : "")))));
    };
    v.append(h("div", { class: "top" }), h("div", { class: "row", style: "padding-right:14px" }, h("div", { class: "search grow", style: "margin-top:4px" }, svg("search"), q), q.value ? h("button", { onclick: () => { q.value = ""; top.q = ""; fill(); } }, "Annuler") : null), h("div", { class: "scroll" }, box)); fill(); top.static = true;
  } else if (tab === "reels") {
    v.append(reelPager(D.ig.reels), h("div", { style: "position:absolute;top:58px;left:16px;font-size:22px;font-weight:700;z-index:3" }, "Reels"), h("button", { style: "position:absolute;top:58px;right:16px;z-index:3", onclick: cameraView }, svg("cam")));
    top.static = true;
  } else {
    v.append(igProfileView({ me: true }));
  }
  v.append(igTabs(tab));
  return v;
}
function reelPager(list) {
  const pager = h("div", { class: "scroll", style: "scroll-snap-type:y mandatory" });
  const cvs = [];
  list.forEach((r, i) => {
    const k = "reel|" + r.u + "|" + i, liked = flag(IGD, "likes", k);
    const c = h("canvas", { width: 390, height: 760 }); cvs.push([c, r.seed]);
    const lb = h("button", { style: liked ? "color:#ff3040" : "", onclick: () => { const on = toggleFlag(IGD, "likes", k); lb.style.color = on ? "#ff3040" : ""; lb.firstChild.classList.toggle("f", on); } }, svg("heart", liked ? "f" : ""), h("div", null, r.lk));
    const fb = h("button", { style: "border:1px solid #fff;border-radius:6px;padding:1px 7px;font-size:12px", onclick: () => { const on = toggleFlag(IGD, "follows", r.u); fb.textContent = on ? "Suivi(e)" : "Suivre"; } }, flag(IGD, "follows", r.u) ? "Suivi(e)" : "Suivre");
    pager.append(h("div", { style: "height:100%;scroll-snap-align:start;position:relative" }, h("div", { class: "reel" }, c,
      h("div", { class: "ov" }, h("div", { class: "row", style: "gap:8px;margin-bottom:6px" }, h("button", { onclick: () => openProfile(r.u) }, igAv(r.u, 30)), h("button", { onclick: () => openProfile(r.u) }, h("b", null, r.u)), fb), h("div", null, r.cap), h("button", { class: "small", style: "margin-top:6px", onclick: () => toast("Son original · " + r.u) }, "♫ Son original")),
      h("div", { class: "side" }, lb, h("button", { onclick: () => go(IgComments, k) }, svg("comment"), h("div", null, r.com)), h("button", { onclick: () => shareSheet("Reel de @" + r.u) }, svg("plane")), h("button", { onclick: () => sheet(null, [{ l: "Enregistrer", f: () => toggleFlag(IGD, "saved", k) }, { l: "Pas intéressé", f: () => toast("On vous en montrera moins") }, { l: "Signaler", red: 1, f: () => toast("Merci") }]) }, svg("more"))))));
  });
  startReels(cvs);
  return pager;
}
function startReels(cvs) {
  let on = true; const t0 = performance.now();
  const draw = t => {
    if (!on) return;
    cvs.forEach(([c, seed]) => {
      const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > window.innerHeight) return;
      const x = c.getContext("2d"), W = c.width, H = c.height, s = (t - t0) / 1000 * (seed === 1 ? .55 : 1);
      x.fillStyle = seed === 4 ? "#0d1f12" : "#2b1208"; x.fillRect(0, 0, W, H);
      x.save(); x.translate(W / 2, H / 2 - 20); x.scale(1, .82);
      x.fillStyle = seed === 4 ? "#2f6b3a" : "#c4632f"; x.fillRect(-170, -330, 340, 660);
      x.strokeStyle = "rgba(255,255,255,.9)"; x.lineWidth = 3; x.strokeRect(-130, -290, 260, 580); x.strokeRect(-100, -290, 200, 580);
      x.beginPath(); x.moveTo(-100, -150); x.lineTo(100, -150); x.moveTo(-100, 150); x.lineTo(100, 150); x.moveTo(0, -150); x.lineTo(0, 150); x.stroke();
      x.lineWidth = 5; x.beginPath(); x.moveTo(-150, 0); x.lineTo(150, 0); x.stroke();
      const ph = (s * .9 + seed) % 2, u = ph < 1 ? ph : 2 - ph;
      const ax = Math.sin(s * 1.3 + seed) * 70, bx = Math.cos(s * 1.1 + seed * 2) * 80;
      const px = (1 - u) * ax + u * bx, py = 270 - u * 540, hg = Math.sin(u * Math.PI) * 60;
      x.fillStyle = "rgba(0,0,0,.35)"; x.beginPath(); x.ellipse(px + 8, py + 6, 7, 4, 0, 0, 7); x.fill();
      x.fillStyle = "#e2f54a"; x.beginPath(); x.arc(px, py - hg, 7 + hg / 25, 0, 7); x.fill();
      [[ax, 300, "#f4f4f4"], [bx, -300, "#1d3557"]].forEach(([qx, qy, col]) => { x.fillStyle = "rgba(0,0,0,.3)"; x.beginPath(); x.ellipse(qx + 6, qy + 8, 16, 9, 0, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(qx, qy, 14, 0, 7); x.fill(); });
      x.restore();
      const g = x.createLinearGradient(0, H * .55, 0, H); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.75)"); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = "rgba(255,255,255,.35)"; x.fillRect(0, H - 3, W, 3); x.fillStyle = "#fff"; x.fillRect(0, H - 3, W * ((s / 9) % 1), 3);
    });
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw); mediaStop.push(() => on = false);
}
function newStory() { sheet("Votre story", [{ l: "Importer depuis Photos", f: () => photoPicker("Nouvelle story", () => toast("Story publiée (démo : visible seulement ici)")) }, { l: "Appareil photo", f: cameraView }]); }
function igStory(u) {
  docSet(IGD, d => { d.seen = d.seen || {}; d.seen[u] = 1; });
  const p = D.ig.feed.find(f => f.u === u);
  const bar = h("i", { style: "display:block;height:100%;width:0;background:#fff;transition:width 5s linear" });
  let tm = null;
  const close = () => { clearTimeout(tm); ov.remove(); refresh(); };
  const inp = h("input", { placeholder: "Envoyer un message", style: "flex:1;background:none;border:0;outline:0;color:#fff", onclick: e => { e.stopPropagation(); clearTimeout(tm); }, onkeydown: e => { if (e.key === "Enter" && inp.value.trim()) { const t = "ig_u_" + u; sendIg(t, "↩︎ Story : " + inp.value.trim()); close(); } } });
  const ov = h("div", { style: "position:absolute;inset:0;z-index:40;background:#000;display:flex;flex-direction:column", onclick: close },
    h("div", { style: "padding:52px 10px 8px" }, h("div", { style: "height:2px;background:rgba(255,255,255,.35);border-radius:1px;overflow:hidden" }, bar), h("div", { class: "row", style: "margin-top:10px;gap:8px" }, igAv(u, 32), h("b", null, u), h("span", { class: "mute small" }, p ? p.t : "1 h"), h("div", { class: "grow" }), svg("x"))),
    h("div", { style: "flex:1;display:grid;place-items:center;border-radius:10px;overflow:hidden;margin:0 0 80px" }, p ? igTile(p.img) : igTile({ k: "court", l: "" })),
    h("div", { class: "row", style: "position:absolute;bottom:34px;left:12px;right:12px;gap:12px" }, h("div", { class: "row grow", style: "border:1px solid rgba(255,255,255,.5);border-radius:22px;padding:10px 16px" }, inp), h("button", { onclick: e => { e.stopPropagation(); toast("❤️ envoyé"); } }, svg("heart")), h("button", { onclick: e => { e.stopPropagation(); shareSheet("Story de @" + u); } }, svg("plane"))));
  $("#phone").append(ov); requestAnimationFrame(() => requestAnimationFrame(() => bar.style.width = "100%"));
  tm = setTimeout(close, 5200);
}
function IgPost(key, top) {
  const p = postBy(key);
  top.update = () => { saveScroll(); render({ noanim: true }); };
  return h("div", { class: "view ig" }, h("div", { class: "row", style: "padding:56px 14px 8px;gap:12px" }, igBack(), h("b", { style: "font-size:17px" }, "Publications")), h("div", { class: "scroll" }, p ? igPostEl(p) : h("div", { class: "mute", style: "padding:40px;text-align:center" }, "Publication introuvable")));
}
function IgComments(key, top) {
  const p = postBy(key) || { comments: [], u: key.split("|")[1] || "", cap: "" };
  const list = h("div"), ouverts = top.ouverts || (top.ouverts = new Set());
  let cible = null;
  const bar = h("div", { class: "row tiny mute", style: "display:none;padding:8px 14px;background:#262626;justify-content:space-between" });
  /* répondre à un commentaire : on le touche (ou « Répondre ») ; la photo ouvre le profil */
  const viser = (ck, u, txt) => { cible = { ck, u, txt }; bar.style.display = "flex"; bar.replaceChildren(h("span", null, "En réponse à " + u), h("button", { onclick: () => { cible = null; bar.style.display = "none"; inp.value = ""; inp.placeholder = "Ajouter un commentaire pour " + p.u + "…"; } }, "✕")); inp.value = "@" + u + " "; inp.placeholder = "Répondre à " + u + "…"; inp.focus(); };
  const nar = k => typeof mondeReplies === "function" ? mondeReplies(k) : [];
  const row = (u, txt, likes, ck, ind, when, onReply) => { const l = flag(IGD, "clikes", ck); return h("div", { class: "cmt", style: ind ? "padding-left:44px" : "" }, h("button", { onclick: () => openProfile(u) }, igAv(u, ind ? 28 : 32)), h("div", { class: "grow tx", onclick: onReply }, h("b", null, u + " "), txt, h("div", { class: "tiny mute", style: "margin-top:3px" }, (when ? when + " · " : "") + (Number(likes || 0) + (l ? 1 : 0)) + " J'aime · ", h("button", { class: "tiny mute", onclick: e => { e.stopPropagation(); onReply(); } }, "Répondre"))), h("button", { style: l ? "color:#ff3040" : "", onclick: () => { toggleFlag(IGD, "clikes", ck); fill(); } }, svg("heart", l ? "f" : ""))); };
  const mineRow = (c, ind) => h("div", { class: "cmt", style: ind ? "padding-left:44px" : "" }, igAv("me", ind ? 28 : 32), h("div", { class: "grow tx" }, h("b", null, igMe().user + " "), c.texte, h("div", { class: "tiny mute", style: "margin-top:3px" }, dayLabel(c.date) + " " + c.heure)), h("button", { class: "tiny mute", onclick: () => S.db && S.db.doc("comments/" + c.id).delete() }, "Supprimer"));
  /* sous un commentaire : les réponses des autres, les tiennes, et ce qu'on te répond (le narrateur) */
  const fil = (gk, keys, kids, mine) => {
    const rows = [];
    kids.forEach(j => { const c = p.comments[j], ck = key + "#" + j; rows.push(row(c[0], c[1], c[2], ck, 1, "", () => viser(gk, c[0], c[1]))); });
    keys.forEach(k => nar(k).forEach(r => rows.push(row(r.compte, r.texte, 0, "n|" + r.compte + r.heure, 1, dayLabel(r.date) + " " + r.heure, () => viser(gk, r.compte, r.texte)))));
    mine.forEach(c => { rows.push(mineRow(c, 1)); nar("c|" + c.id).forEach(r => rows.push(row(r.compte, r.texte, 0, "n|" + r.compte + r.heure, 1, dayLabel(r.date) + " " + r.heure, () => viser(gk, r.compte, r.texte)))); });
    if (!rows.length) return [];
    const autres = kids.length + keys.reduce((n, k) => n + nar(k).length, 0);
    if (ouverts.has(gk) || mine.length || autres === 0) return rows;
    return [h("button", { class: "tiny mute", style: "padding:2px 0 10px 58px;text-align:left", onclick: () => { ouverts.add(gk); fill(); } }, "——  Voir " + (autres > 1 ? "les " + autres + " réponses" : "la réponse"))];
  };
  const fill = () => {
    const all = S.dbComments.filter(c => c.post === key).sort((a, b) => (a.c || 0) - (b.c || 0));
    const top0 = all.filter(c => !c.replyTo), reps = gk => all.filter(c => c.replyTo === gk);
    const cs = p.comments || [], out = [];
    cs.forEach((c, i) => {
      if (c[3]) return;
      const kids = []; for (let j = i + 1; j < cs.length && cs[j][3]; j++) kids.push(j);
      const gk = key + "#" + i;
      out.push(row(c[0], c[1], c[2], gk, 0, "", () => viser(gk, c[0], c[1])));
      out.push(...fil(gk, [gk].concat(kids.map(j => key + "#" + j)), kids, reps(gk)));
    });
    top0.forEach(c => { const gk = "c|" + c.id; out.push(mineRow(c, 0)); out.push(...nar(gk).map(r => row(r.compte, r.texte, 0, "n|" + r.compte + r.heure, 1, dayLabel(r.date) + " " + r.heure, () => viser(gk, r.compte, r.texte)))); reps(gk).forEach(m => { out.push(mineRow(m, 1)); nar("c|" + m.id).forEach(r => out.push(row(r.compte, r.texte, 0, "n|" + r.compte + r.heure, 1, dayLabel(r.date) + " " + r.heure, () => viser(gk, r.compte, r.texte)))); }); });
    list.replaceChildren(
      p.cap ? h("div", { class: "cmt", style: "border-bottom:.5px solid #262626;padding-bottom:12px" }, h("button", { onclick: () => openProfile(p.u) }, igAv(p.u, 34)), h("div", { class: "tx" }, h("b", null, p.u + " "), p.cap, h("div", { class: "tiny mute" }, p.t || ""))) : null,
      ...out,
      !cs.length && !all.length ? h("div", { class: "mute", style: "text-align:center;padding:40px" }, "Pas encore de commentaires. Lancez la conversation.") : null);
  };
  fill();
  const inp = h("input", { placeholder: "Ajouter un commentaire pour " + p.u + "…", style: "flex:1;background:none;border:0;outline:0;color:#fff" });
  const send = () => { const t = inp.value.trim(); if (!t) return; if (!S.db) return toast("Le carnet n'est pas connecté"); const n = now(); const c0 = cible; S.db.collection("comments").add(Object.assign({ post: key, sur: "@" + p.u + " : " + String(p.cap || "").slice(0, 150), texte: t.slice(0, 500), date: n.date, heure: n.heure, c: Date.now() }, c0 ? { replyTo: c0.ck, replyU: c0.u, replyTxt: String(c0.txt || "").slice(0, 200) } : {})).then(() => { inp.value = ""; if (c0) { ouverts.add(c0.ck); cible = null; bar.style.display = "none"; inp.placeholder = "Ajouter un commentaire pour " + p.u + "…"; } }).catch(() => toast("Pas publié")); };
  inp.addEventListener("keydown", e => { if (e.key === "Enter") send(); });
  top.update = fill;
  return h("div", { class: "view ig" }, h("div", { class: "row", style: "padding:56px 14px 10px;gap:12px;border-bottom:.5px solid #262626" }, igBack(), h("b", { class: "grow", style: "font-size:17px;text-align:center" }, "Commentaires"), h("button", { onclick: () => shareSheet("Publication de @" + p.u) }, svg("plane"))),
    h("div", { class: "scroll" }, list),
    bar,
    h("div", { class: "row", style: "gap:14px;padding:8px 14px;font-size:24px;border-top:.5px solid #262626" }, ["❤️", "🙌", "🔥", "👏", "😢", "😍", "😮", "😂"].map(e => h("button", { onclick: () => { inp.value += e; } }, e))),
    h("div", { class: "row", style: "gap:10px;padding:6px 14px 30px" }, igAv("me", 34), h("div", { class: "row grow", style: "border:1px solid #363636;border-radius:22px;padding:9px 14px" }, inp, h("button", { style: "color:#0095f6;font-weight:600", onclick: send }, "Publier"))));
}
function IgActivity() {
  const it = (u, txt, when, img) => h("button", { class: "li", onclick: () => openProfile(u) }, igAv(u, 44), h("div", { class: "grow small" }, h("b", null, u + " "), txt, h("span", { class: "mute" }, " " + when)), img ? h("div", { style: "width:44px;height:44px;overflow:hidden" }, igTile(img, true)) : null);
  return h("div", { class: "view ig" }, h("div", { class: "row", style: "padding:56px 14px 10px;gap:12px" }, igBack(), h("b", { style: "font-size:20px" }, "Notifications")), h("div", { class: "scroll" },
    h("div", { class: "sec", style: "color:#fff;text-transform:none;font-size:16px;font-weight:700" }, "Aujourd'hui"),
    it("rolandgarros", "vous a identifié(e) dans une publication.", "32 min", (D.ig.feed[0] || {}).img),
    it("atptour", "vous a identifié(e) dans une publication.", "3 h", { k: "txt", l: "98", bg: "#0b1f3a" }),
    it("universtennis", "vous a mentionné(e) dans un commentaire.", "4 h"),
    h("div", { class: "sec", style: "color:#fff;text-transform:none;font-size:16px;font-weight:700" }, "Cette semaine"),
    it("niketennis", "vous a identifié(e) dans une publication.", "3 j", { k: "txt", l: "PARIS NEVER FORGOT.", bg: "#141414" }),
    h("div", { class: "tiny mute", style: "padding:16px" }, "Les mentions J'aime et les nouveaux abonnés arrivent par milliers : pas dans la démo.")));
}
function igProfileView(a) {
  const me = a.me, top = stack[stack.length - 1], ptab = top.ptab || "grid";
  const A = me ? null : acc(a.u);
  const mine = myPosts();
  const posts = me ? mine : D.ig.feed.filter(f => f.u === a.u);
  const saved = me ? allPosts().filter(p => flag(IGD, "saved", pkey(p))) : [];
  const list = ptab === "grid" ? posts : ptab === "tagged" ? (me ? D.ig.me.tagged.map(t => ({ img: t.img, key: null, u: t.cap })) : []) : ptab === "reels" ? posts.filter(p => p.reel) : ptab === "saved" ? saved : [];
  const pt = (k, ic) => h("button", { class: ptab === k ? "on" : "", onclick: () => { top.ptab = k; saveScroll(); render({ noanim: true }); } }, svg(ic));
  const follows = typeof igSuivisN === "function" ? igSuivisN() : Object.keys((docGet(IGD).follows) || {}).length;
  const isF = !me && flag(IGD, "follows", a.u);
  const bio = me ? igMe().bio : A.kind === "athlete" ? [flagOf(A.c), A.tour ? A.tour + " · n°" + A.r : ""].filter(Boolean).join("  ") : MEDIA_B[a.u] || "";
  const cat = me ? "" : A.kind === "athlete" ? "Athlète" : A.kind === "media" ? (a.u === "niketennis" ? "Marque" : "Média/actualités") : "";
  const stats = me ? [[String(mine.length), "publications"], [D.ig.me.abonnes, "followers"], [String(follows), "suivi(e)s"]] : [[String(Math.max(posts.length, A.kind === "athlete" ? 300 + (A.r || 100) * 3 : 4000)), "publications"], [igFollowers(a.u, A), "followers"], [A.kind === "athlete" ? String(200 + (A.r || 50) % 500) : "180", "suivi(e)s"]];
  return h("div", { class: "scroll" },
    h("div", { class: "row", style: "padding:56px 14px 8px;gap:10px" }, me ? null : igBack(), h("div", { class: "grow", style: "font-size:22px;font-weight:700" }, me ? igMe().user : a.u, (me || A.v) ? h("span", { class: "ver", style: "width:16px;height:16px;line-height:16px;font-size:10px" }, "✓") : null),
      me ? h("button", { onclick: () => go(IgNew) }, svg("plusb")) : h("button", { onclick: () => toast("Notifications de publications activées") }, svg("bell")),
      h("button", { onclick: () => me ? sheet(null, [{ l: "Enregistrements", f: () => { top.ptab = "saved"; render({ noanim: true }); } }, { l: "Votre activité", f: () => go(IgActivity) }, { l: "Modifier le profil", f: () => go(IgEdit) }, { l: "Paramètres et confidentialité", f: () => openApp("reglages") }]) : sheet(null, [{ l: "Partager ce profil", f: () => shareSheet("Profil de @" + a.u) }, { l: "Copier l'URL du profil", f: () => toast("Lien copié") }, { l: "Bloquer", red: 1, f: () => toast("Bloquer : pas dans la démo") }, { l: "Signaler", red: 1, f: () => toast("Merci") }]) }, svg("more"))),
    h("div", { class: "row", style: "padding:6px 16px;gap:22px" }, me ? h("button", { onclick: newStory }, igAv("me", 86)) : h("button", { onclick: () => igStory(a.u) }, igAv(a.u, 82, "ring")),
      h("div", { class: "grow" }, h("div", { style: "font-weight:600;margin-bottom:6px" }, me ? igMe().nom : A.nom, me && igMe().pron ? h("span", { class: "mute small" }, " " + igMe().pron) : null),
        h("div", { class: "row", style: "justify-content:space-between;text-align:center" }, stats.map(([n, l]) => h("button", { onclick: () => toast(l === "publications" ? "↓" : "Liste des " + l + " : pas dans la démo") }, h("div", { style: "font-weight:700;font-size:17px" }, n), h("div", { class: "small" }, l)))))),
    cat ? h("div", { class: "small mute", style: "padding:0 16px" }, cat) : null,
    h("div", { style: "padding:2px 16px 4px;font-size:14px;white-space:pre-wrap" }, bio, me && igMe().lien ? h("div", { style: "color:#e0f1ff" }, "🔗 " + igMe().lien) : null),
    h("div", { class: "row", style: "padding:10px 16px;gap:6px" }, me ? [h("button", { class: "btn", onclick: () => go(IgEdit) }, "Modifier le profil"), h("button", { class: "btn", onclick: () => shareSheet("Mon profil Instagram @" + igMe().user) }, "Partager le profil")] : [h("button", { class: "btn" + (isF ? "" : " blue"), onclick: () => { toggleFlag(IGD, "follows", a.u); render({ noanim: true }); } }, isF ? "Suivi(e) ▾" : "Suivre"), h("button", { class: "btn", onclick: () => openIgThread("ig_u_" + a.u) }, "Message"), h("button", { class: "btn", style: "flex:none;padding:7px 10px", onclick: () => toast("Suggestions : pas dans la démo") }, "＋👤")]),
    me ? h("div", { class: "stories", style: "border:0;padding:6px 14px 14px" }, h("button", { class: "hl", onclick: () => toast("Aucune story à mettre à la une") }, h("div", { style: "display:grid;place-items:center;font-size:28px;font-weight:200" }, "+"), "Nouveau")) : null,
    h("div", { class: "ptabs" }, pt("grid", "grid"), pt("reels", "reels"), me ? pt("saved", "bookmark") : null, pt("tagged", "tag")),
    list.length ? h("div", { class: "pgrid" }, list.map(p => h("button", { onclick: () => p.key !== null && pkey(p) && postBy(pkey(p)) ? go(IgPost, pkey(p)) : p.u && openProfile(p.u) }, igTile(p.img, true))))
      : h("div", { style: "text-align:center;padding:40px 30px" }, me && ptab === "grid" ? [h("div", { style: "font-size:40px" }, "📷"), h("div", { style: "font-size:20px;font-weight:700;margin:6px 0" }, "Partager des photos"), h("button", { style: "color:#0095f6;font-weight:600", onclick: () => go(IgNew) }, "Partagez votre première photo")] : h("div", { class: "mute" }, me ? "Rien à afficher" : "Aucune autre publication dans la démo")),
    h("div", { style: "height:30px" }));
}
function IgProfile(u) { return h("div", { class: "view ig" }, igProfileView({ u })); }
function IgEdit(arg, top) {
  const pr = igMe();
  const f = (k, l, multi) => { const i = h(multi ? "textarea" : "input", { rows: multi ? 3 : null, value: pr[k] || "" }); i.dataset.k = k; return h("div", { class: "field" }, h("label", null, l), i); };
  const form = h("div", { style: "padding:0 16px" }, f("nom", "Nom"), f("user", "Nom d'utilisateur"), f("pron", "Pronoms"), f("bio", "Bio", true), f("lien", "Liens"), f("genre", "Genre"));
  const save = () => {
    if (!S.db) return toast("Le carnet n'est pas connecté");
    const d = {}; form.querySelectorAll("[data-k]").forEach(i => d[i.dataset.k] = i.value.trim().slice(0, 300));
    if (!d.user) d.user = D.ig.me.user;
    S.db.doc("save/profile").set(d).then(() => { toast("Profil enregistré"); back(); }).catch(() => toast("Pas enregistré, réessaie"));
  };
  top.static = true;
  return h("div", { class: "view ig" }, h("div", { class: "top" }), navbar("Modifier le profil", { right: h("button", { style: "color:#0095f6;font-weight:600", onclick: save }, "OK") }),
    h("div", { class: "scroll" }, h("div", { style: "display:grid;place-items:center;padding:14px 0;gap:8px" }, igAv("me", 84), h("button", { style: "color:#0095f6;font-weight:600;font-size:14px", onclick: () => photoPicker("Photo de profil", () => toast("Photo de profil : pas dans la démo")) }, "Modifier la photo ou l'avatar")), form));
}
function IgNew(arg, top) {
  let st = "txt", media = null;
  const ta = h("textarea", { rows: 4, placeholder: "Ajoute une légende…", style: "width:100%;background:none;border:0;outline:0;color:#fff;font-size:16px;resize:none;padding:12px 16px" });
  const sw = h("div", { class: "row", style: "padding:10px 16px;gap:10px" });
  const prev = h("div", { style: "width:100%" });
  const styles = [["txt", "#1a1a2e"], ["court", "#c4632f"], ["sea", "#e0656d"], ["team", "#1e4d3a"], ["lena", "#7a5a8a"]];
  const paint = () => { prev.replaceChildren(media ? igTile({ k: "media", src: media.src, vid: media.vid }) : igTile({ k: st, l: st === "txt" ? ta.value.slice(0, 40) : "", bg: "#1a1a2e" })); sw.replaceChildren(h("button", { style: "height:36px;padding:0 12px;border-radius:8px;background:#262626;font-size:13px;font-weight:600", onclick: () => photoPicker("Choisir", p => { media = p; paint(); }) }, "📷 Photos"), ...styles.map(([k, c]) => h("button", { style: `width:36px;height:36px;border-radius:8px;background:${c};outline:${!media && k === st ? "2px solid #fff" : "none"};outline-offset:2px`, onclick: () => { st = k; media = null; paint(); } }))); };
  ta.addEventListener("input", paint); paint();
  const share = () => {
    const c = ta.value.trim(); if (!c && !media) return toast("Ajoute une photo ou une légende");
    if (!S.db) return toast("Le carnet n'est pas connecté");
    const n = now();
    S.db.collection("posts").add(Object.assign({ cap: c.slice(0, 600), style: st, date: n.date, heure: n.heure, c: Date.now() }, media ? mediaFields(media) : {})).then(() => { toast("Publié"); stack.pop(); replace(IgMain, "profile"); }).catch(() => toast("Pas publié, réessaie"));
  };
  top.static = true;
  return h("div", { class: "view ig" }, h("div", { class: "top" }), navbar("Nouvelle publication", { right: h("button", { style: "color:#0095f6;font-weight:600", onclick: share }, "Partager") }), h("div", { class: "scroll" }, prev, sw, ta,
    h("div", { class: "li", onclick: () => toast("Identifier : pas dans la démo") }, "Identifier des personnes"), h("div", { class: "li", onclick: () => toast("Lieu : " + PV("lieu", "—")) }, "Ajouter un lieu"),
    h("div", { class: "tiny mute", style: "padding:6px 16px" }, "Tes photos et vidéos importées dans Photos, ou une couleur. Dans la démo, la publication reste dans la démo.")));
}
function IgDM(tab, top) {
  tab = IG_DOSSIERS.includes(tab) ? tab : "principal";
  const tous = igTous(), ici = tous.filter(t => igDossier(t.id) === tab);
  const rows = ici.map(t => { const l = convMsgs(t.id, "ig"); return { t, last: l[l.length - 1] }; }).filter(r => r.last).sort((a, b) => b.last.k - a.last.k);
  /* les demandes : celles qu'on voit, plus les milliers qu'on ne charge pas */
  const cachees = Math.max(0, D.ig.dm.nInv - D.ig.dm.invitations.length) + (typeof igDemandesEnPlus === "function" ? igDemandesEnPlus() : 0);
  const nInv = cachees + tous.filter(t => igDossier(t.id) === "invitations").length;
  const nonLus = d => tous.filter(t => igDossier(t.id) === d && igUnread(t.id)).length;
  top.update = () => { saveScroll(); render({ noanim: true }); };
  const onglet = (d, l) => h("button", { class: tab === d ? "on" : "", onclick: () => replace(IgDM, d) }, l);
  const aide = tab === "invitations" ? "Des messages de personnes que tu ne suis pas. Elles ne savent pas que tu as vu leur demande tant que tu ne l'acceptes pas."
    : tab === "general" ? "Les conversations acceptées avec des gens que tu ne suis pas. Appuie longuement sur une conversation pour la ranger ailleurs."
    : null;
  return h("div", { class: "view ig" }, h("div", { class: "top" }), navbar(igMe().user, { right: h("button", { onclick: newDM }, svg("compose")) }),
    h("button", { class: "search", style: "width:calc(100% - 32px)", onclick: newDM }, svg("search"), h("span", null, "Rechercher")),
    h("div", { class: "dmt" }, onglet("principal", "Principale" + (nonLus("principal") ? " · " + nonLus("principal") : "")), onglet("general", "Général" + (nonLus("general") ? " · " + nonLus("general") : "")), onglet("invitations", "Invitations (" + nInv.toLocaleString("fr-FR") + ")")),
    h("div", { class: "scroll" }, aide ? h("div", { class: "tiny mute", style: "padding:10px 16px" }, aide) : null,
      rows.map(({ t, last }) => { const un = igUnread(t.id); return appuiLong(h("button", { class: "li", onclick: () => openIgThread(t.id) }, igAv(t.u, 54), h("div", { class: "grow" }, h("div", { style: "font-weight:" + (un ? 700 : 400) }, t.nom, t.v ? h("span", { class: "ver" }, "✓") : null), h("div", { class: "small ell", style: un ? "font-weight:600" : "color:#a8a8a8" }, (last.de === "Lucas" ? "Vous : " : "") + (last.texte || (last.img ? "Photo" : "")) + " · " + shortWhen(last.date, last.heure))), un ? h("span", { style: "width:9px;height:9px;border-radius:50%;background:#3d5afe" }) : h("span", { onclick: e => { e.stopPropagation(); cameraView(); } }, svg("cam"))), () => igRangerSheet(t.id, () => top.update())); }),
      !rows.length && tab !== "invitations" ? h("div", { class: "tiny mute", style: "padding:30px 16px;text-align:center" }, tab === "general" ? "Rien dans Général pour l'instant." : "Aucune conversation.") : null,
      tab === "invitations" && cachees ? h("div", { class: "tiny mute", style: "padding:16px;text-align:center" }, "et " + cachees.toLocaleString("fr-FR") + " autres demandes") : null));
}
function newDM() {
  const q = h("input", { placeholder: "Rechercher", style: "flex:1;background:none;border:0;outline:0;color:#fff" });
  const res = h("div", { class: "scroll" });
  const fill = () => { const s = q.value.trim().toLowerCase(); res.replaceChildren(...Object.values(ACCS).filter(a => !s || (a.u + " " + a.nom).toLowerCase().includes(s)).slice(0, 40).map(a => h("button", { class: "li", onclick: () => { ov.remove(); openIgThread("ig_u_" + a.u); } }, igAv(a.u, 44), h("div", null, h("div", { style: "font-weight:600" }, a.nom), h("div", { class: "small mute" }, a.u))))); };
  q.addEventListener("input", fill);
  const ov = h("div", { class: "camv ig" }, h("div", { class: "row", style: "padding:56px 16px 10px;justify-content:space-between" }, h("button", { onclick: () => ov.remove() }, "Annuler"), h("b", null, "Nouveau message"), h("span", { style: "width:50px" })), h("div", { class: "row", style: "padding:8px 16px;border-bottom:.5px solid #262626" }, h("span", { class: "mute" }, "À : "), q), res);
  $("#phone").append(ov); fill();
}
function openIgThread(id) { if (!(stack.length && stack[stack.length - 1].view === IgDM)) { stack = [{ view: Home }, { view: IgMain, arg: "home" }, { view: IgDM, arg: igDossier(id) }]; } go(IgThread, id); }
function sendIg(id, x) { if (!S.db) return toast("Le carnet n'est pas connecté"); const n = now(); return S.db.collection("msgs").add({ conv: id, app: "ig", de: "Lucas", texte: x.slice(0, 1000), date: n.date, heure: n.heure, c: Date.now() }).catch(() => toast("Pas envoyé")); }
function IgThread(id, top) {
  const t = igThread(id);
  const inv = igDossier(id) === "invitations";
  const list = h("div", { style: "display:flex;flex-direction:column;gap:4px;padding:10px 12px" });
  const body = h("div", { class: "scroll" }, h("div", { style: "display:grid;place-items:center;padding:20px 0 10px;gap:4px" }, igAv(t.u, 86), h("b", { style: "font-size:18px" }, t.nom), h("div", { class: "small mute" }, t.u + " · Instagram"), h("button", { class: "btn", style: "flex:none;padding:6px 14px;margin-top:6px", onclick: () => openProfile(t.u) }, "Voir le profil")), list);
  const fill = () => { list.replaceChildren(); let day = null; convMsgs(id, "ig").forEach(m => { if (m.date !== day) { day = m.date; list.append(h("div", { class: "tiny mute", style: "text-align:center;margin:10px 0 4px" }, dayLabel(m.date) + " " + m.heure)); } const bb = h("div", { class: "bub " + (m.de === "Lucas" ? "out" : "in") }, m.img || m.imgk ? (m.vid ? h("video", { src: m.img, controls: true, playsinline: true, style: "max-width:200px;border-radius:12px;display:block" }) : h("img", { src: m.img || IMG[m.imgk], style: "max-width:200px;border-radius:12px;display:block" })) : m.texte); const rx = (docGet("save/reacts").r || {})[m.id]; if (rx) { bb.classList.add("hasrx"); bb.append(h("span", { class: "rx" }, rx)); } let lt = 0; bb.addEventListener("click", () => { const t = Date.now(); if (t - lt < 320) docSet("save/reacts", d => { d.r = d.r || {}; if (d.r[m.id] === "❤️") delete d.r[m.id]; else d.r[m.id] = "❤️"; }), fill(); lt = t; }); pressable(bb, () => reactBar(bb, m, "ig")); list.append(bb); }); markRead(id); };
  fill();
  const inp = h("input", { placeholder: "Votre message…", style: "flex:1;background:none;border:0;outline:0;color:#fff" });
  const send = () => { const x = inp.value.trim(); if (!x) return; sendIg(id, x); inp.value = ""; };
  inp.addEventListener("keydown", e => { if (e.key === "Enter") send(); });
  top.update = () => { fill(); body.scrollTop = body.scrollHeight; };
  top.after = () => { body.scrollTop = body.scrollHeight; };
  const bottom = inv ? h("div", { class: "reqbar" }, h("div", { class: "small", style: "margin-bottom:10px" }, h("b", null, t.nom), " souhaite vous envoyer un message. Il/elle ne saura pas que vous avez vu sa demande tant que vous ne l'acceptez pas."),
      h("div", { class: "row", style: "gap:8px" }, h("button", { style: "background:#262626;color:#ff3040", onclick: () => toast("Bloquer : pas dans la démo") }, "Bloquer"), h("button", { style: "background:#262626", onclick: () => { toast("Demande supprimée"); back(); } }, "Supprimer"), h("button", { style: "background:#0095f6", onclick: () => { igRanger(id, flag(IGD, "follows", t.u) ? "principal" : "general"); render({ noanim: true }); } }, "Accepter")))
    : h("div", { style: "margin:6px 10px 30px;border-radius:22px;background:#262626;display:flex;align-items:center;gap:10px;padding:8px 12px" }, h("button", { style: "width:30px;height:30px;border-radius:50%;background:#3d5afe;display:grid;place-items:center", onclick: cameraView }, svg("cam")), inp, inp.value ? null : h("button", { onclick: () => photoPicker("Envoyer", p => { if (!S.db) return; const n = now(); S.db.collection("msgs").add(Object.assign({ conv: id, app: "ig", de: "Lucas", texte: "", date: n.date, heure: n.heure, c: Date.now() }, mediaFields(p))); }) }, svg("photo")), h("button", { style: "color:#3d8bff;font-weight:600", onclick: send }, "Envoyer"));
  return h("div", { class: "view ig" }, h("div", { class: "top" }), h("div", { class: "row", style: "padding:6px 14px 8px;border-bottom:.5px solid #262626" }, igBack(), h("button", { class: "row grow", style: "gap:10px", onclick: () => openProfile(t.u) }, igAv(t.u, 32), h("div", null, h("b", null, t.nom), h("div", { class: "tiny mute" }, t.u))), h("button", { onclick: () => callScreen(t.nom) }, svg("phone")), h("button", { onclick: () => callScreen(t.nom, true) }, svg("video")), h("button", { onclick: () => igRangerSheet(id, () => render({ noanim: true })) }, svg("more"))),
    body, bottom);
}

/* ================= X ================= */
const XS = { shown: 0 };
const XD = "save/x";
const xkey = t => t.rk || (t.id ? "me|" + t.id : t.h + "|" + t.t + "|" + String(t.txt).slice(0, 14));
/* une réponse sous le post d'un autre, vue comme un post : sa clé = la clé du post + « #r » + son rang ;
   reps = [[pseudo, texte, profondeur, j'aime], …] (profondeur 1 = réponse à la réponse d'au-dessus) */
function xRep(t, i) {
  const r = t.reps[i], dep = r[2] || 0, kids = [];
  for (let j = i + 1; j < t.reps.length && (t.reps[j][2] || 0) > dep; j++) if ((t.reps[j][2] || 0) === dep + 1) kids.push(j);
  let upi = -1; if (dep) for (let j = i - 1; j >= 0; j--) if ((t.reps[j][2] || 0) < dep) { upi = j; break; }
  return { rk: xkey(t) + "#r" + i, h: r[0], nom: r[0], t: t.t, d: t.d, txt: r[1], v: false, parent: t, i, upi, kids, to: upi >= 0 ? t.reps[upi][0] : t.h, n: [String(kids.length), "0", String(r[3] || 0), ""] };
}
function xFind(k) {
  const m = /^(.*)#r(\d+)$/.exec(k || "");
  if (!m) return xAll().find(x => xkey(x) === k);
  const p = xAll().find(x => xkey(x) === m[1]); return p && p.reps && p.reps[+m[2]] ? xRep(p, +m[2]) : null;
}
function xMe() { const d = docGet(XD); return { h: D.x.me.h, nom: d.nom || D.x.me.nom, bio: d.bio || "", abonnes: D.x.me.abonnes, abonnements: String(Number(D.x.me.abonnements) + Object.keys(d.follows || {}).length) }; }
function xAv(handle, size) { const a = avatar(handle, size, handle); if (handle === D.x.me.h) { a.textContent = "B"; a.style.background = "#3a3f47"; } return a; }
function xAgo(hm) { const [a, b] = hm.split(":").map(Number); const n = now(); const d = n.date === "2027-06-01" ? (Number(n.heure.slice(0, 2)) * 60 + Number(n.heure.slice(3))) - (a * 60 + b) : 9999; return d < 0 ? hm : d < 60 ? d + " min" : d < 1440 ? Math.floor(d / 60) + " h" : "1 juin"; }
/* Recherche › Sport / Actualités : les posts des autres visibles à l'heure de la partie (démo, base, narrateur), du plus récent au plus ancien */
function xRecents(f, n) {
  const k = t => (typeof kD === "function" && typeof demoD === "function") ? kD(t.d || demoD(t)) : 0, seen = new Set();
  return xAll().filter(t => f(t) && !seen.has(xkey(t)) && seen.add(xkey(t))).sort((a, b) => k(b) - k(a)).slice(0, n);
}
function xAll() { return D.x.reserve.slice(0, XS.shown).reverse().concat(D.x.feed).concat(D.x.news); }
function xMedia(m) {
  if (!m) return null;
  if (m.type === "vs") return h("div", { class: "media", style: "background:linear-gradient(135deg,#0b1f3a,#173a6b);padding:22px;display:flex;justify-content:space-around;align-items:center;font-weight:800;font-size:22px" }, h("div", { style: "text-align:center" }, m.fa || "🇫🇷", h("div", null, m.a), h("div", { class: "small mute" }, m.ar || "")), h("div", { class: "mute" }, m.mid || "VS"), h("div", { style: "text-align:center" }, m.fb || "🇩🇪", h("div", null, m.b), h("div", { class: "small mute" }, m.br || "")));
  if (m.type === "video") return h("div", { class: "media", style: "aspect-ratio:16/9;background:linear-gradient(160deg,#a84f26,#5a2412);display:grid;place-items:center;position:relative" }, h("span", { style: "width:52px;height:52px;border-radius:50%;background:rgba(0,0,0,.55);display:grid;place-items:center", svg: '<svg viewBox="0 0 24 24" style="width:24px;fill:#fff">' + P.play + "</svg>" }), h("span", { style: "position:absolute;left:10px;bottom:8px;font-size:12px;background:rgba(0,0,0,.6);padding:2px 6px;border-radius:4px" }, m.d), h("span", { style: "position:absolute;left:10px;top:8px;font-size:12px;opacity:.9" }, m.l));
  if (m.type === "meme") return h("div", { class: "media", style: "display:grid;grid-template-columns:1fr 1fr" }, h("div", { style: "aspect-ratio:1;background:#2d6b3a;display:grid;place-items:center;font-size:54px" }, "🤩"), h("div", { style: "aspect-ratio:1;background:#333;display:grid;place-items:center;font-size:54px" }, "😴"), h("div", { class: "tiny", style: "padding:6px;text-align:center" }, m.l), h("div", { class: "tiny", style: "padding:6px;text-align:center" }, m.r));
  if (m.type === "meme1") return h("div", { class: "media", style: "aspect-ratio:4/3;background:#1d1d1d;display:grid;place-items:center;font-size:70px" }, m.l);
  if (m.type === "stat") return h("div", { class: "media", style: "padding:14px;display:grid;grid-template-columns:1fr auto 1fr;gap:6px;text-align:center;font-size:13px" }, h("b", null, "Ball"), h("span", { class: "mute" }, "Balles de break"), h("b", null, "FAA"), h("div", { style: "font-size:26px;font-weight:800;color:#1d9bf0" }, m.a), h("span"), h("div", { style: "font-size:26px;font-weight:800" }, m.b));
  return null;
}
function ownMedia(t) { const src = t.img || (t.imgk && IMG[t.imgk]); if (!src) return null; return h("div", { class: "media", onclick: e => e.stopPropagation() }, t.vid ? h("video", { src, controls: true, playsinline: true, style: "width:100%;display:block" }) : h("img", { src, style: "width:100%;display:block" })); }
function xBtns(t, own) {
  const k = xkey(t), n = own ? (typeof xMoiStats === "function" ? xMoiStats(t) : ["0", "0", "0", "1"]) : t.n;
  const l = flag(XD, "likes", k), r = flag(XD, "rts", k), b = flag(XD, "marks", k);
  const ic = p => '<svg viewBox="0 0 24 24">' + P[p] + "</svg>";
  const bump = (s, on) => on ? (/^\d+$/.test(s) ? String(Number(s) + 1) : s) : s;
  const nrep = (own ? 0 : 0) + S.dbTweets.filter(x => x.replyTo === k).length;
  return h("div", { class: "ft" },
    h("button", { svg: ic("comment") + (nrep ? (/^\d+$/.test(n[0]) ? Number(n[0]) + nrep : n[0]) : n[0]), onclick: e => { e.stopPropagation(); go(XCompose, { replyTo: k, to: own ? D.x.me.h : t.h, txt: own ? t.texte : t.txt }); } }),
    h("button", { class: r ? "on-r" : "", svg: ic("repost") + bump(n[1], r), onclick: e => { e.stopPropagation(); sheet(null, [{ l: r ? "Annuler le repost" : "Reposter", f: () => { toggleFlag(XD, "rts", k); refresh(); } }, { l: "Citer", f: () => go(XCompose, { quote: (own ? t.texte : t.txt).slice(0, 80) }) }]); } }),
    h("button", { class: l ? "on-l" : "", svg: (l ? ic("heart").replace("<path", '<path fill="currentColor"') : ic("heart")) + bump(n[2], l), onclick: e => { e.stopPropagation(); toggleFlag(XD, "likes", k); refresh(); } }),
    h("button", { svg: ic("bars") + n[3], onclick: e => { e.stopPropagation(); toast(n[3] + " vues"); } }),
    h("span", { class: "row", style: "gap:12px" }, h("button", { class: b ? "on-b" : "", svg: b ? ic("bookmark").replace("<path", '<path fill="currentColor"') : ic("bookmark"), onclick: e => { e.stopPropagation(); toggleFlag(XD, "marks", k); refresh(); } }), h("button", { svg: ic("share"), onclick: e => { e.stopPropagation(); shareSheet((own ? t.texte : t.txt).slice(0, 120)); } })));
}
function tweetEl(t, own) {
  const hd = own ? D.x.me.h : t.h;
  const goAcc = e => { e.stopPropagation(); go(XAccount, hd); };
  const re = own && t.replyTo ? (t.replyH || (t.replyTo.startsWith("me|") ? D.x.me.h : t.replyTo.split("|")[0])) : null;
  return h("div", { class: "tw", onclick: () => go(XThread, own ? { own: 1, id: t.id } : { k: xkey(t) }) }, h("button", { onclick: goAcc }, xAv(hd, 40)),
    h("div", { class: "grow", style: "min-width:0" }, h("div", { class: "hd" }, h("button", { onclick: goAcc, class: "row", style: "gap:4px;min-width:0" }, h("b", null, own ? xMe().nom : t.nom), t.v ? h("span", { class: "vb" }, "✓") : null), h("span", { class: "h" }, "@" + hd + " · " + (own ? shortWhen(t.date, t.heure) : xAgo(t.d || t.t))), h("div", { class: "grow" }), h("button", { class: "h", onclick: e => { e.stopPropagation(); sheet(null, [{ l: flag(XD, "follows", hd) ? "Ne plus suivre @" + hd : "Suivre @" + hd, f: () => toggleFlag(XD, "follows", hd) }, { l: "Pas intéressé par ce post", f: () => toast("On vous en montrera moins") }, { l: "Masquer @" + hd, f: () => toast("Masquer : pas dans la démo") }, { l: "Signaler le post", red: 1, f: () => toast("Merci") }]); } }, "···")),
      re ? h("div", { class: "tiny mute" }, "En réponse à @" + re) : null,
      h("div", { class: "tx" }, own ? t.texte : t.txt), own ? ownMedia(t) : xMedia(t.media), xBtns(t, own)));
}
function xTabs(cur) { const b = (k, ic) => h("button", { class: k === cur ? "on" : "", onclick: () => replace(XMain, k) }, svg(ic, k === cur && k !== "search" ? "f" : "")); return h("div", { class: "tabbar" }, b("home", "home"), b("search", "search"), b("notifs", "bell"), b("dms", "mail")); }
function XMain(tab, top) {
  const v = h("div", { class: "view xx" });
  const meAv = h("button", { onclick: () => xDrawer(v) }, xAv(D.x.me.h, 32));
  const own = S.dbTweets.filter(t => !t.replyTo).sort((a, b) => (b.c || 0) - (a.c || 0));
  top.update = null;
  if (tab === "home") {
    const sub = top.sub || "pourvous";
    const reserve = D.x.reserve.length - XS.shown;
    const feed = sub === "pourvous" ? D.x.reserve.slice(0, XS.shown).reverse().concat(D.x.feed) : D.x.feed.concat(D.x.news).filter(t => flag(XD, "follows", t.h) || ["lequipe", "UniversTennis", "atptour", "Eurosport_FR", "BBCSport"].includes(t.h));
    const sc = h("div", { class: "scroll" },
      h("div", { class: "xtop" }, h("div", { class: "row", style: "padding:4px 16px 0;justify-content:space-between" }, meAv, h("button", { onclick: () => { const s = v.querySelector(".scroll"); if (s) s.scrollTop = 0; }, svg: '<svg viewBox="0 0 24 24" style="width:26px;fill:#e7e9ea">' + P.bolt + "</svg>" }), h("button", { style: "border:1px solid #536471;border-radius:14px;padding:3px 10px;font-size:13px;font-weight:700", onclick: () => go(XPremium) }, "Premium")),
        h("div", { class: "xtabs" }, h("button", { class: sub === "pourvous" ? "on" : "", onclick: () => replace(XMain, "home", { sub: "pourvous" }) }, h("span", null, "Pour vous")), h("button", { class: sub === "abos" ? "on" : "", onclick: () => replace(XMain, "home", { sub: "abos" }) }, h("span", null, "Abonnements")))),
      own.map(t => tweetEl(t, true)), feed.map(t => tweetEl(t)),
      h("div", { class: "mute small", style: "text-align:center;padding:24px" }, "Tu as tout vu pour l'heure de la partie."));
    v.append(sc);
    const load = () => { if (reserve > 0) { XS.shown = D.x.reserve.length; replace(XMain, "home", { sub }); } else toast("Rien de neuf pour l'instant."); };
    if (sub === "pourvous" && reserve > 0) { const pill = h("button", { class: "newp", onclick: load }, "↑ " + reserve + " nouveaux posts"); v.append(pill); requestAnimationFrame(() => { const xt = v.querySelector(".xtop"); if (xt) pill.style.top = (xt.offsetHeight + 10) + "px"; }); }
    xPull(sc, load);
    v.append(h("button", { class: "fab", onclick: () => go(XCompose, {}), svg: '<svg viewBox="0 0 24 24">' + P.plus + "</svg>" }));
    top.update = () => { saveScroll(); render({ noanim: true }); };
  } else if (tab === "search") {
    const et = top.et || "pourvous";
    const q = h("input", { placeholder: "Rechercher", value: top.q || "", oninput: () => { top.q = q.value; fill(); } });
    const box = h("div");
    const trendRow = ([t, c, n], i) => h("div", { class: "trend row", onclick: () => { q.value = t; top.q = t; fill(); } }, h("div", { class: "grow" }, h("div", { class: "tiny mute" }, (i + 1) + " · " + c), h("div", { style: "font-weight:700" }, t), h("div", { class: "tiny mute" }, n + " posts")), h("button", { class: "mute", onclick: e => { e.stopPropagation(); sheet(null, [{ l: "Pas intéressé", f: () => toast("Compris") }, { l: "Cette tendance est nuisible ou spam", f: () => toast("Merci") }]); } }, "···"));
    const fill = () => {
      const s = q.value.trim().toLowerCase();
      if (!s) {
        const T = D.x.trends, tabs = h("div", { class: "etabs" }, [["pourvous", "Pour vous"], ["tendances", "Tendances"], ["actu", "Actualités"], ["sport", "Sport"], ["divert", "Divertissement"]].map(([k, l]) => h("button", { class: k === et ? "on" : "", onclick: () => { top.et = k; render({ noanim: true }); } }, l)));
        let content;
        if (et === "pourvous") content = [h("div", { style: "font-size:20px;font-weight:800;padding:14px 16px 4px" }, "Tendances — France"), ...T.slice(0, 6).map(trendRow), h("div", { style: "font-size:20px;font-weight:800;padding:14px 16px 4px" }, "Actualités"), ...D.x.news.slice(0, 3).map(t => tweetEl(t))];
        else if (et === "tendances") content = T.map(trendRow);
        else if (et === "actu") content = [...T.filter(t => /Politique|Actualit/.test(t[1])).map(trendRow), ...xRecents(t => t.cat === "actu", 20).map(t => tweetEl(t))];
        else if (et === "sport") content = [...xRecents(t => t.cat && t.cat !== "actu" && t.cat !== "culture", 30).map(t => tweetEl(t)), ...T.filter(t => /Tennis|Football|Formule|Roland/.test(t[1])).map(trendRow)];
        else content = [h("div", { class: "mute", style: "padding:40px 24px;text-align:center" }, "Rien en divertissement pour l'instant dans ta partie (le Festival de Cannes s'est fini le 22 mai).")];
        box.replaceChildren(tabs, ...content); return;
      }
      const nz = x => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/#/g, "");
      const words = nz(s).split(/\s+/).filter(Boolean);
      const res = xAll().filter(t => words.every(w => nz(t.nom + " " + t.h + " " + t.txt).includes(w)));
      const accs = [...new Set(xAll().map(t => t.h))].filter(hh => words.every(w => (hh + " " + (xAll().find(t => t.h === hh) || {}).nom).toLowerCase().includes(w)));
      box.replaceChildren(...accs.slice(0, 3).map(hh => { const t = xAll().find(x => x.h === hh); return h("div", { class: "tw", onclick: () => go(XAccount, hh) }, xAv(hh, 40), h("div", { class: "grow" }, h("b", null, t.nom), h("div", { class: "h" }, "@" + hh))); }), ...res.map(t => tweetEl(t)),
        res.length ? null : h("div", { class: "mute small", style: "padding:30px 20px;text-align:center" }, "Aucun résultat pour « " + q.value + " »."));
    };
    v.append(h("div", { class: "xtop", style: "padding-bottom:6px" }, h("div", { class: "row", style: "padding:2px 14px;gap:10px" }, meAv, h("div", { class: "search grow", style: "margin:0;border-radius:20px" }, svg("search"), q), q.value ? h("button", { onclick: () => { q.value = ""; top.q = ""; fill(); } }, "✕") : h("button", { onclick: () => openApp("reglages") }, svg("gear")))), h("div", { class: "scroll" }, box)); fill(); top.static = true;
  } else if (tab === "notifs") {
    const nt = top.nt || "tout";
    const replies = S.dbTweets.filter(t => t.replyTo);
    v.append(h("div", { class: "xtop" }, h("div", { class: "row", style: "padding:4px 16px 10px;gap:14px" }, meAv, h("b", { class: "grow", style: "font-size:17px" }, "Notifications"), h("button", { onclick: () => openApp("reglages") }, svg("gear"))), h("div", { class: "xtabs" }, [["tout", "Tout"], ["verifie", "Vérifiés"], ["mentions", "Mentions"]].map(([k, l]) => h("button", { class: k === nt ? "on" : "", onclick: () => replace(XMain, "notifs", { nt: k }) }, h("span", null, l))))),
      h("div", { class: "scroll" }, (typeof mondeNotifs === "function" ? mondeNotifs() : []).map(r => h("div", { class: "trend", onclick: () => go(XThread, r.own ? { own: 1, id: r.own } : { k: r.k }) }, h("div", { class: "small" }, h("b", null, "@" + r.h), " t'a répondu · " + xAgo(r.d)), h("div", { class: "small ell" }, r.txt))), own.length || replies.length ? own.concat(replies).map(t => h("div", { class: "trend" }, h("div", { class: "small" }, "Ton post a été vu " + (1 + (t.c % 40)) + " fois."), h("div", { class: "mute small ell" }, t.texte))) : h("div", { style: "padding:40px 30px" }, h("div", { style: "font-size:28px;font-weight:800;line-height:1.15" }, "Rien à voir ici — pour l'instant"), h("div", { class: "mute", style: "margin-top:8px" }, "Les j'aime, les mentions et les reposts de @" + D.x.me.h + " arriveront ici."))));
  } else {
    v.append(h("div", { class: "xtop" }, h("div", { class: "row", style: "padding:4px 16px 10px;gap:14px" }, meAv, h("b", { class: "grow", style: "font-size:17px" }, "Messages"), h("button", { onclick: () => openApp("reglages") }, svg("gear")))), h("div", { class: "scroll" }, h("div", { style: "padding:40px 30px" }, h("div", { style: "font-size:28px;font-weight:800;line-height:1.15" }, "Bienvenue dans ta boîte de réception !"), h("div", { class: "mute", style: "margin:8px 0 18px" }, "Personne ne sait que @" + D.x.me.h + ", c'est toi."), h("button", { style: "background:#1d9bf0;border-radius:22px;padding:12px 22px;font-weight:700", onclick: () => toast("Messages privés : pas dans la démo") }, "Écrire un message"))));
  }
  v.append(xTabs(tab));
  return v;
}
function xDrawer(v) {
  const me = xMe();
  const it = (ic, l, f) => h("button", { class: "it", onclick: () => { d.remove(); f && f(); } }, svg(ic), l);
  const d = h("div", { class: "drawer" }, h("div", { class: "pane" }, h("div", { class: "row", style: "justify-content:space-between" }, xAv(me.h, 42), h("button", { onclick: () => toast("Un seul compte sur ce téléphone") }, "⋯")), h("div", { style: "font-weight:800;font-size:18px;margin-top:8px" }, me.nom), h("div", { class: "mute" }, "@" + me.h),
    h("div", { class: "small", style: "margin:10px 0 14px" }, h("b", null, me.abonnements), h("span", { class: "mute" }, " abonnements   "), h("b", null, me.abonnes), h("span", { class: "mute" }, " abonnés")),
    it("user", "Profil", () => go(XAccount, me.h)), it("bolt", "Premium", () => go(XPremium)), it("bookmark", "Signets", () => go(XBookmarks)), it("list", "Listes", () => toast("Aucune liste")), it("mic", "Spaces", () => toast("Aucun Space en direct")), h("div", { class: "grow" }), h("button", { class: "small", style: "font-weight:600;text-align:left", onclick: () => { d.remove(); openApp("reglages"); } }, "Paramètres et confidentialité")),
    h("div", { class: "shade", onclick: () => d.remove() }));
  v.append(d);
}
function XPremium() { return h("div", { class: "view xx" }, h("div", { class: "top" }), navbar("Premium", { color: "#e7e9ea" }), h("div", { style: "padding:30px 24px" }, h("div", { style: "font-size:30px;font-weight:800;line-height:1.1" }, "Passe à Premium"), h("div", { class: "mute", style: "margin:10px 0 20px" }, "Le badge, moins de pubs, des posts plus longs."), h("button", { style: "background:#eff3f4;color:#0f1419;border-radius:22px;padding:12px 22px;font-weight:700", onclick: () => toast("Pas d'achat dans la démo") }, "S'abonner"))); }
function XBookmarks() { const l = xAll().filter(t => flag(XD, "marks", xkey(t))); return h("div", { class: "view xx" }, h("div", { class: "top" }), navbar("Signets", { color: "#e7e9ea" }), h("div", { class: "scroll" }, l.length ? l.map(t => tweetEl(t)) : h("div", { style: "padding:30px" }, h("div", { style: "font-size:24px;font-weight:800" }, "Garde des posts pour plus tard"), h("div", { class: "mute" }, "Ajoute des posts en signet pour les retrouver ici.")))); }
function XAccount(hd, top) {
  const isMe = hd === D.x.me.h, me = xMe();
  const tws = isMe ? S.dbTweets.slice().sort((a, b) => (b.c || 0) - (a.c || 0)) : xAll().filter(t => t.h === hd);
  const any = tws[0] || {};
  const reps = isMe ? [] : xAll().flatMap(t => t.reps.filter(r => r[0] === hd).map(r => ({ t, x: r[1] })));
  const tb = top.tb || "posts", fol = flag(XD, "follows", hd);
  const big = { atptour: ["412", "2,4 M"], BBCSport: ["1 102", "10,5 M"], lequipe: ["988", "8,4 M"], WTA: ["605", "1,6 M"], TennisTV: ["312", "1,1 M"], Eurosport_FR: ["720", "1,5 M"], F1: ["44", "12,9 M"], ChampionsLeague: ["123", "41,2 M"], franceinfo: ["1 210", "3,5 M"], OGCNice: ["402", "1,1 M"] };
  const st = isMe ? [me.abonnements, me.abonnes] : big[hd] || ["" + (180 + hd.length * 23), (2 + hd.length) + "," + (hd.length % 9) + " k"];
  const list = tb === "posts" ? tws.map(t => tweetEl(t, isMe)) : tb === "reponses" ? reps.map(r => h("div", { class: "tw" }, xAv(hd, 40), h("div", { class: "grow" }, h("div", { class: "hd" }, h("b", null, any.nom || hd), h("span", { class: "h" }, "@" + hd)), h("div", { class: "tiny mute" }, "En réponse à @" + r.t.h), h("div", { class: "tx" }, r.x)))) : tb === "medias" ? tws.filter(t => t.media).map(t => tweetEl(t)) : [];
  const edit = () => { const n = h("input", { value: me.nom, style: "width:100%;background:none;border:0;border-bottom:1px solid #2f3336;outline:0;color:#e7e9ea;font-size:17px;padding:8px 0" }), b = h("textarea", { rows: 3, style: "width:100%;background:none;border:0;border-bottom:1px solid #2f3336;outline:0;color:#e7e9ea;font-size:16px;padding:8px 0;resize:none" }); b.value = me.bio; const ov = h("div", { class: "camv xx" }, h("div", { class: "row", style: "padding:56px 16px 10px;justify-content:space-between" }, h("button", { onclick: () => ov.remove() }, "Annuler"), h("b", null, "Éditer le profil"), h("button", { style: "background:#eff3f4;color:#0f1419;border-radius:16px;padding:5px 14px;font-weight:700", onclick: () => { docSet(XD, d => { d.nom = n.value.trim().slice(0, 50) || D.x.me.nom; d.bio = b.value.trim().slice(0, 160); }); ov.remove(); render({ noanim: true }); } }, "Enregistrer")), h("div", { style: "padding:16px" }, h("div", { class: "small mute" }, "Nom"), n, h("div", { class: "small mute", style: "margin-top:14px" }, "Bio"), b)); $("#phone").append(ov); };
  return h("div", { class: "view xx" }, h("div", { class: "scroll" },
    h("div", { style: "height:120px;background:linear-gradient(135deg," + colorOf(hd) + ",#1b2733);position:relative" }, h("button", { onclick: back, style: "position:absolute;top:54px;left:12px;width:32px;height:32px;border-radius:50%;background:rgba(0,0,0,.6);display:grid;place-items:center", svg: '<svg viewBox="0 0 13 21" style="width:10px;stroke:#fff;fill:none;stroke-width:2.6"><path d="M11 2 2 10.5 11 19"/></svg>' })),
    h("div", { style: "padding:0 16px;margin-top:-34px;display:flex;justify-content:space-between;align-items:flex-end" }, h("div", { style: "border:4px solid #000;border-radius:50%" }, xAv(hd, 72)), isMe ? h("button", { style: "border:1px solid #536471;border-radius:18px;padding:6px 14px;font-weight:700", onclick: edit }, "Éditer le profil") : h("div", { class: "row", style: "gap:8px" }, h("button", { style: "border:1px solid #536471;border-radius:50%;width:34px;height:34px", onclick: () => toast("Notifications activées pour @" + hd) }, "🔔"), h("button", { class: "flw" + (fol ? " on" : ""), onclick: () => { toggleFlag(XD, "follows", hd); render({ noanim: true }); } }, fol ? "Abonné" : "Suivre"))),
    h("div", { style: "padding:8px 16px" }, h("div", { class: "row", style: "gap:4px" }, h("div", { style: "font-size:20px;font-weight:800" }, isMe ? me.nom : any.nom || hd), any.v ? h("span", { class: "vb" }, "✓") : null), h("div", { class: "mute" }, "@" + hd), h("div", { style: "margin-top:8px" }, isMe ? me.bio : D.x.bios[hd] || ""), h("div", { class: "small", style: "margin-top:10px" }, h("b", null, st[0]), h("span", { class: "mute" }, " abonnements   "), h("b", null, st[1]), h("span", { class: "mute" }, " abonnés"))),
    h("div", { class: "xtabs", style: "border-bottom:.5px solid #2f3336" }, [["posts", "Posts"], ["reponses", "Réponses"], ["medias", "Médias"], ["jaime", "J'aime"]].map(([k, l]) => h("button", { class: k === tb ? "on" : "", onclick: () => { top.tb = k; render({ noanim: true }); } }, h("span", null, l)))),
    list.length ? list : h("div", { class: "mute", style: "padding:30px;text-align:center" }, isMe && tb === "posts" ? "Tu n'as encore rien posté." : "Rien à afficher dans la démo.")));
}
function XThread(a, top) {
  const own = !!a.own;
  const t = own ? S.dbTweets.find(x => x.id === a.id) : xFind(a.k);
  if (!t) return h("div", { class: "view xx" }, h("div", { class: "top" }), navbar("Post", { color: "#e7e9ea" }), h("div", { class: "mute", style: "padding:30px" }, "Post introuvable"));
  const k = xkey(t), hd = own ? D.x.me.h : t.h;
  const mine = S.dbTweets.filter(x => x.replyTo === k).sort((x, y) => (x.c || 0) - (y.c || 0));
  top.update = () => { saveScroll(); render({ noanim: true }); };
  const inp = h("input", { placeholder: "Poster votre réponse", style: "flex:1;background:none;border:0;outline:0;color:#e7e9ea" });
  const send = () => { const x = inp.value.trim(); if (!x) return; if (!S.db) return toast("Le carnet n'est pas connecté"); const n = now(); S.db.collection("tweets").add({ texte: x.slice(0, 280), replyTo: k, replyH: hd, replyTxt: String(own ? t.texte : t.txt).slice(0, 200), date: n.date, heure: n.heure, c: Date.now() }).then(() => inp.value = "").catch(() => toast("Pas posté")); };
  const nRep = rk => S.dbTweets.filter(x => x.replyTo === rk).length + (typeof mondeReplies === "function" ? mondeReplies(rk).length : 0);
  const repRow = (rp, ind) => { const nr = rp.kids.length + nRep(rp.rk); return h("div", { class: "tw", style: ind ? "padding-left:52px" : "", onclick: () => go(XThread, { k: rp.rk }) }, h("button", { onclick: e => { e.stopPropagation(); go(XAccount, rp.h); } }, xAv(rp.h, ind ? 30 : 36)), h("div", { class: "grow" }, h("div", { class: "hd" }, h("b", null, rp.h), h("span", { class: "h" }, "@" + rp.h)), ind ? h("div", { class: "tiny mute" }, "En réponse à @" + rp.to) : null, h("div", { class: "tx" }, rp.txt), nr && !ind ? h("div", { class: "tiny", style: "color:#1d9bf0;margin-top:4px" }, nr + (nr > 1 ? " réponses" : " réponse")) : null)); };
  const par = t.parent ? (t.upi >= 0 ? xRep(t.parent, t.upi) : t.parent) : null;
  inp.addEventListener("keydown", e => { if (e.key === "Enter") send(); });
  return h("div", { class: "view xx" }, h("div", { class: "top" }), navbar("Post", { color: "#e7e9ea" }), h("div", { class: "scroll" },
    par ? h("div", { class: "tw", style: "opacity:.85", onclick: () => go(XThread, { k: xkey(par) }) }, h("button", { onclick: e => { e.stopPropagation(); go(XAccount, par.h); } }, xAv(par.h, 36)), h("div", { class: "grow" }, h("div", { class: "hd" }, h("b", null, par.nom || par.h), h("span", { class: "h" }, "@" + par.h)), h("div", { class: "tx" }, String(par.txt).slice(0, 200)))) : null,
    h("div", { style: "padding:10px 16px;border-bottom:.5px solid #2f3336" }, par ? h("div", { class: "tiny mute", style: "margin-bottom:6px" }, "En réponse à @" + t.to) : null, h("button", { class: "row", onclick: () => go(XAccount, hd) }, xAv(hd, 44), h("div", { class: "grow", style: "text-align:left" }, h("b", null, own ? xMe().nom : t.nom, t.v ? h("span", { class: "vb", style: "margin-left:4px" }, "✓") : null), h("div", { class: "mute" }, "@" + hd))),
      h("div", { style: "font-size:17px;line-height:1.4;white-space:pre-wrap;margin-top:10px" }, own ? t.texte : t.txt), own ? ownMedia(t) : xMedia(t.media),
      h("div", { class: "mute small", style: "margin:12px 0" }, (own ? t.heure : (t.d ? t.d.slice(11, 16) : t.t)) + " · " + jourLong(own ? t.date : (t.d ? t.d.slice(0, 10) : "2027-06-01")) + " 2027" + (own || !t.n[3] ? "" : " · " + t.n[3] + " vues")),
      own ? null : h("div", { class: "small", style: "border-top:.5px solid #2f3336;padding-top:10px" }, h("b", null, t.n[1]), h("span", { class: "mute" }, " Reposts   "), h("b", null, t.n[2]), h("span", { class: "mute" }, " J'aime")), xBtns(t, own)),
    own ? [] : t.parent ? t.kids.map(j => repRow(xRep(t.parent, j), 0)) : (t.reps || []).map((r, i) => repRow(xRep(t, i), r[2])),
    own || t.parent ? (typeof mondeReplies === "function" ? mondeReplies(k) : []).map(x => tweetEl(x)) : [],
    mine.flatMap(x => [tweetEl(x, true), ...(typeof mondeReplies === "function" ? mondeReplies("me|" + x.id) : []).map(r => h("div", { style: "padding-left:36px" }, tweetEl(r)))])),
    h("div", { class: "row", style: "padding:8px 14px 30px;border-top:.5px solid #2f3336;gap:10px" }, xAv(D.x.me.h, 32), inp, h("button", { style: "background:#1d9bf0;border-radius:16px;padding:6px 14px;font-weight:700", onclick: send }, "Répondre")));
}
function XCompose(a, top) {
  a = a || {};
  const ta = h("textarea", { maxlength: 280, rows: 6, placeholder: a.replyTo ? "Poster votre réponse" : "Quoi de neuf ?", style: "flex:1;background:none;border:0;outline:0;color:#e7e9ea;font-size:19px;resize:none" });
  if (a.quote) ta.value = "\n\n« " + a.quote + " »";
  const cnt = h("span", { class: "small mute" }, String(280 - ta.value.length));
  const prevM = h("div", { style: "padding:0 16px 0 68px" });
  ta.addEventListener("input", () => cnt.textContent = 280 - ta.value.length);
  const post = () => { const x = ta.value.trim() || (a.media ? " " : ""); if (!x) return; if (!S.db) return toast("Le carnet n'est pas connecté"); const n = now(); S.db.collection("tweets").add(Object.assign({ texte: x.slice(0, 280), date: n.date, heure: n.heure, c: Date.now() }, a.replyTo ? { replyTo: a.replyTo, replyH: a.to, replyTxt: String(a.txt || "").slice(0, 200) } : {}, a.media ? mediaFields(a.media) : {})).then(() => back()).catch(() => toast("Pas posté")); };
  top.static = true;
  return h("div", { class: "view xx" }, h("div", { class: "top" }), h("div", { class: "row", style: "padding:6px 16px;justify-content:space-between" }, h("button", { onclick: back }, "Annuler"), h("button", { style: "background:#1d9bf0;border-radius:18px;padding:7px 16px;font-weight:700", onclick: post }, a.replyTo ? "Répondre" : "Poster")),
    a.replyTo ? h("div", { class: "small mute", style: "padding:6px 16px 0 68px" }, "En réponse à @" + a.to) : null,
    h("div", { class: "row", style: "padding:12px 16px;align-items:flex-start" }, xAv(D.x.me.h, 40), ta), prevM,
    h("div", { class: "row", style: "padding:8px 16px;justify-content:space-between;border-top:.5px solid #2f3336;color:#1d9bf0" }, h("button", { class: "small", onclick: () => sheet("Qui peut répondre ?", [{ l: "Tout le monde" }, { l: "Comptes que vous suivez" }, { l: "Seulement les comptes mentionnés" }]) }, "🌐 Tout le monde peut répondre"), cnt),
    h("div", { class: "row", style: "padding:8px 16px;gap:22px;color:#1d9bf0" }, h("button", { onclick: () => photoPicker("Ajouter", p => { a.media = p; prevM.replaceChildren(p.vid ? h("video", { src: p.src, controls: true, playsinline: true, style: "width:100%;border-radius:16px" }) : h("img", { src: p.src, style: "width:100%;border-radius:16px" })); }) }, svg("photo")), h("button", { onclick: () => toast("GIF : pas dans la démo") }, "GIF"), h("button", { onclick: () => toast("Sondage : pas dans la démo") }, svg("list")), h("button", { onclick: () => toast("Lieu : Paris") }, svg("loc"))),
    h("div", { class: "tiny mute", style: "padding:10px 16px" }, "Tu postes en tant que @" + D.x.me.h + ". Personne ne sait que c'est toi."));
}

function xPull(sc, load) {
  const ind = h("div", { class: "xpull" }, h("span", null, "↻"));
  sc.prepend(ind);
  let y0 = null, d = 0;
  sc.addEventListener("touchstart", e => { y0 = sc.scrollTop <= 0 ? e.touches[0].clientY : null; d = 0; }, { passive: true });
  sc.addEventListener("touchmove", e => { if (y0 === null) return; d = Math.max(0, e.touches[0].clientY - y0); ind.style.height = Math.min(60, d / 2.2) + "px"; ind.style.opacity = Math.min(1, d / 120); ind.classList.toggle("go", d > 120); }, { passive: true });
  sc.addEventListener("touchend", () => { if (y0 === null) return; const ok = d > 120; y0 = null; if (ok) { ind.classList.add("spin"); setTimeout(() => { ind.classList.remove("spin", "go"); ind.style.height = "0px"; ind.style.opacity = 0; load(); }, 650); } else { ind.style.height = "0px"; ind.style.opacity = 0; } }, { passive: true });
}
