/* les noms et lieux de la partie : dans le contenu privé (tiroir base_telephone, ligne « prive »), jamais dans le code public */
function MOI_RE() { const a = [PV("joueur", ""), PV("partenaire", "")].map(n => n.split(" ").pop()).filter(Boolean); return a.length ? new RegExp(a.join("|")) : /$^/; }
function PV(k, d) { const p = (typeof D !== "undefined" && D && D.prive) || {}; return p[k] != null ? p[k] : d; }
"use strict";
const D = JSON.parse(document.getElementById("d").textContent);
const IMG = window.__IMG || {};
const $ = (s, r) => (r || document).querySelector(s);
const JOURS = ["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"];
const JC = ["dim.","lun.","mar.","mer.","jeu.","ven.","sam."];
const MOIS = ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
const MC = ["janv.","févr.","mars","avr.","mai","juin","juil.","août","sept.","oct.","nov.","déc."];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

function h(tag, a, ...kids) {
  const e = document.createElement(tag);
  if (a) for (const k in a) {
    const v = a[k];
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "style") e.style.cssText = v;
    else if (k === "svg") e.innerHTML = v; /* icônes statiques du code, jamais des données */
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "value") e.value = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(9)) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(String(c))); }
  return e;
}
const _rc = Element.prototype.replaceChildren;
Element.prototype.replaceChildren = function (...k) { return _rc.apply(this, k.flat(9).filter(x => x != null && x !== false)); };
function add(el, ...k) { for (const c of k.flat(9)) { if (c == null || c === false) continue; el.append(c.nodeType ? c : document.createTextNode(String(c))); } return el; }
const P = {
  back: '<path d="M11 2 2 10.5 11 19"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  plusb: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/>',
  heart: '<path d="M12 20s-7.5-4.6-9.2-9.3C1.6 7.4 3.7 4 7.1 4c2 0 3.6 1.1 4.9 2.9C13.3 5.1 14.9 4 16.9 4c3.4 0 5.5 3.4 4.3 6.7C19.5 15.4 12 20 12 20z"/>',
  comment: '<path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3.5 20l1.2-4.1A8.5 8.5 0 1 1 20.5 11.5z"/>',
  plane: '<path d="M21.5 3 10 14.5M21.5 3l-7 18-4.5-6.5L3 10z"/>',
  bookmark: '<path d="M6 3h12v18l-6-5-6 5z"/>',
  home: '<path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z"/>',
  reels: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M3 8.5h18M8 3l3 5.5M14 3l3 5.5M10 12.5v5l4.5-2.5z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.2-6 8-6s6.8 2 8 6"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  video: '<rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="m15.5 10.5 6-3.5v10l-6-3.5z"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
  tag: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="12" cy="10" r="3"/><path d="M6.5 19c1-2.6 3-4 5.5-4s4.5 1.4 5.5 4"/>',
  repost: '<path d="M4 9V7a3 3 0 0 1 3-3h11l-3-3M20 15v2a3 3 0 0 1-3 3H6l3 3"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
  compose: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  chevr: '<path d="m9 5 7 7-7 7"/>',
  play: '<path d="M7 4.5v15L19.5 12z"/>',
  pause: '<path d="M7 4h3.5v16H7zM13.5 4H17v16h-3.5z"/>',
  next: '<path d="M5 5v14l10-7zM17 5h2v14h-2z"/>',
  prev: '<path d="M19 5v14L9 12zM5 5h2v14H5z"/>',
  shuffle: '<path d="M3 7h3.5c5 0 6 10 11 10H21M3 17h3.5c2 0 3.2-1.4 4.2-3.2M14 8.8C15 7.6 16 7 17.5 7H21M18 4l3 3-3 3M18 14l3 3-3 3"/>',
  loc: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.8.8 3 2.6 3.5 5.2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  keypad: '<circle cx="6" cy="5" r="1.3"/><circle cx="12" cy="5" r="1.3"/><circle cx="18" cy="5" r="1.3"/><circle cx="6" cy="11" r="1.3"/><circle cx="12" cy="11" r="1.3"/><circle cx="18" cy="11" r="1.3"/><circle cx="6" cy="17" r="1.3"/><circle cx="12" cy="17" r="1.3"/><circle cx="18" cy="17" r="1.3"/><circle cx="12" cy="22" r="1.3"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  share: '<path d="M12 3v13M7 8l5-5 5 5M5 13v7h14v-7"/>',
  cam: '<rect x="2.5" y="6" width="19" height="14" rx="3"/><circle cx="12" cy="13" r="4"/><path d="M8 6l1.5-2.5h5L16 6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  check: '<path d="m4 12.5 5 5L20 6.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
  bars: '<path d="M5 20V10M12 20V4M19 20v-7"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H3.5a3.5 3.5 0 0 0 3.8 4M17 6h3.5a3.5 3.5 0 0 1-3.8 4M12 14v4M8 21h8M9.5 18h5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  wifi: '<path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1"/>',
  bt: '<path d="m7 7 10 10-5 4V3l5 4L7 17"/>',
  airplane: '<path d="M21 15.5 13.5 11V5a1.5 1.5 0 0 0-3 0v6L3 15.5v2l7.5-2.5v4L8 21v1.5l4-1 4 1V21l-2.5-2v-4l7.5 2.5z"/>',
  battery: '<rect x="2" y="7" width="17" height="10" rx="2.5"/><path d="M21.5 10.5v3"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4a1.5 1.5 0 0 1 3 0v8M14 11.5V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 7-6 7-2.5 0-4-1.2-5.5-3.5L3.8 14a1.5 1.5 0 0 1 2.4-1.8L8 14.5"/>',
  hourglass: '<path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  sound: '<path d="M4 9.5h3.5L13 5v14l-5.5-4.5H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
  photo: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m3.5 18 5.5-5 4 3.5 3-2.5 4.5 4"/>',
  folder: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.2l2 2h8.8A1.5 1.5 0 0 1 21 8.5v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z"/>',
  send: '<path d="M3.4 20.4 21 12 3.4 3.6 3.4 10 15 12 3.4 14z"/>',
  ticks: '<path d="m1.5 12.5 4 4L14 8M9.5 16.5 18 8M13 15.5l1 1L22.5 8"/>',
  reply: '<path d="M10 8V4l-7 7 7 7v-4c5 0 8.5 1.5 11 5-1-5-4-10-11-11z"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
};
const svg = (k, cls) => h("span", { class: "ico" + (cls ? " " + cls : ""), svg: '<svg viewBox="0 0 24 24">' + P[k] + "</svg>" });
const svgRaw = (k) => '<svg viewBox="0 0 24 24">' + P[k] + "</svg>";

