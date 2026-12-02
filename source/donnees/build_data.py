import json, hashlib, re
R = json.load(open('source/donnees/rank.json'))
CAL = json.load(open('source/donnees/cal.json'))

WTA_C = dict(zip("Aryna Sabalenka|Jessica Pegula|Elena Rybakina|Coco Gauff|Mirra Andreeva|Belinda Bencic|Linda Nosková|Iga Świątek|Diana Shnaider|Qinwen Zheng|Karolína Muchová|Naomi Osaka|Jasmine Paolini|Ekaterina Alexandrova|Madison Keys|Clara Tauson|Paula Badosa|Elina Svitolina|Emma Navarro|Anna Kalinskaya|Liudmila Samsonova|Marta Kostyuk|Leylah Fernandez|Maria Sakkari|Iva Jovic|Emma Raducanu|Sara Bejlek|Sofia Kenin|Marie Bouzková|Wang Xinyu|Donna Vekić|Alexandra Eala|Olga Danilović|Diane Parry|Elise Mertens|Barbora Krejčíková|Anastasia Potapova|Jeļena Ostapenko|Maya Joint|Maja Chwalińska|Caroline Dolehide|Petra Marčinko|Lulu Sun|Ann Li|Peyton Stearns|Amanda Anisimova|Katie Volynets|Daria Kasatkina|Viktorija Golubic|Linda Fruhvirtová".split("|"),
 "BLR USA KAZ USA RUS SUI CZE POL RUS CHN CZE JPN ITA RUS USA DEN ESP UKR USA RUS RUS UKR CAN GRE USA GBR CZE USA CZE CHN CRO PHI SRB FRA BEL CZE — LAT AUS POL USA CRO NZL USA USA USA USA AUS SUI CZE".split()))
for w in R['wta']: w['c'] = WTA_C.get(w['n'], '—')

def tel(seed, fr=True):
    h = int(hashlib.md5(seed.encode()).hexdigest(), 16)
    return ("+33 6 •• •• •• %02d" % (h % 100)) if fr else ("+%s •••• ••%02d" % (seed.split(':')[0], h % 100))

C = []
def c(id, nom, full, cat, note="", lang="fr", pays="33", wa=True, emoji=""):
    C.append({"id": id, "nom": nom, "full": full, "cat": cat, "note": note, "lang": lang,
              "tel": tel(id) if pays == "33" else tel(pays + ":" + id, False), "wa": wa})
c("elena", "Lena", "Elena Rybakina", "Famille", "❤️", "en", "7")
c("matteo", "Matteo", "Matteo Ball", "Famille", "Brighton", "fr", "44")
c("papa", "Papa", "Simon Ball", "Famille")
c("maman", "Maman", "Chrystelle Ball", "Famille")
c("grandad", "Grandad", "Ken Ball", "Famille", "Northampton", "en", "44")
c("grandma", "Grandma", "Susan Ball", "Famille", "Northampton", "en", "44")
c("nana", "Nana", "Lesley Tildesley", "Famille", "Lincoln", "en", "44")
c("robert", "Uncle Robert", "Robert Godfrey", "Famille", "Northampton", "en", "44")
c("fabi", "Tatie Fabi", "Fabienne Rouffaud", "Famille", "Northampton", "fr", "44")
c("alan", "Uncle Alan", "Alan Sargeant", "Famille", "Sheffield", "en", "44")
c("lynn", "Aunty Lynn", "Lynn Sargeant", "Famille", "Sheffield", "en", "44")
c("julien", "Julien", "Julien Morel", "Team", "Entraîneur")
c("thomas", "Thomas", "Thomas Vasseur", "Team", "Adjoint · analyste")
c("alex", "Alex", "Alexandre Toulis", "Team", "Physio")
c("mathis", "Mathis", "Mathis Perrin", "Team", "Préparateur physique")
c("sofia", "Sofia", "Sofia Markovic", "Team", "Business · communication", "fr", "377")
c("anton", "Anton", "Anton Lebedev", "Team Elena", "Entraîneur d'Elena", "en", "7")
c("mikhail", "Mikhail", "Mikhail Orlov", "Team Elena", "Physio d'Elena", "en", "7")
c("irina", "Irina", "Irina Sokolova", "Team Elena", "Logistique d'Elena", "en", "7")
c("anna", "Anna", "Anna Rybakina", "Team Elena", "La sœur d'Elena · Shanghai", "en", "86")
for (i, n, nat) in [("felix","Félix Auger-Aliassime","1"),("fritz","Taylor Fritz","1"),("ruud","Casper Ruud","47"),("berrettini","Matteo Berrettini","39"),
    ("deminaur","Alex de Minaur","61"),("sabalenka","Aryna Sabalenka","375"),("pegula","Jessica Pegula","1"),("svitolina","Elina Svitolina","380"),
    ("jovic","Iva Jovic","1"),("sakkari","Maria Sakkari","30")]:
    c(i, n.split()[0] if i in ("felix",) else n, n, "Council", "Grand Slam Player Advisory Council", "fr" if i == "felix" else "en", nat)
c("ugo", "Ugo", "Ugo Humbert", "Circuit", "Ami · coéquipier")
c("monfils", "Gaël Monfils", "Gaël Monfils", "Circuit", "Ami")
c("phm", "Paul-Henri Mathieu", "Paul-Henri Mathieu", "Circuit", "Capitaine de Coupe Davis")
c("simon", "Gilles Simon", "Gilles Simon", "Circuit", "Proche")
c("moynet", "Quentin Moynet", "Quentin Moynet", "Médias", "L'Équipe")
c("mauresmo", "Amélie Mauresmo", "Amélie Mauresmo", "Directeurs de tournoi", "Directrice de Roland-Garros")
c("haas", "Tommy Haas", "Tommy Haas", "Directeurs de tournoi", "Directeur d'Indian Wells", "en", "1")
c("lopez", "Feliciano López", "Feliciano López", "Directeurs de tournoi", "Directeur du Mutua Madrid Open (codirige avec Garbiñe Muguruza)", "en", "34")
c("pioline", "Cédric Pioline", "Cédric Pioline", "Directeurs de tournoi", "Directeur du Rolex Paris Masters")
c("blake", "James Blake", "James Blake", "Directeurs de tournoi", "Directeur du Miami Open", "en", "1")

