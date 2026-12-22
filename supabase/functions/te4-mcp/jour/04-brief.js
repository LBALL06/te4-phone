// TE4 2.0 — étape 3 : le brief du matin (outil nouvelleJournee).
// Tout ce qui est privé (noms, banque, entourage) vient de la base, jamais de ce fichier.
const J = globalThis.__TE4J;

J.JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
J.MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
J.dateLongue = d => { const x = new Date(d + "T12:00:00Z"); return `${J.JOURS[x.getUTCDay()]} ${x.getUTCDate() === 1 ? "1er" : x.getUTCDate()} ${J.MOIS[x.getUTCMonth()]} ${x.getUTCFullYear()}`; };
J.joursEntre = (a, b) => Math.round((new Date(b + "T12:00:00Z") - new Date(a + "T12:00:00Z")) / 86400000);
J.dansPeriode = (d, du, au) => d >= du && d <= (au || du);
J.norm = s => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// ---------- où on est, et ce que la journée permet ----------
J.contexteDuJour = function (C) {
  const d = C.date, ville = C.ville || "";
  const seg = ((C.programme && C.programme.segments) || []).find(s => J.dansPeriode(d, s.du, s.au)) || null;
  const perso = (C.calendrier || []).find(r => r.type === "perso" && J.dansPeriode(d, r.date_debut, r.date_fin) && (!r.lieu || J.norm(ville).includes(J.norm(r.lieu)) || !ville));
  const tournoisVille = (C.tournois || []).filter(t => t.ville && J.norm(ville).includes(J.norm(t.ville)) || (t.ville && J.norm(t.ville).includes(J.norm(ville)) && ville));
  const sesTournois = new Set([...(C.programme && C.programme.tournois && C.programme.tournois.joueur || []), ...(C.programme && C.programme.tournois && C.programme.tournois.partenaire || [])]);
  const enTournoi = tournoisVille.some(t => sesTournois.has(t.id)) || (seg && seg.contexte === "tournoi");
  let contexte = C.contexte || (seg && seg.contexte) || (perso ? "vacances" : enTournoi ? "tournoi" : /antibes|cap d'antibes|juan/i.test(ville) ? "maison" : "tournoi");
  if (C.voyage) contexte = "voyage";
  const lieux = { tournoi: ["tournoi", "hotel", "restaurant", "ville"], maison: ["maison", "restaurant", "ville"], vacances: ["vacances", "restaurant", "hotel", "ville"], voyage: ["voyage", "hotel"] }[contexte] || ["ville"];
  const ensemble = C.avecPartenaire !== undefined && C.avecPartenaire !== null ? !!C.avecPartenaire : seg ? seg.partenaire === "ensemble" : true;
  return { contexte, lieux, ensemble, segment: seg, perso, tournoisVille };
};

// ---------- les UE ----------
J.blocUE = function (C, ctx) {
  const m = J.mPluie(C.ville, J.mois(C.date));
  const t = J.tirageUE(C.date, C.ville, m);
  if (!t.ue) return { taille: null, tirage: t };
  const choix = J.choisirPiste(C.date, t.ue, C.pistes || [], C.ueHistorique || [],
    { lieux: ctx.lieux, ensemble: ctx.ensemble, partenaire: true, conditions: C.conditions || [] });
  if (!choix) return { taille: t.ue, tirage: t, piste: null };
  // des personnes possibles pour la piste (jamais toujours les mêmes)
  const qui = [];
  const ent = (C.entourage && C.entourage.personnes) || [];
  const r = J.PyRandom(`TE4-UE-QUI|${C.date}`);
  for (const g of choix.piste.qui) {
    const groupe = { team: "team", team_partenaire: "team_partenaire", famille: "famille" }[g];
    if (!groupe) continue;
    const cand = ent.filter(p => p.groupe === groupe && !p.exclu);
    if (cand.length) qui.push(`${r.choice(cand).nom} (${groupe === "team" ? "ta team" : groupe === "famille" ? "ta famille" : "la team de ta compagne"}), par exemple`);
  }
  return { taille: t.ue, tirage: t, piste: choix.piste, secours: choix.secours, qui };
};

// ---------- les gens à croiser (cercles, présence, pas toujours les mêmes) ----------
J.surLeSite = function (C) {
  // encore en lice : ceux qui ont gagné leur dernier match connu du tournoi en cours (ou pas encore joué)
  const res = { enLice: [], partis: [] };
  for (const t of (C.tournoisEnCours || [])) {
    const ms = (C.matchs || []).filter(m => m.tournoi_id === t.id);
    const derniers = new Map();
    for (const m of ms.sort((a, b) => (a.ordre || 0) - (b.ordre || 0))) {
      derniers.set(J.norm(m.joueur_a), [m.joueur_a, m]); derniers.set(J.norm(m.joueur_b), [m.joueur_b, m]);
    }
    const moi = new Set((C.exclusSite || []).map(J.norm));
    for (const [cle, [nom, m]] of derniers) {
      if (moi.has(cle)) continue;
      if (J.norm(m.vainqueur) === cle) res.enLice.push({ nom, circuit: t.circuit || m.circuit, tournoi: t.id });
      else res.partis.push({ nom, circuit: t.circuit || m.circuit, tournoi: t.id, tour: m.tour, ordre: m.ordre });
    }
  }
  return res;
};
J.aCroiser = function (C, site) {
  const cercles = (C.cercles && C.cercles.joueurs) || [];
  const presents = new Set(site.enLice.map(x => J.norm(x.nom)));
  // les battus du dernier tour restent un ou deux jours
  const partisRecents = new Set(site.partis.filter(x => (C.derniersTours || []).includes(x.tour)).map(x => J.norm(x.nom)));
  const recents = new Map();
  for (const h of (C.croisesHistorique || []).filter(h => h.date < C.date && J.joursEntre(h.date, C.date) <= 4)) for (const n of h.noms) recents.set(n, (recents.get(n) || 0) + 1);
  // avec les relations (13-relations.js), le poids vient des deux jauges ; sinon, du cercle
  const rel = j => C.relations ? C.relations.parCle.get(J.cleNom(j.nom)) : null;
  // un « toi » bas reste privé : il ne la cherche pas (moins de croisements), jamais de croisement gênant
  const poidsRel = r => { const v = Math.max(r.data.toi == null ? 0 : r.data.toi, r.data.lui); return (v >= 85 ? 10 : v >= 70 ? 5 : v >= 58 ? 2.5 : v >= 45 ? 1 : 0.8) * (J.toiPrive && J.toiPrive(r.data) ? 0.4 : 1); };
  const poids = j => (rel(j) ? poidsRel(rel(j)) : j.cercle === "proche" ? 10 : j.cercle === "copain" ? 5 : j.cercle === "connaissance" ? 2 : 1) * (j.francais ? 1.5 : 1) * (j.aimeParler ? 1.6 : 1);
  const ici = x => presents.has(J.norm(x.nom)) || partisRecents.has(J.norm(x.nom));
  const candidats = cercles.filter(j => ici(j) || j.toujoursLa);
  // les présents avec une vraie relation (amis, ou une tension) entrent aussi dans le tirage
  for (const x of site.enLice.concat(site.partis.filter(p => (C.derniersTours || []).includes(p.tour)))) {
    const r = rel(x); if (!r || candidats.some(j => J.norm(j.nom) === J.norm(x.nom))) continue;
    const v = Math.max(r.data.toi == null ? 0 : r.data.toi, r.data.lui);
    // une tension ne vient que de ce que la personne pense de lui (« lui/elle » bas), jamais de son avis privé
    if ((v >= 58 && !(J.toiPrive && J.toiPrive(r.data))) || r.data.lui <= 44) candidats.push({ nom: x.nom, cercle: "relation", circuit: x.circuit });
  }
  const autres = site.enLice.filter(x => !candidats.some(j => J.norm(j.nom) === J.norm(x.nom)) && !cercles.some(j => J.norm(j.nom) === J.norm(x.nom))).map(x => ({ nom: x.nom, cercle: "autre", circuit: x.circuit }));
  const pool = candidats.concat(autres);
  const r = J.PyRandom(`TE4-CROISER|${C.date}`), choisis = [];
  for (let k = 0; k < 3 && pool.length; k++) {
    const w = pool.map(j => j.cercle === "proche" ? poids(j) : poids(j) / (1 + 2 * (recents.get(j.nom) || 0)));
    const tot = w.reduce((a, b) => a + b, 0); let x = r.random() * tot, i = 0;
    while (i < pool.length - 1 && x >= w[i]) { x -= w[i]; i++; }
    choisis.push(pool.splice(i, 1)[0]);
  }
  return choisis;
};

// ---------- la salle de presse du jour ----------
J.salleDePresse = function (C, ctx) {
  const js = (C.journalistes || []).filter(j => !j.data || j.data.actif !== false);
  if (ctx.contexte !== "tournoi" || !js.length || C.joueurIci === false) return null;
  const semaine = (C.presseHistorique || []).filter(h => h.date < C.date && J.joursEntre(h.date, C.date) < 7);
  const compte = new Map(); for (const h of semaine) for (const n of h.noms) compte.set(n, (compte.get(n) || 0) + 1);
  const pays = (C.tournoisEnCours && C.tournoisEnCours[0] && C.tournoisEnCours[0].pays) || "";
  const enFrance = /France|Monaco/i.test(pays) || /Paris|Monte-Carlo|Monaco|Lyon|Metz/i.test(C.ville);
  const r = J.PyRandom(`TE4-PRESSE|${C.date}`);
  const pool = js.filter(j => (compte.get(j.titre) || 0) < 2).map(j => ({ j, w: (j.data && j.data.langue === "fr" ? (enFrance ? 3 : 1.3) : (enFrance ? 1 : 2)) / (1 + (compte.get(j.titre) || 0)) }));
  const out = [];
  for (let k = 0; k < 4 && pool.length; k++) {
    const tot = pool.reduce((a, b) => a + b.w, 0); let x = r.random() * tot, i = 0;
    while (i < pool.length - 1 && x >= pool[i].w) { x -= pool[i].w; i++; }
    out.push(pool.splice(i, 1)[0].j);
  }
  return { journalistes: out, dejaDeuxFois: [...compte].filter(([, n]) => n >= 2).map(([n]) => n) };
};

// ---------- la vie du circuit (hors UE) ----------
J.SUJETS_DEBAT = ["le calendrier trop chargé", "le partage des revenus des Grands Chelems", "l'arbitrage électronique", "la chaleur et les horaires", "les balles qui changent d'un tournoi à l'autre", "les exhibitions de l'Arabie saoudite", "les sessions de nuit", "le temps entre les points", "les tournois obligatoires", "les courts qui se ressemblent tous"];
J.SUJETS_DEBAT_EN = ["the overloaded calendar", "how Grand Slam revenue is shared", "electronic line calling", "heat and scheduling", "balls that change from one event to the next", "Saudi Arabia's exhibitions", "night sessions", "the time between points", "mandatory tournaments", "courts that all play the same"];
J.SUJETS_EXHIB = ["une exhibition à Riyad, organisée par l'Arabie saoudite", "une exhibition de fin d'année en Asie", "une exhibition caritative à New York", "un tournoi par équipes de décembre", "une exhibition sur gazon avant Wimbledon", "une exhibition en Amérique du Sud"];
J.SUJETS_EXHIB_EN = ["an exhibition in Riyadh, organised by Saudi Arabia", "a year-end exhibition in Asia", "a charity exhibition in New York", "a December team event", "a grass-court exhibition before Wimbledon", "an exhibition in South America"];
// les titres en anglais : pour « À la une » d'ATP·WTA Live (l'appli est en anglais)
J.VIE_PUBLIQUE_EN = { "annonce ses fiançailles": w => w ? "announces her engagement" : "announces his engagement", "s'est mariée": () => "gets married", "s'est marié": () => "gets married", "annonce une grossesse": () => "announces she is expecting a baby", "annonce qu'il va être papa": () => "announces he is going to be a father" };
J.VIE_PUBLIQUE = ["annonce ses fiançailles", "s'est mariée", "s'est marié", "annonce qu'il va être papa", "annonce une grossesse"];
J.vieDuCircuit = function (C) {
  const banque = (C.circuitBanque || []).filter(c => c.rythme);
  const out = [];
  const exclus = new Set([...(C.exclusCircuit || [])]);
  const wta = (C.classementWTA || []).filter(j => !exclus.has(j.nom)), atp = (C.classementATP || []).filter(j => !exclus.has(j.nom));
  const mois = J.mois(C.date), dec = mois === 12;
  const deja = new Set((C.circuitHistorique || []).filter(h => J.joursEntre(h.date, C.date) < 60).map(h => h.sujet));
  for (const c of banque) {
    let p = c.rythme / 330;
    if (c.theme === "exhibition") p = dec ? c.rythme * 0.45 / 31 : c.rythme * 0.55 / 334;
    if (c.theme === "vie-publique" && (dec || mois === 7)) p *= 1.6;
    const r = J.PyRandom(`TE4-CIRCUIT|${C.date}|${c.id}`);
    if (r.random() >= p) continue;
    const pick = (lst, f) => { const l = lst.filter(f).filter(j => !deja.has(j.nom)); return l.length ? r.choice(l) : null; };
    let ev = null, top = j => j.rang <= 30, top100 = j => j.rang <= 100;
    switch (c.theme) {
      case "forfait": { const j = pick(wta, top); if (j) ev = { sujet: j.nom, circuit: "WTA", titre: `${j.nom} déclare forfait pour son prochain tournoi`, titre_en: `${j.nom} withdraws from her next tournament`, effet: "forfait" }; break; }
      case "pause": { const j = pick(wta, top100); if (j) ev = { sujet: j.nom, circuit: "WTA", titre: `${j.nom} annonce une pause de plusieurs mois`, titre_en: `${j.nom} announces a break from the tour`, effet: "pause", semaines: r.choice([6, 8, 10, 12, 16]) }; break; }
      case "retour": { const abs = (C.circuitHistorique || []).filter(h => h.effet === "pause" && J.joursEntre(h.date, C.date) >= 7 * (h.semaines || 8)).map(h => h.sujet).filter(n => !deja.has(n)); if (abs.length) { const n = r.choice(abs); ev = { sujet: n, circuit: "WTA", titre: `${n} annonce son retour sur le circuit`, titre_en: `${n} announces her return to the tour`, effet: "retour" }; } break; }
      case "retraite": { const j = pick(wta, x => x.age >= 32 && x.rang <= 150); if (j) ev = { sujet: j.nom, circuit: "WTA", titre: `${j.nom} annonce que ${C.date.slice(0, 4)} sera sa dernière saison`, titre_en: `${j.nom} announces ${C.date.slice(0, 4)} will be her final season`, effet: "retraite" }; break; }
      case "entraineur": { const j = pick(r.random() < 0.5 ? wta : atp, top); if (j) ev = { sujet: j.nom, titre: `${j.nom} se sépare de son entraîneur`, titre_en: `${j.nom} splits with ${wta.includes(j) ? "her" : "his"} coach` }; break; }
      case "vie-publique": { const j = pick(r.random() < 0.5 ? wta : atp, j2 => j2.rang <= 60); if (j) { const w = wta.includes(j); const v = w ? r.choice(["annonce ses fiançailles", "s'est mariée", "annonce une grossesse"]) : r.choice(["annonce ses fiançailles", "s'est marié", "annonce qu'il va être papa"]); ev = { sujet: j.nom, titre: `${j.nom} ${v}`, titre_en: `${j.nom} ${J.VIE_PUBLIQUE_EN[v](w)}`, effet: v === "annonce une grossesse" ? "pause" : null, semaines: v === "annonce une grossesse" ? 52 : undefined }; } break; }
      case "incident": { const enLice = (C.siteEnLice || []).filter(x => !exclus.has(x)); if (enLice.length) { const n = r.choice(enLice); ev = { sujet: n, titre: `Incident pendant le match de ${n}`, titre_en: `Flashpoint in ${n}'s match`, note: "avec l'arbitre, le public ou une poignée de main ; jamais ses propres matchs (le jeu)" }; } break; }
      case "tension": { const a = pick(atp.concat(wta), top), b = a && pick((atp.includes(a) ? atp : wta).filter(x => x.nom !== a.nom), top); if (a && b) ev = { sujet: a.nom, titre: `${a.nom} et ${b.nom} se répondent par médias interposés`, titre_en: `${a.nom} and ${b.nom} trade barbs in the media`, lien: { a: a.nom, b: b.nom, ecart: -(4 + r.randrange(0, 5)), pourquoi: (wta.includes(a) ? "elles" : "ils") + " se sont répondu par médias interposés" } }; break; }
      case "amitie": {
        // deux joueurs (ou deux joueuses) qui se rapprochent : souvent du même pays
        const lst = r.random() < 0.5 ? atp : wta, a = pick(lst, j2 => j2.rang <= 80);
        if (a) { const meme = lst.filter(x => x.nom !== a.nom && x.rang <= 120 && a.pays && x.pays === a.pays && !deja.has(x.nom)); const b = meme.length && r.random() < 0.6 ? r.choice(meme) : pick(lst.filter(x => x.nom !== a.nom), j2 => j2.rang <= 120);
          if (b) { const k = r.choice(["entrainement", "double", "soiree"]); const t = { entrainement: `${a.nom} et ${b.nom} s'entraînent ensemble cette semaine`, double: `${a.nom} et ${b.nom} font équipe en double`, soiree: `${a.nom} et ${b.nom}, de plus en plus proches en dehors du court` }[k];
            ev = { sujet: a.nom, titre: t, titre_en: { entrainement: `${a.nom} and ${b.nom} train together this week`, double: `${a.nom} and ${b.nom} team up in doubles`, soiree: `${a.nom} and ${b.nom} growing close off the court` }[k], lien: { a: a.nom, b: b.nom, ecart: 3 + r.randrange(0, 4), pourquoi: (lst === wta ? { entrainement: "elles se sont entraînées ensemble", double: "elles ont fait équipe en double", soiree: "elles se sont rapprochées en dehors du court" } : { entrainement: "ils se sont entraînés ensemble", double: "ils ont fait équipe en double", soiree: "ils se sont rapprochés en dehors du court" })[k] } }; } }
        break; }
      case "debat": { const x = r.choice(J.SUJETS_DEBAT); ev = { sujet: "debat-" + C.date, titre: `Le débat du moment : ${x}`, titre_en: `The debate of the moment: ${J.SUJETS_DEBAT_EN[J.SUJETS_DEBAT.indexOf(x)] || x}` }; break; }
      case "exhibition": { const x = r.choice(J.SUJETS_EXHIB); ev = { sujet: "exhib-" + C.date, titre: `Nouvelle exhibition annoncée : ${x}`, titre_en: `New exhibition announced: ${J.SUJETS_EXHIB_EN[J.SUJETS_EXHIB.indexOf(x)] || x}`, note: "une invitation pour lui ou pour elle serait un autre UE" }; break; }
      case "declaration": { const j = pick(atp.concat(wta), top); if (j) ev = { sujet: j.nom, titre: `La phrase de ${j.nom} qui fait réagir`, titre_en: `${j.nom}'s comments spark debate`, note: "dans l'esprit de sa fiche, jamais une accusation grave d'un vrai joueur" }; break; }
      default: break;
    }
    if (ev) { ev.type = c.theme; ev.id = c.id; out.push(ev); deja.add(ev.sujet); }
  }
  return out.slice(0, 2);
};

// ---------- les scores qui racontent quelque chose ----------
J.scoreRemarquable = function (m) {
  const s = (m.score || "").trim(); if (!s) return null;
  const sets = s.split(/\s+/).filter(x => /^\d+[\/-]\d+/.test(x)).map(x => { const g = x.match(/^(\d+)[\/-](\d+)(?:\((\d+)\))?/); return [+g[1], +g[2], g[3] !== undefined]; });
  if (!sets.length) return null;
  // le score est donné du point de vue du vainqueur
  const perdus = sets.filter(([a, b]) => a < b).length, tb = sets.filter(x => x[2] || (x[0] + x[1] === 13)).length;
  if (sets.length === 5 && sets[0][0] < sets[0][1] && sets[1][0] < sets[1][1]) return "remonté de deux sets à rien";
  if (sets.length >= 3 && sets.slice(0, sets.length - 1).filter(([a, b]) => a < b).length >= 1 && sets.length === 5) return "en cinq sets";
  if (tb >= 3) return `${tb} jeux décisifs`;
  if (sets.length >= 2 && sets.every(([a, b]) => b === 0)) return "sans perdre un jeu";
  if (/ab|abandon/i.test(s)) return "sur abandon";
  return null;
};

// ---------- le brief ----------
J.brief = function (C) {
  const ctx = J.contexteDuJour(C);
  const L = [], N = C.noms || {};
  const ent = (C.entourage && C.entourage.personnes) || [];
  L.push(`BRIEF DU MATIN — ${J.dateLongue(C.date)} · ${C.ville}${ctx.segment && ctx.segment.titre ? " (" + ctx.segment.titre + ")" : ""}`);
  L.push("Pour toi seulement : rien de ce brief ne se dit tel quel dans le récit. Ce qui s'est passé dans le chat prime toujours.");
  // 1.1 : la santé du serveur, seulement quand quelque chose bloquait, manquait ou a été réparé ce matin
  if ((C.sante || []).length) { L.push(""); L.push("SANTÉ DU SERVEUR (pour toi ; si un résultat ci-dessous contredit ce que le chat a raconté, le chat prime : signale-le en une ligne hors-jeu) :"); for (const s of C.sante) L.push("- " + s); }

  // météo + UE
  const meteo = J.meteoDuJour(C.date, C.ville, { canon: C.meteoCanon || {} });
  const ue = J.blocUE(C, ctx);
  L.push("");
  L.push(`MÉTÉO (${C.ville}) : ${meteo.texte}${meteo.normale != null && !meteo.canon ? ` (normale ${meteo.normale} °C)` : ""}${meteo.canicule ? " — canicule : la chaleur se vit (entraînements tôt ou tard, glace aux changements de côté, nuits chaudes)" : ""}.`);
  L.push(meteo.pluie ? `PLUIE : oui, ${meteo.intensite}, ${meteo.moment} (TENNIS_ET_MONDE § 12). Jamais un UE, pas de bandeau.` : "PLUIE : non.");
  if (!ue.taille) L.push("UE DU JOUR : aucun. Fin de journée : « UE du jour : aucun ».");
  else {
    const band = { PETIT: "🟢🟢PETIT UNEXPECTED EVENT 🟢🟢", GROS: "⚠️⚠️⚠️ GROS UNEXPECTED EVENT⚠️⚠️⚠️", MEGA: "🆘🆘🆘 MEGA UNEXPECTED EVENT 🆘🆘🆘" }[ue.taille];
    L.push(`UE DU JOUR : ${ue.taille} (bandeau exact : ${band}), à n'importe quel moment de la journée, jamais annoncé.`);
    if (ue.piste) {
      L.push(`  La piste : « ${ue.piste.texte} » (${ue.piste.theme} ; ton ${ue.piste.ton}).${ue.piste.note ? " " + ue.piste.note : ""}`);
      if (ue.qui && ue.qui.length) L.push(`  Qui : ${ue.qui.join(" ; ")}.`);
      if (ue.secours) L.push(`  Si elle ne tient pas aujourd'hui : « ${ue.secours.texte} »${ue.secours.note ? " (" + ue.secours.note + ")" : ""}.`);
      L.push("  Tu la racontes avec tes mots, au bon moment. Un UE crée du nouveau (jamais un fait prévu de l'ETAT), touche ma team, ma compagne, ma famille ou moi, et quelqu'un doit décider.");
    }
  }

  // le calendrier du jour
  const cal = (C.calendrier || []).filter(r => r.type !== "tournoi" && (r.date_debut === C.date || (r.date_fin && J.dansPeriode(C.date, r.date_debut, r.date_fin) && r.type === "perso")));
  if (cal.length) { L.push(""); L.push("AUJOURD'HUI DANS LE CALENDRIER :"); for (const r of cal) L.push(`- ${r.titre}${r.lieu ? " (" + r.lieu + ")" : ""}${r.details && r.details.note ? " — " + r.details.note : ""}`); }

  // programme et ordre de jeu
  if (C.programmeTexte && C.programmeTexte.length) { L.push(""); L.push("PROGRAMME :"); for (const x of C.programmeTexte) L.push("- " + x); }
  if (C.odjAujourdhuiTexte) { L.push(""); L.push("ORDRE DE JEU D'AUJOURD'HUI (publié hier à 14h ; tout le monde le connaît) :"); L.push(C.odjAujourdhuiTexte); }
  if (C.odjDemainTexte) { L.push(""); L.push("ORDRE DE JEU DE DEMAIN (il sort à 14h, heure locale : pas avant, ni dans le récit ni ailleurs) :"); L.push(C.odjDemainTexte); }

  // à relire, suspens
  const ar = (C.arelire || []).filter(a => J.dansPeriode(C.date, a.data.du || "0000", a.data.au || "9999") && (!a.data.rappel || a.data.rappel <= C.date));
  const relire = ar.filter(a => (a.data.sorte || "relire") === "relire"), suspens = ar.filter(a => a.data.sorte === "suspens");
  // le match de la compagne qu'aucun outil n'a joué : le serveur l'a joué hier soir pour que le tableau avance ; c'est le résultat officiel
  for (const s of C.wtaSecours || []) { L.push(""); L.push(`LE MATCH ${J.de(String((C.noms && C.noms.partenaireCourt) || "ta compagne")).toUpperCase()} DU ${J.dateLongue(s.date).toUpperCase()} (${s.tournoi}, ${s.tour}) n'a pas été joué avec son outil : le serveur l'a joué. ${s.vainqueur} bat ${s.vainqueur === s.a ? s.b : s.a} ${s.score}. C'est le résultat officiel (base, téléphone) ; si le chat a raconté autre chose, signale-le en hors-jeu.`); }
  if ((C.retraitesWTA || []).length) { L.push(""); L.push(`FIN DE SAISON WTA : ${C.retraitesWTA.join(", ")} arrête${C.retraitesWTA.length > 1 ? "nt" : ""} sa carrière (à annoncer dans les jours qui viennent : un message sur ses réseaux, un communiqué, une dernière apparition ; jamais une raison inventée qui toucherait sa vie privée).`); }
  if ((C.relNotes || []).length) { L.push(""); L.push(`TA NOTE « RELATIONS » (changée par l'utilisateur, prise en compte) : ${C.relNotes.map(({ r, ch }) => `${r.data.nom} : ${ch.map(([c, x, n]) => `${c} ${x == null ? "__" : x} → ${n}`).join(", ")}`).join(" ; ")}.`); }
  // le dimanche : les lignes de la note « Relations » encore à remplir (son chiffre à lui)
  if (C.relations && new Date(C.date + "T12:00:00Z").getUTCDay() === 0) {
    const vides = [...C.relations.parCle.values()].filter(r => r.data.toi == null).map(r => r.data.nom);
    if (vides.length) { L.push(""); L.push(`CE SOIR, UNE LIGNE HORS-JEU : dans la note « Relations » de son téléphone, son chiffre est à remplir pour ${vides.slice(0, 12).join(", ")}${vides.length > 12 ? ` et ${vides.length - 12} autres` : ""}.`); }
  }
  if ((C.relNouveaux || []).length) { L.push(""); L.push(`NOUVEAUX DANS LE TOP 100 (leur ligne est dans la note « Relations » : ton chiffre part de 55, le leur est calculé) : ${C.relNouveaux.map(({ r, rang, circuit }) => `${r.data.nom} (${circuit} ${rang}e, ${J.palier(r.data.lui)})`).join(", ")}.`); }
  if ((C.nouveauxTop75ATP || []).length) { L.push(""); L.push(`DANS LE TOP 75 ATP, SANS FICHE DE PERSONNALITÉ (classement de la semaine) : ${C.nouveauxTop75ATP.map(l => `${l.nom} (${l.rang}e)`).join(", ")} : seulement leur image publique et leur jeu, rien d'inventé sur leur vie (Claude écrit leur fiche au prochain point).`); }
  if ((C.nouvellesTop200 || []).length) { L.push(""); L.push(`NOUVELLES DANS LE TOP 200 WTA (classement du jour, une première) : ${C.nouvellesTop200.map(l => `${l.nom} (${l.rang}e${l.age ? ", " + l.age + " ans" : ""}${l.pays ? ", " + l.pays : ""})`).join(", ")} : une ligne dans les nouvelles du circuit si ça a du sens (une jeune qui perce), rien d'inventé sur leur vie.`); }
  if ((C.nouvellesTop75 || []).length) { L.push(""); L.push(`DANS LE TOP 75 WTA, SANS FICHE DE PERSONNALITÉ (classement du jour) : ${C.nouvellesTop75.map(l => `${l.nom} (${l.rang}e)`).join(", ")} : seulement leur image publique et leur jeu, rien d'inventé sur leur vie (Claude écrit leur fiche).`); }
  if (relire.length) { L.push(""); L.push("À RELIRE CE MATIN :"); for (const a of relire) L.push("- " + a.texte); }
  if (J.reglesDuJour) { const rs = J.reglesDuJour(C, ctx); if (rs.length) { L.push(""); L.push(`LES SOURCES QUI SERVENT AUJOURD'HUI (le texte exact : outil regles) : ${rs.join(" ; ")}.`); } }
  if (suspens.length) { L.push(""); L.push("CE QUI RESTE EN SUSPENS (à faire revenir quand ça a du sens, pas tout d'un coup) :"); for (const a of suspens) L.push("- " + a.texte); }

  // qui est là
  const ici = ent.filter(p => (p.presence || []).some(s => J.dansPeriode(C.date, s.du, s.au)));
  if (ici.length || ctx.ensemble !== null) {
    L.push(""); L.push("QUI EST LÀ :");
    L.push(`- ${N.partenaireCourt || "Ta compagne"} : ${ctx.ensemble ? "avec toi" : "pas avec toi (téléphone, messages)"}${ctx.segment && ctx.segment.partenaireNote ? " — " + ctx.segment.partenaireNote : ""}.`);
    const parGroupe = {}; for (const p of ici) (parGroupe[p.groupe] = parGroupe[p.groupe] || []).push(p.court || p.nom);
    const nomsG = { team: "Ta team", team_partenaire: "Sa team", famille: "Ta famille", famille_partenaire: "Sa famille", amis: "Amis" };
    for (const [g, l] of Object.entries(parGroupe)) L.push(`- ${nomsG[g] || g} : ${l.join(", ")}.`);
  }

  // 1.2 : la mémoire de la carrière (31-memoire.js) : les lieux d'ici, le guide du tournoi, un fil jamais fermé ; plus bas, le face-à-face et une de ses phrases
  let MEMO = { lieux: [], presse: [], journee: {} };
  if (J.memoireDuJour && (C.memoireFiches || []).length) { try { MEMO = J.memoireDuJour(C, ctx, J.salleDePresse(C, ctx)); } catch (e) { MEMO = { lieux: [], presse: [], journee: {} }; } }
  for (const l of MEMO.lieux) { L.push(""); L.push(l); }

  // sur le site
  const site = J.surLeSite(C);
  const croiser = ctx.contexte === "tournoi" ? J.aCroiser(C, site) : [];
  if (ctx.contexte === "tournoi" && (site.enLice.length || croiser.length)) {
    L.push(""); L.push("SUR LE SITE :");
    if (site.enLice.length) L.push(`- Encore en lice : ${site.enLice.map(x => x.nom).join(", ")}.`);
    const relDe = j => C.relations ? C.relations.parCle.get(J.cleNom(j.nom)) : null, an = C.date.slice(0, 4);
    const perso = j => { const p = C.persoDe ? C.persoDe(j.nom) : null; return p ? ` [sa personnalité : ${p.replace(/\.$/, "")}]` : ""; };
    if (croiser.length) L.push(`- À croiser aujourd'hui (des idées, pas des obligations ; jamais en décor) : ${croiser.map(j => j.nom + (relDe(j) ? ` : ${J.motRelation(relDe(j), j.circuit, an)}${j.aimeParler ? " ; elle aime bien te parler : un peu de conversation, sans aller plus loin" : ""}` : j.cercle && j.cercle !== "autre" ? ` (${j.cercle}${j.aimeParler ? ", elle aime bien te parler : un peu de conversation, sans aller plus loin" : ""})` : "") + perso(j)).join(" ; ")}.`);
    // les relations qui comptent parmi les gens du site (amis, ou une tension), et les liens entre eux
    if (C.relations) {
      const vus = new Set(croiser.map(j => J.cleNom(j.nom)));
      // « ici » : les joueurs encore en lice et les battus du dernier tour (pas ceux partis depuis des jours : 6 déc. 2026, Ugo battu au 1er tour cité au 2 juin)
      const iciTous = site.enLice.concat(site.partis.filter(p => (C.derniersTours || []).includes(p.tour)));
      const notables = iciTous.filter(x => !vus.has(J.cleNom(x.nom))).map(x => ({ x, r: relDe(x) })).filter(({ r }) => r && ((Math.max(r.data.toi == null ? 0 : r.data.toi, r.data.lui) >= 70 && !(J.toiPrive && J.toiPrive(r.data))) || r.data.lui <= 44));
      const uniq = [...new Map(notables.map(n => [J.cleNom(n.x.nom), n])).values()].slice(0, 8);
      if (uniq.length) L.push(`- Tes relations qui comptent, ici : ${uniq.map(({ x, r }) => `${x.nom} : ${J.motRelation(r, x.circuit, an)}`).join(" ; ")}.`);
      const presentsTous = new Set(iciTous.map(x => J.cleNom(x.nom)));
      const entre = C.relations.autres.filter(r => presentsTous.has(J.cleNom(r.data.a)) && presentsTous.has(J.cleNom(r.data.b)) && Math.abs(r.data.valeur - 50) >= 15);
      if (entre.length) L.push(`- Entre eux, ici : ${entre.map(r => `${r.data.a} et ${r.data.b} (${J.palier(r.data.valeur)}${r.data.moments[0] ? " : " + r.data.moments[0].pourquoi : ""})`).join(" ; ")}.`);
    }
  }

  // presse
  const presse = J.salleDePresse(C, ctx);
  if (presse) {
    L.push(""); L.push(`SALLE DE PRESSE (si tu as une conférence) : ${presse.journalistes.map(j => j.titre.includes(" — ") || !(j.data && j.data.media) ? j.titre : `${j.titre} (${j.data.media})`).join(" ; ")}. Les autres questions : d'autres journalistes, vrais ou inventés.${presse.dejaDeuxFois.length ? " Déjà deux fois cette semaine, pas aujourd'hui : " + presse.dejaDeuxFois.join(", ") + "." : ""}`);
  }
  if (MEMO.presse.length) { if (!presse) L.push(""); L.push(...MEMO.presse); }

  // le monde
  const circuit = J.vieDuCircuit(Object.assign({}, C, { siteEnLice: site.enLice.map(x => x.nom) }));
  // 1.1 : qui parle, où, de quoi (le serveur décide ; les mots sont au narrateur) ; les sujets hors tennis
  if ((C.declas || []).length) { L.push(""); L.push("QUI PARLE (hier soir et aujourd'hui ; on l'apprend par le téléphone, la télé, un journaliste, quelqu'un ; les mots sont à toi, dans l'esprit de la personne, jamais une accusation grave ; personne ne parle d'un match qu'il n'a pas joué comme s'il y était) :"); for (const d of C.declas) L.push("- " + d.texte); }
  if (J.texteDossiers) J.texteDossiers(L, C);
  if (C.cote && (C.cote.lignes || []).length) { L.push(""); L.push(...C.cote.lignes); L.push("  Un moment qui compte dans son pays (une punchline, un geste, un clash, la fédération, l'équipe nationale, une exhibition pour l'argent, une prise de position) : outil cote, noter."); }
  if (J.texteSujets) L.push(...J.texteSujets(C.sujets || [], C));
  if (circuit.length) { L.push(""); L.push("LE CIRCUIT AUJOURD'HUI (on l'apprend par le téléphone ou par quelqu'un ; ça ne devient un UE que si ça touche ta compagne) :"); for (const e of circuit) L.push(`- ${e.titre}${e.note ? " (" + e.note + ")" : ""}.`); }
  const remarquables = (C.matchsRecents || []).map(m => ({ m, r: J.scoreRemarquable(m) })).filter(x => x.r).slice(0, 4);
  if (remarquables.length) {
    // 1.1 : le déroulé ne s'invente plus : celui de la partie, tiré du score (24-deroule.js), toujours le même ; les points se racontent
    L.push(""); L.push("DES SCORES QUI RACONTENT QUELQUE CHOSE (le déroulé est fixé : qui breake, quand, les jeux décisifs ; les points, les émotions, les réactions se racontent quand quelqu'un en parle) :");
    for (const { m, r } of remarquables) {
      L.push(`- ${m.vainqueur} bat ${m.vainqueur === m.joueur_a ? m.joueur_b : m.joueur_a} ${m.score} : ${r}.`);
      const d = J.texteDeroule ? J.texteDeroule(m.joueur_a, m.joueur_b, m.vainqueur, m.score) : null;
      if (d) L.push(d.split("\n").filter(x => !/^\(Entre parenth/.test(x)).map(x => "    " + x).join("\n"));
    }
    L.push("  (Pour un autre match : outil tableau, avec joueur et deroule.)");
  }
  const tel = (C.actuDuJour || []).slice(0, 6);
  if (tel.length) { L.push(""); L.push("DANS LE TÉLÉPHONE AUJOURD'HUI (ce que tu peux lire, à son heure) :"); for (const a of tel) L.push(`- ${a.quand.slice(11)} ${a.titre}`); }
  // le compte X anonyme (14-anonymat.js) : le palier du jour, pour que le monde reste cohérent
  if (C.technique) { L.push(""); L.push(C.technique); }
  if (C.anonymat) { L.push(""); L.push(`TON COMPTE X ANONYME : ${C.anonymat.texte} Un post ordinaire ne change rien ; un post ou une réponse qui laisse un indice : outil anonymat (noter), avec la raison.`); }
  const tf = (C.aFaireTE4 || []).filter(x => x.date <= C.date && !x.fait);
  if (tf.length) { L.push(""); L.push("À FAIRE DANS TE4 (une ligne hors-jeu pour Lucas, une seule fois) :"); for (const x of tf) L.push("- " + x.texte); }

  return {
    texte: L.join("\n"),
    journee: {
      date: C.date, ville: C.ville, contexte: ctx.contexte, ensemble: ctx.ensemble,
      meteo: { texte: meteo.texte, tmax: meteo.tmax, pluie: meteo.pluie, intensite: meteo.intensite, canicule: meteo.canicule },
      ue: ue.taille ? { taille: ue.taille, id: ue.piste && ue.piste.id, theme: ue.piste && ue.piste.theme, ton: ue.piste && ue.piste.ton, secours: ue.secours && ue.secours.id } : null,
      croises: croiser.map(j => j.nom), presse: presse ? presse.journalistes.map(j => j.titre) : [],
      circuit: circuit, remarquables: remarquables.map(x => x.m.id),
      memoire: MEMO.journee
    }
  };
};
