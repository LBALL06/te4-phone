// TE4 2.0 — étape 8 : les relations. Deux jauges par joueur ou joueuse (0 à 100, 50 = neutre) :
// « toi » (ce que le joueur pense de la personne : lui seul et le narrateur le bougent, d'après ce qu'il dit et fait)
// et « lui / elle » (ce que la personne pense de lui). Des petits pas, toujours avec une raison ; le temps use les amitiés et les tensions ;
// une note « Relations » dans le téléphone dit tout, et l'utilisateur peut y changer ses chiffres. En plus, une couche légère :
// les liens marquants entre deux autres joueurs (un chiffre, un mot, le pourquoi), pour le monde et le narrateur.
const J = globalThis.__TE4J;

J.REL = { pasMax: 5, jourMax: 8, derive: { jours: 90, haut: 60, bas: 45 }, defaut: { ATP: 55, WTA: 52 }, moments: 10, toiDepart: 55, prive: 45 };
// le chiffre « lui / elle » d'une relation qui naît (un nouveau du top 100, une première vraie conversation) : bonne réputation, même génération,
// des écarts modérés ; la nationalité (Français, francophones) et un peu de hasard (le même à chaque calcul). « toi » part toujours de 55.
J.FRANCOPHONES = ["Belgique", "Suisse", "Canada", "Luxembourg", "Monaco"];
J.luiDepart = function (nom, circuit, pays) {
  let v = circuit === "WTA" ? 57 : 58;
  if (pays === "France") v += 6; else if (J.FRANCOPHONES.includes(pays)) v += 2;
  v += (parseInt(J.sha256("TE4-LUI|" + String(nom).replace(/\u00a0/g, " ")).slice(0, 8), 16) % 11) - 5;
  return Math.max(48, Math.min(78, v));
};
J.PALIERS = [[90, "inséparables"], [75, "amis"], [60, "bonne entente"], [45, "cordial"], [30, "distant"], [15, "tendu"], [0, "ennemis"]];
J.palier = v => v == null ? "à remplir" : (J.PALIERS.find(([s]) => v >= s) || J.PALIERS[J.PALIERS.length - 1])[1];
J.borne = v => Math.max(0, Math.min(100, Math.round(v)));
// « 30 mai » (l'année seulement si ce n'est pas celle de la partie)
J.dateCourte = (d, annee) => { if (!d) return ""; const x = new Date(d + "T12:00:00Z"); return `${x.getUTCDate() === 1 ? "1er" : x.getUTCDate()} ${J.MOIS[x.getUTCMonth()]}${annee && x.getUTCFullYear() !== +annee ? " " + x.getUTCFullYear() : ""}`; };

// les relations de la base, par nom (prénom + nom de famille : « Dominic Stephan Stricker » = « Dominic Stricker »)
J.relationsDe = function (fiches) {
  const parCle = new Map(), autres = [];
  for (const f of fiches || []) {
    if (f.type === "relation" && f.data && f.data.nom) parCle.set(J.cleNom(f.data.nom), { id: f.id, data: Object.assign({ moments: [] }, f.data) });
    if (f.type === "relation-autres" && f.data && f.data.a && f.data.b) autres.push({ id: f.id, data: Object.assign({ moments: [] }, f.data) });
  }
  return { parCle, autres, note: (fiches.find(f => f.type === "relations-note") || {}).data || {} };
};
J.idRelation = nom => "rel-" + J.slug(nom);
J.idAutres = (a, b) => "relx-" + [J.slug(a), J.slug(b)].sort().join("--");
J.ficheRelation = r => ({ id: r.id, type: "relation", titre: `Relation — ${r.data.nom}`, data: r.data });
J.ficheAutres = r => ({ id: r.id, type: "relation-autres", titre: `Entre ${r.data.a} et ${r.data.b}`, data: r.data });

