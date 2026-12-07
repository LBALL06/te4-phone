// TE4 2.1 — le monde qui réagit (B7-B8) : Instagram du joueur et son compte X anonyme.
// B7 : les commentaires sous ses posts (des fans ; parfois un joueur dont il est proche, un emoji ou trois mots), de nouvelles
// demandes en DM après ses matchs et un peu chaque jour (le compteur des demandes cachées monte). Les likes sont calculés par
// le téléphone.
// B8 : quand il répond à un fan, le fan répond (il ne s'y attend pas) ; il fait une capture presque toujours ; une fois sur
// trois environ elle tourne sur X ; un média la reprend rarement, seulement si le message dit quelque chose. Les tweets du compte
// anonyme ont l'écho d'un petit compte (parfois une réponse). Tout va dans le carnet (déjà lu pour le narrateur) ou base_posts.
const J = globalThis.__TE4J;

J.MI = {
  com: [8, 14], proche: 0.35, rageux: 0.05,
  dm: { victoire: [3, 5], titre: [6, 8], defaite: [2, 3], jour: [1, 2] },
  cachees: { victoire: [3000, 12000], titre: [20000, 60000], defaite: [1500, 5000], jour: [200, 1500] },
  langues: [["en", 0.4], ["fr", 0.35], ["es", 0.08], ["it", 0.07], ["de", 0.05], ["ru", 0.05]],
  capture: { x: 0.4, tourne: 0.75, media: 0.04 },   // sur 100 réponses : ~40 sur X, ~30 qui tournent, 3 à 5 reprises par un média
  bastos: 0.25
};

