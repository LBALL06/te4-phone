/* ================= Écran verrouillé ================= */
function lockNotifs() {
  const out = [];
  const conv = {};
  allMsgs().filter(m => visible(m) && isUnread(m) && notifOK(m)).forEach(m => { const key = (m.app || "wa") + ":" + m.conv; (conv[key] = conv[key] || []).push(m); });
  Object.values(conv).forEach(l => { l.sort(byK); const m = l[l.length - 1]; out.push({ k: m.k, app: (m.app || "wa") === "ig" ? "instagram" : "whatsapp", title: (m.app || "wa") === "wa" && GR[m.conv] ? GR[m.conv].nom : convTitle(m.conv, m.app), text: ((m.app || "wa") === "wa" && GR[m.conv] ? nameOf(who(m.de)) + " : " : "") + (m.doc ? "📄 " : "") + m.texte, n: l.length, go: () => (m.app === "ig" ? openIgThread(m.conv) : openChat(m.conv)) }); });
  if (LS.get("notif-mail", true)) allMails().filter(m => !m.lu && !m.del && visible(m)).forEach(m => out.push({ k: m.k, app: "mail", title: m.de, text: m.obj, n: 1, go: () => { goHome(); go(MailBox, m.bal); go(MailRead, m.id); } }));
  return out.sort((a, b) => b.k - a.k);
}
function Lock(arg, top) {
  const n = now(), d = parseD(n.date), focus = LS.get("focus", false), nc = top && top.nc;
  const list = focus ? [] : lockNotifs();
  const v = h("div", { class: "view lock noanim", onclick: e => { if (!e.target.closest(".notif,.bt")) { if (nc) back(); else goHome(); } } },
    h("div", { class: "wall", style: `background-image:url(${IMG.wall})` }),
    h("div", { class: "date" }, cap(JOURS[d.getUTCDay()]) + " " + d.getUTCDate() + " " + MOIS[d.getUTCMonth()]),
    h("div", { class: "clock" }, n.heure),
    h("div", { class: "wid" }, h("div", null, "☾ " + S.state.meteo), focus ? h("div", null, "🎾 Match") : h("div", null, "📍 " + S.state.lieu)));
  const box = h("div", { class: "notifs" });
  if (Player.on) add(box, h("button", { class: "notif", onclick: () => { goHome(); go(Spotify, "now"); } }, h("div", { class: "ai", style: "width:46px;height:46px;border-radius:8px;" + songArt(Player.i) }), h("div", { class: "grow" }, h("b", null, D.songs[Player.i][0]), h("div", { class: "tx mute" }, D.songs[Player.i][1])), svg("pause", "f")));
  if (focus) add(box, h("div", { class: "notif", style: "justify-content:center" }, h("div", { class: "tx" }, "Concentration « Match » : notifications en sourdine")));
  list.slice(0, 4).forEach(x => add(box, h("button", { class: "notif", onclick: e => { e.stopPropagation(); goHome(); x.go(); } }, appIcon(x.app, 38), h("div", { class: "grow" }, h("div", { class: "row" }, h("b", { class: "grow ell" }, x.title), h("span", { class: "tiny mute" }, x.n > 1 ? x.n + " messages" : "")), h("div", { class: "tx" }, x.text)))));
  if (list.length > 4) add(box, h("div", { class: "tiny", style: "text-align:center;opacity:.7" }, (list.length - 4) + " autres notifications"));
  add(v, box,
    h("button", { class: "bt", style: "left:46px", "aria-label": "Lampe", onclick: toggleTorch, svg: '<svg viewBox="0 0 24 24"><path d="M8 2h8v4l-2 3v12h-4V9L8 6z"/></svg>' }),
    h("button", { class: "bt", style: "right:46px", "aria-label": "Appareil photo", onclick: cameraView, svg: '<svg viewBox="0 0 24 24"><path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zm8 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/></svg>' }),
    h("div", { class: "hint" }, nc ? "Glisse vers le haut pour revenir" : "Glisse vers le haut pour ouvrir"));
  return v;
}