// un moment : de petits pas, plafonnés par moment et par jour, et toujours une raison
J.noterRelation = function (r, dToi, dLui, pourquoi, date, par) {
  const d = r.data, P = J.REL;
  const memeJour = (d.moments || []).filter(m => m.date === date);
  const dejaToi = memeJour.reduce((s, m) => s + (m.toi || 0), 0), dejaLui = memeJour.reduce((s, m) => s + (m.lui || 0), 0);
  const cap = (x, deja) => { x = Math.max(-P.pasMax, Math.min(P.pasMax, Math.round(+x || 0))); return Math.max(-P.jourMax - deja, Math.min(P.jourMax - deja, x)); };
  let t = d.toi == null ? 0 : cap(dToi, dejaToi), l = cap(dLui, dejaLui);
  if (d.toi == null && dToi) { d.toi = J.borne(50 + Math.max(-P.pasMax, Math.min(P.pasMax, +dToi))); t = d.toi - 50; }
  else if (d.toi != null) d.toi = J.borne(d.toi + t);
  d.lui = J.borne((d.lui == null ? 50 : d.lui) + l);
  d.moments = [{ date, toi: t || 0, lui: l || 0, pourquoi: String(pourquoi || "").slice(0, 200), par: par || "récit" }].concat(d.moments || []).slice(0, P.moments);
  if (par === "récit" || par === "match") d.derniere = date;
  return { toi: t, lui: l };
};
J.nouvelleRelation = function (nom, circuit, date, lui, toi, pourquoi) {
  return { id: J.idRelation(nom), data: { nom, circuit: circuit || null, toi: toi == null ? null : J.borne(toi), lui: J.borne(lui == null ? 50 : lui),
    moments: [{ date, toi: 0, lui: 0, pourquoi: pourquoi || "première vraie conversation", par: "début" }], derniere: null, depuis: date } };
};

// le temps qui passe (une fois par mois) : sans vraie rencontre depuis 3 mois, une amitié perd 1 point (jamais sous 60),
// une tension remonte de 1 point (jamais au-dessus de 45)
J.deriveRelations = function (R, date) {
  const mois = date.slice(0, 7), D = J.REL.derive, changees = [];
  if (R.note.derive === mois) return changees;
  for (const r of R.parCle.values()) {
    const d = r.data, depuis = d.derniere || d.depuis;
    if (!depuis || J.joursEntre(depuis, date) < D.jours) continue;
    const pas = v => v == null ? 0 : v > D.haut ? -1 : v < D.bas ? 1 : 0;
    const t = pas(d.toi), l = pas(d.lui);
    if (!t && !l) continue;
    J.noterRelation(r, t, l, "le temps (pas vus depuis plus de trois mois)", date, "temps");
    changees.push(r);
  }
  for (const r of R.autres) {
    const d = r.data, depuis = d.derniere || d.depuis;
    if (!depuis || J.joursEntre(depuis, date) < D.jours) continue;
    const p = d.valeur > D.haut ? -1 : d.valeur < D.bas ? 1 : 0;
    if (p) { d.valeur = J.borne(d.valeur + p); d.moments = [{ date, ecart: p, pourquoi: "le temps", par: "temps" }].concat(d.moments || []).slice(0, J.REL.moments); changees.push(r); }
  }
  R.note.derive = mois;
  return changees;
};

// les nouveaux du top 100 (le jour où le classement arrive) : leur ligne, « toi » à 55 et « lui / elle » calculé ; l'utilisateur change son chiffre dans la note s'il veut
J.nouveauxTop100 = function (R, classement, circuit, date, exclus, paysDe) {
  const out = [];
  for (const l of (classement || []).filter(l => l.rang <= 100)) {
    const k = J.cleNom(l.nom);
    if (R.parCle.has(k) || (exclus || []).some(n => J.cleNom(n) === k)) continue;
    const nom = String(l.nom).replace(/\u00a0/g, " ");
    const r = J.nouvelleRelation(nom, circuit, date, J.luiDepart(nom, circuit, l.pays || (paysDe ? paysDe(nom) : null)), J.REL.toiDepart, "entrée dans le top 100 : ton chiffre part de 55, le sien est calculé (nationalité, un peu de hasard)");
    R.parCle.set(k, r); out.push({ r, rang: l.rang });
  }
  return out;
};

