// TE4 2.1 — le monde qui réagit (B) : les posts après un match, leurs réponses, les tendances.
// Qui poste dépend de l'importance du match (le joueur, sa compagne, les grands matchs, les autres) ; la langue suit le compte ;
// les phrases, les comptes et les pseudos viennent de la banque privée. Les avis sur le joueur suivent le dosage de la source
// (LES MATCHS ET LES MÉDIAS § 3 bis), donné par la banque (divers.popularite).
const J = globalThis.__TE4J;

J.MM = {
  nombre: { L: [12, 18], E: [6, 10], G: [4, 7], g: [3, 5], o: [1, 2], p: [0, 1] },
  minimum: { L: 8, E: 5, G: 2 },
  angles: {
    L: ["officiel:x", "officiel:ig", "circuit:x", "media:v", "diffuseur:x", "media:en", "stats:x", "fan_v:x", "neutre:x", "media:p", "fan_p:x", "humour:x", "fan_v:ig", "rageux:x", "neutre:x", "fan_v:x", "stats:x", "media:es", "media:it", "circuit:ig"],
    E: ["officiel:x", "circuit:x", "media:en", "fan_v:x", "fan_p:x", "stats:x", "neutre:x", "media:v", "humour:x", "officiel:ig", "media:p"],
    G: ["officiel:x", "circuit:x", "media:v", "fan_v:x", "stats:x", "neutre:x", "media:p", "officiel:ig", "fan_p:x"],
    g: ["circuit:x", "officiel:x", "media:v", "fan_v:x", "stats:x"],
    o: ["circuit:x", "fan_v:x"],
    p: ["fan_v:x"]
  },
  delai: { officiel: [1, 6], circuit: [3, 14], diffuseur: [18, 55], media: [8, 45], stats: [10, 70], fan_v: [1, 30], fan_p: [2, 40], neutre: [12, 120], humour: [15, 90], rageux: [5, 70] },
  taille: { 1: [20, 300], 2: [300, 3000], 3: [2000, 20000], 4: [10000, 80000], 5: [40000, 400000] },
  facteur: { L: 2.4, E: 1.5, G: 1.2, g: 0.8, o: 0.45, p: 0.3 },
  tendance: { L: [90000, 320000], E: [30000, 120000], G: [12000, 60000] },
  asiatiques: ["Chine", "Taipei chinois", "Corée du Sud", "Hong-Kong", "CHN", "TPE", "KOR"],
  particules: ["de", "da", "di", "del", "van", "von", "der", "le", "la", "du", "dos"]
};

J.mCourt = function (nom, pays, B) {
  const o = B.divers && B.divers.nomsCourts && B.divers.nomsCourts[nom];
  if (o) return o;
  const w = String(nom || "").trim().split(/\s+/);
  if (w.length < 2) return nom;
  if (J.MM.asiatiques.includes(pays)) return w[0];
  let i = w.length - 1;
  while (i > 1 && J.MM.particules.includes(w[i - 1].toLowerCase())) i--;
  return w.slice(i).join(" ");
};
J.mEntre = (r, a, b) => a + Math.floor(r.random() * (b - a + 1));
J.mArrondi = n => n >= 1e5 ? Math.round(n / 1000) * 1000 : n >= 1e4 ? Math.round(n / 100) * 100 : n >= 1000 ? Math.round(n / 10) * 10 : Math.round(n);

