# --- patch v3 (retours de Lucas, 2 déc. 6h39) ---
import re as _re, hashlib as _h

# 1. Calendrier : seulement les lignes de tournoi
_cat = _re.compile(r"^\S+\s+[A-ZÉ0-9 /]+ — ")
for w in D["season"]:
    for k in ("atp", "wta"):
        w[k] = [_re.sub(r"\s*\[S\d+[–-]S?\d+\]", "", x).strip() for x in w[k] if _cat.match(x) and not x.startswith("Aucun")]

# 2. Mails : pas de famille, Sofia passe par WhatsApp, Nike en anglais
D["mails"] = [
 {"id":"b1","bal":"pro","de":"Roland-Garros · Relations joueurs","date":"2027-06-01","heure":"21:12","obj":"Demi-finale — vendredi 4 juin","txt":"Bonjour Lucas,\n\nFélicitations pour votre qualification. Votre demi-finale contre Alexander Zverev se jouera le vendredi 4 juin sur le court Philippe-Chatrier. L'horaire (14h30 ou 19h) sera communiqué avec l'ordre de jeu, jeudi à 14h.\n\nLe transport habituel reste à votre disposition depuis votre hôtel.\n\nBien cordialement,\nRelations joueurs — Roland-Garros"},
 {"id":"b4","bal":"pro","de":"Roland-Garros · Relations joueurs","date":"2027-05-31","heure":"14:05","obj":"Quart de finale — mardi 1er juin","txt":"Bonjour Lucas,\n\nVotre quart de finale contre Félix Auger-Aliassime est programmé mardi 1er juin, sur le court Philippe-Chatrier, pas avant 14h30.\n\nBien cordialement,\nRelations joueurs — Roland-Garros","lu":1},
 {"id":"b3","bal":"pro","de":"Nike Tennis","date":"2027-05-29","heure":"16:55","obj":"PARIS NEVER FORGOT — the film is live","txt":"Hi Lucas,\n\nThe film went live this morning at 10am on all Nike Tennis channels. The first reactions have been fantastic.\n\nThank you again for your time and your trust on this one. Good luck for the rest of the tournament.\n\nBest,\nThe Nike Tennis team\n\n(cc: Sofia Markovic)","lu":1},
 {"id":"p2","bal":"perso","de":"OGC Nice","date":"2027-05-31","heure":"10:00","obj":"Abonnements 2027-2028 : l'Europe à l'Allianz Riviera","txt":"Cette saison, la Ligue Europa s'invite à l'Allianz Riviera. Réabonnez-vous dès maintenant pour vivre toutes les soirées européennes.\n\nAllez Nice ! 🔴⚫","lu":1},
 {"id":"p5","bal":"perso","de":"Northampton Saints","date":"2027-05-30","heure":"09:30","obj":"Your weekly Saints round-up","txt":"News from Franklin's Gardens, interviews and the latest from the squad.\n\nCome on you Saints! ⚫🟢🟡","lu":1},
 {"id":"p3","bal":"perso","de":"iCloud","date":"2027-05-30","heure":"08:12","obj":"Ton stockage iCloud est presque plein","txt":"Il reste moins de 5 % de ton espace iCloud. Tes photos et vidéos ne seront plus sauvegardées si l'espace est plein.","lu":1},
 {"id":"p6","bal":"perso","de":"Apple","date":"2027-05-28","heure":"07:01","obj":"Ton reçu Apple","txt":"Abonnement iCloud+ (2 To) — renouvelé.\n\nMerci.","lu":1},
 {"id":"p4","bal":"perso","de":"Spotify","date":"2027-05-28","heure":"12:00","obj":"Ton mois de mai en musique","txt":"Ton artiste le plus écouté ce mois-ci : JuL. Évidemment.","lu":1},
]
D["msgs"] = [m for m in D["msgs"] if not (m["conv"] == "business" and m["de"] == "sofia")]
D["msgs"].append({"conv":"business","de":"sofia","date":"2027-05-29","heure":"18:02","texte":"Le film Nike est en ligne 🎬 Retours très bons de leur côté.","demo":1})
D["msgs"].append({"conv":"business","de":"sofia","date":"2027-05-31","heure":"09:02","texte":"Salut Lucas ! Point business de la semaine : rien d'urgent, je filtre et je garde tout pour après la finale. Le film Nike tourne très bien, je vous fais un vrai point la semaine prochaine. Bon courage pour Félix demain 🙏","demo":1})
D["msgs"].append({"conv":"business","de":"julien","date":"2027-05-31","heure":"09:10","texte":"Parfait, merci Sofia 👍","demo":1})
for m in D["msgs"]:
    m["id"] = "s" + _h.md5((m["conv"] + "|" + m["date"] + "|" + m["heure"] + "|" + m["de"] + "|" + m["texte"]).encode()).hexdigest()[:10]

# 3. Instagram
D["ig"]["me"].update({"user": "lball", "bio": "", "posts": [], "hl": [], "tagged": [
  {"img":{"k":"vs","a":"BALL","b":"ZVEREV","sub":"Demi-finale · vendredi 4 juin"},"cap":"rolandgarros"},
  {"img":{"k":"txt","l":"98","bg":"#0b1f3a","sub":"consecutive Grand Slam sets"},"cap":"atptour"},
  {"img":{"k":"txt","l":"PARIS NEVER FORGOT.","bg":"#141414"},"cap":"niketennis"}], "reposts": [], "abonnements": "—"})