/* ---------- état ---------- */
const S = { state: Object.assign({}, D.state), offset: 0, db: null, dbMsgs: [], dbNotes: {}, dbPosts: [], dbTweets: [], dbMails: [], dbComments: [], dbPhotos: [], dbEvents: [], profile: null, loaded: false, ver: 0 };
const LS = {
  get(k, d) { try { const v = localStorage.getItem("te4p-" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("te4p-" + k, JSON.stringify(v)); } catch (e) {} },
};
const pad = n => String(n).padStart(2, "0");
function parseD(s) { const p = String(s || "").split("-").map(Number); return new Date(Date.UTC(p[0], (p[1] || 1) - 1, p[2] || 1)); }
function isoD(d) { return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate()); }
function addDays(s, n) { const d = parseD(s); d.setUTCDate(d.getUTCDate() + n); return isoD(d); }
function now() { /* heure de la partie (+ décalage local de démo) */
  const [hh, mm] = String(S.state.heure || "00:00").split(":").map(Number);
  let t = hh * 60 + mm + S.offset, date = S.state.date;
  while (t >= 1440) { t -= 1440; date = addDays(date, 1); }
  return { date, heure: pad(Math.floor(t / 60)) + ":" + pad(t % 60) };
}
const kOf = (date, heure) => Number(String(date || "").replace(/-/g, "") + String(heure || "00:00").replace(":", "")) || 0;
const nowK = () => { const n = now(); return kOf(n.date, n.heure); };
const visible = m => kOf(m.date, m.heure) <= nowK();
function jourLong(s) { const d = parseD(s), n = d.getUTCDate(); return JOURS[d.getUTCDay()] + " " + n + (n === 1 ? "er" : "") + " " + MOIS[d.getUTCMonth()]; }
function dayLabel(s) {
  const n = now().date;
  if (s === n) return "Aujourd'hui";
  if (s === addDays(n, -1)) return "Hier";
  return cap(jourLong(s));
}
function shortWhen(date, heure) {
  const n = now().date;
  if (date === n) return heure;
  if (date === addDays(n, -1)) return "Hier";
  const d = parseD(date);
  if (parseD(n) - d < 6 * 864e5) return cap(JOURS[d.getUTCDay()]);
  return pad(d.getUTCDate()) + "/" + pad(d.getUTCMonth() + 1) + "/" + d.getUTCFullYear();
}