COUNCIL = ["felix","fritz","ruud","berrettini","deminaur","elena","sabalenka","pegula","svitolina","jovic","sakkari"]
G = [
 {"id":"g_balls","nom":"Les Balls","membres":["matteo","maman","papa"],"emoji":"🏠"},
 {"id":"g_famille","nom":"My Famille","membres":["matteo","maman","papa","grandad","grandma","nana","fabi","robert"],"emoji":"🇬🇧"},
 {"id":"g_council","nom":"Grand Slam Player Advisory Council","membres":COUNCIL+["coord"],"emoji":"🎾"},
 {"id":"g_lena","nom":"Lucas × Lena — Tour Logistics","membres":["elena","julien","irina"],"emoji":"✈️"},
 {"id":"team","nom":"général","comm":True,"membres":["julien","thomas","alex","mathis","sofia"]},
 {"id":"tournoi","nom":"tournoi","comm":True,"membres":["julien","thomas","alex","mathis"]},
 {"id":"business","nom":"business","comm":True,"membres":["sofia","julien"]},
 {"id":"voyage","nom":"planning voyage","comm":True,"membres":["julien","thomas","alex","mathis"]},
 {"id":"medical","nom":"médical / récup","comm":True,"membres":["alex","mathis","julien"]},
 {"id":"perf","nom":"performance / analyse","comm":True,"membres":["julien","thomas"]},
 {"id":"medias","nom":"médias / com","comm":True,"membres":["sofia","julien"]},
 {"id":"admin","nom":"admin / logistique","comm":True,"membres":["julien","sofia"]},
]
EXTRA_NAMES = {"coord": "Council Coordinator"}

M = []  # static history (canon unless d = demo)
def m(conv, de, date, heure, texte, demo=False, **kw):
    d = {"conv": conv, "de": de, "date": date, "heure": heure, "texte": texte, "s": len(M)}
    if demo: d["demo"] = 1
    d.update(kw); M.append(d)
# Council group (COUNCIL § 5, 24-30 mai)
m("g_council","coord","2027-05-24","14:13","Summary of the private call of 15 May. #03 (multi-player pre-tournament press conferences) is the Council's priority pilot: voluntary, balanced, moderated, with an individual alternative, and it must replace an existing media obligation. The revised draft will be shared with all twelve members before anything goes to the tournaments. #01: a private, active and revocable electronic consent is being studied. #02: 23:45 for the last start and midnight for the finish remain the baseline. A consultation of around fifteen volunteer players runs during Roland Garros. No pilot has official approval from a tournament yet. Best wishes to everyone competing in Paris.\nCouncil Secretariat", paraphrase=1)
m("g_council","pegula","2027-05-30","09:41","Lucas, let's keep the consultation going until next Sunday.")
m("g_council","Lucas","2027-05-30","09:44","sure, after roland garros we talk about the format", paraphrase=1)
m("g_council","coord","2027-05-30","10:07","Monthly report — May 2027", doc="draft")
m("g_council","elena","2027-05-30","10:15","Can we have precise dates for #01, #02 and #03?", paraphrase=1)
m("g_council","sabalenka","2027-05-30","10:18","Are we seriously going to wait until New York to talk about this?")
m("g_council","pegula","2027-05-30","10:20","We're already consulting players. We're just waiting on the media teams.", paraphrase=1)
m("g_council","deminaur","2027-05-30","10:22","It was 39 degrees in Paris last week and the heat proposal hasn't moved since October.", paraphrase=1)
m("g_council","ruud","2027-05-30","10:24","We were promised the first financial numbers before Roland Garros.", paraphrase=1)
m("g_council","svitolina","2027-05-30","10:26","Can we separate the delays coming from the tournaments from the ones coming from the Secretariat?", paraphrase=1)
m("g_council","berrettini","2027-05-30","10:27","Let's move forward without waiting for another meeting.", paraphrase=1)
m("g_council","Lucas","2027-05-30","10:31","the document is clear but almost nothing moved since the meeting. and it was written on thursday to be sent on sunday", paraphrase=1)
m("g_council","sabalenka","2027-05-30","10:33","Wait, Thursday?? I didn't even notice that 😂")
m("g_council","fritz","2027-05-30","10:34","May 27. That's actually a fair point.")
m("g_council","coord","2027-05-30","10:39","Apologies to all: the report shared this morning was our working draft of Thursday 27 May, sent in error before the latest updates. The final version follows shortly.\nCouncil Secretariat", paraphrase=1)
m("g_council","sabalenka","2027-05-30","10:40","NO WAY 😭 😭 😭")
m("g_council","fritz","2027-05-30","10:40","Well that explains a lot lmao")
m("g_council","pegula","2027-05-30","10:41","Okay, let's read the correct one before we start another revolution 😂")
m("g_council","deminaur","2027-05-30","10:42","That's a relief.")
m("g_council","coord","2027-05-30","10:46","GSPAC — Monthly report — May 2027 — FINAL", doc="final")
# Les Balls / My Famille (démo)
m("g_balls","maman","2027-06-01","19:58","On est rentrés à l'hôtel. Bravo mon chéri, repose-toi bien ❤️", True)
m("g_balls","papa","2027-06-01","20:04","Énorme match. Le passing en slice dans le 2e 👌", True)
m("g_balls","matteo","2027-06-01","20:11","et la fausse abandon sur balle de break 💀 tout twitter en parle", True)
m("g_balls","Lucas","2027-06-01","20:15","merci ❤️ on mange tranquille avec lena et dodo", True)
m("g_famille","grandad","2027-06-01","17:52","Well done Lucas! Into the semi final. Lots of love, Grandad x", True)
m("g_famille","grandma","2027-06-01","17:55","Fantastic match Lucas. Lots of love xx", True)
m("g_famille","fabi","2027-06-01","17:58","Bravo mon Lucas !! Quel match 👏👏", True)
m("g_famille","robert","2027-06-01","18:06","Get in!! What a passing shot in the second 🎾", True)
m("g_famille","nana","2027-06-01","18:20","I watched it all. That third set had me a bit worried, but you got there. Well done x", True)
m("g_famille","papa","2027-06-01","18:41","Thanks everyone! The atmosphere in the stadium was unbelievable today.", True)
m("g_famille","Lucas","2027-06-01","19:30","thank you all ❤️ friday now", True)
m("business","sofia","2027-05-29","18:02","Le film Nike est en ligne 🎬 Retours très bons de leur côté. Je garde tout le reste pour après le tournoi, rien d'urgent.", True)
m("g_lena","irina","2027-05-31","21:40","For Moscow: Monday 7 June. I send the details after the final.", True)
m("g_lena","julien","2027-05-31","21:46","Perfect, thanks Irina 👍", True)
m("elena","elena","2027-05-28","19:12","Dinner at 8?", True)
m("elena","Lucas","2027-05-28","19:13","yes perfect", True)
m("anna","anna","2027-05-27","11:20","So London before Wimbledon? Depends on Eastbourne I guess 😄", True)
m("anna","Lucas","2027-05-27","11:41","yes we see after eastbourne 😂", True)
m("moynet","moynet","2027-05-26","22:10","Salut Lucas, comme convenu : je te préviens dès que c'est calé côté rédaction.", True)
m("phm","phm","2027-05-30","20:31","Bravo pour Zeppieri. Garde de l'énergie, la 2e semaine c'est long.", True)
m("mauresmo","mauresmo","2027-06-01","18:30","Bravo Lucas, superbe quart. Le Chatrier était magnifique.", True)