def P_(u, t, d, img, lk, cap, com, comments, v=1, collab=None, reel=0):
    return {"u": u, "v": v, "t": t, "d": d, "img": img, "lk": lk, "cap": cap, "com": com, "comments": comments, "collab": collab, "reel": reel}
D["ig"]["feed"] = [
 P_("rolandgarros","32 min","2027-06-01 23:18",{"k":"vs","a":"BALL","b":"ZVEREV","sub":"Demi-finale · vendredi 4 juin"},"482 k","Friday. Philippe-Chatrier. 🍿 #RolandGarros","3 214",[["maxence_rg","Plus que deux matchs 🙏🇫🇷",812],["sascha.fanpage","Sascha is ready this time 💪",304],["tennis_daily_it","Ball troppo forte sulla terra",221],["lea.tns","VENDREDI VITE 😭",97],["hugo_06","J'ai déjà posé mon après-midi",64]]),
 P_("alexzverev123","1 h","2027-06-01 22:50",{"k":"photo","d":"Zverev, poing serré, face à son box sur le Chatrier","bg":"#7a3b1d"},"611 k","Semis in Paris 🇩🇪 Four tiebreaks, what a fight. Thank you @jenson.brooksby, see you Friday 👊🏼","5 902",[["germantennis","Let's go Sascha!! 🇩🇪",1902],["jenson.brooksby","Congrats man, well deserved",1688],["clayfan_92","Friday will be special",511],["lball_fr","Désolé Sascha mais vendredi c'est chez nous 🇫🇷",450],["tennis.mx","Vamos Zverev!!",132]]),
 P_("felixaliassime","2 h","2027-06-01 21:40",{"k":"photo","d":"Félix salue le public du Chatrier en quittant le court","bg":"#6b2e16"},"498 k","Tough one today. Proud of these two weeks in Paris, thank you for all the support 🙏🏾🇨🇦 Back to work.","4 117",[["montreal.tennis","On est fiers de toi Félix 🇨🇦",2210],["felixnation","2/17 on break points hurts but you'll be back",640],["lucas.ball.updates","Respect between these two 🤝",518],["tennisquebec","Bravo pour le tournoi !",301],["s.mtl","Melbourne 2025 forever",88]]),
 P_("atptour","3 h","2027-06-01 20:58",{"k":"txt","l":"98","bg":"#0b1f3a","sub":"consecutive Grand Slam sets"},"301 k","The streak ends at 98. What a run 👏 Lucas Ball is through to the semi-finals in Paris.","4 410",[["carlitos_fan","finally 😅",1203],["ballera23","He still won the match 😭",988],["nole.forever","98 is absurd. Respect.",402],["clay.stats","Started by Felix, ended by Felix",377]]),
 P_("universtennis","4 h","2027-06-01 19:55",{"k":"txt","l":"« I hope reaching 24 Slams one day. »","bg":"#0f2a52"},"96,4 k","🇫🇷 Lucas Ball annonce son objectif de carrière : atteindre les 24 titres du Grand Chelem. À 22 ans, il en a déjà six.","1 802",[["arthur.court","Il a 22 ans et 6 GC, laissez-le rêver",904],["noleleg23","Il lui en manque 18 😂",611],["tennis.passion.fr","Au moins il assume",210],["ballhater_","L'arrogance 🙄",98]]),
 P_("letweener","5 h","2027-06-01 18:40",{"k":"court","l":"La fausse abandon 🤯"},"58,2 k","Il fait semblant d'abandonner le point… sur balle de break en quart de Grand Chelem. On décortique.","977",[["hugo.tennis06","Le changement d'accélération 😭",401],["clay_purist","Limite respect de l'adversaire non ?",188],["julien.paris","Il a le droit de courir vers la balle",171]],reel=1),
 P_("carlitosalcarazz","1 j","2027-05-31 21:30",{"k":"photo","d":"Alcaraz qui hurle vers son box après la balle de match","bg":"#8a3f1a"},"1,2 M","¡¡Cuartos en Roland Garros!! 🔥 Vamos!!","9 870",[["vamos_carlitos","VAMOOOOS 🇪🇸",4402],["tennis_es","A por el título 🏆",1301],["ball.fanpage","See you in the final? 👀",1188],["fritzfan","Big match vs Garín next",201]]),
 P_("arynasabalenka","1 j","2027-06-01 17:10",{"k":"photo","d":"Sabalenka rugit, raquette levée, sur le Chatrier","bg":"#5a1f2b"},"804 k","Semifinals 🐯 That third set 😅 Let's gooo","6 220",[["tigernation","QUEEN 🐯",2311],["mirrafan","Mirra will be back",640],["tennis.daily","What a match",402]]),
 P_("janniksin","2 j","2027-05-30 23:50",{"k":"photo","d":"Sinner, serviette sur la tête, sur son banc","bg":"#3a2a20"},"1,6 M","Painful one tonight. Thank you Paris for the support, see you on grass 🌱","14,3 k",[["sinnerista","Proud of you always 🧡",6012],["italiatennis","Forza Jannik",3220],["zverev.fan","Sascha was on fire",1404]]),
 P_("niketennis","3 j","2027-05-29 10:00",{"k":"txt","l":"PARIS NEVER FORGOT.","bg":"#141414"},"1,1 M","PARIS NEVER FORGOT.","9 876",[["sneakerhead.fr","LBALL collection when 👀",2104],["paris.tennis","Les frissons 🥶",1601],["nike.lover","Masterpiece",880]],collab="lball"),
 P_("wta","11 h","2027-06-01 12:40",{"k":"txt","l":"8 players. 1 trophy.","bg":"#3a1d5c"},"144 k","Who will lift the trophy in Paris? 🏆 Sabalenka · Andreeva · Samsonova · Rybakina · Chwalinska · Tauson · Noskova · Wang","2 033",[["lena.fan.kz","Lena 🇰🇿🏆",901],["polish.tennis","Maja!! 🇵🇱",620],["dk.tennis","Clara 🇩🇰",440]]),
 P_("rolandgarros","10 h","2027-06-01 13:30",{"k":"txt","l":"Best of\npress conferences","bg":"#c4632f","sub":"Quarts de finale"},"212 k","Les meilleurs moments des conférences du jour 🎙️ (« I'm not here because I'm lucky. »)","2 540",[["tennisooc","the 3 seconds of silence 💀",1802],["marca.fan","La periodista 😭",640],["ball_era","MOBUTU",512]],reel=1),
 P_("lequipe","6 h","2027-06-01 18:05",{"k":"txt","l":"64 coups gagnants","bg":"#e1001a","sub":"Ball – Auger-Aliassime 6-4 6-2 3-6 6-2"},"88,1 k","Lucas Ball file en demi-finale malgré la fin de sa série de 98 sets.","1 120",[["baptiste.clay","Des points de malade",302],["romain.sport","49 fautes directes quand même",188]]),
 P_("eurosport_fr","7 h","2027-06-01 17:45",{"k":"txt","l":"« La pression est sur eux, pas sur moi. »","bg":"#0e3b2e"},"64,0 k","Lucas Ball, confiance intacte avant les demi-finales.","902",[["antoine_06","Cette mentalité 🔥",410],["benoit.atp","Il représente la France que quand ça l'arrange",120],["mathieu.clay","On parle de Roland, pas de la FFT",98]]),
 P_("cocogauff","3 j","2027-05-29 20:15",{"k":"photo","d":"Coco Gauff, casquette baissée, quitte le court","bg":"#2f3d52"},"702 k","Not the result I wanted. Back to work 🤍","5 640",[["cocofan","Love you Coco 🤍",2002],["us.tennis","Grass season next",410]]),
]
_ME_FANS = [
 ["clara 🎾","clara.tennis06","2027-06-01","17:12","Lucas t'es trop fort mais au 3e set j'ai cru mourir 😭 allez vendredi !!!"],
 ["pablo","pablo.tenis.mx","2027-06-01","23:02","Bro the fake abandon thing 😭😭 legend"],
 ["Giulia","giulia_forzaitalia","2027-05-30","21:15","Sinner > Ball ma sei forte, lo ammetto"],
 ["Ball Updates","lucasballupdates","2027-06-01","18:05","Hi Lucas! We run your biggest fan account (240k). Could you send a voice note for our members? 🥺"],
 ["Emma","emma.w.uk","2027-06-01","17:50","my grandad is from Northampton too!! come on Lucas 🇬🇧🇫🇷"],
 ["PadelPro Club","padelpro.club","2027-05-28","10:03","Hello Lucas! Partnership opportunity for our padel brand, DM us ✨"],
 ["Tom","tom_coach_tennis","2027-06-01","19:40","Coach d'un club à Lille ici. Question sérieuse : ton retour de service si tôt sur terre, tu le travailles comment à l'entraînement ?"],
 ["ines","ines.rg","2027-06-01","18:22","comment tu fais pour rester aussi calme sur le court ?? moi je casse ma raquette au premier point perdu 💀"],
 ["kenji","kenji.tennis.jp","2027-06-01","20:10","Lucas-san, fan from Osaka 🇯🇵 your backhand is art. Please come to Tokyo one day!"],
 ["ahmed","ahmed_tns","2027-06-01","18:51","arrogant comme d'hab. un set perdu et tu fais ton malin en conf 🙄"],
 ["Nina","nina.berlin.tennis","2027-06-01","19:05","Ich bin seit 2023 dein Fan, heute war Wahnsinn 🔥"],
 ["sam","samtennis.au","2027-06-01","21:33","98 sets mate. 98. absolute freak 🫡"],
 ["lucie","lucie.antibes","2027-05-31","12:40","On s'est croisés à la boulangerie du Cap l'été dernier, t'étais trop gentil 🥹 bonne chance !!"],
 ["rafael","rafa_clay_forever","2027-06-01","19:22","Nadal would have beaten you on clay. Just saying."],
 ["Mélanie","melanie.pepites","2027-06-01","20:44","Ma fille de 9 ans veut faire du tennis grâce à toi, elle a même un poster dans sa chambre 😭 merci"],
 ["diego","diego.vamos","2027-06-01","22:15","Alcaraz te va a ganar en la final, prepárate 😂"],
 ["anon","anonym.tns.0","2027-06-01","18:30","rends le maillot des Bleus si tu joues pas la Coupe Davis"],
 ["Léo","leo_mobutu_ball","2027-06-01","20:01","MOBUTU BALL 👑👑👑"],
 ["matilda","matilda.sw","2027-06-01","17:58","Hi Lucas, I'm writing my school project about athletes coming back from injury. Could you answer 3 questions? 🙏"],
 ["Kaan","kaan.tennis.ist","2027-06-01","19:12","Türkiye'den selamlar! 🇹🇷 Best returner in the world"],
 ["chloé","chloe.ldn","2027-06-01","21:05","is Elena coming to Wimbledon with you?? 👀"],
 ["Marco","marco.bet.tips","2027-06-01","16:20","Ciao Lucas, quick question about your shoulder 👀 for a friend 😉"],
 ["jules","jules.tns.bordeaux","2027-06-01","18:09","T'as vu les commentaires de Prime ? Ils t'adorent mdr"],
 ["Ana","ana.sp.br","2027-06-01","18:44","Lucas você é incrível!!! 🇧🇷 manda um oi pro Brasil"],
 ["vlad","vlad.tennis","2027-06-01","19:30","Overrated. Wait until he plays someone serious."],
 ["Agathe","agathe.cheer","2027-06-01","20:26","Force à toi pour vendredi 💪 on sera devant la télé avec toute la famille"],
 ["mehdi","mehdi.ldc","2027-06-01","17:35","tu es pour qui en finale de LDC samedi ?"],
 ["Sophie","sophie.kine","2027-06-01","21:50","Kiné ici, ton genou à 98 sets c'est une leçon de rééduc. Respect à ton physio 👏"],
 ["J","jxx.ballhater","2027-06-01","18:02","perdre un set contre Félix lol t'es fini"],
 ["olivia","olivia.tennis.nyc","2027-06-01","22:40","US Open mixed with Elena please 🙏🙏"],
 ["Raph","raph.junior.tennis","2027-06-01","19:58","J'ai 15 ans, je joue en 15/1. Un conseil pour progresser sur le revers ?"],
 ["memes","tennismemes.fr","2027-06-01","20:33","on peut utiliser ta tête après la question de la journaliste pour un mème ? 😭"],
 ["Pierre","pierre.vintage.tennis","2027-05-30","11:12","Tu me rappelles Wilander pour l'intelligence du jeu. Bravo."],
 ["luna","luna.tns","2027-06-01","17:44","t'as répondu à mon story l'année dernière et j'en parle encore 😭"],
 ["AJ","aj.fit.coach","2027-05-29","09:40","Hey Lucas! Let's collab on a fitness program 💪 DM for rates"],
 ["Hugo","hugo.nice.ultra","2027-05-31","19:05","Nice en Ligue Europa !! Tu viens au stade la saison prochaine ? 🔴⚫"],
 ["Yasmine","yasmine.sport","2027-06-01","18:58","Pourquoi tu joues plus pour la France ? Vraie question, sans haine"],
 ["Theo","theo.ballfan","2027-06-01","23:30","bonne nuit champion, dors bien 😴🏆"],
 ["Kasia","kasia.waw","2027-06-01","17:20","Maja beat Coco and now you will win too 🇵🇱🇫🇷 love from Warsaw"],
 ["rageux","le.vrai.avis","2027-06-01","19:44","sans ton service t'es rien"],
]
D["ig"]["dm"]["invitations"] = [{"id": "ig_f%d" % i, "nom": f[0], "u": f[1], "msgs": [["them", f[2], f[3], f[4]]]} for i, f in enumerate(_ME_FANS)]
D["ig"]["dm"]["nInv"] = 2748
D["ig"]["acc"] = D["ig"]["acc"] + [{"u":"alexzverev123","nom":"Alexander Zverev","v":1},{"u":"felixaliassime","nom":"Félix Auger-Aliassime","v":1},{"u":"carlitosalcarazz","nom":"Carlos Alcaraz","v":1},{"u":"janniksin","nom":"Jannik Sinner","v":1},{"u":"arynasabalenka","nom":"Aryna Sabalenka","v":1},{"u":"cocogauff","nom":"Coco Gauff","v":1}]