// la note « Relations » du téléphone : une ligne par personne, dans l'ordre des classements, puis les autres
J.ligneRelation = (d, rang, circuit, annee) => `${d.nom}${rang ? ` (${rang}e)` : ""} — toi : ${d.toi == null ? "__" : d.toi} · ${circuit === "WTA" ? "elle" : "lui"} : ${d.lui} (${J.palier(d.lui)})${d.derniere ? " · dernière fois : " + J.dateCourte(d.derniere, annee) : ""}`;
J.texteNoteRelations = function (R, clATP, clWTA, date) {
  const an = date.slice(0, 4);
  const L = ["Relations", `Mis à jour le ${J.dateCourte(date)} ${an}. Change ton chiffre « toi » (0 à 100) et c'est pris en compte. Repères : 50 neutre, 60 bonne entente, 75 amis, 90 inséparables.`];
  const vus = new Set();
  for (const [circuit, cl] of [["ATP", clATP], ["WTA", clWTA]]) {
    L.push("", circuit);
    for (const l of cl || []) { const r = R.parCle.get(J.cleNom(l.nom)); if (r && !vus.has(r.id)) { vus.add(r.id); L.push(J.ligneRelation(r.data, l.rang, circuit, an)); } }
    const reste = [...R.parCle.values()].filter(r => !vus.has(r.id) && (r.data.circuit || "ATP") === circuit).sort((a, b) => a.data.nom.localeCompare(b.data.nom));
    if (reste.length) { L.push(`${circuit} — hors du top 100`); for (const r of reste) { vus.add(r.id); L.push(J.ligneRelation(r.data, null, circuit, an)); } }
  }
  const autres = R.autres.slice().sort((a, b) => Math.abs(b.data.valeur - 50) - Math.abs(a.data.valeur - 50));
  if (autres.length) { L.push("", "ENTRE LES AUTRES (pour info)"); for (const r of autres) L.push(`${r.data.a} et ${r.data.b} : ${r.data.valeur} (${J.palier(r.data.valeur)})${r.data.moments && r.data.moments[0] ? " — " + r.data.moments[0].pourquoi : ""}`); }
  return L.join("\n");
};
// ce que l'utilisateur a changé dans la note (ses chiffres « toi », et « lui / elle » s'il les corrige)
J.lireNoteRelations = function (txt) {
  const out = new Map();
  for (const ligne of String(txt || "").split("\n")) {
    const m = /^(.+?)(?:\s*\(\d+e\))?\s*[—–-]+\s*toi\s*:?\s*(__|\d{1,3})[\s:·•.,]*(?:lui|elle)\s*:?\s*(\d{1,3})/i.exec(ligne.trim());
    if (m) out.set(J.cleNom(m[1].trim()), { nom: m[1].trim(), toi: m[2] === "__" ? null : +m[2], lui: +m[3] });
  }
  return out;
};
J.syncNoteRelations = function (R, note, date) {
  const faits = [];
  if (!note || !note.txt || note.txt === R.note.txt) return faits;
  for (const [k, v] of J.lireNoteRelations(note.txt)) {
    const r = R.parCle.get(k); if (!r) continue;
    const d = r.data, ch = [];
    if (v.toi != null && v.toi !== d.toi) ch.push(["toi", d.toi, J.borne(v.toi)]);
    if (v.lui != null && v.lui !== d.lui) ch.push(["lui", d.lui, J.borne(v.lui)]);
    if (!ch.length) continue;
    for (const [c, , n] of ch) d[c] = n;
    d.moments = [{ date, toi: 0, lui: 0, pourquoi: "changé dans la note par l'utilisateur : " + ch.map(([c, a, n]) => `${c} ${a == null ? "__" : a} → ${n}`).join(", "), par: "note" }].concat(d.moments || []).slice(0, J.REL.moments);
    faits.push({ r, ch });
  }
  return faits;
};

