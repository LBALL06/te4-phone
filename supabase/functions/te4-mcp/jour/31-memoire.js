// TE4 1.2 (22 déc. 2026) — la mémoire de la carrière : ce que le brief ressort des fiches de la 1.2 (import « te4-1.2 »).
// Lu par gpt_memoire (te4-12-memoire.sql) : tant que ce fichier SQL n'est pas lancé, ou sans les fiches, rien ne change.
// - les lieux d'ici (atlas) et le guide d'un Grand Chelem (Wimbledon, US Open) : en entier le premier jour dans la ville, une ligne ensuite ;
// - un fil jamais fermé : au plus un par semaine, seulement si la ville, la date ou les gens s'y prêtent, jamais le même en 90 jours (pas les jours de voyage) ;
// - les jours où il joue : le face-à-face avec l'adversaire (les chiffres justes) et une de ses phrases publiques qu'un journaliste peut ressortir ;
// - la salle de presse : l'angle des vrais journalistes tirés au sort (fiches presse-).
// Ce qui a servi est gardé dans la journée (journee.memoire) : les jours suivants le savent.
const J = globalThis.__TE4J;

J.memoireLire = async function (code, rpc) {
  const r = await rpc("gpt_memoire", { code });
  return Array.isArray(r) ? r : [];
};

J.memoireVilles = f => { const d = f.data || {}; return (d.villes && d.villes.length ? d.villes : d.ville ? [d.ville] : []).filter(Boolean); };
J.memoireIci = (f, ville) => J.memoireVilles(f).some(v => J.memeVille(v, ville));
J.memoireNomDe = n => String(n || "").split(" — ")[0].replace(/\s*\(.*\)\s*$/, "").trim();

// l'historique : [{ date, ville, m }] des journées d'avant (m = journee.memoire)
J.memoireHier = function (C) {
  const H = (C.memoireHistorique || []).filter(h => h.date < C.date).sort((a, b) => (a.date < b.date ? 1 : -1));
  return H[0] && J.joursEntre(H[0].date, C.date) <= 3 ? H[0] : null;
};
J.memoireVuDepuis = (C, cle, id, jours) => (C.memoireHistorique || []).some(h => h.date < C.date && J.joursEntre(h.date, C.date) < jours && h.m && h.m[cle] === id);