# 4. X : comptes, tendances, actualités
XB = {"atptour":"The official account of the ATP Tour.","TennisTalkDaily":"Tennis talk, every day.","BBCSport":"News, results and more from BBC Sport.","TennisMemesATP":"Memes. Mostly tennis.","stu_fraser":"Tennis correspondent for The Times.","lequipe":"Compte officiel de L'Équipe.","UniversTennis":"Toute l'actu du tennis, en français.","Eurosport_FR":"Le compte officiel d'Eurosport France.","TSN_Sports":"Canada's Sports Leader.","MattCourtVision":"Tennis analysis. Charts. Opinions.","TennisTV":"The official streaming service of the ATP Tour.","TennisOOC_":"Tennis out of context.","TheTennisLetter":"Tennis news and quotes.","PVSportFR":"Le compte sport de Prime Video en France.","WTA":"The official account of the WTA.","TennisChannel":"The home of tennis.","franceinfo":"L'info en continu.","F1":"The official account of Formula 1.","ChampionsLeague":"The official account of the UEFA Champions League.","OGCNice":"Compte officiel de l'OGC Nice 🔴⚫"}
D["x"]["bios"] = XB
D["x"]["news"] = [
 {"nom":"F1","h":"F1","t":"2:10","v":True,"txt":"For the first time ever, Monaco hosts a Sprint 🏎️🇲🇨\n\nThe Monaco Grand Prix weekend: 4-6 June.","n":["1,2 k","4,8 k","38 k","2,1 M"],"reps":[["f1fan_mc","Sprint in Monaco?? Overtaking will be impossible 😂",0],["leclerc.army","Home race 🇲🇨❤️",0]],"cat":"sport"},
 {"nom":"UEFA Champions League","h":"ChampionsLeague","t":"9:00","v":True,"txt":"Saturday. Metropolitano, Madrid. 🏆\n\nThe final is almost here.","n":["2,3 k","9,1 k","71 k","4,4 M"],"reps":[["ultras_madrid","Madrid ready 🔥",0],["football.fr","Quelle affiche…",0]],"cat":"sport"},
 {"nom":"L'Équipe","h":"lequipe","t":"10:30","v":True,"txt":"Ligue 1 : l'OGC Nice termine cinquième et retrouve l'Europe. Les Aiglons joueront la Ligue Europa la saison prochaine.","n":["211","604","5,1 k","301 k"],"reps":[["hugo.nice.ultra","L'Europe à l'Allianz 🔴⚫",0],["om.fan","5e c'est bien mais…",0]],"cat":"sport"},
 {"nom":"OGC Nice","h":"OGCNice","t":"10:41","v":True,"txt":"🔴⚫ Merci pour cette saison. Rendez-vous en Ligue Europa.","n":["402","1,8 k","12 k","410 k"],"reps":[["aiglon06","ISSA NISSA",0]],"cat":"sport"},
 {"nom":"franceinfo","h":"franceinfo","t":"8:15","v":True,"txt":"Présidence : Marine Le Pen à l'Élysée depuis le 14 mai, Jordan Bardella à Matignon.","n":["3,1 k","2,2 k","9,8 k","1,9 M"],"reps":[],"cat":"actu"},
 {"nom":"L'Équipe","h":"lequipe","t":"7:30","v":True,"txt":"Le PSG, champion de France, a fêté son titre au Parc des Princes.","n":["1,4 k","3,3 k","22 k","880 k"],"reps":[],"cat":"sport"},
]
D["x"]["trends"] = [
 ["Lucas Ball","Tennis · Tendance","34,8 k"],["#RolandGarros","Tennis · Tendance","61,2 k"],["24 Grands Chelems","Sport · Tendance","12,6 k"],["Zverev","Tennis · Tendance","8,9 k"],
 ["98 sets","Roland-Garros · Tendance","6,2 k"],["Mobutu","Tendance en France","4,1 k"],["Brooksby","Tennis · Tendance","5,7 k"],["Auger-Aliassime","Tennis · Tendance","7,3 k"],
 ["Samsonova","Tennis · Tendance","3,2 k"],["Rybakina","Tennis · Tendance","4,4 k"],["Sabalenka","Tennis · Tendance","9,1 k"],["Andreeva","Tennis · Tendance","5,0 k"],
 ["Tauson","Tennis · Tendance","2,6 k"],["Chwalinska","Tennis · Tendance","2,2 k"],["Alcaraz","Tennis · Tendance","11,4 k"],["Garín","Tennis · Tendance","1,9 k"],
 ["Fritz","Tennis · Tendance","2,4 k"],["Kecmanović","Tennis · Tendance","1,2 k"],["Nosková","Tennis · Tendance","1,6 k"],["Chatrier","Tendance en France","3,8 k"],
 ["Prime Video","Tendance en France","5,5 k"],["Ligue des champions","Football · Tendance","88,3 k"],["Metropolitano","Football · Tendance","14,0 k"],["PSG","Football · Tendance","52,1 k"],
 ["OGC Nice","Football · Tendance","6,8 k"],["Ligue Europa","Football · Tendance","4,9 k"],["Grand Prix de Monaco","Formule 1 · Tendance","23,7 k"],["#MonacoGP","Formule 1 · Tendance","31,0 k"],
 ["Sprint","Formule 1 · Tendance","9,9 k"],["Bardella","Politique · Tendance","27,4 k"],["Marine Le Pen","Politique · Tendance","19,8 k"],["Mercato","Football · Tendance","40,2 k"],
]

