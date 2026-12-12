// TE4 2.0 — étape 3 : programme des tournois, tableaux, ordre de jeu, et la simulation WTA du jour.
// Les dates viennent du PROGRAMME DÉTAILLÉ du CALENDRIER (2027) ; le reste suit TENNIS_ET_MONDE § 11.
const J = globalThis.__TE4J;

// ---------- 1. Les programmes (2027) : tour -> jours ----------
const P = (o) => o;
J.PROGRAMMES = {
  "roland-garros": P({ ATP: { R1: ["2027-05-23", "2027-05-25"], R2: ["2027-05-26", "2027-05-27"], R3: ["2027-05-28", "2027-05-29"], R4: ["2027-05-30", "2027-05-31"], QF: ["2027-06-01", "2027-06-02"], SF: ["2027-06-04"], F: ["2027-06-06"] },
    WTA: { R1: ["2027-05-23", "2027-05-25"], R2: ["2027-05-26", "2027-05-27"], R3: ["2027-05-28", "2027-05-29"], R4: ["2027-05-30", "2027-05-31"], QF: ["2027-06-01", "2027-06-02"], SF: ["2027-06-03"], F: ["2027-06-05"] },
    heures: { SF: { ATP: ["14:30", "19:00"], WTA: ["15:00"] }, F: { ATP: ["15:00"], WTA: ["15:00"] } }, nuitJusquA: "2027-06-02" }),
  "wimbledon": P({ ATP: { R1: ["2027-06-28", "2027-06-29"], R2: ["2027-06-30", "2027-07-01"], R3: ["2027-07-02", "2027-07-03"], R4: ["2027-07-04", "2027-07-05"], QF: ["2027-07-06", "2027-07-07"], SF: ["2027-07-09"], F: ["2027-07-11"] },
    WTA: { R1: ["2027-06-28", "2027-06-29"], R2: ["2027-06-30", "2027-07-01"], R3: ["2027-07-02", "2027-07-03"], R4: ["2027-07-04", "2027-07-05"], QF: ["2027-07-06", "2027-07-07"], SF: ["2027-07-08"], F: ["2027-07-10"] } }),
  "montreal": P({ ATP: { R1: ["2027-08-01", "2027-08-04"], R2: ["2027-08-03", "2027-08-04"], R3: ["2027-08-05", "2027-08-06"], R4: ["2027-08-07", "2027-08-08"], QF: ["2027-08-09", "2027-08-10"], SF: ["2027-08-11"], F: ["2027-08-12"] },
    WTA: { R1: ["2027-08-01", "2027-08-02"], R2: ["2027-08-03", "2027-08-04"], R3: ["2027-08-05", "2027-08-06"], R4: ["2027-08-07", "2027-08-08"], QF: ["2027-08-09", "2027-08-10"], SF: ["2027-08-11"], F: ["2027-08-12"] } }),
  "cincinnati": P({ ATP: { R1: ["2027-08-12", "2027-08-14"], R2: ["2027-08-14", "2027-08-15"], R3: ["2027-08-16", "2027-08-17"], R4: ["2027-08-18"], QF: ["2027-08-19", "2027-08-20"], SF: ["2027-08-21"], F: ["2027-08-22"] },
    WTA: { R1: ["2027-08-12", "2027-08-14"], R2: ["2027-08-14", "2027-08-15"], R3: ["2027-08-16", "2027-08-17"], R4: ["2027-08-18"], QF: ["2027-08-19", "2027-08-20"], SF: ["2027-08-21"], F: ["2027-08-22"] } }),
  "us-open": P({ ATP: { R1: ["2027-08-29", "2027-08-31"], R2: ["2027-09-01", "2027-09-02"], R3: ["2027-09-03", "2027-09-04"], R4: ["2027-09-05", "2027-09-06"], QF: ["2027-09-07", "2027-09-08"], SF: ["2027-09-10"], F: ["2027-09-12"] },
    WTA: { R1: ["2027-08-29", "2027-08-31"], R2: ["2027-09-01", "2027-09-02"], R3: ["2027-09-03", "2027-09-04"], R4: ["2027-09-05", "2027-09-06"], QF: ["2027-09-07", "2027-09-08"], SF: ["2027-09-09"], F: ["2027-09-11"] } })
};
J.cleProgramme = id => { const s = J.norm(id); return Object.keys(J.PROGRAMMES).find(k => s.includes(k)) || null; };