// pour le brief : la relation d'une personne, en une ligne
J.toiPrive = d => d.toi != null && d.toi < J.REL.prive && d.lui >= J.REL.prive;
J.motRelation = (r, circuit, annee) => {
  const d = r.data, m = (d.moments || []).find(x => x.par === "récit" || x.par === "match"), il = (circuit || d.circuit) === "WTA" ? "elle" : "lui";
  const quand = d.derniere ? `, dernière fois le ${J.dateCourte(d.derniere, annee)}${m ? " : " + m.pourquoi : ""}` : "";
  // un « toi » bas, c'est son avis à lui, privé : la personne ne le sait pas, rien ne se voit, pas de croisement gênant
  if (J.toiPrive(d)) return `${J.palier(d.lui)} (${il} ${d.lui}) ; ton avis à toi est plus réservé et reste privé : ${il === "elle" ? "elle" : "il"} ne le sait pas, rien ne se voit ; tu ne ${il === "elle" ? "la" : "le"} cherches pas, et si ${il === "elle" ? "elle" : "il"} te parle, tu réponds normalement, court${quand}`;
  return `${J.palier(d.lui)} (toi ${d.toi == null ? "?" : d.toi} · ${il} ${d.lui})${quand}`;
};

// ---------- l'outil relation ----------
J.REGLE_RELATIONS = "Les relations (pour toi, jamais dans le récit : ni chiffre ni « jauge ») : « toi » = ce que l'utilisateur pense de la personne, « lui/elle » = ce qu'elle pense de lui ; le palier dit combien, la fiche de personnalité dit comment elle le montre. Ce que l'utilisateur montre, c'est lui qui le décide dans le chat : jamais une attitude de sa part tirée de son chiffre. Un « toi » bas reste privé : la personne ne le sait pas, rien ne se voit, jamais de croisement gênant ; il ne la cherche pas, c'est tout. Une tension ne vient que d'un « lui/elle » bas, avec une vraie raison. Une relation qui naît : « toi » 55, « lui/elle » calculé. Note chaque vrai moment (conversation, geste, ce qu'il dit d'eux en conférence, un message, un incident en match, une soirée, une équipe finie ensemble : +1 ou +2) avec noter : ±1 petit moment, ±2 ou 3 vrai moment, ±5 grand moment (rare), toujours une raison. Un simple salut ne compte pas. Chacun pense d'abord à sa carrière : pas de drame tous les jours.";
// les fiches de personnalité, par nom (le nom de famille seul marche aussi s'il n'y a qu'une personne)
J.persosParCle = (persos, strict) => J.indexNoms((persos || []).filter(p => p && p.nom).map(p => [p.nom, String(p.texte || "").trim()]), strict);

