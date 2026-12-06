/* ---------- TE4 Phone : connexion, réglages, barre du haut ---------- */
const jourPartie = d => { try { return new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }); } catch (e) { return d; } };

const Login = (() => {
  let el = null;
  const hide = () => { if (el) { el.remove(); el = null; } };
  function show(mode) {
    hide();
    const msg = h("div", { class: "lgmsg" });
    let box;
    if (mode === "chargement") {
      box = h("div", { class: "lgbox" }, h("h1", null, "TE4 Phone"), h("p", null, "Chargement de ton téléphone…"));
    } else if (mode === "horsligne" || mode === "erreur") {
      box = h("div", { class: "lgbox" },
        h("h1", null, "TE4 Phone"),
        h("p", null, mode === "horsligne" ? "Pas de réseau : le carnet n'est pas joignable pour l'instant." : "Le carnet ne répond pas pour l'instant."),
        h("button", { class: "lgbtn", onclick: () => location.reload() }, "Réessayer"),
        h("button", { class: "lglink", onclick: hide }, "Continuer sans le carnet"));
    } else {
      const em = h("input", { type: "email", placeholder: "E-mail", autocomplete: "username", autocapitalize: "off", spellcheck: "false", inputmode: "email" });
      const pw = h("input", { type: "password", placeholder: "Mot de passe", autocomplete: "current-password" });
      const btn = h("button", { class: "lgbtn" }, "Se connecter");
      const submit = async () => {
        const e = em.value.trim(), p = pw.value;
        if (!e || !p) { msg.textContent = "Mets ton e-mail et ton mot de passe."; return; }
        btn.disabled = true; btn.textContent = "Connexion…"; msg.textContent = "";
        try { await Carnet.signIn(e, p); }
        catch (err) { btn.disabled = false; btn.textContent = "Se connecter"; msg.textContent = /invalid/i.test(String(err && err.message)) ? "E-mail ou mot de passe faux." : "Connexion impossible, réessaie."; }
      };
      btn.addEventListener("click", submit);
      pw.addEventListener("keydown", ev => { if (ev.key === "Enter") submit(); });
      box = h("div", { class: "lgbox" },
        h("h1", null, "TE4 Phone"),
        h("p", null, "Connecte-toi au carnet une seule fois : le téléphone s'en souviendra."),
        em, pw, msg, btn);
    }
    el = h("div", { id: "login" }, box);
    $("#phone").append(el);
  }
  return { show, hide };
})();

function DemoInfo() {
  const row = (k, v) => h("div", { class: "li" }, h("div", { class: "grow" }, k), h("span", { class: "mute" }, v));
  const n = now();
  return h("div", { class: "view st" }, h("div", { class: "top" }), navbar("TE4 Phone", { color: "#0a84ff", backLabel: "Réglages" }), h("div", { class: "scroll" },
    h("div", { class: "sec" }, "Le carnet"),
    h("div", { class: "list np" }, row("Connecté", Carnet.isReady() ? (Carnet.email() || "oui") : "non"), row("Heure de la partie", jourPartie(n.date) + " · " + n.heure)),
    h("div", { class: "list np", style: "margin-top:16px" },
      h("button", { class: "li", style: "width:100%;color:#0a84ff", onclick: () => Carnet.reload().then(() => toast("Carnet rechargé")).catch(() => toast("Carnet injoignable")) }, "Recharger le carnet"),
      h("button", { class: "li", style: "width:100%;color:#ff453a", onclick: () => sheet("Te déconnecter du carnet ? Il faudra remettre ton e-mail et ton mot de passe.", [{ l: "Se déconnecter", red: 1, f: () => Carnet.signOut() }]) }, "Se déconnecter")),
    h("div", { class: "sec" }, "Tes adresses mail"),
    (() => {
      const inp = (k, ph) => h("input", { type: "email", value: ACC[k], placeholder: ph, autocapitalize: "off", spellcheck: "false", style: "background:none;border:0;outline:0;color:#fff;font:inherit;font-size:16px;text-align:right;width:62%" });
      const pe = inp("perso", "perso"), pr = inp("pro", "pro");
      return h("div", { class: "list np" },
        h("div", { class: "li" }, h("div", { class: "grow" }, "Perso"), pe),
        h("div", { class: "li" }, h("div", { class: "grow" }, "Pro (avec " + PV("agentPrenom", "ton agente") + ")"), pr),
        h("button", { class: "li", style: "width:100%;color:#0a84ff", onclick: () => { if (!S.db) return toast("Connecte d'abord le carnet"); S.db.doc("save/comptes").set({ perso: pe.value.trim() || ACC_DEF.perso, pro: pr.value.trim() || ACC_DEF.pro }).then(() => toast("Adresses enregistrées")).catch(() => toast("Pas enregistré, réessaie")); } }, "Enregistrer"));
    })(),
    h("div", { class: "tiny mute", style: "padding:6px 16px 0;line-height:1.4" }, "Elles restent dans ton carnet (seul ton compte le lit), pas dans la page publique."),
    h("div", { class: "sec" }, "Comment ça marche"),
    h("div", { class: "list np" }, ["Ce que tu fais ici (messages, posts, tweets, mails, évènements) va dans ton carnet.", "Le narrateur le lit quand tu lui écris ; ses réponses arrivent ici en direct.", "L'heure en haut est celle de la partie."].map(x => h("div", { class: "li small", style: "line-height:1.4" }, x))),
    h("div", { style: "height:40px" })));
}
function About() {
  return h("div", { class: "view st" }, h("div", { class: "top" }), navbar("Informations", { color: "#0a84ff", backLabel: "Réglages" }), h("div", { class: "scroll" }, h("div", { class: "list np", style: "margin-top:10px" }, [["Nom", "iPhone de Lucas"], ["Version", "TE4 Phone 1.0"], ["Contacts", String(D.contacts.length)], ["Photos", String(D.photos.length + S.dbPhotos.length)], ["Titres", String(D.songs.length)]].map(([k, v]) => h("div", { class: "li" }, h("div", { class: "grow" }, k), h("span", { class: "mute" }, v))))));
}

