// TE4 2.0 — l'outil « classement » : le classement en vigueur à la date de la partie (ou à une date donnée).
// L'ATP vient du jeu (les CSV importés chaque lundi) ; la WTA, du serveur (recalculée chaque lundi).
// Un top N, une tranche de rangs, ou des noms (le nom de famille seul suffit s'il n'y a qu'une personne).
const J = globalThis.__TE4J;

J.CL = { nDefaut: 20, nMax: 200, nomsMax: 30, vieuxJoursATP: 22 };

J.ptsFr = n => n == null ? "" : String(Math.round(+n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " pts";
J.mouvement = function (l) {
  if (l.avant == null) return "nouveau";
  const d = l.avant - l.rang;
  return d > 0 ? `+${d}` : d < 0 ? `−${-d}` : "=";
};
J.ligneClassement = function (l, avecMouvement) {
  const qui = [l.pays, l.age ? l.age + " ans" : ""].filter(Boolean).join(", ");
  return `${l.rang}. ${l.nom}${qui ? " (" + qui + ")" : ""} ${J.ptsFr(l.points)}${avecMouvement ? ` [${J.mouvement(l)}]` : ""}`;
};

J.outilClassement = async function (code, args, rpc) {
  const circuit = String(args.circuit || "ATP").toUpperCase() === "WTA" ? "WTA" : "ATP";
  const sorte = /race/i.test(String(args.type || "")) ? "race" : "technique";
  const le = /^\d{4}-\d{2}-\d{2}$/.test(String(args.date || "")) ? args.date : null;
  const X = await rpc("gpt_classement", { code, circuit, sorte, le });
  const jour = String(X.jour).slice(0, 10), lignes = X.lignes || [];
  const nomC = `${circuit === "WTA" ? "WTA" : "ATP"}${sorte === "race" ? " Race" : ""}`;
  if (!X.date || !lignes.length) return { texte: `Pas de classement ${nomC} dans la base${le ? " au " + J.dateLongue(le) : ""}.` };

  const L = [];
  // la WTA, c'est le serveur (pas de nouveau classement pendant un Grand Chelem) ; l'ATP vient du jeu : trois semaines sans import, c'est un oubli
  const vieux = circuit === "ATP" && J.joursEntre(X.date, le || jour) >= J.CL.vieuxJoursATP;
  L.push(`Classement ${nomC} du ${J.dateLongue(X.date)}${X.avant ? ` (entre crochets : le mouvement depuis celui du ${J.dateLongue(X.avant)})` : ""}.` +
    (vieux && !le ? " C'est le dernier importé du jeu : il a pu bouger depuis (une ligne hors-jeu à Lucas pour qu'il importe ses CSV)." : ""));

  const noms = [].concat(args.noms || [], args.nom ? [args.nom] : []).map(String).map(s => s.trim()).filter(Boolean).slice(0, J.CL.nomsMax);
  if (noms.length) {
    const trouve = J.indexNoms(lignes.map(l => [l.nom, l]));
    for (const n of noms) {
      const l = trouve(n);
      L.push(l ? J.ligneClassement(l, !!X.avant) : `${n} : pas dans les ${lignes.length} classé${circuit === "WTA" ? "e" : ""}s de ce classement (hors classement, ou le nom est écrit autrement).`);
    }
  } else {
    let de = Math.max(1, Math.round(+args.de || 1));
    let a = Math.round(+args.a || 0) || (de + Math.min(J.CL.nMax, Math.max(1, Math.round(+args.n || J.CL.nDefaut))) - 1);
    if (a < de) [de, a] = [a, de];
    a = Math.min(a, de + J.CL.nMax - 1);
    const t = lignes.filter(l => l.rang >= de && l.rang <= a);
    if (!t.length) L.push(`Aucun rang entre ${de} et ${a} (le classement va jusqu'au ${lignes[lignes.length - 1].rang}e).`);
    for (const l of t) L.push(J.ligneClassement(l, !!X.avant));
  }
  L.push("", "Pour toi : un classement se publie le lundi ; dans le récit, on le cite comme le monde le connaît ce jour-là (le téléphone l'affiche aussi), sans jamais parler de base ni de serveur.");
  return { texte: L.join("\n"), date: X.date };
};
