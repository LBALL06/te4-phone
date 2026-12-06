// TE4 2.0 — la jauge d'anonymat du compte X anonyme du joueur (0 = personne ne se doute, 100 = grillé).
// Calibrée sur de vrais comptes secrets de sportifs : poster normalement ne fait rien ; ce qui grille, ce sont les indices
// (une info que seul lui peut connaître, se défendre, des abonnements que seul lui aurait) ; une énorme erreur fait tout sauter.
// Le pseudo du compte vient de la base (fiche noms, compteX) : aucun nom dans ce fichier.
const J = globalThis.__TE4J;

J.ANO = { id: "anonymat-x", seuilTemps: 40, joursParPoint: 7, plafondJour: 25, gardeHistorique: 12 };
J.ANO_SORTES = { petit: [2, 5], gros: [10, 20], enorme: [30, 100], baisse: [-15, -1] };
J.ANO_PALIERS = [
  [100, "grillé", "personne ne peut le prouver, mais tout le monde « sait » : une blague qui revient, une tendance quand le compte poste ; on le lui demande en riant ; ça ne redescend plus"],
  [80, "une rumeur dans les médias", "un média en parle comme d'une rumeur, sans preuve ; la question peut tomber en conférence ; les fans comparent les indices"],
  [60, "des fans le taguent", "des comptes de fans comparent les indices et taguent le compte ; un proche peut lui demander « c'est toi ? »"],
  [40, "des blagues, un fil d'indices", "des blagues (« c'est lui ou quoi ») et un fil d'indices dans un coin de X ; aucun média, aucun proche n'est au courant"],
  [20, "une remarque isolée", "un ou deux comptes relèvent une coïncidence, sans suite ; personne ne tague le compte"],
  [0, "personne ne se doute de rien", "rien : le compte est un fan parmi d'autres"],
];
J.anoPalier = v => J.ANO_PALIERS.find(p => v >= p[0]);
J.anoVide = () => ({ valeur: 0, depuis: null, historique: [] });

// le temps : sous 40, −1 par semaine sans nouvel indice ; au-dessus, ce qui a été repéré reste en ligne
J.anoTemps = function (A, date) {
  if (!A.depuis || A.valeur <= 0 || A.valeur >= J.ANO.seuilTemps || A.valeur >= 100) return 0;
  const semaines = Math.floor(J.joursEntre(A.depuis, date) / J.ANO.joursParPoint);
  if (semaines <= 0) return 0;
  const avant = A.valeur;
  A.valeur = Math.max(0, A.valeur - semaines);
  A.depuis = J.addDays(A.depuis, semaines * J.ANO.joursParPoint);
  if (A.valeur !== avant) A.historique = [{ date, ecart: A.valeur - avant, sorte: "temps", raison: "le temps : aucun nouvel indice", avant, apres: A.valeur }].concat(A.historique || []).slice(0, J.ANO.gardeHistorique);
  return A.valeur - avant;
};

J.anoNoter = function (A, date, sorte, ecart, raison) {
  if (!J.ANO_SORTES[sorte]) throw new Error("sorte : petit, gros, enorme ou baisse (un post ordinaire ne se note pas)");
  if (!String(raison || "").trim()) throw new Error("raison obligatoire (l'indice, en quelques mots)");
  if (A.valeur >= 100) return { refus: "Le compte est grillé (100) : ça ne bouge plus." };
  J.anoTemps(A, date);
  const [lo, hi] = J.ANO_SORTES[sorte];
  let e = Math.max(lo, Math.min(hi, Math.round(+ecart || (sorte === "baisse" ? -3 : lo))));
  if (sorte === "petit" || sorte === "gros") {
    const deja = (A.historique || []).filter(h => h.date === date && (h.sorte === "petit" || h.sorte === "gros")).reduce((s, h) => s + h.ecart, 0);
    e = Math.max(0, Math.min(e, J.ANO.plafondJour - deja));
    if (!e) return { refus: `Déjà +${deja} aujourd'hui : le plafond du jour est atteint (+${J.ANO.plafondJour}, hors énorme erreur).` };
  }
  const avant = A.valeur;
  let apres = Math.max(0, Math.min(100, avant + e));
  if (sorte === "enorme") apres = Math.max(apres, 80);
  A.valeur = apres;
  if (e > 0) A.depuis = date;
  else if (!A.depuis) A.depuis = date;
  A.historique = [{ date, ecart: apres - avant, sorte, raison: String(raison).trim().slice(0, 200), avant, apres }].concat(A.historique || []).slice(0, J.ANO.gardeHistorique);
  return { avant, apres };
};

J.anoTexte = function (A, compte) {
  const p = J.anoPalier(A.valeur);
  return `${compte} sur X : ${A.valeur}/100 — ${p[1]}. Ce que fait le monde à ce palier : ${p[2]}.`;
};

