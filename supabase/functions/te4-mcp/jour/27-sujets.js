// TE4 1.1 (11 déc. 2026) — les conversations hors tennis (l'outil « SujetConversations » voulu par l'utilisateur).
// Avec la team, presque tout tournait autour du tennis, et les conversations hors tennis étaient résumées en une ligne.
// Sa banque de 400 sujets (fiche sujets-banque) : chaque matin, le brief en propose trois, pour qui est là ; un sujet sorti
// ne revient pas avant que la banque soit épuisée. Les affinités (qui aime parler de quoi) viennent de la base, jamais d'ici.
const J = globalThis.__TE4J;

J.sujetsDuJour = function (C) {
  const B = C.sujetsBanque;
  if (!B || !Array.isArray(B.categories) || !B.categories.length) return [];
  const r = J.rnd("sujets|" + C.date), deja = new Set((C.journees || []).flatMap(j => j.sujets || []));
  const tous = B.categories.flatMap(c => (c.sujets || []).map(s => ({ id: c.n + "-" + s.n, cat: c.n, titreCat: c.titre, t: s.t })));
  let libres = tous.filter(s => !deja.has(s.id));
  if (libres.length < 6) libres = tous;   // la banque est épuisée : elle repart
  // les catégories que les gens présents aiment (affinités de la base) comptent double
  const presents = (C.presents || []).map(J.norm).filter(p => p.length > 1), aff = B.affinites || {}, poidsCat = {};
  for (const [qui, cats] of Object.entries(aff)) if (presents.some(p => p.includes(J.norm(qui)) || J.norm(qui).includes(p))) for (const c of cats) poidsCat[c] = (poidsCat[c] || 1) + 1;
  const out = [], cats = new Set();
  for (let essai = 0; essai < 60 && out.length < 3 && libres.length; essai++) {
    const w = libres.map(s => (poidsCat[s.cat] || 1) * (cats.has(s.cat) ? 0.05 : 1)), tot = w.reduce((a, b) => a + b, 0);
    let u = r.random() * tot, k = 0;
    for (; k < libres.length - 1; k++) if ((u -= w[k]) < 0) break;
    const s = libres.splice(k, 1)[0];
    if (cats.has(s.cat) && out.length < 2) continue;
    cats.add(s.cat); out.push(s);
  }
  return out;
};
J.texteSujets = function (S, C) {
  if (!S.length) return [];
  return ["", "SUJETS DE CONVERSATION HORS TENNIS (la banque de l'utilisateur ; pour qui est là aujourd'hui) :",
    ...S.map(s => `- ${s.t} (${s.titreCat.toLowerCase()})`),
    `  Une vraie conversation hors tennis aujourd'hui, deux au plus, jamais trois : jouée, pas résumée (des répliques, des avis qui s'opposent, des blagues, ça part ailleurs), n'importe où (repas, voiture, salle de soins, chambre). Lucas y participe : quand on lui demande son avis, arrête-toi pour qu'il réponde ; le small talk évident, écris-le comme il parle. ${(C && C.noms && C.noms.partenaireCourt) || "Sa compagne"}, en anglais ; les autres, chacun avec sa voix. Elle peut naître d'un de ces sujets ou d'autre chose.`];
};