CALLS = [{"conv":"matteo","date":"2027-05-31","heure":"18:31","dur":"6 min","sens":"entrant"}]

DOCS = {
 "draft": {"titre":"Monthly report — May 2027","sous":"PDF · working draft · 27 May","corps":[
   ["Status","Nothing new on most proposals since the meeting of 15 May. No reform adopted. No pilot has official approval from a tournament."],
   ["Note","This file was the working draft of Thursday 27 May, sent in error on Sunday 30 May at 10:07. Replaced at 10:46 by the FINAL version."]]},
 "final": {"titre":"GSPAC — Monthly report — May 2027 — FINAL","sous":"PDF · v1.1 · data as of Saturday 29 May","corps":[
   ["Since 15 May","Session of 19 May on #03. Summary of 24 May. Consultation launched on 25 May. Review by Elina Svitolina (26 May): the exclusion list is deleted after each tournament, and nobody learns who asked not to be grouped with them. Late-finish data from Wimbledon and the US Open (27 May)."],
   ["#03 — Multi-player press conferences","The media teams of Wimbledon and the US Open consider #03 feasible (mixed ATP–WTA groups, confidential preferences), provided the group conference lasts 30 minutes at most and replaces the individual one. The US Open would like to host the first pilot in August 2027, without commitment (28 May)."],
   ["#01 — Optional interview of the beaten finalist","First call with the heads of the broadcasters (28 May)."],
   ["Finance & heat","First financial figures from Wimbledon and the US Open (28 May). Heat policies of the four tournaments gathered (29 May)."],
   ["Status","Nothing adopted. No pilot has official approval from a tournament."],
   ["Dates","Poll for a short call before Wimbledon (about 45 minutes; #21, #22, #16 and the dates) by Friday 4 June, call before Monday 28 June. #03 questionnaire closes Sunday 6 June. #02 sent to the four organisers and #16 comparison: Friday 11 June. Consultation results: Monday 14 June. New version of #03 and #01 technical note: Friday 18 June. End of June: financial summary (#13–#15), comparisons for #07, #11 and #12, next report."],
   ["Who is waiting for whom","Four delays come from the Secretariat (#02, the #01 technical note, the #16 comparison, the accreditation comparison #11). The rest mainly waits for the Australian Open and Roland Garros (after the tournament). #02 did not go out in May because the Secretariat wanted the figures of all four tournaments: it goes on 11 June with Wimbledon and US Open figures."]]},
}

def tw(name, handle, t, txt, n, reps, media=None, verified=False):
    return {"nom": name, "h": handle, "t": t, "txt": txt, "n": n, "reps": reps, "media": media, "v": verified}
