// TE4 2.0 — étape 3 : les tirages du jour (UE, pluie, météo) et le choix de la piste.
const J = globalThis.__TE4J;

// ---------- 1. UE + pluie : exactement le code des INSTRUCTIONS (§ 8) ----------
// for c,p in (("PETIT",.27),("GROS",.02),("MEGA",.001),(v,m)): x=int(sha256(f"TE4-HISTORY-UE-A-V1|{d}|{c}").hexdigest()[:8],16)/2**32
J.tirageUE = function (date, ville, m) {
  const x = c => parseInt(J.sha256(`TE4-HISTORY-UE-A-V1|${date}|${c}`).slice(0, 8), 16) / 4294967296;
  const out = { PETIT: x("PETIT") < 0.27, GROS: x("GROS") < 0.02, MEGA: x("MEGA") < 0.001 };
  const v = "PLUIE " + ville, xp = x(v);
  out.pluie = xp < m; out.intensite = J.pyRound(xp / m, 2); out.cle = v; out.m = m;
  out.ue = out.MEGA ? "MEGA" : out.GROS ? "GROS" : out.PETIT ? "PETIT" : null;
  return out;
};

// ---------- 2. Les zones de climat (TENNIS_ET_MONDE § 12) ----------
J.ZONES = {
  desert: { villes: ["Indian Wells", "Palm Springs", "Doha", "Dubaï", "Riyad", "Djeddah", "Abu Dhabi"], seuils: [0.80, 0.97, 9], m: () => 0.05 },
  med: { villes: ["Antibes", "Cap d'Antibes", "Juan-les-Pins", "Monaco", "Monte-Carlo", "Roquebrune-Cap-Martin", "Nice", "Cannes", "Madrid", "Rome", "Barcelone", "Majorque", "Bonifacio", "Marseille", "Athènes", "Umag", "Bastad", "Båstad"], seuils: [0.45, 0.80, 0.95],
    m: mois => (mois >= 6 && mois <= 8) ? 0.07 : (mois >= 9 && mois <= 11) ? 0.23 : 0.2 },
  ocean: { villes: ["Paris", "Londres", "Wimbledon", "Queen's", "Queen’s", "Roehampton", "Eastbourne", "'s-Hertogenbosch", "’s-Hertogenbosch", "Rosmalen", "Rotterdam", "Brighton", "Northampton", "Nottingham", "Lyon", "Bordeaux", "Metz", "Anvers", "Antwerp", "Bruxelles"], seuils: [0.55, 0.90, 0.99],
    m: mois => (mois >= 6 && mois <= 8) ? 0.27 : 0.3 },
  continent: { villes: ["Stuttgart", "Munich", "Halle", "Hambourg", "Hamburg", "Vienne", "Gstaad", "Moscou", "Montréal", "Toronto", "Cincinnati", "Mason", "Berlin", "Bad Homburg", "Bâle", "Basel", "Kitzbühel", "Prague", "Iași", "Stockholm", "Turin", "Genève", "Astana", "Almaty"], seuils: [0.40, 0.75, 0.93],
    m: mois => (mois >= 3 && mois <= 8) ? 0.35 : 0.3 },
  humide: { villes: ["Miami", "Washington", "Washington DC", "New York", "Flushing Meadows", "Shanghai", "Wuhan", "Tokyo", "Pékin", "Brisbane", "Atlanta", "Winston-Salem", "Chengdu", "Zhuhai", "Singapour", "Séoul", "Ningbo", "Osaka", "Guangzhou", "Hong Kong", "Manille", "Charlotte", "Memphis", "Monterrey", "Guadalajara", "São Paulo", "Newport", "Delray Beach", "Houston", "Acapulco"], seuils: [0.30, 0.65, 0.90],
    m: (mois, ville) => {
      if (/Miami/.test(ville) && mois === 3) return 0.13;
      if (/Pékin/.test(ville) && mois >= 9 && mois <= 11) return 0.1;
      if (/Shanghai|Wuhan/.test(ville) && mois === 10) return 0.25;
      return (mois >= 6 && mois <= 8) ? 0.3 : 0.25;
    } },
  australie: { villes: ["Melbourne", "Adélaïde", "Hobart", "Sydney", "Perth", "Auckland"], seuils: [0.50, 0.85, 0.97], m: () => 0.2 }
};
J.zoneDe = function (ville) {
  const v = (ville || "").toLowerCase();
  for (const [z, d] of Object.entries(J.ZONES)) if (d.villes.some(x => v.includes(x.toLowerCase()))) return z;
  return "ocean";
};
J.mPluie = (ville, mois) => { const z = J.zoneDe(ville); return J.pyRound(J.ZONES[z].m(mois, ville), 3); };
J.intensiteTexte = function (zone, i) {
  const s = J.ZONES[zone].seuils;
  return i < s[0] ? "faible" : i < s[1] ? "modérée" : i < s[2] ? "forte" : "très forte";
};

