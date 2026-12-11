// TE4 1.1 (11 déc. 2026) — l'outil tableau : le tableau et les scores d'un tournoi, pour le narrateur.
// Le 6 juin, après la finale, il n'a pas pu retrouver deux scores WTA de la semaine (aucun outil ne donnait un jour passé).
// WTA : le tableau du serveur, remis d'aplomb avec les résultats écrits à part ; ATP : les matchs du jeu versés dans la base.
const J = globalThis.__TE4J;

J.dateCourte = d => { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d || ""))) return ""; const x = new Date(d + "T12:00:00Z"); return `${x.getUTCDate() === 1 ? "1er" : x.getUTCDate()} ${J.MOIS[x.getUTCMonth()]}`; };
// un tableau en texte : tour par tour, qui bat qui, le score et le jour ; ce qui reste à jouer ; le parcours d'une joueuse ou d'un joueur
J.texteTableau = function (tab, opts) {
  const o = opts || {}, tours = J.toursDe(tab.taille), L = [], suivi = o.joueur ? J.slug(o.joueur) : null;
  const nomT = t => J.tourBase(tab.taille, t), depuis = o.tour ? Math.max(0, tours.findIndex(t => t === o.tour || nomT(t) === o.tour)) : Math.max(0, tours.length - 4);
  const parcours = [];
  tours.forEach((t, k) => {
    const ms = J.joueursDuTour(tab, t);
    for (const m of ms) {
      const avec = suivi && [m.a, m.b].some(n => n && J.slug(n).includes(suivi));
      if (!m.a && !m.b && /^à déterminer/.test(String(m.aLabel)) && /^à déterminer/.test(String(m.bLabel))) continue;
      const ligne = m.res && m.res.vainqueur
        ? `${m.res.vainqueur} bat ${m.res.vainqueur === m.a ? m.b : m.a} ${m.res.score || ""}${m.res.date ? " (" + J.dateCourte(m.res.date) + ")" : ""}`.replace(/\s+\(/, " (")
        : `${m.aLabel} – ${m.bLabel} : à jouer`;
      if (avec) { parcours.push(`${nomT(t)} : ${ligne}`); if (o.deroule && m.res && m.res.vainqueur && (!o.tour || t === o.tour || nomT(t) === o.tour)) { const d = J.texteDeroule(m.a, m.b, m.res.vainqueur, m.res.score); if (d) parcours.push(d.split("\n").map(x => "    " + x).join("\n")); } }
      if (k >= depuis) (L[k] = L[k] || []).push(ligne);
    }
  });
  const out = [];
  tours.forEach((t, k) => { if (L[k] && L[k].length) out.push(`${nomT(t)} :`, ...L[k].map(x => "- " + x)); });
  const fin = J.joueursDuTour(tab, "F")[0];
  if (fin && fin.res && fin.res.vainqueur) out.unshift(`Vainqueur : ${fin.res.vainqueur}.`);
  if (parcours.length) out.push("", `Le parcours de ${o.joueur} :`, ...parcours.map(x => "- " + x));
  return out.join("\n");
};
// les matchs d'un tournoi de la base, tour par tour (du dernier au premier), quand on ne connaît pas leur place dans le tableau
J.ORDRE_TOURS_BASE = ["F", "SF", "QF", "8e", "R4", "T4", "R3", "T3", "R2", "T2", "R1", "T1", "Q3", "Q2", "Q1"];
J.texteListe = function (ms, o) {
  const suivi = o && o.joueur ? J.slug(o.joueur) : null, par = {};
  for (const m of ms) (par[m.tour || "?"] = par[m.tour || "?"] || []).push(m);
  const tours = Object.keys(par).sort((x, y) => (J.ORDRE_TOURS_BASE.indexOf(x) + 99) % 99 - (J.ORDRE_TOURS_BASE.indexOf(y) + 99) % 99);
  const lig = m => m.vainqueur ? `${m.vainqueur} bat ${m.vainqueur === m.joueur_a ? m.joueur_b : m.joueur_a} ${m.score || ""}${m.date ? " (" + J.dateCourte(m.date) + ")" : ""}`.replace(/\s+\(/, " (") : `${m.joueur_a} – ${m.joueur_b} : à jouer`;
  const out = [], fin = (par.F || []).find(m => m.vainqueur);
  if (fin) out.push(`Vainqueur : ${fin.vainqueur}.`);
  for (const t of tours.slice(0, o && o.tour ? Math.max(1, tours.indexOf(o.tour) + 1) : 4)) out.push(`${t} :`, ...par[t].map(m => "- " + lig(m)));
  if (suivi) {
    const p = ms.filter(m => [m.joueur_a, m.joueur_b].some(n => n && J.slug(n).includes(suivi)));
    if (p.length) out.push("", `Le parcours de ${o.joueur} :`, ...p.flatMap(m => {
      const d = o.deroule && m.vainqueur && (!o.tour || m.tour === o.tour) ? J.texteDeroule(m.joueur_a, m.joueur_b, m.vainqueur, m.score) : null;
      return [`- ${m.tour} : ${lig(m)}`].concat(d ? [d.split("\n").map(x => "    " + x).join("\n")] : []);
    }));
  }
  return out.join("\n");
};
J.outilTableau = async function (code, args, rpc) {
  const cherche = String(args.tournoi || "").trim();
  if (!cherche) throw new Error("tournoi obligatoire (son nom ou sa ville, comme dans le CALENDRIER)");
  const L0 = await rpc("gpt_tableau", { code, annee: +args.annee || null, ids: null });
  const s = J.slug(cherche), circ = args.circuit === "ATP" || args.circuit === "WTA" ? args.circuit : null;
  const ok = (...xs) => xs.some(x => { const y = J.slug(x || ""); return y && (y === s || y.includes(s) || s.includes(y)); });
  const cal = (L0.calendrier || []).filter(c => (!circ || c.circuit === circ) && ok(c.titre, J.villeTournoi(c)));
  const bases = (L0.tournois || []).filter(t => (!circ || t.circuit === circ) && ok(t.nom));
  if (!cal.length && !bases.length) return { texte: `Aucun tournoi « ${cherche} » en ${L0.annee} (ni dans le calendrier, ni dans la base). Écris-le comme dans le CALENDRIER, ou donne l'année.` };
  const D = await rpc("gpt_tableau", { code, annee: L0.annee, ids: cal.map(c => c.id).concat(bases.map(t => t.id)) });
  const RT = J.resultatsParTournoi(D), blocs = [];
  for (const circuit of ["ATP", "WTA"]) {
    if (circ && circ !== circuit) continue;
    const c = cal.find(x => x.circuit === circuit), f = c && (D.tableaux || []).find(x => x.id === "tableau-" + c.id);
    let tab = null, titre = c ? c.titre : null;
    if (f && f.data && f.data.slots) { tab = f.data; J.reconcilierTableau(tab, RT[c.id] || []); titre = tab.titre || titre; }
    else {
      const b = (D.tournois || []).find(t => t.circuit === circuit && (!c || J.tournoiBase(c, [t])));
      if (b) {
        const ms = (D.matchs || []).filter(m => m.tournoi_id === b.id), taille = b.taille || J.tailleTableau(ms.filter(m => /^(T1|R1)$/.test(m.tour)).length * 2 || 32);
        if (ms.length) {
          tab = J.tableauDepuisBase(taille >= 96 ? 128 : taille > 32 ? 64 : 32, ms, (b.infos || {}).tableau || null); titre = b.nom;
          // un tournoi d'avant (le chat Stats, les captures) n'a pas toujours les places du tableau : alors la liste des matchs, tour par tour
          const places = Object.values(tab.resultats).filter(r => r && !r.bye).length;
          if (places < ms.filter(m => m.vainqueur).length * 0.8) { blocs.push(`${titre} ${L0.annee} — ${circuit === "WTA" ? "simple dames" : "simple messieurs"}\n${J.texteListe(ms, args)}`); continue; }
        }
      }
    }
    if (!tab) continue;
    blocs.push(`${titre} ${L0.annee} — ${circuit === "WTA" ? "simple dames" : "simple messieurs"}\n${J.texteTableau(tab, { tour: args.tour, joueur: args.joueur, deroule: !!args.deroule })}`);
  }
  if (!blocs.length) return { texte: `« ${cherche} » ${L0.annee} : aucun tableau ni résultat dans la base pour l'instant.` };
  return { texte: blocs.join("\n\n") + "\n\nCe sont les résultats officiels de la partie (base). Un score qui manque ne s'invente pas : dis-le en hors-jeu." + (args.deroule ? " Le déroulé est celui de la partie (toujours le même) : les jeux et les breaks sont fixés, les points se racontent." : "") };
};
