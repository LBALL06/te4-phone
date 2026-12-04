/* ---------- TE4 Phone : le carnet en ligne (Supabase) ---------- */
const SB = { url: "https://efgurlraktzabrtfufbf.supabase.co", key: "sb_publishable_ReK4lBtvxCYPAus859xbnQ_BOYQ3vmX" };
const Carnet = (() => {
  let sbc = null, ch = null, ready = false, user = null, resolveDb;
  const dbP = new Promise(r => { resolveDb = r; });
  const rows = new Map(), subsCol = new Map(), subsDoc = new Map(), pending = new Set();
  let tm = null;
  const key = (c, i) => c + "/" + i;
  const newId = () => ((window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(16) + Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2)).replace(/-/g, "");
  const byCree = (a, b) => String(a.cree || "").localeCompare(String(b.cree || "")) || String(a.id).localeCompare(String(b.id));
  const snapCol = col => ({ docs: [...rows.values()].filter(r => r.collection === col).sort(byCree).map(r => ({ id: r.id, data: () => r.data || {} })) });
  const snapDoc = p => { const r = rows.get(p); return { exists: !!r, data: () => (r ? r.data || {} : undefined) }; };
  const safe = (cb, x) => { try { cb(x); } catch (e) { console.error(e); } };
  const flush = () => {
    tm = null; const cols = [...pending]; pending.clear();
    cols.forEach(col => {
      (subsCol.get(col) || new Set()).forEach(cb => safe(cb, snapCol(col)));
      subsDoc.forEach((s, p) => { if (p.startsWith(col + "/")) s.forEach(cb => safe(cb, snapDoc(p))); });
    });
  };
  const emit = col => { pending.add(col); if (!tm) tm = setTimeout(flush, 30); };
  const sub = (m, k, cb) => { if (!m.has(k)) m.set(k, new Set()); m.get(k).add(cb); return () => m.get(k).delete(cb); };

  async function loadAll() {
    const all = [];
    for (let i = 0; ; i += 1000) {
      const { data, error } = await sbc.from("carnet").select("collection,id,data,cree").order("cree", { ascending: true }).range(i, i + 999);
      if (error) throw error;
      all.push(...data);
      if (data.length < 1000) break;
    }
    const cols = new Set([...rows.values()].map(r => r.collection));
    rows.clear();
    all.forEach(r => { rows.set(key(r.collection, r.id), r); cols.add(r.collection); });
    cols.forEach(emit);
  }
  function listen() {
    if (ch) { try { sbc.removeChannel(ch); } catch (e) {} }
    ch = sbc.channel("carnet-" + Math.random().toString(36).slice(2))
      .on("postgres_changes", { event: "*", schema: "public", table: "carnet" }, p => {
        if (p.eventType === "DELETE") { const o = p.old || {}; if (o.collection) { rows.delete(key(o.collection, o.id)); emit(o.collection); } }
        else { const n = p.new; if (n && n.collection) { rows.set(key(n.collection, n.id), n); emit(n.collection); } }
      })
      .subscribe();
  }
  async function put(col, id, data) {
    const k = key(col, id), prev = rows.get(k);
    rows.set(k, { collection: col, id, data, cree: prev ? prev.cree : new Date().toISOString() });
    emit(col);
    const { error } = await sbc.from("carnet").upsert({ collection: col, id, data }, { onConflict: "collection,id" });
    if (error) { if (prev) rows.set(k, prev); else rows.delete(k); emit(col); throw error; }
  }
  async function del(col, id) {
    const k = key(col, id), prev = rows.get(k);
    rows.delete(k); emit(col);
    const { error } = await sbc.from("carnet").delete().eq("collection", col).eq("id", id);
    if (error) { if (prev) rows.set(k, prev); emit(col); throw error; }
  }
  const db = {
    collection: col => ({
      add: obj => { const id = newId(); return put(col, id, obj).then(() => ({ id })); },
      onSnapshot: (cb) => { const u = sub(subsCol, col, cb); if (ready) safe(cb, snapCol(col)); return u; }
    }),
    doc: path => {
      const i = path.indexOf("/"), col = path.slice(0, i), id = path.slice(i + 1);
      return {
        set: obj => put(col, id, obj),
        delete: () => del(col, id),
        onSnapshot: (cb) => { const u = sub(subsDoc, path, cb); if (ready) safe(cb, snapDoc(path)); return u; }
      };
    }
  };
  const assets = {
    upload: async f => {
      if (f.size > 50 * 1024 * 1024) { const e = new Error("too_large"); e.code = "too_large"; throw e; }
      const ext = (String(f.name || "").split(".").pop() || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || String(f.type || "").split("/")[1] || "bin";
      const path = newId() + "." + ext;
      const { error } = await sbc.storage.from("medias").upload(path, f, { contentType: f.type || undefined, upsert: false });
      if (error) throw error;
      return { id: path, url: sbc.storage.from("medias").getPublicUrl(path).data.publicUrl };
    },
    delete: async id => { await sbc.storage.from("medias").remove([id]); }
  };

  /* le contenu privé du téléphone (tiroir base_telephone) : gardé dans le téléphone, rechargé s'il a changé */
  async function syncSocle() {
    const { data, error } = await sbc.from("base_telephone").select("id,data,maj");
    if (error) throw error;
    if (!data || !data.length) return "vide";
    const ver = data.map(r => r.maj).sort().pop() + "|" + data.length;
    if (window.__SOCLE === ver) return "ok";
    const D = {}, IMG = {};
    data.forEach(r => { if (r.id === "img") Object.assign(IMG, r.data); else D[r.id] = r.data; });
    localStorage.setItem("te4p-socle", JSON.stringify({ ver, D, IMG }));
    return window.__SOCLE ? "change" : "premier";
  }
  async function start() {
    let sv = null;
    try { sv = await syncSocle(); } catch (e) { console.error(e); }
    const auVerrou = typeof stack !== "undefined" && stack.length === 1 && stack[0].view === Lock;
    if (sv === "premier" || (sv === "change" && auVerrou)) { Login.show("chargement"); location.reload(); return; }
    try { await loadAll(); }
    catch (e) { console.error(e); Login.show("erreur"); return; }
    listen(); ready = true; Login.hide(); resolveDb(db);
    if (sv === "change") toast("Ton téléphone a du nouveau contenu : il s'affichera au prochain démarrage");
    if (sv === "vide" && !window.__SOCLE) toast("Le contenu du téléphone n'est pas encore dans ta base");
  }
  function init() {
    if (!window.supabase || typeof window.supabase.createClient !== "function") { Login.show("horsligne"); return; }
    sbc = window.supabase.createClient(SB.url, SB.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "te4p-auth" } });
    sbc.auth.onAuthStateChange((ev, s) => { if (s && s.user) user = s.user; if (ev === "SIGNED_OUT") { try { localStorage.removeItem("te4p-socle"); } catch (e) {} if (ready) location.reload(); } });
    sbc.auth.getSession().then(({ data }) => { if (data && data.session) { user = data.session.user; start(); } else Login.show(); }).catch(() => Login.show("horsligne"));
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible" || !ready) return;
      loadAll().catch(() => {});
      if (!ch || ch.state !== "joined") listen();
    });
  }
  async function signIn(email, password) {
    const { data, error } = await sbc.auth.signInWithPassword({ email, password });
    if (error) throw error;
    user = data.user; await start();
  }
  async function signOut() { try { localStorage.removeItem("te4p-socle"); await sbc.auth.signOut(); } finally { location.reload(); } }
  async function reload() { if (ready) await loadAll(); }
  return { init, signIn, signOut, reload, dbP, assets, client: () => sbc, email: () => (user && user.email) || "", isReady: () => ready };
})();
window.claude = { use: n => n === "db" ? Carnet.dbP : n === "assets" ? Carnet.dbP.then(() => Carnet.assets) : Promise.resolve(null) };

/* l'état des animations entre les écrans (déclaré ici, avant le premier affichage) */
var NAV = { shown: null, depth: 0, root: null, nc: false, modal: false, anims: [], tap: null, app: null };
var MODALS = new Set(["MailCompose", "XCompose", "IgNew", "EvNew", "IgEdit", "NoteEdit"]);
var REDUCE = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
var APP_ROOT_N = { whatsapp: "WaMain", instagram: "IgMain", x: "XMain", mail: "MailHome", calendrier: "CalMain", maps: "Maps", spotify: "Spotify", photos: "Photos", notes: "NotesList", reglages: "Settings", atp: "AtpMain", telephone: "Tel" };
document.getElementById("phone").addEventListener("pointerdown", e => { NAV.tap = e.target; }, true);
