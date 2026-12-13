/* ================= ATP · WTA Live, branché sur la base (2.0, étape 2a) =================
   Même style qu'avant. Tout vient de Supabase (tiroirs base_*), lu seulement par le compte de Lucas.
   Onglets : Latest · Live · Rankings · Tournaments · Players. Toute l'appli est en anglais, comme la vraie (6 déc. 2026, demande de Lucas). */
const LV = { cl: { sub: "atp", date: null, n: 200 }, year: null, circ: "tous", qj: "" };
const ME = PV("joueur", ""), PARTENAIRE = PV("partenaire", "");
const isUs = n => !!n && (n === ME || n === PARTENAIRE || n === PV("joueurAbr", "-") || n === PV("partenaireAbr", "-"));
const ROUND_ORDER = ["Q1", "Q2", "Q3", "T1", "T2", "T3", "T4", "8e", "RR1", "RR2", "RR3", "RR", "Simple", "QF", "SF", "F"];
const ROUND_S = { Q1: "Qualifying R1", Q2: "Qualifying R2", Q3: "Qualifying R3", T1: "1st Round", T2: "2nd Round", T3: "3rd Round", T4: "4th Round", "8e": "Round of 16", RR1: "Round Robin 1", RR2: "Round Robin 2", RR3: "Round Robin 3", RR: "Round Robin", Simple: "Singles", QF: "Quarter-finals", SF: "Semi-finals", F: "Final" };
const ROUND_C = { Q1: "Q1", Q2: "Q2", Q3: "Q3", T1: "R1", T2: "R2", T3: "R3", T4: "R4", "8e": "R16", RR1: "RR", RR2: "RR", RR3: "RR", RR: "RR", Simple: "", QF: "QF", SF: "SF", F: "F" };
const CAT_S = c => String(c || "").replace("Grand Chelem", "GS").replace("GRAND CHELEM", "GS").replace("Masters 1000", "M1000").replace("WTA 1000", "W1000").replace("Jeux olympiques", "Olympics").replace("Coupe Davis", "Davis").replace("Challenger", "Chall.");
const lvd = (s, o) => { try { return new Date(s + "T12:00:00").toLocaleDateString("en-US", o || { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return s; } };
/* la base est en français : l'appli montre tout en anglais */
const catEN = c => ({ "Grand Chelem": "Grand Slam", "GRAND CHELEM": "Grand Slam", "Masters 1000": "ATP Masters 1000", "Coupe Davis": "Davis Cup", "Jeux olympiques": "Olympic Games", "Challenger": "ATP Challenger Tour" })[c] || c || "";
const surfEN = s => ({ "Dur": "Hard", "Dur (salle)": "Indoor Hard", "Terre battue": "Clay", "Terre": "Clay", "Terre battue (salle)": "Indoor Clay", "Gazon": "Grass", "Synthétique": "Carpet" })[s] || s || "";
const tNom = n => { const m = { "Open d'Australie": "Australian Open", "Roland-Garros": "Roland Garros", "Coupe Davis (Finales)": "Davis Cup Finals", "Coupe Davis (Groupes)": "Davis Cup Group Stage", "Coupe Davis (Qualif.)": "Davis Cup Qualifiers", "Jeux olympiques de Paris": "Paris Olympics", "Adélaïde": "Adelaide", "Dubaï": "Dubai", "Pékin": "Beijing", "Mérida": "Merida", "Londres": "London", "Barcelone": "Barcelona", "Genève": "Geneva", "Bucarest": "Bucharest", "Argentine M25": "Argentina M25", "Espagne M25": "Spain M25" };
  let x = String(n || ""); for (const [a, b] of Object.entries(m)) x = x.replace(a, b); return x.replace("(qualifications)", "(qualifying)"); };
const statutEN = s => ({ retraite: "retired", regen: "regen" })[s] || s;
const nomEN = n => String(n || "").replace(/^vainqueur de /, "Winner of ").replace(/^vainqueure de /, "Winner of ");
const courtEN = c => { const x = String(c || ""); if (/^courts? annexes?$/i.test(x)) return "Outside courts"; if (/^court central$/i.test(x)) return "Centre Court"; return /^(Philippe-Chatrier|Suzanne-Lenglen|Simonne-Mathieu)$/.test(x) ? "Court " + x : x; };
const lvN = x => x == null ? "" : Number(x).toLocaleString("en-US");
const lvAge = a => a ? "Age " + a : null;
const lvJour = d => lvd(d, { weekday: "long", month: "long", day: "numeric" });

/* pays : le nom français de la base → code et drapeau */
const PAYS = (() => {
  const t = "États-Unis USA US|France FRA FR|Espagne ESP ES|Italie ITA IT|Argentine ARG AR|Australie AUS AU|Allemagne GER DE|Royaume-Uni GBR GB|Tchèque, République CZE CZ|Russie RUS RU|Inde IND IN|Japon JPN JP|Brésil BRA BR|Portugal POR PT|Serbie SRB RS|Autriche AUT AT|Pologne POL PL|Suisse SUI CH|Slovaquie SVK SK|Pays-Bas NED NL|Israël ISR IL|Belgique BEL BE|Canada CAN CA|Roumanie ROU RO|Suède SWE SE|Chine CHN CN|Mexique MEX MX|Chili CHI CL|Croatie CRO HR|Colombie COL CO|Corée du Sud KOR KR|Grèce GRE GR|Afrique du Sud RSA ZA|Andorre AND AD|Ukraine UKR UA|Finlande FIN FI|Turquie TUR TR|Bulgarie BUL BG|Bélarus BLR BY|Nouvelle-Zélande NZL NZ|Slovénie SLO SI|Kazakhstan KAZ KZ|Hongrie HUN HU|Danemark DEN DK|Équateur ECU EC|Uruguay URU UY|Ouzbékistan UZB UZ|Lettonie LAT LV|Maroc MAR MA|Bosnie-Herzégovine BIH BA|Taipei chinois TPE TW|Nigéria NGR NG|Thaïlande THA TH|Philippines PHI PH|Indonésie INA ID|Venezuela VEN VE|Norvège NOR NO|Hong-Kong HKG HK|Égypte EGY EG|Géorgie GEO GE|Tunisie TUN TN|Estonie EST EE|Mozambique MOZ MZ|Dominicaine, République DOM DO|Monaco MON MC|Bolivie BOL BO|Algérie ALG DZ|Monténégro MNE ME|Pakistan PAK PK|Pérou PER PE|Lituanie LTU LT|Moldova MDA MD|Koweït KUW KW|Irlande IRL IE|Antigua-et-Barbuda ANT AG|Namibie NAM NA|Chypre CYP CY|Malaisie MAS MY|Rwanda RWA RW|Papouasie-Nouvelle-Guinée PNG PG|Porto Rico PUR PR|Kenya KEN KE|Tanzanie TAN TZ|Lettonie LAT LV|Arménie ARM AM|Azerbaïdjan AZE AZ|Islande ISL IS|Luxembourg LUX LU|Cuba CUB CU|Paraguay PAR PY|Jamaïque JAM JM|Zimbabwe ZIM ZW|Barbade BAR BB|Liban LIB LB|Inde IND IN";
  const byName = {}, by3 = {};
  t.split("|").forEach(x => { const m = x.match(/^(.*) ([A-Z]{3}) ([A-Z]{2})$/); if (m) { byName[m[1]] = [m[2], m[3]]; by3[m[2]] = m[3]; } });
  return { byName, by3 };
})();
function pays(p) {
  if (!p) return null;
  if (/^[A-Z]{3}$/.test(p)) return { c3: p, c2: PAYS.by3[p] || null };
  const x = PAYS.byName[p]; return x ? { c3: x[0], c2: x[1] } : { c3: p.slice(0, 3).toUpperCase(), c2: null };
}
const drap = c2 => c2 ? String.fromCodePoint(...[...c2].map(ch => 0x1f1a5 + ch.charCodeAt(0))) : "";
const paysTxt = p => { const x = pays(p); return x ? (drap(x.c2) ? drap(x.c2) + " " : "") + x.c3 : ""; };

/* les lectures : toujours depuis la base, en cache tant que la page vit */
async function qall(mk) { const out = []; for (let i = 0; ; i += 1000) { const { data, error } = await mk().range(i, i + 999); if (error) throw error; out.push(...data); if (data.length < 1000) break; } return out; }
const lvJoueurs = () => bget("lv|joueurs", () => qall(() => sbq().from("base_joueurs").select("id,nom,abrege,circuit,pays,age,statut").order("id")));
const lvTournois = () => bget("lv|tournois", () => qall(() => sbq().from("base_tournois").select("id,nom,circuit,annee,semaine,categorie,surface,taille,champion,finaliste,score_finale,source,infos").order("id")));
function lvIdx() {
  const j = lvJoueurs(), t0 = lvTournois();
  if (!j || j.erreur || !t0 || t0.erreur) return null;
  const tb = lvTableaux();
  if (LV.idx && LV.idx.j === j && LV.idx.t0 === t0 && LV.idx.tb === tb) return LV.idx;
  const byName = {}, byId = {}, tById = {};
  j.forEach(x => { byId[x.id] = x; byName[x.nom] = x; if (x.abrege && !byName[x.abrege]) byName[x.abrege] = x; });
  /* les pays des joueuses absents de la base : ceux du classement de la démo */
  ((D.rank && D.rank.wta) || []).forEach(p => { const x = byName[p.n]; if (x && !x.pays && p.c) x.pays = p.c; });
  const t = t0.slice();
  t.forEach(x => tById[x.id] = x);
  if (tb) lvServeurDans(t, tById, tb);
  return (LV.idx = { j, t, t0, tb, byName, byId, tById });
}

/* 13 déc. 2026 — les tableaux du serveur (fiches type tableau : les tournois WTA qu'il tire et joue). Ces tournois n'ont pas de
   ligne dans base_tournois : la page Tournaments disait « The draw has not been made yet », les matchs d'une joueuse portaient
   l'id du calendrier et ses titres manquaient. Ils entrent dans l'index (nom, semaine, catégorie, championne une fois la finale
   jouée à l'heure de la partie) ; leur page montre le tableau du serveur tour par tour, un résultat seulement une fois le match fini ;
   un tournoi de la base qui a aussi un tableau du serveur (Roland-Garros dames 2027) prend sa championne. */
function lvTableaux() {
  const v = bget("lv|tabs|" + curYear() + "|" + Math.floor(Date.now() / 300000), () => q(sbq().from("base_fiches")
    .select("id,tournoi:data->>tournoi,titre:data->>titre,du:data->>du,au:data->>au,categorie:data->>categorie,taille:data->taille,slots:data->slots,resultats:data->resultats")
    .eq("type", "tableau").like("id", "tableau-cal-" + curYear() + "-%")));
  if (v && !v.erreur && Array.isArray(v)) LV.tabs = v;
  return LV.tabs || null;
}
const LV_TOURS = taille => { const n = Math.max(1, Math.round(Math.log2(taille || 2))); return Array.from({ length: n }, (_, i) => i === n - 1 ? "F" : i === n - 2 ? "SF" : i === n - 3 ? "QF" : "R" + (i + 1)); };
const lvTourLib = (k, n) => { const d = n - 1 - k; return d === 0 ? "Finale" : d === 1 ? "Demies" : d === 2 ? "Quarts" : d === 3 ? "8es" : (k + 1) + (k === 0 ? "er" : "e") + " tour"; };
/* un résultat se voit une fois le match fini (sa date passée, ou aujourd'hui après son heure de fin) */
const lvFini = (r, n) => !!(r && r.vainqueur && r.date && (r.date < n.date || (r.date === n.date && (!r.fin || r.fin <= n.heure))));
/* un tableau du serveur → les tours de la page (le vainqueur d'abord, comme les tableaux de la démo) et la finale si elle est jouée */
function lvTabTours(tab, n) {
  const taille = Number(tab.taille) || (tab.slots || []).length || 2, tours = LV_TOURS(taille), R = tab.resultats || {};
  let ent = (tab.slots || []).slice(0, taille); const rounds = []; let finale = null;
  tours.forEach((t, k) => {
    const ms = [], next = [];
    for (let i = 0; i < ent.length / 2; i++) {
      const a = ent[2 * i], b = ent[2 * i + 1], r = R[t + "-" + i], ok = lvFini(r, n);
      next.push(a === "BYE" ? b : b === "BYE" ? a : ok ? r.vainqueur : null);
      if (a === "BYE" || b === "BYE" || (!a && !b && !ok)) continue;
      if (ok) {
        const p = r.vainqueur, o = a === p ? b : b === p ? a : (a || b);
        ms.push([p, o || "—", String(r.score || "").replace(/,\s*/g, " ")]);
        if (t === "F") finale = { champion: p, finaliste: o || null, score: r.score || null };
      } else ms.push([a || "TBD", b || "TBD", "à venir"]);
    }
    rounds.push([lvTourLib(k, tours.length), ms]);
    ent = next;
  });
  return { rounds, finale };
}
/* le nom, la ville et la surface du calendrier de la démo (même semaine, même circuit, même nom) */
function lvDemoLigne(circ, w, nom) {
  try {
    const s = (D.season || []).find(x => x.s === w), lignes = s ? (circ === "WTA" ? s.wta : s.atp) : [], nn = lvNorm(nom).slice(0, 5);
    for (const l of lignes) {
      const p = l.replace(/^\S+\s+/, "").split(" — ");
      if (nn && (lvNorm(p[1]).slice(0, 5) === nn || lvNorm(p[2]).slice(0, 5) === nn)) return { nom: p[1] || nom, ville: circ === "WTA" ? (p[2] || "") : (p[1] || ""), surface: circ === "WTA" ? (p[3] || "") : "" };
    }
  } catch (e) {}
  return null;
}
function lvServeurDans(t, tById, tb) {
  const n = now(), lie = {};
  t.filter(x => x.annee === curYear()).forEach(x => lvCalIds(x).forEach(c => { if (!lie[c]) lie[c] = x; }));
  for (const f of tb) {
    const m = /^cal-(\d{4})-s(\d+)-(atp|wta)-(.+)$/.exec(f.tournoi || "");
    if (!m || !Array.isArray(f.slots)) continue;
    const { finale } = lvTabTours(f, n), b = lie[f.tournoi];
    if (b) {   /* un tournoi de la base : ses matchs écrits sous l'id du calendrier le retrouvent ; sa championne s'il n'en a pas */
      let x = b;
      if (!b.champion && finale) { x = Object.assign({}, b, { champion: finale.champion, finaliste: b.finaliste || finale.finaliste, score_finale: b.score_finale || finale.score }); const i = t.indexOf(b); if (i >= 0) t[i] = x; tById[b.id] = x; }
      tById[f.tournoi] = x;
      continue;
    }
    const circ = m[3].toUpperCase(), w = +m[2], dm = lvDemoLigne(circ, w, f.titre || m[4]) || {};
    const x = { id: f.tournoi, nom: dm.nom || f.titre || m[4], ville: dm.ville || "", circuit: circ, annee: +m[1], semaine: w, categorie: f.categorie || "", surface: dm.surface || "",
      taille: Number(f.taille) || null, champion: finale ? finale.champion : null, finaliste: finale ? finale.finaliste : null, score_finale: finale ? finale.score : null,
      source: "serveur", infos: { serveur: true, debut: f.du || null, fin: f.au || null } };
    t.push(x); tById[x.id] = x;
  }
}
/* la page d'un tournoi du serveur : son tableau, avec la page des tableaux de la démo */
function lvTournServeur(t, top) {
  const f = (LV.tabs || []).find(x => x.tournoi === t.id);
  const T = f ? lvTabTours(f, now()) : null, sem = t.taille >= 96 ? [t.semaine, t.semaine + 1] : [t.semaine];
  const champ = T && T.finale ? T.finale.champion : null;
  return AtpTourn({ tour: t.circuit, cat: t.categorie || "", nom: t.nom, ville: t.ville || "", s: sem,
    t: T ? { s: sem, m: t.circuit === "ATP" ? T.rounds : [], w: t.circuit === "WTA" ? T.rounds : [], mc: t.circuit === "ATP" ? champ : null, wc: t.circuit === "WTA" ? champ : null, serveur: true } : null }, top);
}
function tWeek(t) {
  if (!t) return 0;
  if (t.semaine) return t.semaine;
  try {
    const d = t.infos && t.infos.debut;
    if (d && Number(d.slice(0, 4)) === curYear()) { let w = 0; WEEKS.forEach((x, i) => { if (x && x <= d) w = i + 1; }); if (w) return w; }
    if (t.annee === curYear()) { const x = seasonTournaments().find(x => x.tour === t.circuit && x.nom.toLowerCase().slice(0, 5) === t.nom.toLowerCase().slice(0, 5)); if (x) return x.s[0]; }
  } catch (e) {}
  return 0;
}
const tKey = t => t ? t.annee * 100 + tWeek(t) : 0;
const enCours = (t, n) => !t.champion && t.annee === curYear() && !(t.infos && t.infos.partiel) && (!(t.infos && t.infos.debut) || t.infos.debut <= n.date) && tWeek(t) <= curWeek() && tWeek(t) >= curWeek() - 2;
const rIdx = r => { const i = ROUND_ORDER.indexOf(r); return i < 0 ? 50 : i; };
/* Un résultat du jour ne se montre qu'une fois le match fini (6 déc. 2026, retour de Lucas : le narrateur entre les scores
   de l'ATP dès que Lucas les donne, souvent avant qu'ils soient joués dans le récit). L'heure de fin vient de l'ordre de jeu
   du serveur : les matchs d'avant sur le même court, l'heure de fin des matchs WTA du serveur, la durée tirée du score
   (environ 4,6 minutes par jeu). Pas dans l'ordre de jeu du serveur : comme avant. Ses matchs à lui et à elle : comme avant. */
const lvNorm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");
const lvPair = (a, b) => [lvNorm(a), lvNorm(b)].sort().join("|");
const hmMin = s => { const m = String(s || "").match(/(\d{1,2})[:h](\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const minHm = x => { const v = ((x % 1440) + 1440) % 1440; return String(Math.floor(v / 60)).padStart(2, "0") + ":" + String(v % 60).padStart(2, "0"); };
function lvDuree(score, circ) {
  const sets = String(score || "").split(/[\s,]+/).filter(x => /^\d+[-/]\d+/.test(x));
  if (!sets.length) return circ === "WTA" ? 100 : 160;
  let jeux = 0, tb = 0;
  sets.forEach(s => { const m = s.match(/^(\d+)[-/](\d+)/), a = +m[1], b = +m[2]; jeux += a + b; if (/\(/.test(s) || (a + b === 13 && Math.max(a, b) === 7)) tb++; });
  return Math.round(jeux * 4.6 + tb * 4 + (sets.length - 1) * 3);
}
LV.sch = {};
function lvSch(date) {
  const tr = Math.floor(Date.now() / 300000);
  const v = bget("lv|sch|" + date + "|" + tr, async () => ({
    f: await q(sbq().from("base_fiches").select("type,data").in("type", ["odj", "resultats-jour"]).eq("data->>date", date)),
    m: await q(sbq().from("base_matchs").select("joueur_a,joueur_b,vainqueur,score,stats").eq("date", date))
  }));
  if (v && !v.erreur) {
    const res = {}, atp = {}, out = {};
    v.f.filter(x => x.type === "resultats-jour").forEach(x => (x.data.matchs || []).forEach(m => { res[lvPair(m.a, m.b)] = m; }));
    v.m.forEach(m => { atp[lvPair(m.joueur_a, m.joueur_b)] = m; });
    v.f.filter(x => x.type === "odj").forEach(o => (o.data.site || []).forEach(g => {
      let t = hmMin(g.debut) || 660;
      const ms = (g.matchs || []).slice(); if (g.nuit) ms.push(Object.assign({ nuit: true }, g.nuit));
      ms.forEach(m => {
        const k = lvPair(lvResoudreAvant(m.a, date), lvResoudreAvant(m.b, date)), r = res[k], a = atp[k];
        let deb = Math.max(t, hmMin(m.pasAvant) || 0);
        if (r && hmMin(r.debut) != null) deb = hmMin(r.debut);
        let fin = r && hmMin(r.fin) != null ? hmMin(r.fin) : deb + lvDuree(a ? a.score : r && r.score, m.circuit);
        if (a && a.stats && hmMin(a.stats.fin) != null) fin = hmMin(a.stats.fin);
        while (fin < deb) fin += 1440;
        out[k] = { deb, fin, r: r || (a ? { vainqueur: a.vainqueur, score: a.score } : null) };
        t = fin + 20;
      });
    }));
    LV.sch[date] = out;
  }
  return LV.sch[date] || null;
}
/* B9 (2.1) — le score en direct pendant un match : le déroulé jeu par jeu du serveur (WTA), ou, pour l'ATP, un déroulé tiré du
   score final (toujours le même pour un match) ; à la minute de la partie, la part des jeux joués. Rien tant que le score n'est pas connu. */
function lvRng(seed) { let t = Math.floor(hNum(seed) * 4294967296) >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
function lvSeqSet(p, q, rnd) {
  /* p jeux pour le gagnant du set, q pour l'autre : une suite W/L valable (le set ne finit pas avant la fin) */
  const mel = (nw, nl) => { const l = Array(nw).fill("W").concat(Array(nl).fill("L")); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const ok = l => { let w = 0, x = 0; for (const c of l) { c === "W" ? w++ : x++; if ((w >= 6 && w - x >= 2) || (x >= 6 && x - w >= 2)) return false; } return true; };
  if (p === 7 && q === 6) { for (let k = 0; k < 60; k++) { const l = mel(6, 6); if (ok(l)) return l.concat("W"); } return Array(6).fill(0).flatMap(() => ["W", "L"]).concat("W"); }
  if (p === 7 && q === 5) return mel(5, 5).concat("W", "W");
  if (p >= 6 && q <= 4) return mel(p - 1, q).concat("W");
  return mel(Math.max(0, p - 1), q).concat(p ? ["W"] : []);
}
function lvLive(m, x, r, nm) {
  if (!x || !r || !r.vainqueur || nm < x.deb || nm >= x.fin) return null;
  let jeux = [];   /* [[qui gagne, qui sert], …] par set ; qui = "a" ou "b" */
  if (Array.isArray(r.deroule) && r.deroule.length) jeux = r.deroule.map(set => (set || []).map(g => [g[1] === m.a ? "a" : "b", g[0] === m.a ? "a" : "b"]));
  else {
    const sets = String(r.score || "").split(/[\s,;]+/).map(t => t.match(/^(\d+)[-/](\d+)/)).filter(Boolean).map(z => [+z[1], +z[2]]);
    if (!sets.length) return null;
    const rnd = lvRng(lvPair(m.a, m.b) + "|" + r.score), v = r.vainqueur === m.a ? "a" : "b", pd = v === "a" ? "b" : "a";
    let serv = rnd() < 0.5 ? "a" : "b";
    jeux = sets.map(([g, l]) => { const seq = g > l ? lvSeqSet(g, l, rnd) : lvSeqSet(l, g, rnd).map(c => c === "W" ? "L" : "W"); return seq.map(c => { const o = [c === "W" ? v : pd, serv]; serv = serv === "a" ? "b" : "a"; return o; }); });
  }
  const tot = jeux.reduce((s, l) => s + l.length, 0); if (!tot) return null;
  let reste = Math.floor(Math.min(0.999, Math.max(0, (nm - x.deb) / Math.max(1, x.fin - x.deb))) * tot);
  const A = [], B = []; let sert = null;
  for (const set of jeux) {
    let a = 0, b = 0;
    for (const g of set) { if (reste <= 0) { sert = g[1]; break; } g[0] === "a" ? a++ : b++; reste--; }
    A.push(a); B.push(b);
    if (sert) break;
    if (reste <= 0) { const k = jeux.indexOf(set) + 1; if (jeux[k] && jeux[k][0]) { sert = jeux[k][0][1]; A.push(0); B.push(0); } break; }
  }
  return { a: A, b: B, sert };
}
const lvLiveTxt = (l, cote) => h("span", { style: "font-variant-numeric:tabular-nums;font-weight:600;letter-spacing:.06em" }, l[cote].map((g, i) => i === l[cote].length - 1 ? h("b", { style: "color:#ff5a5a" }, String(g)) : String(g) + " "));
/* les minutes de la partie, comptées depuis minuit du jour d */
const lvNowMin = d => { const n = now(); return (n.date === d ? 0 : n.date > d ? 1440 * Math.round((parseD(n.date) - parseD(d)) / 86400000) : -1440) + (hmMin(n.heure) || 0); };
function lvVu(m) {
  if (!m || !m.date || isUs(m.joueur_a) || isUs(m.joueur_b)) return true;
  const n = now();
  if (m.date > n.date) return false;
  if (m.date < addDays(n.date, -1)) return true;
  const s = lvSch(m.date);
  if (!s) return m.date < n.date;
  const x = s[lvPair(m.joueur_a, m.joueur_b)];
  return !x || x.fin <= lvNowMin(m.date);
}
const lvLoad = () => h("div", { class: "mute small", style: "padding:30px;text-align:center" }, "Loading…");
const lvErr = v => h("div", { class: "card" }, h("div", { class: "small", style: "color:#ff6b6b" }, "Couldn't load data: " + (v && v.erreur)));
const curYear = () => Number(now().date.slice(0, 4));

/* ---------- l'app ---------- */
function AtpMain(tab, top) {
  const t = ["une", "direct", "classements", "tournois", "joueurs"].includes(tab) ? tab
    : ["race", "wta", "wrace"].includes(tab) ? (LV.cl.sub = tab, "classements") : tab === "tour" ? "tournois" : tab === "scores" ? "direct" : "une";
  const v = h("div", { class: "view atp" }, h("div", { class: "top" }));
  const body = t === "une" ? LvUne(top) : t === "direct" ? LvDirect(top) : t === "classements" ? LvClass(top) : t === "tournois" ? LvTournois(top) : LvJoueurs(top);
  add(v, body);
  const tb = (k, ic, l) => h("button", { class: t === k ? "on" : "", onclick: () => replace(AtpMain, k) }, svg(ic), l);
  add(v, h("div", { class: "tabbar" }, tb("une", "bolt", "Latest"), tb("direct", "play", "Live"), tb("classements", "bars", "Rankings"), tb("tournois", "trophy", "Tournaments"), tb("joueurs", "user", "Players")));
  return v;
}
const lvTitle = (t, right) => h("div", { class: "row", style: "padding:2px 16px 8px" }, h("div", { class: "grow", style: "font-size:26px;font-weight:800" }, t), right || null);

/* ---------- À la une (le fil d'actu : tiroir base_actu, montré à son heure de la partie) ---------- */
let lvActuDernier = null;
function LvUne(top) {
  const n = now(), k = n.date + " " + n.heure;
  /* tout ce qui va de 3 semaines avant à 8 jours après le jour de la partie, rechargé chaque jour de partie et toutes les 2 minutes (le serveur écrit aussi des articles) ; on montre ce dont l'heure est passée */
  const de = addDays(n.date, -21), fin = addDays(n.date, 8) + " 23:59", tr = Math.floor(Date.now() / 120000);
  const frais = bget("lv|actu|" + n.date + "|" + tr, () => q(sbq().from("base_actu").select("id,quand,type,circuit,titre,chapo,texte,tags").gte("quand", de).lte("quand", fin).order("quand", { ascending: false }).limit(400)));
  if (frais && !frais.erreur) lvActuDernier = frais;
  const base = frais || lvActuDernier;
  lvArticlesSuivre();
  const tout = !base || base.erreur ? base : base.concat(LV.arts || []).sort((x, y) => (y.quand || "").localeCompare(x.quand || ""));
  const a = !tout || tout.erreur ? tout : tout.filter(x => x.quand && x.quand <= k).slice(0, 80);
  const sc = h("div", { class: "scroll" });
  if (!a) add(sc, lvLoad());
  else if (a.erreur) add(sc, h("div", { class: "card" }, h("div", { class: "small mute" }, "Nothing yet.")));
  else if (!a.length) add(sc, h("div", { class: "card" }, h("div", { class: "small mute" }, "Nothing yet.")));
  else {
    let lastD = null;
    a.forEach((x, i) => {
      const d = x.quand.slice(0, 10);
      if (d !== lastD) { lastD = d; add(sc, h("div", { class: "wkh" + (d === n.date ? " cur" : "") }, d === n.date ? "Today" : lvJour(d))); }
      const big = i === 0;
      add(sc, h("button", { class: "card", style: "display:block;width:calc(100% - 28px);text-align:left" + (big ? ";background:linear-gradient(160deg,#1a3355,#12233a)" : ""), onclick: () => go(LvArticle, x) },
        h("div", { class: "tiny", style: "color:#c6f432;font-weight:700;letter-spacing:.3px;text-transform:uppercase" }, [x.circuit, x.surtitre || ACTU_T[x.type] || x.type].filter(Boolean).join(" · ")),
        h("div", { style: "font-weight:800;line-height:1.2;margin-top:3px;font-size:" + (big ? "21px" : "16px") }, x.titre),
        x.chapo ? h("div", { class: "small", style: "color:#b8c7da;margin-top:5px;line-height:1.35" }, x.chapo) : null,
        h("div", { class: "tiny", style: "color:#8aa0bd;margin-top:6px" }, x.quand.slice(11, 16))));
    });
  }
  return [lvTitle("Latest", h("span", { class: "small acc" }, "● Live")), sc];
}
const ACTU_T = { resultat: "Result", classement: "Rankings", avant: "Preview", record: "Record", portrait: "Feature", souvenir: "On This Day", citation: "Quotes", jeunes: "Next Gen", info: "News",
  "match-report": "Match Report", "match-reaction": "Match Reaction", preview: "Preview", rankings: "Rankings", draw: "Draw", news: "News", feature: "Feature" };
/* les articles écrits par le narrateur pendant le jeu (ecrireCarnet, type article : carnet, collection article), à leur heure de la partie */
function lvArticlesSuivre() {
  if (LV.artsSuivi || typeof Carnet === "undefined" || !Carnet.dbP) return;
  LV.artsSuivi = true;
  Carnet.dbP.then(db => db.collection("article").onSnapshot(q => {
    LV.arts = q.docs.map(d => { const x = d.data() || {}; return { id: "art-" + d.id, quand: (x.date || "") + " " + (x.heure || "00:00"), type: x.genre || "news", circuit: x.circuit || null, titre: x.titre || "", chapo: x.chapo || null, texte: x.texte || "", surtitre: x.surtitre || null, auteur: x.auteur || null, tags: [] }; }).filter(x => x.titre);
    try { refresh(); } catch (e) {}
  }, () => {})).catch(() => {});
}
function LvArticle(x) {
  return h("div", { class: "view atp" }, h("div", { class: "top" }), navbar("", { color: "#c6f432" }), h("div", { class: "scroll" },
    h("div", { style: "padding:4px 18px 30px" },
      h("div", { class: "tiny", style: "color:#c6f432;font-weight:700;text-transform:uppercase;letter-spacing:.3px" }, [x.circuit, x.surtitre || ACTU_T[x.type] || x.type].filter(Boolean).join(" · ")),
      h("div", { style: "font-size:25px;font-weight:800;line-height:1.15;margin-top:6px" }, x.titre),
      h("div", { class: "tiny", style: "color:#8aa0bd;margin-top:8px" }, (x.auteur ? "By " + x.auteur + " · " : "") + lvd(x.quand.slice(0, 10), { month: "long", day: "2-digit", year: "numeric" }) + " · " + x.quand.slice(11, 16)),
      x.chapo ? h("div", { style: "font-weight:600;margin-top:14px;line-height:1.45" }, x.chapo) : null,
      h("div", { style: "white-space:pre-wrap;margin-top:12px;line-height:1.55;color:#dbe4ef;user-select:text;-webkit-user-select:text" }, x.texte || ""))));
}

/* ---------- Direct : les tournois en cours ---------- */
function LvDirect(top) {
  const ix = lvIdx(), sc = h("div", { class: "scroll" });
  const n = now();
  if (!ix) { add(sc, lvTournois() && lvTournois().erreur ? lvErr(lvTournois()) : lvLoad()); return [lvTitle("Live"), sc]; }
  const cur = ix.t.filter(t => enCours(t, n));
  const circs = new Set(cur.map(t => t.circuit + "|" + t.nom));
  const ordres = LvOrdres(n), avecOdj = ordres.some(x => x.classList && x.classList.contains("card"));
  if (!cur.length && !avecOdj) add(sc, h("div", { class: "card" }, h("div", { class: "small mute" }, "No tournament in progress.")));
  cur.sort((a, b) => a.circuit.localeCompare(b.circuit)).forEach(t => add(sc, LvLastRound(t)));
  /* le simple dames d'un Grand Chelem en cours, s'il n'est pas encore dans la base : la feuille de la démo */
  try {
    const st = seasonTournaments().filter(x => x.t && x.s.includes(curWeek()) && x.tour === "WTA" && !circs.has("WTA|" + x.nom));
    st.forEach(x => add(sc, h("button", { class: "tn", onclick: () => go(AtpTourn, x, { g: "w" }) }, h("span", { class: "pill live" }, "LIVE"), h("div", { class: "grow" }, h("div", { style: "font-weight:600" }, x.nom + " · women's singles"), h("div", { class: "tiny", style: "color:#8aa0bd" }, "WTA · " + x.cat)), h("span", { class: "chev" }, "›"))));
  } catch (e) { console.error(e); }
  ordres.forEach(x => add(sc, x));
  return [lvTitle("Live", h("span", { class: "small acc" }, "● " + lvd(n.date, { weekday: "short", month: "short", day: "numeric" }))), sc];
}
/* qui a gagné un match fini avant le jour d (les trois jours d'avant), ou aujourd'hui une fois fini (à l'heure de sa fin) */
function lvGagnantAvant(a, b, d) {
  const k = lvPair(a, b), hier = addDays(d, -1);
  const v = bget("lv|res|" + hier + "|" + Math.floor(Date.now() / 300000), () => q(sbq().from("base_matchs").select("joueur_a,joueur_b,vainqueur").gte("date", addDays(d, -3)).lte("date", hier).not("vainqueur", "is", null).limit(1000)));
  const m = v && !v.erreur ? v.find(z => lvPair(z.joueur_a, z.joueur_b) === k) : null;
  return m ? m.vainqueur : null;
}
function lvGagnant(a, b, n) {
  const x = (lvSch(n.date) || {})[lvPair(a, b)];
  if (x && x.r && x.r.vainqueur && x.fin <= lvNowMin(n.date)) return x.r.vainqueur;
  return lvGagnantAvant(a, b, n.date);
}
const lvPlace = s => String(s || "").match(/^vainqueure? de (.+?) \/ (.+)$/);
const lvResoudre = (nom, n) => { const m = lvPlace(nom); return m ? lvGagnant(m[1].trim(), m[2].trim(), n) || nom : nom; };
const lvResoudreAvant = (nom, d) => { const m = lvPlace(nom); return m ? lvGagnantAvant(m[1].trim(), m[2].trim(), d) || nom : nom; };
/* l'ordre de jeu du jour et celui de demain (publié la veille à 14h), et les résultats simulés à leur heure */
function LvOrdres(n) {
  const k = n.date + " " + n.heure, demain = addDays(n.date, 1), tr = Math.floor(Date.now() / 300000);
  const fs = bget("lv|odj|" + n.date + "|" + tr, () => q(sbq().from("base_fiches").select("id,type,data").in("type", ["odj", "resultats-jour"]).gte("data->>date", n.date).lte("data->>date", demain)));
  if (fs && !fs.erreur) LV.odjDernier = fs;
  const tout = (fs && !fs.erreur ? fs : LV.odjDernier) || [];
  const res = {}; tout.filter(f => f.type === "resultats-jour").forEach(f => (f.data.matchs || []).forEach(m => { res[(m.a || "") + "|" + (m.b || "")] = m; res[(m.b || "") + "|" + (m.a || "")] = m; }));
  const out = [], sch = lvSch(n.date) || {}, nm = lvNowMin(n.date);
  for (const d of [n.date, demain]) {
    const o = tout.find(f => f.type === "odj" && f.data && f.data.date === d && f.data.site);
    if (!o || (o.data.publie && o.data.publie > k)) continue;
    const card = h("div", { class: "card", style: "padding:10px 0 4px" });
    add(card, h("div", { style: "font-weight:700;padding:0 14px 2px" }, "Order of play · " + (d === n.date ? "today" : "tomorrow")), h("div", { class: "tiny", style: "color:#8aa0bd;padding:0 14px 8px" }, lvd(d, { weekday: "long", day: "numeric", month: "long" }) + " · local time"));
    for (const g of o.data.site) {
      const ms = g.matchs.slice(); if (g.nuit) ms.push(Object.assign({ nuit: true }, g.nuit));
      if (!ms.length) continue;
      add(card, h("div", { class: "tiny", style: "color:#c6f432;font-weight:700;padding:6px 14px 4px;text-transform:uppercase;letter-spacing:.04em" }, courtEN(g.court)));
      ms.forEach((m0, i) => {
        const m = Object.assign({}, m0, { a: lvResoudre(m0.a, n), b: lvResoudre(m0.b, n) });
        /* aujourd'hui : l'heure de début et de fin de chaque match (WTA du serveur, ATP du jeu entré par le narrateur), voir lvSch */
        const x = d === n.date ? sch[lvPair(m.a, m.b)] : null, r = x && x.r && x.r.vainqueur ? x.r : null;
        const fini = !!(r && x.fin <= nm), enCoursM = !!(x && !fini && x.deb <= nm && (r || res[m.a + "|" + m.b]));
        const live = enCoursM && x ? lvLive(m, x, (x && x.r && x.r.vainqueur ? x.r : null) || res[m.a + "|" + m.b], nm) : null;
        const quand = m.nuit ? "Night session, not before " + m.pasAvant : i === 0 ? "Starts at " + (m.pasAvant || g.debut) : m.pasAvant && m.pasAvant !== (ms[i - 1] || {}).pasAvant ? "Not before " + m.pasAvant : "Followed by";
        const me = isUs(m.a) || isUs(m.b);
        add(card, h("div", { class: "mt", style: "margin:0 10px 8px;background:#0f1e33;" + (me ? "box-shadow:inset 3px 0 0 #c6f432" : "") },
          h("div", { class: "pl" }, h("span", { class: "tiny", style: "color:#8aa0bd" }, quand + " · " + m.circuit + " " + (ROUND_C[m.tour] || m.tour)), h("span", { class: "tiny", style: fini ? "color:#8aa0bd" : enCoursM ? "color:#ff5a5a;font-weight:700" : "color:#8aa0bd" }, fini ? "Finished" : enCoursM ? "● Live" : "")),
          h("div", { class: "pl" }, h("span", { style: fini && r.vainqueur === m.a ? "font-weight:700" : fini ? "opacity:.6" : "" }, nomEN(m.a) + (fini && r.vainqueur === m.a ? " ✓" : "")), h("span", { style: "font-variant-numeric:tabular-nums;font-weight:600" }, fini && r.vainqueur === m.a ? r.score : live ? lvLiveTxt(live, "a") : "")),
          h("div", { class: "pl" }, h("span", { style: fini && r.vainqueur === m.b ? "font-weight:700" : fini ? "opacity:.6" : "" }, nomEN(m.b) + (fini && r.vainqueur === m.b ? " ✓" : "")), h("span", { style: "font-variant-numeric:tabular-nums;font-weight:600" }, fini && r.vainqueur === m.b ? r.score : live ? lvLiveTxt(live, "b") : ""))));
      });
    }
    out.push(card);
  }
  if (!out.length) out.push(h("div", { class: "tiny", style: "color:#8aa0bd;padding:6px 16px 20px" }, "Order of play: not released yet."));
  return out;
}
/* les matchs d'un tournoi en cours : relus toutes les 5 minutes (le narrateur en ajoute), montrés une fois finis (lvVu) */
/* l'id du calendrier d'un tournoi (cal-2027-s21-wta-roland-garros) : le serveur y range les matchs WTA qu'il simule et ses ordres de jeu
   (7 déc. 2026 : les quarts dames du 2 juin n'apparaissaient pas dans le tableau de Roland-Garros) */
/* la semaine n'est pas toujours dans la base (Roland-Garros messieurs) : celle du calendrier, et ses deux voisines */
const lvCalIds = t => { const w = t && (t.semaine || tWeek(t)); if (!t || !w || !t.annee || !t.circuit) return []; return [w, w - 1, w + 1].filter(x => x > 0).map(x => "cal-" + t.annee + "-s" + x + "-" + String(t.circuit).toLowerCase() + "-" + bslug(t.nom)); };
const lvMatchsT = (id, live) => {
  const k = "lv|tm|" + id + (live ? "|" + Math.floor(Date.now() / 300000) : "");
  const t0 = LV.idx && LV.idx.tById ? LV.idx.tById[id] : null, ids = [...new Set([id].concat(t0 ? [t0.id] : [], lvCalIds(t0)))];
  const v = bget(k, async () => {
    const l = await q(sbq().from("base_matchs").select("*").in("tournoi_id", ids).order("ordre").limit(1000));
    /* un même match écrit deux fois (le fichier et le serveur) : on garde celui qui a un vainqueur */
    const vu = {}, out = [];
    for (const m of l) { const kk = m.tour + "|" + lvPair(m.joueur_a, m.joueur_b); if (vu[kk] != null) { if (!out[vu[kk]].vainqueur && m.vainqueur) out[vu[kk]] = m; continue; } vu[kk] = out.length; out.push(m); }
    return out;
  });
  if (v && !v.erreur) LV["tm" + id] = v;
  const x = v || LV["tm" + id] || null;
  return x && !x.erreur ? x.filter(lvVu) : x;
};
function LvLastRound(t) {
  const ms = lvMatchsT(t.id, true);
  const card = h("div", { class: "card", style: "padding:10px 0 4px" });
  add(card, h("button", { class: "row", style: "width:100%;padding:0 14px 8px;text-align:left", onclick: () => go(LvTourn, t.id) },
    h("span", { class: "pill live", style: "margin-right:8px" }, "LIVE"), h("div", { class: "grow" }, h("div", { style: "font-weight:700" }, tNom(t.nom)), h("div", { class: "tiny", style: "color:#8aa0bd" }, t.circuit + " · " + catEN(t.categorie) + (t.surface ? " · " + surfEN(t.surface) : ""))), h("span", { class: "chev" }, "›")));
  if (!ms) add(card, lvLoad());
  else if (ms.erreur) add(card, lvErr(ms));
  else if (ms.length) {
    const r = ms.reduce((a, m) => rIdx(m.tour) > rIdx(a) ? m.tour : a, ms[0].tour);
    add(card, h("div", { class: "tiny", style: "color:#8aa0bd;font-weight:700;padding:0 14px 6px" }, "Latest results · " + (ROUND_S[r] || r)));
    ms.filter(m => m.tour === r).forEach(m => add(card, lvMatch(m, true)));
  }
  return card;
}

/* une carte de match : le vainqueur en gras, le score, les noms qui s'ouvrent */
function lvMatch(m, flat) {
  const ix = LV.idx, w = m.vainqueur, l = w === m.joueur_a ? m.joueur_b : m.joueur_a;
  const nm = n => { const j = ix && ix.byName[n]; return h("span", { style: (isUs(n) ? "color:#c6f432;" : ""), onclick: j ? e => { e.stopPropagation(); go(LvJoueur, j.id); } : null }, n); };
  const me = isUs(w) || isUs(l);
  return h("div", { class: "mt", style: (flat ? "margin:0 10px 8px;background:#0f1e33;" : "") + (me ? "box-shadow:inset 3px 0 0 #c6f432" : "") },
    h("div", { class: "pl" }, h("span", { style: "font-weight:700" }, nm(w), " ✓"), h("span", { style: "font-variant-numeric:tabular-nums;font-weight:600" }, m.score || "—")),
    h("div", { class: "pl" }, h("span", { style: "opacity:.6" }, nm(l)), h("span", { class: "tiny", style: "color:#8aa0bd" }, m.doute ? "⚠︎ score to check" : m.source === "jeu" ? "your match" : "")));
}

/* ---------- Classements ---------- */
function LvClass(top) {
  const st = LV.cl;
  const map = { atp: ["ATP", "technique"], race: ["ATP", "race"], wta: ["WTA", "technique"], wrace: ["WTA", "race"] };
  const [circ, type] = map[st.sub];
  const seg = h("div", { class: "seg" }, [["atp", "ATP"], ["race", "ATP Race"], ["wta", "WTA"], ["wrace", "WTA Race"]].map(([k, l]) => h("button", { class: k === st.sub ? "on" : "", style: k === st.sub ? "background:#c6f432;color:#0a1626" : "background:#12233a", onclick: () => { st.sub = k; st.date = null; st.n = 200; replace(AtpMain, "classements"); } }, l)));
  const dates = bget("lv|dates|" + circ + type, () => q(sbq().from("base_classements").select("date").eq("circuit", circ).eq("type", type).eq("rang", 1).order("date", { ascending: false })));
  const sc = h("div", { class: "scroll" });
  const out = [lvTitle("Rankings", h("span", { class: "small acc" }, "● Live")), seg];
  if (!dates) { add(sc, lvLoad()); return [...out, sc]; }
  if (dates.erreur) { add(sc, lvErr(dates)); return [...out, sc]; }
  if (!dates.length) { add(sc, h("div", { class: "card" }, h("div", { class: "small mute" }, "No rankings yet."))); return [...out, sc]; }
  const d = st.date || dates[0].date, di = dates.findIndex(x => x.date === d), prev = dates[di + 1] && dates[di + 1].date;
  if (dates.length > 1) out.push(h("div", { class: "rtabs" }, dates.map(x => h("button", { class: x.date === d ? "on" : "", onclick: () => { st.date = x.date; st.n = 200; replace(AtpMain, "classements"); } }, lvd(x.date, { day: "numeric", month: "short" })))));
  const rows = bget(`lv|cl|${circ}|${type}|${d}`, () => qall(() => sbq().from("base_classements").select("rang,nom,points,joueur_id").eq("circuit", circ).eq("type", type).eq("date", d).order("rang")));
  const old = prev ? bget(`lv|cl|${circ}|${type}|${prev}`, () => qall(() => sbq().from("base_classements").select("rang,nom,points,joueur_id").eq("circuit", circ).eq("type", type).eq("date", prev).order("rang"))) : null;
  const ix = lvIdx();
  add(sc, h("div", { class: "tiny", style: "color:#8aa0bd;padding:0 16px 8px" }, (type === "race" ? d.slice(0, 4) + " Race · " : "Rankings · ") + lvd(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + (prev ? " · movement since " + lvd(prev, { day: "numeric", month: "long" }) : "")));
  if (!rows) add(sc, lvLoad());
  else if (rows.erreur) add(sc, lvErr(rows));
  else {
    const was = {}; (old && !old.erreur ? old : []).forEach(r => was[r.joueur_id] = r.rang);
    const show = rows.slice(0, st.n);
    show.forEach(r => {
      const j = ix && ix.byId[r.joueur_id], mine = isUs(r.nom);
      const dv = was[r.joueur_id] != null ? was[r.joueur_id] - r.rang : null;
      add(sc, h("button", { class: "rk" + (mine ? " me" : ""), onclick: () => go(LvJoueur, r.joueur_id) },
        h("span", { class: "n" }, r.rang),
        h("span", { class: "tiny", style: "width:26px;text-align:center;color:" + (dv > 0 ? "#30d158" : dv < 0 ? "#ff6b6b" : "#3d5372") }, dv == null ? (prev ? "new" : "") : dv > 0 ? "▲" + dv : dv < 0 ? "▼" + (-dv) : "–"),
        j && j.pays ? h("span", { class: "c" }, paysTxt(j.pays)) : h("span", { class: "c" }),
        h("div", { class: "grow ell", style: mine ? "color:#c6f432;font-weight:700" : "" }, r.nom, j && j.age ? h("span", { class: "tiny", style: "color:#8aa0bd" }, "  Age " + j.age) : null),
        h("span", { class: "p" }, lvN(r.points))));
    });
    if (rows.length > st.n) add(sc, h("button", { class: "card", style: "display:block;width:calc(100% - 28px);text-align:center;color:#c6f432;font-weight:700", onclick: () => { st.n += 300; refresh(); } }, "Show more (" + lvN(rows.length - st.n) + ")"));
    add(sc, h("div", { style: "height:20px" }));
    top.after = () => { const m = sc.querySelector(".rk.me"); if (m && top.scroll == null) sc.scrollTop = Math.max(0, m.offsetTop - 220); };
  }
  return [...out, sc];
}

/* ---------- Tournois ---------- */
function LvTournois(top) {
  const ix = lvIdx(), y = LV.year || curYear();
  const years = []; for (let a = curYear(); a >= 2023; a--) years.push(a);
  const ys = h("div", { class: "seg" }, years.map(a => h("button", { class: a === y ? "on" : "", style: a === y ? "background:#fff;color:#0a1626" : "background:#12233a", onclick: () => { LV.year = a; replace(AtpMain, "tournois"); } }, String(a))));
  const cs = h("div", { class: "rtabs", style: "padding-top:8px" }, [["tous", "All"], ["ATP", "ATP"], ["WTA", "WTA"]].map(([k, l]) => h("button", { class: LV.circ === k ? "on" : "", onclick: () => { LV.circ = k; replace(AtpMain, "tournois"); } }, l)));
  const sc = h("div", { class: "scroll" });
  if (!ix) { add(sc, lvTournois() && lvTournois().erreur ? lvErr(lvTournois()) : lvLoad()); return [lvTitle("Tournaments"), ys, cs, sc]; }
  const n = now(), cw = curWeek();
  const items = ix.t.filter(t => t.annee === y && (LV.circ === "tous" || t.circuit === LV.circ)).map(t => ({ base: t, s: tWeek(t), nom: t.nom, tour: t.circuit, cat: t.categorie }));
  /* l'année en cours : les tournois du calendrier pas encore dans la base (à venir, ou sans tableau) */
  if (y === curYear()) {
    try {
      seasonTournaments().forEach(x => {
        if (LV.circ !== "tous" && x.tour !== LV.circ) return;
        const has = items.some(i => i.tour === x.tour && Math.abs(i.s - x.s[0]) <= 1 && [x.ville || x.nom, x.nom].some(z => lvNorm(i.nom).slice(0, 4) === lvNorm(z).slice(0, 4)));
        if (!has) items.push({ demo: x, s: x.s[0], nom: x.nom, tour: x.tour, cat: x.cat });
      });
    } catch (e) { console.error(e); }
  }
  items.sort((a, b) => a.s - b.s || a.tour.localeCompare(b.tour));
  let lastW = null;
  if (!items.length) add(sc, h("div", { class: "card" }, h("div", { class: "small mute" }, "Nothing for " + y + " yet.")));
  /* où ouvrir la liste : la semaine en cours, sinon la dernière semaine déjà commencée (un Grand Chelem commence la semaine d'avant) */
  const passees = y === curYear() ? items.filter(i => i.s <= cw).map(i => i.s) : [];
  const ancre = passees.length ? Math.max(...passees) : null;
  items.forEach(it => {
    if (it.s !== lastW) { lastW = it.s; const isCur = y === curYear() && it.s === cw; add(sc, h("div", { class: "wkh" + (isCur ? " cur" : ""), id: it.s === ancre && !sc.querySelector("#curw") ? "curw" : null }, "Week " + it.s + (isCur ? " · this week" : ""))); }
    if (it.base) {
      const t = it.base, live = enCours(t, n);
      const me = t.champion === ME || t.champion === PARTENAIRE;
      add(sc, h("button", { class: "tn", onclick: () => go(LvTourn, t.id) }, h("span", { class: "pill" + (live ? " live" : "") }, live ? "LIVE" : CAT_S(t.categorie)),
        h("div", { class: "grow" }, h("div", { style: "font-weight:600" }, tNom(t.nom)), h("div", { class: "tiny", style: "color:#8aa0bd" }, [t.circuit, surfEN(t.surface), t.champion ? "🏆 " + t.champion : null].filter(Boolean).join(" · "))),
        me ? h("span", { class: "acc", style: "font-weight:800" }, "★") : null, h("span", { class: "chev" }, "›")));
    } else {
      const x = it.demo, st = x.t ? tStatus(x.t) : (x.s[x.s.length - 1] < cw ? "fini" : x.s[0] <= cw ? "live" : "avenir");
      const champ = x.t ? (x.tour === "WTA" ? x.t.wc : x.t.mc) : null;
      add(sc, h("button", { class: "tn", style: st === "avenir" ? "opacity:.75" : "", onclick: () => go(AtpTourn, x) }, h("span", { class: "pill" + (st === "live" ? " live" : "") }, st === "live" ? "LIVE" : st === "avenir" ? "UPCOMING" : CAT_S(x.cat.replace("GRAND CHELEM", "Grand Chelem").replace("MASTERS ", "Masters "))),
        h("div", { class: "grow" }, h("div", { style: "font-weight:600" }, tNom(x.nom)), h("div", { class: "tiny", style: "color:#8aa0bd" }, x.tour + (x.ville && x.ville !== x.nom ? " · " + tNom(x.ville) : "") + (champ && st === "fini" ? " · 🏆 " + champ : ""))), h("span", { class: "chev" }, "›")));
    }
  });
  add(sc, h("div", { style: "height:20px" }));
  /* une seule fois par ouverture : la liste arrive souvent après un premier écran « Loading… », qui a déjà gardé une position 0 */
  top.after = () => { const c = sc.querySelector("#curw"); if (c && !top.ancreFaite) { top.ancreFaite = true; sc.scrollTop = Math.max(0, sc.scrollTop + c.getBoundingClientRect().top - sc.getBoundingClientRect().top - 4); } };
  return [lvTitle("Tournaments"), ys, cs, sc];
}

/* ---------- un tournoi de la base : son tableau tour par tour, son palmarès ---------- */
/* les matchs à venir d'un tournoi en cours (7 déc. 2026 : le tableau s'arrêtait au dernier tour joué) : l'ordre de jeu publié
   (avec l'heure), sinon les vainqueurs du tour d'avant, deux par deux dans l'ordre du tableau */
function lvAvenir(t, ms) {
  const n = now(), k = n.date + " " + n.heure, out = [], cals = lvCalIds(t), vus = new Set(ms.map(m => m.tour + "|" + lvPair(m.joueur_a, m.joueur_b)));
  const fs = cals.length ? bget("lv|odjT|" + cals[0] + "|" + n.date + "|" + Math.floor(Date.now() / 300000), () => q(sbq().from("base_fiches").select("data").eq("type", "odj").in("data->>tournoi", cals).gte("data->>date", n.date))) : null;
  const add1 = x => { const kk = x.tour + "|" + lvPair(x.a, x.b); if (vus.has(kk)) return; vus.add(kk); out.push(x); };
  if (fs && !fs.erreur) for (const f of fs.slice().sort((x, y) => String(x.data && x.data.date).localeCompare(String(y.data && y.data.date)))) {
    const d = f.data;
    if (!d || (d.publie && d.publie > k)) continue;
    for (const g of d.site || d.grille || []) for (const m of (g.matchs || []).concat(g.nuit ? [Object.assign({ nuit: true }, g.nuit)] : [])) {
      if (m.circuit && m.circuit !== t.circuit) continue;
      add1({ tour: m.tour, a: lvResoudre(m.a, n), b: lvResoudre(m.b, n), quand: lvd(d.date, { weekday: "short", day: "numeric", month: "short" }) + " · " + courtEN(g.court) + (m.nuit ? " · night session" : m.pasAvant ? " · not before " + m.pasAvant : "") });
    }
  }
  const ORD = ["8e", "QF", "SF", "F"], NB = { "8e": 8, QF: 4, SF: 2, F: 1 }, par = {};
  ms.forEach(m => (par[m.tour === "T4" ? "8e" : m.tour] = par[m.tour === "T4" ? "8e" : m.tour] || []).push(m));
  for (let i = 0; i < ORD.length - 1; i++) {
    const L = par[ORD[i]] || [], nx = ORD[i + 1];
    if (L.length !== NB[ORD[i]] || (par[nx] || []).length || !L.every(m => typeof m.ordre === "number" && m.vainqueur)) continue;
    const W = L.slice().sort((x, y) => x.ordre - y.ordre).map(m => m.vainqueur);
    for (let j = 0; j + 1 < W.length; j += 2) add1({ tour: nx, a: W[j], b: W[j + 1], quand: "Upcoming" });
  }
  out.attente = !!cals.length && !fs;   /* l'ordre de jeu se charge encore : la page doit se redessiner quand il arrive */
  return out;
}
const lvAvenirCard = x => h("div", { class: "mt", style: isUs(x.a) || isUs(x.b) ? "box-shadow:inset 3px 0 0 #c6f432" : "" },
  h("div", { class: "pl" }, h("span", null, nomEN(x.a)), h("span", { class: "tiny", style: "color:#8aa0bd" }, "")),
  h("div", { class: "pl" }, h("span", null, nomEN(x.b)), h("span", { class: "tiny", style: "color:#8aa0bd" }, "")),
  h("div", { class: "tiny", style: "color:#8aa0bd;margin-top:4px" }, x.quand || "Upcoming"));
function LvTourn(id, top) {
  top.static = false;
  const ix = lvIdx(), t = ix && ix.tById[id];
  if (t && t.infos && t.infos.serveur) return lvTournServeur(t, top);
  const ms = lvMatchsT(id, !!(t && !t.champion && t.annee === curYear()));
  const wrap = h("div");
  let attente = false;
  const view = h("div", { class: "view atp" }, h("div", { class: "top" }), navbar("", { color: "#c6f432" }));
  if (!ix) { add(view, h("div", { class: "scroll" }, lvLoad())); return view; }
  if (!t) { add(view, h("div", { class: "scroll" }, h("div", { class: "card" }, h("div", { class: "small mute" }, "Tournament not found")))); return view; }
  const n = now(), live = enCours(t, n);
  const twin = ix.t.find(x => x.id !== t.id && x.annee === t.annee && x.nom === t.nom && x.circuit !== t.circuit);
  const head = h("div", { style: "padding:0 16px 10px" },
    h("div", { class: "tiny", style: "color:#8aa0bd;font-weight:700" }, [catEN(t.categorie), t.circuit].filter(Boolean).join(" · ")),
    h("div", { style: "font-size:24px;font-weight:800;line-height:1.15" }, tNom(t.nom) + " " + t.annee),
    h("div", { class: "small", style: "color:#8aa0bd" }, [surfEN(t.surface), t.taille ? "Draw " + t.taille : null, t.infos && t.infos.debut ? "from " + lvd(t.infos.debut, { day: "numeric", month: "long" }) : tWeek(t) ? "Week " + tWeek(t) : null, live ? "in progress" : null].filter(Boolean).join(" · ")),
    t.champion ? h("div", { style: "margin-top:6px;font-weight:700" }, "🏆 " + t.champion, t.finaliste ? h("span", { class: "small", style: "color:#8aa0bd;font-weight:400" }, "  d. " + t.finaliste + (t.score_finale ? " " + t.score_finale : "")) : null) : null);
  const gt = twin ? h("div", { class: "gtabs" }, [t, twin].sort((a, b) => a.circuit.localeCompare(b.circuit)).map(x => h("button", { class: x.id === t.id ? "on" : "", onclick: () => { if (x.id !== t.id) replace(LvTourn, x.id); } }, x.circuit === "ATP" ? "Men's Singles" : "Women's Singles"))) : null;
  if (!ms) add(wrap, lvLoad());
  else if (ms.erreur) add(wrap, lvErr(ms));
  else if (!ms.length) add(wrap, h("div", { class: "card" }, h("div", { class: "small mute" }, t.champion ? "Only the champion is on record." : "Draw not available yet.")));
  else {
    const groups = {}; ms.forEach(m => (groups[m.tour] = groups[m.tour] || []).push(m));
    const av = !t.champion && live ? lvAvenir(t, ms) : [];
    if (av.attente) attente = true;
    for (const x of av) (groups[x.tour] = groups[x.tour] || []).push(Object.assign({ avenir: true }, x));
    const rounds = Object.keys(groups).sort((a, b) => rIdx(a) - rIdx(b));
    let ri = top.r != null && rounds[top.r] ? top.r : rounds.length - 1;
    const list = h("div");
    const fill = () => { list.replaceChildren(...groups[rounds[ri]].map(m => m.avenir ? lvAvenirCard(m) : lvMatch(m))); };
    const btns = rounds.map((r, i) => h("button", { class: i === ri ? "on" : "", onclick: () => { ri = i; top.r = i; btns.forEach((b, k) => b.classList.toggle("on", k === i)); fill(); } }, (ROUND_S[r] || r) + " · " + groups[r].length));
    const rt = h("div", { class: "rtabs" }, btns);
    fill();
    const nd = ms.filter(m => m.doute).length;
    add(wrap, rt, list, nd ? h("div", { class: "tiny", style: "color:#8aa0bd;padding:2px 16px 8px" }, nd + " score(s) read from screenshots still to be checked (⚠︎).") : null);
    requestAnimationFrame(() => { const on = rt.querySelector(".on"); if (on) rt.scrollLeft = Math.max(0, on.offsetLeft - rt.offsetLeft - (rt.clientWidth - on.clientWidth) / 2); });
  }
  /* le palmarès : les éditions de ce tournoi dans la base */
  const eds = ix.t.filter(x => x.circuit === t.circuit && x.nom === t.nom && x.id !== t.id).sort((a, b) => b.annee - a.annee);
  const pal = eds.length ? h("div", { class: "card" }, h("div", { class: "small", style: "color:#8aa0bd;font-weight:700;margin-bottom:4px" }, "Past champions"),
    [t, ...eds].sort((a, b) => b.annee - a.annee).map(x => h("button", { class: "m", style: "width:100%;text-align:left", onclick: () => { if (x.id !== t.id) replace(LvTourn, x.id); } }, h("div", { class: "grow" }, String(x.annee)), h("b", { style: isUs(x.champion) ? "color:#c6f432" : "" }, x.champion || (x.annee === curYear() ? "in progress" : "—"))))) : null;
  add(view, head, h("div", { class: "scroll" }, gt, wrap, pal, h("div", { style: "height:30px" })));
  top.static = !!(ms && !ms.erreur) && !attente; /* les tours changent sur place, sans tout redessiner */
  return view;
}

/* ---------- Joueurs ---------- */
function LvJoueurs(top) {
  const ix = lvIdx();
  const box = h("input", { type: "search", value: LV.qj, placeholder: "Search players", enterkeyhint: "search", autocapitalize: "off", spellcheck: "false", style: "flex:1;background:none;border:0;outline:0;color:#fff;font:inherit;font-size:16px;min-width:0",
    oninput: () => { LV.qj = box.value; draw(); } });
  const sc = h("div", { class: "scroll" });
  const pin = (titre, sous, f) => h("button", { class: "card", style: "display:flex;align-items:center;gap:12px;width:calc(100% - 28px);text-align:left", onclick: f }, avatar(titre, 46, titre),
    h("div", { class: "grow" }, h("div", { style: "font-weight:800" }, titre), h("div", { class: "tiny", style: "color:#8aa0bd" }, sous)), h("span", { class: "chev" }, "›"));
  const res = h("div");
  const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const draw = () => {
    if (!ix) { res.replaceChildren(lvLoad()); return; }
    const qq = norm(LV.qj.trim());
    const list = qq ? ix.j.filter(j => norm(j.nom).includes(qq)).slice(0, 60) : [];
    res.replaceChildren(qq ? (list.length ? list.map(j => h("button", { class: "rk", onclick: () => go(LvJoueur, j.id) }, h("span", { class: "c" }, paysTxt(j.pays)), h("div", { class: "grow ell" }, j.nom, j.age ? h("span", { class: "tiny", style: "color:#8aa0bd" }, "  Age " + j.age) : null), h("span", { class: "tiny", style: "color:#8aa0bd" }, j.circuit + (j.statut !== "actif" ? " · " + statutEN(j.statut) : "")))) : h("div", { class: "mute small", style: "padding:20px;text-align:center" }, "No player found")) : null);
  };
  draw();
  if (ix) top.static = true; /* la recherche se met à jour sur place : le clavier reste ouvert */
  add(sc, pin(ME, "Your career: record, titles, stats", () => go(LvCarriere)), pin(PARTENAIRE, "Her " + curYear() + " season", () => go(LvPartenaire)), res, h("div", { style: "height:20px" }));
  return [lvTitle("Players"), h("div", { class: "row", style: "margin:0 14px 8px;background:#12233a;border-radius:10px;padding:8px 12px;gap:8px" }, svg("search"), box), sc];
}

/* les matchs d'un joueur, du plus récent au plus ancien */
function lvMatchsDe(j) {
  const names = [j.nom, j.abrege].filter(Boolean);
  const ors = names.flatMap(n => [`joueur_a.eq.${n}`, `joueur_b.eq.${n}`]).join(",");
  const ms = bget("lv|jm|" + j.id, () => qall(() => sbq().from("base_matchs").select("id,tournoi_id,tour,ordre,date,joueur_a,joueur_b,vainqueur,score,source,doute,stats").or(ors).order("id")));
  if (!ms || ms.erreur) return ms;
  const ix = LV.idx;
  return ms.filter(lvVu).map(m => Object.assign({ t: ix && ix.tById[m.tournoi_id], gagne: names.includes(m.vainqueur) }, m))
    .sort((a, b) => tKey(b.t) - tKey(a.t) || rIdx(b.tour) - rIdx(a.tour));
}
const spark = (pts, w, hh) => {
  if (pts.length < 2) return null;
  const max = Math.max(...pts.map(p => p.r)), min = Math.min(...pts.map(p => p.r)), sp = Math.max(1, max - min);
  const xy = pts.map((p, i) => [(i / (pts.length - 1)) * (w - 8) + 4, ((p.r - min) / sp) * (hh - 16) + 8]);
  return h("div", { svg: `<svg viewBox="0 0 ${w} ${hh}" width="100%" height="${hh}"><polyline fill="none" stroke="#c6f432" stroke-width="2.5" stroke-linejoin="round" points="${xy.map(p => p.join(",")).join(" ")}"/>${xy.map((p, i) => i === xy.length - 1 ? `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#c6f432"/>` : "").join("")}</svg>` });
};
function lvBlocMatchs(ms, limit) {
  const out = []; let lastT = null, n = 0;
  for (const m of ms) {
    if (n >= limit) break;
    if (m.tournoi_id !== lastT) { lastT = m.tournoi_id; out.push(h("button", { class: "wkh", style: "display:block;width:100%;text-align:left", onclick: () => go(LvTourn, m.tournoi_id) }, m.t ? m.t.annee + " · " + tNom(m.t.nom) + (m.t.champion && m.vainqueur === m.t.champion && m.tour === "F" ? " · 🏆" : "") : m.tournoi_id)); }
    out.push(h("div", { class: "m", style: "padding:6px 16px" }, h("span", { class: "tiny", style: "width:58px;color:#8aa0bd" }, ROUND_C[m.tour] || m.tour), h("div", { class: "grow ell" }, h("b", { style: "color:" + (m.gagne ? "#30d158" : "#ff6b6b") }, m.gagne ? "W " : "L "), "vs ", m.gagne ? (m.vainqueur === m.joueur_a ? m.joueur_b : m.joueur_a) : m.vainqueur), h("span", { style: "font-variant-numeric:tabular-nums" }, m.score || "")));
    n++;
  }
  return out;
}
function LvJoueur(id) {
  const ix = lvIdx(), j = ix && ix.byId[id];
  const v = h("div", { class: "view atp" }, h("div", { class: "top" }), navbar("", { color: "#c6f432" }));
  if (!ix) { add(v, h("div", { class: "scroll" }, lvLoad())); return v; }
  if (!j) { add(v, h("div", { class: "scroll" }, h("div", { class: "card" }, h("div", { class: "small mute" }, "Not found")))); return v; }
  const cl = bget("lv|jcl|" + id, () => q(sbq().from("base_classements").select("type,date,rang,points").eq("joueur_id", id).order("date")));
  const ms = lvMatchsDe(j);
  const tech = cl && !cl.erreur ? cl.filter(c => c.type === "technique") : [], race = cl && !cl.erreur ? cl.filter(c => c.type === "race") : [];
  const lt = tech[tech.length - 1], lr = race[race.length - 1];
  const sc = h("div", { class: "scroll" },
    h("div", { style: "display:grid;place-items:center;gap:6px;padding:6px 0 14px" }, avatar(j.nom, 88, j.nom), h("div", { style: "font-size:24px;font-weight:800;text-align:center" }, j.nom),
      h("div", { style: "color:#8aa0bd" }, [paysTxt(j.pays), lvAge(j.age), j.circuit, j.statut !== "actif" ? statutEN(j.statut) : null].filter(Boolean).join(" · "))),
    h("div", { class: "row", style: "gap:10px;padding:0 14px" },
      h("div", { class: "card grow", style: "margin:0;text-align:center" }, h("div", { class: "tiny", style: "color:#8aa0bd" }, "RANKING"), h("div", { style: "font-size:32px;font-weight:800" }, lt ? lt.rang : "—"), h("div", { class: "tiny", style: "color:#8aa0bd" }, lt ? lvN(lt.points) + " pts" : "")),
      h("div", { class: "card grow", style: "margin:0;text-align:center" }, h("div", { class: "tiny", style: "color:#8aa0bd" }, "RACE"), h("div", { style: "font-size:32px;font-weight:800" }, lr ? lr.rang : "—"), h("div", { class: "tiny", style: "color:#8aa0bd" }, lr ? lvN(lr.points) + " pts" : ""))),
    tech.length > 2 ? h("div", { class: "card" }, h("div", { class: "small", style: "color:#8aa0bd;font-weight:700" }, tech[tech.length - 1].date.slice(0, 4) + " ranking (from No. " + Math.max(...tech.map(c => c.rang)) + " to No. " + Math.min(...tech.map(c => c.rang)) + ")"), spark(tech.map(c => ({ r: c.rang })), 340, 70)) : null,
    j.nom === ME ? h("button", { class: "card", style: "display:block;width:calc(100% - 28px);text-align:center;color:#c6f432;font-weight:700", onclick: () => go(LvCarriere) }, "Your full career ›") : null,
    j.nom === PARTENAIRE ? h("button", { class: "card", style: "display:block;width:calc(100% - 28px);text-align:center;color:#c6f432;font-weight:700", onclick: () => go(LvPartenaire) }, "Her season ›") : null);
  if (!ms) add(sc, lvLoad());
  else if (ms.erreur) add(sc, lvErr(ms));
  else {
    const w = ms.filter(m => m.gagne).length, titres = ix.t.filter(t => t.champion === j.nom).sort((a, b) => b.annee - a.annee || (b.semaine || 0) - (a.semaine || 0));
    const vs = who => ms.filter(m => m.joueur_a === who || m.joueur_b === who);
    const vl = j.nom !== ME ? vs(ME) : [], ve = j.nom !== PARTENAIRE && j.circuit === "WTA" ? vs(PARTENAIRE) : [];
    add(sc, h("div", { class: "card" },
      h("div", { class: "m" }, h("div", { class: "grow" }, "Matches on record"), h("b", null, w + "–" + (ms.length - w))),
      titres.length ? h("div", { class: "m" }, h("div", { class: "grow" }, "Titles on record"), h("b", null, titres.length)) : null,
      vl.length ? h("div", { class: "m" }, h("div", { class: "grow" }, "Head2Head vs you"), h("b", null, vl.filter(m => m.gagne).length + " – " + vl.filter(m => !m.gagne).length)) : null,
      ve.length ? h("div", { class: "m" }, h("div", { class: "grow" }, "vs " + PV("partenairePrenom", "her")), h("b", null, ve.filter(m => m.gagne).length + " – " + ve.filter(m => !m.gagne).length)) : null));
    if (titres.length) add(sc, h("div", { class: "card" }, h("div", { class: "small", style: "color:#8aa0bd;font-weight:700;margin-bottom:4px" }, "Titles"), titres.slice(0, 20).map(t => h("button", { class: "m", style: "width:100%;text-align:left", onclick: () => go(LvTourn, t.id) }, h("div", { class: "grow" }, t.annee + " · " + tNom(t.nom)), h("span", { class: "tiny", style: "color:#8aa0bd" }, CAT_S(t.categorie))))));
    if (vl.length) add(sc, h("div", { class: "wkh" }, "Matches vs you"), lvBlocMatchs(vl, 30));
    add(sc, h("div", { class: "wkh" }, "Recent matches"), lvBlocMatchs(ms, 60), h("div", { style: "height:24px" }));
  }
  add(v, sc);
  return v;
}

/* ---------- Ta carrière ---------- */
function LvCarriere() {
  const ix = lvIdx();
  const v = h("div", { class: "view atp" }, h("div", { class: "top" }), navbar("", { color: "#c6f432" }));
  const sc = h("div", { class: "scroll" }); add(v, sc);
  const j = ix && ix.byName[ME];
  if (!ix || !j) { add(sc, lvLoad()); return v; }
  const ms = lvMatchsDe(j);
  const cl = bget("lv|jcl|" + j.id, () => q(sbq().from("base_classements").select("type,date,rang,points").eq("joueur_id", j.id).order("date")));
  add(sc, h("div", { style: "padding:4px 18px 10px" }, h("div", { class: "tiny", style: "color:#8aa0bd;font-weight:700" }, "YOUR CAREER"), h("div", { style: "font-size:28px;font-weight:800" }, ME), h("div", { class: "small", style: "color:#8aa0bd" }, [paysTxt(j.pays), lvAge(j.age)].filter(Boolean).join(" · "))));
  if (!ms) { add(sc, lvLoad()); return v; }
  if (ms.erreur) { add(sc, lvErr(ms)); return v; }
  const chrono = ms.slice().reverse();
  const W = ms.filter(m => m.gagne).length, L = ms.length - W;
  const titres = ix.t.filter(t => t.champion === ME).sort((a, b) => b.annee - a.annee || (b.semaine || 0) - (a.semaine || 0));
  const finales = ms.filter(m => m.tour === "F");
  let best = 0, run = 0; chrono.forEach(m => { run = m.gagne ? run + 1 : 0; best = Math.max(best, run); });
  let curRun = 0; for (const m of ms) { if (m.gagne) curRun++; else break; }
  const st = ms.filter(m => m.stats);
  const avg = k => { const xs = st.map(m => Number(m.stats[k])).filter(x => !isNaN(x)); return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; };
  const f1 = x => x == null ? "—" : x.toLocaleString("en-US", { maximumFractionDigits: 1 });
  const top10 = st.filter(m => Number(m.stats.rang_adv) > 0 && Number(m.stats.rang_adv) <= 10);
  const lt = cl && !cl.erreur ? cl.filter(c => c.type === "technique").pop() : null, lr = cl && !cl.erreur ? cl.filter(c => c.type === "race").pop() : null;
  const big = (l, x, s) => h("div", { class: "card grow", style: "margin:0;text-align:center;padding:10px 6px" }, h("div", { class: "tiny", style: "color:#8aa0bd" }, l), h("div", { style: "font-size:26px;font-weight:800" }, x), s ? h("div", { class: "tiny", style: "color:#8aa0bd" }, s) : null);
  add(sc, h("div", { class: "row", style: "gap:8px;padding:0 14px" }, big("W–L", W + "–" + L, Math.round(100 * W / Math.max(1, ms.length)) + "% won"), big("TITLES", titres.length, finales.length + " finals"), big("RANKING", lt ? lt.rang : "—", lr ? "Race: No. " + lr.rang : "")));
  /* saison par saison */
  const years = [...new Set(ms.map(m => m.t && m.t.annee).filter(Boolean))].sort((a, b) => b - a);
  add(sc, h("div", { class: "card" }, h("div", { class: "small", style: "color:#8aa0bd;font-weight:700;margin-bottom:4px" }, "Season by season"),
    years.map(y => { const my = ms.filter(m => m.t && m.t.annee === y), w = my.filter(m => m.gagne).length, ty = titres.filter(t => t.annee === y).length; return h("div", { class: "m" }, h("div", { class: "grow" }, String(y)), h("span", { style: "width:90px;text-align:right" }, w + " – " + (my.length - w)), h("span", { class: "acc", style: "width:70px;text-align:right" }, ty ? ty + " 🏆" : "")); })));
  /* par surface */
  const surf = {}; ms.forEach(m => { const s = surfEN(m.t && m.t.surface) || "?"; (surf[s] = surf[s] || [0, 0])[m.gagne ? 0 : 1]++; });
  add(sc, h("div", { class: "card" }, h("div", { class: "small", style: "color:#8aa0bd;font-weight:700;margin-bottom:4px" }, "By surface"),
    Object.entries(surf).filter(([s]) => s !== "?").sort((a, b) => (b[1][0] + b[1][1]) - (a[1][0] + a[1][1])).map(([s, [w, l]]) => h("div", { class: "m" }, h("div", { class: "grow" }, s), h("span", null, w + " – " + l + "  "), h("span", { class: "tiny", style: "color:#8aa0bd;width:44px;text-align:right" }, Math.round(100 * w / Math.max(1, w + l)) + "%")))));
  /* records */
  const long = st.filter(m => m.stats.duree_min).sort((a, b) => b.stats.duree_min - a.stats.duree_min)[0];
  const vmax = st.filter(m => m.stats.vit_max).sort((a, b) => b.stats.vit_max - a.stats.vit_max)[0];
  add(sc, h("div", { class: "card" }, h("div", { class: "small", style: "color:#8aa0bd;font-weight:700;margin-bottom:4px" }, "Records"),
    h("div", { class: "m" }, h("div", { class: "grow" }, "Longest winning streak"), h("b", null, best)),
    h("div", { class: "m" }, h("div", { class: "grow" }, "Current streak"), h("b", null, curRun)),
    top10.length ? h("div", { class: "m" }, h("div", { class: "grow" }, "vs Top 10"), h("b", null, top10.filter(m => m.gagne).length + " – " + top10.filter(m => !m.gagne).length)) : null,
    vmax ? h("div", { class: "m" }, h("div", { class: "grow" }, "Fastest serve"), h("b", null, vmax.stats.vit_max + " km/h")) : null,
    long ? h("div", { class: "m" }, h("div", { class: "grow ell" }, "Longest match", h("span", { class: "tiny", style: "color:#8aa0bd" }, long.t ? "  " + long.t.annee + " · " + tNom(long.t.nom) : "")), h("b", null, Math.floor(long.stats.duree_min / 60) + "h " + pad(long.stats.duree_min % 60))) : null));
  /* moyennes des matchs avec stats */
  if (st.length) add(sc, h("div", { class: "card" }, h("div", { class: "small", style: "color:#8aa0bd;font-weight:700;margin-bottom:4px" }, "Average per match (" + st.length + " matches with stats)"),
    [["Aces", avg("aces")], ["Double faults", avg("df")], ["1st serve in", avg("pct_1re"), "%"], ["Service points won", avg("pct_srv"), "%"], ["Return points won", avg("pct_ret"), "%"], ["Winners", avg("coups_gagnants")], ["Unforced errors", avg("fautes_directes")], ["Duration", avg("duree_min"), " min"]]
      .map(([l, x, u]) => h("div", { class: "m" }, h("div", { class: "grow" }, l), h("b", null, f1(x) + (x != null && u ? u : ""))))));
  /* les titres */
  if (titres.length) add(sc, h("div", { class: "card" }, h("div", { class: "small", style: "color:#8aa0bd;font-weight:700;margin-bottom:4px" }, "Your titles"),
    titres.map(t => h("button", { class: "m", style: "width:100%;text-align:left", onclick: () => go(LvTourn, t.id) }, h("div", { class: "grow" }, t.annee + " · " + tNom(t.nom)), h("span", { class: "tiny", style: "color:#8aa0bd" }, CAT_S(t.categorie))))));
  add(sc, h("div", { class: "wkh" }, "Your recent matches"), lvBlocMatchs(ms, 80), h("div", { style: "height:24px" }));
  return v;
}

/* ---------- La saison de ta partenaire ---------- */
function LvPartenaire() {
  const ix = lvIdx();
  const v = h("div", { class: "view atp" }, h("div", { class: "top" }), navbar("", { color: "#c6f432" }));
  const sc = h("div", { class: "scroll" }); add(v, sc);
  const j = ix && ix.byName[PARTENAIRE];
  if (!ix || !j) { add(sc, lvLoad()); return v; }
  const y = curYear();
  const ms = lvMatchsDe(j);
  const cl = bget("lv|jcl|" + j.id, () => q(sbq().from("base_classements").select("type,date,rang,points").eq("joueur_id", j.id).order("date")));
  const tech = cl && !cl.erreur ? cl.filter(c => c.type === "technique" && c.date.startsWith(String(y))) : [], race = cl && !cl.erreur ? cl.filter(c => c.type === "race") : [];
  const lt = tech[tech.length - 1], lr = race[race.length - 1];
  add(sc, h("div", { style: "padding:4px 18px 10px" }, h("div", { class: "tiny", style: "color:#8aa0bd;font-weight:700" }, "HER " + y + " SEASON"), h("div", { style: "font-size:28px;font-weight:800" }, PARTENAIRE), h("div", { class: "small", style: "color:#8aa0bd" }, [paysTxt(j.pays), lvAge(j.age)].filter(Boolean).join(" · "))));
  const my = ms && !ms.erreur ? ms.filter(m => m.t && m.t.annee === y) : [];
  const w = my.filter(m => m.gagne).length;
  const titres = ix.t.filter(t => t.champion === PARTENAIRE && t.annee === y);
  const big = (l, x, s) => h("div", { class: "card grow", style: "margin:0;text-align:center;padding:10px 6px" }, h("div", { class: "tiny", style: "color:#8aa0bd" }, l), h("div", { style: "font-size:26px;font-weight:800" }, x), s ? h("div", { class: "tiny", style: "color:#8aa0bd" }, s) : null);
  add(sc, h("div", { class: "row", style: "gap:8px;padding:0 14px" }, big("RANKING", lt ? lt.rang : "—", lt ? lvN(lt.points) + " pts" : ""), big("RACE", lr ? lr.rang : "—", lr ? lvN(lr.points) + " pts" : ""), big(y + " W–L", ms ? w + "–" + (my.length - w) : "…", titres.length ? titres.length + " title" + (titres.length > 1 ? "s" : "") : "")));
  if (tech.length > 2) add(sc, h("div", { class: "card" }, h("div", { class: "small", style: "color:#8aa0bd;font-weight:700" }, "Ranking this season (from No. " + Math.max(...tech.map(c => c.rang)) + " to No. " + Math.min(...tech.map(c => c.rang)) + ")"), spark(tech.map(c => ({ r: c.rang })), 340, 70)));
  if (titres.length) add(sc, h("div", { class: "card" }, h("div", { class: "small", style: "color:#8aa0bd;font-weight:700;margin-bottom:4px" }, y + " titles"), titres.map(t => h("button", { class: "m", style: "width:100%;text-align:left", onclick: () => go(LvTourn, t.id) }, h("div", { class: "grow" }, tNom(t.nom)), h("span", { class: "tiny", style: "color:#8aa0bd" }, CAT_S(t.categorie))))));
  if (!ms) add(sc, lvLoad()); else if (ms.erreur) add(sc, lvErr(ms)); else add(sc, h("div", { class: "wkh" }, y + " matches"), my.length ? lvBlocMatchs(my, 120) : h("div", { class: "mute small", style: "padding:16px" }, "No matches on record"), h("div", { style: "height:24px" }));
  return v;
}
/* un tournoi du calendrier de la démo (pas encore dans la base), en anglais comme toute l'appli ATP·WTA Live (remplace celui des sources de la démo) */
const roundEN = l => ({ "1er tour": "1st Round", "2e tour": "2nd Round", "3e tour": "3rd Round", "4e tour": "4th Round", "8es": "Round of 16", "Quarts": "Quarter-finals", "Demies": "Semi-finals", "Finale": "Final" })[l] || l;
function AtpTourn(t, top) {
  top.static = true;
  const T = t.t || null;
  const hasM = !!(T && T.m.length), hasW = !!(T && T.w.length);
  const st = T ? tStatus(T) : "avenir";
  const wrap = h("div");
  const head = h("div", { style: "padding:0 16px 10px" });
  const mt = ([a, b, s]) => { const done = s && s !== "à venir", me = MOI_RE().test(a + b); return h("div", { class: "mt", style: me ? "box-shadow:inset 3px 0 0 #c6f432" : "" }, h("div", { class: "pl" }, h("span", { style: (done ? "font-weight:700;" : "") + (me && MOI_RE().test(a) ? "color:#c6f432" : "") }, a + (done ? " ✓" : "")), h("span", { style: "font-variant-numeric:tabular-nums" }, done ? s : "")), h("div", { class: "pl" }, h("span", { style: done ? "opacity:.55" : "" }, b), h("span", { class: "tiny", style: "color:#8aa0bd" }, done ? "" : s === "à venir" ? "upcoming" : s || "score not available"))); };
  const drawHead = g => { const champ = T ? (g === "m" ? T.mc : T.wc) : null; head.replaceChildren(h("div", { class: "tiny", style: "color:#8aa0bd;font-weight:700" }, catEN(t.cat.replace("GRAND CHELEM", "Grand Chelem").replace("MASTERS ", "Masters ")) + " · " + t.tour), h("div", { style: "font-size:24px;font-weight:800;line-height:1.15" }, tNom(t.nom)), h("div", { class: "small", style: "color:#8aa0bd" }, tNom(t.ville || "") + " · Week " + t.s.join("–") + (st === "live" ? " · in progress" : "")), champ && (st === "fini" || (T && T.serveur)) ? h("div", { style: "margin-top:6px;font-weight:700" }, "🏆 " + champ) : null); };
  const draw = g => {
    top.g = g; drawHead(g);
    const rounds = T ? T[g] : [];
    const gt = hasM && hasW || (T && (t.cat.includes("GRAND CHELEM") || t.cat.includes("1000"))) ? h("div", { class: "gtabs" }, h("button", { class: g === "m" ? "on" : "", onclick: () => { if (top.g !== "m") { top.r = null; draw("m"); } } }, "Men's Singles"), h("button", { class: g === "w" ? "on" : "", onclick: () => { if (top.g !== "w") { top.r = null; draw("w"); } } }, "Women's Singles")) : null;
    if (!T || !rounds.length) { wrap.replaceChildren(gt, h("div", { class: "card" }, h("div", { class: "small mute" }, st === "avenir" ? "The draw has not been made yet." : T && (g === "m" ? T.mc : T.wc) ? "🏆 " + (g === "m" ? T.mc : T.wc) + " · full draw not available." : "Draw not available."))); return; }
    let ri = top.r != null ? top.r : Math.max(0, rounds.map(r => r[1].some(m => m[2] && m[2] !== "à venir")).lastIndexOf(true));
    const list = h("div");
    const fillList = () => { const ms = rounds[ri][1]; list.replaceChildren(ms.length ? h("div", null, ms.map(mt)) : h("div", { class: "mute", style: "padding:30px;text-align:center" }, "Upcoming")); };
    const btns = rounds.map(([l], i) => h("button", { class: i === ri ? "on" : "", onclick: () => { ri = i; top.r = i; btns.forEach((b, j) => b.classList.toggle("on", j === i)); fillList(); } }, roundEN(l)));
    const rt = h("div", { class: "rtabs" }, btns);
    fillList();
    wrap.replaceChildren(gt, rt, list, h("div", { class: "tiny", style: "color:#8aa0bd;padding:6px 16px 20px" }, T && T.serveur ? "A result appears once the match is over." : "Only the matches kept in your game are shown."));
    requestAnimationFrame(() => { const on = rt.querySelector(".on"); if (on) rt.scrollLeft = Math.max(0, on.offsetLeft - rt.offsetLeft - (rt.clientWidth - on.clientWidth) / 2); });
  };
  draw(top.g || (t.tour === "WTA" && hasW ? "w" : hasM ? "m" : hasW ? "w" : "m"));
  return h("div", { class: "view atp" }, h("div", { class: "top" }), navbar("", { color: "#c6f432" }), head, h("div", { class: "scroll" }, wrap));
}
