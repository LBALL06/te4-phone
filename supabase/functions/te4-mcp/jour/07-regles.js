// TE4 2.0 — étape 4 : les règles à la demande (les sources découpées en fiches, mot pour mot) et la recherche dans les archives.
const J = globalThis.__TE4J;

J.MOTS_VIDES = new Set(("les des une un le la de du et en au aux pour par sur dans avec sans que qui quoi quand comment est sont ete etre fait faire " +
  "ce cette ces son sa ses leur leurs il elle ils elles on nous vous je tu me te se lui mon ma mes ton ta tes pas plus tres tout tous toute " +
  "dit dire apres avant pendant entre vers chez quel quelle quels quelles ou mais donc car comme si deja encore aussi bien regle regles combien comment pourquoi quoi doit faut peut").split(" "));

// la question du narrateur → les mots (requête « ou »), la question entière (bonus « et ») et les sujets reconnus
J.requete = function (texte) {
  const t = J.norm(String(texte || ""));
  const mots = [...new Set(t.split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !J.MOTS_VIDES.has(w)))].slice(0, 14);
  return { mots, question: t };
};

J.regles = async function (code, args, rpc) {
  const sujet = String(args.sujet || "").trim();
  if (!sujet) throw new Error("sujet obligatoire (par exemple « conférence de presse », « les langues », « la météo »)");
  const q = J.requete(sujet);
  const n = Math.max(1, Math.min(8, +args.n || 3));
  const res = await rpc("gpt_regles", { code, mots: q.mots, question: q.question, types: args.source === "etat" ? ["etat"] : null, n });
  if (!res || !res.length) return { texte: `Rien dans les sources pour « ${sujet} ». Les sources entières restent la référence.`, fiches: [] };
  const texte = res.map(f => `【${f.repere || f.titre}${f.repere && !f.repere.endsWith(f.titre) ? " — " + f.titre : ""}】\n${f.texte}`).join("\n\n");
  return { texte: `Ce que disent les sources (mot pour mot ; si le chat a décidé autrement depuis, le chat prime) :\n\n${texte}`, fiches: res.map(f => ({ id: f.id, repere: f.repere, titre: f.titre })) };
};

J.archives = async function (code, args, rpc) {
  if (args.id || (Array.isArray(args.ids) && args.ids.length)) {
    const ids = args.ids && args.ids.length ? args.ids : [args.id];
    const res = await rpc("gpt_archive", { code, ids: ids.map(String) });
    if (!res || !res.length) return { texte: "Aucune archive avec cet identifiant." };
    return { texte: res.map(a => `【${a.titre}${a.du ? " — " + a.du + (a.au && a.au !== a.du ? " → " + a.au : "") : ""}】\n${a.texte}`).join("\n\n") };
  }
  const question = String(args.question || "").trim();
  if (!question) throw new Error("question obligatoire (des noms, un lieu, un sujet)");
  const q = J.requete(question);
  if (!q.mots.length) return { texte: "Question trop vague : donne un nom, un lieu, un sujet." };
  const res = await rpc("gpt_archives", { code, mots: q.mots, du: args.du || null, au: args.au || null, n: Math.max(1, Math.min(10, +args.n || 5)) });
  if (!res || !res.length) return { texte: `Rien dans les archives pour « ${question} ». Ne l'invente pas : si c'est important, demande à Lucas.`, resultats: [] };
  const lignes = res.map(a => `- [${a.id}] ${a.du || "?"}${a.au && a.au !== a.du ? " → " + a.au : ""} — ${a.titre}${a.genre === "detail" ? " (détail tiré des chats)" : ""} : ${a.extrait}`);
  return {
    texte: `Dans les archives (les plus proches d'abord ; pour lire une journée en entier : archives avec son id) :\n${lignes.join("\n")}`,
    resultats: res.map(a => ({ id: a.id, du: a.du, titre: a.titre }))
  };
};

// les sections des sources à relire aujourd'hui, d'après la journée (pour le brief du matin)
J.PERIODES_SEMAINE = [[1, 4, "1"], [5, 12, "2"], [13, 19, "3"], [20, 22, "4"], [23, 25, "5"], [26, 27, "6"], [28, 33, "7"], [34, 36, "8"], [37, 41, "9"], [42, 43, "10a"], [44, 44, "10b"], [45, 46, "11"], [47, 53, "12"]];
J.semaineIso = function (date) {
  const d = new Date(date + "T00:00:00Z"), n = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - n);
  return Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
};
J.periodeDe = function (date) {
  // Wimbledon commence la veille du premier jour, le dimanche (PÉRIODE 6 § 1)
  if (new Date(date + "T12:00:00Z").getUTCDay() === 0 && J.semaineIso(J.addDays(date, 1)) === 26) return "6";
  const s = J.semaineIso(date), m = +date.slice(5, 7);
  if (m === 12 && s <= 2) return "12";
  return (J.PERIODES_SEMAINE.find(([a, b]) => s >= a && s <= b) || [0, 0, "12"])[2];
};
J.reglesDuJour = function (C, ctx) {
  const out = [`PÉRIODE ${J.periodeDe(C.date)}`];
  const prog = (C.programmeTexte || []).join(" ");
  const joueur = C.noms && C.noms.joueur, partenaire = C.noms && C.noms.partenaire;
  if (joueur && prog.includes(joueur)) out.push("MATCHS ET MÉDIAS § 3 ter et 3 quater (ton match)", "MATCHS ET MÉDIAS § 5 à 10 (la conférence)");
  if (partenaire && prog.includes(partenaire)) out.push(`MATCHS ET MÉDIAS § 3 ter et 3 quater (le match de ${(C.noms && C.noms.partenaireCourt) || "sa compagne"})`);
  if (ctx.contexte === "tournoi") out.push("TENNIS ET MONDE § 3 (faire vivre un tournoi)");
  if (ctx.contexte === "maison") out.push("VIE_HORS_COURT § 1 (la maison)");
  const cal = (C.calendrier || []).filter(r => r.date_debut <= C.date && (r.date_fin || r.date_debut) >= C.date);
  if (cal.some(r => r.type === "council")) out.push("COUNCIL § 3 et § 6");
  if (cal.some(r => /sponsor|nike|shooting|tournage|business/i.test(r.titre))) out.push("SPONSORS § 4 (le business)");
  if (cal.some(r => /laver cup/i.test(r.titre))) out.push("LAVER CUP");
  return [...new Set(out)];
};
