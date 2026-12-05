// TE4 2.0 — étape 6 : toute la WTA par le serveur (tous les tournois de la semaine, le classement et la Race du lundi).
// Une seule machine : les tableaux sont tirés le premier jour, chaque jour se joue avec le moteur des matchs,
// les points tombent au barème des sources à la fin de chaque tournoi, et chaque lundi le classement se calcule
// sur 52 semaines (ce qui a été gagné il y a un an tombe). Les jours sautés se rattrapent dans l'ordre.
const J = globalThis.__TE4J;

J.BAREME_WTA = { "GRAND CHELEM": [2000, 1300, 780, 430, 240, 130, 70, 10], "WTA 1000": [1000, 650, 390, 215, 120, 65, 35, 10],
  "WTA 500": [500, 325, 195, 108, 60, 32, 1], "WTA 250": [250, 163, 98, 54, 31, 1] };
J.POIDS_CAT = { "GRAND CHELEM": 4, "WTA 1000": 3, "WTA 500": 2, "WTA 250": 1 };
J.categorieWTA = cal => String((cal.details || {}).categorie || "").toUpperCase();
J.estWTA = cal => cal && cal.type === "tournoi" && cal.circuit === "WTA" && !!J.BAREME_WTA[J.categorieWTA(cal)];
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
      if (c === "WTA 500") return x < (r <= 10 ? 0.5 : r <= 30 ? 0.65 : r <= 80 ? 0.5 : 0.3);
      return x < (r <= 10 ? 0.03 : r <= 30 ? 0.25 : r <= 80 ? 0.5 : 0.7);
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
J.classementWTA = function (lundi, registre, infos, nomsConnus) {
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
  const lignes = (obj, type) => Object.entries(obj).filter(([, p]) => p > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 300)
    .map(([nom, points], i) => ({ circuit: "WTA", type, date: lundi, joueur_id: "wta-" + J.slug(nom), nom, rang: i + 1, points, source: "serveur" }));
  return { technique: lignes(tech, "technique"), race: lignes(race, "race"), infos };
};

