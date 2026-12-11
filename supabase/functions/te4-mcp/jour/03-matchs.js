// TE4 2.0 — étape 3 : le moteur des matchs, recopié de la source SIMULATION DES MATCHS (même entrées, même score, même réf).
// Les réglages du jeu (jeux par set, tie-break, sets gagnants) sont des paramètres : avec les réglages actuels,
// le résultat est exactement celui du Python ; s'ils changent un jour (une réforme), le moteur suit.
const J = globalThis.__TE4J;

J.TOURS = ["Q1", "Q2", "Q3", "R1", "R2", "R3", "R4", "QF", "SF", "F", "RR"];
J.cle = function (date, ville, tour) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !J.TOURS.includes(tour) || !ville || ville !== ville.trim())
    throw new Error(`Clé refusée : ${date} ${ville} ${tour}`);
  return `${date} ${ville} ${tour}`;
};
J.niveau = p => Array.isArray(p) ? 2200 - 87 * Math.log(p[1]) : 1800 + 158 * Math.log(p / 800);
J.pyRoundInt = x => { const f = Math.floor(x), d = x - f; return d > 0.5 ? f + 1 : d < 0.5 ? f : (f % 2 === 0 ? f : f + 1); };
J.rnd = s => J.PyRandom(J.sha256(s));

J.potentiel = function (nom, rangPot, p) {
  const x = J.rnd(`TE4-POT|${nom}`).random();
  const [b, c] = x < .2 ? [25, .7] : x < .65 ? [15, 1] : x < .9 ? [5, 2] : [-10, 3];
  const e = 2200 - 87 * Math.log(Math.max(1, rangPot * c)) - J.niveau(p);
  return e <= 0 ? 0 : e > 60 ? b : Math.floor(b / 2);
};
J.regenPot = function (nom) {
  const x = J.rnd(`TE4-REGEN|${nom}`).random();
  return x < .5 ? 150 : x < .75 ? 100 : x < .88 ? 50 : x < .95 ? 20 : x < .99 ? 10 : 3;
};
J.declin = function (nom, age) {
  if (age < 30) return 0;
  const x = J.rnd(`TE4-AGE|${nom}`).random(), k = x < .25 ? .5 : x < .75 ? 1 : 1.5;
  return -Math.min(40, J.pyRoundInt((age < 32 ? 5 : age < 34 ? 10 : age < 36 ? 20 : 30) * k));
};
J.retraite = function (nom, age, rang, saison) {
  const q = (age < 32 ? 0 : age < 34 ? .1 : age < 36 ? .25 : .4) * (rang <= 20 ? .3 : rang <= 100 ? 1 : 1.5);
  return J.rnd(`TE4-RET|${nom}|${saison}`).random() < q;
};
J.blessure = function (date, ville, tour, nom, age = 25, charge = 0, rechute = 0) {
  const r = J.rnd(`TE4-BLESS|${J.cle(date, ville, tour)}|${nom}`);
  if (r.random() >= .026 + (age >= 30 ? .006 : 0) + .008 * charge + .02 * rechute) return null;
  const x = r.random();
  if (x < .45) return ["gêne", -r.choice([20, 30, 40]), r.choice([0, 0, 1])];
  if (x < .75) return ["abandon", 0, r.choice([1, 2, 2, 3, 4])];
  if (x < .95) return ["forfait", 0, r.choice([1, 1, 2, 3, 4, 6])];
  return [r.choice(["abandon", "forfait"]), 0, r.choice([8, 12, 16, 24, 36])];
};