XF = [
 tw("ATP Tour","atptour","23:18","The first men's semi-final in Paris is SET.\n\n🇫🇷 BALL (12) vs ZVEREV (15)\n\nSee you on Friday. 🍿",["214","624","4,7 k","112 k"],[("SaschaTennis","Beat Sinner. Beat Brooksby. One more big challenge. Let's go.",0),("LBALLFrance","Plus que deux matchs les gars.",0),("TennisAnalyticsUK","Zverev's first serve will be a major factor. Ball is still the clear favourite for me.",0),("ItalianTennisDaily","If Zverev serves like tonight and finds his backhand, this could be interesting.",0),("Maxence_RG","Après le match de ce soir j'ai besoin que Lucas nous fasse une démonstration vendredi.",0),("NeutralTennisGuy","Two very different quarter-finals. Looking forward to seeing how their styles match up.",0)],{"type":"vs","a":"BALL","ar":"12","b":"ZVEREV","br":"15"},True),
 tw("Tennis Twitter Community","TennisTalkDaily","22:24","THREE SETS. THREE TIEBREAKS.\nAnd we're still not done.",["142","391","3,6 k","174 k"],[("TommyTennis","Lucas Ball watching this at his hotel wondering why he bothered finishing his match early.",0),("BrooksbyEnjoyer","COME ON JENSON. TWO MORE.",0),("MariusATP","Je vais finir par connaître le générique Prime Video par cœur.",0),("TennisWithCoffee","Imagine a fifth set super tiebreak after four normal tiebreaks.",0),("SaschaFan97","Please don't.",1)]),
 tw("BBC Sport","BBCSport","22:11","Six Grand Slam titles already — but Lucas Ball has a much bigger ambition.\nThe 22-year-old says he hopes to win 24 majors during his career, which would take him beyond Novak Djokovic's record of 23.",["681","937","8,9 k","913 k"],[("AndyMurrayFanUK","I'd rather hear an athlete say this than pretend they're not interested in records.",0),("DjokovicLegacy","Novak spent two decades building that record. People need to understand how difficult it is.",0),("OliverSport","I'm fairly sure the bloke with six majors understands how difficult it is.",1),("TennisHistoryPod","The interesting part is that he's publicly setting a numerical target this early in his career.",0),("CarlosEra","Carlos and Jannik aren't going anywhere.",0),("LucasBallHQ","Neither is Lucas.",1)],None,True),
 tw("Tennis Memes","TennisMemesATP","21:40","Going from Ball vs Auger-Aliassime to Zverev vs Brooksby.",["87","846","8,4 k","296 k"],[("TennisAfterDark","How can a match be this close and this boring at the same time?",0),("SaschaFan97","I don't care, two sets up in a Slam quarterfinal. I'll take it.",0),("RGspectateur","Les gens qui ont payé leur place ce soir après avoir vu les highlights de Ball cet aprem 😭",0),("AmericanBackhand","I'm enjoying it. Not every match needs to be a highlight reel.",1),("ben_baseline","This is basically Wimbledon with orange courts.",0)],{"type":"meme","l":"Ball – Auger-Aliassime","r":"Zverev – Brooksby"}),
 tw("Stuart Fraser","stu_fraser","21:32","Lucas Ball is now 19-0 at Roland Garros. Two titles on his previous two appearances and another semi-final to come on Friday.",["112","503","4,1 k","263 k"],[("RafaClayLegacy","Interesting to see how far he can take that unbeaten record in Paris.",0),("BritishTennisTom","Still only 22. We sometimes forget how young he actually is.",0),("JannikNumberOne","Would have loved to see Sinner against him in the semi-final.",0),("AceAndVolley","People are already discussing Sunday's final as if Friday doesn't exist.",0)],None,True),
 tw("Univers Tennis","UniversTennis","20:51","Lucas Ball fait semblant d'abandonner le point avant de repartir chercher la balle et de réussir son passing.\n\nMais comment tu veux jouer contre lui ? 😭",["217","1,9 k","15,8 k","927 k"],[("HugoTennis06","Mais regardez le changement d'accélération PTDRRR.",0),("Maxence_RG","J'étais au stade et tout le monde pensait que le point était fini.",0),("ClayPurist","Un peu limite niveau respect de l'adversaire, non ?",0),("Julien_Paris","Il a le droit de courir vers la balle jusqu'à preuve du contraire.",1),("LucasHighlights","Il a fait ça sur balle de break en quart de GC, faut être complètement malade.",0)],{"type":"video","l":"Ball – Auger-Aliassime, deuxième set","d":"0:21"}),
 tw("Eurosport France","Eurosport_FR","20:43","« La pression est sur eux, pas sur moi. »\nLucas Ball affiche une confiance intacte avant les demi-finales de Roland-Garros.",["276","761","6,7 k","412 k"],[("Antoine_06","Cette mentalité nous a tellement manqué dans le tennis français.",0),("JulienSport75","On va pas lui reprocher d'être ambitieux alors qu'on a attendu un joueur comme lui pendant 40 ans.",0),("BenoitATP","Il représente la France uniquement quand ça l'arrange.",0),("MathieuClay","On parle de Roland-Garros là, pas de la FFT.",1),("LePetitFilet","Il a perdu UN set et tout le monde analyse sa santé mentale mdr.",0)],None,True),
 tw("TSN","TSN_Sports","20:37","Félix Auger-Aliassime on facing Lucas Ball in Paris:\n\"There were opportunities. I felt like I was doing a lot of things right, but against him you really have to take those chances when they come. He's very difficult to finish points against.\"",["96","218","1,9 k","147 k"],[("FelixNation","Proud of him. He fought until the end.",0),("MontrealTennis","Il y avait vraiment la place pour aller chercher un cinquième set.",0),("SarahLovesTennis","Lucas was very complimentary about him in the on-court interview too.",0),("AusOpenMemories","We will always have Melbourne 2025.",0)],None,True),
 tw("Matthew — Tennis Analysis","MattCourtVision","20:21","Everyone is talking about the 98-set streak ending, but look at Ball's break point performance today.\n\nBall 6/13 (46 %) · Auger-Aliassime 2/17 (12 %)\n\nThat's where the match was won.",["127","312","2,8 k","181 k"],[("CanadianRacket","Being a Felix fan today was painful.",0),("ReturnPosition","Some of those break points were unplayable from Lucas though.",0),("serveplusone","That game at 2-2 in the second set changed everything.",0)],{"type":"stat","a":"6/13","b":"2/17"}),
 tw("Tennis TV","TennisTV","20:02","Lucas Ball's Grand Slam collection at just 22 years old:\n🇫🇷 Roland-Garros 2024 · 🇺🇸 US Open 2024 · 🇫🇷 Roland-Garros 2025\n🇬🇧 Wimbledon 2025 · 🇺🇸 US Open 2025 · 🇦🇺 Australian Open 2026\nAnd he's now two wins away from adding another.",["318","1,6 k","13,2 k","735 k"],[("StatsOnTour","The fact that he completed the career slam before turning 21 is still ridiculous.",0),("NovakForever23","Getting to 6 is one thing. Getting to 24 is another universe.",0),("GeorgeTennis","Nobody is saying he's guaranteed to do it. He's allowed to have a goal.",1),("VamosCarlitos03","Screenshotting this for 2040.",0),("LBALLFrance","Imagine dimanche soir avec un troisième Roland-Garros à 22 ans.",0)],None,True),
 tw("Tennis Out of Context","TennisOOC_","19:48","Journalists when they have to ask Lucas Ball a question:",["94","2,1 k","19,7 k","612 k"],[("samprasburner","Bro has a better record against journalists than against ATP players.",0),("LenaAndLucas","Her face after he asked her to repeat the question 😭",0),("tennisbylouis","Le mec a fait trois heures de tennis pour ensuite jouer un cinquième set en conférence de presse.",0),("slicebackhand","I actually enjoy his press conferences more than most players' matches.",0)],{"type":"meme1","l":"😰🎤"}),
 tw("The Tennis Letter","TheTennisLetter","19:36","Lucas Ball when asked whether he would adapt his game depending on his semifinal opponent:\n\"I won 6 Grand Slams, an Olympic gold medal, 2 ATP Finals. I never lost against these guys. I don't have to adapt to anyone in the world. I just have to play my game properly.\"\n\"I'm not here because I'm lucky.\"",["892","2,8 k","16,4 k","1,2 M"],[("BallEra23","MOBUTU IS BACK 😭 😭 😭",0),("Sinnerista","Absolutely unbearable personality.",0),("JamesTennisUK","Confidence sounds like arrogance when it's coming from someone you don't like.",0),("CarlosAlcarazHQ","Saving 15 break points and talking like he won 6-0 6-0 6-0.",0),("RyanOnCourt","Saving 15 break points is actually a pretty good reason to be confident.",1),("FrenchTennisEnjoyer","The three seconds of silence before answering 💀",0)],{"type":"video","l":"Lucas Ball — Post-match press conference","d":"0:39"}),
 tw("L'Équipe","lequipe","19:24","Lucas Ball, qualifié pour les demi-finales de Roland-Garros malgré la fin de son incroyable série de 98 sets consécutifs remportés en Grand Chelem : « Je sais qu'il y a des moments où j'ai été très bon, d'autres où c'était moins bon. »",["183","429","3,8 k","284 k"],[("BaptisteClay","64 coups gagnants aujourd'hui. Il a vraiment sorti des points de malade.",0),("RomainSport","49 fautes directes quand même. Alcaraz en finale risque de lui faire payer ça beaucoup plus cher.",0),("Malo_Tennis","Félix est littéralement numéro 3 mondial hein, on parle pas d'un random.",1),("NicoTribune","J'étais sur le Chatrier. Les 3 balles de break sauvées dans le deuxième set, le stade était en fusion.",0)],None,True),
]
XR = [  # réserve : arrive quand on actualise
 tw("Univers Tennis","UniversTennis","18:55","🇫🇷 Lucas Ball annonce son objectif de carrière : atteindre les 24 titres du Grand Chelem.\n« I hope reaching 24 Slams one day. »\nÀ seulement 22 ans, le Français en possède déjà six.",["387","1,4 k","8,2 k","216 k"],[("HugoTennis06","Il a 22 ANS ET 6 GC. Vous voulez qu'il vise quoi exactement ? Le top 10 ?",0),("NoleLegacy23","Il lui en manque 18. Bonne chance.",0),("ArthurCourt","Et il lui reste potentiellement 15 ans de carrière.",1),("NoleLegacy23","15 ans de carrière ne veut pas dire 15 ans au sommet.",1),("TerreBattue75","Au moins il assume ses ambitions publiquement. J'aime bien.",0)]),
 tw("ATP Tour","atptour","17:58","The streak ends at 98.\nLucas Ball's extraordinary run of consecutive Grand Slam sets won comes to an end against Felix Auger-Aliassime.\nThe Frenchman still advances to the semi-finals in Paris, 6-4, 6-2, 3-6, 6-2.",["412","1,8 k","12 k","674 k"],[("FelixCentral","Felix started the streak and Felix ended it. Tennis is funny sometimes.",0),("ClayCourtStats","Ninety-eight consecutive sets at majors is an absurd achievement.",0),("CarlitosVamos","FINALLY.",0),("LucasBallUpdates","He still won the match btw 😭",1),("TennisWithJames","Felix went 2/17 on break points. That tells you how competitive this actually was.",0)],None,True),
 tw("Prime Video Sport France","PVSportFR","16:02","CE TOUCHER DE BALLE DE LUCAS BALL. 😳\nUn passing en coup droit slicé absolument somptueux face à Auger-Aliassime.",["219","3,2 k","21 k","1,3 M"],[("BaselineEnjoyer","The slow motion makes it even more ridiculous.",0),("Maxime_Rg","Félix qui baisse la tête directement 😭",0),("CanadianTennisFan","Can we appreciate how well Felix actually played today too?",0),("TomOnClay","Le plus beau c'est qu'il fait ça dans un échange où il est en difficulté. C'est pas un coup gratuit.",0)],{"type":"video","l":"Le passing de Lucas Ball","d":"0:24"},True),
 tw("wta","WTA","13:12","Eight players. One trophy. 🏆\nSabalenka – Andreeva\nSamsonova – Rybakina\nChwalinska – Tauson\nNoskova – Wang\nWho will lift the trophy in Paris?",["342","651","4,8 k","308 k"],[("ArynaNation","Aryna's draw is brutal but I'm backing her.",0),("LenaTennis99","Samsonova is a very dangerous opponent. One match at a time please.",0),("PolishTennisDaily","Chwalinska in a Grand Slam quarterfinal deserves so much more attention.",0),("MirraEra","Andreeva winning Roland Garros would be incredible.",0)],None,True),
 tw("Tennis Channel","TennisChannel","19:08","A huge opportunity for Jenson Brooksby tonight. 🇺🇸\nAlexander Zverev stands between the American and a place in the Roland Garros semifinals.",["67","112","806","42 k"],[("USOpenMike","Brooksby's ability to disrupt rhythm could make this really interesting.",0),("SaschaTennis","Zverev just beat Sinner in five sets. He's ready.",0),("BackhandCorner","Whoever wins gets Ball on Friday. Tough week at the office.",0)],None,True),
]
TRENDS = [("Lucas Ball","Tennis","34,8 k"),("24 Grands Chelems","Sport","12,6 k"),("Zverev","Tennis","8,9 k"),("98 sets","Roland-Garros","6,2 k"),("Mobutu","Tennis","4,1 k")]

