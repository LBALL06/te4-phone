// TE4 1.1 (11 déc. 2026) — les réseaux s'écrivent dans le chat ; le serveur donne la matière et dit qui écrit, quand.
// La semaine du 3 au 6 juin l'a montré : le fil X écrit dans le chat par le narrateur est vivant, les posts de banque du serveur
// étaient propres et vides (dix réponses écrites pour dix mille affichées). Donc, à partir de la 1.1 :
// - plus aucun post ni réponse de banque dans le téléphone (X et Instagram n'y montrent plus que le compte du joueur) ;
// - chaque match fini laisse de la matière (les faits, ce qui fait parler, qui réagit), lue par l'outil reseaux avant un fil ;
// - une file « à écrire » : ce que le narrateur écrit dans le téléphone, à son heure (les DM du jour, la réponse d'un fan,
//   qui répond dans un groupe, un créateur de contenu) ; lireCarnet la donne quand l'heure arrive.
// Les articles d'« À la une » (ATP·WTA Live) restent écrits par le serveur. Rien de la partie n'est écrit ici.
const J = globalThis.__TE4J;

J.MONDE.chat = true;
J.FILE = { max: 14, garde: 7 };

// ---------- la file « à écrire » ----------
J.fileAjouter = function (E, item) { E.file = E.file || []; if (!E.file.some(x => x.id === item.id)) E.file.push(item); };
J.fileDues = function (E, maint) {
  E.file = (E.file || []).filter(x => x.due > maint - 1440 * J.FILE.garde);
  const dues = E.file.filter(x => x.due <= maint).sort((a, b) => a.due - b.due).slice(0, J.FILE.max), ids = new Set(dues.map(x => x.id));
  E.file = E.file.filter(x => !ids.has(x.id));
  return dues;
};
// la nuit (0 h – 7 h 30, heure de la partie), personne n'écrit : ce qui tomberait la nuit arrive le matin
J.pasLaNuit = (t, r) => { const h = ((t % 1440) + 1440) % 1440; return h < 450 ? t - h + 450 + Math.floor(r.random() * 120) : t; };

// ---------- la matière d'un match fini (à la place des posts) ----------
J.mMatiere = function (ev, ctx, B, E, N, W) {
  const F = J.mFaits(ev, ctx, B, N), s = F.sit, m = F.m, tier = F.tier;
  const ce = [];
  if (s.lucas) ce.push(s.lucasV ? "le joueur gagne" : "le joueur perd");
  if (s.compagne) ce.push(s.compagneV ? "sa compagne gagne" : "sa compagne perd");
  if (s.titre) ce.push("un titre");
  if (s.grosse_surprise) ce.push(`une énorme surprise (${F.rV}e bat ${F.rP}e)`); else if (s.surprise) ce.push(`une surprise (${F.rV}e bat ${F.rP}e)`);
  if (s.remontee) ce.push("une remontée"); if (s.cinq) ce.push("cinq sets"); if (s.long) ce.push(`un match long (${Math.floor(F.duree / 60)} h ${String(F.duree % 60).padStart(2, "0")})`);
  if (s.double_bagel) ce.push("un double 6-0"); else if (s.bagel) ce.push("un 6-0"); if (s.domination) ce.push("une démonstration");
  if (s.abandon) ce.push("un abandon"); if (s.sans_set) ce.push("toujours aucun set perdu dans le tournoi");
  if (s.premier_face) ce.push("leur premier face-à-face"); else if (F.h2hV + F.h2hP > 1) ce.push(`face-à-face ${F.h2hV}-${F.h2hP}`);
  if (s.n1P) ce.push("le n°1 battu");
  const taille = tier === "L" ? (s.titre || s.finale ? "énorme" : "gros") : tier === "E" || tier === "G" ? "gros" : tier === "g" ? "moyen" : "petit";
  const voix = tier === "L" ? "fans français et internationaux, médias FR/UK/ES/US, comptes de stats, humour et mèmes, rageux et parieurs (minoritaires), fans de l'adversaire"
    : tier === "E" ? "ses fans à elle, fans du couple (peu), médias WTA, comptes de stats, ceux qui la défendent ou la critiquent"
    : "fans des deux joueurs, comptes de stats, médias du pays de chacun, un peu d'humour";
  const ligne = `${m.tournoi || ""} ${m.tour}${m.circuit ? " (" + m.circuit + ")" : ""} : ${F.V} bat ${F.P} ${m.score}, fini vers ${J.mHm(ev.fin)}${ce.length ? " — " + ce.join(", ") : ""}.`;
  E.matiere = (E.matiere || []).filter(x => x.cle !== ev.cle);
  E.matiere.push({ cle: ev.cle, quand: ev.fin, tier, taille, ligne, voix, joueurs: [F.V, F.P] });
  // l'article d'« À la une » (ATP·WTA Live) : comme avant
  if ((tier === "L" || tier === "E" || tier === "G" || s.titre) && J.mArticle) try { J.mArticle(ev, F, ctx, B, E, W, J.rnd("article|" + ev.cle)); } catch (e) { /* rien */ }
};
J.mMatiereGarder = function (E, maint) { E.matiere = (E.matiere || []).filter(x => x.quand > maint - 1440 * 3); E.traces = (E.traces || []).filter(x => x.quand > maint - 1440 * 10); };

