/* ================= La base (TE4 2.0) : Réglages › Données ================= */
const BX = { cache: {}, pending: null, q: "", cat: "tout", busy: false, log: [] };
const BTAB = {
  base_joueurs: { l: "Joueurs et joueuses", pk: "id" }, base_classements: { l: "Classements", pk: "circuit,type,date,joueur_id", del: "circuit" },
  base_tournois: { l: "Tournois", pk: "id" }, base_matchs: { l: "Matchs", pk: "id" }, base_fiches: { l: "Fiches", pk: "id" },
  base_archives: { l: "Archives", pk: "id" }, base_calendrier: { l: "Calendrier", pk: "id" }, base_comptes: { l: "Comptes", pk: "id" },
  base_telephone: { l: "Contenu du téléphone", pk: "id" }, base_actu: { l: "À la une", pk: "id" },
  base_posts: { l: "Posts des autres (X, Insta)", pk: "id" }
};
const TOUR_L = { Q1: "Qualifs 1", Q2: "Qualifs 2", Q3: "Qualifs 3", T1: "1er tour", T2: "2e tour", T3: "3e tour", T4: "4e tour", "8e": "8es", QF: "Quarts", SF: "Demies", F: "Finale", RR1: "Poule, 1re journée", RR2: "Poule, 2e journée", RR3: "Poule, 3e journée", RR: "Poule", Simple: "Coupe Davis" };
const sbq = () => Carnet.client();

/* ce que la page attend : une requête en cache, sinon « Chargement… » puis on redessine */
function bget(key, fn) {
  const c = BX.cache[key];
  if (c && c.ok) return c.v;
  if (!c) {
    BX.cache[key] = { ok: false };
    Promise.resolve().then(fn).then(v => { BX.cache[key] = { ok: true, v }; refresh(); })
      .catch(e => { console.error(e); BX.cache[key] = { ok: true, v: { erreur: String(e && e.message || e) } }; refresh(); });
  }
  return null;
}
async function q(p) { const { data, error } = await p; if (error) throw error; return data; }
const bwait = () => h("div", { class: "li small mute" }, "Chargement…");
const berr = v => v && v.erreur ? h("div", { class: "li small", style: "color:#ff453a;line-height:1.4" }, "La base ne répond pas : " + v.erreur) : null;
const bli = (main, sub, f, right) => h(f ? "button" : "div", { class: "li", onclick: f, style: "text-align:left" },
  h("div", { class: "grow", style: "min-width:0" }, h("div", { class: "ell" }, main), sub ? h("div", { class: "tiny mute ell" }, sub) : null),
  right != null ? h("span", { class: "mute small" }, right) : null, f ? h("span", { class: "chev" }, "›") : null);
const bview = (title, back, ...kids) => h("div", { class: "view st" }, h("div", { class: "top" }), navbar(title, { color: "#0a84ff", backLabel: back }), h("div", { class: "scroll" }, ...kids, h("div", { style: "height:50px" })));
const ttxt = t => h("div", { class: "small", style: "white-space:pre-wrap;line-height:1.45;padding:12px 16px;user-select:text;-webkit-user-select:text" }, t || "");
const nfr = n => n == null ? "—" : Number(n).toLocaleString("fr-FR");

/* ---------- l'accueil ---------- */
function Donnees() {
  const r = bget("resume", () => q(sbq().rpc("base_resume")));
  const imp = bget("imports", () => q(sbq().from("base_imports").select("id,quand,fichier,resume").order("quand", { ascending: false }).limit(20)));
  const inp = h("input", { type: "file", multiple: true, accept: ".json,.gz,.csv,application/json,application/gzip,text/csv", style: "display:none", onchange: e => { const fs = [...e.target.files]; if (fs.length) bread(fs); e.target.value = ""; } });
  const cnt = k => r && !r.erreur ? nfr(r[k]) : "…";
  return bview("Données", "Réglages",
    h("div", { class: "tiny mute", style: "padding:12px 20px 0;line-height:1.4" }, "La grosse base de la partie : joueurs, classements, tournois, matchs, archives, fiches. Elle reste dans ton carnet privé : seul ton compte la lit."),
    r && r.erreur ? h("div", { class: "list np", style: "margin-top:12px" }, berr(r), h("div", { class: "li tiny mute", style: "line-height:1.4" }, "Si c'est la première fois : lance d'abord le script « te4-base.sql » dans Supabase.")) : null,
    h("div", { class: "sec" }, "Ta base"),
    h("div", { class: "list np" }, [["joueurs", "Joueurs et joueuses", "joueurs"], ["classements", "Classements", "classements"], ["tournois", "Tournois", "tournois"],
      ["matchs", "Matchs", "matchs"], ["archives", "Archives", "archives"], ["fiches", "Fiches", "fiches"], ["calendrier", "Calendrier", "calendrier"], ["comptes", "Comptes", "comptes"]]
      .map(([k, l, cat]) => bli(l, null, () => { BX.cat = cat; BX.q = ""; go(DExplore); }, cnt(k)))),
    h("div", { class: "list np", style: "margin-top:16px" },
      h("button", { class: "li", style: "width:100%;color:#0a84ff", onclick: () => { BX.cat = "tout"; go(DExplore); } }, "Fouiller la base"),
      h("button", { class: "li", style: "width:100%;color:#0a84ff", onclick: () => inp.click() }, "Importer un fichier"), inp),
    h("div", { class: "sec" }, "Derniers imports"),
    h("div", { class: "list np" }, !imp ? bwait() : imp.erreur ? berr(imp) : imp.length ? imp.map(x => bli(x.fichier || "fichier", new Date(x.quand).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }),
      () => go(DImportInfo, x), (x.resume && x.resume.lignes != null) ? nfr(x.resume.lignes) + " lignes" : "")) : h("div", { class: "li small mute" }, "Aucun pour l'instant")),
    h("div", { class: "list np", style: "margin-top:16px" }, h("button", { class: "li", style: "width:100%;color:#0a84ff", onclick: () => { BX.cache = {}; refresh(); } }, "Actualiser")));
}