/* contacts */
const CT = {}; D.contacts.forEach(c => CT[c.id] = c);
const GR = {}; D.groups.forEach(g => GR[g.id] = g);
function who(de) {
  if (!de) return null;
  if (de === "Lucas") return "me";
  const low = String(de).toLowerCase();
  if (CT[low]) return low;
  for (const c of D.contacts) if (c.nom.toLowerCase() === low || c.full.toLowerCase() === low || c.full.split(" ")[0].toLowerCase() === low) return c.id;
  return de;
}
function nameOf(id) { if (id === "me") return "Toi"; if (CT[id]) return CT[id].nom; if (D.extra[id]) return D.extra[id]; return String(id); }
const PAL = ["#5b8def","#e5734f","#3fb47e","#b06fd8","#e0a82e","#3aa6b9","#d9546d","#7a8b99","#c27c3a","#4c7f5f"];
function colorOf(id) { let x = 0; const s = String(id); for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) >>> 0; return PAL[x % PAL.length]; }
function initials(n) { const p = String(n).replace(/[^\p{L}\p{N} ]/gu, "").trim().split(/\s+/); return ((p[0] || "?")[0] + (p[1] ? p[1][0] : "")).toUpperCase(); }
function avatar(id, size, label) {
  const nm = label || (GR[id] ? GR[id].nom : nameOf(id));
  const e = h("div", { class: "av", style: `width:${size}px;height:${size}px;font-size:${Math.round(size * .38)}px;background:${GR[id] ? "#2a3942" : colorOf(id)}` });
  if (GR[id] && GR[id].emoji) e.textContent = GR[id].emoji; else if (GR[id]) e.append(svg("people")); else e.textContent = initials(nm);
  return e;
}

/* messages : historique statique + carnet */
function allMsgs() {
  if (allMsgs._v === S.ver) return allMsgs._c;
  const st = D.msgs.map((m, i) => Object.assign({ id: "s" + i, o: i }, m));
  const dy = S.dbMsgs.map(m => Object.assign({ o: 1e6 + (Number(m.c) || 0) / 1e9 }, m));
  allMsgs._c = st.concat(dy).map(m => Object.assign(m, { k: kOf(m.date, m.heure) }));
  allMsgs._v = S.ver; return allMsgs._c;
}
const byK = (a, b) => a.k - b.k || a.o - b.o;
function convMsgs(id, app) { return allMsgs().filter(m => m.conv === id && (m.app || "wa") === (app || "wa") && visible(m)).sort(byK); }
const READ_DEFAULT = 202706012300;
let LR = LS.get("lus", {});
function isUnread(m) { if (m.de === "Lucas" || m.type === "appel") return false; return m.k > (LR[m.conv] || READ_DEFAULT); }
function markRead(id) { const l = convMsgs(id); if (!l.length) return; LR[id] = Math.max(LR[id] || 0, l[l.length - 1].k); LS.set("lus", LR); }
function unread(id, app) { return convMsgs(id, app).filter(isUnread).length; }
function waUnreadTotal() { const s = new Set(allMsgs().filter(m => (m.app || "wa") === "wa" && visible(m)).map(m => m.conv)); let n = 0; s.forEach(c => n += unread(c)); return n; }

