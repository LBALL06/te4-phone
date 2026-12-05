import base64, json, re, sys
import os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
OUT = sys.argv[1] if len(sys.argv) > 1 else "index.html"
SRC = "source/src/"
def b64(p, mime): return "data:%s;base64,%s" % (mime, base64.b64encode(open(p,'rb').read()).decode())
# le fond d'écran seulement : les photos de Lucas et tout le contenu sont dans Supabase (tiroir base_telephone)
img = {"wall": b64("source/donnees/wall.jpg","image/jpeg")}
# la page publique ne porte qu'un squelette vide ; le vrai contenu arrive après la connexion (socle_boot.js, sbshim.js)
data = open("source/prod/squelette.json").read()
assert not json.loads(data)["msgs"] and not json.loads(data)["contacts"], "le squelette doit rester vide"

def sub1(s, old, new, name):
    assert s.count(old) == 1, (name, s.count(old), old[:60]); return s.replace(old, new)

files = {f: open(SRC + f).read() for f in ["core.js","core2.js","apps1.js","apps1b.js","apps2.js","apps3.js","apps3b.js","gestures.js","init.js"]}
# adresses mail : des adresses inventées (le dépôt est public)
assert 'const ACC = { perso: PV("mailPerso", "moi@te4.phone"), pro: PV("mailPro", "pro@te4.phone") };' in files["apps3.js"]
# plus de messages de démo dans le futur
files["init.js"] = re.sub(r'/\* deux messages de mercredi matin.*?\n(D\.msgs\.push\(\{ id: "dmo[12]".*?\n){2}', "", files["init.js"], count=1, flags=re.S)
assert "dmo1" not in files["init.js"] and "dmo2" not in files["init.js"]
files["init.js"] = sub1(files["init.js"], 'const waitT = setTimeout(() => { if (!S.db) toast("Le carnet ne répond pas : tu vois la démo sans tes messages"); }, 10000);', "const waitT = 0;", "waitT")
files["init.js"] = sub1(files["init.js"], 'toast("Carnet indisponible ici : démo en lecture seule")', 'toast("Carnet indisponible")', "ro")
# import : 50 Mo, message
files["apps3b.js"] = sub1(files["apps3b.js"], 'if (f.size > 20 * 1024 * 1024) { toast(f.name + " : plus de 20 Mo"); continue; }', 'if (f.size > 50 * 1024 * 1024) { toast(f.name + " : plus de 50 Mo"); continue; }', "50")
files["apps3b.js"] = sub1(files["apps3b.js"], '"Import indisponible ici (il faut être le propriétaire de la page)"', '"Import indisponible : connecte le carnet"', "imp")
for f in ("apps3.js", "apps3b.js"):
    files[f] = sub1(files[f], '"À propos de cette démo"', '"À propos du TE4 Phone"', "about-" + f)

js = (open("source/prod/socle_boot.js").read() + "\n" + open("source/prod/sbshim.js").read() + "\n"
      + "\n".join(files[f] for f in ["core.js","core2.js","apps1.js","apps1b.js","apps2.js","apps3.js","apps3b.js","gestures.js","init.js"])
      + "\n" + open("source/prod/prod_after.js").read()
      + "\n" + open("source/prod/base.js").read()
      + "\n" + open("source/prod/live.js").read()
      + "\n" + open("source/prod/monde.js").read())
assert "</script" not in js.lower()
assert not re.search(r"[\w.+-]+@icloud\.com", js + data), "une vraie adresse mail est restée"
# aucun nom ni lieu de la partie dans le code public : ils sont dans le contenu privé (ligne « prive » de base_telephone).
# La liste des mots à chercher est dans un fichier privé, hors du dépôt (TE4_MOTS_PRIVES, un mot par ligne).
_mp = os.environ.get("TE4_MOTS_PRIVES")
if _mp and os.path.exists(_mp):
    for _w in [l.strip() for l in open(_mp, encoding="utf-8") if l.strip()]:
        assert _w.lower() not in (js + data).lower(), "un nom privé est resté dans le code"

head = """<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="apple-mobile-web-app-title" content="TE4 Phone">
<meta name="theme-color" content="#000000">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="icon" type="image/png" href="icon-180.png">
<link rel="manifest" href="manifest.webmanifest">
"""
html = (head + open(SRC + "head.html").read() + open(SRC + "head2.html").read() + open(SRC + "head3.html").read()
  + open("source/prod/prod.css").read()
  + "</head>\n<body>\n" + open(SRC + "body.html").read().replace("TE4 Phone — démo. ", "TE4 Phone. ")
  + '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.97.0"></script>\n'
  + "<script>window.__IMG=" + json.dumps(img) + ";</script>\n"
  + '<script type="application/json" id="d">' + data.replace("<", "\\u003c") + "</script>\n"
  + "<script>\n" + js + "\n</script>\n</body>\n</html>\n")
open(OUT, "w").write(html)
print(OUT, len(html))