# 5. Tournois 2027 (ce qu'on sait de la partie)
def M_(a, b, s=""): return [a, b, s]
T = {}
def tr(id, s, nom, ville, cat, m=None, w=None, mc=None, wc=None): T[id] = {"id": id, "s": s, "nom": nom, "ville": ville, "cat": cat, "m": m or [], "w": w or [], "mc": mc, "wc": wc}
tr("brisbane", [1], "Brisbane International", "Brisbane", "WTA 500", w=[["2e tour", [M_("S. Kenin", "E. Rybakina", "6-4 3-6 6-4")]]], wc="A. Sabalenka")
tr("auckland", [1], "ASB Classic", "Auckland", "WTA 250", wc="E. Raducanu")
tr("adelaide", [2], "Adelaide International", "Adelaide", "WTA 500", wc="J. Pegula")
tr("hobart", [2], "Hobart International", "Hobart", "WTA 250", wc="O. Danilović")
tr("ao", [3, 4], "Australian Open", "Melbourne", "Grand Chelem",
   m=[["Finale", [M_("C. Alcaraz", "A. Popyrin", "6-2 6-4 6-4")]]],
   w=[["1er tour", [M_("E. Rybakina", "L. Siegemund", "6-4 7-5")]], ["2e tour", [M_("E. Rybakina", "E. Aiava", "7-5 6-3")]], ["3e tour", [M_("E. Rybakina", "J. Bouzas Maneiro", "6-4 6-4")]], ["8es", [M_("E. Rybakina", "D. Shnaider", "6-3 4-6 6-4")]], ["Quarts", [M_("E. Rybakina", "E. Raducanu", "6-4 7-6(4)")]], ["Demies", [M_("J. Pegula", "E. Rybakina", "7-5 4-6 7-5")]], ["Finale", [M_("J. Pegula", "M. Andreeva", "7-6(5) 6-4")]]],
   mc="C. Alcaraz", wc="J. Pegula")