// ---------- 2. Les courts (les vrais noms seulement quand on les connaît ; sinon des noms simples) ----------
J.COURTS = {
  "roland-garros": { courts: [{ nom: "Philippe-Chatrier", toit: true, debut: "11:00", nuit: "20:15", places: 3 }, { nom: "Suzanne-Lenglen", toit: true, debut: "11:00", places: 4 }, { nom: "Simonne-Mathieu", debut: "11:00", places: 4 }, { nom: "Court 14", debut: "11:00", places: 4 }, { nom: "Court 7", debut: "11:00", places: 4 }, { nom: "Court 6", debut: "11:00", places: 4 }] },
  "wimbledon": { courts: [{ nom: "Centre Court", toit: true, debut: "13:30", places: 3 }, { nom: "No.1 Court", toit: true, debut: "13:00", places: 3 }, { nom: "No.2 Court", debut: "11:00", places: 4 }, { nom: "No.3 Court", debut: "11:00", places: 4 }, { nom: "Court 12", debut: "11:00", places: 4 }, { nom: "Court 18", debut: "11:00", places: 4 }] },
  "us-open": { courts: [{ nom: "Arthur Ashe Stadium", toit: true, debut: "12:00", nuit: "19:00", places: 2 }, { nom: "Louis Armstrong Stadium", toit: true, debut: "11:00", nuit: "19:00", places: 3 }, { nom: "Grandstand", debut: "11:00", places: 4 }, { nom: "Court 17", debut: "11:00", places: 4 }, { nom: "Court 5", debut: "11:00", places: 4 }] },
  "berlin": { courts: [{ nom: "Steffi-Graf-Stadion", debut: "11:00", places: 4 }, { nom: "Court 1", debut: "11:00", places: 4 }, { nom: "Court 2", debut: "11:00", places: 4 }] },
  "eastbourne": { courts: [{ nom: "Centre Court", debut: "11:00", places: 4 }, { nom: "Court 1", debut: "11:00", places: 4 }, { nom: "Court 2", debut: "11:00", places: 4 }] },
  "defaut": { courts: [{ nom: "Court central", debut: "11:00", nuit: "19:00", places: 3 }, { nom: "Court 1", debut: "11:00", places: 4 }, { nom: "Court 2", debut: "11:00", places: 4 }, { nom: "Court 3", debut: "11:00", places: 4 }] }
};
J.courtsDe = id => J.COURTS[J.cleProgramme(id) || ""] || J.COURTS[Object.keys(J.COURTS).find(k => J.norm(id).includes(k)) || ""] || J.COURTS.defaut;

