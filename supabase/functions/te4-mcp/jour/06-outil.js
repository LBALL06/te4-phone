// TE4 2.0 — étape 3 : l'outil nouvelleJournee (lit la base, prépare la journée, l'enregistre, renvoie le brief).
const J = globalThis.__TE4J;

J.VILLE_LIEU = { "Roland-Garros": "Paris", "Queen’s": "Londres", "Queen's": "Londres", "Wimbledon": "Londres", "US Open": "New York", "US OPEN": "New York",
  "The Tennis Invitational (sur invitation)": "Londres", "Washington DC": "Washington", "Hamburg": "Hambourg", "Monte-Carlo": "Monaco" };
J.villeTournoi = c => J.VILLE_LIEU[c.lieu] || J.VILLE_LIEU[c.titre] || c.lieu || c.titre || "";
J.memeVille = (a, b) => { const x = J.norm(a), y = J.norm(b); return !!x && !!y && (x.includes(y) || y.includes(x) || (x === "londres" && y === "wimbledon") || (x === "wimbledon" && y === "londres")); };
J.slug = s => J.norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// la ligne de base_tournois d'un tournoi du calendrier (même circuit, même année, même nom ou même ville)
J.tournoiBase = function (cal, tournois) {
  const an = +cal.date_debut.slice(0, 4), circ = cal.circuit;
  const cands = tournois.filter(t => t.circuit === circ && t.annee === an);
  const s1 = J.slug(cal.titre), s2 = J.slug(J.villeTournoi(cal));
  return cands.find(t => t.id === `${circ.toLowerCase()}-${an}-${s1}`) || cands.find(t => J.slug(t.nom).includes(s1) || s1.includes(J.slug(t.nom))) || cands.find(t => J.slug(t.nom).includes(s2)) || null;
};
J.tailleDe = (cal, base) => (base && base.taille) || ({ "GRAND CHELEM": 128, "MASTERS 1000": 96, "WTA 1000": 96, "ATP 500": 32, "WTA 500": 32, "ATP 250": 28, "WTA 250": 32 }[(cal.details && cal.details.categorie) || ""] || 32);

