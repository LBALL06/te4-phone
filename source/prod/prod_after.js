/* ---------- TE4 Phone : connexion, réglages, barre du haut ---------- */
const jourPartie = d => { try { return new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }); } catch (e) { return d; } };

const Login = (() => {
  let el = null;
  const hide = () => { if (el) { el.remove(); el = null; } };
  function show(mode) {
    hide();
    const msg = h("div", { class: "lgmsg" });
    let box;
    if (mode === "horsligne" || mode === "erreur") {
      box = h("div", { class: "lgbox" },
        h("h1", null, "TE4 Phone"),
        h("p", null, mode === "horsligne" ? "Pas de réseau : le carnet n'est pas joignable pour l'instant." : "Le carnet ne répond pas pour l'instant."),
        h("button", { class: "lgbtn", onclick: () => location.reload() }, "Réessayer"),
        h("button", { class: "lglink", onclick: hide }, "Continuer sans le carnet"));
    } else {
      const em = h("input", { type: "email", placeholder: "E-mail", autocomplete: "username", autocapitalize: "off", spellcheck: "false", inputmode: "email" });
      const pw = h("input", { type: "password", placeholder: "Mot de passe", autocomplete: "current-password" });
      const btn = h("button", { class: "lgbtn" }, "Se connecter");
      const submit = async () => {
        const e = em.value.trim(), p = pw.value;
        if (!e || !p) { msg.textContent = "Mets ton e-mail et ton mot de passe."; return; }
        btn.disabled = true; btn.textContent = "Connexion…"; msg.textContent = "";
        try { await Carnet.signIn(e, p); }
        catch (err) { btn.disabled = false; btn.textContent = "Se connecter"; msg.textContent = /invalid/i.test(String(err && err.message)) ? "E-mail ou mot de passe faux." : "Connexion impossible, réessaie."; }
      };
      btn.addEventListener("click", submit);
      pw.addEventListener("keydown", ev => { if (ev.key === "Enter") submit(); });
      box = h("div", { class: "lgbox" },
        h("h1", null, "TE4 Phone"),
        h("p", null, "Connecte-toi au carnet une seule fois : le téléphone s'en souviendra."),
        em, pw, msg, btn);
    }
    el = h("div", { id: "login" }, box);
    $("#phone").append(el);
  }
  return { show, hide };
})();

function DemoInfo() {
  const row = (k, v) => h("div", { class: "li" }, h("div", { class: "grow" }, k), h("span", { class: "mute" }, v));
  const n = now();
  return h("div", { class: "view st" }, h("div", { class: "top" }), navbar("TE4 Phone", { color: "#0a84ff", backLabel: "Réglages" }), h("div", { class: "scroll" },
    h("div", { class: "sec" }, "Le carnet"),
    h("div", { class: "list np" }, row("Connecté", Carnet.isReady() ? (Carnet.email() || "oui") : "non"), row("Heure de la partie", jourPartie(n.date) + " · " + n.heure)),
    h("div", { class: "list np", style: "margin-top:16px" },
      h("button", { class: "li", style: "width:100%;color:#0a84ff", onclick: () => Carnet.reload().then(() => toast("Carnet rechargé")).catch(() => toast("Carnet injoignable")) }, "Recharger le carnet"),
      h("button", { class: "li", style: "width:100%;color:#ff453a", onclick: () => sheet("Te déconnecter du carnet ? Il faudra remettre ton e-mail et ton mot de passe.", [{ l: "Se déconnecter", red: 1, f: () => Carnet.signOut() }]) }, "Se déconnecter")),
    h("div", { class: "sec" }, "Comment ça marche"),
    h("div", { class: "list np" }, ["Ce que tu fais ici (messages, posts, tweets, mails, évènements) va dans ton carnet.", "Le narrateur le lit quand tu lui écris ; ses réponses arrivent ici en direct.", "L'heure en haut est celle de la partie."].map(x => h("div", { class: "li small", style: "line-height:1.4" }, x))),
    h("div", { style: "height:40px" })));
}
function About() {
  return h("div", { class: "view st" }, h("div", { class: "top" }), navbar("Informations", { color: "#0a84ff", backLabel: "Réglages" }), h("div", { class: "scroll" }, h("div", { class: "list np", style: "margin-top:10px" }, [["Nom", "iPhone de Lucas"], ["Version", "TE4 Phone 1.0"], ["Contacts", String(D.contacts.length)], ["Photos", String(D.photos.length + S.dbPhotos.length)], ["Titres", String(D.songs.length)]].map(([k, v]) => h("div", { class: "li" }, h("div", { class: "grow" }, k), h("span", { class: "mute" }, v))))));
}

/* sur un vrai téléphone : la date de la partie à droite de la barre du haut */
(function dayInStatus() {
  const st = $("#status"), t = $("#stTime");
  if (!st || !t) return;
  const d = h("span", { id: "stDay" });
  st.append(d);
  const upd = () => { const n = now(); d.textContent = jourPartie(n.date) + (S.state && S.state.lieu ? " · " + S.state.lieu : ""); };
  new MutationObserver(upd).observe(t, { childList: true, characterData: true, subtree: true });
  upd();
})();

Carnet.init();
