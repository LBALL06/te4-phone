/* deux messages de mercredi matin (démo) : cachés tant que l'horloge n'y est pas */
D.msgs.push({ id: "dmo1", conv: "tournoi", de: "julien", date: "2027-06-02", heure: "07:45", texte: "Départ 9h15. Récup à 9h30 avec Alex et Mathis, puis court 13 de 10h30 à 11h15. On est tranquilles pour le match de Lena à 13h 👍", demo: 1 });
D.msgs.push({ id: "dmo2", conv: "g_balls", de: "maman", date: "2027-06-02", heure: "08:20", texte: "Bonne chance à Lena aujourd'hui ! On sera dans son box 🙏", demo: 1 });

let seen = null;
function checkNew() {
  const vis = allMsgs().filter(visible);
  if (!seen) { seen = new Set(vis.map(m => m.id)); return; }
  const fresh = vis.filter(m => !seen.has(m.id));
  fresh.forEach(m => seen.add(m.id));
  const inc = fresh.filter(m => m.de !== "Lucas" && notifOK(m)).sort(byK);
  const top = stack[stack.length - 1];
  const last = inc.filter(m => !(top && (top.view === WaChat || top.view === IgThread) && top.arg === m.conv)).pop();
  if (last && !LS.get("focus", false) && !S.off) notifyMsg(last);
}
function afterData() { checkNew(); refresh(); $("#stTime").textContent = now().heure; }

function fit() {
  const f = $("#frame");
  if (window.innerWidth <= 520) { f.style.transform = ""; f.style.margin = ""; return; }
  const s = Math.min(1, (window.innerHeight - 44) / 868, (window.innerWidth - 24) / 414);
  f.style.transform = `scale(${s})`; f.style.margin = `${868 * (s - 1) / 2}px ${414 * (s - 1) / 2}px`;
}
window.addEventListener("resize", fit); fit();
$("#pwr").addEventListener("pointerdown", powerDown); $("#pwr").addEventListener("pointerup", powerUp); $("#pwr").addEventListener("pointerleave", () => { if (pT) { clearTimeout(pT); pT = null; } });
document.querySelectorAll(".sbtn.v1,.sbtn.v2").forEach((b, i) => b.addEventListener("click", () => toast(i ? "🔉 Volume −" : "🔊 Volume +")));
document.querySelector(".sbtn.act").addEventListener("click", () => toast("Bouton Action : mode silencieux"));

stack = [{ view: Lock }];
render();
checkNew();

const useDb = window.claude && typeof window.claude.use === "function" ? window.claude.use("db") : Promise.resolve(null);
const waitT = setTimeout(() => { if (!S.db) toast("Le carnet ne répond pas : tu vois la démo sans tes messages"); }, 10000);
useDb.then(db => {
  if (!db) { clearTimeout(waitT); toast("Carnet indisponible ici : démo en lecture seule"); return; }
  S.db = db; clearTimeout(waitT);
  const err = () => {};
  db.doc("save/state").onSnapshot(s => { const x = s.exists ? s.data() : null; if (x && x.date && x.heure) { S.state = Object.assign({}, D.state, x); S.ver++; afterData(); } }, err);
  db.doc("save/profile").onSnapshot(s => { S.profile = s.exists ? s.data() : null; refresh(); }, err);
  db.collection("msgs").onSnapshot(q => { S.dbMsgs = q.docs.map(d => Object.assign({}, d.data(), { id: d.id })); S.ver++; afterData(); }, err);
  db.collection("notes").onSnapshot(q => { const m = {}; q.docs.forEach(d => m[d.id] = d.data()); S.dbNotes = m; refresh(); }, err);
  db.collection("posts").onSnapshot(q => { S.dbPosts = q.docs.map(d => Object.assign({}, d.data(), { id: d.id })); refresh(); }, err);
  db.collection("tweets").onSnapshot(q => { S.dbTweets = q.docs.map(d => Object.assign({}, d.data(), { id: d.id })); refresh(); }, err);
  db.collection("comments").onSnapshot(q => { S.dbComments = q.docs.map(d => Object.assign({}, d.data(), { id: d.id })); refresh(); }, err);
  db.collection("photos").onSnapshot(q => { S.dbPhotos = q.docs.map(d => Object.assign({}, d.data(), { id: d.id })); refresh(); }, err);
  db.collection("events").onSnapshot(q => { S.dbEvents = q.docs.map(d => Object.assign({}, d.data(), { id: d.id })); refresh(); }, err);
  ["save/ig", "save/x", "save/reacts", "save/mailstate", "save/photos"].forEach(p => db.doc(p).onSnapshot(s => { DOCS[p] = s.exists ? s.data() : {}; refresh(); }, err));
  db.collection("mails").onSnapshot(q => { S.dbMails = q.docs.map(d => Object.assign({}, d.data(), { id: "db" + d.id })); refresh(); }, err);
}).catch(() => toast("Carnet indisponible"));