tr("doha_w", [6], "Qatar Ladies Open", "Doha", "WTA 1000", w=[["2e tour", [M_("E. Rybakina", "M. Bouzková", "7-5 4-6 6-3")]], ["8es", [M_("A. Kalinskaya", "E. Rybakina", "7-6(5) 6-4")]]], wc="A. Sabalenka")
tr("dubai_w", [7], "Dubai Duty Free Tennis Championships", "Dubaï", "WTA 1000", w=[["2e tour", [M_("E. Rybakina", "J. Cristian", "6-4 3-6 7-5")]], ["3e tour", [M_("E. Rybakina", "J. Paolini", "7-6(5) 6-4")]], ["Quarts", [M_("B. Bencic", "E. Rybakina", "7-5 3-6 6-4")]]], wc="B. Bencic")
tr("dubai", [8], "Dubai Duty Free Tennis Championships", "Dubaï", "ATP 500", m=[["1er tour", [M_("L. Ball", "T. Macháč", "6-4 6-4")]], ["2e tour", [M_("L. Ball", "A. Davidovich Fokina", "6-3 6-3")]], ["Quarts", [M_("T. Fritz", "L. Ball", "7-6(5) 3-6 6-3")]]], mc="T. Fritz")
tr("iw", [9, 10], "BNP Paribas Open", "Indian Wells", "Masters 1000",
   m=[["2e tour", [M_("L. Ball", "L. Harris", "6-3 6-0")]], ["3e tour", [M_("L. Ball", "H. Hurkacz", "6-3 7-6(4)")]], ["8es", [M_("L. Ball", "F. Tiafoe", "6-4 6-2")]], ["Quarts", [M_("L. Ball", "M. Kecmanović", "6-2 6-3")]], ["Demies", [M_("L. Ball", "M. Navone", "6-4 6-4")]], ["Finale", [M_("L. Ball", "L. Llorens Saracho (Q)", "6-0 6-0")]]],
   w=[["2e tour", [M_("E. Rybakina", "V. Gracheva", "7-5 6-4")]], ["3e tour", [M_("M. Kostyuk", "E. Rybakina", "7-5 4-6 6-4")]], ["Finale", [M_("A. Sabalenka", "I. Świątek", "")]]], mc="L. Ball", wc="A. Sabalenka")