// ---------- les DM du jour (Instagram, Invitations) : qui écrit et de quoi, d'après la répartition de l'utilisateur ----------
// (sur 200 DM : la nature, puis qui écrit ; « et bien évidemment la nature des DM changerait énormément selon le contexte »)
J.DM_NATURE = [["des encouragements, de l'admiration", 45, "enc"], ["une réaction à son match ou à une story", 30, "match"], ["du flirt, de l'attirance", 22, "flirt"],
  ["une photo, un autographe, un cadeau", 18, "photo"], ["une question sur le tennis", 15, "q"], ["une demande de réponse ou de follow", 12, "follow"],
  ["un message personnel, un témoignage", 10, "perso"], ["de l'humour, un mème, un troll gentil", 10, "humour"], ["une invitation, une demande de places", 9, "invit"],
  ["une critique, une insulte", 8, "critique"], ["une proposition professionnelle", 7, "pro"], ["une question sur sa vie privée", 6, "prive"], ["du spam", 8, "spam"]];
J.DM_QUI = [["un fan de tennis", 75, "fan"], ["un joueur amateur", 40, "amateur"], ["un enfant ou un jeune fan", 25, "jeune"], ["un junior ou un aspirant pro", 12, "junior"],
  ["un troll, un hater ou un parieur", 13, "troll"], ["un pro, une marque ou un créateur de contenu", 7, "pro"], ["un autre sportif", 4, "sportif"], ["un compte de spam", 4, "spam"]];
// qui peut écrire quoi (une critique vient d'un troll ou d'un fan déçu, une proposition d'un pro, le spam d'un compte de spam)
J.DM_ACCORD = { critique: ["troll", "fan"], pro: ["pro", "sportif"], spam: ["spam"], flirt: ["fan", "amateur"], q: ["fan", "amateur", "jeune", "junior"], invit: ["fan", "amateur", "pro", "sportif"], prive: ["fan", "troll"], follow: ["fan", "jeune", "amateur", "junior"] };
J.tirerPoids = (liste, r, poids) => { const p = liste.map(x => x[1] * (poids && poids[x[2]] != null ? poids[x[2]] : 1)), tot = p.reduce((a, b) => a + b, 0); let u = r.random() * tot; for (let i = 0; i < liste.length; i++) { if ((u -= p[i]) < 0) return liste[i]; } return liste[liste.length - 1]; };
J.dmContexte = sit => sit.titre ? { match: 3, enc: 1.5, flirt: 1.2, critique: 0.4 } : sit.victoire ? { match: 2, enc: 1.2 } : sit.defaite ? { critique: 2.5, enc: 1.5, match: 1.5, flirt: 0.6 } : {};
J.dmFile = function (E, cle, quand0, k, sit, r, B, pris, contexte) {
  for (let i = 0; i < k; i++) {
    const nat = J.tirerPoids(J.DM_NATURE, r, J.dmContexte(sit)), acc = J.DM_ACCORD[nat[2]];
    const qui = J.tirerPoids(acc ? J.DM_QUI.filter(q => acc.includes(q[2])) : J.DM_QUI.filter(q => q[2] !== "spam" && q[2] !== "troll"), r);
    const lang = J.mLangueFan(r), pseudo = J.mPseudo(lang, r, B, pris);
    const due = J.pasLaNuit(quand0 + J.mEntre(r, 5, 300), r);
    J.fileAjouter(E, { id: "dm|" + cle + "|" + i, due, quoi: "dm", texte: `Un DM Instagram arrive dans ses demandes (Invitations) : @${pseudo}, ${qui[0]}, écrit en ${({ en: "anglais", fr: "français", es: "espagnol", it: "italien", de: "allemand", ru: "russe" })[lang] || lang} : ${nat[0]}${contexte ? " (" + contexte + ")" : ""}. Écris-le avec ecrireCarnet (msgs, app ig, conv « ${pseudo} », de « ${pseudo} »), dans sa langue, à son ton, jamais générique : il parle de quelque chose de précis.` });
  }
};

