// TE4 2.0 — étape 7 : le niveau caché des joueuses WTA, et le bas du classement qui vit.
// Chaque joueuse a un niveau (ce qu'elle « vaut » en points sur un an), mesuré sur une échelle FIXE : les points du classement
// au lancement, rang par rang. Une jeune (23 ans ou moins) monte vers son potentiel selon sa trajectoire (le tirage de potentiel()
// de SIMULATION DES MATCHS : éclosion, progression normale, plafond plus bas, échec), jusqu'à son pic vers 23-26 ans ;
// à partir de 30 ans, le niveau baisse (le profil de declin()) ; chaque saison a ses hauts et ses bas.
// Le vivier : les regens (une identité de la banque écrite par Claude) et de vraies jeunes encore hors classement ; elles montent
// et apparaissent au classement quand elles y arrivent. Le circuit secondaire (WTA 125, ITF) donne des points à celles qui ne jouent
// pas un tableau du circuit. À la fin de la saison, des joueuses prennent leur retraite. Rien de cela ne touche l'ATP.
const J = globalThis.__TE4J;

// le circuit secondaire : une semaine sur deux environ, un résultat tiré (premier tour perdu … titre), à la mesure de son niveau
J.SECONDAIRE = { rangMin: 40, q: 0.55, issues: [[0.40, 0.15], [0.25, 0.5], [0.17, 1.1], [0.10, 2.0], [0.05, 3.2], [0.03, 5.0]] };
J.SECONDAIRE.moyenne = J.SECONDAIRE.issues.reduce((s, [p, f]) => s + p * f, 0);
J.CAT_CIRCUIT = new Set(["GRAND CHELEM", "WTA 1000", "WTA 500", "WTA 250", "FINALS"]);
// les réglages du vivier (réglés sur dix saisons simulées : le niveau, les âges et le renouvellement restent ceux du circuit réel)
J.VIVIER = { regensParMois: 2, bruitSaison: 0.12, rangDepart: [450, 650], forme: 0.5, declinNiveau: [[30, 10], [31, 25], [32, 40], [33, 65], [34, 95], [35, 130], [36, 170], [37, 210]],
  // le bas du classement : la carrière s'arrête plus tôt (le circuit coûte cher) ; une carrière dans le top 200 dure en moyenne 6 à 7 ans
  arretBas: [[60, 28, 0.08], [100, 26, 0.14], [150, 25, 0.22]] };

// les points qu'on a au rang r dans un classement donné (au-delà du dernier, la pente du bas du classement)
J.pointsAuRang = function (classement, r) {
  const L = classement.filter(j => j.points > 0).sort((a, b) => a.rang - b.rang);
  if (!L.length) return 0;
  if (r <= 1) return L[0].points;
  if (r <= L.length) { const i = Math.floor(r) - 1, f = r - Math.floor(r); return L[i].points + f * ((L[i + 1] || L[i]).points - L[i].points); }
  const der = L[L.length - 1]; return der.points * Math.pow(der.rang / r, 1.3);
};
// l'échelle fixe : les points du classement au lancement (la courbe), rang par rang
J.refPoints = function (V, r) {
  const c = V.courbe; if (!c || !c.length) return 0;
  const n = c.length; r = Math.max(1, r);
  if (r <= n) { const i = Math.floor(r) - 1, f = r - Math.floor(r); return c[i] + f * ((c[i + 1] !== undefined ? c[i + 1] : c[i]) - c[i]); }
  return c[n - 1] * Math.pow(n / r, 1.3);
};
J.anneeDe = d => +String(d).slice(0, 4);

