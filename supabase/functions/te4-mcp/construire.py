# Recopie le code du dossier jour/ dans index.ts (un seul fichier à déployer dans Supabase).
import glob, os, re
ici = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(ici, 'index.ts'), encoding='utf-8').read()
debut = "// ==== LE BRIEF DU MATIN : généré depuis le dossier jour/ par construire.py (ne pas modifier ici) ===="
fin = "// ==== FIN DU BRIEF ===="
i, j = src.index(debut) + len(debut), src.index(fin)
blocs = []
for f in sorted(glob.glob(os.path.join(ici, 'jour', '*.js'))):
    blocs.append("// --- " + os.path.basename(f) + " ---\n{\n" + open(f, encoding='utf-8').read().rstrip() + "\n}")
src = src[:i] + "\n" + "\n".join(blocs) + "\n" + src[j:]
open(os.path.join(ici, 'index.ts'), 'w', encoding='utf-8').write(src)
print("index.ts :", len(src), "caractères,", len(blocs), "fichiers")