// ---------- 3. Les tours d'un tableau ----------
J.toursDe = taille => { const n = Math.round(Math.log2(taille)); return Array.from({ length: n }, (_, i) => i === n - 1 ? "F" : i === n - 2 ? "SF" : i === n - 3 ? "QF" : "R" + (i + 1)); };
J.TOUR_BASE = { T1: "R1", T2: "R2", T3: "R3", "8e": "R4", QF: "QF", SF: "SF", F: "F", R1: "R1", R2: "R2", R3: "R3", R4: "R4" };
// le système fixe d'une semaine (T&M § 11) : la finale le dimanche, les demies le samedi, les quarts le vendredi, le reste du lundi au jeudi
// 1.1 (12 déc. 2026) : la semaine juste avant un Grand Chelem (S2, S20, S25 et S34 du calendrier), la finale est le samedi,
// comme dans la réalité (Adelaide, Auckland, Hobart ; Genève, Strasbourg ; Eastbourne, Majorque, Bad Homburg ; Winston-Salem,
// Monterrey) : les quarts le jeudi, les demies le vendredi, les premiers tours du lundi au mercredi.
J.SEMAINES_FIN_SAMEDI = [2, 20, 25, 34];
J.finSamedi = date => !!date && !!J.semaineIso && J.SEMAINES_FIN_SAMEDI.includes(J.semaineIso(date));
J.programmeSemaine = function (lundi, taille, samedi) {
  const tours = J.toursDe(taille), out = {};
  const fin = samedi ? { F: [5], SF: [4], QF: [3] } : { F: [6], SF: [5], QF: [4] };
  const avant = tours.filter(t => !fin[t]);
  const jours = samedi
    ? (avant.length === 1 ? [[0, 1, 2]] : avant.length === 2 ? [[0, 1], [1, 2]] : avant.map((_, i) => [Math.min(i, 2)]))
    : (avant.length === 1 ? [[0, 1, 2]] : avant.length === 2 ? [[0, 1], [2, 3]] : avant.length === 3 ? [[0, 1], [2], [3]] : avant.map((_, i) => [Math.min(i, 3)]));
  avant.forEach((t, i) => { out[t] = jours[i].map(k => J.addDays(lundi, k)); });
  for (const t of ["QF", "SF", "F"]) if (tours.includes(t)) out[t] = fin[t].map(k => J.addDays(lundi, k));
  return out;
};
// un tournoi sur deux semaines sans programme connu : deux jours par tour, les demies et la finale le second week-end
J.programmeDeuxSemaines = function (debut, fin, taille, circuit) {
  const tours = J.toursDe(taille), out = {}, nb = J.joursEntre(debut, fin);
  const jF = circuit === "ATP" ? nb : nb - 1, jSF = jF - 2;
  out.F = [J.addDays(debut, jF)]; out.SF = [J.addDays(debut, jSF)];
  let j = jSF - 1;
  for (let k = tours.length - 3; k >= 0; k--) { const d = Math.max(0, j - 1); out[tours[k]] = [J.addDays(debut, d), J.addDays(debut, Math.max(d, j))]; j = d - 1; }
  out[tours[0]][0] = J.addDays(debut, 0);
  return Object.fromEntries(tours.map(x => [x, out[x]]));
};
J.programmeDe = function (tournoi, circuit) {
  const k = J.cleProgramme(tournoi.id || tournoi.nom || "");
  // un programme écrit (CALENDRIER) ne vaut que pour son année
  const p = k && J.PROGRAMMES[k][circuit];
  if (p && String(Object.values(p)[0][0]).slice(0, 4) === String(tournoi.date_debut || "").slice(0, 4)) return p;
  if (tournoi.date_fin && J.joursEntre(tournoi.date_debut, tournoi.date_fin) >= 9) return J.programmeDeuxSemaines(tournoi.date_debut, tournoi.date_fin, tournoi.taille || 32, circuit);
  return J.programmeSemaine(tournoi.date_debut, tournoi.taille || 32, J.finSamedi(tournoi.date_debut));
};
J.toursDuJour = function (prog, date) {
  const out = [];
  for (const [tour, jours] of Object.entries(prog)) {
    const deb = jours[0], fin = jours[jours.length - 1];
    if (date >= deb && date <= fin) {
      const n = J.joursEntre(deb, fin) + 1, k = J.joursEntre(deb, date);
      out.push({ tour, partie: k, nbJours: n });
    }
  }
  return out;
};

