// TE4 2.0 — étape 6 : l'ATP vient du jeu. Le narrateur verse dans la base ce que l'utilisateur lui donne (captures du jeu) :
// le tableau d'un tournoi (le premier tour, de haut en bas, avec les « BYE ») et les résultats, au fil des jours.
// Le serveur reconnaît les noms, place chaque match dans le tableau, et le téléphone et le brief s'en servent.
const J = globalThis.__TE4J;

// un nom tel qu'on le lit sur une capture → le nom de la base (exact, sans accents, « C. Alcaraz », ou le nom de famille seul s'il est unique)
J.nomATP = function (n, joueurs) {
  const brut = String(n || "").trim();
  if (!brut) return { nom: null };
  if (/^bye$/i.test(brut)) return { nom: "BYE" };
  const s = J.slug(brut), par = joueurs.parSlug[s];
  if (par) return { nom: par.nom };
  const m = brut.match(/^([A-Za-zÀ-ÿ])\.?\s+(.+)$/), fam = J.slug(m ? m[2] : brut.split(/\s+/).slice(-1)[0]);
  const cands = (joueurs.parFamille[fam] || []).filter(j => !m || J.slug(j.nom)[0] === J.slug(m[1])[0]);
  if (cands.length === 1) return { nom: cands[0].nom, devine: true };
  return { nom: brut, inconnu: true };
};
J.indexJoueurs = function (liste) {
  const parSlug = {}, parFamille = {};
  for (const j of liste || []) {
    parSlug[J.slug(j.nom)] = j;
    const mots = J.slug(j.nom).split("-");
    for (let k = 1; k < mots.length; k++) { const f = mots.slice(k).join("-"); (parFamille[f] = parFamille[f] || []).push(j); }
  }
  return { parSlug, parFamille };
};
J.tailleTableau = n => n <= 32 ? 32 : n <= 64 ? 64 : 128;