// ce qu'on sait d'un match fini : les trous des phrases (par langue) et les situations
J.mFaits = function (ev, ctx, B, N) {
  const m = ev.m, V = m.vainqueur, P = V === m.a ? m.b : m.a;
  const jo = n => (ctx.joueurs || []).find(j => j.nom === n && (!j.circuit || j.circuit === m.circuit)) || (ctx.joueurs || []).find(j => j.nom === n) || {};
  const rg = n => { const x = (ctx.rangs || []).find(r => r.nom === n && r.circuit === m.circuit); return x ? x.rang : null; };
  const jV = jo(V), jP = jo(P), rV = rg(V), rP = rg(P);
  const sets = J.mSets(m.score), ab = /ab|ret|abandon|w\.?o|forfait/i.test(String(m.score || ""));
  const perdus = sets.filter(s => s[0] < s[1]).length, gagnes = sets.filter(s => s[0] > s[1]).length;
  const jeuxP = sets.reduce((s, x) => s + x[1], 0);
  const cat = String(m.categorie || ""), nomT = String(m.tournoi || "");
  const gs = /grand chelem/i.test(cat), m1000 = /1000|masters/i.test(cat) && !gs;
  const h = (ctx.h2h || []).find(x => J.mPair(x.a, x.b) === J.mPair(V, P));
  const hV = h ? (h.a === V ? +h.va : +h.vb) : 1, hP = h ? (h.a === V ? +h.vb : +h.va) : 0;
  const parc = (ctx.parcours || []).filter(x => x.tournoi_id === m.tournoi_id && x.vainqueur === V && String(x.date) <= String(m.date));
  const setsTour = parc.reduce((s, x) => s + J.mSets(x.score).filter(z => z[0] < z[1]).length, 0);
  const st = m.stats || {}, duree = st.duree || (ev.fin - ev.deb) || J.mDuree(m.score, m.circuit);
  const L = N.lucas, C = N.compagne;
  const sit = {
    lucas: V === L || P === L, lucasV: V === L, lucasP: P === L, compagne: !!C && (V === C || P === C), compagneV: V === C, compagneP: P === C,
    atp: m.circuit === "ATP", wta: m.circuit === "WTA", gs, m1000, petit: /challenger|itf|250/i.test(cat),
    titre: m.tour === "F", finale: m.tour === "F", demi: m.tour === "SF", quart: m.tour === "QF", huitieme: m.tour === "8e" || m.tour === "T4", tot: /^(Q\d|T1|T2|T3)$/.test(m.tour),
    qualifs: /^Q\d$/.test(m.tour), abandon: ab, sec: !ab && perdus === 0, bataille: !ab && perdus > 0 && perdus === gagnes - 1, remontee: !ab && sets.length > 1 && sets[0][0] < sets[0][1],
    tb: sets.some(s => (s[0] === 7 && s[1] === 6) || (s[0] === 6 && s[1] === 7)), bagel: sets.some(s => s[0] === 6 && s[1] === 0), double_bagel: sets.filter(s => s[0] === 6 && s[1] === 0).length >= 2,
    domination: !ab && perdus === 0 && jeuxP <= (sets.length >= 3 && m.circuit === "ATP" && gs ? 9 : 5), cinq: sets.length === 5, troisSets: sets.length === 3 && !gs,
    surprise: rV != null && rP != null && rV - rP >= 25 && rP <= 30, grosse_surprise: rV != null && rP != null && rP <= 10 && rV >= 40,
    top10V: rV != null && rV <= 10, top10P: rP != null && rP <= 10, n1P: rP === 1, n1V: rV === 1,
    premier_face: (V === N.lucas || P === N.lucas) && hV + hP === 1, domine_h2h: (V === N.lucas || P === N.lucas) && hV >= 4 && hP <= 1,
    revanche: (V === N.lucas || P === N.lucas) && hP > hV - 1 && hP >= 2,
    sans_set: parc.length >= 3 && setsTour === 0 && perdus === 0, long: duree >= (m.circuit === "ATP" && gs ? 240 : 165), express: duree <= 70
  };
  sit.lucas_gagne = sit.lucasV; sit.lucas_perd = sit.lucasP; sit.autre = !sit.lucas && !sit.compagne;
  const tier = sit.lucas ? "L" : sit.compagne ? "E" : (gs && (sit.quart || sit.demi || sit.finale)) || (sit.finale && (m1000 || /500/.test(cat))) ? "G"
    : gs || (m1000 && !sit.qualifs) || (sit.top10V || sit.top10P) && !sit.petit ? "g" : /challenger|itf/i.test(cat) || sit.qualifs ? "p" : "o";
  const paysV = jV.pays || "", paysP = jP.pays || "";
  const T = Object.entries(B.tournois || {}).find(([k]) => J.mSlug(nomT).includes(k)) || [null, {}];
  const infoT = T[1] || {};
  const dr = p => ((B.pays || {})[p] || {}).drapeau || "";
  const v = lang => {
    const tours = (B.tours || {})[lang] || (B.tours || {}).en || {};
    // le tour d'après : le 1er tour d'un tableau de 32 mène aux 8es, le 2e d'un tableau de 64, le 3e d'un tableau de 128
    const t8 = (m.taille && m.taille <= 32 && m.tour === "T1") || (m.taille && m.taille > 32 && m.taille <= 64 && m.tour === "T2") ? "T3" : m.tour;
    const suiv = (tours.suivant || {})[t8], nomTl = (infoT.noms && (infoT.noms[lang] || infoT.noms.en)) || nomT;
    const dh = Math.floor(duree / 60), dm = duree % 60;
    return {
      V, P, Vn: J.mCourt(V, paysV, B), Pn: J.mCourt(P, paysP, B), score: sets.map(s => s[0] + "-" + s[1] + (s[2] != null ? "(" + s[2] + ")" : "")).join(lang === "en" ? ", " : " ") || m.score,
      tour: (tours.noms || {})[m.tour] || m.tour, tourCourt: (tours.courts || {})[m.tour] || m.tour, next: m.tour === "F" ? null : suiv || (tours.suivantDefaut || null),
      tournoi: nomTl, tag: infoT.tag || nomT.replace(/[^A-Za-z0-9]/g, ""), duree: lang === "en" ? dh + "h " + String(dm).padStart(2, "0") + "m" : dh + "h" + String(dm).padStart(2, "0"),
      jeux: jeuxP, rangV: rV, rangP: rP, h2hV: hV, h2hP: hP, h2h: hV + "-" + hP, drapV: dr(paysV), drapP: dr(paysP), court: ev.court || "",
      L, Ln: L ? J.mCourt(L, "", B) : null, Lp: L ? String(L).split(/\s+/)[0] : null,
      C, Cn: C ? J.mCourt(C, "", B) : null, Cp: N.compagneCourt || (C ? String(C).split(/\s+/)[0] : null), annee: String(m.date).slice(0, 4), nbSets: sets.length
    };
  };
  return { m, V, P, jV, jP, paysV, paysP, rV, rP, sit, tier, v, infoT, sets, duree };
};

