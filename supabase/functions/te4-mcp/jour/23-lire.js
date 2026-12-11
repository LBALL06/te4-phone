// TE4 1.1 (11 déc. 2026) — ce que lireCarnet ajoute pour le narrateur.
const J = globalThis.__TE4J;

// ses réactions (emojis) sur des messages : une ligne par réaction, avec le message et qui l'a écrit
J.texteReactions = function (rx) {
  const L = [];
  for (const x of rx || []) {
    const m = x.message || {}, qui = x.de_nom || (m.de && m.de !== "Lucas" ? m.de : m.conv || "quelqu'un");
    const txt = String(m.texte || (m.img || m.imgk ? "(une photo)" : "")).replace(/\s+/g, " ").slice(0, 120);
    L.push(`${x.emoji || "(réaction retirée)"} sur le message de ${qui}${m.app === "ig" ? " (Instagram)" : x.conv_nom && x.conv_nom !== qui ? " (" + x.conv_nom + ")" : ""}${txt ? " : « " + txt + (String(m.texte || "").length > 120 ? "…" : "") + " »" : ""}${m.date ? ` (${m.date} ${m.heure || ""})`.replace(/ \)$/, ")") : ""}`);
  }
  return { lignes: L, consigne: "Ses réactions sur des messages, depuis ta dernière lecture : traite-les comme s'il les avait faites dans le récit. La personne les voit ; elle répond ou non, selon ce qu'elle est et ce que le message demandait (une réaction à un message qui n'attend rien n'appelle pas de réponse)." };
};