// ses matchs du jour (le programme : « A – B (ATP R2) : … ») : les adversaires (deux noms pour « vainqueur de X / Y »)
J.memoireAdversaires = function (C) {
  const moi = C.noms && C.noms.joueur; if (!moi) return [];
  const out = [];
  for (const l of C.programmeTexte || []) {
    const m = String(l).match(/^(.*?) – (.*?) \((ATP|WTA)\b/);
    if (!m || m[3] !== "ATP") continue;
    const autre = m[1].includes(moi) ? m[2] : m[2].includes(moi) ? m[1] : null;
    if (!autre) continue;
    const v = autre.match(/^vainqueure? de (.+?) \/ (.+)$/);
    for (const n of v ? [v[1], v[2]] : [autre]) out.push(n.trim());
  }
  return [...new Set(out)];
};

// le face-à-face (fiche chiffres-face-a-face : « - Nom : 9-2 (…) ») ; sinon sa dernière défaite contre lui (chiffres-defaites)
J.memoireFaceAFace = function (F, adv) {
  const k = J.cleNom(adv), ff = F.find(f => f.id === "chiffres-face-a-face"), df = F.find(f => f.id === "chiffres-defaites");
  const ligne = ff && String(ff.texte || "").split("\n").find(l => { const m = l.match(/^- (.+?) : \d+-\d+/); return m && J.cleNom(m[1]) === k; });
  if (ligne) return ligne.replace(/^- /, "");
  const def = df && String(df.texte || "").split("\n").filter(l => { const m = l.match(/^- [^:]+ : (.+?) \(n°/); return m && J.cleNom(m[1]) === k; });
  if (def && def.length) return `${adv} : pas deux matchs entre eux dans les chiffres ; une défaite contre lui (${def[def.length - 1].replace(/^- /, "").replace(/ : .+? \(n°\d+\),/, ",")})`;
  return null;
};

// une phrase de ses déclarations publiques : d'abord celle qui parle de l'adversaire, puis celle du même tournoi ou de la même ville
J.memoireDecla = function (C, F, advs, tournoi) {
  const D = F.filter(f => f.type === "declaration" && f.data && f.data.date && f.data.date < C.date && !J.memoireVuDepuis(C, "decla", f.id, 45));
  if (!D.length) return null;
  const mots = advs.map(a => J.norm(a.split(" ").pop())).filter(x => x.length > 2);
  const lieuOk = f => J.memoireIci(f, C.ville) || (tournoi && J.norm((f.data.sujets || []).join(" ") + " " + f.data.lieu).includes(J.norm(tournoi)));
  const score = f => {
    const t = J.norm([f.texte, f.titre, (f.data.sujets || []).join(" ")].join(" "));
    return (mots.some(m => t.includes(m)) ? 3 : 0) + (lieuOk(f) ? 2 : 0);
  };
  const r = J.PyRandom(`TE4-DECLA|${C.date}`);
  const notes = D.map(f => ({ f, s: score(f), x: r.random() }));
  const max = Math.max(...notes.map(n => n.s));
  if (max === 0 && r.random() >= 0.5) return null;
  return notes.filter(n => n.s === max).sort((a, b) => a.x - b.x)[0].f;
};

// un fil qui peut revenir : toutes les conditions de la fiche doivent tenir, puis sa chance du jour (data.p)
J.memoireFilOk = function (C, ctx, f, site, gc) {
  const d = f.data || {};
  if (d.etat === "ferme") return false;
  if (J.memoireVilles(f).length && !J.memoireIci(f, C.ville)) return false;
  if (d.du && C.date < d.du) return false;
  if (d.au && C.date > d.au) return false;
  if (d.mois && d.mois.length && !d.mois.includes(+C.date.slice(5, 7))) return false;
  if (d.tournoi && ctx.contexte !== "tournoi") return false;
  if (d.maison && ctx.contexte !== "maison") return false;
  if (d.ensemble && !ctx.ensemble) return false;
  if (d.gc && !(gc && J.joursEntre(gc.date_debut, C.date) >= (d.gc === "semaine2" ? 9 : 0))) return false;
  // « avec » : le joueur est sur le site (encore en lice d'après la base) ou dans le programme du jour (l'ATP n'est dans la base qu'une fois racontée)
  if (d.avec && !((site.enLice || []).some(x => J.cleNom(x.nom) === J.cleNom(d.avec))
    || J.slug((C.programmeTexte || []).join(" ")).includes(J.slug(d.avec)))) return false;
  return true;
};

J.memoireDuJour = function (C, ctx, presse) {
  const F = C.memoireFiches || [];
  const out = { lieux: [], presse: [], journee: {} };
  if (!F.length) return out;
  const hier = J.memoireHier(C);

  // le Grand Chelem en cours dans la ville (pour les guides et les fils)
  const gc = (C.calendrier || []).find(c => c.type === "tournoi" && J.dansPeriode(C.date, c.date_debut, c.date_fin || c.date_debut) && J.memeVille(J.villeTournoi(c), C.ville)
    && (((c.details && c.details.categorie) || "") === "GRAND CHELEM" || /open d'australie|roland|wimbledon|us open/i.test(c.titre || ""))) || null;
  const tournoiIci = (C.calendrier || []).find(c => c.type === "tournoi" && J.dansPeriode(C.date, c.date_debut, c.date_fin || c.date_debut) && J.memeVille(J.villeTournoi(c), C.ville)) || null;

  // les lieux d'ici
  if (ctx.contexte !== "voyage") {
    const atlas = F.find(f => /^atlas-/.test(f.id) && f.id !== "atlas-00-mode-emploi" && J.memoireIci(f, C.ville));
    if (atlas) {
      const enEntier = !(hier && hier.m && hier.m.atlas === atlas.id);
      out.lieux.push(enEntier
        ? `LES LIEUX D'ICI (déjà vécus ; il garde ses habitudes s'il n'y a pas de raison de changer ; un lieu nouveau : un vrai lieu de la ville, vérifié ; les voitures d'un tournoi : son service, jamais le même chauffeur) : ${atlas.texte}`
        : `LES LIEUX D'ICI : « ${atlas.titre} » (outil regles, « atlas ${C.ville} ») ; mêmes habitudes.`);
      out.journee.atlas = atlas.id;
    }
    const guide = F.find(f => /^guide-/.test(f.id) && f.data && J.dansPeriode(C.date, f.data.du || "0000", f.data.au || "9999") && J.memoireIci(f, C.ville));
    if (guide) {
      const enEntier = !(hier && hier.m && hier.m.guide === guide.id);
      out.lieux.push(enEntier
        ? `${guide.titre.toUpperCase()} (la vraie vie du tournoi : dates, site, logement, transport, cordage, météo normale) : ${guide.texte}`
        : `LE GUIDE DU TOURNOI : « ${guide.titre} » (outil regles, « guide ${guide.data.tournoi || C.ville} »).`);
      out.journee.guide = guide.id;
    }
  }

  // un fil jamais fermé (au plus un par semaine)
  const site = ctx.contexte === "tournoi" && J.surLeSite ? J.surLeSite(C) : { enLice: [], partis: [] };
  if (ctx.contexte !== "voyage" && !(C.memoireHistorique || []).some(h => h.date < C.date && J.joursEntre(h.date, C.date) < 7 && h.m && h.m.fil)) {
    const r = J.PyRandom(`TE4-FIL|${C.date}`);
    const fils = F.filter(f => f.type === "fil" && !J.memoireVuDepuis(C, "fil", f.id, 90) && J.memoireFilOk(C, ctx, f, site, gc))
      .map(f => ({ f, x: r.random() })).filter(({ f, x }) => x < ((f.data && f.data.p) || 0.25));
    if (fils.length) {
      const f = fils.sort((a, b) => a.x - b.x)[0].f;
      out.lieux.push(`UN FIL JAMAIS FERMÉ QUI PEUT REVENIR (une idée, pas une obligation : seulement si ça vient naturellement aujourd'hui ; s'il se ferme dans le récit, une ligne hors-jeu au checkpoint) : ${f.titre} — ${f.texte}`);
      out.journee.fil = f.id;
    }
  }

  const advs = J.memoireAdversaires(C);
  // la salle de presse : l'angle des vrais journalistes tirés au sort
  if (presse && (presse.journalistes || []).length) {
    const P = F.filter(f => /^presse-/.test(f.id) && f.data && f.data.nom);
    const angles = presse.journalistes.map(j => {
      const p = P.find(x => J.cleNom(x.data.nom) === J.cleNom(J.memoireNomDe(j.titre)));
      const a = p && String(p.texte || "").match(/Son angle : (.+?)(?:\.|$)/);
      return a ? `${p.data.nom} : ${a[1]}` : null;
    }).filter(Boolean);
    if (angles.length) out.presse.push(`  Leur angle : ${angles.join(" ; ")}.`);
    if (advs.length && F.some(f => f.id === "presse-00-style")) out.presse.push("  La façon des vraies conférences (questions longues, un contexte d'abord, les relances) : outil regles, « conférence de presse style ».");
  }
  // les jours où il joue : le face-à-face, une de ses phrases
  if (advs.length) {
    const ff = advs.map(a => J.memoireFaceAFace(F, a)).filter(Boolean);
    if (ff.length) out.presse.push(`LE FACE-À-FACE (les chiffres justes, arrêtés après Roland-Garros 2027 ; les matchs joués depuis s'y ajoutent ; ce que la télé, les journalistes et les comptes de stats citent) : ${ff.join(" ; ")}.`);
    const d = J.memoireDecla(C, F, advs, gc ? gc.titre : tournoiIci ? tournoiIci.titre : "");
    if (d) {
      out.presse.push(`UNE PHRASE QU'IL A DITE EN PUBLIC (si tu as une conférence : un journaliste peut la ressortir, au plus une question, la phrase citée exactement, dans sa langue) : « ${d.texte} » — ${J.dateLongue(d.data.date)}, ${d.data.lieu}.`);
      out.journee.decla = d.id;
    }
  }

  return out;
};