// un compte de fan (de la banque s'il existe, sinon fabriqué, toujours le même pour un joueur et une langue)
J.mFanCompte = function (joueur, pays, lang, B, idx) {
  const fx = ((B.comptes || {}).fans || {})[joueur];
  if (fx && fx.length) { const ok = fx.filter(f => !f.lang || f.lang === lang); const l = ok.length ? ok : fx; return l[idx % l.length]; }
  const r = J.rnd("fan|" + joueur + "|" + lang + "|" + idx), mot = ((B.pseudos || {}).fans || ["{Sn}Nation", "Team{Sn}", "{Sn}Army", "{Sn}Fans", "{Sn}Daily"]);
  const sn = J.mCourt(joueur, pays, B).replace(/[^A-Za-zÀ-ÿ]/g, "");
  const h = J.mRemplir(r.choice(mot), { Sn: sn, Pr: String(joueur).split(/\s+/)[0].replace(/[^A-Za-zÀ-ÿ]/g, ""), n: String(r.randrange(1, 99)) }) || (sn + "Fans");
  return { compte: h.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9_]/g, "").slice(0, 15), nom: h.replace(/_/g, " "), verifie: false, taille: 2 };
};
// un pseudo de réponse, dans la langue ; jamais deux fois sous le même post
J.mPseudo = function (lang, r, B, pris, F) {
  const P = (B.pseudos || {})[lang] || (B.pseudos || {}).en;
  if (!P) return "fan" + r.randrange(100, 9999);
  for (let i = 0; i < 8; i++) {
    const motif = r.choice(P.motifs || ["{pr}{n}"]);
    const s = J.mRemplir(motif, { pr: r.choice(P.prenoms || ["alex"]), mo: r.choice(P.mots || ["tennis"]), n: String(r.random() < 0.5 ? r.randrange(1, 99) : r.randrange(1985, 2010)),
      Vn: F ? F.v(lang).Vn.replace(/[^A-Za-z]/g, "") : "tennis", Pn: F ? F.v(lang).Pn.replace(/[^A-Za-z]/g, "") : "tennis" });
    const p = s && s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9_.]/g, "").slice(0, 15);
    if (p && !pris.has(p.toLowerCase())) { pris.add(p.toLowerCase()); return p; }
  }
  return "user" + r.randrange(1000, 99999);
};
// les crochets [[a|b|c]] d'une phrase : une des variantes
J.mVariantes = (t, r) => String(t).replace(/\[\[([^\]]+)\]\]/g, (_, x) => { const o = x.split("|"); return o[r.randbelow(o.length)]; });

