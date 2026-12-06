// TE4 2.0 — les résultats WTA du jour pour le narrateur : lireCarnet les ajoute une fois finis, à l'heure de la partie.
// Seulement ceux finis depuis la lecture d'avant (un premier tour de Grand Chelem en a des dizaines). Pas le match de la compagne
// (son outil le donne), ni un match joué en secours (le brief du matin le donne), ni un match qui attend son outil.
const J = globalThis.__TE4J;

J.WJ = { max: 30 };
J.minutesDe = function (date, heure) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || "")) || !/^\d{1,2}:\d{2}$/.test(String(heure || ""))) return null;
  const [h, m] = String(heure).split(":").map(Number);
  return Math.round(Date.parse(date + "T00:00:00Z") / 60000) + h * 60 + m;
};
J.wtaDuJour = async function (code, rpc) {
  const X = await rpc("gpt_wta_du_jour", { code });
  const st = X.etat || {}, maint = J.minutesDe(st.date, st.heure);
  if (maint == null) return null;
  const av = X.avant ? J.minutesDe(X.avant.date, X.avant.heure) : null;
  const depuis = av != null && av <= maint ? av : maint - 1440;   // la première fois : les dernières 24 heures
  const L = [];
  for (const f of X.fiches || []) {
    const nomT = String(f.titre || "").replace(/^Résultats\s+/, "").replace(/\s+\d{4}-\d{2}-\d{2}.*$/, "");
    for (const x of f.matchs || []) {
      if (!x.vainqueur || x.compagne || x.secours || x.attente || !x.fin) continue;
      const t = J.minutesDe(f.date, x.fin);
      if (t == null || t <= depuis || t > maint) continue;
      const perdant = x.vainqueur === x.a ? x.b : x.a;
      L.push({ t, ligne: `${nomT}${x.tour ? " (" + x.tour + ")" : ""} : ${x.vainqueur} bat ${perdant} ${x.score || ""}${x.abandon ? " (abandon)" : ""}, fini vers ${x.fin}`.replace(/\s+,/g, ",") });
    }
  }
  if (!L.length) return null;
  L.sort((p, q) => p.t - q.t);
  const vus = L.slice(-J.WJ.max).map(l => l.ligne);
  return { resultats: vus, plus: L.length - vus.length,
    consigne: "Résultats WTA finis depuis ta dernière lecture (pour toi : le serveur les a joués). Ils se savent dans le récit par quelqu'un, un écran ou un téléphone, après leur heure ; jamais avant. Les autres viennent à la lecture suivante." };
};
