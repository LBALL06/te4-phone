// TE4 1.2 (12 déc. 2026) — la cote du joueur dans son pays (fiche type cote, jamais dans un import) et les débats qui le concernent.
// Deux chiffres cachés (0 à 100) : la sympathie (est-ce qu'on l'aime) et le respect (est-ce qu'on l'admire). Ils bougent lentement :
// ses titres et ses défaites (la base), les semaines de son équipe nationale sans lui (le calendrier), le temps, et les moments que
// le narrateur note (outil cote). Le seul chiffre public : le grand sondage de fin d'année (son rang), calculé surtout d'après la sympathie.
// Les débats : une banque (fiche type debats) ; un moment, un résultat ou le calendrier en lance un, qui dure quelques jours.
// Le pays, le nom du sondage, l'historique, les débats : tout vient de la base (fiche type cote-depart). Aucun nom ici.
const J = globalThis.__TE4J;

J.COTE = { id: "cote-france", plafondJour: 6, garde: 15, fondProba: 0.06, fondPause: 18, debatPause: 120, joursParPoint: 45 };
// les moments que le narrateur note : [sympathie min, max], [respect min, max], le débat qu'ils peuvent lancer, sa probabilité
J.COTE_MOMENTS = {
  punchline: { s: [-2, 1], r: [0, 2], debat: "punchline", p: 0.35, annonce: true, quoi: "une phrase forte qui fait le tour (en conférence, sur le court, en interview)" },
  humilite: { s: [1, 2], r: [0, 1], quoi: "un hommage sincère à un adversaire, un aveu, de l'autodérision" },
  geste: { s: [1, 3], r: [0, 0], quoi: "un geste pour des enfants, des fans, un club, une cause" },
  exploit: { s: [1, 3], r: [1, 3], debat: "exploit", p: 0.5, quoi: "un exploit qui n'est pas un titre (un record, un match historique)" },
  clash: { s: [-4, -1], r: [-1, 0], debat: "clash", p: 0.8, quoi: "un clash avec un joueur, un journaliste ou un consultant du pays" },
  federation: { s: [-1, 2], r: [0, 1], debat: "federation", p: 0.6, quoi: "une sortie publique sur la fédération" },
  "refus-equipe": { s: [-5, -2], r: [0, 0], debat: "maillot", p: 1, equipe: false, quoi: "il refuse l'équipe nationale (Coupe Davis, Jeux)" },
  "retour-equipe": { s: [3, 6], r: [1, 2], debat: "retour", p: 1, equipe: true, quoi: "il revient en équipe nationale" },
  "exhibition-argent": { s: [-4, -2], r: [-1, 0], debat: "argent", p: 0.9, quoi: "une exhibition pour un très gros cachet (Riyad et les autres)" },
  politique: { s: [-4, 4], r: [-1, 1], debat: "politique", p: 1, quoi: "il prend publiquement position (politique, société)" },
  polemique: { s: [-3, -1], r: [-1, 0], debat: "polemique", p: 0.7, quoi: "une polémique (un geste, une phrase mal prise, un comportement)" },
  "vie-privee": { s: [-1, 1], r: [0, 0], debat: "vie-privee", p: 0.4, quoi: "un moment de sa vie privée qui sort (une rumeur, une photo)" }
};
J.COTE_PALIERS_S = [[90, "adoré"], [80, "très aimé"], [70, "aimé, avec ses grincheux"], [60, "partagé"], [50, "clivant"], [0, "rejeté par une bonne partie du pays"]];
J.COTE_PALIERS_R = [[92, "une légende vivante"], [82, "admiré"], [72, "reconnu"], [62, "discuté"], [0, "contesté"]];
J.cotePalier = (v, P) => (P.find(p => v >= p[0]) || P[P.length - 1])[1];
J.coteBorne = v => Math.max(0, Math.min(100, Math.round(v)));
J.coteEntre = (r, [a, b]) => a + Math.floor(r.random() * (b - a + 1));
J.dernierDimanche = annee => { let d = `${annee}-12-31`; while (new Date(d + "T12:00:00Z").getUTCDay() !== 0) d = J.addDays(d, -1); return d; };