// ---------- 3. Les normales (température maximale moyenne, °C, janvier → décembre, valeurs arrondies) ----------
J.NORMALES = {
  "Paris": [7.5, 8.9, 12.6, 16.1, 19.8, 23.2, 25.5, 25.2, 21.3, 16.5, 11.0, 8.0],
  "Londres": [8.4, 9.0, 11.7, 15.0, 18.4, 21.6, 23.9, 23.4, 20.3, 15.9, 11.6, 8.8],
  "Eastbourne": [8.5, 8.6, 10.6, 13.3, 16.4, 19.2, 21.4, 21.6, 19.5, 16.0, 12.0, 9.3],
  "Northampton": [7.5, 8.0, 10.8, 13.8, 17.2, 20.2, 22.6, 22.2, 19.1, 14.8, 10.5, 7.8],
  "Antibes": [13.3, 13.7, 15.6, 17.6, 21.2, 25.0, 27.8, 28.1, 24.8, 21.0, 16.7, 13.9],
  "Bonifacio": [13.5, 13.5, 15.0, 17.5, 21.5, 25.5, 28.5, 29.0, 25.5, 22.0, 17.5, 14.5],
  "Madrid": [10.0, 12.0, 16.0, 18.0, 22.5, 28.5, 32.0, 31.5, 26.5, 20.0, 13.5, 10.5],
  "Rome": [12.5, 13.5, 16.0, 19.0, 23.5, 27.5, 31.0, 31.0, 27.0, 22.0, 16.5, 13.0],
  "Moscou": [-3.5, -2.5, 3.5, 12.0, 19.5, 23.0, 25.0, 22.5, 16.5, 9.0, 2.0, -2.0],
  "Berlin": [3.5, 5.0, 9.5, 15.5, 19.5, 22.5, 24.5, 24.5, 19.5, 13.5, 7.5, 4.0],
  "Halle": [4.5, 5.5, 9.5, 14.5, 18.5, 21.0, 23.5, 23.0, 19.0, 14.0, 8.5, 5.0],
  "Stuttgart": [4.0, 6.0, 11.0, 15.5, 19.5, 23.0, 25.0, 24.5, 20.0, 14.5, 8.5, 4.5],
  "Hambourg": [3.5, 4.5, 8.5, 13.5, 18.0, 21.0, 23.0, 22.5, 18.5, 13.5, 8.0, 4.5],
  "Vienne": [3.0, 5.5, 10.5, 16.0, 21.0, 24.5, 26.5, 26.0, 21.0, 15.0, 8.5, 4.0],
  "Bâle": [5.0, 7.0, 12.0, 16.0, 20.5, 24.0, 26.0, 25.5, 21.0, 15.5, 9.0, 5.5],
  "Gstaad": [1.5, 3.0, 7.0, 11.0, 15.5, 19.0, 21.5, 21.0, 17.0, 12.5, 6.0, 2.0],
  "Rotterdam": [6.5, 7.5, 11.0, 15.0, 18.5, 21.5, 23.5, 23.5, 20.0, 15.5, 10.5, 7.0],
  "Lyon": [7.0, 9.0, 14.0, 17.5, 21.5, 25.5, 28.5, 28.0, 23.5, 18.0, 11.5, 7.5],
  "Turin": [6.5, 9.5, 14.0, 17.5, 22.0, 26.5, 29.0, 28.0, 23.5, 17.0, 10.5, 7.0],
  "New York": [4.0, 5.5, 10.0, 16.5, 22.0, 27.0, 29.5, 28.5, 25.0, 18.5, 12.5, 6.5],
  "Washington": [6.5, 8.5, 13.5, 19.5, 24.5, 29.5, 32.0, 31.0, 27.0, 20.5, 14.0, 8.5],
  "Montréal": [-5.5, -3.5, 2.5, 11.5, 19.0, 24.0, 26.5, 25.5, 20.5, 13.0, 5.5, -2.0],
  "Toronto": [-1.0, 0.0, 5.0, 12.0, 19.0, 24.5, 27.0, 26.0, 21.5, 14.5, 7.5, 1.5],
  "Cincinnati": [4.0, 6.5, 12.0, 18.5, 24.0, 28.5, 30.5, 30.0, 26.5, 19.5, 12.5, 6.0],
  "Miami": [24.5, 25.5, 26.5, 28.0, 30.0, 31.5, 32.5, 32.5, 31.5, 29.5, 27.0, 25.0],
  "Indian Wells": [21.0, 23.0, 27.0, 31.0, 35.5, 40.0, 42.0, 41.5, 38.5, 32.5, 25.5, 20.5],
  "Doha": [22.5, 24.0, 27.5, 32.5, 38.5, 41.5, 42.0, 41.0, 39.0, 35.0, 29.0, 24.5],
  "Dubaï": [24.0, 25.5, 28.5, 33.0, 37.5, 40.0, 41.5, 41.5, 39.5, 35.5, 30.5, 26.0],
  "Pékin": [2.0, 5.5, 12.5, 20.5, 27.0, 30.5, 31.5, 30.0, 26.0, 19.0, 10.0, 3.5],
  "Shanghai": [8.0, 10.0, 14.0, 20.0, 25.0, 28.0, 32.0, 31.5, 27.5, 23.0, 17.0, 10.5],
  "Wuhan": [8.0, 11.0, 15.5, 22.0, 27.0, 30.0, 33.0, 32.5, 28.5, 23.0, 16.5, 10.5],
  "Tokyo": [10.0, 10.5, 13.5, 19.0, 23.0, 26.0, 29.5, 31.5, 27.5, 22.0, 17.0, 12.0],
  "Melbourne": [26.0, 26.0, 24.0, 20.5, 17.0, 14.5, 14.0, 15.0, 17.0, 20.0, 22.0, 24.5],
  "Brisbane": [30.0, 29.5, 28.5, 26.5, 23.5, 21.0, 21.0, 22.0, 24.5, 26.5, 28.0, 29.5]
};
J.ALIAS_VILLE = { "Monaco": "Antibes", "Monte-Carlo": "Antibes", "Nice": "Antibes", "Cannes": "Antibes", "Juan-les-Pins": "Antibes", "Cap d'Antibes": "Antibes",
  "Roquebrune-Cap-Martin": "Antibes", "Majorque": "Rome", "Barcelone": "Rome", "Wimbledon": "Londres", "Queen's": "Londres", "Queen’s": "Londres", "Roehampton": "Londres",
  "Brighton": "Eastbourne", "Nottingham": "Northampton", "Bad Homburg": "Stuttgart", "Kitzbühel": "Gstaad", "Hamburg": "Hambourg", "Basel": "Bâle",
  "'s-Hertogenbosch": "Rotterdam", "’s-Hertogenbosch": "Rotterdam", "Rosmalen": "Rotterdam", "Mason": "Cincinnati", "Flushing Meadows": "New York",
  "Palm Springs": "Indian Wells", "Adélaïde": "Melbourne", "Washington DC": "Washington", "Metz": "Paris", "Bordeaux": "Paris" };