IG_FEED = [
 {"u":"rolandgarros","v":1,"t":"il y a 30 min","img":{"k":"vs","a":"BALL","b":"ZVEREV","sub":"Demi-finale · vendredi 4 juin"},"lk":"482 k","cap":"Friday. Philippe-Chatrier. 🍿 #RolandGarros","com":"3 214","demo":1},
 {"u":"niketennis","v":1,"t":"3 jours","img":{"k":"txt","l":"PARIS NEVER FORGOT.","bg":"#141414"},"lk":"1,1 M","cap":"PARIS NEVER FORGOT. @lucasball","com":"9 876","collab":"lucasball","demo":1},
 {"u":"universtennis","v":1,"t":"5 h","img":{"k":"txt","l":"« I hope reaching 24 Slams one day. »","bg":"#0f2a52"},"lk":"96,4 k","cap":"🇫🇷 Lucas Ball annonce son objectif de carrière : atteindre les 24 titres du Grand Chelem.","com":"1 802","demo":1},
 {"u":"atptour","v":1,"t":"6 h","img":{"k":"txt","l":"98","bg":"#0b1f3a","sub":"consecutive Grand Slam sets"},"lk":"301 k","cap":"The streak ends at 98. What a run, Lucas Ball 👏","com":"4 410","demo":1},
 {"u":"letweener","v":1,"t":"6 h","img":{"k":"court","l":"La fausse abandon 🤯"},"lk":"58,2 k","cap":"Il fait semblant d'abandonner le point… sur balle de break en quart de Grand Chelem. On décortique.","com":"977","reel":1,"demo":1},
 {"u":"wta","v":1,"t":"11 h","img":{"k":"txt","l":"8 players. 1 trophy.","bg":"#3a1d5c"},"lk":"144 k","cap":"Who will lift the trophy in Paris? 🏆","com":"2 033","demo":1},
]
IG_REELS = [
 {"u":"pvsportfr","cap":"CE TOUCHER DE BALLE 😳 Le passing slicé de Lucas Ball face à Auger-Aliassime","lk":"612 k","com":"4 120","seed":1},
 {"u":"universtennis","cap":"Mais comment tu veux jouer contre lui ? 😭 La fausse abandon sur balle de break","lk":"880 k","com":"7 954","seed":2},
 {"u":"tennisooc","cap":"Journalists when they have to ask Lucas Ball a question 💀","lk":"1,4 M","com":"12 k","seed":3},
 {"u":"rolandgarros","cap":"Zverev – Brooksby : 4 tie-breaks. 3h52. Bonne nuit Paris 🌙","lk":"201 k","com":"1 488","seed":4},
]
IG_ME = {"user":"lucasball","nom":"Lucas Ball","bio":"🇫🇷🇬🇧","pubs":"—","abonnes":"11,4 M","abonnements":"—",
 "hl":[["Roland-Garros","clay"],["Rome 🏆","rome"],["Indian Wells 🏆","iw"],["Lena","lena"],["Antibes","sea"],["Team","team"]],
 "posts":[
  {"img":{"k":"txt","l":"PARIS NEVER FORGOT.","bg":"#141414"},"cap":"PARIS NEVER FORGOT. 🇫🇷 @niketennis","date":"29 mai","lk":"1,1 M","collab":"niketennis"},
  {"img":{"k":"court","l":""},"cap":"semaine 1 ✅","date":"30 mai","lk":"884 k"},
  {"img":{"k":"trophy","l":"Rome"},"cap":"Roma ❤️🏆","date":"16 mai","lk":"1,3 M"},
  {"img":{"k":"txt","l":"Back on the clay.\nBack where he belongs.","bg":"#2a1a12"},"cap":"Back on the clay. Back where he belongs. @niketennis","date":"6 avril","lk":"1,0 M","collab":"niketennis"},
  {"img":{"k":"trophy","l":"Indian Wells"},"cap":"desert 🏜️🏆","date":"28 mars","lk":"1,2 M"},
  {"img":{"k":"sea","l":""},"cap":"home","date":"mars","lk":"702 k"},
 ],
 "tagged":[{"img":{"k":"vs","a":"BALL","b":"ZVEREV","sub":"Demi-finale"},"cap":"@rolandgarros"},{"img":{"k":"txt","l":"98","bg":"#0b1f3a"},"cap":"@atptour"},{"img":{"k":"court","l":""},"cap":"@letweener"}],
 "reposts":[{"img":{"k":"txt","l":"« La pression est sur eux, pas sur moi. »","bg":"#0e3b2e"},"cap":"@eurosport_fr"}]}