// la WTA du serveur, en deux temps pour la journée du narrateur :
// J.preparerWTA joue les jours sautés, puis, pour aujourd'hui, le classement du lundi et les tableaux du premier jour ;
// J.jouerWTA joue les matchs d'aujourd'hui (avec l'ordre de jeu du site où il est, pour les heures) ; J.finirWTA range tout.
J.preparerWTA = function (C) {
  const S = { C, out: { fiches: [], matchs: [], blessures: [], classements: [], registre: [], secours: [] }, tabs: Object.assign({}, C.tabsExistants || {}),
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
J.joueusesWTA = function (S) {
  const joueuses = {}, parSlug = {};
  for (const j of S.classement) parSlug[J.slug(j.nom)] = joueuses[j.nom] = { points: j.points, rang: j.rang, age: j.age, pays: j.pays };
  return { joueuses, parSlug };
};
J.ctxWTA = function (S, c, tab, J0) {
  const C = S.C;
  for (const n of tab.slots || []) if (n && n !== "BYE" && !J0.joueuses[n] && J0.parSlug[J.slug(n)]) J0.joueuses[n] = J0.parSlug[J.slug(n)];
  const surface = /gazon/i.test((c.details || {}).surface || "") ? "gazon" : /terre/i.test((c.details || {}).surface || "") ? "terre" : "dur";
  return { joueuses: J0.joueuses, surfaces: C.une("wta-surfaces") || {}, surface, partenaire: C.noms.partenaire,
    pays: /Paris|Lyon|Metz|Strasbourg|Rouen/i.test(J.villeTournoi(c)) ? "France" : null, regles: C.reglages.regles || null };
};
J.progWTA = (c, tab) => J.programmeDe(Object.assign({ id: c.id, taille: tab.entrants || tab.taille }, c), "WTA");
// un tournoi fini : ses points, ajoutés le lundi d'après (le classement de ce lundi les compte)
J.pointsSiFiniWTA = function (S, c, tab) {
  if (tab.points || !J.tableauFini(tab)) return;
  tab.points = true;
  const e = { tournoi: c.id, categorie: tab.categorie, date: J.addDays(tab.au, 1), points: J.pointsTableau(tab, tab.categorie), source: "serveur" };
  S.registre.push(e); S.out.registre.push(e);
  S.out.fiches.push({ id: `wtapts-${e.date}-${J.slug(c.id)}`, type: "wta-points", titre: `Points WTA — ${c.titre} (ajoutés le ${e.date})`, data: e });
};
// au début de chaque jour : le match de la compagne resté en plan un jour d'avant (son outil n'a pas servi) est joué au jour prévu
// et signalé dans le brief ; un tournoi qu'il terminait reçoit ses points avant le classement du lundi
J.secoursWTA = function (S, jour) {
  const C = S.C, J0 = J.joueusesWTA(S);
  for (const c of J.actifsWTA(S, jour).concat(J.aFinirWTA(S, jour))) {
    const tab = S.tabs[c.id];
    if (!tab) continue;
    const ctx = J.ctxWTA(S, c, tab, J0);
    for (const m of J.matchsEnRetard(tab, J.progWTA(c, tab), jour, C.noms.partenaire)) {
      const x = Object.assign(J.unMatchWTA(tab, m, m.jour, J.villeTournoi(c), ctx), { secours: true });
      S.out.secours.push(Object.assign({ tournoi: c.titre, date: m.jour }, x));
      for (const bl of (x.blesses || [])) { S.out.blessures.push(Object.assign({ date: m.jour }, bl)); if (C.absences) C.absences.push({ nom: bl.nom, du: m.jour, jours: 7 * bl.semaines }); }
      S.out.fiches.push({ id: `resultats-${c.id}-${m.jour}-secours`, type: "resultats-jour", titre: `Résultats ${c.titre} ${m.jour} (secours)`, data: { date: m.jour, tournoi: c.id, circuit: "WTA", matchs: [x] } });
      S.out.matchs.push(J.ligneMatch(c, x, m.jour));
    }
    J.pointsSiFiniWTA(S, c, tab);
  }
};
J.debutJourWTA = function (S, jour) {
  const C = S.C;
  J.secoursWTA(S, jour);
  // le lundi : le classement et la Race (sauf s'il existe déjà dans la base)
  if (new Date(jour + "T12:00:00Z").getUTCDay() === 1 && C.X.dateWTA !== jour) {
    const cl = J.classementWTA(jour, S.registre, null, S.classement.map(j => j.nom));
    if (cl.technique.length) {
      S.out.classements.push(...cl.technique, ...cl.race);
      const infos = {}; for (const j of S.classement) infos[j.nom] = j;
      S.classement = cl.technique.map(l => Object.assign({}, infos[l.nom] || {}, { nom: l.nom, rang: l.rang, points: l.points }));
    }
  }
  // les tableaux du premier jour, tous ensemble pour la semaine
  const nouveaux = J.actifsWTA(S, jour).filter(c => !S.tabs[c.id]);
  if (!nouveaux.length) return;
  const prises = Object.values(S.tabs).filter(t => (t.au || "") >= jour).flatMap(t => t.slots.filter(x => x && x !== "BYE"));
  const entrees = J.entreesSemaine(J.lundiDe(jour), nouveaux, S.classement, C.absentesLe ? C.absentesLe(jour) : C.absentes, C.noms.partenaire, S.sesTournois, prises);
  for (const c of nouveaux) {
    const choisies = S.classement.filter(j => entrees[c.id].includes(j.nom));
    for (const n of entrees[c.id]) if (!choisies.some(j => j.nom === n)) choisies.push({ nom: n, rang: 999 });
    const tab = J.creerTableau(c.id, Math.max(4, entrees[c.id].length), choisies, {});
    S.tabs[c.id] = Object.assign(tab, { du: c.date_debut, au: c.date_fin || c.date_debut, categorie: J.categorieWTA(c), titre: c.titre });
  }
};
J.jouerWTA = function (S, jour, grilles) {
  const C = S.C, J0 = J.joueusesWTA(S);
  for (const c of J.actifsWTA(S, jour)) {
    const tab = S.tabs[c.id];
    if (!tab) continue;
    const res = J.simulerJour(tab, J.progWTA(c, tab), jour, J.villeTournoi(c), J.ctxWTA(S, c, tab, J0));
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
  S.out.fiches.push({ id: "wta-etat", type: "wta-etat", titre: "La WTA du serveur : jusqu'où les jours sont joués", data: { jusqua: S.C.date } });
  return S.out;
};
J.ligneMatch = (c, x, jour) => ({ id: `${c.id}-${x.cle}`, tournoi_id: c.id, circuit: "WTA", tour: x.tour, ordre: null, date: jour, joueur_a: x.a, joueur_b: x.b,
  vainqueur: x.vainqueur, score: x.score, ref: x.ref || null, stats: { duree: x.duree || null, simulation: true } });