/* ================= Écran d'accueil ================= */
function badgeFor(id) {
  if (id === "whatsapp") return waUnreadTotal();
  if (id === "mail") return allMails().filter(m => !m.lu && !m.del && m.bal !== "envoyes" && visible(m)).length;
  if (id === "instagram") return D.ig.dm.principal.filter(t => igUnread(t.id)).length;
  return 0;
}
function Home() {
  const n = now();
  const nextEv = D.events.filter(e => kOf(e.d, e.h || "23:59") >= nowK() && (e.c === "match" || e.c === "lena")).sort((a, b) => kOf(a.d, a.h) - kOf(b.d, b.h))[0];
  const tile = id => { const b = badgeFor(id); return h("button", { class: "app", onclick: () => openApp(id) }, appIcon(id), b ? h("span", { class: "badge bd" }, b) : null, h("span", null, APPS[id].nom)); };
  const g = h("div", { class: "grid" },
    h("div", { class: "widgets" },
      h("button", { class: "widget", onclick: () => openApp("maps"), style: "background:linear-gradient(160deg,rgba(25,40,80,.75),rgba(10,15,35,.75))" },
        h("div", { style: "font-weight:600" }, S.state.lieu + " ➤"), h("div", { style: "font-size:44px;font-weight:300;line-height:1.1" }, (S.state.meteo.match(/-?\d+/) || ["—"])[0] + "°"), h("div", { class: "grow" }), h("div", { style: "font-size:13px;font-weight:600" }, "☾ " + (S.state.meteo.split("·")[1] || "").trim())),
      h("button", { class: "widget", onclick: () => openApp("calendrier"), style: "background:rgba(28,28,30,.72)" },
        h("div", { style: "color:#ff453a;font-size:12px;font-weight:700;text-transform:uppercase" }, cap(JOURS[parseD(n.date).getUTCDay()])), h("div", { style: "font-size:30px;line-height:1;margin-bottom:8px" }, parseD(n.date).getUTCDate()),
        nextEv ? h("div", { style: "border-left:3px solid " + evColor(nextEv.c) + ";padding-left:7px" }, h("div", { style: "font-size:12.5px;font-weight:600;line-height:1.25" }, nextEv.t), h("div", { class: "tiny mute" }, cap(JC[parseD(nextEv.d).getUTCDay()]) + " " + parseD(nextEv.d).getUTCDate() + (nextEv.h ? " · " + nextEv.h : ""))) : h("div", { class: "small mute" }, "Rien de prévu"))),
    ["calendrier", "photos", "maps", "notes", "reglages", "atp", "telephone", "mail", "instagram", "x", "spotify", "whatsapp"].map(tile));
  return h("div", { class: "view home noanim" }, h("div", { class: "wall", style: `background-image:url(${IMG.wall})` }), g,
    h("button", { class: "spot", style: "bottom:40px", onclick: spotlight }, "🔍 Rechercher"));
}
function openApp(id) {
  const map = { whatsapp: () => go(WaMain, "chats"), instagram: () => go(IgMain, "home"), x: () => go(XMain, "home"), mail: () => go(MailHome), calendrier: () => go(CalMain, "semaine"), maps: () => go(Maps), spotify: () => go(Spotify, "home"), photos: () => go(Photos, "recents"), notes: () => go(NotesList), reglages: () => go(Settings), atp: () => go(AtpMain, "atp"), telephone: () => go(Tel, "contacts") };
  stack = [{ view: Home }]; map[id]();
}