/* ---------- navigation ---------- */
const scr = $("#screen");
let stack = [];
function render(opts) {
  const top = stack[stack.length - 1];
  const node = top.view(top.arg, top);
  if (opts && opts.noanim) node.classList.add("noanim");
  scr.replaceChildren(node);
  setChrome(top.light);
  $("#stTime").textContent = now().heure;
  if (top.scroll != null) { const sc = scr.querySelector(".scroll"); if (sc) sc.scrollTop = top.scroll; }
  if (top.after) { const f = top.after; top.after = null; f(); }
  scr.querySelectorAll(".seg").forEach(sg => { const on = sg.querySelector(".on"); if (on) sg.scrollLeft = Math.max(0, on.offsetLeft - (sg.clientWidth - on.clientWidth) / 2); });
}
function saveScroll() { const top = stack[stack.length - 1]; if (!top) return; const sc = scr.querySelector(".scroll"); top.scroll = sc ? sc.scrollTop : null; }
function clearOv() { document.querySelectorAll(".rxbar,.rxshade,.shov").forEach(x => x.remove()); }
function go(view, arg, extra) { clearOv(); saveScroll(); stack.push(Object.assign({ view, arg }, extra || {})); render(); }
function replace(view, arg, extra) { clearOv(); stack[stack.length - 1] = Object.assign({ view, arg }, extra || {}); render({ noanim: true }); }
function back() { clearOv(); if (stack.length > 1) { stack.pop(); render({ noanim: true }); } else goHome(); }
function goHome() { clearOv(); stopMedia(); stack = [{ view: Home }]; render(); }
function refresh() {
  const top = stack[stack.length - 1]; if (!top) return;
  if (top.update) return top.update();
  if (top.static) return;
  saveScroll(); render({ noanim: true });
}
function setChrome(light) { $("#status").classList.toggle("dark", !!light); $("#homebar").classList.toggle("dark", !!light); }
let mediaStop = [];
function stopMedia() { mediaStop.forEach(f => { try { f(); } catch (e) {} }); mediaStop = []; }
$("#homebar").addEventListener("click", () => { if (stack[0] && stack[0].view === Lock && stack.length === 1) goHome(); else goHome(); });

function navbar(title, opts) {
  opts = opts || {};
  return h("div", { class: "navb", style: opts.style || "" },
    h("button", { class: "backb", style: opts.color ? "color:" + opts.color : "", onclick: opts.onback || back, "aria-label": "Retour" }, h("span", { svg: '<svg viewBox="0 0 13 21"><path d="M11 2 2 10.5 11 19"/></svg>' }), opts.backLabel || ""),
    h("div", { class: "t ell" }, title || ""),
    h("div", { style: "min-width:60px;display:flex;justify-content:flex-end;gap:14px" }, opts.right || ""));
}
function toast(t) { const n = h("div", { class: "toast" }, t); $("#phone").append(n); setTimeout(() => n.remove(), 2300); }