J.ZONE_DEFAUT = { desert: "Dubaï", med: "Antibes", ocean: "Londres", continent: "Berlin", humide: "New York", australie: "Melbourne" };
J.normale = function (ville, date) {
  let v = Object.keys(J.NORMALES).find(k => (ville || "").includes(k)) || J.ALIAS_VILLE[Object.keys(J.ALIAS_VILLE).find(k => (ville || "").includes(k))] || J.ZONE_DEFAUT[J.zoneDe(ville)];
  const t = J.NORMALES[v], d = new Date(date + "T12:00:00Z"), m = d.getUTCMonth(), j = d.getUTCDate();
  // interpolation entre le milieu des mois
  const a = j < 15 ? (m + 11) % 12 : m, b = (a + 1) % 12, f = j < 15 ? (j + 16) / 31 : (j - 15) / 31;
  return { ville: v, tmax: t[a] + (t[b] - t[a]) * f };
};

J.addDays = (date, n) => { const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
J.mois = date => +date.slice(5, 7);

// l'écart à la normale suit les jours (une chaleur dure plusieurs jours), le même pour toute une région
J.ECART_REGION = { "europe-ouest": 1, "europe-centre": 1.1, "europe-centre-est": 1.15, "mediterranee": 0.8, "desert": 0.5, "humide": 0.6, "humide-asie": 0.6, "australie": 1.2 };
J.anomalie = function (region, date) {
  let a = 0; const f = J.ECART_REGION[region] || 1;
  for (let k = 40; k >= 0; k--) {
    const d = J.addDays(date, -k);
    a = 0.75 * a + J.PyRandom(`TE4-METEO|${region}|${d}`).gauss(0, 2.4 * f);
  }
  return a;
};
J.REGION = { ocean: "europe-ouest", med: "mediterranee", continent: "europe-centre", desert: "desert", humide: "humide", australie: "australie" };
J.COTIERES = ["Eastbourne", "Majorque", "Monaco", "Monte-Carlo", "Antibes", "Juan", "Nice", "Bonifacio", "Brighton", "Saint-Tropez"];
J.VENTEUX = ["Indian Wells", "Miami", "Monte-Carlo", "Monaco", "Madrid", "Eastbourne", "Majorque", "Doha"];

// la météo du jour : texte pour le téléphone (« 24 °C · Ensoleillé ») et détail pour le narrateur
J.meteoDuJour = function (date, ville, opts) {
  opts = opts || {};
  // ce que la partie a déjà fixé (une canicule décidée, une journée racontée) prime sur le modèle
  const canon = opts.canon && opts.canon[date];
  if (canon && canon.texte) {
    const t0 = J.tirageUE(date, ville, J.mPluie(ville, J.mois(date)));
    return { ville, zone: J.zoneDe(ville), tmax: canon.tmax || null, canicule: !!canon.canicule, ciel: canon.ciel || canon.texte, pluie: !!canon.pluie,
      intensite: canon.intensite || null, moment: canon.moment || null, tirage: { cle: t0.cle, m: t0.m, x: t0.intensite }, texte: canon.texte, canon: true };
  }
  if (canon && canon.canicule) opts = Object.assign({}, opts, { canicule: true });
  const zone = J.zoneDe(ville), mois = J.mois(date), m = J.mPluie(ville, mois);
  const t = J.tirageUE(date, ville, m);
  const reg = J.REGION[zone] + (zone === "continent" && /Moscou|Astana|Almaty/.test(ville) ? "-est" : "") + (zone === "humide" && /Pékin|Shanghai|Wuhan|Tokyo|Chengdu|Zhuhai|Ningbo|Osaka|Guangzhou|Hong Kong|Séoul|Singapour|Manille/.test(ville) ? "-asie" : "");
  const n = J.normale(ville, date), an = J.anomalie(reg, date), an1 = J.anomalie(reg, J.addDays(date, -1)), an2 = J.anomalie(reg, J.addDays(date, -2));
  // le bord de mer amortit les écarts ; chaque ville a aussi sa petite variation du jour (deux jours de suite ne se ressemblent jamais tout à fait)
  const cote = J.COTIERES.some(v => ville.includes(v)) ? 0.7 : 1;
  const local = J.PyRandom(`TE4-METEO-LOCAL|${ville}|${date}`).gauss(0, 1.1);
  let tmax = Math.round(n.tmax + an * cote + local);
  const canicule = !!opts.canicule || (an >= 5.5 && an1 >= 5.5 && an2 >= 5.5 && n.tmax >= 20);
  if (canicule && tmax < n.tmax + 8) tmax = Math.round(n.tmax + 8 + Math.abs(an) * 0.4);
  const r = J.PyRandom(`TE4-CIEL|${date}|${ville}`);
  let ciel, intensite = null, moment = null;
  if (t.pluie) {
    intensite = canicule ? "orage court" : J.intensiteTexte(zone, t.intensite);
    const ete = mois >= 6 && mois <= 8, chaud = zone === "humide" || zone === "desert" || (ete && zone !== "ocean");
    if (canicule) moment = "un orage de chaleur court, en fin d'après-midi ou le soir";
    else if (zone === "desert") moment = "une averse brève et isolée";
    else if (chaud) moment = r.choice(["en fin d'après-midi", "en fin d'après-midi", "en soirée", "en début d'après-midi"]);
    else moment = r.choice(["le matin", "en fin de matinée", "en début d'après-midi", "en fin d'après-midi", "le soir", "par intermittence toute la journée"]);
    ciel = { "faible": r.choice(["Averses", "Bruine", "Quelques gouttes"]), "modérée": "Pluie", "forte": (chaud ? "Orages" : "Forte pluie"), "très forte": (chaud ? "Orage violent" : "Pluie toute la journée"), "orage court": "Orage en soirée" }[intensite];
    tmax -= intensite === "forte" || intensite === "très forte" ? 3 : intensite === "modérée" ? 2 : 1;
  } else {
    const x = r.random();
    const gris = zone === "ocean" ? 0.30 : zone === "continent" ? 0.22 : zone === "humide" ? 0.18 : 0.08;
    const soleil = an > 3 ? 0.70 : an < -2 ? 0.30 : 0.50;
    ciel = x < soleil ? "Ensoleillé" : x < soleil + (1 - soleil - gris) ? "Peu nuageux" : "Nuageux";
    if (zone === "ocean" && an < -1.5 && x > 0.6) ciel = "Ciel gris";
    if (J.VENTEUX.some(v => ville.includes(v)) && r.random() < 0.3) ciel += ", venteux";
    if (canicule) ciel = "Canicule";
  }
  return {
    ville, zone, tmax, normale: Math.round(n.tmax), ecart: Math.round(an), canicule, ciel,
    pluie: t.pluie, intensite, moment, tirage: { cle: t.cle, m, x: t.intensite },
    texte: `${tmax} °C · ${ciel}`
  };
};

// ---------- 4. Le choix de la piste ----------
// contexte.lieux : où se passe la journée (tournoi, hotel, restaurant, ville, voyage, maison, vacances) ; contexte.ensemble : le joueur et sa compagne ensemble
J.choisirPiste = function (date, taille, pistes, historique, contexte) {
  historique = (historique || []).filter(h => h.date < date).sort((a, b) => a.date < b.date ? -1 : 1);
  const deja = new Set(historique.map(h => h.id));
  const derniers = historique.slice(-6).map(h => h.theme), tons = historique.slice(-10).map(h => h.ton);
  const lieux = new Set(contexte.lieux || ["partout"]);
  let c = pistes.filter(p => p.taille === taille && !deja.has(p.id) && (!p.ensemble || contexte.ensemble) &&
    (p.lieux.includes("partout") || p.lieux.some(l => lieux.has(l))) &&
    (!p.qui.includes("partenaire") || contexte.partenaire !== false) &&
    !(p.conditions && p.conditions.some(k => !(contexte.conditions || []).includes(k))));
  const sansTheme = c.filter(p => !derniers.includes(p.theme));
  if (sansTheme.length >= 5) c = sansTheme;
  if (!c.length) return null;
  const r = J.PyRandom(`TE4-UE-PISTE|${date}|${taille}`);
  const partNeg = tons.length ? tons.filter(t => t === "negatif").length / tons.length : 0.4;
  const veutNeg = r.random() < (partNeg < 0.4 ? 0.6 : 0.25);
  let pool = c.filter(p => veutNeg ? p.ton === "negatif" : p.ton !== "negatif");
  if (!veutNeg) {
    // autant de positif, de drôle et de neutre que de négatif : parmi les autres, un ton tiré au sort
    const x = r.random(), ton = x < 0.38 ? "positif" : x < 0.62 ? "drole" : "neutre";
    const t = pool.filter(p => p.ton === ton);
    if (t.length) pool = t;
  }
  if (!pool.length) pool = c;
  // les pistes du lieu du jour d'abord (une piste « partout » reste possible)
  const precis = pool.filter(p => !p.lieux.includes("partout"));
  if (precis.length && r.random() < 0.6) pool = precis;
  const piste = r.choice(pool);
  const autres = c.filter(p => p.id !== piste.id && p.theme !== piste.theme);
  const secours = autres.length ? r.choice(autres) : null;
  return { piste, secours, candidates: c.length };
};