J.mLangueFan = r => { let x = r.random(); for (const [l, p] of J.MI.langues) { if (x < p) return l; x -= p; } return "en"; };
J.mLangueTexte = t => /[éèàùçê]|\b(je|tu|merci|le|la|les|et|pour|pas|c'est|ça)\b/i.test(String(t || "")) ? "fr" : /\b(gracias|hola|que|muy)\b/i.test(String(t || "")) ? "es" : "en";
J.mSplit = q => { const d = J.mQuand(q); return { date: d.slice(0, 10), heure: d.slice(11) }; };

// ce qui s'est passé pour le joueur ce jour-là, à cette minute : victoire, titre, défaite, ou jour calme
J.mJourJoueur = function (ctx, N, H, date, minute) {
  const s = { calme: true };
  for (const m of ctx.matchs || []) {
    if (String(m.date) !== date || (m.a !== N.lucas && m.b !== N.lucas)) continue;
    const h = H[date + "|" + J.mPair(m.a, m.b)], fin = h ? h.fin : J.mFinParDefaut(m);
    if (fin > minute) continue;
    s.calme = false;
    if (m.vainqueur === N.lucas) { s.victoire = true; if (m.tour === "F") s.titre = true; } else s.defaite = true;
  }
  return s;
};

J.mInstagram = function (ctx, B, E, N, W, maint) {
  const L = (B.igl || []);
  if (!L.length || !N.lucas) return;
  const par = {}; for (const x of L) (par[x.role] = par[x.role] || []).push(x);
  const H = J.mHoraires(ctx), dep = E.depuis != null ? E.depuis : maint;
  E.ig = E.ig || {}; E.dm = E.dm || {}; E.rep = E.rep || {}; E.tw = E.tw || {}; E.conv = E.conv || {};
  const vals = Object.assign({}, { L: N.lucas, Ln: J.mCourt(N.lucas, "", B), Lp: String(N.lucas).split(/\s+/)[0], C: N.compagne, Cn: N.compagne ? J.mCourt(N.compagne, "", B) : null, Cp: N.compagneCourt });
  const jour0 = J.mQuand(maint).slice(0, 10);
  const phrase = (role, lang, sit, r, ex) => J.mChoisir(par[role], r, q => q.lang === lang && J.mCond(q, sit), E, jour0, vals, ex) || J.mChoisir(par[role], r, q => q.lang === "en" && J.mCond(q, sit), E, jour0, vals, ex);
  const pris = new Set(), car = ctx.carnet || [];
  const quandDe = x => J.mMin(x.date, String(x.heure || "12:00").padStart(5, "0"));
  let nCom = 0, nDm = 0, dmMin = null;

  // B7 — les commentaires sous ses posts Instagram
  for (const p of car.filter(x => x.type === "posts" && x.date)) {
    const t0 = quandDe(p);
    if (t0 == null || t0 > maint || E.ig[p.id]) continue;
    E.ig[p.id] = p.date;
    if (t0 < dep - 60) continue;                       // un vieux post (avant le lancement du monde) : rien
    const r = J.rnd("ig-com|" + p.id), sit = J.mJourJoueur(ctx, N, H, p.date, t0), ex = new Set();
    const n = J.mEntre(r, J.MI.com[0], J.MI.com[1]);
    const igJ = (B.divers && B.divers.igJoueurs) || {};
    const proches = (ctx.proches || []).map(x => Object.assign({}, x, { handle: x.handle || igJ[x.nom] || null })).filter(x => x.handle);
    const coms = [];
    for (let i = 0; i < n; i++) {
      const role = i === 0 && proches.length && r.random() < J.MI.proche ? "com_joueur" : r.random() < J.MI.rageux ? "com_rageux" : "com_fan";
      const lang = role === "com_joueur" ? "en" : J.mLangueFan(r);   // entre joueurs : un emoji ou trois mots d'anglais
      const c = phrase(role, lang, sit, r, ex);
      if (!c) continue;
      const qui = role === "com_joueur" ? r.choice(proches) : null;
      const pseudo = qui ? qui.handle : J.mPseudo(lang, r, B, pris);
      const delai = Math.round(-Math.log(1 - r.random() * 0.98) * 70);   // la plupart dans la première heure
      coms.push({ type: "monde", id: "monde-c-" + J.sha256(p.id + "|" + i).slice(0, 16), plateforme: "ig", compte: pseudo, nom: qui ? qui.nom : pseudo, verifie: !!qui,
        texte: J.mVariantes(c.txt, r), reponse_a: "me|" + p.id, stats: { lk: qui ? J.mEntre(r, 2000, 30000) : J.mEntre(r, 0, 900) }, ...J.mSplit(t0 + 1 + delai) });
    }
    W.elements.push(...coms); nCom += coms.length;
  }

  // B7 — les demandes en DM : après chaque match du joueur, et un peu chaque jour
  const dmDe = (cle, quand0, sit, k, cach, r) => {
    for (let i = 0; i < k; i++) {
      const lang = J.mLangueFan(r), c = phrase("dm_fan", lang, sit, r, null);
      if (!c) continue;
      const pseudo = J.mPseudo(lang, r, B, pris), conv = "ig_u_" + pseudo;
      E.conv[conv] = { lang, cle, d: J.mQuand(quand0).slice(0, 10) };
      const q = quand0 + J.mEntre(r, 5, 240);
      W.elements.push({ type: "msgs", id: "monde-dm-" + J.sha256(cle + "|" + i).slice(0, 16), conv, app: "ig", de: pseudo, texte: J.mVariantes(c.txt, r), ...J.mSplit(q) });
      nDm++; dmMin = dmMin == null ? q : Math.min(dmMin, q);
    }
    W.elements.push({ type: "monde", id: "monde-d-" + J.sha256(cle).slice(0, 16), plateforme: "demandes", sujet: "ig", texte: "+" + J.mEntre(r, cach[0], cach[1]), ...J.mSplit(quand0 + 30) });
  };
  for (const m of ctx.matchs || []) {
    if (m.a !== N.lucas && m.b !== N.lucas) continue;
    const cle = "dm|m|" + m.id;
    if (E.dm[cle]) continue;
    const h = H[String(m.date) + "|" + J.mPair(m.a, m.b)], fin = h ? h.fin : J.mFinParDefaut(m);
    if (fin > maint) continue;
    E.dm[cle] = String(m.date);
    if (fin <= dep) continue;
    const r = J.rnd(cle), sit = { victoire: m.vainqueur === N.lucas, titre: m.vainqueur === N.lucas && m.tour === "F", defaite: m.vainqueur !== N.lucas };
    const k = sit.titre ? "titre" : sit.victoire ? "victoire" : "defaite";
    dmDe(cle, fin, sit, J.mEntre(r, J.MI.dm[k][0], J.MI.dm[k][1]), J.MI.cachees[k], r);
  }
  for (let d = J.addDays(jour0, -1); d <= jour0; d = J.addDays(d, 1)) {
    const cle = "dm|j|" + d, midi = J.mMin(d, "12:00");
    if (E.dm[cle] || midi > maint) continue;
    E.dm[cle] = d;
    if (midi + 720 <= dep) continue;
    const r = J.rnd(cle);
    dmDe(cle, J.mMin(d, "09:00") + J.mEntre(r, 0, 600), { calme: true }, J.mEntre(r, J.MI.dm.jour[0], J.MI.dm.jour[1]), J.MI.cachees.jour, r);
  }

  // B8 — il répond à un fan : la réponse du fan, la capture, parfois elle tourne, rarement un média
  const parConv = {};
  for (const x of car.filter(x => x.type === "msgs" && x.app === "ig" && String(x.conv || "").startsWith("ig_u_") && x.date)) (parConv[x.conv] = parConv[x.conv] || []).push(x);
  for (const [conv, ms] of Object.entries(parConv)) {
    for (const msg of ms) {
      const t0 = quandDe(msg);
      if (t0 == null || t0 > maint || E.rep[msg.id]) continue;
      E.rep[msg.id] = msg.date;
      const deja = E.rep["c|" + conv] || 0;
      if (deja >= 3) continue;
      E.rep["c|" + conv] = deja + 1;
      const info = E.conv[conv] || {}, lang = info.lang || J.mLangueTexte(msg.texte), pseudo = conv.slice(5);
      const r = J.rnd("rep|" + msg.id), ex = new Set();
      const nb = deja ? 1 : J.mEntre(r, 1, 3);
      let t = t0 + J.mEntre(r, 2, 15);
      for (let i = 0; i < nb; i++) {
        const c = phrase("dm_merci", lang, {}, r, ex);
        if (!c) break;
        W.elements.push({ type: "msgs", id: "monde-mr-" + J.sha256(msg.id + "|" + i).slice(0, 16), conv, app: "ig", de: pseudo, texte: J.mVariantes(c.txt, r), ...J.mSplit(t) });
        t += J.mEntre(r, 0, 2);
      }
      if (deja) continue;
      // la capture : sur X environ 4 fois sur 10 ; elle tourne 3 fois sur 4 quand elle y est ; un média, rarement
      if (r.random() >= J.MI.capture.x) { W.resume.push(`@${pseudo} a reçu ta réponse en DM : il t'a répondu et a mis la capture en story`); continue; }
      const tourne = r.random() < J.MI.capture.tourne, cX = phrase("cap_x", lang, {}, r, ex);
      if (!cX) continue;
      const lk = tourne ? J.mEntre(r, 4000, 90000) : J.mEntre(r, 40, 900), quand = t + J.mEntre(r, 3, 25);
      const reps = [];
      const nr = tourne ? J.mEntre(r, 6, 12) : J.mEntre(r, 1, 4);
      for (let i = 0; i < nr; i++) {
        const lr = r.random() < 0.6 ? lang : "en", c = phrase("cap_rep", lr, {}, r, ex);
        if (c) reps.push([J.mPseudo(lr, r, B, pris), J.mVariantes(c.txt, r), Math.round(lk * (0.002 + r.random() * 0.03)), 0]);
      }
      W.posts.push({ id: "cap-" + J.sha256(msg.id).slice(0, 14), plateforme: "x", quand: J.mQuand(quand), compte: pseudo.slice(0, 15), nom: pseudo, verifie: false, sujet: "tennis", type: "reaction",
        texte: J.mVariantes(cX.txt, r) + " 📸", media: null, image: null, stats: { lk, rt: Math.round(lk * 0.15), rep: Math.round(lk * 0.05), vues: Math.round(lk * (tourne ? 40 : 25)) }, reponses: reps, tags: ["capture", "monde:" + conv] });
      let suite = tourne ? ` (elle tourne : ${lk.toLocaleString("fr-FR")} likes)` : "";
      const notable = String(msg.texte || "").length > 60;
      if (tourne && r.random() < J.MI.capture.media * (notable ? 2 : 0.5)) {
        const lm = r.choice(["en", "fr", "es", "it"]), cm = phrase("cap_media", lm, {}, r, ex), med = ((B.comptes || {}).media || {})[lm] || [];
        if (cm && med.length) {
          const mc = r.choice(med);
          W.posts.push({ id: "capm-" + J.sha256(msg.id).slice(0, 14), plateforme: "x", quand: J.mQuand(quand + J.mEntre(r, 90, 300)), compte: mc.compte, nom: mc.nom, verifie: !!mc.verifie, sujet: "tennis", type: "actu",
            texte: J.mVariantes(cm.txt, r), media: null, image: null, stats: J.mStats(mc.taille, { tier: "g" }, "x", r, "media"), reponses: [], tags: ["capture-media"] });
          suite += ", reprise par " + mc.nom;
        }
      }
      W.resume.push(`@${pseudo} a reçu ta réponse en DM : il t'a répondu et a posté la capture sur X${suite}`);
    }
  }

  // B8 — le compte X anonyme : l'écho d'un petit compte (parfois une réponse)
  for (const tw of car.filter(x => x.type === "tweets" && x.date)) {
    const t0 = quandDe(tw);
    if (t0 == null || t0 > maint || E.tw[tw.id]) continue;
    E.tw[tw.id] = tw.date;
    if (t0 < dep - 60) continue;
    const r = J.rnd("bastos|" + tw.id);
    if (r.random() >= J.MI.bastos) continue;
    const lang = J.mLangueTexte(tw.texte), c = phrase("bastos_rep", lang, {}, r, null);
    if (!c) continue;
    const pseudo = J.mPseudo(lang, r, B, pris);
    W.elements.push({ type: "monde", id: "monde-b-" + J.sha256(tw.id).slice(0, 16), plateforme: "x", compte: pseudo, nom: pseudo, texte: J.mVariantes(c.txt, r), reponse_a: "me|" + tw.id, stats: { lk: J.mEntre(r, 0, 3) }, ...J.mSplit(t0 + J.mEntre(r, 3, 90)) });
  }

  if (nCom) W.resume.push(`${nCom} ${nCom > 1 ? "commentaires" : "commentaire"} sous tes posts Instagram`);
  if (nDm) W.resume.push(`${nDm} ${nDm > 1 ? "nouvelles demandes" : "nouvelle demande"} en DM Instagram (Invitations), à partir de ${J.mHm(dmMin)}`);
  // la mémoire : une semaine
  const lim = J.addDays(jour0, -8);
  for (const o of [E.ig, E.dm, E.tw]) for (const k of Object.keys(o)) if (String(o[k]) < lim) delete o[k];
  for (const k of Object.keys(E.rep)) if (!k.startsWith("c|") && String(E.rep[k]) < lim) delete E.rep[k];
  for (const k of Object.keys(E.conv)) if (String(E.conv[k].d || "") < lim) delete E.conv[k];
};