/* ---------- l'import ---------- */
/* les classements ATP du jeu : TE4_ProRankingSinglesEntry_AAAA-N.csv (classement) et TE4_ProRankingSinglesRace_AAAA-N.csv (Race),
   « ; » entre les colonnes Rang ; Nom ; Age ; Pays/Région ; Points ; Changement ; Tournois. Le fichier AAAA-N est le classement
   du lundi de la semaine N (le lundi qui précède le 1er janvier, plus N − 1 semaines : 2027-22 = lundi 24 mai 2027). */
const CSV_RANG = /TE4_ProRankingSingles(Entry|Race)_(\d{4})-(\d{1,2})\.csv$/i;
function lundiDuFichier(an, n) {
  const j1 = new Date(Date.UTC(an, 0, 1)), dec = (j1.getUTCDay() + 6) % 7;
  return new Date(j1.getTime() + (7 * (n - 1) - dec) * 86400000).toISOString().slice(0, 10);
}
const bslug = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
async function breadCsv(fs) {
  /* les joueurs déjà connus : un homonyme (deux « Jakub Novak ») se reconnaît au pays, puis à l'âge */
  const connus = [];
  try { let de = 0; for (;;) { const d = await q(sbq().from("base_joueurs").select("id,nom,pays,age").eq("circuit", "ATP").range(de, de + 999)); connus.push(...d); if (d.length < 1000) break; de += 1000; } }
  catch (e) { console.error(e); return toast("La base ne répond pas"); }
  const parNom = {}, pris = new Set(connus.map(x => x.id));
  for (const x of connus) (parNom[x.nom] = parNom[x.nom] || []).push(x);
  const nouveaux = {};
  const idDe = (nom, age, pays) => {
    const c = (parNom[nom] || []).slice().sort((a, b) => (a.pays === pays ? 0 : 1) - (b.pays === pays ? 0 : 1) || Math.abs((a.age || 0) - age) - Math.abs((b.age || 0) - age));
    if (c.length && (c.length === 1 || c[0].pays === pays)) return c[0].id;
    let id = "atp-" + bslug(nom), k = 2; while (pris.has(id)) id = "atp-" + bslug(nom) + "-" + k++;
    const x = { id, circuit: "ATP", nom, abrege: null, pays: pays || null, age: age || null, statut: "actif", infos: {} };
    pris.add(id); nouveaux[id] = x; (parNom[nom] = parNom[nom] || []).push(x);
    return id;
  };
  const tables = [], vus = new Set();
  for (const f of fs) {
    const m = f.name.match(CSV_RANG);
    if (!m) return toast("Fichier inconnu : " + f.name);
    const type = /race/i.test(m[1]) ? "race" : "technique", date = lundiDuFichier(+m[2], +m[3]);
    const lignes = (await f.text()).replace(/^﻿/, "").split(/\r?\n/).map(l => l.split(";").map(x => x.trim()))
      .filter(c => c.length >= 5 && /^\d+$/.test(c[0]) && c[1]);
    if (!lignes.length) return toast("Rien de lisible dans " + f.name);
    const pts = c => +String(c[4]).replace(/\s/g, "") || 0;
    /* la Race ne garde que ceux qui ont des points (comme la base de l'étape 1) */
    const rows = lignes.filter(c => type === "technique" || pts(c) > 0)
      .map(c => ({ circuit: "ATP", type, date, joueur_id: idDe(c[1], +c[2] || 0, c[3] || ""), nom: c[1], rang: +c[0], points: pts(c), source: `jeu (TE4_ProRankingSingles ${m[2]}-${m[3]})` }));
    tables.push({ table: "base_classements", libelle: `${type === "race" ? "Race" : "Classement"} ATP du lundi ${new Date(date + "T12:00:00Z").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}`,
      mode: "remplace", filtre: { circuit: "ATP", type, date }, lignes: rows });
    vus.add(m[2] + "-" + m[3]);
  }
  /* les nouveaux noms (un regen qui entre au classement) : une fiche joueur ; ceux qui existent déjà ne bougent pas */
  if (Object.keys(nouveaux).length) tables.push({ table: "base_joueurs", libelle: "Nouveaux joueurs au classement", mode: "fusion", lignes: Object.values(nouveaux) });
  BX.pending = { fichier: fs.map(f => f.name).join(" + "), doc: { te4base: 1, nom: "Classements ATP du jeu (" + [...vus].join(", ") + ")", cree: new Date().toISOString(), tables } };
  BX.confirme = false; delete BX.cache["comptes-actuels"]; delete BX.cache["imports"];
  go(DImport);
}
async function bread(fs) {
  fs = Array.isArray(fs) ? fs : [fs];
  if (fs.some(f => /\.csv$/i.test(f.name))) return breadCsv(fs.filter(f => /\.csv$/i.test(f.name)));
  const f = fs[0];
  try {
    let txt;
    if (/\.gz$/i.test(f.name) && window.DecompressionStream) txt = await new Response(f.stream().pipeThrough(new DecompressionStream("gzip"))).text();
    else txt = await f.text();
    const doc = JSON.parse(txt);
    if (!doc || doc.te4base !== 1 || !Array.isArray(doc.tables)) return toast("Ce fichier n'est pas un fichier de la base");
    for (const t of doc.tables) if (!BTAB[t.table] || !Array.isArray(t.lignes)) return toast("Tiroir inconnu : " + t.table);
    BX.pending = { fichier: f.name, doc }; BX.confirme = false;
    delete BX.cache["comptes-actuels"]; delete BX.cache["imports"];
    go(DImport);
  } catch (e) { console.error(e); toast("Fichier illisible"); }
}
/* les fiches que le jeu écrit pendant les chats : un import les crée si elles manquent, sans jamais les remplacer (1.1) */
const BJEU = /^(odj-|tableau-|resultats-|wtapts-|wta-etat$|wta-vivier$|journee-|srv-|a-faire-claude|relations-note$|rel-|relx-|monde-etat$|monde-memoire$|anonymat-x$|technique-)/;
function DImport() {
  const p = BX.pending;
  if (!p) return bview("Importer", "Données", h("div", { class: "li small mute" }, "Rien à importer"));
  const cur = bget("comptes-actuels", async () => {
    const out = {};
    for (const t of p.doc.tables) { const { count, error } = await sbq().from(t.table).select("*", { count: "exact", head: true }); if (error) throw error; out[t.table] = count; }
    return out;
  });
  const ex = t => t.lignes.slice(0, 3).map(l => l.nom || l.titre || l.handle || (l.joueur_a ? l.joueur_a + " – " + l.joueur_b : l.id)).join(" · ");
  /* le garde-fou : un fichier qui remplace un tiroir entier, ou qui est plus vieux que le dernier import, efface ce qui a été ajouté depuis */
  const imps = bget("imports", () => q(sbq().from("base_imports").select("id,quand,fichier,resume").order("quand", { ascending: false }).limit(20)));
  const entiers = p.doc.tables.filter(t => t.mode === "remplace" && !(t.filtre && Object.keys(t.filtre).length));
  const dernier = Array.isArray(imps) && imps.length ? imps[0] : null;
  const vieux = !!(dernier && p.doc.cree && new Date(p.doc.cree) < new Date(dernier.quand));
  const fdate = d => new Date(d).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
  const danger = entiers.length > 0 || vieux;
  const alerte = !danger ? null : h("div", { style: "margin:12px 16px 0;padding:12px 14px;border-radius:12px;background:rgba(255,69,58,.14);color:#ff453a;line-height:1.45" },
    h("div", { style: "font-weight:700;font-size:16px;margin-bottom:4px" }, "⚠️ Attention"),
    entiers.length ? h("div", { class: "small" }, "Ce fichier remplace en entier : " + [...new Set(entiers.map(t => BTAB[t.table].l))].join(", ") + ". Tout ce qui y a été ajouté depuis qu'il a été préparé sera effacé.") : null,
    vieux ? h("div", { class: "small", style: "margin-top:4px" }, "Il a été préparé le " + fdate(p.doc.cree) + ", avant ton dernier import (" + (dernier.fichier || "un fichier") + ", le " + fdate(dernier.quand) + ").") : null,
    h("div", { class: "small", style: "margin-top:4px" }, "Importe-le seulement si Claude te l'a demandé aujourd'hui."));
  const prog = h("div", { class: "tiny mute", style: "padding:8px 20px;min-height:18px" }, BX.busy ? "Import en cours…" : "");
  const run = async () => {
    if (BX.busy) return;
    if (danger && !BX.confirme) { BX.confirme = true; btn.textContent = "Oui, je l'importe quand même"; btn.style.color = "#ff453a"; return; }
    BX.confirme = false;
    BX.busy = true; btn.disabled = true; btn.style.opacity = .5;
    const total = p.doc.tables.reduce((s, t) => s + t.lignes.length, 0);
    let done = 0;
    try {
      for (const t of p.doc.tables) {
        const meta = BTAB[t.table];
        if (t.mode === "remplace") {
          let dq = sbq().from(t.table).delete();
          if (t.filtre && Object.keys(t.filtre).length) for (const k in t.filtre) dq = Array.isArray(t.filtre[k]) ? dq.in(k, t.filtre[k]) : dq.eq(k, t.filtre[k]);
          else dq = dq.not(meta.del || "id", "is", null);
          const { error } = await dq; if (error) throw error;
        }
        /* des paquets de 400 lignes au plus et d'environ 200 Ko : Supabase n'aime pas les envois trop lourds */
        let i = 0;
        while (i < t.lignes.length) {
          const part = []; let size = 0;
          while (i < t.lignes.length && part.length < 400 && (size < 200000 || !part.length)) { const l = t.lignes[i++]; size += JSON.stringify(l).length; part.push(l); }
          /* « ajout » : seulement ce qui manque (ce que le serveur a changé pendant le jeu ne bouge pas) */
          /* 1.1 (11 déc. 2026) : ce que le jeu écrit pendant les chats (tableaux, résultats du jour, journées, relations, état de la WTA…)
             n'est jamais remplacé par un import, quel que soit son mode : un vieux fichier avait remis le tableau dames de Roland-Garros au 1er juin */
          const jeu = t.table === "base_fiches" ? part.filter(l => BJEU.test(String(l.id || ""))) : [], autres = jeu.length ? part.filter(l => !jeu.includes(l)) : part;
          for (const [lot, garder] of [[autres, t.mode === "ajout"], [jeu, true]]) {
            if (!lot.length) continue;
            const { error } = await sbq().from(t.table).upsert(lot, { onConflict: meta.pk, defaultToNull: false, ignoreDuplicates: garder });
            if (error) throw error;
          }
          done += part.length;
          prog.textContent = meta.l + " : " + nfr(done) + " / " + nfr(total);
        }
      }
      await sbq().from("base_imports").insert({ fichier: p.fichier, resume: { nom: p.doc.nom, lignes: total, tables: p.doc.tables.map(t => ({ table: t.table, mode: t.mode, lignes: t.lignes.length })) } });
      BX.pending = null; BX.busy = false; BX.cache = {};
      toast("Importé : " + nfr(total) + " lignes");
      back();
    } catch (e) {
      console.error(e); BX.busy = false; btn.disabled = false; btn.style.opacity = 1;
      prog.textContent = "Arrêté : " + (e.message || e) + " (rien n'est cassé ; tu peux relancer)";
      prog.style.color = "#ff453a";
    }
  };
  const btn = h("button", { class: "li", style: "width:100%;font-weight:600;color:" + (BX.confirme ? "#ff453a" : "#0a84ff"), onclick: run }, BX.confirme ? "Oui, je l'importe quand même" : "Importer");
  return bview("Importer", "Données",
    h("div", { style: "padding:14px 20px 4px" }, h("div", { style: "font-size:20px;font-weight:600" }, p.doc.nom || p.fichier), h("div", { class: "tiny mute" }, p.fichier + (p.doc.cree ? " · préparé le " + p.doc.cree : ""))),
    h("div", { class: "sec" }, "Ce qui va changer"),
    h("div", { class: "list np" }, p.doc.tables.map(t => h("div", { class: "li", style: "display:block" },
      h("div", { class: "row", style: "justify-content:space-between" }, h("b", null, t.libelle || BTAB[t.table].l), h("span", { class: "mute small" }, nfr(t.lignes.length) + " lignes")),
      h("div", { class: "tiny mute", style: "margin-top:3px;line-height:1.4" },
        t.mode === "remplace" ? (t.filtre ? "Remplace la partie concernée du tiroir" : "Remplace tout le tiroir") + (cur && !cur.erreur ? " (aujourd'hui : " + nfr(cur[t.table]) + ")" : "") : t.mode === "ajout" ? "Ajoute seulement ce qui manque (ce qui existe déjà ne bouge pas)" : "Ajoute ou met à jour, sans rien effacer"),
      h("div", { class: "tiny mute ell", style: "margin-top:3px" }, "Exemples : " + ex(t))))),
    cur && cur.erreur ? h("div", { class: "list np", style: "margin-top:12px" }, berr(cur)) : null,
    alerte,
    h("div", { class: "list np", style: "margin-top:16px" }, btn), prog,
    h("div", { class: "tiny mute", style: "padding:0 20px;line-height:1.4" }, "Garde la page ouverte pendant l'import : quelques secondes à une minute selon la taille."));
}