IG_DM = {
 "principal":[
   {"id":"ig_draper","nom":"Jack Draper","u":"jack draper","msgs":[["them","2027-06-01","18:44","mate that slice passing 😭 unreal"],["me","2027-06-01","19:02","haha thanks bro ❤️"]]},
   {"id":"ig_nike","nom":"Nike Tennis","u":"niketennis","v":1,"msgs":[["them","2027-05-29","17:30","PARIS NEVER FORGOT is live 🔥 Thank you Lucas."]]},
   {"id":"ig_matteo","nom":"Matteo","u":"matteo","msgs":[["them","2027-06-01","20:30","https://… ce reel 💀💀"]]},
 ],
 "invitations":[
   {"id":"ig_f1","nom":"clara 🎾","u":"clara.tennis06","msgs":[["them","2027-06-01","17:12","Lucas tu m'as fait trop peur au 3e set 😭 allez vendredi !!!"]]},
   {"id":"ig_f2","nom":"Noah","u":"noah_lyon_tennis","msgs":[["them","2027-05-27","16:40","jeudi tu m'as signé ma casquette au court 13 merci t'es le meilleur 🙏"]]},
   {"id":"ig_f3","nom":"pablo","u":"pablo.tenis.mx","msgs":[["them","2027-06-01","23:02","Bro the fake abandon thing 😭😭 legend"]]},
   {"id":"ig_f4","nom":"Giulia","u":"giulia_forzaitalia","msgs":[["them","2027-05-30","21:15","Sinner > Ball ma sei forte, lo ammetto"]]},
   {"id":"ig_f5","nom":"Ball Updates","u":"lucasballupdates","msgs":[["them","2027-06-01","18:05","Hi Lucas! We run your biggest fan account (240k). Could you send a voice note for our members? 🥺"]]},
   {"id":"ig_f6","nom":"Emma","u":"emma.w.uk","msgs":[["them","2027-06-01","17:50","my grandad is from Northampton too!! come on Lucas 🇬🇧🇫🇷"]]},
   {"id":"ig_f7","nom":"PadelPro Club","u":"padelpro.club","msgs":[["them","2027-05-28","10:03","Hello Lucas! Partnership opportunity for our padel brand, DM us ✨"]]},
 ]}
IG_ACC = [{"u":"rolandgarros","nom":"Roland-Garros","v":1},{"u":"atptour","nom":"ATP Tour","v":1},{"u":"wta","nom":"WTA","v":1},{"u":"niketennis","nom":"Nike Tennis","v":1},
 {"u":"lequipe","nom":"L'Équipe","v":1},{"u":"universtennis","nom":"Univers Tennis","v":1},{"u":"letweener","nom":"Le Tweener","v":1},{"u":"tennistv","nom":"Tennis TV","v":1},
 {"u":"eurosport_fr","nom":"Eurosport France","v":1},{"u":"pvsportfr","nom":"Prime Video Sport France","v":1}]