// l'état : la fiche du serveur, sinon le départ (importé)
J.coteCharger = function (fiches) {
  const f = (fiches || []).find(x => x.type === "cote" && x.id === J.COTE.id), d = (fiches || []).find(x => x.type === "cote-depart");
  if (f && f.data && f.data.sympathie != null) return f.data;
  if (!d || !d.data) return null;
  const D = d.data;
  return { pays: D.pays || "son pays", sympathie: D.sympathie, respect: D.respect, base: D.base || { sympathie: 75, respect: 85 }, depuis: D.depuis,
    equipeNationale: !!D.equipeNationale, conflitFederation: !!D.conflitFederation, maison: D.maison || [], sondage: D.sondage || null,
    publics: D.publics || null, dernierTemps: D.depuis, vus: [], semainesVues: [], annonces: [], debat: null, debatsPasses: [], historique: [] };
};
J.coteBouge = function (K, date, ds, dr, raison, sorte) {
  const s0 = K.sympathie, r0 = K.respect;
  K.sympathie = J.coteBorne(s0 + (ds || 0)); K.respect = J.coteBorne(r0 + (dr || 0));
  if (K.sympathie !== s0 || K.respect !== r0)
    K.historique = [{ date, s: K.sympathie - s0, r: K.respect - r0, sorte: sorte || "serveur", raison: String(raison || "").slice(0, 160) }].concat(K.historique || []).slice(0, J.COTE.garde);
  return { s: K.sympathie - s0, r: K.respect - r0 };
};
// le temps : un point vers la moyenne toutes les six semaines environ (ce qui n'est pas entretenu s'efface un peu)
J.coteTemps = function (K, date) {
  const n = J.COTE.joursParPoint, mois = Math.floor(J.joursEntre(K.dernierTemps || K.depuis || date, date) / n);
  if (mois <= 0) return false;
  K.dernierTemps = J.addDays(K.dernierTemps || K.depuis || date, mois * n);
  const vers = (v, b) => v === b ? v : v > b ? Math.max(b, v - mois) : Math.min(b, v + mois);
  const s = vers(K.sympathie, K.base.sympathie), r = vers(K.respect, K.base.respect);
  if (s === K.sympathie && r === K.respect) return false;
  J.coteBouge(K, date, s - K.sympathie, r - K.respect, "le temps : rien de nouveau, ça revient vers la normale", "temps");
  return true;
};

// un débat : la banque dit quoi ; un déclencheur en lance un (pas un déjà fait depuis 120 jours), qui dure quelques jours
J.coteDebat = function (K, banque, cle, date, raison, r) {
  const D = (banque && banque.debats) || [];
  const recents = new Set((K.debatsPasses || []).filter(x => J.joursEntre(x.du, date) < J.COTE.debatPause).map(x => x.id));
  const libres = D.filter(d => (d.declencheurs || []).includes(cle) && !recents.has(d.id));
  if (!libres.length) return null;
  const tot = libres.reduce((a, d) => a + (d.poids || 1), 0);
  let u = r.random() * tot, d = libres[0];
  for (const x of libres) if ((u -= (x.poids || 1)) < 0) { d = x; break; }
  const [lo, hi] = d.duree || [2, 4];
  K.debat = { id: d.id, cle, du: date, au: J.addDays(date, J.coteEntre(r, [lo, hi]) - 1), raison: String(raison || "").slice(0, 200) };
  K.debatsPasses = [{ id: d.id, du: date }].concat(K.debatsPasses || []).slice(0, 40);
  return d;
};
J.coteDebatActif = (K, banque, date) => {
  if (!K.debat || date > K.debat.au || date < K.debat.du) return null;
  const d = ((banque && banque.debats) || []).find(x => x.id === K.debat.id);
  return d ? { d, jour: J.joursEntre(K.debat.du, date) + 1, sur: J.joursEntre(K.debat.du, K.debat.au) + 1, raison: K.debat.raison } : null;
};

// le sondage de fin d'année : le rang, d'après surtout la sympathie
J.coteRang = function (K, r) {
  const sc = 0.7 * K.sympathie + 0.3 * K.respect + (r.random() * 4 - 2);
  const T = [[95, 1, 1], [91, 2, 2], [87, 3, 3], [84, 4, 4], [82, 5, 5], [80, 6, 6], [78, 7, 7], [76, 8, 8], [74, 9, 9], [72, 10, 11], [69, 12, 15], [65, 16, 22], [61, 23, 32], [57, 33, 45], [54, 46, 50]];
  for (const [s, a, b] of T) if (sc >= s) return J.coteEntre(r, [a, b]);
  return null;   // hors du classement
};

