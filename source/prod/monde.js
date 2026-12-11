/* ================= Le monde vivant (2.0, étape 2b) : les posts des autres =================
   Tiroir base_posts (Supabase, seul le compte de Lucas le lit). Chaque post a son heure dans la partie
   (« AAAA-MM-JJ HH:MM ») ; le téléphone ne le montre que quand l'horloge de la partie l'a atteinte.
   X : « Pour vous » garde les 3 derniers jours ; les plus vieux restent sur les profils.
   Instagram : le fil, du plus récent au plus ancien. */
const MONDE = { x: [], ig: [], tend: [], ok: false, at: 0, base: null };
const JOURS_FIL = 3;
const SON_COMPTE = window.TE4_SON_COMPTE = true;   /* 1.1 : seulement son compte (voir mondeSync ; apps2.js, les stories) */
const MOIS_C = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const kD = s => Number(String(s || "").replace(/[-: ]/g, "").slice(0, 12)) || 0;
const nowD = () => { const n = now(); return n.date + " " + n.heure; };
const demoD = t => t.d || (t.t && /^\d{1,2}:\d{2}$/.test(t.t) ? "2027-06-01 " + t.t.padStart(5, "0") : "2027-06-01 12:00");
function agoTxt(d) {
  const n = now(), a = parseD(d.slice(0, 10)), b = parseD(n.date);
  const mins = Math.round((b - a) / 60000) + (Number(n.heure.slice(0, 2)) * 60 + Number(n.heure.slice(3))) - (Number(d.slice(11, 13)) * 60 + Number(d.slice(14, 16)));
  if (mins < 1) return "maintenant";
  if (mins < 60) return mins + " min";
  if (mins < 1440) return Math.floor(mins / 60) + " h";
  if (mins < 7 * 1440) return Math.floor(mins / 1440) + " j";
  return Number(d.slice(8, 10)) + " " + MOIS_C[Number(d.slice(5, 7)) - 1];
}
/* l'heure relative d'un post X : son heure complète, ou l'heure seule des posts de la démo (1er juin) */
function xAgo(x) { return agoTxt(/^\d{4}-/.test(String(x)) ? x : demoD({ t: x })); }

const fmtN = v => typeof v !== "number" ? String(v == null || v === "" ? 0 : v) : v >= 1e6 ? (v / 1e6).toFixed(1).replace(".", ",").replace(",0", "") + " M" : v >= 1e4 ? Math.round(v / 1e3) + " k" : v >= 1e3 ? (v / 1e3).toFixed(1).replace(".", ",").replace(",0", "") + " k" : String(v);
const toX = p => ({ nom: p.nom || p.compte, h: p.compte, t: p.quand.slice(11, 16), d: p.quand, txt: p.texte, v: !!p.verifie, cat: p.sujet,
  n: [fmtN(p.stats && p.stats.rep), fmtN(p.stats && p.stats.rt), fmtN(p.stats && p.stats.lk), fmtN(p.stats && p.stats.vues)],
  reps: (p.reponses || []).map(r => [r[0], r[1], r[3] || 0, fmtN(r[2] || 0)]), media: p.media || null, monde: 1, id0: p.id });
const toIg = p => ({ u: p.compte, v: p.verifie ? 1 : 0, d: p.quand, t: "", img: p.image || { k: "photo", d: (p.texte || "").slice(0, 60), bg: "#2a2f45" },
  lk: fmtN(p.stats && p.stats.lk), cap: p.texte || "", com: fmtN((p.stats && p.stats.com) || (p.reponses || []).length),
  comments: (p.reponses || []).map(r => [r[0], r[1], r[2] || 0, r[3] || 0]), collab: (p.media && p.media.collab) || null, reel: p.media && p.media.reel ? 1 : 0, monde: 1 });

async function mondeCharge() {
  if (typeof Carnet === "undefined" || !Carnet.isReady()) return;
  const n = now(), de = addDays(n.date, -21), a = addDays(n.date, 8);
  try {
    const out = [];
    for (let i = 0; ; i += 1000) {
      const { data, error } = await Carnet.client().from("base_posts").select("*").gte("quand", de).lte("quand", a + " 23:59").order("quand").range(i, i + 999);
      if (error) throw error;
      out.push(...data); if (data.length < 1000) break;
    }
    MONDE.x = out.filter(p => p.plateforme === "x").map(toX);
    MONDE.ig = out.filter(p => p.plateforme === "ig").map(toIg);
    MONDE.tend = out.filter(p => p.plateforme === "tendance");
    const { data: fa } = await Carnet.client().from("base_fiches").select("data").eq("id", "abonnes").maybeSingle();
    MONDE.ab = (fa && fa.data) || null;
    /* les comptes Instagram que Lucas suit vraiment (base_comptes, suivi) : ses « suivi(e)s » (voir prod_after.js) */
    if (!window.__IGSUIVI) {
      const { data: sv } = await Carnet.client().from("base_comptes").select("handle").eq("plateforme", "instagram").eq("suivi", true).limit(2000);
      if (sv) window.__IGSUIVI = new Set(sv.map(r => String(r.handle || "").replace(/^@/, "").toLowerCase()).filter(Boolean));
    }
    MONDE.ok = true; MONDE.at = Date.now(); MONDE.win = [de, a];
    refresh();
  } catch (e) { console.error("monde", e); }
}