// ---------- 4. Les matchs d'un tour, depuis un tableau ----------
// tableau = { taille, slots:[nom|"BYE"|null], resultats:{ "R2-3": { vainqueur, score, ... } } }
J.joueursDuTour = function (tab, tour) {
  const tours = J.toursDe(tab.taille), k = tours.indexOf(tour);
  let ent = tab.slots.slice(), lab = ent.map(x => x || "à déterminer");
  for (let r = 0; r < k; r++) {
    const t = tours[r], next = [], nl = [];
    for (let i = 0; i < ent.length / 2; i++) {
      const a = ent[2 * i], b = ent[2 * i + 1], res = tab.resultats[`${t}-${i}`];
      const v = a === "BYE" ? b : b === "BYE" ? a : res ? res.vainqueur : null;
      next.push(v); nl.push(v || (a && b ? `vainqueur de ${lab[2 * i]} / ${lab[2 * i + 1]}` : "à déterminer"));
    }
    ent = next; lab = nl;
  }
  const m = [];
  for (let i = 0; i < ent.length / 2; i++) {
    const a = ent[2 * i], b = ent[2 * i + 1];
    if (a === "BYE" || b === "BYE") continue;
    m.push({ tour, i, a, b, aLabel: a || lab[2 * i], bLabel: b || lab[2 * i + 1], res: tab.resultats[`${tour}-${i}`] || null });
  }
  return m;
};
// en Grand Chelem, la moitié haute joue le premier jour du tour, la moitié basse le lendemain
// tab.jours : le jour fixé d'un match précis (« QF-1 » → « 2027-06-02 »), quand le vrai programme ne suit pas la moitié haute puis la basse
J.matchsDuJour = function (tab, prog, date) {
  const out = [], fixe = tab.jours || {};
  for (const { tour, partie, nbJours } of J.toursDuJour(prog, date)) {
    const ms = J.joueursDuTour(tab, tour), n = ms.length;
    let du = nbJours === 1 || n <= 1 ? ms : ms.slice(partie * Math.ceil(n / nbJours), (partie + 1) * Math.ceil(n / nbJours));
    du = du.filter(m => !fixe[`${tour}-${m.i}`]).concat(ms.filter(m => fixe[`${tour}-${m.i}`] === date));
    out.push(...du);
  }
  return out;
};
// les noms des tours dans la base : F, SF, QF, « 8e » pour les huitièmes, puis T1, T2… depuis le premier tour (un tableau de 32 : T1, 8e, QF…)
J.tourBase = (taille, tour) => {
  const tours = J.toursDe(taille), k = tours.indexOf(tour), dist = tours.length - 1 - k;
  return dist <= 2 ? tour : dist === 3 ? "8e" : "T" + (k + 1);
};
J.tourServeur = (taille, nom) => {
  const tours = J.toursDe(taille);
  if (["F", "SF", "QF"].includes(nom)) return nom;
  if (nom === "8e") return tours[tours.length - 4];
  const m = String(nom || "").match(/^[TR](\d)$/); return m ? tours[+m[1] - 1] : null;
};
J.offsetsTableau = taille => { const tours = J.toursDe(taille), off = []; let o = 0; for (let r = 0; r < tours.length; r++) { off.push(o); o += taille / Math.pow(2, r + 1); } return off; };
// un tableau ATP de la base (ordre = position dans tout le tableau, de haut en bas, tour après tour) ;
// slots : la place de chacun au premier tour (avec les « BYE »), gardée dans le tournoi quand on la connaît
J.tableauDepuisBase = function (taille, matchs, slots0) {
  const tours = J.toursDe(taille), off = J.offsetsTableau(taille), res = {};
  const slots = Array.isArray(slots0) && slots0.length === taille ? slots0.slice() : new Array(taille).fill(null);
  for (const m of matchs) {
    const t = J.tourServeur(taille, m.tour) || m.tour, k = tours.indexOf(t); if (k < 0 || m.ordre == null) continue;
    const i = m.ordre - off[k]; if (i < 0 || i >= taille / Math.pow(2, k + 1)) continue;
    res[`${t}-${i}`] = { vainqueur: m.vainqueur, score: m.score, id: m.id, date: m.date || null };
    if (k === 0 && !slots0) { slots[2 * i] = m.joueur_a; slots[2 * i + 1] = m.joueur_b; }
  }
  // un « BYE » au premier tour : le joueur passe sans jouer
  for (let i = 0; i < taille / 2; i++) {
    const a = slots[2 * i], b = slots[2 * i + 1];
    if (!res[`${tours[0]}-${i}`] && (a === "BYE" || b === "BYE") && a !== b) res[`${tours[0]}-${i}`] = { vainqueur: a === "BYE" ? b : a, score: "bye", bye: true };
  }
  return { taille, slots, resultats: res };
};