/* ---------- bannière ---------- */
let bTimer = null;
function banner(appId, title, text, onclick) {
  const b = $("#banner");
  b.replaceChildren(h("button", { class: "notif", onclick: () => { b.classList.add("off"); onclick && onclick(); } }, appIcon(appId, 38), h("div", { class: "grow" }, h("div", { class: "row" }, h("b", { class: "grow ell" }, title), h("span", { class: "tiny mute" }, "maintenant")), h("div", { class: "tx" }, text))));
  b.classList.remove("off"); clearTimeout(bTimer); bTimer = setTimeout(() => b.classList.add("off"), 4500);
}
function convTitle(id, app) {
  if (app === "ig") { const t = igThread(id); return t ? t.nom : id; }
  return GR[id] ? GR[id].nom : nameOf(id);
}
function notifyMsg(m) {
  const app = m.app || "wa"; const w = who(m.de);
  const title = app === "wa" && GR[m.conv] ? nameOf(w) + " · " + GR[m.conv].nom : convTitle(m.conv, app);
  banner(app === "ig" ? "instagram" : "whatsapp", title, m.type === "appel" ? "Appel manqué" : m.texte, () => app === "ig" ? openIgThread(m.conv) : openChat(m.conv));
}

/* ---------- icônes d'applis (maison, pas les vrais logos) ---------- */
const APPS = {
  calendrier: { nom: "Calendrier" }, photos: { nom: "Photos", bg: "linear-gradient(135deg,#ffb36b,#ff5e7e 50%,#7b6cff)", g: "photo" },
  maps: { nom: "Plans", bg: "linear-gradient(160deg,#7fd2a0,#3b9be8)", g: "loc" }, notes: { nom: "Notes", bg: "linear-gradient(#ffd84d 0 28%,#fffdf5 28%)", g: "list", c: "#c79a00" },
  mail: { nom: "Mail", bg: "linear-gradient(#4aa8ff,#1268e8)", g: "mail" }, reglages: { nom: "Réglages", bg: "linear-gradient(#a2a2a8,#6d6d73)", g: "gear" },
  atp: { nom: "ATP·WTA Live", bg: "linear-gradient(150deg,#13294b,#071526)", g: "bars", c: "#c6f432" }, telephone: { nom: "Téléphone", bg: "linear-gradient(#5ff05f,#1fbf3a)", g: "phone" },
  instagram: { nom: "Instagram", bg: "linear-gradient(150deg,#5b2a86,#c2185b 60%,#e0642f)", g: "heart" }, x: { nom: "X", bg: "#000", g: "bolt", border: 1 },
  spotify: { nom: "Spotify", bg: "#101010", g: "sound", c: "#1ed760", border: 1 }, whatsapp: { nom: "WhatsApp", bg: "linear-gradient(#35d36a,#14a84b)", g: "comment" },
};
function appIcon(id, size) {
  const a = APPS[id], s = size || 62;
  const e = h("div", { class: "ai", style: `width:${s}px;height:${s}px;border-radius:${Math.round(s * .24)}px;background:${a.bg || "#fff"};${a.border ? "box-shadow:inset 0 0 0 1px rgba(255,255,255,.18);" : ""}` });
  if (id === "calendrier") {
    const n = now(); const d = parseD(n.date);
    e.style.background = "#fff"; e.style.display = "flex"; e.style.flexDirection = "column"; e.style.justifyContent = "center";
    e.append(h("div", { style: `color:#ff3b30;font-size:${s * .17}px;font-weight:600;line-height:1` }, cap(JOURS[d.getUTCDay()])), h("div", { style: `color:#111;font-size:${s * .5}px;font-weight:300;line-height:1` }, d.getUTCDate()));
  } else {
    const g = h("span", { style: `display:grid;place-items:center;width:100%;height:100%;color:${a.c || "#fff"}`, svg: '<svg viewBox="0 0 24 24" style="width:56%;height:56%;fill:' + (id === "instagram" || id === "x" || id === "whatsapp" || id === "telephone" ? "currentColor" : "none") + ';stroke:currentColor;stroke-width:' + (id === "x" ? 0 : 1.8) + ';stroke-linecap:round;stroke-linejoin:round">' + P[a.g] + "</svg>" });
    e.append(g);
  }
  return e;
}