/* ---------- un import passé : le retirer de la liste, ou vider les tiroirs qu'il a remplis ---------- */
function DImportInfo(x, top) {
  const tabs = ((x.resume && x.resume.tables) || []).filter(t => BTAB[t.table]);
  const quand = new Date(x.quand).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
  const msg = h("div", { class: "tiny mute", style: "padding:8px 20px;min-height:18px;line-height:1.4" }, "");
  const lock = on => { BX.busy = on; [b1, b2].forEach(b => { b.disabled = on; b.style.opacity = on ? .5 : 1; }); };
  const fail = e => { console.error(e); lock(false); msg.style.color = "#ff453a"; msg.textContent = "Arrêté : " + (e.message || e) + " (tu peux relancer)"; };
  const retirer = async () => {
    if (BX.busy) return; lock(true);
    try { const { error } = await sbq().from("base_imports").delete().eq("id", x.id); if (error) throw error; lock(false); BX.cache = {}; toast("Retiré de la liste"); back(); }
    catch (e) { fail(e); }
  };
  const vider = async () => {
    if (BX.busy) return;
    if (!top.confirm) { replace(DImportInfo, x, { confirm: true }); return; }
    lock(true);
    try {
      for (const t of tabs) {
        msg.textContent = "Je vide : " + BTAB[t.table].l + "…";
        const { error } = await sbq().from(t.table).delete().not(BTAB[t.table].del || "id", "is", null);
        if (error) throw error;
      }
      const { error } = await sbq().from("base_imports").delete().eq("id", x.id); if (error) throw error;
      lock(false); BX.cache = {}; toast("Tiroirs vidés"); back();
    } catch (e) { fail(e); }
  };
  const b1 = h("button", { class: "li", style: "width:100%;color:#0a84ff", onclick: retirer }, "Retirer de la liste");
  const b2 = h("button", { class: "li", style: "width:100%;color:#ff453a;font-weight:" + (top.confirm ? "700" : "400"), onclick: vider },
    top.confirm ? "Oui, vider " + (tabs.length > 1 ? "ces " + tabs.length + " tiroirs" : "ce tiroir") : "Vider les tiroirs de cet import");
  return bview("Import", "Données",
    h("div", { style: "padding:14px 20px 4px" }, h("div", { style: "font-size:20px;font-weight:600" }, (x.resume && x.resume.nom) || x.fichier || "Import"), h("div", { class: "tiny mute" }, (x.fichier || "") + " · " + quand)),
    h("div", { class: "sec" }, "Ce qu'il a fait"),
    h("div", { class: "list np" }, tabs.length ? tabs.map(t => bli(BTAB[t.table].l, t.mode === "remplace" ? "a remplacé tout le tiroir" : t.mode === "ajout" ? "a ajouté ce qui manquait" : "a ajouté ou mis à jour", null, nfr(t.lignes) + " lignes")) : h("div", { class: "li small mute" }, "Pas de détail pour cet import")),
    h("div", { class: "tiny mute", style: "padding:10px 20px 0;line-height:1.4" }, "Un import ne s'annule pas tout seul : il a rempli ou remplacé des tiroirs. Pour revenir à une autre version, réimporte le bon fichier."),
    h("div", { class: "list np", style: "margin-top:16px" }, b1),
    h("div", { class: "tiny mute", style: "padding:6px 20px 0;line-height:1.4" }, "Retire seulement la ligne de « Derniers imports ». Tes données ne bougent pas."),
    h("div", { class: "list np", style: "margin-top:16px" }, b2),
    h("div", { class: "tiny", style: "padding:6px 20px 0;line-height:1.4;color:" + (top.confirm ? "#ff453a" : "#8e8e93") }, top.confirm
      ? "Sûr ? Ça efface tout ce qu'il y a aujourd'hui dans : " + tabs.map(t => BTAB[t.table].l).join(", ") + " (même ce qu'un autre import y a mis). Ça ne se rattrape pas, sauf en réimportant un fichier."
      : "Efface tout le contenu de ces tiroirs, puis la ligne de la liste. Il faudra réimporter un fichier pour les remplir."),
    msg);
}

