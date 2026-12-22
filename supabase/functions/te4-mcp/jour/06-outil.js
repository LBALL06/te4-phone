// TE4 2.0 — étape 3 : l'outil nouvelleJournee (lit la base, prépare la journée, l'enregistre, renvoie le brief).
const J = globalThis.__TE4J;
// un nom réduit au prénom et au nom de famille (« Dominic Stephan Stricker » = « Dominic Stricker »)
J.cleNom = n => { const m = J.slug(n).split("-").filter(Boolean); return m.length > 1 ? m[0] + "|" + m[m.length - 1] : m.join(""); };
// une recherche par nom : exact (cleNom), sinon par le nom de famille s'il n'y a qu'une personne qui le porte
J.indexNoms = function (paires, strict) {
  const M = new Map(), fam = new Map();
  for (const [nom, v] of paires) {
    if (!nom) continue;
    const k = J.cleNom(nom); M.set(k, v);
    const f = k.split("|").slice(-1)[0];
    fam.set(f, fam.has(f) && fam.get(f) !== v ? null : v);
  }
  // strict : le nom de famille seul ne sert que si on n'a donné qu'un mot
  return nom => { const k = J.cleNom(nom); return M.has(k) ? M.get(k) : strict && k.includes("|") ? null : (fam.get(k.split("|").slice(-1)[0]) || null); };
};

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
  let X = await rpc("gpt_jour_contexte", { code, jour: date });
  // des jours sautés à rattraper (la WTA du serveur) : le calendrier et les tableaux remontent jusqu'au premier jour manquant
  {
    const F0 = X.fiches || [], r0 = (F0.find(f => f.type === "reglages-jour") || {}).data || {}, e0 = (F0.find(f => f.type === "wta-etat") || {}).data || {};
    if (r0.wta && e0.jusqua && e0.jusqua < J.addDays(date, -1)) X = await rpc("gpt_jour_contexte", { code, jour: date, depuis: J.addDays(e0.jusqua, 1) });
  }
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
  const fichesOut = [], actuOut = [], matchsOut = [], programmeTexte = [], classementsOut = [], wtaSecours = [], nouvellesTop75 = [], retraitesWTA = [], nouvellesTop200 = [];
  // 1.1 : la santé du serveur (ce qui bloquait ou manquait, et ce qui a été réparé) : une section du brief, seulement quand il y a quelque chose
  const sante = [];
  let odjDemainTexte = "";
  const tournoisEnCours = [], blessures = [];

  // les tournois suivis : ceux du joueur et de sa compagne, et tout ce qui se joue sur le site où le joueur est en lice (tournois combinés)
  const joueurSet = new Set((programme.tournois && programme.tournois.joueur) || []), partenaireSet = new Set((programme.tournois && programme.tournois.partenaire) || []);
  const joueurIci = lignes.some(c => joueurSet.has(c.id) && c.date_debut <= date && (c.date_fin || c.date_debut) >= date);
  // absentes : en pause, blessées (la simulation), ou retirées par l'utilisateur
  // (jour par jour : les jours rattrapés ont chacun leurs absentes, et une blessure du rattrapage compte tout de suite)
  const absences = [];
  for (const j of journees) {
    for (const e of (j.circuit || [])) if (e.effet === "pause") absences.push({ nom: e.sujet, du: j.date, jours: 7 * (e.semaines || 8) });
    for (const bl of (j.blessures || [])) absences.push({ nom: bl.nom, du: bl.date || j.date, jours: 7 * bl.semaines });
  }
  const absentesLe = d => { const s = new Set(reglages.absentes || []); for (const a of absences) if (a.du <= d && J.joursEntre(a.du, d) < a.jours) s.add(a.nom); return s; };
  const absentes = absentesLe(date);
  // après le lancement (réglage « wta »), le serveur fait toute la WTA : les jours sautés, le classement du lundi, les tableaux du jour
  let S = null;
  if (reglages.wta) {
    const tabsExistants = {};
    for (const f of par("tableau")) if (f.data && f.data.cree) tabsExistants[f.id.replace(/^tableau-/, "")] = f.data;
    // un tournoi WTA en cours dans la base (avant le lancement, le chat Stats) continue avec son tableau
    for (const c of (X.calendrier || []).filter(c => J.estWTA(c) && c.date_debut <= date && (c.date_fin || c.date_debut) >= date && !tabsExistants[c.id])) {
      const b = J.tournoiBase(c, X.tournois || []);
      const ms = b ? (await rpc("gpt_jour_matchs", { code, tournois: [b.id] })) || [] : [];
      if (ms.length) tabsExistants[c.id] = Object.assign(J.tableauDepuisBase(J.tailleWTA(c) >= 96 ? 128 : J.tailleWTA(c) > 32 ? 64 : 32, ms, (b.infos || {}).tableau || null), { cree: true, du: c.date_debut, au: c.date_fin || c.date_debut, categorie: J.categorieWTA(c), titre: c.titre, entrants: J.tailleWTA(c) });
    }
    // 1.1 : ce qui manque au tableau et existe dans les résultats écrits à part y revient (un import ne peut plus rien effacer)
    for (const t of J.reconcilierTous(tabsExistants, X)) {
      sante.push(`${t.titre} : ${t.retrouves.length} résultat${t.retrouves.length > 1 ? "s" : ""} manquai${t.retrouves.length > 1 ? "ent" : "t"} au tableau et y ${t.retrouves.length > 1 ? "sont revenus" : "est revenu"} (${t.retrouves.map(r => `${r.tour} ${r.vainqueur} ${r.score || ""}`.trim()).join(" ; ")}).`);
      const c = (X.calendrier || []).find(x => x.id === t.id) || { id: t.id };
      for (const r of t.retrouves) if (r.date && r.date < date) matchsOut.push(J.ligneMatch(c, r, r.date));
    }
    const registre = (await rpc("gpt_wta_points", { code, du: J.addDays(date, -400), au: date })) || [];
    S = J.preparerWTA({ date, cal: X.calendrier || [], X, par, une, reglages, noms, programme, absentes, absences, absentesLe, registre, tabsExistants });
  }
  const actifs = [];
  for (const { cal: c, base } of bases) {
    let tab = (S && S.tabs[c.id]) || (par("tableau").find(f => f.id === "tableau-" + c.id) || {}).data || null;
    tab = tab || (base ? J.tableauDepuisBase(J.tailleDe(c, base) >= 96 ? 128 : J.tailleDe(c, base) > 32 ? 64 : 32, matchs.filter(m => m.tournoi_id === base.id), (base.infos || {}).tableau || null) : null);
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
  // l'ATP (le classement du jeu, importé en fin de semaine) : un joueur du top 75 sans fiche de personnalité, le jour où le classement arrive
  const nouveauxTop75ATP = [];
  if (X.dateATP && J.joursEntre(X.dateATP, date) >= 0 && J.joursEntre(X.dateATP, date) <= 1) {
    const avecFicheATP = new Set((X.personnalites || []).map(J.cleNom));
    for (const l of (X.classementATP || []).filter(l => l.rang <= 75 && l.nom !== noms.joueur && !avecFicheATP.has(J.cleNom(l.nom)))) {
      nouveauxTop75ATP.push(l);
      fichesOut.push({ id: "a-faire-claude-perso-" + J.slug(l.nom), type: "a-faire-claude", titre: `Fiche de personnalité à écrire : ${l.nom}`,
        data: { quoi: "personnalite", circuit: "ATP", nom: l.nom, rang: l.rang, date: X.dateATP } });
    }
  }
  // le premier jour sur place, l'ordre de jeu d'aujourd'hui n'a pas été préparé hier : on le fait maintenant (publié hier à 14h)
  let odjAujourdhui = par("odj").filter(f => f.data && f.data.date === date);
  if (!odjAujourdhui.length && actifs.length) { const o = faireOdj(date); odjAujourdhui = o.fiches; fichesOut.push(...o.fiches); }
  // l'ordre de jeu publié hier à 14h garde « vainqueur de A / B » pour les matchs qui ont fini après ; le matin, ils sont finis :
  // on écrit le nom de qui a gagné (le téléphone et le brief) (7 déc. 2026 : une demie du 3 juin restait « vainqueur de … »)
  {
    const gagnant = (a, b) => {
      const k = [J.norm(a), J.norm(b)].sort().join("|"), cle = (x, y) => [J.norm(x), J.norm(y)].sort().join("|");
      for (const m of matchs) if (m.vainqueur && (!m.date || m.date < date) && cle(m.joueur_a, m.joueur_b) === k) return m.vainqueur;
      for (const f of par("resultats-jour")) if (f.data && f.data.date < date) for (const x of f.data.matchs || []) if (x.vainqueur && cle(x.a, x.b) === k) return x.vainqueur;
      return null;
    };
    const resoudre = nom => { const m = String(nom || "").match(/^vainqueure? de (.+?) \/ (.+)$/); return m ? gagnant(m[1].trim(), m[2].trim()) || nom : nom; };
    odjAujourdhui = odjAujourdhui.map(f => {
      let change = false;
      const fix = m => { if (!m) return m; const a = resoudre(m.a), b = resoudre(m.b); if (a !== m.a || b !== m.b) { change = true; return Object.assign({}, m, { a, b }); } return m; };
      const grille = l => (l || []).map(g => Object.assign({}, g, { matchs: (g.matchs || []).map(fix), nuit: fix(g.nuit) }));
      const data = Object.assign({}, f.data, { matchs: (f.data.matchs || []).map(fix) });
      if (f.data.site) data.site = grille(f.data.site);
      if (f.data.grille) data.grille = grille(f.data.grille);
      if (!change) return f;
      const g = Object.assign({}, f, { data });
      fichesOut.push({ id: g.id, type: g.type || "odj", titre: g.titre, texte: g.texte || "", tags: g.tags || [], data });
      return g;
    });
  }
  // les matchs WTA d'aujourd'hui, partout (les heures : l'ordre de jeu du site, publié hier)
  if (S) {
    const grilles = {}; for (const f of odjAujourdhui) if (f.data && f.data.grille) grilles[f.data.tournoi] = f.data.grille;
    if (!S.dejaJoue) J.jouerWTA(S, date, grilles);
    const o = J.finirWTA(S);
    fichesOut.push(...o.fiches); matchsOut.push(...o.matchs); for (const bl of o.blessures) blessures.push(bl); classementsOut.push(...o.classements);
    wtaSecours.push(...(o.secours || []));
    sante.push(...(o.sante || []));
    retraitesWTA.push(...(o.retraites || []));
    nouvellesTop200.push(...(o.top200 || []));
    // une joueuse qui entre dans le top 75 sans fiche de personnalité : une note pour Claude (il l'écrit), et une ligne dans le brief
    const avecFiche = new Set((X.personnalites || []).map(J.cleNom));
    for (const l of o.classements.filter(l => l.type === "technique" && l.rang <= 75 && l.nom !== noms.partenaire && !avecFiche.has(J.cleNom(l.nom)))) {
      nouvellesTop75.push(l);
      fichesOut.push({ id: "a-faire-claude-perso-" + J.slug(l.nom), type: "a-faire-claude", titre: `Fiche de personnalité à écrire : ${l.nom}`,
        data: { quoi: "personnalite", circuit: "WTA", nom: l.nom, rang: l.rang, date: l.date } });
    }
    // les résultats d'hier passent dans les matchs de la base (le téléphone les montre partout)
    // (depuis le dernier jour préparé : après des jours sautés, rien ne se perd ; l'écriture est idempotente)
    for (const f of par("resultats-jour").filter(f => f.data && f.data.date < date && f.data.circuit === "WTA")) {
      const c = (X.calendrier || []).find(x => x.id === f.data.tournoi) || { id: f.data.tournoi };
      for (const x of f.data.matchs || []) if (x.vainqueur) matchsOut.push(J.ligneMatch(c, x, f.data.date));
    }
  }
  // l'ordre de jeu de demain (il tient compte des résultats d'aujourd'hui)
  { const o = faireOdj(J.addDays(date, 1), date); fichesOut.push(...o.fiches); odjDemainTexte = o.texte; }
  // le programme d'aujourd'hui : l'ordre de jeu publié hier (ses matchs à lui et à sa compagne ; tout l'ordre de jeu juste en dessous)
  let odjAujourdhuiTexte = "";
  const leSien = m => [m.a, m.b].some(x => x && [noms.joueur, noms.partenaire].filter(Boolean).some(n => String(x).includes(n)));
  for (const f of odjAujourdhui.filter(f => f.data.site)) {
    odjAujourdhuiTexte += (odjAujourdhuiTexte ? "\n" : "") + J.odjTexte({ grille: f.data.site });
    for (const g of f.data.site) for (const m of g.matchs.concat(g.nuit ? [g.nuit] : [])) {
      if (m.vedette && leSien(m)) programmeTexte.push(`${m.a} – ${m.b} (${m.circuit} ${m.tour}) : ${g.court}, ${m === g.nuit ? "session de nuit, pas avant " + g.nuit.pasAvant : (m.pasAvant ? "pas avant " + m.pasAvant : "vers " + m.debutEstime)}.`);
    }
  }

  // les relations : la note (les changements de l'utilisateur), le temps qui passe, les nouveaux du top 100 (13-relations.js)
  const REL = J.relationsDuJour ? J.relationsDuJour(X, date, noms, classementsOut.filter(l => l.type === "technique" && l.date === date)) : null;
  // le compte X anonyme : le temps qui passe, la note du téléphone, la ligne du brief (14-anonymat.js ; rien si te4-relations.sql n'est pas encore lancé)
  let ANO = null;
  if (J.anonymatDuJour) { try { ANO = await J.anonymatDuJour(code, date, rpc); } catch (e) { ANO = null; } }
  // 1.2 : la cote dans son pays (cachée) et le débat du moment (30-cote.js ; rien si te4-12.sql n'est pas encore lancé)
  let COTE = null;
  if (J.coteDuJour) { try { COTE = await J.coteDuJour(code, date, rpc); } catch (e) { COTE = null; } }
  // 1.2 (22 déc. 2026) : la mémoire de la carrière (31-memoire.js ; rien si te4-12-memoire.sql n'est pas encore lancé)
  let MEM = [];
  if (J.memoireLire) { try { MEM = await J.memoireLire(code, rpc); } catch (e) { MEM = []; } }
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
    sante, aFaireTE4: par("a-faire-te4").map(f => f.data), programmeTexte, odjAujourdhuiTexte, odjDemainTexte, joueurIci, wtaSecours, nouvellesTop75, retraitesWTA, nouvellesTop200, nouveauxTop75ATP,
    memoireFiches: MEM, memoireHistorique: journees.map(j => ({ date: j.date, ville: j.ville, m: j.memoire || null })),
    anonymat: ANO, cote: COTE, persoDe: J.persosParCle ? J.persosParCle(X.persos, true) : (() => null), relations: REL ? REL.R : null, relNouveaux: REL ? REL.nouveaux : [], relNotes: REL ? REL.notesLues : []
  };
  // 1.1 : un dossier public qui bouge (29-dossiers.js)
  try { C.dossiers = par("dossier"); C.dossierDuJour = J.dossiersDuJour ? J.dossiersDuJour({ date, dossiers: C.dossiers, journees }) : []; } catch (e) { C.dossierDuJour = []; }
  // 1.1 : la technique secrète (28-technique.js) : une ligne le jour d'un match de la compagne ou le lendemain d'une séance notée
  try { const P0 = noms.partenaire; C.technique = J.techBrief ? J.techBrief(une("technique"), date, noms, odjAujourdhui.some(o => ((o.data || {}).matchs || []).some(m => m.a === P0 || m.b === P0))) : null; } catch (e) { C.technique = null; }
  // 1.1 : qui parle (les déclas) et les sujets de conversation hors tennis (26-declas.js, 27-sujets.js)
  try { C.declas = J.declasDuJour ? J.declasDuJour(Object.assign({}, C, { persos: X.persos || [], matchsHier: X.matchsHier || [], journees, odjDuJour: odjAujourdhui.map(f => f.data) })) : []; } catch (e) { C.declas = []; }
  try {
    const ent = ((une("entourage") || {}).personnes || []).filter(p => (p.presence || []).some(x => x.du <= date && x.au >= date)).map(p => p.court || p.nom);
    C.sujets = J.sujetsDuJour ? J.sujetsDuJour({ date, sujetsBanque: une("sujets"), journees, presents: [String(noms.joueur || "").split(" ")[0]].concat(ent, args.avec_compagne ? [noms.partenaireCourt || noms.partenaire || ""] : []).filter(Boolean) }) : [];
  } catch (e) { C.sujets = []; }
  const b = J.brief(C);
  b.journee.declas = C.declas || []; b.journee.sujets = (C.sujets || []).map(s => s.id); b.journee.dossiers = (C.dossierDuJour || []).map(d => ({ f: d.f, e: d.e }));
  // les tensions et les amitiés de la vie du circuit entrent dans les liens « entre eux » (13-relations.js)
  if (REL && J.lienEntreEux) {
    const liens = b.journee.circuit.filter(e => e.lien);
    for (const e of liens) { const r = J.lienEntreEux(REL.R, e.lien.a, e.lien.b, e.lien.ecart, e.lien.pourquoi, date, "circuit"); REL.fiches = REL.fiches.filter(f => f.id !== r.id).concat([J.ficheAutres(r)]); }
    if (liens.length) {
      const clWd = classementsOut.filter(l => l.type === "technique" && l.date === date);
      const txt = J.texteNoteRelations(REL.R, (X.classementATP || []).filter(l => l.rang <= 100), (clWd.length ? clWd : X.classementWTA || []).filter(l => l.rang <= 100), date);
      if (txt !== REL.R.note.txt) { REL.R.note.txt = txt; REL.note = txt; REL.fiches = REL.fiches.filter(f => f.id !== "relations-note").concat([{ id: "relations-note", type: "relations-note", titre: "La note Relations (dernier texte écrit par le serveur)", data: REL.R.note }]); }
    }
  }
  // les nouvelles du circuit apparaissent dans le téléphone, dans la journée
  b.journee.circuit.forEach((e, k) => {
    const h = 9 + Math.floor(J.h01(`TE4-ACTU|${date}|${k}`) * 11), mi = Math.floor(J.h01(`TE4-ACTU-M|${date}|${k}`) * 60);
    actuOut.push({ id: `srv-${date}-${k}`, quand: `${date} ${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`, type: "info", circuit: e.circuit || null, titre: e.titre_en || e.titre, chapo: null, texte: "", tags: ["circuit", e.type] });
  });
  fichesOut.push({ id: "journee-" + date, type: "journee", titre: "Journée du " + date, data: Object.assign({}, b.journee, { brief: b.texte, blessures }) });
  // une seule ligne par id (après des jours sautés, la même fiche peut revenir : la dernière compte)
  const unique = L => [...new Map(L.map(x => [x.id, x])).values()];
  const ecrit = await rpc("gpt_jour_ecrire", { code, jour: date, fiches: unique(fichesOut), matchs: unique(matchsOut), actu: unique(actuOut), meteo: b.journee.meteo.texte });
  if (classementsOut.length) ecrit.classements = await rpc("gpt_wta_classement", { code, lignes: classementsOut });
  if (REL && (REL.fiches.length || REL.note)) ecrit.relations = await rpc("gpt_relations_ecrire", { code, fiches: REL.fiches, note: REL.note, quand: date });
  return { brief: b.texte, enregistre: ecrit };
};
