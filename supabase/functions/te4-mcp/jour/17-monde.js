// TE4 2.1 — le monde qui réagit tout seul (B) : le moteur.
// À chaque appel du narrateur (lireCarnet, ecrireCarnet, nouvelleJournee), le serveur rattrape ce qui s'est fini depuis l'appel
// d'avant, à l'heure de la partie, et fait réagir le monde : posts X et Instagram avec leurs réponses, tendances, articles,
// Instagram de Lucas. Toujours le même résultat pour le même moment (tirage fixé par l'évènement). Jamais un post avant la fin
// d'un match. Les phrases, les comptes et les noms viennent de la base (fiches monde-banque, monde-comptes, noms) : rien de la
// partie n'est écrit ici. Sans banque importée, le moteur ne fait rien.
const J = globalThis.__TE4J;

J.MONDE = {
  fenetre: 2,                  // jours en arrière qu'on regarde (un match fini hier soir et pas encore traité)
  memoire: 8,                  // jours pendant lesquels une phrase ne ressort pas
  max: { lucas: 60, calme: 25 },  // posts de tennis par jour (X et Instagram, sans les tendances), demande de Lucas (7 déc. 2026)
  parRun: 160                  // garde-fou : posts écrits au plus par appel
};

J.mMin = (date, hm) => J.minutesDe(date, hm);
J.mHm = m => { const x = ((m % 1440) + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, "0") + ":" + String(x % 60).padStart(2, "0"); };
J.mQuand = m => { const d = new Date(m * 60000); return d.toISOString().slice(0, 10) + " " + J.mHm(m); };
J.mPair = (a, b) => [String(a || ""), String(b || "")].sort().join("|");
J.mSlug = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// la durée d'un match d'après son score (même règle que le téléphone : environ 4,6 min par jeu, 4 par jeu décisif, 3 par changement de set)
J.mSets = function (score) {
  const s = String(score || ""), out = [];
  for (const tok of s.split(/[\s,;]+/)) { const m = tok.match(/^(\d+)[-/](\d+)(?:\((\d+)\))?$/); if (m) out.push([+m[1], +m[2], m[3] != null ? +m[3] : null]); }
  return out;
};
J.mDuree = function (score, circ) {
  const sets = J.mSets(score);
  if (!sets.length) return circ === "WTA" ? 100 : 160;
  let jeux = 0, tb = 0;
  for (const [a, b] of sets) { jeux += a + b; if ((a === 7 && b === 6) || (a === 6 && b === 7)) tb++; }
  return Math.round(jeux * 4.6 + tb * 4 + (sets.length - 1) * 3);
};

// les heures de début et de fin des matchs (l'ordre de jeu, puis les résultats WTA du serveur, puis les scores) : port de lvSch
J.mHoraires = function (ctx) {
  const out = {}, res = {}, mt = {};
  for (const f of ctx.fiches || []) if (f.type === "resultats-jour") for (const m of (f.data && f.data.matchs) || []) res[f.data.date + "|" + J.mPair(m.a, m.b)] = m;
  for (const m of ctx.matchs || []) mt[String(m.date) + "|" + J.mPair(m.a, m.b)] = m;
  for (const f of ctx.fiches || []) {
    if (f.type !== "odj" || !f.data) continue;
    const d = f.data.date;
    for (const g of f.data.grille || f.data.site || []) {
      let t = J.mMin(d, g.debut || "11:00");
      const ms = (g.matchs || []).slice(); if (g.nuit) ms.push(Object.assign({ nuit: true }, g.nuit));
      for (const m of ms) {
        const k = d + "|" + J.mPair(m.a, m.b), r = res[k], a = mt[k];
        let deb = Math.max(t, m.pasAvant ? J.mMin(d, m.pasAvant) : 0);
        if (r && r.debut) deb = J.mMin(d, r.debut);
        let fin = r && r.fin ? J.mMin(d, r.fin) : deb + J.mDuree(a ? a.score : r && r.score, m.circuit);
        if (a && a.stats && a.stats.fin) fin = J.mMin(d, a.stats.fin);
        while (fin < deb) fin += 1440;
        out[k] = { deb, fin, court: g.court || null };
        t = fin + 20;
      }
    }
  }
  // les résultats WTA hors ordre de jeu (les autres tournois de la semaine) ont leur heure
  for (const [k, r] of Object.entries(res)) if (!out[k] && r.fin) { const d = k.slice(0, 10); let deb = J.mMin(d, r.debut || "12:00"), fin = J.mMin(d, r.fin); while (fin < deb) fin += 1440; out[k] = { deb, fin, court: r.court || null }; }
  return out;
};
// un match sans heure connue : fini dans l'après-midi de sa date, à une heure fixe tirée de son id
J.mFinParDefaut = function (m) {
  const r = J.rnd("monde-fin|" + m.id);
  return J.mMin(String(m.date), "15:00") + Math.floor(r.random() * 300);
};

