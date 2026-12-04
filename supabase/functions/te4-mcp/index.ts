// TE4 Phone — le serveur MCP du carnet (Supabase › Edge Functions › « te4-mcp »)
// ChatGPT appelle https://efgurlraktzabrtfufbf.supabase.co/functions/v1/te4-mcp/<code du GPT>
// Ce fichier ne contient aucun secret : le code arrive dans l'adresse, et la base le vérifie.

const SB_URL = "https://efgurlraktzabrtfufbf.supabase.co";
const SB_KEY = "sb_publishable_ReK4lBtvxCYPAus859xbnQ_BOYQ3vmX";
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const INSTRUCTIONS = "Le téléphone de Lucas Ball dans sa partie. Au début de CHAQUE réponse, appelle lireCarnet : l'heure de la partie et ce que Lucas a fait sur son téléphone depuis ta dernière lecture ; traite-le comme s'il l'avait fait dans le récit. Ce que Lucas reçoit (messages WhatsApp ou Instagram, mails, évènements) s'envoie avec ecrireCarnet, pas en entier dans le récit : le récit dit seulement qui lui écrit. À la fin de chaque réponse, ecrireCarnet avec heure_partie, l'heure où tu t'arrêtes. La date et l'heure d'un élément ne dépassent jamais heure_partie. N'écris jamais de message de la part de Lucas.";

const ECRIRE_PROPS = {
  "heure_partie": {
    "type": "object",
    "description": "L'heure de la partie là où tu t'arrêtes. Ne recule jamais. lieu (la ville) et meteo (« 24 °C · Ensoleillé ») quand ils changent.",
    "required": [
      "date",
      "heure"
    ],
    "properties": {
      "date": {
        "type": "string",
        "description": "AAAA-MM-JJ"
      },
      "heure": {
        "type": "string",
        "description": "HH:MM"
      },
      "lieu": {
        "type": "string"
      },
      "meteo": {
        "type": "string"
      }
    }
  },
  "elements": {
    "type": "array",
    "description": "Ce que Lucas reçoit sur son téléphone, dans l'ordre. Vide si rien.",
    "items": {
      "type": "object",
      "required": [
        "type"
      ],
      "properties": {
        "type": {
          "type": "string",
          "enum": [
            "msgs",
            "mails",
            "events",
            "monde"
          ],
          "description": "msgs = message WhatsApp ou Instagram ; mails = mail ; events = évènement du calendrier ; monde = un post X ou Instagram de quelqu'un d'autre, une réponse à Lucas, ou une tendance X."
        },
        "conv": {
          "type": "string",
          "description": "msgs : la conversation. WhatsApp : le contact (« Matteo », « Maman », « Julien », « Elena »…) ou le groupe (« Les Balls », « My Famille », « Lucas × Lena — Tour Logistics », « Grand Slam Player Advisory Council », et ceux de la team : « général », « tournoi », « business », « planning voyage », « médical / récup », « performance / analyse », « médias / com », « admin / logistique »). Pour répondre à un message de Lucas, reprends le conv de lireCarnet. Quelqu'un d'autre : son nom complet. Instagram : le pseudo du compte."
        },
        "app": {
          "type": "string",
          "enum": [
            "wa",
            "ig"
          ],
          "description": "msgs : wa = WhatsApp (par défaut), ig = message privé Instagram."
        },
        "de": {
          "type": "string",
          "description": "msgs : qui écrit, jamais Lucas (dans un groupe, la personne). mails : l'expéditeur tel qu'il s'affiche (« Nike Tennis », « Roland-Garros · Relations joueurs »)."
        },
        "texte": {
          "type": "string",
          "description": "msgs : le message tel que la personne l'écrit (sa langue, son ton, ses emojis). monde : le post, la réponse ou la tendance, tels que le compte les écrit."
        },
        "bal": {
          "type": "string",
          "enum": [
            "perso",
            "pro"
          ],
          "description": "mails : la boîte perso ou la boîte pro (partagée avec Sofia)."
        },
        "obj": {
          "type": "string",
          "description": "mails : l'objet."
        },
        "txt": {
          "type": "string",
          "description": "mails : le texte, avec la signature."
        },
        "t": {
          "type": "string",
          "description": "events : le titre (« Entraînement · court 13 »)."
        },
        "d": {
          "type": "string",
          "description": "events : la date, AAAA-MM-JJ."
        },
        "h": {
          "type": "string",
          "description": "events : l'heure de début, HH:MM."
        },
        "f": {
          "type": "string",
          "description": "events : l'heure de fin, HH:MM (facultatif)."
        },
        "plateforme": {
          "type": "string",
          "enum": [
            "x",
            "ig",
            "tendance",
            "abonnes"
          ],
          "description": "monde : x = un post X, ig = un post ou un commentaire Instagram, tendance = une tendance X (texte = le sujet), abonnes = les abonnés de Lucas qui bougent après un grand moment (sujet = ig ou x ; texte = le gain, « +180000 », qui arrive sur trois jours à partir de date et heure). Sur X, Lucas est @BAST0S135, un compte anonyme : personne ne sait que c'est lui ; ses abonnés X ne bougent que si un de ses posts tourne."
        },
        "compte": {
          "type": "string",
          "description": "monde : le pseudo du compte, sans @ (« atptour », « lequipe », un fan…), jamais Lucas."
        },
        "nom": {
          "type": "string",
          "description": "monde : le nom affiché du compte (« ATP Tour », « L'Équipe »)."
        },
        "verifie": {
          "type": "boolean",
          "description": "monde : compte certifié (officiels, médias, joueurs)."
        },
        "sujet": {
          "type": "string",
          "description": "monde : tennis, foot, nba, f1, rugby, hockey, actu, culture… Pour abonnes : ig ou x."
        },
        "reponse_a": {
          "type": "string",
          "description": "monde : pour répondre à Lucas, « me|<id> » (son tweet, sa réponse ou son post Insta, l'id vient de lireCarnet) ou « c|<id> » (son commentaire Insta). Pour écrire sous la réponse ou le commentaire de quelqu'un d'autre, reprends le replyTo de Lucas (replyH / replyU et replyTxt disent à qui et à quoi il répond). Sans reponse_a, c'est un post dans le fil."
        },
        "date": {
          "type": "string",
          "description": "msgs, mails et monde : la date d'arrivée, AAAA-MM-JJ, jamais après heure_partie."
        },
        "heure": {
          "type": "string",
          "description": "msgs, mails et monde : l'heure d'arrivée, HH:MM, jamais après heure_partie."
        }
      }
    }
  }
};