// ce que le serveur voit tout seul : ses résultats, les semaines de l'équipe nationale, le temps, le sondage
J.coteAuto = function (K, X, banque, date, joueur) {
  const out = [], r = J.rnd(`cote|${date}`);
  if (J.coteTemps(K, date)) out.push("le temps");
  const maison = (K.maison || []).map(J.norm), estMaison = t => maison.some(m => m && J.norm(t).includes(m));
  const gc = c => /GRAND CHELEM|GRAND SLAM/i.test(c || ""), tot = ["QF", "SF", "F"];
  for (const m of (X.matchs || []).filter(m => m.date && m.date >= (K.depuis || "0") && !(K.vus || []).includes(m.id))) {
    K.vus = (K.vus || []).concat([m.id]).slice(-80);
    const gagne = m.vainqueur === joueur, adv = m.a === joueur ? m.b : m.a, cat = String(m.categorie || "").toUpperCase();
    if (gagne && m.tour === "F") {
      if (gc(cat) && estMaison(m.tournoi)) { J.coteBouge(K, date, 4, 4, `titre à ${m.tournoi}`); out.push(m.tournoi); if (!K.debat || date > K.debat.au) J.coteDebat(K, banque, "titre-maison", date, `il a gagné ${m.tournoi}`, r); }
      else if (gc(cat)) { J.coteBouge(K, date, 2, 3, `titre à ${m.tournoi}`); out.push(m.tournoi); if (r.random() < 0.5) J.coteDebat(K, banque, /wimbledon/i.test(m.tournoi) ? "titre-etranger-anglais" : "titre", date, `il a gagné ${m.tournoi}`, r); }
      else if (/COUPE DAVIS/.test(cat)) { J.coteBouge(K, date, 6, 2, "la Coupe Davis"); J.coteDebat(K, banque, "equipe-titre", date, "la Coupe Davis", r); }
      else if (/OLYMP/.test(cat)) { J.coteBouge(K, date, 6, 3, "l'or olympique"); J.coteDebat(K, banque, "equipe-titre", date, "l'or olympique", r); }
      else if (/MASTERS|FINALS/.test(cat)) J.coteBouge(K, date, estMaison(m.tournoi) ? 2 : 0, 1, `titre à ${m.tournoi}`);
    } else if (!gagne) {
      const annonce = (K.annonces || []).find(a => J.joursEntre(a.date, m.date) >= 0 && J.joursEntre(a.date, m.date) <= 7);
      if (gc(cat)) J.coteBouge(K, date, 0, tot.includes(m.tour) ? -1 : -2, `battu par ${adv} (${m.tournoi}, ${m.tour})`);
      if (annonce) { const q = /^«/.test(annonce.quoi) ? annonce.quoi : `« ${annonce.quoi} »`; J.coteBouge(K, date, -1, -1, `battu juste après ${q}`); if (r.random() < 0.8) J.coteDebat(K, banque, "il-avait-dit", date, `battu par ${adv} quelques jours après ${q}`, r); }
      else if (gc(cat) && !tot.includes(m.tour) && r.random() < 0.5) J.coteDebat(K, banque, "defaite", date, `battu par ${adv} au ${m.tour} de ${m.tournoi}`, r);
    }
  }
  for (const s of (X.semaines || []).filter(s => s.du <= date && !(K.semainesVues || []).includes(s.id))) {
    s.titre = String(s.titre || "").split("/").filter(x => !/TE4|canoni/i.test(x)).join("/").trim() || "la semaine";
    const memeSemaine = (K.semainesVues || []).includes(s.du + "|" + s.categorie);
    K.semainesVues = (K.semainesVues || []).concat([s.id, s.du + "|" + s.categorie]).slice(-40);
    if (/DAVIS|OLYMP/i.test(s.categorie || "") && !K.equipeNationale && !memeSemaine) {
      J.coteBouge(K, date, /OLYMP/i.test(s.categorie) ? -2 : -1, 0, `${s.titre} (${/OLYMP/i.test(s.categorie) ? "les Jeux" : "Coupe Davis"}) sans lui`);
      if (!K.debat || date > K.debat.au) J.coteDebat(K, banque, "maillot", date, `${/OLYMP/i.test(s.categorie) ? "les Jeux" : "la semaine de Coupe Davis"} (${s.titre}) sans lui, si son pays y joue`, r);
    }
  }
  // le sondage : le dernier dimanche de décembre (une fois par an)
  const an = +date.slice(0, 4);
  if (K.sondage && date >= J.dernierDimanche(an) && !(K.sondage.historique || []).some(h => h.annee === an)) {
    const rang = J.coteRang(K, J.rnd(`cote-sondage|${an}`));
    K.sondage.historique = (K.sondage.historique || []).concat([{ annee: an, rang, date }]);
    K.sondageDuJour = { annee: an, rang, date };
    const sc = K.sondage.court || K.sondage.nom;
    J.coteDebat(K, banque, "sondage", date, rang ? `${rang}e du ${sc}` : `absent du ${sc}`, r);
    out.push("le sondage");
  }
  // un débat de fond, de temps en temps, quand rien d'autre ne tourne
  const dernier = (K.debatsPasses || [])[0];
  if ((!K.debat || date > K.debat.au) && (!dernier || J.joursEntre(dernier.du, date) >= J.COTE.fondPause) && r.random() < J.COTE.fondProba) J.coteDebat(K, banque, "fond", date, "un débat de fond, sans raison particulière", r);
  return out;
};

