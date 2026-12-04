/* ---------- TE4 Phone : le contenu privé du téléphone ----------
   La page publique ne contient qu'un squelette vide. Le vrai contenu (contacts, messages, posts, mails…)
   est dans Supabase (tiroir base_telephone, seul ton compte le lit). Après la connexion, le carnet le
   télécharge et le garde dans ce téléphone ; au démarrage suivant, il est posé ici, avant tout le reste. */
(function () {
  try {
    const c = JSON.parse(localStorage.getItem("te4p-socle") || "null");
    if (!c || !c.D) return;
    const el = document.getElementById("d");
    const sk = JSON.parse(el.textContent);
    el.textContent = JSON.stringify(Object.assign(sk, c.D));
    window.__IMG = Object.assign(window.__IMG || {}, c.IMG || {});
    window.__SOCLE = c.ver;
  } catch (e) { console.error(e); }
})();
