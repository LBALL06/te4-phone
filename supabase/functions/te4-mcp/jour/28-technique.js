// TE4 1.1 (11 déc. 2026) — une technique secrète (fiche technique-<id>) : une jauge de maîtrise (0 à 100) par personne qui la connaît.
// L'effet dépend de la base de la personne dans ce domaine, « comme des coefficients » : 100 de maîtrise sur une base faible
// ne fait pas une championne ; sur une base solide, ça peut faire l'une des meilleures de l'histoire. La vitesse d'apprentissage
// dépend de chacun (une aptitude tirée une fois pour toutes, découverte au fil des séances). Le joueur, lui, est dans le récit :
// ses matchs se jouent dans le jeu, pas dans le moteur.
// Pour le retour : la maîtrise fait gagner des points en retour ; dans le moteur, le service adverse tient moins souvent.
const J = globalThis.__TE4J;

J.TECH_PALIERS = [[0, "elle ne l'a pas encore essayée"], [1, "elle découvre : le timing n'y est pas, ça marche par éclairs"], [20, "elle a compris le principe : ça marche à l'entraînement, pas encore sous pression"],
  [40, "ça tient en match sur les deuxièmes balles, pas encore sur les grosses premières"], [60, "solide : un vrai plus en match, sur la plupart des services"],
  [80, "très avancée : son retour change de dimension"], [95, "complète : naturelle, sans y penser"]];
J.techPalier = m => { let t = J.TECH_PALIERS[0][1]; for (const [s, x] of J.TECH_PALIERS) if (m >= s) t = x; return t; };
// l'aptitude (tirée une fois, d'après le nom) : vite comme lui, une ou deux séances, ou elle galère
J.TECH_APT = { rapide: { seance: 7, match: 2.5, compris: 1 }, normale: { seance: 4.5, match: 1.8, compris: 2 }, lente: { seance: 2, match: 1, compris: 5 } };
J.techAptitude = (id, nom) => { const x = J.rnd(`TE4-TECH|${id}|${nom}`).random(); return x < 0.35 ? "rapide" : x < 0.8 ? "normale" : "lente"; };
// ce que la maîtrise donne, en points de retour gagnés en plus (0,423 de base → +9 points à 100)
J.techDelta = (m, base) => Math.max(0, Math.min(100, m || 0)) / 100 * 0.75 * Math.max(0, (base || 0.4) - 0.30);
// le jeu de service : la probabilité de tenir son jeu à partir de celle de gagner un point, et l'inverse
J.holdDePoint = p => { const q = 1 - p; return Math.pow(p, 4) * (1 + 4 * q + 10 * q * q) + 20 * Math.pow(p * q, 3) * (p * p / (1 - 2 * p * q)); };
J.pointDeHold = h => { let lo = 0.2, hi = 0.95; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (J.holdDePoint(m) < h) lo = m; else hi = m; } return (lo + hi) / 2; };
J.holdMoins = (h, d) => d > 0 ? Math.max(0.05, J.holdDePoint(Math.max(0.2, J.pointDeHold(h) - d))) : h;
// pour le moteur : { nom : points de retour en plus } (jamais le joueur, qui joue ses matchs dans le jeu)
J.retoursDe = function (data) {
  const out = {};
  if (!data || data.domaine !== "retour") return out;
  for (const [nom, p] of Object.entries(data.personnes || {})) if (!p.recit && p.maitrise > 0) { const d = J.techDelta(p.maitrise, p.base) * (p.compris ? 1 : 0.5); if (d > 0) out[nom] = Math.round(d * 1000) / 1000; }
  return out;
};