// la trajectoire d'une jeune : le même tirage que potentiel() (TE4-POT) ; c multiplie le classement visé, pic = l'âge du sommet
J.trajectoire = function (nom) {
  // (c varie un peu autour de la valeur de potentiel() : une éclosion va parfois bien plus haut que prévu)
  const x = J.rnd(`TE4-POT|${nom}`).random(), h = J.h01("TE4-PIC|" + nom), g = J.h01("TE4-C|" + nom);
  if (x < .2) return { type: "éclosion", c: .3 + .5 * g, pic: 21.5 + 2.5 * h };
  if (x < .65) return { type: "progression", c: .85 + .3 * g, pic: 22.5 + 3 * h };
  if (x < .9) return { type: "plafond plus bas", c: 1.6 + .8 * g, pic: 22 + 3 * h };
  return { type: "échec", c: 2.5 + 1.5 * g, pic: 21.5 + 2 * h };
};
// le potentiel d'une jeune réelle absente de la liste : ce que donne en moyenne son classement à son âge
J.potDefaut = function (rang, age) {
  const f = age <= 16 ? 8 : age <= 17 ? 6.5 : age <= 18 ? 5 : age <= 19 ? 4 : age <= 20 ? 3 : age <= 21 ? 2.2 : age <= 22 ? 1.7 : 1.35;
  return Math.max(1, Math.round((rang || 300) / f));
};
// le déclin du niveau (en points Elo, du profil de declin() : longévité, normal, précoce), à partir de 30 ans
J.declinNiveau = function (nom, age) {
  if (!age || age < 30) return 0;
  const x = J.rnd(`TE4-AGE|${nom}`).random(), k = x < .25 ? .5 : x < .75 ? 1 : 1.5, T = J.VIVIER.declinNiveau;
  let d = T[T.length - 1][1] + 20 * (age - T[T.length - 1][0]);
  for (const [a, v] of T) if (age === a) { d = v; break; }
  return -Math.min(200, d * k);
};
// les hauts et les bas : une saison meilleure ou moins bonne que prévu (lissé d'une saison à l'autre ; zéro au point de départ)
J.bruitSaison = function (nom, depuis, jour) {
  const s = J.VIVIER.bruitSaison; if (!s) return 0;
  const e = y => J.rnd(`TE4-SAISON|${nom}|${y}`).gauss(0, 1) * s;
  const pos = d => { const y = J.anneeDe(d), x = y + J.joursEntre(`${y}-01-01`, d) / 365.25 - 0.5, b = Math.floor(x), f = x - b; return e(b) * (1 - f) + e(b + 1) * f; };
  return pos(jour) - pos(depuis);
};

J.etatVivier = function (S) {
  if (S.V) return S.V;
  const C = S.C, v = C.une("wta-vivier") || {};
  S.V = { niveaux: Object.assign({}, v.niveaux || {}), regens: (v.regens || []).slice(), retraites: Object.assign({}, v.retraites || {}), utilises: (v.utilises || []).slice(),
    courbe: v.courbe || null, vues: (v.vues || []).slice(), change: false };
  const P = C.une("wta-potentiels") || {};
  S.V.pots = {}; for (const p of P.liste || []) if (p && p.nom && +p.pot) S.V.pots[p.nom] = +p.pot;
  // la courbe du classement au lancement (les 200 premières) : l'échelle fixe des niveaux, et le rang affiché au-delà du 150e
  if (!S.V.courbe && S.classement.length >= 150) { S.V.courbe = S.classement.slice().sort((a, b) => a.rang - b.rang).slice(0, 200).map(j => j.points); S.V.change = true; }
  // le niveau de départ de celles qu'on ne connaît pas encore : leurs points d'aujourd'hui (la date : celle du classement)
  const depuis = (C.X && C.X.dateWTA) || C.date;
  for (const j of S.classement || []) if (!S.V.niveaux[j.nom] && !S.V.regens.some(x => x.nom === j.nom)) { S.V.niveaux[j.nom] = { v: j.points || 0, age: j.age || null, depuis }; S.V.change = true; }
  // celles qu'on a déjà vues dans le top 200 (au lancement : tout le top 200)
  if (!S.V.vues.length && S.classement.length) { S.V.vues = S.classement.filter(j => j.rang <= 200).map(j => j.nom); S.V.change = true; }
  // les vraies jeunes encore hors classement (la liste des potentiels, « hors ») : dans le vivier dès le départ, à leur vrai rang
  for (const p of P.liste || []) {
    if (!p || !p.hors || !p.nom || S.V.utilises.includes(p.nom) || S.V.niveaux[p.nom] || S.V.regens.some(r => r.nom === p.nom)) continue;
    S.V.regens.push({ nom: p.nom, pays: p.pays || null, style: p.style || null, age: +p.age || 18, entree: depuis, pot: +p.pot || J.regenPot(p.nom), rangDepart: +p.rang || 600, reelle: true });
    S.V.utilises.push(p.nom); S.V.change = true;
  }
  return S.V;
};
J.ageWTA = function (V, nom, lundi) {
  const n = V.niveaux[nom], r = V.regens.find(x => x.nom === nom);
  if (r) return r.age + J.anneeDe(lundi) - J.anneeDe(r.entree);
  return n && n.age ? n.age + J.anneeDe(lundi) - J.anneeDe(n.depuis) : null;
};
// le niveau d'une joueuse un lundi donné (en points, sur l'échelle du lancement)
J.valeurWTA = function (S, nom, lundi) {
  const V = J.etatVivier(S), rg = V.regens.find(x => x.nom === nom), n = V.niveaux[nom];
  let v0, age0, depuis, pot;
  if (rg) { v0 = J.refPoints(V, rg.rangDepart); age0 = rg.age; depuis = rg.entree; pot = rg.pot; }
  else if (n) {
    v0 = n.v; age0 = n.age; depuis = n.depuis;
    pot = V.pots[nom] || (age0 && age0 <= 23 ? J.potDefaut(J.rangSurCourbe(V.courbe, v0) || 300, age0) : null);
  } else return 0;
  if (!v0 || !depuis) return v0 || 0;
  const ans = Math.max(0, J.joursEntre(depuis, lundi) / 365.25);
  let lv = Math.log(v0);
  // une jeune monte vers son sommet (vite d'abord, puis moins) ; en cas de plafond bas ou d'échec, elle peut aussi redescendre un peu
  if (pot && age0 && age0 <= 23) {
    const t = J.trajectoire(nom), cible = Math.log(Math.max(1, J.refPoints(V, Math.max(1, pot * t.c))));
    const T = Math.max(1, t.pic - age0);
    if (cible > lv) lv += (cible - lv) * Math.pow(Math.min(1, ans / T), J.VIVIER.forme);
    else if (t.c >= 2) lv += (cible - lv) * 0.5 * Math.min(1, ans / 3);
  }
  // le déclin à partir de 30 ans (ce qu'il y avait déjà au départ est dans ses points de départ) ; plus le sommet est modeste,
  // plus il arrive tôt (une joueuse du top 20 décline vers 30 ans, une joueuse du top 100 vers 27-28 ans)
  if (age0) {
    const sommet = J.rangSurCourbe(V.courbe, Math.max(v0, Math.exp(lv))) || 300, avance = sommet <= 20 ? 0 : sommet <= 60 ? 2 : sommet <= 150 ? 3 : 4;
    const age = Math.floor(age0 + ans) + avance;
    lv += (J.declinNiveau(nom, age) - J.declinNiveau(nom, Math.max(age0 + avance, 29))) / 158;
  }
  lv += J.bruitSaison(nom, depuis, lundi);
  return Math.exp(lv);
};