/* même sans rien toucher, les posts que le serveur vient d'écrire arrivent : une relecture par minute quand l'écran est allumé */
setInterval(() => { try { if (document.visibilityState === "visible" && MONDE.ok && Date.now() - MONDE.at > 60000) mondeCharge(); } catch (e) {} }, 30000);

/* ce que le narrateur écrit pendant le jeu : collection « monde » du carnet (ecrireCarnet, type « monde »).
   Un post : { plateforme: "x" | "ig" | "tendance", compte, nom, verifie, texte, date, heure, sujet, stats, image, media }.
   Une réponse : la même chose avec reponse_a = la clé de ce à quoi on répond :
   « me|<id> » (ton tweet, ta réponse ou ton post Insta), « c|<id> » (ton commentaire Insta), ou la clé d'un post des autres. */
S.dbMonde = [];
const mQuand = m => (m.date || "") + " " + (m.heure || "00:00");
const mVis = m => kD(mQuand(m)) <= kD(nowD());
function mondeReplies(key) {
  return S.dbMonde.filter(m => m.reponse_a === key && mVis(m)).sort((a, b) => kD(mQuand(a)) - kD(mQuand(b)))
    .map(m => Object.assign(toX({ compte: m.compte, nom: m.nom, verifie: m.verifie, quand: mQuand(m), texte: m.texte, stats: m.stats || {}, reponses: [] }), { compte: m.compte, texte: m.texte, date: m.date, heure: m.heure }));
}
function mondeNotifs() {
  return S.dbMonde.filter(m => m.reponse_a && m.reponse_a.startsWith("me|") && (m.plateforme || "x") === "x" && mVis(m)).sort((a, b) => kD(mQuand(b)) - kD(mQuand(a)))
    .map(m => {
      const t = S.dbTweets.find(x => x.id === m.reponse_a.slice(3));
      const base = { h: m.compte, txt: m.texte, d: mQuand(m) };
      if (!t || !t.replyTo) return Object.assign(base, { own: m.reponse_a.slice(3) });
      return t.replyTo.startsWith("me|") ? Object.assign(base, { own: t.replyTo.slice(3) }) : Object.assign(base, { k: t.replyTo });
    });
}
/* les commentaires des autres sur tes posts Insta (le narrateur, et le serveur depuis la 2.1), et les likes qui montent :
   environ 3,5 à 8 % de tes abonnés, surtout dans les premières heures, puis un peu pendant une semaine (fixe pour un post) */
const hNum = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h / 4294967296; };
function igLikesMoi(p) {
  const dt = tMin(nowD()) - tMin(p.d || "");
  if (!(dt > 0)) return 0;
  const ab = abonnesN("ig", MONDE.base && MONDE.base.igAb) || parseAb(D.ig.me.abonnes) || 1000000;
  const taux = 0.035 + hNum(p.key) * 0.045, courbe = (1 - Math.exp(-dt / 160)) * 0.9 + Math.min(0.1, 0.1 * dt / 10080);
  return Math.round(ab * taux * courbe);
}
(function () {
  const mp0 = myPosts;
  myPosts = function () {
    return mp0().map(p => {
      const coms = mondeReplies(p.key).map(r => [r.compte, r.texte, 0]), lk = igLikesMoi(p);
      return Object.assign(p, { comments: coms, lk: fmtN(lk), com: fmtN(Math.max(coms.length, Math.round(lk * (0.007 + hNum(p.key + "c") * 0.006)))) });
    });
  };
})();
/* les demandes en DM cachées (« et N autres ») : le serveur en ajoute après tes matchs et un peu chaque jour */
function igDemandesEnPlus() { return S.dbMonde.filter(m => m.plateforme === "demandes" && mVis(m)).reduce((s, m) => s + (Number(String(m.texte || "").replace(/[^\d]/g, "")) || 0), 0); }
/* ton compte X anonyme : un petit compte ; quelques likes qui arrivent dans les heures qui suivent (plus si tu réponds à un gros compte) */
function xMoiStats(t) {
  const d = t.date && t.heure ? t.date + " " + String(t.heure).padStart(5, "0") : null, dt = d ? tMin(nowD()) - tMin(d) : 0;
  if (!(dt > 0)) return ["0", "0", "0", "1"];
  const k = t.id || t.texte || "", gros = t.replyTo && !String(t.replyTo).startsWith("me|") ? 1 : 0;
  const max = Math.floor(hNum(k) * 6) + gros * Math.floor(hNum(k + "g") * 25), c = 1 - Math.exp(-dt / 90);
  const lk = Math.round(max * c), rt = Math.round(lk * hNum(k + "r") * 0.3), vu = Math.round((12 + hNum(k + "v") * 140 + lk * 40) * Math.min(1, 0.2 + c));
  return ["0", String(rt), String(lk), String(vu)];
}