J._pset = new Map();
J.pSet = function (ha, hb) {
  const k = ha + "|" + hb; if (J._pset.has(k)) return J._pset.get(k);
  const memo = new Map();
  const f = (a, b, s) => {
    if (a === 7 || (a === 6 && b <= 4)) return 1.0;
    if (b === 7 || (b === 6 && a <= 4)) return 0.0;
    if (a === 6 && b === 6) return Math.min(.9, Math.max(.1, .5 + .9 * (ha - hb)));
    const key = a * 100 + b * 10 + s; if (memo.has(key)) return memo.get(key);
    const g = s === 0 ? ha : 1 - hb;
    const v = g * f(a + 1, b, 1 - s) + (1 - g) * f(a, b + 1, 1 - s);
    memo.set(key, v); return v;
  };
  const v = f(0, 0, 0); J._pset.set(k, v); return v;
};
J.tenues = function (p) {
  let lo = 0.0, hi = 1.0, s = 0;
  for (let i = 0; i < 30; i++) { s = (lo + hi) / 2; if (s * s * (3 - 2 * s) < p) lo = s; else hi = s; }
  lo = -.35; hi = .35; let d = 0;
  for (let i = 0; i < 30; i++) {
    d = J.pyRound((lo + hi) / 2, 4);
    const v = (J.pSet(.63 + d, .63 - d) + 1 - J.pSet(.63 - d, .63 + d)) / 2;
    if (v < s) lo = d; else hi = d;
  }
  return [.63 + d, .63 - d];
};

J.REGLES_JEU = { jeux: 6, tieBreak: "tous", jeuxDernierSet: 6, pointsTbDernier: 7, setsGagnants: 2 };
J.reglesParDefaut = r => !r || (r.jeux === 6 && r.tieBreak === "tous" && r.jeuxDernierSet === 6 && r.pointsTbDernier === 7 && r.setsGagnants === 2);