/* ce que le narrateur écrit dans le carnet : noms acceptés à la place des identifiants */
const igAll = () => D.ig.dm.principal.concat(D.ig.dm.invitations);
function normDb(m) {
  const x = Object.assign({}, m);
  if ((x.app || "wa") === "ig") {
    if (!igThread(x.conv)) {
      const u = String(x.conv || "").replace(/^@/, "").trim(), low = u.toLowerCase();
      const t = igAll().find(t => String(t.u || "").toLowerCase() === low || String(t.nom || "").toLowerCase() === low);
      x.conv = t ? t.id : "ig_u_" + u;
    }
  } else if (!GR[x.conv] && !CT[x.conv]) {
    const low = String(x.conv || "").trim().toLowerCase();
    const g = D.groups.find(g => g.id === low || String(g.nom).toLowerCase() === low);
    if (g) x.conv = g.id; else { const c = who(x.conv); if (CT[c]) x.conv = c; }
  }
  return x;
}
function allMsgs() {
  if (allMsgs._v === S.ver) return allMsgs._c;
  const st = D.msgs.map((m, i) => Object.assign({ id: "s" + i, o: i }, m));
  const dy = S.dbMsgs.map(m => Object.assign({ o: 1e6 + (Number(m.c) || 0) / 1e9 }, normDb(m)));
  allMsgs._c = st.concat(dy).map(m => Object.assign(m, { k: kOf(m.date, m.heure) }));
  allMsgs._v = S.ver; return allMsgs._c;
}
/* mails : ceux que le narrateur envoie arrivent dans la boîte perso ou pro */
const mailRecu = m => (m.bal === "perso" || m.bal === "pro") && m.de && m.de !== "Moi" && !m.to;
function allMails() {
  const st = docGet(MS), del = st.del || {}, lu = st.lu || {}, arc = st.arc || {};
  const nl = st.nl || {};
  return D.mails.map(m => Object.assign({}, m, { k: kOf(m.date, m.heure), lu: !nl[m.id] && !!(m.lu || lu[m.id] || MLU[m.id]), del: del[m.id], arc: arc[m.id] }))
    .concat(S.dbMails.map(m => mailRecu(m)
      ? Object.assign({}, m, { k: kOf(m.date, m.heure), lu: !nl[m.id] && !!lu[m.id], del: del[m.id], arc: arc[m.id] })
      : Object.assign({}, m, { bal: "envoyes", lu: true, k: kOf(m.date, m.heure), de: "Moi", del: del[m.id] })))
    .filter(m => m.del !== 2);
}
(function mailWatch() {
  let seen = null;
  setInterval(() => {
    if (!S.db) return;
    const inc = allMails().filter(m => String(m.id).startsWith("db") && m.bal !== "envoyes" && visible(m));
    if (!seen) { seen = new Set(inc.map(m => m.id)); return; }
    const fresh = inc.filter(m => !seen.has(m.id)); fresh.forEach(m => seen.add(m.id));
    const m = fresh.pop();
    if (m && LS.get("notif-mail", true) && !LS.get("focus", false) && !S.off) banner("mail", m.de, m.obj || "(Sans objet)", () => { openApp("mail"); go(MailRead, m.id); });
  }, 1500);
})();