/* les abonnés de Lucas. La courbe : fiche « abonnes » de base_fiches, écrite par Claude à chaque point d'étape
   (data = { ig: [["AAAA-MM-JJ HH:MM", n], …], x: [...] }). Les pics : le narrateur écrit un élément « monde »
   de plateforme « abonnes » (sujet = ig ou x, texte = le gain), qui arrive sur trois jours, surtout au début. */
const tMin = d => Math.round(parseD(d.slice(0, 10)) / 60000) + Number(d.slice(11, 13) || 0) * 60 + Number(d.slice(14, 16) || 0);
const parseAb = v => { const m = String(v || "").replace(/\s/g, "").match(/^([\d.,]+)([kKM]?)$/); if (!m) return null; const n = Number(m[1].replace(",", ".")); return Math.round(n * (m[2] === "M" ? 1e6 : m[2] ? 1e3 : 1)); };
const fmtAb = n => n >= 1e6 ? (Math.floor(n / 1e5) / 10).toFixed(1).replace(".", ",").replace(",0", "") + " M" : n >= 1e4 ? (Math.floor(n / 100) / 10).toFixed(1).replace(".", ",").replace(",0", "") + " k" : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
function abonnesN(net, depart) {
  const t = tMin(nowD()), c = MONDE.ab && Array.isArray(MONDE.ab[net]) ? MONDE.ab[net].filter(p => p && p[0]).sort((a, b) => kD(a[0]) - kD(b[0])) : [];
  const pics = S.dbMonde.filter(m => m.plateforme === "abonnes" && String(m.sujet || "ig").toLowerCase() === net);
  if (!c.length && !pics.length) return null;
  let v = parseAb(depart) || 0;
  if (c.length) {
    const ts = c.map(p => tMin(p[0]));
    if (t <= ts[0]) v = c[0][1];
    else if (t >= ts[ts.length - 1]) { const n = c.length, pente = n > 1 ? (c[n - 1][1] - c[n - 2][1]) / Math.max(1, ts[n - 1] - ts[n - 2]) : 0; v = c[n - 1][1] + pente * Math.min(t - ts[n - 1], 14 * 1440); }
    else { let i = 0; while (ts[i + 1] < t) i++; v = c[i][1] + (c[i + 1][1] - c[i][1]) * (t - ts[i]) / (ts[i + 1] - ts[i]); }
  }
  for (const m of pics) {
    const dt = t - tMin(mQuand(m)), gain = Number(String(m.texte || "").replace(/[^\d-]/g, "")) || 0;
    if (dt > 0) v += gain * (dt >= 4320 ? 1 : 1 - Math.pow(1 - dt / 4320, 2));
  }
  return Math.max(0, Math.round(v));
}