// chaque lundi, avant le classement : les points de la semaine écoulée sur le circuit secondaire
J.secondaireWTA = function (S, lundi) {
  const C = S.C, V = J.etatVivier(S), SEC = J.SECONDAIRE, debut = J.addDays(lundi, -7), fin = J.addDays(lundi, -1);
  for (const j of S.classement) if (!V.niveaux[j.nom] && !V.regens.some(x => x.nom === j.nom)) { V.niveaux[j.nom] = { v: j.points || 0, age: j.age || null, depuis: lundi }; V.change = true; }
  const surLeCircuit = new Set();
  for (const t of Object.values(S.tabs)) if ((t.du || "") <= fin && (t.au || "") >= debut) for (const n of t.slots || []) if (n && n !== "BYE") surLeCircuit.add(n);
  const absentes = C.absentesLe ? C.absentesLe(fin) : (C.absentes || new Set());
  const retraitees = new Set(Object.values(V.retraites).flat());
  const circuit52 = {}, d52 = J.addDays(lundi, -364);
  for (const e of S.registre) if (e.date > d52 && e.date <= lundi && J.CAT_CIRCUIT.has(String(e.categorie || "").toUpperCase())) for (const [n, p] of Object.entries(e.points || {})) circuit52[n] = (circuit52[n] || 0) + p;
  const qui = S.classement.filter(j => j.rang > SEC.rangMin).map(j => j.nom).concat(V.regens.map(x => x.nom));
  const pts = {};
  for (const nom of [...new Set(qui)]) {
    if (nom === C.noms.partenaire || surLeCircuit.has(nom) || absentes.has(nom) || retraitees.has(nom)) continue;
    if (J.h01(`TE4-SEC|${lundi}|${nom}`) >= SEC.q) continue;
    const manque = Math.max(0, J.valeurWTA(S, nom, lundi) - (circuit52[nom] || 0));
    if (!manque) continue;
    let x = J.h01(`TE4-SEC-R|${lundi}|${nom}`), f = SEC.issues[SEC.issues.length - 1][1];
    for (const [p, ff] of SEC.issues) { if (x < p) { f = ff; break; } x -= p; }
    const p = Math.round(manque / (52 * SEC.q * SEC.moyenne) * f);
    if (p > 0) pts[nom] = p;
  }
  if (!Object.keys(pts).length) return;
  const e = { tournoi: "circuit-secondaire", categorie: "secondaire", date: lundi, points: pts, source: "serveur" };
  S.registre.push(e); S.out.registre.push(e);
  S.out.fiches.push({ id: `wtapts-${lundi}-circuit-secondaire`, type: "wta-points", titre: `Points WTA — circuit secondaire (semaine du ${debut})`, data: e });
};