// ---------- 5. L'ordre de jeu ----------
J.dureeEstimee = (circuit, tour, gc) => circuit === "ATP" ? (gc ? 165 : 100) : 95;
J.hm = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
J.mn = h => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };
// matchs = [{ circuit, tour, a, b, i, rangA, rangB, vedette }] ; vedette : le joueur et sa compagne passent d'abord
J.ordreDeJeu = function (tournoiId, date, matchs, opts) {
  opts = opts || {};
  const C = J.courtsDe(tournoiId).courts, prog = J.PROGRAMMES[J.cleProgramme(tournoiId) || ""] || {};
  const gc = !!J.cleProgramme(tournoiId) && ["roland-garros", "wimbledon", "us-open"].includes(J.cleProgramme(tournoiId));
  const nuit = C[0].nuit && (!prog.nuitJusquA || date <= prog.nuitJusquA);
  const score = m => (m.vedette ? 1000 : 0) + (m.local ? 40 : 0) + 200 / Math.min(m.rangA || 300, m.rangB || 300) + 100 / Math.max(m.rangA || 300, m.rangB || 300) + ({ F: 300, SF: 200, QF: 100, R4: 40 }[m.tour] || 0);
  const tries = matchs.slice().sort((x, y) => score(y) - score(x));
  const grille = C.map(c => ({ court: c.nom, debut: c.debut, nuit: null, matchs: [] }));
  // ce qui ne tient pas sur les courts nommés part sur les courts annexes (jamais plus de matchs qu'un court n'en peut)
  const annexes = { court: "Courts annexes", debut: "11:00", nuit: null, matchs: [], annexe: true };
  const r = J.PyRandom(`TE4-ODJ|${tournoiId}|${date}`);
  // la session de nuit : le plus gros match du joueur ATP (souvent celui du joueur), pas celui de la compagne s'ils jouent le même jour
  if (nuit && tries.length >= 2 && tries.some(m => m.circuit === "ATP")) {
    const k = tries.findIndex(m => m.circuit === "ATP" && (m.vedette || !tries.some(x => x.vedette && x.circuit === "ATP")));
    if (k >= 0 && (opts.nuitPour ? tries[k].vedette : true)) { grille[0].nuit = Object.assign({ pasAvant: C[0].nuit }, tries[k]); tries.splice(k, 1); }
  }
  // les heures fixées par le programme (demies, finales) ; peu de matchs : on remplit d'abord les grands courts, sans tout mettre sur un seul
  const heures = (prog.heures || {});
  const nbCourts = Math.min(C.length, Math.max(2, Math.ceil(tries.length / 3))), cap = Math.ceil(tries.length / nbCourts);
  for (const m of tries) {
    const fixe = heures[m.tour] && heures[m.tour][m.circuit];
    if (fixe) { const pris = grille[0].matchs.filter(x => x.circuit === m.circuit && x.tour === m.tour).length; grille[0].matchs.push(Object.assign({ pasAvant: fixe[Math.min(pris, fixe.length - 1)] }, m)); continue; }
    // le meilleur court libre, en évitant que le joueur et sa compagne jouent en même temps
    let mis = false;
    for (let c = 0; c < C.length && !mis; c++) {
      if (grille[c].matchs.length >= Math.min(C[c].places, Math.max(cap, 1)) || c >= nbCourts) continue;
      if (m.vedette && grille.some((g, gi) => gi !== c && g.matchs.length === grille[c].matchs.length && g.matchs.some(x => x.vedette))) continue;
      grille[c].matchs.push(m); mis = true;
    }
    if (!mis) {
      const c = grille.findIndex((g, i) => g.matchs.length < C[i].places);
      if (c >= 0 && (m.vedette || !annexes.matchs.length && tries.length <= C.reduce((s, x) => s + x.places, 0))) grille[c].matchs.push(m); else annexes.matchs.push(m);
    }
  }
  // la vedette ouvre rarement la journée : deuxième ou troisième match de son court
  for (const g of grille) {
    const k = g.matchs.findIndex(m => m.vedette && !m.pasAvant);
    if (k === 0 && g.matchs.length >= 2) { const to = Math.min(g.matchs.length - 1, r.choice([1, 1, 2])); const [v] = g.matchs.splice(0, 1); g.matchs.splice(to, 0, v); }
  }
  // les heures : « pas avant » pour la première rotation, puis « suivi de » ; une heure estimée garde la suite cohérente
  if (annexes.matchs.length) grille.push(annexes);
  for (const g of grille) {
    if (g.annexe) { g.matchs.forEach((m, k) => { m.debutEstime = J.hm(J.mn(g.debut) + Math.floor(k / 8) * 120); }); continue; }
    let t = J.mn(g.debut);
    if (g.matchs.some(m => m.pasAvant)) g.matchs.sort((x, y) => (x.pasAvant ? J.mn(x.pasAvant) : 0) - (y.pasAvant ? J.mn(y.pasAvant) : 0));
    g.matchs.forEach((m, k) => {
      if (m.pasAvant) t = Math.max(t, J.mn(m.pasAvant));
      else if (k > 0 && (m.vedette || r.random() < 0.35)) { const pa = Math.ceil(t / 30) * 30; m.pasAvant = J.hm(pa); t = pa; }
      m.debutEstime = J.hm(t);
      t += (m.duree || J.dureeEstimee(m.circuit, m.tour, gc)) + 15;
    });
  }
  return { tournoi: tournoiId, date, publie: J.addDays(date, -1) + " 14:00", grille };
};
J.odjTexte = function (odj, noms) {
  const L = [], aff = m => m.a === "à déterminer" && m.b === "à déterminer" ? "affiche à venir" : `${m.a} – ${m.b}`;
  for (const g of odj.grille) {
    if (!g.matchs.length && !g.nuit) continue;
    if (g.annexe) { const v = g.matchs.filter(m => m.vedette); L.push(`Courts annexes : ${g.matchs.length} match${g.matchs.length > 1 ? "s" : ""}${v.length ? " (dont " + v.map(m => `${aff(m)} (${m.circuit} ${m.tour})`).join(", ") + ")" : ""}`); continue; }
    const ms = g.matchs.map((m, k) => `${k === 0 ? (m.pasAvant || g.debut) : m.pasAvant && m.pasAvant !== g.matchs[k - 1].pasAvant ? "pas avant " + m.pasAvant : "suivi de"} — ${aff(m)} (${m.circuit} ${m.tour})`);
    if (g.nuit) ms.push(`session de nuit, pas avant ${g.nuit.pasAvant} — ${aff(g.nuit)} (${g.nuit.circuit} ${g.nuit.tour})`);
    L.push(`${g.court} : ${ms.join(" ; ")}`);
  }
  return L.join("\n");
};