J.mNoms = function (ctx) {
  const f = (ctx.fiches || []).find(x => x.id === "noms"), d = (f && f.data) || {};
  return { lucas: d.joueur || null, compagne: d.partenaire || null, compagneCourt: d.partenaireCourt || null, compteX: d.compteX || null };
};

// la banque (phrases, comptes, pseudos) : les fiches monde-banque et monde-comptes, fusionnées
J.mBanque = function (ctx) {
  const fs = (ctx.fiches || []).filter(f => f.type === "monde-banque" || f.type === "monde-comptes");
  if (!fs.length) return null;
  const B = { posts: [], reponses: [], comptes: {}, pays: {}, tours: {}, tournois: {}, pseudos: {}, articles: [], ig: {}, divers: {} };
  for (const f of fs) {
    const d = f.data || {};
    for (const k of ["posts", "reponses", "articles"]) if (Array.isArray(d[k])) B[k].push(...d[k]);
    for (const k of ["comptes", "pays", "tours", "tournois", "pseudos", "ig", "divers"]) if (d[k] && typeof d[k] === "object") Object.assign(B[k], d[k]);
    if (d.articles && !Array.isArray(d.articles)) B.art = d.articles;
    if (Array.isArray(d.igl)) B.igl = (B.igl || []).concat(d.igl);
    if (d.autres && typeof d.autres === "object") B.autres = d.autres;
  }
  B.parAngle = {};
  for (const p of B.posts) (B.parAngle[p.angle] = B.parAngle[p.angle] || []).push(p);
  B.parRole = {};
  for (const r of B.reponses) (B.parRole[r.role] = B.parRole[r.role] || []).push(r);
  return B;
};

// la mémoire : ce qui est fait (évènements), les phrases sorties (pas deux fois dans la semaine)
J.mEtat = function (ctx, date) {
  const f = (ctx.fiches || []).find(x => x.id === "monde-etat");
  const E = Object.assign({ fait: {}, ph: {}, ps: {} }, (f && f.data) || {});
  const lim = J.addDays(date, -J.MONDE.memoire);
  // les phrases des posts : une semaine ; celles des réponses (ids « r… », bien plus nombreuses) : trois jours
  const lim3 = J.addDays(date, -3);
  for (const k of Object.keys(E.ph)) if (E.ph[k] < (k[0] === "r" ? lim3 : lim)) delete E.ph[k];
  for (const k of Object.keys(E.ps)) if (E.ps[k] < lim) delete E.ps[k];
  for (const k of Object.keys(E.art || {})) if (E.art[k] < lim) delete E.art[k];
  const limF = J.addDays(date, -(J.MONDE.fenetre + 3));
  for (const k of Object.keys(E.fait)) if (E.fait[k] < limF) delete E.fait[k];
  return E;
};