// le premier lundi du mois : de nouvelles regens entrent dans le vivier (les identités de la banque écrite par Claude, dans l'ordre)
J.nouvelleRegen = function (S, lundi) {
  if (+lundi.slice(8, 10) > 7) return [];
  const V = J.etatVivier(S), banque = ((S.C.une("wta-regens-banque") || {}).liste || []), out = [];
  for (let k = 0; k < J.VIVIER.regensParMois; k++) {
    const id = banque.find(x => x && x.nom && !V.utilises.includes(x.nom) && !V.regens.some(r => r.nom === x.nom));
    if (!id) break;
    // une identité peut déjà porter son potentiel et son âge (décidés au feedback) ; sinon, le code les tire
    const pot = +id.pot || J.regenPot(id.nom), h = J.h01("TE4-VIVIER-AGE|" + id.nom), [d0, d1] = J.VIVIER.rangDepart;
    // l'âge à l'entrée : 16 à 19 ans (les plus douées entrent plus jeunes)
    const age = +id.age || (pot <= 20 ? 16 + Math.floor(h * 2.5) : 16 + Math.floor(h * 4));
    const rg = { nom: id.nom, pays: id.pays || null, style: id.style || null, age, entree: lundi, pot, rangDepart: Math.round(d0 + (d1 - d0) * J.h01("TE4-VIVIER-DEP|" + id.nom)) };
    V.regens.push(rg); V.utilises.push(id.nom); V.change = true; out.push(rg);
  }
  // la banque s'épuise : une note pour Claude (il écrit de nouvelles identités)
  const reste = banque.filter(x => x && x.nom && !V.utilises.includes(x.nom)).length;
  if (reste < 12 && S.out.fiches) S.out.fiches.push({ id: "a-faire-claude-regens", type: "a-faire-claude", titre: "Banque des regens WTA presque vide : écrire de nouvelles identités", data: { quoi: "regens", reste } });
  return out;
};

// à la fin de la saison (le premier lundi de décembre) : qui arrête (le code de SIMULATION DES MATCHS, d'après l'âge et le rang)
J.retraitesWTA = function (S, lundi) {
  if (lundi.slice(5, 7) !== "12" || +lundi.slice(8, 10) > 7) return [];
  const V = J.etatVivier(S), an = String(J.anneeDe(lundi));
  if (V.retraites[an]) return [];
  const out = [];
  const B = J.VIVIER.arretBas;
  // quand le milieu du classement est plus dense qu'au lancement (plus de joueuses de ce niveau), les places sont plus chères :
  // on arrête plus souvent ; quand il se vide, moins souvent (le niveau du circuit reste celui du circuit réel)
  const vals = S.classement.map(j => J.valeurWTA(S, j.nom, lundi)).sort((a, b) => b - a);
  const dens = r => vals.length >= r && J.refPoints(V, r) ? vals[r - 1] / J.refPoints(V, r) : 1;
  const fDe = r => Math.max(0.5, Math.min(4, Math.pow(dens(Math.min(r + 40, 200)), 2)));
  for (const j of S.classement) {
    if (j.nom === S.C.noms.partenaire) continue;
    const age = J.ageWTA(V, j.nom, lundi) || j.age;
    if (!age) continue;
    if (J.retraite(j.nom, age, j.rang, +an)) { out.push(j.nom); continue; }
    // plus bas au classement, la carrière s'arrête plus tôt (le circuit coûte cher) : [rang au-delà duquel, âge minimum, probabilité]
    let q = 0; for (const [r, a, p] of B) if (j.rang > r && age >= a) q = Math.max(q, Math.min(0.6, p * fDe(r)));
    if (q && J.h01(`TE4-RET-BAS|${j.nom}|${an}`) < q) out.push(j.nom);
  }
  V.retraites[an] = out; V.change = true;
  return out;
};

// après le classement du lundi : celles qui entrent pour la première fois dans le top 200 (une regen, ou une vraie jeune qui y arrive enfin)
J.nouvellesTop200 = function (S, lignes) {
  const V = J.etatVivier(S), vues = new Set(V.vues), out = [];
  for (const l of lignes) if (l.rang <= 200 && !vues.has(l.nom)) {
    const rg = V.regens.find(r => r.nom === l.nom);
    out.push({ nom: l.nom, rang: l.rang, age: J.ageWTA(V, l.nom, l.date), pays: rg ? rg.pays : null, regen: !!rg && !rg.reelle });
    V.vues.push(l.nom); V.change = true;
  }
  return out;
};

// ce que le classement du lundi doit savoir des regens (âge, pays, potentiel)
J.infosRegens = function (S, lundi) {
  const V = J.etatVivier(S), out = {};
  for (const r of V.regens) out[r.nom] = { age: r.age + J.anneeDe(lundi) - J.anneeDe(r.entree), pays: r.pays, rangPot: r.pot };
  return out;
};
J.finirVivier = function (S) {
  const V = S.V;
  if (V && V.change) S.out.fiches.push({ id: "wta-vivier", type: "wta-vivier", titre: "La WTA du serveur : niveaux, regens du vivier, retraites",
    data: { niveaux: V.niveaux, regens: V.regens, retraites: V.retraites, utilises: V.utilises, courbe: V.courbe, vues: V.vues } });
};