// ---------- 6. Un tableau WTA créé par le serveur (au lancement) ----------
J.TAILLES_WTA = { "GRAND CHELEM": 128, "WTA 1000": 96, "WTA 500": 32, "WTA 250": 32 };
J.creerTableau = function (tournoiId, entrants, classement, opts) {
  opts = opts || {};
  const r = J.PyRandom(`TE4-TIRAGE|${tournoiId}`);
  const absentes = new Set(opts.absentes || []);
  const dispo = classement.filter(j => !absentes.has(j.nom)).sort((a, b) => a.rang - b.rang);
  const B = Math.pow(2, Math.ceil(Math.log2(entrants))), byes = B - entrants;
  const nbTetes = entrants >= 96 ? 32 : entrants >= 48 ? 16 : entrants >= 24 ? 8 : 4;
  const directes = dispo.slice(0, entrants), tetes = directes.slice(0, nbTetes);
  const slots = new Array(B).fill(null), pos = J.positionsTetes(B, nbTetes, r);
  tetes.forEach((j, k) => { slots[pos[k]] = j.nom; if (k < byes) slots[pos[k] % 2 === 0 ? pos[k] + 1 : pos[k] - 1] = "BYE"; });
  const reste = directes.slice(nbTetes).map(j => j.nom);
  for (let k = reste.length - 1; k > 0; k--) { const x = r.randbelow(k + 1);[reste[k], reste[x]] = [reste[x], reste[k]]; }
  let q = 0; for (let k = 0; k < B; k++) if (slots[k] === null) slots[k] = reste[q++] || "BYE";
  return { tournoi: tournoiId, taille: B, entrants, slots, tetes: tetes.map(j => j.nom), resultats: {}, cree: true };
};
J.positionsTetes = function (taille, n, r) {
  const ord = [0, taille - 1];
  const grp = (nb) => { const out = []; const pas = taille / nb; for (let k = 0; k < nb; k++) out.push(k % 2 === 0 ? k * pas : k * pas + pas - 1); return out; };
  for (let g = 4; g <= n; g *= 2) {
    const cand = grp(g).filter(p => !ord.includes(p));
    for (let k = cand.length - 1; k > 0; k--) { const x = r.randbelow(k + 1);[cand[k], cand[x]] = [cand[x], cand[k]]; }
    ord.push(...cand);
  }
  return ord.slice(0, n);
};