/* ================= WhatsApp ================= */
const COMM = ["team", "tournoi", "business", "voyage", "medical", "perf", "medias", "admin"];
function waConvs() {
  const ids = new Set(allMsgs().filter(m => (m.app || "wa") === "wa" && visible(m)).map(m => m.conv));
  ["g_balls", "g_famille", "g_council", "g_lena"].forEach(i => ids.add(i));
  return [...ids].map(id => { const l = convMsgs(id); return { id, last: l[l.length - 1] }; }).sort((a, b) => (b.last ? b.last.k : 0) - (a.last ? a.last.k : 0));
}
function preview(m, id) {
  if (!m) return "Groupe créé";
  if (m.type === "appel") return "📞 Appel vocal · " + (m.texte.split("·")[1] || "").trim();
  const pre = m.de === "Lucas" ? "" : GR[id] ? nameOf(who(m.de)) + " : " : "";
  return (m.de === "Lucas" ? "✓✓ " : "") + pre + (m.doc ? "📄 " : "") + m.texte;
}
function waRow(id, last) {
  const n = unread(id);
  return h("button", { class: "li cl" + (n ? " un" : ""), onclick: () => openChat(id) }, avatar(id, 52),
    h("div", { class: "grow" }, h("div", { class: "row", style: "gap:6px" }, h("div", { class: "nm grow ell" }, GR[id] ? GR[id].nom : nameOf(id)), h("div", { class: "tm" }, last ? shortWhen(last.date, last.heure) : "")),
      h("div", { class: "row", style: "gap:6px;align-items:flex-start" }, h("div", { class: "pv grow" }, preview(last, id)), n ? h("span", { class: "badge" }, n) : null)));
}
function waTabs(cur) {
  const t = (k, ic, lb) => h("button", { class: k === cur ? "on" : "", onclick: () => replace(WaMain, k) }, svg(ic), lb);
  return h("div", { class: "tabbar" }, t("chats", "comment", "Discussions"), t("calls", "phone", "Appels"), t("comm", "people", "Communautés"), t("contacts", "user", "Contacts"));
}
function WaMain(tab, top) {
  top.update = null;
  const v = h("div", { class: "view wa" });
  const sc = h("div", { class: "scroll top" });
  if (tab === "chats") {
    const f = top.filter || "all";
    const chip = (k, l) => h("button", { class: f === k ? "on" : "", onclick: () => { top.filter = k; replace(WaMain, "chats", { filter: k }); } }, l);
    let rows = waConvs();
    if (f === "unread") rows = rows.filter(r => unread(r.id));
    if (f === "groups") rows = rows.filter(r => GR[r.id]);
    if (f === "fav") rows = rows.filter(r => ["elena", "matteo", "g_balls", "papa", "maman"].includes(r.id));
    add(sc, h("div", { class: "hd" }, h("button", { class: "ico", onclick: () => sheet(null, [{ l: "Nouveau groupe", f: () => toast("Nouveau groupe : pas dans la démo") }, { l: "Messages importants", f: () => go(WaStarred) }, { l: "Tout marquer comme lu", f: () => { waConvs().forEach(r => markRead(r.id)); refresh(); } }, { l: "Réglages", f: () => openApp("reglages") }]) }, svg("more")), h("div", { class: "row", style: "gap:18px" }, h("button", { onclick: cameraView }, svg("cam")), h("button", { class: "acc", onclick: () => go(WaMain, "contacts") }, svg("plus")))),
      h("div", { class: "hd" }, h("div", { class: "t" }, "Discussions")),
      h("button", { class: "search", style: "width:calc(100% - 32px)", onclick: () => go(WaSearch) }, svg("search"), h("span", null, "Demander à Meta AI ou rechercher")),
      h("div", { class: "seg" }, chip("all", "Toutes"), chip("unread", "Non lues"), chip("fav", "Favoris"), chip("groups", "Groupes")),
      h("button", { class: "li cl", style: "color:#8696a0", onclick: () => go(WaArchived) }, h("span", { style: "width:52px;display:grid;place-items:center" }, svg("folder")), h("div", { class: "grow nm", style: "font-weight:500;color:#e9edef" }, "Archivées"), waArchCount() ? h("span", { class: "tiny", style: "color:#8696a0" }, String(waArchCount())) : null),
      rows.map(r => waRow(r.id, r.last)));
    top.update = () => { saveScroll(); render({ noanim: true }); };
  } else if (tab === "calls") {
    const calls = D.calls.concat(allMsgs().filter(m => m.type === "appel" && m.k > 0 && !m.id.startsWith("s")).map(m => ({ conv: m.conv, date: m.date, heure: m.heure, dur: (m.texte.split("·")[1] || "").trim(), sens: "entrant" })));
    const uniq = {}; calls.forEach(c => uniq[c.conv + c.date + c.heure] = c);
    add(sc, h("div", { class: "hd" }, h("button", { onclick: () => toast("Rien à modifier") }, "Modifier"), h("button", { class: "acc", onclick: () => go(WaMain, "contacts") }, svg("plus"))), h("div", { class: "hd" }, h("div", { class: "t" }, "Appels")),
      h("div", { class: "sec" }, "Favoris"), h("button", { class: "li cl", onclick: () => toast("Lena, Matteo, Papa et Maman sont déjà en favoris") }, h("span", { class: "sq", style: "background:#202c33;width:44px;height:44px;border-radius:50%" }, svg("plus")), "Ajouter un favori"),
      h("div", { class: "sec" }, "Récents"),
      Object.values(uniq).sort((a, b) => kOf(b.date, b.heure) - kOf(a.date, a.heure)).map(c => h("button", { class: "li cl", onclick: () => openChat(c.conv) }, avatar(c.conv, 44), h("div", { class: "grow" }, h("div", { class: "nm" }, nameOf(c.conv)), h("div", { class: "pv" }, "↙ " + (c.sens === "entrant" ? "Entrant" : "Sortant") + " · " + c.dur)), h("span", { class: "tm" }, shortWhen(c.date, c.heure)))));
  } else if (tab === "comm") {
    add(sc, h("div", { class: "hd" }, h("span", null, ""), h("button", { class: "acc", onclick: () => toast("Nouvelle communauté : pas dans la démo") }, svg("plus"))), h("div", { class: "hd" }, h("div", { class: "t" }, "Communautés")),
      h("div", { class: "comm" },
        h("div", { class: "li cl" }, h("div", { class: "av", style: "width:52px;height:52px;border-radius:14px;background:#103529;color:#21c063;font-size:18px" }, "LB"), h("div", { class: "grow" }, h("div", { class: "nm" }, "Lucas BALL ATP"), h("div", { class: "pv" }, "Communauté · " + COMM.length + " groupes"))),
        COMM.map(id => { const l = convMsgs(id), last = l[l.length - 1], n = unread(id); return h("button", { class: "li cl" + (n ? " un" : ""), onclick: () => openChat(id) }, h("div", { class: "av", style: "width:40px;height:40px;border-radius:11px;background:#202c33;margin-left:6px" }, svg("people")), h("div", { class: "grow" }, h("div", { class: "row" }, h("div", { class: "nm grow ell", style: "font-size:16px" }, GR[id].nom), h("span", { class: "tm" }, last ? shortWhen(last.date, last.heure) : "")), h("div", { class: "row" }, h("div", { class: "pv grow ell" }, last ? preview(last, id) : "Aucun message"), n ? h("span", { class: "badge" }, n) : null))); })),
      h("div", { class: "tiny mute", style: "padding:6px 20px" }, "Plus le groupe à part « Lucas × Lena — Tour Logistics », dans tes discussions."));
  } else {
    add(sc, h("div", { class: "hd" }, h("div", { class: "t" }, "Contacts")));
    const q = h("input", { placeholder: "Rechercher", oninput: () => fill() });
    const box = h("div");
    const fill = () => { const s = q.value.trim().toLowerCase(); box.replaceChildren(...D.contacts.filter(c => c.wa && (!s || (c.nom + " " + c.full).toLowerCase().includes(s))).sort((a, b) => a.nom.localeCompare(b.nom, "fr")).map(c => h("button", { class: "li cl", onclick: () => openChat(c.id) }, avatar(c.id, 44), h("div", { class: "grow" }, h("div", { class: "nm" }, c.nom), h("div", { class: "pv" }, c.note || c.cat))))); };
    add(sc, h("div", { class: "search" }, svg("search"), q), box); fill(); top.static = true;
  }
  add(v, sc, waTabs(tab));
  return v;
}
function openChat(id) { if (!(stack.length && stack[stack.length - 1].view === WaMain)) { stack = [{ view: Home }]; stack.push({ view: WaMain, arg: "chats" }); } go(WaChat, id); }
function WaChat(id, top) {
  const isG = !!GR[id];
  const sub = isG ? GR[id].membres.map(nameOf).concat(["Toi"]).join(", ") : (CT[id] && CT[id].note ? CT[id].note : "appuie ici pour les infos du contact");
  const list = h("div", { class: "msgs" });
  const body = h("div", { class: "chatbg scroll" }, list);
  const fill = () => {
    const l = convMsgs(id); list.replaceChildren(); let day = null, prev = null;
    if (!l.length) list.append(h("div", { class: "day" }, isG ? "Tu as rejoint le groupe" : "Les messages sont chiffrés de bout en bout."));
    l.forEach(m => {
      if (m.date !== day) { day = m.date; prev = null; list.append(h("div", { class: "day" }, dayLabel(m.date))); }
      if (m.type === "appel") { list.append(h("div", { class: "call" }, h("span", { class: "sq", style: "background:#2a3942;border-radius:50%;width:36px;height:36px" }, svg("phone")), h("div", null, h("div", { style: "font-weight:600" }, "Appel vocal"), h("div", { class: "small", style: "color:#8696a0" }, (m.texte.split("·")[1] || "").trim() + " · " + m.heure)))); prev = null; return; }
      const mine = m.de === "Lucas", w = who(m.de);
      if (prev && prev !== m.de) list.append(h("div", { class: "gap" }));
      const b = h("div", { class: "b " + (mine ? "out" : "in") });
      if (isG && !mine && prev !== m.de) b.append(h("div", { class: "who", style: "color:" + colorOf(w) }, nameOf(w)));
      if (m.doc) b.append(h("button", { class: "doc", onclick: () => go(DocView, m.doc) }, h("div", { class: "pdf" }, "PDF"), h("div", { class: "grow" }, h("div", { style: "font-size:14px;font-weight:600" }, D.docs[m.doc].titre + ".pdf"), h("div", { class: "tiny", style: "color:#8696a0" }, D.docs[m.doc].sous))));
      const msrc = m.img || (m.imgk && IMG[m.imgk]);
      if (msrc) b.append(m.vid ? h("video", { src: msrc, controls: true, playsinline: true }) : h("img", { src: msrc, alt: "" }));
      b.append(m.texte || "", h("span", { class: "tm" }, m.heure, mine ? h("span", { class: "tk" }, " ✓✓") : ""));
      const rx = (docGet("save/reacts").r || {})[m.id];
      if (rx) { b.classList.add("hasrx"); b.append(h("span", { class: "rx" }, rx)); }
      pressable(b, () => reactBar(b, m));
      list.append(b); prev = m.de;
    });
    markRead(id);
  };
  fill();
  const ta = h("textarea", { rows: 1, placeholder: "Message", oninput: () => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 110) + "px"; sb.disabled = !ta.value.trim(); } });
  if (top.draft) ta.value = top.draft;
  const sb = h("button", { class: "send", disabled: !ta.value.trim(), svg: '<svg viewBox="0 0 24 24">' + P.send + "</svg>", "aria-label": "Envoyer" });
  const send = () => {
    const t = ta.value.trim(); if (!t) return;
    if (!S.db) { toast("Le carnet n'est pas connecté : message non envoyé"); return; }
    sb.disabled = true; const n = now();
    S.db.collection("msgs").add({ conv: id, de: "Lucas", texte: t, date: n.date, heure: n.heure, c: Date.now() })
      .then(() => { ta.value = ""; ta.style.height = "auto"; top.draft = ""; })
      .catch(e => toast(e && e.code === "quota_exceeded" ? "Le carnet est plein" : "Message non envoyé, réessaie"))
      .then(() => { sb.disabled = !ta.value.trim(); });
  };
  sb.addEventListener("click", send);
  ta.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
  ta.addEventListener("input", () => top.draft = ta.value);
  top.update = () => { const near = body.scrollHeight - body.scrollTop - body.clientHeight < 80; fill(); if (near) body.scrollTop = body.scrollHeight; };
  top.after = () => { body.scrollTop = body.scrollHeight; };
  const tot = waUnreadTotal();
  return h("div", { class: "view wa chat" },
    h("div", { class: "chathd" }, h("button", { class: "backb", onclick: back }, h("span", { svg: '<svg viewBox="0 0 13 21"><path d="M11 2 2 10.5 11 19"/></svg>' }), tot ? h("span", { class: "small" }, tot) : ""),
      h("button", { class: "row grow", style: "gap:9px;min-width:0", onclick: () => go(isG ? GroupInfo : ContactCard, id) }, avatar(id, 36), h("div", { class: "grow" }, h("div", { class: "ell", style: "font-weight:600;font-size:16px" }, isG ? GR[id].nom : nameOf(id)), h("div", { class: "ell tiny", style: "color:#8696a0" }, sub))),
      h("span", { class: "row", style: "gap:18px;padding:0 6px" }, h("button", { onclick: () => callScreen(id, true) }, svg("video")), h("button", { onclick: () => callScreen(id) }, svg("phone")))),
    body, h("div", { class: "comp" }, h("button", { style: "padding-bottom:8px", onclick: () => attachSheet(id) }, svg("plus")), ta, sb));
}
function GroupInfo(id) {
  const g = GR[id];
  return h("div", { class: "view wa" }, h("div", { class: "top" }), navbar("Infos du groupe", { color: "#21c063" }),
    h("div", { class: "scroll" }, h("div", { style: "display:grid;place-items:center;padding:10px 0 4px" }, avatar(id, 96)),
      h("div", { style: "text-align:center;font-size:22px;font-weight:600;padding:0 20px" }, g.nom),
      h("div", { class: "small", style: "text-align:center;color:#8696a0" }, (g.comm ? "Groupe · Communauté Lucas BALL ATP · " : "Groupe · ") + (g.membres.length + 1) + " membres"),
      h("div", { class: "sec" }, (g.membres.length + 1) + " membres"),
      h("div", { class: "comm" }, h("div", { class: "li cl" }, avatar("me", 40, "Lucas Ball"), h("div", { class: "grow nm" }, "Toi"), h("span", { class: "tiny", style: "color:#8696a0" }, "Admin")),
        g.membres.map(mb => h("button", { class: "li cl", onclick: () => CT[mb] && go(ContactCard, mb) }, avatar(mb, 40), h("div", { class: "grow" }, h("div", { class: "nm" }, nameOf(mb)), h("div", { class: "pv" }, CT[mb] ? CT[mb].full : "Secrétariat du Council")))))));
}
function DocView(k) {
  const d = D.docs[k];
  return h("div", { class: "view", style: "background:#3a3a3c" }, h("div", { class: "top" }), navbar(d.titre + ".pdf", { color: "#0a84ff" }),
    h("div", { class: "scroll", style: "padding:10px 14px 40px" }, h("div", { style: "background:#fff;color:#1a1a1a;border-radius:4px;padding:26px 22px;font:13px/1.5 Georgia,serif;box-shadow:0 4px 18px rgba(0,0,0,.4)" },
      h("div", { style: "font:700 10px -apple-system,system-ui;letter-spacing:1.5px;color:#7a6a3a" }, "GRAND SLAM PLAYER ADVISORY COUNCIL · PRIVATE"),
      h("div", { style: "font-size:20px;font-weight:700;margin:8px 0 2px;line-height:1.25" }, d.titre),
      h("div", { style: "font:12px -apple-system,system-ui;color:#666;margin-bottom:16px" }, d.sous),
      d.corps.map(([t, x]) => h("div", { style: "margin-bottom:13px" }, h("div", { style: "font:700 12px -apple-system,system-ui;text-transform:uppercase;letter-spacing:.6px;color:#3a3a3a;margin-bottom:3px" }, t), h("div", null, x))),
      h("div", { style: "font:11px -apple-system,system-ui;color:#888;margin-top:20px" }, "Council Secretariat"))));
}

