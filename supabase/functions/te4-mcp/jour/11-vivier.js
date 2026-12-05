// TE4 2.0 — étape 7 : le bas du classement WTA vit aussi. Le circuit secondaire (WTA 125, ITF) donne des points chaque semaine
// à celles qui ne jouent pas un tableau du circuit ; les regens naissent dans un vivier caché et montent selon leur potentiel ;
// à la fin de la saison, des joueuses prennent leur retraite (le code de SIMULATION DES MATCHS). Rien de cela ne touche l'ATP.
const J = globalThis.__TE4J;

// le circuit secondaire : une semaine sur deux environ, un résultat tiré (premier tour perdu … titre), à la mesure de son niveau
J.SECONDAIRE = { rangMin: 40, q: 0.55, issues: [[0.40, 0.15], [0.25, 0.5], [0.17, 1.1], [0.10, 2.0], [0.05, 3.2], [0.03, 5.0]] };
J.SECONDAIRE.moyenne = J.SECONDAIRE.issues.reduce((s, [p, f]) => s + p * f, 0);
J.CAT_CIRCUIT = new Set(["GRAND CHELEM", "WTA 1000", "WTA 500", "WTA 250", "FINALS"]);

// les points qu'on a au rang r (le classement du moment ; au-delà, la pente du bas du classement)
J.pointsAuRang = function (classement, r) {
  const L = classement.filter(j => j.points > 0).sort((a, b) => a.rang - b.rang);
  if (!L.length) return 0;
  if (r <= 1) return L[0].points;
  if (r <= L.length) { const i = Math.floor(r) - 1, f = r - Math.floor(r); return L[i].points + f * ((L[i + 1] || L[i]).points - L[i].points); }
  const der = L[L.length - 1]; return der.points * Math.pow(der.rang / r, 1.3);
};
J.anneeDe = d => +String(d).slice(0, 4);

// le niveau de chacune (ce qu'elle « vaut » sur un an) : ses points au lancement, puis l'âge (déclin) ; les regens suivent leur courbe
J.etatVivier = function (S) {
  if (S.V) return S.V;
  const C = S.C, v = C.une("wta-vivier") || {};
  S.V = { niveaux: Object.assign({}, v.niveaux || {}), regens: (v.regens || []).slice(), retraites: Object.assign({}, v.retraites || {}), utilises: (v.utilises || []).slice(),
    courbe: v.courbe || null, change: false };
  // la courbe du classement au lancement (les 200 premières) : elle donne le rang affiché au-delà du 150e
  if (!S.V.courbe && S.classement.length >= 150) { S.V.courbe = S.classement.slice().sort((a, b) => a.rang - b.rang).slice(0, 200).map(j => j.points); S.V.change = true; }
  // le niveau de départ de celles qu'on ne connaît pas encore : leurs points d'aujourd'hui (la date : celle du classement)
  const depuis = (C.X && C.X.dateWTA) || C.date;
  for (const j of S.classement || []) if (!S.V.niveaux[j.nom] && !S.V.regens.some(x => x.nom === j.nom)) { S.V.niveaux[j.nom] = { v: j.points || 0, age: j.age || null, depuis }; S.V.change = true; }
  return S.V;
};
J.ageWTA = function (V, nom, lundi) {
  const n = V.niveaux[nom], r = V.regens.find(x => x.nom === nom);
  if (r) return r.age + J.anneeDe(lundi) - J.anneeDe(r.entree);
  return n && n.age ? n.age + J.anneeDe(lundi) - J.anneeDe(n.depuis) : null;
};
J.valeurWTA = function (S, nom, lundi) {
  const V = J.etatVivier(S), rg = V.regens.find(x => x.nom === nom);
  if (rg) {
    const ans = Math.max(0, J.joursEntre(rg.entree, lundi) / 365), duree = 3.5 + 2 * J.h01("TE4-VIVIER-DUREE|" + nom);
    const p = Math.pow(Math.min(1, ans / duree), 0.7), r = Math.exp(Math.log(rg.rangDepart) + (Math.log(rg.pot) - Math.log(rg.rangDepart)) * p);
    return J.pointsAuRang(S.classement, r);
  }
  const n = V.niveaux[nom];
  if (!n) return 0;
  const age = J.ageWTA(V, nom, lundi);
  const d = age ? J.declin(nom, age) - J.declin(nom, n.age) : 0;
  return n.v * Math.exp(d / 158);
};

// chaque lundi, avant le classement : les points de la semaine écoulée sur le circuit secondaire
J.secondaireWTA = function (S, lundi) {
  const C = S.C, V = J.etatVivier(S), SEC = J.SECONDAIRE, debut = J.addDays(lundi, -7), fin = J.addDays(lundi, -1);
  // le niveau de départ de celles qu'on ne connaît pas encore : leurs points d'aujourd'hui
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

// le premier lundi du mois : une regen entre dans le vivier (une identité de la banque écrite par Claude ; potentiel et âge par le code)
J.nouvelleRegen = function (S, lundi) {
  if (+lundi.slice(8, 10) > 7) return null;
  const V = J.etatVivier(S), banque = ((S.C.une("wta-regens-banque") || {}).liste || []);
  const id = banque.find(x => x && x.nom && !V.utilises.includes(x.nom) && !V.regens.some(r => r.nom === x.nom));
  if (!id) return null;
  // une identité peut déjà porter son potentiel et son âge (décidés au feedback) ; sinon, le code les tire
  const pot = +id.pot || J.regenPot(id.nom), h = J.h01("TE4-VIVIER-AGE|" + id.nom);
  const age = +id.age || (pot <= 20 ? (h < 0.6 ? 16 + Math.floor(h * 3.4) : 18) : 18 + Math.floor(h * 3));
  const rg = { nom: id.nom, pays: id.pays || null, style: id.style || null, age, entree: lundi, pot, rangDepart: Math.round(450 + 200 * J.h01("TE4-VIVIER-DEP|" + id.nom)) };
  V.regens.push(rg); V.utilises.push(id.nom); V.change = true;
  return rg;
};

// à la fin de la saison (le premier lundi de décembre) : qui arrête (le code de SIMULATION DES MATCHS, d'après l'âge et le rang)
J.retraitesWTA = function (S, lundi) {
  if (lundi.slice(5, 7) !== "12" || +lundi.slice(8, 10) > 7) return [];
  const V = J.etatVivier(S), an = String(J.anneeDe(lundi));
  if (V.retraites[an]) return [];
  const out = [];
  for (const j of S.classement) {
    if (j.nom === S.C.noms.partenaire) continue;
    const age = J.ageWTA(V, j.nom, lundi) || j.age;
    if (age && J.retraite(j.nom, age, j.rang, +an)) out.push(j.nom);
  }
  V.retraites[an] = out; V.change = true;
  return out;
};

// ce que le classement du lundi doit savoir des regens (âge, pays, potentiel : le moteur des matchs s'en sert)
J.infosRegens = function (S, lundi) {
  const V = J.etatVivier(S), out = {};
  for (const r of V.regens) out[r.nom] = { age: r.age + J.anneeDe(lundi) - J.anneeDe(r.entree), pays: r.pays, rangPot: r.pot };
  return out;
};
J.finirVivier = function (S) {
  const V = S.V;
  if (V && V.change) S.out.fiches.push({ id: "wta-vivier", type: "wta-vivier", titre: "La WTA du serveur : niveaux, regens du vivier, retraites",
    data: { niveaux: V.niveaux, regens: V.regens, retraites: V.retraites, utilises: V.utilises, courbe: V.courbe } });
};