tr("miami", [11, 12], "Miami Open", "Miami", "Masters 1000",
   m=[["2e tour", [M_("L. Ball", "D. Barone", "6-0 6-0")]], ["3e tour", [M_("L. Ball", "M. Berrettini", "6-7(4) 6-4 6-3")]], ["8es", [M_("F. Tiafoe", "L. Ball", "7-5 6-3")]]],
   w=[["2e tour", [M_("E. Rybakina", "M. Fręch", "4-6 6-3 6-2")]], ["3e tour", [M_("V. Gracheva", "E. Rybakina", "6-4 4-6 7-5")]]], mc="S. Báez", wc="E. Navarro")
tr("charleston", [13], "Credit One Charleston Open", "Charleston", "WTA 500", wc="L. Nosková")
tr("bogota", [13], "Copa Colsanitas", "Bogotá", "WTA 250", wc="M. Tararudee")
tr("mc", [14], "Rolex Monte-Carlo Masters", "Monte-Carlo", "Masters 1000",
   m=[["1er tour", [M_("L. Ball", "D. Chan", "6-0 6-0")]], ["2e tour", [M_("L. Ball", "D. Medvedev", "6-7(4) 6-4 6-2")]], ["8es", [M_("L. Ball", "A. Rublev", "7-6(5) 7-5")]], ["Quarts", [M_("L. Ball", "A. Popyrin", "6-4 7-6(8)")]], ["Demies", [M_("L. Ball", "B. Shelton", "7-6(3) 6-0")]], ["Finale", [M_("S. Báez", "L. Ball", "6-3 2-6 6-4")]]], mc="S. Báez")
tr("linz", [14], "Upper Austria Ladies Linz", "Linz", "WTA 500", wc="D. Vekić")
tr("barcelone", [15], "Barcelona Open Banc Sabadell", "Barcelone", "ATP 500", mc="A. Rublev")
tr("munich", [15], "BMW Open", "Munich", "ATP 250", mc="F. Cerúndolo")
tr("bucarest", [15], "Tiriac Open", "Bucarest", "ATP 250", mc="A. Cazaux")
tr("stuttgart", [15], "Porsche Tennis Grand Prix", "Stuttgart", "WTA 500", w=[["2e tour", [M_("E. Rybakina", "S. Bejlek", "6-4 6-4")]], ["Quarts", [M_("E. Rybakina", "K. Muchová", "7-6(5) 6-2")]], ["Demies", [M_("E. Rybakina", "A. Sabalenka", "6-3 6-1")]], ["Finale", [M_("E. Rybakina", "J. Pegula", "6-4 7-5")]]], wc="E. Rybakina")
tr("rouen", [15], "Open Capfinances Rouen Métropole", "Rouen", "WTA 250", wc="T. Vidmanová")
tr("madrid", [16, 17], "Mutua Madrid Open", "Madrid", "Masters 1000",
   m=[["2e tour", [M_("L. Ball", "X. Zhong", "6-0 6-0")]], ["3e tour", [M_("L. Ball", "M. Platenik", "6-7(3) 6-4 6-1")]], ["8es", [M_("L. Ball", "C. Ruud", "6-2 6-2")]], ["Quarts", [M_("L. Ball", "J. Draper", "6-4 6-4")]], ["Demies", [M_("L. Ball", "C. Alcaraz", "7-6(1) 6-3")]], ["Finale", [M_("S. Báez", "L. Ball", "6-2 6-2")]]],
   w=[["2e tour", [M_("E. Rybakina", "P. Stearns", "4-6 7-5 6-3")]], ["3e tour", [M_("E. Alexandrova", "E. Rybakina", "2-6 6-4 7-5")]]], mc="S. Báez")