J.resultatsATP = async function (code, args, rpc) {
  const nomT = String(args.tournoi || "").trim();
  if (!nomT) throw new Error("tournoi obligatoire (son nom ou sa ville, comme dans le CALENDRIER)");
  const X = await rpc("gpt_atp_contexte", { code, annee: +args.annee || null });
  const annee = X.annee, jour = /^\d{4}-\d{2}-\d{2}$/.test(String(args.date || "")) ? args.date : X.jour;
  const s = J.slug(nomT);
  // le tournoi : dans la base, sinon dans le calendrier (on le crée)
  let t = (X.tournois || []).find(x => J.slug(x.nom) === s || J.slug(x.id).endsWith("-" + s)) || (X.tournois || []).find(x => J.slug(x.nom).includes(s) || s.includes(J.slug(x.nom)));
  const cal = (X.calendrier || []).find(c => J.slug(c.titre) === s || J.slug(J.villeTournoi(c)) === s) || (X.calendrier || []).find(c => J.slug(c.titre).includes(s) || J.slug(J.villeTournoi(c)).includes(s) || s.includes(J.slug(J.villeTournoi(c))));
  if (!t && !cal) return { texte: `Tournoi introuvable : « ${nomT} » (ni dans la base ${annee}, ni dans le calendrier ATP). Écris-le comme dans le CALENDRIER.` };
  if (!t) {
    const ville = J.villeTournoi(cal);
    t = { id: `atp-${annee}-${J.slug(ville || cal.titre)}`, circuit: "ATP", annee, semaine: null, nom: ville || cal.titre, categorie: (cal.details || {}).categorie || null,
      surface: (cal.details || {}).surface || null, taille: J.tailleDe(cal, null), champion: null, finaliste: null, score_finale: null, source: "jeu (narrateur)", infos: { debut: cal.date_debut } };
  }
  t.infos = Object.assign({}, t.infos || {});
  const joueurs = J.indexJoueurs(X.joueurs);
  const notes = [], inconnus = new Set();
  const lire = n => { const r = J.nomATP(n, joueurs); if (r.inconnu) inconnus.add(r.nom); if (r.devine) notes.push(`« ${n} » lu comme ${r.nom}`); return r.nom; };

  // le tableau : le premier tour de haut en bas, avec les BYE
  const lignes = Array.isArray(args.tableau) ? args.tableau : [];
  let taille = J.tailleTableau(t.taille || 32);
  if (lignes.length) {
    const paires = lignes.map(p => Array.isArray(p) ? p : [p && (p.a || p.joueur_a), p && (p.b || p.joueur_b)]);
    taille = J.tailleTableau(paires.length * 2);
    if (paires.length !== taille / 2) return { texte: `Le tableau doit avoir ${taille / 2} lignes au premier tour, BYE compris (reçu : ${paires.length}). Recopie-le de haut en bas, avec les « BYE ».` };
    t.infos.tableau = paires.flatMap(([a, b]) => [lire(a), lire(b)]);
    const vus = new Set(), deux = new Set();
    for (const n of t.infos.tableau) if (n && n !== "BYE") { if (vus.has(n)) deux.add(n); vus.add(n); }
    if (deux.size) return { texte: `Le tableau a des noms en double : ${[...deux].join(", ")}. Relis la capture (un nom mal lu ?) et renvoie le tableau entier. Rien n'a été enregistré.` };
    if (!t.taille || t.taille > taille || t.taille <= taille / 2) t.taille = t.infos.tableau.filter(x => x && x !== "BYE").length;
  }
  const existants = (await rpc("gpt_jour_matchs", { code, tournois: [t.id] })) || [];
  const tab = J.tableauDepuisBase(taille, existants, t.infos.tableau || null);
  const tours = J.toursDe(taille), off = J.offsetsTableau(taille), out = new Map();
  const ligne = (tour, i, a, b, v, score, date) => {
    const k = tours.indexOf(tour), ordre = off[k] + i;
    return { id: `${t.id}-${String(ordre).padStart(3, "0")}`, tournoi_id: t.id, circuit: "ATP", tour: J.tourBase(taille, tour), ordre, date: date || null,
      joueur_a: a, joueur_b: b, vainqueur: v || null, score: score || null, doute: [a, b].some(x => inconnus.has(x)), ref: null, stats: null };
  };
  // (le tableau du premier tour se garde dans le tournoi : un match n'entre dans la base qu'une fois joué)
  // les résultats : chaque match se retrouve dans le tableau par ses deux joueurs
  const pasPlaces = [];
  for (const r of Array.isArray(args.matchs) ? args.matchs : []) {
    const a = lire(r.a || r.joueur_a), b = lire(r.b || r.joueur_b), v = lire(r.vainqueur);
    if (!a || !b || !v || (v !== a && v !== b)) { notes.push(`ignoré (vainqueur pas parmi les deux joueurs) : ${r.a} – ${r.b}`); continue; }
    let place = null;
    for (const tour of tours) { for (const m of J.joueursDuTour(tab, tour)) if ((m.a === a && m.b === b) || (m.a === b && m.b === a)) { place = { tour, m }; break; } if (place) break; }
    if (!place) { pasPlaces.push(r); continue; }
    const { tour, m } = place;
    tab.resultats[`${tour}-${m.i}`] = { vainqueur: v, score: r.score || null, date: r.date || jour };
    out.set(`${tour}-${m.i}`, ligne(tour, m.i, m.a, m.b, v, r.score, r.date || jour));
  }
  // sans tableau connu, un résultat se garde quand même (hors du tableau : il ne fait pas avancer les tours)
  for (const r of pasPlaces) {
    const a = lire(r.a || r.joueur_a), b = lire(r.b || r.joueur_b), v = lire(r.vainqueur);
    const tour = J.tourServeur(taille, String(r.tour || "")) || null;
    out.set(`hors-${J.slug(a)}-${J.slug(b)}`, { id: `${t.id}-hors-${J.slug(a)}-${J.slug(b)}`, tournoi_id: t.id, circuit: "ATP", tour: tour ? J.tourBase(taille, tour) : (r.tour || null), ordre: null,
      date: r.date || jour, joueur_a: a, joueur_b: b, vainqueur: v, score: r.score || null, doute: true, ref: null, stats: null });
  }
  // la finale jouée : le champion du tournoi
  const fin = tab.resultats["F-0"];
  if (fin && fin.vainqueur) { const f = J.joueursDuTour(tab, "F")[0]; t.champion = fin.vainqueur; t.finaliste = f && (f.a === fin.vainqueur ? f.b : f.a); t.score_finale = fin.score || null; }
  const ecrit = await rpc("gpt_atp_ecrire", { code, tournoi: t, matchs: [...out.values()] });
  // ce qui reste à jouer, pour que le narrateur sache où en est le tableau
  const prochains = [];
  for (const tour of tours) { const ms = J.joueursDuTour(tab, tour).filter(m => !m.res && m.a && m.b && m.a !== "BYE" && m.b !== "BYE"); if (ms.length) { prochains.push(`${J.tourBase(taille, tour)} : ` + ms.slice(0, 16).map(m => `${m.a} – ${m.b}`).join(" ; ") + (ms.length > 16 ? ` (+${ms.length - 16})` : "")); break; } }
  const L = [`${t.nom} ${annee} : ${lignes.length ? "tableau du premier tour enregistré (" + t.taille + " joueurs) ; " : ""}${ecrit.matchs} résultat(s) enregistré(s) dans la base.`];
  if (pasPlaces.length) L.push(`Pas placés dans le tableau (il manque le tableau du premier tour, ou les tours d'avant) : ${pasPlaces.map(r => `${r.a} – ${r.b}`).join(" ; ")}. Gardés à part ; demande la capture du tableau à l'utilisateur si tu ne l'as pas.`);
  if (inconnus.size) L.push(`Noms inconnus dans la base (gardés tels quels, marqués à vérifier) : ${[...inconnus].join(", ")}.`);
  if (notes.length) L.push([...new Set(notes)].join(" ; ") + ".");
  if (t.champion) L.push(`Champion : ${t.champion} (bat ${t.finaliste} ${t.score_finale || ""}).`);
  if (prochains.length) L.push("À jouer ensuite : " + prochains[0] + ".");
  return { texte: L.join("\n"), tournoi: t.id };
};