// ---------- 7. La simulation WTA du jour (jamais le match de la compagne) ----------
// les préférences de surface (de -40 à +40) viennent de la base (fiche « wta-surfaces »), pas de ce fichier
J.SURFACE = {};
J.modificateurs = function (nom, ctx) {
  const m = {}, j = ctx.joueuses[nom] || {};
  const s = ((ctx.surfaces || J.SURFACE)[nom] || {})[ctx.surface]; if (s) m.surface = s;
  if (j.forme) m.forme = j.forme;
  if (j.fatigue) m.fatigue = j.fatigue;
  if (j.pays && ctx.pays && j.pays === ctx.pays) m.domicile = 10;
  // (avec le niveau caché du serveur, le potentiel et le déclin y sont déjà : pas de bonus en plus)
  if (!ctx.niveaux && j.age && j.age >= 30) m.declin = J.declin(nom, j.age);
  if (!ctx.niveaux && j.age && j.age <= 23 && j.rangPot) m.potentiel = J.potentiel(nom, j.rangPot, j.points || ["rang", j.rang || 150]);
  if (ctx.retours && ctx.retours[nom]) m._retour = ctx.retours[nom];   // la technique secrète du retour (28-technique.js)
  return m;
};
J.simulerJour = function (tab, prog, date, ville, ctx) {
  const ms = J.matchsDuJour(tab, prog, date), out = [];
  for (const m of ms) {
    if (m.res || !m.a || !m.b) continue;
    if (ctx.partenaire && (m.a === ctx.partenaire || m.b === ctx.partenaire)) { out.push({ cle: `${m.tour}-${m.i}`, a: m.a, b: m.b, attente: "le match de la compagne (son propre outil)" }); continue; }
    out.push(J.unMatchWTA(tab, m, date, ville, ctx));
  }
  return out;
};
// le vrai nom du tour pour la clé du tirage (un tableau repris en cours de tournoi a des tours décalés : son « R1 » est le R3)
J.tourReel = (tab, tour) => { const m = /^R(\d)$/.exec(tour); return m && tab && tab.decalage ? "R" + (+m[1] + tab.decalage) : tour; };
// un match simulé (le moteur de SIMULATION DES MATCHS), écrit dans le tableau
J.unMatchWTA = function (tab, m, date, ville, ctx) {
  {
    const ja = ctx.joueuses[m.a] || {}, jb = ctx.joueuses[m.b] || {};
    const ba = J.blessure(date, ville, J.tourReel(tab, m.tour), m.a, ja.age || 25, ja.charge || 0, ja.rechute || 0);
    const bb = J.blessure(date, ville, J.tourReel(tab, m.tour), m.b, jb.age || 25, jb.charge || 0, jb.rechute || 0);
    let res;
    if (ba && ba[0] === "forfait") res = { vainqueur: m.b, perdant: m.a, score: "w.o.", texte: `${m.b} bat ${m.a} par forfait`, forfait: m.a, blessure: ba };
    else if (bb && bb[0] === "forfait") res = { vainqueur: m.a, perdant: m.b, score: "w.o.", texte: `${m.a} bat ${m.b} par forfait`, forfait: m.b, blessure: bb };
    else {
      // modsExtra : les modificateurs décidés par le narrateur avant le match (forme, fatigue…), qui s'ajoutent à ceux de la base
      const ex = ctx.modsExtra || {}, ma = Object.assign(J.modificateurs(m.a, ctx), ex[m.a] || {}), mb = Object.assign(J.modificateurs(m.b, ctx), ex[m.b] || {});
      if (ba && ba[0] === "gêne") ma.blessure = ba[1];
      if (bb && bb[0] === "gêne") mb.blessure = bb[1];
      const ab = ba && ba[0] === "abandon" ? m.a : bb && bb[0] === "abandon" ? m.b : null;
      res = J.match(date, ville, J.tourReel(tab, m.tour), m.a, ja.points || ["rang", ja.rang || 150], ma, m.b, jb.points || ["rang", jb.rang || 150], mb, ab, false, ctx.regles || null);
      res.blessure = ab === m.a ? ba : ab === m.b ? bb : null;
      res.gene = [[m.a, ba], [m.b, bb]].filter(([, x]) => x && x[0] === "gêne").map(([n]) => n);
      res.duree = J.dureeMatch(res);
    }
    // qui sort blessée (forfait, abandon, ou gêne qui laisse des semaines d'arrêt)
    res.blesses = [[m.a, ba], [m.b, bb]].filter(([, x]) => x && x[2] > 0).map(([nom, x]) => ({ nom, type: x[0], semaines: x[2] }));
    tab.resultats[`${m.tour}-${m.i}`] = { vainqueur: res.vainqueur, score: res.score, ref: res.ref, date };
    return Object.assign({ cle: `${m.tour}-${m.i}`, tour: m.tour, a: m.a, b: m.b }, res);
  }
};
// le match de la compagne d'un jour passé qui n'a jamais été joué avec son outil : le serveur le joue (secours), sinon le tableau s'arrête
// (les tours du tableau et ceux du programme s'alignent par la fin : un tableau qui commence en cours de tournoi a moins de tours)
J.matchsEnRetard = function (tab, prog, jour, partenaire, tous) {
  if (!partenaire && !tous) return [];
  const tt = J.toursDe(tab.taille), tp = Object.keys(prog), out = [];
  tt.forEach((tour, i) => {
    const jours = prog[tp[tp.length - tt.length + i]] || prog[tour];
    const dernier = jours && jours[jours.length - 1];
    if (!dernier || dernier >= jour) return;
    // tous (1.1) : n'importe quel match en retard, pas seulement celui de la compagne
    for (const m of J.joueursDuTour(tab, tour)) if (!m.res && m.a && m.b && (tous || m.a === partenaire || m.b === partenaire)) out.push(Object.assign({ jour: dernier }, m));
  });
  return out;
};

