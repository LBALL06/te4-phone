// TE4 2.0 — étape 7 : les notes d'un match simulé, point par point, comme les notes que l'utilisateur donne pour ses propres matchs.
// Le moteur (03-matchs.js) donne le score et le gagnant de chaque jeu ; ici, le serveur écrit ce qui s'est passé dans chaque jeu :
// qui gagne chaque point et comment (ace, double faute, coup gagnant, faute), les balles de break, de set et de match, puis les stats.
// Tout sort d'un tirage à part (la réf du match) : le score ne change pas, et les notes reviennent les mêmes à chaque appel.
const J = globalThis.__TE4J;

// la probabilité de gagner un point au service qui donne une probabilité h de gagner le jeu
J.pointDeJeu = function (h) {
  const g = p => { const q = 1 - p; return Math.pow(p, 4) * (1 + 4 * q + 10 * q * q) + 20 * Math.pow(p * q, 3) * (p * p / (1 - 2 * p * q)); };
  let lo = 0.2, hi = 0.95;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (g(m) < h) lo = m; else hi = m; }
  return (lo + hi) / 2;
};

// le style au service : la compagne sert très fort ; les autres, d'après leur nom (le même à chaque fois)
J.styleService = function (nom, partenaire) {
  const h = J.h01("TE4-STYLE|" + nom), h2 = J.h01("TE4-STYLE2|" + nom);
  if (nom === partenaire) return { ace: 1.8, df: 1.0, premiere: 0.60 };
  return { ace: 0.55 + 0.9 * h, df: 0.7 + 0.6 * h2, premiere: 0.57 + 0.1 * J.h01("TE4-STYLE3|" + nom) };
};

J.SCORE_PT = ["0", "15", "30", "40"];
J.scoreJeu = function (s, r) { // s : points du serveur, r : du relanceur
  if (s >= 3 && r >= 3) return s === r ? "égalité" : s > r ? "avantage service" : "avantage retour";
  return `${J.SCORE_PT[Math.min(s, 3)]}-${J.SCORE_PT[Math.min(r, 3)]}`;
};