// qui répond : le dosage du joueur (la popularité par public) ou celui d'un match ordinaire
J.mRoles = function (F, lang, B, r) {
  const s = F.sit, pop = ((B.divers || {}).popularite || {});
  if (s.lucas) {
    const aime = (pop[lang] != null ? pop[lang] : pop.defaut != null ? pop.defaut : 60) / 100, x = r.random();
    if (x < 0.12) return s.lucasV ? "fan_p" : "fan_v";                      // les fans de l'adversaire
    const y = r.random();
    if (y < aime) return s.lucasV ? (r.random() < 0.75 ? "fan_v" : "neutre") : (r.random() < 0.75 ? "fan_p" : "respect");
    const reste = (y - aime) / (1 - aime);                                   // les autres : 22 respect, 13 n'aiment pas, 5 détestent (sur 40)
    return reste < 0.55 ? "respect" : reste < 0.875 ? "sceptique" : "rageux";
  }
  if (s.compagne) {
    const x = r.random();
    if (s.compagneP && x < 0.04) return "protecteur";
    return x < 0.42 ? (s.compagneV ? "fan_v" : "fan_p") : x < 0.6 ? (s.compagneV ? "fan_p" : "fan_v") : x < 0.8 ? "neutre" : x < 0.9 ? "humour" : x < 0.96 ? "sceptique" : "rageux";
  }
  const x = r.random();
  return x < 0.3 ? "fan_v" : x < 0.5 ? "fan_p" : x < 0.75 ? "neutre" : x < 0.85 ? "humour" : x < 0.9 ? "stat" : x < 0.97 ? "sceptique" : "rageux";
};
J.mLangueReponse = function (F, postLang, r, B) {
  // à peu près moitié anglais, un tiers français, le reste espagnol, italien, allemand (Lucas, 7 déc. 2026) ; la langue du post
  // d'abord, celle des pays des joueurs ensuite
  const x = r.random(), lp = p => ((B.pays || {})[p] || {}).lang || "en";
  if (x < 0.36) return postLang;
  if (x < 0.63) return "fr";
  if (x < 0.71) return lp(F.paysV);
  if (x < 0.78) return lp(F.paysP);
  if (x < 0.87) return "en";
  return r.choice(["es", "it", "de"]);
};
J.mReponses = function (F0, post, lang, nb, B, E, date, r, pris) {
  // sous un débat, on répond à la question ; ailleurs, au résultat
  const F = Object.assign({}, F0, { sit: Object.assign({}, F0.sit, { debat: post.type === "debat" }) });
  const out = [], lk = post.stats.lk || 100, ex = new Set();
  let top = Math.max(2, Math.round(lk * (0.003 + r.random() * 0.027)));
  for (let i = 0; i < nb; i++) {
    const role = J.mRoles(F, lang, B, r), lr = J.mLangueReponse(F, lang, r, B), vals = F.v(lr);
    const filtre = q => q.role === role && q.lang === lr && J.mCond(q, F.sit);
    // une réponse qui se remarque ne revient pas avant trois jours : sinon une autre langue, sinon une phrase banale, sinon rien
    const c = J.mChoisir(B.parRole[role], r, filtre, E, date, vals, ex, { strict: true })
      || (role !== "neutre" && role !== "fan_v" ? J.mChoisir(B.parRole[F.sit.lucasP ? "fan_p" : "fan_v"], r, q => q.lang === lr && J.mCond(q, F.sit) && q.g, E, date, vals, ex, { strict: true }) : null)
      || J.mChoisir(B.parRole[role], r, q => q.role === role && q.lang === "en" && J.mCond(q, F.sit), E, date, F.v("en"), ex, { strict: true });
    if (!c) continue;
    out.push([J.mPseudo(lr, r, B, pris, F), J.mVariantes(c.txt, r), J.mArrondi(top), 0, role]);
    top = Math.max(0, Math.round(top * (0.3 + r.random() * 0.5)));
  }
  // un ou deux fils : quelqu'un répond à un sceptique ou à un rageux
  const cibles = out.filter(x => x[4] === "sceptique" || x[4] === "rageux");
  for (const c of cibles.slice(0, out.length >= 6 ? 2 : 1)) {
    if (r.random() > 0.65) continue;
    const lr = r.random() < 0.7 ? lang : "en", vals = Object.assign({}, F.v(lr), { cible: c[0] });
    const q = J.mChoisir(B.parRole.retour, r, x => x.lang === lr && J.mCond(x, F.sit), E, date, vals, ex);
    if (!q) continue;
    const i = out.indexOf(c);
    out.splice(i + 1, 0, [J.mPseudo(lr, r, B, pris, F), "@" + c[0] + " " + J.mVariantes(q.txt, r), Math.round(c[2] * (0.4 + r.random())), 1, "retour"]);
  }
  return out.map(x => x.slice(0, 4));
};

