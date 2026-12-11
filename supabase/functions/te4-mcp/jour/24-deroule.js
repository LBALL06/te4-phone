// TE4 1.1 (11 déc. 2026) — le déroulé d'un match dont on ne connaît que le score (l'ATP vient du jeu : seulement le score).
// Avant, le narrateur n'avait le droit de rien inventer (Alcaraz – Fritz, 12-10 au super jeu décisif : on ne savait rien).
// Le serveur tire un déroulé qui colle toujours au score : qui sert, les breaks, qui a servi pour le set et s'est fait reprendre,
// les jeux décisifs, une remontée ; toujours le même pour un match (le tirage part des deux noms et du score).
const J = globalThis.__TE4J;

J.hNum = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h / 4294967296; };
J.rngDeroule = seed => { let t = Math.floor(J.hNum(seed) * 4294967296) >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
// « 7/6(2) 3/6 6/4 », « 6-4, 7-6(8) » : [[jeux du vainqueur, jeux de l'autre, points du perdant du jeu décisif ou null], …] (vu du vainqueur)
J.setsDuScore = function (score) {
  const out = [];
  for (const t of String(score || "").split(/[\s,;]+/)) {
    // « 7-6(5) » (les points du perdant du jeu décisif) ou « 7-6(12-10) » (les deux)
    const z = t.match(/^(\d{1,2})[-/](\d{1,2})(?:\((\d{1,2})(?:-(\d{1,2}))?\))?$/);
    if (!z) { if (t && !/^(ret\.?|ab\.?|abandon|w\.?o\.?|forfait)$/i.test(t)) return null; continue; }
    out.push([+z[1], +z[2], z[3] == null ? null : z[4] != null ? Math.min(+z[3], +z[4]) : +z[3]]);
  }
  return out.length ? out : null;
};
// un set de x jeux à y pour W (W le gagne), le service qui commence ("W" ou "L") : une suite réaliste de jeux (peu de breaks)
J.setRealiste = function (x, y, premier, rnd) {
  const n = x + y - (x === 7 && y === 6 ? 1 : 0), serveurs = [];
  for (let g = 0; g < n; g++) serveurs.push(g % 2 === 0 ? premier : premier === "W" ? "L" : "W");
  const Ws = serveurs.filter(s => s === "W").length, Ls = n - Ws, cibleW = x === 7 && y === 6 ? 6 : x;
  const fini = (w, l) => (w >= 6 && w - l >= 2) || (l >= 6 && l - w >= 2) || w === 7 || l === 7;
  for (let essai = 0; essai < 300; essai++) {
    const u = rnd(), bL = u < 0.6 ? 0 : u < 0.9 ? 1 : 2, bW = bL + cibleW - Ws;
    if (bW < 0 || bW > Ls || bL > Ws) continue;
    const idxW = serveurs.map((s, i) => s === "L" ? i : -1).filter(i => i >= 0), idxL = serveurs.map((s, i) => s === "W" ? i : -1).filter(i => i >= 0);
    const tire = (l, k) => { const c = l.slice(); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return new Set(c.slice(0, k)); };
    const brW = tire(idxW, bW), brL = tire(idxL, bL);
    const seq = serveurs.map((s, i) => s === "W" ? (brL.has(i) ? "L" : "W") : (brW.has(i) ? "W" : "L"));
    let w = 0, l = 0, ok = true;
    for (let i = 0; i < seq.length; i++) { seq[i] === "W" ? w++ : l++; if (i < seq.length - 1 && fini(w, l)) { ok = false; break; } }
    if (!ok) continue;
    if (x === 7 && y === 6 ? !(w === 6 && l === 6) : !(w === x && l === y && seq[seq.length - 1] === "W")) continue;
    return seq.map((r, i) => [r, serveurs[i]]);
  }
  return null;
};
// le déroulé : [{ jeux: [[gagnant, serveur], …], tb: [points du gagnant, du perdant] | null, gagnant }, …] avec les vrais noms
J.derouleScore = function (a, b, vainqueur, score) {
  const sets = J.setsDuScore(score); if (!sets) return null;
  const V = J.slug(vainqueur) === J.slug(b) ? b : a, P = V === a ? b : a;
  const rnd = J.rngDeroule([J.slug(a), J.slug(b)].sort().join("|") + "|" + score);
  let premier = rnd() < 0.5 ? V : P;
  const out = [];
  for (const [g, p, tbp] of sets) {
    const W = g > p ? V : P, L = W === V ? P : V, x = Math.max(g, p), y = Math.min(g, p);
    const super_ = x >= 10 && y >= 8 && x - y === 2 && sets.length >= 2;   // un super jeu décisif écrit comme un set (« 12-10 »)
    if (super_) { out.push({ jeux: [], tb: [x, y], gagnant: W, superTb: true }); continue; }
    const premierSet = premier, seq = J.setRealiste(x, y, premier === W ? "W" : "L", rnd); if (!seq) return null;
    const jeux = seq.map(([r, s]) => [r === "W" ? W : L, s === "W" ? W : L]);
    // le jeu décisif du dernier set possible se joue en 10 points (comme les Grands Chelems depuis 2022) : on le voit au score
    const dixPts = tbp != null && tbp >= 8 && out.length === sets.length - 1;
    const tb = x === 7 && y === 6 ? [tbp != null ? Math.max(dixPts ? 10 : 7, tbp + 2) : 7, tbp != null ? tbp : Math.floor(rnd() * 6)] : null;
    out.push({ jeux, tb, gagnant: W, dixPts });
    // le set suivant commence avec celui qui n'a pas servi le dernier jeu (après un jeu décisif, celui qui ne l'a pas commencé :
    // le jeu décisif est le 13e jeu, servi par celui qui a commencé le set)
    const dernier = tb ? premierSet : jeux[jeux.length - 1][1];
    premier = dernier === V ? P : V;
  }
  return out;
};
// en texte, pour le narrateur : set par set, les breaks (au score où ils tombent), qui a servi pour le set et s'est fait reprendre,
// les jeux décisifs, et ce que le match raconte (une remontée, des balles de match des deux côtés)
J.texteDeroule = function (a, b, vainqueur, score, opts) {
  const D = J.derouleScore(a, b, vainqueur, score); if (!D) return null;
  const court = n => String(n).split(" ").slice(-1)[0], L = [], o = opts || {};
  let sa = 0, sb = 0, mene = [];
  D.forEach((s, k) => {
    if (s.superTb) { L.push(`Set ${k + 1} : super jeu décisif ${s.tb[0]}-${s.tb[1]} pour ${court(s.gagnant)}${s.tb[0] > 10 ? ` (au-delà de 10 : des balles de match des deux côtés)` : ""}.`); (s.gagnant === a ? sa++ : sb++); return; }
    let x = 0, y = 0; const br = [], servi = [];
    for (const [g, sv] of s.jeux) {
      const avant = [x, y];
      g === a ? x++ : y++;
      if (g !== sv) br.push(`${court(g)} (${g === a ? x : y}-${g === a ? y : x})`);
      const js = sv === a ? avant[0] : avant[1], jo = sv === a ? avant[1] : avant[0];
      if (js >= 5 && js > jo && g !== sv) servi.push(`${court(sv)} sert pour ${k === D.length - 1 ? "le match" : "le set"} à ${js}-${jo} et se fait reprendre`);
    }
    const fin = s.tb ? `7-6 pour ${court(s.gagnant)} (jeu décisif ${s.tb[0]}-${s.tb[1]})` : `${Math.max(x, y)}-${Math.min(x, y)} pour ${court(s.gagnant)}`;
    const dernier = k === D.length - 1, serre = s.tb && s.tb[1] >= (s.dixPts ? 9 : 6);
    L.push(`Set ${k + 1} (${fin}) : ${br.length ? "breaks : " + br.join(", ") : "aucun break"}${servi.length ? " ; " + servi.join(" ; ") : ""}${serre ? (dernier ? " ; des balles de match des deux côtés dans le jeu décisif" : " ; des balles de set des deux côtés dans le jeu décisif") : ""}.`);
    s.gagnant === a ? sa++ : sb++;
    mene.push([sa, sb]);
  });
  const V = J.slug(vainqueur) === J.slug(b) ? b : a, P = V === a ? b : a, mV = V === a ? 0 : 1;
  const remonte = mene.some(m => m[1 - mV] - m[mV] >= 2), longue = D.length >= 4 && D.every(s => s.tb || s.superTb || Math.abs(s.jeux.filter(j => j[0] === a).length - s.jeux.filter(j => j[0] === b).length) <= 2);
  const recap = [];
  const egalise = D.length === 5 && mene.length >= 4 && mene[1][1 - mV] === 2 && mene[1][mV] === 0 && mene[3][0] === 2 && mene[3][1] === 2;
  if (remonte) recap.push(`${court(V)} revient de deux sets à rien`);
  else if (egalise) recap.push(`${court(P)} revient de deux sets à rien et arrache un cinquième set`);
  else if (mene.some(m => m[1 - mV] - m[mV] >= 1) && D.length >= 3) recap.push(`${court(V)} a été mené dans le match`);
  if (longue) recap.push("un match serré de bout en bout");
  return (o.titre ? o.titre + "\n" : "") + "(Entre parenthèses, le score du set juste après le break, vu de celui qui breake.)\n" + L.join("\n") + (recap.length ? "\nCe que le match raconte : " + recap.join(" ; ") + "." : "");
};