/* avant chaque affichage : on pose dans les fils ce que l'horloge de la partie permet de voir */
function mondeSync() {
  if (!MONDE.base) MONDE.base = { feed: D.x.feed.slice(), reserve: D.x.reserve.slice(), news: D.x.news.slice(), ig: D.ig.feed.slice(), trends: D.x.trends.slice(), igAb: D.ig.me.abonnes, xAb: D.x.me.abonnes };
  const B = MONDE.base, k = kD(nowD()), k3 = kD(addDays(now().date, -JOURS_FIL) + " " + now().heure);
  const nar = S.dbMonde.filter(m => !m.reponse_a).map(m => ({ id: "nar-" + m.id, plateforme: m.plateforme || "x", quand: mQuand(m), compte: m.compte, nom: m.nom, verifie: m.verifie, sujet: m.sujet, texte: m.texte, stats: m.stats || {}, reponses: m.reponses || [], image: m.image, media: m.media }));
  const narX = nar.filter(p => p.plateforme === "x").map(toX), narIg = nar.filter(p => p.plateforme === "ig").map(toIg);
  const vis = t => kD(t.d || demoD(t)) <= k;
  const xs = MONDE.x.concat(narX).filter(vis).concat(B.feed.filter(vis), B.reserve.filter(vis));
  xs.sort((a, b) => kD(b.d || demoD(b)) - kD(a.d || demoD(a)));
  xs.forEach(t => { const rp = S.dbMonde.filter(m => m.reponse_a === xkey(t) && mVis(m)).sort((a, b) => kD(mQuand(a)) - kD(mQuand(b))); t.reps = (t.reps0 || (t.reps0 = t.reps || [])).concat(rp.map(m => [m.compte, m.texte, 0, fmtN((m.stats && m.stats.lk) || 0)])); });
  D.x.feed = xs.filter(t => kD(t.d || demoD(t)) >= k3);
  D.x.reserve = [];
  MONDE.vieux = xs.filter(t => kD(t.d || demoD(t)) < k3);
  const igs = MONDE.ig.concat(narIg).filter(p => kD(p.d) <= k).concat(B.ig.filter(p => kD(p.d) <= k));
  igs.sort((a, b) => kD(b.d) - kD(a.d));
  igs.forEach(p => { if (p.d) p.t = agoTxt(p.d); });
  D.ig.feed = igs;
  const ai = abonnesN("ig", B.igAb), ax = abonnesN("x", B.xAb);
  D.ig.me.abonnes = ai == null ? B.igAb : fmtAb(ai);
  D.x.me.abonnes = ax == null ? B.xAb : fmtAb(ax);
  /* les tendances : celles des dernières 24 heures de la partie (48 h s'il y en a moins de 6 ; base et narrateur), sinon celles de la démo */
  const k1 = kD(addDays(now().date, -1) + " " + now().heure);
  const trAll = MONDE.tend.concat(nar.filter(p => p.plateforme === "tendance")), k2 = kD(addDays(now().date, -2) + " " + now().heure);
  /* une tendance n'apparaît qu'avec ses posts : si des posts en parlent mais qu'aucun n'est encore visible, elle attend le premier
     (6 déc. 2026, retour de Lucas : « Spurs » en tendance à 8h, ses posts à 19h45) */
  const tousX = MONDE.x.concat(narX), nrm = trNorm;
  const prete = p => { const w = nrm(p.texte).split(/\s+/).filter(Boolean); if (!w.length) return true; const lies = tousX.filter(t => { const z = t._n || (t._n = nrm(t.nom + " " + t.h + " " + t.txt)); return w.every(x => z.includes(x)); }); return !lies.length || lies.some(t => kD(t.d) <= k); };
  let trW = trAll.filter(p => kD(p.quand) <= k && kD(p.quand) >= k1 && prete(p));
  if (trW.length < 6) trW = trAll.filter(p => kD(p.quand) <= k && kD(p.quand) >= k2 && prete(p)); /* trop peu sur 24 h : on prend 48 h */
  const tr = trW.sort((a, b) => ((b.stats && b.stats.posts) || 0) - ((a.stats && a.stats.posts) || 0));
  D.x.trends = tr.length ? tr.map(p => [p.texte, (p.sujet || "Sport") + " · Tendance", (p.stats && p.stats.posts_txt) || fmtN((p.stats && p.stats.posts) || 0)]) : B.trends;
  /* 1.1 (11 déc. 2026, choix de Lucas) : X et Instagram ne montrent que son compte (ses posts, leurs chiffres, les réponses
     dessous, ses DM). Le fil du monde se lit dans le récit, où le narrateur l'écrit ; plus rien du monde dans les fils du téléphone. */
  if (SON_COMPTE) { D.x.feed = []; D.x.reserve = []; D.x.news = []; D.x.trends = []; MONDE.vieux = []; D.ig.feed = []; }
  /* le monde réagit tout seul pendant la partie (2.1) : le serveur écrit des posts à chaque réponse du narrateur ; on relit le tiroir
     toutes les minutes (et tout de suite si la fenêtre de dates ne couvre plus le jour de la partie) */
  if (MONDE.ok && MONDE.win && (((now().date < addDays(MONDE.win[0], 7) || now().date > addDays(MONDE.win[1], -2)) && Date.now() - MONDE.at > 20000) || Date.now() - MONDE.at > 60000)) mondeCharge();
}
/* pour comparer des textes : sans accents, sans #, en minuscules */
function trNorm(x) { return String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/#/g, ""); }
/* les profils et la recherche voient aussi les posts sortis de « Pour vous » */
function xAll() { return D.x.feed.concat(MONDE.vieux || [], D.x.news); }

(function () {
  const r0 = render;
  render = function (opts) { try { mondeSync(); } catch (e) { console.error(e); } return r0(opts); };
  const start = () => { if (typeof Carnet !== "undefined" && Carnet.isReady()) mondeCharge(); else setTimeout(start, 800); };
  Carnet.dbP.then(db => db.collection("monde").onSnapshot(q => { S.dbMonde = q.docs.map(d => Object.assign({}, d.data(), { id: d.id })); refresh(); }, () => {}));
  start();
  setInterval(() => { if (document.visibilityState === "visible") mondeCharge(); }, 5 * 60 * 1000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && Date.now() - MONDE.at > 60000) mondeCharge(); });
})();