MAILS = [
 {"id":"b1","bal":"pro","de":"Roland-Garros · Relations joueurs","date":"2027-06-01","heure":"21:12","obj":"Demi-finale — vendredi 4 juin","txt":"Bonjour Lucas,\n\nFélicitations pour votre qualification. Votre demi-finale contre Alexander Zverev se jouera le vendredi 4 juin sur le court Philippe-Chatrier. L'horaire (14h30 ou 19h) sera communiqué avec l'ordre de jeu, jeudi à 14h.\n\nLe transport habituel reste à votre disposition depuis votre hôtel.\n\nBien cordialement,\nRelations joueurs — Roland-Garros","demo":1},
 {"id":"b2","bal":"pro","de":"Sofia Markovic","date":"2027-05-31","heure":"09:02","obj":"Point business — semaine RG","txt":"Salut Lucas,\n\nRien d'urgent cette semaine : je filtre et je garde tout pour après la finale. Le film Nike tourne très bien, je te fais un vrai point la semaine prochaine.\n\nBon courage pour Félix demain 🙏\nSofia","lu":1,"demo":1},
 {"id":"b3","bal":"pro","de":"Nike Tennis","date":"2027-05-29","heure":"16:55","obj":"PARIS NEVER FORGOT — le film est en ligne","txt":"Hi Lucas,\n\nThe film is live on all Nike Tennis channels. Thank you again for your time and trust on this one.\n\nThe Nike Tennis team\n(cc Sofia Markovic)","lu":1,"demo":1},
 {"id":"b4","bal":"pro","de":"Roland-Garros · Relations joueurs","date":"2027-05-31","heure":"14:05","obj":"Quart de finale — mardi 1er juin","txt":"Bonjour Lucas,\n\nVotre quart de finale contre Félix Auger-Aliassime est programmé mardi 1er juin, sur le court Philippe-Chatrier, pas avant 14h30.\n\nBien cordialement,\nRelations joueurs — Roland-Garros","lu":1,"demo":1},
 {"id":"p1","bal":"perso","de":"Ken Ball","date":"2027-06-01","heure":"18:30","obj":"Semi final!!","txt":"Dear Lucas,\n\nWhat a match. Susan and I watched every point on the television. We are so proud of you.\n\nWe will all be watching on Friday.\n\nLots of love,\nGrandad","demo":1},
 {"id":"p2","bal":"perso","de":"OGC Nice","date":"2027-05-31","heure":"10:00","obj":"Abonnements 2027-2028 : l'Europe à l'Allianz Riviera","txt":"Cette saison, la Ligue Europa s'invite à l'Allianz Riviera. Réabonnez-vous dès maintenant pour vivre toutes les soirées européennes.\n\nAllez Nice ! 🔴⚫","lu":1,"demo":1},
 {"id":"p3","bal":"perso","de":"iCloud","date":"2027-05-30","heure":"08:12","obj":"Ton stockage iCloud est presque plein","txt":"Il reste moins de 5 % de ton espace iCloud. Tes photos et vidéos ne seront plus sauvegardées si l'espace est plein.","lu":1,"demo":1},
 {"id":"p4","bal":"perso","de":"Spotify","date":"2027-05-28","heure":"12:00","obj":"Ton mois de mai en musique","txt":"Ton artiste le plus écouté ce mois-ci : JuL. Évidemment.","lu":1,"demo":1},
]

EV = [  # calendrier (semaine + suite)
 {"d":"2027-05-31","h":"10:45","f":"11:45","t":"Entraînement · court 13","c":"team"},
 {"d":"2027-05-31","h":"15:30","t":"8e Lena – Kostyuk · Lenglen","c":"lena","r":"4-6 6-3 6-4"},
 {"d":"2027-06-01","h":"11:15","f":"12:00","t":"Entraînement · court 13","c":"team"},
 {"d":"2027-06-01","h":"14:30","t":"Quart · Auger-Aliassime · Chatrier","c":"match","r":"6-4 6-2 3-6 6-2"},
 {"d":"2027-06-02","h":"09:30","t":"Récup avec Alex et Mathis","c":"team"},
 {"d":"2027-06-02","h":"13:00","t":"Quart Lena – Samsonova · Chatrier","c":"lena"},
 {"d":"2027-06-02","h":"14:00","t":"Ordre de jeu de jeudi","c":"info"},
 {"d":"2027-06-03","h":"14:00","t":"Ordre de jeu de vendredi","c":"info"},
 {"d":"2027-06-03","h":"15:00","t":"Demies dames","c":"lena"},
 {"d":"2027-06-04","h":"14:30","t":"Demi-finale · Zverev (14h30 ou 19h)","c":"match"},
 {"d":"2027-06-04","t":"Council : sondage pour la visio","c":"council","j":1},
 {"d":"2027-06-05","h":"15:00","t":"Finale dames","c":"lena"},
 {"d":"2027-06-06","h":"15:00","t":"Finale messieurs","c":"match"},
 {"d":"2027-06-06","t":"Council : questionnaire #03 fermé","c":"council","j":1},
 {"d":"2027-06-07","f":"2027-06-13","t":"Moscou · chez les parents de Lena","c":"perso","j":1},
 {"d":"2027-06-07","t":"Classement ATP","c":"info","j":1},
 {"d":"2027-06-11","t":"Council : #02 envoyé aux tournois","c":"council","j":1},
 {"d":"2027-06-14","t":"Council : résultats de la consultation","c":"council","j":1},
 {"d":"2027-06-17","t":"🎂 Anniversaire de Lena · Berlin","c":"perso","j":1},
 {"d":"2027-06-18","t":"Council : nouvelle version du #03","c":"council","j":1},
 {"d":"2027-06-21","t":"Eastbourne","c":"match","j":1},
 {"d":"2027-06-28","t":"Wimbledon","c":"match","j":1},
 {"d":"2027-07-12","f":"2027-07-19","t":"Corse · villa près de Bonifacio","c":"perso","j":1},
]