/* sur un vrai téléphone : la date de la partie à droite de la barre du haut */
(function dayInStatus() {
  const st = $("#status"), t = $("#stTime");
  if (!st || !t) return;
  const d = h("span", { id: "stDay" });
  st.append(d);
  const upd = () => { const n = now(); d.textContent = jourPartie(n.date) + (S.state && S.state.lieu ? " · " + S.state.lieu : ""); };
  new MutationObserver(upd).observe(t, { childList: true, characterData: true, subtree: true });
  upd();
})();

/* ---------- glisser : notifications, mails, discussions ---------- */
const SW_TH = 80;
function swipeable(row, o) {
  const wrap = h("div", { class: "swp" + (o.cls ? " " + o.cls : "") });
  if (o.left) wrap.append(h("div", { class: "swbg swl", style: "background:" + (o.left.bg || "#ff3b30") }, h("span", null, o.left.l)));
  if (o.right) wrap.append(h("div", { class: "swbg swr", style: "background:" + (o.right.bg || "#0a84ff") }, h("span", null, o.right.l)));
  wrap.append(row);
  row.style.touchAction = "pan-y";
  let x0 = null, y0 = 0, dx = 0, mode = null, pid = null;
  const set = v => { row.style.transform = v ? `translateX(${v}px)` : ""; wrap.classList.toggle("sl", v < 0); wrap.classList.toggle("sr", v > 0); wrap.classList.toggle("arm", Math.abs(v) > SW_TH); };
  row.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && e.button !== 0) return; x0 = e.clientX; y0 = e.clientY; dx = 0; mode = null; pid = e.pointerId; row.style.transition = ""; });
  row.addEventListener("pointermove", e => {
    if (e.pointerId !== pid || x0 === null) return;
    const ddx = e.clientX - x0, ddy = e.clientY - y0;
    if (!mode) { if (Math.abs(ddx) > 10 && Math.abs(ddx) > Math.abs(ddy) * 1.3) { mode = "h"; try { row.setPointerCapture(pid); } catch (er) {} } else if (Math.abs(ddy) > 10) mode = "v"; }
    if (mode !== "h") return;
    dx = (ddx < 0 && !o.left) || (ddx > 0 && !o.right) ? 0 : ddx;
    set(dx);
  });
  const end = e => {
    if (e.pointerId !== pid) return;
    const was = mode; pid = null; x0 = null; mode = null;
    if (was !== "h") return;
    row.__sw = Date.now();
    const a = dx < -SW_TH ? o.left : dx > SW_TH ? o.right : null;
    row.style.transition = "transform .2s";
    if (a && !a.stay) {
      set(dx < 0 ? -row.offsetWidth - 20 : row.offsetWidth + 20);
      setTimeout(() => { wrap.style.height = wrap.offsetHeight + "px"; wrap.style.transition = "height .18s, margin .18s"; requestAnimationFrame(() => { wrap.style.height = "0px"; wrap.style.marginTop = "-8px"; }); }, 150);
      setTimeout(() => a.f(), 360);
    } else { set(0); if (a) setTimeout(() => a.f(), 200); }
    dx = 0;
  };
  row.addEventListener("pointerup", end); row.addEventListener("pointercancel", end);
  row.addEventListener("click", e => { if (row.__sw && Date.now() - row.__sw < 450) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  return wrap;
}

/* la bannière : glisser vers le haut (ou sur le côté) pour la ranger */
(function bannerSwipe() {
  const b = $("#banner"); if (!b) return;
  let y0 = null, x0 = 0;
  b.style.touchAction = "none";
  b.addEventListener("pointerdown", e => { y0 = e.clientY; x0 = e.clientX; clearTimeout(bTimer); b.style.transition = "none"; });
  b.addEventListener("pointermove", e => { if (y0 === null) return; const dy = Math.min(0, e.clientY - y0), dxx = e.clientX - x0; if (!b.__cap && (Math.abs(dy) > 6 || Math.abs(dxx) > 6)) { b.__cap = 1; try { b.setPointerCapture(e.pointerId); } catch (er) {} } b.style.transform = `translate(${Math.abs(dxx) > Math.abs(dy) ? dxx : 0}px,${Math.abs(dxx) > Math.abs(dy) ? 0 : dy}px)`; });
  const end = e => {
    if (y0 === null) return;
    const dy = e.clientY - y0, dxx = e.clientX - x0; y0 = null; b.__cap = 0;
    b.style.transition = ""; b.style.transform = "";
    if (dy < -30 || Math.abs(dxx) > 70) { b.classList.add("off"); b.__sw = Date.now(); }
    else if (Math.abs(dy) > 8 || Math.abs(dxx) > 8) { b.__sw = Date.now(); bTimer = setTimeout(() => b.classList.add("off"), 2500); }
    else bTimer = setTimeout(() => b.classList.add("off"), 2500);
  };
  b.addEventListener("pointerup", end); b.addEventListener("pointercancel", end);
  b.addEventListener("click", e => { if (b.__sw && Date.now() - b.__sw < 450) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
})();

/* notifications : glisser à gauche pour effacer, à droite pour ouvrir */
function lockNotifs() {
  const out = [], conv = {};
  allMsgs().filter(m => visible(m) && isUnread(m) && notifOK(m)).forEach(m => { const key = (m.app || "wa") + ":" + m.conv; (conv[key] = conv[key] || []).push(m); });
  Object.values(conv).forEach(l => { l.sort(byK); const m = l[l.length - 1]; out.push({ key: (m.app || "wa") + ":" + m.conv + ":" + m.id, k: m.k, app: (m.app || "wa") === "ig" ? "instagram" : "whatsapp", title: (m.app || "wa") === "wa" && GR[m.conv] ? GR[m.conv].nom : convTitle(m.conv, m.app), text: ((m.app || "wa") === "wa" && GR[m.conv] ? nameOf(who(m.de)) + " : " : "") + (m.doc ? "📄 " : "") + m.texte, n: l.length, go: () => (m.app === "ig" ? openIgThread(m.conv) : openChat(m.conv)) }); });
  if (LS.get("notif-mail", true)) allMails().filter(m => !m.lu && !m.del && visible(m)).forEach(m => out.push({ key: "mail:" + m.id, k: m.k, app: "mail", title: m.de, text: m.obj, n: 1, go: () => { goHome(); go(MailBox, m.bal); go(MailRead, m.id); } }));
  const cl = LS.get("ncclear", {}), keys = new Set(out.map(x => x.key));
  let changed = false; Object.keys(cl).forEach(k => { if (!keys.has(k)) { delete cl[k]; changed = true; } }); if (changed) LS.set("ncclear", cl);
  return out.filter(x => !cl[x.key]).sort((a, b) => b.k - a.k);
}
function clearNotif(key) { const cl = LS.get("ncclear", {}); cl[key] = 1; LS.set("ncclear", cl); }
function Lock(arg, top) {
  const n = now(), d = parseD(n.date), focus = LS.get("focus", false), nc = top && top.nc;
  const list = focus ? [] : lockNotifs();
  const v = h("div", { class: "view lock noanim", onclick: e => { if (!e.target.closest(".notif,.bt,.swp")) { if (nc) back(); else goHome(); } } },
    h("div", { class: "wall", style: `background-image:url(${IMG.wall})` }),
    h("div", { class: "date" }, cap(JOURS[d.getUTCDay()]) + " " + d.getUTCDate() + " " + MOIS[d.getUTCMonth()]),
    h("div", { class: "clock" }, n.heure),
    h("div", { class: "wid" }, h("div", null, "☾ " + S.state.meteo), focus ? h("div", null, "🎾 Match") : h("div", null, "📍 " + S.state.lieu)));
  const box = h("div", { class: "notifs" });
  if (Player.on) add(box, h("button", { class: "notif", onclick: () => { goHome(); go(Spotify, "now"); } }, h("div", { class: "ai", style: "width:46px;height:46px;border-radius:8px;" + songArt(Player.i) }), h("div", { class: "grow" }, h("b", null, D.songs[Player.i][0]), h("div", { class: "tx mute" }, D.songs[Player.i][1])), svg("pause", "f")));
  if (focus) add(box, h("div", { class: "notif", style: "justify-content:center" }, h("div", { class: "tx" }, "Concentration « Match » : notifications en sourdine")));
  list.slice(0, 4).forEach(x => add(box, swipeable(h("button", { class: "notif", onclick: e => { e.stopPropagation(); goHome(); x.go(); } }, appIcon(x.app, 38), h("div", { class: "grow" }, h("div", { class: "row" }, h("b", { class: "grow ell" }, x.title), h("span", { class: "tiny mute" }, x.n > 1 ? x.n + " messages" : "")), h("div", { class: "tx" }, x.text))),
    { cls: "swn", left: { l: "Effacer", bg: "rgba(120,120,128,.55)", f: () => { clearNotif(x.key); refresh(); } }, right: { l: "Ouvrir", bg: "rgba(10,132,255,.75)", stay: true, f: () => { goHome(); x.go(); } } })));
  if (list.length > 4) add(box, h("div", { class: "tiny", style: "text-align:center;opacity:.7" }, (list.length - 4) + " autres notifications"));
  if (list.length > 1) add(box, h("button", { class: "tiny", style: "align-self:center;opacity:.8;padding:4px 12px;border-radius:12px;background:rgba(30,30,32,.5)", onclick: e => { e.stopPropagation(); list.forEach(x => clearNotif(x.key)); refresh(); } }, "Tout effacer"));
  add(v, box,
    h("button", { class: "bt", style: "left:46px", "aria-label": "Lampe", onclick: toggleTorch, svg: '<svg viewBox="0 0 24 24"><path d="M8 2h8v4l-2 3v12h-4V9L8 6z"/></svg>' }),
    h("button", { class: "bt", style: "right:46px", "aria-label": "Appareil photo", onclick: cameraView, svg: '<svg viewBox="0 0 24 24"><path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zm8 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/></svg>' }),
    h("div", { class: "hint" }, nc ? "Glisse vers le haut pour revenir" : "Glisse vers le haut pour ouvrir"));
  return v;
}

/* mails : glisser à gauche = corbeille (ou supprimer), à droite = lu / non lu */
function mailSetRead(id, lu) { docSet(MS, d => { d.lu = d.lu || {}; d.nl = d.nl || {}; if (lu) { d.lu[id] = 1; delete d.nl[id]; } else { delete d.lu[id]; d.nl[id] = 1; } }); }
function MailBox(b, top) {
  const titles = { all: "Toutes les boîtes", perso: "Réception", pro: "Réception", envoyes: "Envoyés", corbeille: "Corbeille", archives: "Archives" };
  const l = allMails().filter(m => visible(m) && (b === "corbeille" ? m.del === 1 : !m.del) && (b === "archives" ? m.arc : b === "corbeille" ? true : !m.arc) && (b === "all" ? m.bal !== "envoyes" : b === "corbeille" || b === "archives" ? true : m.bal === b)).sort((x, y) => y.k - x.k);
  top.update = () => { saveScroll(); render({ noanim: true }); };
  const unreadN = l.filter(m => !m.lu).length;
  const row = m => swipeable(h("button", { class: "mrow", onclick: () => go(MailRead, m.id) }, !m.lu ? h("span", { class: "dot" }) : null, h("div", { class: "row" }, h("div", { class: "de grow ell" }, m.bal === "envoyes" ? "À : " + (m.to || "") : m.de), h("span", { class: "small mute" }, shortWhen(m.date, m.heure) + " ›")), h("div", { class: "ob ell" }, m.obj), h("div", { class: "pv" }, m.txt)),
    { left: { l: m.del ? "Supprimer" : "Corbeille", f: () => { docSet(MS, d => { d.del = d.del || {}; d.del[m.id] = m.del ? 2 : 1; }); toast(m.del ? "Supprimé définitivement" : "Déplacé vers la corbeille"); } },
      right: m.bal === "envoyes" ? null : { l: m.lu ? "Non lu" : "Lu", stay: true, f: () => mailSetRead(m.id, !m.lu) } });
  return h("div", { class: "view ml" }, h("div", { class: "top" }), navbar("", { color: "#0a84ff", backLabel: "Boîtes", right: b === "corbeille" && l.length ? h("button", { class: "acc", onclick: () => sheet("Vider la corbeille ? C'est définitif.", [{ l: "Tout supprimer", red: 1, f: () => docSet(MS, d => { d.del = d.del || {}; l.forEach(m => d.del[m.id] = 2); }) }]) }, "Vider") : null }),
    h("div", { class: "scroll" }, h("div", { class: "big", style: "padding-bottom:0" }, titles[b]), b === "pro" || b === "perso" ? h("div", { class: "small mute", style: "padding:0 16px 8px" }, ACC[b]) : null,
      h("button", { class: "search", style: "width:calc(100% - 32px)", onclick: () => toast("Recherche : bientôt") }, svg("search"), "Rechercher"),
      l.length ? l.map(row) : h("div", { class: "mute", style: "padding:40px;text-align:center" }, "Aucun message")),
    h("div", { class: "tb" }, h("button", { onclick: () => sheet("Filtrer", [{ l: "Non lus", f: () => toast(unreadN + " non lus") }, { l: "Tout marquer comme lu", f: () => docSet(MS, d => { d.lu = d.lu || {}; d.nl = {}; l.forEach(m => d.lu[m.id] = 1); }) }]) }, svg("list")), h("span", { class: "tiny", style: "color:#8e8e93" }, unreadN ? unreadN + " non lus" : "Mis à jour à " + now().heure), h("button", { onclick: () => go(MailCompose, {}) }, svg("compose"))));
}

/* WhatsApp : glisser à gauche = archiver, à droite = lu / non lu */
const waArch = () => LS.get("arch", {});
const waArchCount = () => Object.keys(waArch()).length;
function waSetArch(id, on) { const a = waArch(); if (on) a[id] = 1; else delete a[id]; LS.set("arch", a); }
function waSetRead(id, lu) { const l = convMsgs(id); if (!l.length) return; const k = l[l.length - 1].k; if (lu) LR[id] = Math.max(LR[id] || 0, k); else LR[id] = k - 1; LS.set("lus", LR); }
function waConvs(withArch) {
  const ids = new Set(allMsgs().filter(m => (m.app || "wa") === "wa" && visible(m)).map(m => m.conv));
  ["g_balls", "g_famille", "g_council", "g_lena"].forEach(i => ids.add(i));
  const a = waArch();
  return [...ids].filter(id => withArch === "only" ? a[id] : withArch ? true : !a[id]).map(id => { const l = convMsgs(id); return { id, last: l[l.length - 1] }; }).sort((x, y) => (y.last ? y.last.k : 0) - (x.last ? x.last.k : 0));
}
function waRow(id, last, inArch) {
  const n = unread(id);
  const btn = h("button", { class: "li cl" + (n ? " un" : ""), onclick: () => openChat(id) }, avatar(id, 52),
    h("div", { class: "grow" }, h("div", { class: "row", style: "gap:6px" }, h("div", { class: "nm grow ell" }, GR[id] ? GR[id].nom : nameOf(id)), h("div", { class: "tm" }, last ? shortWhen(last.date, last.heure) : "")),
      h("div", { class: "row", style: "gap:6px;align-items:flex-start" }, h("div", { class: "pv grow" }, preview(last, id)), n ? h("span", { class: "badge" }, n) : null)));
  return swipeable(btn, { cls: "swwa",
    left: { l: inArch ? "Désarchiver" : "Archiver", bg: "#3b4a54", f: () => { waSetArch(id, !inArch); toast(inArch ? "Discussion désarchivée" : "Discussion archivée"); refresh(); } },
    right: { l: n ? "Lu" : "Non lu", bg: "#21c063", stay: true, f: () => { waSetRead(id, !!n); refresh(); } } });
}
function WaArchived(arg, top) {
  top.update = () => { saveScroll(); render({ noanim: true }); };
  const rows = waConvs("only");
  return h("div", { class: "view wa" }, h("div", { class: "top" }), navbar("Archivées", { color: "#21c063" }),
    h("div", { class: "scroll" }, rows.length ? rows.map(r => waRow(r.id, r.last, true)) : h("div", { class: "pv", style: "padding:40px 30px;text-align:center" }, "Aucune discussion archivée. Glisse une discussion vers la gauche pour l'archiver.")));
}

/* les adresses mail viennent du carnet */
const ACC_DEF = { perso: ACC.perso, pro: ACC.pro };
Carnet.dbP.then(db => db.doc("save/comptes").onSnapshot(sn => { const d = (sn && sn.exists && sn.data()) || {}; ACC.perso = d.perso || ACC_DEF.perso; ACC.pro = d.pro || ACC_DEF.pro; refresh(); }));

/* ---------- les animations d'iOS entre les écrans ---------- */
function navRect(el) {
  if (!el || !el.getBoundingClientRect) return null;
  const app = el.closest(".app"), src = app ? (app.querySelector(".ai,.icon,svg,img") || app.firstElementChild || app) : (el.closest(".widget,.notif,.li,.mrow,button") || el);
  const r = src.getBoundingClientRect();
  return r.width && r.height ? r : null;
}
function homeIconRect(node, id) {
  if (!id || !APPS[id]) return null;
  const t = [...node.querySelectorAll(".app")].find(b => (b.textContent || "").trim().endsWith(APPS[id].nom));
  return t ? navRect(t) : null;
}
function navType(prevView, top, oldNode) {
  const v = top.view, depth = stack.length, root = stack[1] ? stack[1].view : null;
  const isH = x => x === Home, isL = x => x === Lock;
  if (!prevView || !oldNode) return null;
  if (isL(v) && top.nc && !NAV.nc) return "ncdown";
  if (NAV.nc && !(isL(v) && top.nc)) return "ncup";
  if (isL(prevView) && isH(v)) return "unlock";
  if ((isH(prevView) || isL(prevView)) && !isH(v) && !isL(v)) return "open";
  if (!isH(prevView) && !isL(prevView) && isH(v)) return "close";
  if (isH(v) || isL(v)) return null;
  if (root !== NAV.root) return "open";
  if (depth > NAV.depth) return MODALS.has(v.name) ? "up" : "push";
  if (depth < NAV.depth) return NAV.modal ? "down" : "pop";
  return null;
}
function runNav(t, old, node) {
  const sr = scr.getBoundingClientRect(), W = sr.width, H = sr.height;
  const E = "cubic-bezier(.22,.9,.28,1)";
  const A = (el, kf, d) => el.animate(kf, { duration: d, easing: E, fill: "both" });
  const morph = r => { if (!r) r = { left: sr.left + W * 0.4, top: sr.top + H * 0.4, width: W * 0.2, height: H * 0.2 }; return `translate(${r.left - sr.left}px,${r.top - sr.top}px) scale(${r.width / W},${r.height / H})`; };
  let a = [];
  [old, node].forEach(e => { e.style.overflow = "hidden"; });
  switch (t) {
    case "push": node.style.zIndex = 2; a = [A(node, [{ transform: "translateX(100%)", boxShadow: "-10px 0 30px rgba(0,0,0,.35)" }, { transform: "none", boxShadow: "-10px 0 30px rgba(0,0,0,0)" }], 380), A(old, [{ transform: "none", opacity: 1 }, { transform: "translateX(-28%)", opacity: .7 }], 380)]; break;
    case "pop": old.style.zIndex = 2; a = [A(old, [{ transform: "none" }, { transform: "translateX(100%)" }], 330), A(node, [{ transform: "translateX(-28%)", opacity: .7 }, { transform: "none", opacity: 1 }], 330)]; break;
    case "up": node.style.zIndex = 2; a = [A(node, [{ transform: "translateY(100%)" }, { transform: "none" }], 420), A(old, [{ opacity: 1 }, { opacity: .55 }], 420)]; break;
    case "down": old.style.zIndex = 2; a = [A(old, [{ transform: "none" }, { transform: "translateY(100%)" }], 360), A(node, [{ opacity: .55 }, { opacity: 1 }], 360)]; break;
    case "open": { const r = navRect(NAV.tap); node.style.zIndex = 2; node.style.transformOrigin = "0 0"; a = [A(node, [{ transform: morph(r), borderRadius: "70px", opacity: .35 }, { transform: "none", borderRadius: "0px", opacity: 1 }], 460), A(old, [{ transform: "none", opacity: 1 }, { transform: "scale(1.08)", opacity: 0 }], 460)]; break; }
    case "close": { const r = homeIconRect(node, NAV.app); old.style.zIndex = 2; old.style.transformOrigin = "0 0"; a = [A(old, [{ transform: "none", borderRadius: "0px", opacity: 1 }, { transform: morph(r), borderRadius: "70px", opacity: 0 }], 420), A(node, [{ transform: "scale(1.08)", opacity: .2 }, { transform: "none", opacity: 1 }], 440)]; break; }
    case "unlock": old.style.zIndex = 2; a = [A(old, [{ transform: "none", opacity: 1 }, { transform: "translateY(-100%)", opacity: .7 }], 430), A(node, [{ transform: "scale(1.16)", opacity: 0 }, { transform: "none", opacity: 1 }], 480)]; break;
    case "ncdown": node.style.zIndex = 2; a = [A(node, [{ transform: "translateY(-100%)" }, { transform: "none" }], 380)]; break;
    case "ncup": old.style.zIndex = 2; a = [A(old, [{ transform: "none" }, { transform: "translateY(-100%)" }], 340)]; break;
  }
  NAV.anims = a;
  Promise.all(a.map(x => x.finished)).catch(() => {}).then(() => {
    if (old.parentNode) old.remove();
    [node].forEach(e => { e.style.zIndex = ""; e.style.transformOrigin = ""; e.style.overflow = ""; });
    a.forEach(x => { try { x.cancel(); } catch (e) {} });
    if (NAV.anims === a) NAV.anims = [];
  });
}
function render(opts) {
  const top = stack[stack.length - 1];
  NAV.anims.forEach(x => { try { x.finish(); } catch (e) {} });
  while (scr.children.length > 1) scr.firstElementChild.remove();
  const old = scr.firstElementChild;
  const node = top.view(top.arg, top);
  node.classList.add("noanim");
  const t = opts && opts.noanim ? null : navType(NAV.shown, top, old);
  if (t === "open" && stack[1]) { const nm = stack[1].view.name, id = Object.keys(APP_ROOT_N).find(k => APP_ROOT_N[k] === nm); NAV.app = id || null; }
  if (t && !REDUCE && old) { old.style.pointerEvents = "none"; scr.append(node); runNav(t, old, node); }
  else scr.replaceChildren(node);
  NAV.shown = top.view; NAV.depth = stack.length; NAV.root = stack[1] ? stack[1].view : null; NAV.nc = top.view === Lock && !!top.nc; NAV.modal = MODALS.has(top.view.name);
  setChrome(top.light);
  $("#stTime").textContent = now().heure;
  if (top.scroll != null) { const sc = node.querySelector(".scroll"); if (sc) sc.scrollTop = top.scroll; }
  if (top.after) { const f = top.after; top.after = null; f(); }
  node.querySelectorAll(".seg").forEach(sg => { const on = sg.querySelector(".on"); if (on) sg.scrollLeft = Math.max(0, on.offsetLeft - (sg.clientWidth - on.clientWidth) / 2); });
}
function saveScroll() { const top = stack[stack.length - 1]; if (!top) return; const v = scr.lastElementChild, sc = v && v.querySelector(".scroll"); top.scroll = sc ? sc.scrollTop : null; }
function back() { clearOv(); if (stack.length > 1) { stack.pop(); render(); } else goHome(); }

/* Instagram : les comptes que Lucas suit vraiment (base_comptes, suivi = oui, chargés par monde.js dans __IGSUIVI) comptent
   comme suivis, en plus de ceux qu'il suit dans le téléphone ; ne plus suivre l'un d'eux se garde dans save/ig « unf »
   (6 déc. 2026, retour de Lucas : « 0 suivi(e)s alors que je t'avais donné toute la liste »). */
const igBaseSuivi = u => !!(window.__IGSUIVI && window.__IGSUIVI.has(String(u || "").replace(/^@/, "").toLowerCase()));
(function () {
  const f0 = flag, t0 = toggleFlag;
  flag = function (p, field, key) {
    if (p === IGD && field === "follows") { const d = docGet(p); if ((d.unf || {})[key]) return false; return !!((d.follows || {})[key]) || igBaseSuivi(key); }
    return f0(p, field, key);
  };
  toggleFlag = function (p, field, key) {
    if (p === IGD && field === "follows" && igBaseSuivi(key)) {
      let on; docSet(p, d => { d.unf = d.unf || {}; on = !!d.unf[key]; if (on) delete d.unf[key]; else d.unf[key] = 1; }); return on;
    }
    return t0(p, field, key);
  };
})();
function igSuivisN() {
  const d = docGet(IGD), s = new Set();
  Object.keys(d.follows || {}).forEach(k => { if (d.follows[k]) s.add(k.toLowerCase()); });
  if (window.__IGSUIVI) window.__IGSUIVI.forEach(k => s.add(k));
  Object.keys(d.unf || {}).forEach(k => { if (d.unf[k]) s.delete(k.toLowerCase()); });
  return s.size;
}

Carnet.init();
