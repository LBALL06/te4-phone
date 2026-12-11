// TE4 1.1 (11 déc. 2026) — les déclas : qui parle, où, de quoi. Le serveur décide ; le narrateur écrit les mots.
// La semaine de Roland-Garros : des joueurs « en conférence » alors qu'éliminés depuis longtemps (des posts écrits à l'avance),
// et rien après la demie de l'adversaire du joueur. Maintenant chaque décla a un lieu qui colle au calendrier :
// en tournoi (conférence de presse, zone mixte, interview sur le court, media day, discours de remise du trophée, table ronde)
// seulement là où il joue, le jour où il joue ; hors tournoi (entretien, émission de télé, réseau social, live, communiqué,
// vidéo YouTube, réponse spontanée, évènement d'un sponsor) pour ceux qui ne jouent pas ou plus.
const J = globalThis.__TE4J;

J.LIEUX_HORS = [["un entretien avec un journal", 25], ["un post sur ses réseaux", 25], ["une émission de télé ou un podcast", 12], ["un live (Twitch, Instagram)", 7],
  ["un communiqué", 4], ["une vidéo YouTube", 7], ["une réponse spontanée à un journaliste croisé", 12], ["un évènement d'un sponsor", 8]];
J.SUJETS_SAISON = m => m <= 1 ? ["la préparation de l'Open d'Australie", "ses objectifs de l'année"] : m <= 3 ? ["la tournée américaine sur dur", "le calendrier trop chargé"]
  : m <= 5 ? ["la terre battue", "Roland-Garros qui arrive ou qui vient de finir"] : m <= 7 ? ["le gazon et Wimbledon", "la saison sur herbe trop courte"]
  : m <= 9 ? ["l'US Open et les sessions de nuit", "la fatigue de fin d'été"] : ["la fin de saison et les Finals", "les exhibitions de l'hiver"];
J.SUJETS_DEBATS = ["l'argent des Grands Chelems et ce que touchent les joueurs", "les sessions de nuit qui finissent trop tard", "l'arbitrage électronique", "le calendrier trop chargé",
  "les balles qui changent d'un tournoi à l'autre", "la place des jeunes", "les courts tous pareils (moins de variété)", "les tournois en Arabie saoudite"];
J.estGrosTournoi = cat => /grand chelem|1000|masters|finals/i.test(String(cat || ""));

