// TE4 1.1 (11 déc. 2026) — un dossier public qui vit tout seul (fiche type dossier) : chaque matin, peut-être une suite.
// Le serveur choisit quoi, dans la liste de la fiche (des réactions publiques, jamais une accusation nouvelle) ; le narrateur
// l'écrit, l'apprend par quelqu'un, la télé, le téléphone. La pression est forte au début, puis retombe.
// Un tournant (une démission, un vote, une sanction) ne vient jamais d'ici : s'il mûrit, le narrateur le signale en hors-jeu.
const J = globalThis.__TE4J;

J.dossiersDuJour = function (C) {
  const out = [], date = C.date;
  for (const f of C.dossiers || []) {
    const D = f.data || {};
    if (!D.depuis || date <= D.depuis || (D.jusqua && date > D.jusqua) || !Array.isArray(D.etapes)) continue;
    const age = J.joursEntre(D.depuis, date), r = J.rnd(`dossier|${f.id}|${date}`);
    const p = age <= 3 ? 0.85 : age <= 10 ? 0.55 : age <= 25 ? 0.3 : 0.15;
    if (r.random() >= p) continue;
    const faits = new Set((C.journees || []).flatMap(j => (j.dossiers || []).filter(x => x.f === f.id).map(x => x.e)));
    const libres = D.etapes.filter(e => !faits.has(e.id) && age >= (e.apres || 0) && (!e.avant || age <= e.avant) && (!e.si || faits.has(e.si)));
    if (!libres.length) continue;
    const poids = libres.map(e => e.poids || 1), tot = poids.reduce((a, b) => a + b, 0);
    let u = r.random() * tot, e = libres[0];
    for (let i = 0; i < libres.length; i++) if ((u -= poids[i]) < 0) { e = libres[i]; break; }
    out.push({ f: f.id, e: e.id, texte: `${D.nom || f.titre} — ${e.texte}` });
  }
  return out;
};
J.texteDossiers = function (L, C) {
  if (!(C.dossierDuJour || []).length) return;
  L.push("", "UN DOSSIER QUI BOUGE (public ; on l'apprend par la presse, la télé, le téléphone, quelqu'un ; les mots sont à toi ; rien de nouveau n'est reproché à personne) :");
  for (const d of C.dossierDuJour) L.push("- " + d.texte);
  const regle = (C.dossiers || []).map(f => (f.data || {}).regle).filter(Boolean)[0];
  if (regle) L.push("  " + regle);
};