J.mStats = function (taille, F, plat, r, angle) {
  const [a, b] = J.MM.taille[Math.max(1, Math.min(5, taille || 2))], f = J.MM.facteur[F.tier] || 1;
  const lk = Math.round((a + r.random() * (b - a)) * f * (plat === "ig" ? 3 : 1));
  if (plat === "ig") return { lk: J.mArrondi(lk), com: J.mArrondi(lk * (0.005 + r.random() * 0.015)) };
  // les vues : environ 48 fois les likes en médiane (l'étude des vrais comptes), un peu plus pour les officiels et les médias
  const vu = angle === "media" || angle === "officiel" || angle === "circuit" || angle === "diffuseur" ? 40 + r.random() * 60 : 25 + r.random() * 40;
  return { lk: J.mArrondi(lk), rt: J.mArrondi(lk * 0.12 * (0.6 + r.random() * 0.8)), rep: J.mArrondi(lk * 0.06 * (0.5 + r.random())), vues: J.mArrondi(lk * vu) };
};

// le compte d'un angle (« media:v » : un média du pays du vainqueur…)
J.mCompte = function (angle, cote, plat, F, B, r, idx) {
  const C = B.comptes || {}, lp = p => ((B.pays || {})[p] || {}).lang || "en";
  if (angle === "officiel") {
    const o = (C.officiel || []).find(x => J.mSlug(F.m.tournoi).includes(x.cle));
    const c = o && o[plat];
    if (c) return Object.assign({ lang: o.lang || "en", taille: 5 }, c);
    angle = "circuit";
  }
  if (angle === "circuit") { const c = ((C.circuit || {})[F.m.circuit] || {})[plat]; return c ? Object.assign({ lang: "en", taille: 5 }, c) : null; }
  if (angle === "fan_v" || angle === "fan_p") {
    const j = angle === "fan_v" ? F.V : F.P, pays = angle === "fan_v" ? F.paysV : F.paysP;
    const lang = r.random() < 0.55 ? "en" : lp(pays), f = J.mFanCompte(j, pays, lang, B, idx);
    return Object.assign({ lang, taille: 2 }, f, { lang: f.lang || lang });
  }
  let lang = "en";
  if (angle === "media") lang = cote === "v" ? lp(F.paysV) : cote === "p" ? lp(F.paysP) : cote || "en";
  else lang = r.random() < 0.5 ? "en" : r.random() < 0.65 ? "fr" : r.choice(["es", "it", "de"]);
  const liste = ((C[angle] || {})[lang] || []).filter(c => !c.plat || c.plat.includes(plat));
  const l2 = liste.length ? liste : ((C[angle] || {}).en || []).filter(c => !c.plat || c.plat.includes(plat));
  if (!l2.length) return null;
  const c = l2[r.randbelow(l2.length)];
  return Object.assign({ lang: liste.length ? lang : "en", taille: 3 }, c);
};