// ---------- Instagram et X du joueur, en mode chat ----------
J.mInstagramChat = function (ctx, B, E, N, W, maint) {
  if (!N.lucas) return;
  const H = J.mHoraires(ctx), dep = E.depuis != null ? E.depuis : maint, jour0 = J.mQuand(maint).slice(0, 10), car = ctx.carnet || [];
  E.dm = E.dm || {}; E.rep = E.rep || {};
  const pris = new Set(), quandDe = x => J.mMin(x.date, String(x.heure || "12:00").padStart(5, "0"));
  const cachees = (cle, quand0, cach, r) => W.elements.push({ type: "monde", id: "monde-d-" + J.sha256(cle).slice(0, 16), plateforme: "demandes", sujet: "ig", texte: "+" + J.mEntre(r, cach[0], cach[1]), ...J.mSplit(quand0 + 30) });
  // après chaque match du joueur : le compteur des demandes cachées monte, et quelques DM à écrire (du contexte)
  for (const m of ctx.matchs || []) {
    if (m.a !== N.lucas && m.b !== N.lucas) continue;
    const cle = "dm|m|" + m.id;
    if (E.dm[cle]) continue;
    const h = H[String(m.date) + "|" + J.mPair(m.a, m.b)], fin = h ? h.fin : J.mFinParDefaut(m);
    if (fin > maint) continue;
    E.dm[cle] = String(m.date);
    if (fin <= dep) continue;
    const r = J.rnd(cle), adv = m.a === N.lucas ? m.b : m.a, sit = { victoire: m.vainqueur === N.lucas, titre: m.vainqueur === N.lucas && m.tour === "F", defaite: m.vainqueur !== N.lucas };
    const k = sit.titre ? "titre" : sit.victoire ? "victoire" : "defaite";
    cachees(cle, fin, J.MI.cachees[k], r);
    J.dmFile(E, cle, fin, J.mEntre(r, J.MI.dm[k][0], J.MI.dm[k][1]), sit, r, B, pris, `après son match contre ${adv}, ${m.vainqueur === N.lucas ? "gagné" : "perdu"} ${m.score}`);
  }
  // et un peu chaque jour
  for (let d = J.addDays(jour0, -1); d <= jour0; d = J.addDays(d, 1)) {
    const cle = "dm|j|" + d, midi = J.mMin(d, "12:00");
    if (E.dm[cle] || midi > maint) continue;
    E.dm[cle] = d;
    if (midi + 720 <= dep) continue;
    const r = J.rnd(cle), t0 = J.mMin(d, "09:00") + J.mEntre(r, 0, 600);
    cachees(cle, t0, J.MI.cachees.jour, r);
    J.dmFile(E, cle, t0, J.mEntre(r, J.MI.dm.jour[0], J.MI.dm.jour[1]), {}, r, B, pris, null);
  }
  // il répond à un fan (une conversation Instagram avec quelqu'un qu'il ne suit pas) : le fan répond, il ne s'y attendait pas
  const suivis = new Set(((ctx.proches || []).map(x => x.handle)).concat(Object.values((B && B.divers && B.divers.igJoueurs) || {})).filter(Boolean).map(x => String(x).toLowerCase()));
  const parConv = {};
  for (const x of car.filter(x => x.type === "msgs" && x.app === "ig" && x.date && x.conv && !suivis.has(String(x.conv).replace(/^ig_u_/, "").toLowerCase()))) (parConv[x.conv] = parConv[x.conv] || []).push(x);
  const ignorer = new Set((((ctx.fiches || []).find(f => f.type === "monde-reglages") || {}).data || {}).ignorer || []);
  for (const [conv, ms] of Object.entries(parConv)) for (const msg of ms) {
    if (ignorer.has(conv)) continue;
    const t0 = quandDe(msg);
    if (t0 == null || t0 > maint || E.rep[msg.id]) continue;
    E.rep[msg.id] = msg.date;
    const deja = E.rep["c|" + conv] || 0; E.rep["c|" + conv] = deja + 1;
    if (deja >= 3) continue;
    const r = J.rnd("rep|" + msg.id), pseudo = (ctx.igConvs || {})[conv] || String(conv).replace(/^ig_u_/, ""), x = r.random();
    const capture = deja ? "" : x < 0.6 ? " Une capture, mise en story." : r.random() < 0.75 ? " La capture part sur X, et elle tourne (des milliers de likes) : ça se dira si Lucas ouvre X." : " La capture part sur X ; elle ne va pas loin.";
    J.fileAjouter(E, { id: "rep|" + msg.id, due: t0 + J.mEntre(r, 2, 15), quoi: "fan", texte: `@${pseudo} a reçu sa réponse en DM (« ${String(msg.texte || "").slice(0, 80)} ») : une réponse incrédule, on ne s'y attendait pas (${deja ? "un message" : "un à trois messages"}), dans sa langue.${capture} Écris-le avec ecrireCarnet (msgs, app ig, conv « ${conv} », de « ${pseudo} »).` });
  }
  // ses posts Instagram : les commentaires dessous (son compte, donc dans le téléphone), écrits par le narrateur, plus par la banque
  E.ig = E.ig || {}; E.tw = E.tw || {};
  for (const p of car.filter(x => x.type === "posts" && x.date)) {
    const t0 = quandDe(p);
    if (t0 == null || t0 > maint || E.ig[p.id]) continue;
    E.ig[p.id] = p.date;
    if (t0 < dep - 60) continue;
    const r = J.rnd("ig-com|" + p.id), sit = J.mJourJoueur ? J.mJourJoueur(ctx, N, H, p.date, t0) : {};
    J.fileAjouter(E, { id: "igc|" + p.id, due: t0 + J.mEntre(r, 4, 25), quoi: "commentaires", texte: `Lucas a posté sur Instagram (« ${String(p.cap || p.texte || "").slice(0, 90)} »)${sit.titre ? ", le jour de son titre" : sit.victoire ? ", après sa victoire" : sit.defaite ? ", après sa défaite" : ""} : ${J.mEntre(r, 8, 14)} commentaires dessous, des fans dans leurs langues (beaucoup d'anglais et de français), précis sur le post, parfois un joueur dont il est proche (un emoji ou trois mots), rarement un rageux. Écris-les avec ecrireCarnet (type monde, plateforme ig, reponse_a « me|${p.id} », des pseudos inventés, stats lk), étalés sur l'heure qui suit.` });
  }
  // son compte X anonyme : l'écho d'un petit compte (une réponse, une fois sur quatre)
  for (const tw of car.filter(x => x.type === "tweets" && x.date)) {
    const t0 = quandDe(tw);
    if (t0 == null || t0 > maint || E.tw[tw.id]) continue;
    E.tw[tw.id] = tw.date;
    if (t0 < dep - 60) continue;
    const r = J.rnd("bastos|" + tw.id);
    if (r.random() >= (J.MI ? J.MI.bastos : 0.25)) continue;
    J.fileAjouter(E, { id: "bx|" + tw.id, due: t0 + J.mEntre(r, 3, 90), quoi: "reponse-x", texte: `Sous son tweet anonyme (« ${String(tw.texte || "").slice(0, 90)} ») : une réponse d'un inconnu (un petit compte, 0 à 3 likes), qui ne se doute de rien. Écris-la avec ecrireCarnet (type monde, plateforme x, reponse_a « me|${tw.id} »).` });
  }
  const lim = J.addDays(jour0, -8);
  for (const o of [E.dm, E.ig, E.tw]) for (const k of Object.keys(o)) if (String(o[k]) < lim) delete o[k];
  for (const k of Object.keys(E.rep)) if (!k.startsWith("c|") && String(E.rep[k]) < lim) delete E.rep[k];
};

