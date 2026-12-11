// TE4 2.0 — étape 7 : le match de la compagne, joué par le serveur juste avant qu'il commence (le code de SIMULATION DES MATCHS).
// Blessure d'abord, puis le match ; le score est le vrai du premier au dernier point, le même à chaque appel.
// Le résultat entre dans son tableau (le tournoi continue) et le récit le raconte avec le déroulé jeu par jeu.
const J = globalThis.__TE4J;

// le déroulé jeu par jeu, lisible par le narrateur (qui sert, qui prend le jeu, les breaks)
J.derouleTexte = function (res, court) {
  const L = [], nom = n => court[n] || n;
  (res.deroule || []).forEach((jeux, s) => {
    const set = res.sets[s];
    let a = 0, b = 0;
    const lignes = jeux.map(([serveur, gagnant], k) => {
      if (gagnant === res.A) a++; else b++;
      const brk = serveur !== gagnant ? " — BREAK" : "";
      return `  Jeu ${k + 1} (service ${nom(serveur)}) : ${nom(gagnant)}${brk} → ${a}-${b}`;
    });
    if (set && set[2] !== null && set[2] !== undefined) {
      const gagnantTb = set[0] > set[1] ? res.A : res.B, l = set[2];
      lignes.push(`  Jeu décisif : ${nom(gagnantTb)} ${Math.max(7, l + 2)}-${l}`);
    }
    L.push(`Set ${s + 1} (${nom(res.A)} ${set ? set[0] : a}-${set ? set[1] : b} ${nom(res.B)}) :`, ...lignes);
  });
  if (res.stb) L.push(`Super jeu décisif : ${res.stb[0]}-${res.stb[1]} pour ${nom(res.vainqueur)}`);
  if (res.abandon) L.push(`Abandon de ${nom(res.abandon)}.`);
  return L.join("\n");
};

// les notes du match (12-notes.js), sinon le déroulé jeu par jeu
J.notesTexte = function (res, court, partenaire) {
  const n = J.notesMatch ? J.notesMatch(res, { court, partenaire }) : null;
  if (!n) return J.derouleTexte(res, court);
  return `LES NOTES DU MATCH (point par point : comment le point s'est terminé → le score du jeu, le service d'abord)\n${n.texte}\n\n${n.stats}`;
};
J.CONSIGNE_NOTES = "Ce sont les notes du match, comme celles que l'utilisateur donne pour ses propres matchs : chaque point se passe comme écrit (qui le gagne, comment). Tu les mets en scène (les gestes, la tension, le box, le public), sans changer ni ajouter un point, un jeu ou un fait de match. Les stats de la fin vont dans le tableau de fin de match.";