// les heures des matchs simulés, d'après l'ordre de jeu du jour (publié la veille) : début, fin, court
J.heuresDuJour = function (resultats, grille, defaut) {
  const fin = new Map(), parCourt = {};
  const cle = m => J.norm(m.a) + "|" + J.norm(m.b);
  for (const g of grille || []) {
    let t = J.mn(g.debut);
    for (const m of g.matchs.concat(g.nuit ? [g.nuit] : [])) {
      if (m === g.nuit) t = Math.max(t, J.mn(g.nuit.pasAvant));
      else if (m.pasAvant) t = Math.max(t, J.mn(m.pasAvant));
      const r = resultats.find(x => cle(x) === cle(m) || (J.norm(x.a) === J.norm(m.b) && J.norm(x.b) === J.norm(m.a)));
      const d = r && r.duree ? r.duree : J.dureeEstimee(m.circuit, m.tour, false);
      if (r) { r.court = g.court; r.debut = J.hm(t); r.fin = J.hm(t + d); }
      t += d + 15;
    }
  }
  let t = J.mn(defaut || "11:00");
  for (const r of resultats) if (!r.fin && !r.attente) { r.court = r.court || "Court annexe"; r.debut = J.hm(t); r.fin = J.hm(t + (r.duree || 100)); t += 40; }
  return resultats;
};
