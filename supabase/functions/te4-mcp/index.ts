// TE4 Phone — le serveur MCP du carnet (Supabase › Edge Functions › « te4-mcp »)
// ChatGPT appelle https://efgurlraktzabrtfufbf.supabase.co/functions/v1/te4-mcp/<code du GPT>
// Ce fichier ne contient aucun secret : le code arrive dans l'adresse, et la base le vérifie.

const SB_URL = "https://efgurlraktzabrtfufbf.supabase.co";
const SB_KEY = "sb_publishable_ReK4lBtvxCYPAus859xbnQ_BOYQ3vmX";
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const INSTRUCTIONS = "Le téléphone de Lucas dans sa partie. Au début de CHAQUE réponse, appelle lireCarnet : l'heure de la partie et ce que Lucas a fait sur son téléphone depuis ta dernière lecture ; traite-le comme s'il l'avait fait dans le récit. Ce que Lucas reçoit (messages WhatsApp ou Instagram, mails, évènements) s'envoie avec ecrireCarnet, pas en entier dans le récit : le récit en dit une ligne par notification. À la fin de chaque réponse, ecrireCarnet avec heure_partie, l'heure où tu t'arrêtes. La date et l'heure d'un élément ne dépassent jamais heure_partie. N'écris jamais de message de la part de Lucas. Les articles d'« À la une » d'ATP·WTA Live (en anglais, sur tout le circuit) s'écrivent aussi avec ecrireCarnet, type article. X et Instagram : le fil du monde s'écrit dans le chat (outil reseaux avant, regles « le fil des réseaux »), jamais dans le téléphone, qui ne montre que son compte. Quand lireCarnet donne « à écrire », écris-le avec ecrireCarnet, chacun à son heure : le serveur a choisi qui, quand et de quoi ; toi, les mots.";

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
            "monde",
            "article"
          ],
          "description": "msgs = message WhatsApp ou Instagram ; mails = mail ; events = évènement du calendrier ; monde = seulement ce que « à écrire » demande (un commentaire sous un post Instagram de Lucas, une réponse sous son tweet) et les abonnés (sujet abonnes) : le fil X et Instagram du monde s'écrit dans le chat (outil reseaux), jamais ici ; article = un article d'« À la une » (ATP·WTA Live), en anglais, sur tout le circuit (avant le premier article de la journée : outil regles, « article À la une »)."
        },
        "conv": {
          "type": "string",
          "description": "msgs : la conversation. WhatsApp : le contact ou le groupe, écrit exactement comme dans le téléphone (lireCarnet donne les noms des conversations). Pour répondre à un message de Lucas, reprends le conv de lireCarnet. Quelqu'un d'autre : son nom complet. Instagram : le pseudo du compte."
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
          "description": "msgs : le message tel que la personne l'écrit (sa langue, son ton, ses emojis). monde : le post, la réponse ou la tendance, tels que le compte les écrit. article : le corps de l'article en anglais, les paragraphes séparés par une ligne vide (350 à 900 mots selon le genre ; une brève, 60 à 300)."
        },
        "bal": {
          "type": "string",
          "enum": [
            "perso",
            "pro"
          ],
          "description": "mails : la boîte perso ou la boîte pro (partagée avec son agente)."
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
          "description": "monde : x = une réponse sous un tweet de Lucas, ig = un commentaire sous un de ses posts (seulement quand « à écrire » le demande), abonnes = les abonnés de Lucas qui bougent après un grand moment (sujet = ig ou x ; texte = le gain, « +180000 », qui arrive sur trois jours à partir de date et heure). Sur X, Lucas a un compte anonyme : personne ne sait que c'est lui ; ses abonnés X ne bougent que si un de ses posts tourne."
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
        "stats": {
          "type": "object",
          "description": "monde : les chiffres du post (repères : outil regles, « posts réseaux »). X : lk (likes), rt (reposts), rep (réponses), vues (« 48 k », « 1,2 M ») ; Instagram : lk et com (le total des commentaires) ; une réponse : lk. Sans stats, le post affiche 0.",
          "properties": {
            "lk": { "type": "number" },
            "rt": { "type": "number" },
            "rep": { "type": "number" },
            "vues": { "type": "string" },
            "com": { "type": "number" }
          }
        },
        "media": {
          "type": "object",
          "description": "monde, facultatif : une carte sous un post X. video : l (le titre), d (la durée, « 0:42 ») ; vs : a et b (les noms en majuscules), ar et br (une ligne sous chaque nom), fa et fb (les drapeaux), mid (« VS » ou le tour) ; stat : a et b (deux chiffres) ; meme : l et r (deux légendes) ; meme1 : l (des emojis). Jamais de photo.",
          "properties": {
            "type": { "type": "string", "enum": ["video", "vs", "stat", "meme", "meme1"] },
            "l": { "type": "string" },
            "d": { "type": "string" },
            "a": { "type": "string" },
            "b": { "type": "string" },
            "ar": { "type": "string" },
            "br": { "type": "string" },
            "fa": { "type": "string" },
            "fb": { "type": "string" },
            "mid": { "type": "string" },
            "r": { "type": "string" }
          }
        },
        "titre": {
          "type": "string",
          "description": "article : le titre, en anglais, au présent, court (sur le modèle « X edges Y to reach the semi-finals »)."
        },
        "chapo": {
          "type": "string",
          "description": "article : la ligne de chapô sous le titre (ATP ; facultatif pour la WTA)."
        },
        "genre": {
          "type": "string",
          "enum": [
            "match-report",
            "match-reaction",
            "preview",
            "rankings",
            "draw",
            "news",
            "feature"
          ],
          "description": "article : match-report (ATP), match-reaction (WTA), preview, rankings (le lundi), draw (au tirage), news (brève, annonce), feature (portrait, « Did you know? »)."
        },
        "circuit": {
          "type": "string",
          "enum": [
            "ATP",
            "WTA"
          ],
          "description": "article : ATP ou WTA (celui qui publie)."
        },
        "surtitre": {
          "type": "string",
          "description": "article : le petit mot au-dessus du titre (« Match Reaction », « Rankings Watch », « Preview »), facultatif."
        },
        "auteur": {
          "type": "string",
          "description": "article : « ATP Staff » ou « WTA Staff » (jamais un vrai journaliste)."
        },
        "date": {
          "type": "string",
          "description": "msgs, mails, monde et article : la date d'arrivée, AAAA-MM-JJ, jamais après heure_partie."
        },
        "heure": {
          "type": "string",
          "description": "msgs, mails, monde et article : l'heure d'arrivée, HH:MM, jamais après heure_partie."
        }
      }
    }
  }
};

const TOOLS = [
  {
    name: "lireCarnet",
    title: "Lire le téléphone de Lucas",
    description: "À appeler au tout début de CHAQUE réponse, avant d'écrire. Renvoie heure_partie (l'heure de la partie), nouveaux : ce que Lucas a fait sur son téléphone depuis ta dernière lecture (messages, posts, tweets, commentaires, mails, évènements), et resultatsWTA : les matchs WTA finis depuis ta dernière lecture. Ce que Lucas a fait, traite-le comme s'il l'avait fait dans le récit. Ce qui est renvoyé ne revient pas à la lecture suivante.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false }
  },
  {
    name: "ecrireCarnet",
    title: "Écrire sur le téléphone de Lucas",
    description: "Envoie sur le téléphone de Lucas ce qu'il reçoit (messages WhatsApp ou Instagram, mails, évènements ; et, seulement quand « à écrire » le demande, un commentaire sous un de ses posts Instagram ou une réponse sous son tweet) au lieu de l'écrire en entier dans le récit, et avance l'heure de la partie. Le fil X et Instagram des autres s'écrit dans le chat (outil reseaux), jamais ici. À appeler à la fin de chaque réponse, au moins avec heure_partie.",
    inputSchema: { type: "object", properties: ECRIRE_PROPS, additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
  },
  {
    name: "nouvelleJournee",
    title: "Le brief du matin",
    description: "Avant chaque nouvelle date, au réveil de Lucas : tire l'UE et la pluie (même tirage qu'avant), et renvoie le brief de la journée (météo, UE et sa piste, calendrier, programme et ordre de jeu de demain, à relire, suspens, qui est là, qui croiser, salle de presse, vie du circuit). Le brief est pour toi : rien ne s'en dit tel quel dans le récit. Le même jour, un deuxième appel renvoie le même brief.",
    inputSchema: { type: "object", required: ["date", "ville"], additionalProperties: false, properties: {
      date: { type: "string", description: "La nouvelle date, AAAA-MM-JJ" },
      ville: { type: "string", description: "La ville où Lucas se réveille (jour de voyage : la ville d'arrivée), écrite comme dans le CALENDRIER" },
      avec_compagne: { type: "boolean", description: "true si elle est avec lui ce jour-là, false sinon (sinon : d'après la base)" },
      voyage: { type: "boolean", description: "true pour un jour de voyage" },
      refaire: { type: "boolean", description: "true seulement si l'utilisateur demande de refaire le brief du jour" }
    } },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "regles",
    title: "Relire une règle des sources",
    description: "Renvoie, mot pour mot, les passages des sources qui parlent d'un sujet (« conférence de presse », « le match de ma compagne », « langues », « arrêts », « météo », « sponsors », « monde » pour le sport hors tennis déjà joué ou fixé…). À appeler quand un moment arrive (avant une conférence, un match, une scène avec quelqu'un) ou en cas de doute. Les sources entières restent la référence ; ce qui a été décidé dans le chat depuis prime.",
    inputSchema: { type: "object", required: ["sujet"], additionalProperties: false, properties: {
      sujet: { type: "string", description: "Le sujet, en quelques mots" },
      n: { type: "integer", description: "Nombre de passages (3 par défaut, 8 au plus)" },
      source: { type: "string", enum: ["toutes", "etat"], description: "etat : chercher seulement dans l'ETAT" }
    } },
    annotations: { readOnlyHint: true, openWorldHint: false }
  },
  {
    name: "archives",
    title: "Chercher dans les archives",
    description: "Cherche dans les archives de la partie (2023 à aujourd'hui, journée par journée) : une personne, un lieu, un souvenir, une promesse, « la dernière fois que… ». Renvoie des extraits datés ; avec id, renvoie la journée entière. Ce qui n'est pas dans les archives ne s'invente pas.",
    inputSchema: { type: "object", additionalProperties: false, properties: {
      question: { type: "string", description: "Ce que tu cherches (des noms, un lieu, un sujet)" },
      du: { type: "string", description: "À partir de cette date (AAAA-MM-JJ), facultatif" },
      au: { type: "string", description: "Jusqu'à cette date (AAAA-MM-JJ), facultatif" },
      n: { type: "integer", description: "Nombre de résultats (5 par défaut)" },
      id: { type: "string", description: "L'id d'un résultat, pour le lire en entier" }
    } },
    annotations: { readOnlyHint: true, openWorldHint: false }
  },
  {
    name: "resultatsATP",
    title: "Verser l'ATP du jeu dans la base",
    description: "Quand l'utilisateur te donne l'ATP du jeu (capture du tableau d'un tournoi, ou les résultats d'un tour), recopie-le ici, sans rien inventer : le tableau du premier tour de haut en bas, avec les « BYE », puis les résultats au fil des jours. Le serveur reconnaît les noms, place chaque match dans le tableau et dit ce qui reste à jouer ; le téléphone et le brief du matin s'en servent. Jamais pour la WTA (le serveur la joue lui-même).",
    inputSchema: { type: "object", required: ["tournoi"], additionalProperties: false, properties: {
      tournoi: { type: "string", description: "Le tournoi, comme dans le CALENDRIER (« Roland-Garros », « Halle »)" },
      tableau: { type: "array", description: "Le premier tour, de haut en bas : une paire [joueur du haut, joueur du bas] par ligne, « BYE » compris", items: { type: "array", items: { type: "string" } } },
      matchs: { type: "array", description: "Les résultats : chaque match avec ses deux joueurs, le vainqueur et le score tel qu'il est écrit", items: { type: "object", properties: {
        a: { type: "string" }, b: { type: "string" }, vainqueur: { type: "string" }, score: { type: "string" },
        tour: { type: "string", description: "Facultatif (T1, T2, T3, 8e, QF, SF, F)" }, date: { type: "string", description: "Facultatif : le jour du match, AAAA-MM-JJ (par défaut, la date de la partie)" } } } },
      annee: { type: "integer", description: "Facultatif : l'année (par défaut, celle de la partie)" },
      date: { type: "string", description: "Facultatif : le jour des résultats, AAAA-MM-JJ" }
    } },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "matchCompagne",
    title: "Le match de ta compagne",
    description: "Juste avant le premier point de son match (jamais avant) : le serveur trouve son match dans le tableau, joue la blessure puis le match avec le moteur des matchs du serveur, l'écrit dans le tableau et renvoie le vrai score, la réf et les notes du match, point par point (qui gagne chaque point et comment, les balles de break, de set et de match, puis les stats). Raconte-le une réponse par set, point par point, à partir de ces notes, comme les notes que le joueur donne pour ses propres matchs : tu mets en scène, sans changer ni ajouter un point. Un deuxième appel le même jour renvoie le même résultat. Les modificateurs (forme, fatigue…) se décident avant l'appel, avec les règles de LES MATCHS ET LES MÉDIAS § 3 ter, et ne changent plus.",
    inputSchema: { type: "object", additionalProperties: false, properties: {
      adversaire: { type: "string", description: "Son adversaire, pour vérifier (facultatif)" },
      modificateurs: { type: "object", description: "Ses modificateurs du jour, par exemple { \"forme\": 10, \"fatigue\": -5 } (la surface, le domicile, l'âge viennent déjà de la base)", additionalProperties: { type: "number" } },
      modificateurs_adversaire: { type: "object", description: "Ceux de l'adversaire, si les règles en donnent", additionalProperties: { type: "number" } },
      date: { type: "string", description: "Facultatif : le jour du match, AAAA-MM-JJ (par défaut, la date de la partie)" },
      forcer: { type: "boolean", description: "true seulement pour jouer un match avant le jour prévu par le programme" }
    } },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "simulerMatch",
    title: "Simuler un autre match",
    description: "Pour un match que ni le jeu ni le serveur ne jouent : une exhibition, un match de Laver Cup sans le joueur, un match qu'on veut voir. Même moteur que les matchs du serveur (blessure puis match, même clé : date, ville, tour) : renvoie le vrai score, la réf et les notes du match point par point ; le même appel redonne le même score. Jamais pour un match du tableau WTA (le serveur le joue) ni pour le match de ta compagne (matchCompagne).",
    inputSchema: { type: "object", required: ["a", "b", "ville"], additionalProperties: false, properties: {
      a: { type: "string" }, b: { type: "string" },
      ville: { type: "string", description: "Comme dans le CALENDRIER (« Londres », « Riyad »)" },
      date: { type: "string", description: "Facultatif : AAAA-MM-JJ (par défaut, la date de la partie)" },
      tour: { type: "string", description: "Q1, Q2, Q3, R1, R2, R3, R4, QF, SF, F ou RR (par défaut RR : exhibitions, poules)" },
      sets_gagnants: { type: "integer", description: "2 (par défaut) ou 3" },
      super_tie_break: { type: "boolean", description: "true : un super jeu décisif à la place du dernier set" },
      rang_a: { type: "integer", description: "Le rang à prendre si a n'est pas au classement (une légende, une regen)" },
      rang_b: { type: "integer" },
      modificateurs_a: { type: "object", additionalProperties: { type: "number" } },
      modificateurs_b: { type: "object", additionalProperties: { type: "number" } }
    } },
    annotations: { readOnlyHint: true, openWorldHint: false }
  },
  {
    name: "relation",
    title: "Les relations avec les joueurs et joueuses",
    description: "Deux jauges par personne (0 à 100, 50 = neutre) : « toi » (ce que le joueur pense d'elle) et « lui/elle » (ce qu'elle pense de lui), avec un palier en mots (inséparables, amis, bonne entente, cordial, distant, tendu, ennemis). « lire » : la relation et les derniers moments, avant une vraie scène avec quelqu'un. « noter » : après chaque vrai moment (conversation, geste, ce qu'il dit d'eux en conférence, un message, un incident en match, une équipe finie ensemble), un petit écart et sa raison : ±1 petit moment, ±2 ou 3 vrai moment, ±5 grand moment (rare) ; le serveur plafonne (±5 par moment, ±8 par jour) ; une relation naît à la première vraie conversation. « autres » : un lien marquant entre deux autres joueurs (clash, amitié). Jamais de chiffre ni de « jauge » dans le récit.",
    inputSchema: { type: "object", required: ["action"], additionalProperties: false, properties: {
      action: { type: "string", enum: ["lire", "noter", "autres"] },
      nom: { type: "string", description: "La personne (lire, noter)" },
      noms: { type: "array", items: { type: "string" }, description: "Plusieurs personnes à lire d'un coup" },
      toi: { type: "integer", description: "noter : l'écart sur ce que le joueur pense d'elle (souvent 0 : c'est lui qui le montre dans le chat)" },
      lui: { type: "integer", description: "noter : l'écart sur ce qu'elle pense de lui" },
      en_match: { type: "boolean", description: "noter : le moment s'est passé pendant un match (un incident sur le court)" },
      a: { type: "string" }, b: { type: "string" }, ecart: { type: "integer", description: "autres : l'écart entre a et b" },
      pourquoi: { type: "string", description: "noter, autres : la raison, en quelques mots (obligatoire)" },
      date: { type: "string", description: "Facultatif : AAAA-MM-JJ (par défaut, la date de la partie)" },
      circuit: { type: "string", enum: ["ATP", "WTA"], description: "Facultatif, pour une personne hors des classements" }
    } },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false }
  },
  {
    name: "anonymat",
    title: "L'anonymat du compte X du joueur",
    description: "Son compte X anonyme : personne ne sait que c'est lui. Une jauge de 0 (personne ne se doute) à 100 (grillé : personne ne peut le prouver, mais tout le monde « sait »), avec un palier qui dit ce que fait le monde (posts, réponses, presse, proches). « lire » : le chiffre, le palier et les derniers mouvements. « noter » : après un post ou une réponse de lui sur ce compte qui laisse un indice (un post ordinaire ne se note pas), avec la raison : petit (+2 à +5), gros (+10 à +20), enorme (une énorme erreur : 80 ou plus d'un coup), baisse (−1 à −15 : une fausse piste crédible). Le serveur plafonne (+25 par jour hors énorme erreur) et fait passer le temps. Jamais de chiffre ni de « jauge » dans le récit.",
    inputSchema: { type: "object", required: ["action"], additionalProperties: false, properties: {
      action: { type: "string", enum: ["lire", "noter"] },
      sorte: { type: "string", enum: ["petit", "gros", "enorme", "baisse"], description: "noter : la taille de l'indice" },
      ecart: { type: "integer", description: "noter : l'écart (le serveur le ramène dans les bornes de la sorte)" },
      raison: { type: "string", description: "noter : l'indice, en quelques mots (obligatoire)" },
      date: { type: "string", description: "Facultatif : AAAA-MM-JJ (par défaut, la date de la partie)" }
    } },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false }
  },
  {
    name: "cote",
    title: "Sa cote dans son pays (cachée) et le débat du moment",
    description: "Comment son pays le voit : la sympathie et le respect (cachés), le grand public, les fans de tennis, le milieu fédéral, les jeunes, et le débat du moment s'il y en a un (le brief du matin le dit aussi). Le seul chiffre public, c'est le grand sondage de fin d'année (son rang), que le serveur sort tout seul. « lire » : où il en est. « noter » : après un moment qui compte dans son pays, avec la raison : punchline, humilite, geste, exploit, clash, federation, refus-equipe, retour-equipe, exhibition-argent, politique, polemique, vie-privee. Le serveur décide de combien ça bouge et si ça lance un débat ; ses matchs, ses titres et les semaines de Coupe Davis, il les voit tout seul. Jamais un chiffre ni le mot « cote » dans le récit.",
    inputSchema: { type: "object", required: ["action"], additionalProperties: false, properties: {
      action: { type: "string", enum: ["lire", "noter"] },
      moment: { type: "string", enum: ["punchline", "humilite", "geste", "exploit", "clash", "federation", "refus-equipe", "retour-equipe", "exhibition-argent", "politique", "polemique", "vie-privee"], description: "noter : la sorte de moment" },
      raison: { type: "string", description: "noter : ce qui s'est passé, en quelques mots (obligatoire)" },
      date: { type: "string", description: "Facultatif : AAAA-MM-JJ (par défaut, la date de la partie)" }
    } },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false }
  },
  {
    name: "reseaux",
    title: "Le fil X et Instagram (dans le chat)",
    description: "Quand Lucas ouvre X ou Instagram (« twitter », « insta », un post à lui) : AVANT d'écrire le fil dans le chat, action matiere : ce qui s'est passé depuis le dernier fil (les matchs et ce qui fait parler, les classements, l'ordre de jeu publié), qui a parlé et où, ce qui tourne déjà, qui réagit, la taille du fil. APRÈS l'avoir écrit, action trace : les mèmes et les gros posts qui ont tourné, pour que le monde s'en souvienne. Le fil s'écrit dans le chat, jamais dans le téléphone.",
    inputSchema: { type: "object", required: ["action"], additionalProperties: false, properties: {
      action: { type: "string", enum: ["matiere", "trace"] },
      plateforme: { type: "string", enum: ["x", "ig"], description: "Par défaut x" },
      depuis_hier: { type: "boolean", description: "matiere : les dernières 24 heures, même s'il y a eu un fil depuis" },
      memes: { type: "array", items: { type: "string" }, description: "trace : les blagues, mèmes et formules qui ont tourné (quelques mots chacun)" },
      posts: { type: "array", items: { type: "string" }, description: "trace : les posts qui ont le plus tourné, « @compte : le texte (chiffres) »" },
      chiffres: { type: "string", description: "trace : les chiffres qui comptent (vues, tendances), facultatif" }
    } },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false }
  },
  {
    name: "technique",
    title: "Une technique secrète (sa maîtrise)",
    description: "Une technique que Lucas a inventée et qu'il n'a montrée qu'à quelques personnes (le nouveau retour). « lire » : où en est chacun (un palier, ce qui se voit en match), qui le sait. « noter » : après une séance où quelqu'un la travaille, un essai, ou un match où elle s'en sert, avec la qualité (bonne, moyenne, mauvaise) : la maîtrise progresse selon sa façon d'apprendre (vite, quelques séances, ou elle galère), une journée ne fait pas tout. Le moteur des matchs en tient compte (matchCompagne). Personne d'autre ne l'apprend sans qu'on la lui montre. Jamais de chiffre ni de « jauge » dans le récit.",
    inputSchema: { type: "object", required: ["action"], additionalProperties: false, properties: {
      action: { type: "string", enum: ["lire", "noter"] },
      qui: { type: "string", description: "noter : la personne (son prénom suffit)" },
      quoi: { type: "string", enum: ["seance", "essai", "match"], description: "noter : une séance de travail, un essai rapide, ou un match où elle s'en sert" },
      qualite: { type: "string", enum: ["bonne", "moyenne", "mauvaise"], description: "noter : comment ça s'est passé (par défaut moyenne)" },
      note: { type: "string", description: "noter : une phrase sur ce qui s'est passé, facultatif" }
    } },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false }
  },
  {
    name: "tableau",
    title: "Le tableau d'un tournoi",
    description: "Le tableau et les scores d'un tournoi de la partie (ATP ou WTA, de cette année ou d'une autre) : qui a battu qui, à quel tour, le score et le jour, ce qui reste à jouer, et le parcours d'une joueuse ou d'un joueur. À appeler chaque fois qu'un résultat d'un autre jour compte dans le récit (un récapitulatif, une question de journaliste, un fil X) : un score ne se devine jamais.",
    inputSchema: { type: "object", required: ["tournoi"], additionalProperties: false, properties: {
      tournoi: { type: "string", description: "Le tournoi, comme dans le CALENDRIER (« Roland-Garros », « Berlin »)" },
      circuit: { type: "string", enum: ["ATP", "WTA"], description: "Facultatif : un seul circuit (sinon les deux)" },
      annee: { type: "integer", description: "Facultatif : l'année (par défaut, celle de la partie)" },
      tour: { type: "string", description: "Facultatif : à partir de ce tour (T1, T2, T3, 8e, QF, SF, F ; par défaut les huitièmes)" },
      joueur: { type: "string", description: "Facultatif : son parcours dans le tournoi" },
      deroule: { type: "boolean", description: "Avec joueur (et tour) : le déroulé de ses matchs, set par set (qui breake et quand, qui sert pour le set, les jeux décisifs), toujours le même, qui colle au score" }
    } },
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false }
  },
  {
    name: "classement",
    title: "Les classements ATP et WTA",
    description: "Le classement en vigueur à la date de la partie (celui du dernier lundi) : l'ATP vient du jeu, la WTA est recalculée par le serveur chaque lundi. Technique ou Race. Un top N (par défaut 20, 200 au plus), une tranche de rangs (de, a), ou des noms (le nom de famille seul suffit s'il est unique) : rang, pays, âge, points, et le mouvement depuis la semaine d'avant. À appeler chaque fois qu'un rang ou un nombre de points compte dans le récit (une conférence, un article, un tableau, une adversaire de ta compagne) : ne jamais deviner un classement.",
    inputSchema: { type: "object", additionalProperties: false, properties: {
      circuit: { type: "string", enum: ["ATP", "WTA"], description: "Par défaut ATP" },
      type: { type: "string", enum: ["technique", "race"], description: "Par défaut technique (le classement sur 52 semaines)" },
      n: { type: "integer", description: "Le top N (par défaut 20, 200 au plus)" },
      de: { type: "integer", description: "Facultatif : à partir de ce rang" },
      a: { type: "integer", description: "Facultatif : jusqu'à ce rang" },
      noms: { type: "array", items: { type: "string" }, description: "Facultatif : des noms (au lieu d'un top)" },
      date: { type: "string", description: "Facultatif : AAAA-MM-JJ, pour un classement passé (par défaut, la date de la partie)" }
    } },
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false }
  }
];

// ==== LE BRIEF DU MATIN : généré depuis le dossier jour/ par construire.py (ne pas modifier ici) ====
// --- 01-hasard.js ---
{
// TE4 2.0 — étape 3 : le hasard du serveur, identique au Python des sources.
// SHA-256 et SHA-512 synchrones, et random.Random de Python (Mersenne Twister, graine texte) :
// le même tirage donne le même résultat ici et dans le code des INSTRUCTIONS ou de SIMULATION DES MATCHS.

const J = (typeof globalThis !== "undefined" && globalThis.__TE4J) || {};
if (typeof globalThis !== "undefined") globalThis.__TE4J = J;

J.utf8 = s => new TextEncoder().encode(s);

J.sha256 = function (msg) {
  const b = typeof msg === "string" ? J.utf8(msg) : msg;
  const K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const l = b.length, nb = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(nb);
  m.set(b); m[l] = 0x80;
  const bits = l * 8; for (let i = 0; i < 8; i++) m[nb - 1 - i] = Math.floor(bits / Math.pow(2, 8 * i)) & 255;
  const w = new Uint32Array(64);
  for (let o = 0; o < nb; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = (m[o + 4 * i] << 24) | (m[o + 4 * i + 1] << 16) | (m[o + 4 * i + 2] << 8) | m[o + 4 * i + 3];
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], c = w[i - 2];
      const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
      const s1 = ((c >>> 17) | (c << 15)) ^ ((c >>> 19) | (c << 13)) ^ (c >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b2, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const mj = (a & b2) ^ (a & c) ^ (b2 & c);
      const t2 = (S0 + mj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b2; b2 = a; a = (t1 + t2) >>> 0;
    }
    H[0] += a; H[1] += b2; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  return Array.from(H, x => x.toString(16).padStart(8, "0")).join("");
};

// SHA-512 avec des BigInt (sert seulement à la graine texte de random.Random)
J.sha512bytes = function (b) {
  const M = (1n << 64n) - 1n;
  const K = ["428a2f98d728ae22", "7137449123ef65cd", "b5c0fbcfec4d3b2f", "e9b5dba58189dbbc", "3956c25bf348b538", "59f111f1b605d019", "923f82a4af194f9b", "ab1c5ed5da6d8118", "d807aa98a3030242", "12835b0145706fbe", "243185be4ee4b28c", "550c7dc3d5ffb4e2", "72be5d74f27b896f", "80deb1fe3b1696b1", "9bdc06a725c71235", "c19bf174cf692694", "e49b69c19ef14ad2", "efbe4786384f25e3", "0fc19dc68b8cd5b5", "240ca1cc77ac9c65", "2de92c6f592b0275", "4a7484aa6ea6e483", "5cb0a9dcbd41fbd4", "76f988da831153b5", "983e5152ee66dfab", "a831c66d2db43210", "b00327c898fb213f", "bf597fc7beef0ee4", "c6e00bf33da88fc2", "d5a79147930aa725", "06ca6351e003826f", "142929670a0e6e70", "27b70a8546d22ffc", "2e1b21385c26c926", "4d2c6dfc5ac42aed", "53380d139d95b3df", "650a73548baf63de", "766a0abb3c77b2a8", "81c2c92e47edaee6", "92722c851482353b", "a2bfe8a14cf10364", "a81a664bbc423001", "c24b8b70d0f89791", "c76c51a30654be30", "d192e819d6ef5218", "d69906245565a910", "f40e35855771202a", "106aa07032bbd1b8", "19a4c116b8d2d0c8", "1e376c085141ab53", "2748774cdf8eeb99", "34b0bcb5e19b48a8", "391c0cb3c5c95a63", "4ed8aa4ae3418acb", "5b9cca4f7763e373", "682e6ff3d6b2b8a3", "748f82ee5defb2fc", "78a5636f43172f60", "84c87814a1f0ab72", "8cc702081a6439ec", "90befffa23631e28", "a4506cebde82bde9", "bef9a3f7b2c67915", "c67178f2e372532b", "ca273eceea26619c", "d186b8c721c0c207", "eada7dd6cde0eb1e", "f57d4f7fee6ed178", "06f067aa72176fba", "0a637dc5a2c898a6", "113f9804bef90dae", "1b710b35131c471b", "28db77f523047d84", "32caab7b40c72493", "3c9ebe0a15c9bebc", "431d67c49c100d4c", "4cc5d4becb3e42b6", "597f299cfc657e2a", "5fcb6fab3ad6faec", "6c44198c4a475817"].map(x => BigInt("0x" + x));
  let H = ["6a09e667f3bcc908", "bb67ae8584caa73b", "3c6ef372fe94f82b", "a54ff53a5f1d36f1", "510e527fade682d1", "9b05688c2b3e6c1f", "1f83d9abfb41bd6b", "5be0cd19137e2179"].map(x => BigInt("0x" + x));
  const rotr = (x, n) => ((x >> BigInt(n)) | (x << BigInt(64 - n))) & M;
  const l = b.length, nb = ((l + 17 + 127) >> 7) << 7, m = new Uint8Array(nb);
  m.set(b); m[l] = 0x80;
  let bits = BigInt(l) * 8n; for (let i = 0; i < 16; i++) { m[nb - 1 - i] = Number(bits & 255n); bits >>= 8n; }
  for (let o = 0; o < nb; o += 128) {
    const w = new Array(80);
    for (let i = 0; i < 16; i++) { let v = 0n; for (let j = 0; j < 8; j++) v = (v << 8n) | BigInt(m[o + 8 * i + j]); w[i] = v; }
    for (let i = 16; i < 80; i++) {
      const s0 = rotr(w[i - 15], 1) ^ rotr(w[i - 15], 8) ^ (w[i - 15] >> 7n);
      const s1 = rotr(w[i - 2], 19) ^ rotr(w[i - 2], 61) ^ (w[i - 2] >> 6n);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) & M;
    }
    let [a, b2, c, d, e, f, g, h] = H;
    for (let i = 0; i < 80; i++) {
      const S1 = rotr(e, 14) ^ rotr(e, 18) ^ rotr(e, 41);
      const ch = (e & f) ^ (~e & M & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) & M;
      const S0 = rotr(a, 28) ^ rotr(a, 34) ^ rotr(a, 39);
      const mj = (a & b2) ^ (a & c) ^ (b2 & c);
      const t2 = (S0 + mj) & M;
      h = g; g = f; f = e; e = (d + t1) & M; d = c; c = b2; b2 = a; a = (t1 + t2) & M;
    }
    H = [a, b2, c, d, e, f, g, h].map((x, i) => (H[i] + x) & M);
  }
  const out = new Uint8Array(64);
  H.forEach((x, i) => { for (let j = 0; j < 8; j++) out[8 * i + j] = Number((x >> BigInt(56 - 8 * j)) & 255n); });
  return out;
};

// random.Random(graine texte) de Python 3 : graine = int(texte + sha512(texte)), init_by_array, genrand_res53
J.PyRandom = function (seedStr) {
  const mt = new Uint32Array(624); let mti = 625;
  const init_genrand = s => { mt[0] = s >>> 0; for (mti = 1; mti < 624; mti++) { const p = mt[mti - 1] ^ (mt[mti - 1] >>> 30); mt[mti] = (Math.imul(1812433253, p) + mti) >>> 0; } };
  const init_by_array = key => {
    init_genrand(19650218); let i = 1, j = 0; const n = key.length;
    for (let k = Math.max(624, n); k; k--) {
      const p = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = ((mt[i] ^ Math.imul(p, 1664525)) + key[j] + j) >>> 0; i++; j++;
      if (i >= 624) { mt[0] = mt[623]; i = 1; } if (j >= n) j = 0;
    }
    for (let k = 623; k; k--) {
      const p = mt[i - 1] ^ (mt[i - 1] >>> 30);
      mt[i] = ((mt[i] ^ Math.imul(p, 1566083941)) - i) >>> 0; i++;
      if (i >= 624) { mt[0] = mt[623]; i = 1; }
    }
    mt[0] = 0x80000000;
  };
  const genrand = () => {
    if (mti >= 624) {
      for (let kk = 0; kk < 624; kk++) {
        const y = (mt[kk] & 0x80000000) | (mt[(kk + 1) % 624] & 0x7fffffff);
        mt[kk] = mt[(kk + 397) % 624] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0);
      }
      mti = 0;
    }
    let y = mt[mti++];
    y ^= y >>> 11; y ^= (y << 7) & 0x9d2c5680; y ^= (y << 15) & 0xefc60000; y ^= y >>> 18;
    return y >>> 0;
  };
  // la graine : les octets du texte suivis de son SHA-512, lus comme un entier big-endian, découpé en mots de 32 bits (poids faible d'abord)
  const tb = J.utf8(seedStr), hb = J.sha512bytes(tb), all = new Uint8Array(tb.length + 64);
  all.set(tb); all.set(hb, tb.length);
  const key = [];
  for (let end = all.length; end > 0; end -= 4) {
    let v = 0; for (let q = Math.max(0, end - 4); q < end; q++) v = (v * 256) + all[q];
    key.push(v >>> 0);
  }
  while (key.length > 1 && key[key.length - 1] === 0) key.pop();
  init_by_array(key);
  let gaussNext = null;
  const r = {
    random() { const a = genrand() >>> 5, b = genrand() >>> 6; return (a * 67108864 + b) / 9007199254740992; },
    getrandbits(k) { return genrand() >>> (32 - k); },
    randbelow(n) { const k = Math.floor(Math.log2(n)) + 1; let x = r.getrandbits(k); while (x >= n) x = r.getrandbits(k); return x; },
    choice(seq) { return seq[r.randbelow(seq.length)]; },
    randrange(a, b) { return a + r.randbelow(b - a); },
    gauss(mu, sigma) {
      let z = gaussNext; gaussNext = null;
      if (z === null) { const x2pi = r.random() * 2 * Math.PI, g2rad = Math.sqrt(-2 * Math.log(1 - r.random())); z = Math.cos(x2pi) * g2rad; gaussNext = Math.sin(x2pi) * g2rad; }
      return mu + z * sigma;
    }
  };
  return r;
};

// round(x, n) de Python (pas d'égalité possible avec nos nombres : toFixed suffit)
J.pyRound = (x, n) => parseFloat(x.toFixed(n));
// un nombre stable entre 0 et 1 tiré d'un texte (pour tout ce qui n'a pas besoin du Python)
J.h01 = s => parseInt(J.sha256(s).slice(0, 8), 16) / 4294967296;
J.rng = s => J.PyRandom(s);
}
// --- 02-tirages.js ---
{
// TE4 2.0 — étape 3 : les tirages du jour (UE, pluie, météo) et le choix de la piste.
const J = globalThis.__TE4J;

// ---------- 1. UE + pluie : exactement le code des INSTRUCTIONS (§ 8) ----------
// for c,p in (("PETIT",.27),("GROS",.02),("MEGA",.001),(v,m)): x=int(sha256(f"TE4-HISTORY-UE-A-V1|{d}|{c}").hexdigest()[:8],16)/2**32
J.tirageUE = function (date, ville, m) {
  const x = c => parseInt(J.sha256(`TE4-HISTORY-UE-A-V1|${date}|${c}`).slice(0, 8), 16) / 4294967296;
  const out = { PETIT: x("PETIT") < 0.27, GROS: x("GROS") < 0.02, MEGA: x("MEGA") < 0.001 };
  const v = "PLUIE " + ville, xp = x(v);
  out.pluie = xp < m; out.intensite = J.pyRound(xp / m, 2); out.cle = v; out.m = m;
  out.ue = out.MEGA ? "MEGA" : out.GROS ? "GROS" : out.PETIT ? "PETIT" : null;
  return out;
};

// ---------- 2. Les zones de climat (TENNIS_ET_MONDE § 12) ----------
J.ZONES = {
  desert: { villes: ["Indian Wells", "Palm Springs", "Doha", "Dubaï", "Riyad", "Djeddah", "Abu Dhabi"], seuils: [0.80, 0.97, 9], m: () => 0.05 },
  med: { villes: ["Antibes", "Cap d'Antibes", "Juan-les-Pins", "Monaco", "Monte-Carlo", "Roquebrune-Cap-Martin", "Nice", "Cannes", "Madrid", "Rome", "Barcelone", "Majorque", "Bonifacio", "Marseille", "Athènes", "Umag", "Bastad", "Båstad"], seuils: [0.45, 0.80, 0.95],
    m: mois => (mois >= 6 && mois <= 8) ? 0.07 : (mois >= 9 && mois <= 11) ? 0.23 : 0.2 },
  ocean: { villes: ["Paris", "Londres", "Wimbledon", "Queen's", "Queen’s", "Roehampton", "Eastbourne", "'s-Hertogenbosch", "’s-Hertogenbosch", "Rosmalen", "Rotterdam", "Brighton", "Northampton", "Nottingham", "Lyon", "Bordeaux", "Metz", "Anvers", "Antwerp", "Bruxelles"], seuils: [0.55, 0.90, 0.99],
    m: mois => (mois >= 6 && mois <= 8) ? 0.27 : 0.3 },
  continent: { villes: ["Stuttgart", "Munich", "Halle", "Hambourg", "Hamburg", "Vienne", "Gstaad", "Moscou", "Montréal", "Toronto", "Cincinnati", "Mason", "Berlin", "Bad Homburg", "Bâle", "Basel", "Kitzbühel", "Prague", "Iași", "Stockholm", "Turin", "Genève", "Astana", "Almaty"], seuils: [0.40, 0.75, 0.93],
    m: mois => (mois >= 3 && mois <= 8) ? 0.35 : 0.3 },
  humide: { villes: ["Miami", "Washington", "Washington DC", "New York", "Flushing Meadows", "Shanghai", "Wuhan", "Tokyo", "Pékin", "Brisbane", "Atlanta", "Winston-Salem", "Chengdu", "Zhuhai", "Singapour", "Séoul", "Ningbo", "Osaka", "Guangzhou", "Hong Kong", "Manille", "Charlotte", "Memphis", "Monterrey", "Guadalajara", "São Paulo", "Newport", "Delray Beach", "Houston", "Acapulco"], seuils: [0.30, 0.65, 0.90],
    m: (mois, ville) => {
      if (/Miami/.test(ville) && mois === 3) return 0.13;
      if (/Pékin/.test(ville) && mois >= 9 && mois <= 11) return 0.1;
      if (/Shanghai|Wuhan/.test(ville) && mois === 10) return 0.25;
      return (mois >= 6 && mois <= 8) ? 0.3 : 0.25;
    } },
  australie: { villes: ["Melbourne", "Adélaïde", "Hobart", "Sydney", "Perth", "Auckland"], seuils: [0.50, 0.85, 0.97], m: () => 0.2 }
};
J.zoneDe = function (ville) {
  const v = (ville || "").toLowerCase();
  for (const [z, d] of Object.entries(J.ZONES)) if (d.villes.some(x => v.includes(x.toLowerCase()))) return z;
  return "ocean";
};
J.mPluie = (ville, mois) => { const z = J.zoneDe(ville); return J.pyRound(J.ZONES[z].m(mois, ville), 3); };
J.intensiteTexte = function (zone, i) {
  const s = J.ZONES[zone].seuils;
  return i < s[0] ? "faible" : i < s[1] ? "modérée" : i < s[2] ? "forte" : "très forte";
};

// ---------- 3. Les normales (température maximale moyenne, °C, janvier → décembre, valeurs arrondies) ----------
J.NORMALES = {
  "Paris": [7.5, 8.9, 12.6, 16.1, 19.8, 23.2, 25.5, 25.2, 21.3, 16.5, 11.0, 8.0],
  "Londres": [8.4, 9.0, 11.7, 15.0, 18.4, 21.6, 23.9, 23.4, 20.3, 15.9, 11.6, 8.8],
  "Eastbourne": [8.5, 8.6, 10.6, 13.3, 16.4, 19.2, 21.4, 21.6, 19.5, 16.0, 12.0, 9.3],
  "Northampton": [7.5, 8.0, 10.8, 13.8, 17.2, 20.2, 22.6, 22.2, 19.1, 14.8, 10.5, 7.8],
  "Antibes": [13.3, 13.7, 15.6, 17.6, 21.2, 25.0, 27.8, 28.1, 24.8, 21.0, 16.7, 13.9],
  "Bonifacio": [13.5, 13.5, 15.0, 17.5, 21.5, 25.5, 28.5, 29.0, 25.5, 22.0, 17.5, 14.5],
  "Madrid": [10.0, 12.0, 16.0, 18.0, 22.5, 28.5, 32.0, 31.5, 26.5, 20.0, 13.5, 10.5],
  "Rome": [12.5, 13.5, 16.0, 19.0, 23.5, 27.5, 31.0, 31.0, 27.0, 22.0, 16.5, 13.0],
  "Moscou": [-3.5, -2.5, 3.5, 12.0, 19.5, 23.0, 25.0, 22.5, 16.5, 9.0, 2.0, -2.0],
  "Berlin": [3.5, 5.0, 9.5, 15.5, 19.5, 22.5, 24.5, 24.5, 19.5, 13.5, 7.5, 4.0],
  "Halle": [4.5, 5.5, 9.5, 14.5, 18.5, 21.0, 23.5, 23.0, 19.0, 14.0, 8.5, 5.0],
  "Stuttgart": [4.0, 6.0, 11.0, 15.5, 19.5, 23.0, 25.0, 24.5, 20.0, 14.5, 8.5, 4.5],
  "Hambourg": [3.5, 4.5, 8.5, 13.5, 18.0, 21.0, 23.0, 22.5, 18.5, 13.5, 8.0, 4.5],
  "Vienne": [3.0, 5.5, 10.5, 16.0, 21.0, 24.5, 26.5, 26.0, 21.0, 15.0, 8.5, 4.0],
  "Bâle": [5.0, 7.0, 12.0, 16.0, 20.5, 24.0, 26.0, 25.5, 21.0, 15.5, 9.0, 5.5],
  "Gstaad": [1.5, 3.0, 7.0, 11.0, 15.5, 19.0, 21.5, 21.0, 17.0, 12.5, 6.0, 2.0],
  "Rotterdam": [6.5, 7.5, 11.0, 15.0, 18.5, 21.5, 23.5, 23.5, 20.0, 15.5, 10.5, 7.0],
  "Lyon": [7.0, 9.0, 14.0, 17.5, 21.5, 25.5, 28.5, 28.0, 23.5, 18.0, 11.5, 7.5],
  "Turin": [6.5, 9.5, 14.0, 17.5, 22.0, 26.5, 29.0, 28.0, 23.5, 17.0, 10.5, 7.0],
  "New York": [4.0, 5.5, 10.0, 16.5, 22.0, 27.0, 29.5, 28.5, 25.0, 18.5, 12.5, 6.5],
  "Washington": [6.5, 8.5, 13.5, 19.5, 24.5, 29.5, 32.0, 31.0, 27.0, 20.5, 14.0, 8.5],
  "Montréal": [-5.5, -3.5, 2.5, 11.5, 19.0, 24.0, 26.5, 25.5, 20.5, 13.0, 5.5, -2.0],
  "Toronto": [-1.0, 0.0, 5.0, 12.0, 19.0, 24.5, 27.0, 26.0, 21.5, 14.5, 7.5, 1.5],
  "Cincinnati": [4.0, 6.5, 12.0, 18.5, 24.0, 28.5, 30.5, 30.0, 26.5, 19.5, 12.5, 6.0],
  "Miami": [24.5, 25.5, 26.5, 28.0, 30.0, 31.5, 32.5, 32.5, 31.5, 29.5, 27.0, 25.0],
  "Indian Wells": [21.0, 23.0, 27.0, 31.0, 35.5, 40.0, 42.0, 41.5, 38.5, 32.5, 25.5, 20.5],
  "Doha": [22.5, 24.0, 27.5, 32.5, 38.5, 41.5, 42.0, 41.0, 39.0, 35.0, 29.0, 24.5],
  "Dubaï": [24.0, 25.5, 28.5, 33.0, 37.5, 40.0, 41.5, 41.5, 39.5, 35.5, 30.5, 26.0],
  "Pékin": [2.0, 5.5, 12.5, 20.5, 27.0, 30.5, 31.5, 30.0, 26.0, 19.0, 10.0, 3.5],
  "Shanghai": [8.0, 10.0, 14.0, 20.0, 25.0, 28.0, 32.0, 31.5, 27.5, 23.0, 17.0, 10.5],
  "Wuhan": [8.0, 11.0, 15.5, 22.0, 27.0, 30.0, 33.0, 32.5, 28.5, 23.0, 16.5, 10.5],
  "Tokyo": [10.0, 10.5, 13.5, 19.0, 23.0, 26.0, 29.5, 31.5, 27.5, 22.0, 17.0, 12.0],
  "Melbourne": [26.0, 26.0, 24.0, 20.5, 17.0, 14.5, 14.0, 15.0, 17.0, 20.0, 22.0, 24.5],
  "Brisbane": [30.0, 29.5, 28.5, 26.5, 23.5, 21.0, 21.0, 22.0, 24.5, 26.5, 28.0, 29.5]
};
J.ALIAS_VILLE = { "Monaco": "Antibes", "Monte-Carlo": "Antibes", "Nice": "Antibes", "Cannes": "Antibes", "Juan-les-Pins": "Antibes", "Cap d'Antibes": "Antibes",
  "Roquebrune-Cap-Martin": "Antibes", "Majorque": "Rome", "Barcelone": "Rome", "Wimbledon": "Londres", "Queen's": "Londres", "Queen’s": "Londres", "Roehampton": "Londres",
  "Brighton": "Eastbourne", "Nottingham": "Northampton", "Bad Homburg": "Stuttgart", "Kitzbühel": "Gstaad", "Hamburg": "Hambourg", "Basel": "Bâle",
  "'s-Hertogenbosch": "Rotterdam", "’s-Hertogenbosch": "Rotterdam", "Rosmalen": "Rotterdam", "Mason": "Cincinnati", "Flushing Meadows": "New York",
  "Palm Springs": "Indian Wells", "Adélaïde": "Melbourne", "Washington DC": "Washington", "Metz": "Paris", "Bordeaux": "Paris" };
J.ZONE_DEFAUT = { desert: "Dubaï", med: "Antibes", ocean: "Londres", continent: "Berlin", humide: "New York", australie: "Melbourne" };
J.normale = function (ville, date) {
  let v = Object.keys(J.NORMALES).find(k => (ville || "").includes(k)) || J.ALIAS_VILLE[Object.keys(J.ALIAS_VILLE).find(k => (ville || "").includes(k))] || J.ZONE_DEFAUT[J.zoneDe(ville)];
  const t = J.NORMALES[v], d = new Date(date + "T12:00:00Z"), m = d.getUTCMonth(), j = d.getUTCDate();
  // interpolation entre le milieu des mois
  const a = j < 15 ? (m + 11) % 12 : m, b = (a + 1) % 12, f = j < 15 ? (j + 16) / 31 : (j - 15) / 31;
  return { ville: v, tmax: t[a] + (t[b] - t[a]) * f };
};

J.addDays = (date, n) => { const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
J.mois = date => +date.slice(5, 7);

// l'écart à la normale suit les jours (une chaleur dure plusieurs jours), le même pour toute une région
J.ECART_REGION = { "europe-ouest": 1, "europe-centre": 1.1, "europe-centre-est": 1.15, "mediterranee": 0.8, "desert": 0.5, "humide": 0.6, "humide-asie": 0.6, "australie": 1.2 };
J.anomalie = function (region, date) {
  let a = 0; const f = J.ECART_REGION[region] || 1;
  for (let k = 40; k >= 0; k--) {
    const d = J.addDays(date, -k);
    a = 0.75 * a + J.PyRandom(`TE4-METEO|${region}|${d}`).gauss(0, 2.4 * f);
  }
  return a;
};
J.REGION = { ocean: "europe-ouest", med: "mediterranee", continent: "europe-centre", desert: "desert", humide: "humide", australie: "australie" };
J.COTIERES = ["Eastbourne", "Majorque", "Monaco", "Monte-Carlo", "Antibes", "Juan", "Nice", "Bonifacio", "Brighton", "Saint-Tropez"];
J.VENTEUX = ["Indian Wells", "Miami", "Monte-Carlo", "Monaco", "Madrid", "Eastbourne", "Majorque", "Doha"];

// la météo du jour : texte pour le téléphone (« 24 °C · Ensoleillé ») et détail pour le narrateur
J.meteoDuJour = function (date, ville, opts) {
  opts = opts || {};
  // ce que la partie a déjà fixé (une canicule décidée, une journée racontée) prime sur le modèle
  const canon = opts.canon && opts.canon[date];
  if (canon && canon.texte) {
    const t0 = J.tirageUE(date, ville, J.mPluie(ville, J.mois(date)));
    return { ville, zone: J.zoneDe(ville), tmax: canon.tmax || null, canicule: !!canon.canicule, ciel: canon.ciel || canon.texte, pluie: !!canon.pluie,
      intensite: canon.intensite || null, moment: canon.moment || null, tirage: { cle: t0.cle, m: t0.m, x: t0.intensite }, texte: canon.texte, canon: true };
  }
  if (canon && canon.canicule) opts = Object.assign({}, opts, { canicule: true });
  const zone = J.zoneDe(ville), mois = J.mois(date), m = J.mPluie(ville, mois);
  const t = J.tirageUE(date, ville, m);
  const reg = J.REGION[zone] + (zone === "continent" && /Moscou|Astana|Almaty/.test(ville) ? "-est" : "") + (zone === "humide" && /Pékin|Shanghai|Wuhan|Tokyo|Chengdu|Zhuhai|Ningbo|Osaka|Guangzhou|Hong Kong|Séoul|Singapour|Manille/.test(ville) ? "-asie" : "");
  const n = J.normale(ville, date), an = J.anomalie(reg, date), an1 = J.anomalie(reg, J.addDays(date, -1)), an2 = J.anomalie(reg, J.addDays(date, -2));
  // le bord de mer amortit les écarts ; chaque ville a aussi sa petite variation du jour (deux jours de suite ne se ressemblent jamais tout à fait)
  const cote = J.COTIERES.some(v => ville.includes(v)) ? 0.7 : 1;
  const local = J.PyRandom(`TE4-METEO-LOCAL|${ville}|${date}`).gauss(0, 1.1);
  let tmax = Math.round(n.tmax + an * cote + local);
  const canicule = !!opts.canicule || (an >= 5.5 && an1 >= 5.5 && an2 >= 5.5 && n.tmax >= 20);
  if (canicule && tmax < n.tmax + 8) tmax = Math.round(n.tmax + 8 + Math.abs(an) * 0.4);
  const r = J.PyRandom(`TE4-CIEL|${date}|${ville}`);
  let ciel, intensite = null, moment = null;
  if (t.pluie) {
    intensite = canicule ? "orage court" : J.intensiteTexte(zone, t.intensite);
    const ete = mois >= 6 && mois <= 8, chaud = zone === "humide" || zone === "desert" || (ete && zone !== "ocean");
    if (canicule) moment = "un orage de chaleur court, en fin d'après-midi ou le soir";
    else if (zone === "desert") moment = "une averse brève et isolée";
    else if (chaud) moment = r.choice(["en fin d'après-midi", "en fin d'après-midi", "en soirée", "en début d'après-midi"]);
    else moment = r.choice(["le matin", "en fin de matinée", "en début d'après-midi", "en fin d'après-midi", "le soir", "par intermittence toute la journée"]);
    ciel = { "faible": r.choice(["Averses", "Bruine", "Quelques gouttes"]), "modérée": "Pluie", "forte": (chaud ? "Orages" : "Forte pluie"), "très forte": (chaud ? "Orage violent" : "Pluie toute la journée"), "orage court": "Orage en soirée" }[intensite];
    tmax -= intensite === "forte" || intensite === "très forte" ? 3 : intensite === "modérée" ? 2 : 1;
  } else {
    const x = r.random();
    const gris = zone === "ocean" ? 0.30 : zone === "continent" ? 0.22 : zone === "humide" ? 0.18 : 0.08;
    const soleil = an > 3 ? 0.70 : an < -2 ? 0.30 : 0.50;
    ciel = x < soleil ? "Ensoleillé" : x < soleil + (1 - soleil - gris) ? "Peu nuageux" : "Nuageux";
    if (zone === "ocean" && an < -1.5 && x > 0.6) ciel = "Ciel gris";
    if (J.VENTEUX.some(v => ville.includes(v)) && r.random() < 0.3) ciel += ", venteux";
    if (canicule) ciel = "Canicule";
  }
  return {
    ville, zone, tmax, normale: Math.round(n.tmax), ecart: Math.round(an), canicule, ciel,
    pluie: t.pluie, intensite, moment, tirage: { cle: t.cle, m, x: t.intensite },
    texte: `${tmax} °C · ${ciel}`
  };
};

// ---------- 4. Le choix de la piste ----------
// contexte.lieux : où se passe la journée (tournoi, hotel, restaurant, ville, voyage, maison, vacances) ; contexte.ensemble : le joueur et sa compagne ensemble
J.choisirPiste = function (date, taille, pistes, historique, contexte) {
  historique = (historique || []).filter(h => h.date < date).sort((a, b) => a.date < b.date ? -1 : 1);
  const deja = new Set(historique.map(h => h.id));
  const derniers = historique.slice(-6).map(h => h.theme), tons = historique.slice(-10).map(h => h.ton);
  const lieux = new Set(contexte.lieux || ["partout"]);
  let c = pistes.filter(p => p.taille === taille && !deja.has(p.id) && (!p.ensemble || contexte.ensemble) &&
    (p.lieux.includes("partout") || p.lieux.some(l => lieux.has(l))) &&
    (!p.qui.includes("partenaire") || contexte.partenaire !== false) &&
    !(p.conditions && p.conditions.some(k => !(contexte.conditions || []).includes(k))));
  const sansTheme = c.filter(p => !derniers.includes(p.theme));
  if (sansTheme.length >= 5) c = sansTheme;
  if (!c.length) return null;
  const r = J.PyRandom(`TE4-UE-PISTE|${date}|${taille}`);
  const partNeg = tons.length ? tons.filter(t => t === "negatif").length / tons.length : 0.4;
  const veutNeg = r.random() < (partNeg < 0.4 ? 0.6 : 0.25);
  let pool = c.filter(p => veutNeg ? p.ton === "negatif" : p.ton !== "negatif");
  if (!veutNeg) {
    // autant de positif, de drôle et de neutre que de négatif : parmi les autres, un ton tiré au sort
    const x = r.random(), ton = x < 0.38 ? "positif" : x < 0.62 ? "drole" : "neutre";
    const t = pool.filter(p => p.ton === ton);
    if (t.length) pool = t;
  }
  if (!pool.length) pool = c;
  // les pistes du lieu du jour d'abord (une piste « partout » reste possible)
  const precis = pool.filter(p => !p.lieux.includes("partout"));
  if (precis.length && r.random() < 0.6) pool = precis;
  const piste = r.choice(pool);
  const autres = c.filter(p => p.id !== piste.id && p.theme !== piste.theme);
  const secours = autres.length ? r.choice(autres) : null;
  return { piste, secours, candidates: c.length };
};
}
// --- 03-matchs.js ---
{
// TE4 2.0 — étape 3 : le moteur des matchs, recopié de la source SIMULATION DES MATCHS (même entrées, même score, même réf).
// Les réglages du jeu (jeux par set, tie-break, sets gagnants) sont des paramètres : avec les réglages actuels,
// le résultat est exactement celui du Python ; s'ils changent un jour (une réforme), le moteur suit.
const J = globalThis.__TE4J;

J.TOURS = ["Q1", "Q2", "Q3", "R1", "R2", "R3", "R4", "QF", "SF", "F", "RR"];
J.cle = function (date, ville, tour) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !J.TOURS.includes(tour) || !ville || ville !== ville.trim())
    throw new Error(`Clé refusée : ${date} ${ville} ${tour}`);
  return `${date} ${ville} ${tour}`;
};
J.niveau = p => Array.isArray(p) ? 2200 - 87 * Math.log(p[1]) : 1800 + 158 * Math.log(p / 800);
J.pyRoundInt = x => { const f = Math.floor(x), d = x - f; return d > 0.5 ? f + 1 : d < 0.5 ? f : (f % 2 === 0 ? f : f + 1); };
J.rnd = s => J.PyRandom(J.sha256(s));

J.potentiel = function (nom, rangPot, p) {
  const x = J.rnd(`TE4-POT|${nom}`).random();
  const [b, c] = x < .2 ? [25, .7] : x < .65 ? [15, 1] : x < .9 ? [5, 2] : [-10, 3];
  const e = 2200 - 87 * Math.log(Math.max(1, rangPot * c)) - J.niveau(p);
  return e <= 0 ? 0 : e > 60 ? b : Math.floor(b / 2);
};
J.regenPot = function (nom) {
  const x = J.rnd(`TE4-REGEN|${nom}`).random();
  return x < .5 ? 150 : x < .75 ? 100 : x < .88 ? 50 : x < .95 ? 20 : x < .99 ? 10 : 3;
};
J.declin = function (nom, age) {
  if (age < 30) return 0;
  const x = J.rnd(`TE4-AGE|${nom}`).random(), k = x < .25 ? .5 : x < .75 ? 1 : 1.5;
  return -Math.min(40, J.pyRoundInt((age < 32 ? 5 : age < 34 ? 10 : age < 36 ? 20 : 30) * k));
};
J.retraite = function (nom, age, rang, saison) {
  const q = (age < 32 ? 0 : age < 34 ? .1 : age < 36 ? .25 : .4) * (rang <= 20 ? .3 : rang <= 100 ? 1 : 1.5);
  return J.rnd(`TE4-RET|${nom}|${saison}`).random() < q;
};
J.blessure = function (date, ville, tour, nom, age = 25, charge = 0, rechute = 0) {
  const r = J.rnd(`TE4-BLESS|${J.cle(date, ville, tour)}|${nom}`);
  if (r.random() >= .026 + (age >= 30 ? .006 : 0) + .008 * charge + .02 * rechute) return null;
  const x = r.random();
  if (x < .45) return ["gêne", -r.choice([20, 30, 40]), r.choice([0, 0, 1])];
  if (x < .75) return ["abandon", 0, r.choice([1, 2, 2, 3, 4])];
  if (x < .95) return ["forfait", 0, r.choice([1, 1, 2, 3, 4, 6])];
  return [r.choice(["abandon", "forfait"]), 0, r.choice([8, 12, 16, 24, 36])];
};

J._pset = new Map();
J.pSet = function (ha, hb) {
  const k = ha + "|" + hb; if (J._pset.has(k)) return J._pset.get(k);
  const memo = new Map();
  const f = (a, b, s) => {
    if (a === 7 || (a === 6 && b <= 4)) return 1.0;
    if (b === 7 || (b === 6 && a <= 4)) return 0.0;
    if (a === 6 && b === 6) return Math.min(.9, Math.max(.1, .5 + .9 * (ha - hb)));
    const key = a * 100 + b * 10 + s; if (memo.has(key)) return memo.get(key);
    const g = s === 0 ? ha : 1 - hb;
    const v = g * f(a + 1, b, 1 - s) + (1 - g) * f(a, b + 1, 1 - s);
    memo.set(key, v); return v;
  };
  const v = f(0, 0, 0); J._pset.set(k, v); return v;
};
J.tenues = function (p) {
  let lo = 0.0, hi = 1.0, s = 0;
  for (let i = 0; i < 30; i++) { s = (lo + hi) / 2; if (s * s * (3 - 2 * s) < p) lo = s; else hi = s; }
  lo = -.35; hi = .35; let d = 0;
  for (let i = 0; i < 30; i++) {
    d = J.pyRound((lo + hi) / 2, 4);
    const v = (J.pSet(.63 + d, .63 - d) + 1 - J.pSet(.63 - d, .63 + d)) / 2;
    if (v < s) lo = d; else hi = d;
  }
  return [.63 + d, .63 - d];
};

J.REGLES_JEU = { jeux: 6, tieBreak: "tous", jeuxDernierSet: 6, pointsTbDernier: 7, setsGagnants: 2 };
J.reglesParDefaut = r => !r || (r.jeux === 6 && r.tieBreak === "tous" && r.jeuxDernierSet === 6 && r.pointsTbDernier === 7 && r.setsGagnants === 2);

// match(date, ville, tour, A, pa, ma, B, pb, mb, ab=None, stb=False) ; pa = points WTA ou ["rang", n] ; ma = { forme: 10, surface: -10, ... }
J.match = function (date, ville, tour, A, pa, ma, B, pb, mb, ab = null, stb = false, regles = null) {
  const k = J.cle(date, ville, tour);
  if (B < A) return J.match(date, ville, tour, B, pb, mb, A, pa, ma, ab, stb, regles);
  // (une clé qui commence par « _ » n'est pas un modificateur de niveau : _retour, la technique secrète du retour, 28-technique.js)
  const somme = m => Object.entries(m || {}).filter(([k]) => k[0] !== "_").reduce((x, [, y]) => x + y, 0);
  const ra = (ma && ma._retour) || 0, rb = (mb && mb._retour) || 0;
  const ea = J.niveau(pa) + Math.max(-60, Math.min(60, somme(ma))), eb = J.niveau(pb) + Math.max(-60, Math.min(60, somme(mb)));
  const ref = J.sha256(`${k}|${A}|${B}|${ea.toFixed(1)}|${eb.toFixed(1)}|${ab === null ? "None" : ab}|${stb ? "True" : "False"}${ra || rb ? `|R${ra}|${rb}` : ""}`).slice(0, 4).toUpperCase();
  const p = 1 / (1 + Math.pow(10, (eb - ea) / 400)), r = J.rnd(`TE4-SIM-V3|${k}|${A}|${B}`), res0 = {};
  const z = Math.log(p / (1 - p)) * 1.181 + r.gauss(0, 1);
  let [ha, hb] = J.tenues(J.pyRound(Math.min(.995, Math.max(.005, 1 / (1 + Math.exp(-z)))), 3));
  // le retour secret : le service adverse tient moins souvent (sans changer le tirage : même suite de hasard)
  if (ra || rb) { ha = J.holdMoins(ha, rb); hb = J.holdMoins(hb, ra); res0.retour = { [A]: ra, [B]: rb }; }
  const sets = []; let srv = 0, wa = 0, wb = 0;
  const sr = r.choice([0, 1, 1, 2]), gr = r.randrange(1, 10);
  const tb = Math.min(.9, Math.max(.1, .5 + .9 * (ha - hb)));
  // deroule : pour chaque set, les jeux dans l'ordre, [qui sert, qui gagne] (le récit s'appuie dessus ; ça ne change rien au tirage)
  const deroule = [];
  const res = Object.assign({ A, B, ref, p, ea, eb, sets, abandon: null, stb: false, deroule, tenues: [ha, hb] }, res0);
  const fin = `  [P(${A}) = ${(p * 100).toFixed(0)}% · réf ${ref}]`;
  const sc = (w, x) => sets.map(([a, b, t]) => (w === A ? `${a}-${b}` : `${b}-${a}`) + (t !== null ? `(${t})` : "")).concat(x ? [x] : []).join(", ");
  const finir = (w, l, texte) => Object.assign(res, { vainqueur: w, perdant: l, score: texte, texte: `${w} bat ${l} ${texte}` });
  const R = regles || J.REGLES_JEU, G = R.jeux, SG = R.setsGagnants;
  while (wa < SG && wb < SG) {
    if ((ab === A || ab === B) && stb && wa === wb && wa === SG - 1 && sr === 2) {
      const w = ab === A ? B : A; res.abandon = ab; finir(w, ab, sc(w) + " ab."); res.texte += fin; return res;
    }
    if (stb && wa === wb && wa === SG - 1) {
      const l = r.choice([2, 3, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 10]), w = r.random() < tb ? A : B;
      res.stb = [Math.max(10, l + 2), l]; finir(w, w === A ? B : A, sc(w, `[${Math.max(10, l + 2)}-${l}]`)); res.texte += fin; return res;
    }
    const dernier = wa === SG - 1 && wb === SG - 1;
    const tbIci = R.tieBreak === "tous" || (R.tieBreak === "pas-au-dernier" && !dernier);
    const seuilTb = dernier ? R.jeuxDernierSet : G;
    let a = 0, b = 0;
    const jeux = []; deroule.push(jeux);
    const fini = () => {
      if (J.reglesParDefaut(R)) return a === 7 || b === 7 || (Math.max(a, b) === 6 && Math.abs(a - b) >= 2) || (a === 6 && b === 6);
      if (tbIci && a === seuilTb && b === seuilTb) return true;
      if (tbIci && (a === seuilTb + 1 || b === seuilTb + 1) && seuilTb >= G) return true;
      return Math.max(a, b) >= G && Math.abs(a - b) >= 2;
    };
    while (!fini()) {
      if ((ab === A || ab === B) && sets.length === sr && a + b === gr) {
        const w = ab === A ? B : A; res.abandon = ab;
        finir(w, ab, sc(w, w === A ? `${a}-${b}` : `${b}-${a}`) + " ab."); res.texte += fin; return res;
      }
      const serveur = srv === 0 ? A : B;
      if (r.random() < (srv === 0 ? ha : 1 - hb)) { a++; jeux.push([serveur, A]); } else { b++; jeux.push([serveur, B]); }
      srv = 1 - srv;
    }
    let t = null;
    if (a === b) {
      t = r.choice([0, 1, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8]);
      if (r.random() < tb) a++; else b++;
    }
    sets.push([a, b, t]); if (a > b) wa++; else wb++;
  }
  const [w, l] = wa > wb ? [A, B] : [B, A];
  finir(w, l, sc(w) + ((ab === A || ab === B) ? `  (${ab} se blesse en fin de match)` : ""));
  if (ab === A || ab === B) { res.blesseFin = ab; }
  res.texte += fin;
  return res;
};

// La durée d'un match (minutes), pour l'ordre de jeu et la fatigue : environ 6 min par jeu, plus les tie-breaks
J.dureeMatch = function (res) {
  if (!res || !res.sets) return 90;
  const jeux = res.sets.reduce((s, [a, b]) => s + a + b, 0), tbs = res.sets.filter(x => x[2] !== null).length;
  const h = J.h01("TE4-DUREE|" + res.ref);
  return Math.round(jeux * 4.4 + tbs * 5 + (res.stb ? 10 : 0) + 6 + h * 14);
};
}
// --- 04-brief.js ---
{
// TE4 2.0 — étape 3 : le brief du matin (outil nouvelleJournee).
// Tout ce qui est privé (noms, banque, entourage) vient de la base, jamais de ce fichier.
const J = globalThis.__TE4J;

J.JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
J.MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
J.dateLongue = d => { const x = new Date(d + "T12:00:00Z"); return `${J.JOURS[x.getUTCDay()]} ${x.getUTCDate() === 1 ? "1er" : x.getUTCDate()} ${J.MOIS[x.getUTCMonth()]} ${x.getUTCFullYear()}`; };
J.joursEntre = (a, b) => Math.round((new Date(b + "T12:00:00Z") - new Date(a + "T12:00:00Z")) / 86400000);
J.dansPeriode = (d, du, au) => d >= du && d <= (au || du);
J.norm = s => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// ---------- où on est, et ce que la journée permet ----------
J.contexteDuJour = function (C) {
  const d = C.date, ville = C.ville || "";
  const seg = ((C.programme && C.programme.segments) || []).find(s => J.dansPeriode(d, s.du, s.au)) || null;
  const perso = (C.calendrier || []).find(r => r.type === "perso" && J.dansPeriode(d, r.date_debut, r.date_fin) && (!r.lieu || J.norm(ville).includes(J.norm(r.lieu)) || !ville));
  const tournoisVille = (C.tournois || []).filter(t => t.ville && J.norm(ville).includes(J.norm(t.ville)) || (t.ville && J.norm(t.ville).includes(J.norm(ville)) && ville));
  const sesTournois = new Set([...(C.programme && C.programme.tournois && C.programme.tournois.joueur || []), ...(C.programme && C.programme.tournois && C.programme.tournois.partenaire || [])]);
  const enTournoi = tournoisVille.some(t => sesTournois.has(t.id)) || (seg && seg.contexte === "tournoi");
  let contexte = C.contexte || (seg && seg.contexte) || (perso ? "vacances" : enTournoi ? "tournoi" : /antibes|cap d'antibes|juan/i.test(ville) ? "maison" : "tournoi");
  if (C.voyage) contexte = "voyage";
  const lieux = { tournoi: ["tournoi", "hotel", "restaurant", "ville"], maison: ["maison", "restaurant", "ville"], vacances: ["vacances", "restaurant", "hotel", "ville"], voyage: ["voyage", "hotel"] }[contexte] || ["ville"];
  const ensemble = C.avecPartenaire !== undefined && C.avecPartenaire !== null ? !!C.avecPartenaire : seg ? seg.partenaire === "ensemble" : true;
  return { contexte, lieux, ensemble, segment: seg, perso, tournoisVille };
};

// ---------- les UE ----------
J.blocUE = function (C, ctx) {
  const m = J.mPluie(C.ville, J.mois(C.date));
  const t = J.tirageUE(C.date, C.ville, m);
  if (!t.ue) return { taille: null, tirage: t };
  const choix = J.choisirPiste(C.date, t.ue, C.pistes || [], C.ueHistorique || [],
    { lieux: ctx.lieux, ensemble: ctx.ensemble, partenaire: true, conditions: C.conditions || [] });
  if (!choix) return { taille: t.ue, tirage: t, piste: null };
  // des personnes possibles pour la piste (jamais toujours les mêmes)
  const qui = [];
  const ent = (C.entourage && C.entourage.personnes) || [];
  const r = J.PyRandom(`TE4-UE-QUI|${C.date}`);
  for (const g of choix.piste.qui) {
    const groupe = { team: "team", team_partenaire: "team_partenaire", famille: "famille" }[g];
    if (!groupe) continue;
    const cand = ent.filter(p => p.groupe === groupe && !p.exclu);
    if (cand.length) qui.push(`${r.choice(cand).nom} (${groupe === "team" ? "ta team" : groupe === "famille" ? "ta famille" : "la team de ta compagne"}), par exemple`);
  }
  return { taille: t.ue, tirage: t, piste: choix.piste, secours: choix.secours, qui };
};

// ---------- les gens à croiser (cercles, présence, pas toujours les mêmes) ----------
J.surLeSite = function (C) {
  // encore en lice : ceux qui ont gagné leur dernier match connu du tournoi en cours (ou pas encore joué)
  const res = { enLice: [], partis: [] };
  for (const t of (C.tournoisEnCours || [])) {
    const ms = (C.matchs || []).filter(m => m.tournoi_id === t.id);
    const derniers = new Map();
    for (const m of ms.sort((a, b) => (a.ordre || 0) - (b.ordre || 0))) {
      derniers.set(J.norm(m.joueur_a), [m.joueur_a, m]); derniers.set(J.norm(m.joueur_b), [m.joueur_b, m]);
    }
    const moi = new Set((C.exclusSite || []).map(J.norm));
    for (const [cle, [nom, m]] of derniers) {
      if (moi.has(cle)) continue;
      if (J.norm(m.vainqueur) === cle) res.enLice.push({ nom, circuit: t.circuit || m.circuit, tournoi: t.id });
      else res.partis.push({ nom, circuit: t.circuit || m.circuit, tournoi: t.id, tour: m.tour, ordre: m.ordre });
    }
  }
  return res;
};
J.aCroiser = function (C, site) {
  const cercles = (C.cercles && C.cercles.joueurs) || [];
  const presents = new Set(site.enLice.map(x => J.norm(x.nom)));
  // les battus du dernier tour restent un ou deux jours
  const partisRecents = new Set(site.partis.filter(x => (C.derniersTours || []).includes(x.tour)).map(x => J.norm(x.nom)));
  const recents = new Map();
  for (const h of (C.croisesHistorique || []).filter(h => h.date < C.date && J.joursEntre(h.date, C.date) <= 4)) for (const n of h.noms) recents.set(n, (recents.get(n) || 0) + 1);
  // avec les relations (13-relations.js), le poids vient des deux jauges ; sinon, du cercle
  const rel = j => C.relations ? C.relations.parCle.get(J.cleNom(j.nom)) : null;
  // un « toi » bas reste privé : il ne la cherche pas (moins de croisements), jamais de croisement gênant
  const poidsRel = r => { const v = Math.max(r.data.toi == null ? 0 : r.data.toi, r.data.lui); return (v >= 85 ? 10 : v >= 70 ? 5 : v >= 58 ? 2.5 : v >= 45 ? 1 : 0.8) * (J.toiPrive && J.toiPrive(r.data) ? 0.4 : 1); };
  const poids = j => (rel(j) ? poidsRel(rel(j)) : j.cercle === "proche" ? 10 : j.cercle === "copain" ? 5 : j.cercle === "connaissance" ? 2 : 1) * (j.francais ? 1.5 : 1) * (j.aimeParler ? 1.6 : 1);
  const ici = x => presents.has(J.norm(x.nom)) || partisRecents.has(J.norm(x.nom));
  const candidats = cercles.filter(j => ici(j) || j.toujoursLa);
  // les présents avec une vraie relation (amis, ou une tension) entrent aussi dans le tirage
  for (const x of site.enLice.concat(site.partis.filter(p => (C.derniersTours || []).includes(p.tour)))) {
    const r = rel(x); if (!r || candidats.some(j => J.norm(j.nom) === J.norm(x.nom))) continue;
    const v = Math.max(r.data.toi == null ? 0 : r.data.toi, r.data.lui);
    // une tension ne vient que de ce que la personne pense de lui (« lui/elle » bas), jamais de son avis privé
    if ((v >= 58 && !(J.toiPrive && J.toiPrive(r.data))) || r.data.lui <= 44) candidats.push({ nom: x.nom, cercle: "relation", circuit: x.circuit });
  }
  const autres = site.enLice.filter(x => !candidats.some(j => J.norm(j.nom) === J.norm(x.nom)) && !cercles.some(j => J.norm(j.nom) === J.norm(x.nom))).map(x => ({ nom: x.nom, cercle: "autre", circuit: x.circuit }));
  const pool = candidats.concat(autres);
  const r = J.PyRandom(`TE4-CROISER|${C.date}`), choisis = [];
  for (let k = 0; k < 3 && pool.length; k++) {
    const w = pool.map(j => j.cercle === "proche" ? poids(j) : poids(j) / (1 + 2 * (recents.get(j.nom) || 0)));
    const tot = w.reduce((a, b) => a + b, 0); let x = r.random() * tot, i = 0;
    while (i < pool.length - 1 && x >= w[i]) { x -= w[i]; i++; }
    choisis.push(pool.splice(i, 1)[0]);
  }
  return choisis;
};

// ---------- la salle de presse du jour ----------
J.salleDePresse = function (C, ctx) {
  const js = (C.journalistes || []).filter(j => !j.data || j.data.actif !== false);
  if (ctx.contexte !== "tournoi" || !js.length || C.joueurIci === false) return null;
  const semaine = (C.presseHistorique || []).filter(h => h.date < C.date && J.joursEntre(h.date, C.date) < 7);
  const compte = new Map(); for (const h of semaine) for (const n of h.noms) compte.set(n, (compte.get(n) || 0) + 1);
  const pays = (C.tournoisEnCours && C.tournoisEnCours[0] && C.tournoisEnCours[0].pays) || "";
  const enFrance = /France|Monaco/i.test(pays) || /Paris|Monte-Carlo|Monaco|Lyon|Metz/i.test(C.ville);
  const r = J.PyRandom(`TE4-PRESSE|${C.date}`);
  const pool = js.filter(j => (compte.get(j.titre) || 0) < 2).map(j => ({ j, w: (j.data && j.data.langue === "fr" ? (enFrance ? 3 : 1.3) : (enFrance ? 1 : 2)) / (1 + (compte.get(j.titre) || 0)) }));
  const out = [];
  for (let k = 0; k < 4 && pool.length; k++) {
    const tot = pool.reduce((a, b) => a + b.w, 0); let x = r.random() * tot, i = 0;
    while (i < pool.length - 1 && x >= pool[i].w) { x -= pool[i].w; i++; }
    out.push(pool.splice(i, 1)[0].j);
  }
  return { journalistes: out, dejaDeuxFois: [...compte].filter(([, n]) => n >= 2).map(([n]) => n) };
};

// ---------- la vie du circuit (hors UE) ----------
J.SUJETS_DEBAT = ["le calendrier trop chargé", "le partage des revenus des Grands Chelems", "l'arbitrage électronique", "la chaleur et les horaires", "les balles qui changent d'un tournoi à l'autre", "les exhibitions de l'Arabie saoudite", "les sessions de nuit", "le temps entre les points", "les tournois obligatoires", "les courts qui se ressemblent tous"];
J.SUJETS_DEBAT_EN = ["the overloaded calendar", "how Grand Slam revenue is shared", "electronic line calling", "heat and scheduling", "balls that change from one event to the next", "Saudi Arabia's exhibitions", "night sessions", "the time between points", "mandatory tournaments", "courts that all play the same"];
J.SUJETS_EXHIB = ["une exhibition à Riyad, organisée par l'Arabie saoudite", "une exhibition de fin d'année en Asie", "une exhibition caritative à New York", "un tournoi par équipes de décembre", "une exhibition sur gazon avant Wimbledon", "une exhibition en Amérique du Sud"];
J.SUJETS_EXHIB_EN = ["an exhibition in Riyadh, organised by Saudi Arabia", "a year-end exhibition in Asia", "a charity exhibition in New York", "a December team event", "a grass-court exhibition before Wimbledon", "an exhibition in South America"];
// les titres en anglais : pour « À la une » d'ATP·WTA Live (l'appli est en anglais)
J.VIE_PUBLIQUE_EN = { "annonce ses fiançailles": w => w ? "announces her engagement" : "announces his engagement", "s'est mariée": () => "gets married", "s'est marié": () => "gets married", "annonce une grossesse": () => "announces she is expecting a baby", "annonce qu'il va être papa": () => "announces he is going to be a father" };
J.VIE_PUBLIQUE = ["annonce ses fiançailles", "s'est mariée", "s'est marié", "annonce qu'il va être papa", "annonce une grossesse"];
J.vieDuCircuit = function (C) {
  const banque = (C.circuitBanque || []).filter(c => c.rythme);
  const out = [];
  const exclus = new Set([...(C.exclusCircuit || [])]);
  const wta = (C.classementWTA || []).filter(j => !exclus.has(j.nom)), atp = (C.classementATP || []).filter(j => !exclus.has(j.nom));
  const mois = J.mois(C.date), dec = mois === 12;
  const deja = new Set((C.circuitHistorique || []).filter(h => J.joursEntre(h.date, C.date) < 60).map(h => h.sujet));
  for (const c of banque) {
    let p = c.rythme / 330;
    if (c.theme === "exhibition") p = dec ? c.rythme * 0.45 / 31 : c.rythme * 0.55 / 334;
    if (c.theme === "vie-publique" && (dec || mois === 7)) p *= 1.6;
    const r = J.PyRandom(`TE4-CIRCUIT|${C.date}|${c.id}`);
    if (r.random() >= p) continue;
    const pick = (lst, f) => { const l = lst.filter(f).filter(j => !deja.has(j.nom)); return l.length ? r.choice(l) : null; };
    let ev = null, top = j => j.rang <= 30, top100 = j => j.rang <= 100;
    switch (c.theme) {
      case "forfait": { const j = pick(wta, top); if (j) ev = { sujet: j.nom, circuit: "WTA", titre: `${j.nom} déclare forfait pour son prochain tournoi`, titre_en: `${j.nom} withdraws from her next tournament`, effet: "forfait" }; break; }
      case "pause": { const j = pick(wta, top100); if (j) ev = { sujet: j.nom, circuit: "WTA", titre: `${j.nom} annonce une pause de plusieurs mois`, titre_en: `${j.nom} announces a break from the tour`, effet: "pause", semaines: r.choice([6, 8, 10, 12, 16]) }; break; }
      case "retour": { const abs = (C.circuitHistorique || []).filter(h => h.effet === "pause" && J.joursEntre(h.date, C.date) >= 7 * (h.semaines || 8)).map(h => h.sujet).filter(n => !deja.has(n)); if (abs.length) { const n = r.choice(abs); ev = { sujet: n, circuit: "WTA", titre: `${n} annonce son retour sur le circuit`, titre_en: `${n} announces her return to the tour`, effet: "retour" }; } break; }
      case "retraite": { const j = pick(wta, x => x.age >= 32 && x.rang <= 150); if (j) ev = { sujet: j.nom, circuit: "WTA", titre: `${j.nom} annonce que ${C.date.slice(0, 4)} sera sa dernière saison`, titre_en: `${j.nom} announces ${C.date.slice(0, 4)} will be her final season`, effet: "retraite" }; break; }
      case "entraineur": { const j = pick(r.random() < 0.5 ? wta : atp, top); if (j) ev = { sujet: j.nom, titre: `${j.nom} se sépare de son entraîneur`, titre_en: `${j.nom} splits with ${wta.includes(j) ? "her" : "his"} coach` }; break; }
      case "vie-publique": { const j = pick(r.random() < 0.5 ? wta : atp, j2 => j2.rang <= 60); if (j) { const w = wta.includes(j); const v = w ? r.choice(["annonce ses fiançailles", "s'est mariée", "annonce une grossesse"]) : r.choice(["annonce ses fiançailles", "s'est marié", "annonce qu'il va être papa"]); ev = { sujet: j.nom, titre: `${j.nom} ${v}`, titre_en: `${j.nom} ${J.VIE_PUBLIQUE_EN[v](w)}`, effet: v === "annonce une grossesse" ? "pause" : null, semaines: v === "annonce une grossesse" ? 52 : undefined }; } break; }
      case "incident": { const enLice = (C.siteEnLice || []).filter(x => !exclus.has(x)); if (enLice.length) { const n = r.choice(enLice); ev = { sujet: n, titre: `Incident pendant le match de ${n}`, titre_en: `Flashpoint in ${n}'s match`, note: "avec l'arbitre, le public ou une poignée de main ; jamais ses propres matchs (le jeu)" }; } break; }
      case "tension": { const a = pick(atp.concat(wta), top), b = a && pick((atp.includes(a) ? atp : wta).filter(x => x.nom !== a.nom), top); if (a && b) ev = { sujet: a.nom, titre: `${a.nom} et ${b.nom} se répondent par médias interposés`, titre_en: `${a.nom} and ${b.nom} trade barbs in the media`, lien: { a: a.nom, b: b.nom, ecart: -(4 + r.randrange(0, 5)), pourquoi: (wta.includes(a) ? "elles" : "ils") + " se sont répondu par médias interposés" } }; break; }
      case "amitie": {
        // deux joueurs (ou deux joueuses) qui se rapprochent : souvent du même pays
        const lst = r.random() < 0.5 ? atp : wta, a = pick(lst, j2 => j2.rang <= 80);
        if (a) { const meme = lst.filter(x => x.nom !== a.nom && x.rang <= 120 && a.pays && x.pays === a.pays && !deja.has(x.nom)); const b = meme.length && r.random() < 0.6 ? r.choice(meme) : pick(lst.filter(x => x.nom !== a.nom), j2 => j2.rang <= 120);
          if (b) { const k = r.choice(["entrainement", "double", "soiree"]); const t = { entrainement: `${a.nom} et ${b.nom} s'entraînent ensemble cette semaine`, double: `${a.nom} et ${b.nom} font équipe en double`, soiree: `${a.nom} et ${b.nom}, de plus en plus proches en dehors du court` }[k];
            ev = { sujet: a.nom, titre: t, titre_en: { entrainement: `${a.nom} and ${b.nom} train together this week`, double: `${a.nom} and ${b.nom} team up in doubles`, soiree: `${a.nom} and ${b.nom} growing close off the court` }[k], lien: { a: a.nom, b: b.nom, ecart: 3 + r.randrange(0, 4), pourquoi: (lst === wta ? { entrainement: "elles se sont entraînées ensemble", double: "elles ont fait équipe en double", soiree: "elles se sont rapprochées en dehors du court" } : { entrainement: "ils se sont entraînés ensemble", double: "ils ont fait équipe en double", soiree: "ils se sont rapprochés en dehors du court" })[k] } }; } }
        break; }
      case "debat": { const x = r.choice(J.SUJETS_DEBAT); ev = { sujet: "debat-" + C.date, titre: `Le débat du moment : ${x}`, titre_en: `The debate of the moment: ${J.SUJETS_DEBAT_EN[J.SUJETS_DEBAT.indexOf(x)] || x}` }; break; }
      case "exhibition": { const x = r.choice(J.SUJETS_EXHIB); ev = { sujet: "exhib-" + C.date, titre: `Nouvelle exhibition annoncée : ${x}`, titre_en: `New exhibition announced: ${J.SUJETS_EXHIB_EN[J.SUJETS_EXHIB.indexOf(x)] || x}`, note: "une invitation pour lui ou pour elle serait un autre UE" }; break; }
      case "declaration": { const j = pick(atp.concat(wta), top); if (j) ev = { sujet: j.nom, titre: `La phrase de ${j.nom} qui fait réagir`, titre_en: `${j.nom}'s comments spark debate`, note: "dans l'esprit de sa fiche, jamais une accusation grave d'un vrai joueur" }; break; }
      default: break;
    }
    if (ev) { ev.type = c.theme; ev.id = c.id; out.push(ev); deja.add(ev.sujet); }
  }
  return out.slice(0, 2);
};

// ---------- les scores qui racontent quelque chose ----------
J.scoreRemarquable = function (m) {
  const s = (m.score || "").trim(); if (!s) return null;
  const sets = s.split(/\s+/).filter(x => /^\d+[\/-]\d+/.test(x)).map(x => { const g = x.match(/^(\d+)[\/-](\d+)(?:\((\d+)\))?/); return [+g[1], +g[2], g[3] !== undefined]; });
  if (!sets.length) return null;
  // le score est donné du point de vue du vainqueur
  const perdus = sets.filter(([a, b]) => a < b).length, tb = sets.filter(x => x[2] || (x[0] + x[1] === 13)).length;
  if (sets.length === 5 && sets[0][0] < sets[0][1] && sets[1][0] < sets[1][1]) return "remonté de deux sets à rien";
  if (sets.length >= 3 && sets.slice(0, sets.length - 1).filter(([a, b]) => a < b).length >= 1 && sets.length === 5) return "en cinq sets";
  if (tb >= 3) return `${tb} jeux décisifs`;
  if (sets.length >= 2 && sets.every(([a, b]) => b === 0)) return "sans perdre un jeu";
  if (/ab|abandon/i.test(s)) return "sur abandon";
  return null;
};

// ---------- le brief ----------
J.brief = function (C) {
  const ctx = J.contexteDuJour(C);
  const L = [], N = C.noms || {};
  const ent = (C.entourage && C.entourage.personnes) || [];
  L.push(`BRIEF DU MATIN — ${J.dateLongue(C.date)} · ${C.ville}${ctx.segment && ctx.segment.titre ? " (" + ctx.segment.titre + ")" : ""}`);
  L.push("Pour toi seulement : rien de ce brief ne se dit tel quel dans le récit. Ce qui s'est passé dans le chat prime toujours.");
  // 1.1 : la santé du serveur, seulement quand quelque chose bloquait, manquait ou a été réparé ce matin
  if ((C.sante || []).length) { L.push(""); L.push("SANTÉ DU SERVEUR (pour toi ; si un résultat ci-dessous contredit ce que le chat a raconté, le chat prime : signale-le en une ligne hors-jeu) :"); for (const s of C.sante) L.push("- " + s); }

  // météo + UE
  const meteo = J.meteoDuJour(C.date, C.ville, { canon: C.meteoCanon || {} });
  const ue = J.blocUE(C, ctx);
  L.push("");
  L.push(`MÉTÉO (${C.ville}) : ${meteo.texte}${meteo.normale != null && !meteo.canon ? ` (normale ${meteo.normale} °C)` : ""}${meteo.canicule ? " — canicule : la chaleur se vit (entraînements tôt ou tard, glace aux changements de côté, nuits chaudes)" : ""}.`);
  L.push(meteo.pluie ? `PLUIE : oui, ${meteo.intensite}, ${meteo.moment} (TENNIS_ET_MONDE § 12). Jamais un UE, pas de bandeau.` : "PLUIE : non.");
  if (!ue.taille) L.push("UE DU JOUR : aucun. Fin de journée : « UE du jour : aucun ».");
  else {
    const band = { PETIT: "🟢🟢PETIT UNEXPECTED EVENT 🟢🟢", GROS: "⚠️⚠️⚠️ GROS UNEXPECTED EVENT⚠️⚠️⚠️", MEGA: "🆘🆘🆘 MEGA UNEXPECTED EVENT 🆘🆘🆘" }[ue.taille];
    L.push(`UE DU JOUR : ${ue.taille} (bandeau exact : ${band}), à n'importe quel moment de la journée, jamais annoncé.`);
    if (ue.piste) {
      L.push(`  La piste : « ${ue.piste.texte} » (${ue.piste.theme} ; ton ${ue.piste.ton}).${ue.piste.note ? " " + ue.piste.note : ""}`);
      if (ue.qui && ue.qui.length) L.push(`  Qui : ${ue.qui.join(" ; ")}.`);
      if (ue.secours) L.push(`  Si elle ne tient pas aujourd'hui : « ${ue.secours.texte} »${ue.secours.note ? " (" + ue.secours.note + ")" : ""}.`);
      L.push("  Tu la racontes avec tes mots, au bon moment. Un UE crée du nouveau (jamais un fait prévu de l'ETAT), touche ma team, ma compagne, ma famille ou moi, et quelqu'un doit décider.");
    }
  }

  // le calendrier du jour
  const cal = (C.calendrier || []).filter(r => r.type !== "tournoi" && (r.date_debut === C.date || (r.date_fin && J.dansPeriode(C.date, r.date_debut, r.date_fin) && r.type === "perso")));
  if (cal.length) { L.push(""); L.push("AUJOURD'HUI DANS LE CALENDRIER :"); for (const r of cal) L.push(`- ${r.titre}${r.lieu ? " (" + r.lieu + ")" : ""}${r.details && r.details.note ? " — " + r.details.note : ""}`); }

  // programme et ordre de jeu
  if (C.programmeTexte && C.programmeTexte.length) { L.push(""); L.push("PROGRAMME :"); for (const x of C.programmeTexte) L.push("- " + x); }
  if (C.odjAujourdhuiTexte) { L.push(""); L.push("ORDRE DE JEU D'AUJOURD'HUI (publié hier à 14h ; tout le monde le connaît) :"); L.push(C.odjAujourdhuiTexte); }
  if (C.odjDemainTexte) { L.push(""); L.push("ORDRE DE JEU DE DEMAIN (il sort à 14h, heure locale : pas avant, ni dans le récit ni ailleurs) :"); L.push(C.odjDemainTexte); }

  // à relire, suspens
  const ar = (C.arelire || []).filter(a => J.dansPeriode(C.date, a.data.du || "0000", a.data.au || "9999") && (!a.data.rappel || a.data.rappel <= C.date));
  const relire = ar.filter(a => (a.data.sorte || "relire") === "relire"), suspens = ar.filter(a => a.data.sorte === "suspens");
  // le match de la compagne qu'aucun outil n'a joué : le serveur l'a joué hier soir pour que le tableau avance ; c'est le résultat officiel
  for (const s of C.wtaSecours || []) { L.push(""); L.push(`LE MATCH ${J.de(String((C.noms && C.noms.partenaireCourt) || "ta compagne")).toUpperCase()} DU ${J.dateLongue(s.date).toUpperCase()} (${s.tournoi}, ${s.tour}) n'a pas été joué avec son outil : le serveur l'a joué. ${s.vainqueur} bat ${s.vainqueur === s.a ? s.b : s.a} ${s.score}. C'est le résultat officiel (base, téléphone) ; si le chat a raconté autre chose, signale-le en hors-jeu.`); }
  if ((C.retraitesWTA || []).length) { L.push(""); L.push(`FIN DE SAISON WTA : ${C.retraitesWTA.join(", ")} arrête${C.retraitesWTA.length > 1 ? "nt" : ""} sa carrière (à annoncer dans les jours qui viennent : un message sur ses réseaux, un communiqué, une dernière apparition ; jamais une raison inventée qui toucherait sa vie privée).`); }
  if ((C.relNotes || []).length) { L.push(""); L.push(`TA NOTE « RELATIONS » (changée par l'utilisateur, prise en compte) : ${C.relNotes.map(({ r, ch }) => `${r.data.nom} : ${ch.map(([c, x, n]) => `${c} ${x == null ? "__" : x} → ${n}`).join(", ")}`).join(" ; ")}.`); }
  // le dimanche : les lignes de la note « Relations » encore à remplir (son chiffre à lui)
  if (C.relations && new Date(C.date + "T12:00:00Z").getUTCDay() === 0) {
    const vides = [...C.relations.parCle.values()].filter(r => r.data.toi == null).map(r => r.data.nom);
    if (vides.length) { L.push(""); L.push(`CE SOIR, UNE LIGNE HORS-JEU : dans la note « Relations » de son téléphone, son chiffre est à remplir pour ${vides.slice(0, 12).join(", ")}${vides.length > 12 ? ` et ${vides.length - 12} autres` : ""}.`); }
  }
  if ((C.relNouveaux || []).length) { L.push(""); L.push(`NOUVEAUX DANS LE TOP 100 (leur ligne est dans la note « Relations » : ton chiffre part de 55, le leur est calculé) : ${C.relNouveaux.map(({ r, rang, circuit }) => `${r.data.nom} (${circuit} ${rang}e, ${J.palier(r.data.lui)})`).join(", ")}.`); }
  if ((C.nouveauxTop75ATP || []).length) { L.push(""); L.push(`DANS LE TOP 75 ATP, SANS FICHE DE PERSONNALITÉ (classement de la semaine) : ${C.nouveauxTop75ATP.map(l => `${l.nom} (${l.rang}e)`).join(", ")} : seulement leur image publique et leur jeu, rien d'inventé sur leur vie (Claude écrit leur fiche au prochain point).`); }
  if ((C.nouvellesTop200 || []).length) { L.push(""); L.push(`NOUVELLES DANS LE TOP 200 WTA (classement du jour, une première) : ${C.nouvellesTop200.map(l => `${l.nom} (${l.rang}e${l.age ? ", " + l.age + " ans" : ""}${l.pays ? ", " + l.pays : ""})`).join(", ")} : une ligne dans les nouvelles du circuit si ça a du sens (une jeune qui perce), rien d'inventé sur leur vie.`); }
  if ((C.nouvellesTop75 || []).length) { L.push(""); L.push(`DANS LE TOP 75 WTA, SANS FICHE DE PERSONNALITÉ (classement du jour) : ${C.nouvellesTop75.map(l => `${l.nom} (${l.rang}e)`).join(", ")} : seulement leur image publique et leur jeu, rien d'inventé sur leur vie (Claude écrit leur fiche).`); }
  if (relire.length) { L.push(""); L.push("À RELIRE CE MATIN :"); for (const a of relire) L.push("- " + a.texte); }
  if (J.reglesDuJour) { const rs = J.reglesDuJour(C, ctx); if (rs.length) { L.push(""); L.push(`LES SOURCES QUI SERVENT AUJOURD'HUI (le texte exact : outil regles) : ${rs.join(" ; ")}.`); } }
  if (suspens.length) { L.push(""); L.push("CE QUI RESTE EN SUSPENS (à faire revenir quand ça a du sens, pas tout d'un coup) :"); for (const a of suspens) L.push("- " + a.texte); }

  // qui est là
  const ici = ent.filter(p => (p.presence || []).some(s => J.dansPeriode(C.date, s.du, s.au)));
  if (ici.length || ctx.ensemble !== null) {
    L.push(""); L.push("QUI EST LÀ :");
    L.push(`- ${N.partenaireCourt || "Ta compagne"} : ${ctx.ensemble ? "avec toi" : "pas avec toi (téléphone, messages)"}${ctx.segment && ctx.segment.partenaireNote ? " — " + ctx.segment.partenaireNote : ""}.`);
    const parGroupe = {}; for (const p of ici) (parGroupe[p.groupe] = parGroupe[p.groupe] || []).push(p.court || p.nom);
    const nomsG = { team: "Ta team", team_partenaire: "Sa team", famille: "Ta famille", famille_partenaire: "Sa famille", amis: "Amis" };
    for (const [g, l] of Object.entries(parGroupe)) L.push(`- ${nomsG[g] || g} : ${l.join(", ")}.`);
  }

  // 1.2 : la mémoire de la carrière (31-memoire.js) : les lieux d'ici, le guide du tournoi, un fil jamais fermé ; plus bas, le face-à-face et une de ses phrases
  let MEMO = { lieux: [], presse: [], journee: {} };
  if (J.memoireDuJour && (C.memoireFiches || []).length) { try { MEMO = J.memoireDuJour(C, ctx, J.salleDePresse(C, ctx)); } catch (e) { MEMO = { lieux: [], presse: [], journee: {} }; } }
  for (const l of MEMO.lieux) { L.push(""); L.push(l); }

  // sur le site
  const site = J.surLeSite(C);
  const croiser = ctx.contexte === "tournoi" ? J.aCroiser(C, site) : [];
  if (ctx.contexte === "tournoi" && (site.enLice.length || croiser.length)) {
    L.push(""); L.push("SUR LE SITE :");
    if (site.enLice.length) L.push(`- Encore en lice : ${site.enLice.map(x => x.nom).join(", ")}.`);
    const relDe = j => C.relations ? C.relations.parCle.get(J.cleNom(j.nom)) : null, an = C.date.slice(0, 4);
    const perso = j => { const p = C.persoDe ? C.persoDe(j.nom) : null; return p ? ` [sa personnalité : ${p.replace(/\.$/, "")}]` : ""; };
    if (croiser.length) L.push(`- À croiser aujourd'hui (des idées, pas des obligations ; jamais en décor) : ${croiser.map(j => j.nom + (relDe(j) ? ` : ${J.motRelation(relDe(j), j.circuit, an)}${j.aimeParler ? " ; elle aime bien te parler : un peu de conversation, sans aller plus loin" : ""}` : j.cercle && j.cercle !== "autre" ? ` (${j.cercle}${j.aimeParler ? ", elle aime bien te parler : un peu de conversation, sans aller plus loin" : ""})` : "") + perso(j)).join(" ; ")}.`);
    // les relations qui comptent parmi les gens du site (amis, ou une tension), et les liens entre eux
    if (C.relations) {
      const vus = new Set(croiser.map(j => J.cleNom(j.nom)));
      // « ici » : les joueurs encore en lice et les battus du dernier tour (pas ceux partis depuis des jours : 6 déc. 2026, Ugo battu au 1er tour cité au 2 juin)
      const iciTous = site.enLice.concat(site.partis.filter(p => (C.derniersTours || []).includes(p.tour)));
      const notables = iciTous.filter(x => !vus.has(J.cleNom(x.nom))).map(x => ({ x, r: relDe(x) })).filter(({ r }) => r && ((Math.max(r.data.toi == null ? 0 : r.data.toi, r.data.lui) >= 70 && !(J.toiPrive && J.toiPrive(r.data))) || r.data.lui <= 44));
      const uniq = [...new Map(notables.map(n => [J.cleNom(n.x.nom), n])).values()].slice(0, 8);
      if (uniq.length) L.push(`- Tes relations qui comptent, ici : ${uniq.map(({ x, r }) => `${x.nom} : ${J.motRelation(r, x.circuit, an)}`).join(" ; ")}.`);
      const presentsTous = new Set(iciTous.map(x => J.cleNom(x.nom)));
      const entre = C.relations.autres.filter(r => presentsTous.has(J.cleNom(r.data.a)) && presentsTous.has(J.cleNom(r.data.b)) && Math.abs(r.data.valeur - 50) >= 15);
      if (entre.length) L.push(`- Entre eux, ici : ${entre.map(r => `${r.data.a} et ${r.data.b} (${J.palier(r.data.valeur)}${r.data.moments[0] ? " : " + r.data.moments[0].pourquoi : ""})`).join(" ; ")}.`);
    }
  }

  // presse
  const presse = J.salleDePresse(C, ctx);
  if (presse) {
    L.push(""); L.push(`SALLE DE PRESSE (si tu as une conférence) : ${presse.journalistes.map(j => j.titre.includes(" — ") || !(j.data && j.data.media) ? j.titre : `${j.titre} (${j.data.media})`).join(" ; ")}. Les autres questions : d'autres journalistes, vrais ou inventés.${presse.dejaDeuxFois.length ? " Déjà deux fois cette semaine, pas aujourd'hui : " + presse.dejaDeuxFois.join(", ") + "." : ""}`);
  }
  if (MEMO.presse.length) { if (!presse) L.push(""); L.push(...MEMO.presse); }

  // le monde
  const circuit = J.vieDuCircuit(Object.assign({}, C, { siteEnLice: site.enLice.map(x => x.nom) }));
  // 1.1 : qui parle, où, de quoi (le serveur décide ; les mots sont au narrateur) ; les sujets hors tennis
  if ((C.declas || []).length) { L.push(""); L.push("QUI PARLE (hier soir et aujourd'hui ; on l'apprend par le téléphone, la télé, un journaliste, quelqu'un ; les mots sont à toi, dans l'esprit de la personne, jamais une accusation grave ; personne ne parle d'un match qu'il n'a pas joué comme s'il y était) :"); for (const d of C.declas) L.push("- " + d.texte); }
  if (J.texteDossiers) J.texteDossiers(L, C);
  if (C.cote && (C.cote.lignes || []).length) { L.push(""); L.push(...C.cote.lignes); L.push("  Un moment qui compte dans son pays (une punchline, un geste, un clash, la fédération, l'équipe nationale, une exhibition pour l'argent, une prise de position) : outil cote, noter."); }
  if (J.texteSujets) L.push(...J.texteSujets(C.sujets || [], C));
  if (circuit.length) { L.push(""); L.push("LE CIRCUIT AUJOURD'HUI (on l'apprend par le téléphone ou par quelqu'un ; ça ne devient un UE que si ça touche ta compagne) :"); for (const e of circuit) L.push(`- ${e.titre}${e.note ? " (" + e.note + ")" : ""}.`); }
  const remarquables = (C.matchsRecents || []).map(m => ({ m, r: J.scoreRemarquable(m) })).filter(x => x.r).slice(0, 4);
  if (remarquables.length) {
    // 1.1 : le déroulé ne s'invente plus : celui de la partie, tiré du score (24-deroule.js), toujours le même ; les points se racontent
    L.push(""); L.push("DES SCORES QUI RACONTENT QUELQUE CHOSE (le déroulé est fixé : qui breake, quand, les jeux décisifs ; les points, les émotions, les réactions se racontent quand quelqu'un en parle) :");
    for (const { m, r } of remarquables) {
      L.push(`- ${m.vainqueur} bat ${m.vainqueur === m.joueur_a ? m.joueur_b : m.joueur_a} ${m.score} : ${r}.`);
      const d = J.texteDeroule ? J.texteDeroule(m.joueur_a, m.joueur_b, m.vainqueur, m.score) : null;
      if (d) L.push(d.split("\n").filter(x => !/^\(Entre parenth/.test(x)).map(x => "    " + x).join("\n"));
    }
    L.push("  (Pour un autre match : outil tableau, avec joueur et deroule.)");
  }
  const tel = (C.actuDuJour || []).slice(0, 6);
  if (tel.length) { L.push(""); L.push("DANS LE TÉLÉPHONE AUJOURD'HUI (ce que tu peux lire, à son heure) :"); for (const a of tel) L.push(`- ${a.quand.slice(11)} ${a.titre}`); }
  // le compte X anonyme (14-anonymat.js) : le palier du jour, pour que le monde reste cohérent
  if (C.technique) { L.push(""); L.push(C.technique); }
  if (C.anonymat) { L.push(""); L.push(`TON COMPTE X ANONYME : ${C.anonymat.texte} Un post ordinaire ne change rien ; un post ou une réponse qui laisse un indice : outil anonymat (noter), avec la raison.`); }
  const tf = (C.aFaireTE4 || []).filter(x => x.date <= C.date && !x.fait);
  if (tf.length) { L.push(""); L.push("À FAIRE DANS TE4 (une ligne hors-jeu pour Lucas, une seule fois) :"); for (const x of tf) L.push("- " + x.texte); }

  return {
    texte: L.join("\n"),
    journee: {
      date: C.date, ville: C.ville, contexte: ctx.contexte, ensemble: ctx.ensemble,
      meteo: { texte: meteo.texte, tmax: meteo.tmax, pluie: meteo.pluie, intensite: meteo.intensite, canicule: meteo.canicule },
      ue: ue.taille ? { taille: ue.taille, id: ue.piste && ue.piste.id, theme: ue.piste && ue.piste.theme, ton: ue.piste && ue.piste.ton, secours: ue.secours && ue.secours.id } : null,
      croises: croiser.map(j => j.nom), presse: presse ? presse.journalistes.map(j => j.titre) : [],
      circuit: circuit, remarquables: remarquables.map(x => x.m.id),
      memoire: MEMO.journee
    }
  };
};
}
// --- 05-ordre-de-jeu.js ---
{
// TE4 2.0 — étape 3 : programme des tournois, tableaux, ordre de jeu, et la simulation WTA du jour.
// Les dates viennent du PROGRAMME DÉTAILLÉ du CALENDRIER (2027) ; le reste suit TENNIS_ET_MONDE § 11.
const J = globalThis.__TE4J;

// ---------- 1. Les programmes (2027) : tour -> jours ----------
const P = (o) => o;
J.PROGRAMMES = {
  "roland-garros": P({ ATP: { R1: ["2027-05-23", "2027-05-25"], R2: ["2027-05-26", "2027-05-27"], R3: ["2027-05-28", "2027-05-29"], R4: ["2027-05-30", "2027-05-31"], QF: ["2027-06-01", "2027-06-02"], SF: ["2027-06-04"], F: ["2027-06-06"] },
    WTA: { R1: ["2027-05-23", "2027-05-25"], R2: ["2027-05-26", "2027-05-27"], R3: ["2027-05-28", "2027-05-29"], R4: ["2027-05-30", "2027-05-31"], QF: ["2027-06-01", "2027-06-02"], SF: ["2027-06-03"], F: ["2027-06-05"] },
    heures: { SF: { ATP: ["14:30", "19:00"], WTA: ["15:00"] }, F: { ATP: ["15:00"], WTA: ["15:00"] } }, nuitJusquA: "2027-06-02" }),
  "wimbledon": P({ ATP: { R1: ["2027-06-28", "2027-06-29"], R2: ["2027-06-30", "2027-07-01"], R3: ["2027-07-02", "2027-07-03"], R4: ["2027-07-04", "2027-07-05"], QF: ["2027-07-06", "2027-07-07"], SF: ["2027-07-09"], F: ["2027-07-11"] },
    WTA: { R1: ["2027-06-28", "2027-06-29"], R2: ["2027-06-30", "2027-07-01"], R3: ["2027-07-02", "2027-07-03"], R4: ["2027-07-04", "2027-07-05"], QF: ["2027-07-06", "2027-07-07"], SF: ["2027-07-08"], F: ["2027-07-10"] } }),
  "montreal": P({ ATP: { R1: ["2027-08-01", "2027-08-04"], R2: ["2027-08-03", "2027-08-04"], R3: ["2027-08-05", "2027-08-06"], R4: ["2027-08-07", "2027-08-08"], QF: ["2027-08-09", "2027-08-10"], SF: ["2027-08-11"], F: ["2027-08-12"] },
    WTA: { R1: ["2027-08-01", "2027-08-02"], R2: ["2027-08-03", "2027-08-04"], R3: ["2027-08-05", "2027-08-06"], R4: ["2027-08-07", "2027-08-08"], QF: ["2027-08-09", "2027-08-10"], SF: ["2027-08-11"], F: ["2027-08-12"] } }),
  "cincinnati": P({ ATP: { R1: ["2027-08-12", "2027-08-14"], R2: ["2027-08-14", "2027-08-15"], R3: ["2027-08-16", "2027-08-17"], R4: ["2027-08-18"], QF: ["2027-08-19", "2027-08-20"], SF: ["2027-08-21"], F: ["2027-08-22"] },
    WTA: { R1: ["2027-08-12", "2027-08-14"], R2: ["2027-08-14", "2027-08-15"], R3: ["2027-08-16", "2027-08-17"], R4: ["2027-08-18"], QF: ["2027-08-19", "2027-08-20"], SF: ["2027-08-21"], F: ["2027-08-22"] } }),
  "us-open": P({ ATP: { R1: ["2027-08-29", "2027-08-31"], R2: ["2027-09-01", "2027-09-02"], R3: ["2027-09-03", "2027-09-04"], R4: ["2027-09-05", "2027-09-06"], QF: ["2027-09-07", "2027-09-08"], SF: ["2027-09-10"], F: ["2027-09-12"] },
    WTA: { R1: ["2027-08-29", "2027-08-31"], R2: ["2027-09-01", "2027-09-02"], R3: ["2027-09-03", "2027-09-04"], R4: ["2027-09-05", "2027-09-06"], QF: ["2027-09-07", "2027-09-08"], SF: ["2027-09-09"], F: ["2027-09-11"] } })
};
J.cleProgramme = id => { const s = J.norm(id); return Object.keys(J.PROGRAMMES).find(k => s.includes(k)) || null; };

// ---------- 2. Les courts (les vrais noms seulement quand on les connaît ; sinon des noms simples) ----------
J.COURTS = {
  "roland-garros": { courts: [{ nom: "Philippe-Chatrier", toit: true, debut: "11:00", nuit: "20:15", places: 3 }, { nom: "Suzanne-Lenglen", toit: true, debut: "11:00", places: 4 }, { nom: "Simonne-Mathieu", debut: "11:00", places: 4 }, { nom: "Court 14", debut: "11:00", places: 4 }, { nom: "Court 7", debut: "11:00", places: 4 }, { nom: "Court 6", debut: "11:00", places: 4 }] },
  "wimbledon": { courts: [{ nom: "Centre Court", toit: true, debut: "13:30", places: 3 }, { nom: "No.1 Court", toit: true, debut: "13:00", places: 3 }, { nom: "No.2 Court", debut: "11:00", places: 4 }, { nom: "No.3 Court", debut: "11:00", places: 4 }, { nom: "Court 12", debut: "11:00", places: 4 }, { nom: "Court 18", debut: "11:00", places: 4 }] },
  "us-open": { courts: [{ nom: "Arthur Ashe Stadium", toit: true, debut: "12:00", nuit: "19:00", places: 2 }, { nom: "Louis Armstrong Stadium", toit: true, debut: "11:00", nuit: "19:00", places: 3 }, { nom: "Grandstand", debut: "11:00", places: 4 }, { nom: "Court 17", debut: "11:00", places: 4 }, { nom: "Court 5", debut: "11:00", places: 4 }] },
  "berlin": { courts: [{ nom: "Steffi-Graf-Stadion", debut: "11:00", places: 4 }, { nom: "Court 1", debut: "11:00", places: 4 }, { nom: "Court 2", debut: "11:00", places: 4 }] },
  "eastbourne": { courts: [{ nom: "Centre Court", debut: "11:00", places: 4 }, { nom: "Court 1", debut: "11:00", places: 4 }, { nom: "Court 2", debut: "11:00", places: 4 }] },
  "defaut": { courts: [{ nom: "Court central", debut: "11:00", nuit: "19:00", places: 3 }, { nom: "Court 1", debut: "11:00", places: 4 }, { nom: "Court 2", debut: "11:00", places: 4 }, { nom: "Court 3", debut: "11:00", places: 4 }] }
};
J.courtsDe = id => J.COURTS[J.cleProgramme(id) || ""] || J.COURTS[Object.keys(J.COURTS).find(k => J.norm(id).includes(k)) || ""] || J.COURTS.defaut;

// ---------- 3. Les tours d'un tableau ----------
J.toursDe = taille => { const n = Math.round(Math.log2(taille)); return Array.from({ length: n }, (_, i) => i === n - 1 ? "F" : i === n - 2 ? "SF" : i === n - 3 ? "QF" : "R" + (i + 1)); };
J.TOUR_BASE = { T1: "R1", T2: "R2", T3: "R3", "8e": "R4", QF: "QF", SF: "SF", F: "F", R1: "R1", R2: "R2", R3: "R3", R4: "R4" };
// le système fixe d'une semaine (T&M § 11) : la finale le dimanche, les demies le samedi, les quarts le vendredi, le reste du lundi au jeudi
// 1.1 (12 déc. 2026) : la semaine juste avant un Grand Chelem (S2, S20, S25 et S34 du calendrier), la finale est le samedi,
// comme dans la réalité (Adelaide, Auckland, Hobart ; Genève, Strasbourg ; Eastbourne, Majorque, Bad Homburg ; Winston-Salem,
// Monterrey) : les quarts le jeudi, les demies le vendredi, les premiers tours du lundi au mercredi.
J.SEMAINES_FIN_SAMEDI = [2, 20, 25, 34];
J.finSamedi = date => !!date && !!J.semaineIso && J.SEMAINES_FIN_SAMEDI.includes(J.semaineIso(date));
J.programmeSemaine = function (lundi, taille, samedi) {
  const tours = J.toursDe(taille), out = {};
  const fin = samedi ? { F: [5], SF: [4], QF: [3] } : { F: [6], SF: [5], QF: [4] };
  const avant = tours.filter(t => !fin[t]);
  const jours = samedi
    ? (avant.length === 1 ? [[0, 1, 2]] : avant.length === 2 ? [[0, 1], [1, 2]] : avant.map((_, i) => [Math.min(i, 2)]))
    : (avant.length === 1 ? [[0, 1, 2]] : avant.length === 2 ? [[0, 1], [2, 3]] : avant.length === 3 ? [[0, 1], [2], [3]] : avant.map((_, i) => [Math.min(i, 3)]));
  avant.forEach((t, i) => { out[t] = jours[i].map(k => J.addDays(lundi, k)); });
  for (const t of ["QF", "SF", "F"]) if (tours.includes(t)) out[t] = fin[t].map(k => J.addDays(lundi, k));
  return out;
};
// un tournoi sur deux semaines sans programme connu : deux jours par tour, les demies et la finale le second week-end
J.programmeDeuxSemaines = function (debut, fin, taille, circuit) {
  const tours = J.toursDe(taille), out = {}, nb = J.joursEntre(debut, fin);
  const jF = circuit === "ATP" ? nb : nb - 1, jSF = jF - 2;
  out.F = [J.addDays(debut, jF)]; out.SF = [J.addDays(debut, jSF)];
  let j = jSF - 1;
  for (let k = tours.length - 3; k >= 0; k--) { const d = Math.max(0, j - 1); out[tours[k]] = [J.addDays(debut, d), J.addDays(debut, Math.max(d, j))]; j = d - 1; }
  out[tours[0]][0] = J.addDays(debut, 0);
  return Object.fromEntries(tours.map(x => [x, out[x]]));
};
J.programmeDe = function (tournoi, circuit) {
  const k = J.cleProgramme(tournoi.id || tournoi.nom || "");
  // un programme écrit (CALENDRIER) ne vaut que pour son année
  const p = k && J.PROGRAMMES[k][circuit];
  if (p && String(Object.values(p)[0][0]).slice(0, 4) === String(tournoi.date_debut || "").slice(0, 4)) return p;
  if (tournoi.date_fin && J.joursEntre(tournoi.date_debut, tournoi.date_fin) >= 9) return J.programmeDeuxSemaines(tournoi.date_debut, tournoi.date_fin, tournoi.taille || 32, circuit);
  return J.programmeSemaine(tournoi.date_debut, tournoi.taille || 32, J.finSamedi(tournoi.date_debut));
};
J.toursDuJour = function (prog, date) {
  const out = [];
  for (const [tour, jours] of Object.entries(prog)) {
    const deb = jours[0], fin = jours[jours.length - 1];
    if (date >= deb && date <= fin) {
      const n = J.joursEntre(deb, fin) + 1, k = J.joursEntre(deb, date);
      out.push({ tour, partie: k, nbJours: n });
    }
  }
  return out;
};

// ---------- 4. Les matchs d'un tour, depuis un tableau ----------
// tableau = { taille, slots:[nom|"BYE"|null], resultats:{ "R2-3": { vainqueur, score, ... } } }
J.joueursDuTour = function (tab, tour) {
  const tours = J.toursDe(tab.taille), k = tours.indexOf(tour);
  let ent = tab.slots.slice(), lab = ent.map(x => x || "à déterminer");
  for (let r = 0; r < k; r++) {
    const t = tours[r], next = [], nl = [];
    for (let i = 0; i < ent.length / 2; i++) {
      const a = ent[2 * i], b = ent[2 * i + 1], res = tab.resultats[`${t}-${i}`];
      const v = a === "BYE" ? b : b === "BYE" ? a : res ? res.vainqueur : null;
      next.push(v); nl.push(v || (a && b ? `vainqueur de ${lab[2 * i]} / ${lab[2 * i + 1]}` : "à déterminer"));
    }
    ent = next; lab = nl;
  }
  const m = [];
  for (let i = 0; i < ent.length / 2; i++) {
    const a = ent[2 * i], b = ent[2 * i + 1];
    if (a === "BYE" || b === "BYE") continue;
    m.push({ tour, i, a, b, aLabel: a || lab[2 * i], bLabel: b || lab[2 * i + 1], res: tab.resultats[`${tour}-${i}`] || null });
  }
  return m;
};
// en Grand Chelem, la moitié haute joue le premier jour du tour, la moitié basse le lendemain
// tab.jours : le jour fixé d'un match précis (« QF-1 » → « 2027-06-02 »), quand le vrai programme ne suit pas la moitié haute puis la basse
J.matchsDuJour = function (tab, prog, date) {
  const out = [], fixe = tab.jours || {};
  for (const { tour, partie, nbJours } of J.toursDuJour(prog, date)) {
    const ms = J.joueursDuTour(tab, tour), n = ms.length;
    let du = nbJours === 1 || n <= 1 ? ms : ms.slice(partie * Math.ceil(n / nbJours), (partie + 1) * Math.ceil(n / nbJours));
    du = du.filter(m => !fixe[`${tour}-${m.i}`]).concat(ms.filter(m => fixe[`${tour}-${m.i}`] === date));
    out.push(...du);
  }
  return out;
};
// les noms des tours dans la base : F, SF, QF, « 8e » pour les huitièmes, puis T1, T2… depuis le premier tour (un tableau de 32 : T1, 8e, QF…)
J.tourBase = (taille, tour) => {
  const tours = J.toursDe(taille), k = tours.indexOf(tour), dist = tours.length - 1 - k;
  return dist <= 2 ? tour : dist === 3 ? "8e" : "T" + (k + 1);
};
J.tourServeur = (taille, nom) => {
  const tours = J.toursDe(taille);
  if (["F", "SF", "QF"].includes(nom)) return nom;
  if (nom === "8e") return tours[tours.length - 4];
  const m = String(nom || "").match(/^[TR](\d)$/); return m ? tours[+m[1] - 1] : null;
};
J.offsetsTableau = taille => { const tours = J.toursDe(taille), off = []; let o = 0; for (let r = 0; r < tours.length; r++) { off.push(o); o += taille / Math.pow(2, r + 1); } return off; };
// un tableau ATP de la base (ordre = position dans tout le tableau, de haut en bas, tour après tour) ;
// slots : la place de chacun au premier tour (avec les « BYE »), gardée dans le tournoi quand on la connaît
J.tableauDepuisBase = function (taille, matchs, slots0) {
  const tours = J.toursDe(taille), off = J.offsetsTableau(taille), res = {};
  const slots = Array.isArray(slots0) && slots0.length === taille ? slots0.slice() : new Array(taille).fill(null);
  for (const m of matchs) {
    const t = J.tourServeur(taille, m.tour) || m.tour, k = tours.indexOf(t); if (k < 0 || m.ordre == null) continue;
    const i = m.ordre - off[k]; if (i < 0 || i >= taille / Math.pow(2, k + 1)) continue;
    res[`${t}-${i}`] = { vainqueur: m.vainqueur, score: m.score, id: m.id, date: m.date || null };
    if (k === 0 && !slots0) { slots[2 * i] = m.joueur_a; slots[2 * i + 1] = m.joueur_b; }
  }
  // un « BYE » au premier tour : le joueur passe sans jouer
  for (let i = 0; i < taille / 2; i++) {
    const a = slots[2 * i], b = slots[2 * i + 1];
    if (!res[`${tours[0]}-${i}`] && (a === "BYE" || b === "BYE") && a !== b) res[`${tours[0]}-${i}`] = { vainqueur: a === "BYE" ? b : a, score: "bye", bye: true };
  }
  return { taille, slots, resultats: res };
};

// ---------- 5. L'ordre de jeu ----------
J.dureeEstimee = (circuit, tour, gc) => circuit === "ATP" ? (gc ? 165 : 100) : 95;
J.hm = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
J.mn = h => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };
// matchs = [{ circuit, tour, a, b, i, rangA, rangB, vedette }] ; vedette : le joueur et sa compagne passent d'abord
J.ordreDeJeu = function (tournoiId, date, matchs, opts) {
  opts = opts || {};
  const C = J.courtsDe(tournoiId).courts, prog = J.PROGRAMMES[J.cleProgramme(tournoiId) || ""] || {};
  const gc = !!J.cleProgramme(tournoiId) && ["roland-garros", "wimbledon", "us-open"].includes(J.cleProgramme(tournoiId));
  const nuit = C[0].nuit && (!prog.nuitJusquA || date <= prog.nuitJusquA);
  const score = m => (m.vedette ? 1000 : 0) + (m.local ? 40 : 0) + 200 / Math.min(m.rangA || 300, m.rangB || 300) + 100 / Math.max(m.rangA || 300, m.rangB || 300) + ({ F: 300, SF: 200, QF: 100, R4: 40 }[m.tour] || 0);
  const tries = matchs.slice().sort((x, y) => score(y) - score(x));
  const grille = C.map(c => ({ court: c.nom, debut: c.debut, nuit: null, matchs: [] }));
  // ce qui ne tient pas sur les courts nommés part sur les courts annexes (jamais plus de matchs qu'un court n'en peut)
  const annexes = { court: "Courts annexes", debut: "11:00", nuit: null, matchs: [], annexe: true };
  const r = J.PyRandom(`TE4-ODJ|${tournoiId}|${date}`);
  // la session de nuit : le plus gros match du joueur ATP (souvent celui du joueur), pas celui de la compagne s'ils jouent le même jour
  if (nuit && tries.length >= 2 && tries.some(m => m.circuit === "ATP")) {
    const k = tries.findIndex(m => m.circuit === "ATP" && (m.vedette || !tries.some(x => x.vedette && x.circuit === "ATP")));
    if (k >= 0 && (opts.nuitPour ? tries[k].vedette : true)) { grille[0].nuit = Object.assign({ pasAvant: C[0].nuit }, tries[k]); tries.splice(k, 1); }
  }
  // les heures fixées par le programme (demies, finales) ; peu de matchs : on remplit d'abord les grands courts, sans tout mettre sur un seul
  const heures = (prog.heures || {});
  const nbCourts = Math.min(C.length, Math.max(2, Math.ceil(tries.length / 3))), cap = Math.ceil(tries.length / nbCourts);
  for (const m of tries) {
    const fixe = heures[m.tour] && heures[m.tour][m.circuit];
    if (fixe) { const pris = grille[0].matchs.filter(x => x.circuit === m.circuit && x.tour === m.tour).length; grille[0].matchs.push(Object.assign({ pasAvant: fixe[Math.min(pris, fixe.length - 1)] }, m)); continue; }
    // le meilleur court libre, en évitant que le joueur et sa compagne jouent en même temps
    let mis = false;
    for (let c = 0; c < C.length && !mis; c++) {
      if (grille[c].matchs.length >= Math.min(C[c].places, Math.max(cap, 1)) || c >= nbCourts) continue;
      if (m.vedette && grille.some((g, gi) => gi !== c && g.matchs.length === grille[c].matchs.length && g.matchs.some(x => x.vedette))) continue;
      grille[c].matchs.push(m); mis = true;
    }
    if (!mis) {
      const c = grille.findIndex((g, i) => g.matchs.length < C[i].places);
      if (c >= 0 && (m.vedette || !annexes.matchs.length && tries.length <= C.reduce((s, x) => s + x.places, 0))) grille[c].matchs.push(m); else annexes.matchs.push(m);
    }
  }
  // la vedette ouvre rarement la journée : deuxième ou troisième match de son court
  for (const g of grille) {
    const k = g.matchs.findIndex(m => m.vedette && !m.pasAvant);
    if (k === 0 && g.matchs.length >= 2) { const to = Math.min(g.matchs.length - 1, r.choice([1, 1, 2])); const [v] = g.matchs.splice(0, 1); g.matchs.splice(to, 0, v); }
  }
  // les heures : « pas avant » pour la première rotation, puis « suivi de » ; une heure estimée garde la suite cohérente
  if (annexes.matchs.length) grille.push(annexes);
  for (const g of grille) {
    if (g.annexe) { g.matchs.forEach((m, k) => { m.debutEstime = J.hm(J.mn(g.debut) + Math.floor(k / 8) * 120); }); continue; }
    let t = J.mn(g.debut);
    if (g.matchs.some(m => m.pasAvant)) g.matchs.sort((x, y) => (x.pasAvant ? J.mn(x.pasAvant) : 0) - (y.pasAvant ? J.mn(y.pasAvant) : 0));
    g.matchs.forEach((m, k) => {
      if (m.pasAvant) t = Math.max(t, J.mn(m.pasAvant));
      else if (k > 0 && (m.vedette || r.random() < 0.35)) { const pa = Math.ceil(t / 30) * 30; m.pasAvant = J.hm(pa); t = pa; }
      m.debutEstime = J.hm(t);
      t += (m.duree || J.dureeEstimee(m.circuit, m.tour, gc)) + 15;
    });
  }
  return { tournoi: tournoiId, date, publie: J.addDays(date, -1) + " 14:00", grille };
};
J.odjTexte = function (odj, noms) {
  const L = [], aff = m => m.a === "à déterminer" && m.b === "à déterminer" ? "affiche à venir" : `${m.a} – ${m.b}`;
  for (const g of odj.grille) {
    if (!g.matchs.length && !g.nuit) continue;
    if (g.annexe) { const v = g.matchs.filter(m => m.vedette); L.push(`Courts annexes : ${g.matchs.length} match${g.matchs.length > 1 ? "s" : ""}${v.length ? " (dont " + v.map(m => `${aff(m)} (${m.circuit} ${m.tour})`).join(", ") + ")" : ""}`); continue; }
    const ms = g.matchs.map((m, k) => `${k === 0 ? (m.pasAvant || g.debut) : m.pasAvant && m.pasAvant !== g.matchs[k - 1].pasAvant ? "pas avant " + m.pasAvant : "suivi de"} — ${aff(m)} (${m.circuit} ${m.tour})`);
    if (g.nuit) ms.push(`session de nuit, pas avant ${g.nuit.pasAvant} — ${aff(g.nuit)} (${g.nuit.circuit} ${g.nuit.tour})`);
    L.push(`${g.court} : ${ms.join(" ; ")}`);
  }
  return L.join("\n");
};

// ---------- 6. Un tableau WTA créé par le serveur (au lancement) ----------
J.TAILLES_WTA = { "GRAND CHELEM": 128, "WTA 1000": 96, "WTA 500": 32, "WTA 250": 32 };
J.creerTableau = function (tournoiId, entrants, classement, opts) {
  opts = opts || {};
  const r = J.PyRandom(`TE4-TIRAGE|${tournoiId}`);
  const absentes = new Set(opts.absentes || []);
  const dispo = classement.filter(j => !absentes.has(j.nom)).sort((a, b) => a.rang - b.rang);
  const B = Math.pow(2, Math.ceil(Math.log2(entrants))), byes = B - entrants;
  const nbTetes = entrants >= 96 ? 32 : entrants >= 48 ? 16 : entrants >= 24 ? 8 : 4;
  const directes = dispo.slice(0, entrants), tetes = directes.slice(0, nbTetes);
  const slots = new Array(B).fill(null), pos = J.positionsTetes(B, nbTetes, r);
  tetes.forEach((j, k) => { slots[pos[k]] = j.nom; if (k < byes) slots[pos[k] % 2 === 0 ? pos[k] + 1 : pos[k] - 1] = "BYE"; });
  const reste = directes.slice(nbTetes).map(j => j.nom);
  for (let k = reste.length - 1; k > 0; k--) { const x = r.randbelow(k + 1);[reste[k], reste[x]] = [reste[x], reste[k]]; }
  let q = 0; for (let k = 0; k < B; k++) if (slots[k] === null) slots[k] = reste[q++] || "BYE";
  return { tournoi: tournoiId, taille: B, entrants, slots, tetes: tetes.map(j => j.nom), resultats: {}, cree: true };
};
J.positionsTetes = function (taille, n, r) {
  const ord = [0, taille - 1];
  const grp = (nb) => { const out = []; const pas = taille / nb; for (let k = 0; k < nb; k++) out.push(k % 2 === 0 ? k * pas : k * pas + pas - 1); return out; };
  for (let g = 4; g <= n; g *= 2) {
    const cand = grp(g).filter(p => !ord.includes(p));
    for (let k = cand.length - 1; k > 0; k--) { const x = r.randbelow(k + 1);[cand[k], cand[x]] = [cand[x], cand[k]]; }
    ord.push(...cand);
  }
  return ord.slice(0, n);
};

// ---------- 7. La simulation WTA du jour (jamais le match de la compagne) ----------
// les préférences de surface (de -40 à +40) viennent de la base (fiche « wta-surfaces »), pas de ce fichier
J.SURFACE = {};
J.modificateurs = function (nom, ctx) {
  const m = {}, j = ctx.joueuses[nom] || {};
  const s = ((ctx.surfaces || J.SURFACE)[nom] || {})[ctx.surface]; if (s) m.surface = s;
  if (j.forme) m.forme = j.forme;
  if (j.fatigue) m.fatigue = j.fatigue;
  if (j.pays && ctx.pays && j.pays === ctx.pays) m.domicile = 10;
  // (avec le niveau caché du serveur, le potentiel et le déclin y sont déjà : pas de bonus en plus)
  if (!ctx.niveaux && j.age && j.age >= 30) m.declin = J.declin(nom, j.age);
  if (!ctx.niveaux && j.age && j.age <= 23 && j.rangPot) m.potentiel = J.potentiel(nom, j.rangPot, j.points || ["rang", j.rang || 150]);
  if (ctx.retours && ctx.retours[nom]) m._retour = ctx.retours[nom];   // la technique secrète du retour (28-technique.js)
  return m;
};
J.simulerJour = function (tab, prog, date, ville, ctx) {
  const ms = J.matchsDuJour(tab, prog, date), out = [];
  for (const m of ms) {
    if (m.res || !m.a || !m.b) continue;
    if (ctx.partenaire && (m.a === ctx.partenaire || m.b === ctx.partenaire)) { out.push({ cle: `${m.tour}-${m.i}`, a: m.a, b: m.b, attente: "le match de la compagne (son propre outil)" }); continue; }
    out.push(J.unMatchWTA(tab, m, date, ville, ctx));
  }
  return out;
};
// le vrai nom du tour pour la clé du tirage (un tableau repris en cours de tournoi a des tours décalés : son « R1 » est le R3)
J.tourReel = (tab, tour) => { const m = /^R(\d)$/.exec(tour); return m && tab && tab.decalage ? "R" + (+m[1] + tab.decalage) : tour; };
// un match simulé (le moteur de SIMULATION DES MATCHS), écrit dans le tableau
J.unMatchWTA = function (tab, m, date, ville, ctx) {
  {
    const ja = ctx.joueuses[m.a] || {}, jb = ctx.joueuses[m.b] || {};
    const ba = J.blessure(date, ville, J.tourReel(tab, m.tour), m.a, ja.age || 25, ja.charge || 0, ja.rechute || 0);
    const bb = J.blessure(date, ville, J.tourReel(tab, m.tour), m.b, jb.age || 25, jb.charge || 0, jb.rechute || 0);
    let res;
    if (ba && ba[0] === "forfait") res = { vainqueur: m.b, perdant: m.a, score: "w.o.", texte: `${m.b} bat ${m.a} par forfait`, forfait: m.a, blessure: ba };
    else if (bb && bb[0] === "forfait") res = { vainqueur: m.a, perdant: m.b, score: "w.o.", texte: `${m.a} bat ${m.b} par forfait`, forfait: m.b, blessure: bb };
    else {
      // modsExtra : les modificateurs décidés par le narrateur avant le match (forme, fatigue…), qui s'ajoutent à ceux de la base
      const ex = ctx.modsExtra || {}, ma = Object.assign(J.modificateurs(m.a, ctx), ex[m.a] || {}), mb = Object.assign(J.modificateurs(m.b, ctx), ex[m.b] || {});
      if (ba && ba[0] === "gêne") ma.blessure = ba[1];
      if (bb && bb[0] === "gêne") mb.blessure = bb[1];
      const ab = ba && ba[0] === "abandon" ? m.a : bb && bb[0] === "abandon" ? m.b : null;
      res = J.match(date, ville, J.tourReel(tab, m.tour), m.a, ja.points || ["rang", ja.rang || 150], ma, m.b, jb.points || ["rang", jb.rang || 150], mb, ab, false, ctx.regles || null);
      res.blessure = ab === m.a ? ba : ab === m.b ? bb : null;
      res.gene = [[m.a, ba], [m.b, bb]].filter(([, x]) => x && x[0] === "gêne").map(([n]) => n);
      res.duree = J.dureeMatch(res);
    }
    // qui sort blessée (forfait, abandon, ou gêne qui laisse des semaines d'arrêt)
    res.blesses = [[m.a, ba], [m.b, bb]].filter(([, x]) => x && x[2] > 0).map(([nom, x]) => ({ nom, type: x[0], semaines: x[2] }));
    tab.resultats[`${m.tour}-${m.i}`] = { vainqueur: res.vainqueur, score: res.score, ref: res.ref, date };
    return Object.assign({ cle: `${m.tour}-${m.i}`, tour: m.tour, a: m.a, b: m.b }, res);
  }
};
// le match de la compagne d'un jour passé qui n'a jamais été joué avec son outil : le serveur le joue (secours), sinon le tableau s'arrête
// (les tours du tableau et ceux du programme s'alignent par la fin : un tableau qui commence en cours de tournoi a moins de tours)
J.matchsEnRetard = function (tab, prog, jour, partenaire, tous) {
  if (!partenaire && !tous) return [];
  const tt = J.toursDe(tab.taille), tp = Object.keys(prog), out = [];
  tt.forEach((tour, i) => {
    const jours = prog[tp[tp.length - tt.length + i]] || prog[tour];
    const dernier = jours && jours[jours.length - 1];
    if (!dernier || dernier >= jour) return;
    // tous (1.1) : n'importe quel match en retard, pas seulement celui de la compagne
    for (const m of J.joueursDuTour(tab, tour)) if (!m.res && m.a && m.b && (tous || m.a === partenaire || m.b === partenaire)) out.push(Object.assign({ jour: dernier }, m));
  });
  return out;
};

// les heures des matchs simulés, d'après l'ordre de jeu du jour (publié la veille) : début, fin, court
J.heuresDuJour = function (resultats, grille, defaut) {
  const fin = new Map(), parCourt = {};
  const cle = m => J.norm(m.a) + "|" + J.norm(m.b);
  for (const g of grille || []) {
    let t = J.mn(g.debut);
    for (const m of g.matchs.concat(g.nuit ? [g.nuit] : [])) {
      if (m === g.nuit) t = Math.max(t, J.mn(g.nuit.pasAvant));
      else if (m.pasAvant) t = Math.max(t, J.mn(m.pasAvant));
      const r = resultats.find(x => cle(x) === cle(m) || (J.norm(x.a) === J.norm(m.b) && J.norm(x.b) === J.norm(m.a)));
      const d = r && r.duree ? r.duree : J.dureeEstimee(m.circuit, m.tour, false);
      if (r) { r.court = g.court; r.debut = J.hm(t); r.fin = J.hm(t + d); }
      t += d + 15;
    }
  }
  let t = J.mn(defaut || "11:00");
  for (const r of resultats) if (!r.fin && !r.attente) { r.court = r.court || "Court annexe"; r.debut = J.hm(t); r.fin = J.hm(t + (r.duree || 100)); t += 40; }
  return resultats;
};
}
// --- 06-outil.js ---
{
// TE4 2.0 — étape 3 : l'outil nouvelleJournee (lit la base, prépare la journée, l'enregistre, renvoie le brief).
const J = globalThis.__TE4J;
// un nom réduit au prénom et au nom de famille (« Dominic Stephan Stricker » = « Dominic Stricker »)
J.cleNom = n => { const m = J.slug(n).split("-").filter(Boolean); return m.length > 1 ? m[0] + "|" + m[m.length - 1] : m.join(""); };
// une recherche par nom : exact (cleNom), sinon par le nom de famille s'il n'y a qu'une personne qui le porte
J.indexNoms = function (paires, strict) {
  const M = new Map(), fam = new Map();
  for (const [nom, v] of paires) {
    if (!nom) continue;
    const k = J.cleNom(nom); M.set(k, v);
    const f = k.split("|").slice(-1)[0];
    fam.set(f, fam.has(f) && fam.get(f) !== v ? null : v);
  }
  // strict : le nom de famille seul ne sert que si on n'a donné qu'un mot
  return nom => { const k = J.cleNom(nom); return M.has(k) ? M.get(k) : strict && k.includes("|") ? null : (fam.get(k.split("|").slice(-1)[0]) || null); };
};

J.VILLE_LIEU = { "Roland-Garros": "Paris", "Queen’s": "Londres", "Queen's": "Londres", "Wimbledon": "Londres", "US Open": "New York", "US OPEN": "New York",
  "The Tennis Invitational (sur invitation)": "Londres", "Washington DC": "Washington", "Hamburg": "Hambourg", "Monte-Carlo": "Monaco" };
J.villeTournoi = c => J.VILLE_LIEU[c.lieu] || J.VILLE_LIEU[c.titre] || c.lieu || c.titre || "";
J.memeVille = (a, b) => { const x = J.norm(a), y = J.norm(b); return !!x && !!y && (x.includes(y) || y.includes(x) || (x === "londres" && y === "wimbledon") || (x === "wimbledon" && y === "londres")); };
J.slug = s => J.norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// la ligne de base_tournois d'un tournoi du calendrier (même circuit, même année, même nom ou même ville)
J.tournoiBase = function (cal, tournois) {
  const an = +cal.date_debut.slice(0, 4), circ = cal.circuit;
  const cands = tournois.filter(t => t.circuit === circ && t.annee === an);
  const s1 = J.slug(cal.titre), s2 = J.slug(J.villeTournoi(cal));
  return cands.find(t => t.id === `${circ.toLowerCase()}-${an}-${s1}`) || cands.find(t => J.slug(t.nom).includes(s1) || s1.includes(J.slug(t.nom))) || cands.find(t => J.slug(t.nom).includes(s2)) || null;
};
J.tailleDe = (cal, base) => (base && base.taille) || ({ "GRAND CHELEM": 128, "MASTERS 1000": 96, "WTA 1000": 96, "ATP 500": 32, "WTA 500": 32, "ATP 250": 28, "WTA 250": 32 }[(cal.details && cal.details.categorie) || ""] || 32);

J.nouvelleJournee = async function (code, args, rpc) {
  const date = String(args.date || "").trim(), ville = String(args.ville || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !ville) throw new Error("date (AAAA-MM-JJ) et ville (où Lucas se réveille) sont obligatoires");
  let X = await rpc("gpt_jour_contexte", { code, jour: date });
  // des jours sautés à rattraper (la WTA du serveur) : le calendrier et les tableaux remontent jusqu'au premier jour manquant
  {
    const F0 = X.fiches || [], r0 = (F0.find(f => f.type === "reglages-jour") || {}).data || {}, e0 = (F0.find(f => f.type === "wta-etat") || {}).data || {};
    if (r0.wta && e0.jusqua && e0.jusqua < J.addDays(date, -1)) X = await rpc("gpt_jour_contexte", { code, jour: date, depuis: J.addDays(e0.jusqua, 1) });
  }
  const F = X.fiches || [], par = t => F.filter(f => f.type === t), une = t => (par(t)[0] || {}).data || null;
  const deja = F.find(f => f.type === "journee" && f.id === "journee-" + date);
  if (deja && deja.data && deja.data.brief && !args.refaire && J.norm(deja.data.ville) === J.norm(ville)) return { brief: deja.data.brief, deja_prepare: true };
  const reglages = une("reglages-jour") || {}, noms = une("noms") || {}, programme = une("programme") || {};
  const journees = par("journee").filter(f => f.id < "journee-" + date).map(f => f.data).filter(Boolean);

  // les tournois en cours dans la ville (aujourd'hui et demain)
  const cal = (X.calendrier || []).filter(c => c.type === "tournoi" && J.memeVille(J.villeTournoi(c), ville));
  const enCours = d => cal.filter(c => c.date_debut <= d && (c.date_fin || c.date_debut) >= d);
  const lignes = enCours(date).concat(enCours(J.addDays(date, 1)).filter(c => !enCours(date).includes(c)));
  const bases = lignes.map(c => ({ cal: c, base: J.tournoiBase(c, X.tournois || []) }));
  const ids = bases.filter(x => x.base).map(x => x.base.id);
  const matchs = ids.length ? (await rpc("gpt_jour_matchs", { code, tournois: ids })) || [] : [];

  const vedettes = new Set([noms.joueur, noms.partenaire].filter(Boolean));
  const rangDe = {}; for (const j of (X.classementATP || []).concat(X.classementWTA || [])) rangDe[J.norm(j.nom)] = j.rang;
  const paysTournoi = /Paris|Monaco|Lyon|Metz/i.test(ville) ? "France" : null;
  const fichesOut = [], actuOut = [], matchsOut = [], programmeTexte = [], classementsOut = [], wtaSecours = [], nouvellesTop75 = [], retraitesWTA = [], nouvellesTop200 = [];
  // 1.1 : la santé du serveur (ce qui bloquait ou manquait, et ce qui a été réparé) : une section du brief, seulement quand il y a quelque chose
  const sante = [];
  let odjDemainTexte = "";
  const tournoisEnCours = [], blessures = [];

  // les tournois suivis : ceux du joueur et de sa compagne, et tout ce qui se joue sur le site où le joueur est en lice (tournois combinés)
  const joueurSet = new Set((programme.tournois && programme.tournois.joueur) || []), partenaireSet = new Set((programme.tournois && programme.tournois.partenaire) || []);
  const joueurIci = lignes.some(c => joueurSet.has(c.id) && c.date_debut <= date && (c.date_fin || c.date_debut) >= date);
  // absentes : en pause, blessées (la simulation), ou retirées par l'utilisateur
  // (jour par jour : les jours rattrapés ont chacun leurs absentes, et une blessure du rattrapage compte tout de suite)
  const absences = [];
  for (const j of journees) {
    for (const e of (j.circuit || [])) if (e.effet === "pause") absences.push({ nom: e.sujet, du: j.date, jours: 7 * (e.semaines || 8) });
    for (const bl of (j.blessures || [])) absences.push({ nom: bl.nom, du: bl.date || j.date, jours: 7 * bl.semaines });
  }
  const absentesLe = d => { const s = new Set(reglages.absentes || []); for (const a of absences) if (a.du <= d && J.joursEntre(a.du, d) < a.jours) s.add(a.nom); return s; };
  const absentes = absentesLe(date);
  // après le lancement (réglage « wta »), le serveur fait toute la WTA : les jours sautés, le classement du lundi, les tableaux du jour
  let S = null;
  if (reglages.wta) {
    const tabsExistants = {};
    for (const f of par("tableau")) if (f.data && f.data.cree) tabsExistants[f.id.replace(/^tableau-/, "")] = f.data;
    // un tournoi WTA en cours dans la base (avant le lancement, le chat Stats) continue avec son tableau
    for (const c of (X.calendrier || []).filter(c => J.estWTA(c) && c.date_debut <= date && (c.date_fin || c.date_debut) >= date && !tabsExistants[c.id])) {
      const b = J.tournoiBase(c, X.tournois || []);
      const ms = b ? (await rpc("gpt_jour_matchs", { code, tournois: [b.id] })) || [] : [];
      if (ms.length) tabsExistants[c.id] = Object.assign(J.tableauDepuisBase(J.tailleWTA(c) >= 96 ? 128 : J.tailleWTA(c) > 32 ? 64 : 32, ms, (b.infos || {}).tableau || null), { cree: true, du: c.date_debut, au: c.date_fin || c.date_debut, categorie: J.categorieWTA(c), titre: c.titre, entrants: J.tailleWTA(c) });
    }
    // 1.1 : ce qui manque au tableau et existe dans les résultats écrits à part y revient (un import ne peut plus rien effacer)
    for (const t of J.reconcilierTous(tabsExistants, X)) {
      sante.push(`${t.titre} : ${t.retrouves.length} résultat${t.retrouves.length > 1 ? "s" : ""} manquai${t.retrouves.length > 1 ? "ent" : "t"} au tableau et y ${t.retrouves.length > 1 ? "sont revenus" : "est revenu"} (${t.retrouves.map(r => `${r.tour} ${r.vainqueur} ${r.score || ""}`.trim()).join(" ; ")}).`);
      const c = (X.calendrier || []).find(x => x.id === t.id) || { id: t.id };
      for (const r of t.retrouves) if (r.date && r.date < date) matchsOut.push(J.ligneMatch(c, r, r.date));
    }
    const registre = (await rpc("gpt_wta_points", { code, du: J.addDays(date, -400), au: date })) || [];
    S = J.preparerWTA({ date, cal: X.calendrier || [], X, par, une, reglages, noms, programme, absentes, absences, absentesLe, registre, tabsExistants });
  }
  const actifs = [];
  for (const { cal: c, base } of bases) {
    let tab = (S && S.tabs[c.id]) || (par("tableau").find(f => f.id === "tableau-" + c.id) || {}).data || null;
    tab = tab || (base ? J.tableauDepuisBase(J.tailleDe(c, base) >= 96 ? 128 : J.tailleDe(c, base) > 32 ? 64 : 32, matchs.filter(m => m.tournoi_id === base.id), (base.infos || {}).tableau || null) : null);
    if (!tab) continue;
    tournoisEnCours.push({ id: base ? base.id : c.id, cal: c.id, circuit: c.circuit, pays: paysTournoi });
    actifs.push({ c, base, tab, prog: J.programmeDe(Object.assign({ id: c.id, taille: tab.entrants || tab.taille }, c), c.circuit) });
  }
  // un ordre de jeu par site et par jour (les deux circuits ensemble)
  // masque : l'ordre de jeu sort à 14h ; les matchs du jour qui finissent après restent « vainqueur de … »
  const faireOdj = (jour, masque) => {
    const fs = [];
    for (const { c, tab, prog } of actifs) {
      if (c.date_debut > jour || (c.date_fin || c.date_debut) < jour) continue;
      const vu = !masque ? tab : Object.assign({}, tab, { resultats: Object.fromEntries(Object.entries(tab.resultats || {}).filter(([, v]) => !(v && v.date === masque && (!v.fin || v.fin > "14:00")))) });
      const ms = J.matchsDuJour(vu, prog, jour).filter(m => !m.res);
      if (!ms.length) continue;
      // la vedette compte aussi quand elle n'est encore qu'une possibilité (« vainqueur de … »)
      const estVedette = m => [m.a, m.b, m.aLabel, m.bLabel].some(x => x && [...vedettes].some(v => String(x).includes(v)));
      const rangLabel = (nom, label) => rangDe[J.norm(nom)] || String(label || "").replace(/^vainqueur de /, "").split(" / ").map(x => rangDe[J.norm(x.trim())]).filter(Boolean).sort((x, y) => x - y)[0];
      const liste = ms.map(m => ({ circuit: c.circuit, tour: m.tour, i: m.i, a: m.aLabel, b: m.bLabel, vedette: estVedette(m), rangA: rangLabel(m.a, m.aLabel), rangB: rangLabel(m.b, m.bLabel) }));
      fs.push({ id: `odj-${c.id}-${jour}`, type: "odj", titre: `Ordre de jeu ${c.titre} ${jour}`, data: { date: jour, tournoi: c.id, circuit: c.circuit, ville: J.villeTournoi(c), matchs: liste } });
    }
    if (!fs.length) return { fiches: [], texte: "" };
    const odj = J.ordreDeJeu(fs[0].data.tournoi, jour, fs.flatMap(f => f.data.matchs));
    for (const f of fs) f.data.grille = odj.grille.map(g => Object.assign({}, g, { matchs: g.matchs.filter(m => m.circuit === f.data.circuit), nuit: g.nuit && g.nuit.circuit === f.data.circuit ? g.nuit : null }));
    fs[0].data.site = odj.grille; fs[0].data.publie = odj.publie;
    return { fiches: fs, texte: J.odjTexte(odj) };
  };
  // l'ATP (le classement du jeu, importé en fin de semaine) : un joueur du top 75 sans fiche de personnalité, le jour où le classement arrive
  const nouveauxTop75ATP = [];
  if (X.dateATP && J.joursEntre(X.dateATP, date) >= 0 && J.joursEntre(X.dateATP, date) <= 1) {
    const avecFicheATP = new Set((X.personnalites || []).map(J.cleNom));
    for (const l of (X.classementATP || []).filter(l => l.rang <= 75 && l.nom !== noms.joueur && !avecFicheATP.has(J.cleNom(l.nom)))) {
      nouveauxTop75ATP.push(l);
      fichesOut.push({ id: "a-faire-claude-perso-" + J.slug(l.nom), type: "a-faire-claude", titre: `Fiche de personnalité à écrire : ${l.nom}`,
        data: { quoi: "personnalite", circuit: "ATP", nom: l.nom, rang: l.rang, date: X.dateATP } });
    }
  }
  // le premier jour sur place, l'ordre de jeu d'aujourd'hui n'a pas été préparé hier : on le fait maintenant (publié hier à 14h)
  let odjAujourdhui = par("odj").filter(f => f.data && f.data.date === date);
  if (!odjAujourdhui.length && actifs.length) { const o = faireOdj(date); odjAujourdhui = o.fiches; fichesOut.push(...o.fiches); }
  // l'ordre de jeu publié hier à 14h garde « vainqueur de A / B » pour les matchs qui ont fini après ; le matin, ils sont finis :
  // on écrit le nom de qui a gagné (le téléphone et le brief) (7 déc. 2026 : une demie du 3 juin restait « vainqueur de … »)
  {
    const gagnant = (a, b) => {
      const k = [J.norm(a), J.norm(b)].sort().join("|"), cle = (x, y) => [J.norm(x), J.norm(y)].sort().join("|");
      for (const m of matchs) if (m.vainqueur && (!m.date || m.date < date) && cle(m.joueur_a, m.joueur_b) === k) return m.vainqueur;
      for (const f of par("resultats-jour")) if (f.data && f.data.date < date) for (const x of f.data.matchs || []) if (x.vainqueur && cle(x.a, x.b) === k) return x.vainqueur;
      return null;
    };
    const resoudre = nom => { const m = String(nom || "").match(/^vainqueure? de (.+?) \/ (.+)$/); return m ? gagnant(m[1].trim(), m[2].trim()) || nom : nom; };
    odjAujourdhui = odjAujourdhui.map(f => {
      let change = false;
      const fix = m => { if (!m) return m; const a = resoudre(m.a), b = resoudre(m.b); if (a !== m.a || b !== m.b) { change = true; return Object.assign({}, m, { a, b }); } return m; };
      const grille = l => (l || []).map(g => Object.assign({}, g, { matchs: (g.matchs || []).map(fix), nuit: fix(g.nuit) }));
      const data = Object.assign({}, f.data, { matchs: (f.data.matchs || []).map(fix) });
      if (f.data.site) data.site = grille(f.data.site);
      if (f.data.grille) data.grille = grille(f.data.grille);
      if (!change) return f;
      const g = Object.assign({}, f, { data });
      fichesOut.push({ id: g.id, type: g.type || "odj", titre: g.titre, texte: g.texte || "", tags: g.tags || [], data });
      return g;
    });
  }
  // les matchs WTA d'aujourd'hui, partout (les heures : l'ordre de jeu du site, publié hier)
  if (S) {
    const grilles = {}; for (const f of odjAujourdhui) if (f.data && f.data.grille) grilles[f.data.tournoi] = f.data.grille;
    if (!S.dejaJoue) J.jouerWTA(S, date, grilles);
    const o = J.finirWTA(S);
    fichesOut.push(...o.fiches); matchsOut.push(...o.matchs); for (const bl of o.blessures) blessures.push(bl); classementsOut.push(...o.classements);
    wtaSecours.push(...(o.secours || []));
    sante.push(...(o.sante || []));
    retraitesWTA.push(...(o.retraites || []));
    nouvellesTop200.push(...(o.top200 || []));
    // une joueuse qui entre dans le top 75 sans fiche de personnalité : une note pour Claude (il l'écrit), et une ligne dans le brief
    const avecFiche = new Set((X.personnalites || []).map(J.cleNom));
    for (const l of o.classements.filter(l => l.type === "technique" && l.rang <= 75 && l.nom !== noms.partenaire && !avecFiche.has(J.cleNom(l.nom)))) {
      nouvellesTop75.push(l);
      fichesOut.push({ id: "a-faire-claude-perso-" + J.slug(l.nom), type: "a-faire-claude", titre: `Fiche de personnalité à écrire : ${l.nom}`,
        data: { quoi: "personnalite", circuit: "WTA", nom: l.nom, rang: l.rang, date: l.date } });
    }
    // les résultats d'hier passent dans les matchs de la base (le téléphone les montre partout)
    // (depuis le dernier jour préparé : après des jours sautés, rien ne se perd ; l'écriture est idempotente)
    for (const f of par("resultats-jour").filter(f => f.data && f.data.date < date && f.data.circuit === "WTA")) {
      const c = (X.calendrier || []).find(x => x.id === f.data.tournoi) || { id: f.data.tournoi };
      for (const x of f.data.matchs || []) if (x.vainqueur) matchsOut.push(J.ligneMatch(c, x, f.data.date));
    }
  }
  // l'ordre de jeu de demain (il tient compte des résultats d'aujourd'hui)
  { const o = faireOdj(J.addDays(date, 1), date); fichesOut.push(...o.fiches); odjDemainTexte = o.texte; }
  // le programme d'aujourd'hui : l'ordre de jeu publié hier (ses matchs à lui et à sa compagne ; tout l'ordre de jeu juste en dessous)
  let odjAujourdhuiTexte = "";
  const leSien = m => [m.a, m.b].some(x => x && [noms.joueur, noms.partenaire].filter(Boolean).some(n => String(x).includes(n)));
  for (const f of odjAujourdhui.filter(f => f.data.site)) {
    odjAujourdhuiTexte += (odjAujourdhuiTexte ? "\n" : "") + J.odjTexte({ grille: f.data.site });
    for (const g of f.data.site) for (const m of g.matchs.concat(g.nuit ? [g.nuit] : [])) {
      if (m.vedette && leSien(m)) programmeTexte.push(`${m.a} – ${m.b} (${m.circuit} ${m.tour}) : ${g.court}, ${m === g.nuit ? "session de nuit, pas avant " + g.nuit.pasAvant : (m.pasAvant ? "pas avant " + m.pasAvant : "vers " + m.debutEstime)}.`);
    }
  }

  // les relations : la note (les changements de l'utilisateur), le temps qui passe, les nouveaux du top 100 (13-relations.js)
  const REL = J.relationsDuJour ? J.relationsDuJour(X, date, noms, classementsOut.filter(l => l.type === "technique" && l.date === date)) : null;
  // le compte X anonyme : le temps qui passe, la note du téléphone, la ligne du brief (14-anonymat.js ; rien si te4-relations.sql n'est pas encore lancé)
  let ANO = null;
  if (J.anonymatDuJour) { try { ANO = await J.anonymatDuJour(code, date, rpc); } catch (e) { ANO = null; } }
  // 1.2 : la cote dans son pays (cachée) et le débat du moment (30-cote.js ; rien si te4-12.sql n'est pas encore lancé)
  let COTE = null;
  if (J.coteDuJour) { try { COTE = await J.coteDuJour(code, date, rpc); } catch (e) { COTE = null; } }
  // 1.2 (22 déc. 2026) : la mémoire de la carrière (31-memoire.js ; rien si te4-12-memoire.sql n'est pas encore lancé)
  let MEM = [];
  if (J.memoireLire) { try { MEM = await J.memoireLire(code, rpc); } catch (e) { MEM = []; } }
  // le matin, seuls les matchs d'avant aujourd'hui sont connus
  const matchsPasses = matchs.filter(m => !m.date || m.date < date);
  const C = {
    date, ville, avecPartenaire: args.avec_compagne, voyage: !!args.voyage, noms,
    pistes: par("ue").map(f => Object.assign({ id: f.id }, f.data)),
    ueHistorique: journees.filter(j => j.ue && j.ue.id).map(j => ({ date: j.date, id: j.ue.id, theme: j.ue.theme, ton: j.ue.ton })),
    circuitBanque: par("circuit").map(f => Object.assign({ id: f.id }, f.data)),
    circuitHistorique: journees.flatMap(j => (j.circuit || []).map(e => Object.assign({ date: j.date }, e))),
    meteoCanon: une("meteo-canon") || {}, calendrier: X.calendrier || [], programme,
    tournois: [], tournoisEnCours, matchs: matchsPasses, derniersTours: ["QF", "SF", "F", "R4", "R3"],
    entourage: une("entourage") || {}, cercles: une("cercles") || {},
    croisesHistorique: journees.map(j => ({ date: j.date, noms: j.croises || [] })),
    journalistes: par("journaliste"), presseHistorique: journees.map(j => ({ date: j.date, noms: j.presse || [] })),
    arelire: par("arelire"), actuDuJour: X.actu || [], classementWTA: X.classementWTA || [], classementATP: X.classementATP || [],
    exclusCircuit: [noms.joueur, noms.partenaire].concat((une("cercles") || { joueurs: [] }).joueurs.filter(j => j.cercle === "proche").map(j => j.nom)).filter(Boolean),
    exclusSite: [noms.joueur].filter(Boolean),
    matchsRecents: matchsPasses.filter(m => !journees.some(j => (j.remarquables || []).includes(m.id))).sort((a, b) => (b.ordre || 0) - (a.ordre || 0)).slice(0, 24),
    sante, aFaireTE4: par("a-faire-te4").map(f => f.data), programmeTexte, odjAujourdhuiTexte, odjDemainTexte, joueurIci, wtaSecours, nouvellesTop75, retraitesWTA, nouvellesTop200, nouveauxTop75ATP,
    memoireFiches: MEM, memoireHistorique: journees.map(j => ({ date: j.date, ville: j.ville, m: j.memoire || null })),
    anonymat: ANO, cote: COTE, persoDe: J.persosParCle ? J.persosParCle(X.persos, true) : (() => null), relations: REL ? REL.R : null, relNouveaux: REL ? REL.nouveaux : [], relNotes: REL ? REL.notesLues : []
  };
  // 1.1 : un dossier public qui bouge (29-dossiers.js)
  try { C.dossiers = par("dossier"); C.dossierDuJour = J.dossiersDuJour ? J.dossiersDuJour({ date, dossiers: C.dossiers, journees }) : []; } catch (e) { C.dossierDuJour = []; }
  // 1.1 : la technique secrète (28-technique.js) : une ligne le jour d'un match de la compagne ou le lendemain d'une séance notée
  try { const P0 = noms.partenaire; C.technique = J.techBrief ? J.techBrief(une("technique"), date, noms, odjAujourdhui.some(o => ((o.data || {}).matchs || []).some(m => m.a === P0 || m.b === P0))) : null; } catch (e) { C.technique = null; }
  // 1.1 : qui parle (les déclas) et les sujets de conversation hors tennis (26-declas.js, 27-sujets.js)
  try { C.declas = J.declasDuJour ? J.declasDuJour(Object.assign({}, C, { persos: X.persos || [], matchsHier: X.matchsHier || [], journees, odjDuJour: odjAujourdhui.map(f => f.data) })) : []; } catch (e) { C.declas = []; }
  try {
    const ent = ((une("entourage") || {}).personnes || []).filter(p => (p.presence || []).some(x => x.du <= date && x.au >= date)).map(p => p.court || p.nom);
    C.sujets = J.sujetsDuJour ? J.sujetsDuJour({ date, sujetsBanque: une("sujets"), journees, presents: [String(noms.joueur || "").split(" ")[0]].concat(ent, args.avec_compagne ? [noms.partenaireCourt || noms.partenaire || ""] : []).filter(Boolean) }) : [];
  } catch (e) { C.sujets = []; }
  const b = J.brief(C);
  b.journee.declas = C.declas || []; b.journee.sujets = (C.sujets || []).map(s => s.id); b.journee.dossiers = (C.dossierDuJour || []).map(d => ({ f: d.f, e: d.e }));
  // les tensions et les amitiés de la vie du circuit entrent dans les liens « entre eux » (13-relations.js)
  if (REL && J.lienEntreEux) {
    const liens = b.journee.circuit.filter(e => e.lien);
    for (const e of liens) { const r = J.lienEntreEux(REL.R, e.lien.a, e.lien.b, e.lien.ecart, e.lien.pourquoi, date, "circuit"); REL.fiches = REL.fiches.filter(f => f.id !== r.id).concat([J.ficheAutres(r)]); }
    if (liens.length) {
      const clWd = classementsOut.filter(l => l.type === "technique" && l.date === date);
      const txt = J.texteNoteRelations(REL.R, (X.classementATP || []).filter(l => l.rang <= 100), (clWd.length ? clWd : X.classementWTA || []).filter(l => l.rang <= 100), date);
      if (txt !== REL.R.note.txt) { REL.R.note.txt = txt; REL.note = txt; REL.fiches = REL.fiches.filter(f => f.id !== "relations-note").concat([{ id: "relations-note", type: "relations-note", titre: "La note Relations (dernier texte écrit par le serveur)", data: REL.R.note }]); }
    }
  }
  // les nouvelles du circuit apparaissent dans le téléphone, dans la journée
  b.journee.circuit.forEach((e, k) => {
    const h = 9 + Math.floor(J.h01(`TE4-ACTU|${date}|${k}`) * 11), mi = Math.floor(J.h01(`TE4-ACTU-M|${date}|${k}`) * 60);
    actuOut.push({ id: `srv-${date}-${k}`, quand: `${date} ${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`, type: "info", circuit: e.circuit || null, titre: e.titre_en || e.titre, chapo: null, texte: "", tags: ["circuit", e.type] });
  });
  fichesOut.push({ id: "journee-" + date, type: "journee", titre: "Journée du " + date, data: Object.assign({}, b.journee, { brief: b.texte, blessures }) });
  // une seule ligne par id (après des jours sautés, la même fiche peut revenir : la dernière compte)
  const unique = L => [...new Map(L.map(x => [x.id, x])).values()];
  const ecrit = await rpc("gpt_jour_ecrire", { code, jour: date, fiches: unique(fichesOut), matchs: unique(matchsOut), actu: unique(actuOut), meteo: b.journee.meteo.texte });
  if (classementsOut.length) ecrit.classements = await rpc("gpt_wta_classement", { code, lignes: classementsOut });
  if (REL && (REL.fiches.length || REL.note)) ecrit.relations = await rpc("gpt_relations_ecrire", { code, fiches: REL.fiches, note: REL.note, quand: date });
  return { brief: b.texte, enregistre: ecrit };
};
}
// --- 07-regles.js ---
{
// TE4 2.0 — étape 4 : les règles à la demande (les sources découpées en fiches, mot pour mot) et la recherche dans les archives.
const J = globalThis.__TE4J;

J.MOTS_VIDES = new Set(("les des une un le la de du et en au aux pour par sur dans avec sans que qui quoi quand comment est sont ete etre fait faire " +
  "ce cette ces son sa ses leur leurs il elle ils elles on nous vous je tu me te se lui mon ma mes ton ta tes pas plus tres tout tous toute " +
  "dit dire apres avant pendant entre vers chez quel quelle quels quelles ou mais donc car comme si deja encore aussi bien regle regles combien comment pourquoi quoi doit faut peut").split(" "));

// la question du narrateur → les mots (requête « ou »), la question entière (bonus « et ») et les sujets reconnus
J.requete = function (texte) {
  const t = J.norm(String(texte || ""));
  const mots = [...new Set(t.split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !J.MOTS_VIDES.has(w)))].slice(0, 14);
  return { mots, question: t };
};

J.regles = async function (code, args, rpc) {
  const sujet = String(args.sujet || "").trim();
  if (!sujet) throw new Error("sujet obligatoire (par exemple « conférence de presse », « les langues », « la météo »)");
  const q = J.requete(sujet);
  const n = Math.max(1, Math.min(8, +args.n || 3));
  const res = await rpc("gpt_regles", { code, mots: q.mots, question: q.question, types: args.source === "etat" ? ["etat"] : null, n });
  if (!res || !res.length) return { texte: `Rien dans les sources pour « ${sujet} ». Les sources entières restent la référence.`, fiches: [] };
  const texte = res.map(f => `【${f.repere || f.titre}${f.repere && !f.repere.endsWith(f.titre) ? " — " + f.titre : ""}】\n${f.texte}`).join("\n\n");
  return { texte: `Ce que disent les sources (mot pour mot ; si le chat a décidé autrement depuis, le chat prime) :\n\n${texte}`, fiches: res.map(f => ({ id: f.id, repere: f.repere, titre: f.titre })) };
};

J.archives = async function (code, args, rpc) {
  if (args.id || (Array.isArray(args.ids) && args.ids.length)) {
    const ids = args.ids && args.ids.length ? args.ids : [args.id];
    const res = await rpc("gpt_archive", { code, ids: ids.map(String) });
    if (!res || !res.length) return { texte: "Aucune archive avec cet identifiant." };
    return { texte: res.map(a => `【${a.titre}${a.du ? " — " + a.du + (a.au && a.au !== a.du ? " → " + a.au : "") : ""}】\n${a.texte}`).join("\n\n") };
  }
  const question = String(args.question || "").trim();
  if (!question) throw new Error("question obligatoire (des noms, un lieu, un sujet)");
  const q = J.requete(question);
  if (!q.mots.length) return { texte: "Question trop vague : donne un nom, un lieu, un sujet." };
  const res = await rpc("gpt_archives", { code, mots: q.mots, du: args.du || null, au: args.au || null, n: Math.max(1, Math.min(10, +args.n || 5)) });
  if (!res || !res.length) return { texte: `Rien dans les archives pour « ${question} ». Ne l'invente pas : si c'est important, demande à Lucas.`, resultats: [] };
  const lignes = res.map(a => `- [${a.id}] ${a.du || "?"}${a.au && a.au !== a.du ? " → " + a.au : ""} — ${a.titre}${a.genre === "detail" ? " (détail tiré des chats)" : ""} : ${a.extrait}`);
  return {
    texte: `Dans les archives (les plus proches d'abord ; pour lire une journée en entier : archives avec son id) :\n${lignes.join("\n")}`,
    resultats: res.map(a => ({ id: a.id, du: a.du, titre: a.titre }))
  };
};

// les sections des sources à relire aujourd'hui, d'après la journée (pour le brief du matin)
J.PERIODES_SEMAINE = [[1, 4, "1"], [5, 12, "2"], [13, 19, "3"], [20, 22, "4"], [23, 25, "5"], [26, 27, "6"], [28, 33, "7"], [34, 36, "8"], [37, 41, "9"], [42, 43, "10a"], [44, 44, "10b"], [45, 46, "11"], [47, 53, "12"]];
J.semaineIso = function (date) {
  const d = new Date(date + "T00:00:00Z"), n = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - n);
  return Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
};
J.periodeDe = function (date) {
  // Wimbledon commence la veille du premier jour, le dimanche (PÉRIODE 6 § 1)
  if (new Date(date + "T12:00:00Z").getUTCDay() === 0 && J.semaineIso(J.addDays(date, 1)) === 26) return "6";
  const s = J.semaineIso(date), m = +date.slice(5, 7);
  if (m === 12 && s <= 2) return "12";
  return (J.PERIODES_SEMAINE.find(([a, b]) => s >= a && s <= b) || [0, 0, "12"])[2];
};
J.reglesDuJour = function (C, ctx) {
  const out = [`PÉRIODE ${J.periodeDe(C.date)}`];
  const prog = (C.programmeTexte || []).join(" ");
  const joueur = C.noms && C.noms.joueur, partenaire = C.noms && C.noms.partenaire;
  if (joueur && prog.includes(joueur)) out.push("MATCHS ET MÉDIAS § 3 ter et 3 quater (ton match)", "MATCHS ET MÉDIAS § 5 à 10 (la conférence)");
  if (partenaire && prog.includes(partenaire)) out.push(`MATCHS ET MÉDIAS § 3 ter et 3 quater (le match de ${(C.noms && C.noms.partenaireCourt) || "sa compagne"})`);
  if (ctx.contexte === "tournoi") out.push("TENNIS ET MONDE § 3 (faire vivre un tournoi)");
  if (ctx.contexte === "maison") out.push("VIE_HORS_COURT § 1 (la maison)");
  const cal = (C.calendrier || []).filter(r => r.date_debut <= C.date && (r.date_fin || r.date_debut) >= C.date);
  if (cal.some(r => r.type === "council")) out.push("COUNCIL § 3 et § 6");
  if (cal.some(r => /sponsor|nike|shooting|tournage|business/i.test(r.titre))) out.push("SPONSORS § 4 (le business)");
  if (cal.some(r => /laver cup/i.test(r.titre))) out.push("LAVER CUP");
  return [...new Set(out)];
};
}
// --- 08-wta.js ---
{
// TE4 2.0 — étape 6 : toute la WTA par le serveur (tous les tournois de la semaine, le classement et la Race du lundi).
// Une seule machine : les tableaux sont tirés le premier jour, chaque jour se joue avec le moteur des matchs,
// les points tombent au barème des sources à la fin de chaque tournoi, et chaque lundi le classement se calcule
// sur 52 semaines (ce qui a été gagné il y a un an tombe). Les jours sautés se rattrapent dans l'ordre.
const J = globalThis.__TE4J;

J.BAREME_WTA = { "GRAND CHELEM": [2000, 1300, 780, 430, 240, 130, 70, 10], "WTA 1000": [1000, 650, 390, 215, 120, 65, 35, 10],
  "WTA 500": [500, 325, 195, 108, 60, 32, 1], "WTA 250": [250, 163, 98, 54, 31, 1] };
J.POIDS_CAT = { "GRAND CHELEM": 4, "WTA 1000": 3, "WTA 500": 2, "WTA 250": 1 };
J.categorieWTA = cal => String((cal.details || {}).categorie || "").toUpperCase();
J.estFinales = cal => cal && cal.type === "tournoi" && cal.circuit === "WTA" && J.categorieWTA(cal) === "WTA FINALS";
J.estWTA = cal => cal && cal.type === "tournoi" && cal.circuit === "WTA" && (!!J.BAREME_WTA[J.categorieWTA(cal)] || J.estFinales(cal));
J.tailleWTA = cal => {
  const c = J.categorieWTA(cal);
  if (c === "GRAND CHELEM") return 128;
  if (c === "WTA 1000") return J.joursEntre(cal.date_debut, cal.date_fin || cal.date_debut) > 8 ? 96 : 56;
  return 32;
};
J.lundiDe = d => J.addDays(d, -((new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7));

// qui joue quoi cette semaine : les plus gros tournois d'abord ; en Grand Chelem et en WTA 1000, tout le monde vient ;
// en 500 et en 250, chacune choisit (le haut du classement se repose plus souvent, ne joue presque jamais un 250)
J.entreesSemaine = function (lundi, tournois, classement, absentes, partenaire, sesTournois, dejaPrises) {
  const prises = new Set(dejaPrises || []), out = {};
  const ordre = tournois.slice().sort((a, b) => (J.POIDS_CAT[J.categorieWTA(b)] || 0) - (J.POIDS_CAT[J.categorieWTA(a)] || 0) || (a.id < b.id ? -1 : 1));
  for (const t of ordre) {
    const c = J.categorieWTA(t), taille = J.tailleWTA(t), gros = c === "GRAND CHELEM" || c === "WTA 1000";
    const libre = j => !prises.has(j.nom) && !absentes.has(j.nom) && !(j.nom === partenaire && !sesTournois.has(t.id));
    const veut = j => {
      if (gros) return true;
      const x = J.h01(`TE4-WTA-CHOIX|${lundi}|${j.nom}|${t.id}`), r = j.rang || 200;
      if (c === "WTA 500") return x < (r <= 10 ? 0.3 : r <= 30 ? 0.45 : r <= 80 ? 0.5 : 0.3);
      return x < (r <= 10 ? 0.03 : r <= 30 ? 0.2 : r <= 80 ? 0.5 : 0.7);
    };
    const liste = [];
    for (const j of classement) { if (liste.length >= taille) break; if (libre(j) && veut(j)) liste.push(j.nom); }
    // le tableau se complète avec celles qui restent, sans faire venir le haut du classement dans un petit tournoi
    const plancher = c === "WTA 250" ? 25 : c === "WTA 500" ? 8 : 0;
    for (const j of classement) { if (liste.length >= taille) break; if (libre(j) && !liste.includes(j.nom) && (j.rang || 999) > plancher) liste.push(j.nom); }
    if (partenaire && sesTournois.has(t.id) && !liste.includes(partenaire) && !absentes.has(partenaire)) { if (liste.length >= taille) liste.pop(); liste.push(partenaire); }
    for (const n of liste) prises.add(n);
    out[t.id] = liste;
  }
  return out;
};

// les points d'un tableau fini, au barème (le premier tour prend toujours la dernière valeur du barème)
J.pointsTableau = function (tab, categorie) {
  // pointsAvant : ceux des tours joués avant le début du tableau du serveur (un tableau repris en cours de tournoi)
  const bar = J.BAREME_WTA[categorie] || J.BAREME_WTA["WTA 250"], tours = J.toursDe(tab.taille), pts = Object.assign({}, tab.pointsAvant || {});
  tours.forEach((tour, r) => {
    for (const m of J.joueursDuTour(tab, tour)) {
      if (!m.res || !m.a || !m.b) continue;
      const perdant = m.res.vainqueur === m.a ? m.b : m.a, dist = tours.length - 1 - r;
      // un tableau qui commence en cours de tournoi (decalage = les tours d'avant) : son premier tour n'est pas le vrai premier tour
      const p = r === 0 && !tab.decalage ? bar[bar.length - 1] : (bar[dist + 1] !== undefined ? bar[dist + 1] : bar[bar.length - 1]);
      pts[perdant] = Math.max(pts[perdant] || 0, p);
      if (tour === "F") pts[m.res.vainqueur] = bar[0];
    }
  });
  return pts;
};
J.tableauFini = tab => J.joueursDuTour(tab, "F").some(m => m.res);

// le classement du lundi : la somme des points des 52 dernières semaines ; la Race : depuis le premier lundi de l'année
// une joueuse = un seul nom, même si deux tableaux l'écrivent autrement (accents) : celui du classement d'avant s'il existe
// courbe : les points du classement au lancement, rang par rang ; au-delà du 150e rang, le rang affiché suit cette courbe
// (le circuit réel a des centaines de joueuses que la base ne connaît pas : 130 points, c'est autour du 450e rang, pas du 210e)
J.rangSurCourbe = function (courbe, p) {
  if (!courbe || !courbe.length || p <= 0) return null;
  const n = courbe.length;
  if (p >= courbe[n - 1]) { for (let r = 0; r < n; r++) if (courbe[r] <= p) return r + 1; return n; }
  return Math.round(n * Math.pow(courbe[n - 1] / p, 1 / 1.3));
};
J.classementWTA = function (lundi, registre, infos, nomsConnus, courbe) {
  const tech = {}, race = {}, debut = J.addDays(lundi, -364), an = lundi.slice(0, 4), nom = {};
  for (const n of nomsConnus || []) nom[J.slug(n)] = n;
  for (const e of registre) {
    if (!(e.date > debut && e.date <= lundi)) continue;
    for (const [n0, p] of Object.entries(e.points || {})) {
      const k = J.slug(n0), n = nom[k] || (nom[k] = n0);
      tech[n] = (tech[n] || 0) + p;
      if (e.date.slice(0, 4) === an) race[n] = (race[n] || 0) + p;
    }
  }
  const seuil = courbe && courbe.length >= 150 ? courbe[149] : null;
  const lignes = (obj, type) => {
    let avant = 0;
    return Object.entries(obj).filter(([, p]) => p > 0).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 300)
      .map(([nom, points], i) => {
        let rang = i + 1;
        if (type === "technique" && seuil != null && points < seuil) rang = Math.max(rang, J.rangSurCourbe(courbe, points) || rang);
        rang = Math.max(rang, avant + 1); avant = rang;
        return { circuit: "WTA", type, date: lundi, joueur_id: "wta-" + J.slug(nom), nom, rang, points, source: "serveur" };
      });
  };
  return { technique: lignes(tech, "technique"), race: lignes(race, "race"), infos };
};

// la WTA du serveur, en deux temps pour la journée du narrateur :
// J.preparerWTA joue les jours sautés, puis, pour aujourd'hui, le classement du lundi et les tableaux du premier jour ;
// J.jouerWTA joue les matchs d'aujourd'hui (avec l'ordre de jeu du site où il est, pour les heures) ; J.finirWTA range tout.
J.preparerWTA = function (C) {
  const S = { C, out: { fiches: [], matchs: [], blessures: [], classements: [], registre: [], secours: [], regens: [], retraites: [], top200: [], sante: [] }, tabs: Object.assign({}, C.tabsExistants || {}),
    registre: (C.registre || []).slice(), sesTournois: new Set(((C.programme.tournois || {}).partenaire) || []),
    classement: (C.X.classementWTA || []).map(j => ({ nom: j.nom, rang: j.rang, points: j.points, age: j.age, pays: j.pays })) };
  const etat = C.une("wta-etat") || {};
  S.premier = etat.jusqua ? J.addDays(etat.jusqua, 1) : C.date;
  S.dejaJoue = S.premier > C.date;
  if (S.dejaJoue) return S;
  for (let d = S.premier, n = 0; d < C.date && n < 21; d = J.addDays(d, 1), n++) { J.debutJourWTA(S, d); J.jouerWTA(S, d, null); }
  J.debutJourWTA(S, C.date);
  return S;
};
J.actifsWTA = (S, jour) => (S.C.cal || []).filter(c => J.estWTA(c) && c.date_debut <= jour && (c.date_fin || c.date_debut) >= jour);
// et ceux qui viennent de finir sans être finis (le dernier match était celui de la compagne, pas encore joué) : le secours les termine
J.aFinirWTA = (S, jour) => (S.C.cal || []).filter(c => J.estWTA(c) && (c.date_fin || c.date_debut) < jour && S.tabs[c.id] && !S.tabs[c.id].points);
// les joueuses (classement, âge, pays) et le contexte du moteur pour un tournoi
// la force d'une joueuse pour le moteur des matchs : surtout son niveau (11-vivier.js : ses points au lancement, l'âge, le potentiel
// des jeunes), un peu sa forme (ses points du moment) ; sans ça, une joueuse qui perd des points perd aussi sa force et dégringole
J.forceWTA = function (S, j, lundi) {
  const p = Math.max(1, j.points || 1), v = J.valeurWTA && S.V ? J.valeurWTA(S, j.nom, lundi) : 0;
  return v > 0 ? Math.round(Math.pow(v, 0.75) * Math.pow(p, 0.25)) : p;
};
J.joueusesWTA = function (S, jour) {
  const joueuses = {}, parSlug = {}, lundi = jour ? J.lundiDe(jour) : null;
  for (const j of S.classement) parSlug[J.slug(j.nom)] = joueuses[j.nom] = { points: lundi ? J.forceWTA(S, j, lundi) : j.points, rang: j.rang, age: j.age, pays: j.pays, rangPot: j.rangPot };
  return { joueuses, parSlug };
};
J.ctxWTA = function (S, c, tab, J0) {
  const C = S.C;
  for (const n of tab.slots || []) if (n && n !== "BYE" && !J0.joueuses[n] && J0.parSlug[J.slug(n)]) J0.joueuses[n] = J0.parSlug[J.slug(n)];
  const surface = /gazon/i.test((c.details || {}).surface || "") ? "gazon" : /terre/i.test((c.details || {}).surface || "") ? "terre" : "dur";
  // niveaux : la force des joueuses vient de leur niveau caché (11-vivier.js), qui contient déjà le potentiel des jeunes et le déclin
  return { joueuses: J0.joueuses, surfaces: C.une("wta-surfaces") || {}, surface, partenaire: C.noms.partenaire, niveaux: !!S.V,
    pays: /Paris|Lyon|Metz|Strasbourg|Rouen/i.test(J.villeTournoi(c)) ? "France" : null, regles: C.reglages.regles || null,
    retours: J.retoursDe ? J.retoursDe(C.une("technique")) : {} };
};
J.progWTA = (c, tab) => tab && tab.finales ? { SF: [J.addDays(tab.au, -1)], F: [tab.au] } : J.programmeDe(Object.assign({ id: c.id, taille: tab.entrants || tab.taille }, c), "WTA");
// les Finales : les 8 premières de la Race, deux poules de 4 (1, 4, 5, 8 / 2, 3, 6, 7), trois matchs chacune, puis demies et finale
J.creerFinales = function (S, c, jour, absentes) {
  const an = jour.slice(0, 4), race = {};
  for (const e of S.registre) if (e.date.slice(0, 4) === an && e.date <= jour) for (const [n, p] of Object.entries(e.points || {})) race[n] = (race[n] || 0) + p;
  const q = Object.entries(race).filter(([n]) => !absentes.has(n)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 8).map(([n]) => n);
  if (q.length < 8) return null;
  const groupes = [[q[0], q[3], q[4], q[7]], [q[1], q[2], q[5], q[6]]], rr = [];
  const paires = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]];
  // les poules jusqu'à l'avant-veille de la finale, un groupe par jour en alternance ; la veille, les demies ; le dernier jour, la finale
  const au = c.date_fin || J.addDays(c.date_debut, 7), dernier = Math.max(2, J.joursEntre(c.date_debut, au) - 2);
  groupes.forEach((g, gi) => paires.forEach(([x, y], k) => rr.push({ g: gi, a: g[x], b: g[y], i: rr.length, jour: J.addDays(c.date_debut, Math.min(dernier, gi + 2 * Math.floor(k / 2))) })));
  return { finales: true, taille: 4, slots: [null, null, null, null], resultats: {}, groupes, rr, du: c.date_debut, au, categorie: "FINALS", titre: c.titre };
};
// le classement d'une poule : victoires, puis le face-à-face, puis les sets
J.classementPoule = function (tab, gi) {
  const g = tab.groupes[gi], v = {}, sets = {};
  for (const n of g) { v[n] = 0; sets[n] = 0; }
  for (const m of tab.rr.filter(m => m.g === gi)) {
    const r = tab.resultats["RR-" + m.i]; if (!r || !r.vainqueur) continue;
    v[r.vainqueur]++;
    const nb = String(r.score || "").split(",").length; sets[r.vainqueur] += 2; sets[r.vainqueur === m.a ? m.b : m.a] += nb - 2;
  }
  const duel = (x, y) => { const m = tab.rr.find(m => m.g === gi && ((m.a === x && m.b === y) || (m.a === y && m.b === x))); const r = m && tab.resultats["RR-" + m.i]; return r ? (r.vainqueur === x ? -1 : 1) : 0; };
  return g.slice().sort((x, y) => v[y] - v[x] || duel(x, y) || sets[y] - sets[x]);
};
J.pointsFinales = function (tab) {
  const pts = {};
  for (const m of tab.rr) { const r = tab.resultats["RR-" + m.i]; if (r && r.vainqueur) pts[r.vainqueur] = (pts[r.vainqueur] || 0) + 200; }
  for (const m of J.joueursDuTour(tab, "SF")) if (m.res && m.res.vainqueur) pts[m.res.vainqueur] = (pts[m.res.vainqueur] || 0) + 400;
  for (const m of J.joueursDuTour(tab, "F")) if (m.res && m.res.vainqueur) pts[m.res.vainqueur] = (pts[m.res.vainqueur] || 0) + 500;
  for (const g of tab.groupes) for (const n of g) if (!pts[n]) pts[n] = 0;
  return pts;
};
// le jour des Finales : les matchs de poule du jour, puis les demies quand les poules sont finies
J.jouerFinales = function (S, c, tab, jour, ctx, secours) {
  const out = [], P = S.C.noms.partenaire;
  for (const m of tab.rr) {
    if (tab.resultats["RR-" + m.i]) continue;
    const enRetard = m.jour < jour, aujourdhui = m.jour === jour;
    if (!aujourdhui && !enRetard) continue;
    const elle = m.a === P || m.b === P;
    if (elle && aujourdhui && !secours) { out.push({ cle: "RR-" + m.i, a: m.a, b: m.b, attente: "le match de la compagne (son propre outil)" }); continue; }
    if (!elle && enRetard && !secours) continue;
    if (secours && !(elle && enRetard)) continue;
    const x = J.unMatchWTA(tab, { a: m.a, b: m.b, tour: "RR", i: m.i }, m.jour, J.villeTournoi(c), ctx);
    if (secours) x.secours = true;
    out.push(x);
  }
  // les demies : le 1er d'une poule contre le 2e de l'autre
  if (!tab.slots[0] && tab.rr.every(m => tab.resultats["RR-" + m.i])) { const A = J.classementPoule(tab, 0), B = J.classementPoule(tab, 1); tab.slots = [A[0], B[1], B[0], A[1]]; }
  return out;
};
// un tournoi fini : ses points, ajoutés le lundi d'après (le classement de ce lundi les compte)
J.pointsSiFiniWTA = function (S, c, tab) {
  if (tab.points || !J.tableauFini(tab)) return;
  tab.points = true;
  const e = { tournoi: c.id, categorie: tab.categorie, date: J.addDays(tab.au, 1), points: tab.finales ? J.pointsFinales(tab) : J.pointsTableau(tab, tab.categorie), source: "serveur" };
  S.registre.push(e); S.out.registre.push(e);
  S.out.fiches.push({ id: `wtapts-${e.date}-${J.slug(c.id)}`, type: "wta-points", titre: `Points WTA — ${c.titre} (ajoutés le ${e.date})`, data: e });
};
// au début de chaque jour : le match de la compagne resté en plan un jour d'avant (son outil n'a pas servi) est joué au jour prévu
// et signalé dans le brief ; un tournoi qu'il terminait reçoit ses points avant le classement du lundi
J.secoursWTA = function (S, jour) {
  const C = S.C, J0 = J.joueusesWTA(S, jour), P = C.noms.partenaire;
  S.ficheSecours = S.ficheSecours || {};
  for (const c of J.actifsWTA(S, jour).concat(J.aFinirWTA(S, jour))) {
    const tab = S.tabs[c.id];
    if (!tab) continue;
    const ctx = J.ctxWTA(S, c, tab, J0);
    // 1.1 : tout match d'un jour passé encore sans résultat (pas seulement celui de la compagne), tour après tour (un match rejoué
    // donne le joueur du tour suivant) : sinon le tableau s'arrête en silence
    for (let passe = 0; passe < 8; passe++) {
      const retard = J.matchsEnRetard(tab, J.progWTA(c, tab), jour, P, true).map(m => () => {
        const x = Object.assign(J.unMatchWTA(tab, m, m.jour, J.villeTournoi(c), ctx), { secours: true, jour: m.jour });
        if (m.a !== P && m.b !== P) { x.rejoue = true; S.out.sante.push(`${c.titre}, ${J.tourReel(tab, m.tour)} : ${m.a} – ${m.b} n'avait aucun résultat (prévu le ${m.jour}) ; joué ce matin : ${x.vainqueur} ${x.score}.`); }
        return x;
      });
      if (tab.finales && passe === 0) for (const x of J.jouerFinales(S, c, tab, jour, ctx, true)) retard.push(() => Object.assign(x, { jour: (tab.rr.find(r => "RR-" + r.i === x.cle) || {}).jour }));
      if (!retard.length) break;
      for (const jouer of retard) {
        const x = jouer(), d = x.jour;
        if (!x.rejoue) S.out.secours.push(Object.assign({ tournoi: c.titre, date: d }, x));
        for (const bl of (x.blesses || [])) { S.out.blessures.push(Object.assign({ date: d }, bl)); if (C.absences) C.absences.push({ nom: bl.nom, du: d, jours: 7 * bl.semaines }); }
        // une seule fiche par jour et par tournoi, qui garde tous les matchs joués en secours ce jour-là
        const id = `resultats-${c.id}-${d}-secours`;
        if (!S.ficheSecours[id]) { S.ficheSecours[id] = { id, type: "resultats-jour", titre: `Résultats ${c.titre} ${d} (secours)`, data: { date: d, tournoi: c.id, circuit: "WTA", matchs: [] } }; S.out.fiches.push(S.ficheSecours[id]); }
        S.ficheSecours[id].data.matchs = S.ficheSecours[id].data.matchs.filter(y => y.cle !== x.cle).concat([x]);
        S.out.matchs.push(J.ligneMatch(c, x, d));
      }
    }
    J.pointsSiFiniWTA(S, c, tab);
  }
};
J.debutJourWTA = function (S, jour) {
  const C = S.C;
  J.secoursWTA(S, jour);
  // le lundi : le classement et la Race (sauf s'il existe déjà dans la base)
  if (new Date(jour + "T12:00:00Z").getUTCDay() === 1 && C.X.dateWTA !== jour) {
    // le circuit secondaire de la semaine écoulée, la regen du mois, puis le classement (11-vivier.js)
    if (J.secondaireWTA) { J.secondaireWTA(S, jour); S.out.regens.push(...J.nouvelleRegen(S, jour)); }
    const cl = J.classementWTA(jour, S.registre, null, S.classement.map(j => j.nom), S.V && S.V.courbe);
    if (cl.technique.length) {
      S.out.classements.push(...cl.technique, ...cl.race);
      const infos = {}; for (const j of S.classement) infos[j.nom] = j;
      const reg = J.infosRegens ? J.infosRegens(S, jour) : {};
      S.classement = cl.technique.map(l => Object.assign({}, infos[l.nom] || {}, reg[l.nom] || {}, { nom: l.nom, rang: l.rang, points: l.points }));
      if (J.nouvellesTop200) (S.out.top200 = S.out.top200 || []).push(...J.nouvellesTop200(S, cl.technique));
    }
    if (J.retraitesWTA) S.out.retraites.push(...J.retraitesWTA(S, jour));
  }
  // les tableaux du premier jour, tous ensemble pour la semaine
  let nouveaux = J.actifsWTA(S, jour).filter(c => !S.tabs[c.id]);
  if (!nouveaux.length) return;
  // absentes : blessées, en pause, et retraitées (elles ne s'inscrivent plus nulle part)
  if (J.etatVivier) J.etatVivier(S);
  const absentes = new Set(C.absentesLe ? C.absentesLe(jour) : C.absentes || []);
  if (S.V) for (const n of Object.values(S.V.retraites).flat()) absentes.add(n);
  for (const c of nouveaux.filter(J.estFinales)) { const tab = J.creerFinales(S, c, jour, absentes); if (tab) S.tabs[c.id] = tab; }
  nouveaux = nouveaux.filter(c => !J.estFinales(c));
  if (!nouveaux.length) return;
  const prises = Object.values(S.tabs).filter(t => (t.au || "") >= jour).flatMap(t => t.slots.concat(t.groupes ? t.groupes.flat() : []).filter(x => x && x !== "BYE"));
  const entrees = J.entreesSemaine(J.lundiDe(jour), nouveaux, S.classement, absentes, C.noms.partenaire, S.sesTournois, prises);
  for (const c of nouveaux) {
    const choisies = S.classement.filter(j => entrees[c.id].includes(j.nom));
    for (const n of entrees[c.id]) if (!choisies.some(j => j.nom === n)) choisies.push({ nom: n, rang: 999 });
    const tab = J.creerTableau(c.id, Math.max(4, entrees[c.id].length), choisies, {});
    S.tabs[c.id] = Object.assign(tab, { du: c.date_debut, au: c.date_fin || c.date_debut, categorie: J.categorieWTA(c), titre: c.titre });
  }
};
J.jouerWTA = function (S, jour, grilles) {
  if (J.etatVivier) J.etatVivier(S);
  const C = S.C, J0 = J.joueusesWTA(S, jour);
  for (const c of J.actifsWTA(S, jour)) {
    const tab = S.tabs[c.id];
    if (!tab) continue;
    const ctx = J.ctxWTA(S, c, tab, J0);
    const res = (tab.finales ? J.jouerFinales(S, c, tab, jour, ctx, false) : []).concat(J.simulerJour(tab, J.progWTA(c, tab), jour, J.villeTournoi(c), ctx));
    J.heuresDuJour(res, grilles && grilles[c.id], "11:00");
    for (const x of res) if (x.fin && tab.resultats[x.cle]) tab.resultats[x.cle].fin = x.fin;
    for (const x of res) for (const bl of (x.blesses || [])) { S.out.blessures.push(Object.assign({ date: jour }, bl)); if (C.absences) C.absences.push({ nom: bl.nom, du: jour, jours: 7 * bl.semaines }); }
    if (res.length) S.out.fiches.push({ id: `resultats-${c.id}-${jour}`, type: "resultats-jour", titre: `Résultats ${c.titre} ${jour}`, data: { date: jour, tournoi: c.id, circuit: "WTA", matchs: res } });
    // les jours déjà passés vont tout de suite dans les matchs de la base ; ceux d'aujourd'hui, demain (le téléphone ne les montre pas avant l'heure)
    if (jour < C.date) for (const x of res) if (x.vainqueur) S.out.matchs.push(J.ligneMatch(c, x, jour));
    J.pointsSiFiniWTA(S, c, tab);
  }
};
J.finirWTA = function (S) {
  if (S.dejaJoue) return S.out;
  for (const [id, tab] of Object.entries(S.tabs)) if ((tab.au || "9999") >= J.addDays(S.premier, -1)) S.out.fiches.push({ id: "tableau-" + id, type: "tableau", titre: "Tableau " + (tab.titre || id), data: tab });
  if (J.finirVivier) J.finirVivier(S);
  S.out.fiches.push({ id: "wta-etat", type: "wta-etat", titre: "La WTA du serveur : jusqu'où les jours sont joués", data: { jusqua: S.C.date } });
  return S.out;
};
// 1.1 (11 déc. 2026) — le tableau se reconstruit à partir des résultats écrits à part. Un tableau est une seule fiche que plusieurs
// outils réécrivent, et qu'un import peut remettre à un état ancien (le 7 déc., un vieux fichier a remis celui de Roland-Garros au
// 1er juin : deux quarts de finale ont disparu). Les résultats, eux, restent dans les fiches « resultats-jour »
// et dans les matchs de la base : à chaque lecture, ce qui y est et manque au tableau y revient (le canon du chat d'abord, puis
// le résultat d'origine, puis un match rejoué en secours). Un résultat déjà dans le tableau ne change jamais.
J.reconcilierTableau = function (tab, lignes) {
  if (!tab || !tab.resultats || !Array.isArray(lignes) || !lignes.length) return [];
  const prio = r => (r.source === "narrateur" ? 0 : r.secours ? 2 : r.source === "base" ? 3 : 1), parCle = {};
  for (const r of lignes) { if (!r || !r.cle || !r.vainqueur) continue; if (!parCle[r.cle] || prio(r) < prio(parCle[r.cle])) parCle[r.cle] = r; }
  const tours = tab.finales ? ["RR", "SF", "F"] : J.toursDe(tab.taille), rangT = k => tours.indexOf(k.split("-")[0]);
  const retrouves = [];
  for (const k of Object.keys(parCle).sort((x, y) => rangT(x) - rangT(y) || (+x.split("-")[1]) - (+y.split("-")[1]))) {
    if (tab.resultats[k] && tab.resultats[k].vainqueur) continue;
    const r = parCle[k], [tour, i] = k.split("-");
    if (tour !== "RR") {
      const m = J.joueursDuTour(tab, tour).find(x => x.i === +i);
      if (!m || !m.a || !m.b || ![m.a, m.b].some(n => J.slug(n) === J.slug(r.vainqueur))) continue;
    }
    tab.resultats[k] = Object.assign({ vainqueur: r.vainqueur, score: r.score, ref: r.ref || null, date: r.date || null }, r.fin ? { fin: r.fin } : {}, { retrouve: r.source || "resultats" });
    retrouves.push(Object.assign({ cle: k, tour }, r));
  }
  return retrouves;
};
// les résultats écrits à part, rangés par tournoi (gpt_jour_contexte : resultatsTableaux)
J.resultatsParTournoi = X => { const m = {}; for (const r of (X && X.resultatsTableaux) || []) if (r && r.tournoi) (m[r.tournoi] = m[r.tournoi] || []).push(r); return m; };
J.reconcilierTous = function (tabs, X) {
  const RT = J.resultatsParTournoi(X), out = [];
  for (const [id, tab] of Object.entries(tabs || {})) { const r = J.reconcilierTableau(tab, RT[id] || []); if (r.length) out.push({ id, titre: tab.titre || id, retrouves: r }); }
  return out;
};
J.ligneMatch = (c, x, jour) => ({ id: `${c.id}-${x.cle}`, tournoi_id: c.id, circuit: "WTA", tour: x.tour, ordre: null, date: jour, joueur_a: x.a, joueur_b: x.b,
  vainqueur: x.vainqueur, score: x.score, ref: x.ref || null, stats: { duree: x.duree || null, simulation: true } });
}
// --- 09-atp.js ---
{
// TE4 2.0 — étape 6 : l'ATP vient du jeu. Le narrateur verse dans la base ce que l'utilisateur lui donne (captures du jeu) :
// le tableau d'un tournoi (le premier tour, de haut en bas, avec les « BYE ») et les résultats, au fil des jours.
// Le serveur reconnaît les noms, place chaque match dans le tableau, et le téléphone et le brief s'en servent.
const J = globalThis.__TE4J;

// un nom tel qu'on le lit sur une capture → le nom de la base (exact, sans accents, « C. Alcaraz », ou le nom de famille seul s'il est unique)
J.nomATP = function (n, joueurs) {
  const brut = String(n || "").trim();
  if (!brut) return { nom: null };
  if (/^bye$/i.test(brut)) return { nom: "BYE" };
  const s = J.slug(brut), par = joueurs.parSlug[s];
  if (par) return { nom: par.nom };
  const m = brut.match(/^([A-Za-zÀ-ÿ])\.?\s+(.+)$/), fam = J.slug(m ? m[2] : brut.split(/\s+/).slice(-1)[0]);
  const cands = (joueurs.parFamille[fam] || []).filter(j => !m || J.slug(j.nom)[0] === J.slug(m[1])[0]);
  if (cands.length === 1) return { nom: cands[0].nom, devine: true };
  return { nom: brut, inconnu: true };
};
J.indexJoueurs = function (liste) {
  const parSlug = {}, parFamille = {};
  for (const j of liste || []) {
    parSlug[J.slug(j.nom)] = j;
    const mots = J.slug(j.nom).split("-");
    for (let k = 1; k < mots.length; k++) { const f = mots.slice(k).join("-"); (parFamille[f] = parFamille[f] || []).push(j); }
  }
  return { parSlug, parFamille };
};
J.tailleTableau = n => n <= 32 ? 32 : n <= 64 ? 64 : 128;

J.resultatsATP = async function (code, args, rpc) {
  const nomT = String(args.tournoi || "").trim();
  if (!nomT) throw new Error("tournoi obligatoire (son nom ou sa ville, comme dans le CALENDRIER)");
  const X = await rpc("gpt_atp_contexte", { code, annee: +args.annee || null });
  const annee = X.annee, jour = /^\d{4}-\d{2}-\d{2}$/.test(String(args.date || "")) ? args.date : X.jour;
  const s = J.slug(nomT);
  // le tournoi : dans la base, sinon dans le calendrier (on le crée)
  let t = (X.tournois || []).find(x => J.slug(x.nom) === s || J.slug(x.id).endsWith("-" + s)) || (X.tournois || []).find(x => J.slug(x.nom).includes(s) || s.includes(J.slug(x.nom)));
  const cal = (X.calendrier || []).find(c => J.slug(c.titre) === s || J.slug(J.villeTournoi(c)) === s) || (X.calendrier || []).find(c => J.slug(c.titre).includes(s) || J.slug(J.villeTournoi(c)).includes(s) || s.includes(J.slug(J.villeTournoi(c))));
  if (!t && !cal) return { texte: `Tournoi introuvable : « ${nomT} » (ni dans la base ${annee}, ni dans le calendrier ATP). Écris-le comme dans le CALENDRIER.` };
  if (!t) {
    const ville = J.villeTournoi(cal);
    t = { id: `atp-${annee}-${J.slug(ville || cal.titre)}`, circuit: "ATP", annee, semaine: null, nom: ville || cal.titre, categorie: (cal.details || {}).categorie || null,
      surface: (cal.details || {}).surface || null, taille: J.tailleDe(cal, null), champion: null, finaliste: null, score_finale: null, source: "jeu (narrateur)", infos: { debut: cal.date_debut } };
  }
  t.infos = Object.assign({}, t.infos || {});
  const joueurs = J.indexJoueurs(X.joueurs);
  const notes = [], inconnus = new Set();
  const lire = n => { const r = J.nomATP(n, joueurs); if (r.inconnu) inconnus.add(r.nom); if (r.devine) notes.push(`« ${n} » lu comme ${r.nom}`); return r.nom; };

  // le tableau : le premier tour de haut en bas, avec les BYE
  const lignes = Array.isArray(args.tableau) ? args.tableau : [];
  let taille = J.tailleTableau(t.taille || 32);
  if (lignes.length) {
    const paires = lignes.map(p => Array.isArray(p) ? p : [p && (p.a || p.joueur_a), p && (p.b || p.joueur_b)]);
    taille = J.tailleTableau(paires.length * 2);
    if (paires.length !== taille / 2) return { texte: `Le tableau doit avoir ${taille / 2} lignes au premier tour, BYE compris (reçu : ${paires.length}). Recopie-le de haut en bas, avec les « BYE ».` };
    t.infos.tableau = paires.flatMap(([a, b]) => [lire(a), lire(b)]);
    const vus = new Set(), deux = new Set();
    for (const n of t.infos.tableau) if (n && n !== "BYE") { if (vus.has(n)) deux.add(n); vus.add(n); }
    if (deux.size) return { texte: `Le tableau a des noms en double : ${[...deux].join(", ")}. Relis la capture (un nom mal lu ?) et renvoie le tableau entier. Rien n'a été enregistré.` };
    if (!t.taille || t.taille > taille || t.taille <= taille / 2) t.taille = t.infos.tableau.filter(x => x && x !== "BYE").length;
  }
  const existants = (await rpc("gpt_jour_matchs", { code, tournois: [t.id] })) || [];
  const tab = J.tableauDepuisBase(taille, existants, t.infos.tableau || null);
  const tours = J.toursDe(taille), off = J.offsetsTableau(taille), out = new Map();
  const ligne = (tour, i, a, b, v, score, date) => {
    const k = tours.indexOf(tour), ordre = off[k] + i;
    return { id: `${t.id}-${String(ordre).padStart(3, "0")}`, tournoi_id: t.id, circuit: "ATP", tour: J.tourBase(taille, tour), ordre, date: date || null,
      joueur_a: a, joueur_b: b, vainqueur: v || null, score: score || null, doute: [a, b].some(x => inconnus.has(x)), ref: null, stats: null };
  };
  // (le tableau du premier tour se garde dans le tournoi : un match n'entre dans la base qu'une fois joué)
  // les résultats : chaque match se retrouve dans le tableau par ses deux joueurs
  const pasPlaces = [];
  for (const r of Array.isArray(args.matchs) ? args.matchs : []) {
    const a = lire(r.a || r.joueur_a), b = lire(r.b || r.joueur_b), v = lire(r.vainqueur);
    if (!a || !b || !v || (v !== a && v !== b)) { notes.push(`ignoré (vainqueur pas parmi les deux joueurs) : ${r.a} – ${r.b}`); continue; }
    let place = null;
    for (const tour of tours) { for (const m of J.joueursDuTour(tab, tour)) if ((m.a === a && m.b === b) || (m.a === b && m.b === a)) { place = { tour, m }; break; } if (place) break; }
    if (!place) { pasPlaces.push(r); continue; }
    const { tour, m } = place;
    tab.resultats[`${tour}-${m.i}`] = { vainqueur: v, score: r.score || null, date: r.date || jour };
    out.set(`${tour}-${m.i}`, ligne(tour, m.i, m.a, m.b, v, r.score, r.date || jour));
  }
  // sans tableau connu, un résultat se garde quand même (hors du tableau : il ne fait pas avancer les tours)
  for (const r of pasPlaces) {
    const a = lire(r.a || r.joueur_a), b = lire(r.b || r.joueur_b), v = lire(r.vainqueur);
    const tour = J.tourServeur(taille, String(r.tour || "")) || null;
    out.set(`hors-${J.slug(a)}-${J.slug(b)}`, { id: `${t.id}-hors-${J.slug(a)}-${J.slug(b)}`, tournoi_id: t.id, circuit: "ATP", tour: tour ? J.tourBase(taille, tour) : (r.tour || null), ordre: null,
      date: r.date || jour, joueur_a: a, joueur_b: b, vainqueur: v, score: r.score || null, doute: true, ref: null, stats: null });
  }
  // la finale jouée : le champion du tournoi
  const fin = tab.resultats["F-0"];
  if (fin && fin.vainqueur) { const f = J.joueursDuTour(tab, "F")[0]; t.champion = fin.vainqueur; t.finaliste = f && (f.a === fin.vainqueur ? f.b : f.a); t.score_finale = fin.score || null; }
  const ecrit = await rpc("gpt_atp_ecrire", { code, tournoi: t, matchs: [...out.values()] });
  // ce qui reste à jouer, pour que le narrateur sache où en est le tableau
  const prochains = [];
  for (const tour of tours) { const ms = J.joueursDuTour(tab, tour).filter(m => !m.res && m.a && m.b && m.a !== "BYE" && m.b !== "BYE"); if (ms.length) { prochains.push(`${J.tourBase(taille, tour)} : ` + ms.slice(0, 16).map(m => `${m.a} – ${m.b}`).join(" ; ") + (ms.length > 16 ? ` (+${ms.length - 16})` : "")); break; } }
  const L = [`${t.nom} ${annee} : ${lignes.length ? "tableau du premier tour enregistré (" + t.taille + " joueurs) ; " : ""}${ecrit.matchs} résultat(s) enregistré(s) dans la base.`];
  if (pasPlaces.length) L.push(`Pas placés dans le tableau (il manque le tableau du premier tour, ou les tours d'avant) : ${pasPlaces.map(r => `${r.a} – ${r.b}`).join(" ; ")}. Gardés à part ; demande la capture du tableau à l'utilisateur si tu ne l'as pas.`);
  if (inconnus.size) L.push(`Noms inconnus dans la base (gardés tels quels, marqués à vérifier) : ${[...inconnus].join(", ")}.`);
  if (notes.length) L.push([...new Set(notes)].join(" ; ") + ".");
  if (t.champion) L.push(`Champion : ${t.champion} (bat ${t.finaliste} ${t.score_finale || ""}).`);
  if (prochains.length) L.push("À jouer ensuite : " + prochains[0] + ".");
  return { texte: L.join("\n"), tournoi: t.id };
};
}
// --- 10-compagne.js ---
{
// TE4 2.0 — étape 7 : le match de la compagne, joué par le serveur juste avant qu'il commence (le code de SIMULATION DES MATCHS).
// Blessure d'abord, puis le match ; le score est le vrai du premier au dernier point, le même à chaque appel.
// Le résultat entre dans son tableau (le tournoi continue) et le récit le raconte avec le déroulé jeu par jeu.
const J = globalThis.__TE4J;

// le déroulé jeu par jeu, lisible par le narrateur (qui sert, qui prend le jeu, les breaks)
J.derouleTexte = function (res, court) {
  const L = [], nom = n => court[n] || n;
  (res.deroule || []).forEach((jeux, s) => {
    const set = res.sets[s];
    let a = 0, b = 0;
    const lignes = jeux.map(([serveur, gagnant], k) => {
      if (gagnant === res.A) a++; else b++;
      const brk = serveur !== gagnant ? " — BREAK" : "";
      return `  Jeu ${k + 1} (service ${nom(serveur)}) : ${nom(gagnant)}${brk} → ${a}-${b}`;
    });
    if (set && set[2] !== null && set[2] !== undefined) {
      const gagnantTb = set[0] > set[1] ? res.A : res.B, l = set[2];
      lignes.push(`  Jeu décisif : ${nom(gagnantTb)} ${Math.max(7, l + 2)}-${l}`);
    }
    L.push(`Set ${s + 1} (${nom(res.A)} ${set ? set[0] : a}-${set ? set[1] : b} ${nom(res.B)}) :`, ...lignes);
  });
  if (res.stb) L.push(`Super jeu décisif : ${res.stb[0]}-${res.stb[1]} pour ${nom(res.vainqueur)}`);
  if (res.abandon) L.push(`Abandon de ${nom(res.abandon)}.`);
  return L.join("\n");
};

// les notes du match (12-notes.js), sinon le déroulé jeu par jeu
J.notesTexte = function (res, court, partenaire) {
  const n = J.notesMatch ? J.notesMatch(res, { court, partenaire }) : null;
  if (!n) return J.derouleTexte(res, court);
  return `LES NOTES DU MATCH (point par point : comment le point s'est terminé → le score du jeu, le service d'abord)\n${n.texte}\n\n${n.stats}`;
};
J.CONSIGNE_NOTES = "Ce sont les notes du match, comme celles que l'utilisateur donne pour ses propres matchs : chaque point se passe comme écrit (qui le gagne, comment). Tu les mets en scène (les gestes, la tension, le box, le public), sans changer ni ajouter un point, un jeu ou un fait de match. Les stats de la fin vont dans le tableau de fin de match.";

J.de = n => (/^[aeiouyhàâäéèêëîïôöûüAEIOUYHÀÂÄÉÈÊËÎÏÔÖÛÜ]/.test(String(n || "")) ? "d'" : "de ") + n;
J.matchCompagne = async function (code, args, rpc) {
  const X0 = await rpc("gpt_atp_contexte", { code, annee: null });
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(args.date || "")) ? args.date : X0.jour;
  const X = await rpc("gpt_jour_contexte", { code, jour: date });
  const F = X.fiches || [], par = t => F.filter(f => f.type === t), une = t => (par(t)[0] || {}).data || null;
  const noms = une("noms") || {}, reglages = une("reglages-jour") || {}, P = noms.partenaire;
  if (!P) throw new Error("la base ne dit pas qui est la compagne (fiche « noms »)");
  // déjà joué aujourd'hui : le même résultat, mot pour mot
  for (const f of par("resultats-jour").filter(f => f.data && f.data.date === date)) {
    const x = (f.data.matchs || []).find(x => (x.a === P || x.b === P) && x.vainqueur && !x.secours);
    if (x && !args.suivant) {
      const court = {}; for (const n of [x.a, x.b]) court[n] = n.split(" ").slice(-1)[0];
      return { texte: `Déjà joué aujourd'hui : ${String(x.texte || "").replace(/\s+\[P\(.*$/, "")} (réf ${x.ref || "—"}).\n${J.CONSIGNE_NOTES}\n\n${J.notesTexte(x, court, P)}`, deja: true, ref: x.ref, score: x.score, vainqueur: x.vainqueur };
    }
  }
  // son match : le premier match pas encore joué où elle est, dans les tableaux en cours
  let trouve = null;
  const RT = J.resultatsParTournoi ? J.resultatsParTournoi(X) : {};
  for (const f of par("tableau")) {
    const tab = f.data; if (!tab || !tab.slots) continue;
    // 1.1 : le tableau d'abord remis d'aplomb avec les résultats écrits à part (un import peut l'avoir remis à un état ancien)
    if (J.reconcilierTableau) J.reconcilierTableau(tab, RT[f.id.replace(/^tableau-/, "")] || []);
    // les Finales : ses matchs de poule (le jour prévu ou avant)
    if (tab.finales && !trouve) { const r = (tab.rr || []).find(r => (r.a === P || r.b === P) && !tab.resultats["RR-" + r.i] && r.jour <= date); if (r) { trouve = { f, tab, tour: "RR", m: { a: r.a, b: r.b, tour: "RR", i: r.i } }; break; } }
    for (const tour of J.toursDe(tab.taille)) {
      const m = J.joueursDuTour(tab, tour).find(x => x.a && x.b && (x.a === P || x.b === P) && !x.res);
      if (m) { trouve = { f, tab, tour, m }; break; }
      if (J.joueursDuTour(tab, tour).some(x => (x.a === P || x.b === P) && x.res && x.res.vainqueur !== P)) break;
    }
    if (trouve) break;
  }
  if (!trouve) {
    return { texte: `Pas de match ${J.de(noms.partenaireCourt || "ta compagne")} à jouer dans les tableaux du ${date}. Si son tournoi commence aujourd'hui, appelle d'abord nouvelleJournee (il tire le tableau).` };
  }
  const { f, tab, tour, m } = trouve;
  const c = (X.calendrier || []).find(x => x.id === f.id.replace(/^tableau-/, "")) || { id: f.id.replace(/^tableau-/, ""), titre: tab.titre, lieu: null, details: {} };
  const adv = m.a === P ? m.b : m.a;
  if (args.adversaire && J.slug(args.adversaire) !== J.slug(adv)) return { texte: `Attention : dans le tableau, son prochain match est contre ${adv} (${tour}), pas contre ${args.adversaire}. Rien n'a été joué.` };
  // le jour prévu par le programme du tournoi
  const prog = J.progWTA(c, tab), tp = Object.keys(prog), tt = J.toursDe(tab.taille);
  const jours = prog[tp[tp.length - tt.length + tt.indexOf(tour)]] || prog[tour] || [];
  if (jours.length && date < jours[0] && !args.forcer) return { texte: `Son ${tour} contre ${adv} est prévu à partir du ${jours[0]}, pas le ${date}. (forcer: true pour le jouer quand même.)` };
  // le contexte du moteur : le classement, les surfaces, et les modificateurs décidés par le narrateur avant le premier point
  const S = { C: { une, noms, reglages }, tabs: {}, registre: [], out: { fiches: [] }, classement: (X.classementWTA || []).map(j => ({ nom: j.nom, rang: j.rang, points: j.points, age: j.age, pays: j.pays })) };
  if (J.etatVivier) J.etatVivier(S);
  const ctx = J.ctxWTA(S, c, tab, J.joueusesWTA(S, date));
  const mods = {}; for (const [k, v] of Object.entries(args.modificateurs || {})) if (typeof v === "number" && isFinite(v)) mods[k] = Math.max(-30, Math.min(30, Math.round(v)));
  ctx.modsExtra = { [P]: mods };
  if (args.modificateurs_adversaire) { const ma = {}; for (const [k, v] of Object.entries(args.modificateurs_adversaire)) if (typeof v === "number" && isFinite(v)) ma[k] = Math.max(-30, Math.min(30, Math.round(v))); ctx.modsExtra[adv] = ma; }
  const x = J.unMatchWTA(tab, m, date, J.villeTournoi(c), ctx);
  // l'heure : celle de l'ordre de jeu du jour
  const odj = par("odj").find(o => o.data && o.data.date === date && o.data.tournoi === c.id);
  J.heuresDuJour([x], odj && odj.data && odj.data.grille, "11:00");
  if (x.fin && tab.resultats[x.cle]) tab.resultats[x.cle].fin = x.fin;
  x.compagne = true;
  // le tableau, et les résultats du jour (le téléphone les montre à leur heure ; ils entrent dans la base demain matin)
  const rj = par("resultats-jour").find(r => r.data && r.data.date === date && r.data.tournoi === c.id);
  const matchs = ((rj && rj.data.matchs) || []).filter(y => y.cle !== x.cle).concat([x]);
  const fiches = [Object.assign({}, f, { data: tab }), { id: `resultats-${c.id}-${date}`, type: "resultats-jour", titre: `Résultats ${c.titre} ${date}`, data: { date, tournoi: c.id, circuit: "WTA", matchs } }];
  const blesses = (x.blesses || []).map(b => `${b.nom} : ${b.type}${b.semaines ? `, ${b.semaines} semaine(s) d'arrêt` : ""}`);
  await rpc("gpt_jour_ecrire", { code, jour: date, fiches, matchs: [], actu: [] });
  const court = {}; for (const n of [P, adv]) court[n] = n.split(" ").slice(-1)[0];
  const L = [
    `${c.titre}, ${J.tourReel(tab, tour)} : ${x.texte.replace(/\s+\[P\(.*$/, "")} (réf ${x.ref}${x.duree ? `, environ ${Math.floor(x.duree / 60)} h ${String(x.duree % 60).padStart(2, "0")}` : ""}${x.court ? `, ${x.court}` : ""}${x.debut ? `, de ${x.debut} à ${x.fin}` : ""}).`,
    "C'est le vrai score, le même à chaque appel. " + J.CONSIGNE_NOTES,
    Object.keys(mods).length ? `Ses modificateurs : ${Object.entries(mods).map(([k, v]) => `${k} ${v > 0 ? "+" : ""}${v}`).join(", ")}.` : "",
    blesses.length ? `Blessure : ${blesses.join(" ; ")}.` : "",
    "",
    J.notesTexte(x, court, P)
  ].filter(l => l !== "");
  return { texte: L.join("\n"), ref: x.ref, score: x.score, vainqueur: x.vainqueur };
};

// un autre match simulé (exhibition, Laver Cup sans le joueur, un match qu'on veut voir) : le même moteur, la même clé (date, ville, tour)
J.simulerMatch = async function (code, args, rpc) {
  const a = String(args.a || "").trim(), b = String(args.b || "").trim(), ville = String(args.ville || "").trim();
  if (!a || !b || !ville) throw new Error("a, b et ville sont obligatoires (la ville comme dans le CALENDRIER)");
  const X0 = await rpc("gpt_atp_contexte", { code, annee: null });
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(args.date || "")) ? args.date : X0.jour;
  const tour = J.TOURS.includes(String(args.tour || "")) ? args.tour : "RR";
  const X = await rpc("gpt_jour_contexte", { code, jour: date });
  const cl = (X.classementATP || []).concat(X.classementWTA || []), parSlug = {};
  for (const j of cl) parSlug[J.slug(j.nom)] = j;
  const info = n => parSlug[J.slug(n)] || null;
  const force = (n, rang) => { const j = info(n); return j && j.points ? j.points : ["rang", +rang || (j && j.rang) || 150]; };
  const mods = o => { const m = {}; for (const [k, v] of Object.entries(o || {})) if (typeof v === "number" && isFinite(v)) m[k] = Math.max(-30, Math.min(30, Math.round(v))); return m; };
  const regles = Object.assign({}, J.REGLES_JEU, args.sets_gagnants === 3 ? { setsGagnants: 3 } : {});
  const ia = info(a), ib = info(b), A = ia ? ia.nom : a, B = ib ? ib.nom : b;
  const ba = J.blessure(date, ville, tour, A, (ia && ia.age) || 25), bb = J.blessure(date, ville, tour, B, (ib && ib.age) || 25);
  const ma = mods(args.modificateurs_a), mb = mods(args.modificateurs_b);
  if (ba && ba[0] === "gêne") ma.blessure = ba[1];
  if (bb && bb[0] === "gêne") mb.blessure = bb[1];
  const ab = ba && ba[0] === "abandon" ? A : bb && bb[0] === "abandon" ? B : null;
  if (ba && ba[0] === "forfait") return { texte: `${A} déclare forfait (${ba[2] ? ba[2] + " semaine(s) d'arrêt" : "rien de grave"}) : ${B} passe sans jouer.` };
  if (bb && bb[0] === "forfait") return { texte: `${B} déclare forfait (${bb[2] ? bb[2] + " semaine(s) d'arrêt" : "rien de grave"}) : ${A} passe sans jouer.` };
  const res = J.match(date, ville, tour, A, force(A, args.rang_a), ma, B, force(B, args.rang_b), mb, ab, !!args.super_tie_break, J.reglesParDefaut(regles) ? null : regles);
  res.gene = [[A, ba], [B, bb]].filter(([, x]) => x && x[0] === "gêne").map(([n]) => n);
  res.duree = J.dureeMatch(res);
  const court = {}; for (const n of [A, B]) court[n] = n.split(" ").slice(-1)[0];
  const L = [`${res.texte.replace(/\s+\[P\(.*$/, "")} (réf ${res.ref}, environ ${Math.floor(res.duree / 60)} h ${String(res.duree % 60).padStart(2, "0")}).`,
    "Le vrai score, le même à chaque appel (même date, même ville, même tour). " + J.CONSIGNE_NOTES,
    [ia ? "" : `${A} n'est pas au classement : force au rang ${args.rang_a || 150}.`, ib ? "" : `${B} n'est pas au classement : force au rang ${args.rang_b || 150}.`].filter(Boolean).join(" "),
    "", J.notesTexte(res, court, null)].filter(l => l !== "");
  return { texte: L.join("\n"), ref: res.ref, score: res.score, vainqueur: res.vainqueur };
};
}
// --- 11-vivier.js ---
{
// TE4 2.0 — étape 7 : le niveau caché des joueuses WTA, et le bas du classement qui vit.
// Chaque joueuse a un niveau (ce qu'elle « vaut » en points sur un an), mesuré sur une échelle FIXE : les points du classement
// au lancement, rang par rang. Une jeune (23 ans ou moins) monte vers son potentiel selon sa trajectoire (le tirage de potentiel()
// de SIMULATION DES MATCHS : éclosion, progression normale, plafond plus bas, échec), jusqu'à son pic vers 23-26 ans ;
// à partir de 30 ans, le niveau baisse (le profil de declin()) ; chaque saison a ses hauts et ses bas.
// Le vivier : les regens (une identité de la banque écrite par Claude) et de vraies jeunes encore hors classement ; elles montent
// et apparaissent au classement quand elles y arrivent. Le circuit secondaire (WTA 125, ITF) donne des points à celles qui ne jouent
// pas un tableau du circuit. À la fin de la saison, des joueuses prennent leur retraite. Rien de cela ne touche l'ATP.
const J = globalThis.__TE4J;

// le circuit secondaire : une semaine sur deux environ, un résultat tiré (premier tour perdu … titre), à la mesure de son niveau
J.SECONDAIRE = { rangMin: 40, q: 0.55, issues: [[0.40, 0.15], [0.25, 0.5], [0.17, 1.1], [0.10, 2.0], [0.05, 3.2], [0.03, 5.0]] };
J.SECONDAIRE.moyenne = J.SECONDAIRE.issues.reduce((s, [p, f]) => s + p * f, 0);
J.CAT_CIRCUIT = new Set(["GRAND CHELEM", "WTA 1000", "WTA 500", "WTA 250", "FINALS"]);
// les réglages du vivier (réglés sur dix saisons simulées : le niveau, les âges et le renouvellement restent ceux du circuit réel)
J.VIVIER = { regensParMois: 2, bruitSaison: 0.12, rangDepart: [450, 650], forme: 0.5, declinNiveau: [[30, 10], [31, 25], [32, 40], [33, 65], [34, 95], [35, 130], [36, 170], [37, 210]],
  // le bas du classement : la carrière s'arrête plus tôt (le circuit coûte cher) ; une carrière dans le top 200 dure en moyenne 6 à 7 ans
  arretBas: [[60, 28, 0.08], [100, 26, 0.14], [150, 25, 0.22]] };

// les points qu'on a au rang r dans un classement donné (au-delà du dernier, la pente du bas du classement)
J.pointsAuRang = function (classement, r) {
  const L = classement.filter(j => j.points > 0).sort((a, b) => a.rang - b.rang);
  if (!L.length) return 0;
  if (r <= 1) return L[0].points;
  if (r <= L.length) { const i = Math.floor(r) - 1, f = r - Math.floor(r); return L[i].points + f * ((L[i + 1] || L[i]).points - L[i].points); }
  const der = L[L.length - 1]; return der.points * Math.pow(der.rang / r, 1.3);
};
// l'échelle fixe : les points du classement au lancement (la courbe), rang par rang
J.refPoints = function (V, r) {
  const c = V.courbe; if (!c || !c.length) return 0;
  const n = c.length; r = Math.max(1, r);
  if (r <= n) { const i = Math.floor(r) - 1, f = r - Math.floor(r); return c[i] + f * ((c[i + 1] !== undefined ? c[i + 1] : c[i]) - c[i]); }
  return c[n - 1] * Math.pow(n / r, 1.3);
};
J.anneeDe = d => +String(d).slice(0, 4);

// la trajectoire d'une jeune : le même tirage que potentiel() (TE4-POT) ; c multiplie le classement visé, pic = l'âge du sommet
J.trajectoire = function (nom) {
  // (c varie un peu autour de la valeur de potentiel() : une éclosion va parfois bien plus haut que prévu)
  const x = J.rnd(`TE4-POT|${nom}`).random(), h = J.h01("TE4-PIC|" + nom), g = J.h01("TE4-C|" + nom);
  if (x < .2) return { type: "éclosion", c: .3 + .5 * g, pic: 21.5 + 2.5 * h };
  if (x < .65) return { type: "progression", c: .85 + .3 * g, pic: 22.5 + 3 * h };
  if (x < .9) return { type: "plafond plus bas", c: 1.6 + .8 * g, pic: 22 + 3 * h };
  return { type: "échec", c: 2.5 + 1.5 * g, pic: 21.5 + 2 * h };
};
// le potentiel d'une jeune réelle absente de la liste : ce que donne en moyenne son classement à son âge
J.potDefaut = function (rang, age) {
  const f = age <= 16 ? 8 : age <= 17 ? 6.5 : age <= 18 ? 5 : age <= 19 ? 4 : age <= 20 ? 3 : age <= 21 ? 2.2 : age <= 22 ? 1.7 : 1.35;
  return Math.max(1, Math.round((rang || 300) / f));
};
// le déclin du niveau (en points Elo, du profil de declin() : longévité, normal, précoce), à partir de 30 ans
J.declinNiveau = function (nom, age) {
  if (!age || age < 30) return 0;
  const x = J.rnd(`TE4-AGE|${nom}`).random(), k = x < .25 ? .5 : x < .75 ? 1 : 1.5, T = J.VIVIER.declinNiveau;
  let d = T[T.length - 1][1] + 20 * (age - T[T.length - 1][0]);
  for (const [a, v] of T) if (age === a) { d = v; break; }
  return -Math.min(200, d * k);
};
// les hauts et les bas : une saison meilleure ou moins bonne que prévu (lissé d'une saison à l'autre ; zéro au point de départ)
J.bruitSaison = function (nom, depuis, jour) {
  const s = J.VIVIER.bruitSaison; if (!s) return 0;
  const e = y => J.rnd(`TE4-SAISON|${nom}|${y}`).gauss(0, 1) * s;
  const pos = d => { const y = J.anneeDe(d), x = y + J.joursEntre(`${y}-01-01`, d) / 365.25 - 0.5, b = Math.floor(x), f = x - b; return e(b) * (1 - f) + e(b + 1) * f; };
  return pos(jour) - pos(depuis);
};

J.etatVivier = function (S) {
  if (S.V) return S.V;
  const C = S.C, v = C.une("wta-vivier") || {};
  S.V = { niveaux: Object.assign({}, v.niveaux || {}), regens: (v.regens || []).slice(), retraites: Object.assign({}, v.retraites || {}), utilises: (v.utilises || []).slice(),
    courbe: v.courbe || null, vues: (v.vues || []).slice(), change: false };
  const P = C.une("wta-potentiels") || {};
  S.V.pots = {}; for (const p of P.liste || []) if (p && p.nom && +p.pot) S.V.pots[p.nom] = +p.pot;
  // la courbe du classement au lancement (les 200 premières) : l'échelle fixe des niveaux, et le rang affiché au-delà du 150e
  if (!S.V.courbe && S.classement.length >= 150) { S.V.courbe = S.classement.slice().sort((a, b) => a.rang - b.rang).slice(0, 200).map(j => j.points); S.V.change = true; }
  // le niveau de départ de celles qu'on ne connaît pas encore : leurs points d'aujourd'hui (la date : celle du classement)
  const depuis = (C.X && C.X.dateWTA) || C.date;
  for (const j of S.classement || []) if (!S.V.niveaux[j.nom] && !S.V.regens.some(x => x.nom === j.nom)) { S.V.niveaux[j.nom] = { v: j.points || 0, age: j.age || null, depuis }; S.V.change = true; }
  // celles qu'on a déjà vues dans le top 200 (au lancement : tout le top 200)
  if (!S.V.vues.length && S.classement.length) { S.V.vues = S.classement.filter(j => j.rang <= 200).map(j => j.nom); S.V.change = true; }
  // les vraies jeunes encore hors classement (la liste des potentiels, « hors ») : dans le vivier dès le départ, à leur vrai rang
  for (const p of P.liste || []) {
    if (!p || !p.hors || !p.nom || S.V.utilises.includes(p.nom) || S.V.niveaux[p.nom] || S.V.regens.some(r => r.nom === p.nom)) continue;
    S.V.regens.push({ nom: p.nom, pays: p.pays || null, style: p.style || null, age: +p.age || 18, entree: depuis, pot: +p.pot || J.regenPot(p.nom), rangDepart: +p.rang || 600, reelle: true });
    S.V.utilises.push(p.nom); S.V.change = true;
  }
  return S.V;
};
J.ageWTA = function (V, nom, lundi) {
  const n = V.niveaux[nom], r = V.regens.find(x => x.nom === nom);
  if (r) return r.age + J.anneeDe(lundi) - J.anneeDe(r.entree);
  return n && n.age ? n.age + J.anneeDe(lundi) - J.anneeDe(n.depuis) : null;
};
// le niveau d'une joueuse un lundi donné (en points, sur l'échelle du lancement)
J.valeurWTA = function (S, nom, lundi) {
  const V = J.etatVivier(S), rg = V.regens.find(x => x.nom === nom), n = V.niveaux[nom];
  let v0, age0, depuis, pot;
  if (rg) { v0 = J.refPoints(V, rg.rangDepart); age0 = rg.age; depuis = rg.entree; pot = rg.pot; }
  else if (n) {
    v0 = n.v; age0 = n.age; depuis = n.depuis;
    pot = V.pots[nom] || (age0 && age0 <= 23 ? J.potDefaut(J.rangSurCourbe(V.courbe, v0) || 300, age0) : null);
  } else return 0;
  if (!v0 || !depuis) return v0 || 0;
  const ans = Math.max(0, J.joursEntre(depuis, lundi) / 365.25);
  let lv = Math.log(v0);
  // une jeune monte vers son sommet (vite d'abord, puis moins) ; en cas de plafond bas ou d'échec, elle peut aussi redescendre un peu
  if (pot && age0 && age0 <= 23) {
    const t = J.trajectoire(nom), cible = Math.log(Math.max(1, J.refPoints(V, Math.max(1, pot * t.c))));
    const T = Math.max(1, t.pic - age0);
    if (cible > lv) lv += (cible - lv) * Math.pow(Math.min(1, ans / T), J.VIVIER.forme);
    else if (t.c >= 2) lv += (cible - lv) * 0.5 * Math.min(1, ans / 3);
  }
  // le déclin à partir de 30 ans (ce qu'il y avait déjà au départ est dans ses points de départ) ; plus le sommet est modeste,
  // plus il arrive tôt (une joueuse du top 20 décline vers 30 ans, une joueuse du top 100 vers 27-28 ans)
  if (age0) {
    const sommet = J.rangSurCourbe(V.courbe, Math.max(v0, Math.exp(lv))) || 300, avance = sommet <= 20 ? 0 : sommet <= 60 ? 2 : sommet <= 150 ? 3 : 4;
    const age = Math.floor(age0 + ans) + avance;
    lv += (J.declinNiveau(nom, age) - J.declinNiveau(nom, Math.max(age0 + avance, 29))) / 158;
  }
  lv += J.bruitSaison(nom, depuis, lundi);
  return Math.exp(lv);
};

// chaque lundi, avant le classement : les points de la semaine écoulée sur le circuit secondaire
J.secondaireWTA = function (S, lundi) {
  const C = S.C, V = J.etatVivier(S), SEC = J.SECONDAIRE, debut = J.addDays(lundi, -7), fin = J.addDays(lundi, -1);
  for (const j of S.classement) if (!V.niveaux[j.nom] && !V.regens.some(x => x.nom === j.nom)) { V.niveaux[j.nom] = { v: j.points || 0, age: j.age || null, depuis: lundi }; V.change = true; }
  const surLeCircuit = new Set();
  for (const t of Object.values(S.tabs)) if ((t.du || "") <= fin && (t.au || "") >= debut) for (const n of t.slots || []) if (n && n !== "BYE") surLeCircuit.add(n);
  const absentes = C.absentesLe ? C.absentesLe(fin) : (C.absentes || new Set());
  const retraitees = new Set(Object.values(V.retraites).flat());
  const circuit52 = {}, d52 = J.addDays(lundi, -364);
  for (const e of S.registre) if (e.date > d52 && e.date <= lundi && J.CAT_CIRCUIT.has(String(e.categorie || "").toUpperCase())) for (const [n, p] of Object.entries(e.points || {})) circuit52[n] = (circuit52[n] || 0) + p;
  const qui = S.classement.filter(j => j.rang > SEC.rangMin).map(j => j.nom).concat(V.regens.map(x => x.nom));
  const pts = {};
  for (const nom of [...new Set(qui)]) {
    if (nom === C.noms.partenaire || surLeCircuit.has(nom) || absentes.has(nom) || retraitees.has(nom)) continue;
    if (J.h01(`TE4-SEC|${lundi}|${nom}`) >= SEC.q) continue;
    const manque = Math.max(0, J.valeurWTA(S, nom, lundi) - (circuit52[nom] || 0));
    if (!manque) continue;
    let x = J.h01(`TE4-SEC-R|${lundi}|${nom}`), f = SEC.issues[SEC.issues.length - 1][1];
    for (const [p, ff] of SEC.issues) { if (x < p) { f = ff; break; } x -= p; }
    const p = Math.round(manque / (52 * SEC.q * SEC.moyenne) * f);
    if (p > 0) pts[nom] = p;
  }
  if (!Object.keys(pts).length) return;
  const e = { tournoi: "circuit-secondaire", categorie: "secondaire", date: lundi, points: pts, source: "serveur" };
  S.registre.push(e); S.out.registre.push(e);
  S.out.fiches.push({ id: `wtapts-${lundi}-circuit-secondaire`, type: "wta-points", titre: `Points WTA — circuit secondaire (semaine du ${debut})`, data: e });
};

// le premier lundi du mois : de nouvelles regens entrent dans le vivier (les identités de la banque écrite par Claude, dans l'ordre)
J.nouvelleRegen = function (S, lundi) {
  if (+lundi.slice(8, 10) > 7) return [];
  const V = J.etatVivier(S), banque = ((S.C.une("wta-regens-banque") || {}).liste || []), out = [];
  for (let k = 0; k < J.VIVIER.regensParMois; k++) {
    const id = banque.find(x => x && x.nom && !V.utilises.includes(x.nom) && !V.regens.some(r => r.nom === x.nom));
    if (!id) break;
    // une identité peut déjà porter son potentiel et son âge (décidés au feedback) ; sinon, le code les tire
    const pot = +id.pot || J.regenPot(id.nom), h = J.h01("TE4-VIVIER-AGE|" + id.nom), [d0, d1] = J.VIVIER.rangDepart;
    // l'âge à l'entrée : 16 à 19 ans (les plus douées entrent plus jeunes)
    const age = +id.age || (pot <= 20 ? 16 + Math.floor(h * 2.5) : 16 + Math.floor(h * 4));
    const rg = { nom: id.nom, pays: id.pays || null, style: id.style || null, age, entree: lundi, pot, rangDepart: Math.round(d0 + (d1 - d0) * J.h01("TE4-VIVIER-DEP|" + id.nom)) };
    V.regens.push(rg); V.utilises.push(id.nom); V.change = true; out.push(rg);
  }
  // la banque s'épuise : une note pour Claude (il écrit de nouvelles identités)
  const reste = banque.filter(x => x && x.nom && !V.utilises.includes(x.nom)).length;
  if (reste < 12 && S.out.fiches) S.out.fiches.push({ id: "a-faire-claude-regens", type: "a-faire-claude", titre: "Banque des regens WTA presque vide : écrire de nouvelles identités", data: { quoi: "regens", reste } });
  return out;
};

// à la fin de la saison (le premier lundi de décembre) : qui arrête (le code de SIMULATION DES MATCHS, d'après l'âge et le rang)
J.retraitesWTA = function (S, lundi) {
  if (lundi.slice(5, 7) !== "12" || +lundi.slice(8, 10) > 7) return [];
  const V = J.etatVivier(S), an = String(J.anneeDe(lundi));
  if (V.retraites[an]) return [];
  const out = [];
  const B = J.VIVIER.arretBas;
  // quand le milieu du classement est plus dense qu'au lancement (plus de joueuses de ce niveau), les places sont plus chères :
  // on arrête plus souvent ; quand il se vide, moins souvent (le niveau du circuit reste celui du circuit réel)
  const vals = S.classement.map(j => J.valeurWTA(S, j.nom, lundi)).sort((a, b) => b - a);
  const dens = r => vals.length >= r && J.refPoints(V, r) ? vals[r - 1] / J.refPoints(V, r) : 1;
  const fDe = r => Math.max(0.5, Math.min(4, Math.pow(dens(Math.min(r + 40, 200)), 2)));
  for (const j of S.classement) {
    if (j.nom === S.C.noms.partenaire) continue;
    const age = J.ageWTA(V, j.nom, lundi) || j.age;
    if (!age) continue;
    if (J.retraite(j.nom, age, j.rang, +an)) { out.push(j.nom); continue; }
    // plus bas au classement, la carrière s'arrête plus tôt (le circuit coûte cher) : [rang au-delà duquel, âge minimum, probabilité]
    let q = 0; for (const [r, a, p] of B) if (j.rang > r && age >= a) q = Math.max(q, Math.min(0.6, p * fDe(r)));
    if (q && J.h01(`TE4-RET-BAS|${j.nom}|${an}`) < q) out.push(j.nom);
  }
  V.retraites[an] = out; V.change = true;
  return out;
};

// après le classement du lundi : celles qui entrent pour la première fois dans le top 200 (une regen, ou une vraie jeune qui y arrive enfin)
J.nouvellesTop200 = function (S, lignes) {
  const V = J.etatVivier(S), vues = new Set(V.vues), out = [];
  for (const l of lignes) if (l.rang <= 200 && !vues.has(l.nom)) {
    const rg = V.regens.find(r => r.nom === l.nom);
    out.push({ nom: l.nom, rang: l.rang, age: J.ageWTA(V, l.nom, l.date), pays: rg ? rg.pays : null, regen: !!rg && !rg.reelle });
    V.vues.push(l.nom); V.change = true;
  }
  return out;
};

// ce que le classement du lundi doit savoir des regens (âge, pays, potentiel)
J.infosRegens = function (S, lundi) {
  const V = J.etatVivier(S), out = {};
  for (const r of V.regens) out[r.nom] = { age: r.age + J.anneeDe(lundi) - J.anneeDe(r.entree), pays: r.pays, rangPot: r.pot };
  return out;
};
J.finirVivier = function (S) {
  const V = S.V;
  if (V && V.change) S.out.fiches.push({ id: "wta-vivier", type: "wta-vivier", titre: "La WTA du serveur : niveaux, regens du vivier, retraites",
    data: { niveaux: V.niveaux, regens: V.regens, retraites: V.retraites, utilises: V.utilises, courbe: V.courbe, vues: V.vues } });
};
}
// --- 12-notes.js ---
{
// TE4 2.0 — étape 7 : les notes d'un match simulé, point par point, comme les notes que l'utilisateur donne pour ses propres matchs.
// Le moteur (03-matchs.js) donne le score et le gagnant de chaque jeu ; ici, le serveur écrit ce qui s'est passé dans chaque jeu :
// qui gagne chaque point et comment (ace, double faute, coup gagnant, faute), les balles de break, de set et de match, puis les stats.
// Tout sort d'un tirage à part (la réf du match) : le score ne change pas, et les notes reviennent les mêmes à chaque appel.
const J = globalThis.__TE4J;

// la probabilité de gagner un point au service qui donne une probabilité h de gagner le jeu
J.pointDeJeu = function (h) {
  const g = p => { const q = 1 - p; return Math.pow(p, 4) * (1 + 4 * q + 10 * q * q) + 20 * Math.pow(p * q, 3) * (p * p / (1 - 2 * p * q)); };
  let lo = 0.2, hi = 0.95;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (g(m) < h) lo = m; else hi = m; }
  return (lo + hi) / 2;
};

// le style au service : la compagne sert très fort ; les autres, d'après leur nom (le même à chaque fois)
J.styleService = function (nom, partenaire) {
  const h = J.h01("TE4-STYLE|" + nom), h2 = J.h01("TE4-STYLE2|" + nom);
  if (nom === partenaire) return { ace: 1.8, df: 1.0, premiere: 0.60 };
  return { ace: 0.55 + 0.9 * h, df: 0.7 + 0.6 * h2, premiere: 0.57 + 0.1 * J.h01("TE4-STYLE3|" + nom) };
};

J.SCORE_PT = ["0", "15", "30", "40"];
J.scoreJeu = function (s, r) { // s : points du serveur, r : du relanceur
  if (s >= 3 && r >= 3) return s === r ? "égalité" : s > r ? "avantage service" : "avantage retour";
  return `${J.SCORE_PT[Math.min(s, 3)]}-${J.SCORE_PT[Math.min(r, 3)]}`;
};

J.notesMatch = function (res, opts) {
  opts = opts || {};
  if (!res || !res.deroule || !res.sets) return null;
  const A = res.A, B = res.B, nom = n => (opts.court && opts.court[n]) || n.split(" ").slice(-1)[0], autre = n => n === A ? B : A;
  const r = J.rnd(`TE4-NOTES|${res.ref}|${A}|${B}`), pick = l => { let x = r.random() * l.reduce((s, [, w]) => s + w, 0); for (const [v, w] of l) { if ((x -= w) < 0) return v; } return l[l.length - 1][0]; };
  const [ha, hb] = res.tenues || [0.66, 0.66];
  const pSrv = { [A]: J.pointDeJeu(ha), [B]: J.pointDeJeu(hb) };
  const sty = { [A]: J.styleService(A, opts.partenaire), [B]: J.styleService(B, opts.partenaire) };
  const st = {}; for (const n of [A, B]) st[n] = { aces: 0, df: 0, p1: 0, p1in: 0, p1g: 0, p2: 0, p2g: 0, gagnants: 0, fautes: 0, bp: 0, bpg: 0, points: 0 };
  const SG = (opts.regles && opts.regles.setsGagnants) || 2;

  // comment le point se termine (le gagnant du point est déjà connu)
  const COTE = [["coup droit", 50], ["revers", 38], ["volée", 8], ["amortie", 4]];
  const OU = [["dans le filet", 45], ["long", 30], ["large", 25]];
  const comment = (serveur, gagnant) => {
    const s = st[serveur], S = sty[serveur], relanceur = autre(serveur);
    // la première balle : plus souvent bonne quand le serveur gagne le point
    const p1 = Math.min(0.85, Math.max(0.4, S.premiere + (gagnant === serveur ? 0.06 : -0.08)));
    const premiere = r.random() < p1;
    s.p1 += premiere ? 1 : 0; s.p1in += premiere ? 1 : 0; if (!premiere) s.p2++;
    if (premiere && gagnant === serveur) s.p1g++; if (!premiere && gagnant === serveur) s.p2g++;
    st[gagnant].points++;
    let t;
    if (gagnant === serveur) {
      t = pick(premiere ? [["ace", 13 * S.ace], ["service", 22], ["gagnant", 26], ["faute", 39]] : [["ace", 1.2 * S.ace], ["service", 9], ["gagnant", 30], ["faute", 50]]);
      if (t === "ace") { s.aces++; return "ace"; }
      if (t === "service") return "service gagnant";
    } else {
      // le relanceur gagne le point : double faute, retour gagnant, ou l'échange
      t = premiere ? pick([["retour", 9], ["gagnant", 37], ["faute", 54]]) : pick([["df", 21 * S.df], ["retour", 9], ["gagnant", 29], ["faute", 41]]);
      if (t === "df") { s.df++; return `double faute de ${nom(serveur)}`; }
      if (t === "retour") { st[relanceur].gagnants++; return `retour gagnant de ${nom(relanceur)} en ${pick([["coup droit", 55], ["revers", 45]])}`; }
    }
    const perdant = autre(gagnant), coups = 3 + Math.floor(-Math.log(1 - r.random()) * 3.2);
    const long = coups >= 10 ? ` (échange de ${coups} coups)` : "";
    if (t === "gagnant") {
      st[gagnant].gagnants++;
      const c = pick(gagnant === serveur ? COTE.concat([["smash", 3]]) : COTE.concat([["passing", 6], ["lob", 2]]));
      return `${c} ${c === "volée" || c === "amortie" ? "gagnante" : "gagnant"} de ${nom(gagnant)}${long}`;
    }
    const directe = r.random() < 0.62;
    if (directe) st[perdant].fautes++;
    return `faute ${directe ? "directe" : "provoquée"} de ${nom(perdant)} en ${pick([["coup droit", 52], ["revers", 44], ["volée", 4]])}, ${pick(OU)}${long}`;
  };

  // un jeu de service dont on connaît le gagnant : les points, tirés jusqu'à tomber sur le bon gagnant
  const unJeu = (serveur, gagnant) => {
    const p = pSrv[serveur];
    for (let essai = 0; essai < 300; essai++) {
      const pts = []; let s = 0, q = 0;
      while (!((s >= 4 || q >= 4) && Math.abs(s - q) >= 2)) { if (r.random() < p) { s++; pts.push(serveur); } else { q++; pts.push(autre(serveur)); } }
      if ((s > q ? serveur : autre(serveur)) === gagnant) return pts;
    }
    const l = autre(gagnant); return [gagnant, l, gagnant, l, gagnant, gagnant];
  };
  // un jeu décisif dont on connaît le gagnant et le score du perdant ; le service tourne (1, puis 2 par 2)
  const unTb = (premier, gagnant, l, cible) => {
    const perdant = autre(gagnant), out = [];
    const ordre = []; // qui gagne chaque point
    const base = Math.min(l, cible - 1), wBase = cible - 1;
    // les premiers points : (cible-1) pour le gagnant, base pour le perdant, dans un ordre tiré (pondéré par le service)
    let w = wBase, x = base, k = 0;
    const srvDe = i => (i === 0 ? premier : (Math.floor((i - 1) / 2) % 2 === 0 ? autre(premier) : premier));
    while (w > 0 || x > 0) {
      const sv = srvDe(k), pw = sv === gagnant ? pSrv[gagnant] : 1 - pSrv[perdant];
      const qw = w * pw, qx = x * (1 - pw), z = r.random() * (qw + qx);
      if (z < qw) { ordre.push(gagnant); w--; } else { ordre.push(perdant); x--; }
      k++;
    }
    // au-delà de 6-6 (10-10 en super jeu décisif) : des points partagés, puis les deux derniers
    for (let e = base; e < l; e++) { const sv = srvDe(ordre.length); ordre.push(r.random() < (sv === gagnant ? pSrv[gagnant] : 1 - pSrv[perdant]) ? gagnant : perdant); ordre.push(ordre[ordre.length - 1] === gagnant ? perdant : gagnant); }
    if (l >= cible - 1) ordre.push(gagnant);
    ordre.push(gagnant);
    return ordre.map((g, i) => ({ serveur: srvDe(i), gagnant: g }));
  };

  const L = [], sets = res.sets, deroule = res.deroule;
  let setsA = 0, setsB = 0, premierServeur = null, gene = null;
  // une joueuse gênée par une blessure (le tirage de blessure()) : un temps mort médical dans le premier set
  if (res.gene && res.gene.length) gene = { qui: res.gene[0], jeu: 1 + 2 * Math.floor(J.h01("TE4-NOTES-MT|" + res.ref) * 3) };
  deroule.forEach((jeux, si) => {
    const set = sets[si];
    let a = 0, b = 0;
    L.push(`SET ${si + 1}`);
    jeux.forEach(([serveur, gagnantJeu], k) => {
      if (k === 0 && si === 0) premierServeur = serveur;
      const pts = unJeu(serveur, gagnantJeu), relanceur = autre(serveur);
      let s = 0, q = 0;
      const items = pts.map(g => {
        const c = comment(serveur, g);
        if (g === serveur) s++; else q++;
        const fini = (s >= 4 || q >= 4) && Math.abs(s - q) >= 2;
        if (fini) return `${c} → jeu ${nom(g)}`;
        let x = `${c} → ${J.scoreJeu(s, q)}`;
        // qui a une balle de jeu maintenant ? balle de break, de set, de match
        const balle = (s >= 3 && s > q) ? serveur : (q >= 3 && q > s) ? relanceur : null;
        if (balle) {
          const ga = (balle === A ? a + 1 : a), gb = (balle === B ? b + 1 : b);
          const gagneSet = (Math.max(ga, gb) >= 6 && Math.abs(ga - gb) >= 2) || ga === 7 || gb === 7;
          const sA = setsA + (balle === A ? 1 : 0), sB = setsB + (balle === B ? 1 : 0);
          const quoi = gagneSet ? (Math.max(sA, sB) >= SG ? "balle de match" : "balle de set") : (balle === relanceur ? "balle de break" : null);
          if (balle === relanceur) st[relanceur].bp++;
          if (quoi) x += ` (${quoi} ${nom(balle)})`;
        }
        return x;
      });
      if (gagnantJeu === relanceur) st[relanceur].bpg++;
      if (gagnantJeu === A) a++; else b++;
      const brk = gagnantJeu !== serveur ? ", BREAK" : "";
      L.push(`Jeu ${k + 1} (service ${nom(serveur)}) : ${items.join(" · ")} ‖ ${nom(A)} ${a}-${b} ${nom(B)}${brk}`);
      if (gene && si === 0 && k + 1 === gene.jeu) L.push(`   (au changement de côté : temps mort médical, ${nom(gene.qui)} se fait soigner)`);
    });
    if (set && set[2] !== null && set[2] !== undefined) {
      const gagnantTb = set[0] > set[1] ? A : B, l = set[2];
      const premier = jeux.length ? jeux[0][0] : premierServeur;
      const tb = unTb(premier, gagnantTb, l, 7);
      let x = 0, y = 0;
      const items = tb.map(({ serveur, gagnant }, i) => {
        const c = comment(serveur, gagnant); if (gagnant === A) x++; else y++;
        const der = i === tb.length - 1;
        return der ? `${c} → jeu décisif ${nom(gagnant)} ${Math.max(x, y)}-${Math.min(x, y)}` : `${c} → ${x}-${y}`;
      });
      L.push(`Jeu décisif (le score : ${nom(A)} d'abord ; service ${nom(premier)} au premier point, puis deux par deux) : ${items.join(" · ")}`);
    }
    if (set) { if (set[0] > set[1]) setsA++; else if (set[1] > set[0]) setsB++; }
    if (set) L.push(`→ set ${si + 1} : ${nom(A)} ${set[0]}-${set[1]} ${nom(B)}`);
  });
  if (res.stb) {
    const [wPts, lPts] = res.stb, g = res.vainqueur, premier = premierServeur || A;
    const tb = unTb(premier, g, lPts, 10);
    let x = 0, y = 0;
    const items = tb.map(({ serveur, gagnant }, i) => { const c = comment(serveur, gagnant); if (gagnant === A) x++; else y++; return i === tb.length - 1 ? `${c} → super jeu décisif ${nom(gagnant)} ${wPts}-${lPts}` : `${c} → ${x}-${y}`; });
    L.push(`Super jeu décisif (le score : ${nom(A)} d'abord ; service ${nom(premier)} au premier point, puis deux par deux) : ${items.join(" · ")}`);
  }
  if (res.abandon) L.push(`Abandon de ${nom(res.abandon)} (blessure).`);
  if (res.blesseFin) L.push(`${nom(res.blesseFin)} se blesse en fin de match.`);
  const pc = (x, n) => n ? Math.round(100 * x / n) + " %" : "—";
  const S = n => st[n];
  const stats = [
    `STATS (${nom(A)} / ${nom(B)})`,
    `Aces : ${S(A).aces} / ${S(B).aces} · Doubles fautes : ${S(A).df} / ${S(B).df}`,
    `1re balle : ${pc(S(A).p1in, S(A).p1 + S(A).p2)} / ${pc(S(B).p1in, S(B).p1 + S(B).p2)} · Points gagnés sur 1re : ${pc(S(A).p1g, S(A).p1)} / ${pc(S(B).p1g, S(B).p1)} · sur 2e : ${pc(S(A).p2g, S(A).p2)} / ${pc(S(B).p2g, S(B).p2)}`,
    `Balles de break converties : ${S(A).bpg}/${S(A).bp} / ${S(B).bpg}/${S(B).bp}`,
    `Coups gagnants : ${S(A).gagnants} / ${S(B).gagnants} · Fautes directes : ${S(A).fautes} / ${S(B).fautes}`,
    `Points gagnés : ${S(A).points} / ${S(B).points}`
  ];
  return { texte: L.join("\n"), stats: stats.join("\n"), chiffres: st };
};
}
// --- 13-relations.js ---
{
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
}
// --- 14-anonymat.js ---
{
// TE4 2.0 — la jauge d'anonymat du compte X anonyme du joueur (0 = personne ne se doute, 100 = grillé).
// Calibrée sur de vrais comptes secrets de sportifs : poster normalement ne fait rien ; ce qui grille, ce sont les indices
// (une info que seul lui peut connaître, se défendre, des abonnements que seul lui aurait) ; une énorme erreur fait tout sauter.
// Le pseudo du compte vient de la base (fiche noms, compteX) : aucun nom dans ce fichier.
const J = globalThis.__TE4J;

J.ANO = { id: "anonymat-x", seuilTemps: 40, joursParPoint: 7, plafondJour: 25, gardeHistorique: 12 };
J.ANO_SORTES = { petit: [2, 5], gros: [10, 20], enorme: [30, 100], baisse: [-15, -1] };
J.ANO_PALIERS = [
  [100, "grillé", "personne ne peut le prouver, mais tout le monde « sait » : une blague qui revient, une tendance quand le compte poste ; on le lui demande en riant ; ça ne redescend plus"],
  [80, "une rumeur dans les médias", "un média en parle comme d'une rumeur, sans preuve ; la question peut tomber en conférence ; les fans comparent les indices"],
  [60, "des fans le taguent", "des comptes de fans comparent les indices et taguent le compte ; un proche peut lui demander « c'est toi ? »"],
  [40, "des blagues, un fil d'indices", "des blagues (« c'est lui ou quoi ») et un fil d'indices dans un coin de X ; aucun média, aucun proche n'est au courant"],
  [20, "une remarque isolée", "un ou deux comptes relèvent une coïncidence, sans suite ; personne ne tague le compte"],
  [0, "personne ne se doute de rien", "rien : le compte est un fan parmi d'autres"],
];
J.anoPalier = v => J.ANO_PALIERS.find(p => v >= p[0]);
J.anoVide = () => ({ valeur: 0, depuis: null, historique: [] });

// le temps : sous 40, −1 par semaine sans nouvel indice ; au-dessus, ce qui a été repéré reste en ligne
J.anoTemps = function (A, date) {
  if (!A.depuis || A.valeur <= 0 || A.valeur >= J.ANO.seuilTemps || A.valeur >= 100) return 0;
  const semaines = Math.floor(J.joursEntre(A.depuis, date) / J.ANO.joursParPoint);
  if (semaines <= 0) return 0;
  const avant = A.valeur;
  A.valeur = Math.max(0, A.valeur - semaines);
  A.depuis = J.addDays(A.depuis, semaines * J.ANO.joursParPoint);
  if (A.valeur !== avant) A.historique = [{ date, ecart: A.valeur - avant, sorte: "temps", raison: "le temps : aucun nouvel indice", avant, apres: A.valeur }].concat(A.historique || []).slice(0, J.ANO.gardeHistorique);
  return A.valeur - avant;
};

J.anoNoter = function (A, date, sorte, ecart, raison) {
  if (!J.ANO_SORTES[sorte]) throw new Error("sorte : petit, gros, enorme ou baisse (un post ordinaire ne se note pas)");
  if (!String(raison || "").trim()) throw new Error("raison obligatoire (l'indice, en quelques mots)");
  if (A.valeur >= 100) return { refus: "Le compte est grillé (100) : ça ne bouge plus." };
  J.anoTemps(A, date);
  const [lo, hi] = J.ANO_SORTES[sorte];
  let e = Math.max(lo, Math.min(hi, Math.round(+ecart || (sorte === "baisse" ? -3 : lo))));
  if (sorte === "petit" || sorte === "gros") {
    const deja = (A.historique || []).filter(h => h.date === date && (h.sorte === "petit" || h.sorte === "gros")).reduce((s, h) => s + h.ecart, 0);
    e = Math.max(0, Math.min(e, J.ANO.plafondJour - deja));
    if (!e) return { refus: `Déjà +${deja} aujourd'hui : le plafond du jour est atteint (+${J.ANO.plafondJour}, hors énorme erreur).` };
  }
  const avant = A.valeur;
  let apres = Math.max(0, Math.min(100, avant + e));
  if (sorte === "enorme") apres = Math.max(apres, 80);
  A.valeur = apres;
  if (e > 0) A.depuis = date;
  else if (!A.depuis) A.depuis = date;
  A.historique = [{ date, ecart: apres - avant, sorte, raison: String(raison).trim().slice(0, 200), avant, apres }].concat(A.historique || []).slice(0, J.ANO.gardeHistorique);
  return { avant, apres };
};

J.anoTexte = function (A, compte) {
  const p = J.anoPalier(A.valeur);
  return `${compte} sur X : ${A.valeur}/100 — ${p[1]}. Ce que fait le monde à ce palier : ${p[2]}.`;
};

// la note du téléphone (Notes), relue par le joueur ; il ne la change pas (le serveur la réécrit)
J.anoNote = function (A, compte, date) {
  const p = J.anoPalier(A.valeur);
  const L = [`Anonymat de ${compte}`, "", `${A.valeur}/100 · ${p[1]}`, "", `Ce que ça veut dire : ${p[2]}.`, "",
    "0-19 personne ne se doute · 20-39 une remarque isolée · 40-59 des blagues, un fil d'indices · 60-79 des fans te taguent · 80-99 une rumeur dans les médias · 100 grillé", ""];
  const H = (A.historique || []).slice(0, 8);
  L.push(H.length ? "Les derniers mouvements :" : "Aucun indice pour l'instant.");
  for (const h of H) L.push(`- ${J.dateLongue(h.date)} : ${h.ecart >= 0 ? "+" : ""}${h.ecart} (${h.raison})`);
  L.push("", `Mis à jour le ${J.dateLongue(date)}.`);
  return L.join("\n");
};

J.REGLE_ANONYMAT = "Le compte X anonyme : personne ne sait que c'est lui (ni sa team, ni ses parents, ni sa compagne). Un post ou une réponse ordinaire ne se note pas. Après un post ou une réponse qui laisse un indice : anonymat, action « noter », avec une raison. petit (+2 à +5) : une tournure de ses conférences, poster pile quand tout le monde sait qu'il est libre, un avis sur un match qu'il a vu de très près. gros (+10 à +20) : une info que lui seul peut connaître (un ordre de jeu avant sa sortie, un détail de sa team ou de sa compagne), se défendre lui-même, suivre depuis ce compte des comptes que seul lui suivrait. enorme (80 ou plus d'un coup) : une énorme erreur, comme poster sur le mauvais compte. baisse (−1 à −15) : une fausse piste crédible, une fausse accusation qui discrédite la théorie. Au plus +25 par jour (hors énorme erreur). Sous 40, −1 par semaine sans nouvel indice ; à 100, c'est grillé : personne ne peut le prouver, mais tout le monde « sait », et ça ne bouge plus. Le monde (posts, réponses, presse, proches) suit le palier ; jamais de chiffre ni de « jauge » dans le récit. Ses proches l'apprennent comme tout le monde ; s'ils voient son écran dans une scène, c'est le récit qui décide.";

J.anoLire = async function (code, rpc) {
  const X = await rpc("gpt_anonymat_lire", { code });
  const f = (X.fiches || []).find(x => x.id === J.ANO.id);
  const noms = ((X.fiches || []).find(x => x.type === "noms") || {}).data || {};
  return { X, A: Object.assign(J.anoVide(), (f && f.data) || {}), compte: noms.compteX ? "@" + noms.compteX : "son compte X anonyme", jour: String(X.jour).slice(0, 10) };
};
J.anoEcrire = async function (code, rpc, A, compte, date) {
  await rpc("gpt_anonymat_ecrire", { code, fiche: { id: J.ANO.id, type: "anonymat", titre: "L'anonymat du compte X", data: A }, note: J.anoNote(A, compte, date), quand: date });
};

// l'outil « anonymat » (lire, noter)
J.outilAnonymat = async function (code, args, rpc) {
  const { X, A, compte, jour } = await J.anoLire(code, rpc);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(args.date || "")) ? args.date : jour;
  const action = String(args.action || "lire");
  if (action === "lire") {
    const ecart = J.anoTemps(A, date);
    if (ecart || !X.note) await J.anoEcrire(code, rpc, A, compte, date);
    const H = (A.historique || []).slice(0, 5).map(h => `${h.date} ${h.ecart >= 0 ? "+" : ""}${h.ecart} (${h.raison})`);
    return { texte: J.anoTexte(A, compte) + (H.length ? " Derniers mouvements : " + H.join(" ; ") + "." : "") + "\n\n" + J.REGLE_ANONYMAT, valeur: A.valeur };
  }
  if (action === "noter") {
    const r = J.anoNoter(A, date, String(args.sorte || ""), args.ecart, args.raison);
    if (r.refus) return { texte: r.refus + "\n\n" + J.anoTexte(A, compte), valeur: A.valeur };
    await J.anoEcrire(code, rpc, A, compte, date);
    const passe = J.anoPalier(r.avant)[0] !== J.anoPalier(r.apres)[0];
    return { texte: `Noté : ${r.avant} → ${r.apres}.` + (passe ? ` Nouveau palier : ${J.anoPalier(r.apres)[1]}.` : "") + " " + J.anoTexte(A, compte), valeur: A.valeur };
  }
  throw new Error("action : lire ou noter");
};

// le matin (nouvelleJournee) : le temps qui passe, la note créée si elle n'existe pas encore, et la ligne du brief
J.anonymatDuJour = async function (code, date, rpc) {
  const { X, A, compte } = await J.anoLire(code, rpc);
  const ecart = J.anoTemps(A, date);
  if (ecart || !X.note) await J.anoEcrire(code, rpc, A, compte, date);
  return { valeur: A.valeur, texte: J.anoTexte(A, compte) };
};
}
// --- 15-classement.js ---
{
// TE4 2.0 — l'outil « classement » : le classement en vigueur à la date de la partie (ou à une date donnée).
// L'ATP vient du jeu (les CSV importés chaque lundi) ; la WTA, du serveur (recalculée chaque lundi).
// Un top N, une tranche de rangs, ou des noms (le nom de famille seul suffit s'il n'y a qu'une personne).
const J = globalThis.__TE4J;

J.CL = { nDefaut: 20, nMax: 200, nomsMax: 30, vieuxJoursATP: 22 };

J.ptsFr = n => n == null ? "" : String(Math.round(+n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " pts";
J.mouvement = function (l) {
  if (l.avant == null) return "nouveau";
  const d = l.avant - l.rang;
  return d > 0 ? `+${d}` : d < 0 ? `−${-d}` : "=";
};
J.ligneClassement = function (l, avecMouvement) {
  const qui = [l.pays, l.age ? l.age + " ans" : ""].filter(Boolean).join(", ");
  return `${l.rang}. ${l.nom}${qui ? " (" + qui + ")" : ""} ${J.ptsFr(l.points)}${avecMouvement ? ` [${J.mouvement(l)}]` : ""}`;
};

J.outilClassement = async function (code, args, rpc) {
  const circuit = String(args.circuit || "ATP").toUpperCase() === "WTA" ? "WTA" : "ATP";
  const sorte = /race/i.test(String(args.type || "")) ? "race" : "technique";
  const le = /^\d{4}-\d{2}-\d{2}$/.test(String(args.date || "")) ? args.date : null;
  const X = await rpc("gpt_classement", { code, circuit, sorte, le });
  const jour = String(X.jour).slice(0, 10), lignes = X.lignes || [];
  const nomC = `${circuit === "WTA" ? "WTA" : "ATP"}${sorte === "race" ? " Race" : ""}`;
  if (!X.date || !lignes.length) return { texte: `Pas de classement ${nomC} dans la base${le ? " au " + J.dateLongue(le) : ""}.` };

  const L = [];
  // la WTA, c'est le serveur (pas de nouveau classement pendant un Grand Chelem) ; l'ATP vient du jeu : trois semaines sans import, c'est un oubli
  const vieux = circuit === "ATP" && J.joursEntre(X.date, le || jour) >= J.CL.vieuxJoursATP;
  L.push(`Classement ${nomC} du ${J.dateLongue(X.date)}${X.avant ? ` (entre crochets : le mouvement depuis celui du ${J.dateLongue(X.avant)})` : ""}.` +
    (vieux && !le ? " C'est le dernier importé du jeu : il a pu bouger depuis (une ligne hors-jeu à Lucas pour qu'il importe ses CSV)." : ""));

  const noms = [].concat(args.noms || [], args.nom ? [args.nom] : []).map(String).map(s => s.trim()).filter(Boolean).slice(0, J.CL.nomsMax);
  if (noms.length) {
    const trouve = J.indexNoms(lignes.map(l => [l.nom, l]));
    for (const n of noms) {
      const l = trouve(n);
      L.push(l ? J.ligneClassement(l, !!X.avant) : `${n} : pas dans les ${lignes.length} classé${circuit === "WTA" ? "e" : ""}s de ce classement (hors classement, ou le nom est écrit autrement).`);
    }
  } else {
    let de = Math.max(1, Math.round(+args.de || 1));
    let a = Math.round(+args.a || 0) || (de + Math.min(J.CL.nMax, Math.max(1, Math.round(+args.n || J.CL.nDefaut))) - 1);
    if (a < de) [de, a] = [a, de];
    a = Math.min(a, de + J.CL.nMax - 1);
    const t = lignes.filter(l => l.rang >= de && l.rang <= a);
    if (!t.length) L.push(`Aucun rang entre ${de} et ${a} (le classement va jusqu'au ${lignes[lignes.length - 1].rang}e).`);
    for (const l of t) L.push(J.ligneClassement(l, !!X.avant));
  }
  L.push("", "Pour toi : un classement se publie le lundi ; dans le récit, on le cite comme le monde le connaît ce jour-là (le téléphone l'affiche aussi), sans jamais parler de base ni de serveur.");
  return { texte: L.join("\n"), date: X.date };
};
}
// --- 16-wta-jour.js ---
{
// TE4 2.0 — les résultats WTA du jour pour le narrateur : lireCarnet les ajoute une fois finis, à l'heure de la partie.
// Seulement ceux finis depuis la lecture d'avant (un premier tour de Grand Chelem en a des dizaines). Pas le match de la compagne
// (son outil le donne), ni un match joué en secours (le brief du matin le donne), ni un match qui attend son outil.
const J = globalThis.__TE4J;

J.WJ = { max: 30 };
J.minutesDe = function (date, heure) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || "")) || !/^\d{1,2}:\d{2}$/.test(String(heure || ""))) return null;
  const [h, m] = String(heure).split(":").map(Number);
  return Math.round(Date.parse(date + "T00:00:00Z") / 60000) + h * 60 + m;
};
J.wtaDuJour = async function (code, rpc) {
  const X = await rpc("gpt_wta_du_jour", { code });
  const st = X.etat || {}, maint = J.minutesDe(st.date, st.heure);
  if (maint == null) return null;
  const av = X.avant ? J.minutesDe(X.avant.date, X.avant.heure) : null;
  const depuis = av != null && av <= maint ? av : maint - 1440;   // la première fois : les dernières 24 heures
  const L = [];
  for (const f of X.fiches || []) {
    const nomT = String(f.titre || "").replace(/^Résultats\s+/, "").replace(/\s+\d{4}-\d{2}-\d{2}.*$/, "");
    for (const x of f.matchs || []) {
      if (!x.vainqueur || x.compagne || x.secours || x.attente || !x.fin) continue;
      const t = J.minutesDe(f.date, x.fin);
      if (t == null || t <= depuis || t > maint) continue;
      const perdant = x.vainqueur === x.a ? x.b : x.a;
      L.push({ t, ligne: `${nomT}${x.tour ? " (" + x.tour + ")" : ""} : ${x.vainqueur} bat ${perdant} ${x.score || ""}${x.abandon ? " (abandon)" : ""}, fini vers ${x.fin}`.replace(/\s+,/g, ",") });
    }
  }
  if (!L.length) return null;
  L.sort((p, q) => p.t - q.t);
  const vus = L.slice(-J.WJ.max).map(l => l.ligne);
  return { resultats: vus, plus: L.length - vus.length,
    consigne: "Résultats WTA finis depuis ta dernière lecture (pour toi : le serveur les a joués). Ils se savent dans le récit par quelqu'un, un écran ou un téléphone, après leur heure ; jamais avant. Les autres viennent à la lecture suivante." };
};
}
// --- 17-monde.js ---
{
// TE4 2.1 — le monde qui réagit tout seul (B) : le moteur.
// À chaque appel du narrateur (lireCarnet, ecrireCarnet, nouvelleJournee), le serveur rattrape ce qui s'est fini depuis l'appel
// d'avant, à l'heure de la partie, et fait réagir le monde : posts X et Instagram avec leurs réponses, tendances, articles,
// Instagram de Lucas. Toujours le même résultat pour le même moment (tirage fixé par l'évènement). Jamais un post avant la fin
// d'un match. Les phrases, les comptes et les noms viennent de la base (fiches monde-banque, monde-comptes, noms) : rien de la
// partie n'est écrit ici. Sans banque importée, le moteur ne fait rien.
const J = globalThis.__TE4J;

J.MONDE = {
  fenetre: 2,                  // jours en arrière qu'on regarde (un match fini hier soir et pas encore traité)
  memoire: 8,                  // jours pendant lesquels une phrase ne ressort pas
  max: { lucas: 60, calme: 25 },  // posts de tennis par jour (X et Instagram, sans les tendances), demande de Lucas (7 déc. 2026)
  parRun: 160                  // garde-fou : posts écrits au plus par appel
};

J.mMin = (date, hm) => J.minutesDe(date, hm);
J.mHm = m => { const x = ((m % 1440) + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, "0") + ":" + String(x % 60).padStart(2, "0"); };
J.mQuand = m => { const d = new Date(m * 60000); return d.toISOString().slice(0, 10) + " " + J.mHm(m); };
J.mPair = (a, b) => [String(a || ""), String(b || "")].sort().join("|");
J.mSlug = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// la durée d'un match d'après son score (même règle que le téléphone : environ 4,6 min par jeu, 4 par jeu décisif, 3 par changement de set)
J.mSets = function (score) {
  const s = String(score || ""), out = [];
  for (const tok of s.split(/[\s,;]+/)) { const m = tok.match(/^(\d+)[-/](\d+)(?:\((\d+)\))?$/); if (m) out.push([+m[1], +m[2], m[3] != null ? +m[3] : null]); }
  return out;
};
J.mDuree = function (score, circ) {
  const sets = J.mSets(score);
  if (!sets.length) return circ === "WTA" ? 100 : 160;
  let jeux = 0, tb = 0;
  for (const [a, b] of sets) { jeux += a + b; if ((a === 7 && b === 6) || (a === 6 && b === 7)) tb++; }
  return Math.round(jeux * 4.6 + tb * 4 + (sets.length - 1) * 3);
};

// les heures de début et de fin des matchs (l'ordre de jeu, puis les résultats WTA du serveur, puis les scores) : port de lvSch
J.mHoraires = function (ctx) {
  const out = {}, res = {}, mt = {};
  for (const f of ctx.fiches || []) if (f.type === "resultats-jour") for (const m of (f.data && f.data.matchs) || []) res[f.data.date + "|" + J.mPair(m.a, m.b)] = m;
  for (const m of ctx.matchs || []) mt[String(m.date) + "|" + J.mPair(m.a, m.b)] = m;
  for (const f of ctx.fiches || []) {
    if (f.type !== "odj" || !f.data) continue;
    const d = f.data.date;
    for (const g of f.data.grille || f.data.site || []) {
      let t = J.mMin(d, g.debut || "11:00");
      const ms = (g.matchs || []).slice(); if (g.nuit) ms.push(Object.assign({ nuit: true }, g.nuit));
      for (const m of ms) {
        const k = d + "|" + J.mPair(m.a, m.b), r = res[k], a = mt[k];
        let deb = Math.max(t, m.pasAvant ? J.mMin(d, m.pasAvant) : 0);
        if (r && r.debut) deb = J.mMin(d, r.debut);
        let fin = r && r.fin ? J.mMin(d, r.fin) : deb + J.mDuree(a ? a.score : r && r.score, m.circuit);
        if (a && a.stats && a.stats.fin) fin = J.mMin(d, a.stats.fin);
        while (fin < deb) fin += 1440;
        out[k] = { deb, fin, court: g.court || null };
        t = fin + 20;
      }
    }
  }
  // les résultats WTA hors ordre de jeu (les autres tournois de la semaine) ont leur heure
  for (const [k, r] of Object.entries(res)) if (!out[k] && r.fin) { const d = k.slice(0, 10); let deb = J.mMin(d, r.debut || "12:00"), fin = J.mMin(d, r.fin); while (fin < deb) fin += 1440; out[k] = { deb, fin, court: r.court || null }; }
  return out;
};
// un match sans heure connue : fini dans l'après-midi de sa date, à une heure fixe tirée de son id
J.mFinParDefaut = function (m) {
  const r = J.rnd("monde-fin|" + m.id);
  return J.mMin(String(m.date), "15:00") + Math.floor(r.random() * 300);
};

J.mNoms = function (ctx) {
  const f = (ctx.fiches || []).find(x => x.id === "noms"), d = (f && f.data) || {};
  return { lucas: d.joueur || null, compagne: d.partenaire || null, compagneCourt: d.partenaireCourt || null, compteX: d.compteX || null };
};

// la banque (phrases, comptes, pseudos) : les fiches monde-banque et monde-comptes, fusionnées
J.mBanque = function (ctx) {
  const fs = (ctx.fiches || []).filter(f => f.type === "monde-banque" || f.type === "monde-comptes");
  if (!fs.length) return null;
  const B = { posts: [], reponses: [], comptes: {}, pays: {}, tours: {}, tournois: {}, pseudos: {}, articles: [], ig: {}, divers: {} };
  for (const f of fs) {
    const d = f.data || {};
    for (const k of ["posts", "reponses", "articles"]) if (Array.isArray(d[k])) B[k].push(...d[k]);
    for (const k of ["comptes", "pays", "tours", "tournois", "pseudos", "ig", "divers"]) if (d[k] && typeof d[k] === "object") Object.assign(B[k], d[k]);
    if (d.articles && !Array.isArray(d.articles)) B.art = d.articles;
    if (Array.isArray(d.igl)) B.igl = (B.igl || []).concat(d.igl);
    if (d.autres && typeof d.autres === "object") B.autres = d.autres;
  }
  B.parAngle = {};
  for (const p of B.posts) (B.parAngle[p.angle] = B.parAngle[p.angle] || []).push(p);
  B.parRole = {};
  for (const r of B.reponses) (B.parRole[r.role] = B.parRole[r.role] || []).push(r);
  return B;
};

// la mémoire : ce qui est fait (évènements), les phrases sorties (pas deux fois dans la semaine)
J.mEtat = function (ctx, date) {
  const f = (ctx.fiches || []).find(x => x.id === "monde-etat");
  const E = Object.assign({ fait: {}, ph: {}, ps: {} }, (f && f.data) || {});
  const lim = J.addDays(date, -J.MONDE.memoire);
  // les phrases des posts : une semaine ; celles des réponses (ids « r… », bien plus nombreuses) : trois jours
  const lim3 = J.addDays(date, -3);
  for (const k of Object.keys(E.ph)) if (E.ph[k] < (k[0] === "r" ? lim3 : lim)) delete E.ph[k];
  for (const k of Object.keys(E.ps)) if (E.ps[k] < lim) delete E.ps[k];
  for (const k of Object.keys(E.art || {})) if (E.art[k] < lim) delete E.art[k];
  const limF = J.addDays(date, -(J.MONDE.fenetre + 3));
  for (const k of Object.keys(E.fait)) if (E.fait[k] < limF) delete E.fait[k];
  return E;
};

// les trous d'une phrase : {V}, {Pn}, {score}… ; un trou inconnu fait écarter la phrase
J.mRemplir = function (t, v) {
  let ok = true;
  const s = String(t || "").replace(/\{([a-zA-Z0-9_]+)\}/g, (_, k) => { const x = v[k]; if (x == null || x === "") { ok = false; return ""; } return String(x); });
  return ok ? s.replace(/\s+([,.!?])/g, "$1").replace(/\s{2,}/g, " ").trim() : null;
};
// une phrase de la banque qui convient (angle ou rôle, langue, situation) et n'est pas sortie cette semaine
J.mChoisir = function (liste, r, filtre, E, date, v, exclus, opts) {
  // une phrase courte et banale (« Let's goooo 🔥 », marquée g dans la banque) peut revenir ; une phrase qui se remarque, non
  const ok = (liste || []).filter(p => filtre(p) && (p.g || !E.ph[p.id]) && !(exclus && exclus.has(p.id)));
  const pool = ok.length ? ok : opts && opts.strict ? [] : (liste || []).filter(p => filtre(p) && !(exclus && exclus.has(p.id)));
  for (let essai = 0; essai < 6 && pool.length; essai++) {
    const p = pool[r.randbelow(pool.length)], txt = J.mRemplir(p.t, v);
    if (txt) { E.ph[p.id] = date; if (exclus) exclus.add(p.id); return { p, txt }; }
  }
  return null;
};
// une phrase convient à la situation si toutes ses conditions sont vraies (« si » : situations exigées ; « sauf » : interdites)
J.mCond = (p, sit) => (!p.si || p.si.every(s => sit[s])) && (!p.sauf || !p.sauf.some(s => sit[s]));

J.monde = async function (code, rpc, opts) {
  opts = opts || {};
  const etat0 = opts.etat && typeof opts.etat === "object" ? opts.etat : null;
  const date = (etat0 && etat0.date) || opts.date;
  if (!date) return null;
  const ctx = await rpc("gpt_monde_contexte", { code, du: J.addDays(date, -J.MONDE.fenetre), au: date });
  const etat = etat0 || ctx.etat || {};
  const maint = J.mMin(etat.date || date, etat.heure || "12:00");
  if (maint == null) return null;
  const B = J.mBanque(ctx);
  if (!B) return null;
  const E = J.mEtat(ctx, etat.date || date), N = J.mNoms(ctx);
  // la première fois : le monde part de maintenant (ce qui s'est fini avant a déjà eu ses posts, écrits à la main ou par le narrateur)
  let change = false;
  if (E.depuis == null) { E.depuis = maint; change = true; }
  const W = { posts: [], actu: [], elements: [], resume: [], jour: etat.date || date };
  const evts = J.mEvenements(ctx, maint, E, N);
  const chat = !!J.MONDE.chat;   // 1.1 : les réseaux s'écrivent dans le chat (25-chat.js) : de la matière, plus de posts de banque
  for (const ev of evts) {
    if (W.posts.length >= J.MONDE.parRun) break;
    try { if (chat) J.mMatiere(ev, ctx, B, E, N, W); else J.mMatch(ev, ctx, B, E, N, W); } catch (e) { W.resume.push("(un évènement n'a pas pu être traité : " + String(e && e.message || e).slice(0, 80) + ")"); }
    E.fait[ev.cle] = ev.date;
  }
  if (chat) {
    try { J.mInstagramChat(ctx, B, E, N, W, maint); } catch (e) { /* rien : la prochaine fois */ }
    try { J.mGroupes(ctx, E, N, maint); } catch (e) { /* rien */ }
    try { J.mCreateurs(ctx, E, N, maint); } catch (e) { /* rien */ }
    // l'ordre de jeu publié, le classement du lundi : ce que le compte officiel aurait posté devient de la matière
    if (J.mAutres) try { const avant = W.posts.length; J.mAutres(ctx, B, E, N, W, maint); for (const p of W.posts.splice(avant)) { E.matiere = E.matiere || []; E.matiere.push({ cle: "autre|" + p.id, quand: J.mMin(p.quand.slice(0, 10), p.quand.slice(11, 16)), tier: "o", taille: "petit", ligne: `${p.nom} (@${p.compte}) : ${p.texte}`.replace(/\s+/g, " ").slice(0, 300) }); } } catch (e) { /* rien */ }
    W.posts = [];
    J.mMatiereGarder(E, maint);
    change = true;
  } else {
    if (J.mInstagram) try { J.mInstagram(ctx, B, E, N, W, maint); } catch (e) { /* rien : Instagram attendra l'appel suivant */ }
    if (J.mAutres) try { J.mAutres(ctx, B, E, N, W, maint); } catch (e) { /* rien */ }
  }
  if (E._tus) { change = true; delete E._tus; }
  // 1.1 : ce qui est à écrire maintenant (la file), seulement à la lecture du narrateur
  const dues = chat && opts.lire ? J.fileDues(E, maint) : [];
  // ce que le narrateur doit savoir : gardé jusqu'à sa prochaine lecture (lireCarnet), même si le monde a tourné pendant ecrireCarnet
  let aDire = null;
  if (opts.lire) { aDire = (E.aDire || []).concat(W.resume); if ((E.aDire || []).length) change = true; E.aDire = []; }
  else if (W.resume.length) E.aDire = (E.aDire || []).concat(W.resume).slice(-25);
  if (!W.posts.length && !W.actu.length && !W.elements.length && !evts.length && !change) return opts.lire || opts.tout ? { resume: aDire || [], dues, E, ctx, maint } : null;
  const r = await rpc("gpt_monde_ecrire", { code, posts: W.posts, actu: W.actu, elements: W.elements,
    fiches: [{ id: "monde-etat", type: "monde-etat", titre: "Le monde qui réagit : sa mémoire (ce qui est fait, les phrases sorties)", data: E }] });
  return { ecrits: r, resume: opts.lire ? aDire : W.resume, dues, E, maint, ctx };
};

// les matchs finis, pas encore traités, dans l'ordre où ils ont fini
J.mEvenements = function (ctx, maint, E, N) {
  const H = J.mHoraires(ctx), out = [];
  for (const m of ctx.matchs || []) {
    const cle = "m|" + m.id;
    if (E.fait[cle] || !m.vainqueur || !m.score) continue;
    const h = H[String(m.date) + "|" + J.mPair(m.a, m.b)];
    const fin = h ? h.fin : J.mFinParDefaut(m);
    if (fin > maint) continue;
    if (E.depuis != null && fin <= E.depuis) { E.fait[cle] = String(m.date); E._tus = (E._tus || 0) + 1; continue; }
    out.push({ cle, date: String(m.date), fin, deb: h ? h.deb : fin - J.mDuree(m.score, m.circuit), court: h && h.court, m });
  }
  return out.sort((a, b) => a.fin - b.fin);
};

// l'appel depuis les outils : jamais bloquant ; ce que le narrateur doit savoir (ce que le monde a déjà posté)
J.mondeSur = async function (code, rpc, etat, lire) {
  if (!etat || !etat.date) return null;
  const r = await J.monde(code, rpc, { etat, lire: !!lire });
  if (J.MONDE.chat) {
    // 1.1 : ce qui est à écrire maintenant dans le téléphone (DM, réponses, groupes), et ce qu'il y a de nouveau pour un fil
    if (!r || !lire) return null;
    const out = {};
    if ((r.dues || []).length) out.a_ecrire = { elements: r.dues.map(x => `${J.mQuand(x.due).slice(0, 10) === J.mQuand(r.maint).slice(0, 10) ? "" : "le " + J.dateLongue(J.mQuand(x.due).slice(0, 10)) + " à "}${J.mHm(x.due)} — ${x.texte}`), consigne: "À écrire maintenant dans son téléphone, avec ecrireCarnet, chacun à son heure (jamais après heure_partie) : le serveur a décidé qui écrit, quand et de quoi ; toi, les mots. Une ligne de notification dans le récit, au plus, quand ça compte." };
    const E = r.E || {}, depuis = E.dernierFil || 0, neuf = (E.matiere || []).filter(x => x.quand > depuis);
    if (neuf.length) out.monde = `${neuf.length} chose${neuf.length > 1 ? "s" : ""} de nouveau dans le monde depuis le dernier fil (${neuf.slice(-3).map(x => x.ligne.split(" — ")[0]).join(" ; ")}). Si Lucas ouvre X ou Instagram : outil reseaux, matiere, avant d'écrire le fil dans le chat.`;
    if (r.resume && r.resume.length) out.serveur = r.resume;
    return Object.keys(out).length ? out : null;
  }
  if (!r || !r.resume || !r.resume.length) return null;
  return { deja_poste: r.resume, consigne: "Le monde a déjà posté ça dans mon téléphone (posts, réponses, tendances, à leur heure) : ne le réécris pas. Tu n'écris que ce qu'il ne peut pas savoir : ce qui se dit ou se passe dans le récit." };
};
}
// --- 18-monde-match.js ---
{
// TE4 2.1 — le monde qui réagit (B) : les posts après un match, leurs réponses, les tendances.
// Qui poste dépend de l'importance du match (le joueur, sa compagne, les grands matchs, les autres) ; la langue suit le compte ;
// les phrases, les comptes et les pseudos viennent de la banque privée. Les avis sur le joueur suivent le dosage de la source
// (LES MATCHS ET LES MÉDIAS § 3 bis), donné par la banque (divers.popularite).
const J = globalThis.__TE4J;

J.MM = {
  nombre: { L: [12, 18], E: [6, 10], G: [4, 7], g: [3, 5], o: [1, 2], p: [0, 1] },
  minimum: { L: 8, E: 5, G: 2 },
  angles: {
    L: ["officiel:x", "officiel:ig", "circuit:x", "media:v", "diffuseur:x", "media:en", "stats:x", "fan_v:x", "neutre:x", "media:p", "fan_p:x", "humour:x", "fan_v:ig", "rageux:x", "neutre:x", "fan_v:x", "stats:x", "media:es", "media:it", "circuit:ig"],
    E: ["officiel:x", "circuit:x", "media:en", "fan_v:x", "fan_p:x", "stats:x", "neutre:x", "media:v", "humour:x", "officiel:ig", "media:p"],
    G: ["officiel:x", "circuit:x", "media:v", "fan_v:x", "stats:x", "neutre:x", "media:p", "officiel:ig", "fan_p:x"],
    g: ["circuit:x", "officiel:x", "media:v", "fan_v:x", "stats:x"],
    o: ["circuit:x", "fan_v:x"],
    p: ["fan_v:x"]
  },
  delai: { officiel: [1, 6], circuit: [3, 14], diffuseur: [18, 55], media: [8, 45], stats: [10, 70], fan_v: [1, 30], fan_p: [2, 40], neutre: [12, 120], humour: [15, 90], rageux: [5, 70] },
  taille: { 1: [20, 300], 2: [300, 3000], 3: [2000, 20000], 4: [10000, 80000], 5: [40000, 400000] },
  facteur: { L: 2.4, E: 1.5, G: 1.2, g: 0.8, o: 0.45, p: 0.3 },
  tendance: { L: [90000, 320000], E: [30000, 120000], G: [12000, 60000] },
  asiatiques: ["Chine", "Taipei chinois", "Corée du Sud", "Hong-Kong", "CHN", "TPE", "KOR"],
  particules: ["de", "da", "di", "del", "van", "von", "der", "le", "la", "du", "dos"]
};

J.mCourt = function (nom, pays, B) {
  const o = B.divers && B.divers.nomsCourts && B.divers.nomsCourts[nom];
  if (o) return o;
  const w = String(nom || "").trim().split(/\s+/);
  if (w.length < 2) return nom;
  if (J.MM.asiatiques.includes(pays)) return w[0];
  let i = w.length - 1;
  while (i > 1 && J.MM.particules.includes(w[i - 1].toLowerCase())) i--;
  return w.slice(i).join(" ");
};
J.mEntre = (r, a, b) => a + Math.floor(r.random() * (b - a + 1));
J.mArrondi = n => n >= 1e5 ? Math.round(n / 1000) * 1000 : n >= 1e4 ? Math.round(n / 100) * 100 : n >= 1000 ? Math.round(n / 10) * 10 : Math.round(n);

// ce qu'on sait d'un match fini : les trous des phrases (par langue) et les situations
J.mFaits = function (ev, ctx, B, N) {
  const m = ev.m, V = m.vainqueur, P = V === m.a ? m.b : m.a;
  const jo = n => (ctx.joueurs || []).find(j => j.nom === n && (!j.circuit || j.circuit === m.circuit)) || (ctx.joueurs || []).find(j => j.nom === n) || {};
  const rg = n => { const x = (ctx.rangs || []).find(r => r.nom === n && r.circuit === m.circuit); return x ? x.rang : null; };
  const jV = jo(V), jP = jo(P), rV = rg(V), rP = rg(P);
  const sets = J.mSets(m.score), ab = /ab|ret|abandon|w\.?o|forfait/i.test(String(m.score || ""));
  const perdus = sets.filter(s => s[0] < s[1]).length, gagnes = sets.filter(s => s[0] > s[1]).length;
  const jeuxP = sets.reduce((s, x) => s + x[1], 0);
  const cat = String(m.categorie || ""), nomT = String(m.tournoi || "");
  const gs = /grand chelem/i.test(cat), m1000 = /1000|masters/i.test(cat) && !gs;
  const h = (ctx.h2h || []).find(x => J.mPair(x.a, x.b) === J.mPair(V, P));
  const hV = h ? (h.a === V ? +h.va : +h.vb) : 1, hP = h ? (h.a === V ? +h.vb : +h.va) : 0;
  const parc = (ctx.parcours || []).filter(x => x.tournoi_id === m.tournoi_id && x.vainqueur === V && String(x.date) <= String(m.date));
  const setsTour = parc.reduce((s, x) => s + J.mSets(x.score).filter(z => z[0] < z[1]).length, 0);
  const st = m.stats || {}, duree = st.duree || (ev.fin - ev.deb) || J.mDuree(m.score, m.circuit);
  const L = N.lucas, C = N.compagne;
  const sit = {
    lucas: V === L || P === L, lucasV: V === L, lucasP: P === L, compagne: !!C && (V === C || P === C), compagneV: V === C, compagneP: P === C,
    atp: m.circuit === "ATP", wta: m.circuit === "WTA", gs, m1000, petit: /challenger|itf|250/i.test(cat),
    titre: m.tour === "F", finale: m.tour === "F", demi: m.tour === "SF", quart: m.tour === "QF", huitieme: m.tour === "8e" || m.tour === "T4", tot: /^(Q\d|T1|T2|T3)$/.test(m.tour),
    qualifs: /^Q\d$/.test(m.tour), abandon: ab, sec: !ab && perdus === 0, bataille: !ab && perdus > 0 && perdus === gagnes - 1, remontee: !ab && sets.length > 1 && sets[0][0] < sets[0][1],
    tb: sets.some(s => (s[0] === 7 && s[1] === 6) || (s[0] === 6 && s[1] === 7)), bagel: sets.some(s => s[0] === 6 && s[1] === 0), double_bagel: sets.filter(s => s[0] === 6 && s[1] === 0).length >= 2,
    domination: !ab && perdus === 0 && jeuxP <= (sets.length >= 3 && m.circuit === "ATP" && gs ? 9 : 5), cinq: sets.length === 5, troisSets: sets.length === 3 && !gs,
    surprise: rV != null && rP != null && rV - rP >= 25 && rP <= 30, grosse_surprise: rV != null && rP != null && rP <= 10 && rV >= 40,
    top10V: rV != null && rV <= 10, top10P: rP != null && rP <= 10, n1P: rP === 1, n1V: rV === 1,
    premier_face: (V === N.lucas || P === N.lucas) && hV + hP === 1, domine_h2h: (V === N.lucas || P === N.lucas) && hV >= 4 && hP <= 1,
    revanche: (V === N.lucas || P === N.lucas) && hP > hV - 1 && hP >= 2,
    sans_set: parc.length >= 3 && setsTour === 0 && perdus === 0, long: duree >= (m.circuit === "ATP" && gs ? 240 : 165), express: duree <= 70
  };
  sit.lucas_gagne = sit.lucasV; sit.lucas_perd = sit.lucasP; sit.autre = !sit.lucas && !sit.compagne;
  const tier = sit.lucas ? "L" : sit.compagne ? "E" : (gs && (sit.quart || sit.demi || sit.finale)) || (sit.finale && (m1000 || /500/.test(cat))) ? "G"
    : gs || (m1000 && !sit.qualifs) || (sit.top10V || sit.top10P) && !sit.petit ? "g" : /challenger|itf/i.test(cat) || sit.qualifs ? "p" : "o";
  const paysV = jV.pays || "", paysP = jP.pays || "";
  const T = Object.entries(B.tournois || {}).find(([k]) => J.mSlug(nomT).includes(k)) || [null, {}];
  const infoT = T[1] || {};
  const dr = p => ((B.pays || {})[p] || {}).drapeau || "";
  const v = lang => {
    const tours = (B.tours || {})[lang] || (B.tours || {}).en || {};
    // le tour d'après : le 1er tour d'un tableau de 32 mène aux 8es, le 2e d'un tableau de 64, le 3e d'un tableau de 128
    const t8 = (m.taille && m.taille <= 32 && m.tour === "T1") || (m.taille && m.taille > 32 && m.taille <= 64 && m.tour === "T2") ? "T3" : m.tour;
    const suiv = (tours.suivant || {})[t8], nomTl = (infoT.noms && (infoT.noms[lang] || infoT.noms.en)) || nomT;
    const dh = Math.floor(duree / 60), dm = duree % 60;
    return {
      V, P, Vn: J.mCourt(V, paysV, B), Pn: J.mCourt(P, paysP, B), score: sets.map(s => s[0] + "-" + s[1] + (s[2] != null ? "(" + s[2] + ")" : "")).join(lang === "en" ? ", " : " ") || m.score,
      tour: (tours.noms || {})[m.tour] || m.tour, tourCourt: (tours.courts || {})[m.tour] || m.tour, next: m.tour === "F" ? null : suiv || (tours.suivantDefaut || null),
      tournoi: nomTl, tag: infoT.tag || nomT.replace(/[^A-Za-z0-9]/g, ""), duree: lang === "en" ? dh + "h " + String(dm).padStart(2, "0") + "m" : dh + "h" + String(dm).padStart(2, "0"),
      jeux: jeuxP, rangV: rV, rangP: rP, h2hV: hV, h2hP: hP, h2h: hV + "-" + hP, drapV: dr(paysV), drapP: dr(paysP), court: ev.court || "",
      L, Ln: L ? J.mCourt(L, "", B) : null, Lp: L ? String(L).split(/\s+/)[0] : null,
      C, Cn: C ? J.mCourt(C, "", B) : null, Cp: N.compagneCourt || (C ? String(C).split(/\s+/)[0] : null), annee: String(m.date).slice(0, 4), nbSets: sets.length
    };
  };
  return { m, V, P, jV, jP, paysV, paysP, rV, rP, sit, tier, v, infoT, sets, duree };
};

// un compte de fan (de la banque s'il existe, sinon fabriqué, toujours le même pour un joueur et une langue)
J.mFanCompte = function (joueur, pays, lang, B, idx) {
  const fx = ((B.comptes || {}).fans || {})[joueur];
  if (fx && fx.length) { const ok = fx.filter(f => !f.lang || f.lang === lang); const l = ok.length ? ok : fx; return l[idx % l.length]; }
  const r = J.rnd("fan|" + joueur + "|" + lang + "|" + idx), mot = ((B.pseudos || {}).fans || ["{Sn}Nation", "Team{Sn}", "{Sn}Army", "{Sn}Fans", "{Sn}Daily"]);
  const sn = J.mCourt(joueur, pays, B).replace(/[^A-Za-zÀ-ÿ]/g, "");
  const h = J.mRemplir(r.choice(mot), { Sn: sn, Pr: String(joueur).split(/\s+/)[0].replace(/[^A-Za-zÀ-ÿ]/g, ""), n: String(r.randrange(1, 99)) }) || (sn + "Fans");
  return { compte: h.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9_]/g, "").slice(0, 15), nom: h.replace(/_/g, " "), verifie: false, taille: 2 };
};
// un pseudo de réponse, dans la langue ; jamais deux fois sous le même post
J.mPseudo = function (lang, r, B, pris, F) {
  const P = (B.pseudos || {})[lang] || (B.pseudos || {}).en;
  if (!P) return "fan" + r.randrange(100, 9999);
  for (let i = 0; i < 8; i++) {
    const motif = r.choice(P.motifs || ["{pr}{n}"]);
    const s = J.mRemplir(motif, { pr: r.choice(P.prenoms || ["alex"]), mo: r.choice(P.mots || ["tennis"]), n: String(r.random() < 0.5 ? r.randrange(1, 99) : r.randrange(1985, 2010)),
      Vn: F ? F.v(lang).Vn.replace(/[^A-Za-z]/g, "") : "tennis", Pn: F ? F.v(lang).Pn.replace(/[^A-Za-z]/g, "") : "tennis" });
    const p = s && s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9_.]/g, "").slice(0, 15);
    if (p && !pris.has(p.toLowerCase())) { pris.add(p.toLowerCase()); return p; }
  }
  return "user" + r.randrange(1000, 99999);
};
// les crochets [[a|b|c]] d'une phrase : une des variantes
J.mVariantes = (t, r) => String(t).replace(/\[\[([^\]]+)\]\]/g, (_, x) => { const o = x.split("|"); return o[r.randbelow(o.length)]; });

// qui répond : le dosage du joueur (la popularité par public) ou celui d'un match ordinaire
J.mRoles = function (F, lang, B, r) {
  const s = F.sit, pop = ((B.divers || {}).popularite || {});
  if (s.lucas) {
    const aime = (pop[lang] != null ? pop[lang] : pop.defaut != null ? pop.defaut : 60) / 100, x = r.random();
    if (x < 0.12) return s.lucasV ? "fan_p" : "fan_v";                      // les fans de l'adversaire
    const y = r.random();
    if (y < aime) return s.lucasV ? (r.random() < 0.75 ? "fan_v" : "neutre") : (r.random() < 0.75 ? "fan_p" : "respect");
    const reste = (y - aime) / (1 - aime);                                   // les autres : 22 respect, 13 n'aiment pas, 5 détestent (sur 40)
    return reste < 0.55 ? "respect" : reste < 0.875 ? "sceptique" : "rageux";
  }
  if (s.compagne) {
    const x = r.random();
    if (s.compagneP && x < 0.04) return "protecteur";
    return x < 0.42 ? (s.compagneV ? "fan_v" : "fan_p") : x < 0.6 ? (s.compagneV ? "fan_p" : "fan_v") : x < 0.8 ? "neutre" : x < 0.9 ? "humour" : x < 0.96 ? "sceptique" : "rageux";
  }
  const x = r.random();
  return x < 0.3 ? "fan_v" : x < 0.5 ? "fan_p" : x < 0.75 ? "neutre" : x < 0.85 ? "humour" : x < 0.9 ? "stat" : x < 0.97 ? "sceptique" : "rageux";
};
J.mLangueReponse = function (F, postLang, r, B) {
  // à peu près moitié anglais, un tiers français, le reste espagnol, italien, allemand (Lucas, 7 déc. 2026) ; la langue du post
  // d'abord, celle des pays des joueurs ensuite
  const x = r.random(), lp = p => ((B.pays || {})[p] || {}).lang || "en";
  if (x < 0.36) return postLang;
  if (x < 0.63) return "fr";
  if (x < 0.71) return lp(F.paysV);
  if (x < 0.78) return lp(F.paysP);
  if (x < 0.87) return "en";
  return r.choice(["es", "it", "de"]);
};
J.mReponses = function (F0, post, lang, nb, B, E, date, r, pris) {
  // sous un débat, on répond à la question ; ailleurs, au résultat
  const F = Object.assign({}, F0, { sit: Object.assign({}, F0.sit, { debat: post.type === "debat" }) });
  const out = [], lk = post.stats.lk || 100, ex = new Set();
  let top = Math.max(2, Math.round(lk * (0.003 + r.random() * 0.027)));
  for (let i = 0; i < nb; i++) {
    const role = J.mRoles(F, lang, B, r), lr = J.mLangueReponse(F, lang, r, B), vals = F.v(lr);
    const filtre = q => q.role === role && q.lang === lr && J.mCond(q, F.sit);
    // une réponse qui se remarque ne revient pas avant trois jours : sinon une autre langue, sinon une phrase banale, sinon rien
    const c = J.mChoisir(B.parRole[role], r, filtre, E, date, vals, ex, { strict: true })
      || (role !== "neutre" && role !== "fan_v" ? J.mChoisir(B.parRole[F.sit.lucasP ? "fan_p" : "fan_v"], r, q => q.lang === lr && J.mCond(q, F.sit) && q.g, E, date, vals, ex, { strict: true }) : null)
      || J.mChoisir(B.parRole[role], r, q => q.role === role && q.lang === "en" && J.mCond(q, F.sit), E, date, F.v("en"), ex, { strict: true });
    if (!c) continue;
    out.push([J.mPseudo(lr, r, B, pris, F), J.mVariantes(c.txt, r), J.mArrondi(top), 0, role]);
    top = Math.max(0, Math.round(top * (0.3 + r.random() * 0.5)));
  }
  // un ou deux fils : quelqu'un répond à un sceptique ou à un rageux
  const cibles = out.filter(x => x[4] === "sceptique" || x[4] === "rageux");
  for (const c of cibles.slice(0, out.length >= 6 ? 2 : 1)) {
    if (r.random() > 0.65) continue;
    const lr = r.random() < 0.7 ? lang : "en", vals = Object.assign({}, F.v(lr), { cible: c[0] });
    const q = J.mChoisir(B.parRole.retour, r, x => x.lang === lr && J.mCond(x, F.sit), E, date, vals, ex);
    if (!q) continue;
    const i = out.indexOf(c);
    out.splice(i + 1, 0, [J.mPseudo(lr, r, B, pris, F), "@" + c[0] + " " + J.mVariantes(q.txt, r), Math.round(c[2] * (0.4 + r.random())), 1, "retour"]);
  }
  return out.map(x => x.slice(0, 4));
};

J.mStats = function (taille, F, plat, r, angle) {
  const [a, b] = J.MM.taille[Math.max(1, Math.min(5, taille || 2))], f = J.MM.facteur[F.tier] || 1;
  const lk = Math.round((a + r.random() * (b - a)) * f * (plat === "ig" ? 3 : 1));
  if (plat === "ig") return { lk: J.mArrondi(lk), com: J.mArrondi(lk * (0.005 + r.random() * 0.015)) };
  // les vues : environ 48 fois les likes en médiane (l'étude des vrais comptes), un peu plus pour les officiels et les médias
  const vu = angle === "media" || angle === "officiel" || angle === "circuit" || angle === "diffuseur" ? 40 + r.random() * 60 : 25 + r.random() * 40;
  return { lk: J.mArrondi(lk), rt: J.mArrondi(lk * 0.12 * (0.6 + r.random() * 0.8)), rep: J.mArrondi(lk * 0.06 * (0.5 + r.random())), vues: J.mArrondi(lk * vu) };
};

// le compte d'un angle (« media:v » : un média du pays du vainqueur…)
J.mCompte = function (angle, cote, plat, F, B, r, idx) {
  const C = B.comptes || {}, lp = p => ((B.pays || {})[p] || {}).lang || "en";
  if (angle === "officiel") {
    const o = (C.officiel || []).find(x => J.mSlug(F.m.tournoi).includes(x.cle));
    const c = o && o[plat];
    if (c) return Object.assign({ lang: o.lang || "en", taille: 5 }, c);
    angle = "circuit";
  }
  if (angle === "circuit") { const c = ((C.circuit || {})[F.m.circuit] || {})[plat]; return c ? Object.assign({ lang: "en", taille: 5 }, c) : null; }
  if (angle === "fan_v" || angle === "fan_p") {
    const j = angle === "fan_v" ? F.V : F.P, pays = angle === "fan_v" ? F.paysV : F.paysP;
    const lang = r.random() < 0.55 ? "en" : lp(pays), f = J.mFanCompte(j, pays, lang, B, idx);
    return Object.assign({ lang, taille: 2 }, f, { lang: f.lang || lang });
  }
  let lang = "en";
  if (angle === "media") lang = cote === "v" ? lp(F.paysV) : cote === "p" ? lp(F.paysP) : cote || "en";
  else lang = r.random() < 0.5 ? "en" : r.random() < 0.65 ? "fr" : r.choice(["es", "it", "de"]);
  const liste = ((C[angle] || {})[lang] || []).filter(c => !c.plat || c.plat.includes(plat));
  const l2 = liste.length ? liste : ((C[angle] || {}).en || []).filter(c => !c.plat || c.plat.includes(plat));
  if (!l2.length) return null;
  const c = l2[r.randbelow(l2.length)];
  return Object.assign({ lang: liste.length ? lang : "en", taille: 3 }, c);
};

J.mMatch = function (ev, ctx, B, E, N, W) {
  const F = J.mFaits(ev, ctx, B, N), tier = F.tier, base = "ma-" + J.sha256(ev.cle).slice(0, 12);
  const r = J.rnd("monde|" + ev.cle);
  const [n0, n1] = J.MM.nombre[tier] || [0, 1];
  let n = J.mEntre(r, n0, n1);
  // le plafond du jour : 60 posts de tennis un jour où le joueur joue, 25 sinon (les tendances à part)
  const jour = J.mQuand(ev.fin).slice(0, 10);
  const joue = (ctx.matchs || []).some(m => String(m.date) === jour && (m.a === N.lucas || m.b === N.lucas))
    || (ctx.fiches || []).some(f => f.type === "odj" && f.data && f.data.date === jour && JSON.stringify(f.data.matchs || []).includes(JSON.stringify(N.lucas || "\u0000")));
  const deja = (ctx.posts || []).filter(p => String(p.quand).slice(0, 10) === jour && p.plateforme !== "tendance" && (!p.sujet || /tennis/i.test(p.sujet))).length
    + W.posts.filter(p => p.quand.slice(0, 10) === jour && p.plateforme !== "tendance").length;
  // un grand jour : le joueur joue, ou un quart, une demie, une finale de Grand Chelem, ou une finale
  const grand = joue || (ctx.matchs || []).some(m => String(m.date) === jour && (/^F$/.test(m.tour) || (/grand chelem/i.test(String(m.categorie || "")) && /^(QF|SF)$/.test(m.tour))));
  n = Math.min(n, Math.max(0, (grand ? J.MONDE.max.lucas : J.MONDE.max.calme) - deja));
  n = Math.max(n, J.MM.minimum[tier] || 0);
  if (!n) return;
  const plan = (J.MM.angles[tier] || []).slice();
  // l'ordre : les premiers restent en tête (les officiels), la suite est un peu mélangée
  const tete = plan.slice(0, 3), reste = plan.slice(3);
  for (let i = reste.length - 1; i > 0; i--) { const j = r.randbelow(i + 1); [reste[i], reste[j]] = [reste[j], reste[i]]; }
  const angles = tete.concat(reste);
  const pris = new Set(), faits = [], exP = new Set(), comptesPris = new Set();
  let i = 0;
  for (const a of angles) {
    if (faits.length >= n) break;
    const [angle, x] = a.split(":"), plat = x === "ig" ? "ig" : "x";
    const cote = angle === "media" ? (a.endsWith(":v") ? "v" : a.endsWith(":p") ? "p" : x) : null;
    const compte = J.mCompte(angle, cote, plat === "ig" ? "ig" : "x", F, B, r, i++);
    if (!compte || comptesPris.has(plat + "|" + compte.compte)) continue;
    comptesPris.add(plat + "|" + compte.compte);
    const lang = compte.lang || "en", vals = F.v(lang);
    const filtre = p => p.lang === lang && (!p.plat || p.plat === plat) && J.mCond(p, F.sit) && (!p.tiers || p.tiers.includes(tier));
    let c = J.mChoisir(B.parAngle[angle], r, filtre, E, ev.date, vals, exP);
    if (!c && lang !== "en") c = J.mChoisir(B.parAngle[angle], r, p => p.lang === "en" && (!p.plat || p.plat === plat) && J.mCond(p, F.sit) && (!p.tiers || p.tiers.includes(tier)), E, ev.date, F.v("en"), exP);
    if (!c) continue;
    const [d0, d1] = J.MM.delai[angle] || [5, 60];
    const quand = J.mQuand(ev.fin + J.mEntre(r, d0, d1));
    const post = { id: base + "-" + faits.length, plateforme: plat, quand, compte: compte.compte, nom: compte.nom || compte.compte, verifie: !!compte.verifie,
      sujet: "tennis", type: c.p.type || (angle === "stats" ? "stat" : angle === "humour" ? "blague" : angle === "neutre" ? "debat" : angle.startsWith("fan") || angle === "rageux" ? "reaction" : "actu"),
      texte: J.mVariantes(c.txt, r), media: null, image: null, stats: J.mStats(compte.taille, F, plat, r, angle), reponses: [], tags: [c.p.id, "monde:" + ev.cle] };
    if (c.p.media === "vs") post.media = { type: "vs", a: vals.Vn, b: vals.Pn, fa: vals.drapV || "🎾", fb: vals.drapP || "🎾", ar: vals.score, mid: vals.tourCourt || "" };
    else if (c.p.media === "video") post.media = { type: "video", l: J.mRemplir(c.p.l || "{Vn} – {Pn} · Highlights", vals) || "Highlights", d: Math.floor(1 + r.random() * 4) + ":" + String(r.randrange(10, 59)) };
    else if (c.p.media === "meme1") post.media = { type: "meme1", l: c.p.l || "😭" };
    if (plat === "ig") post.image = { k: "photo", d: J.mRemplir(c.p.img || "{V}, {tournoi}", vals) || vals.V, bg: (B.divers && B.divers.couleurs && B.divers.couleurs[F.m.surface]) || "#2a2f45" };
    const gros = compte.taille >= 4 || ((tier === "L" || tier === "E") && ["officiel", "circuit", "media", "neutre", "rageux"].includes(angle));
    const nb = gros ? J.mEntre(r, tier === "L" ? 10 : 7, tier === "L" ? 20 : 14) : J.mEntre(r, 2, 6);
    post.reponses = J.mReponses(F, post, lang, nb, B, E, ev.date, r, pris);
    faits.push(post);
  }
  W.posts.push(...faits);
  // les tendances : le nom qui fait parler, le hashtag du tournoi
  const tr = J.MM.tendance[tier];
  if (tr && faits.length) {
    const vEn = F.v("en"), noms = [];
    noms.push(tier === "L" && F.sit.lucasV ? vEn.Vn : tier === "L" ? vEn.Vn : vEn.Vn);
    if (F.sit.surprise || F.sit.lucasP || F.sit.compagneP || tier === "L") noms.push(vEn.Pn);
    if (F.sit.gs && F.infoT.tag && (tier === "L" || F.sit.finale)) noms.push("#" + F.infoT.tag);
    const dejaT = new Set((ctx.posts || []).filter(p => p.plateforme === "tendance" && String(p.quand).slice(0, 10) === jour).map(p => String(p.texte || "").toLowerCase())
      .concat(W.posts.filter(p => p.plateforme === "tendance" && p.quand.slice(0, 10) === jour).map(p => p.texte.toLowerCase())));
    noms.forEach((t, k) => {
      if (!t || dejaT.has(t.toLowerCase())) return;
      const posts = J.mArrondi(tr[0] + r.random() * (tr[1] - tr[0]) * (k ? 0.5 : 1));
      W.posts.push({ id: base + "-t" + k, plateforme: "tendance", quand: J.mQuand(ev.fin + J.mEntre(r, 20, 50)), compte: "-", nom: null, verifie: false, sujet: "Tennis", type: "tendance",
        texte: t, media: null, image: null, stats: { posts }, reponses: [], tags: ["monde:" + ev.cle] });
    });
  }
  // l'article d'« À la une » : le match du joueur, celui de sa compagne, les grands matchs, les finales
  if ((tier === "L" || tier === "E" || tier === "G" || F.sit.titre) && J.mArticle) try { J.mArticle(ev, F, ctx, B, E, W, J.rnd("article|" + ev.cle)); } catch (e) { /* rien */ }
  if (tier === "L" || tier === "E" || tier === "G")
    W.resume.push(`${faits.length} posts sur ${F.V} – ${F.P} (${F.m.score}), à partir de ${J.mQuand(ev.fin).slice(0, 10) === W.jour ? "" : J.mQuand(ev.fin).slice(0, 10) + " "}${J.mHm(ev.fin)}`);
};
}
// --- 19-monde-article.js ---
{
// TE4 2.1 — le monde qui réagit (B6) : les articles d'« À la une » (ATP·WTA Live, en anglais) écrits par le serveur.
// Un compte rendu pour le match du joueur, celui de sa compagne, les grands matchs (quarts, demies et finales de Grand Chelem,
// les finales) : le titre, le chapô, le déroulé set par set, les breaks (le déroulé jeu par jeu des matchs WTA du serveur),
// des repères justes (face-à-face du joueur, parcours, rang), une citation courte du vainqueur (jamais du joueur ni de sa
// compagne : leurs mots viennent du chat), la suite, la signature. Les phrases viennent de la banque (monde-banque-articles).
const J = globalThis.__TE4J;

J.MA = { parJour: 4, jours: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], nth: ["first", "second", "third", "fourth", "fifth", "sixth", "seventh"] };

J.mArticle = function (ev, F, ctx, B, E, W, r) {
  const A = B.art;
  if (!A) return;
  const jour = J.mQuand(ev.fin).slice(0, 10);
  const deja = W.actu.filter(a => a.quand.slice(0, 10) === jour).length + Object.keys(E.art || {}).filter(k => E.art[k] === jour).length;
  if (deja >= J.MA.parJour && F.tier !== "L") return;
  const vEn = F.v("en"), m = F.m;
  // le déroulé jeu par jeu (matchs WTA du serveur) : les breaks
  let bV = null, bP = null;
  for (const f of ctx.fiches || []) if (f.type === "resultats-jour" && f.data && f.data.date === String(m.date))
    for (const x of f.data.matchs || []) if (J.mPair(x.a, x.b) === J.mPair(F.V, F.P) && Array.isArray(x.deroule)) {
      bV = 0; bP = 0;
      for (const set of x.deroule) for (const g of set || []) { if (!Array.isArray(g)) continue; if (g[1] === F.V && g[0] !== F.V) bV++; if (g[1] === F.P && g[0] !== F.P) bP++; }
    }
  // la combientième victoire du tournoi : sûre seulement en Grand Chelem (le tour la donne ; la base n'a pas tous les matchs)
  const nbVict = F.sit.gs ? ({ T1: 1, T2: 2, T3: 3, T4: 4, "8e": 4, QF: 5, SF: 6, F: 7 })[m.tour] || 0 : 0;
  const dureeConnue = !!((m.stats && m.stats.duree) || (bV != null));
  const sit = Object.assign({}, F.sit, { parcours: nbVict >= 2, duree: dureeConnue });
  const jd = new Date(String(m.date) + "T12:00:00Z").getUTCDay();
  const court = ev.court || null;
  const v = Object.assign({}, vEn, {
    jourEn: J.MA.jours[jd], surCourt: court ? "on " + court + " " : "", surCourtFin: court ? " on " + court : "",
    il: m.circuit === "WTA" ? "she" : "he", Il: m.circuit === "WTA" ? "She" : "He", son: m.circuit === "WTA" ? "her" : "his",
    nbSetsEn: ["", "one", "two", "three", "four", "five"][F.sets.length] || String(F.sets.length),
    NextT: (A.suivantT || {})[m.tour] || "Next Round", tourT: (A.toursT || {})[m.tour] || "Match",
    nbVict: J.MA.nth[Math.max(0, Math.min(6, nbVict - 1))], bV, bP
  });
  const choisir = (liste, extra) => {
    const ok = (liste || []).filter(([c]) => J.mCond(J.mCondObj(c), sit));
    for (let i = 0; i < 5 && ok.length; i++) { const t = J.mRemplir(J.mVariantes(ok[r.randbelow(ok.length)][1], r), Object.assign({}, v, extra || {})); if (t) return t; }
    return null;
  };
  // les choix les plus précis d'abord : une phrase dont toutes les conditions tiennent, et la plus exigeante
  const choisirPrecis = liste => {
    const ok = (liste || []).filter(([c]) => J.mCond(J.mCondObj(c), sit));
    if (!ok.length) return null;
    const max = Math.max(...ok.map(([c]) => (J.mCondObj(c).si || []).length));
    return choisir(ok.filter(([c]) => (J.mCondObj(c).si || []).length === max));
  };
  const titre = choisirPrecis(A.titres), chapo = choisir(A.chapos);
  if (!titre) return;
  const paras = [];
  const lead = choisirPrecis(A.leads); if (lead) paras.push(lead);
  // le déroulé, set par set
  const S = A.sets || {}, ord = A.ordinaux || [];
  const phrases = [];
  F.sets.forEach((s, i) => {
    const g = s[0] > s[1], jb = (s[0] === 7 && s[1] === 6) || (s[0] === 6 && s[1] === 7), dernier = i === F.sets.length - 1 && F.sets.length >= 3 && F.sit.bataille;
    const k = i === 0 ? (g ? (jb ? "premier_gagne_jb" : "premier_gagne") : (jb ? "premier_perdu_jb" : "premier_perdu"))
      : dernier ? (jb ? "decisif_jb" : "decisif") : g ? (s[1] === 0 ? "gagne_0" : jb ? "gagne_jb" : "gagne") : (jb ? "perdu_jb" : "perdu");
    const l = S[k] || [];
    if (!l.length) return;
    // « he/she » seulement si la phrase d'avant parlait déjà du vainqueur (après un set perdu, on redit son nom)
    const precedentGagne = i > 0 && F.sets[i - 1][0] > F.sets[i - 1][1];
    const t = J.mRemplir(J.mVariantes(l[r.randbelow(l.length)], r), Object.assign({}, v, precedentGagne ? {} : { Il: v.Vn, il: v.Vn }, { s: s[0] + "-" + s[1] + (s[2] != null ? "(" + s[2] + ")" : ""), sp: s[1] + "-" + s[0] + (s[2] != null ? "(" + s[2] + ")" : ""), ordinal: ord[i] || "next" }));
    if (t) phrases.push(t + ".");
  });
  if (phrases.length) paras.push(phrases.slice(0, 3).join(" "));
  if (phrases.length > 3) paras.push(phrases.slice(3).join(" "));
  if (bV != null) { const b = choisirPrecis(A.breaks); if (b) paras.push(b); }
  const ctxs = (A.contexte || []).filter(([c]) => J.mCond(J.mCondObj(c), sit)).map(([, t]) => J.mRemplir(J.mVariantes(t, r), v)).filter(Boolean);
  if (ctxs.length) paras.push(ctxs.slice(0, 2).join(" "));
  const cit = choisirPrecis(A.citations); if (cit) paras.push(cit);
  const suite = choisirPrecis(A.suite); if (suite) paras.push(suite);
  paras.push(m.circuit === "WTA" ? "WTA Staff" : "ATP Staff");
  const id = "art-" + J.sha256(ev.cle).slice(0, 14);
  W.actu.push({ id, quand: J.mQuand(ev.fin + J.mEntre(r, 25, 60)), type: "resultat", circuit: m.circuit, titre, chapo: chapo || null, texte: paras.join("\n\n"),
    tags: [F.V, F.P, String(m.tournoi || "")].filter(Boolean) });
  E.art = E.art || {};
  E.art[id] = jour;
  W.resume.push(`l'article « ${titre} » dans « À la une » (${W.actu[W.actu.length - 1].quand.slice(11)})`);
};
// « +sec -titre » → { si: ["sec"], sauf: ["titre"] }
J.mCondObj = function (c) {
  const o = { si: [], sauf: [] };
  for (const x of String(c || "").split(/\s+/)) if (x[0] === "+") o.si.push(x.slice(1)); else if (x[0] === "-") o.sauf.push(x.slice(1));
  return o;
};
}
// --- 20-monde-ig.js ---
{
// TE4 2.1 — le monde qui réagit (B7-B8) : Instagram du joueur et son compte X anonyme.
// B7 : les commentaires sous ses posts (des fans ; parfois un joueur dont il est proche, un emoji ou trois mots), de nouvelles
// demandes en DM après ses matchs et un peu chaque jour (le compteur des demandes cachées monte). Les likes sont calculés par
// le téléphone.
// B8 : quand il répond à un fan, le fan répond (il ne s'y attend pas) ; il fait une capture presque toujours ; une fois sur
// trois environ elle tourne sur X ; un média la reprend rarement, seulement si le message dit quelque chose. Les tweets du compte
// anonyme ont l'écho d'un petit compte (parfois une réponse). Tout va dans le carnet (déjà lu pour le narrateur) ou base_posts.
const J = globalThis.__TE4J;

J.MI = {
  com: [8, 14], proche: 0.35, rageux: 0.05,
  dm: { victoire: [3, 5], titre: [6, 8], defaite: [2, 3], jour: [1, 2] },
  cachees: { victoire: [3000, 12000], titre: [20000, 60000], defaite: [1500, 5000], jour: [200, 1500] },
  langues: [["en", 0.4], ["fr", 0.35], ["es", 0.08], ["it", 0.07], ["de", 0.05], ["ru", 0.05]],
  capture: { x: 0.4, tourne: 0.75, media: 0.04 },   // sur 100 réponses : ~40 sur X, ~30 qui tournent, 3 à 5 reprises par un média
  bastos: 0.25
};

J.mLangueFan = r => { let x = r.random(); for (const [l, p] of J.MI.langues) { if (x < p) return l; x -= p; } return "en"; };
J.mLangueTexte = t => /[éèàùçê]|\b(je|tu|merci|le|la|les|et|pour|pas|c'est|ça)\b/i.test(String(t || "")) ? "fr" : /\b(gracias|hola|que|muy)\b/i.test(String(t || "")) ? "es" : "en";
J.mSplit = q => { const d = J.mQuand(q); return { date: d.slice(0, 10), heure: d.slice(11) }; };

// ce qui s'est passé pour le joueur ce jour-là, à cette minute : victoire, titre, défaite, ou jour calme
J.mJourJoueur = function (ctx, N, H, date, minute) {
  const s = { calme: true };
  for (const m of ctx.matchs || []) {
    if (String(m.date) !== date || (m.a !== N.lucas && m.b !== N.lucas)) continue;
    const h = H[date + "|" + J.mPair(m.a, m.b)], fin = h ? h.fin : J.mFinParDefaut(m);
    if (fin > minute) continue;
    s.calme = false;
    if (m.vainqueur === N.lucas) { s.victoire = true; if (m.tour === "F") s.titre = true; } else s.defaite = true;
  }
  return s;
};

J.mInstagram = function (ctx, B, E, N, W, maint) {
  const L = (B.igl || []);
  if (!L.length || !N.lucas) return;
  const par = {}; for (const x of L) (par[x.role] = par[x.role] || []).push(x);
  const H = J.mHoraires(ctx), dep = E.depuis != null ? E.depuis : maint;
  E.ig = E.ig || {}; E.dm = E.dm || {}; E.rep = E.rep || {}; E.tw = E.tw || {}; E.conv = E.conv || {};
  const vals = Object.assign({}, { L: N.lucas, Ln: J.mCourt(N.lucas, "", B), Lp: String(N.lucas).split(/\s+/)[0], C: N.compagne, Cn: N.compagne ? J.mCourt(N.compagne, "", B) : null, Cp: N.compagneCourt });
  const jour0 = J.mQuand(maint).slice(0, 10);
  const phrase = (role, lang, sit, r, ex) => J.mChoisir(par[role], r, q => q.lang === lang && J.mCond(q, sit), E, jour0, vals, ex) || J.mChoisir(par[role], r, q => q.lang === "en" && J.mCond(q, sit), E, jour0, vals, ex);
  const pris = new Set(), car = ctx.carnet || [];
  const quandDe = x => J.mMin(x.date, String(x.heure || "12:00").padStart(5, "0"));
  let nCom = 0, nDm = 0, dmMin = null;

  // B7 — les commentaires sous ses posts Instagram
  for (const p of car.filter(x => x.type === "posts" && x.date)) {
    const t0 = quandDe(p);
    if (t0 == null || t0 > maint || E.ig[p.id]) continue;
    E.ig[p.id] = p.date;
    if (t0 < dep - 60) continue;                       // un vieux post (avant le lancement du monde) : rien
    const r = J.rnd("ig-com|" + p.id), sit = J.mJourJoueur(ctx, N, H, p.date, t0), ex = new Set();
    const n = J.mEntre(r, J.MI.com[0], J.MI.com[1]);
    const igJ = (B.divers && B.divers.igJoueurs) || {};
    const proches = (ctx.proches || []).map(x => Object.assign({}, x, { handle: x.handle || igJ[x.nom] || null })).filter(x => x.handle);
    const coms = [];
    for (let i = 0; i < n; i++) {
      const role = i === 0 && proches.length && r.random() < J.MI.proche ? "com_joueur" : r.random() < J.MI.rageux ? "com_rageux" : "com_fan";
      const lang = role === "com_joueur" ? "en" : J.mLangueFan(r);   // entre joueurs : un emoji ou trois mots d'anglais
      const c = phrase(role, lang, sit, r, ex);
      if (!c) continue;
      const qui = role === "com_joueur" ? r.choice(proches) : null;
      const pseudo = qui ? qui.handle : J.mPseudo(lang, r, B, pris);
      const delai = Math.round(-Math.log(1 - r.random() * 0.98) * 70);   // la plupart dans la première heure
      coms.push({ type: "monde", id: "monde-c-" + J.sha256(p.id + "|" + i).slice(0, 16), plateforme: "ig", compte: pseudo, nom: qui ? qui.nom : pseudo, verifie: !!qui,
        texte: J.mVariantes(c.txt, r), reponse_a: "me|" + p.id, stats: { lk: qui ? J.mEntre(r, 2000, 30000) : J.mEntre(r, 0, 900) }, ...J.mSplit(t0 + 1 + delai) });
    }
    W.elements.push(...coms); nCom += coms.length;
  }

  // B7 — les demandes en DM : après chaque match du joueur, et un peu chaque jour
  const dmDe = (cle, quand0, sit, k, cach, r) => {
    for (let i = 0; i < k; i++) {
      const lang = J.mLangueFan(r), c = phrase("dm_fan", lang, sit, r, null);
      if (!c) continue;
      const pseudo = J.mPseudo(lang, r, B, pris), conv = "ig_u_" + pseudo;
      E.conv[conv] = { lang, cle, d: J.mQuand(quand0).slice(0, 10) };
      const q = quand0 + J.mEntre(r, 5, 240);
      W.elements.push({ type: "msgs", id: "monde-dm-" + J.sha256(cle + "|" + i).slice(0, 16), conv, app: "ig", de: pseudo, texte: J.mVariantes(c.txt, r), ...J.mSplit(q) });
      nDm++; dmMin = dmMin == null ? q : Math.min(dmMin, q);
    }
    W.elements.push({ type: "monde", id: "monde-d-" + J.sha256(cle).slice(0, 16), plateforme: "demandes", sujet: "ig", texte: "+" + J.mEntre(r, cach[0], cach[1]), ...J.mSplit(quand0 + 30) });
  };
  for (const m of ctx.matchs || []) {
    if (m.a !== N.lucas && m.b !== N.lucas) continue;
    const cle = "dm|m|" + m.id;
    if (E.dm[cle]) continue;
    const h = H[String(m.date) + "|" + J.mPair(m.a, m.b)], fin = h ? h.fin : J.mFinParDefaut(m);
    if (fin > maint) continue;
    E.dm[cle] = String(m.date);
    if (fin <= dep) continue;
    const r = J.rnd(cle), sit = { victoire: m.vainqueur === N.lucas, titre: m.vainqueur === N.lucas && m.tour === "F", defaite: m.vainqueur !== N.lucas };
    const k = sit.titre ? "titre" : sit.victoire ? "victoire" : "defaite";
    dmDe(cle, fin, sit, J.mEntre(r, J.MI.dm[k][0], J.MI.dm[k][1]), J.MI.cachees[k], r);
  }
  for (let d = J.addDays(jour0, -1); d <= jour0; d = J.addDays(d, 1)) {
    const cle = "dm|j|" + d, midi = J.mMin(d, "12:00");
    if (E.dm[cle] || midi > maint) continue;
    E.dm[cle] = d;
    if (midi + 720 <= dep) continue;
    const r = J.rnd(cle);
    dmDe(cle, J.mMin(d, "09:00") + J.mEntre(r, 0, 600), { calme: true }, J.mEntre(r, J.MI.dm.jour[0], J.MI.dm.jour[1]), J.MI.cachees.jour, r);
  }

  // B8 — il répond à un fan : la réponse du fan, la capture, parfois elle tourne, rarement un média
  const parConv = {};
  for (const x of car.filter(x => x.type === "msgs" && x.app === "ig" && String(x.conv || "").startsWith("ig_u_") && x.date)) (parConv[x.conv] = parConv[x.conv] || []).push(x);
  for (const [conv, ms] of Object.entries(parConv)) {
    for (const msg of ms) {
      const t0 = quandDe(msg);
      if (t0 == null || t0 > maint || E.rep[msg.id]) continue;
      E.rep[msg.id] = msg.date;
      const deja = E.rep["c|" + conv] || 0;
      if (deja >= 3) continue;
      E.rep["c|" + conv] = deja + 1;
      const info = E.conv[conv] || {}, lang = info.lang || J.mLangueTexte(msg.texte), pseudo = conv.slice(5);
      const r = J.rnd("rep|" + msg.id), ex = new Set();
      const nb = deja ? 1 : J.mEntre(r, 1, 3);
      let t = t0 + J.mEntre(r, 2, 15);
      for (let i = 0; i < nb; i++) {
        const c = phrase("dm_merci", lang, {}, r, ex);
        if (!c) break;
        W.elements.push({ type: "msgs", id: "monde-mr-" + J.sha256(msg.id + "|" + i).slice(0, 16), conv, app: "ig", de: pseudo, texte: J.mVariantes(c.txt, r), ...J.mSplit(t) });
        t += J.mEntre(r, 0, 2);
      }
      if (deja) continue;
      // la capture : sur X environ 4 fois sur 10 ; elle tourne 3 fois sur 4 quand elle y est ; un média, rarement
      if (r.random() >= J.MI.capture.x) { W.resume.push(`@${pseudo} a reçu ta réponse en DM : il t'a répondu et a mis la capture en story`); continue; }
      const tourne = r.random() < J.MI.capture.tourne, cX = phrase("cap_x", lang, {}, r, ex);
      if (!cX) continue;
      const lk = tourne ? J.mEntre(r, 4000, 90000) : J.mEntre(r, 40, 900), quand = t + J.mEntre(r, 3, 25);
      const reps = [];
      const nr = tourne ? J.mEntre(r, 6, 12) : J.mEntre(r, 1, 4);
      for (let i = 0; i < nr; i++) {
        const lr = r.random() < 0.6 ? lang : "en", c = phrase("cap_rep", lr, {}, r, ex);
        if (c) reps.push([J.mPseudo(lr, r, B, pris), J.mVariantes(c.txt, r), Math.round(lk * (0.002 + r.random() * 0.03)), 0]);
      }
      W.posts.push({ id: "cap-" + J.sha256(msg.id).slice(0, 14), plateforme: "x", quand: J.mQuand(quand), compte: pseudo.slice(0, 15), nom: pseudo, verifie: false, sujet: "tennis", type: "reaction",
        texte: J.mVariantes(cX.txt, r) + " 📸", media: null, image: null, stats: { lk, rt: Math.round(lk * 0.15), rep: Math.round(lk * 0.05), vues: Math.round(lk * (tourne ? 40 : 25)) }, reponses: reps, tags: ["capture", "monde:" + conv] });
      let suite = tourne ? ` (elle tourne : ${lk.toLocaleString("fr-FR")} likes)` : "";
      const notable = String(msg.texte || "").length > 60;
      if (tourne && r.random() < J.MI.capture.media * (notable ? 2 : 0.5)) {
        const lm = r.choice(["en", "fr", "es", "it"]), cm = phrase("cap_media", lm, {}, r, ex), med = ((B.comptes || {}).media || {})[lm] || [];
        if (cm && med.length) {
          const mc = r.choice(med);
          W.posts.push({ id: "capm-" + J.sha256(msg.id).slice(0, 14), plateforme: "x", quand: J.mQuand(quand + J.mEntre(r, 90, 300)), compte: mc.compte, nom: mc.nom, verifie: !!mc.verifie, sujet: "tennis", type: "actu",
            texte: J.mVariantes(cm.txt, r), media: null, image: null, stats: J.mStats(mc.taille, { tier: "g" }, "x", r, "media"), reponses: [], tags: ["capture-media"] });
          suite += ", reprise par " + mc.nom;
        }
      }
      W.resume.push(`@${pseudo} a reçu ta réponse en DM : il t'a répondu et a posté la capture sur X${suite}`);
    }
  }

  // B8 — le compte X anonyme : l'écho d'un petit compte (parfois une réponse)
  for (const tw of car.filter(x => x.type === "tweets" && x.date)) {
    const t0 = quandDe(tw);
    if (t0 == null || t0 > maint || E.tw[tw.id]) continue;
    E.tw[tw.id] = tw.date;
    if (t0 < dep - 60) continue;
    const r = J.rnd("bastos|" + tw.id);
    if (r.random() >= J.MI.bastos) continue;
    const lang = J.mLangueTexte(tw.texte), c = phrase("bastos_rep", lang, {}, r, null);
    if (!c) continue;
    const pseudo = J.mPseudo(lang, r, B, pris);
    W.elements.push({ type: "monde", id: "monde-b-" + J.sha256(tw.id).slice(0, 16), plateforme: "x", compte: pseudo, nom: pseudo, texte: J.mVariantes(c.txt, r), reponse_a: "me|" + tw.id, stats: { lk: J.mEntre(r, 0, 3) }, ...J.mSplit(t0 + J.mEntre(r, 3, 90)) });
  }

  if (nCom) W.resume.push(`${nCom} ${nCom > 1 ? "commentaires" : "commentaire"} sous tes posts Instagram`);
  if (nDm) W.resume.push(`${nDm} ${nDm > 1 ? "nouvelles demandes" : "nouvelle demande"} en DM Instagram (Invitations), à partir de ${J.mHm(dmMin)}`);
  // la mémoire : une semaine
  const lim = J.addDays(jour0, -8);
  for (const o of [E.ig, E.dm, E.tw]) for (const k of Object.keys(o)) if (String(o[k]) < lim) delete o[k];
  for (const k of Object.keys(E.rep)) if (!k.startsWith("c|") && String(E.rep[k]) < lim) delete E.rep[k];
  for (const k of Object.keys(E.conv)) if (String(E.conv[k].d || "") < lim) delete E.conv[k];
};
}
// --- 21-monde-autres.js ---
{
// TE4 2.1 — le monde qui réagit (B10) : les autres moments. L'ordre de jeu publié la veille (le compte du tournoi, et des fans
// quand le joueur joue tard) ; le classement du lundi (le compte du circuit : nouveau n°1, entrée dans le Top 10, grosse montée).
// Les phrases viennent de la banque (monde-banque-autres) ; rien sur le joueur quand rien ne change (pas de « rappel évident »).
const J = globalThis.__TE4J;

J.mAutres = function (ctx, B, E, N, W, maint) {
  const A = B.autres;
  if (!A) return;
  E.au = E.au || {};
  const dep = E.depuis != null ? E.depuis : maint, jour0 = J.mQuand(maint).slice(0, 10);
  const choisir = (liste, sit, v, r) => {
    const ok = (liste || []).filter(([c]) => J.mCond(J.mCondObj(c), sit));
    for (let i = 0; i < 4 && ok.length; i++) { const [, lang, t] = ok[r.randbelow(ok.length)]; const x = J.mRemplir(J.mVariantes(t, r), v); if (x) return { lang, x }; }
    return null;
  };
  const jours = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  // l'ordre de jeu de demain, publié la veille (à 14h, ou à l'heure écrite dans la fiche)
  for (const f of (ctx.fiches || []).filter(x => x.type === "odj" && x.data && x.data.date)) {
    const d = f.data, cle = "odj|" + f.id;
    if (E.au[cle]) continue;
    const pub = d.publie ? J.mMin(String(d.publie).slice(0, 10), String(d.publie).slice(11, 16) || "14:00") : J.mMin(J.addDays(d.date, -1), "14:00");
    if (pub == null || pub > maint) continue;
    E.au[cle] = jour0;
    if (pub <= dep) continue;
    const ms = []; for (const g of d.grille || d.site || []) { for (const m of g.matchs || []) ms.push(Object.assign({ court: g.court }, m)); if (g.nuit) ms.push(Object.assign({ court: g.court, nuit: true }, g.nuit)); }
    // jamais un « vainqueur de … » dans un post : le match dont on connaît les deux noms
    const connu = m => !/^(vainqueur|winner|gagnant)/i.test(String(m.a || "")) && !/^(vainqueur|winner|gagnant)/i.test(String(m.b || ""));
    const lucasM = ms.find(m => (m.a === N.lucas || m.b === N.lucas) && connu(m)), vedette = lucasM || ms.find(m => (m.vedette || m.nuit) && connu(m)) || ms.find(connu) || null;
    const nomT = String(f.titre || d.tournoi || ""), T = Object.entries(B.tournois || {}).find(([k]) => J.mSlug(nomT + " " + (d.tournoi || "")).includes(k));
    const officiel = (((B.comptes || {}).officiel) || []).find(o => J.mSlug(nomT + " " + (d.tournoi || "")).includes(o.cle));
    if (!officiel || !vedette) continue;    // seulement les grands tournois qui ont leur compte (l'ordre de jeu de tous les tournois, ce serait trop)
    const heure = vedette.pasAvant || vedette.debutEstime || null, nuit = !!(vedette.nuit || (heure && heure >= "19:00"));
    const jd = new Date(d.date + "T12:00:00Z").getUTCDay(), r = J.rnd(cle);
    const v = { jourEn: jours[jd], court: vedette.court || "", heure, A: vedette.a, B: vedette.b, An: J.mCourt(vedette.a, "", B), Bn: J.mCourt(vedette.b, "", B),
      tag: (T && T[1].tag) || "", tournoi: nomT, L: N.lucas, Ln: N.lucas ? J.mCourt(N.lucas, "", B) : null };
    const sit = { lucas: !!lucasM, nuit, vedette: !!vedette };
    const o = choisir(A.odjOfficiel, sit, v, r);
    if (o) W.posts.push({ id: "odj-" + J.sha256(cle).slice(0, 14), plateforme: "x", quand: J.mQuand(pub + J.mEntre(r, 0, 20)), compte: officiel.x.compte, nom: officiel.x.nom, verifie: true,
      sujet: "tennis", type: "actu", texte: o.x, media: null, image: null, stats: J.mStats(5, { tier: lucasM ? "E" : "g" }, "x", r, "officiel"), reponses: [], tags: ["odj"] });
    if (lucasM && r.random() < 0.8) {
      const fz = choisir(A.odjFans, sit, v, r);
      if (fz) { const fc = J.mFanCompte(N.lucas, "", fz.lang, B, 7); W.posts.push({ id: "odjf-" + J.sha256(cle).slice(0, 14), plateforme: "x", quand: J.mQuand(pub + J.mEntre(r, 15, 120)), compte: fc.compte, nom: fc.nom, verifie: false,
        sujet: "tennis", type: "reaction", texte: fz.x, media: null, image: null, stats: J.mStats(2, { tier: "o" }, "x", r, "fan_v"), reponses: [], tags: ["odj"] }); }
    }
  }
  // le classement du lundi (ATP importé du jeu, WTA du serveur) : le compte du circuit, un compte de stats
  const parC = {};
  for (const x of ctx.classements || []) ((parC[x.circuit] = parC[x.circuit] || {})[x.date] = parC[x.circuit][x.date] || []).push(x);
  for (const [circ, dates] of Object.entries(parC)) {
    const ds = Object.keys(dates).sort();
    if (ds.length < 2) continue;
    const [d0, d1] = ds.slice(-2), cle = "cl|" + circ + "|" + d1, quand0 = J.mMin(d1, "09:30");
    if (E.au[cle] || quand0 > maint) continue;
    E.au[cle] = jour0;
    if (quand0 <= dep) continue;
    const avant = {}; for (const x of dates[d0]) avant[x.nom] = x.rang;
    const now = dates[d1].sort((a, b) => a.rang - b.rang), n1 = now[0];
    const nouveauN1 = n1 && avant[n1.nom] !== 1;
    // la plus grosse montée dans le Top 20 (venue d'ailleurs : au moins 21e la semaine d'avant)
    let mont = null, gain = 0;
    for (const x of now) { const a = avant[x.nom] || 21; if (a - x.rang > gain && a - x.rang >= 3) { gain = a - x.rang; mont = x; } }
    const entree = mont && mont.rang <= 10 && (avant[mont.nom] || 99) > 10;
    const sit = { nouveau_n1: nouveauN1, top10_entree: !!entree, montee: !!mont, atp: circ === "ATP", wta: circ === "WTA" };
    const top5 = now.slice(0, 5).map(x => x.rang + ". " + x.nom + (avant[x.nom] && avant[x.nom] !== x.rang ? (avant[x.nom] > x.rang ? " ⬆️" : " ⬇️") : "")).join("\n");
    const v = { n1: n1 && n1.nom, n1n: n1 && J.mCourt(n1.nom, "", B), top5, mont: mont && mont.nom, montn: mont && J.mCourt(mont.nom, "", B), rang: mont && mont.rang, gain,
      nouveau: nouveauN1 ? n1.nom : null, nouveaun: nouveauN1 ? J.mCourt(n1.nom, "", B) : null };
    const r = J.rnd(cle), cpt = ((B.comptes || {}).circuit || {})[circ];
    // rien à dire (personne ne bouge, le même n°1) : le Top 5 une fois sur trois seulement
    if (!sit.nouveau_n1 && !sit.montee && r.random() > 0.33) continue;
    const o = choisir(A.classement, sit, v, r);
    if (o && cpt && cpt.x) W.posts.push({ id: "cl-" + J.sha256(cle).slice(0, 14), plateforme: "x", quand: J.mQuand(quand0 + J.mEntre(r, 0, 40)), compte: cpt.x.compte, nom: cpt.x.nom, verifie: true,
      sujet: "tennis", type: "actu", texte: o.x, media: null, image: null, stats: J.mStats(5, { tier: "g" }, "x", r, "circuit"), reponses: [], tags: ["classement"] });
    if (sit.montee || sit.nouveau_n1) {
      const st = choisir(A.classementStats, sit, v, r), sc = st && (((B.comptes || {}).stats || {})[st.lang] || [])[0];
      if (st && sc) W.posts.push({ id: "cls-" + J.sha256(cle).slice(0, 14), plateforme: "x", quand: J.mQuand(quand0 + J.mEntre(r, 30, 180)), compte: sc.compte, nom: sc.nom, verifie: false,
        sujet: "tennis", type: "stat", texte: st.x, media: null, image: null, stats: J.mStats(sc.taille, { tier: "o" }, "x", r, "stats"), reponses: [], tags: ["classement"] });
    }
    if (sit.nouveau_n1) W.resume.push(`classement ${circ} du ${d1} : nouveau n°1, ${n1.nom}`);
  }
  for (const k of Object.keys(E.au)) if (E.au[k] < J.addDays(jour0, -10)) delete E.au[k];
};
}
// --- 22-tableau.js ---
{
// TE4 1.1 (11 déc. 2026) — l'outil tableau : le tableau et les scores d'un tournoi, pour le narrateur.
// Le 6 juin, après la finale, il n'a pas pu retrouver deux scores WTA de la semaine (aucun outil ne donnait un jour passé).
// WTA : le tableau du serveur, remis d'aplomb avec les résultats écrits à part ; ATP : les matchs du jeu versés dans la base.
const J = globalThis.__TE4J;

J.dateCourte = d => { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d || ""))) return ""; const x = new Date(d + "T12:00:00Z"); return `${x.getUTCDate() === 1 ? "1er" : x.getUTCDate()} ${J.MOIS[x.getUTCMonth()]}`; };
// un tableau en texte : tour par tour, qui bat qui, le score et le jour ; ce qui reste à jouer ; le parcours d'une joueuse ou d'un joueur
J.texteTableau = function (tab, opts) {
  const o = opts || {}, tours = J.toursDe(tab.taille), L = [], suivi = o.joueur ? J.slug(o.joueur) : null;
  const nomT = t => J.tourBase(tab.taille, t), depuis = o.tour ? Math.max(0, tours.findIndex(t => t === o.tour || nomT(t) === o.tour)) : Math.max(0, tours.length - 4);
  const parcours = [];
  tours.forEach((t, k) => {
    const ms = J.joueursDuTour(tab, t);
    for (const m of ms) {
      const avec = suivi && [m.a, m.b].some(n => n && J.slug(n).includes(suivi));
      if (!m.a && !m.b && /^à déterminer/.test(String(m.aLabel)) && /^à déterminer/.test(String(m.bLabel))) continue;
      const ligne = m.res && m.res.vainqueur
        ? `${m.res.vainqueur} bat ${m.res.vainqueur === m.a ? m.b : m.a} ${m.res.score || ""}${m.res.date ? " (" + J.dateCourte(m.res.date) + ")" : ""}`.replace(/\s+\(/, " (")
        : `${m.aLabel} – ${m.bLabel} : à jouer`;
      if (avec) { parcours.push(`${nomT(t)} : ${ligne}`); if (o.deroule && m.res && m.res.vainqueur && (!o.tour || t === o.tour || nomT(t) === o.tour)) { const d = J.texteDeroule(m.a, m.b, m.res.vainqueur, m.res.score); if (d) parcours.push(d.split("\n").map(x => "    " + x).join("\n")); } }
      if (k >= depuis) (L[k] = L[k] || []).push(ligne);
    }
  });
  const out = [];
  tours.forEach((t, k) => { if (L[k] && L[k].length) out.push(`${nomT(t)} :`, ...L[k].map(x => "- " + x)); });
  const fin = J.joueursDuTour(tab, "F")[0];
  if (fin && fin.res && fin.res.vainqueur) out.unshift(`Vainqueur : ${fin.res.vainqueur}.`);
  if (parcours.length) out.push("", `Le parcours de ${o.joueur} :`, ...parcours.map(x => "- " + x));
  return out.join("\n");
};
// les matchs d'un tournoi de la base, tour par tour (du dernier au premier), quand on ne connaît pas leur place dans le tableau
J.ORDRE_TOURS_BASE = ["F", "SF", "QF", "8e", "R4", "T4", "R3", "T3", "R2", "T2", "R1", "T1", "Q3", "Q2", "Q1"];
J.texteListe = function (ms, o) {
  const suivi = o && o.joueur ? J.slug(o.joueur) : null, par = {};
  for (const m of ms) (par[m.tour || "?"] = par[m.tour || "?"] || []).push(m);
  const tours = Object.keys(par).sort((x, y) => (J.ORDRE_TOURS_BASE.indexOf(x) + 99) % 99 - (J.ORDRE_TOURS_BASE.indexOf(y) + 99) % 99);
  const lig = m => m.vainqueur ? `${m.vainqueur} bat ${m.vainqueur === m.joueur_a ? m.joueur_b : m.joueur_a} ${m.score || ""}${m.date ? " (" + J.dateCourte(m.date) + ")" : ""}`.replace(/\s+\(/, " (") : `${m.joueur_a} – ${m.joueur_b} : à jouer`;
  const out = [], fin = (par.F || []).find(m => m.vainqueur);
  if (fin) out.push(`Vainqueur : ${fin.vainqueur}.`);
  for (const t of tours.slice(0, o && o.tour ? Math.max(1, tours.indexOf(o.tour) + 1) : 4)) out.push(`${t} :`, ...par[t].map(m => "- " + lig(m)));
  if (suivi) {
    const p = ms.filter(m => [m.joueur_a, m.joueur_b].some(n => n && J.slug(n).includes(suivi)));
    if (p.length) out.push("", `Le parcours de ${o.joueur} :`, ...p.flatMap(m => {
      const d = o.deroule && m.vainqueur && (!o.tour || m.tour === o.tour) ? J.texteDeroule(m.joueur_a, m.joueur_b, m.vainqueur, m.score) : null;
      return [`- ${m.tour} : ${lig(m)}`].concat(d ? [d.split("\n").map(x => "    " + x).join("\n")] : []);
    }));
  }
  return out.join("\n");
};
J.outilTableau = async function (code, args, rpc) {
  const cherche = String(args.tournoi || "").trim();
  if (!cherche) throw new Error("tournoi obligatoire (son nom ou sa ville, comme dans le CALENDRIER)");
  const L0 = await rpc("gpt_tableau", { code, annee: +args.annee || null, ids: null });
  const s = J.slug(cherche), circ = args.circuit === "ATP" || args.circuit === "WTA" ? args.circuit : null;
  const ok = (...xs) => xs.some(x => { const y = J.slug(x || ""); return y && (y === s || y.includes(s) || s.includes(y)); });
  const cal = (L0.calendrier || []).filter(c => (!circ || c.circuit === circ) && ok(c.titre, J.villeTournoi(c)));
  const bases = (L0.tournois || []).filter(t => (!circ || t.circuit === circ) && ok(t.nom));
  if (!cal.length && !bases.length) return { texte: `Aucun tournoi « ${cherche} » en ${L0.annee} (ni dans le calendrier, ni dans la base). Écris-le comme dans le CALENDRIER, ou donne l'année.` };
  const D = await rpc("gpt_tableau", { code, annee: L0.annee, ids: cal.map(c => c.id).concat(bases.map(t => t.id)) });
  const RT = J.resultatsParTournoi(D), blocs = [];
  for (const circuit of ["ATP", "WTA"]) {
    if (circ && circ !== circuit) continue;
    const c = cal.find(x => x.circuit === circuit), f = c && (D.tableaux || []).find(x => x.id === "tableau-" + c.id);
    let tab = null, titre = c ? c.titre : null;
    if (f && f.data && f.data.slots) { tab = f.data; J.reconcilierTableau(tab, RT[c.id] || []); titre = tab.titre || titre; }
    else {
      const b = (D.tournois || []).find(t => t.circuit === circuit && (!c || J.tournoiBase(c, [t])));
      if (b) {
        const ms = (D.matchs || []).filter(m => m.tournoi_id === b.id), taille = b.taille || J.tailleTableau(ms.filter(m => /^(T1|R1)$/.test(m.tour)).length * 2 || 32);
        if (ms.length) {
          tab = J.tableauDepuisBase(taille >= 96 ? 128 : taille > 32 ? 64 : 32, ms, (b.infos || {}).tableau || null); titre = b.nom;
          // un tournoi d'avant (le chat Stats, les captures) n'a pas toujours les places du tableau : alors la liste des matchs, tour par tour
          const places = Object.values(tab.resultats).filter(r => r && !r.bye).length;
          if (places < ms.filter(m => m.vainqueur).length * 0.8) { blocs.push(`${titre} ${L0.annee} — ${circuit === "WTA" ? "simple dames" : "simple messieurs"}\n${J.texteListe(ms, args)}`); continue; }
        }
      }
    }
    if (!tab) continue;
    blocs.push(`${titre} ${L0.annee} — ${circuit === "WTA" ? "simple dames" : "simple messieurs"}\n${J.texteTableau(tab, { tour: args.tour, joueur: args.joueur, deroule: !!args.deroule })}`);
  }
  if (!blocs.length) return { texte: `« ${cherche} » ${L0.annee} : aucun tableau ni résultat dans la base pour l'instant.` };
  return { texte: blocs.join("\n\n") + "\n\nCe sont les résultats officiels de la partie (base). Un score qui manque ne s'invente pas : dis-le en hors-jeu." + (args.deroule ? " Le déroulé est celui de la partie (toujours le même) : les jeux et les breaks sont fixés, les points se racontent." : "") };
};
}
// --- 23-lire.js ---
{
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
}
// --- 24-deroule.js ---
{
// TE4 1.1 (11 déc. 2026) — le déroulé d'un match dont on ne connaît que le score (l'ATP vient du jeu : seulement le score).
// Avant, le narrateur n'avait le droit de rien inventer (Alcaraz – Fritz, 12-10 au super jeu décisif : on ne savait rien).
// Le serveur tire un déroulé qui colle toujours au score : qui sert, les breaks, qui a servi pour le set et s'est fait reprendre,
// les jeux décisifs, une remontée ; toujours le même pour un match (le tirage part des deux noms et du score).
const J = globalThis.__TE4J;

J.hNum = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h / 4294967296; };
J.rngDeroule = seed => { let t = Math.floor(J.hNum(seed) * 4294967296) >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
// « 7/6(2) 3/6 6/4 », « 6-4, 7-6(8) » : [[jeux du vainqueur, jeux de l'autre, points du perdant du jeu décisif ou null], …] (vu du vainqueur)
J.setsDuScore = function (score) {
  const out = [];
  for (const t of String(score || "").split(/[\s,;]+/)) {
    // « 7-6(5) » (les points du perdant du jeu décisif) ou « 7-6(12-10) » (les deux)
    const z = t.match(/^(\d{1,2})[-/](\d{1,2})(?:\((\d{1,2})(?:-(\d{1,2}))?\))?$/);
    if (!z) { if (t && !/^(ret\.?|ab\.?|abandon|w\.?o\.?|forfait)$/i.test(t)) return null; continue; }
    out.push([+z[1], +z[2], z[3] == null ? null : z[4] != null ? Math.min(+z[3], +z[4]) : +z[3]]);
  }
  return out.length ? out : null;
};
// un set de x jeux à y pour W (W le gagne), le service qui commence ("W" ou "L") : une suite réaliste de jeux (peu de breaks)
J.setRealiste = function (x, y, premier, rnd) {
  const n = x + y - (x === 7 && y === 6 ? 1 : 0), serveurs = [];
  for (let g = 0; g < n; g++) serveurs.push(g % 2 === 0 ? premier : premier === "W" ? "L" : "W");
  const Ws = serveurs.filter(s => s === "W").length, Ls = n - Ws, cibleW = x === 7 && y === 6 ? 6 : x;
  const fini = (w, l) => (w >= 6 && w - l >= 2) || (l >= 6 && l - w >= 2) || w === 7 || l === 7;
  for (let essai = 0; essai < 300; essai++) {
    const u = rnd(), bL = u < 0.6 ? 0 : u < 0.9 ? 1 : 2, bW = bL + cibleW - Ws;
    if (bW < 0 || bW > Ls || bL > Ws) continue;
    const idxW = serveurs.map((s, i) => s === "L" ? i : -1).filter(i => i >= 0), idxL = serveurs.map((s, i) => s === "W" ? i : -1).filter(i => i >= 0);
    const tire = (l, k) => { const c = l.slice(); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return new Set(c.slice(0, k)); };
    const brW = tire(idxW, bW), brL = tire(idxL, bL);
    const seq = serveurs.map((s, i) => s === "W" ? (brL.has(i) ? "L" : "W") : (brW.has(i) ? "W" : "L"));
    let w = 0, l = 0, ok = true;
    for (let i = 0; i < seq.length; i++) { seq[i] === "W" ? w++ : l++; if (i < seq.length - 1 && fini(w, l)) { ok = false; break; } }
    if (!ok) continue;
    if (x === 7 && y === 6 ? !(w === 6 && l === 6) : !(w === x && l === y && seq[seq.length - 1] === "W")) continue;
    return seq.map((r, i) => [r, serveurs[i]]);
  }
  return null;
};
// le déroulé : [{ jeux: [[gagnant, serveur], …], tb: [points du gagnant, du perdant] | null, gagnant }, …] avec les vrais noms
J.derouleScore = function (a, b, vainqueur, score) {
  const sets = J.setsDuScore(score); if (!sets) return null;
  const V = J.slug(vainqueur) === J.slug(b) ? b : a, P = V === a ? b : a;
  const rnd = J.rngDeroule([J.slug(a), J.slug(b)].sort().join("|") + "|" + score);
  let premier = rnd() < 0.5 ? V : P;
  const out = [];
  for (const [g, p, tbp] of sets) {
    const W = g > p ? V : P, L = W === V ? P : V, x = Math.max(g, p), y = Math.min(g, p);
    const super_ = x >= 10 && y >= 8 && x - y === 2 && sets.length >= 2;   // un super jeu décisif écrit comme un set (« 12-10 »)
    if (super_) { out.push({ jeux: [], tb: [x, y], gagnant: W, superTb: true }); continue; }
    const premierSet = premier, seq = J.setRealiste(x, y, premier === W ? "W" : "L", rnd); if (!seq) return null;
    const jeux = seq.map(([r, s]) => [r === "W" ? W : L, s === "W" ? W : L]);
    // le jeu décisif du dernier set possible se joue en 10 points (comme les Grands Chelems depuis 2022) : on le voit au score
    const dixPts = tbp != null && tbp >= 8 && out.length === sets.length - 1;
    const tb = x === 7 && y === 6 ? [tbp != null ? Math.max(dixPts ? 10 : 7, tbp + 2) : 7, tbp != null ? tbp : Math.floor(rnd() * 6)] : null;
    out.push({ jeux, tb, gagnant: W, dixPts });
    // le set suivant commence avec celui qui n'a pas servi le dernier jeu (après un jeu décisif, celui qui ne l'a pas commencé :
    // le jeu décisif est le 13e jeu, servi par celui qui a commencé le set)
    const dernier = tb ? premierSet : jeux[jeux.length - 1][1];
    premier = dernier === V ? P : V;
  }
  return out;
};
// en texte, pour le narrateur : set par set, les breaks (au score où ils tombent), qui a servi pour le set et s'est fait reprendre,
// les jeux décisifs, et ce que le match raconte (une remontée, des balles de match des deux côtés)
J.texteDeroule = function (a, b, vainqueur, score, opts) {
  const D = J.derouleScore(a, b, vainqueur, score); if (!D) return null;
  const court = n => String(n).split(" ").slice(-1)[0], L = [], o = opts || {};
  let sa = 0, sb = 0, mene = [];
  D.forEach((s, k) => {
    if (s.superTb) { L.push(`Set ${k + 1} : super jeu décisif ${s.tb[0]}-${s.tb[1]} pour ${court(s.gagnant)}${s.tb[0] > 10 ? ` (au-delà de 10 : des balles de match des deux côtés)` : ""}.`); (s.gagnant === a ? sa++ : sb++); return; }
    let x = 0, y = 0; const br = [], servi = [];
    for (const [g, sv] of s.jeux) {
      const avant = [x, y];
      g === a ? x++ : y++;
      if (g !== sv) br.push(`${court(g)} (${g === a ? x : y}-${g === a ? y : x})`);
      const js = sv === a ? avant[0] : avant[1], jo = sv === a ? avant[1] : avant[0];
      if (js >= 5 && js > jo && g !== sv) servi.push(`${court(sv)} sert pour ${k === D.length - 1 ? "le match" : "le set"} à ${js}-${jo} et se fait reprendre`);
    }
    const fin = s.tb ? `7-6 pour ${court(s.gagnant)} (jeu décisif ${s.tb[0]}-${s.tb[1]})` : `${Math.max(x, y)}-${Math.min(x, y)} pour ${court(s.gagnant)}`;
    const dernier = k === D.length - 1, serre = s.tb && s.tb[1] >= (s.dixPts ? 9 : 6);
    L.push(`Set ${k + 1} (${fin}) : ${br.length ? "breaks : " + br.join(", ") : "aucun break"}${servi.length ? " ; " + servi.join(" ; ") : ""}${serre ? (dernier ? " ; des balles de match des deux côtés dans le jeu décisif" : " ; des balles de set des deux côtés dans le jeu décisif") : ""}.`);
    s.gagnant === a ? sa++ : sb++;
    mene.push([sa, sb]);
  });
  const V = J.slug(vainqueur) === J.slug(b) ? b : a, P = V === a ? b : a, mV = V === a ? 0 : 1;
  const remonte = mene.some(m => m[1 - mV] - m[mV] >= 2), longue = D.length >= 4 && D.every(s => s.tb || s.superTb || Math.abs(s.jeux.filter(j => j[0] === a).length - s.jeux.filter(j => j[0] === b).length) <= 2);
  const recap = [];
  const egalise = D.length === 5 && mene.length >= 4 && mene[1][1 - mV] === 2 && mene[1][mV] === 0 && mene[3][0] === 2 && mene[3][1] === 2;
  if (remonte) recap.push(`${court(V)} revient de deux sets à rien`);
  else if (egalise) recap.push(`${court(P)} revient de deux sets à rien et arrache un cinquième set`);
  else if (mene.some(m => m[1 - mV] - m[mV] >= 1) && D.length >= 3) recap.push(`${court(V)} a été mené dans le match`);
  if (longue) recap.push("un match serré de bout en bout");
  return (o.titre ? o.titre + "\n" : "") + "(Entre parenthèses, le score du set juste après le break, vu de celui qui breake.)\n" + L.join("\n") + (recap.length ? "\nCe que le match raconte : " + recap.join(" ; ") + "." : "");
};
}
// --- 25-chat.js ---
{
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
}
// --- 26-declas.js ---
{
// TE4 1.1 (11 déc. 2026) — les déclas : qui parle, où, de quoi. Le serveur décide ; le narrateur écrit les mots.
// La semaine de Roland-Garros : des joueurs « en conférence » alors qu'éliminés depuis longtemps (des posts écrits à l'avance),
// et rien après la demie de l'adversaire du joueur. Maintenant chaque décla a un lieu qui colle au calendrier :
// en tournoi (conférence de presse, zone mixte, interview sur le court, media day, discours de remise du trophée, table ronde)
// seulement là où il joue, le jour où il joue ; hors tournoi (entretien, émission de télé, réseau social, live, communiqué,
// vidéo YouTube, réponse spontanée, évènement d'un sponsor) pour ceux qui ne jouent pas ou plus.
const J = globalThis.__TE4J;

J.LIEUX_HORS = [["un entretien avec un journal", 25], ["un post sur ses réseaux", 25], ["une émission de télé ou un podcast", 12], ["un live (Twitch, Instagram)", 7],
  ["un communiqué", 4], ["une vidéo YouTube", 7], ["une réponse spontanée à un journaliste croisé", 12], ["un évènement d'un sponsor", 8]];
J.SUJETS_SAISON = m => m <= 1 ? ["la préparation de l'Open d'Australie", "ses objectifs de l'année"] : m <= 3 ? ["la tournée américaine sur dur", "le calendrier trop chargé"]
  : m <= 5 ? ["la terre battue", "Roland-Garros qui arrive ou qui vient de finir"] : m <= 7 ? ["le gazon et Wimbledon", "la saison sur herbe trop courte"]
  : m <= 9 ? ["l'US Open et les sessions de nuit", "la fatigue de fin d'été"] : ["la fin de saison et les Finals", "les exhibitions de l'hiver"];
J.SUJETS_DEBATS = ["l'argent des Grands Chelems et ce que touchent les joueurs", "les sessions de nuit qui finissent trop tard", "l'arbitrage électronique", "le calendrier trop chargé",
  "les balles qui changent d'un tournoi à l'autre", "la place des jeunes", "les courts tous pareils (moins de variété)", "les tournois en Arabie saoudite"];
J.estGrosTournoi = cat => /grand chelem|1000|masters|finals/i.test(String(cat || ""));

J.declasDuJour = function (C) {
  const N = C.noms || {}, date = C.date, r = J.rnd("declas|" + date), out = [], parle = new Set();
  const persos = J.persosParCle ? J.persosParCle(C.persos || [], true) : () => null;
  const rang = {}; for (const l of (C.classementATP || []).concat(C.classementWTA || [])) rang[l.nom] = l.rang;
  const ton = n => { const p = persos(n); return p ? " (son ton : sa fiche de personnalité)" : " (pas de fiche : son image publique seulement)"; };
  const court = n => String(n).split(" ").slice(-1)[0];
  // 1. après les matchs d'hier qui comptent : le perdant et le gagnant en conférence de presse, au tournoi, le soir du match
  // (un match qui ne compte que parce qu'une top 5 y joue, tôt dans un petit tournoi : seule elle parle, sauf si elle a perdu)
  const grand = m => { const gros = J.estGrosTournoi(m.categorie), gc = /grand chelem/i.test(String(m.categorie || ""));
    return (gc && ["QF", "SF", "F", "8e", "R4"].includes(m.tour)) || (gros && ["SF", "F"].includes(m.tour)) || m.tour === "F" || [m.a, m.b].some(n => n === N.joueur || n === N.partenaire); };
  const notables = (C.matchsHier || []).filter(m => grand(m) || [m.a, m.b].some(n => (rang[n] || 999) <= 5))
    .sort((x, y) => (grand(y) ? 1 : 0) - (grand(x) ? 1 : 0)).slice(0, 4);
  let n1 = 0;
  for (const m of notables) {
    const P = m.vainqueur === m.a ? m.b : m.a, V = m.vainqueur, seuleTop = !grand(m) && (rang[V] || 999) <= 5;
    for (const [qui, contre, gagne] of [[P, V, false], [V, P, true]]) {
      if (!qui || qui === N.joueur || parle.has(qui) || n1 >= 4) continue;   // le joueur, lui, parle dans le chat
      if (seuleTop && !gagne) continue;
      n1++;
      parle.add(qui);
      const contreLui = contre === N.joueur;
      const lieu = contreLui ? "sa conférence de presse d'après-match (des extraits qui tournent ; ce que le chat a déjà montré ne change pas)"
        : m.tour === "F" ? "le discours de la remise du trophée, puis la conférence de presse" : gagne ? "l'interview sur le court, puis la conférence de presse" : "la conférence de presse, le soir même";
      const sujets = (qui === N.partenaire ? ["son match", "la suite de sa saison"] : [contre === N.joueur ? `le niveau de ${court(N.joueur)}` : "son adversaire", gagne ? "la suite du tournoi" : "ce qui a manqué", "sa forme"]);
      out.push({ nom: qui, texte: `${qui} — ${lieu} (${m.tournoi || "son tournoi"}, ${m.tour}, hier : ${gagne ? "gagne" : "perd"} contre ${contre} ${m.score}) : ${sujets.join(", ")}${ton(qui)}.` });
    }
  }
  // 2. le media day d'un gros tournoi qui commence demain ou après-demain : les têtes d'affiche
  for (const c of (C.calendrier || []).filter(c => c.type === "tournoi" && J.estGrosTournoi((c.details || {}).categorie) && [1, 2].includes(J.joursEntre(date, c.date_debut)))) {
    const tetes = (c.circuit === "WTA" ? C.classementWTA : C.classementATP || []).filter(l => l.rang <= 8 && l.nom !== N.joueur && !parle.has(l.nom)).slice(0, 3);
    for (const l of tetes) { parle.add(l.nom); out.push({ nom: l.nom, texte: `${l.nom} — le media day de ${c.titre} (avant le tournoi) : ses ambitions, ${J.SUJETS_SAISON(+date.slice(5, 7))[0]}${ton(l.nom)}.` }); }
  }
  // 3. hors tournoi, une à trois personnes qui ne jouent pas aujourd'hui (jamais la même deux fois en dix jours),
  //    chacune à un endroit et sur un sujet différents ; après un titre du joueur, on parle surtout de lui (sa place dans le débat, son jeu)
  const recents = new Set((C.journees || []).filter(j => j.date >= J.addDays(date, -10)).flatMap(j => (j.declas || []).map(d => d.nom)));
  const joue = new Set((C.matchsHier || []).flatMap(m => [m.a, m.b]));
  for (const t of (C.odjDuJour || [])) for (const m of t.matchs || []) { joue.add(m.a); joue.add(m.b); }
  const titre = N.joueur && (C.matchsHier || []).concat(C.matchs || []).find(m => m.tour === "F" && m.vainqueur === N.joueur && m.date && m.date >= J.addDays(date, -3) && m.date < date);
  const cands = (C.persos || []).map(p => p.nom).filter(n => n && n !== N.joueur && n !== N.partenaire && !parle.has(n) && !recents.has(n) && !joue.has(n) && (rang[n] || 999) <= 60);
  const k = titre ? 1 + r.randbelow(3) : r.random() < 0.35 ? 0 : r.random() < 0.7 ? 1 : 2;
  const lieuxPris = new Set(), sujetsPris = new Set();
  const surLui = titre ? [`la finale de ${court(N.joueur)} (${titre.tournoi || "son titre"}) et sa place dans le débat : le meilleur du moment, ou plus ?`, `le jeu de ${court(N.joueur)} : son retour, ses passings, les coups qu'il invente`,
    `ce que le titre de ${court(N.joueur)} change pour les autres (la suite de la saison, le gazon)`] : [];
  for (let i = 0; i < k && cands.length; i++) {
    const n = cands.splice(r.randbelow(cands.length), 1)[0];
    let lieu = "", sujet = "";
    for (let e = 0; e < 8 && (!lieu || lieuxPris.has(lieu)); e++) lieu = J.tirerPoids ? J.tirerPoids(J.LIEUX_HORS.map(x => [x[0], x[1], x[0]]), r)[0] : J.LIEUX_HORS[i % J.LIEUX_HORS.length][0];
    for (let e = 0; e < 12 && (!sujet || sujetsPris.has(sujet)); e++) {
      const u = r.random();
      sujet = titre && (i === 0 || u < 0.5) ? r.choice(surLui) : u < 0.8 ? r.choice(J.SUJETS_DEBATS) : r.random() < 0.6 ? J.SUJETS_SAISON(+date.slice(5, 7))[r.randbelow(2)] : N.joueur && r.random() < 0.5 ? `le retour au sommet de ${court(N.joueur)}` : "sa propre saison";
    }
    lieuxPris.add(lieu); sujetsPris.add(sujet);
    out.push({ nom: n, texte: `${n} — ${lieu}, hors tournoi : ${sujet}${ton(n)}${N.joueur && sujet.includes(court(N.joueur)) ? ` ; sur lui : outil regles, « le jeu de ${N.joueur} »` : ""}.` });
  }
  return out;
};
}
// --- 27-sujets.js ---
{
// TE4 1.1 (11 déc. 2026) — les conversations hors tennis (l'outil « SujetConversations » voulu par l'utilisateur).
// Avec la team, presque tout tournait autour du tennis, et les conversations hors tennis étaient résumées en une ligne.
// Sa banque de 400 sujets (fiche sujets-banque) : chaque matin, le brief en propose trois, pour qui est là ; un sujet sorti
// ne revient pas avant que la banque soit épuisée. Les affinités (qui aime parler de quoi) viennent de la base, jamais d'ici.
const J = globalThis.__TE4J;

J.sujetsDuJour = function (C) {
  const B = C.sujetsBanque;
  if (!B || !Array.isArray(B.categories) || !B.categories.length) return [];
  const r = J.rnd("sujets|" + C.date), deja = new Set((C.journees || []).flatMap(j => j.sujets || []));
  const tous = B.categories.flatMap(c => (c.sujets || []).map(s => ({ id: c.n + "-" + s.n, cat: c.n, titreCat: c.titre, t: s.t })));
  let libres = tous.filter(s => !deja.has(s.id));
  if (libres.length < 6) libres = tous;   // la banque est épuisée : elle repart
  // les catégories que les gens présents aiment (affinités de la base) comptent double
  const presents = (C.presents || []).map(J.norm).filter(p => p.length > 1), aff = B.affinites || {}, poidsCat = {};
  for (const [qui, cats] of Object.entries(aff)) if (presents.some(p => p.includes(J.norm(qui)) || J.norm(qui).includes(p))) for (const c of cats) poidsCat[c] = (poidsCat[c] || 1) + 1;
  const out = [], cats = new Set();
  for (let essai = 0; essai < 60 && out.length < 3 && libres.length; essai++) {
    const w = libres.map(s => (poidsCat[s.cat] || 1) * (cats.has(s.cat) ? 0.05 : 1)), tot = w.reduce((a, b) => a + b, 0);
    let u = r.random() * tot, k = 0;
    for (; k < libres.length - 1; k++) if ((u -= w[k]) < 0) break;
    const s = libres.splice(k, 1)[0];
    if (cats.has(s.cat) && out.length < 2) continue;
    cats.add(s.cat); out.push(s);
  }
  return out;
};
J.texteSujets = function (S, C) {
  if (!S.length) return [];
  return ["", "SUJETS DE CONVERSATION HORS TENNIS (la banque de l'utilisateur ; pour qui est là aujourd'hui) :",
    ...S.map(s => `- ${s.t} (${s.titreCat.toLowerCase()})`),
    `  Une vraie conversation hors tennis aujourd'hui, deux au plus, jamais trois : jouée, pas résumée (des répliques, des avis qui s'opposent, des blagues, ça part ailleurs), n'importe où (repas, voiture, salle de soins, chambre). Lucas y participe : quand on lui demande son avis, arrête-toi pour qu'il réponde ; le small talk évident, écris-le comme il parle. ${(C && C.noms && C.noms.partenaireCourt) || "Sa compagne"}, en anglais ; les autres, chacun avec sa voix. Elle peut naître d'un de ces sujets ou d'autre chose.`];
};
}
// --- 28-technique.js ---
{
// TE4 1.1 (11 déc. 2026) — une technique secrète (fiche technique-<id>) : une jauge de maîtrise (0 à 100) par personne qui la connaît.
// L'effet dépend de la base de la personne dans ce domaine, « comme des coefficients » : 100 de maîtrise sur une base faible
// ne fait pas une championne ; sur une base solide, ça peut faire l'une des meilleures de l'histoire. La vitesse d'apprentissage
// dépend de chacun (une aptitude tirée une fois pour toutes, découverte au fil des séances). Le joueur, lui, est dans le récit :
// ses matchs se jouent dans le jeu, pas dans le moteur.
// Pour le retour : la maîtrise fait gagner des points en retour ; dans le moteur, le service adverse tient moins souvent.
const J = globalThis.__TE4J;

J.TECH_PALIERS = [[0, "elle ne l'a pas encore essayée"], [1, "elle découvre : le timing n'y est pas, ça marche par éclairs"], [20, "elle a compris le principe : ça marche à l'entraînement, pas encore sous pression"],
  [40, "ça tient en match sur les deuxièmes balles, pas encore sur les grosses premières"], [60, "solide : un vrai plus en match, sur la plupart des services"],
  [80, "très avancée : son retour change de dimension"], [95, "complète : naturelle, sans y penser"]];
J.techPalier = m => { let t = J.TECH_PALIERS[0][1]; for (const [s, x] of J.TECH_PALIERS) if (m >= s) t = x; return t; };
// l'aptitude (tirée une fois, d'après le nom) : vite comme lui, une ou deux séances, ou elle galère
J.TECH_APT = { rapide: { seance: 7, match: 2.5, compris: 1 }, normale: { seance: 4.5, match: 1.8, compris: 2 }, lente: { seance: 2, match: 1, compris: 5 } };
J.techAptitude = (id, nom) => { const x = J.rnd(`TE4-TECH|${id}|${nom}`).random(); return x < 0.35 ? "rapide" : x < 0.8 ? "normale" : "lente"; };
// ce que la maîtrise donne, en points de retour gagnés en plus (0,423 de base → +9 points à 100)
J.techDelta = (m, base) => Math.max(0, Math.min(100, m || 0)) / 100 * 0.75 * Math.max(0, (base || 0.4) - 0.30);
// le jeu de service : la probabilité de tenir son jeu à partir de celle de gagner un point, et l'inverse
J.holdDePoint = p => { const q = 1 - p; return Math.pow(p, 4) * (1 + 4 * q + 10 * q * q) + 20 * Math.pow(p * q, 3) * (p * p / (1 - 2 * p * q)); };
J.pointDeHold = h => { let lo = 0.2, hi = 0.95; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (J.holdDePoint(m) < h) lo = m; else hi = m; } return (lo + hi) / 2; };
J.holdMoins = (h, d) => d > 0 ? Math.max(0.05, J.holdDePoint(Math.max(0.2, J.pointDeHold(h) - d))) : h;
// pour le moteur : { nom : points de retour en plus } (jamais le joueur, qui joue ses matchs dans le jeu)
J.retoursDe = function (data) {
  const out = {};
  if (!data || data.domaine !== "retour") return out;
  for (const [nom, p] of Object.entries(data.personnes || {})) if (!p.recit && p.maitrise > 0) { const d = J.techDelta(p.maitrise, p.base) * (p.compris ? 1 : 0.5); if (d > 0) out[nom] = Math.round(d * 1000) / 1000; }
  return out;
};

// l'outil technique : lire (où en est chacun, ce qui se voit) ; noter (une séance, un essai, un match où elle s'en sert)
J.outilTechnique = async function (code, args, rpc) {
  const X = await rpc("gpt_technique_lire", { code });
  const fs = (X && X.fiches) || [];
  const f = fs.find(x => x.type === "technique" && (!args.id || x.id === args.id || x.id === "technique-" + args.id)) || fs.find(x => x.type === "technique");
  if (!f) return { texte: "Aucune technique secrète dans la base (la fiche n'est pas importée)." };
  const T = f.data || {}, P = T.personnes || (T.personnes = {}), jour = (X && X.jour) || null;
  for (const [nom, p] of Object.entries(P)) if (!p.recit && !p.aptitude) p.aptitude = J.techAptitude(f.id, nom);   // tirée une fois (même résultat à chaque fois)
  const trouve = n => { const k = J.norm(n || ""); return Object.keys(P).find(x => J.norm(x) === k || J.norm(x).includes(k) || k.includes(J.norm(x).split(" ").slice(-1)[0])); };
  const ligne = (nom, p) => p.recit ? `- ${nom} : ${J.techPalier(p.maitrise)} (son jeu à lui : dans le récit ; ses matchs se jouent dans le jeu).`
    : `- ${nom} : ${J.techPalier(p.maitrise)}${p.compris ? "" : " ; elle n'a pas encore « compris » le geste"}${p.aptitudeVue ? ` ; elle apprend ${({ rapide: "vite, comme lui", normale: "normalement : il lui faut quelques séances", lente: "lentement : elle galère, ça viendra" })[p.aptitude]}` : ""}.`;
  if (args.action === "noter") {
    const nom = trouve(args.qui);
    if (!nom) return { texte: `${args.qui || "Cette personne"} ne connaît pas la technique. Personne ne l'apprend sans qu'on la lui montre (et le joueur décide à qui).` };
    const p = P[nom];
    if (p.recit) { p.journal = (p.journal || []).concat([{ d: jour, quoi: args.quoi, note: String(args.note || "").slice(0, 200) }]).slice(-20); }
    else {
      const A = J.TECH_APT[p.aptitude] || J.TECH_APT.normale, q = { bonne: 1.3, moyenne: 1, mauvaise: 0.5 }[args.qualite || "moyenne"] || 1;
      const brut = args.quoi === "match" ? A.match : args.quoi === "essai" ? A.seance * 0.5 : A.seance;
      const duJour = (p.journal || []).filter(e => e.d === jour).reduce((s, e) => s + (e.gain || 0), 0);
      let gain = brut * q * (1 - (p.maitrise || 0) / 110);
      gain = Math.max(0, Math.min(gain, 12 - duJour));          // une journée ne fait pas tout
      p.seances = (p.seances || 0) + (args.quoi === "match" ? 0 : 1);
      if (!p.compris && (p.seances >= A.compris || (args.quoi === "match" && p.aptitude === "rapide"))) { p.compris = jour; gain += 3; }
      p.maitrise = Math.round(Math.min(100, (p.maitrise || 0) + gain) * 10) / 10;
      if ((p.seances || 0) >= 2) p.aptitudeVue = true;
      p.journal = (p.journal || []).concat([{ d: jour, quoi: args.quoi, qualite: args.qualite || "moyenne", gain: Math.round(gain * 10) / 10, note: String(args.note || "").slice(0, 200) }]).slice(-30);
    }
    await rpc("gpt_technique_ecrire", { code, fiche: { id: f.id, type: "technique", titre: f.titre || "Une technique secrète", data: T } });
    return { texte: [`Noté. ${ligne(nom, p).slice(2)}`, p.recit ? "" : "Ce qui se voit : " + J.techCeQuiSeVoit(p), "Jamais de chiffre ni de « jauge » dans le récit."].filter(Boolean).join("\n") };
  }
  const L = [`${T.nom || "La technique"} — ce que chacun en est (pour toi ; jamais de chiffre dans le récit) :`];
  for (const [nom, p] of Object.entries(P)) L.push(ligne(nom, p));
  for (const [nom, p] of Object.entries(P)) if (!p.recit) L.push(`  Ce qui se voit chez ${nom.split(" ")[0]} : ${J.techCeQuiSeVoit(p)}`);
  if (T.qui_sait) L.push(`Qui le sait : ${T.qui_sait}.`);
  L.push("Le moteur des matchs en tient compte (son retour gagne des points ; le service adverse tient moins souvent). Après une séance, un essai ou un match où elle s'en sert : technique, noter.");
  return { texte: L.join("\n") };
};
J.techCeQuiSeVoit = p => (p.maitrise || 0) < 20 ? "des retours mal synchronisés, quelques-uns parfaits ; elle doute, elle recommence, elle demande."
  : p.maitrise < 40 ? "à l'entraînement, des retours plus tôt et plus lourds ; en match, elle l'oublie quand ça serre."
  : p.maitrise < 60 ? "en match, plus de retours dans les pieds sur les deuxièmes balles ; les serveuses jouent plus près des lignes."
  : p.maitrise < 80 ? "des breaks qu'elle ne faisait pas ; les adversaires sentent la pression dès le retour, les commentateurs parlent de son retour."
  : "son retour devient une arme majeure : les statisticiens le remarquent, personne ne sait pourquoi.";
// une ligne pour le brief, le jour d'un match de la compagne ou le lendemain d'une note
J.techBrief = function (data, date, noms, joueAujourdhui) {
  if (!data || !data.personnes) return null;
  const P = data.personnes, nom = noms && noms.partenaire && Object.keys(P).find(n => J.norm(n) === J.norm(noms.partenaire));
  if (!nom) return null;
  const p = P[nom], recent = (p.journal || []).some(e => e.d && e.d >= J.addDays(date, -1) && e.d <= date);
  if (!joueAujourdhui && !recent) return null;
  return `${(data.nom || "La technique").toUpperCase()} : ${noms.partenaireCourt || nom} — ${J.techPalier(p.maitrise)}.${joueAujourdhui ? " Le moteur en tient compte dans son match d'aujourd'hui." : ""} Ce qui se voit : ${J.techCeQuiSeVoit(p)} Une séance, un essai ou un match où elle s'en sert : outil technique, noter. Personne d'autre ne le sait.`;
};
}
// --- 29-dossiers.js ---
{
// TE4 1.1 (11 déc. 2026) — un dossier public qui vit tout seul (fiche type dossier) : chaque matin, peut-être une suite.
// Le serveur choisit quoi, dans la liste de la fiche (des réactions publiques, jamais une accusation nouvelle) ; le narrateur
// l'écrit, l'apprend par quelqu'un, la télé, le téléphone. La pression est forte au début, puis retombe.
// Un tournant (une démission, un vote, une sanction) ne vient jamais d'ici : s'il mûrit, le narrateur le signale en hors-jeu.
const J = globalThis.__TE4J;

J.dossiersDuJour = function (C) {
  const out = [], date = C.date;
  for (const f of C.dossiers || []) {
    const D = f.data || {};
    if (!D.depuis || date <= D.depuis || (D.jusqua && date > D.jusqua) || !Array.isArray(D.etapes)) continue;
    const age = J.joursEntre(D.depuis, date), r = J.rnd(`dossier|${f.id}|${date}`);
    const p = age <= 3 ? 0.85 : age <= 10 ? 0.55 : age <= 25 ? 0.3 : 0.15;
    if (r.random() >= p) continue;
    const faits = new Set((C.journees || []).flatMap(j => (j.dossiers || []).filter(x => x.f === f.id).map(x => x.e)));
    const libres = D.etapes.filter(e => !faits.has(e.id) && age >= (e.apres || 0) && (!e.avant || age <= e.avant) && (!e.si || faits.has(e.si)));
    if (!libres.length) continue;
    const poids = libres.map(e => e.poids || 1), tot = poids.reduce((a, b) => a + b, 0);
    let u = r.random() * tot, e = libres[0];
    for (let i = 0; i < libres.length; i++) if ((u -= poids[i]) < 0) { e = libres[i]; break; }
    out.push({ f: f.id, e: e.id, texte: `${D.nom || f.titre} — ${e.texte}` });
  }
  return out;
};
J.texteDossiers = function (L, C) {
  if (!(C.dossierDuJour || []).length) return;
  L.push("", "UN DOSSIER QUI BOUGE (public ; on l'apprend par la presse, la télé, le téléphone, quelqu'un ; les mots sont à toi ; rien de nouveau n'est reproché à personne) :");
  for (const d of C.dossierDuJour) L.push("- " + d.texte);
  const regle = (C.dossiers || []).map(f => (f.data || {}).regle).filter(Boolean)[0];
  if (regle) L.push("  " + regle);
};
}
// --- 30-cote.js ---
{
// TE4 1.2 (12 déc. 2026) — la cote du joueur dans son pays (fiche type cote, jamais dans un import) et les débats qui le concernent.
// Deux chiffres cachés (0 à 100) : la sympathie (est-ce qu'on l'aime) et le respect (est-ce qu'on l'admire). Ils bougent lentement :
// ses titres et ses défaites (la base), les semaines de son équipe nationale sans lui (le calendrier), le temps, et les moments que
// le narrateur note (outil cote). Le seul chiffre public : le grand sondage de fin d'année (son rang), calculé surtout d'après la sympathie.
// Les débats : une banque (fiche type debats) ; un moment, un résultat ou le calendrier en lance un, qui dure quelques jours.
// Le pays, le nom du sondage, l'historique, les débats : tout vient de la base (fiche type cote-depart). Aucun nom ici.
const J = globalThis.__TE4J;

J.COTE = { id: "cote-france", plafondJour: 6, garde: 15, fondProba: 0.06, fondPause: 18, debatPause: 120, joursParPoint: 45 };
// les moments que le narrateur note : [sympathie min, max], [respect min, max], le débat qu'ils peuvent lancer, sa probabilité
J.COTE_MOMENTS = {
  punchline: { s: [-2, 1], r: [0, 2], debat: "punchline", p: 0.35, annonce: true, quoi: "une phrase forte qui fait le tour (en conférence, sur le court, en interview)" },
  humilite: { s: [1, 2], r: [0, 1], quoi: "un hommage sincère à un adversaire, un aveu, de l'autodérision" },
  geste: { s: [1, 3], r: [0, 0], quoi: "un geste pour des enfants, des fans, un club, une cause" },
  exploit: { s: [1, 3], r: [1, 3], debat: "exploit", p: 0.5, quoi: "un exploit qui n'est pas un titre (un record, un match historique)" },
  clash: { s: [-4, -1], r: [-1, 0], debat: "clash", p: 0.8, quoi: "un clash avec un joueur, un journaliste ou un consultant du pays" },
  federation: { s: [-1, 2], r: [0, 1], debat: "federation", p: 0.6, quoi: "une sortie publique sur la fédération" },
  "refus-equipe": { s: [-5, -2], r: [0, 0], debat: "maillot", p: 1, equipe: false, quoi: "il refuse l'équipe nationale (Coupe Davis, Jeux)" },
  "retour-equipe": { s: [3, 6], r: [1, 2], debat: "retour", p: 1, equipe: true, quoi: "il revient en équipe nationale" },
  "exhibition-argent": { s: [-4, -2], r: [-1, 0], debat: "argent", p: 0.9, quoi: "une exhibition pour un très gros cachet (Riyad et les autres)" },
  politique: { s: [-4, 4], r: [-1, 1], debat: "politique", p: 1, quoi: "il prend publiquement position (politique, société)" },
  polemique: { s: [-3, -1], r: [-1, 0], debat: "polemique", p: 0.7, quoi: "une polémique (un geste, une phrase mal prise, un comportement)" },
  "vie-privee": { s: [-1, 1], r: [0, 0], debat: "vie-privee", p: 0.4, quoi: "un moment de sa vie privée qui sort (une rumeur, une photo)" }
};
J.COTE_PALIERS_S = [[90, "adoré"], [80, "très aimé"], [70, "aimé, avec ses grincheux"], [60, "partagé"], [50, "clivant"], [0, "rejeté par une bonne partie du pays"]];
J.COTE_PALIERS_R = [[92, "une légende vivante"], [82, "admiré"], [72, "reconnu"], [62, "discuté"], [0, "contesté"]];
J.cotePalier = (v, P) => (P.find(p => v >= p[0]) || P[P.length - 1])[1];
J.coteBorne = v => Math.max(0, Math.min(100, Math.round(v)));
J.coteEntre = (r, [a, b]) => a + Math.floor(r.random() * (b - a + 1));
J.dernierDimanche = annee => { let d = `${annee}-12-31`; while (new Date(d + "T12:00:00Z").getUTCDay() !== 0) d = J.addDays(d, -1); return d; };

// l'état : la fiche du serveur, sinon le départ (importé)
J.coteCharger = function (fiches) {
  const f = (fiches || []).find(x => x.type === "cote" && x.id === J.COTE.id), d = (fiches || []).find(x => x.type === "cote-depart");
  if (f && f.data && f.data.sympathie != null) return f.data;
  if (!d || !d.data) return null;
  const D = d.data;
  return { pays: D.pays || "son pays", sympathie: D.sympathie, respect: D.respect, base: D.base || { sympathie: 75, respect: 85 }, depuis: D.depuis,
    equipeNationale: !!D.equipeNationale, conflitFederation: !!D.conflitFederation, maison: D.maison || [], sondage: D.sondage || null,
    publics: D.publics || null, dernierTemps: D.depuis, vus: [], semainesVues: [], annonces: [], debat: null, debatsPasses: [], historique: [] };
};
J.coteBouge = function (K, date, ds, dr, raison, sorte) {
  const s0 = K.sympathie, r0 = K.respect;
  K.sympathie = J.coteBorne(s0 + (ds || 0)); K.respect = J.coteBorne(r0 + (dr || 0));
  if (K.sympathie !== s0 || K.respect !== r0)
    K.historique = [{ date, s: K.sympathie - s0, r: K.respect - r0, sorte: sorte || "serveur", raison: String(raison || "").slice(0, 160) }].concat(K.historique || []).slice(0, J.COTE.garde);
  return { s: K.sympathie - s0, r: K.respect - r0 };
};
// le temps : un point vers la moyenne toutes les six semaines environ (ce qui n'est pas entretenu s'efface un peu)
J.coteTemps = function (K, date) {
  const n = J.COTE.joursParPoint, mois = Math.floor(J.joursEntre(K.dernierTemps || K.depuis || date, date) / n);
  if (mois <= 0) return false;
  K.dernierTemps = J.addDays(K.dernierTemps || K.depuis || date, mois * n);
  const vers = (v, b) => v === b ? v : v > b ? Math.max(b, v - mois) : Math.min(b, v + mois);
  const s = vers(K.sympathie, K.base.sympathie), r = vers(K.respect, K.base.respect);
  if (s === K.sympathie && r === K.respect) return false;
  J.coteBouge(K, date, s - K.sympathie, r - K.respect, "le temps : rien de nouveau, ça revient vers la normale", "temps");
  return true;
};

// un débat : la banque dit quoi ; un déclencheur en lance un (pas un déjà fait depuis 120 jours), qui dure quelques jours
J.coteDebat = function (K, banque, cle, date, raison, r) {
  const D = (banque && banque.debats) || [];
  const recents = new Set((K.debatsPasses || []).filter(x => J.joursEntre(x.du, date) < J.COTE.debatPause).map(x => x.id));
  const libres = D.filter(d => (d.declencheurs || []).includes(cle) && !recents.has(d.id));
  if (!libres.length) return null;
  const tot = libres.reduce((a, d) => a + (d.poids || 1), 0);
  let u = r.random() * tot, d = libres[0];
  for (const x of libres) if ((u -= (x.poids || 1)) < 0) { d = x; break; }
  const [lo, hi] = d.duree || [2, 4];
  K.debat = { id: d.id, cle, du: date, au: J.addDays(date, J.coteEntre(r, [lo, hi]) - 1), raison: String(raison || "").slice(0, 200) };
  K.debatsPasses = [{ id: d.id, du: date }].concat(K.debatsPasses || []).slice(0, 40);
  return d;
};
J.coteDebatActif = (K, banque, date) => {
  if (!K.debat || date > K.debat.au || date < K.debat.du) return null;
  const d = ((banque && banque.debats) || []).find(x => x.id === K.debat.id);
  return d ? { d, jour: J.joursEntre(K.debat.du, date) + 1, sur: J.joursEntre(K.debat.du, K.debat.au) + 1, raison: K.debat.raison } : null;
};

// le sondage de fin d'année : le rang, d'après surtout la sympathie
J.coteRang = function (K, r) {
  const sc = 0.7 * K.sympathie + 0.3 * K.respect + (r.random() * 4 - 2);
  const T = [[95, 1, 1], [91, 2, 2], [87, 3, 3], [84, 4, 4], [82, 5, 5], [80, 6, 6], [78, 7, 7], [76, 8, 8], [74, 9, 9], [72, 10, 11], [69, 12, 15], [65, 16, 22], [61, 23, 32], [57, 33, 45], [54, 46, 50]];
  for (const [s, a, b] of T) if (sc >= s) return J.coteEntre(r, [a, b]);
  return null;   // hors du classement
};

// ce que le serveur voit tout seul : ses résultats, les semaines de l'équipe nationale, le temps, le sondage
J.coteAuto = function (K, X, banque, date, joueur) {
  const out = [], r = J.rnd(`cote|${date}`);
  if (J.coteTemps(K, date)) out.push("le temps");
  const maison = (K.maison || []).map(J.norm), estMaison = t => maison.some(m => m && J.norm(t).includes(m));
  const gc = c => /GRAND CHELEM|GRAND SLAM/i.test(c || ""), tot = ["QF", "SF", "F"];
  for (const m of (X.matchs || []).filter(m => m.date && m.date >= (K.depuis || "0") && !(K.vus || []).includes(m.id))) {
    K.vus = (K.vus || []).concat([m.id]).slice(-80);
    const gagne = m.vainqueur === joueur, adv = m.a === joueur ? m.b : m.a, cat = String(m.categorie || "").toUpperCase();
    if (gagne && m.tour === "F") {
      if (gc(cat) && estMaison(m.tournoi)) { J.coteBouge(K, date, 4, 4, `titre à ${m.tournoi}`); out.push(m.tournoi); if (!K.debat || date > K.debat.au) J.coteDebat(K, banque, "titre-maison", date, `il a gagné ${m.tournoi}`, r); }
      else if (gc(cat)) { J.coteBouge(K, date, 2, 3, `titre à ${m.tournoi}`); out.push(m.tournoi); if (r.random() < 0.5) J.coteDebat(K, banque, /wimbledon/i.test(m.tournoi) ? "titre-etranger-anglais" : "titre", date, `il a gagné ${m.tournoi}`, r); }
      else if (/COUPE DAVIS/.test(cat)) { J.coteBouge(K, date, 6, 2, "la Coupe Davis"); J.coteDebat(K, banque, "equipe-titre", date, "la Coupe Davis", r); }
      else if (/OLYMP/.test(cat)) { J.coteBouge(K, date, 6, 3, "l'or olympique"); J.coteDebat(K, banque, "equipe-titre", date, "l'or olympique", r); }
      else if (/MASTERS|FINALS/.test(cat)) J.coteBouge(K, date, estMaison(m.tournoi) ? 2 : 0, 1, `titre à ${m.tournoi}`);
    } else if (!gagne) {
      const annonce = (K.annonces || []).find(a => J.joursEntre(a.date, m.date) >= 0 && J.joursEntre(a.date, m.date) <= 7);
      if (gc(cat)) J.coteBouge(K, date, 0, tot.includes(m.tour) ? -1 : -2, `battu par ${adv} (${m.tournoi}, ${m.tour})`);
      if (annonce) { const q = /^«/.test(annonce.quoi) ? annonce.quoi : `« ${annonce.quoi} »`; J.coteBouge(K, date, -1, -1, `battu juste après ${q}`); if (r.random() < 0.8) J.coteDebat(K, banque, "il-avait-dit", date, `battu par ${adv} quelques jours après ${q}`, r); }
      else if (gc(cat) && !tot.includes(m.tour) && r.random() < 0.5) J.coteDebat(K, banque, "defaite", date, `battu par ${adv} au ${m.tour} de ${m.tournoi}`, r);
    }
  }
  for (const s of (X.semaines || []).filter(s => s.du <= date && !(K.semainesVues || []).includes(s.id))) {
    s.titre = String(s.titre || "").split("/").filter(x => !/TE4|canoni/i.test(x)).join("/").trim() || "la semaine";
    const memeSemaine = (K.semainesVues || []).includes(s.du + "|" + s.categorie);
    K.semainesVues = (K.semainesVues || []).concat([s.id, s.du + "|" + s.categorie]).slice(-40);
    if (/DAVIS|OLYMP/i.test(s.categorie || "") && !K.equipeNationale && !memeSemaine) {
      J.coteBouge(K, date, /OLYMP/i.test(s.categorie) ? -2 : -1, 0, `${s.titre} (${/OLYMP/i.test(s.categorie) ? "les Jeux" : "Coupe Davis"}) sans lui`);
      if (!K.debat || date > K.debat.au) J.coteDebat(K, banque, "maillot", date, `${/OLYMP/i.test(s.categorie) ? "les Jeux" : "la semaine de Coupe Davis"} (${s.titre}) sans lui, si son pays y joue`, r);
    }
  }
  // le sondage : le dernier dimanche de décembre (une fois par an)
  const an = +date.slice(0, 4);
  if (K.sondage && date >= J.dernierDimanche(an) && !(K.sondage.historique || []).some(h => h.annee === an)) {
    const rang = J.coteRang(K, J.rnd(`cote-sondage|${an}`));
    K.sondage.historique = (K.sondage.historique || []).concat([{ annee: an, rang, date }]);
    K.sondageDuJour = { annee: an, rang, date };
    const sc = K.sondage.court || K.sondage.nom;
    J.coteDebat(K, banque, "sondage", date, rang ? `${rang}e du ${sc}` : `absent du ${sc}`, r);
    out.push("le sondage");
  }
  // un débat de fond, de temps en temps, quand rien d'autre ne tourne
  const dernier = (K.debatsPasses || [])[0];
  if ((!K.debat || date > K.debat.au) && (!dernier || J.joursEntre(dernier.du, date) >= J.COTE.fondPause) && r.random() < J.COTE.fondProba) J.coteDebat(K, banque, "fond", date, "un débat de fond, sans raison particulière", r);
  return out;
};

J.coteTexte = function (K, banque, date, court) {
  const L = [], S = K.sympathie, R = K.respect, P = K.publics || {};
  const fans = J.cotePalier(Math.max(30, S - (P.ecartFans || 18)), J.COTE_PALIERS_S), jeunes = J.cotePalier(Math.min(100, S + 8), J.COTE_PALIERS_S);
  L.push(`SA COTE ${K.pays ? "EN " + K.pays.toUpperCase() : "DANS SON PAYS"} (pour toi seul : jamais un chiffre, jamais le mot « cote » dans le récit ; le seul chiffre public, c'est ${K.sondage ? K.sondage.nom + ", une fois par an" : "un sondage de fin d'année"}) : le grand public, ${J.cotePalier(S, J.COTE_PALIERS_S)} ; les fans de tennis, ${fans} ; ${K.conflitFederation ? "le milieu fédéral, hostile (le conflit) ; " : ""}les jeunes et les clubs, ${jeunes}. Le respect : ${J.cotePalier(R, J.COTE_PALIERS_R)}. Les réactions de son pays (fans, plateaux, presse, inconnus) suivent ça.`);
  if (K.sondageDuJour && K.sondageDuJour.date === date) {
    const h = (K.sondage.historique || []).filter(x => x.annee < K.sondageDuJour.annee).slice(-1)[0], rg = K.sondageDuJour.rang;
    L.push(`${K.sondage.nom.toUpperCase()} SORT AUJOURD'HUI : ${rg ? rg + (rg === 1 ? "er" : "e") : "il n'est pas dans le classement"}${h ? ` (${h.rang ? h.rang + "e" : "absent"} l'an dernier)` : ""}. C'est public : la presse, les plateaux, les réseaux, ses proches en parlent ; il l'apprend par quelqu'un ou par son téléphone.`);
  }
  const a = J.coteDebatActif(K, banque, date);
  if (a) {
    L.push(`LE DÉBAT DU MOMENT ${K.pays ? "EN " + K.pays.toUpperCase() : "DANS SON PAYS"} (jour ${a.jour} sur ${a.sur}) : « ${a.d.titre} » — parti de : ${a.raison}.${a.d.texte ? " " + a.d.texte : ""}`);
    if (!court) L.push(`  Pour : ${a.d.pour} Contre : ${a.d.contre} Qui en parle : ${a.d.voix}. Ça vit sur les plateaux, dans les fils (outil reseaux) et dans les conversations ; en conférence, une question au plus, d'un média de son pays. Il l'apprend par quelqu'un, la télé ou son téléphone ; ce qu'il en pense, c'est lui qui le dit.`);
  }
  return L;
};

J.coteLire = async function (code, rpc, date) {
  const X = await rpc("gpt_cote_lire", date ? { code, le: date } : { code });
  const fs = X.fiches || [], K = J.coteCharger(fs);
  const banque = ((fs.find(x => x.type === "debats") || {}).data) || null, noms = ((fs.find(x => x.type === "noms") || {}).data) || {};
  return { X, K, banque, joueur: noms.joueur || null, jour: String(X.jour).slice(0, 10) };
};
J.coteEcrire = (code, rpc, K) => rpc("gpt_cote_ecrire", { code, fiche: { id: J.COTE.id, type: "cote", titre: `La cote${K.pays ? " en " + K.pays : ""} (cachée)`, data: K } });

// le matin (nouvelleJournee) : ce qui s'est passé, le temps, le sondage, un débat ; les lignes du brief
J.coteDuJour = async function (code, date, rpc) {
  const { X, K, banque, joueur } = await J.coteLire(code, rpc, date);
  if (!K) return null;
  if (K.depuis && date < K.depuis) return { lignes: J.coteTexte(K, banque, date) };
  const avant = JSON.stringify(K);
  J.coteAuto(K, X, banque, date, joueur);
  if (JSON.stringify(K) !== avant) await J.coteEcrire(code, rpc, K);
  return { lignes: J.coteTexte(K, banque, date) };
};

// l'outil « cote » : lire (où il en est, le débat du moment) ; noter (un moment qui compte dans son pays)
J.outilCote = async function (code, args, rpc) {
  const { K, banque, jour } = await J.coteLire(code, rpc, null);
  if (!K) return { texte: "La cote n'est pas encore dans la base (la fiche de départ n'est pas importée)." };
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(args.date || "")) ? args.date : jour;
  const action = String(args.action || "lire");
  const regle = `Les moments à noter : ${Object.entries(J.COTE_MOMENTS).map(([k, m]) => `${k} (${m.quoi})`).join(" ; ")}. Un match, un titre, une semaine de Coupe Davis : le serveur les voit tout seul. Jamais un chiffre ni le mot « cote » dans le récit.`;
  if (action === "lire") return { texte: J.coteTexte(K, banque, date).join("\n") + "\n\n" + regle };
  if (action !== "noter") throw new Error("action : lire ou noter");
  const M = J.COTE_MOMENTS[args.moment];
  if (!M) throw new Error("moment : " + Object.keys(J.COTE_MOMENTS).join(", "));
  if (!String(args.raison || "").trim()) throw new Error("raison obligatoire (le moment, en quelques mots)");
  const r = J.rnd(`cote-note|${date}|${args.moment}|${args.raison}`);
  const deja = (K.historique || []).filter(h => h.date === date && h.sorte === "moment");
  const ds0 = deja.reduce((a, h) => a + h.s, 0), dr0 = deja.reduce((a, h) => a + h.r, 0), cap = J.COTE.plafondJour;
  const ds = Math.max(-cap - ds0, Math.min(cap - ds0, J.coteEntre(r, M.s))), dr = Math.max(-cap - dr0, Math.min(cap - dr0, J.coteEntre(r, M.r)));
  const e = J.coteBouge(K, date, ds, dr, `${args.moment} : ${args.raison}`, "moment");
  if (M.annonce) K.annonces = [{ date, quoi: String(args.raison).slice(0, 120) }].concat(K.annonces || []).slice(0, 10);
  if (M.equipe != null) K.equipeNationale = M.equipe;
  let d = null;
  if (M.debat && r.random() < M.p) d = J.coteDebat(K, banque, M.debat, date, args.raison, r);
  await J.coteEcrire(code, rpc, K);
  const sens = v => v > 0 ? "plutôt bien" : v < 0 ? "plutôt mal" : "sans que ça change grand-chose";
  return { texte: [`Noté (${args.moment}). Le pays le prend ${sens(e.s)}${e.r ? (e.r > 0 ? " ; le respect monte un peu" : " ; le respect baisse un peu") : ""}.`, d ? `Ça lance un débat : « ${d.titre} » (quelques jours ; il est dans le brief et dans les fils).` : "", ...J.coteTexte(K, banque, date)].filter(Boolean).join("\n") };
};
// pour l'outil reseaux : le débat du moment, s'il y en a un
J.coteReseaux = async function (code, rpc) {
  try { const { K, banque, jour } = await J.coteLire(code, rpc, null); if (!K) return []; return J.coteTexte(K, banque, jour, true); } catch (e) { return []; }
};
}
// --- 31-memoire.js ---
{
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
}
// ==== FIN DU BRIEF ====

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
  if (name === "lireCarnet") {
    const r = await rpc("gpt_lire", { code });
    // les résultats WTA du jour finis depuis la dernière lecture (si la fonction SQL n'est pas encore là : rien, la lecture marche quand même)
    try { const w = await globalThis.__TE4J.wtaDuJour(code, rpc); if (w && r && typeof r === "object") r.resultatsWTA = w; } catch (e) { /* rien */ }
    // le monde réagit tout seul (2.1) : ce qui s'est fini depuis l'appel d'avant ; s'il ne répond pas, la lecture marche quand même
    try { const mo = await globalThis.__TE4J.mondeSur(code, rpc, r && r.heure_partie, true); if (mo && r && typeof r === "object") r.monde = mo; } catch (e) { /* rien */ }
    // 1.1 : ses réactions (emojis) sur des messages, une seule fois chacune (avant, le narrateur ne les voyait jamais)
    try { const rx = await rpc("gpt_reactions", { code }); if (Array.isArray(rx) && rx.length && r && typeof r === "object") r.reactions = globalThis.__TE4J.texteReactions(rx); } catch (e) { /* rien */ }
    return r;
  }
  if (name === "ecrireCarnet") {
    const body = { code };
    if (args.heure_partie && typeof args.heure_partie === "object") body.heure_partie = args.heure_partie;
    body.elements = Array.isArray(args.elements) ? args.elements : [];
    // 1.1 : l'horloge n'avance plus jamais à cause d'un élément daté trop tard (le 5 juin, elle avait sauté de 20h54 à 23h46) :
    // un élément daté après l'heure de la partie est ramené à cette heure, et seule heure_partie fait avancer l'horloge
    const k = x => String(x.date || "") + " " + String(x.heure || "").padStart(5, "0");
    let ref = body.heure_partie && /^\d{4}-\d{2}-\d{2}$/.test(body.heure_partie.date || "") && /^\d{1,2}:\d{2}$/.test(body.heure_partie.heure || "") ? body.heure_partie : null;
    if (!ref && body.elements.length) { const r0 = await rpc("gpt_ecrire", { code, elements: [] }); ref = r0 && r0.heure_partie; }
    const ramenes = [];
    if (ref && ref.date && ref.heure) for (const e of body.elements) {
      if (e && /^\d{4}-\d{2}-\d{2}$/.test(e.date || "") && /^\d{1,2}:\d{2}$/.test(e.heure || "") && k(e) > k(ref)) { ramenes.push(`${e.type} ${e.date} ${e.heure}`); e.date = ref.date; e.heure = String(ref.heure).padStart(5, "0"); }
    }
    const r = await rpc("gpt_ecrire", body);
    if (r && typeof r === "object") {
      if (ramenes.length) r.attention = `${ramenes.length} élément(s) daté(s) après l'heure de la partie, ramené(s) à ${ref.date} ${ref.heure} : ${ramenes.slice(0, 5).join(", ")}. Un élément n'arrive jamais après le moment que tu racontes.`;
      if (!body.heure_partie) r.horloge = "Pas d'heure_partie : l'heure du téléphone n'a pas bougé. À la fin de chaque réponse, donne heure_partie (l'heure où tu t'arrêtes).";
    }
    try { await globalThis.__TE4J.mondeSur(code, rpc, r && r.heure_partie); } catch (e) { /* rien */ }
    return r;
  }
  if (name === "nouvelleJournee") return await globalThis.__TE4J.nouvelleJournee(code, args, rpc);
  if (name === "regles") return await globalThis.__TE4J.regles(code, args, rpc);
  if (name === "archives") return await globalThis.__TE4J.archives(code, args, rpc);
  if (name === "resultatsATP") return await globalThis.__TE4J.resultatsATP(code, args, rpc);
  if (name === "matchCompagne") return await globalThis.__TE4J.matchCompagne(code, args, rpc);
  if (name === "simulerMatch") return await globalThis.__TE4J.simulerMatch(code, args, rpc);
  if (name === "relation") return await globalThis.__TE4J.outilRelation(code, args, rpc);
  if (name === "anonymat") return await globalThis.__TE4J.outilAnonymat(code, args, rpc);
  if (name === "cote") return await globalThis.__TE4J.outilCote(code, args, rpc);
  if (name === "classement") return await globalThis.__TE4J.outilClassement(code, args, rpc);
  if (name === "tableau") return await globalThis.__TE4J.outilTableau(code, args, rpc);
  if (name === "reseaux") return await globalThis.__TE4J.outilReseaux(code, args, rpc);
  if (name === "technique") return await globalThis.__TE4J.outilTechnique(code, args, rpc);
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