/* ---------- fouiller ---------- */
const BCATS =[["tout", "Tout"], ["joueurs", "Joueurs"], ["classements", "Classements"], ["tournois", "Tournois"], ["matchs", "Matchs"], ["archives", "Archives"], ["fiches", "Fiches"], ["calendrier", "Calendrier"], ["comptes", "Comptes"]];
function DExplore() {
  const cat = BX.cat, qq = BX.q.trim();
  const box = h("input", { type: "search", value: BX.q, placeholder: "Un nom, un tournoi, un mot…", enterkeyhint: "search", autocapitalize: "off", spellcheck: "false",
    style: "flex:1;background:none;border:0;outline:0;color:#fff;font:inherit;font-size:16px;min-width:0",
    onkeydown: e => { if (e.key === "Enter") { BX.q = box.value; box.blur(); refresh(); } } });
  const seg = h("div", { class: "seg", style: "display:flex;gap:8px;overflow-x:auto;padding:10px 16px;scrollbar-width:none" }, BCATS.map(([k, l]) =>
    h("button", { class: k === cat ? "on" : "", style: "flex:none;padding:6px 12px;border-radius:16px;font-size:14px;" + (k === cat ? "background:#0a84ff;color:#fff" : "background:#1c1c1e;color:#ddd"), onclick: () => { BX.cat = k; BX.q = box.value; refresh(); } }, l)));
  const like = "%" + qq.replace(/[%_,()]/g, " ") + "%";
  const blocks = [];
  const want = k => cat === "tout" ? !!qq : cat === k;
  const sec = (title, rows) => { blocks.push(h("div", { class: "sec" }, title), h("div", { class: "list np" }, rows)); };
  if (want("joueurs")) {
    const v = bget("j|" + qq, () => { let p = sbq().from("base_joueurs").select("id,nom,circuit,pays,age,statut"); if (qq) p = p.ilike("nom", like); return q(p.order("nom").limit(qq ? 30 : 60)); });
    sec("Joueurs et joueuses", !v ? bwait() : v.erreur ? berr(v) : v.length ? v.map(j => bli(j.nom, [j.circuit, j.pays, j.age ? j.age + " ans" : null, j.statut !== "actif" ? j.statut : null].filter(Boolean).join(" · "), () => go(DJoueur, j.id))) : h("div", { class: "li small mute" }, "Personne"));
  }
  if (cat === "classements" && !qq) blocks.push(...DClassBlocks());
  if (want("tournois")) {
    const v = bget("t|" + qq, () => { let p = sbq().from("base_tournois").select("id,nom,circuit,annee,categorie,champion"); if (qq) p = p.or(`nom.ilike.${like},champion.ilike.${like}`); return q(p.order("annee", { ascending: false }).order("semaine", { ascending: false }).limit(qq ? 40 : 200)); });
    sec("Tournois", !v ? bwait() : v.erreur ? berr(v) : v.length ? v.map(t => bli(t.annee + " · " + t.nom, [t.circuit, t.categorie, t.champion ? "🏆 " + t.champion : null].filter(Boolean).join(" · "), () => go(DTournoi, t.id))) : h("div", { class: "li small mute" }, "Aucun"));
  }
  if (want("matchs") && qq) {
    const v = bget("m|" + qq, () => q(sbq().from("base_matchs").select("id,tournoi_id,tour,joueur_a,joueur_b,vainqueur,score,doute").or(`joueur_a.ilike.${like},joueur_b.ilike.${like}`).order("tournoi_id", { ascending: false }).limit(60)));
    sec("Matchs", !v ? bwait() : v.erreur ? berr(v) : v.length ? v.map(bmatch) : h("div", { class: "li small mute" }, "Aucun"));
  } else if (cat === "matchs") blocks.push(h("div", { class: "li small mute", style: "padding:14px 20px" }, "Écris un nom pour voir ses matchs."));
  if (want("archives")) {
    const v = bget("a|" + qq, () => { let p = sbq().from("base_archives").select("id,saison,ordre,titre,date_debut"); if (qq) p = p.or(`titre.ilike.${like},texte.ilike.${like}`); return q(p.order("saison", { ascending: false }).order("ordre", { ascending: false }).limit(qq ? 40 : 300)); });
    sec("Archives", !v ? bwait() : v.erreur ? berr(v) : v.length ? v.map(a => bli(a.titre, a.saison + (a.date_debut ? " · " + a.date_debut : ""), () => go(DArchive, a.id))) : h("div", { class: "li small mute" }, "Rien"));
  }
  if (want("fiches")) {
    const v = bget("f|" + qq, () => { let p = sbq().from("base_fiches").select("id,type,titre,source"); if (qq) p = p.or(`titre.ilike.${like},texte.ilike.${like}`); return q(p.order("type").order("titre").limit(qq ? 40 : 400)); });
    sec("Fiches", !v ? bwait() : v.erreur ? berr(v) : v.length ? v.map(f => bli(f.titre, f.type + " · " + f.source, () => go(DFiche, f.id))) : h("div", { class: "li small mute" }, "Rien"));
  }
  if (want("calendrier")) {
    const today = now().date;
    const v = bget("c|" + qq, () => { let p = sbq().from("base_calendrier").select("*"); if (qq) p = p.ilike("titre", like); else p = p.gte("date_debut", today); return q(p.order("date_debut").limit(qq ? 40 : 80)); });
    sec(qq ? "Calendrier" : "À venir", !v ? bwait() : v.erreur ? berr(v) : v.length ? v.map(c => bli(c.titre, [c.date_debut + (c.date_fin ? " → " + c.date_fin : ""), c.lieu, c.circuit, c.details && c.details.categorie].filter(Boolean).join(" · "))) : h("div", { class: "li small mute" }, "Rien"));
  }
  if (want("comptes")) {
    const v = bget("k|" + qq, () => { let p = sbq().from("base_comptes").select("*"); if (qq) p = p.or(`handle.ilike.${like},note.ilike.${like},nom.ilike.${like}`); return q(p.order("type").order("handle").limit(qq ? 40 : 400)); });
    sec("Comptes", !v ? bwait() : v.erreur ? berr(v) : v.length ? v.map(k => bli("@" + k.handle + (k.nom ? " · " + k.nom : ""), [k.plateforme, k.type, k.note].filter(Boolean).join(" · "))) : h("div", { class: "li small mute" }, "Rien"));
  }
  if (cat === "tout" && !qq) blocks.push(h("div", { class: "li small mute", style: "padding:14px 20px;line-height:1.4" }, "Cherche n'importe quoi : un joueur, un tournoi, un mot des archives (« Kenin », « Corse », « Moretton »…)."));
  return h("div", { class: "view st" }, h("div", { class: "top" }), navbar("Fouiller", { color: "#0a84ff", backLabel: "Données" }),
    h("div", { class: "row", style: "margin:6px 16px 0;background:#1c1c1e;border-radius:10px;padding:8px 12px;gap:8px" }, svg("search"), box,
      h("button", { style: "color:#0a84ff", onclick: () => { BX.q = box.value; box.blur(); refresh(); } }, "OK")),
    seg, h("div", { class: "scroll" }, blocks, h("div", { style: "height:50px" })));
}
function bmatch(m) {
  const w = m.vainqueur, l = w === m.joueur_a ? m.joueur_b : m.joueur_a;
  const main = h("span", null, h("b", null, w), " bat ", l);
  return h("button", { class: "li", style: "text-align:left", onclick: () => go(DTournoi, m.tournoi_id) },
    h("div", { class: "grow", style: "min-width:0" }, h("div", { class: "ell small" }, main),
      h("div", { class: "tiny mute ell" }, [m.tournoi_id.replace(/^(atp|wta)-(\d{4})-/, "$2 · ").replace(/-/g, " "), TOUR_L[m.tour] || m.tour, m.score].filter(Boolean).join(" · ") + (m.doute ? "  ⚠︎ à vérifier" : ""))));
}