J.de = n => (/^[aeiouyhàâäéèêëîïôöûüAEIOUYHÀÂÄÉÈÊËÎÏÔÖÛÜ]/.test(String(n || "")) ? "d'" : "de ") + n;
J.matchCompagne = async function (code, args, rpc) {
  const X0 = await rpc("gpt_atp_contexte", { code, annee: null });
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(args.date || "")) ? args.date : X0.jour;
  const X = await rpc("gpt_jour_contexte", { code, jour: date });
  const F = X.fiches || [], par = t => F.filter(f => f.type === t), une = t => (par(t)[0] || {}).data || null;
  const noms = une("noms") || {}, reglages = une("reglages-jour") || {}, P = noms.partenaire;
  if (!P) throw new Error("la base ne dit pas qui est la compagne (fiche « noms »)");
  // déjà joué aujourd'hui : le même résultat, mot pour mot
  for (const f of par("resultats-jour").filter(f => f.data && f.data.date === date)) {
    const x = (f.data.matchs || []).find(x => (x.a === P || x.b === P) && x.vainqueur && !x.secours);
    if (x && !args.suivant) {
      const court = {}; for (const n of [x.a, x.b]) court[n] = n.split(" ").slice(-1)[0];
      return { texte: `Déjà joué aujourd'hui : ${String(x.texte || "").replace(/\s+\[P\(.*$/, "")} (réf ${x.ref || "—"}).\n${J.CONSIGNE_NOTES}\n\n${J.notesTexte(x, court, P)}`, deja: true, ref: x.ref, score: x.score, vainqueur: x.vainqueur };
    }
  }
  // son match : le premier match pas encore joué où elle est, dans les tableaux en cours
  let trouve = null;
  const RT = J.resultatsParTournoi ? J.resultatsParTournoi(X) : {};
  for (const f of par("tableau")) {
    const tab = f.data; if (!tab || !tab.slots) continue;
    // 1.1 : le tableau d'abord remis d'aplomb avec les résultats écrits à part (un import peut l'avoir remis à un état ancien)
    if (J.reconcilierTableau) J.reconcilierTableau(tab, RT[f.id.replace(/^tableau-/, "")] || []);
    // les Finales : ses matchs de poule (le jour prévu ou avant)
    if (tab.finales && !trouve) { const r = (tab.rr || []).find(r => (r.a === P || r.b === P) && !tab.resultats["RR-" + r.i] && r.jour <= date); if (r) { trouve = { f, tab, tour: "RR", m: { a: r.a, b: r.b, tour: "RR", i: r.i } }; break; } }
    for (const tour of J.toursDe(tab.taille)) {
      const m = J.joueursDuTour(tab, tour).find(x => x.a && x.b && (x.a === P || x.b === P) && !x.res);
      if (m) { trouve = { f, tab, tour, m }; break; }
      if (J.joueursDuTour(tab, tour).some(x => (x.a === P || x.b === P) && x.res && x.res.vainqueur !== P)) break;
    }
    if (trouve) break;
  }
  if (!trouve) {
    return { texte: `Pas de match ${J.de(noms.partenaireCourt || "ta compagne")} à jouer dans les tableaux du ${date}. Si son tournoi commence aujourd'hui, appelle d'abord nouvelleJournee (il tire le tableau).` };
  }
  const { f, tab, tour, m } = trouve;
  const c = (X.calendrier || []).find(x => x.id === f.id.replace(/^tableau-/, "")) || { id: f.id.replace(/^tableau-/, ""), titre: tab.titre, lieu: null, details: {} };
  const adv = m.a === P ? m.b : m.a;
  if (args.adversaire && J.slug(args.adversaire) !== J.slug(adv)) return { texte: `Attention : dans le tableau, son prochain match est contre ${adv} (${tour}), pas contre ${args.adversaire}. Rien n'a été joué.` };
  // le jour prévu par le programme du tournoi
  const prog = J.progWTA(c, tab), tp = Object.keys(prog), tt = J.toursDe(tab.taille);
  const jours = prog[tp[tp.length - tt.length + tt.indexOf(tour)]] || prog[tour] || [];
  if (jours.length && date < jours[0] && !args.forcer) return { texte: `Son ${tour} contre ${adv} est prévu à partir du ${jours[0]}, pas le ${date}. (forcer: true pour le jouer quand même.)` };
  // le contexte du moteur : le classement, les surfaces, et les modificateurs décidés par le narrateur avant le premier point
  const S = { C: { une, noms, reglages }, tabs: {}, registre: [], out: { fiches: [] }, classement: (X.classementWTA || []).map(j => ({ nom: j.nom, rang: j.rang, points: j.points, age: j.age, pays: j.pays })) };
  if (J.etatVivier) J.etatVivier(S);
  const ctx = J.ctxWTA(S, c, tab, J.joueusesWTA(S, date));
  const mods = {}; for (const [k, v] of Object.entries(args.modificateurs || {})) if (typeof v === "number" && isFinite(v)) mods[k] = Math.max(-30, Math.min(30, Math.round(v)));
  ctx.modsExtra = { [P]: mods };
  if (args.modificateurs_adversaire) { const ma = {}; for (const [k, v] of Object.entries(args.modificateurs_adversaire)) if (typeof v === "number" && isFinite(v)) ma[k] = Math.max(-30, Math.min(30, Math.round(v))); ctx.modsExtra[adv] = ma; }
  const x = J.unMatchWTA(tab, m, date, J.villeTournoi(c), ctx);
  // l'heure : celle de l'ordre de jeu du jour
  const odj = par("odj").find(o => o.data && o.data.date === date && o.data.tournoi === c.id);
  J.heuresDuJour([x], odj && odj.data && odj.data.grille, "11:00");
  if (x.fin && tab.resultats[x.cle]) tab.resultats[x.cle].fin = x.fin;
  x.compagne = true;
  // le tableau, et les résultats du jour (le téléphone les montre à leur heure ; ils entrent dans la base demain matin)
  const rj = par("resultats-jour").find(r => r.data && r.data.date === date && r.data.tournoi === c.id);
  const matchs = ((rj && rj.data.matchs) || []).filter(y => y.cle !== x.cle).concat([x]);
  const fiches = [Object.assign({}, f, { data: tab }), { id: `resultats-${c.id}-${date}`, type: "resultats-jour", titre: `Résultats ${c.titre} ${date}`, data: { date, tournoi: c.id, circuit: "WTA", matchs } }];
  const blesses = (x.blesses || []).map(b => `${b.nom} : ${b.type}${b.semaines ? `, ${b.semaines} semaine(s) d'arrêt` : ""}`);
  await rpc("gpt_jour_ecrire", { code, jour: date, fiches, matchs: [], actu: [] });
  const court = {}; for (const n of [P, adv]) court[n] = n.split(" ").slice(-1)[0];
  const L = [
    `${c.titre}, ${J.tourReel(tab, tour)} : ${x.texte.replace(/\s+\[P\(.*$/, "")} (réf ${x.ref}${x.duree ? `, environ ${Math.floor(x.duree / 60)} h ${String(x.duree % 60).padStart(2, "0")}` : ""}${x.court ? `, ${x.court}` : ""}${x.debut ? `, de ${x.debut} à ${x.fin}` : ""}).`,
    "C'est le vrai score, le même à chaque appel. " + J.CONSIGNE_NOTES,
    Object.keys(mods).length ? `Ses modificateurs : ${Object.entries(mods).map(([k, v]) => `${k} ${v > 0 ? "+" : ""}${v}`).join(", ")}.` : "",
    blesses.length ? `Blessure : ${blesses.join(" ; ")}.` : "",
    "",
    J.notesTexte(x, court, P)
  ].filter(l => l !== "");
  return { texte: L.join("\n"), ref: x.ref, score: x.score, vainqueur: x.vainqueur };
};