tr("rome", [18, 19], "Internazionali BNL d'Italia", "Rome", "Masters 1000",
   m=[["2e tour", [M_("L. Ball", "R. Caldarelli", "6-1 6-1")]], ["3e tour", [M_("L. Ball", "A. Popyrin", "6-1 6-2")]], ["8es", [M_("L. Ball", "A. Davidovich Fokina", "6-2 6-1")]], ["Quarts", [M_("L. Ball", "L. Llorens Saracho", "6-0 6-0")]], ["Demies", [M_("L. Ball", "J. Lehečka", "6-0 6-0")]], ["Finale", [M_("L. Ball", "C. Alcaraz", "6-4 6-1")]]],
   w=[["2e tour", [M_("E. Rybakina", "C. Dolehide", "6-2 3-6 6-2")]], ["3e tour", [M_("E. Rybakina", "E. Raducanu", "6-4 2-6 6-2")]], ["8es", [M_("E. Rybakina", "E. Navarro", "6-1 7-6(6)")]], ["Quarts", [M_("A. Kalinskaya", "E. Rybakina", "6-2 7-6(1)")]], ["Finale", [M_("C. Gauff", "I. Świątek", "6-2 1-6 7-6(2)")]]], mc="L. Ball", wc="C. Gauff")
tr("lyon", [20], "Open Parc Auvergne-Rhône-Alpes", "Lyon", "ATP 250", m=[["Finale", [M_("T. Fritz", "M. Navone", "6-2 6-4")]]], mc="T. Fritz")
tr("geneve", [20], "Gonet Geneva Open", "Genève", "ATP 250", m=[["Finale", [M_("M.-A. Huesler", "A. Giacomini", "7-6(2) 3-6 6-4")]]], mc="M.-A. Huesler")
tr("strasbourg", [20], "Internationaux de Strasbourg", "Strasbourg", "WTA 500", w=[["Finale", [M_("M. Bouzková", "M. Chwalińska", "2-6 6-1 7-6(0)")]]], wc="M. Bouzková")
R2H = [("J. Sinner","L. Harris","5 sets"),("Y. Tseng","M. Versteegh",""),("M. Arboleda-Garcia","A. Popyrin",""),("A. Zverev","J.J. Wolf",""),("J. Brooksby","T. Cabrera",""),("F. Cerúndolo","A. Zia",""),("T. Macháč","K. Edmund",""),("M. Platenik","J. Lehečka",""),("A. Rublev","C. Alonso Jr",""),("G. Zeppieri","C. Mayot",""),("D. Medvedev","A. de Minaur",""),("J. Draper","Z. Van Assche",""),("D. Shapovalov","Wu Y.",""),("C. Norrie","M. Berrettini",""),("F. Auger-Aliassime","B. Gojo",""),("L. Ball","F. Cobolli","7-6(6) 6-3 6-2"),
       ("T. Fritz","M. Arnaldi",""),("T. Griekspoor","T. Atmane",""),("M. Navone","D. Popko",""),("H. Rune","S. Tsitsipas",""),("C. Ruud","R. Plascencia Yáñez",""),("E. Quinn","T. Paul",""),("M. Kecmanović","D. Chan",""),("S. Báez","A. Fils",""),("S. Korda","M. Carrero",""),("L. Molčan","L. Tien",""),("C. Garín","L. Llorens Saracho",""),("B. Nakashima","V. Reboul",""),("F. Tiafoe","L. Darderi",""),("Shang J.","E. Ruusuvuori",""),("B. Shelton","C. Prades","4 sets"),("C. Alcaraz","G. Mpetshi Perricard","")]
R3 = [("J. Sinner","Y. Tseng",""),("A. Zverev","M. Arboleda-Garcia",""),("J. Brooksby","F. Cerúndolo",""),("T. Macháč","M. Platenik",""),("G. Zeppieri","A. Rublev",""),("L. Ball","D. Medvedev","6-3 6-4 6-0"),("D. Shapovalov","J. Draper",""),("F. Auger-Aliassime","C. Norrie",""),
      ("T. Fritz","T. Griekspoor",""),("M. Navone","H. Rune",""),("E. Quinn","C. Ruud",""),("M. Kecmanović","S. Báez","5 sets"),("S. Korda","L. Molčan",""),("C. Garín","B. Nakashima",""),("F. Tiafoe","Shang J.",""),("C. Alcaraz","B. Shelton","")]