// la note du téléphone (Notes), relue par le joueur ; il ne la change pas (le serveur la réécrit)
J.anoNote = function (A, compte, date) {
  const p = J.anoPalier(A.valeur);
  const L = [`Anonymat de ${compte}`, "", `${A.valeur}/100 · ${p[1]}`, "", `Ce que ça veut dire : ${p[2]}.`, "",
    "0-19 personne ne se doute · 20-39 une remarque isolée · 40-59 des blagues, un fil d'indices · 60-79 des fans te taguent · 80-99 une rumeur dans les médias · 100 grillé", ""];
  const H = (A.historique || []).slice(0, 8);
  L.push(H.length ? "Les derniers mouvements :" : "Aucun indice pour l'instant.");
  for (const h of H) L.push(`- ${J.dateLongue(h.date)} : ${h.ecart >= 0 ? "+" : ""}${h.ecart} (${h.raison})`);
  L.push("", `Mis à jour le ${J.dateLongue(date)}.`);
  return L.join("\n");
};

J.REGLE_ANONYMAT = "Le compte X anonyme : personne ne sait que c'est lui (ni sa team, ni ses parents, ni sa compagne). Un post ou une réponse ordinaire ne se note pas. Après un post ou une réponse qui laisse un indice : anonymat, action « noter », avec une raison. petit (+2 à +5) : une tournure de ses conférences, poster pile quand tout le monde sait qu'il est libre, un avis sur un match qu'il a vu de très près. gros (+10 à +20) : une info que lui seul peut connaître (un ordre de jeu avant sa sortie, un détail de sa team ou de sa compagne), se défendre lui-même, suivre depuis ce compte des comptes que seul lui suivrait. enorme (80 ou plus d'un coup) : une énorme erreur, comme poster sur le mauvais compte. baisse (−1 à −15) : une fausse piste crédible, une fausse accusation qui discrédite la théorie. Au plus +25 par jour (hors énorme erreur). Sous 40, −1 par semaine sans nouvel indice ; à 100, c'est grillé : personne ne peut le prouver, mais tout le monde « sait », et ça ne bouge plus. Le monde (posts, réponses, presse, proches) suit le palier ; jamais de chiffre ni de « jauge » dans le récit. Ses proches l'apprennent comme tout le monde ; s'ils voient son écran dans une scène, c'est le récit qui décide.";

J.anoLire = async function (code, rpc) {
  const X = await rpc("gpt_anonymat_lire", { code });
  const f = (X.fiches || []).find(x => x.id === J.ANO.id);
  const noms = ((X.fiches || []).find(x => x.type === "noms") || {}).data || {};
  return { X, A: Object.assign(J.anoVide(), (f && f.data) || {}), compte: noms.compteX ? "@" + noms.compteX : "son compte X anonyme", jour: String(X.jour).slice(0, 10) };
};
J.anoEcrire = async function (code, rpc, A, compte, date) {
  await rpc("gpt_anonymat_ecrire", { code, fiche: { id: J.ANO.id, type: "anonymat", titre: "L'anonymat du compte X", data: A }, note: J.anoNote(A, compte, date), quand: date });
};

// l'outil « anonymat » (lire, noter)
J.outilAnonymat = async function (code, args, rpc) {
  const { X, A, compte, jour } = await J.anoLire(code, rpc);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(args.date || "")) ? args.date : jour;
  const action = String(args.action || "lire");
  if (action === "lire") {
    const ecart = J.anoTemps(A, date);
    if (ecart || !X.note) await J.anoEcrire(code, rpc, A, compte, date);
    const H = (A.historique || []).slice(0, 5).map(h => `${h.date} ${h.ecart >= 0 ? "+" : ""}${h.ecart} (${h.raison})`);
    return { texte: J.anoTexte(A, compte) + (H.length ? " Derniers mouvements : " + H.join(" ; ") + "." : "") + "\n\n" + J.REGLE_ANONYMAT, valeur: A.valeur };
  }
  if (action === "noter") {
    const r = J.anoNoter(A, date, String(args.sorte || ""), args.ecart, args.raison);
    if (r.refus) return { texte: r.refus + "\n\n" + J.anoTexte(A, compte), valeur: A.valeur };
    await J.anoEcrire(code, rpc, A, compte, date);
    const passe = J.anoPalier(r.avant)[0] !== J.anoPalier(r.apres)[0];
    return { texte: `Noté : ${r.avant} → ${r.apres}.` + (passe ? ` Nouveau palier : ${J.anoPalier(r.apres)[1]}.` : "") + " " + J.anoTexte(A, compte), valeur: A.valeur };
  }
  throw new Error("action : lire ou noter");
};

// le matin (nouvelleJournee) : le temps qui passe, la note créée si elle n'existe pas encore, et la ligne du brief
J.anonymatDuJour = async function (code, date, rpc) {
  const { X, A, compte } = await J.anoLire(code, rpc);
  const ecart = J.anoTemps(A, date);
  if (ecart || !X.note) await J.anoEcrire(code, rpc, A, compte, date);
  return { valeur: A.valeur, texte: J.anoTexte(A, compte) };
};
