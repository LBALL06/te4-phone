// TE4 2.0 — étape 6 : toute la WTA par le serveur (tous les tournois de la semaine, le classement et la Race du lundi).
// Une seule machine : les tableaux sont tirés le premier jour, chaque jour se joue avec le moteur des matchs,
// les points tombent au barème des sources à la fin de chaque tournoi, et chaque lundi le classement se calcule
// sur 52 semaines (ce qui a été gagné il y a un an tombe). Les jours sautés se rattrapent dans l'ordre.
const J = globalThis.__TE4J;

J.BAREME_WTA = { "GRAND CHELEM": [2000, 1300, 780, 430, 240, 130, 70, 10], "WTA 1000": [1000, 650, 390, 215, 120, 65, 35, 10],
  "WTA 500": [500, 325, 195, 108, 60, 32, 1], "WTA 250": [250, 163, 98, 54, 31, 1] };
J.POIDS_CAT = { "GRAND CHELEM": 4, "WTA 1000": 3, "WTA 500": 2, "WTA 250": 1 };
J.categorieWTA = cal => String((cal.details || {}).categorie || "").toUpperCase();
J.estFinales = cal => cal && cal.type === "tournoi" && cal.circuit === "WTA" && J.categorieWTA(cal) === "WTA FINALS";
J.estWTA = cal => cal && cal.type === "tournoi" && cal.circuit === "WTA" && (!!J.BAREME_WTA[J.categorieWTA(cal)] || J.estFinales(cal));
J.tailleWTA = cal => {
  const c = J.categorieWTA(cal);
  if (c === "GRAND CHELEM") return 128;
  if (c === "WTA 1000") return J.joursEntre(cal.date_debut, cal.date_fin || cal.date_debut) > 8 ? 96 : 56;
  return 32;
};
J.lundiDe = d => J.addDays(d, -((new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7));

// qui joue quoi cette semaine : les plus gros tournois d'abord ; en Grand Chelem et en WTA 1000, tout le monde vient ;
// en 500 et en 250, chacune choisit (le haut du classement se repose plus souvent, ne joue presque jamais un 250)
J.entreesSemaine = function (lundi, tournois, classement, absentes, partenaire, sesTournois, dejaPrises) {
  const prises = new Set(dejaPrises || []), out = {};
  const ordre = tournois.slice().sort((a, b) => (J.POIDS_CAT[J.categorieWTA(b)] || 0) - (J.POIDS_CAT[J.categorieWTA(a)] || 0) || (a.id < b.id ? -1 : 1));
  for (const t of ordre) {
    const c = J.categorieWTA(t), taille = J.tailleWTA(t), gros = c === "GRAND CHELEM" || c === "WTA 1000";
    const libre = j => !prises.has(j.nom) && !absentes.has(j.nom) && !(j.nom === partenaire && !sesTournois.has(t.id));
    const veut = j => {
      if (gros) return true;
      const x = J.h01(`TE4-WTA-CHOIX|${lundi}|${j.nom}|${t.id}`), r = j.rang || 200;
      if (c === "WTA 500") return x < (r <= 10 ? 0.3 : r <= 30 ? 0.45 : r <= 80 ? 0.5 : 0.3);
      return x < (r <= 10 ? 0.03 : r <= 30 ? 0.2 : r <= 80 ? 0.5 : 0.7);
    };
    const liste = [];
    for (const j of classement) { if (liste.length >= taille) break; if (libre(j) && veut(j)) liste.push(j.nom); }
    // le tableau se complète avec celles qui restent, sans faire venir le haut du classement dans un petit tournoi
    const plancher = c === "WTA 250" ? 25 : c === "WTA 500" ? 8 : 0;
    for (const j of classement) { if (liste.length >= taille) break; if (libre(j) && !liste.includes(j.nom) && (j.rang || 999) > plancher) liste.push(j.nom); }
    if (partenaire && sesTournois.has(t.id) && !liste.includes(partenaire) && !absentes.has(partenaire)) { if (liste.length >= taille) liste.pop(); liste.push(partenaire); }
    for (const n of liste) prises.add(n);
    out[t.id] = liste;
  }
  return out;
};

// les points d'un tableau fini, au barème (le premier tour prend toujours la dernière valeur du barème)
J.pointsTableau = function (tab, categorie) {
  // pointsAvant : ceux des tours joués avant le début du tableau du serveur (un tableau repris en cours de tournoi)
  const bar = J.BAREME_WTA[categorie] || J.BAREME_WTA["WTA 250"], tours = J.toursDe(tab.taille), pts = Object.assign({}, tab.pointsAvant || {});
  tours.forEach((tour, r) => {
    for (const m of J.joueursDuTour(tab, tour)) {
      if (!m.res || !m.a || !m.b) continue;
      const perdant = m.res.vainqueur === m.a ? m.b : m.a, dist = tours.length - 1 - r;
      // un tableau qui commence en cours de tournoi (decalage = les tours d'avant) : son premier tour n'est pas le vrai premier tour
      const p = r === 0 && !tab.decalage ? bar[bar.length - 1] : (bar[dist + 1] !== undefined ? bar[dist + 1] : bar[bar.length - 1]);
      pts[perdant] = Math.max(pts[perdant] || 0, p);
      if (tour === "F") pts[m.res.vainqueur] = bar[0];
    }
  });
  return pts;
};
J.tableauFini = tab => J.joueursDuTour(tab, "F").some(m => m.res);

// le classement du lundi : la somme des points des 52 dernières semaines ; la Race : depuis le premier lundi de l'année
// une joueuse = un seul nom, même si deux tableaux l'écrivent autrement (accents) : celui du classement d'avant s'il existe
// courbe : les points du classement au lancement, rang par rang ; au-delà du 150e rang, le rang affiché suit cette courbe
// (le circuit réel a des centaines de joueuses que la base ne connaît pas : 130 points, c'est autour du 450e rang, pas du 210e)
J.rangSurCourbe = function (courbe, p) {
  if (!courbe || !courbe.length || p <= 0) return null;
  const n = courbe.length;
  if (p >= courbe[n - 1]) { for (let r = 0; r < n; r++) if (courbe[r] <= p) return r + 1; return n; }
  return Math.round(n * Math.pow(courbe[n - 1] / p, 1 / 1.3));
};
J.classementWTA = function (lundi, registre, infos, nomsConnus, courbe) {
  const tech = {}, race = {}, debut = J.addDays(lundi, -364), an = lundi.slice(0, 4), nom = {};
  for (const n of nomsConnus || []) nom[J.slug(n)] = n;
  for (const e of registre) {
    if (!(e.date > debut && e.date <= lundi)) continue;
    for (const [n0, p] of Object.entries(e.points || {})) {
      const k = J.slug(n0), n = nom[k] || (nom[k] = n0);
      tech[n] = (tech[n] || 0) + p;
      if (e.date.slice(0, 4) === an) race[n] = (race[n] || 0) + p;
    }
  }
  const seuil = courbe && courbe.length >= 150 ? courbe[149] : null;
  const lignes = (obj, type) => {
    let avant = 0;
    return Object.entries(obj).filter(([, p]) => p > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 300)
      .map(([nom, points], i) => {
        let rang = i + 1;
        if (type === "technique" && seuil != null && points < seuil) rang = Math.max(rang, J.rangSurCourbe(courbe, points) || rang);
        rang = Math.max(rang, avant + 1); avant = rang;
        return { circuit: "WTA", type, date: lundi, joueur_id: "wta-" + J.slug(nom), nom, rang, points, source: "serveur" };
      });
  };
  return { technique: lignes(tech, "technique"), race: lignes(race, "race"), infos };
};

// la WTA du serveur, en deux temps pour la journée du narrateur :
// J.preparerWTA joue les jours sautés, puis, pour aujourd'hui, le classement du lundi et les tableaux du premier jour ;
// J.jouerWTA joue les matchs d'aujourd'hui (avec l'ordre de jeu du site où il est, pour les heures) ; J.finirWTA range tout.
J.preparerWTA = function (C) {
  const S = { C, out: { fiches: [], matchs: [], blessures: [], classements: [], registre: [], secours: [], regens: [], retraites: [], top200: [], sante: [] }, tabs: Object.assign({}, C.tabsExistants || {}),
    registre: (C.registre || []).slice(), sesTournois: new Set(((C.programme.tournois || {}).partenaire) || []),
    classement: (C.X.classementWTA || []).map(j => ({ nom: j.nom, rang: j.rang, points: j.points, age: j.age, pays: j.pays })) };
  const etat = C.une("wta-etat") || {};
  S.premier = etat.jusqua ? J.addDays(etat.jusqua, 1) : C.date;
  S.dejaJoue = S.premier > C.date;
  if (S.dejaJoue) return S;
  for (let d = S.premier, n = 0; d < C.date && n < 21; d = J.addDays(d, 1), n++) { J.debutJourWTA(S, d); J.jouerWTA(S, d, null); }
  J.debutJourWTA(S, C.date);
  return S;
};
J.actifsWTA = (S, jour) => (S.C.cal || []).filter(c => J.estWTA(c) && c.date_debut <= jour && (c.date_fin || c.date_debut) >= jour);
// et ceux qui viennent de finir sans être finis (le dernier match était celui de la compagne, pas encore joué) : le secours les termine
J.aFinirWTA = (S, jour) => (S.C.cal || []).filter(c => J.estWTA(c) && (c.date_fin || c.date_debut) < jour && S.tabs[c.id] && !S.tabs[c.id].points);
// les joueuses (classement, âge, pays) et le contexte du moteur pour un tournoi
// la force d'une joueuse pour le moteur des matchs : surtout son niveau (11-vivier.js : ses points au lancement, l'âge, le potentiel
// des jeunes), un peu sa forme (ses points du moment) ; sans ça, une joueuse qui perd des points perd aussi sa force et dégringole
J.forceWTA = function (S, j, lundi) {
  const p = Math.max(1, j.points || 1), v = J.valeurWTA && S.V ? J.valeurWTA(S, j.nom, lundi) : 0;
  return v > 0 ? Math.round(Math.pow(v, 0.75) * Math.pow(p, 0.25)) : p;
};
J.joueusesWTA = function (S, jour) {
  const joueuses = {}, parSlug = {}, lundi = jour ? J.lundiDe(jour) : null;
  for (const j of S.classement) parSlug[J.slug(j.nom)] = joueuses[j.nom] = { points: lundi ? J.forceWTA(S, j, lundi) : j.points, rang: j.rang, age: j.age, pays: j.pays, rangPot: j.rangPot };
  return { joueuses, parSlug };
};
J.ctxWTA = function (S, c, tab, J0) {
  const C = S.C;
  for (const n of tab.slots || []) if (n && n !== "BYE" && !J0.joueuses[n] && J0.parSlug[J.slug(n)]) J0.joueuses[n] = J0.parSlug[J.slug(n)];
  const surface = /gazon/i.test((c.details || {}).surface || "") ? "gazon" : /terre/i.test((c.details || {}).surface || "") ? "terre" : "dur";
  // niveaux : la force des joueuses vient de leur niveau caché (11-vivier.js), qui contient déjà le potentiel des jeunes et le déclin
  return { joueuses: J0.joueuses, surfaces: C.une("wta-surfaces") || {}, surface, partenaire: C.noms.partenaire, niveaux: !!S.V,
    pays: /Paris|Lyon|Metz|Strasbourg|Rouen/i.test(J.villeTournoi(c)) ? "France" : null, regles: C.reglages.regles || null,
    retours: J.retoursDe ? J.retoursDe(C.une("technique")) : {} };
};
J.progWTA = (c, tab) => tab && tab.finales ? { SF: [J.addDays(tab.au, -1)], F: [tab.au] } : J.programmeDe(Object.assign({ id: c.id, taille: tab.entrants || tab.taille }, c), "WTA");
// les Finales : les 8 premières de la Race, deux poules de 4 (1, 4, 5, 8 / 2, 3, 6, 7), trois matchs chacune, puis demies et finale
J.creerFinales = function (S, c, jour, absentes) {
  const an = jour.slice(0, 4), race = {};
  for (const e of S.registre) if (e.date.slice(0, 4) === an && e.date <= jour) for (const [n, p] of Object.entries(e.points || {})) race[n] = (race[n] || 0) + p;
  const q = Object.entries(race).filter(([n]) => !absentes.has(n)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 8).map(([n]) => n);
  if (q.length < 8) return null;
  const groupes = [[q[0], q[3], q[4], q[7]], [q[1], q[2], q[5], q[6]]], rr = [];
  const paires = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]];
  // les poules jusqu'à l'avant-veille de la finale, un groupe par jour en alternance ; la veille, les demies ; le dernier jour, la finale
  const au = c.date_fin || J.addDays(c.date_debut, 7), dernier = Math.max(2, J.joursEntre(c.date_debut, au) - 2);
  groupes.forEach((g, gi) => paires.forEach(([x, y], k) => rr.push({ g: gi, a: g[x], b: g[y], i: rr.length, jour: J.addDays(c.date_debut, Math.min(dernier, gi + 2 * Math.floor(k / 2))) })));
  return { finales: true, taille: 4, slots: [null, null, null, null], resultats: {}, groupes, rr, du: c.date_debut, au, categorie: "FINALS", titre: c.titre };
};
// le classement d'une poule : victoires, puis le face-à-face, puis les sets
J.classementPoule = function (tab, gi) {
  const g = tab.groupes[gi], v = {}, sets = {};
  for (const n of g) { v[n] = 0; sets[n] = 0; }
  for (const m of tab.rr.filter(m => m.g === gi)) {
    const r = tab.resultats["RR-" + m.i]; if (!r || !r.vainqueur) continue;
    v[r.vainqueur]++;
    const nb = String(r.score || "").split(",").length; sets[r.vainqueur] += 2; sets[r.vainqueur === m.a ? m.b : m.a] += nb - 2;
  }
  const duel = (x, y) => { const m = tab.rr.find(m => m.g === gi && ((m.a === x && m.b === y) || (m.a === y && m.b === x))); const r = m && tab.resultats["RR-" + m.i]; return r ? (r.vainqueur === x ? -1 : 1) : 0; };
  return g.slice().sort((x, y) => v[y] - v[x] || duel(x, y) || sets[y] - sets[x]);
};
J.pointsFinales = function (tab) {
  const pts = {};
  for (const m of tab.rr) { const r = tab.resultats["RR-" + m.i]; if (r && r.vainqueur) pts[r.vainqueur] = (pts[r.vainqueur] || 0) + 200; }
  for (const m of J.joueursDuTour(tab, "SF")) if (m.res && m.res.vainqueur) pts[m.res.vainqueur] = (pts[m.res.vainqueur] || 0) + 400;
  for (const m of J.joueursDuTour(tab, "F")) if (m.res && m.res.vainqueur) pts[m.res.vainqueur] = (pts[m.res.vainqueur] || 0) + 500;
  for (const g of tab.groupes) for (const n of g) if (!pts[n]) pts[n] = 0;
  return pts;
};
// le jour des Finales : les matchs de poule du jour, puis les demies quand les poules sont finies
J.jouerFinales = function (S, c, tab, jour, ctx, secours) {
  const out = [], P = S.C.noms.partenaire;
  for (const m of tab.rr) {
    if (tab.resultats["RR-" + m.i]) continue;
    const enRetard = m.jour < jour, aujourdhui = m.jour === jour;
    if (!aujourdhui && !enRetard) continue;
    const elle = m.a === P || m.b === P;
    if (elle && aujourdhui && !secours) { out.push({ cle: "RR-" + m.i, a: m.a, b: m.b, attente: "le match de la compagne (son propre outil)" }); continue; }
    if (!elle && enRetard && !secours) continue;
    if (secours && !(elle && enRetard)) continue;
    const x = J.unMatchWTA(tab, { a: m.a, b: m.b, tour: "RR", i: m.i }, m.jour, J.villeTournoi(c), ctx);
    if (secours) x.secours = true;
    out.push(x);
  }
  // les demies : le 1er d'une poule contre le 2e de l'autre
  if (!tab.slots[0] && tab.rr.every(m => tab.resultats["RR-" + m.i])) { const A = J.classementPoule(tab, 0), B = J.classementPoule(tab, 1); tab.slots = [A[0], B[1], B[0], A[1]]; }
  return out;
};
// un tournoi fini : ses points, ajoutés le lundi d'après (le classement de ce lundi les compte)
J.pointsSiFiniWTA = function (S, c, tab) {
  if (tab.points || !J.tableauFini(tab)) return;
  tab.points = true;
  const e = { tournoi: c.id, categorie: tab.categorie, date: J.addDays(tab.au, 1), points: tab.finales ? J.pointsFinales(tab) : J.pointsTableau(tab, tab.categorie), source: "serveur" };
  S.registre.push(e); S.out.registre.push(e);
  S.out.fiches.push({ id: `wtapts-${e.date}-${J.slug(c.id)}`, type: "wta-points", titre: `Points WTA — ${c.titre} (ajoutés le ${e.date})`, data: e });
};
// au début de chaque jour : le match de la compagne resté en plan un jour d'avant (son outil n'a pas servi) est joué au jour prévu
// et signalé dans le brief ; un tournoi qu'il terminait reçoit ses points avant le classement du lundi
J.secoursWTA = function (S, jour) {
  const C = S.C, J0 = J.joueusesWTA(S, jour), P = C.noms.partenaire;
  S.ficheSecours = S.ficheSecours || {};
  for (const c of J.actifsWTA(S, jour).concat(J.aFinirWTA(S, jour))) {
    const tab = S.tabs[c.id];
    if (!tab) continue;
    const ctx = J.ctxWTA(S, c, tab, J0);
    // 1.1 : tout match d'un jour passé encore sans résultat (pas seulement celui de la compagne), tour après tour (un match rejoué
    // donne le joueur du tour suivant) : sinon le tableau s'arrête en silence
    for (let passe = 0; passe < 8; passe++) {
      const retard = J.matchsEnRetard(tab, J.progWTA(c, tab), jour, P, true).map(m => () => {
        const x = Object.assign(J.unMatchWTA(tab, m, m.jour, J.villeTournoi(c), ctx), { secours: true, jour: m.jour });
        if (m.a !== P && m.b !== P) { x.rejoue = true; S.out.sante.push(`${c.titre}, ${J.tourReel(tab, m.tour)} : ${m.a} – ${m.b} n'avait aucun résultat (prévu le ${m.jour}) ; joué ce matin : ${x.vainqueur} ${x.score}.`); }
        return x;
      });
      if (tab.finales && passe === 0) for (const x of J.jouerFinales(S, c, tab, jour, ctx, true)) retard.push(() => Object.assign(x, { jour: (tab.rr.find(r => "RR-" + r.i === x.cle) || {}).jour }));
      if (!retard.length) break;
      for (const jouer of retard) {
        const x = jouer(), d = x.jour;
        if (!x.rejoue) S.out.secours.push(Object.assign({ tournoi: c.titre, date: d }, x));
        for (const bl of (x.blesses || [])) { S.out.blessures.push(Object.assign({ date: d }, bl)); if (C.absences) C.absences.push({ nom: bl.nom, du: d, jours: 7 * bl.semaines }); }
        // une seule fiche par jour et par tournoi, qui garde tous les matchs joués en secours ce jour-là
        const id = `resultats-${c.id}-${d}-secours`;
        if (!S.ficheSecours[id]) { S.ficheSecours[id] = { id, type: "resultats-jour", titre: `Résultats ${c.titre} ${d} (secours)`, data: { date: d, tournoi: c.id, circuit: "WTA", matchs: [] } }; S.out.fiches.push(S.ficheSecours[id]); }
        S.ficheSecours[id].data.matchs = S.ficheSecours[id].data.matchs.filter(y => y.cle !== x.cle).concat([x]);
        S.out.matchs.push(J.ligneMatch(c, x, d));
      }
    }
    J.pointsSiFiniWTA(S, c, tab);
  }
};
J.debutJourWTA = function (S, jour) {
  const C = S.C;
  J.secoursWTA(S, jour);
  // le lundi : le classement et la Race (sauf s'il existe déjà dans la base)
  if (new Date(jour + "T12:00:00Z").getUTCDay() === 1 && C.X.dateWTA !== jour) {
    // le circuit secondaire de la semaine écoulée, la regen du mois, puis le classement (11-vivier.js)
    if (J.secondaireWTA) { J.secondaireWTA(S, jour); S.out.regens.push(...J.nouvelleRegen(S, jour)); }
    const cl = J.classementWTA(jour, S.registre, null, S.classement.map(j => j.nom), S.V && S.V.courbe);
    if (cl.technique.length) {
      S.out.classements.push(...cl.technique, ...cl.race);
      const infos = {}; for (const j of S.classement) infos[j.nom] = j;
      const reg = J.infosRegens ? J.infosRegens(S, jour) : {};
      S.classement = cl.technique.map(l => Object.assign({}, infos[l.nom] || {}, reg[l.nom] || {}, { nom: l.nom, rang: l.rang, points: l.points }));
      if (J.nouvellesTop200) (S.out.top200 = S.out.top200 || []).push(...J.nouvellesTop200(S, cl.technique));
    }
    if (J.retraitesWTA) S.out.retraites.push(...J.retraitesWTA(S, jour));
  }
  // les tableaux du premier jour, tous ensemble pour la semaine
  let nouveaux = J.actifsWTA(S, jour).filter(c => !S.tabs[c.id]);
  if (!nouveaux.length) return;
  // absentes : blessées, en pause, et retraitées (elles ne s'inscrivent plus nulle part)
  if (J.etatVivier) J.etatVivier(S);
  const absentes = new Set(C.absentesLe ? C.absentesLe(jour) : C.absentes || []);
  if (S.V) for (const n of Object.values(S.V.retraites).flat()) absentes.add(n);
  for (const c of nouveaux.filter(J.estFinales)) { const tab = J.creerFinales(S, c, jour, absentes); if (tab) S.tabs[c.id] = tab; }
  nouveaux = nouveaux.filter(c => !J.estFinales(c));
  if (!nouveaux.length) return;
  const prises = Object.values(S.tabs).filter(t => (t.au || "") >= jour).flatMap(t => t.slots.concat(t.groupes ? t.groupes.flat() : []).filter(x => x && x !== "BYE"));
  const entrees = J.entreesSemaine(J.lundiDe(jour), nouveaux, S.classement, absentes, C.noms.partenaire, S.sesTournois, prises);
  for (const c of nouveaux) {
    const choisies = S.classement.filter(j => entrees[c.id].includes(j.nom));
    for (const n of entrees[c.id]) if (!choisies.some(j => j.nom === n)) choisies.push({ nom: n, rang: 999 });
    const tab = J.creerTableau(c.id, Math.max(4, entrees[c.id].length), choisies, {});
    S.tabs[c.id] = Object.assign(tab, { du: c.date_debut, au: c.date_fin || c.date_debut, categorie: J.categorieWTA(c), titre: c.titre });
  }
};
J.jouerWTA = function (S, jour, grilles) {
  if (J.etatVivier) J.etatVivier(S);
  const C = S.C, J0 = J.joueusesWTA(S, jour);
  for (const c of J.actifsWTA(S, jour)) {
    const tab = S.tabs[c.id];
    if (!tab) continue;
    const ctx = J.ctxWTA(S, c, tab, J0);
    const res = (tab.finales ? J.jouerFinales(S, c, tab, jour, ctx, false) : []).concat(J.simulerJour(tab, J.progWTA(c, tab), jour, J.villeTournoi(c), ctx));
    J.heuresDuJour(res, grilles && grilles[c.id], "11:00");
    for (const x of res) if (x.fin && tab.resultats[x.cle]) tab.resultats[x.cle].fin = x.fin;
    for (const x of res) for (const bl of (x.blesses || [])) { S.out.blessures.push(Object.assign({ date: jour }, bl)); if (C.absences) C.absences.push({ nom: bl.nom, du: jour, jours: 7 * bl.semaines }); }
    if (res.length) S.out.fiches.push({ id: `resultats-${c.id}-${jour}`, type: "resultats-jour", titre: `Résultats ${c.titre} ${jour}`, data: { date: jour, tournoi: c.id, circuit: "WTA", matchs: res } });
    // les jours déjà passés vont tout de suite dans les matchs de la base ; ceux d'aujourd'hui, demain (le téléphone ne les montre pas avant l'heure)
    if (jour < C.date) for (const x of res) if (x.vainqueur) S.out.matchs.push(J.ligneMatch(c, x, jour));
    J.pointsSiFiniWTA(S, c, tab);
  }
};
J.finirWTA = function (S) {
  if (S.dejaJoue) return S.out;
  for (const [id, tab] of Object.entries(S.tabs)) if ((tab.au || "9999") >= J.addDays(S.premier, -1)) S.out.fiches.push({ id: "tableau-" + id, type: "tableau", titre: "Tableau " + (tab.titre || id), data: tab });
  if (J.finirVivier) J.finirVivier(S);
  S.out.fiches.push({ id: "wta-etat", type: "wta-etat", titre: "La WTA du serveur : jusqu'où les jours sont joués", data: { jusqua: S.C.date } });
  return S.out;
};
// 1.1 (11 déc. 2026) — le tableau se reconstruit à partir des résultats écrits à part. Un tableau est une seule fiche que plusieurs
// outils réécrivent, et qu'un import peut remettre à un état ancien (le 7 déc., un vieux fichier a remis celui de Roland-Garros au
// 1er juin : deux quarts de finale ont disparu). Les résultats, eux, restent dans les fiches « resultats-jour »
// et dans les matchs de la base : à chaque lecture, ce qui y est et manque au tableau y revient (le canon du chat d'abord, puis
// le résultat d'origine, puis un match rejoué en secours). Un résultat déjà dans le tableau ne change jamais.
J.reconcilierTableau = function (tab, lignes) {
  if (!tab || !tab.resultats || !Array.isArray(lignes) || !lignes.length) return [];
  const prio = r => (r.source === "narrateur" ? 0 : r.secours ? 2 : r.source === "base" ? 3 : 1), parCle = {};
  for (const r of lignes) { if (!r || !r.cle || !r.vainqueur) continue; if (!parCle[r.cle] || prio(r) < prio(parCle[r.cle])) parCle[r.cle] = r; }
  const tours = tab.finales ? ["RR", "SF", "F"] : J.toursDe(tab.taille), rangT = k => tours.indexOf(k.split("-")[0]);
  const retrouves = [];
  for (const k of Object.keys(parCle).sort((x, y) => rangT(x) - rangT(y) || (+x.split("-")[1]) - (+y.split("-")[1]))) {
    if (tab.resultats[k] && tab.resultats[k].vainqueur) continue;
    const r = parCle[k], [tour, i] = k.split("-");
    if (tour !== "RR") {
      const m = J.joueursDuTour(tab, tour).find(x => x.i === +i);
      if (!m || !m.a || !m.b || ![m.a, m.b].some(n => J.slug(n) === J.slug(r.vainqueur))) continue;
    }
    tab.resultats[k] = Object.assign({ vainqueur: r.vainqueur, score: r.score, ref: r.ref || null, date: r.date || null }, r.fin ? { fin: r.fin } : {}, { retrouve: r.source || "resultats" });
    retrouves.push(Object.assign({ cle: k, tour }, r));
  }
  return retrouves;
};
// les résultats écrits à part, rangés par tournoi (gpt_jour_contexte : resultatsTableaux)
J.resultatsParTournoi = X => { const m = {}; for (const r of (X && X.resultatsTableaux) || []) if (r && r.tournoi) (m[r.tournoi] = m[r.tournoi] || []).push(r); return m; };
J.reconcilierTous = function (tabs, X) {
  const RT = J.resultatsParTournoi(X), out = [];
  for (const [id, tab] of Object.entries(tabs || {})) { const r = J.reconcilierTableau(tab, RT[id] || []); if (r.length) out.push({ id, titre: tab.titre || id, retrouves: r }); }
  return out;
};
J.ligneMatch = (c, x, jour) => ({ id: `${c.id}-${x.cle}`, tournoi_id: c.id, circuit: "WTA", tour: x.tour, ordre: null, date: jour, joueur_a: x.a, joueur_b: x.b,
  vainqueur: x.vainqueur, score: x.score, ref: x.ref || null, stats: { duree: x.duree || null, simulation: true } });