/* ---------- classements ---------- */
function DClassBlocks() {
  const st = BX.cls || (BX.cls = { circuit: "ATP", type: "technique", date: null });
  const dates = bget("cls-dates|" + st.circuit + st.type, () => q(sbq().from("base_classements").select("date").eq("circuit", st.circuit).eq("type", st.type).eq("rang", 1).order("date", { ascending: false })));
  const d = st.date || (dates && dates.length ? dates[0].date : null);
  const rows = d ? bget(`cls|${st.circuit}|${st.type}|${d}`, () => q(sbq().from("base_classements").select("rang,nom,points,joueur_id").eq("circuit", st.circuit).eq("type", st.type).eq("date", d).order("rang").limit(300))) : null;
  const pill = (on, l, f) => h("button", { style: "padding:6px 12px;border-radius:16px;font-size:14px;" + (on ? "background:#30d158;color:#000" : "background:#1c1c1e;color:#ddd"), onclick: f }, l);
  return [h("div", { class: "row", style: "gap:8px;padding:4px 16px;flex-wrap:wrap" },
      pill(st.circuit === "ATP", "ATP", () => { st.circuit = "ATP"; st.date = null; refresh(); }), pill(st.circuit === "WTA", "WTA", () => { st.circuit = "WTA"; st.date = null; refresh(); }),
      pill(st.type === "technique", "Classement", () => { st.type = "technique"; st.date = null; refresh(); }), pill(st.type === "race", "Race", () => { st.type = "race"; st.date = null; refresh(); })),
    dates && dates.length > 1 ? h("div", { class: "seg", style: "display:flex;gap:8px;overflow-x:auto;padding:8px 16px" }, dates.map(x => pill(x.date === d, new Date(x.date + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" }), () => { st.date = x.date; refresh(); }))) : null,
    h("div", { class: "sec" }, d ? "Au " + new Date(d + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : ""),
    h("div", { class: "list np" }, !rows ? bwait() : rows.erreur ? berr(rows) : rows.map(r => h("button", { class: "li", onclick: () => go(DJoueur, r.joueur_id), style: !!r.nom && (r.nom === PV("joueur", "") || r.nom === PV("partenaire", "")) ? "background:#14324f" : "" },
      h("span", { class: "mute", style: "width:34px;text-align:right" }, r.rang), h("div", { class: "grow ell" }, r.nom), h("span", { class: "mute small" }, nfr(r.points)))))];
}

/* ---------- un joueur ---------- */
function DJoueur(id) {
  const j = bget("joueur|" + id, () => q(sbq().from("base_joueurs").select("*").eq("id", id).maybeSingle()));
  if (!j) return bview("…", "Retour", bwait());
  if (j.erreur || !j.nom) return bview("Joueur", "Retour", h("div", { class: "list np" }, berr(j) || h("div", { class: "li small mute" }, "Introuvable")));
  const cl = bget("jcl|" + id, () => q(sbq().from("base_classements").select("type,date,rang,points").eq("joueur_id", id).order("date", { ascending: false }).limit(60)));
  const names = [j.nom, j.abrege].filter(Boolean);
  const ors = names.flatMap(n => [`joueur_a.eq.${n}`, `joueur_b.eq.${n}`]).join(",");
  const ms = bget("jm|" + id, () => q(sbq().from("base_matchs").select("id,tournoi_id,tour,joueur_a,joueur_b,vainqueur,score,doute").or(ors).order("tournoi_id", { ascending: false }).order("ordre", { ascending: false }).limit(400)));
  const last = t => cl && !cl.erreur ? cl.find(c => c.type === t) : null;
  const tech = last("technique"), race = last("race");
  const isMe = !!j.nom && j.nom === PV("joueur", "");
  const vs = !ms || ms.erreur || isMe ? [] : ms.filter(m => m.joueur_a === PV("joueur", "-") || m.joueur_b === PV("joueur", "-"));
  const w = ms && !ms.erreur ? ms.filter(m => names.includes(m.vainqueur)).length : 0;
  const info = j.infos || {};
  return bview(j.nom, "Retour",
    h("div", { style: "padding:12px 20px" }, h("div", { style: "font-size:26px;font-weight:700" }, j.nom),
      h("div", { class: "small mute" }, [j.circuit, j.pays, j.age ? j.age + " ans" : null, j.statut !== "actif" ? j.statut : null].filter(Boolean).join(" · "))),
    h("div", { class: "list np" },
      bli("Classement", tech ? "au " + tech.date : null, null, tech ? tech.rang + "e · " + nfr(tech.points) + " pts" : "—"),
      bli("Race", race ? "au " + race.date : null, null, race ? race.rang + "e · " + nfr(race.points) + " pts" : "—"),
      ms && !ms.erreur ? bli("Matchs dans la base", null, null, w + " V · " + (ms.length - w) + " D") : null,
      !isMe && vs.length ? bli("Contre toi", null, null, vs.filter(m => names.includes(m.vainqueur)).length + " – " + vs.filter(m => m.vainqueur === PV("joueur", "-")).length) : null,
      info.style ? bli("Style", info.style) : null, info.regen_pot ? bli("Potentiel (regen)", "plafond visé vers la " + info.regen_pot + "e place") : null),
    cl && !cl.erreur && cl.length > 2 ? [h("div", { class: "sec" }, "Historique"), h("div", { class: "list np" }, cl.filter(c => c.type === "technique").slice(0, 14).map(c => bli(c.date, null, null, c.rang + "e · " + nfr(c.points))))] : null,
    vs.length ? [h("div", { class: "sec" }, "Ses matchs contre Lucas"), h("div", { class: "list np" }, vs.map(bmatch))] : null,
    h("div", { class: "sec" }, "Ses matchs"), h("div", { class: "list np" }, !ms ? bwait() : ms.erreur ? berr(ms) : ms.length ? ms.slice(0, 120).map(bmatch) : h("div", { class: "li small mute" }, "Aucun match dans la base")));
}

/* ---------- un tournoi ---------- */
function DTournoi(id) {
  const t = bget("tournoi|" + id, () => q(sbq().from("base_tournois").select("*").eq("id", id).maybeSingle()));
  const ms = bget("tm|" + id, () => q(sbq().from("base_matchs").select("*").eq("tournoi_id", id).order("ordre").limit(400)));
  if (!t) return bview("…", "Retour", bwait());
  if (t.erreur || !t.nom) return bview("Tournoi", "Retour", h("div", { class: "list np" }, berr(t) || h("div", { class: "li small mute" }, "Introuvable")));
  const order = ["Q1", "Q2", "Q3", "T1", "T2", "T3", "T4", "8e", "RR1", "RR2", "RR3", "RR", "Simple", "QF", "SF", "F"];
  const groups = {};
  (ms && !ms.erreur ? ms : []).forEach(m => (groups[m.tour] = groups[m.tour] || []).push(m));
  const tours = Object.keys(groups).sort((a, b) => order.indexOf(b) - order.indexOf(a));
  const nd = ms && !ms.erreur ? ms.filter(m => m.doute).length : 0;
  return bview(t.annee + " · " + t.nom, "Retour",
    h("div", { style: "padding:12px 20px" }, h("div", { style: "font-size:24px;font-weight:700" }, t.nom), h("div", { class: "small mute" }, [t.circuit, t.annee, t.categorie, t.surface, t.semaine ? "semaine " + t.semaine : null].filter(Boolean).join(" · "))),
    t.champion ? h("div", { class: "list np" }, bli("🏆 " + t.champion, t.finaliste ? "contre " + t.finaliste + (t.score_finale ? " · " + t.score_finale : "") : null)) : (t.infos && t.infos.en_cours ? h("div", { class: "list np" }, bli("En cours", null)) : null),
    h("div", { class: "tiny mute", style: "padding:8px 20px;line-height:1.4" }, (t.source || "") + (nd ? " · " + nd + " score(s) à vérifier (⚠︎)" : "")),
    !ms ? h("div", { class: "list np" }, bwait()) : ms.erreur ? h("div", { class: "list np" }, berr(ms)) : tours.map(k => [h("div", { class: "sec" }, TOUR_L[k] || k), h("div", { class: "list np" }, groups[k].map(m => {
      const w = m.vainqueur, l = w === m.joueur_a ? m.joueur_b : m.joueur_a;
      const me = [w, l].includes(PV("joueur", "-")) || [w, l].includes(PV("partenaire", "-"));
      return h("div", { class: "li", style: "display:block;" + (me ? "background:#14324f" : "") }, h("div", { class: "small ell" }, h("b", null, w), " bat ", l),
        h("div", { class: "tiny mute" }, (m.score || "score inconnu") + (m.doute ? "  ⚠︎ à vérifier" : "") + (m.source === "jeu" ? " · ton match" : "")));
    }))]));
}

/* ---------- une archive, une fiche ---------- */
function DArchive(id) {
  const a = bget("arch|" + id, () => q(sbq().from("base_archives").select("*").eq("id", id).maybeSingle()));
  if (!a) return bview("Archives", "Retour", bwait());
  if (a.erreur || !a.titre) return bview("Archives", "Retour", h("div", { class: "list np" }, berr(a) || h("div", { class: "li small mute" }, "Introuvable")));
  const nb = (d) => `${a.saison}-${String(a.ordre + d).padStart(3, "0")}`;
  return bview("Saison " + a.saison, "Retour",
    h("div", { style: "padding:12px 20px 0" }, h("div", { style: "font-size:20px;font-weight:700;line-height:1.25" }, a.titre), a.date_debut ? h("div", { class: "tiny mute", style: "margin-top:4px" }, a.date_debut + (a.date_fin && a.date_fin !== a.date_debut ? " → " + a.date_fin : "")) : null),
    ttxt(a.texte),
    h("div", { class: "row", style: "justify-content:space-between;padding:6px 20px;color:#0a84ff" }, a.ordre > 1 ? h("button", { onclick: () => replace(DArchive, nb(-1)) }, "‹ Avant") : h("span"), h("button", { onclick: () => replace(DArchive, nb(1)) }, "Après ›")));
}
function DFiche(id) {
  const f = bget("fiche|" + id, () => q(sbq().from("base_fiches").select("*").eq("id", id).maybeSingle()));
  if (!f) return bview("Fiche", "Retour", bwait());
  if (f.erreur || !f.titre) return bview("Fiche", "Retour", h("div", { class: "list np" }, berr(f) || h("div", { class: "li small mute" }, "Introuvable")));
  return bview(f.type, "Retour", h("div", { style: "padding:12px 20px 0" }, h("div", { style: "font-size:20px;font-weight:700;line-height:1.25" }, f.titre), h("div", { class: "tiny mute", style: "margin-top:4px" }, "Source : " + (f.source || "—"))), ttxt(f.texte));
}

/* ---------- l'entrée dans Réglages ---------- */
(function () {
  const base = Settings;
  Settings = function Settings(a, top) {
    const v = base(a, top);
    const lists = v.querySelectorAll(".list");
    const last = lists[lists.length - 1];
    if (last) last.append(h("button", { class: "li", onclick: () => go(Donnees) },
      h("span", { class: "sq", style: "background:#0a84ff" }, h("span", { svg: '<svg viewBox="0 0 24 24" style="width:18px;height:18px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/></svg>' })),
      h("div", { class: "grow" }, "Données"), h("span", { class: "chev" }, "›")));
    return v;
  };
})();