// ---------- qui répond dans un groupe WhatsApp ----------
// (le Council : seuls l'utilisateur, sa compagne et une joueuse avaient répondu ; « logiquement les gens ont déjà répondu, un peu
// après l'annonce, et moi ou ma compagne n'avons pas eu besoin de répondre, sauf si un joueur relance et pose une question »)
J.GROUPES = {
  famille: { p: 0.6, d: [3, 90], vite: { papa: 0.85, maman: 0.85 } },
  equipe: { p: 0.7, d: [2, 40] },
  council: { p: 0.3, d: [15, 300], question: 0.75 },
  autre: { p: 0.6, d: [5, 120] }
};
J.sortGroupe = g => /council/i.test(g.id + g.nom) ? "council" : /^g_(balls|famille)$/.test(g.id) ? "famille" : ["team", "tournoi", "voyage", "medical", "perf", "medias", "admin", "business"].includes(g.id) ? "equipe" : "autre";
J.SENS = { famille: ["content, chaleureux", "une question", "une blague", "un emoji ou deux", "une nouvelle à lui"], equipe: ["d'accord, il s'en occupe", "une précision", "une question", "une blague", "un emoji"],
  council: ["d'accord", "une question précise", "un avis différent, argumenté", "une disponibilité (une date, un créneau)", "une remarque courte"], autre: ["d'accord", "une question", "un emoji"] };