R4 = [("A. Zverev","J. Sinner","5 sets"),("J. Brooksby","T. Macháč",""),("L. Ball","G. Zeppieri","6-0 6-0 6-1"),("F. Auger-Aliassime","D. Shapovalov",""),("T. Fritz","M. Navone",""),("M. Kecmanović","E. Quinn",""),("C. Garín","S. Korda",""),("C. Alcaraz","F. Tiafoe","")]
QF = [("A. Zverev","J. Brooksby","7-6(3) 7-6(7) 6-7(2) 7-6(5)"),("L. Ball","F. Auger-Aliassime","6-4 6-2 3-6 6-2"),("T. Fritz","M. Kecmanović","à venir"),("C. Garín","C. Alcaraz","à venir")]
W3 = [("A. Sabalenka","D. Parry","7-5 3-6 6-1"),("R. Zarazua","S. Sierra","6-2 6-3"),("A. Parks","S. Todoni","6-3 6-4"),("L. Samsonova","B. Bencic","7-5 6-2"),("V. Gracheva","A. Tjen","6-3 6-1"),("M. Kostyuk","Q. Zheng","6-2 6-2"),("A. Bondar","E. Lys","2-6 6-3 6-2"),("L. Nosková","C. Dolehide","6-0 3-6 6-1"),
      ("M. Andreeva","O. Danilović",""),("E. Rybakina","M. Sakkari","3-6 6-2 7-6(8)"),("M. Chwalińska","C. Gauff",""),("J. Niemeier","L. Stefanini",""),("C. Tauson","M. Sherif",""),("E. Svitolina","N. Osaka",""),("J. Paolini","D. Snigur",""),("Wang X.","J. Pegula","")]
W4 = [("A. Sabalenka","R. Zarazua","4-6 6-1 6-2"),("L. Samsonova","V. Gracheva","6-1 6-2"),("C. Tauson","A. Bondar","6-4 1-6 7-5"),("L. Nosková","E. Svitolina","6-2 6-2"),("M. Andreeva","A. Parks",""),("E. Rybakina","M. Kostyuk","4-6 6-3 6-4"),("M. Chwalińska","J. Niemeier",""),("Wang X.","J. Paolini","")]
WQ = [("A. Sabalenka","M. Andreeva","6-4 0-6 6-4"),("C. Tauson","M. Chwalińska","7-5 6-2"),("L. Samsonova","E. Rybakina","à venir"),("L. Nosková","Wang X.","à venir")]
tr("rg", [21, 22], "Roland-Garros", "Paris", "Grand Chelem",
   m=[["1er tour", [M_("L. Ball", "K. Khachanov", "6-0 6-0 6-0")]], ["2e tour", [list(x) for x in R2H]], ["3e tour", [list(x) for x in R3]], ["8es", [list(x) for x in R4]], ["Quarts", [list(x) for x in QF]], ["Demies", [M_("L. Ball", "A. Zverev", "à venir"), M_("Fritz ou Kecmanović", "Garín ou Alcaraz", "à venir")]], ["Finale", []]],
   w=[["1er tour", [M_("E. Rybakina", "T. Valentová", "6-3 6-2"), M_("A. Bondar", "I. Świątek", ""), M_("J. Grabher", "I. Jovic", "")]], ["2e tour", [M_("E. Rybakina", "K. Birrell", "4-6 6-1 6-3"), M_("V. Gracheva", "E. Navarro", ""), M_("D. Parry", "A. Kalinskaya", ""), M_("Q. Zheng", "M. Kessler", "ab.")]], ["3e tour", [list(x) for x in W3]], ["8es", [list(x) for x in W4]], ["Quarts", [list(x) for x in WQ]], ["Demies", [M_("A. Sabalenka", "Samsonova ou Rybakina", "à venir"), M_("C. Tauson", "Nosková ou Wang", "à venir")]], ["Finale", []]])
D["tourn"] = list(T.values())
D["past"] = {"2026": [["Australian Open", "L. Ball"], ["Australian Open (dames)", "E. Rybakina"], ["US Open (dames)", "E. Rybakina"]],
             "2025": [["Australian Open", "F. Auger-Aliassime"], ["Roland-Garros", "L. Ball"], ["Wimbledon", "L. Ball"], ["US Open", "L. Ball"]],
             "2024": [["Roland-Garros", "L. Ball"], ["Jeux olympiques de Paris", "L. Ball (or)"], ["US Open", "L. Ball"]],
             "2023": []}

D["photos"] = [x for x in D["photos"] if x.get("real")]

# Finale de la Ligue des champions (affiche inventée pour la partie, 2 déc.)
for t in D["x"]["news"]:
    if t["h"] == "ChampionsLeague":
        t["txt"] = "Saturday. Metropolitano, Madrid. 🏆\n\nParis Saint-Germain 🆚 Real Madrid"
        t["media"] = {"type": "vs", "a": "PARIS", "b": "REAL MADRID", "fa": "🇫🇷", "fb": "🇪🇸", "ar": "Champions 2025, 2026", "br": "15 titres", "mid": "5 JUIN"}
        t["reps"] = [["ultras_madrid", "Madrid ready 🔥 La 16 en casa", 0], ["psg.ultras", "LA 3 D'AFFILÉE 🔴🔵", 0], ["football.fr", "Quelle affiche…", 0], ["neutral.fan", "Real in a final at the Metropolitano is wild", 0]]
D["x"]["trends"].insert(1, ["PSG – Real Madrid", "Football · Tendance", "102 k"])
D["ig"]["feed"].insert(4, {"u": "championsleague", "v": 1, "t": "9 h", "d": "2027-06-01 14:00", "img": {"k": "txt", "l": "PARIS\nvs\nREAL MADRID", "bg": "#0b1a4f", "sub": "Final · Metropolitano, Madrid · 5 June"}, "lk": "2,4 M", "cap": "One match. One trophy. 🏆 #UCLfinal", "com": "41,2 k", "comments": [["psg.fan.75", "La troisième d'affilée 🔴🔵", 3402], ["halamadrid.4ever", "¡Hala Madrid! La 16 🤍", 2988], ["neutral.football", "Real Madrid at the Metropolitano 💀", 1203]], "collab": None, "reel": 0})
D["ig"]["acc"].append({"u": "championsleague", "nom": "UEFA Champions League", "v": 1})