// match(date, ville, tour, A, pa, ma, B, pb, mb, ab=None, stb=False) ; pa = points WTA ou ["rang", n] ; ma = { forme: 10, surface: -10, ... }
J.match = function (date, ville, tour, A, pa, ma, B, pb, mb, ab = null, stb = false, regles = null) {
  const k = J.cle(date, ville, tour);
  if (B < A) return J.match(date, ville, tour, B, pb, mb, A, pa, ma, ab, stb, regles);
  // (une clé qui commence par « _ » n'est pas un modificateur de niveau : _retour, la technique secrète du retour, 28-technique.js)
  const somme = m => Object.entries(m || {}).filter(([k]) => k[0] !== "_").reduce((x, [, y]) => x + y, 0);
  const ra = (ma && ma._retour) || 0, rb = (mb && mb._retour) || 0;
  const ea = J.niveau(pa) + Math.max(-60, Math.min(60, somme(ma))), eb = J.niveau(pb) + Math.max(-60, Math.min(60, somme(mb)));
  const ref = J.sha256(`${k}|${A}|${B}|${ea.toFixed(1)}|${eb.toFixed(1)}|${ab === null ? "None" : ab}|${stb ? "True" : "False"}${ra || rb ? `|R${ra}|${rb}` : ""}`).slice(0, 4).toUpperCase();
  const p = 1 / (1 + Math.pow(10, (eb - ea) / 400)), r = J.rnd(`TE4-SIM-V3|${k}|${A}|${B}`), res0 = {};
  const z = Math.log(p / (1 - p)) * 1.181 + r.gauss(0, 1);
  let [ha, hb] = J.tenues(J.pyRound(Math.min(.995, Math.max(.005, 1 / (1 + Math.exp(-z)))), 3));
  // le retour secret : le service adverse tient moins souvent (sans changer le tirage : même suite de hasard)
  if (ra || rb) { ha = J.holdMoins(ha, rb); hb = J.holdMoins(hb, ra); res0.retour = { [A]: ra, [B]: rb }; }
  const sets = []; let srv = 0, wa = 0, wb = 0;
  const sr = r.choice([0, 1, 1, 2]), gr = r.randrange(1, 10);
  const tb = Math.min(.9, Math.max(.1, .5 + .9 * (ha - hb)));
  // deroule : pour chaque set, les jeux dans l'ordre, [qui sert, qui gagne] (le récit s'appuie dessus ; ça ne change rien au tirage)
  const deroule = [];
  const res = Object.assign({ A, B, ref, p, ea, eb, sets, abandon: null, stb: false, deroule, tenues: [ha, hb] }, res0);
  const fin = `  [P(${A}) = ${(p * 100).toFixed(0)}% · réf ${ref}]`;
  const sc = (w, x) => sets.map(([a, b, t]) => (w === A ? `${a}-${b}` : `${b}-${a}`) + (t !== null ? `(${t})` : "")).concat(x ? [x] : []).join(", ");
  const finir = (w, l, texte) => Object.assign(res, { vainqueur: w, perdant: l, score: texte, texte: `${w} bat ${l} ${texte}` });
  const R = regles || J.REGLES_JEU, G = R.jeux, SG = R.setsGagnants;
  while (wa < SG && wb < SG) {
    if ((ab === A || ab === B) && stb && wa === wb && wa === SG - 1 && sr === 2) {
      const w = ab === A ? B : A; res.abandon = ab; finir(w, ab, sc(w) + " ab."); res.texte += fin; return res;
    }
    if (stb && wa === wb && wa === SG - 1) {
      const l = r.choice([2, 3, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 10]), w = r.random() < tb ? A : B;
      res.stb = [Math.max(10, l + 2), l]; finir(w, w === A ? B : A, sc(w, `[${Math.max(10, l + 2)}-${l}]`)); res.texte += fin; return res;
    }
    const dernier = wa === SG - 1 && wb === SG - 1;
    const tbIci = R.tieBreak === "tous" || (R.tieBreak === "pas-au-dernier" && !dernier);
    const seuilTb = dernier ? R.jeuxDernierSet : G;
    let a = 0, b = 0;
    const jeux = []; deroule.push(jeux);
    const fini = () => {
      if (J.reglesParDefaut(R)) return a === 7 || b === 7 || (Math.max(a, b) === 6 && Math.abs(a - b) >= 2) || (a === 6 && b === 6);
      if (tbIci && a === seuilTb && b === seuilTb) return true;
      if (tbIci && (a === seuilTb + 1 || b === seuilTb + 1) && seuilTb >= G) return true;
      return Math.max(a, b) >= G && Math.abs(a - b) >= 2;
    };
    while (!fini()) {
      if ((ab === A || ab === B) && sets.length === sr && a + b === gr) {
        const w = ab === A ? B : A; res.abandon = ab;
        finir(w, ab, sc(w, w === A ? `${a}-${b}` : `${b}-${a}`) + " ab."); res.texte += fin; return res;
      }
      const serveur = srv === 0 ? A : B;
      if (r.random() < (srv === 0 ? ha : 1 - hb)) { a++; jeux.push([serveur, A]); } else { b++; jeux.push([serveur, B]); }
      srv = 1 - srv;
    }
    let t = null;
    if (a === b) {
      t = r.choice([0, 1, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8]);
      if (r.random() < tb) a++; else b++;
    }
    sets.push([a, b, t]); if (a > b) wa++; else wb++;
  }
  const [w, l] = wa > wb ? [A, B] : [B, A];
  finir(w, l, sc(w) + ((ab === A || ab === B) ? `  (${ab} se blesse en fin de match)` : ""));
  if (ab === A || ab === B) { res.blesseFin = ab; }
  res.texte += fin;
  return res;
};

// La durée d'un match (minutes), pour l'ordre de jeu et la fatigue : environ 6 min par jeu, plus les tie-breaks
J.dureeMatch = function (res) {
  if (!res || !res.sets) return 90;
  const jeux = res.sets.reduce((s, [a, b]) => s + a + b, 0), tbs = res.sets.filter(x => x[2] !== null).length;
  const h = J.h01("TE4-DUREE|" + res.ref);
  return Math.round(jeux * 4.4 + tbs * 5 + (res.stb ? 10 : 0) + 6 + h * 14);
};