J.mGroupes = function (ctx, E, N, maint) {
  const groupes = (ctx.groupes || []), contacts = {}; for (const c of ctx.contacts || []) contacts[c.id] = c;
  if (!groupes.length) return;
  E.gr = E.gr || {};
  // la compagne ne répond jamais à la place du joueur dans un groupe : elle a sa propre scène
  const sesNoms = [N.compagne, N.compagneCourt].filter(Boolean).map(J.norm);
  const exclus = new Set([N.compagne].filter(Boolean).map(J.slug).concat(Object.values(contacts).filter(c => sesNoms.includes(J.norm(c.full || "")) || sesNoms.includes(J.norm(c.nom || ""))).map(c => c.id)));
  // un groupe peut avoir été écrit sous son nom (« Grand Slam Player Advisory Council ») plutôt que son id : c'est le même
  const parNom = {}; for (const g of groupes) { parNom[J.norm(g.id)] = g.id; parNom[J.norm(g.nom || "")] = g.id; }
  const idDe = conv => parNom[J.norm(conv || "")] || null;
  const msgs = (ctx.carnet || []).filter(x => x.type === "msgs" && idDe(x.conv)).map(x => Object.assign({ lucas: true }, x, { conv: idDe(x.conv) }))
    .concat((ctx.groupeMsgs || []).filter(x => idDe(x.conv)).map(x => Object.assign({ lucas: false }, x, { conv: idDe(x.conv) })));
  const dep = E.depuis != null ? E.depuis : maint;
  for (const msg of msgs) {
    const t0 = J.mMin(msg.date, String(msg.heure || "12:00").padStart(5, "0"));
    if (t0 == null || t0 > maint || E.gr[msg.id]) continue;
    E.gr[msg.id] = msg.date;
    if (t0 < dep - 60) continue;
    const g = groupes.find(x => x.id === msg.conv), sorte = J.sortGroupe(g), P = J.GROUPES[sorte], r = J.rnd("gr|" + msg.id);
    const question = /\?/.test(String(msg.texte || ""));
    const deja = new Set(msgs.filter(y => y.conv === msg.conv && J.mMin(y.date, String(y.heure || "12:00").padStart(5, "0")) > t0).map(y => y.de));
    const auteur = msg.lucas ? null : msg.de, nA = J.norm(auteur || "");
    const estAuteur = id => auteur && (id === auteur || (contacts[id] && (J.norm(contacts[id].full || "") === nA || J.norm(contacts[id].nom || "") === nA)) || (id === "coord" && /council|coord|secr/i.test(auteur)));
    // une question du secrétariat à tout le groupe (une date, une disponibilité) : presque tout le monde répond, un peu après
    const appel = sorte === "council" && !msg.lucas && /council|coord|secr/i.test(auteur || "") && question;
    // le message de quelqu'un d'autre ne fait répondre que s'il pose une question (récente) ou si c'est un appel du secrétariat
    if (!msg.lucas && !appel && !(question && t0 > maint - 1440)) continue;
    const candidats = (g.membres || []).filter(id => !exclus.has(id) && !estAuteur(id) && !deja.has(id) && !(contacts[id] && (deja.has(contacts[id].full) || deja.has(contacts[id].nom))) && !(id === "coord" && !question));
    let n = 0;
    for (const id of candidats) {
      if (n >= (appel ? 10 : 4)) break;
      const p = appel ? 0.85 : (P.vite && P.vite[id]) || (question && P.question) || P.p;
      if (r.random() >= (msg.lucas || appel ? p : p * 0.7)) continue;
      const c = contacts[id] || { nom: id, full: id }, sens = appel && r.random() < 0.75 ? "une disponibilité (une date, un créneau), ou qu'il ne sait pas encore" : sorte === "council" && !question ? r.choice(["d'accord", "une remarque courte", "un emoji"]) : r.choice(J.SENS[sorte]);
      const due = J.pasLaNuit(t0 + J.mEntre(r, P.d[0], P.d[1]), r);
      J.fileAjouter(E, { id: "gr|" + msg.id + "|" + id, due, quoi: "groupe", texte: `Dans le groupe « ${g.nom} », ${c.full || c.nom} répond au message de ${msg.lucas ? "Lucas" : msg.de} (« ${String(msg.texte || "").slice(0, 70)}${String(msg.texte || "").length > 70 ? "…" : ""} ») : ${sens}, avec sa propre voix (sa langue : ${c.lang === "en" ? "anglais" : "français"}). Si quelqu'un l'a déjà fait dans le récit, rien. Écris-le avec ecrireCarnet (msgs, conv « ${g.id} », de « ${c.nom} »).` });
      n++;
    }
  }
  const lim = J.addDays(J.mQuand(maint).slice(0, 10), -8);
  for (const k of Object.keys(E.gr)) if (String(E.gr[k]) < lim) delete E.gr[k];
};