J.outilRelation = async function (code, args, rpc) {
  const X = await rpc("gpt_relations_lire", { code });
  const R = J.relationsDe(X.fiches || []), jour = /^\d{4}-\d{2}-\d{2}$/.test(String(args.date || "")) ? args.date : String(X.jour).slice(0, 10);
  const noms = ((X.fiches || []).find(f => f.type === "noms") || {}).data || {};
  const action = String(args.action || "lire");
  const circuitDe = nom => (X.classementWTA || []).some(l => J.cleNom(l.nom) === J.cleNom(nom)) ? "WTA" : (X.classementATP || []).some(l => J.cleNom(l.nom) === J.cleNom(nom)) ? "ATP" : (args.circuit === "WTA" ? "WTA" : args.circuit === "ATP" ? "ATP" : null);
  const ecrire = async (fiches) => {
    // l'utilisateur a peut-être changé la note entre-temps : ses chiffres d'abord
    J.syncNoteRelations(R, X.note, jour);
    const txt = J.texteNoteRelations(R, X.classementATP, X.classementWTA, jour);
    R.note.txt = txt;
    await rpc("gpt_relations_ecrire", { code, fiches: fiches.concat([{ id: "relations-note", type: "relations-note", titre: "La note Relations (dernier texte écrit par le serveur)", data: R.note }]), note: txt, quand: jour });
  };
  if (action === "lire") {
    const liste = [].concat(args.noms || [], args.nom ? [args.nom] : []).map(String).filter(Boolean);
    if (!liste.length) return { texte: "Donne un ou plusieurs noms (noms: [...])." };
    // leur personnalité (fiches de la base) : comment la personne est, avec la relation
    const persoDe = J.persosParCle(X.persos), relDe = J.indexNoms([...R.parCle.values()].map(r => [r.data.nom, r]));
    const L = liste.map(n => {
      const r = relDe(n), p = persoDe(n);
      const pTxt = p ? ` Sa personnalité : ${p}` : " Pas de fiche de personnalité : seulement son image publique et son jeu, rien d'inventé sur sa vie.";
      if (!r) return `${n} : pas encore de relation (elle naît à la première vraie conversation : appelle relation avec action « noter »).` + pTxt;
      const c = r.data.circuit || circuitDe(n);
      return `${r.data.nom} : ${J.motRelation(r, c, jour.slice(0, 4))}.` + ((r.data.moments || []).length ? " Derniers moments : " + r.data.moments.slice(0, 5).map(m => `${m.date} ${m.pourquoi}${m.toi || m.lui ? ` (toi ${m.toi >= 0 ? "+" : ""}${m.toi}, ${c === "WTA" ? "elle" : "lui"} ${m.lui >= 0 ? "+" : ""}${m.lui})` : ""}`).join(" ; ") + "." : "") + pTxt;
    });
    const vrais = liste.map(n => { const r = relDe(n); return r ? r.data.nom : n; });
    const autres = R.autres.filter(r => vrais.some(n => [r.data.a, r.data.b].some(x => J.cleNom(x) === J.cleNom(n))));
    if (autres.length) L.push("Entre eux : " + autres.map(r => `${r.data.a} et ${r.data.b} : ${J.palier(r.data.valeur)} (${r.data.valeur})${r.data.moments[0] ? ", " + r.data.moments[0].pourquoi : ""}`).join(" ; ") + ".");
    return { texte: L.join("\n") + "\n\n" + J.REGLE_RELATIONS };
  }
  if (action === "noter") {
    const nom = String(args.nom || "").trim(), pourquoi = String(args.pourquoi || "").trim();
    if (!nom || !pourquoi) return { texte: "nom et pourquoi sont obligatoires (la raison du moment, en quelques mots)." };
    if ([noms.joueur, noms.partenaire].filter(Boolean).some(n => J.cleNom(n) === J.cleNom(nom))) return { texte: "Pas de jauge pour l'utilisateur lui-même ni pour sa compagne." };
    let r = R.parCle.get(J.cleNom(nom)), nouveau = false;
    if (!r) { const c = circuitDe(nom); r = J.nouvelleRelation(nom, c, jour, J.luiDepart(nom, c, J.paysDans([X.classementATP, X.classementWTA], nom)), J.REL.toiDepart, "première vraie conversation : ton chiffre part de 55, le sien est calculé"); R.parCle.set(J.cleNom(nom), r); nouveau = true; }
    const avant = { toi: r.data.toi, lui: r.data.lui };
    const fait = J.noterRelation(r, args.toi, args.lui, pourquoi, jour, args.en_match ? "match" : "récit");
    await ecrire([J.ficheRelation(r)]);
    const c = r.data.circuit || circuitDe(nom);
    const plafond = (args.toi && fait.toi !== Math.round(+args.toi)) || (args.lui && fait.lui !== Math.round(+args.lui)) ? " (plafonné : ±5 par moment, ±8 par jour)" : "";
    return { texte: `${nouveau ? "Nouvelle relation : " : ""}${r.data.nom} : toi ${avant.toi == null ? "__" : avant.toi} → ${r.data.toi == null ? "__" : r.data.toi}, ${c === "WTA" ? "elle" : "lui"} ${avant.lui} → ${r.data.lui} (${J.palier(r.data.lui)})${plafond}. Noté : « ${pourquoi} ». La note Relations du téléphone est à jour.` };
  }
  if (action === "autres") {
    const a = String(args.a || "").trim(), b = String(args.b || "").trim(), pourquoi = String(args.pourquoi || "").trim();
    if (!a || !b || !pourquoi) return { texte: "a, b et pourquoi sont obligatoires." };
    const id = J.idAutres(a, b);
    let r = R.autres.find(x => x.id === id);
    if (!r) { r = { id, data: { a, b, valeur: 50, moments: [], depuis: jour } }; R.autres.push(r); }
    const e = Math.max(-J.REL.pasMax, Math.min(J.REL.pasMax, Math.round(+args.ecart || 0)));
    r.data.valeur = J.borne(r.data.valeur + e); r.data.derniere = jour;
    r.data.moments = [{ date: jour, ecart: e, pourquoi: pourquoi.slice(0, 200), par: "récit" }].concat(r.data.moments || []).slice(0, J.REL.moments);
    await ecrire([J.ficheAutres(r)]);
    return { texte: `${a} et ${b} : ${r.data.valeur} (${J.palier(r.data.valeur)}). Noté : « ${pourquoi} ».` };
  }
  return { texte: "action : lire, noter ou autres." };
};

