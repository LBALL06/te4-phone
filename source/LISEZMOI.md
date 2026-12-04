# Les sources du TE4 Phone

- `src/` : le téléphone (CSS, HTML, JavaScript), le même code que la démo Claude.
- `prod/` : ce qui le branche sur Supabase (`sbshim.js`), le contenu privé posé au démarrage (`socle_boot.js`), la connexion et les réglages (`prod_after.js`, `prod.css`), la base (`base.js`), le squelette vide de la page publique (`squelette.json`) et `build_prod.py`.
- `donnees/` : le fond d'écran seulement.

Aucune donnée de la partie n'est dans ce dépôt : le contenu du téléphone (contacts, messages, posts, mails, photos de Lucas…) et la grosse base sont dans Supabase, lus seulement par le compte de Lucas.

Reconstruire la page : `python3 source/prod/build_prod.py` (depuis la racine du dépôt) → `index.html`.