// ---------- un créateur de contenu (rare) ----------
// (idée née pendant la finale : Squeezie et les autres ; « il y a d'autres créateurs moins connus aussi », ceux qu'il suit)
J.mCreateurs = function (ctx, E, N, maint) {
  const f = (ctx.fiches || []).find(x => x.type === "createurs"), L = ((f && f.data && f.data.liste) || []);
  if (!L.length) return;
  E.cr = E.cr || {};
  const jour = J.mQuand(maint).slice(0, 10), cle = "cr|" + jour;
  if (E.cr[cle] || J.mMin(jour, "13:00") > maint) return;
  E.cr[cle] = jour;
  const r = J.rnd(cle), gros = (E.matiere || []).some(x => x.tier === "L" && x.quand > maint - 2880 && (x.taille === "énorme"));
  if (r.random() >= (gros ? 0.2 : 0.04)) return;
  const recents = new Set(Object.values(E.cr).filter(v => typeof v === "object").map(v => v.nom));
  const pool = L.filter(c => !recents.has(c.nom) && !c.deja), poids = pool.map(c => (c.suivi ? 3 : 1) * (c.grand && !gros ? 0.5 : 1));
  if (!pool.length) return;
  let u = r.random() * poids.reduce((a, b) => a + b, 0), c = pool[0];
  for (let i = 0; i < pool.length; i++) if ((u -= poids[i]) < 0) { c = pool[i]; break; }
  E.cr["c|" + jour] = { nom: c.nom, d: jour };
  const parBusiness = c.grand && r.random() < 0.7;
  J.fileAjouter(E, { id: "cr|" + jour, due: J.mMin(jour, "13:00") + J.mEntre(r, 0, 360), quoi: "createur",
    texte: `${c.nom}${c.domaine ? " (" + c.domaine + ")" : ""}${c.suivi ? ", que Lucas suit sur Instagram," : ""} veut faire quelque chose avec lui (une vidéo, un défi, une interview, un live : à lui de voir ce qui lui ressemble). ${parBusiness ? "La demande passe par sa responsable business (un message ou un mail pro)." : "Un DM Instagram, direct, à son ton."} Rien d'obligatoire : il peut ne jamais répondre.` });
};