J.declasDuJour = function (C) {
  const N = C.noms || {}, date = C.date, r = J.rnd("declas|" + date), out = [], parle = new Set();
  const persos = J.persosParCle ? J.persosParCle(C.persos || [], true) : () => null;
  const rang = {}; for (const l of (C.classementATP || []).concat(C.classementWTA || [])) rang[l.nom] = l.rang;
  const ton = n => { const p = persos(n); return p ? " (son ton : sa fiche de personnalité)" : " (pas de fiche : son image publique seulement)"; };
  const court = n => String(n).split(" ").slice(-1)[0];
  // 1. après les matchs d'hier qui comptent : le perdant et le gagnant en conférence de presse, au tournoi, le soir du match
  // (un match qui ne compte que parce qu'une top 5 y joue, tôt dans un petit tournoi : seule elle parle, sauf si elle a perdu)
  const grand = m => { const gros = J.estGrosTournoi(m.categorie), gc = /grand chelem/i.test(String(m.categorie || ""));
    return (gc && ["QF", "SF", "F", "8e", "R4"].includes(m.tour)) || (gros && ["SF", "F"].includes(m.tour)) || m.tour === "F" || [m.a, m.b].some(n => n === N.joueur || n === N.partenaire); };
  const notables = (C.matchsHier || []).filter(m => grand(m) || [m.a, m.b].some(n => (rang[n] || 999) <= 5))
    .sort((x, y) => (grand(y) ? 1 : 0) - (grand(x) ? 1 : 0)).slice(0, 4);
  let n1 = 0;
  for (const m of notables) {
    const P = m.vainqueur === m.a ? m.b : m.a, V = m.vainqueur, seuleTop = !grand(m) && (rang[V] || 999) <= 5;
    for (const [qui, contre, gagne] of [[P, V, false], [V, P, true]]) {
      if (!qui || qui === N.joueur || parle.has(qui) || n1 >= 4) continue;   // le joueur, lui, parle dans le chat
      if (seuleTop && !gagne) continue;
      n1++;
      parle.add(qui);
      const contreLui = contre === N.joueur;
      const lieu = contreLui ? "sa conférence de presse d'après-match (des extraits qui tournent ; ce que le chat a déjà montré ne change pas)"
        : m.tour === "F" ? "le discours de la remise du trophée, puis la conférence de presse" : gagne ? "l'interview sur le court, puis la conférence de presse" : "la conférence de presse, le soir même";
      const sujets = (qui === N.partenaire ? ["son match", "la suite de sa saison"] : [contre === N.joueur ? `le niveau de ${court(N.joueur)}` : "son adversaire", gagne ? "la suite du tournoi" : "ce qui a manqué", "sa forme"]);
      out.push({ nom: qui, texte: `${qui} — ${lieu} (${m.tournoi || "son tournoi"}, ${m.tour}, hier : ${gagne ? "gagne" : "perd"} contre ${contre} ${m.score}) : ${sujets.join(", ")}${ton(qui)}.` });
    }
  }
  // 2. le media day d'un gros tournoi qui commence demain ou après-demain : les têtes d'affiche
  for (const c of (C.calendrier || []).filter(c => c.type === "tournoi" && J.estGrosTournoi((c.details || {}).categorie) && [1, 2].includes(J.joursEntre(date, c.date_debut)))) {
    const tetes = (c.circuit === "WTA" ? C.classementWTA : C.classementATP || []).filter(l => l.rang <= 8 && l.nom !== N.joueur && !parle.has(l.nom)).slice(0, 3);
    for (const l of tetes) { parle.add(l.nom); out.push({ nom: l.nom, texte: `${l.nom} — le media day de ${c.titre} (avant le tournoi) : ses ambitions, ${J.SUJETS_SAISON(+date.slice(5, 7))[0]}${ton(l.nom)}.` }); }
  }
  // 3. hors tournoi, une à trois personnes qui ne jouent pas aujourd'hui (jamais la même deux fois en dix jours),
  //    chacune à un endroit et sur un sujet différents ; après un titre du joueur, on parle surtout de lui (sa place dans le débat, son jeu)
  const recents = new Set((C.journees || []).filter(j => j.date >= J.addDays(date, -10)).flatMap(j => (j.declas || []).map(d => d.nom)));
  const joue = new Set((C.matchsHier || []).flatMap(m => [m.a, m.b]));
  for (const t of (C.odjDuJour || [])) for (const m of t.matchs || []) { joue.add(m.a); joue.add(m.b); }
  const titre = N.joueur && (C.matchsHier || []).concat(C.matchs || []).find(m => m.tour === "F" && m.vainqueur === N.joueur && m.date && m.date >= J.addDays(date, -3) && m.date < date);
  const cands = (C.persos || []).map(p => p.nom).filter(n => n && n !== N.joueur && n !== N.partenaire && !parle.has(n) && !recents.has(n) && !joue.has(n) && (rang[n] || 999) <= 60);
  const k = titre ? 1 + r.randbelow(3) : r.random() < 0.35 ? 0 : r.random() < 0.7 ? 1 : 2;
  const lieuxPris = new Set(), sujetsPris = new Set();
  const surLui = titre ? [`la finale de ${court(N.joueur)} (${titre.tournoi || "son titre"}) et sa place dans le débat : le meilleur du moment, ou plus ?`, `le jeu de ${court(N.joueur)} : son retour, ses passings, les coups qu'il invente`,
    `ce que le titre de ${court(N.joueur)} change pour les autres (la suite de la saison, le gazon)`] : [];
  for (let i = 0; i < k && cands.length; i++) {
    const n = cands.splice(r.randbelow(cands.length), 1)[0];
    let lieu = "", sujet = "";
    for (let e = 0; e < 8 && (!lieu || lieuxPris.has(lieu)); e++) lieu = J.tirerPoids ? J.tirerPoids(J.LIEUX_HORS.map(x => [x[0], x[1], x[0]]), r)[0] : J.LIEUX_HORS[i % J.LIEUX_HORS.length][0];
    for (let e = 0; e < 12 && (!sujet || sujetsPris.has(sujet)); e++) {
      const u = r.random();
      sujet = titre && (i === 0 || u < 0.5) ? r.choice(surLui) : u < 0.8 ? r.choice(J.SUJETS_DEBATS) : r.random() < 0.6 ? J.SUJETS_SAISON(+date.slice(5, 7))[r.randbelow(2)] : N.joueur && r.random() < 0.5 ? `le retour au sommet de ${court(N.joueur)}` : "sa propre saison";
    }
    lieuxPris.add(lieu); sujetsPris.add(sujet);
    out.push({ nom: n, texte: `${n} — ${lieu}, hors tournoi : ${sujet}${ton(n)}${N.joueur && sujet.includes(court(N.joueur)) ? ` ; sur lui : outil regles, « le jeu de ${N.joueur} »` : ""}.` });
  }
  return out;
};