const TOOLS = [
  {
    name: "lireCarnet",
    title: "Lire le téléphone de Lucas",
    description: "À appeler au tout début de CHAQUE réponse, avant d'écrire. Renvoie heure_partie (l'heure de la partie) et nouveaux : ce que Lucas a fait sur son téléphone depuis ta dernière lecture (messages, posts, tweets, commentaires, mails, évènements). Traite-le comme s'il l'avait fait dans le récit. Ce qui est renvoyé ne revient pas à la lecture suivante.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false }
  },
  {
    name: "ecrireCarnet",
    title: "Écrire sur le téléphone de Lucas",
    description: "Envoie sur le téléphone de Lucas ce qu'il reçoit (messages WhatsApp ou Instagram, mails, évènements, posts et réponses des autres sur X et Instagram) au lieu de l'écrire en entier dans le récit, et avance l'heure de la partie. À appeler à la fin de chaque réponse, au moins avec heure_partie.",
    inputSchema: { type: "object", properties: ECRIRE_PROPS, additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
  }
];

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, GET, OPTIONS, DELETE", "Access-Control-Allow-Headers": "*", "Access-Control-Expose-Headers": "Mcp-Session-Id" };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

async function rpc(fn, body) {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: SB_KEY, "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(/code faux/.test(t) ? "code faux" : `carnet ${r.status} : ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : null;
}

async function callTool(code, name, args) {
  args = args || {};
  if (name === "lireCarnet") return await rpc("gpt_lire", { code });
  if (name === "ecrireCarnet") {
    const body = { code };
    if (args.heure_partie && typeof args.heure_partie === "object") body.heure_partie = args.heure_partie;
    body.elements = Array.isArray(args.elements) ? args.elements : [];
    return await rpc("gpt_ecrire", body);
  }
  throw new Error("outil inconnu : " + name);
}

async function answer(code, msg) {
  const { id, method, params } = msg || {};
  const isNotif = id === undefined || id === null;
  const ok = result => (isNotif ? null : { jsonrpc: "2.0", id, result });
  const err = (c, m) => (isNotif ? null : { jsonrpc: "2.0", id, error: { code: c, message: m } });
  switch (method) {
    case "initialize": {
      const asked = params && params.protocolVersion;
      return ok({ protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[1], capabilities: { tools: { listChanged: false } }, serverInfo: { name: "te4-phone", title: "TE4 Phone", version: "1.0.0" }, instructions: INSTRUCTIONS });
    }
    case "ping": return ok({});
    case "tools/list": return ok({ tools: TOOLS });
    case "resources/list": return ok({ resources: [] });
    case "resources/templates/list": return ok({ resourceTemplates: [] });
    case "prompts/list": return ok({ prompts: [] });
    case "tools/call": {
      try {
        const res = await callTool(code, params && params.name, params && params.arguments);
        return ok({ content: [{ type: "text", text: JSON.stringify(res) }] });
      } catch (e) {
        return ok({ content: [{ type: "text", text: "Erreur : " + (e && e.message ? e.message : String(e)) }], isError: true });
      }
    }
    default:
      if (typeof method === "string" && method.startsWith("notifications/")) return null;
      return err(-32601, "méthode inconnue : " + method);
  }
}

async function handle(req) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  const parts = new URL(req.url).pathname.split("/").filter(Boolean);
  const code = parts[parts.length - 1] || "";
  if (!/^[0-9a-f]{32}$/.test(code)) return new Response("Not found", { status: 404, headers: CORS });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { ...CORS, Allow: "POST" } });
  let body;
  try { body = await req.json(); } catch (e) { return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON illisible" } }, 400); }
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map(m => answer(code, m)))).filter(Boolean);
    return out.length ? json(out) : new Response(null, { status: 202, headers: CORS });
  }
  const out = await answer(code, body);
  return out ? json(out) : new Response(null, { status: 202, headers: CORS });
}

if (typeof Deno !== "undefined") Deno.serve(handle); else globalThis.__te4 = handle;