// un autre match simulé (exhibition, Laver Cup sans le joueur, un match qu'on veut voir) : le même moteur, la même clé (date, ville, tour)
J.simulerMatch = async function (code, args, rpc) {
  const a = String(args.a || "").trim(), b = String(args.b || "").trim(), ville = String(args.ville || "").trim();
  if (!a || !b || !ville) throw new Error("a, b et ville sont obligatoires (la ville comme dans le CALENDRIER)");
  const X0 = await rpc("gpt_atp_contexte", { code, annee: null });
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(args.date || "")) ? args.date : X0.jour;
  const tour = J.TOURS.includes(String(args.tour || "")) ? args.tour : "RR";
  const X = await rpc("gpt_jour_contexte", { code, jour: date });
  const cl = (X.classementATP || []).concat(X.classementWTA || []), parSlug = {};
  for (const j of cl) parSlug[J.slug(j.nom)] = j;
  const info = n => parSlug[J.slug(n)] || null;
  const force = (n, rang) => { const j = info(n); return j && j.points ? j.points : ["rang", +rang || (j && j.rang) || 150]; };
  const mods = o => { const m = {}; for (const [k, v] of Object.entries(o || {})) if (typeof v === "number" && isFinite(v)) m[k] = Math.max(-30, Math.min(30, Math.round(v))); return m; };
  const regles = Object.assign({}, J.REGLES_JEU, args.sets_gagnants === 3 ? { setsGagnants: 3 } : {});
  const ia = info(a), ib = info(b), A = ia ? ia.nom : a, B = ib ? ib.nom : b;
  const ba = J.blessure(date, ville, tour, A, (ia && ia.age) || 25), bb = J.blessure(date, ville, tour, B, (ib && ib.age) || 25);
  const ma = mods(args.modificateurs_a), mb = mods(args.modificateurs_b);
  if (ba && ba[0] === "gêne") ma.blessure = ba[1];
  if (bb && bb[0] === "gêne") mb.blessure = bb[1];
  const ab = ba && ba[0] === "abandon" ? A : bb && bb[0] === "abandon" ? B : null;
  if (ba && ba[0] === "forfait") return { texte: `${A} déclare forfait (${ba[2] ? ba[2] + " semaine(s) d'arrêt" : "rien de grave"}) : ${B} passe sans jouer.` };
  if (bb && bb[0] === "forfait") return { texte: `${B} déclare forfait (${bb[2] ? bb[2] + " semaine(s) d'arrêt" : "rien de grave"}) : ${A} passe sans jouer.` };
  const res = J.match(date, ville, tour, A, force(A, args.rang_a), ma, B, force(B, args.rang_b), mb, ab, !!args.super_tie_break, J.reglesParDefaut(regles) ? null : regles);
  res.gene = [[A, ba], [B, bb]].filter(([, x]) => x && x[0] === "gêne").map(([n]) => n);
  res.duree = J.dureeMatch(res);
  const court = {}; for (const n of [A, B]) court[n] = n.split(" ").slice(-1)[0];
  const L = [`${res.texte.replace(/\s+\[P\(.*$/, "")} (réf ${res.ref}, environ ${Math.floor(res.duree / 60)} h ${String(res.duree % 60).padStart(2, "0")}).`,
    "Le vrai score, le même à chaque appel (même date, même ville, même tour). " + J.CONSIGNE_NOTES,
    [ia ? "" : `${A} n'est pas au classement : force au rang ${args.rang_a || 150}.`, ib ? "" : `${B} n'est pas au classement : force au rang ${args.rang_b || 150}.`].filter(Boolean).join(" "),
    "", J.notesTexte(res, court, null)].filter(l => l !== "");
  return { texte: L.join("\n"), ref: res.ref, score: res.score, vainqueur: res.vainqueur };
};