J.mMatch = function (ev, ctx, B, E, N, W) {
  const F = J.mFaits(ev, ctx, B, N), tier = F.tier, base = "ma-" + J.sha256(ev.cle).slice(0, 12);
  const r = J.rnd("monde|" + ev.cle);
  const [n0, n1] = J.MM.nombre[tier] || [0, 1];
  let n = J.mEntre(r, n0, n1);
  // le plafond du jour : 60 posts de tennis un jour où le joueur joue, 25 sinon (les tendances à part)
  const jour = J.mQuand(ev.fin).slice(0, 10);
  const joue = (ctx.matchs || []).some(m => String(m.date) === jour && (m.a === N.lucas || m.b === N.lucas))
    || (ctx.fiches || []).some(f => f.type === "odj" && f.data && f.data.date === jour && JSON.stringify(f.data.matchs || []).includes(JSON.stringify(N.lucas || "\u0000")));
  const deja = (ctx.posts || []).filter(p => String(p.quand).slice(0, 10) === jour && p.plateforme !== "tendance" && (!p.sujet || /tennis/i.test(p.sujet))).length
    + W.posts.filter(p => p.quand.slice(0, 10) === jour && p.plateforme !== "tendance").length;
  // un grand jour : le joueur joue, ou un quart, une demie, une finale de Grand Chelem, ou une finale
  const grand = joue || (ctx.matchs || []).some(m => String(m.date) === jour && (/^F$/.test(m.tour) || (/grand chelem/i.test(String(m.categorie || "")) && /^(QF|SF)$/.test(m.tour))));
  n = Math.min(n, Math.max(0, (grand ? J.MONDE.max.lucas : J.MONDE.max.calme) - deja));
  n = Math.max(n, J.MM.minimum[tier] || 0);
  if (!n) return;
  const plan = (J.MM.angles[tier] || []).slice();
  // l'ordre : les premiers restent en tête (les officiels), la suite est un peu mélangée
  const tete = plan.slice(0, 3), reste = plan.slice(3);
  for (let i = reste.length - 1; i > 0; i--) { const j = r.randbelow(i + 1); [reste[i], reste[j]] = [reste[j], reste[i]]; }
  const angles = tete.concat(reste);
  const pris = new Set(), faits = [], exP = new Set(), comptesPris = new Set();
  let i = 0;
  for (const a of angles) {
    if (faits.length >= n) break;
    const [angle, x] = a.split(":"), plat = x === "ig" ? "ig" : "x";
    const cote = angle === "media" ? (a.endsWith(":v") ? "v" : a.endsWith(":p") ? "p" : x) : null;
    const compte = J.mCompte(angle, cote, plat === "ig" ? "ig" : "x", F, B, r, i++);
    if (!compte || comptesPris.has(plat + "|" + compte.compte)) continue;
    comptesPris.add(plat + "|" + compte.compte);
    const lang = compte.lang || "en", vals = F.v(lang);
    const filtre = p => p.lang === lang && (!p.plat || p.plat === plat) && J.mCond(p, F.sit) && (!p.tiers || p.tiers.includes(tier));
    let c = J.mChoisir(B.parAngle[angle], r, filtre, E, ev.date, vals, exP);
    if (!c && lang !== "en") c = J.mChoisir(B.parAngle[angle], r, p => p.lang === "en" && (!p.plat || p.plat === plat) && J.mCond(p, F.sit) && (!p.tiers || p.tiers.includes(tier)), E, ev.date, F.v("en"), exP);
    if (!c) continue;
    const [d0, d1] = J.MM.delai[angle] || [5, 60];
    const quand = J.mQuand(ev.fin + J.mEntre(r, d0, d1));
    const post = { id: base + "-" + faits.length, plateforme: plat, quand, compte: compte.compte, nom: compte.nom || compte.compte, verifie: !!compte.verifie,
      sujet: "tennis", type: c.p.type || (angle === "stats" ? "stat" : angle === "humour" ? "blague" : angle === "neutre" ? "debat" : angle.startsWith("fan") || angle === "rageux" ? "reaction" : "actu"),
      texte: J.mVariantes(c.txt, r), media: null, image: null, stats: J.mStats(compte.taille, F, plat, r, angle), reponses: [], tags: [c.p.id, "monde:" + ev.cle] };
    if (c.p.media === "vs") post.media = { type: "vs", a: vals.Vn, b: vals.Pn, fa: vals.drapV || "🎾", fb: vals.drapP || "🎾", ar: vals.score, mid: vals.tourCourt || "" };
    else if (c.p.media === "video") post.media = { type: "video", l: J.mRemplir(c.p.l || "{Vn} – {Pn} · Highlights", vals) || "Highlights", d: Math.floor(1 + r.random() * 4) + ":" + String(r.randrange(10, 59)) };
    else if (c.p.media === "meme1") post.media = { type: "meme1", l: c.p.l || "😭" };
    if (plat === "ig") post.image = { k: "photo", d: J.mRemplir(c.p.img || "{V}, {tournoi}", vals) || vals.V, bg: (B.divers && B.divers.couleurs && B.divers.couleurs[F.m.surface]) || "#2a2f45" };
    const gros = compte.taille >= 4 || ((tier === "L" || tier === "E") && ["officiel", "circuit", "media", "neutre", "rageux"].includes(angle));
    const nb = gros ? J.mEntre(r, tier === "L" ? 10 : 7, tier === "L" ? 20 : 14) : J.mEntre(r, 2, 6);
    post.reponses = J.mReponses(F, post, lang, nb, B, E, ev.date, r, pris);
    faits.push(post);
  }
  W.posts.push(...faits);
  // les tendances : le nom qui fait parler, le hashtag du tournoi
  const tr = J.MM.tendance[tier];
  if (tr && faits.length) {
    const vEn = F.v("en"), noms = [];
    noms.push(tier === "L" && F.sit.lucasV ? vEn.Vn : tier === "L" ? vEn.Vn : vEn.Vn);
    if (F.sit.surprise || F.sit.lucasP || F.sit.compagneP || tier === "L") noms.push(vEn.Pn);
    if (F.sit.gs && F.infoT.tag && (tier === "L" || F.sit.finale)) noms.push("#" + F.infoT.tag);
    const dejaT = new Set((ctx.posts || []).filter(p => p.plateforme === "tendance" && String(p.quand).slice(0, 10) === jour).map(p => String(p.texte || "").toLowerCase())
      .concat(W.posts.filter(p => p.plateforme === "tendance" && p.quand.slice(0, 10) === jour).map(p => p.texte.toLowerCase())));
    noms.forEach((t, k) => {
      if (!t || dejaT.has(t.toLowerCase())) return;
      const posts = J.mArrondi(tr[0] + r.random() * (tr[1] - tr[0]) * (k ? 0.5 : 1));
      W.posts.push({ id: base + "-t" + k, plateforme: "tendance", quand: J.mQuand(ev.fin + J.mEntre(r, 20, 50)), compte: "-", nom: null, verifie: false, sujet: "Tennis", type: "tendance",
        texte: t, media: null, image: null, stats: { posts }, reponses: [], tags: ["monde:" + ev.cle] });
    });
  }
  // l'article d'« À la une » : le match du joueur, celui de sa compagne, les grands matchs, les finales
  if ((tier === "L" || tier === "E" || tier === "G" || F.sit.titre) && J.mArticle) try { J.mArticle(ev, F, ctx, B, E, W, J.rnd("article|" + ev.cle)); } catch (e) { /* rien */ }
  if (tier === "L" || tier === "E" || tier === "G")
    W.resume.push(`${faits.length} posts sur ${F.V} – ${F.P} (${F.m.score}), à partir de ${J.mQuand(ev.fin).slice(0, 10) === W.jour ? "" : J.mQuand(ev.fin).slice(0, 10) + " "}${J.mHm(ev.fin)}`);
};
