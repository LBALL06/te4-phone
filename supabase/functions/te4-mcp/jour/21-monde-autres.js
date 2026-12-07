// TE4 2.1 — le monde qui réagit (B10) : les autres moments. L'ordre de jeu publié la veille (le compte du tournoi, et des fans
// quand le joueur joue tard) ; le classement du lundi (le compte du circuit : nouveau n°1, entrée dans le Top 10, grosse montée).
// Les phrases viennent de la banque (monde-banque-autres) ; rien sur le joueur quand rien ne change (pas de « rappel évident »).
const J = globalThis.__TE4J;

J.mAutres = function (ctx, B, E, N, W, maint) {
  const A = B.autres;
  if (!A) return;
  E.au = E.au || {};
  const dep = E.depuis != null ? E.depuis : maint, jour0 = J.mQuand(maint).slice(0, 10);
  const choisir = (liste, sit, v, r) => {
    const ok = (liste || []).filter(([c]) => J.mCond(J.mCondObj(c), sit));
    for (let i = 0; i < 4 && ok.length; i++) { const [, lang, t] = ok[r.randbelow(ok.length)]; const x = J.mRemplir(J.mVariantes(t, r), v); if (x) return { lang, x }; }
    return null;
  };
  const jours = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  // l'ordre de jeu de demain, publié la veille (à 14h, ou à l'heure écrite dans la fiche)
  for (const f of (ctx.fiches || []).filter(x => x.type === "odj" && x.data && x.data.date)) {
    const d = f.data, cle = "odj|" + f.id;
    if (E.au[cle]) continue;
    const pub = d.publie ? J.mMin(String(d.publie).slice(0, 10), String(d.publie).slice(11, 16) || "14:00") : J.mMin(J.addDays(d.date, -1), "14:00");
    if (pub == null || pub > maint) continue;
    E.au[cle] = jour0;
    if (pub <= dep) continue;
    const ms = []; for (const g of d.grille || d.site || []) { for (const m of g.matchs || []) ms.push(Object.assign({ court: g.court }, m)); if (g.nuit) ms.push(Object.assign({ court: g.court, nuit: true }, g.nuit)); }
    // jamais un « vainqueur de … » dans un post : le match dont on connaît les deux noms
    const connu = m => !/^(vainqueur|winner|gagnant)/i.test(String(m.a || "")) && !/^(vainqueur|winner|gagnant)/i.test(String(m.b || ""));
    const lucasM = ms.find(m => (m.a === N.lucas || m.b === N.lucas) && connu(m)), vedette = lucasM || ms.find(m => (m.vedette || m.nuit) && connu(m)) || ms.find(connu) || null;
    const nomT = String(f.titre || d.tournoi || ""), T = Object.entries(B.tournois || {}).find(([k]) => J.mSlug(nomT + " " + (d.tournoi || "")).includes(k));
    const officiel = (((B.comptes || {}).officiel) || []).find(o => J.mSlug(nomT + " " + (d.tournoi || "")).includes(o.cle));
    if (!officiel || !vedette) continue;    // seulement les grands tournois qui ont leur compte (l'ordre de jeu de tous les tournois, ce serait trop)
    const heure = vedette.pasAvant || vedette.debutEstime || null, nuit = !!(vedette.nuit || (heure && heure >= "19:00"));
    const jd = new Date(d.date + "T12:00:00Z").getUTCDay(), r = J.rnd(cle);
    const v = { jourEn: jours[jd], court: vedette.court || "", heure, A: vedette.a, B: vedette.b, An: J.mCourt(vedette.a, "", B), Bn: J.mCourt(vedette.b, "", B),
      tag: (T && T[1].tag) || "", tournoi: nomT, L: N.lucas, Ln: N.lucas ? J.mCourt(N.lucas, "", B) : null };
    const sit = { lucas: !!lucasM, nuit, vedette: !!vedette };
    const o = choisir(A.odjOfficiel, sit, v, r);
    if (o) W.posts.push({ id: "odj-" + J.sha256(cle).slice(0, 14), plateforme: "x", quand: J.mQuand(pub + J.mEntre(r, 0, 20)), compte: officiel.x.compte, nom: officiel.x.nom, verifie: true,
      sujet: "tennis", type: "actu", texte: o.x, media: null, image: null, stats: J.mStats(5, { tier: lucasM ? "E" : "g" }, "x", r, "officiel"), reponses: [], tags: ["odj"] });
    if (lucasM && r.random() < 0.8) {
      const fz = choisir(A.odjFans, sit, v, r);
      if (fz) { const fc = J.mFanCompte(N.lucas, "", fz.lang, B, 7); W.posts.push({ id: "odjf-" + J.sha256(cle).slice(0, 14), plateforme: "x", quand: J.mQuand(pub + J.mEntre(r, 15, 120)), compte: fc.compte, nom: fc.nom, verifie: false,
        sujet: "tennis", type: "reaction", texte: fz.x, media: null, image: null, stats: J.mStats(2, { tier: "o" }, "x", r, "fan_v"), reponses: [], tags: ["odj"] }); }
    }
  }
  // le classement du lundi (ATP importé du jeu, WTA du serveur) : le compte du circuit, un compte de stats
  const parC = {};
  for (const x of ctx.classements || []) ((parC[x.circuit] = parC[x.circuit] || {})[x.date] = parC[x.circuit][x.date] || []).push(x);
  for (const [circ, dates] of Object.entries(parC)) {
    const ds = Object.keys(dates).sort();
    if (ds.length < 2) continue;
    const [d0, d1] = ds.slice(-2), cle = "cl|" + circ + "|" + d1, quand0 = J.mMin(d1, "09:30");
    if (E.au[cle] || quand0 > maint) continue;
    E.au[cle] = jour0;
    if (quand0 <= dep) continue;
    const avant = {}; for (const x of dates[d0]) avant[x.nom] = x.rang;
    const now = dates[d1].sort((a, b) => a.rang - b.rang), n1 = now[0];
    const nouveauN1 = n1 && avant[n1.nom] !== 1;
    // la plus grosse montée dans le Top 20 (venue d'ailleurs : au moins 21e la semaine d'avant)
    let mont = null, gain = 0;
    for (const x of now) { const a = avant[x.nom] || 21; if (a - x.rang > gain && a - x.rang >= 3) { gain = a - x.rang; mont = x; } }
    const entree = mont && mont.rang <= 10 && (avant[mont.nom] || 99) > 10;
    const sit = { nouveau_n1: nouveauN1, top10_entree: !!entree, montee: !!mont, atp: circ === "ATP", wta: circ === "WTA" };
    const top5 = now.slice(0, 5).map(x => x.rang + ". " + x.nom + (avant[x.nom] && avant[x.nom] !== x.rang ? (avant[x.nom] > x.rang ? " ⬆️" : " ⬇️") : "")).join("\n");
    const v = { n1: n1 && n1.nom, n1n: n1 && J.mCourt(n1.nom, "", B), top5, mont: mont && mont.nom, montn: mont && J.mCourt(mont.nom, "", B), rang: mont && mont.rang, gain,
      nouveau: nouveauN1 ? n1.nom : null, nouveaun: nouveauN1 ? J.mCourt(n1.nom, "", B) : null };
    const r = J.rnd(cle), cpt = ((B.comptes || {}).circuit || {})[circ];
    // rien à dire (personne ne bouge, le même n°1) : le Top 5 une fois sur trois seulement
    if (!sit.nouveau_n1 && !sit.montee && r.random() > 0.33) continue;
    const o = choisir(A.classement, sit, v, r);
    if (o && cpt && cpt.x) W.posts.push({ id: "cl-" + J.sha256(cle).slice(0, 14), plateforme: "x", quand: J.mQuand(quand0 + J.mEntre(r, 0, 40)), compte: cpt.x.compte, nom: cpt.x.nom, verifie: true,
      sujet: "tennis", type: "actu", texte: o.x, media: null, image: null, stats: J.mStats(5, { tier: "g" }, "x", r, "circuit"), reponses: [], tags: ["classement"] });
    if (sit.montee || sit.nouveau_n1) {
      const st = choisir(A.classementStats, sit, v, r), sc = st && (((B.comptes || {}).stats || {})[st.lang] || [])[0];
      if (st && sc) W.posts.push({ id: "cls-" + J.sha256(cle).slice(0, 14), plateforme: "x", quand: J.mQuand(quand0 + J.mEntre(r, 30, 180)), compte: sc.compte, nom: sc.nom, verifie: false,
        sujet: "tennis", type: "stat", texte: st.x, media: null, image: null, stats: J.mStats(sc.taille, { tier: "o" }, "x", r, "stats"), reponses: [], tags: ["classement"] });
    }
    if (sit.nouveau_n1) W.resume.push(`classement ${circ} du ${d1} : nouveau n°1, ${n1.nom}`);
  }
  for (const k of Object.keys(E.au)) if (E.au[k] < J.addDays(jour0, -10)) delete E.au[k];
};