// les trous d'une phrase : {V}, {Pn}, {score}… ; un trou inconnu fait écarter la phrase
J.mRemplir = function (t, v) {
  let ok = true;
  const s = String(t || "").replace(/\{([a-zA-Z0-9_]+)\}/g, (_, k) => { const x = v[k]; if (x == null || x === "") { ok = false; return ""; } return String(x); });
  return ok ? s.replace(/\s+([,.!?])/g, "$1").replace(/\s{2,}/g, " ").trim() : null;
};
// une phrase de la banque qui convient (angle ou rôle, langue, situation) et n'est pas sortie cette semaine
J.mChoisir = function (liste, r, filtre, E, date, v, exclus, opts) {
  // une phrase courte et banale (« Let's goooo 🔥 », marquée g dans la banque) peut revenir ; une phrase qui se remarque, non
  const ok = (liste || []).filter(p => filtre(p) && (p.g || !E.ph[p.id]) && !(exclus && exclus.has(p.id)));
  const pool = ok.length ? ok : opts && opts.strict ? [] : (liste || []).filter(p => filtre(p) && !(exclus && exclus.has(p.id)));
  for (let essai = 0; essai < 6 && pool.length; essai++) {
    const p = pool[r.randbelow(pool.length)], txt = J.mRemplir(p.t, v);
    if (txt) { E.ph[p.id] = date; if (exclus) exclus.add(p.id); return { p, txt }; }
  }
  return null;
};
// une phrase convient à la situation si toutes ses conditions sont vraies (« si » : situations exigées ; « sauf » : interdites)
J.mCond = (p, sit) => (!p.si || p.si.every(s => sit[s])) && (!p.sauf || !p.sauf.some(s => sit[s]));

J.monde = async function (code, rpc, opts) {
  opts = opts || {};
  const etat0 = opts.etat && typeof opts.etat === "object" ? opts.etat : null;
  const date = (etat0 && etat0.date) || opts.date;
  if (!date) return null;
  const ctx = await rpc("gpt_monde_contexte", { code, du: J.addDays(date, -J.MONDE.fenetre), au: date });
  const etat = etat0 || ctx.etat || {};
  const maint = J.mMin(etat.date || date, etat.heure || "12:00");
  if (maint == null) return null;
  const B = J.mBanque(ctx);
  if (!B) return null;
  const E = J.mEtat(ctx, etat.date || date), N = J.mNoms(ctx);
  // la première fois : le monde part de maintenant (ce qui s'est fini avant a déjà eu ses posts, écrits à la main ou par le narrateur)
  let change = false;
  if (E.depuis == null) { E.depuis = maint; change = true; }
  const W = { posts: [], actu: [], elements: [], resume: [], jour: etat.date || date };
  const evts = J.mEvenements(ctx, maint, E, N);
  const chat = !!J.MONDE.chat;   // 1.1 : les réseaux s'écrivent dans le chat (25-chat.js) : de la matière, plus de posts de banque
  for (const ev of evts) {
    if (W.posts.length >= J.MONDE.parRun) break;
    try { if (chat) J.mMatiere(ev, ctx, B, E, N, W); else J.mMatch(ev, ctx, B, E, N, W); } catch (e) { W.resume.push("(un évènement n'a pas pu être traité : " + String(e && e.message || e).slice(0, 80) + ")"); }
    E.fait[ev.cle] = ev.date;
  }
  if (chat) {
    try { J.mInstagramChat(ctx, B, E, N, W, maint); } catch (e) { /* rien : la prochaine fois */ }
    try { J.mGroupes(ctx, E, N, maint); } catch (e) { /* rien */ }
    try { J.mCreateurs(ctx, E, N, maint); } catch (e) { /* rien */ }
    // l'ordre de jeu publié, le classement du lundi : ce que le compte officiel aurait posté devient de la matière
    if (J.mAutres) try { const avant = W.posts.length; J.mAutres(ctx, B, E, N, W, maint); for (const p of W.posts.splice(avant)) { E.matiere = E.matiere || []; E.matiere.push({ cle: "autre|" + p.id, quand: J.mMin(p.quand.slice(0, 10), p.quand.slice(11, 16)), tier: "o", taille: "petit", ligne: `${p.nom} (@${p.compte}) : ${p.texte}`.replace(/\s+/g, " ").slice(0, 300) }); } } catch (e) { /* rien */ }
    W.posts = [];
    J.mMatiereGarder(E, maint);
    change = true;
  } else {
    if (J.mInstagram) try { J.mInstagram(ctx, B, E, N, W, maint); } catch (e) { /* rien : Instagram attendra l'appel suivant */ }
    if (J.mAutres) try { J.mAutres(ctx, B, E, N, W, maint); } catch (e) { /* rien */ }
  }
  if (E._tus) { change = true; delete E._tus; }
  // 1.1 : ce qui est à écrire maintenant (la file), seulement à la lecture du narrateur
  const dues = chat && opts.lire ? J.fileDues(E, maint) : [];
  // ce que le narrateur doit savoir : gardé jusqu'à sa prochaine lecture (lireCarnet), même si le monde a tourné pendant ecrireCarnet
  let aDire = null;
  if (opts.lire) { aDire = (E.aDire || []).concat(W.resume); if ((E.aDire || []).length) change = true; E.aDire = []; }
  else if (W.resume.length) E.aDire = (E.aDire || []).concat(W.resume).slice(-25);
  if (!W.posts.length && !W.actu.length && !W.elements.length && !evts.length && !change) return opts.lire || opts.tout ? { resume: aDire || [], dues, E, ctx, maint } : null;
  const r = await rpc("gpt_monde_ecrire", { code, posts: W.posts, actu: W.actu, elements: W.elements,
    fiches: [{ id: "monde-etat", type: "monde-etat", titre: "Le monde qui réagit : sa mémoire (ce qui est fait, les phrases sorties)", data: E }] });
  return { ecrits: r, resume: opts.lire ? aDire : W.resume, dues, E, maint, ctx };
};