// ---------- dans la journée (nouvelleJournee) : la note, le temps, les nouveaux du top 100 ----------
// un lien entre deux autres joueurs qui bouge (la vie du circuit, ou le narrateur) : créé à 50 s'il n'existe pas
J.lienEntreEux = function (R, a, b, ecart, pourquoi, date, par) {
  const id = J.idAutres(a, b);
  let r = R.autres.find(x => x.id === id);
  if (!r) { r = { id, data: { a, b, valeur: 50, moments: [], derniere: null, depuis: date } }; R.autres.push(r); }
  const e = Math.max(-10, Math.min(10, Math.round(+ecart || 0)));
  r.data.valeur = J.borne(r.data.valeur + e); r.data.derniere = date;
  r.data.moments = [{ date, ecart: e, pourquoi: String(pourquoi || "").slice(0, 200), par: par || "circuit" }].concat(r.data.moments || []).slice(0, J.REL.moments);
  return r;
};
J.paysDans = (listes, nom) => { const k = J.cleNom(nom); for (const L of listes) { const l = (L || []).find(x => J.cleNom(x.nom) === k); if (l && l.pays) return l.pays; } return null; };
J.relationsDuJour = function (X, date, noms, clWTAdu) {
  const R = J.relationsDe(X.fiches || []);
  if (!R.parCle.size && !R.autres.length) return null;
  const changes = new Map();
  const notes = J.syncNoteRelations(R, X.noteRelations, date);
  for (const { r } of notes) changes.set(r.id, r);
  for (const r of J.deriveRelations(R, date)) changes.set(r.id, r);
  const exclus = [noms.joueur, noms.partenaire].filter(Boolean);
  const nouveaux = [];
  // le classement ATP (importé en fin de semaine) et le classement WTA du serveur, le jour où ils arrivent
  if (X.dateATP && J.joursEntre(X.dateATP, date) >= 0 && J.joursEntre(X.dateATP, date) <= 1) nouveaux.push(...J.nouveauxTop100(R, X.classementATP, "ATP", date, exclus, n => J.paysDans([X.classementATP], n)).map(x => Object.assign(x, { circuit: "ATP" })));
  const clW = clWTAdu && clWTAdu.length ? clWTAdu : (X.dateWTA && J.joursEntre(X.dateWTA, date) >= 0 && J.joursEntre(X.dateWTA, date) <= 1 ? X.classementWTA : null);
  if (clW) nouveaux.push(...J.nouveauxTop100(R, clW, "WTA", date, exclus, n => J.paysDans([X.classementWTA], n)).map(x => Object.assign(x, { circuit: "WTA" })));
  for (const { r } of nouveaux) changes.set(r.id, r);
  const clATP = (X.classementATP || []).filter(l => l.rang <= 100), clWTA = (clW || X.classementWTA || []).filter(l => l.rang <= 100);
  const txt = J.texteNoteRelations(R, clATP, clWTA, date);
  const noteChange = txt !== R.note.txt;
  R.note.txt = txt;
  const fiches = [...changes.values()].map(r => r.data.a ? J.ficheAutres(r) : J.ficheRelation(r));
  if (noteChange || fiches.length) fiches.push({ id: "relations-note", type: "relations-note", titre: "La note Relations (dernier texte écrit par le serveur)", data: R.note });
  return { R, fiches, note: noteChange ? txt : null, notesLues: notes, nouveaux };
};