/* ================= Téléphone / Contacts ================= */
const CATS = ["Famille", "Team", "Team Elena", "Council", "Circuit", "Médias", "Directeurs de tournoi"];
function Tel(tab, top) {
  const v = h("div", { class: "view tel" });
  const sc = h("div", { class: "scroll top" });
  const t = (k, ic, lb) => h("button", { class: k === tab ? "on" : "", style: k === tab ? "color:#0a84ff" : "", onclick: () => replace(Tel, k) }, svg(ic), lb);
  if (tab === "favoris") {
    add(sc, h("div", { class: "big" }, "Favoris"), h("div", { class: "list" }, ["elena", "matteo", "papa", "maman", "julien"].map(id => h("button", { class: "li", onclick: () => callScreen(id) }, avatar(id, 40), h("div", { class: "grow" }, h("div", null, CT[id].nom), h("div", { class: "small mute" }, "📞 mobile")), h("button", { class: "acc", onclick: e => { e.stopPropagation(); go(ContactCard, id); } }, svg("info"))))));
  } else if (tab === "recents") {
    add(sc, h("div", { class: "big" }, "Récents"), h("div", { class: "list" }, D.calls.map(c => h("button", { class: "li", onclick: () => go(ContactCard, c.conv) }, h("div", { class: "grow" }, h("div", null, nameOf(c.conv)), h("div", { class: "small mute" }, "Audio WhatsApp · " + c.dur)), h("span", { class: "small mute" }, shortWhen(c.date, c.heure))))));
  } else if (tab === "clavier") {
    let num = "";
    const disp = h("div", { style: "height:60px;font-size:34px;text-align:center;padding-top:10px" });
    const k = (d, l) => h("button", { class: "key", onclick: () => { num += d; disp.textContent = num; } }, h("div", null, d, h("small", null, l || "")));
    add(sc, h("div", { style: "height:60px" }), disp, h("div", { style: "display:grid;grid-template-columns:repeat(3,78px);gap:16px 26px;justify-content:center;margin-top:20px" },
      [["1", ""], ["2", "ABC"], ["3", "DEF"], ["4", "GHI"], ["5", "JKL"], ["6", "MNO"], ["7", "PQRS"], ["8", "TUV"], ["9", "WXYZ"], ["*", ""], ["0", "+"], ["#", ""]].map(x => k(x[0], x[1])),
      h("div"), h("button", { class: "key", style: "background:#30d158", onclick: () => toast("Numéro inconnu") }, svg("phone", "f")), h("div")));
    top.static = true;
  } else {
    const f = top.cat || "Tous";
    const q = h("input", { placeholder: "Rechercher", oninput: () => fill() });
    const box = h("div");
    const fill = () => {
      const s = q.value.trim().toLowerCase();
      const l = D.contacts.filter(c => (f === "Tous" || c.cat === f) && (!s || (c.nom + " " + c.full + " " + c.note).toLowerCase().includes(s))).sort((a, b) => a.full.localeCompare(b.full, "fr"));
      const groups = {}; l.forEach(c => { const L = c.nom[0].toUpperCase(); (groups[L] = groups[L] || []).push(c); });
      box.replaceChildren(h("div", { class: "li", style: "padding:12px 16px" }, h("div", { class: "av", style: "width:60px;height:60px;font-size:22px;background:#636366" }, "LB"), h("div", null, h("div", { style: "font-size:20px;font-weight:600" }, "Lucas Ball"), h("div", { class: "small mute" }, "Ma fiche"))),
        ...Object.keys(groups).sort((a, b) => a.localeCompare(b, "fr")).map(L => h("div", null, h("div", { class: "tiny mute", style: "padding:6px 16px 2px;font-weight:600" }, L), groups[L].map(c => h("button", { class: "li", style: "padding:9px 16px;border-bottom:.5px solid #2c2c2e", onclick: () => go(ContactCard, c.id) }, h("div", { class: "grow" }, h("span", null, c.nom), c.nom !== c.full ? h("span", { class: "mute small" }, "  " + c.full) : null))))));
    };
    add(sc, h("div", { class: "row", style: "padding:0 16px;justify-content:space-between" }, h("span", { class: "acc" }, "Listes"), h("span", { class: "acc" }, svg("plus"))), h("div", { class: "big" }, "Contacts"),
      h("div", { class: "search" }, svg("search"), q),
      h("div", { class: "seg" }, ["Tous"].concat(CATS).map(c => h("button", { class: c === f ? "on" : "", onclick: () => replace(Tel, "contacts", { cat: c }) }, c))), box);
    fill(); top.static = true;
  }
  add(v, sc, h("div", { class: "tabbar" }, t("favoris", "star", "Favoris"), t("recents", "clock", "Récents"), t("contacts", "user", "Contacts"), t("clavier", "keypad", "Clavier")));
  return v;
}
function ContactCard(id) {
  const c = CT[id]; if (!c) return Tel("contacts", {});
  const act = (ic, lb, f) => h("button", { style: "flex:1;background:#1c1c1e;border-radius:12px;padding:9px 0;display:flex;flex-direction:column;align-items:center;gap:3px;color:#0a84ff;font-size:12px", onclick: f }, svg(ic), lb);
  return h("div", { class: "view tel" }, h("div", { class: "top" }), navbar("", { color: "#0a84ff", backLabel: "Retour", right: h("span", { class: "acc" }, "Modifier") }),
    h("div", { class: "scroll" }, h("div", { style: "display:grid;place-items:center;padding:6px 0 10px" }, avatar(id, 110)),
      h("div", { style: "text-align:center;font-size:28px;font-weight:600;padding:0 16px" }, c.full),
      c.nom !== c.full ? h("div", { class: "mute", style: "text-align:center" }, "« " + c.nom + " »") : null,
      h("div", { style: "display:flex;gap:8px;padding:16px" }, act("comment", "message", () => openChat(id)), act("phone", "appel", () => callScreen(id)), act("video", "vidéo", () => callScreen(id, true)), act("mail", "e-mail", () => toast("Pas d'adresse e-mail"))),
      h("div", { class: "list np" }, h("div", { class: "li", style: "display:block" }, h("div", { class: "small" }, "mobile"), h("div", { class: "acc", style: "font-size:17px" }, c.tel)), h("button", { class: "li", style: "display:block", onclick: () => openChat(id) }, h("div", { class: "small" }, "WhatsApp"), h("div", { class: "acc" }, "Envoyer un message"))),
      h("div", { class: "list np", style: "margin-top:16px" }, h("div", { class: "li", style: "display:block" }, h("div", { class: "small" }, "notes"), h("div", null, [c.cat, c.note].filter(Boolean).join(" · "))))));
}
function callScreen(id, video) {
  const t0 = Date.now(); let tm = null;
  const st = h("div", { class: "mute" }, "appel…");
  const end = () => { clearInterval(tm); ov.remove(); };
  const btn = (ic, lb, bg, f) => h("button", { style: "display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px", onclick: f }, h("span", { style: `width:72px;height:72px;border-radius:50%;background:${bg};display:grid;place-items:center` }, svg(ic, "f")), lb);
  const ov = h("div", { class: "callv" }, avatar(id, 96), h("div", { style: "font-size:30px;font-weight:500;margin-top:14px" }, nameOf(id)), st,
    h("div", { style: "flex:1" }),
    h("div", { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:26px 34px;margin-bottom:40px" }, btn("sound", "haut-parleur", "rgba(255,255,255,.18)"), btn(video ? "video" : "video", "FaceTime", "rgba(255,255,255,.18)"), btn("mic", "silence", "rgba(255,255,255,.18)"), btn("people", "ajouter", "rgba(255,255,255,.18)"), btn("x", "raccrocher", "#ff3b30", end), btn("keypad", "clavier", "rgba(255,255,255,.18)")),
    h("div", { class: "tiny mute", style: "margin-bottom:46px;padding:0 30px;text-align:center" }, "Dans la vraie version, l'appel part dans le récit et la personne décroche (ou pas)."));
  $("#phone").append(ov);
  setTimeout(() => { if (!ov.isConnected) return; tm = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000) - 2; st.textContent = s < 0 ? "appel…" : pad(Math.floor(s / 60)) + ":" + pad(s % 60); }, 500); }, 600);
}