J.nouvelleJournee = async function (code, args, rpc) {
  const date = String(args.date || "").trim(), ville = String(args.ville || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !ville) throw new Error("date (AAAA-MM-JJ) et ville (où Lucas se réveille) sont obligatoires");
  const X = await rpc("gpt_jour_contexte", { code, jour: date });
  const F = X.fiches || [], par = t => F.filter(f => f.type === t), une = t => (par(t)[0] || {}).data || null;
  const deja = F.find(f => f.type === "journee" && f.id === "journee-" + date);
  if (deja && deja.data && deja.data.brief && !args.refaire && J.norm(deja.data.ville) === J.norm(ville)) return { brief: deja.data.brief, deja_prepare: true };
  const reglages = une("reglages-jour") || {}, noms = une("noms") || {}, programme = une("programme") || {};
  const journees = par("journee").filter(f => f.id < "journee-" + date).map(f => f.data).filter(Boolean);

  // les tournois en cours dans la ville (aujourd'hui et demain)
  const cal = (X.calendrier || []).filter(c => c.type === "tournoi" && J.memeVille(J.villeTournoi(c), ville));
  const enCours = d => cal.filter(c => c.date_debut <= d && (c.date_fin || c.date_debut) >= d);
  const lignes = enCours(date).concat(enCours(J.addDays(date, 1)).filter(c => !enCours(date).includes(c)));
  const bases = lignes.map(c => ({ cal: c, base: J.tournoiBase(c, X.tournois || []) }));
  const ids = bases.filter(x => x.base).map(x => x.base.id);
  const matchs = ids.length ? (await rpc("gpt_jour_matchs", { code, tournois: ids })) || [] : [];

  const vedettes = new Set([noms.joueur, noms.partenaire].filter(Boolean));
  const rangDe = {}; for (const j of (X.classementATP || []).concat(X.classementWTA || [])) rangDe[J.norm(j.nom)] = j.rang;
  const paysTournoi = /Paris|Monaco|Lyon|Metz/i.test(ville) ? "France" : null;
  const fichesOut = [], actuOut = [], matchsOut = [], programmeTexte = [];
  let odjDemainTexte = "";
  const tournoisEnCours = [], blessures = [];

  // les tournois suivis : ceux du joueur et de sa compagne, et tout ce qui se joue sur le site où le joueur est en lice (tournois combinés)
  const joueurSet = new Set((programme.tournois && programme.tournois.joueur) || []), partenaireSet = new Set((programme.tournois && programme.tournois.partenaire) || []);
  const joueurIci = lignes.some(c => joueurSet.has(c.id) && c.date_debut <= date && (c.date_fin || c.date_debut) >= date);
  // absentes : en pause, blessées (la simulation), ou retirées par l'utilisateur
  const absentes = new Set(reglages.absentes || []);
  for (const j of journees) {
    for (const e of (j.circuit || [])) if (e.effet === "pause" && J.joursEntre(j.date, date) < 7 * (e.semaines || 8)) absentes.add(e.sujet);
    for (const bl of (j.blessures || [])) if (J.joursEntre(j.date, date) < 7 * bl.semaines) absentes.add(bl.nom);
  }
  const actifs = [];
  for (const { cal: c, base } of bases) {
    let tab = (par("tableau").find(f => f.id === "tableau-" + c.id) || {}).data || null;
    // après le lancement, le serveur tire lui-même les tableaux WTA des tournois suivis
    const suivi = partenaireSet.has(c.id) || joueurSet.has(c.id) || joueurIci;
    if (!tab && reglages.wta && c.circuit === "WTA" && suivi && !base) tab = J.creerTableau(c.id, J.tailleDe(c, null), X.classementWTA || [], { absentes: [...absentes].filter(n => n !== noms.partenaire).concat(partenaireSet.has(c.id) ? [] : [noms.partenaire]) });
    tab = tab || (base ? J.tableauDepuisBase(J.tailleDe(c, base) >= 96 ? 128 : J.tailleDe(c, base) > 32 ? 64 : 32, matchs.filter(m => m.tournoi_id === base.id)) : null);
    if (tab && tab.cree && !fichesOut.some(f => f.id === "tableau-" + c.id)) fichesOut.push({ id: "tableau-" + c.id, type: "tableau", titre: "Tableau " + c.titre, data: tab });
    if (!tab) continue;
    tournoisEnCours.push({ id: base ? base.id : c.id, cal: c.id, circuit: c.circuit, pays: paysTournoi });
    actifs.push({ c, base, tab, prog: J.programmeDe(Object.assign({ id: c.id, taille: tab.entrants || tab.taille }, c), c.circuit) });
  }
  // un ordre de jeu par site et par jour (les deux circuits ensemble)
  // masque : l'ordre de jeu sort à 14h ; les matchs du jour qui finissent après restent « vainqueur de … »
  const faireOdj = (jour, masque) => {
    const fs = [];
    for (const { c, tab, prog } of actifs) {
      if (c.date_debut > jour || (c.date_fin || c.date_debut) < jour) continue;
      const vu = !masque ? tab : Object.assign({}, tab, { resultats: Object.fromEntries(Object.entries(tab.resultats || {}).filter(([, v]) => !(v && v.date === masque && (!v.fin || v.fin > "14:00")))) });
      const ms = J.matchsDuJour(vu, prog, jour).filter(m => !m.res);
      if (!ms.length) continue;
      // la vedette compte aussi quand elle n'est encore qu'une possibilité (« vainqueur de … »)
      const estVedette = m => [m.a, m.b, m.aLabel, m.bLabel].some(x => x && [...vedettes].some(v => String(x).includes(v)));
      const rangLabel = (nom, label) => rangDe[J.norm(nom)] || String(label || "").replace(/^vainqueur de /, "").split(" / ").map(x => rangDe[J.norm(x.trim())]).filter(Boolean).sort((x, y) => x - y)[0];
      const liste = ms.map(m => ({ circuit: c.circuit, tour: m.tour, i: m.i, a: m.aLabel, b: m.bLabel, vedette: estVedette(m), rangA: rangLabel(m.a, m.aLabel), rangB: rangLabel(m.b, m.bLabel) }));
      fs.push({ id: `odj-${c.id}-${jour}`, type: "odj", titre: `Ordre de jeu ${c.titre} ${jour}`, data: { date: jour, tournoi: c.id, circuit: c.circuit, ville: J.villeTournoi(c), matchs: liste } });
    }
    if (!fs.length) return { fiches: [], texte: "" };
    const odj = J.ordreDeJeu(fs[0].data.tournoi, jour, fs.flatMap(f => f.data.matchs));
    for (const f of fs) f.data.grille = odj.grille.map(g => Object.assign({}, g, { matchs: g.matchs.filter(m => m.circuit === f.data.circuit), nuit: g.nuit && g.nuit.circuit === f.data.circuit ? g.nuit : null }));
    fs[0].data.site = odj.grille; fs[0].data.publie = odj.publie;
    return { fiches: fs, texte: J.odjTexte(odj) };
  };
  // le premier jour sur place, l'ordre de jeu d'aujourd'hui n'a pas été préparé hier : on le fait maintenant (publié hier à 14h)
  let odjAujourdhui = par("odj").filter(f => f.data && f.data.date === date);
  if (!odjAujourdhui.length && actifs.length) { const o = faireOdj(date); odjAujourdhui = o.fiches; fichesOut.push(...o.fiches); }
  // la simulation WTA du jour (seulement après le lancement : réglage « wta »)
  for (const { c, tab, prog } of actifs) {
    if (!(reglages.wta && c.circuit === "WTA" && tab.cree)) continue;
    const joueuses = {}; for (const j of (X.classementWTA || [])) joueuses[j.nom] = { points: j.points, rang: j.rang, age: j.age, pays: j.pays };
    const res = J.simulerJour(tab, prog, date, J.villeTournoi(c), { joueuses, surfaces: une("wta-surfaces") || {}, surface: /gazon/i.test((c.details || {}).surface || "") ? "gazon" : /terre/i.test((c.details || {}).surface || "") ? "terre" : "dur", partenaire: noms.partenaire, pays: paysTournoi, regles: reglages.regles || null });
    for (const x of res) for (const bl of (x.blesses || [])) blessures.push(bl);
    const odjAuj = odjAujourdhui.find(f => f.data.tournoi === c.id);
    J.heuresDuJour(res, odjAuj && odjAuj.data.grille, "11:00");
    for (const x of res) if (x.fin && tab.resultats[x.cle]) tab.resultats[x.cle].fin = x.fin;
    fichesOut.push({ id: `resultats-${c.id}-${date}`, type: "resultats-jour", titre: `Résultats ${c.titre} ${date}`, data: { date, tournoi: c.id, circuit: "WTA", matchs: res } });
    // les résultats d'hier passent dans les matchs de la base (le téléphone les montre partout)
    const hier = par("resultats-jour").find(f => f.data && f.data.date === J.addDays(date, -1) && f.data.tournoi === c.id);
    for (const x of (hier && hier.data.matchs) || []) if (x.vainqueur) matchsOut.push({ id: `${c.id}-${x.cle}`, tournoi_id: c.id, circuit: "WTA", tour: x.tour, ordre: null, date: J.addDays(date, -1), joueur_a: x.a, joueur_b: x.b, vainqueur: x.vainqueur, score: x.score, ref: x.ref || null, stats: { duree: x.duree || null, simulation: true } });
  }
  // l'ordre de jeu de demain (il tient compte des résultats d'aujourd'hui)
  { const o = faireOdj(J.addDays(date, 1), date); fichesOut.push(...o.fiches); odjDemainTexte = o.texte; }
  // le programme d'aujourd'hui : l'ordre de jeu publié hier
  for (const f of odjAujourdhui.filter(f => f.data.site)) {
    for (const g of f.data.site) for (const m of g.matchs.concat(g.nuit ? [g.nuit] : [])) {
      if (m.vedette) programmeTexte.push(`${m.a} – ${m.b} (${m.circuit} ${m.tour}) : ${g.court}, ${m === g.nuit ? "session de nuit, pas avant " + g.nuit.pasAvant : (m.pasAvant ? "pas avant " + m.pasAvant : "vers " + m.debutEstime)}.`);
    }
  }

  // le matin, seuls les matchs d'avant aujourd'hui sont connus
  const matchsPasses = matchs.filter(m => !m.date || m.date < date);
  const C = {
    date, ville, avecPartenaire: args.avec_compagne, voyage: !!args.voyage, noms,
    pistes: par("ue").map(f => Object.assign({ id: f.id }, f.data)),
    ueHistorique: journees.filter(j => j.ue && j.ue.id).map(j => ({ date: j.date, id: j.ue.id, theme: j.ue.theme, ton: j.ue.ton })),
    circuitBanque: par("circuit").map(f => Object.assign({ id: f.id }, f.data)),
    circuitHistorique: journees.flatMap(j => (j.circuit || []).map(e => Object.assign({ date: j.date }, e))),
    meteoCanon: une("meteo-canon") || {}, calendrier: X.calendrier || [], programme,
    tournois: [], tournoisEnCours, matchs: matchsPasses, derniersTours: ["QF", "SF", "F", "R4", "R3"],
    entourage: une("entourage") || {}, cercles: une("cercles") || {},
    croisesHistorique: journees.map(j => ({ date: j.date, noms: j.croises || [] })),
    journalistes: par("journaliste"), presseHistorique: journees.map(j => ({ date: j.date, noms: j.presse || [] })),
    arelire: par("arelire"), actuDuJour: X.actu || [], classementWTA: X.classementWTA || [], classementATP: X.classementATP || [],
    exclusCircuit: [noms.joueur, noms.partenaire].concat((une("cercles") || { joueurs: [] }).joueurs.filter(j => j.cercle === "proche").map(j => j.nom)).filter(Boolean),
    exclusSite: [noms.joueur].filter(Boolean),
    matchsRecents: matchsPasses.filter(m => !journees.some(j => (j.remarquables || []).includes(m.id))).sort((a, b) => (b.ordre || 0) - (a.ordre || 0)).slice(0, 24),
    aFaireTE4: par("a-faire-te4").map(f => f.data), programmeTexte, odjDemainTexte, joueurIci
  };
  const b = J.brief(C);
  // les nouvelles du circuit apparaissent dans le téléphone, dans la journée
  b.journee.circuit.forEach((e, k) => {
    const h = 9 + Math.floor(J.h01(`TE4-ACTU|${date}|${k}`) * 11), mi = Math.floor(J.h01(`TE4-ACTU-M|${date}|${k}`) * 60);
    actuOut.push({ id: `srv-${date}-${k}`, quand: `${date} ${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`, type: "info", circuit: e.circuit || null, titre: e.titre, chapo: null, texte: "", tags: ["circuit", e.type] });
  });
  fichesOut.push({ id: "journee-" + date, type: "journee", titre: "Journée du " + date, data: Object.assign({}, b.journee, { brief: b.texte, blessures }) });
  const ecrit = await rpc("gpt_jour_ecrire", { code, jour: date, fiches: fichesOut, matchs: matchsOut, actu: actuOut, meteo: b.journee.meteo.texte });
  return { brief: b.texte, enregistre: ecrit };
};