J.notesMatch = function (res, opts) {
  opts = opts || {};
  if (!res || !res.deroule || !res.sets) return null;
  const A = res.A, B = res.B, nom = n => (opts.court && opts.court[n]) || n.split(" ").slice(-1)[0], autre = n => n === A ? B : A;
  const r = J.rnd(`TE4-NOTES|${res.ref}|${A}|${B}`), pick = l => { let x = r.random() * l.reduce((s, [, w]) => s + w, 0); for (const [v, w] of l) { if ((x -= w) < 0) return v; } return l[l.length - 1][0]; };
  const [ha, hb] = res.tenues || [0.66, 0.66];
  const pSrv = { [A]: J.pointDeJeu(ha), [B]: J.pointDeJeu(hb) };
  const sty = { [A]: J.styleService(A, opts.partenaire), [B]: J.styleService(B, opts.partenaire) };
  const st = {}; for (const n of [A, B]) st[n] = { aces: 0, df: 0, p1: 0, p1in: 0, p1g: 0, p2: 0, p2g: 0, gagnants: 0, fautes: 0, bp: 0, bpg: 0, points: 0 };
  const SG = (opts.regles && opts.regles.setsGagnants) || 2;

  // comment le point se termine (le gagnant du point est déjà connu)
  const COTE = [["coup droit", 50], ["revers", 38], ["volée", 8], ["amortie", 4]];
  const OU = [["dans le filet", 45], ["long", 30], ["large", 25]];
  const comment = (serveur, gagnant) => {
    const s = st[serveur], S = sty[serveur], relanceur = autre(serveur);
    // la première balle : plus souvent bonne quand le serveur gagne le point
    const p1 = Math.min(0.85, Math.max(0.4, S.premiere + (gagnant === serveur ? 0.06 : -0.08)));
    const premiere = r.random() < p1;
    s.p1 += premiere ? 1 : 0; s.p1in += premiere ? 1 : 0; if (!premiere) s.p2++;
    if (premiere && gagnant === serveur) s.p1g++; if (!premiere && gagnant === serveur) s.p2g++;
    st[gagnant].points++;
    let t;
    if (gagnant === serveur) {
      t = pick(premiere ? [["ace", 13 * S.ace], ["service", 22], ["gagnant", 26], ["faute", 39]] : [["ace", 1.2 * S.ace], ["service", 9], ["gagnant", 30], ["faute", 50]]);
      if (t === "ace") { s.aces++; return "ace"; }
      if (t === "service") return "service gagnant";
    } else {
      // le relanceur gagne le point : double faute, retour gagnant, ou l'échange
      t = premiere ? pick([["retour", 9], ["gagnant", 37], ["faute", 54]]) : pick([["df", 21 * S.df], ["retour", 9], ["gagnant", 29], ["faute", 41]]);
      if (t === "df") { s.df++; return `double faute de ${nom(serveur)}`; }
      if (t === "retour") { st[relanceur].gagnants++; return `retour gagnant de ${nom(relanceur)} en ${pick([["coup droit", 55], ["revers", 45]])}`; }
    }
    const perdant = autre(gagnant), coups = 3 + Math.floor(-Math.log(1 - r.random()) * 3.2);
    const long = coups >= 10 ? ` (échange de ${coups} coups)` : "";
    if (t === "gagnant") {
      st[gagnant].gagnants++;
      const c = pick(gagnant === serveur ? COTE.concat([["smash", 3]]) : COTE.concat([["passing", 6], ["lob", 2]]));
      return `${c} ${c === "volée" || c === "amortie" ? "gagnante" : "gagnant"} de ${nom(gagnant)}${long}`;
    }
    const directe = r.random() < 0.62;
    if (directe) st[perdant].fautes++;
    return `faute ${directe ? "directe" : "provoquée"} de ${nom(perdant)} en ${pick([["coup droit", 52], ["revers", 44], ["volée", 4]])}, ${pick(OU)}${long}`;
  };

  // un jeu de service dont on connaît le gagnant : les points, tirés jusqu'à tomber sur le bon gagnant
  const unJeu = (serveur, gagnant) => {
    const p = pSrv[serveur];
    for (let essai = 0; essai < 300; essai++) {
      const pts = []; let s = 0, q = 0;
      while (!((s >= 4 || q >= 4) && Math.abs(s - q) >= 2)) { if (r.random() < p) { s++; pts.push(serveur); } else { q++; pts.push(autre(serveur)); } }
      if ((s > q ? serveur : autre(serveur)) === gagnant) return pts;
    }
    const l = autre(gagnant); return [gagnant, l, gagnant, l, gagnant, gagnant];
  };
  // un jeu décisif dont on connaît le gagnant et le score du perdant ; le service tourne (1, puis 2 par 2)
  const unTb = (premier, gagnant, l, cible) => {
    const perdant = autre(gagnant), out = [];
    const ordre = []; // qui gagne chaque point
    const base = Math.min(l, cible - 1), wBase = cible - 1;
    // les premiers points : (cible-1) pour le gagnant, base pour le perdant, dans un ordre tiré (pondéré par le service)
    let w = wBase, x = base, k = 0;
    const srvDe = i => (i === 0 ? premier : (Math.floor((i - 1) / 2) % 2 === 0 ? autre(premier) : premier));
    while (w > 0 || x > 0) {
      const sv = srvDe(k), pw = sv === gagnant ? pSrv[gagnant] : 1 - pSrv[perdant];
      const qw = w * pw, qx = x * (1 - pw), z = r.random() * (qw + qx);
      if (z < qw) { ordre.push(gagnant); w--; } else { ordre.push(perdant); x--; }
      k++;
    }
    // au-delà de 6-6 (10-10 en super jeu décisif) : des points partagés, puis les deux derniers
    for (let e = base; e < l; e++) { const sv = srvDe(ordre.length); ordre.push(r.random() < (sv === gagnant ? pSrv[gagnant] : 1 - pSrv[perdant]) ? gagnant : perdant); ordre.push(ordre[ordre.length - 1] === gagnant ? perdant : gagnant); }
    if (l >= cible - 1) ordre.push(gagnant);
    ordre.push(gagnant);
    return ordre.map((g, i) => ({ serveur: srvDe(i), gagnant: g }));
  };

  const L = [], sets = res.sets, deroule = res.deroule;
  let setsA = 0, setsB = 0, premierServeur = null, gene = null;
  // une joueuse gênée par une blessure (le tirage de blessure()) : un temps mort médical dans le premier set
  if (res.gene && res.gene.length) gene = { qui: res.gene[0], jeu: 1 + 2 * Math.floor(J.h01("TE4-NOTES-MT|" + res.ref) * 3) };
  deroule.forEach((jeux, si) => {
    const set = sets[si];
    let a = 0, b = 0;
    L.push(`SET ${si + 1}`);
    jeux.forEach(([serveur, gagnantJeu], k) => {
      if (k === 0 && si === 0) premierServeur = serveur;
      const pts = unJeu(serveur, gagnantJeu), relanceur = autre(serveur);
      let s = 0, q = 0;
      const items = pts.map(g => {
        const c = comment(serveur, g);
        if (g === serveur) s++; else q++;
        const fini = (s >= 4 || q >= 4) && Math.abs(s - q) >= 2;
        if (fini) return `${c} → jeu ${nom(g)}`;
        let x = `${c} → ${J.scoreJeu(s, q)}`;
        // qui a une balle de jeu maintenant ? balle de break, de set, de match
        const balle = (s >= 3 && s > q) ? serveur : (q >= 3 && q > s) ? relanceur : null;
        if (balle) {
          const ga = (balle === A ? a + 1 : a), gb = (balle === B ? b + 1 : b);
          const gagneSet = (Math.max(ga, gb) >= 6 && Math.abs(ga - gb) >= 2) || ga === 7 || gb === 7;
          const sA = setsA + (balle === A ? 1 : 0), sB = setsB + (balle === B ? 1 : 0);
          const quoi = gagneSet ? (Math.max(sA, sB) >= SG ? "balle de match" : "balle de set") : (balle === relanceur ? "balle de break" : null);
          if (balle === relanceur) st[relanceur].bp++;
          if (quoi) x += ` (${quoi} ${nom(balle)})`;
        }
        return x;
      });
      if (gagnantJeu === relanceur) st[relanceur].bpg++;
      if (gagnantJeu === A) a++; else b++;
      const brk = gagnantJeu !== serveur ? ", BREAK" : "";
      L.push(`Jeu ${k + 1} (service ${nom(serveur)}) : ${items.join(" · ")} ‖ ${nom(A)} ${a}-${b} ${nom(B)}${brk}`);
      if (gene && si === 0 && k + 1 === gene.jeu) L.push(`   (au changement de côté : temps mort médical, ${nom(gene.qui)} se fait soigner)`);
    });
    if (set && set[2] !== null && set[2] !== undefined) {
      const gagnantTb = set[0] > set[1] ? A : B, l = set[2];
      const premier = jeux.length ? jeux[0][0] : premierServeur;
      const tb = unTb(premier, gagnantTb, l, 7);
      let x = 0, y = 0;
      const items = tb.map(({ serveur, gagnant }, i) => {
        const c = comment(serveur, gagnant); if (gagnant === A) x++; else y++;
        const der = i === tb.length - 1;
        return der ? `${c} → jeu décisif ${nom(gagnant)} ${Math.max(x, y)}-${Math.min(x, y)}` : `${c} → ${x}-${y}`;
      });
      L.push(`Jeu décisif (le score : ${nom(A)} d'abord ; service ${nom(premier)} au premier point, puis deux par deux) : ${items.join(" · ")}`);
    }
    if (set) { if (set[0] > set[1]) setsA++; else if (set[1] > set[0]) setsB++; }
    if (set) L.push(`→ set ${si + 1} : ${nom(A)} ${set[0]}-${set[1]} ${nom(B)}`);
  });
  if (res.stb) {
    const [wPts, lPts] = res.stb, g = res.vainqueur, premier = premierServeur || A;
    const tb = unTb(premier, g, lPts, 10);
    let x = 0, y = 0;
    const items = tb.map(({ serveur, gagnant }, i) => { const c = comment(serveur, gagnant); if (gagnant === A) x++; else y++; return i === tb.length - 1 ? `${c} → super jeu décisif ${nom(gagnant)} ${wPts}-${lPts}` : `${c} → ${x}-${y}`; });
    L.push(`Super jeu décisif (le score : ${nom(A)} d'abord ; service ${nom(premier)} au premier point, puis deux par deux) : ${items.join(" · ")}`);
  }
  if (res.abandon) L.push(`Abandon de ${nom(res.abandon)} (blessure).`);
  if (res.blesseFin) L.push(`${nom(res.blesseFin)} se blesse en fin de match.`);
  const pc = (x, n) => n ? Math.round(100 * x / n) + " %" : "—";
  const S = n => st[n];
  const stats = [
    `STATS (${nom(A)} / ${nom(B)})`,
    `Aces : ${S(A).aces} / ${S(B).aces} · Doubles fautes : ${S(A).df} / ${S(B).df}`,
    `1re balle : ${pc(S(A).p1in, S(A).p1 + S(A).p2)} / ${pc(S(B).p1in, S(B).p1 + S(B).p2)} · Points gagnés sur 1re : ${pc(S(A).p1g, S(A).p1)} / ${pc(S(B).p1g, S(B).p1)} · sur 2e : ${pc(S(A).p2g, S(A).p2)} / ${pc(S(B).p2g, S(B).p2)}`,
    `Balles de break converties : ${S(A).bpg}/${S(A).bp} / ${S(B).bpg}/${S(B).bp}`,
    `Coups gagnants : ${S(A).gagnants} / ${S(B).gagnants} · Fautes directes : ${S(A).fautes} / ${S(B).fautes}`,
    `Points gagnés : ${S(A).points} / ${S(B).points}`
  ];
  return { texte: L.join("\n"), stats: stats.join("\n"), chiffres: st };
};