// l'outil technique : lire (où en est chacun, ce qui se voit) ; noter (une séance, un essai, un match où elle s'en sert)
J.outilTechnique = async function (code, args, rpc) {
  const X = await rpc("gpt_technique_lire", { code });
  const fs = (X && X.fiches) || [];
  const f = fs.find(x => x.type === "technique" && (!args.id || x.id === args.id || x.id === "technique-" + args.id)) || fs.find(x => x.type === "technique");
  if (!f) return { texte: "Aucune technique secrète dans la base (la fiche n'est pas importée)." };
  const T = f.data || {}, P = T.personnes || (T.personnes = {}), jour = (X && X.jour) || null;
  for (const [nom, p] of Object.entries(P)) if (!p.recit && !p.aptitude) p.aptitude = J.techAptitude(f.id, nom);   // tirée une fois (même résultat à chaque fois)
  const trouve = n => { const k = J.norm(n || ""); return Object.keys(P).find(x => J.norm(x) === k || J.norm(x).includes(k) || k.includes(J.norm(x).split(" ").slice(-1)[0])); };
  const ligne = (nom, p) => p.recit ? `- ${nom} : ${J.techPalier(p.maitrise)} (son jeu à lui : dans le récit ; ses matchs se jouent dans le jeu).`
    : `- ${nom} : ${J.techPalier(p.maitrise)}${p.compris ? "" : " ; elle n'a pas encore « compris » le geste"}${p.aptitudeVue ? ` ; elle apprend ${({ rapide: "vite, comme lui", normale: "normalement : il lui faut quelques séances", lente: "lentement : elle galère, ça viendra" })[p.aptitude]}` : ""}.`;
  if (args.action === "noter") {
    const nom = trouve(args.qui);
    if (!nom) return { texte: `${args.qui || "Cette personne"} ne connaît pas la technique. Personne ne l'apprend sans qu'on la lui montre (et le joueur décide à qui).` };
    const p = P[nom];
    if (p.recit) { p.journal = (p.journal || []).concat([{ d: jour, quoi: args.quoi, note: String(args.note || "").slice(0, 200) }]).slice(-20); }
    else {
      const A = J.TECH_APT[p.aptitude] || J.TECH_APT.normale, q = { bonne: 1.3, moyenne: 1, mauvaise: 0.5 }[args.qualite || "moyenne"] || 1;
      const brut = args.quoi === "match" ? A.match : args.quoi === "essai" ? A.seance * 0.5 : A.seance;
      const duJour = (p.journal || []).filter(e => e.d === jour).reduce((s, e) => s + (e.gain || 0), 0);
      let gain = brut * q * (1 - (p.maitrise || 0) / 110);
      gain = Math.max(0, Math.min(gain, 12 - duJour));          // une journée ne fait pas tout
      p.seances = (p.seances || 0) + (args.quoi === "match" ? 0 : 1);
      if (!p.compris && (p.seances >= A.compris || (args.quoi === "match" && p.aptitude === "rapide"))) { p.compris = jour; gain += 3; }
      p.maitrise = Math.round(Math.min(100, (p.maitrise || 0) + gain) * 10) / 10;
      if ((p.seances || 0) >= 2) p.aptitudeVue = true;
      p.journal = (p.journal || []).concat([{ d: jour, quoi: args.quoi, qualite: args.qualite || "moyenne", gain: Math.round(gain * 10) / 10, note: String(args.note || "").slice(0, 200) }]).slice(-30);
    }
    await rpc("gpt_technique_ecrire", { code, fiche: { id: f.id, type: "technique", titre: f.titre || "Une technique secrète", data: T } });
    return { texte: [`Noté. ${ligne(nom, p).slice(2)}`, p.recit ? "" : "Ce qui se voit : " + J.techCeQuiSeVoit(p), "Jamais de chiffre ni de « jauge » dans le récit."].filter(Boolean).join("\n") };
  }
  const L = [`${T.nom || "La technique"} — ce que chacun en est (pour toi ; jamais de chiffre dans le récit) :`];
  for (const [nom, p] of Object.entries(P)) L.push(ligne(nom, p));
  for (const [nom, p] of Object.entries(P)) if (!p.recit) L.push(`  Ce qui se voit chez ${nom.split(" ")[0]} : ${J.techCeQuiSeVoit(p)}`);
  if (T.qui_sait) L.push(`Qui le sait : ${T.qui_sait}.`);
  L.push("Le moteur des matchs en tient compte (son retour gagne des points ; le service adverse tient moins souvent). Après une séance, un essai ou un match où elle s'en sert : technique, noter.");
  return { texte: L.join("\n") };
};
J.techCeQuiSeVoit = p => (p.maitrise || 0) < 20 ? "des retours mal synchronisés, quelques-uns parfaits ; elle doute, elle recommence, elle demande."
  : p.maitrise < 40 ? "à l'entraînement, des retours plus tôt et plus lourds ; en match, elle l'oublie quand ça serre."
  : p.maitrise < 60 ? "en match, plus de retours dans les pieds sur les deuxièmes balles ; les serveuses jouent plus près des lignes."
  : p.maitrise < 80 ? "des breaks qu'elle ne faisait pas ; les adversaires sentent la pression dès le retour, les commentateurs parlent de son retour."
  : "son retour devient une arme majeure : les statisticiens le remarquent, personne ne sait pourquoi.";
// une ligne pour le brief, le jour d'un match de la compagne ou le lendemain d'une note
J.techBrief = function (data, date, noms, joueAujourdhui) {
  if (!data || !data.personnes) return null;
  const P = data.personnes, nom = noms && noms.partenaire && Object.keys(P).find(n => J.norm(n) === J.norm(noms.partenaire));
  if (!nom) return null;
  const p = P[nom], recent = (p.journal || []).some(e => e.d && e.d >= J.addDays(date, -1) && e.d <= date);
  if (!joueAujourdhui && !recent) return null;
  return `${(data.nom || "La technique").toUpperCase()} : ${noms.partenaireCourt || nom} — ${J.techPalier(p.maitrise)}.${joueAujourdhui ? " Le moteur en tient compte dans son match d'aujourd'hui." : ""} Ce qui se voit : ${J.techCeQuiSeVoit(p)} Une séance, un essai ou un match où elle s'en sert : outil technique, noter. Personne d'autre ne le sait.`;
};