RG = {"m":[
  ["Quarts · mardi 1er juin",[["A. Zverev (15)","J. Brooksby (10)","7-6(3) 7-6(7) 6-7(2) 7-6(5)"],["L. Ball (12)","F. Auger-Aliassime (3)","6-4 6-2 3-6 6-2"]]],
  ["Quarts · mercredi 2 juin",[["T. Fritz (4)","M. Kecmanović (28)",""],["C. Garín (19)","C. Alcaraz (2)",""]]],
  ["Demies · vendredi 4 juin",[["L. Ball (12)","A. Zverev (15)",""]]],
  ["8es",[["A. Zverev","J. Sinner","5 sets"],["J. Brooksby","T. Macháč",""],["L. Ball","G. Zeppieri","6-0 6-0 6-1"],["F. Auger-Aliassime","D. Shapovalov",""],["T. Fritz","M. Navone",""],["M. Kecmanović","E. Quinn",""],["C. Garín","S. Korda",""],["C. Alcaraz","F. Tiafoe",""]]]],
 "w":[
  ["Quarts · mardi 1er juin",[["A. Sabalenka (1)","M. Andreeva (5)","6-4 0-6 6-4"],["C. Tauson (16)","M. Chwalińska","7-5 6-2"]]],
  ["Quarts · mercredi 2 juin",[["L. Samsonova (21)","E. Rybakina (3)",""],["L. Nosková (7)","Wang X. (30)",""]]],
  ["Demies · jeudi 3 juin",[["A. Sabalenka (1)","Samsonova ou Rybakina",""],["C. Tauson (16)","Nosková ou Wang",""]]],
  ["8es",[["A. Sabalenka","R. Zarazua","4-6 6-1 6-2"],["L. Samsonova","V. Gracheva","6-1 6-2"],["C. Tauson","A. Bondar","6-4 1-6 7-5"],["L. Nosková","E. Svitolina","6-2 6-2"],["E. Rybakina","M. Kostyuk","4-6 6-3 6-4"],["M. Andreeva","A. Parks",""],["M. Chwalińska","J. Niemeier",""],["Wang X.","J. Paolini",""]]]]}

SONGS = [("La bandite","JuL"),("JCVD","JuL"),("Bande organisée","13'Organisé"),("La street","JuL, Morad"),("Avant la douane","JuL"),
 ("Tchikita","JuL"),("J'oublie tout","JuL"),("Toto et Ninetta","JuL"),("J'ai tout su","JuL"),("On m'appelle l'ovni","JuL"),("Mon bijou","JuL"),("Wesh alors","JuL")]

NOTES = [
 {"id":"n1","t":"Consultation #03 (Jessica)","d":"2027-05-30","txt":"Consultation #03 (Jessica)\n\nMartin Platenik (61e) : ok si ça remplace une obligation au lieu d'en ajouter une. Consulter aussi ceux qui ont jamais joué un tableau final.\n\nEthan Quinn (79e) : volontaire pour New York. La place des qualifiés. 20 min à trois c'est moins intimidant.\n\nQuestionnaire fermé dimanche 6 juin. Résultats lundi 14."},
 {"id":"n2","t":"Corse","d":"2027-05-27","txt":"Corse\n\nVilla près de Bonifacio, lundi 12 → lundi 19 juillet\n12 950 € (Lena a payé, je lui ai viré ma moitié, elle m'a renvoyé 2 centimes 💀)"},
 {"id":"n3","t":"Moscou 7-13 juin","d":"2027-05-29","txt":"Moscou 7-13 juin\n\n- les 2 premiers jours en famille seulement\n- une journée au lac\n- спасибо (spassíba)","demo":1},
 {"id":"n4","t":"Anniv Lena 🎂 17 juin","d":"2027-05-25","txt":"Anniv Lena 🎂 17 juin\n\nBerlin\n- resto ?\n- cadeau ?","demo":1},
]
PHOTOS = [
 {"k":"stat1","lieu":"The Peninsula, Paris","d":"2027-06-01","h":"18:12","real":1},
 {"k":"stat2","lieu":"The Peninsula, Paris","d":"2027-06-01","h":"18:12","real":1},
 {"k":"chatrier","lieu":"Stade Roland-Garros","d":"2027-06-01","h":"13:58"},
 {"k":"paris_night","lieu":"The Peninsula, Paris","d":"2027-05-31","h":"22:40"},
 {"k":"rooftop","lieu":"The Peninsula, Paris","d":"2027-05-30","h":"20:51"},
 {"k":"court13","lieu":"Stade Roland-Garros","d":"2027-05-31","h":"11:02"},
 {"k":"lenglen","lieu":"Court Suzanne-Lenglen","d":"2027-05-31","h":"17:44"},
 {"k":"food","lieu":"The Peninsula, Paris","d":"2027-06-01","h":"20:14"},
 {"k":"balls","lieu":"Stade Roland-Garros","d":"2027-05-29","h":"10:30"},
 {"k":"eiffel","lieu":"Paris","d":"2027-05-26","h":"23:05"},
 {"k":"sea","lieu":"Cap d'Antibes","d":"2027-05-17","h":"20:32"},
 {"k":"pool","lieu":"Cap d'Antibes","d":"2027-05-18","h":"12:10"},
 {"k":"rome","lieu":"Foro Italico, Rome","d":"2027-05-16","h":"19:40"},
 {"k":"trophy","lieu":"Foro Italico, Rome","d":"2027-05-16","h":"20:05"},
 {"k":"desert","lieu":"Indian Wells","d":"2027-03-28","h":"18:22"},
]
PLACES = [
 {"id":"me","nom":"The Peninsula Paris","adr":"19 avenue Kléber, 75116 Paris","lon":2.2934,"lat":48.8706,"k":"me"},
 {"id":"rg","nom":"Stade Roland-Garros","adr":"2 avenue Gordon-Bennett, 75016 Paris","lon":2.2493,"lat":48.8466,"k":"tennis"},
 {"id":"villa","nom":"Maison","adr":"1325 boulevard du Maréchal Juin, Cap d'Antibes","k":"home","far":"Antibes · 680 km"},
 {"id":"parents","nom":"Papa et Maman","adr":"20 chemin de Provence, Antibes","k":"fam","far":"Antibes · 680 km"},
]

D = {"state":{"date":"2027-06-01","heure":"23:50","lieu":"Paris","meteo":"18 °C · Nuit calme"},
 "contacts":C,"groups":G,"extra":EXTRA_NAMES,"msgs":M,"calls":CALLS,"docs":DOCS,
 "x":{"feed":XF,"reserve":XR,"trends":TRENDS,"me":{"h":"BAST0S135","nom":"BAST0S135","abonnes":"48","abonnements":"312"}},
 "ig":{"feed":IG_FEED,"reels":IG_REELS,"me":IG_ME,"dm":IG_DM,"acc":IG_ACC},
 "mails":MAILS,"events":EV,"season":CAL,"rank":R,"rg":RG,"songs":SONGS,"notes":NOTES,"photos":PHOTOS,"places":PLACES}
exec(open("source/donnees/patch_data.py").read())
s = json.dumps(D, ensure_ascii=False, separators=(",", ":"))
open('source/donnees/data.json', 'w').write(s)
print(len(s), "bytes;", len(C), "contacts;", len(M), "msgs")