// ---------- l'outil reseaux : la matière avant un fil, la trace après ----------
J.outilReseaux = async function (code, args, rpc) {
  const st = await rpc("gpt_ecrire", { code, elements: [] }), etat = st && st.heure_partie;
  if (!etat || !etat.date) throw new Error("l'heure de la partie est inconnue");
  const r = await J.monde(code, rpc, { etat, tout: true });
  if (!r || !r.E) return { texte: "Le monde du serveur n'est pas encore là (la banque n'est pas importée)." };
  const E = r.E, maint = r.maint, ctx = r.ctx || {};
  if (args.action === "trace") {
    const t = { quand: maint, plateforme: args.plateforme || "x", memes: (args.memes || []).slice(0, 8).map(x => String(x).slice(0, 160)), posts: (args.posts || []).slice(0, 8).map(x => String(x).slice(0, 240)), chiffres: String(args.chiffres || "").slice(0, 300) };
    E.traces = (E.traces || []).concat([t]).slice(-30); E.dernierFil = maint;
    await rpc("gpt_monde_ecrire", { code, posts: [], actu: [], elements: [], fiches: [{ id: "monde-etat", type: "monde-etat", titre: "Le monde qui réagit : sa mémoire (ce qui est fait, les phrases sorties)", data: E }] });
    return { texte: `Gardé : ${t.memes.length} mème(s), ${t.posts.length} gros post(s). Le prochain fil part d'ici ; ce qui a tourné peut revenir (une blague qui dure, un compte qui insiste), sans se répéter mot pour mot.` };
  }
  const depuis = args.depuis_hier ? maint - 1440 : (E.dernierFil || maint - 1440);
  const neuf = (E.matiere || []).filter(x => x.quand > depuis).sort((a, b) => a.quand - b.quand);
  const plus = neuf.reduce((m, x) => ["petit", "moyen", "gros", "énorme"].indexOf(x.taille) > ["petit", "moyen", "gros", "énorme"].indexOf(m) ? x.taille : m, "petit");
  const L = [`MATIÈRE DU FIL (${args.plateforme === "ig" ? "Instagram" : "X"}) — depuis ${E.dernierFil ? "le dernier fil (" + J.mQuand(E.dernierFil) + ")" : "les dernières 24 heures"}, à ${J.mQuand(maint)}`];
  if (neuf.length) { L.push("", "CE QUI S'EST PASSÉ :"); for (const x of neuf) L.push(`- ${x.ligne}${x.voix ? " Qui réagit : " + x.voix + "." : ""}`); }
  else L.push("", "Rien de nouveau dans le monde depuis le dernier fil : le fil vit de ce qui tourne encore, des débats, du reste du sport.");
  const j = (ctx.fiches || []).find(f => f.type === "journee" && f.id === "journee-" + etat.date), dc = (j && j.data && j.data.declas) || [];
  if (dc.length) { L.push("", "QUI A PARLÉ (le serveur dit qui, où et de quoi ; les mots, c'est toi, dans l'esprit de sa fiche ; jamais une accusation grave) :"); for (const d of dc) L.push("- " + (d.texte || d)); }
  const cl = J.coteReseaux ? await J.coteReseaux(code, rpc) : [];
  if (cl.length) { L.push("", "SON PAYS (pour doser les voix de son pays dans le fil ; jamais un chiffre) :"); for (const x of cl) L.push(x); }
  const tr = (E.traces || []).filter(t => t.quand > maint - 1440 * 7).slice(-6);
  if (tr.length) { L.push("", "CE QUI TOURNE DÉJÀ (des fils d'avant : ça peut revenir, jamais mot pour mot) :"); for (const t of tr) { if (t.memes.length) L.push(`- ${J.mQuand(t.quand).slice(0, 10)} : ${t.memes.join(" · ")}`); for (const p of t.posts.slice(0, 2)) L.push(`  · ${p}`); } }
  L.push("", `LA TAILLE : ${plus === "énorme" ? "un fil énorme (30 posts et plus, chacun avec ses réponses, des embrouilles qui durent)" : plus === "gros" ? "un gros fil (15 à 25 posts)" : plus === "moyen" ? "un fil moyen (8 à 12 posts)" : "un petit fil (5 à 8 posts : le reste du sport, l'actu, les débats)"}.`);
  L.push("LES RÈGLES (outil regles, « le fil des réseaux », pour le détail) : des voix qui se mélangent et se répondent (fans, haters, parieurs, humour, médias, stats, fans de l'adversaire, ceux qui découvrent) ; de la mauvaise foi, des majuscules, des retournements de veste, des embrouilles ; l'émotion à la hauteur de l'évènement ; des chiffres réalistes (repères : outil regles, « posts réseaux ») ; rien d'avant son heure ; personne ne sait ce qui ne s'est pas vu ; son compte X est anonyme ; jamais le nom du jeu. Après le fil : reseaux, trace (les mèmes et les gros posts qui ont tourné).");
  return { texte: L.join("\n") };
};