// les matchs finis, pas encore traités, dans l'ordre où ils ont fini
J.mEvenements = function (ctx, maint, E, N) {
  const H = J.mHoraires(ctx), out = [];
  for (const m of ctx.matchs || []) {
    const cle = "m|" + m.id;
    if (E.fait[cle] || !m.vainqueur || !m.score) continue;
    const h = H[String(m.date) + "|" + J.mPair(m.a, m.b)];
    const fin = h ? h.fin : J.mFinParDefaut(m);
    if (fin > maint) continue;
    if (E.depuis != null && fin <= E.depuis) { E.fait[cle] = String(m.date); E._tus = (E._tus || 0) + 1; continue; }
    out.push({ cle, date: String(m.date), fin, deb: h ? h.deb : fin - J.mDuree(m.score, m.circuit), court: h && h.court, m });
  }
  return out.sort((a, b) => a.fin - b.fin);
};

// l'appel depuis les outils : jamais bloquant ; ce que le narrateur doit savoir (ce que le monde a déjà posté)
J.mondeSur = async function (code, rpc, etat, lire) {
  if (!etat || !etat.date) return null;
  const r = await J.monde(code, rpc, { etat, lire: !!lire });
  if (J.MONDE.chat) {
    // 1.1 : ce qui est à écrire maintenant dans le téléphone (DM, réponses, groupes), et ce qu'il y a de nouveau pour un fil
    if (!r || !lire) return null;
    const out = {};
    if ((r.dues || []).length) out.a_ecrire = { elements: r.dues.map(x => `${J.mQuand(x.due).slice(0, 10) === J.mQuand(r.maint).slice(0, 10) ? "" : "le " + J.dateLongue(J.mQuand(x.due).slice(0, 10)) + " à "}${J.mHm(x.due)} — ${x.texte}`), consigne: "À écrire maintenant dans son téléphone, avec ecrireCarnet, chacun à son heure (jamais après heure_partie) : le serveur a décidé qui écrit, quand et de quoi ; toi, les mots. Une ligne de notification dans le récit, au plus, quand ça compte." };
    const E = r.E || {}, depuis = E.dernierFil || 0, neuf = (E.matiere || []).filter(x => x.quand > depuis);
    if (neuf.length) out.monde = `${neuf.length} chose${neuf.length > 1 ? "s" : ""} de nouveau dans le monde depuis le dernier fil (${neuf.slice(-3).map(x => x.ligne.split(" — ")[0]).join(" ; ")}). Si Lucas ouvre X ou Instagram : outil reseaux, matiere, avant d'écrire le fil dans le chat.`;
    if (r.resume && r.resume.length) out.serveur = r.resume;
    return Object.keys(out).length ? out : null;
  }
  if (!r || !r.resume || !r.resume.length) return null;
  return { deja_poste: r.resume, consigne: "Le monde a déjà posté ça dans mon téléphone (posts, réponses, tendances, à leur heure) : ne le réécris pas. Tu n'écris que ce qu'il ne peut pas savoir : ce qui se dit ou se passe dans le récit." };
};
