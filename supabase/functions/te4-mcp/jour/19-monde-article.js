// TE4 2.1 — le monde qui réagit (B6) : les articles d'« À la une » (ATP·WTA Live, en anglais) écrits par le serveur.
// Un compte rendu pour le match du joueur, celui de sa compagne, les grands matchs (quarts, demies et finales de Grand Chelem,
// les finales) : le titre, le chapô, le déroulé set par set, les breaks (le déroulé jeu par jeu des matchs WTA du serveur),
// des repères justes (face-à-face du joueur, parcours, rang), une citation courte du vainqueur (jamais du joueur ni de sa
// compagne : leurs mots viennent du chat), la suite, la signature. Les phrases viennent de la banque (monde-banque-articles).
const J = globalThis.__TE4J;

J.MA = { parJour: 4, jours: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], nth: ["first", "second", "third", "fourth", "fifth", "sixth", "seventh"] };

J.mArticle = function (ev, F, ctx, B, E, W, r) {
  const A = B.art;
  if (!A) return;
  const jour = J.mQuand(ev.fin).slice(0, 10);
  const deja = W.actu.filter(a => a.quand.slice(0, 10) === jour).length + Object.keys(E.art || {}).filter(k => E.art[k] === jour).length;
  if (deja >= J.MA.parJour && F.tier !== "L") return;
  const vEn = F.v("en"), m = F.m;
  // le déroulé jeu par jeu (matchs WTA du serveur) : les breaks
  let bV = null, bP = null;
  for (const f of ctx.fiches || []) if (f.type === "resultats-jour" && f.data && f.data.date === String(m.date))
    for (const x of f.data.matchs || []) if (J.mPair(x.a, x.b) === J.mPair(F.V, F.P) && Array.isArray(x.deroule)) {
      bV = 0; bP = 0;
      for (const set of x.deroule) for (const g of set || []) { if (!Array.isArray(g)) continue; if (g[1] === F.V && g[0] !== F.V) bV++; if (g[1] === F.P && g[0] !== F.P) bP++; }
    }
  // la combientième victoire du tournoi : sûre seulement en Grand Chelem (le tour la donne ; la base n'a pas tous les matchs)
  const nbVict = F.sit.gs ? ({ T1: 1, T2: 2, T3: 3, T4: 4, "8e": 4, QF: 5, SF: 6, F: 7 })[m.tour] || 0 : 0;
  const dureeConnue = !!((m.stats && m.stats.duree) || (bV != null));
  const sit = Object.assign({}, F.sit, { parcours: nbVict >= 2, duree: dureeConnue });
  const jd = new Date(String(m.date) + "T12:00:00Z").getUTCDay();
  const court = ev.court || null;
  const v = Object.assign({}, vEn, {
    jourEn: J.MA.jours[jd], surCourt: court ? "on " + court + " " : "", surCourtFin: court ? " on " + court : "",
    il: m.circuit === "WTA" ? "she" : "he", Il: m.circuit === "WTA" ? "She" : "He", son: m.circuit === "WTA" ? "her" : "his",
    nbSetsEn: ["", "one", "two", "three", "four", "five"][F.sets.length] || String(F.sets.length),
    NextT: (A.suivantT || {})[m.tour] || "Next Round", tourT: (A.toursT || {})[m.tour] || "Match",
    nbVict: J.MA.nth[Math.max(0, Math.min(6, nbVict - 1))], bV, bP
  });
  const choisir = (liste, extra) => {
    const ok = (liste || []).filter(([c]) => J.mCond(J.mCondObj(c), sit));
    for (let i = 0; i < 5 && ok.length; i++) { const t = J.mRemplir(J.mVariantes(ok[r.randbelow(ok.length)][1], r), Object.assign({}, v, extra || {})); if (t) return t; }
    return null;
  };
  // les choix les plus précis d'abord : une phrase dont toutes les conditions tiennent, et la plus exigeante
  const choisirPrecis = liste => {
    const ok = (liste || []).filter(([c]) => J.mCond(J.mCondObj(c), sit));
    if (!ok.length) return null;
    const max = Math.max(...ok.map(([c]) => (J.mCondObj(c).si || []).length));
    return choisir(ok.filter(([c]) => (J.mCondObj(c).si || []).length === max));
  };
  const titre = choisirPrecis(A.titres), chapo = choisir(A.chapos);
  if (!titre) return;
  const paras = [];
  const lead = choisirPrecis(A.leads); if (lead) paras.push(lead);
  // le déroulé, set par set
  const S = A.sets || {}, ord = A.ordinaux || [];
  const phrases = [];
  F.sets.forEach((s, i) => {
    const g = s[0] > s[1], jb = (s[0] === 7 && s[1] === 6) || (s[0] === 6 && s[1] === 7), dernier = i === F.sets.length - 1 && F.sets.length >= 3 && F.sit.bataille;
    const k = i === 0 ? (g ? (jb ? "premier_gagne_jb" : "premier_gagne") : (jb ? "premier_perdu_jb" : "premier_perdu"))
      : dernier ? (jb ? "decisif_jb" : "decisif") : g ? (s[1] === 0 ? "gagne_0" : jb ? "gagne_jb" : "gagne") : (jb ? "perdu_jb" : "perdu");
    const l = S[k] || [];
    if (!l.length) return;
    // « he/she » seulement si la phrase d'avant parlait déjà du vainqueur (après un set perdu, on redit son nom)
    const precedentGagne = i > 0 && F.sets[i - 1][0] > F.sets[i - 1][1];
    const t = J.mRemplir(J.mVariantes(l[r.randbelow(l.length)], r), Object.assign({}, v, precedentGagne ? {} : { Il: v.Vn, il: v.Vn }, { s: s[0] + "-" + s[1] + (s[2] != null ? "(" + s[2] + ")" : ""), sp: s[1] + "-" + s[0] + (s[2] != null ? "(" + s[2] + ")" : ""), ordinal: ord[i] || "next" }));
    if (t) phrases.push(t + ".");
  });
  if (phrases.length) paras.push(phrases.slice(0, 3).join(" "));
  if (phrases.length > 3) paras.push(phrases.slice(3).join(" "));
  if (bV != null) { const b = choisirPrecis(A.breaks); if (b) paras.push(b); }
  const ctxs = (A.contexte || []).filter(([c]) => J.mCond(J.mCondObj(c), sit)).map(([, t]) => J.mRemplir(J.mVariantes(t, r), v)).filter(Boolean);
  if (ctxs.length) paras.push(ctxs.slice(0, 2).join(" "));
  const cit = choisirPrecis(A.citations); if (cit) paras.push(cit);
  const suite = choisirPrecis(A.suite); if (suite) paras.push(suite);
  paras.push(m.circuit === "WTA" ? "WTA Staff" : "ATP Staff");
  const id = "art-" + J.sha256(ev.cle).slice(0, 14);
  W.actu.push({ id, quand: J.mQuand(ev.fin + J.mEntre(r, 25, 60)), type: "resultat", circuit: m.circuit, titre, chapo: chapo || null, texte: paras.join("\n\n"),
    tags: [F.V, F.P, String(m.tournoi || "")].filter(Boolean) });
  E.art = E.art || {};
  E.art[id] = jour;
  W.resume.push(`l'article « ${titre} » dans « À la une » (${W.actu[W.actu.length - 1].quand.slice(11)})`);
};
// « +sec -titre » → { si: ["sec"], sauf: ["titre"] }
J.mCondObj = function (c) {
  const o = { si: [], sauf: [] };
  for (const x of String(c || "").split(/\s+/)) if (x[0] === "+") o.si.push(x.slice(1)); else if (x[0] === "-") o.sauf.push(x.slice(1));
  return o;
};