J.coteTexte = function (K, banque, date, court) {
  const L = [], S = K.sympathie, R = K.respect, P = K.publics || {};
  const fans = J.cotePalier(Math.max(30, S - (P.ecartFans || 18)), J.COTE_PALIERS_S), jeunes = J.cotePalier(Math.min(100, S + 8), J.COTE_PALIERS_S);
  L.push(`SA COTE ${K.pays ? "EN " + K.pays.toUpperCase() : "DANS SON PAYS"} (pour toi seul : jamais un chiffre, jamais le mot « cote » dans le récit ; le seul chiffre public, c'est ${K.sondage ? K.sondage.nom + ", une fois par an" : "un sondage de fin d'année"}) : le grand public, ${J.cotePalier(S, J.COTE_PALIERS_S)} ; les fans de tennis, ${fans} ; ${K.conflitFederation ? "le milieu fédéral, hostile (le conflit) ; " : ""}les jeunes et les clubs, ${jeunes}. Le respect : ${J.cotePalier(R, J.COTE_PALIERS_R)}. Les réactions de son pays (fans, plateaux, presse, inconnus) suivent ça.`);
  if (K.sondageDuJour && K.sondageDuJour.date === date) {
    const h = (K.sondage.historique || []).filter(x => x.annee < K.sondageDuJour.annee).slice(-1)[0], rg = K.sondageDuJour.rang;
    L.push(`${K.sondage.nom.toUpperCase()} SORT AUJOURD'HUI : ${rg ? rg + (rg === 1 ? "er" : "e") : "il n'est pas dans le classement"}${h ? ` (${h.rang ? h.rang + "e" : "absent"} l'an dernier)` : ""}. C'est public : la presse, les plateaux, les réseaux, ses proches en parlent ; il l'apprend par quelqu'un ou par son téléphone.`);
  }
  const a = J.coteDebatActif(K, banque, date);
  if (a) {
    L.push(`LE DÉBAT DU MOMENT ${K.pays ? "EN " + K.pays.toUpperCase() : "DANS SON PAYS"} (jour ${a.jour} sur ${a.sur}) : « ${a.d.titre} » — parti de : ${a.raison}.${a.d.texte ? " " + a.d.texte : ""}`);
    if (!court) L.push(`  Pour : ${a.d.pour} Contre : ${a.d.contre} Qui en parle : ${a.d.voix}. Ça vit sur les plateaux, dans les fils (outil reseaux) et dans les conversations ; en conférence, une question au plus, d'un média de son pays. Il l'apprend par quelqu'un, la télé ou son téléphone ; ce qu'il en pense, c'est lui qui le dit.`);
  }
  return L;
};

J.coteLire = async function (code, rpc, date) {
  const X = await rpc("gpt_cote_lire", date ? { code, le: date } : { code });
  const fs = X.fiches || [], K = J.coteCharger(fs);
  const banque = ((fs.find(x => x.type === "debats") || {}).data) || null, noms = ((fs.find(x => x.type === "noms") || {}).data) || {};
  return { X, K, banque, joueur: noms.joueur || null, jour: String(X.jour).slice(0, 10) };
};
J.coteEcrire = (code, rpc, K) => rpc("gpt_cote_ecrire", { code, fiche: { id: J.COTE.id, type: "cote", titre: `La cote${K.pays ? " en " + K.pays : ""} (cachée)`, data: K } });

// le matin (nouvelleJournee) : ce qui s'est passé, le temps, le sondage, un débat ; les lignes du brief
J.coteDuJour = async function (code, date, rpc) {
  const { X, K, banque, joueur } = await J.coteLire(code, rpc, date);
  if (!K) return null;
  if (K.depuis && date < K.depuis) return { lignes: J.coteTexte(K, banque, date) };
  const avant = JSON.stringify(K);
  J.coteAuto(K, X, banque, date, joueur);
  if (JSON.stringify(K) !== avant) await J.coteEcrire(code, rpc, K);
  return { lignes: J.coteTexte(K, banque, date) };
};

// l'outil « cote » : lire (où il en est, le débat du moment) ; noter (un moment qui compte dans son pays)
J.outilCote = async function (code, args, rpc) {
  const { K, banque, jour } = await J.coteLire(code, rpc, null);
  if (!K) return { texte: "La cote n'est pas encore dans la base (la fiche de départ n'est pas importée)." };
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(args.date || "")) ? args.date : jour;
  const action = String(args.action || "lire");
  const regle = `Les moments à noter : ${Object.entries(J.COTE_MOMENTS).map(([k, m]) => `${k} (${m.quoi})`).join(" ; ")}. Un match, un titre, une semaine de Coupe Davis : le serveur les voit tout seul. Jamais un chiffre ni le mot « cote » dans le récit.`;
  if (action === "lire") return { texte: J.coteTexte(K, banque, date).join("\n") + "\n\n" + regle };
  if (action !== "noter") throw new Error("action : lire ou noter");
  const M = J.COTE_MOMENTS[args.moment];
  if (!M) throw new Error("moment : " + Object.keys(J.COTE_MOMENTS).join(", "));
  if (!String(args.raison || "").trim()) throw new Error("raison obligatoire (le moment, en quelques mots)");
  const r = J.rnd(`cote-note|${date}|${args.moment}|${args.raison}`);
  const deja = (K.historique || []).filter(h => h.date === date && h.sorte === "moment");
  const ds0 = deja.reduce((a, h) => a + h.s, 0), dr0 = deja.reduce((a, h) => a + h.r, 0), cap = J.COTE.plafondJour;
  const ds = Math.max(-cap - ds0, Math.min(cap - ds0, J.coteEntre(r, M.s))), dr = Math.max(-cap - dr0, Math.min(cap - dr0, J.coteEntre(r, M.r)));
  const e = J.coteBouge(K, date, ds, dr, `${args.moment} : ${args.raison}`, "moment");
  if (M.annonce) K.annonces = [{ date, quoi: String(args.raison).slice(0, 120) }].concat(K.annonces || []).slice(0, 10);
  if (M.equipe != null) K.equipeNationale = M.equipe;
  let d = null;
  if (M.debat && r.random() < M.p) d = J.coteDebat(K, banque, M.debat, date, args.raison, r);
  await J.coteEcrire(code, rpc, K);
  const sens = v => v > 0 ? "plutôt bien" : v < 0 ? "plutôt mal" : "sans que ça change grand-chose";
  return { texte: [`Noté (${args.moment}). Le pays le prend ${sens(e.s)}${e.r ? (e.r > 0 ? " ; le respect monte un peu" : " ; le respect baisse un peu") : ""}.`, d ? `Ça lance un débat : « ${d.titre} » (quelques jours ; il est dans le brief et dans les fils).` : "", ...J.coteTexte(K, banque, date)].filter(Boolean).join("\n") };
};
// pour l'outil reseaux : le débat du moment, s'il y en a un
J.coteReseaux = async function (code, rpc) {
  try { const { K, banque, jour } = await J.coteLire(code, rpc, null); if (!K) return []; return J.coteTexte(K, banque, jour, true); } catch (e) { return []; }
};
